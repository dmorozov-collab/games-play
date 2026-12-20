import Foundation
import UIKit
import WebKit
import AVFoundation
import MultipeerConnectivity

// Bridges for playing with friends without a server (contract with islands/compete.js):
//  nearby: MultipeerConnectivity rooms (host/join/send/leave) + QR scanner
//  share:  UIActivityViewController for text/url/image
//  links:  knowledgeislands:// URLs are handed to window.IslandsOpenLink(url)
enum Bridge {
    static weak var web: WKWebView?

    static func js(_ fn: String, _ obj: Any?) {
        let arg: String
        if let obj = obj, let d = try? JSONSerialization.data(withJSONObject: obj, options: [.fragmentsAllowed]),
           let s = String(data: d, encoding: .utf8) { arg = s } else { arg = "null" }
        DispatchQueue.main.async { web?.evaluateJavaScript("window.\(fn) && window.\(fn)(\(arg))", completionHandler: nil) }
    }

    static var topVC: UIViewController? {
        let scene = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.first
        var vc = scene?.windows.first(where: { $0.isKeyWindow })?.rootViewController ?? scene?.windows.first?.rootViewController
        while let p = vc?.presentedViewController { vc = p }
        return vc
    }

    // Links can arrive before the page has defined IslandsOpenLink: retry for a while.
    static func openLink(_ url: URL, attempt: Int = 0) {
        guard let web = web else {
            if attempt < 40 { DispatchQueue.main.asyncAfter(deadline: .now() + 0.25) { openLink(url, attempt: attempt + 1) } }
            return
        }
        let s = (try? JSONSerialization.data(withJSONObject: [url.absoluteString])).flatMap { String(data: $0, encoding: .utf8) } ?? "[\"\"]"
        web.evaluateJavaScript("typeof window.IslandsOpenLink === 'function' ? (window.IslandsOpenLink(\(s)[0]), true) : false") { r, _ in
            if (r as? Bool) != true, attempt < 40 {
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.25) { openLink(url, attempt: attempt + 1) }
            }
        }
    }
}

final class ShareBridge: NSObject, WKScriptMessageHandler {
    func userContentController(_ uc: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let b = message.body as? [String: Any] else { return }
        var items: [Any] = []
        if let t = b["text"] as? String, !t.isEmpty { items.append(t) }
        if let u = b["url"] as? String, let url = URL(string: u) { items.append(url) }
        if let i = b["image"] as? String, let comma = i.firstIndex(of: ","),
           let data = Data(base64Encoded: String(i[i.index(after: comma)...])), let img = UIImage(data: data) { items.append(img) }
        guard !items.isEmpty, let vc = Bridge.topVC else { return }
        let a = UIActivityViewController(activityItems: items, applicationActivities: nil)
        a.popoverPresentationController?.sourceView = vc.view
        a.popoverPresentationController?.sourceRect = CGRect(x: vc.view.bounds.midX, y: vc.view.bounds.maxY - 40, width: 1, height: 1)
        vc.present(a, animated: true)
    }
}

final class NearbyBridge: NSObject, WKScriptMessageHandler, MCSessionDelegate, MCNearbyServiceAdvertiserDelegate, MCNearbyServiceBrowserDelegate {
    static let serviceType = "islands-quiz"
    private var peer: MCPeerID?
    private var session: MCSession?
    private var advertiser: MCNearbyServiceAdvertiser?
    private var browser: MCNearbyServiceBrowser?
    private var room = ""
    private var ids = [MCPeerID: String]()

    private func emit(_ o: [String: Any]) { Bridge.js("IslandsNearbyEvent", o) }
    private func pid(_ p: MCPeerID) -> String {
        if let s = ids[p] { return s }
        let s = UUID().uuidString.prefix(8).lowercased(); ids[p] = String(s); return String(s)
    }

