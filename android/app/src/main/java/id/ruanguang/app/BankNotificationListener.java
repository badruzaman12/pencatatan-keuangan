package id.ruanguang.app;

import android.app.Notification;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;
import android.text.TextUtils;
import android.util.Log;

public final class BankNotificationListener extends NotificationListenerService {
    private static final String TAG = "RuangUangNotifications";

    @Override
    public void onNotificationPosted(StatusBarNotification notification) {
        if (notification == null ||
            !NotificationTransactionStore.isPackageSelected(this, notification.getPackageName())) return;
        if ((notification.getNotification().flags & Notification.FLAG_GROUP_SUMMARY) != 0) return;

        Notification bankNotification = notification.getNotification();
        if (bankNotification.extras == null) return;

        CharSequence titleValue = bankNotification.extras.getCharSequence(Notification.EXTRA_TITLE);
        CharSequence textValue = bankNotification.extras.getCharSequence(Notification.EXTRA_TEXT);
        CharSequence bigTextValue = bankNotification.extras.getCharSequence(Notification.EXTRA_BIG_TEXT);
        CharSequence[] lines = bankNotification.extras.getCharSequenceArray(Notification.EXTRA_TEXT_LINES);

        StringBuilder message = new StringBuilder();
        append(message, textValue);
        append(message, bigTextValue);
        if (lines != null) {
            for (CharSequence line : lines) append(message, line);
        }

        String packageName = notification.getPackageName();
        String appName = packageName;
        try {
            ApplicationInfo applicationInfo = getPackageManager().getApplicationInfo(packageName, 0);
            CharSequence label = getPackageManager().getApplicationLabel(applicationInfo);
            if (label != null && label.length() > 0) appName = label.toString();
        } catch (PackageManager.NameNotFoundException exception) {
            Log.w(TAG, "The selected notification app is no longer installed.");
            return;
        }

        NotificationParser.ParsedTransaction transaction = NotificationParser.parse(
            packageName,
            titleValue == null ? "" : titleValue.toString(),
            message.toString(),
            notification.getPostTime()
        );
        if (transaction != null && !NotificationTransactionStore.add(this, transaction, appName)) {
            Log.e(TAG, "A matching bank transaction could not be queued.");
        }
    }

    private static void append(StringBuilder output, CharSequence value) {
        if (TextUtils.isEmpty(value)) return;
        if (output.length() > 0) output.append(' ');
        output.append(value);
        if (output.length() > 2048) output.setLength(2048);
    }
}
