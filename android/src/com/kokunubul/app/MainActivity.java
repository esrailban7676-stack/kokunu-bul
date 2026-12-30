package com.kokunubul.app;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.GeolocationPermissions;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.TextView;

/** Kokunu Bul sitesini uygulama olarak açar. Site güncellenince uygulama da güncel kalır. */
public class MainActivity extends Activity {
    private static final String HOST = "kokunu-bul.onrender.com";
    private static final String HOME = "https://" + HOST + "/";
    private static final int LOCATION = 1;
    private static final int FILE = 2;

    private WebView web;
    private TextView cover;
    private boolean failed;
    private String geoOrigin;
    private GeolocationPermissions.Callback geoCallback;
    private ValueCallback<Uri[]> fileCallback;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout root = new FrameLayout(this);
        web = new WebView(this);
        cover = new TextView(this);
        cover.setGravity(Gravity.CENTER);
        cover.setTextSize(20);
        cover.setPadding(64, 64, 64, 64);
        cover.setTextColor(0xFF24401A);
        cover.setBackgroundColor(getColor(R.color.pembe));
        cover.setText(R.string.aciliyor);
        cover.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View view) {
                if (!failed) return;
                failed = false;
                cover.setText(R.string.aciliyor);
                web.reload();
            }
        });
        ViewGroup.LayoutParams full = new ViewGroup.LayoutParams(-1, -1);
        root.addView(web, full);
        root.addView(cover, full);
        setContentView(root);

        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setGeolocationEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setUserAgentString(settings.getUserAgentString() + " KokunuBulApp/1.0");
        web.addJavascriptInterface(new AppBridge(this), "KokunuBulApp");
        web.setWebViewClient(new Pages());
        web.setWebChromeClient(new Permissions());
        if (state == null || web.restoreState(state) == null) web.loadUrl(HOME);
    }

    private class Pages extends WebViewClient {
        /** Uygulamada yalnızca kendi sitemiz açılır; diğer bağlantılar telefonun tarayıcısına gider. */
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri url = request.getUrl();
            if ("https".equals(url.getScheme()) && HOST.equals(url.getHost())) return false;
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, url).addCategory(Intent.CATEGORY_BROWSABLE));
            } catch (RuntimeException error) {
                // Bu bağlantıyı açacak uygulama yoksa sayfada kalınır
            }
            return true;
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            if (!request.isForMainFrame()) return;
            failed = true;
            cover.setText(R.string.baglanti_yok);
            cover.setVisibility(View.VISIBLE);
        }

        @Override
        public void onPageStarted(WebView view, String url, Bitmap icon) {
            failed = false;
        }

        @Override
        public void onPageFinished(WebView view, String url) {
            if (!failed) cover.setVisibility(View.GONE);
        }
    }

    private class Permissions extends WebChromeClient {
        @Override
        public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) {
            if (hasLocation()) {
                callback.invoke(origin, true, false);
                return;
            }
            geoOrigin = origin;
            geoCallback = callback;
            requestPermissions(new String[] {
                Manifest.permission.ACCESS_COARSE_LOCATION, Manifest.permission.ACCESS_FINE_LOCATION }, LOCATION);
        }

        @Override
        public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
            if (fileCallback != null) fileCallback.onReceiveValue(null);
            fileCallback = callback;
            try {
                startActivityForResult(params.createIntent(), FILE);
                return true;
            } catch (RuntimeException error) {
                fileCallback = null;
                return false;
            }
        }
    }

    private boolean hasLocation() {
        return checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] names, int[] results) {
        super.onRequestPermissionsResult(code, names, results);
        if (code != LOCATION || geoCallback == null) return;
        geoCallback.invoke(geoOrigin, hasLocation(), false);
        geoCallback = null;
    }

    @Override
    protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        if (code != FILE || fileCallback == null) return;
        fileCallback.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, data));
        fileCallback = null;
    }

    @Override
    protected void onSaveInstanceState(Bundle state) {
        super.onSaveInstanceState(state);
        web.saveState(state);
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }
}
