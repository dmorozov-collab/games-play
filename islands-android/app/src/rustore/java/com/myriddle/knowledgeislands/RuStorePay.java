package com.myriddle.knowledgeislands;

import android.app.Activity;
import android.content.Intent;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;

import java.lang.reflect.Field;
import java.lang.reflect.InvocationHandler;
import java.lang.reflect.Method;
import java.lang.reflect.Proxy;
import java.util.List;

/**
 * RuStore Pay 11.2 through RuStore's own Java wrapper (ru.rustore.unitysdk.payclient, Java 8 classes).
 * Everything is reached by reflection: the Pay SDK model classes are Java 17 class files, which the JDK 11 javac of
 * this toolchain cannot read; D8 still dexes them. One-step payment, product "com.myriddle.knowledgeislands.noads".
 */
final class RuStorePay implements Store {
    private static final String TAG = "IslandsRuStore";
    private static final String W = "ru.rustore.unitysdk.payclient.";
    private final Handler main = new Handler(Looper.getMainLooper());
    private Bridge bridge;
    private static Activity current;

    @Override
    public void init(Activity activity, Bridge b) {
        bridge = b;
        current = activity;
        try {
            Class<?> providerType = Class.forName("ru.rustore.unitysdk.core.IActivityProvider");
            Object provider = Proxy.newProxyInstance(providerType.getClassLoader(), new Class<?>[]{providerType}, (p, m, a) -> {
                if ("getCurrentActivity".equals(m.getName())) return current;
                return basics(p, m, a);
            });
            Class<?> pp = Class.forName("ru.rustore.unitysdk.core.PlayerProvider");
            Object inst = pp.getField("INSTANCE").get(null);
            pp.getMethod("setExternalProvider", providerType).invoke(inst, provider);
        } catch (Throwable t) {
            Log.e(TAG, "activity provider", t);
        }
        refresh(null);
    }

    private static Object client() throws Exception {
        Class<?> c = Class.forName(W + "RuStoreUnityPayClient");
        return c.getField("INSTANCE").get(null);
    }

    private static Object basics(Object proxy, Method m, Object[] a) {
        switch (m.getName()) {
            case "equals": return a != null && a.length == 1 && proxy == a[0];
            case "hashCode": return System.identityHashCode(proxy);
            case "toString": return "IslandsRuStoreListener";
            default: return null;
        }
    }

    private interface Done { void on(Object result, Throwable error); }

    private Object listener(String type, final Done done) throws Exception {
        Class<?> t = Class.forName(W + "callbacks." + type);
        return Proxy.newProxyInstance(t.getClassLoader(), new Class<?>[]{t}, new InvocationHandler() {
            @Override
            public Object invoke(Object proxy, Method m, Object[] a) {
                String n = m.getName();
                if ("OnSuccess".equals(n)) { final Object r = a == null || a.length == 0 ? null : a[0]; main.post(() -> done.on(r, null)); return null; }
                if ("OnFailure".equals(n)) { final Throwable e = (Throwable) a[0]; main.post(() -> done.on(null, e)); return null; }
                return basics(proxy, m, a);
            }
        });
    }

    /** Field of a Kotlin model object; unwraps value classes (objects with a single "value" field). */
    static Object field(Object o, String name) {
        if (o == null) return null;
        for (Class<?> c = o.getClass(); c != null && c != Object.class; c = c.getSuperclass()) {
            try {
                Field f = c.getDeclaredField(name);
                f.setAccessible(true);
                Object v = f.get(o);
                if (v != null && !(v instanceof String) && !(v instanceof Number) && !(v instanceof Enum) && !(v instanceof Boolean)) {
                    Object inner = field(v, "value");
                    if (inner != null) return inner;
                }
                return v;
            } catch (NoSuchFieldException ignored) {
            } catch (Throwable t) {
                return null;
            }
        }
        return null;
    }

