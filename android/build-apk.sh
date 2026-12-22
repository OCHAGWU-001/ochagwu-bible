#!/bin/bash
# OCHAGWU Bible Android build — Play Store standard (Dec 2026):
# targetSdk 36 (Android 16, required for new Play submissions since
# 31 Aug 2026), minSdk 24, package com.isaac.ochagwubible.
#
# Signing: by default this signs with the local DEBUG keystore, which is
# fine for direct installs but NOT uploadable to Google Play. For a Play
# release, point these env vars at Isaac's release keystore (kept OUTSIDE
# this repo, passwords never committed or printed):
#   BIBLE_KEYSTORE=/path/release.keystore BIBLE_KS_PASS=... \
#   BIBLE_KEY_ALIAS=... BIBLE_KEY_PASS=... ./build-apk.sh
# With bundletool available (BUNDLETOOL_JAR=/path/bundletool.jar) it also
# emits the .aab Play requires for new apps.
set -euo pipefail
export JAVA_HOME="${JAVA_HOME:-$HOME/workspace/tools/jdk17}"
export PATH="$JAVA_HOME/bin:$PATH"
SDK="${ANDROID_HOME:-$HOME/workspace/tools/android-sdk}"
BT="$SDK/build-tools/36.0.0"
AJAR="$SDK/platforms/android-36/android.jar"
APP="$HOME/workspace/github-apps/ochagwu-bible/android"
ROOT="$(dirname "$APP")"
VERSION_NAME="3.1"; VERSION_CODE=6
OUT="$APP/builds"; mkdir -p "$OUT" "$APP/obj" "$APP/gen" "$APP/assets"
cd "$APP"
# Keep the WebView assets identical to the web app (single source of truth).
cp "$ROOT/index.html" "$ROOT/style.css" "$ROOT/app.js" "$ROOT/audio.js" "$ROOT/bible-data.js" assets/
rm -rf assets/audio && cp -r "$ROOT/audio" assets/audio
# Packs/logs are for GitHub Releases, not the APK (stream/download instead).
rm -rf assets/audio/packs assets/audio/*.log assets/audio/*.pid
rm -f assets/audio/chapters/*.part* assets/audio/chapters/*.tmp* assets/audio/chapters/*.list.txt
# Only the 10 bundled sample chapters ship in the APK; the rest stream/download.
find assets/audio/chapters -type f ! \( \
  -name '*-0-1.mp3' -o -name '*-18-23.mp3' -o -name '*-19-3.mp3' -o \
  -name '*-22-53.mp3' -o -name '*-39-5.mp3' -o -name '*-42-1.mp3' -o \
  -name '*-42-3.mp3' -o -name '*-44-8.mp3' -o -name '*-45-13.mp3' -o \
  -name '*-65-22.mp3' \) -delete
rm -rf obj/classes obj/res.zip obj/unsigned.apk obj/aligned.apk obj/classes.dex
"$BT/aapt2" compile --dir res -o obj/res.zip
"$BT/aapt2" link -o obj/unsigned.apk -I "$AJAR" --manifest AndroidManifest.xml -A assets \
  --min-sdk-version 24 --target-sdk-version 36 \
  --version-code "$VERSION_CODE" --version-name "$VERSION_NAME" --java gen obj/res.zip
"$JAVA_HOME/bin/javac" -encoding UTF-8 -source 17 -target 17 -cp "$AJAR" \
  -d obj/classes src/com/isaac/ochagwubible/*.java $(find gen -name "*.java")
"$BT/d8" --lib "$AJAR" --min-api 24 --output obj obj/classes/com/isaac/ochagwubible/*.class
cd obj && zip -q unsigned.apk classes.dex && cd ..
"$BT/zipalign" -f 4 obj/unsigned.apk obj/aligned.apk
APK="$OUT/OchagwuBible-v$VERSION_NAME.apk"
if [ -n "${BIBLE_KEYSTORE:-}" ]; then
  "$BT/apksigner" sign --ks "$BIBLE_KEYSTORE" --ks-pass "pass:$BIBLE_KS_PASS" \
    --ks-key-alias "$BIBLE_KEY_ALIAS" --key-pass "pass:$BIBLE_KEY_PASS" \
    --out "$APK" obj/aligned.apk
  echo "Signed with RELEASE keystore (Play-uploadable signing)."
else
  if [ ! -f debug.keystore ]; then
    "$JAVA_HOME/bin/keytool" -genkeypair -keystore debug.keystore -storepass android \
      -keypass android -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 10000 \
      -dname "CN=Isaac Ochagwu Ijachi,O=Isaac,C=NG" >/dev/null 2>&1
  fi
  "$BT/apksigner" sign --ks debug.keystore --ks-pass pass:android --key-pass pass:android \
    --out "$APK" obj/aligned.apk
  echo "WARNING: debug-signed build — direct install only, NOT Play-uploadable."
  echo "Set BIBLE_KEYSTORE/BIBLE_KS_PASS/BIBLE_KEY_ALIAS/BIBLE_KEY_PASS for a release build."
fi
"$BT/apksigner" verify --verbose "$APK" | head -5
"$BT/aapt2" dump badging "$APK" | head -5 || true
ls -lh "$APK"

# Optional Android App Bundle (.aab) — required format for new Play apps.
if [ -n "${BUNDLETOOL_JAR:-}" ] && [ -f "$BUNDLETOOL_JAR" ]; then
  "$BT/aapt2" link --proto-format -o obj/base.apk -I "$AJAR" \
    --manifest AndroidManifest.xml -A assets \
    --min-sdk-version 24 --target-sdk-version 36 \
    --version-code "$VERSION_CODE" --version-name "$VERSION_NAME" obj/res.zip
  rm -rf obj/bundle && mkdir -p obj/bundle/base/{manifest,dex,res,assets}
  (cd obj/bundle/base && unzip -q ../../base.apk)
  mv obj/bundle/base/AndroidManifest.xml obj/bundle/base/manifest/
  mv obj/bundle/base/resources.pb obj/bundle/base/ 2>/dev/null || true
  cp obj/classes.dex obj/bundle/base/dex/
  (cd obj/bundle/base && zip -qr ../base.zip manifest dex res assets resources.pb)
  AAB="$OUT/OchagwuBible-v$VERSION_NAME.aab"
  "$JAVA_HOME/bin/java" -jar "$BUNDLETOOL_JAR" build-bundle \
    --modules=obj/bundle/base.zip --output="$AAB" --overwrite
  # bundletool does not sign; jarsigner does (Play requires a signed .aab).
  if [ -n "${BIBLE_KEYSTORE:-}" ]; then
    "$JAVA_HOME/bin/jarsigner" -keystore "$BIBLE_KEYSTORE" \
      -storepass "$BIBLE_KS_PASS" -keypass "$BIBLE_KEY_PASS" "$AAB" "$BIBLE_KEY_ALIAS"
  else
    "$JAVA_HOME/bin/jarsigner" -keystore debug.keystore \
      -storepass android -keypass android "$AAB" androiddebugkey
    echo "WARNING: .aab is debug-signed — rebuild with release keystore for Play."
  fi
  ls -lh "$AAB"
fi
