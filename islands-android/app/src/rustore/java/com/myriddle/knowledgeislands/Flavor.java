package com.myriddle.knowledgeislands;

final class Flavor {
    private static final Ads ADS = new YandexAds();
    private static final Store STORE = new RuStorePay();
    static Ads ads() { return ADS; }
    static Store store() { return STORE; }
}
