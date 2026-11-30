package id.ruanguang.app;

import android.content.Context;
import android.content.SharedPreferences;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

final class NotificationTransactionStore {
    private static final String TAG = "RuangUangNotifications";
    private static final String PREFERENCES = "bank_notification_transactions";
    private static final String PENDING = "pending";
    private static final String SEEN = "seen";
    private static final String SELECTED_APPS = "selected_bank_apps";
    private static final int MAX_PENDING = 200;
    private static final int MAX_SEEN = 500;

    private NotificationTransactionStore() {}

    static synchronized boolean add(
        Context context,
        NotificationParser.ParsedTransaction transaction,
        String bankName
    ) {
        SharedPreferences preferences = context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE);
        JSONArray pending = readArray(preferences, PENDING);
        JSONArray seen = readArray(preferences, SEEN);
        if (containsId(seen, transaction.id)) return true;
        if (pending.length() >= MAX_PENDING) {
            Log.w(TAG, "Notification queue is full; bank transaction was not persisted.");
            return false;
        }

        JSONObject stored = new JSONObject();
        try {
            stored.put("id", transaction.id);
            stored.put("type", transaction.type);
            stored.put("amount", transaction.amount);
            stored.put("date", transaction.date);
            stored.put("bankName", bankName);
            pending.put(stored);
            seen.put(transaction.id);
        } catch (JSONException exception) {
            Log.e(TAG, "A parsed bank transaction could not be stored.", exception);
            return false;
        }

        while (seen.length() > MAX_SEEN) seen.remove(0);
        boolean saved = preferences.edit()
            .putString(PENDING, pending.toString())
            .putString(SEEN, seen.toString())
            .commit();
        if (!saved) Log.e(TAG, "SharedPreferences failed to persist a bank transaction.");
        return saved;
    }

    static synchronized JSONArray getPending(Context context) {
        return readArray(
            context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE),
            PENDING
        );
    }

    static synchronized JSONArray getSelectedPackages(Context context) {
        return readArray(
            context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE),
            SELECTED_APPS
        );
    }

    static synchronized boolean isPackageSelected(Context context, String packageName) {
        JSONArray selected = getSelectedPackages(context);
        for (int index = 0; index < selected.length(); index++) {
            if (packageName.equals(selected.optString(index))) return true;
        }
        return false;
    }

    static synchronized boolean saveSelectedPackages(Context context, JSONArray packages) {
        boolean saved = context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE)
            .edit()
            .putString(SELECTED_APPS, packages.toString())
            .commit();
        if (!saved) Log.e(TAG, "Selected bank apps could not be saved.");
        return saved;
    }

    static synchronized void acknowledge(Context context, String id) {
        SharedPreferences preferences = context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE);
        JSONArray pending = readArray(preferences, PENDING);
        JSONArray remaining = new JSONArray();
        for (int index = 0; index < pending.length(); index++) {
            JSONObject item = pending.optJSONObject(index);
            if (item != null && !id.equals(item.optString("id"))) remaining.put(item);
        }
        boolean saved = preferences.edit().putString(PENDING, remaining.toString()).commit();
        if (!saved) Log.e(TAG, "A synchronized bank transaction could not be acknowledged.");
    }

    private static JSONArray readArray(SharedPreferences preferences, String key) {
        try {
            return new JSONArray(preferences.getString(key, "[]"));
        } catch (JSONException exception) {
            Log.e(TAG, "Stored bank transaction data is malformed.", exception);
            return new JSONArray();
        }
    }

    private static boolean containsId(JSONArray items, String id) {
        for (int index = 0; index < items.length(); index++) {
            if (id.equals(items.optString(index))) return true;
            JSONObject item = items.optJSONObject(index);
            if (item != null && id.equals(item.optString("id"))) return true;
        }
        return false;
    }
}
