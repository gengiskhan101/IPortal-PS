#!/bin/bash
# Compila o APK do IPortal PS a partir do código-fonte.
#
# Pré-requisitos:
#   - JDK 17 (defina JAVA_HOME ou tenha o java no PATH)
#   - Android SDK com build-tools 34.0.0 e platform android-34
#     (defina ANDROID_SDK_ROOT ou ANDROID_HOME)
#
# Assinatura: usa ./iportal.keystore (fora do Git). Se não existir, gera uma
# chave nova sua — defina a senha em KEYSTORE_PASS. Quem compila do fonte
# assina com a própria chave; o APK resultante não instala por cima do
# oficial, e vice-versa.
set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"
JAVA_HOME="${JAVA_HOME:-$(dirname "$(dirname "$(readlink -f "$(command -v java)")")")}"
SDK="${ANDROID_SDK_ROOT:-${ANDROID_HOME:-$HOME/Android/Sdk}}"
BT="$SDK/build-tools/34.0.0"
AJAR="$SDK/platforms/android-34/android.jar"
KEYSTORE="${KEYSTORE:-$ROOT/iportal.keystore}"
if [ -z "$KEYSTORE_PASS" ]; then
  echo "Defina KEYSTORE_PASS com a senha da sua chave de assinatura." >&2
  exit 1
fi

cd "$ROOT/android"
rm -rf build && mkdir -p build/compiled build/classes build/assets/www/icons
cp "$ROOT/www/index.html" "$ROOT/www/app.js" "$ROOT/www/i18n.js" \
   "$ROOT/www/qrcode.js" "$ROOT/www/logic.js" "$ROOT/www/icon-512.png" \
   build/assets/www/
cp "$ROOT/www/icons/plm.png" "$ROOT/www/icons/prospero.png" \
   "$ROOT/www/icons/shadowmount.png" "$ROOT/www/icons/download.png" \
   "$ROOT/www/icons/clean.png" \
   build/assets/www/icons/
"$BT/aapt2" compile --dir res -o build/compiled/res.zip
"$BT/aapt2" link -o build/unsigned.apk -I "$AJAR" \
  --manifest AndroidManifest.xml -A build/assets build/compiled/res.zip
"$JAVA_HOME/bin/javac" -encoding UTF-8 -source 17 -target 17 -cp "$AJAR" \
  -d build/classes src/com/gengiskhan/iportalps/MainActivity.java
"$BT/d8" --lib "$AJAR" --output build build/classes/com/gengiskhan/iportalps/*.class
(cd build && zip -q unsigned.apk classes.dex)
"$BT/zipalign" -f 4 build/unsigned.apk build/aligned.apk
if [ ! -f "$KEYSTORE" ]; then
  "$JAVA_HOME/bin/keytool" -genkeypair -keystore "$KEYSTORE" -alias iportal \
    -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass "$KEYSTORE_PASS" -keypass "$KEYSTORE_PASS" \
    -dname "CN=IPortal PS, O=IPortal PS, C=BR"
fi
mkdir -p "$ROOT/dist"
"$BT/apksigner" sign --ks "$KEYSTORE" --ks-pass "pass:$KEYSTORE_PASS" \
  --key-pass "pass:$KEYSTORE_PASS" \
  --out "$ROOT/dist/IPortal-PS-0.1.0-beta.apk" build/aligned.apk
echo "BUILD-OK: dist/IPortal-PS-0.1.0-beta.apk"
