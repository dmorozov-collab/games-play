package com.myriddle.knowledgeislands;

import android.app.Activity;
import android.content.Intent;

import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;

import java.util.Collections;
import java.util.List;

/** Google Play Billing 8: one non-consumable, "com.myriddle.knowledgeislands.noads". */
final class PlayStore implements Store {
    private BillingClient client;
    private Bridge bridge;
    private Result pending;

    @Override
    public void init(Activity activity, Bridge b) {
        bridge = b;
        client = BillingClient.newBuilder(activity)
                .setListener(this::onPurchases)
                .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
                .enableAutoServiceReconnection()
                .build();
        connect(this::refresh, () -> {});
    }

    private void connect(final Runnable then) {
        connect(then, () -> fail("Покупка сейчас недоступна. Попробуй позже."));
    }

    private void connect(final Runnable then, final Runnable onFail) {
        if (client.isReady()) { then.run(); return; }
        client.startConnection(new BillingClientStateListener() {
            @Override public void onBillingSetupFinished(BillingResult r) {
                if (r.getResponseCode() == BillingClient.BillingResponseCode.OK) bridgeMain(then);
                else bridgeMain(onFail);
            }
            @Override public void onBillingServiceDisconnected() {}
        });
    }

    private void fail(String msg) {
        Result cb = pending;
        pending = null;
        if (cb != null) cb.done(false, msg);
    }

    private static void bridgeMain(Runnable r) { new android.os.Handler(android.os.Looper.getMainLooper()).post(r); }

    private void refresh() {
        if (!client.isReady()) return;
        client.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build(),
                (r, list) -> bridgeMain(() -> {
                    if (r.getResponseCode() != BillingClient.BillingResponseCode.OK) return;
                    boolean owned = false;
                    for (Purchase p : list) if (handle(p)) owned = true;
                    bridge.setNoAds(owned);
                }));
    }

    /** true if the purchase grants "no ads" now (acknowledges it if needed). */
    private boolean handle(Purchase p) {
        if (!p.getProducts().contains(NO_ADS) || p.getPurchaseState() != Purchase.PurchaseState.PURCHASED) return false;
        if (!p.isAcknowledged()) {
            client.acknowledgePurchase(AcknowledgePurchaseParams.newBuilder().setPurchaseToken(p.getPurchaseToken()).build(), r -> {});
        }
        return true;
    }

    private void onPurchases(BillingResult r, List<Purchase> list) {
        bridgeMain(() -> {
            int code = r.getResponseCode();
            if (code == BillingClient.BillingResponseCode.OK && list != null) {
                boolean owned = false, waiting = false;
                for (Purchase p : list) {
                    if (handle(p)) owned = true;
                    else if (p.getProducts().contains(NO_ADS) && p.getPurchaseState() == Purchase.PurchaseState.PENDING) waiting = true;
                }
                if (owned) { bridge.setNoAds(true); Result cb = pending; pending = null; if (cb != null) cb.done(true, "Реклама отключена. Спасибо!"); }
                else if (waiting) fail("Покупка ждёт подтверждения.");
                else fail("");
            } else if (code == BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED) {
                bridge.setNoAds(true);
                Result cb = pending; pending = null;
                if (cb != null) cb.done(true, "Покупка восстановлена.");
            } else if (code == BillingClient.BillingResponseCode.USER_CANCELED) {
                fail("");
            } else {
                fail("Покупка не прошла. Попробуй позже.");
            }
        });
    }

    @Override
    public void buyNoAds(final Activity activity, Result cb) {
        if (pending != null) { cb.done(false, ""); return; }
        pending = cb;
        connect(() -> client.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder().setProductList(Collections.singletonList(
                QueryProductDetailsParams.Product.newBuilder().setProductId(NO_ADS).setProductType(BillingClient.ProductType.INAPP).build())).build(),
                (r, res) -> bridgeMain(() -> {
                    List<ProductDetails> details = res.getProductDetailsList();
                    if (r.getResponseCode() != BillingClient.BillingResponseCode.OK || details.isEmpty()) {
                        fail("Покупка сейчас недоступна. Попробуй позже.");
                        return;
                    }
                    BillingFlowParams flow = BillingFlowParams.newBuilder().setProductDetailsParamsList(Collections.singletonList(
                            BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(details.get(0)).build())).build();
                    BillingResult started = client.launchBillingFlow(activity, flow);
                    if (started.getResponseCode() != BillingClient.BillingResponseCode.OK) onPurchases(started, null);
                })));
    }

    @Override
    public void price(Activity activity, final PriceCallback cb) {
        connect(() -> client.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder().setProductList(Collections.singletonList(
                QueryProductDetailsParams.Product.newBuilder().setProductId(NO_ADS).setProductType(BillingClient.ProductType.INAPP).build())).build(),
                (r, res) -> bridgeMain(() -> {
                    List<ProductDetails> details = res.getProductDetailsList();
                    ProductDetails.OneTimePurchaseOfferDetails o = r.getResponseCode() == BillingClient.BillingResponseCode.OK && !details.isEmpty()
                            ? details.get(0).getOneTimePurchaseOfferDetails() : null;
                    cb.done(o == null ? "" : o.getFormattedPrice());
                })));
    }

    @Override
    public void restore(Activity activity, final Result cb) {
        connect(() -> client.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build(),
                (r, list) -> bridgeMain(() -> {
                    boolean owned = false;
                    if (r.getResponseCode() == BillingClient.BillingResponseCode.OK) for (Purchase p : list) if (handle(p)) owned = true;
                    if (owned) bridge.setNoAds(true);
                    cb.done(owned, owned ? "Покупка восстановлена." : "Покупок не найдено.");
                })), () -> cb.done(false, "Покупка сейчас недоступна. Попробуй позже."));
    }

    @Override
    public void onActivityResult(Activity activity, int requestCode, int resultCode, Intent data) {}

    @Override
    public void onResume(Activity activity) { refresh(); }
}
