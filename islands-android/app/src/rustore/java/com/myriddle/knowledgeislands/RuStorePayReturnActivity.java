package com.myriddle.knowledgeislands;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;

/** Receives the return deep link from the RuStore payment sheet, then brings the game back. */
public class RuStorePayReturnActivity extends Activity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (savedInstanceState == null) RuStorePay.proceedIntent(getIntent());
        if (isTaskRoot()) {
            Intent i = new Intent(this, MainActivity.class);
            i.addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            startActivity(i);
        }
        finish();
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        RuStorePay.proceedIntent(intent);
    }
}
