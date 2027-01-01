package com.drjibo.app;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.webkit.WebViewAssetLoader;

import org.json.JSONObject;

import java.io.IOException;
import java.io.InputStream;
import java.net.URLConnection;
import java.util.ArrayList;
import java.util.List;

/**
 * Standalone, crash-proof Dr. Jibo Android shell (v2.3.0).
 *
 * - Properly applies Android 15 edge-to-edge WindowInsets so status/navigation bars never overlap UI.
 * - Handles drjibo://auth-callback?id_token=... (and Chrome intent:// return) with retry confirmation
 *   to complete Google Sign-In seamlessly inside the APK.
 * - Runs the full bundled Dr. Jibo app locally via WebViewAssetLoader with automatic fail-safe to
 *   https://drjibo.vercel.app/.
 * - Supports camera/mic for online video visits and gallery picker for photo/logo uploads.
 */
public class MainActivity extends Activity {
    private static final String APP_HOST = "appassets.androidplatform.net";
    private static final String LOCAL_START_URL = "https://" + APP_HOST + "/index.html";
    private static final String FAILSAFE_URL = "https://drjibo.vercel.app/";

    private static final int REQ_FILE_CHOOSER = 1001;
    private static final int REQ_MEDIA_PERMS = 1002;
    private static final int MAX_AUTH_DELIVERY_ATTEMPTS = 8;

    private FrameLayout rootLayout;
    private WebView webView;
    private ProgressBar progressBar;
    private LinearLayout fallbackView;
    private WebViewAssetLoader assetLoader;

