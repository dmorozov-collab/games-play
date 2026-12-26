import Foundation
import UIKit
import WebKit
import StoreKit
import AppTrackingTransparency
import AppLovinSDK
import AdSupport

// JS <-> native bridge for ads (AppLovin MAX) and the "Убрать рекламу" purchase (StoreKit 2).
// JS posts window.webkit.messageHandlers.islands.postMessage({cmd, id}):
//   rewarded {id}  -> islandsNative.onRewarded(id, ok)
//   inter    {id}  -> islandsNative.onInterDone(id, shown)
//   price    {id}  -> islandsNative.onPrice(id, displayPrice)
//   buyNoAds {id}  -> islandsNative.onNoAds(id, owned, message)
//   restore  {id}  -> islandsNative.onNoAds(id, owned, message)
//   store         -> islandsNative.onStore(code), three-letter country of the player's App Store
// At page start native sets window.ISLANDS_ADS = true and window.ISLANDS_NOADS = <owned>,
// window.ISLANDS_STORE = <three-letter App Store country remembered from the last launch, '' on the first one>.
final class Monetization: NSObject, WKScriptMessageHandler, MARewardedAdDelegate, MAAdDelegate {
    static let shared = Monetization()
    static let noAdsProduct = "com.myriddle.knowledgeislands.noads"

    weak var web: WKWebView?
    private(set) var noAds = UserDefaults.standard.bool(forKey: "islands.noAds")
    private var rewardedAd: MARewardedAd?
    private var interAd: MAInterstitialAd?
    private var pendingRewarded: String?
    private var rewardEarned = false
    private var pendingInter: String?
    private var interShown = false
    private var retry = [String: Int]()

    static let isTestFlight = Bundle.main.appStoreReceiptURL?.lastPathComponent == "sandboxReceipt"

    private func info(_ key: String) -> String {
        (Bundle.main.object(forInfoDictionaryKey: key) as? String ?? "").trimmingCharacters(in: .whitespaces)
    }

    // MARK: App Store country
    // Three-letter country of the player's App Store. The page asks for it when it is ready; the last one is remembered for the next page start.
    static var store: String { UserDefaults.standard.string(forKey: "islands.store") ?? "" }
    private func refreshStore() async {
        guard let code = await Storefront.current?.countryCode else { return }
        UserDefaults.standard.set(code, forKey: "islands.store")
        js("window.ISLANDS_STORE = \(q(code)); window.islandsNative && islandsNative.onStore(\(q(code)))")
    }

    // MARK: start
    func start() {
        Task { await refreshEntitlement(); listenForTransactions() }
        let key = info("AppLovinSdkKey")
        guard !key.isEmpty else { return }
        let cfg = ALSdkInitializationConfiguration(sdkKey: key) { b in
            b.mediationProvider = ALMediationProviderMAX
            // TestFlight builds: AppLovin test ads, so the tester always sees an ad. App Store builds get real ads.
            if Self.isTestFlight {
                var ids = [String]()
                let idfa = ASIdentifierManager.shared().advertisingIdentifier.uuidString
                if idfa != "00000000-0000-0000-0000-000000000000" { ids.append(idfa) }
                if let idfv = UIDevice.current.identifierForVendor?.uuidString { ids.append(idfv) }
                b.testDeviceAdvertisingIdentifiers = ids
            }
        }
        ALSdk.shared().initialize(with: cfg) { [weak self] _ in
            self?.loadRewarded()
            self?.loadInter()
        }
    }

