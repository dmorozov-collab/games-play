package com.myriddle.knowledgeislands;

import android.app.Activity;
import android.content.Intent;

import com.gamelib.huaweiiap.HuaweiIapBridge;
import com.unity3d.player.UnityPlayer;

import org.json.JSONObject;

/** HMS IAP through HuaweiIapBridge (shared with the Unity games). Non-consumable: priceType 1, nothing to consume. */
final class HuaweiStore extends BridgeStore {
    private static final int NON_CONSUMABLE = 1;
    private static final int PURCHASED = 0; // InAppPurchaseData.PurchaseState.PURCHASED

    @Override
    public void init(Activity activity, Bridge b) {
        bridge = b;
        UnityPlayer.currentActivity = activity;
        UnityPlayer.receiver = this::deliver;
        HuaweiIapBridge.configure("islands", "huawei", BuildConfig.HUAWEI_IAP_KEY);
        // No sign-in prompt at start: only check silently, read purchases if IAP is ready.
        HuaweiIapBridge.isEnvReady(expect(o -> { if (o.optBoolean("ok")) owned(null); }), false);
    }

    private void owned(final Result cb) {
        HuaweiIapBridge.obtainOwnedPurchases(expect(o -> {
            boolean ok = o.optBoolean("ok");
            boolean owned = ok && ownsNoAds(o, PURCHASED);
            if (ok) bridge.setNoAds(owned);
            if (cb != null) cb.done(owned, !ok ? message(o) : owned ? "Покупка восстановлена." : "Покупок не найдено.");
        }), NON_CONSUMABLE);
    }

    private static String message(JSONObject o) {
        switch (o.optString("status")) {
            case "notLoggedIn": return "Войди в HUAWEI ID, чтобы покупать в игре.";
            case "areaNotSupported": return "Покупки в твоей стране пока недоступны.";
            case "hmsUnavailable": return "Нужны службы HMS Core.";
            case "netError": return "Нет связи. Попробуй позже.";
            default: return "Покупка сейчас недоступна. Попробуй позже.";
        }
    }

    @Override
    public void buyNoAds(final Activity activity, final Result cb) {
        UnityPlayer.currentActivity = activity;
        HuaweiIapBridge.isEnvReady(expect(env -> {
            if (!env.optBoolean("ok")) { cb.done(false, "cancel".equals(env.optString("status")) ? "" : message(env)); return; }
            HuaweiIapBridge.purchase(expect(o -> {
                String status = o.optString("status");
                if ("success".equals(status) || "owned".equals(status) || ownsNoAds(o, PURCHASED))
                    cb.done(true, "owned".equals(status) ? "Покупка восстановлена." : "Реклама отключена. Спасибо!");
                else if ("cancel".equals(status)) cb.done(false, "");
                else if ("pending".equals(status)) cb.done(false, "Покупка ждёт подтверждения.");
                else cb.done(false, "Покупка не прошла. Попробуй позже.");
            }), NO_ADS, NON_CONSUMABLE, "");
        }), true);
    }

    @Override
    public void restore(Activity activity, final Result cb) {
        UnityPlayer.currentActivity = activity;
        HuaweiIapBridge.isEnvReady(expect(env -> {
            if (!env.optBoolean("ok")) { cb.done(false, "cancel".equals(env.optString("status")) ? "" : message(env)); return; }
            owned(cb);
        }), true);
    }

    /** Price only when HMS IAP is already usable: no sign-in prompt just to show it. */
    @Override
    public void price(Activity activity, final PriceCallback cb) {
        UnityPlayer.currentActivity = activity;
        HuaweiIapBridge.isEnvReady(expect(env -> {
            if (!env.optBoolean("ok")) { cb.done(""); return; }
            HuaweiIapBridge.obtainProductInfo(expect(o -> {
                org.json.JSONArray ps = o.optJSONArray("products");
                String price = "";
                for (int i = 0; ps != null && i < ps.length(); i++) {
                    JSONObject p = ps.optJSONObject(i);
                    if (p != null && NO_ADS.equals(p.optString("productId"))) price = p.optString("price");
                }
                cb.done(price);
            }), NON_CONSUMABLE, NO_ADS);
        }), false);
    }

    @Override
    public void onActivityResult(Activity activity, int requestCode, int resultCode, Intent data) {}

    @Override
    public void onResume(Activity activity) { UnityPlayer.currentActivity = activity; }
}