    private static boolean ownsNoAds(List<?> purchases) {
        if (purchases == null) return false;
        for (Object p : purchases) {
            if (!NO_ADS.equals(String.valueOf(field(p, "productId")))) continue;
            String st = String.valueOf(field(p, "status"));
            if ("CONFIRMED".equals(st) || "PAID".equals(st)) return true;
        }
        return false;
    }

    private void refresh(final Result cb) {
        try {
            Object c = client();
            Method m = c.getClass().getMethod("getPurchases", String.class, String.class, String.class, Class.forName(W + "callbacks.PurchasesResponseListener"));
            m.invoke(c, null, null, null, listener("PurchasesResponseListener", (r, e) -> {
                if (e != null) {
                    Log.w(TAG, "getPurchases: " + e);
                    if (cb != null) cb.done(false, describe(e));
                    return;
                }
                boolean owned = ownsNoAds((List<?>) r);
                bridge.setNoAds(owned);
                if (cb != null) cb.done(owned, owned ? "Покупка восстановлена." : "Покупок не найдено.");
            }));
        } catch (Throwable t) {
            Log.e(TAG, "getPurchases", t);
            if (cb != null) cb.done(false, "Покупка сейчас недоступна. Попробуй позже.");
        }
    }

    private static String describe(Throwable e) {
        String n = e.getClass().getSimpleName();
        if (n.contains("Cancel")) return "";
        if (n.contains("NotInstalled")) return "Для покупки нужен RuStore.";
        if (n.contains("Authoriz") || n.contains("Unauthorized")) return "Войди в RuStore, чтобы покупать в игре.";
        return "Покупка не прошла. Попробуй позже.";
    }

    @Override
    public void buyNoAds(Activity activity, final Result cb) {
        current = activity;
        try {
            Object c = client();
            Method m = null;
            for (Method x : c.getClass().getMethods()) if ("purchase".equals(x.getName()) && x.getParameterTypes().length == 10) m = x;
            if (m == null) throw new NoSuchMethodException("purchase");
            m.invoke(c, NO_ADS, null, null, null, 1, null, "ONE_STEP", "LIGHT",
                    listener("ProductPurchaseResultListener", (r, e) -> {
                        if (e != null) { cb.done(false, describe(e)); return; }
                        bridge.setNoAds(true);
                        cb.done(true, "Реклама отключена. Спасибо!");
                    }), null);
        } catch (Throwable t) {
            Log.e(TAG, "purchase", t);
            cb.done(false, "Покупка сейчас недоступна. Попробуй позже.");
        }
    }

    @Override
    public void restore(Activity activity, Result cb) { current = activity; refresh(cb); }

    /** Product.amountLabel is RuStore's formatted price, e.g. "149 ₽". */
    @Override
    public void price(Activity activity, final PriceCallback cb) {
        try {
            Object c = client();
            Method m = c.getClass().getMethod("getProducts", String[].class, Class.forName(W + "callbacks.ProductsResponseListener"));
            m.invoke(c, new String[]{NO_ADS}, listener("ProductsResponseListener", (r, e) -> {
                String label = "";
                if (e == null && r instanceof List) for (Object p : (List<?>) r) {
                    if (!NO_ADS.equals(String.valueOf(field(p, "productId")))) continue;
                    Object l = field(p, "amountLabel");
                    if (l != null) label = String.valueOf(l);
                }
                if (e != null) Log.w(TAG, "getProducts: " + e);
                cb.done(label);
            }));
        } catch (Throwable t) {
            Log.e(TAG, "getProducts", t);
            cb.done("");
        }
    }

    @Override
    public void onActivityResult(Activity activity, int requestCode, int resultCode, Intent data) {}

    @Override
    public void onResume(Activity activity) { current = activity; }

    /** Hands the payment app's return deep link to the SDK. */
    static void proceedIntent(Intent intent) {
        try {
            Object c = client();
            c.getClass().getMethod("proceedIntent", Intent.class).invoke(c, intent);
        } catch (Throwable t) {
            Log.e(TAG, "proceedIntent", t);
        }
    }
}
