#!/bin/bash
# Build "Острова знаний" for iOS and (optionally) upload to TestFlight. Run on the Mac.
# Needs: Xcode, xcodegen (brew install xcodegen), DEVELOPMENT_TEAM env,
# for upload: ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_PATH (.p8) env.
# Usage: DEVELOPMENT_TEAM=XXXX ./build.sh [build_number] [--upload]
set -euo pipefail
cd "$(dirname "$0")"
BUILD_NO="${1:-1}"
UPLOAD="${2:-}"
REMOTE=https://d2ol7oe51mr4n9.cloudfront.net/user_3MltbGSERLLEunCBA7QS1ZOxugl
ICON_URL="${ICON_URL:-https://d8j0ntlcm91z4.cloudfront.net/user_3MltbGSERLLEunCBA7QS1ZOxugl/hf_20261218_132156_e90c500f-88a4-4c50-a5dc-2df8e08a3ae8.a608bd883b0d7e49847ab58cb6cb730df50dce2efcca68ec59ec50889f5e4c93.png}"

# 1. Web bundle (offline copy of ../islands without tools)
rm -rf web && mkdir web
rsync -a --exclude tools --exclude '*.md' ../islands/ web/
mkdir -p web/art
curl -sfL -o web/art/map.webp "$REMOTE/f14aac6e-805a-41a0-9c62-6435c807459d.webp"
curl -sfL -o web/art/sky.webp "$REMOTE/be4b4a4b-7a6c-4dff-86bd-86250aae8bd0.webp"
curl -sfL -o web/art/owl.webp "$REMOTE/4a721e32-b2f8-4725-a444-e8e7b91cb2d2.webp"
curl -sfL -o web/art/map2.webp "$REMOTE/1745fb08-df09-4db6-90aa-276aec3c966e.webp"
# extra art listed in web/art-manifest.txt (name url per line), if any
if [ -f ../islands/art-manifest.txt ]; then
  while read -r name url; do [ -n "$name" ] && curl -sfL -o "web/art/$name" "$url"; done < ../islands/art-manifest.txt
fi

# 2. Icon 1024x1024, no alpha
curl -sfL -o /tmp/islands-icon.png "$ICON_URL"
sips -s format png -z 1024 1024 /tmp/islands-icon.png --out Assets.xcassets/AppIcon.appiconset/icon-1024.png >/dev/null
python3 - <<'PY'
from pathlib import Path
import subprocess
p = 'Assets.xcassets/AppIcon.appiconset/icon-1024.png'
# drop alpha channel (App Store rejects icons with alpha)
subprocess.run(['sips', '-s', 'format', 'jpeg', p, '--out', '/tmp/i.jpg'], check=True, capture_output=True)
subprocess.run(['sips', '-s', 'format', 'png', '/tmp/i.jpg', '--out', p], check=True, capture_output=True)
PY

# 3. Project + archive
xcodegen generate
xcodebuild -project KnowledgeIslands.xcodeproj -scheme KnowledgeIslands -configuration Release \
  -destination 'generic/platform=iOS' -archivePath build/KnowledgeIslands.xcarchive \
  CURRENT_PROJECT_VERSION="$BUILD_NO" DEVELOPMENT_TEAM="$DEVELOPMENT_TEAM" \
  -allowProvisioningUpdates \
  ${ASC_KEY_ID:+-authenticationKeyPath "$ASC_KEY_PATH" -authenticationKeyID "$ASC_KEY_ID" -authenticationKeyIssuerID "$ASC_ISSUER_ID"} \
  archive

# 4. Export (+ upload to App Store Connect / TestFlight)
DEST=export; [ "$UPLOAD" = "--upload" ] && DEST=upload
cat > build/ExportOptions.plist <<PL
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>method</key><string>app-store-connect</string>
<key>destination</key><string>$DEST</string>
<key>signingStyle</key><string>automatic</string>
<key>teamID</key><string>$DEVELOPMENT_TEAM</string>
<key>manageAppVersionAndBuildNumber</key><false/>
</dict></plist>
PL
xcodebuild -exportArchive -archivePath build/KnowledgeIslands.xcarchive -exportPath build/out \
  -exportOptionsPlist build/ExportOptions.plist -allowProvisioningUpdates \
  ${ASC_KEY_ID:+-authenticationKeyPath "$ASC_KEY_PATH" -authenticationKeyID "$ASC_KEY_ID" -authenticationKeyIssuerID "$ASC_ISSUER_ID"}
echo "Done: build $BUILD_NO ($DEST)"
