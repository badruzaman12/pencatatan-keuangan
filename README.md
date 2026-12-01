# RuangUang

RuangUang is a personal finance dashboard built with React and Vite. Its browser version is an offline-capable PWA; the Android app displays the same production bundle in a native WebView.

## Live website

The public website is deployed with GitHub Pages from pushes to `main`:
[RuangUang](https://badruzaman12.github.io/pencatatan-keuangan/).

## Web development

Install Node.js 22 or newer, then run:

```powershell
npm ci
npm run dev
```

Create a production bundle with `npm run build`. Vite writes the generated app to `dist/`; `npm run preview` serves that bundle locally. For development, open the URL printed by `npm run dev` rather than serving the JSX source through PHP or Apache directly.

## Android

Open the `android` folder in Android Studio and build the `app` configuration. The Gradle build runs the Vite production build and copies its output into the Android app assets. Node.js and the project dependencies must be available to the Gradle process.

The Android notification listener processes only the apps selected by the user. Data remains local to the device; there is no server or bank login.

The USD/IDR converter fetches reference rates from Frankfurter when online and caches the latest rate on the device for offline use. It does not send financial records.
