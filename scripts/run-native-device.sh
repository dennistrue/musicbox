#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
IOS_DIR="$ROOT/native/ios"
PROJECT_PATH="$IOS_DIR/MusicboxNative.xcodeproj"
SCHEME="${SCHEME:-MusicboxNative}"
CONFIGURATION="${CONFIGURATION:-Debug}"
TEAM_ID="${DEVELOPMENT_TEAM:-ARJQ87Q223}"
BUNDLE_ID="${BUNDLE_ID:-com.dennistrue.musicboxnative}"
DERIVED_DATA_DIR="${DERIVED_DATA_DIR:-$ROOT/.tmp/native-device-run/DerivedData}"
DEVICE_SELECTOR="${DEVICE:-${1:-}}"
WORK_DIR="$ROOT/.tmp/native-device-run"

require_tool() {
  local tool="$1"
  if ! command -v "$tool" >/dev/null 2>&1; then
    echo "$tool is required but was not found on PATH." >&2
    exit 1
  fi
}

require_tool xcodegen
require_tool jq
require_tool xcodebuild
require_tool xcrun

mkdir -p "$WORK_DIR"

DEVICE_JSON="$(mktemp "$WORK_DIR/devices.XXXXXX.json")"
LAUNCH_JSON="$(mktemp "$WORK_DIR/launch.XXXXXX.json")"
trap 'rm -f "$DEVICE_JSON" "$LAUNCH_JSON"' EXIT

xcrun devicectl list devices --json-output "$DEVICE_JSON" >/dev/null

if [[ -z "$DEVICE_SELECTOR" ]]; then
  CONNECTED_COUNT="$(jq '[.result.devices[] | select(.connectionProperties.transportType == "wired" and .deviceProperties.bootState == "booted")] | length' "$DEVICE_JSON")"
  if [[ "$CONNECTED_COUNT" -ne 1 ]]; then
    echo "Expected exactly one booted wired device, found $CONNECTED_COUNT." >&2
    echo "Set DEVICE=<name-or-udid> to choose a target explicitly." >&2
    exit 1
  fi
  DEVICE_UDID="$(jq -r '.result.devices[] | select(.connectionProperties.transportType == "wired" and .deviceProperties.bootState == "booted") | .hardwareProperties.udid' "$DEVICE_JSON")"
  DEVICE_NAME="$(jq -r '.result.devices[] | select(.connectionProperties.transportType == "wired" and .deviceProperties.bootState == "booted") | .deviceProperties.name' "$DEVICE_JSON")"
else
  DEVICE_UDID="$(jq -r --arg selector "$DEVICE_SELECTOR" '
    .result.devices[]
    | select(
        .hardwareProperties.udid == $selector
        or .deviceProperties.name == $selector
        or .identifier == $selector
        or any(.connectionProperties.localHostnames[]?; . == $selector)
      )
    | .hardwareProperties.udid
  ' "$DEVICE_JSON" | head -n 1)"
  DEVICE_NAME="$(jq -r --arg selector "$DEVICE_SELECTOR" '
    .result.devices[]
    | select(
        .hardwareProperties.udid == $selector
        or .deviceProperties.name == $selector
        or .identifier == $selector
        or any(.connectionProperties.localHostnames[]?; . == $selector)
      )
    | .deviceProperties.name
  ' "$DEVICE_JSON" | head -n 1)"
  if [[ -z "$DEVICE_UDID" || "$DEVICE_UDID" == "null" ]]; then
    echo "Could not resolve device: $DEVICE_SELECTOR" >&2
    exit 1
  fi
fi

echo "Generating Xcode project..."
(
  cd "$IOS_DIR"
  rm -rf "$PROJECT_PATH"
  xcodegen generate >/dev/null
)

echo "Building $SCHEME for $DEVICE_NAME..."
xcodebuild \
  -project "$PROJECT_PATH" \
  -scheme "$SCHEME" \
  -configuration "$CONFIGURATION" \
  -destination "id=$DEVICE_UDID" \
  -derivedDataPath "$DERIVED_DATA_DIR" \
  -allowProvisioningUpdates \
  build \
  DEVELOPMENT_TEAM="$TEAM_ID"

APP_PATH="$DERIVED_DATA_DIR/Build/Products/$CONFIGURATION-iphoneos/MusicboxNative.app"

if [[ ! -d "$APP_PATH" ]]; then
  echo "Built app not found at $APP_PATH" >&2
  exit 1
fi

echo "Installing app on $DEVICE_NAME..."
xcrun devicectl device install app --device "$DEVICE_UDID" "$APP_PATH"

echo "Launching $BUNDLE_ID on $DEVICE_NAME..."
xcrun devicectl device process launch \
  --device "$DEVICE_UDID" \
  --terminate-existing \
  --json-output "$LAUNCH_JSON" \
  "$BUNDLE_ID" \
  >/dev/null

PID="$(jq -r '.result.process.processIdentifier // empty' "$LAUNCH_JSON")"

echo "Native device run complete:"
echo "  device: $DEVICE_NAME"
echo "  udid: $DEVICE_UDID"
echo "  team: $TEAM_ID"
echo "  app: $APP_PATH"
if [[ -n "$PID" ]]; then
  echo "  pid: $PID"
fi
