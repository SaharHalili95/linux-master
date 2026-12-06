# Native App Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** iOS and Android apps, built locally with Capacitor 9, that run the site's published files offline and behave like native apps.

**Architecture:** `native/build-web.js` copies exactly the files `pages.yml` deploys, minus `sw.js`, into `native/www`. It also adds `native.js`, the only code that runs just in the app: the Android back button and sharing through the system share sheet. Capacitor wraps `www` in the generated `native/ios` and `native/android` projects. The site's own files are not edited.

**Tech Stack:** Capacitor 9 (`@capacitor/core`, `cli`, `ios`, `android`, `app`, `share`, `filesystem`, `splash-screen`), `@capacitor/assets` for images, Playwright tests in `tests/`.

**Spec:** `docs/superpowers/specs/2026-12-04-native-app-design.md`

## Global Constraints

- Temporary app id `com.saharhalili.linuxmaster`, app name `Linux Master`, `webDir` `www`. Nothing is uploaded to a store.
- Background colour `#081129` (the site's `--bg`) for the WebView, the splash and the Android splash API.
- Capacitor packages pinned to exact 9.0.x versions. Node 24 or later, JDK 21 from Android Studio, iOS 16 or later, Android API 26 or later.
- No edits to root web files (`index.html`, `app.js`, `styles.css`, `sw.js`, `legal.html`) in this PR. A needed site fix goes to its own PR, with screenshots for the owner.
- Local server on port 8802 only.
- Commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Stage files by name.

## Review Focus

1. First launch with no network: every lesson and the simulator load from the bundle. Checked in the emulator in airplane mode (Task 4).
2. Android WebView older than 140, where `env(safe-area-inset-*)` is wrong: the top bar and tab bar must not sit under the system bars. Checked on the emulator's WebView, with Capacitor's fallback read (Task 4).
3. Closing the share sheet without choosing anything must end quietly: no download fallback and no error. Test in Task 2.
4. Back during a lesson that already has answers: the existing quit confirm appears, and Cancel keeps the lesson. Test in Task 2.
5. The keyboard open on a typing exercise: the input and the Check button stay visible. Checked in the emulator (Task 4).

---

### Task 1: Build step

**Files:**
- Create: `native/build-web.js`
- Create: `native/native.js` (a stub here; Task 2 fills it)
- Test: `tests/native.spec.js`

**Interfaces:**
- Produces: `buildWeb({ root, out }) => { files: string[] }` (CommonJS export). It copies the `pages.yml` deploy list except `sw.js`, plus `native.js`. It inserts `<script src="native.js"></script>` before `</body>` in `out/index.html` and `out/legal.html`, and throws when either insert is missing. Running `node native/build-web.js` builds into `native/www`.

- [ ] **Step 1: Write the failing tests** in `tests/native.spec.js`
  - `native build ships what Pages deploys, without the service worker`: the top-level entries of the output equal the `cp ... _site/` list from `pages.yml`, minus `sw.js`, plus `native.js`. Every file under `parts/` and `recorded/` is present.
  - `native build keeps learning data off`: the output `learn-data.js` contains `const LEARN_DATA = { url: '', key: '' };`.
  - `native build loads native.js on both pages`: the output `index.html` and `legal.html` each contain exactly one `<script src="native.js"></script>`, and the source files contain none.
- [ ] **Step 2: Run** `BASE_URL=http://127.0.0.1:8802/ npx playwright test native.spec.js --project=chromium`. Expected: FAIL, the module is missing.
- [ ] **Step 3: Implement `buildWeb`**: parse the list the same way `prototype.spec.js` "Pages deploys every file Learn mode loads" does, then `fs.rmSync(out)` and `fs.cpSync` each entry.
- [ ] **Step 4: Run the tests.** Expected: PASS.
- [ ] **Step 5: Commit** `native/build-web.js native/native.js tests/native.spec.js`.

### Task 2: App-only behaviour (`native.js`)

**Files:**
- Modify: `native/native.js`
- Test: `tests/native.spec.js`

**Interfaces:**
- Consumes: `window.Capacitor` with `isNativePlatform()`, `getPlatform()` and `Plugins.App`, `Plugins.Filesystem`, `Plugins.Share`. Confirm in Task 3 that Capacitor 9 exposes `Capacitor.Plugins` without a bundler. If it does not, `build-web.js` also copies `@capacitor/core`'s browser build.
- Produces: a no-op unless `Capacitor.isNativePlatform()`. Inside the app it:
  - replaces `navigator.share` and `navigator.canShare`. Files are written with `Filesystem.writeFile({ path: file.name, data, directory: 'CACHE', encoding: 'utf8' })` and shared with `Share.share({ title, text, files: [uri] })`. A cancel rejects with `DOMException('…', 'AbortError')`.
  - adds an `App` `backButton` listener.

- [ ] **Step 1: Write the failing tests.** Load `./` with an init script that fakes `Capacitor` (platform `android`, recording calls), then add `native/native.js` with `page.addScriptTag`.
  - `back closes the top layer first`, one test per layer, each asserting the layer is hidden after one back press:
    - editor (`#edCancel`)
    - track sheet (`#trackClose`)
    - lives sheet (`#livesClose`)
    - unit pop (`#pop` removed)
    - streak screen (`#streakBtn`)
    - end screen (`#endAlt` when shown, else `#endBtn`)
    - lesson (`#quitBtn`)
  - `back in a lesson with answers asks first`: answer once, dismiss the confirm, press back. `#lesson` is still shown.
  - `back on another tab returns to Learn, and on Learn minimizes`: profile tab, back, then `#learn.active`; back again records `minimizeApp`.
  - `back on legal.html goes to the course`.
  - `backup goes through the share sheet`: click `#backupBtn`. `writeFile` gets `linux-master-learn-<day>.json` with JSON whose `app` is `linux-master-learn`, `share` gets that file's uri, and no `a[download]` was created.
  - `a closed share sheet ends quietly`: the fake `Share.share` rejects `Share canceled`. No `a[download]` is created and no toast appears.
  - `outside the app native.js does nothing`: with no `Capacitor`, `navigator.share` is untouched and no listener is added.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement** back handling as an ordered list of `[isOpen, close]` pairs in the order above, by clicking each layer's own button. Then the tab rule, then `App.minimizeApp()`. On `legal.html` use `history.length > 1 ? history.back() : location.assign('./')`.
- [ ] **Step 4: Run the tests on chromium and iphone-webkit.** Expected: PASS.
- [ ] **Step 5: Commit.**

### Task 3: Capacitor projects

**Files:**
- Create: `native/package.json`, `native/package-lock.json`, `native/capacitor.config.json`, `native/.gitignore` (`www/`, `node_modules/`, build output), `native/README.md`
- Create (generated): `native/ios/`, `native/android/`

- [ ] **Step 1:** Create `package.json` with exact Capacitor 9 versions and the scripts `"build": "node build-web.js && cap sync"` and `"assets": "capacitor-assets generate --iconBackgroundColor '#000000' --splashBackgroundColor '#081129'"`. Run `npm install`.
- [ ] **Step 2:** Create `capacitor.config.json` with appId, appName, `webDir`, `backgroundColor` and `plugins`: `SplashScreen` with the background colour, and `SystemBars` with light text on the dark UI.
- [ ] **Step 3:** `npx cap add android`, `npx cap add ios` (SPM by default), then `npm run build`. Expected: both sync with no error.
- [ ] **Step 4:** Read the installed sources and settle three things:
  - how external URLs, `target=_blank` and `window.open` are handled on each platform;
  - whether `Capacitor.Plugins` exists without a bundler;
  - what `SystemBars` does on a WebView older than 140.

  Write the answers in `native/README.md`.
- [ ] **Step 5:** Android: build `./gradlew assembleDebug` with `JAVA_HOME` set to Android Studio's JBR. Expected: `BUILD SUCCESSFUL`.
- [ ] **Step 6: Commit** the native folder.

### Task 4: Icons, splash, settings, Android run

**Files:**
- Create: `native/assets/make-icons.js`, `native/assets/icon-only.png`, `icon-foreground.png`, `icon-background.png`, `splash.png`, `splash-dark.png`
- Modify (generated): icon and splash resources in `native/ios` and `native/android`. Also `Info.plist` (`ITSAppUsesNonExemptEncryption` false, portrait on iPhone, all orientations on iPad) and the Android manifest and theme (portrait, splash colour).

- [ ] **Step 1:** `make-icons.js` renders `mascot('happy', 1)` from the running site in Playwright, on black, at 1024. Check: the render scaled down to 512 differs from `icon-512.png` by a mean channel difference under 3. The foreground is the mascot inside the central 66%, on a transparent background. The splash is 2732 square, mascot centred, on `#081129`.
- [ ] **Step 2:** `npm run assets`, then `npm run build`.
- [ ] **Step 3:** Boot `Medium_Phone_API_35`, install the debug APK, and take screenshots of:
  - the first screen, in Hebrew and in English;
  - a lesson with the keyboard open;
  - the profile;
  - legal.html.

  Checks:
  - nothing sits under the status bar or the gesture bar;
  - the status bar text is light;
  - there is no white flash at launch.
- [ ] **Step 4:** Airplane mode, then clear the app data and launch. Open a lesson from a late part, a mock exam, and the simulator. Expected: all work.
- [ ] **Step 5:** Check:
  - external links (legal, report, editor) open in the browser;
  - back from a lesson, from a sheet and from the main screen;
  - backup, then restore from that file;
  - `navigator.serviceWorker.getRegistrations()` returns `[]` (read through `chrome://inspect`, or `adb` and the WebView devtools socket).
- [ ] **Step 6:** Send the screenshots to the owner. Commit.

### Task 5: iOS, checklist, PR

- [ ] **Step 1:** After the owner installs Xcode and runs `xcode-select`, attach the simulator, then build and run on an iPhone with a notch and on an iPad. Repeat the Task 4 checks, and settle whether WKWebView's own `navigator.share` would have worked. `native.js` replaces it either way. Send screenshots.
- [ ] **Step 2:** Write `native/STORES.md`, the owner's checklist:
  - store assets and sizes;
  - privacy answers from what the app sends (nothing while learn data is off);
  - age rating;
  - Google's 14-day closed test with 12 testers;
  - the steps only the owner can do, with the app id change first.
- [ ] **Step 3:** Run lint and validate, plus the full suite at port 8802. Expected: all pass except the 2 local-only budget tests.
- [ ] **Step 4:** Push the branch, open the PR, and wait for 18 checks green. After the owner approves, merge with the head sha. Confirm main's Tests run passes and the live site is unchanged.
