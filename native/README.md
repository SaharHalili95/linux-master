# Linux Master for iPhone and Android

Capacitor 9 wraps the website's own files, so the app works fully offline. Design: `docs/superpowers/specs/2026-12-04-native-app-design.md`. Store steps for the owner: [STORES.md](STORES.md).

## Build

Needs Node 24 or later. iOS also needs Xcode 27 or later. Android needs the Android SDK and JDK 21; the JDK that comes with Android Studio works.

```bash
cd native
npm ci
npm run build          # copies the site into www/ and syncs ios/ and android/
npx cap open ios       # or: npx cap open android
```

Android from the command line:

```bash
cd native/android
JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home" ./gradlew installDebug
```

## How it fits together

- `build-web.js` reads the `cp ... _site/` lines of `.github/workflows/pages.yml` and copies exactly those files into `www/`. It leaves out `sw.js`, because every file is already inside the app. It adds `native.js` to `index.html` and `legal.html`. `tests/native.spec.js` checks all of this.
- `native.js` runs only inside the app and does nothing on the website:
  - Android's back button closes the top screen, then returns to Learn, then leaves the app.
  - Backups and question reports go through the phone's share sheet.
- `learn-data.js` is copied as it is, so the anonymous learning data stays off in the app. Turning it on there needs a new app version and new privacy answers in both stores.
- The app id is temporary (`com.saharhalili.linuxmaster`) until the domain exists. To change it, edit `appId` in `capacitor.config.json`, `applicationId` in `android/app/build.gradle`, and every `PRODUCT_BUNDLE_IDENTIFIER` in `ios/App/App.xcodeproj/project.pbxproj`. Then run `npm run build`. It can change freely until the first store upload, and never after.

## Icons and launch screen

`assets/make-icons.js` draws the mascot of `icon-512.png` at 1024 and checks it against that file. It also draws Android's adaptive foreground inside the safe circle and a navy splash. `@capacitor/assets` then makes every size:

```bash
node native/assets/make-icons.js
cd native && npx capacitor-assets generate --ios --android --iconBackgroundColor '#000000' --iconBackgroundColorDark '#000000' --splashBackgroundColor '#081129' --splashBackgroundColorDark '#081129'
```

## Checked on the Android 15 emulator

The emulator has WebView 124 and a 16 KB page size.

- The service worker is never registered.
- Links leave for the browser: `window.open`, `target=_blank`, and a plain link on the legal page.
- The back button behaves as described above.
- The share sheet opens, and closing it ends quietly.
- Restore opens the file picker.
- In airplane mode with cleared data, all 99 units, a late lesson, the shell and practice all work.
- The keyboard leaves the terminal line and the Check button visible.

On WebView older than 140, `env(safe-area-inset-*)` is 0. Capacitor then keeps the page between the system bars, and the window behind the bars is the app's navy. On WebView 140 and newer, the page runs edge to edge and the site's `env()` padding applies. That case is not yet checked on a device.
