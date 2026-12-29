#!/usr/bin/env bash
set -euo pipefail

# Helper to upload an app's binaries as a GitHub Release on this repo
# Usage:
#   ./add-app.sh <slug> <version> <file1> [file2 ...]
# Example:
#   ./add-app.sh my-notes v1.0.0 ./my-notes-android.apk ./my-notes-windows.exe

if [[ $# -lt 3 ]]; then
  echo "Usage: $0 <slug> <version> <file1> [file2 ...]"
  exit 1
fi

SLUG="$1"
VERSION="$2"
shift 2

TAG="${SLUG}-${VERSION}"
TITLE="${SLUG} ${VERSION}"

echo "Creating release ${TAG} with $# file(s)..."
gh release create "${TAG}" "$@" --title "${TITLE}" --notes "Release ${TITLE}"

echo ""
echo "Done! Add or update this entry in apps.json:"
echo "  \"slug\": \"${SLUG}\","
echo "  \"version\": \"${VERSION}\","
echo "  \"tag\": \"${TAG}\","
echo "  \"downloads\": ["
for file in "$@"; do
  base="$(basename "$file")"
  lower="$(echo "$base" | tr '[:upper:]' '[:lower:]')"
  platform="linux"
  if [[ "$lower" == *.apk ]]; then
    platform="android"
  elif [[ "$lower" == *.exe || "$lower" == *.msi || "$lower" == *win*.zip ]]; then
    platform="windows"
  fi
  echo "    { \"platform\": \"${platform}\", \"file\": \"${base}\" },"
done
echo "  ]"
