#!/usr/bin/env bash
# Install the APK, open the app and a few screens, and save logcat + screenshots in ./smoke
set -u
mkdir -p smoke
APK=smoke-apk/app.apk
PKG=lt.nordsupply.plude
adb install -r "$APK" | tee smoke/install.txt
adb logcat -c
shot() { sleep "$2"; adb exec-out screencap -p > "smoke/$1.png"; echo "--- $1: running pid=$(adb shell pidof $PKG)" | tee -a smoke/steps.txt; }
adb shell monkey -p $PKG -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1
shot 01-start 25
for r in map alerts rules permits waters plus water/sartai water/neris water/nemunas catch-add layers suggest report recipes recipes?fish=pike recipe/zveju-zuviene recipe/vytinta-zuvis about analysis forecast/sartai map; do
  adb shell am start -W -a android.intent.action.VIEW -d "plude://$r" $PKG >/dev/null 2>&1
  shot "02-$(echo $r | tr '/?=' '---')" 8
done
adb logcat -d > smoke/logcat.txt
grep -E "FATAL EXCEPTION|AndroidRuntime|ReactNativeJS|E/ReactNative|SIGSEGV|Process: $PKG" smoke/logcat.txt > smoke/errors.txt || true
echo "===== ERRORS ====="; head -200 smoke/errors.txt
echo "===== STEPS ====="; cat smoke/steps.txt
# Only our app counts: emulator system apps (Gmail etc.) sometimes crash on their own.
if grep -A1 "FATAL EXCEPTION" smoke/errors.txt | grep -q "Process: $PKG"; then echo "App crashed"; exit 1; fi
# JS errors caught by the app's own error screen do not crash the process, so look for them too.
if grep -q "PLUDE_ERROR_SCREEN" smoke/logcat.txt; then echo "Error screen shown"; grep -B2 -A2 "PLUDE_ERROR_SCREEN" smoke/logcat.txt | head -30; exit 1; fi
exit 0
