package com.myriddle.knowledgeislands;

import android.annotation.SuppressLint;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.activity.OnBackPressedCallback;
import androidx.appcompat.app.AppCompatActivity;
import androidx.webkit.WebViewAssetLoader;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

/**
 * Native shell for the "Острова знаний" web game (same contract as islands-ios).
 * The bundled web/ folder is served from https://appassets.androidplatform.net/ (offline; localStorage persists
 * for that origin). index.html gets a small script before the game's own scripts: the native flags and a
 * window.webkit.messageHandlers shim, so the web code talks to Android exactly as it talks to the iOS shell.
 */
public class MainActivity extends AppCompatActivity {
    static final String ORIGIN = "https://appassets.androidplatform.net";
    private WebView web;
    private Bridge bridge;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(250, 219, 194));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100); // the layout is designed for 100%; system font size must not break it
        setContentView(web);
        // Target 36: the system no longer calls onBackPressed, so back goes through the dispatcher.
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override public void handleOnBackPressed() { handleBack(); }
        });
        hideBars();

        bridge = new Bridge(this, web);
        web.addJavascriptInterface(bridge, "IslandsAndroid");

        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/", new GamePathHandler())
                .build();
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return loader.shouldInterceptRequest(request.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if (ORIGIN.equals(u.getScheme() + "://" + u.getHost())) return false;
                bridge.openExternal(u.toString()); // anything else leaves the game view
                return true;
            }
        });
        Flavor.ads().init(this);
        Flavor.store().init(this, bridge);
        web.setWebChromeClient(new android.webkit.WebChromeClient() {
            @Override
            public boolean onConsoleMessage(android.webkit.ConsoleMessage m) {
                if (m.messageLevel() == android.webkit.ConsoleMessage.MessageLevel.ERROR)
                    android.util.Log.w("IslandsJS", m.message() + " @" + m.sourceId() + ":" + m.lineNumber());
                return true;
            }
        });
        web.loadUrl(ORIGIN + "/index.html");
        handleLink(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleLink(intent);
    }

    private void handleLink(Intent intent) {
        if (intent == null || intent.getData() == null) return;
        if (!Intent.ACTION_VIEW.equals(intent.getAction())) return;
        bridge.openLink(intent.getData().toString(), 0);
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        Flavor.store().onActivityResult(this, requestCode, resultCode, data);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideBars();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
        Flavor.store().onResume(this);
    }

    @Override
    protected void onPause() {
        if (web != null) web.onPause();
        super.onPause();
    }

    // System back: close an open dialog, else press the screen's own "<" button, else leave the game.
    private void handleBack() {
        web.evaluateJavascript(
                "(function(){var m=document.querySelectorAll('.modal-bg');if(m.length){var b=m[m.length-1].querySelectorAll('.btn');" +
                "if(b.length>1){b[b.length-1].click();return 1}return 2}" +
                "var s=document.querySelectorAll('.screen');var t=s.length?s[s.length-1].querySelector('.topbar > .iconbtn:first-child'):null;" +
                "if(t&&t.offsetParent!==null){t.click();return 1}return 0})()",
                v -> { if ("0".equals(v)) moveTaskToBack(true); });
    }

    @SuppressWarnings("deprecation")
    private void hideBars() {
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                c.hide(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars());
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                    | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    /** Serves assets/web/…; index.html gets the native script injected before its first script tag. */
    private final class GamePathHandler implements WebViewAssetLoader.PathHandler {
        private final Map<String, String> types = new HashMap<>();

        GamePathHandler() {
            types.put("html", "text/html"); types.put("js", "application/javascript"); types.put("css", "text/css");
            types.put("json", "application/json"); types.put("webp", "image/webp"); types.put("png", "image/png");
            types.put("jpg", "image/jpeg"); types.put("jpeg", "image/jpeg"); types.put("svg", "image/svg+xml");
            types.put("gif", "image/gif"); types.put("woff2", "font/woff2"); types.put("woff", "font/woff");
            types.put("ttf", "font/ttf"); types.put("mp3", "audio/mpeg"); types.put("txt", "text/plain");
        }

        @Override
        public WebResourceResponse handle(String path) {
            if (path.isEmpty()) path = "index.html";
            if (path.contains("..")) return null;
            try {
                InputStream in = getAssets().open("web/" + path);
                String ext = path.substring(path.lastIndexOf('.') + 1).toLowerCase();
                String mime = types.containsKey(ext) ? types.get(ext) : "application/octet-stream";
                if (path.equals("index.html")) in = inject(in);
                WebResourceResponse r = new WebResourceResponse(mime, mime.startsWith("text/") || mime.endsWith("javascript") || mime.endsWith("json") ? "utf-8" : null, in);
                Map<String, String> h = new HashMap<>();
                h.put("Cache-Control", "no-cache");
                r.setResponseHeaders(h);
                return r;
            } catch (IOException e) {
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, new ByteArrayInputStream(new byte[0]));
            }
        }

        private InputStream inject(InputStream in) throws IOException {
            ByteArrayOutputStream bo = new ByteArrayOutputStream();
            byte[] buf = new byte[16384];
            int n;
            while ((n = in.read(buf)) > 0) bo.write(buf, 0, n);
            in.close();
            String html = new String(bo.toByteArray(), StandardCharsets.UTF_8);
            String tag = "<script>" + bridge.bootScript() + "</script>";
            int at = html.indexOf("<script");
            if (at < 0) at = html.indexOf("</head>");
            html = at < 0 ? tag + html : html.substring(0, at) + tag + html.substring(at);
            return new ByteArrayInputStream(html.getBytes(StandardCharsets.UTF_8));
        }
    }
}
