#!/bin/sh
# Builds an installable Android app that runs without the development server.
#   npm run apk -- https://sort.example.com    the server that sorts notes
#   npm run apk                                no server: notes are kept, sorting is off
# Needs Android Studio. Signed with the test key, so it's for trying out, not for Google Play.
set -e
cd "$(dirname "$0")/.."
export EXPO_PUBLIC_PALLOW_SERVER="${1:-}"
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
export JAVA_HOME="${JAVA_HOME:-/Applications/Android Studio.app/Contents/jbr/Contents/Home}"
CI=1 npx expo prebuild -p android --no-install
cd android
# The server address is baked in, so the bundle is always made afresh.
rm -rf app/build/generated/assets app/build/generated/sourcemaps
./gradlew assembleRelease -PreactNativeArchitectures="${ARCH:-arm64-v8a}"
mkdir -p ../dist
cp app/build/outputs/apk/release/app-release.apk ../dist/pallow.apk
echo "Ready: app/dist/pallow.apk"
