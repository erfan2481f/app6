#!/usr/bin/env bash
set -euo pipefail
. signing/signing.env
mkdir -p out
KS=signing/release.jks
if [ ! -f "$KS" ]; then
  echo "No keystore in repo: generating a NEW one. Download and keep out/release.jks safe!"
  keytool -genkeypair -keystore "$KS" -alias "$KEY_ALIAS" -keyalg RSA -keysize 2048 -validity 10000 -storepass "$STORE_PASS" -keypass "$STORE_PASS" -dname "CN=App, O=App, C=IR"
  cp "$KS" out/release.jks
fi
SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-/usr/local/lib/android/sdk}}"
BT=$(ls -d "$SDK"/build-tools/* | sort -V | tail -1)
APK=android/app/build/outputs/apk/release/app-release-unsigned.apk
"$BT/zipalign" -f -p 4 "$APK" out/aligned.apk
"$BT/apksigner" sign --ks "$KS" --ks-key-alias "$KEY_ALIAS" --ks-pass pass:"$STORE_PASS" --key-pass pass:"$STORE_PASS" --out out/app-release-signed.apk out/aligned.apk
"$BT/apksigner" verify out/app-release-signed.apk
rm -f out/aligned.apk out/*.idsig
ls -la out
