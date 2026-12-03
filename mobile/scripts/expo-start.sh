#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
# shellcheck source=android-dev-env.sh
source "$ROOT/scripts/android-dev-env.sh"

if adb devices 2>/dev/null | grep -q "emulator-.*device"; then
  adb reverse tcp:8081 tcp:8081 2>/dev/null || true
fi

cd "$ROOT"
echo ""
echo "Alladin mobile dev — Android emulator needs exp://127.0.0.1:8081 (not LAN)."
echo "If Expo Go is stuck: npm run reset:android"
echo ""

if [[ "$*" != *"--host"* && "$*" != *"--lan"* && "$*" != *"--tunnel"* && "$*" != *"--localhost"* ]]; then
  exec npx expo start --localhost --go "$@"
fi
exec npx expo start --go "$@"
