#!/usr/bin/env bash
# Internal builds only. Keep one installation identity across local upgrades.
set -euo pipefail
cd "$(dirname "$0")/.."
export NODE_ENV=production
tools="${ANDROID_HOME:?Set ANDROID_HOME to your Android SDK}/build-tools/36.0.0"
if [[ ! -x android/gradlew ]]; then npm run native -- --platform android; fi
# Clear previously generated raw JS assets so switching catalog DB versions never bundles stale DBs.
rm -rf android/app/build/generated/res/react/release/raw android/app/build/intermediates/packaged_res/release/packageReleaseResources/raw
(cd android && "${GRADLE_CMD:-./gradlew}" :app:assembleRelease -PreactNativeArchitectures=arm64-v8a "$@")

# The Expo template signs with a shared debug certificate. Replace it with a
# dedicated local test certificate. Never put the keystore in the APK directory.
key=.android-local/internal.p12
pass=.android-local/internal.pass
mkdir -p dist-android
if [[ ! -e "$key" ]]; then
  (
    umask 077
    mkdir -p .android-local
    if [[ ! -f "$pass" ]]; then openssl rand -hex 32 > "$pass"; fi
    keytool -genkeypair -keystore "$key" -storetype PKCS12 -storepass:file "$pass" \
      -alias filmwiki -dname "CN=Film Wiki Local Test" -keyalg RSA -keysize 3072 -validity 3650
  )
fi
version=$(node -p "require('./app.json').expo.version")
apk="dist-android/FilmWiki-$version-arm64-v8a.apk"
"$tools/apksigner" sign --ks "$key" --ks-pass "file:$pass" --v4-signing-enabled false \
  --out "$apk" android/app/build/outputs/apk/release/app-release.apk
"$tools/apksigner" verify --verbose --print-certs "$apk"
"$tools/zipalign" -c -P 16 4 "$apk"
shasum -a 256 "$apk" | tee "$apk.sha256"
