package com.myriddle.knowledgeislands;

import android.app.Activity;
import android.content.Intent;

/** A store flavor without the purchase (Xiaomi: no Mi payments profile). The button is hidden through BuildConfig.IAP. */
final class NoStore implements Store {
    @Override public void init(Activity activity, Bridge bridge) {}
    @Override public void buyNoAds(Activity activity, Result cb) { cb.done(false, "Покупка недоступна в этой версии."); }
    @Override public void restore(Activity activity, Result cb) { cb.done(false, ""); }
    @Override public void onActivityResult(Activity activity, int requestCode, int resultCode, Intent data) {}
    @Override public void onResume(Activity activity) {}
}
