#!/usr/bin/env bash
# Open Alladin in Expo Go on Android emulator.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
# shellcheck source=android-dev-env.sh
source "$ROOT/scripts/android-dev-env.sh"

if ! adb devices 2>/dev/null | grep -q "device$"; then
  echo "No Android device/emulator connected." >&2
  exit 1
fi

adb reverse tcp:8081 tcp:8081 2>/dev/null || true
adb shell am start -a android.intent.action.VIEW \
  -d "exp://127.0.0.1:8081" \
  -n host.exp.exponent/.LauncherActivity
