#!/usr/bin/env bash
# APK'yı sanal telefona kurar, açar, çökmediğini denetler ve ekran görüntüsü alır.
set -euo pipefail
adb install kokunu-bul.apk
adb logcat -c
adb shell am start -W -n com.kokunubul.app/.MainActivity
sleep 75
adb exec-out screencap -p > ekran.png
if adb logcat -d | grep -A12 "FATAL EXCEPTION"; then exit 1; fi
adb shell dumpsys activity activities | grep -E "ResumedActivity.*com.kokunubul.app"
