package com.myriddle.knowledgeislands;

import android.app.Activity;
import android.content.Intent;

import com.gamelib.xiaomiiap.XiaomiIapBridge;
import com.unity3d.player.UnityPlayer;

import org.json.JSONArray;
import org.json.JSONObject;

/** Xiaomi GetApps billing through XiaomiIapBridge (shared with the Unity games; per-user obfuscatedAccountId inside). */
final class XiaomiStore extends BridgeStore {
    private static final int PURCHASED = 1;

    @Override
    public void init(Activity activity, Bridge b) {
        bridge = b;
        UnityPlayer.currentActivity = activity;
        UnityPlayer.receiver = this::deliver;
        XiaomiIapBridge.configure("islands", "xiaomi", BuildConfig.XIAOMI_APP_ID, false);
        refresh(null);
    }

    private void refresh(final Result cb) {
        XiaomiIapBridge.queryPurchases(expect(o -> {
            boolean owned = o.optBoolean("ok") && ownsNoAds(o, PURCHASED);
            acknowledgeAll(o);
            if (o.optBoolean("ok")) bridge.setNoAds(owned);
            if (cb != null) cb.done(owned, !o.optBoolean("ok") ? "Покупка сейчас недоступна. Попробуй позже."
                    : owned ? "Покупка восстановлена." : "Покупок не найдено.");
        }));
    }

    private void acknowledgeAll(JSONObject o) {
        JSONArray ps = o.optJSONArray("purchases");
        if (ps == null) return;
        for (int i = 0; i < ps.length(); i++) {
            JSONObject p = ps.optJSONObject(i);
            if (p != null && NO_ADS.equals(p.optString("productId")) && p.optInt("purchaseState") == PURCHASED && !p.optBoolean("acknowledged"))
                XiaomiIapBridge.acknowledge(expect(r -> {}), p.optString("purchaseToken"));
        }
    }

    @Override
    public void buyNoAds(Activity activity, final Result cb) {
        UnityPlayer.currentActivity = activity;
        XiaomiIapBridge.purchase(expect(o -> {
            String status = o.optString("status");
            boolean owned = ownsNoAds(o, PURCHASED) || "owned".equals(status);
            acknowledgeAll(o);
            if (owned) cb.done(true, "owned".equals(status) ? "Покупка восстановлена." : "Реклама отключена. Спасибо!");
            else if ("cancel".equals(status)) cb.done(false, "");
            else if (ownsNoAds(o, 2)) cb.done(false, "Покупка ждёт подтверждения.");
            else cb.done(false, "Покупка не прошла. Попробуй позже.");
        }), NO_ADS, "");
    }

    @Override
    protected void onUnsolicited(JSONObject o) {
        // e.g. a pending payment that completed later
        if (ownsNoAds(o, PURCHASED)) { acknowledgeAll(o); bridge.setNoAds(true); }
    }

    @Override
    public void restore(Activity activity, Result cb) { refresh(cb); }

    @Override
    public void onActivityResult(Activity activity, int requestCode, int resultCode, Intent data) {}

    @Override
    public void onResume(Activity activity) { UnityPlayer.currentActivity = activity; }
}
