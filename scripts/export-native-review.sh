#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
IOS_DIR="$ROOT/native/ios"
DERIVED_DATA_DIR="$ROOT/.tmp/native-review-export/DerivedData"
OUTPUT_DIR="${1:-$ROOT/docs/native-review-exports/latest}"

if ! command -v xcodegen >/dev/null 2>&1; then
  echo "xcodegen is required but was not found on PATH." >&2
  exit 1
fi

mkdir -p "$ROOT/.tmp/native-review-export"
mkdir -p "$ROOT/docs/native-review-exports"

echo "Generating Xcode project..."
(
  cd "$IOS_DIR"
  rm -rf "$IOS_DIR/MusicboxNative.xcodeproj"
  xcodegen generate >/dev/null
)

echo "Building native review exporter..."
xcodebuild \
  -project "$IOS_DIR/MusicboxNative.xcodeproj" \
  -scheme MusicboxNativeReviewExport \
  -destination 'platform=macOS' \
  -derivedDataPath "$DERIVED_DATA_DIR" \
  build \
  >/dev/null

echo "Exporting review screens..."
"$DERIVED_DATA_DIR/Build/Products/Debug/MusicboxNativeReviewExport" "$OUTPUT_DIR"

echo "Review export ready:"
echo "  $OUTPUT_DIR/index.html"