    func userContentController(_ uc: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let b = message.body as? [String: Any], let cmd = b["cmd"] as? String else { return }
        switch cmd {
        case "host": start(room: b["room"] as? String ?? "", name: b["name"] as? String ?? "Игрок", host: true)
        case "join": start(room: b["room"] as? String ?? "", name: b["name"] as? String ?? "Игрок", host: false)
        case "send": send(b["data"] as? String ?? "")
        case "leave": leave()
        case "scan": QRScanner.present { text in self.emit(["type": "scan", "text": text ?? NSNull()]) }
        default: break
        }
    }

    private func start(room: String, name: String, host: Bool) {
        leave()
        self.room = room
        let p = MCPeerID(displayName: String(name.prefix(40)).isEmpty ? "Игрок" : String(name.prefix(40)))
        peer = p
        let s = MCSession(peer: p, securityIdentity: nil, encryptionPreference: .required)
        s.delegate = self; session = s
        if host {
            let a = MCNearbyServiceAdvertiser(peer: p, discoveryInfo: ["room": room], serviceType: Self.serviceType)
            a.delegate = self; a.startAdvertisingPeer(); advertiser = a
        } else {
            let br = MCNearbyServiceBrowser(peer: p, serviceType: Self.serviceType)
            br.delegate = self; br.startBrowsingForPeers(); browser = br
        }
    }

    private func send(_ data: String) {
        guard let s = session, !s.connectedPeers.isEmpty, let d = data.data(using: .utf8) else { return }
        do { try s.send(d, toPeers: s.connectedPeers, with: .reliable) } catch { emit(["type": "error", "message": error.localizedDescription]) }
    }

    private func leave() {
        advertiser?.stopAdvertisingPeer(); advertiser = nil
        browser?.stopBrowsingForPeers(); browser = nil
        session?.disconnect(); session = nil
        ids.removeAll()
    }

    // MARK: advertiser (host)
    func advertiser(_ a: MCNearbyServiceAdvertiser, didReceiveInvitationFromPeer p: MCPeerID, withContext c: Data?, invitationHandler: @escaping (Bool, MCSession?) -> Void) {
        guard let s = session else { return invitationHandler(false, nil) }
        let wanted = c.flatMap { String(data: $0, encoding: .utf8) } ?? ""
        invitationHandler(wanted == room && s.connectedPeers.count < 5, s)
    }
    func advertiser(_ a: MCNearbyServiceAdvertiser, didNotStartAdvertisingPeer error: Error) {
        emit(["type": "error", "message": "Не удалось открыть комнату: \(error.localizedDescription)"])
    }

    // MARK: browser (guest)
    func browser(_ b: MCNearbyServiceBrowser, foundPeer p: MCPeerID, withDiscoveryInfo info: [String: String]?) {
        guard let s = session, info?["room"] == room else { return }
        b.invitePeer(p, to: s, withContext: room.data(using: .utf8), timeout: 20)
    }
    func browser(_ b: MCNearbyServiceBrowser, lostPeer p: MCPeerID) {}
    func browser(_ b: MCNearbyServiceBrowser, didNotStartBrowsingForPeers error: Error) {
        emit(["type": "error", "message": "Не удалось искать игру рядом: \(error.localizedDescription)"])
    }

    // MARK: session
    func session(_ s: MCSession, peer p: MCPeerID, didChange state: MCSessionState) {
        let st = state == .connected ? "connected" : state == .connecting ? "connecting" : "notConnected"
        emit(["type": "state", "id": pid(p), "name": p.displayName, "state": st])
        if state == .connected, browser != nil { browser?.stopBrowsingForPeers() }
    }
    func session(_ s: MCSession, didReceive data: Data, fromPeer p: MCPeerID) {
        emit(["type": "message", "id": pid(p), "data": String(data: data, encoding: .utf8) ?? ""])
    }
    func session(_ s: MCSession, didReceive stream: InputStream, withName n: String, fromPeer p: MCPeerID) {}
    func session(_ s: MCSession, didStartReceivingResourceWithName n: String, fromPeer p: MCPeerID, with progress: Progress) {}
    func session(_ s: MCSession, didFinishReceivingResourceWithName n: String, fromPeer p: MCPeerID, at url: URL?, withError e: Error?) {}
}

