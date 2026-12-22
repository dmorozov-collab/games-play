package com.myriddle.knowledgeislands;

import android.app.Activity;

/** Full-screen ads of one store flavor. Callbacks run on the main thread. */
public interface Ads {
    interface RewardCallback { void done(boolean earned); }
    /** shown: an ad was actually on screen (false: none was ready, the game keeps its count and tries again). */
    interface InterCallback { void done(boolean shown); }

    void init(Activity activity);

    /** No rewarded unit configured yet: the game gives the reward without a video (same rule as iOS). */
    boolean hasRewarded();

    void showRewarded(Activity activity, RewardCallback cb);

    void showInter(Activity activity, InterCallback done);

    void setNoAds(boolean noAds);
}
