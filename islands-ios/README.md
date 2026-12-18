# Острова знаний — iOS shell

Native WKWebView shell around `../islands` (offline, all files bundled, progress in localStorage).

## First TestFlight build (on the Mac)
1. `brew install xcodegen` (once).
2. App Store Connect: register bundle id `com.myriddle.knowledgeislands` and create the app
   «Острова знаний» (primary language Russian, SKU `knowledgeislands`). The ASC API cannot create
   app records; do it in the web UI.
3. `cd games-play/islands-ios && DEVELOPMENT_TEAM=<team id> ASC_KEY_ID=... ASC_ISSUER_ID=... ASC_KEY_PATH=... ./build.sh 1 --upload`
4. In TestFlight add the internal tester group, wait for processing, install on iPhone.

Build number = first arg; bump each upload. Version = MARKETING_VERSION in project.yml.
Ads: currently stubs inside the web game (window.ISLANDS_NATIVE is true in the shell);
AppLovin MAX bridge comes in a later build.
