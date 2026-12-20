package com.unity3d.player;

import android.app.Activity;

/**
 * Stand-in for Unity's UnityPlayer: the Huawei / Xiaomi IAP bridges (shared with the Unity games) reach
 * UnityPlayer.currentActivity and UnityPlayer.UnitySendMessage by reflection; here they land in the shell.
 */
public final class UnityPlayer {
    public static Activity currentActivity;

    public interface Receiver { void onMessage(String json); }

    public static volatile Receiver receiver;

    private UnityPlayer() {}

    public static void UnitySendMessage(String object, String method, String message) {
        Receiver r = receiver;
        if (r != null) r.onMessage(message);
    }
}
