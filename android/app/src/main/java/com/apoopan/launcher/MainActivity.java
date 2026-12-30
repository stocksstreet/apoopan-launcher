package com.apoopan.launcher;

import android.content.Intent;
import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(ApoopanNativePlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);

        // A home screen has nothing behind it, so Back never leaves the app.
        // The web part closes the open sheet or screen instead (src/lib/back.ts).
        getOnBackPressedDispatcher().addCallback(
            this,
            new OnBackPressedCallback(true) {
                @Override
                public void handleOnBackPressed() {
                    sendToWeb("apoopanBack");
                }
            }
        );
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        // The Home button was pressed while the launcher was already open.
        if (Intent.ACTION_MAIN.equals(intent.getAction())) {
            sendToWeb("apoopanHome");
        }
    }

    private void sendToWeb(String event) {
        if (getBridge() != null) {
            getBridge().triggerWindowJSEvent(event);
        }
    }
}
