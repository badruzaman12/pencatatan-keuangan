package id.ruanguang.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.ResolveInfo;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

public final class MainActivity extends Activity {
    private static final String TAG = "RuangUang";
    private static final int CREATE_BACKUP_REQUEST = 100;
    private static final int OPEN_BACKUP_REQUEST = 101;
    private static final int MAX_BACKUP_BYTES = 5 * 1024 * 1024;
    private static final String APP_ASSET_URL = "file:///android_asset/www/index.html";

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable syncNotifications = new Runnable() {
        @Override
        public void run() {
            if (webView != null) {
                webView.evaluateJavascript(
                    "window.ruangUangSyncNotifications && window.ruangUangSyncNotifications()",
                    null
                );
                handler.postDelayed(this, 2500);
            }
        }
    };
    private WebView webView;
    private String pendingBackup;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().setStatusBarColor(android.graphics.Color.rgb(247, 248, 252));
        getWindow().setNavigationBarColor(android.graphics.Color.WHITE);
        getWindow().getDecorView().setSystemUiVisibility(
            android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR |
            android.view.View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR
        );

        webView = new WebView(this);
        webView.setBackgroundColor(android.graphics.Color.rgb(247, 248, 252));
        webView.setWebChromeClient(new WebChromeClient());
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !"file".equals(request.getUrl().getScheme()) ||
                    !"/android_asset/www/index.html".equals(request.getUrl().getPath());
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                handler.removeCallbacks(syncNotifications);
                handler.post(syncNotifications);
            }
        });

        webView.getSettings().setJavaScriptEnabled(true);
        webView.getSettings().setDomStorageEnabled(true);
        webView.getSettings().setAllowFileAccess(true);
        webView.getSettings().setAllowContentAccess(false);
        webView.getSettings().setAllowFileAccessFromFileURLs(false);
        webView.getSettings().setAllowUniversalAccessFromFileURLs(false);
        webView.getSettings().setMixedContentMode(android.webkit.WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        webView.addJavascriptInterface(new AppBridge(), "RuangUangAndroid");
        setContentView(webView);
        webView.loadUrl(APP_ASSET_URL);
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) {
            webView.postDelayed(() -> {
                webView.evaluateJavascript(
                    "window.dispatchEvent(new Event('focus')); window.ruangUangSyncNotifications && window.ruangUangSyncNotifications()",
                    null
                );
            }, 250);
        }
    }

    @Override
    protected void onPause() {
        handler.removeCallbacks(syncNotifications);
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        handler.removeCallbacks(syncNotifications);
        if (webView != null) {
            webView.removeJavascriptInterface("RuangUangAndroid");
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
            return;
        }
        super.onBackPressed();
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent result) {
        super.onActivityResult(requestCode, resultCode, result);
        if (requestCode == CREATE_BACKUP_REQUEST && resultCode != RESULT_OK) {
            pendingBackup = null;
            return;
        }
        if (resultCode != RESULT_OK || result == null || result.getData() == null) return;
        Uri uri = result.getData();
        if (requestCode == CREATE_BACKUP_REQUEST) {
            writeBackup(uri);
        } else if (requestCode == OPEN_BACKUP_REQUEST) {
            readBackup(uri);
        }
    }

    private void writeBackup(Uri uri) {
        if (pendingBackup == null) return;
        try (OutputStream output = getContentResolver().openOutputStream(uri)) {
            if (output == null) throw new IOException("Unable to open the selected backup file.");
            output.write(pendingBackup.getBytes(StandardCharsets.UTF_8));
            output.flush();
            sendToast("Cadangan berhasil disimpan.");
        } catch (IOException exception) {
            Log.e(TAG, "Could not write the selected backup file.", exception);
            sendToast("Cadangan tidak dapat disimpan.");
        } finally {
            pendingBackup = null;
        }
    }

    private void readBackup(Uri uri) {
        try (InputStream input = getContentResolver().openInputStream(uri);
             ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            if (input == null) throw new IOException("Unable to open the selected backup file.");
            byte[] buffer = new byte[8192];
            int total = 0;
            int count;
            while ((count = input.read(buffer)) != -1) {
                total += count;
                if (total > MAX_BACKUP_BYTES) throw new IOException("Backup exceeds the 5 MB limit.");
                output.write(buffer, 0, count);
            }
            String backup = new String(output.toByteArray(), StandardCharsets.UTF_8);
            String call = "window.ruangUangImportBackup && window.ruangUangImportBackup(" +
                JSONObject.quote(backup) + ")";
            webView.evaluateJavascript(call, result -> {
                if ("false".equals(result)) sendToast("Cadangan tidak dapat diimpor.");
            });
        } catch (IOException exception) {
            Log.e(TAG, "Could not read the selected backup file.", exception);
            sendToast("File cadangan tidak dapat dibaca.");
        }
    }

    private void sendToast(String message) {
        if (webView != null) {
            webView.post(() -> webView.evaluateJavascript(
                "window.ruangUangShowToast && window.ruangUangShowToast(" + JSONObject.quote(message) + ")",
                null
            ));
        }
    }

    private boolean hasNotificationAccess() {
        String enabledListeners = Settings.Secure.getString(
            getContentResolver(),
            "enabled_notification_listeners"
        );
        if (enabledListeners == null) return false;
        String listener = new android.content.ComponentName(
            this,
            BankNotificationListener.class
        ).flattenToString();
        for (String component : enabledListeners.split(":")) {
            if (listener.equalsIgnoreCase(component)) return true;
        }
        return false;
    }

    private JSONArray getLaunchableBankApps() {
        Intent launcherIntent = new Intent(Intent.ACTION_MAIN);
        launcherIntent.addCategory(Intent.CATEGORY_LAUNCHER);
        List<ResolveInfo> installedApps = getPackageManager().queryIntentActivities(launcherIntent, 0);
        List<JSONObject> appDetails = new ArrayList<>();
        Set<String> seenPackages = new HashSet<>();

        for (ResolveInfo resolvedApp : installedApps) {
            if (resolvedApp.activityInfo == null) continue;
            String packageName = resolvedApp.activityInfo.packageName;
            if (packageName == null || packageName.equals(getPackageName()) || !seenPackages.add(packageName)) continue;
            CharSequence labelValue = resolvedApp.loadLabel(getPackageManager());
            String label = labelValue == null ? packageName : labelValue.toString();
            try {
                JSONObject app = new JSONObject();
                app.put("packageName", packageName);
                app.put("label", label);
                appDetails.add(app);
            } catch (org.json.JSONException exception) {
                Log.e(TAG, "An installed app could not be added to the selector.", exception);
            }
        }
        Collections.sort(appDetails, (left, right) ->
            left.optString("label").compareToIgnoreCase(right.optString("label"))
        );
        return new JSONArray(appDetails);
    }

    private Set<String> getLaunchablePackageNames() {
        JSONArray apps = getLaunchableBankApps();
        Set<String> packageNames = new HashSet<>();
        for (int index = 0; index < apps.length(); index++) {
            JSONObject app = apps.optJSONObject(index);
            if (app != null) packageNames.add(app.optString("packageName"));
        }
        return packageNames;
    }

    private final class AppBridge {
        @JavascriptInterface
        public boolean hasNotificationAccess() {
            return MainActivity.this.hasNotificationAccess();
        }

        @JavascriptInterface
        public void openNotificationSettings() {
            runOnUiThread(() -> {
                try {
                    startActivity(new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS));
                } catch (ActivityNotFoundException exception) {
                    Log.e(TAG, "Android notification access settings could not be opened.", exception);
                    sendToast("Pengaturan akses notifikasi tidak tersedia di perangkat ini.");
                }
            });
        }

        @JavascriptInterface
        public String getPendingTransactions() {
            JSONArray pending = NotificationTransactionStore.getPending(MainActivity.this);
            return pending.toString();
        }

        @JavascriptInterface
        public void acknowledgeTransaction(String id) {
            if (id == null || id.length() > 100) return;
            NotificationTransactionStore.acknowledge(MainActivity.this, id);
        }

        @JavascriptInterface
        public String getLaunchableBankApps() {
            return MainActivity.this.getLaunchableBankApps().toString();
        }

        @JavascriptInterface
        public String getSelectedBankApps() {
            JSONArray selectedPackages = NotificationTransactionStore.getSelectedPackages(MainActivity.this);
            JSONArray launchableApps = MainActivity.this.getLaunchableBankApps();
            JSONArray selectedApps = new JSONArray();
            for (int selectedIndex = 0; selectedIndex < selectedPackages.length(); selectedIndex++) {
                String packageName = selectedPackages.optString(selectedIndex);
                for (int appIndex = 0; appIndex < launchableApps.length(); appIndex++) {
                    JSONObject app = launchableApps.optJSONObject(appIndex);
                    if (app != null && packageName.equals(app.optString("packageName"))) {
                        selectedApps.put(app);
                        break;
                    }
                }
            }
            return selectedApps.toString();
        }

        @JavascriptInterface
        public boolean saveSelectedBankApps(String serializedPackages) {
            if (serializedPackages == null || serializedPackages.length() > 10_000) {
                Log.w(TAG, "The selected bank-app list was invalid.");
                return false;
            }
            try {
                JSONArray requestedPackages = new JSONArray(serializedPackages);
                if (requestedPackages.length() > 50) return false;
                Set<String> availablePackages = MainActivity.this.getLaunchablePackageNames();
                JSONArray selectedPackages = new JSONArray();
                Set<String> addedPackages = new HashSet<>();
                for (int index = 0; index < requestedPackages.length(); index++) {
                    String packageName = requestedPackages.optString(index);
                    if (availablePackages.contains(packageName) && addedPackages.add(packageName)) {
                        selectedPackages.put(packageName);
                    }
                }
                return NotificationTransactionStore.saveSelectedPackages(
                    MainActivity.this,
                    selectedPackages
                );
            } catch (org.json.JSONException exception) {
                Log.e(TAG, "The selected bank-app list was malformed.", exception);
                return false;
            }
        }

        @JavascriptInterface
        public void exportBackup(String serializedBackup) {
            if (serializedBackup == null || serializedBackup.getBytes(StandardCharsets.UTF_8).length > MAX_BACKUP_BYTES) {
                sendToast("Cadangan terlalu besar untuk disimpan.");
                return;
            }
            runOnUiThread(() -> {
                pendingBackup = serializedBackup;
                Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("application/json");
                intent.putExtra(Intent.EXTRA_TITLE, "ruanguang-cadangan.json");
                try {
                    startActivityForResult(intent, CREATE_BACKUP_REQUEST);
                } catch (ActivityNotFoundException exception) {
                    pendingBackup = null;
                    Log.e(TAG, "A document provider is required to save a backup.", exception);
                    sendToast("Pemilih file tidak tersedia untuk menyimpan cadangan.");
                }
            });
        }

        @JavascriptInterface
        public void importBackup() {
            runOnUiThread(() -> {
                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("application/json");
                try {
                    startActivityForResult(intent, OPEN_BACKUP_REQUEST);
                } catch (ActivityNotFoundException exception) {
                    Log.e(TAG, "A document provider is required to open a backup.", exception);
                    sendToast("Pemilih file tidak tersedia untuk membuka cadangan.");
                }
            });
        }
    }
}
