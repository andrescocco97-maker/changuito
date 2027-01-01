# arma el instalador con las herramientas de Android (sin gradle)
set -e; B=$ANDROID_HOME/build-tools/35.0.0;J=$ANDROID_HOME/platforms/android-35/android.jar;rm -rf out;mkdir -p out/c out/d
$B/aapt2 compile --dir app/res -o out/res.zip
$B/aapt2 link -o out/a.apk -I $J --manifest app/AndroidManifest.xml -A app/assets out/res.zip --java out/gen
javac -encoding UTF-8 -source 11 -target 11 -classpath $J -d out/c $(find app/src out/gen -name '*.java') 2>&1 | grep -v "^Picked\|warning\|^Note" || true
$B/d8 --release --min-api 26 --lib $J --output out/d $(find out/c -name '*.class')
(cd out/d && zip -q ../a.apk classes.dex)
$B/zipalign -f 4 out/a.apk out/b.apk
$B/apksigner sign --ks "$LLAVE" --ks-pass env:CLAVE --out changuito-carga.apk out/b.apk; $B/apksigner verify --print-certs changuito-carga.apk | head -2
