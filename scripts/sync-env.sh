#!/bin/bash
# Reads IOS_BUNDLE_ID and ANDROID_APP_ID from .env and syncs them into
# the native build files. Run this script after changing either value in .env.
#
# Usage: bash scripts/sync-env.sh

set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ENV_FILE="$ROOT/.env"

if [ ! -f "$ENV_FILE" ]; then
  echo "Error: .env not found at $ROOT/.env"
  exit 1
fi

source "$ENV_FILE"

# ─── iOS: regenerate env.xcconfig ───────────────────────────────────────────
IOS_XCCONFIG="$ROOT/ios/env.xcconfig"
cat > "$IOS_XCCONFIG" << XCEOF
// Generated from .env — do not edit manually.
// Re-run scripts/sync-env.sh after changing .env.
IOS_BUNDLE_ID=${IOS_BUNDLE_ID}
XCEOF
echo "iOS: env.xcconfig updated  →  IOS_BUNDLE_ID=${IOS_BUNDLE_ID}"

# ─── Android: update applicationId in build.gradle ──────────────────────────
GRADLE="$ROOT/android/app/build.gradle"
# The applicationId fallback in build.gradle stays, but update the .env value
echo "Android: ANDROID_APP_ID=${ANDROID_APP_ID}  (read via project.env at build time)"

echo ""
echo "Done. For iOS changes to take effect:"
echo "  1. Clean the Xcode build (Shift+Cmd+K in Xcode)"
echo "  2. Run: npm run ios"
