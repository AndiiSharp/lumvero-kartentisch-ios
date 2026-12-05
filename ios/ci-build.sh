#!/bin/sh
# Lumvero Kartentisch – iOS-Bau auf einem Mac (GitHub Actions).
# 1) Simulator-Build, Abnahme mit Maestro auf einem großen (6,9") und einem kleinen iPhone, echte Screenshots.
# 2) Nur wenn UPLOAD=true: signieren (App-Store-Verteilung) und zu App Store Connect hochladen.
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT/ios/App"
if [ -f Podfile ]; then pod install; SRC="-workspace App.xcworkspace"; else SRC="-project App.xcodeproj"; fi
OUT="$(pwd)/ci-out"
rm -rf "$OUT" build
mkdir -p "$OUT/shots" "$OUT/small"
BUILD_NR="${BUILD_NR:-1}"
xcodebuild -version | tee "$OUT/xcode-version.txt"

echo "== 1) Simulator-Build =="
xcodebuild $SRC -scheme App -configuration Release -sdk iphonesimulator \
  -destination 'generic/platform=iOS Simulator' -derivedDataPath build/sim CODE_SIGNING_ALLOWED=NO build | tail -n 5
APP="build/sim/Build/Products/Release-iphonesimulator/App.app"
BID=$(/usr/libexec/PlistBuddy -c 'Print CFBundleIdentifier' "$APP/Info.plist")
echo "Bundle-ID: $BID"

