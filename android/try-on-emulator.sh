#!/usr/bin/env bash
# Opens the debug build on the running emulator and takes pictures (.github/workflows/android.yml).
# The debug build isn't signed with the key worlddrive.app vouches for, so Chrome is told to take its
# word for it; with that, this can't show whether the site's assetlinks.json is right.
set -eu
mkdir -p screens
adb shell "echo 'chrome --disable-fre --no-first-run --no-default-browser-check --disable-digital-asset-link-verification-for-url=\"https://worlddrive.app\"' > /data/local/tmp/chrome-command-line"
adb shell settings put global debug_app com.android.chrome || true
adb shell am set-debug-app --persistent com.android.chrome
adb shell pm grant com.android.chrome android.permission.POST_NOTIFICATIONS || true
adb shell dumpsys package com.android.chrome | grep -m1 versionName | tee screens/chrome.txt
adb install android/app/build/outputs/apk/debug/app-debug.apk
# A phone that has just started has no connection for a moment.
for i in $(seq 30); do adb shell ping -c1 -W1 worlddrive.app >/dev/null 2>&1 && break; sleep 1; done
adb logcat -c
shot() { adb exec-out screencap -p > "screens/$1.png"; }
adb shell am start -W -n app.worlddrive/.MainActivity
sleep 4; shot 1-opening
sleep 40; shot 2-open
adb shell dumpsys activity activities | grep -E 'ResumedActivity' | tee screens/on-top.txt
adb shell am force-stop app.worlddrive; adb shell am force-stop com.android.chrome
adb shell cmd connectivity airplane-mode enable; sleep 5
adb shell am start -W -n app.worlddrive/.MainActivity; sleep 5; shot 3-offline
# The connection comes back with the notice up: the game must open by itself.
adb shell cmd connectivity airplane-mode disable
sleep 45; shot 4-back-online
adb shell dumpsys activity activities | grep -E 'ResumedActivity' | tee screens/on-top-back-online.txt
adb logcat -d | grep -E 'AndroidRuntime|worlddrive|TWA|digital_asset|OriginVerifier' | tail -200 > screens/log.txt || true
if grep -q 'Process: app.worlddrive' screens/log.txt; then echo 'The app crashed'; grep AndroidRuntime screens/log.txt | head -40; exit 1; fi
for seen in on-top on-top-back-online; do
  grep -q com.android.chrome "screens/$seen.txt" || { echo "The game wasn't on screen ($seen)"; exit 1; }
done
