package com.myriddle.knowledgeislands;

import android.app.Activity;

/** Full-screen ads of one store flavor. Callbacks run on the main thread. */
public interface Ads {
    interface RewardCallback { void done(boolean earned); }

    void init(Activity activity);

    /** No rewarded unit configured yet: the game gives the reward without a video (same rule as iOS). */
    boolean hasRewarded();

    void showRewarded(Activity activity, RewardCallback cb);

    void showInter(Activity activity, Runnable done);

    void setNoAds(boolean noAds);
}
