package com.kokunubul.app;

import android.Manifest;
import android.app.Activity;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.widget.Toast;
import java.io.OutputStream;

/** Sitenin uygulama içinde paylaşım menüsünü açmasını ve kartları galeriye kaydetmesini sağlar. */
class AppBridge {
    private static final String PNG = "data:image/png;base64,";
    private final Activity activity;

    AppBridge(Activity activity) {
        this.activity = activity;
    }

    @JavascriptInterface
    public void share(String text) {
        Intent send = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text);
        activity.startActivity(Intent.createChooser(send, null));
    }

    @JavascriptInterface
    public void savePng(String dataUrl, String name) {
        boolean saved = false;
        if (Build.VERSION.SDK_INT < 29 && activity.checkSelfPermission(
                Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) {
            activity.requestPermissions(new String[] { Manifest.permission.WRITE_EXTERNAL_STORAGE }, 3);
        } else if (dataUrl.startsWith(PNG)) {
            saved = write(Base64.decode(dataUrl.substring(PNG.length()), Base64.DEFAULT), name);
        }
        final int message = saved ? R.string.kaydedildi : R.string.kaydedilemedi;
        activity.runOnUiThread(new Runnable() {
            @Override
            public void run() {
                Toast.makeText(activity, message, Toast.LENGTH_LONG).show();
            }
        });
    }

    private boolean write(byte[] png, String name) {
        ContentValues values = new ContentValues();
        values.put(MediaStore.Images.Media.DISPLAY_NAME, name.replaceAll("[^A-Za-z0-9._-]", "-"));
        values.put(MediaStore.Images.Media.MIME_TYPE, "image/png");
        try {
            Uri target = activity.getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values);
            if (target == null) return false;
            try (OutputStream out = activity.getContentResolver().openOutputStream(target)) {
                out.write(png);
            }
            return true;
        } catch (Exception error) {
            return false;
        }
    }
}
