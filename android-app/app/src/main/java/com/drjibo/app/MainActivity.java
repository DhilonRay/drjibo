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

import androidx.webkit.WebViewAssetLoader;

import java.io.IOException;
import java.io.InputStream;
import java.net.URLConnection;
import java.util.ArrayList;
import java.util.List;

/**
 * Standalone, crash-proof Dr. Jibo Android shell.
 *
 * 1) Runs the FULL bundled Dr. Jibo app locally via WebViewAssetLoader
 *    (https://appassets.androidplatform.net/) so it works even offline or without the website.
 * 2) Keeps https://drjibo.vercel.app/ as an automatic fail-safe URL if the local bundle
 *    ever encounters an unexpected load or WebView renderer issue.
 * 3) Supports camera/mic for online video visits and file chooser for doctor/logo uploads.
 * 4) Tuned for smooth, low-RAM performance on budget Android devices (API 21+).
 */
public class MainActivity extends Activity {
    private static final String APP_HOST = "appassets.androidplatform.net";
    private static final String LOCAL_START_URL = "https://" + APP_HOST + "/index.html";
    private static final String FAILSAFE_URL = "https://drjibo.vercel.app/";

    private static final int REQ_FILE_CHOOSER = 1001;
    private static final int REQ_MEDIA_PERMS = 1002;

    private FrameLayout rootLayout;
    private WebView webView;
    private ProgressBar progressBar;
    private LinearLayout fallbackView;
    private WebViewAssetLoader assetLoader;

    private ValueCallback<Uri[]> filePathCallback;
    private PermissionRequest pendingWebPermission;
    private boolean usingFailsafe = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            getWindow().setStatusBarColor(Color.parseColor("#0D7377"));
            getWindow().setNavigationBarColor(Color.parseColor("#FAF9F6"));
        }

        rootLayout = new FrameLayout(this);
        rootLayout.setBackgroundColor(Color.parseColor("#FAF9F6"));

        assetLoader = buildAssetLoader();
        initWebView();
        initProgressBar();
        initFallbackView();

        setContentView(rootLayout);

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

    private WebViewAssetLoader buildAssetLoader() {
        return new WebViewAssetLoader.Builder()
                .setDomain(APP_HOST)
                .addPathHandler("/", path -> {
                    try {
                        String clean = path == null ? "" : path;
                        if (clean.startsWith("/")) clean = clean.substring(1);
                        if (clean.isEmpty()) clean = "index.html";

                        // Try exact bundled asset first
                        InputStream is = tryOpenAsset("www/" + clean);
                        if (is != null) {
                            return new WebResourceResponse(guessMimeType(clean), "UTF-8", is);
                        }

                        // SPA fallback: route paths like /doctors, /assistant, /admin -> index.html
                        if (!clean.contains(".") || clean.endsWith(".html")) {
                            InputStream indexStream = tryOpenAsset("www/index.html");
                            if (indexStream != null) {
                                return new WebResourceResponse("text/html", "UTF-8", indexStream);
                            }
                        }
                    } catch (Throwable ignored) {
                        // Fall through cleanly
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
            s.setOffscreenPreRaster(false); // Saves RAM on low-end Android phones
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
                if (progressBar != null) progressBar.setVisibility(View.GONE);
                if (fallbackView != null) fallbackView.setVisibility(View.GONE);
                if (webView != null) webView.setVisibility(View.VISIBLE);

                // Mark standalone app mode so Download App banners stay hidden inside the APK
                view.evaluateJavascript("window.__DRJIBO_STANDALONE__ = true;", null);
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
                // Recover gracefully from low-RAM Android WebView renderer kills instead of crashing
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

        // Honor explicit external browser links (e.g. Google Sign-In in Chrome)
        if ("1".equals(uri.getQueryParameter("ext"))) {
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, uri));
            } catch (Throwable ignored) {
            }
            return true;
        }

        // Keep internal standalone app, drjibo.com, and drjibo.vercel.app fail-safe inside app
        if ("https".equals(scheme)
                && (APP_HOST.equals(host)
                || "drjibo.com".equals(host)
                || "www.drjibo.com".equals(host)
                || "drjibo.vercel.app".equals(host))) {
            return false;
        }

        // Open tel:, mailto:, sms:, or external links in Android's native app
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