// Full-screen camera QR scanner; calls back once with the text or nil on cancel.
final class QRScanner: UIViewController, AVCaptureMetadataOutputObjectsDelegate {
    /// Text in the app's language (ru, en, es, pt-BR/pt-PT -> pt, de); English if there is none.
    static func loc(_ t: [String: String]) -> String {
        let l = String((Bundle.main.preferredLocalizations.first ?? "en").prefix(2))
        return t[l] ?? t["en"] ?? ""
    }
    private let capture = AVCaptureSession()
    private var done: ((String?) -> Void)?

    static func present(_ cb: @escaping (String?) -> Void) {
        DispatchQueue.main.async {
            let go = {
                guard let vc = Bridge.topVC, AVCaptureDevice.default(for: .video) != nil else { return cb(nil) }
                let s = QRScanner(); s.done = cb; s.modalPresentationStyle = .fullScreen
                vc.present(s, animated: true)
            }
            switch AVCaptureDevice.authorizationStatus(for: .video) {
            case .authorized: go()
            case .notDetermined: AVCaptureDevice.requestAccess(for: .video) { ok in DispatchQueue.main.async { ok ? go() : cb(nil) } }
            default: cb(nil)
            }
        }
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .black
        if let dev = AVCaptureDevice.default(for: .video), let input = try? AVCaptureDeviceInput(device: dev), capture.canAddInput(input) {
            capture.addInput(input)
            let out = AVCaptureMetadataOutput()
            if capture.canAddOutput(out) { capture.addOutput(out); out.setMetadataObjectsDelegate(self, queue: .main); out.metadataObjectTypes = [.qr] }
            let layer = AVCaptureVideoPreviewLayer(session: capture)
            layer.videoGravity = .resizeAspectFill; layer.frame = view.bounds
            view.layer.addSublayer(layer)
        }
        let label = UILabel()
        label.text = Self.loc(["ru": "Наведи камеру на QR-код игры", "en": "Point the camera at the game QR code", "es": "Apunta la cámara al código QR de la partida", "pt": "Aponte a câmera para o código QR da partida", "de": "Richte die Kamera auf den QR-Code des Spiels"])
        label.textColor = .white; label.font = .boldSystemFont(ofSize: 18); label.textAlignment = .center
        label.translatesAutoresizingMaskIntoConstraints = false
        let close = UIButton(type: .system)
        close.setTitle(Self.loc(["ru": "Отмена", "en": "Cancel", "es": "Cancelar", "pt": "Cancelar", "de": "Abbrechen"]), for: .normal); close.titleLabel?.font = .boldSystemFont(ofSize: 18); close.tintColor = .white
        close.addTarget(self, action: #selector(cancel), for: .touchUpInside)
        close.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(label); view.addSubview(close)
        NSLayoutConstraint.activate([
            label.centerXAnchor.constraint(equalTo: view.centerXAnchor),
            label.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor, constant: 24),
            close.centerXAnchor.constraint(equalTo: view.centerXAnchor),
            close.bottomAnchor.constraint(equalTo: view.safeAreaLayoutGuide.bottomAnchor, constant: -24),
        ])
        DispatchQueue.global(qos: .userInitiated).async { self.capture.startRunning() }
    }
    override func viewDidLayoutSubviews() { super.viewDidLayoutSubviews(); view.layer.sublayers?.first(where: { $0 is AVCaptureVideoPreviewLayer })?.frame = view.bounds }

    private func finish(_ text: String?) {
        guard let cb = done else { return }
        done = nil
        capture.stopRunning()
        dismiss(animated: true) { cb(text) }
    }
    @objc private func cancel() { finish(nil) }
    func metadataOutput(_ o: AVCaptureMetadataOutput, didOutput objs: [AVMetadataObject], from c: AVCaptureConnection) {
        if let s = (objs.first as? AVMetadataMachineReadableCodeObject)?.stringValue { finish(s) }
    }
}