pick() { xcrun simctl list devices available -j | python3 -c "
import json,sys,re
want=sys.argv[1]
d=json.load(sys.stdin)['devices']
keys=sorted([k for k in d if 'iOS' in k], key=lambda k:[int(x) for x in re.search(r'iOS-(\d+)(?:-(\d+))?',k).groups(default='0')])
for k in reversed(keys):
    c=[x for x in d[k] if re.search(want, x['name'])]
    if c:
        print(c[-1]['udid']); print(c[-1]['name'], k, file=sys.stderr); sys.exit()
sys.exit(1)" "$1"; }

BIG=$(pick 'iPhone \d+ Pro Max$')
SMALL=$(pick 'iPhone SE|iPhone 1[3-6] mini|iPhone 16e|iPhone 17e' || pick 'iPhone \d+$')

start_sim() {
  xcrun simctl boot "$1" 2>/dev/null || true
  xcrun simctl bootstatus "$1" -b > /dev/null
  xcrun simctl status_bar "$1" override --time 9:41 --dataNetwork wifi --wifiBars 3 --cellularBars 4 --batteryState charged --batteryLevel 100 || true
  xcrun simctl uninstall "$1" "$BID" 2>/dev/null || true
  xcrun simctl install "$1" "$APP"
}
# Start mit festem Test-Seed (Startparameter, nur im Test gesetzt)
launch() { xcrun simctl terminate "$1" "$BID" 2>/dev/null || true; xcrun simctl launch "$1" "$BID" -lkTestSeed "$2"; sleep 4; }
fresh() { xcrun simctl uninstall "$1" "$BID" 2>/dev/null || true; xcrun simctl install "$1" "$APP"; }

export PATH="$PATH:$HOME/.maestro/bin"
FAIL=0
run_flow() { # udid flow ausgabe
  echo "-- Maestro: $2"
  TOD=$(mktemp -d)
  # Ein zweiter Versuch nur, wenn der Maestro-Treiber selbst nicht startet (Infrastruktur), nie bei einem fehlgeschlagenen App-Schritt.
  RC=1
  for attempt in 1 2; do
    if (cd "$TOD" && maestro --device "$1" test --test-output-dir "$TOD/out" --format junit --output "$OUT/$(basename "$2" .yaml)-$(basename "$3").xml" "$2") > "$TOD/maestro.log" 2>&1; then RC=0; else RC=$?; fi
    cat "$TOD/maestro.log"
    if [ "$RC" != 0 ] && grep -q "driver not ready" "$TOD/maestro.log"; then echo "Maestro-Treiber nicht bereit – Wiederholung $attempt"; sleep 10; continue; fi
    break
  done
  if [ "$RC" = 0 ]; then echo "OK: $2"
  else echo "FEHLER: $2"; FAIL=1; xcrun simctl io "$1" screenshot "$3/fehler-$(basename "$2" .yaml).png" || true; fi
  # Eigene Screenshots (01-…, 02-…, ende-…) aus Maestros Ausgabeordner übernehmen
  find "$TOD" -type f \( -name '[0-9][0-9]-*.png' -o -name 'ende-*.png' \) -exec cp {} "$3/" \; || true
  rm -rf "$TOD"
}

node "$ROOT/tools/maestro-gen.mjs" "$ROOT/.maestro/gen"

echo "== 2) Abnahme auf großem iPhone ($BIG) =="
start_sim "$BIG"
launch "$BIG" 303; run_flow "$BIG" "$ROOT/.maestro/home.yaml" "$OUT/shots"
run_flow "$BIG" "$ROOT/.maestro/gen/freecell.yaml" "$OUT/shots"
fresh "$BIG"; launch "$BIG" 12; run_flow "$BIG" "$ROOT/.maestro/gen/klondike.yaml" "$OUT/shots"
fresh "$BIG"; launch "$BIG" 21; run_flow "$BIG" "$ROOT/.maestro/gen/spider.yaml" "$OUT/shots"
fresh "$BIG"; launch "$BIG" 7; run_flow "$BIG" "$ROOT/.maestro/maumau-bot.yaml" "$OUT/shots"
fresh "$BIG"; launch "$BIG" 5; run_flow "$BIG" "$ROOT/.maestro/schwimmen-handoff.yaml" "$OUT/shots"
xcrun simctl spawn "$BIG" log show --last 30m --style compact --predicate 'process == "App"' > "$OUT/big-log.txt" 2>/dev/null || true
xcrun simctl shutdown "$BIG" || true

echo "== 3) Lesbarkeit auf kleinem iPhone ($SMALL) =="
start_sim "$SMALL"
launch "$SMALL" 12; run_flow "$SMALL" "$ROOT/.maestro/home.yaml" "$OUT/small"
run_flow "$SMALL" "$ROOT/.maestro/gen/klondike.yaml" "$OUT/small"
fresh "$SMALL"; launch "$SMALL" 7; run_flow "$SMALL" "$ROOT/.maestro/maumau-bot.yaml" "$OUT/small"
xcrun simctl shutdown "$SMALL" || true
echo "FAIL=$FAIL" > "$OUT/abnahme.txt"
[ "$FAIL" = 0 ] || { echo "Abnahme fehlgeschlagen – kein Upload."; exit 1; }

if [ "$UPLOAD" != "true" ]; then echo "== Upload nicht angefordert (UPLOAD=$UPLOAD) =="; exit 0; fi
[ -n "$ASC_KEY_ID" ] && [ -n "$ASC_KEY_P8" ] && [ -n "$TEAM_ID" ] || { echo "Upload angefordert, aber Schlüssel fehlen."; exit 1; }

echo "== 4) Signieren und zu App Store Connect hochladen (Build $BUILD_NR) =="
KEYDIR=$(mktemp -d)
KEY="$KEYDIR/AuthKey_$ASC_KEY_ID.p8"
BODY=$(printf '%s' "$ASC_KEY_P8" | tr -d '\r\n ' | sed -e 's/-----BEGINPRIVATEKEY-----//' -e 's/-----ENDPRIVATEKEY-----//')
{ echo "-----BEGIN PRIVATE KEY-----"; echo "$BODY" | fold -w 64; echo "-----END PRIVATE KEY-----"; } > "$KEY"
AUTH="-authenticationKeyPath $KEY -authenticationKeyID $ASC_KEY_ID -authenticationKeyIssuerID $ASC_ISSUER_ID"
KC="$KEYDIR/build.keychain-db"; KCPW=ci-temp
security create-keychain -p "$KCPW" "$KC"
security set-keychain-settings -lut 21600 "$KC"
security unlock-keychain -p "$KCPW" "$KC"
printf '%s' "$DIST_P12_B64" | base64 --decode > "$KEYDIR/dist.p12"
security import "$KEYDIR/dist.p12" -k "$KC" -P "$DIST_P12_PASS" -T /usr/bin/codesign -T /usr/bin/security -T /usr/bin/productbuild > /dev/null
security set-key-partition-list -S apple-tool:,apple:,codesign: -s -k "$KCPW" "$KC" > /dev/null
security list-keychains -d user -s "$KC" $(security list-keychains -d user | tr -d '"')
for D in "$HOME/Library/MobileDevice/Provisioning Profiles" "$HOME/Library/Developer/Xcode/UserData/Provisioning Profiles"; do
  mkdir -p "$D"; printf '%s' "$PROFILE_B64" | base64 --decode > "$D/$PROFILE_UUID.mobileprovision"
done
xcodebuild $SRC -scheme App -configuration Release -destination 'generic/platform=iOS' \
  -archivePath build/App.xcarchive DEVELOPMENT_TEAM="$TEAM_ID" CODE_SIGNING_ALLOWED=NO \
  CURRENT_PROJECT_VERSION="$BUILD_NR" archive | tail -n 5
cat > build/export.plist <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>method</key><string>app-store-connect</string>
  <key>destination</key><string>upload</string>
  <key>teamID</key><string>$TEAM_ID</string>
  <key>signingStyle</key><string>manual</string>
  <key>signingCertificate</key><string>Apple Distribution</string>
  <key>provisioningProfiles</key><dict><key>$BID</key><string>$PROFILE_UUID</string></dict>
  <key>uploadSymbols</key><true/>
  <key>manageAppVersionAndBuildNumber</key><false/>
</dict></plist>
EOF
set +e
xcodebuild -exportArchive -archivePath build/App.xcarchive -exportOptionsPlist build/export.plist \
  -exportPath "$OUT/export" $AUTH > "$OUT/upload-log.txt" 2>&1
RC=$?
set -e
tail -n 20 "$OUT/upload-log.txt"
security delete-keychain "$KC" || true
rm -rf "$KEYDIR"
[ $RC = 0 ] || { echo "Upload fehlgeschlagen (RC=$RC) – Status in App Store Connect prüfen, nicht blind wiederholen."; exit 1; }
echo "HOCHGELADEN: Version 1.0.0 Build $BUILD_NR (Verarbeitung in App Store Connect folgt)"
