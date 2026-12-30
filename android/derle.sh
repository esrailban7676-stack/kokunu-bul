#!/usr/bin/env bash
# Android dosyasını (APK) hazırlar. GitHub Actions çalıştırır: .github/workflows/android.yml
set -euo pipefail
cd "$(dirname "$0")"
SDK="${ANDROID_HOME:?Android SDK bulunamadi}"
TOOLS="$SDK/build-tools/$(ls "$SDK/build-tools" | grep -E '^[0-9.]+$' | sort -V | tail -1)"
JAR="$SDK/platforms/$(ls "$SDK/platforms" | grep -E '^android-[0-9]+$' | sort -V | tail -1)/android.jar"
OUT=cikti
rm -rf "$OUT"
mkdir -p "$OUT/gen" "$OUT/classes" "$OUT/res"
cp -r res/. "$OUT/res/"
mkdir -p "$OUT/res/mipmap-xxxhdpi"
cp ../frontend/assets/simge-192.png "$OUT/res/mipmap-xxxhdpi/simge.png"
cp ../frontend/assets/simge-maskable-512.png "$OUT/res/mipmap-xxxhdpi/simge_tam.png"

"$TOOLS/aapt2" compile --dir "$OUT/res" -o "$OUT/res.zip"
"$TOOLS/aapt2" link -o "$OUT/ham.apk" -I "$JAR" --manifest AndroidManifest.xml --java "$OUT/gen" \
  --min-sdk-version 24 --target-sdk-version 34 --version-code "${SURUM:-1}" --version-name "1.0.${SURUM:-1}" "$OUT/res.zip"
javac -encoding UTF-8 -source 8 -target 8 -bootclasspath "$JAR" -d "$OUT/classes" \
  $(find src "$OUT/gen" -name '*.java')
"$TOOLS/d8" --release --min-api 24 --lib "$JAR" --output "$OUT" $(find "$OUT/classes" -name '*.class')
(cd "$OUT" && zip -q ham.apk classes.dex)
"$TOOLS/zipalign" -p -f 4 "$OUT/ham.apk" "$OUT/hizali.apk"

SIFRE="$(openssl rand -hex 16)"
keytool -genkeypair -keystore "$OUT/imza.p12" -storetype PKCS12 -alias kokunu-bul -keyalg RSA -keysize 2048 \
  -validity 10000 -dname "CN=Kokunu Bul" -storepass "$SIFRE" -keypass "$SIFRE"
"$TOOLS/apksigner" sign --ks "$OUT/imza.p12" --ks-pass "pass:$SIFRE" --out "$OUT/kokunu-bul.apk" "$OUT/hizali.apk"
rm -f "$OUT/imza.p12"
"$TOOLS/apksigner" verify --verbose "$OUT/kokunu-bul.apk"
"$TOOLS/aapt2" dump badging "$OUT/kokunu-bul.apk" | head -5
