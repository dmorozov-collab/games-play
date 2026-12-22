package com.myriddle.knowledgeislands;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import androidx.core.content.FileProvider;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;

/**
 * JS <-> native bridge with the same contract as islands-ios (Monetization.swift, Nearby.swift):
 *   islands {cmd: rewarded|inter|price|buyNoAds|restore|open, id, url} -> islandsNative.onRewarded / onInterDone(id, shown) / onPrice / onNoAds
 *   share   {text, url, image(data URL)}                         -> system share sheet
 *   links   knowledgeislands://… and https://dmorozov-collab.github.io/games-play/islands/#… -> window.IslandsOpenLink(url)
 * Nearby play (MultipeerConnectivity on iOS) has no Android transport yet, so no "nearby" handler is exposed.
 */
public final class Bridge {
    private final Activity activity;
    private final WebView web;
    private final Handler main = new Handler(Looper.getMainLooper());
    private final SharedPreferences prefs;

    Bridge(Activity activity, WebView web) {
        this.activity = activity;
        this.web = web;
        this.prefs = activity.getSharedPreferences("islands", Context.MODE_PRIVATE);
    }

    public boolean noAds() { return prefs.getBoolean("noAds", false); }

    /** Purchase state from the store; tells the page when it changes. */
    public void setNoAds(boolean owned) {
        boolean was = noAds();
        if (owned == was) return;
        prefs.edit().putBoolean("noAds", owned).apply();
        Flavor.ads().setNoAds(owned);
        js("window.ISLANDS_NOADS = " + owned + "; window.islandsNative && islandsNative.onNoAds('', " + owned + ", '')");
    }

    String bootScript() {
        String ver = "Android " + BuildConfig.VERSION_NAME + " (" + BuildConfig.VERSION_CODE + ")";
        return "window.ISLANDS_NATIVE=true;window.ISLANDS_ADS=true;window.ISLANDS_PLATFORM='android';window.ISLANDS_STORE=" + q(BuildConfig.STORE) + ";"
                + "window.ISLANDS_NOADS=" + noAds() + ";window.ISLANDS_APP_VERSION=" + q(ver) + ";"
                + "(function(){function h(n){return{postMessage:function(m){IslandsAndroid.post(n,JSON.stringify(m||{}))}}}"
                + "window.webkit=window.webkit||{};window.webkit.messageHandlers={islands:h('islands'),share:h('share')};})();"
                + (BuildConfig.IAP ? "" : "(function(){var s=document.createElement('style');s.textContent='[data-noads]{display:none!important}';"
                + "(document.head||document.documentElement).appendChild(s);})();");
    }

    @JavascriptInterface
    public void post(final String channel, final String json) {
        main.post(() -> {
            try {
                JSONObject b = new JSONObject(json == null ? "{}" : json);
                if ("islands".equals(channel)) islands(b);
                else if ("share".equals(channel)) share(b);
            } catch (Exception ignored) {
            }
        });
    }

    private void islands(JSONObject b) {
        final String id = b.optString("id", "");
        switch (b.optString("cmd")) {
            case "rewarded":
                if (!Flavor.ads().hasRewarded()) { js("islandsNative.onRewarded(" + q(id) + ", true)"); return; }
                Flavor.ads().showRewarded(activity, ok -> js("islandsNative.onRewarded(" + q(id) + ", " + ok + ")"));
                break;
            case "inter":
                if (noAds()) { js("islandsNative.onInterDone(" + q(id) + ", false)"); return; }
                Flavor.ads().showInter(activity, shown -> js("islandsNative.onInterDone(" + q(id) + ", " + shown + ")"));
                break;
            case "price":
                Flavor.store().price(activity, p -> js("islandsNative.onPrice(" + q(id) + ", " + q(p == null ? "" : p) + ")"));
                break;
            case "buyNoAds":
                Flavor.store().buyNoAds(activity, (owned, msg) -> {
                    if (owned) setNoAds(true);
                    js("islandsNative.onNoAds(" + q(id) + ", " + owned + ", " + q(msg) + ")");
                });
                break;
            case "restore":
                Flavor.store().restore(activity, (owned, msg) -> {
                    if (owned) setNoAds(true);
                    js("islandsNative.onNoAds(" + q(id) + ", " + owned + ", " + q(msg) + ")");
                });
                break;
            case "open":
                String u = b.optString("url", "");
                if (u.startsWith("https://")) openExternal(u);
                break;
            default:
                break;
        }
    }

    void openExternal(String url) {
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            activity.startActivity(i);
        } catch (ActivityNotFoundException ignored) {
        }
    }

    private void share(JSONObject b) {
        String text = b.optString("text", "");
        String url = b.optString("url", "");
        String body = text.isEmpty() ? url : (url.isEmpty() || text.contains(url) ? text : text + "\n" + url);
        Intent send = new Intent(Intent.ACTION_SEND);
        send.putExtra(Intent.EXTRA_TEXT, body);
        send.setType("text/plain");
        String image = b.optString("image", "");
        int comma = image.indexOf(',');
        if (comma > 0) {
            try {
                byte[] data = Base64.decode(image.substring(comma + 1), Base64.DEFAULT);
                File dir = new File(activity.getCacheDir(), "share");
                dir.mkdirs();
                File f = new File(dir, "islands.png");
                FileOutputStream out = new FileOutputStream(f);
                out.write(data);
                out.close();
                Uri uri = FileProvider.getUriForFile(activity, activity.getPackageName() + ".files", f);
                send.putExtra(Intent.EXTRA_STREAM, uri);
                send.setType("image/png");
                send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            } catch (Exception ignored) {
            }
        }
        if (body.isEmpty() && !send.hasExtra(Intent.EXTRA_STREAM)) return;
        try {
            activity.startActivity(Intent.createChooser(send, null));
        } catch (ActivityNotFoundException ignored) {
        }
    }

    /** Links can arrive before the page defines IslandsOpenLink: retry for ~10 s. */
    void openLink(final String url, final int attempt) {
        web.evaluateJavascript("typeof window.IslandsOpenLink === 'function' ? (window.IslandsOpenLink(" + q(url) + "), true) : false", v -> {
            if (!"true".equals(v) && attempt < 40) main.postDelayed(() -> openLink(url, attempt + 1), 250);
        });
    }

    void js(final String s) {
        main.post(() -> web.evaluateJavascript(s, null));
    }

    static String q(String s) {
        String a = new JSONArray().put(s == null ? "" : s).toString();
        return a.substring(1, a.length() - 1);
    }
}
