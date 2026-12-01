# RuangUang Android

RuangUang Android packages the React dashboard, built with Vite, in an offline-capable WebView and adds an opt-in Android notification listener for user-selected banking apps.

## Build

Install Node.js 22 or newer and run `npm ci` from the project root once. Then open this `android` directory in Android Studio and run the `app` configuration. Gradle builds the Vite dashboard and copies `dist` into the app's local assets before each Android build. The Java unit tests live in `app/src/test`.

The app requires Android 8 (API 26) or newer. It does not need a server or a bank login.

## First use

1. Install and open RuangUang.
2. Tap **Aktifkan** beside “Catat otomatis dari aplikasi bank”.
3. Enable notification access for RuangUang in Android Settings.
4. Tap **Pilih bank** and select the installed banking apps whose transactions should be read.
5. Keep transaction notifications enabled in those banking apps.

The app selector lists launchable apps installed on the device, so the user can choose any bank without hardcoding bank package names. Android's notification-access setting covers device notifications; the listener checks the selected source package before reading message content and ignores every app that was not selected. For a clear transaction, it immediately discards the message text and keeps only type, amount, date, the source app name, and a deduplication ID derived from the app package, amount, direction, and notification time. OTP and verification-code notifications are excluded. Ambiguous messages are skipped instead of guessed.

Android's special notification-access permission can expose notifications from other apps to the listener service. RuangUang checks the source package before reading a message and does not store or upload notifications from other apps. The USD/IDR converter uses the internet only to fetch reference rates from Frankfurter and caches the latest rate on-device; it does not send financial records. There is no app server connection.

This is a locally parsed prototype, not an official bank integration. Bank notification formats differ and can change, so not every bank notification is guaranteed to be recognized. Verify imported records against your bank statement. Existing browser PWA data can be moved through **Cadangkan atau pindahkan data**: save a backup from the PWA, then import that JSON file in the Android app. Import merges data without deleting existing records.

The dashboard also includes a calculator and an automatically refreshed USD/IDR converter. It fetches the latest available reference rate when opened and hourly while open, and uses the last cached rate when offline. Reference rates may differ from bank or money changer rates. The dashboard credits **by ABZ** without linking to an external site.

## Play Protect and direct installation

Notification access is a sensitive Android capability. Play Protect may warn about or block a directly shared/debug APK that declares a notification listener, even though RuangUang only processes apps the user selects. An app-side privacy notice or a locally signed APK cannot guarantee that the warning will disappear. Keep Play Protect enabled and do not bypass a block. For wider distribution, use Google Play's review process and provide the required privacy disclosures; review does not guarantee approval. Without that route, removing the notification listener and using manual transaction entry avoids this particular sensitive capability.
