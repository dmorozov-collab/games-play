import SwiftUI
import WebKit
import UniformTypeIdentifiers

// Native shell for the "Острова знаний" web game.
// Serves the bundled web/ folder from app://localhost/ (offline, localStorage persists).
@main
struct IslandsApp: App {
    var body: some Scene {
        WindowGroup {
            GameView()
                .ignoresSafeArea()
                .statusBarHidden(true)
                .onOpenURL { url in Bridge.openLink(url) }
                // Universal Links: https://dmorozov-collab.github.io/games-play/islands/#d=… (the web side parses the fragment)
                .onContinueUserActivity(NSUserActivityTypeBrowsingWeb) { act in
                    if let url = act.webpageURL { Bridge.openLink(url) }
                }
        }
    }
}

struct GameView: UIViewRepresentable {
    static let nearby = NearbyBridge()
    static let share = ShareBridge()
    func makeUIView(context: Context) -> WKWebView {
        let cfg = WKWebViewConfiguration()
        cfg.setURLSchemeHandler(BundleSchemeHandler(), forURLScheme: "app")
        cfg.websiteDataStore = .default()
        cfg.allowsInlineMediaPlayback = true
        cfg.mediaTypesRequiringUserActionForPlayback = []
        let m = Monetization.shared
        let info = Bundle.main.infoDictionary ?? [:]
        let ver = (info["CFBundleShortVersionString"] as? String ?? "?") + " (" + (info["CFBundleVersion"] as? String ?? "?") + ")"
        let flag = WKUserScript(source: "window.ISLANDS_NATIVE = true; window.ISLANDS_ADS = true; window.ISLANDS_NOADS = \(m.noAds); window.ISLANDS_STORE = '\(Monetization.store)'; window.ISLANDS_APP_VERSION = 'iOS \(ver)';",
                                injectionTime: .atDocumentStart, forMainFrameOnly: true)
        cfg.userContentController.addUserScript(flag)
        cfg.userContentController.add(m, name: "islands")
        cfg.userContentController.add(GameView.nearby, name: "nearby")
        cfg.userContentController.add(GameView.share, name: "share")
        let web = WKWebView(frame: .zero, configuration: cfg)
        m.web = web
        Bridge.web = web
        m.start()
        m.requestTracking()
        web.isOpaque = false
        web.backgroundColor = UIColor(red: 0.98, green: 0.86, blue: 0.76, alpha: 1)
        web.scrollView.bounces = false
        web.scrollView.isScrollEnabled = false
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.allowsLinkPreview = false
        #if DEBUG
        if #available(iOS 16.4, *) { web.isInspectable = true }
        #endif
        web.load(URLRequest(url: URL(string: "app://localhost/index.html")!))
        return web
    }
    func updateUIView(_ uiView: WKWebView, context: Context) {}
}

final class BundleSchemeHandler: NSObject, WKURLSchemeHandler {
    private let root = Bundle.main.resourceURL!.appendingPathComponent("web", isDirectory: true)

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url else { return }
        var path = url.path
        if path.isEmpty || path == "/" { path = "/index.html" }
        let file = root.appendingPathComponent(String(path.dropFirst())).standardizedFileURL
        guard file.path.hasPrefix(root.standardizedFileURL.path),
              let data = try? Data(contentsOf: file) else {
            let resp = HTTPURLResponse(url: url, statusCode: 404, httpVersion: "HTTP/1.1", headerFields: nil)!
            task.didReceive(resp); task.didFinish(); return
        }
        let mime = UTType(filenameExtension: file.pathExtension)?.preferredMIMEType ?? "application/octet-stream"
        let resp = HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1",
                                   headerFields: ["Content-Type": mime, "Content-Length": "\(data.count)",
                                                  "Cache-Control": "no-cache"])!
        task.didReceive(resp)
        task.didReceive(data)
        task.didFinish()
    }
    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}
