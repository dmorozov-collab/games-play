package com.myriddle.knowledgeislands;

final class Flavor {
    private static final Ads ADS = new MaxAds();
    private static final Store STORE = new HuaweiStore();
    static Ads ads() { return ADS; }
    static Store store() { return STORE; }
}
