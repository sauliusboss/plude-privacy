#!/usr/bin/env bash
# Store screenshots on the emulator: example data, Lithuanian, GPS near Kaunas, clean status bar.
set -u
mkdir -p shots
PKG=lt.nordsupply.plude
# Let the emulator settle, and never show "isn't responding" dialogs.
sleep 60
adb shell settings put global hide_error_dialogs 1 || true
adb shell settings put secure anr_show_background 0 || true
# Closes an "isn't responding" dialog if one is open (taps "Wait").
dismiss() {
  for i in 1 2 3; do
    adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1
    B=$(adb shell cat /sdcard/ui.xml | grep -o 'text="Wait"[^>]*bounds="\[[0-9]*,[0-9]*\]\[[0-9]*,[0-9]*\]"' | grep -o '\[[0-9,]*\]\[[0-9,]*\]' | head -1)
    [ -z "$B" ] && return 0
    read x1 y1 x2 y2 <<<"$(echo "$B" | sed 's/\]\[/,/; s/[][]//g' | tr ',' ' ')"
    adb shell input tap $(( (x1 + x2) / 2 )) $(( (y1 + y2) / 2 ))
    sleep 3
  done
}
adb install -r smoke-apk/app.apk
adb shell pm grant $PKG android.permission.ACCESS_FINE_LOCATION || true
adb shell pm grant $PKG android.permission.ACCESS_COARSE_LOCATION || true
adb shell pm grant $PKG android.permission.POST_NOTIFICATIONS || true
adb emu geo fix 23.95 54.90
# Status bar demo mode: 10:30, full battery and signal, no notifications.
adb shell settings put global sysui_demo_allowed 1
adb shell am broadcast -a com.android.systemui.demo -e command enter >/dev/null
adb shell am broadcast -a com.android.systemui.demo -e command clock -e hhmm 1030 >/dev/null
adb shell am broadcast -a com.android.systemui.demo -e command battery -e level 100 -e plugged false >/dev/null
adb shell am broadcast -a com.android.systemui.demo -e command network -e mobile show -e level 4 -e datatype none >/dev/null
adb shell am broadcast -a com.android.systemui.demo -e command notifications -e visible false >/dev/null
adb shell monkey -p $PKG -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1
sleep 30
adb emu geo fix 23.95 54.90
sleep 10
n=1
for r in map alerts rules water/kauno report permits; do
  adb shell am start -W -a android.intent.action.VIEW -d "plude://$r" $PKG >/dev/null 2>&1
  sleep 12
  dismiss
  adb shell am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS >/dev/null 2>&1
  sleep 2
  adb exec-out screencap -p > "shots/plude-$n-$(echo $r | tr / -).png"
  n=$((n+1))
done
ls -la shots
