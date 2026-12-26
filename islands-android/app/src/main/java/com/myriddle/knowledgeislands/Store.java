package com.myriddle.knowledgeislands;

import android.app.Activity;
import android.content.Intent;

/** The "Убрать рекламу" purchase in one store flavor. */
public interface Store {
    String NO_ADS = "com.myriddle.knowledgeislands.noads";

    interface Result { void done(boolean owned, String message); }
    interface PriceCallback { void done(String price); }

    /** Connects and re-reads ownership; reports changes through bridge.setNoAds. */
    void init(Activity activity, Bridge bridge);

    void buyNoAds(Activity activity, Result cb);

    void restore(Activity activity, Result cb);

    /** Local store price of the purchase, formatted for the player ("" when unknown or no purchase). */
    default void price(Activity activity, PriceCallback cb) { cb.done(""); }

    void onActivityResult(Activity activity, int requestCode, int resultCode, Intent data);

    void onResume(Activity activity);
}
