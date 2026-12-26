package com.myriddle.knowledgeislands;

import android.app.Activity;
import android.os.Handler;
import android.os.Looper;

import com.applovin.mediation.MaxAd;
import com.applovin.mediation.MaxAdListener;
import com.applovin.mediation.MaxError;
import com.applovin.mediation.MaxReward;
import com.applovin.mediation.MaxRewardedAdListener;
import com.applovin.mediation.ads.MaxInterstitialAd;
import com.applovin.mediation.ads.MaxRewardedAd;
import com.applovin.sdk.AppLovinMediationProvider;
import com.applovin.sdk.AppLovinSdk;
import com.applovin.sdk.AppLovinSdkInitializationConfiguration;

/** AppLovin MAX (Google Play, Huawei, Xiaomi). Ad units come from the build (empty until MAX lists the app). */
final class MaxAds implements Ads {
    private final Handler main = new Handler(Looper.getMainLooper());
    private MaxRewardedAd rewarded;
    private MaxInterstitialAd inter;
    private RewardCallback pendingReward;
    private boolean earned;
    private InterCallback pendingInter;
    private boolean interShown;
    private int rewardedRetry, interRetry;
    private boolean noAds;
    private Activity activity;

    @Override
    public void init(Activity a) {
        activity = a;
        if (BuildConfig.MAX_SDK_KEY.isEmpty()) return;
        AppLovinSdkInitializationConfiguration cfg = AppLovinSdkInitializationConfiguration.builder(BuildConfig.MAX_SDK_KEY)
                .setMediationProvider(AppLovinMediationProvider.MAX).build();
        AppLovinSdk.getInstance(a).initialize(cfg, conf -> { loadRewarded(); loadInter(); });
    }

    @Override
    public boolean hasRewarded() { return !BuildConfig.MAX_REWARDED.isEmpty() && !BuildConfig.MAX_SDK_KEY.isEmpty(); }

    @Override
    public void setNoAds(boolean v) { noAds = v; }

    private void loadRewarded() {
        if (!hasRewarded()) return;
        if (rewarded == null) {
            rewarded = MaxRewardedAd.getInstance(BuildConfig.MAX_REWARDED, activity);
            rewarded.setListener(new MaxRewardedAdListener() {
                @Override public void onUserRewarded(MaxAd ad, MaxReward r) { earned = true; }
                @Override public void onAdLoaded(MaxAd ad) { rewardedRetry = 0; }
                @Override public void onAdDisplayed(MaxAd ad) {}
                @Override public void onAdHidden(MaxAd ad) { finishRewarded(); }
                @Override public void onAdClicked(MaxAd ad) {}
                @Override public void onAdLoadFailed(String unit, MaxError e) {
                    rewardedRetry = Math.min(rewardedRetry + 1, 6);
                    main.postDelayed(() -> rewarded.loadAd(), 1000L << rewardedRetry);
                }
                @Override public void onAdDisplayFailed(MaxAd ad, MaxError e) { finishRewarded(); }
            });
        }
        rewarded.loadAd();
    }

    private void finishRewarded() {
        RewardCallback cb = pendingReward;
        pendingReward = null;
        if (cb != null) cb.done(earned);
        rewarded.loadAd();
    }

    private void loadInter() {
        if (BuildConfig.MAX_INTER.isEmpty() || BuildConfig.MAX_SDK_KEY.isEmpty() || noAds) return;
        if (inter == null) {
            inter = new MaxInterstitialAd(BuildConfig.MAX_INTER, activity);
            inter.setListener(new MaxAdListener() {
                @Override public void onAdLoaded(MaxAd ad) { interRetry = 0; }
                @Override public void onAdDisplayed(MaxAd ad) { interShown = true; }
                @Override public void onAdHidden(MaxAd ad) { finishInter(); }
                @Override public void onAdClicked(MaxAd ad) {}
                @Override public void onAdLoadFailed(String unit, MaxError e) {
                    interRetry = Math.min(interRetry + 1, 6);
                    main.postDelayed(() -> inter.loadAd(), 1000L << interRetry);
                }
                @Override public void onAdDisplayFailed(MaxAd ad, MaxError e) { finishInter(); }
            });
        }
        inter.loadAd();
    }

    private void finishInter() {
        InterCallback r = pendingInter;
        pendingInter = null;
        if (r != null) r.done(interShown);
        if (!noAds) inter.loadAd();
    }

    @Override
    public void showRewarded(Activity a, RewardCallback cb) {
        if (rewarded == null || !rewarded.isReady()) { cb.done(false); loadRewarded(); return; }
        pendingReward = cb;
        earned = false;
        rewarded.showAd(a);
    }

    @Override
    public void showInter(Activity a, InterCallback done) {
        if (noAds || inter == null || !inter.isReady()) { done.done(false); if (inter == null) loadInter(); return; }
        pendingInter = done;
        interShown = false;
        inter.showAd(a);
    }
}
