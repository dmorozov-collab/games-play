package com.myriddle.knowledgeislands;

import android.app.Activity;
import android.os.Handler;
import android.os.Looper;

import com.yandex.mobile.ads.common.AdError;
import com.yandex.mobile.ads.common.AdRequest;
import com.yandex.mobile.ads.common.AdRequestError;
import com.yandex.mobile.ads.common.ImpressionData;
import com.yandex.mobile.ads.interstitial.InterstitialAd;
import com.yandex.mobile.ads.interstitial.InterstitialAdEventListener;
import com.yandex.mobile.ads.interstitial.InterstitialAdLoadListener;
import com.yandex.mobile.ads.interstitial.InterstitialAdLoader;
import com.yandex.mobile.ads.rewarded.Reward;
import com.yandex.mobile.ads.rewarded.RewardedAd;
import com.yandex.mobile.ads.rewarded.RewardedAdEventListener;
import com.yandex.mobile.ads.rewarded.RewardedAdLoadListener;
import com.yandex.mobile.ads.rewarded.RewardedAdLoader;

/** RuStore: Yandex Mobile Ads only (РСЯ units R-M-…). The SDK initializes itself through its provider. */
final class YandexAds implements Ads {
    private final Handler main = new Handler(Looper.getMainLooper());
    private RewardedAdLoader rewardedLoader;
    private InterstitialAdLoader interLoader;
    private RewardedAd rewarded;
    private InterstitialAd inter;
    private int rRetry, iRetry;
    private boolean noAds;

    @Override
    public void init(Activity a) {
        if (!BuildConfig.YANDEX_REWARDED.isEmpty()) {
            rewardedLoader = new RewardedAdLoader(a.getApplicationContext());
            loadRewarded();
        }
        if (!BuildConfig.YANDEX_INTER.isEmpty()) {
            interLoader = new InterstitialAdLoader(a.getApplicationContext());
            loadInter();
        }
    }

    @Override
    public boolean hasRewarded() { return rewardedLoader != null; }

    @Override
    public void setNoAds(boolean v) { noAds = v; }

    private void loadRewarded() {
        rewardedLoader.loadAd(new AdRequest.Builder(BuildConfig.YANDEX_REWARDED).build(), new RewardedAdLoadListener() {
            @Override public void onAdLoaded(RewardedAd ad) { rewarded = ad; rRetry = 0; }
            @Override public void onAdFailedToLoad(AdRequestError e) {
                rRetry = Math.min(rRetry + 1, 6);
                main.postDelayed(YandexAds.this::loadRewarded, 1000L << rRetry);
            }
        });
    }

    private void loadInter() {
        if (noAds) return;
        interLoader.loadAd(new AdRequest.Builder(BuildConfig.YANDEX_INTER).build(), new InterstitialAdLoadListener() {
            @Override public void onAdLoaded(InterstitialAd ad) { inter = ad; iRetry = 0; }
            @Override public void onAdFailedToLoad(AdRequestError e) {
                iRetry = Math.min(iRetry + 1, 6);
                main.postDelayed(YandexAds.this::loadInter, 1000L << iRetry);
            }
        });
    }

    @Override
    public void showRewarded(Activity a, final RewardCallback cb) {
        final RewardedAd ad = rewarded;
        if (ad == null) { cb.done(false); return; }
        rewarded = null;
        final boolean[] earned = {false};
        final boolean[] done = {false};
        ad.setAdEventListener(new RewardedAdEventListener() {
            private void finish() { if (done[0]) return; done[0] = true; cb.done(earned[0]); loadRewarded(); }
            @Override public void onAdShown() {}
            @Override public void onAdFailedToShow(AdError e) { finish(); }
            @Override public void onAdDismissed() { finish(); }
            @Override public void onAdClicked() {}
            @Override public void onAdImpression(ImpressionData d) {}
            @Override public void onRewarded(Reward r) { earned[0] = true; }
        });
        ad.show(a);
    }

    @Override
    public void showInter(Activity a, final InterCallback doneCb) {
        final InterstitialAd ad = inter;
        if (noAds || ad == null) { doneCb.done(false); return; }
        inter = null;
        final boolean[] done = {false};
        final boolean[] shown = {false};
        ad.setAdEventListener(new InterstitialAdEventListener() {
            private void finish() { if (done[0]) return; done[0] = true; doneCb.done(shown[0]); loadInter(); }
            @Override public void onAdShown() { shown[0] = true; }
            @Override public void onAdFailedToShow(AdError e) { finish(); }
            @Override public void onAdDismissed() { finish(); }
            @Override public void onAdClicked() {}
            @Override public void onAdImpression(ImpressionData d) {}
        });
        ad.show(a);
    }
}