    private ValueCallback<Uri[]> filePathCallback;
    private PermissionRequest pendingWebPermission;
    private boolean usingFailsafe = false;
    private String pendingIdToken = null;
    private boolean pageReady = false;
    private int authDeliveryAttempts = 0;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            getWindow().setStatusBarColor(Color.parseColor("#FAF9F6"));
            getWindow().setNavigationBarColor(Color.parseColor("#FFFFFF"));
        }

        // Light status & nav bar dark icons for crisp readability against #FAF9F6 / #FFFFFF
        try {
            WindowInsetsControllerCompat controller =
                    new WindowInsetsControllerCompat(getWindow(), getWindow().getDecorView());
            controller.setAppearanceLightStatusBars(true);
            controller.setAppearanceLightNavigationBars(true);
        } catch (Throwable ignored) {
        }

        rootLayout = new FrameLayout(this);
        rootLayout.setBackgroundColor(Color.parseColor("#FAF9F6"));

        // Crucial fix for Android 15 (targetSdk 35) edge-to-edge: pad below status bar & above nav bar
        ViewCompat.setOnApplyWindowInsetsListener(rootLayout, (v, windowInsets) -> {
            Insets insets = windowInsets.getInsets(
                    WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()
            );
            v.setPadding(insets.left, insets.top, insets.right, insets.bottom);
            return WindowInsetsCompat.CONSUMED;
        });

        assetLoader = buildAssetLoader();
        initWebView();
        initProgressBar();
        initFallbackView();

        setContentView(rootLayout);
        ViewCompat.requestApplyInsets(rootLayout);

        extractAuthToken(getIntent());

        if (savedInstanceState != null) {
            try {
                webView.restoreState(savedInstanceState);
            } catch (Throwable ignored) {
                loadLocalApp();
            }
        } else {
            loadLocalApp();
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (pendingIdToken != null && pageReady && webView != null) {
            webView.postDelayed(this::deliverPendingAuthToken, 300);
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        if (extractAuthToken(intent)) {
            authDeliveryAttempts = 0;
            deliverPendingAuthToken();
        }
    }

    private boolean extractAuthToken(Intent intent) {
        if (intent == null || intent.getData() == null) return false;
        Uri data = intent.getData();
        if ("drjibo".equalsIgnoreCase(data.getScheme())
                && "auth-callback".equalsIgnoreCase(data.getHost())) {
            String token = data.getQueryParameter("id_token");
            if (token != null && !token.isEmpty()) {
                pendingIdToken = token;
                authDeliveryAttempts = 0;
                Toast.makeText(this, "Signing in to Dr. Jibo…", Toast.LENGTH_SHORT).show();
                return true;
            }
        }
        return false;
    }

    private void deliverPendingAuthToken() {
        if (pendingIdToken == null || webView == null || !pageReady) return;
        final String token = pendingIdToken;
        final String js =
                "(function(){ if (typeof window.__drjiboCompleteGoogleSignIn === 'function') { "
                        + "return String(window.__drjiboCompleteGoogleSignIn("
                        + JSONObject.quote(token)
                        + ")); } return 'pending'; })();";
        webView.post(() -> {
            if (webView == null || pendingIdToken == null) return;
            webView.evaluateJavascript(js, value -> {
                if ("\"ok\"".equals(value)) {
                    pendingIdToken = null;
                    authDeliveryAttempts = 0;
                } else if (pendingIdToken != null && authDeliveryAttempts < MAX_AUTH_DELIVERY_ATTEMPTS) {
                    authDeliveryAttempts++;
                    long delayMs = Math.min(2000L, 400L * authDeliveryAttempts);
                    if (webView != null) {
                        webView.postDelayed(MainActivity.this::deliverPendingAuthToken, delayMs);
                    }
                }
            });
        });
    }

    private WebViewAssetLoader buildAssetLoader() {
        return new WebViewAssetLoader.Builder()
                .setDomain(APP_HOST)
                .addPathHandler("/", path -> {
                    try {
                        String clean = path == null ? "" : path;
                        if (clean.startsWith("/")) clean = clean.substring(1);
                        if (clean.isEmpty()) clean = "index.html";

                        InputStream is = tryOpenAsset("www/" + clean);
                        if (is != null) {
                            return new WebResourceResponse(guessMimeType(clean), "UTF-8", is);
                        }

                        if (!clean.contains(".") || clean.endsWith(".html")) {
                            InputStream indexStream = tryOpenAsset("www/index.html");
                            if (indexStream != null) {
                                return new WebResourceResponse("text/html", "UTF-8", indexStream);
                            }
                        }
                    } catch (Throwable ignored) {
                    }
                    return null;
                })
                .build();
    }

    private InputStream tryOpenAsset(String assetPath) {
        try {
            return getAssets().open(assetPath);
        } catch (IOException e) {
            return null;
        }
    }

    private String guessMimeType(String path) {
        String lower = path.toLowerCase();
        if (lower.endsWith(".html")) return "text/html";
        if (lower.endsWith(".js") || lower.endsWith(".mjs")) return "application/javascript";
        if (lower.endsWith(".css")) return "text/css";
        if (lower.endsWith(".svg")) return "image/svg+xml";
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
        if (lower.endsWith(".webp")) return "image/webp";
        if (lower.endsWith(".json") || lower.endsWith(".webmanifest")) return "application/json";
        if (lower.endsWith(".xml")) return "application/xml";
        String guessed = URLConnection.guessContentTypeFromName(lower);
        return guessed != null ? guessed : "application/octet-stream";
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void initWebView() {
        if (webView != null) {
            try {
                rootLayout.removeView(webView);
                webView.destroy();
            } catch (Throwable ignored) {
            }
        }

        pageReady = false;
        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#FAF9F6"));
        webView.setLayerType(View.LAYER_TYPE_HARDWARE, null);
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);

        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setSupportZoom(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            s.setOffscreenPreRaster(false);
        }

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                if (request != null && request.getUrl() != null && APP_HOST.equals(request.getUrl().getHost())) {
                    return assetLoader.shouldInterceptRequest(request.getUrl());
                }
                return super.shouldInterceptRequest(view, request);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return handleUri(request != null ? request.getUrl() : null);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return handleUri(url != null ? Uri.parse(url) : null);
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                pageReady = true;
                if (progressBar != null) progressBar.setVisibility(View.GONE);
                if (fallbackView != null) fallbackView.setVisibility(View.GONE);
                if (webView != null) webView.setVisibility(View.VISIBLE);

                view.evaluateJavascript("window.__DRJIBO_STANDALONE__ = true;", null);
                // Delay slightly so React's useEffect listener is mounted
                view.postDelayed(MainActivity.this::deliverPendingAuthToken, 450);
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                super.onReceivedError(view, request, error);
                if (request != null && request.isForMainFrame()) {
                    if (!usingFailsafe) {
                        switchToFailsafe();
                    } else {
                        showOfflineFallback();
                    }
                }
            }

            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                runOnUiThread(() -> {
                    initWebView();
                    if (!usingFailsafe) {
                        loadLocalApp();
                    } else {
                        switchToFailsafe();
                    }
                });
                return true;
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onProgressChanged(WebView view, int newProgress) {
                if (progressBar == null) return;
                if (newProgress < 100) {
                    progressBar.setVisibility(View.VISIBLE);
                    progressBar.setProgress(newProgress);
                } else {
                    progressBar.setVisibility(View.GONE);
                }
            }

            @Override
            public boolean onShowFileChooser(
                    WebView view,
                    ValueCallback<Uri[]> filePathCallback,
                    FileChooserParams fileChooserParams
            ) {
                if (MainActivity.this.filePathCallback != null) {
                    MainActivity.this.filePathCallback.onReceiveValue(null);
                }
                MainActivity.this.filePathCallback = filePathCallback;
                try {
                    Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
                    intent.addCategory(Intent.CATEGORY_OPENABLE);
                    intent.setType("image/*");
                    startActivityForResult(Intent.createChooser(intent, "Choose Image"), REQ_FILE_CHOOSER);
                    return true;
                } catch (Throwable e) {
                    MainActivity.this.filePathCallback = null;
                    return false;
                }
            }

            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                if (Build.VERSION.SDK_INT < Build.VERSION_CODES.LOLLIPOP || request == null) return;
                runOnUiThread(() -> {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                        List<String> needed = new ArrayList<>();
                        for (String r : request.getResources()) {
                            if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(r)
                                    && checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
                                needed.add(Manifest.permission.CAMERA);
                            }
                            if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(r)
                                    && checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                                needed.add(Manifest.permission.RECORD_AUDIO);
                            }
                        }
                        if (!needed.isEmpty()) {
                            pendingWebPermission = request;
                            requestPermissions(needed.toArray(new String[0]), REQ_MEDIA_PERMS);
                            return;
                        }
                    }
                    try {
                        request.grant(request.getResources());
                    } catch (Throwable ignored) {
                    }
                });
            }
        });

        rootLayout.addView(webView, 0, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
        ));
    }

    private void initProgressBar() {
        progressBar = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        progressBar.setMax(100);
        progressBar.setVisibility(View.GONE);
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                dp(3),
                Gravity.TOP
        );
        rootLayout.addView(progressBar, lp);
    }

    private void initFallbackView() {
        fallbackView = new LinearLayout(this);
        fallbackView.setOrientation(LinearLayout.VERTICAL);
        fallbackView.setGravity(Gravity.CENTER);
        fallbackView.setPadding(dp(28), dp(28), dp(28), dp(28));
        fallbackView.setBackgroundColor(Color.parseColor("#FAF9F6"));
        fallbackView.setVisibility(View.GONE);

        TextView title = new TextView(this);
        title.setText("Dr. Jibo");
        title.setTextSize(24);
        title.setTextColor(Color.parseColor("#0D7377"));
        title.setGravity(Gravity.CENTER);
        fallbackView.addView(title);

        TextView msg = new TextView(this);
        msg.setText("Switching to offline mode or check your internet connection.\n\nFor emergencies in Bangladesh, call 999.");
        msg.setTextSize(15);
        msg.setTextColor(Color.parseColor("#4A5E61"));
        msg.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams msgLp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
        );
        msgLp.topMargin = dp(12);
        msgLp.bottomMargin = dp(20);
        fallbackView.addView(msg, msgLp);

        Button retryLocal = new Button(this);
        retryLocal.setText("Open Offline App");
        retryLocal.setOnClickListener(v -> loadLocalApp());
        fallbackView.addView(retryLocal);

        Button openBackup = new Button(this);
        openBackup.setText("Open Backup Site (drjibo.vercel.app)");
        openBackup.setOnClickListener(v -> switchToFailsafe());
        LinearLayout.LayoutParams btnLp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
        );
        btnLp.topMargin = dp(10);
        fallbackView.addView(openBackup, btnLp);

        rootLayout.addView(fallbackView, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
        ));
    }

    private void loadLocalApp() {
        usingFailsafe = false;
        if (fallbackView != null) fallbackView.setVisibility(View.GONE);
        if (webView != null) {
            webView.setVisibility(View.VISIBLE);
            webView.loadUrl(LOCAL_START_URL);
        }
    }

    private void switchToFailsafe() {
        usingFailsafe = true;
        if (fallbackView != null) fallbackView.setVisibility(View.GONE);
        if (webView != null) {
            webView.setVisibility(View.VISIBLE);
            webView.loadUrl(FAILSAFE_URL);
        }
    }

    private void showOfflineFallback() {
        if (webView != null) webView.setVisibility(View.GONE);
        if (progressBar != null) progressBar.setVisibility(View.GONE);
        if (fallbackView != null) fallbackView.setVisibility(View.VISIBLE);
    }

    private boolean handleUri(Uri uri) {
        if (uri == null) return false;
        String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase();
        String host = uri.getHost() == null ? "" : uri.getHost().toLowerCase();

        // Handle Google OAuth return deep link directly inside this activity
        if ("drjibo".equals(scheme) && "auth-callback".equals(host)) {
            String token = uri.getQueryParameter("id_token");
            if (token != null && !token.isEmpty()) {
                pendingIdToken = token;
                deliverPendingAuthToken();
            }
            return true;
        }

        // Open explicit external browser links (e.g., Google Sign-In in Chrome)
        if ("1".equals(uri.getQueryParameter("ext"))) {
            try {
                Intent extIntent = new Intent(Intent.ACTION_VIEW, uri);
                extIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(extIntent);
            } catch (Throwable ignored) {
                Toast.makeText(this, "Please install or enable Chrome to sign in with Google.", Toast.LENGTH_LONG).show();
            }
            return true;
        }

        if ("https".equals(scheme)
                && (APP_HOST.equals(host)
                || "drjibo.com".equals(host)
                || "www.drjibo.com".equals(host)
                || "drjibo.vercel.app".equals(host))) {
            return false;
        }

        try {
            Intent intent = new Intent(Intent.ACTION_VIEW, uri);
            startActivity(intent);
        } catch (ActivityNotFoundException ignored) {
        } catch (Throwable ignored) {
        }
        return true;
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_FILE_CHOOSER && filePathCallback != null) {
            Uri[] results = null;
            if (resultCode == Activity.RESULT_OK && data != null && data.getData() != null) {
                results = new Uri[]{data.getData()};
            }
            filePathCallback.onReceiveValue(results);
            filePathCallback = null;
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_MEDIA_PERMS && pendingWebPermission != null) {
            try {
                boolean anyGranted = false;
                for (int r : grantResults) {
                    if (r == PackageManager.PERMISSION_GRANTED) anyGranted = true;
                }
                if (anyGranted) {
                    pendingWebPermission.grant(pendingWebPermission.getResources());
                } else {
                    pendingWebPermission.deny();
                }
            } catch (Throwable ignored) {
            }
            pendingWebPermission = null;
        }
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) {
            try {
                webView.saveState(outState);
            } catch (Throwable ignored) {
            }
        }
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            try {
                webView.destroy();
            } catch (Throwable ignored) {
            }
            webView = null;
        }
        super.onDestroy();
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }
}
