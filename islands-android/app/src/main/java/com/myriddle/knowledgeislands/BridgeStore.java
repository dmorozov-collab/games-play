package com.myriddle.knowledgeislands;

import android.os.Handler;
import android.os.Looper;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.HashMap;
import java.util.Map;

/** Base for stores driven by a request-id bridge that answers with one JSON message per request. */
abstract class BridgeStore implements Store {
    interface Reply { void on(JSONObject o); }

    private final Handler main = new Handler(Looper.getMainLooper());
    private final Map<Integer, Reply> waiting = new HashMap<>();
    private int seq = 1;
    protected Bridge bridge;

    protected int expect(Reply r) {
        int id = ++seq;
        waiting.put(id, r);
        return id;
    }

    /** Called with every bridge message (any thread). */
    protected void deliver(final String json) {
        main.post(() -> {
            try {
                JSONObject o = new JSONObject(json);
                Reply r = waiting.remove(o.optInt("requestId", 0));
                if (r != null) r.on(o);
                else onUnsolicited(o);
            } catch (Exception ignored) {
            }
        });
    }

    protected void onUnsolicited(JSONObject o) {}

    protected static boolean ownsNoAds(JSONObject o, int purchasedState) {
        JSONArray ps = o.optJSONArray("purchases");
        if (ps == null) return false;
        for (int i = 0; i < ps.length(); i++) {
            JSONObject p = ps.optJSONObject(i);
            if (p == null) continue;
            JSONObject parsed = p.optJSONObject("parsed");
            JSONObject src = parsed != null ? parsed : p;
            if (NO_ADS.equals(src.optString("productId")) && src.optInt("purchaseState", -1) == purchasedState) return true;
        }
        return false;
    }
}
