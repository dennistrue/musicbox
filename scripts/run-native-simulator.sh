#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
IOS_DIR="$ROOT/native/ios"
PROJECT_PATH="$IOS_DIR/MusicboxNative.xcodeproj"
SCHEME="${SCHEME:-MusicboxNative}"
CONFIGURATION="${CONFIGURATION:-Debug}"
BUNDLE_ID="${BUNDLE_ID:-com.dennistrue.musicboxnative}"
DERIVED_DATA_DIR="${DERIVED_DATA_DIR:-$ROOT/.tmp/native-simulator-run/DerivedData}"
WORK_DIR="${WORK_DIR:-$ROOT/.tmp/native-simulator-run}"
OUTPUT_DIR="${OUTPUT_DIR:-$WORK_DIR/latest}"
DEVICE_SELECTOR="${DEVICE:-${1:-}}"
ORIENTATION="${ORIENTATION:-Landscape Left}"
NORMALIZE_STATUS_BAR="${NORMALIZE_STATUS_BAR:-1}"
APP_MODE="${APP_MODE:-arrangement}"
RAW_SCREENSHOT_PATH="$OUTPUT_DIR/runtime-raw.png"
ROTATED_SCREENSHOT_PATH="$OUTPUT_DIR/runtime-rotated-270.png"
SCRIPT_START_SECONDS="$(date +%s)"
LAST_STAGE_SECONDS="$SCRIPT_START_SECONDS"
REVIEW_READY_SECONDS=""

require_tool() {
  local tool="$1"
  if ! command -v "$tool" >/dev/null 2>&1; then
    echo "$tool is required but was not found on PATH." >&2
    exit 1
  fi
}

mark_stage() {
  local label="$1"
  local now
  now="$(date +%s)"
  local delta=$((now - LAST_STAGE_SECONDS))
  echo "[$label] +${delta}s"
  LAST_STAGE_SECONDS="$now"
}

resolve_named_simulator() {
  local name="$1"
  jq -r --arg name "$name" '
    .devices[][]
    | select(.isAvailable == true and .name == $name)
    | .udid
  ' "$SIMULATOR_JSON" | head -n 1
}

resolve_simulator_name() {
  local udid="$1"
  jq -r --arg udid "$udid" '
    .devices[][]
    | select(.udid == $udid)
    | .name
  ' "$SIMULATOR_JSON" | head -n 1
}

rotate_simulator() {
  local orientation_name="$1"

  osascript - "$orientation_name" <<'APPLESCRIPT'
on run argv
    set orientationName to item 1 of argv
    tell application "Simulator" to activate
    tell application "System Events"
        tell process "Simulator"
            repeat 30 times
                try
                    click menu item orientationName of menu 1 of menu item "Orientation" of menu 1 of menu bar item "Device" of menu bar 1
                    return
                on error
                    delay 0.25
                end try
            end repeat
        end tell
    end tell
    error "Failed to set Simulator orientation to " & orientationName
end run
APPLESCRIPT
}

require_tool xcodegen
require_tool jq
require_tool xcodebuild
require_tool xcrun
require_tool osascript
require_tool sips

mkdir -p "$WORK_DIR" "$OUTPUT_DIR"

APP_LAUNCH_ARGS=()
if [[ "$APP_MODE" == "probe" ]]; then
  APP_LAUNCH_ARGS+=("--runtime-probe")
fi

SIMULATOR_JSON="$(mktemp "$WORK_DIR/simulators.XXXXXX.json")"
trap 'rm -f "$SIMULATOR_JSON"' EXIT

xcrun simctl list devices available -j >"$SIMULATOR_JSON"

if [[ -n "$DEVICE_SELECTOR" ]]; then
  DEVICE_UDID="$(jq -r --arg selector "$DEVICE_SELECTOR" '
    .devices[][]
    | select(
        .isAvailable == true
        and (
          .udid == $selector
          or .name == $selector
        )
      )
    | .udid
  ' "$SIMULATOR_JSON" | head -n 1)"

  if [[ -z "$DEVICE_UDID" ]]; then
    echo "Could not resolve simulator: $DEVICE_SELECTOR" >&2
    exit 1
  fi