    // ATT prompt. iOS shows it only while the app is active, so ask after launch
    // and again whenever the app becomes active, until the user has answered.
    private var trackingObserver: NSObjectProtocol?
    func requestTracking() {
        guard #available(iOS 14, *) else { return }
        let ask = {
            guard UIApplication.shared.applicationState == .active,
                  ATTrackingManager.trackingAuthorizationStatus == .notDetermined else { return }
            ATTrackingManager.requestTrackingAuthorization { _ in }
        }
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.5, execute: ask)
        guard trackingObserver == nil else { return }
        trackingObserver = NotificationCenter.default.addObserver(forName: UIApplication.didBecomeActiveNotification, object: nil, queue: .main) { _ in
            DispatchQueue.main.asyncAfter(deadline: .now() + 1.0, execute: ask)
        }
    }

    // Opens an https page (privacy policy, support) in Safari instead of inside the game view.
    private func openExternal(_ s: String?) {
        guard let s = s, let u = URL(string: s), u.scheme == "https" else { return }
        DispatchQueue.main.async { UIApplication.shared.open(u) }
    }

    // MARK: JS bridge
    func userContentController(_ uc: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any], let cmd = body["cmd"] as? String else { return }
        let id = body["id"] as? String ?? ""
        switch cmd {
        case "rewarded": showRewarded(id)
        case "inter": showInter(id)
        case "buyNoAds": Task { await buyNoAds(id) }
        case "restore": Task { await restore(id) }
        case "price": Task { await price(id) }
        case "store": Task { await refreshStore() }
        case "open": openExternal(body["url"] as? String)
        default: break
        }
    }

    private func js(_ s: String) {
        DispatchQueue.main.async { self.web?.evaluateJavaScript(s, completionHandler: nil) }
    }
    private func q(_ s: String) -> String {
        let d = try? JSONSerialization.data(withJSONObject: [s]); let a = String(data: d ?? Data(), encoding: .utf8) ?? "[\"\"]"
        return String(a.dropFirst().dropLast())
    }

    // MARK: ads
    private func loadRewarded() {
        let unit = info("IslandsRewardedUnit"); guard !unit.isEmpty else { return }
        if rewardedAd == nil { rewardedAd = MARewardedAd.shared(withAdUnitIdentifier: unit); rewardedAd?.delegate = self }
        rewardedAd?.load()
    }
    private func loadInter() {
        let unit = info("IslandsInterUnit"); guard !unit.isEmpty, !noAds else { return }
        if interAd == nil { interAd = MAInterstitialAd(adUnitIdentifier: unit); interAd?.delegate = self }
        interAd?.load()
    }

    private func showRewarded(_ id: String) {
        DispatchQueue.main.async {
            // no ad unit configured yet (MAX setup pending): give the reward so the game never blocks
            if self.info("IslandsRewardedUnit").isEmpty { self.js("islandsNative.onRewarded(\(self.q(id)), true)"); return }
            guard let ad = self.rewardedAd, ad.isReady else {
                self.js("islandsNative.onRewarded(\(self.q(id)), false)"); self.loadRewarded(); return
            }
            self.pendingRewarded = id; self.rewardEarned = false
            ad.show()
        }
    }
    private func showInter(_ id: String) {
        DispatchQueue.main.async {
            guard !self.noAds, let ad = self.interAd, ad.isReady else { self.js("islandsNative.onInterDone(\(self.q(id)), false)"); self.loadInter(); return }
            self.pendingInter = id; self.interShown = false
            ad.show()
        }
    }

    private func finish(_ ad: MAAd) {
        if ad.format == .rewarded, let id = pendingRewarded {
            pendingRewarded = nil
            js("islandsNative.onRewarded(\(q(id)), \(rewardEarned))")
            loadRewarded()
        } else if ad.format == .interstitial, let id = pendingInter {
            pendingInter = nil
            js("islandsNative.onInterDone(\(q(id)), \(interShown))")
            loadInter()
        }
    }

    func didLoad(_ ad: MAAd) { retry[ad.adUnitIdentifier] = 0 }
    func didFailToLoadAd(forAdUnitIdentifier unit: String, withError error: MAError) {
        let n = min((retry[unit] ?? 0) + 1, 6); retry[unit] = n
        DispatchQueue.main.asyncAfter(deadline: .now() + pow(2, Double(n))) {
            if unit == self.info("IslandsRewardedUnit") { self.loadRewarded() } else { self.loadInter() }
        }
    }
    func didDisplay(_ ad: MAAd) { if ad.format == .interstitial { interShown = true } }
    func didClick(_ ad: MAAd) {}
    func didHide(_ ad: MAAd) { finish(ad) }
    func didFail(toDisplay ad: MAAd, withError error: MAError) { finish(ad) }
    func didRewardUser(for ad: MAAd, with reward: MAReward) { rewardEarned = true }

    // MARK: purchase
    private func setNoAds(_ owned: Bool) {
        noAds = owned
        UserDefaults.standard.set(owned, forKey: "islands.noAds")
    }
    private func refreshEntitlement() async {
        var owned = false
        for await r in Transaction.currentEntitlements {
            if case .verified(let t) = r, t.productID == Self.noAdsProduct, t.revocationDate == nil { owned = true }
        }
        setNoAds(owned)
        js("window.ISLANDS_NOADS = \(owned); window.islandsNative && islandsNative.onNoAds('', \(owned), '')")
    }
    private func listenForTransactions() {
        Task.detached { [weak self] in
            for await r in Transaction.updates {
                if case .verified(let t) = r { await t.finish(); await self?.refreshEntitlement() }
            }
        }
    }
    private func buyNoAds(_ id: String) async {
        do {
            guard let p = try await Product.products(for: [Self.noAdsProduct]).first else {
                js("islandsNative.onNoAds(\(q(id)), false, \(q("Покупка сейчас недоступна. Попробуй позже.")))"); return
            }
            switch try await p.purchase() {
            case .success(let v):
                if case .verified(let t) = v { await t.finish(); setNoAds(true); interAd = nil
                    js("islandsNative.onNoAds(\(q(id)), true, \(q("Реклама отключена. Спасибо!")))") }
                else { js("islandsNative.onNoAds(\(q(id)), false, \(q("Не удалось проверить покупку.")))") }
            case .pending:
                js("islandsNative.onNoAds(\(q(id)), false, \(q("Покупка ждёт подтверждения.")))")
            default:
                js("islandsNative.onNoAds(\(q(id)), false, '')")
            }
        } catch {
            js("islandsNative.onNoAds(\(q(id)), false, \(q("Покупка не прошла. Попробуй позже.")))")
        }
    }
    // local App Store price of «Убрать рекламу» (displayPrice), shown on the Buy button
    private func price(_ id: String) async {
        let p = try? await Product.products(for: [Self.noAdsProduct]).first
        js("islandsNative.onPrice(\(q(id)), \(q(p?.displayPrice ?? "")))")
    }
    private func restore(_ id: String) async {
        try? await AppStore.sync()
        await refreshEntitlement()
        js("islandsNative.onNoAds(\(q(id)), \(noAds), \(q(noAds ? "Покупка восстановлена." : "Покупок не найдено.")))")
    }
}
