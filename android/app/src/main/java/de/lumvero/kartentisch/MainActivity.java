package de.lumvero.kartentisch;

import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import android.widget.FrameLayout;
import android.widget.TextView;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import com.getcapacitor.BridgeActivity;
import java.util.Collections;

public class MainActivity extends BridgeActivity {
    private View privacyCover;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // Datenschutz: keine Vorschau des Tisches (Handkarten) in der Übersicht der zuletzt genutzten Apps.
        // Ab Android 13 verfügbar; Bildschirmfotos bleiben erlaubt. Zusätzlich deckt eine einfarbige Fläche
        // den Tisch ab, sobald die App den Fokus verliert (der Launcher zeigt sonst teils eine Live-Kachel).
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            setRecentsScreenshotEnabled(false);
        }
        FrameLayout cover = new FrameLayout(this);
        cover.setBackgroundColor(Color.rgb(0x1d, 0x34, 0x46));
        TextView label = new TextView(this);
        label.setText("Lumvero Kartentisch");
        label.setTextColor(Color.rgb(0xf2, 0xf2, 0xf2));
        label.setTextSize(22);
        cover.addView(label, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.CENTER));
        cover.setVisibility(View.GONE);
        cover.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
        addContentView(cover, new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        privacyCover = cover;

        // Zurück-Taste: erst in der App zurück (Partie/Dialog -> Übersicht), erst auf der Übersicht verlassen.
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView wv = getBridge() != null ? getBridge().getWebView() : null;
                if (wv != null && wv.canGoBack()) {
                    wv.goBack();
                } else {
                    setEnabled(false);
                    getOnBackPressedDispatcher().onBackPressed();
                    setEnabled(true);
                }
            }
        });

        // Testumgebung: "adb shell am start -n de.lumvero.kartentisch/.MainActivity -e lkTestSeed <Zahl>"
        // mischt neue Partien mit festem Seed (reproduzierbare automatisierte Partien). Ohne Extra: normal zufällig.
        String raw = getIntent() != null ? getIntent().getStringExtra("lkTestSeed") : null;
        if (raw != null && raw.matches("\\d{1,10}") && WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
            long seed = Long.parseLong(raw) & 0xffffffffL;
            WebViewCompat.addDocumentStartJavaScript(getBridge().getWebView(), "window.__LK_TEST_SEED=" + seed + ";", Collections.singleton("*"));
            getBridge().getWebView().reload();
        }
    }

    private void cover(boolean on) {
        if (privacyCover == null) return;
        privacyCover.setVisibility(on ? View.VISIBLE : View.GONE);
        if (on) privacyCover.bringToFront();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (!hasFocus) cover(true);
        else cover(false);
    }

    @Override
    public void onPause() {
        cover(true);
        super.onPause();
    }

    @Override
    public void onResume() {
        super.onResume();
        if (hasWindowFocus()) cover(false);
    }
}