else
  DEVICE_UDID="$(resolve_named_simulator "MB2 Musicbox iPhone 14")"
  if [[ -z "$DEVICE_UDID" ]]; then
    DEVICE_UDID="$(resolve_named_simulator "Musicbox iPhone 14")"
  fi
  if [[ -z "$DEVICE_UDID" ]]; then
    DEVICE_UDID="$(resolve_named_simulator "iPhone 14")"
  fi
  if [[ -z "$DEVICE_UDID" ]]; then
    DEVICE_UDID="$(jq -r '
      .devices[][]
      | select(.isAvailable == true and (.name | startswith("iPhone")))
      | .udid
    ' "$SIMULATOR_JSON" | head -n 1)"
  fi
  if [[ -z "$DEVICE_UDID" ]]; then
    echo "Could not find an available iPhone simulator." >&2
    exit 1
  fi
fi

DEVICE_NAME="$(resolve_simulator_name "$DEVICE_UDID")"

echo "Generating Xcode project..."
(
  cd "$IOS_DIR"
  rm -rf "$PROJECT_PATH"
  xcodegen generate >/dev/null
)
mark_stage "xcodegen"

echo "Booting $DEVICE_NAME..."
xcrun simctl boot "$DEVICE_UDID" >/dev/null 2>&1 || true
xcrun simctl bootstatus "$DEVICE_UDID" -b >/dev/null

open -a Simulator --args -CurrentDeviceUDID "$DEVICE_UDID"
mark_stage "boot/open simulator"

echo "Building $SCHEME for $DEVICE_NAME..."
xcodebuild \
  -project "$PROJECT_PATH" \
  -scheme "$SCHEME" \
  -configuration "$CONFIGURATION" \
  -destination "platform=iOS Simulator,id=$DEVICE_UDID" \
  -derivedDataPath "$DERIVED_DATA_DIR" \
  build \
  >/dev/null
mark_stage "xcodebuild"

APP_PATH="$DERIVED_DATA_DIR/Build/Products/$CONFIGURATION-iphonesimulator/MusicboxNative.app"

if [[ ! -d "$APP_PATH" ]]; then
  echo "Built app not found at $APP_PATH" >&2
  exit 1
fi

echo "Installing app on $DEVICE_NAME..."
xcrun simctl install "$DEVICE_UDID" "$APP_PATH" >/dev/null
mark_stage "install"

if [[ "$NORMALIZE_STATUS_BAR" == "1" ]]; then
  echo "Normalizing status bar..."
  xcrun simctl status_bar "$DEVICE_UDID" override \
    --time 9:41 \
    --dataNetwork wifi \
    --wifiBars 3 \
    --cellularMode notSupported \
    --batteryState charged \
    --batteryLevel 100
  mark_stage "status bar override"
else
  echo "Clearing status bar override..."
  xcrun simctl status_bar "$DEVICE_UDID" clear >/dev/null
  mark_stage "status bar clear"
fi

echo "Launching $BUNDLE_ID on $DEVICE_NAME..."
xcrun simctl launch "$DEVICE_UDID" "$BUNDLE_ID" "${APP_LAUNCH_ARGS[@]}" >/dev/null

sleep 2
mark_stage "launch"

echo "Rotating Simulator to $ORIENTATION..."
rotate_simulator "$ORIENTATION"

sleep 2
mark_stage "rotate"

echo "Capturing screenshot..."
rm -f "$RAW_SCREENSHOT_PATH" "$ROTATED_SCREENSHOT_PATH"
xcrun simctl io "$DEVICE_UDID" screenshot "$RAW_SCREENSHOT_PATH" >/dev/null
sips -r 270 "$RAW_SCREENSHOT_PATH" --out "$ROTATED_SCREENSHOT_PATH" >/dev/null
mark_stage "screenshot"
REVIEW_READY_SECONDS="$(date +%s)"

echo "Native simulator run complete:"
echo "  simulator: $DEVICE_NAME"
echo "  udid: $DEVICE_UDID"
echo "  app: $APP_PATH"
echo "  app mode: $APP_MODE"
echo "  raw screenshot: $RAW_SCREENSHOT_PATH"
echo "  rotated screenshot: $ROTATED_SCREENSHOT_PATH"
echo "  review-ready latency: $((REVIEW_READY_SECONDS - SCRIPT_START_SECONDS))s"
