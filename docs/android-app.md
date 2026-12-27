# World Drive's Android app

`android/` is the app for Google Play: worlddrive.app opened full screen by the phone's own Chrome
(a Trusted Web Activity, [android-browser-helper](https://github.com/GoogleChrome/android-browser-helper)).
There's no second copy of the game in it, so **a deploy of the site updates the app too**. A new version of
the app itself is only needed when something in `android/` changes, or when Google asks for a newer
`targetSdk` (every August).

Its id, `app.worlddrive`, can never change once it's been uploaded.

## Building and trying it

`.github/workflows/android.yml` runs on any push that touches `android/`. It builds the APK and the AAB
(unsigned), runs lint, and opens the app on an emulated phone (`android/try-on-emulator.sh`): with a
connection, without one, and with the connection coming back. Its artifacts are `world-drive-android`
(the builds, and `apksigner.jar`) and `emulator-screens` (pictures and the log). It fails if the app
crashes or the game isn't on screen.

The emulator tells Chrome to skip the check of `assetlinks.json`, so that file has to be tried on a real
phone: if the app shows an address bar, the file doesn't match the key the app was signed with.

## Signing

This repository is public, so the upload key isn't in it, nor in GitHub. The owner has it
(`upload-key.jks` and its password, in the project's own files).

```sh
java -jar apksigner.jar sign --ks upload-key.jks --ks-key-alias upload --out world-drive.apk app-release-unsigned.apk   # to try on a phone
jarsigner -keystore upload-key.jks -signedjar world-drive.aab app-release.aab upload                                    # to upload to Google Play
```

Google Play signs what people install with **a key of its own**. Its SHA-256 fingerprint (Play Console, App
signing) has to be added next to the upload key's in `drive/public/.well-known/assetlinks.json` and
deployed, or everyone who installs from Play sees an address bar.

For a new version: raise `versionCode` (and `versionName`) in `android/app/build.gradle`.

## What's different in the app

The app adds `app=android` to every address it opens. `src/drive-app/in-app.js` keeps it for the visit and
takes it off the address. With it:

- **Nothing is sold.** Google Play only allows its own billing inside an app, so there are no prices and no
  Buy buttons (`pass.js`, `supporter.js`). A pass bought on the website works once signed in. Google allows
  an app to say in words that things are sold on its website, but not to link there.
- **No ads** (`api.js`).

A link to the game, City Drive or a challenge opens in the app. World Drive Build and the reading pages stay
in the browser.

## Play numbers

The site and the app share the same play stats. Two more counts say how much of them came from the app:
`app` (visits, drop-ins, drives, crashes) and `app_play` (seconds played). The admin page's "App and website"
card shows them side by side; the website's number is everything less the app's. An iPhone app would be one
more entry in `APPS` (`in-app.js`). Installs, ratings and store page visits are only in the Play Console.

`npm run test:drive-app` tests all this.

## Google Play's rules (checked December 26, 2026)

- New apps must target API 36.
- A personal developer account made after November 13, 2023 needs a closed test, with at least 12 testers
  opted in for 14 days in a row, before it can ask to publish.
- An app with accounts needs a way to delete one, in the app and on the web:
  `https://worlddrive.app/build/account/#delete`.
