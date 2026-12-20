#!/bin/zsh
# Build "Острова знаний" for Android stores. Run on the Mac.
# Usage: ./build.sh <versionCode> <versionName> [flavors...]   flavors: gp rustore huawei xiaomi (default: all)
# Output: /Volumes/Builds/islands-android/builds/<versionName>-<code>/  (gp: AAB; others: APK + AAB), SHA256SUMS.
# Toolchain: Unity 2022.3's JDK 11, Android SDK and Gradle 7.5.1 (no Android Studio on the Mac).
# Secrets never live in git: signing from ~/relaunch-vault/islands/android/credentials.json, MAX key from
# ~/relaunch-vault/islands/max_sdk_key, store ids / ad units from ~/relaunch-vault/islands/android/stores.env (optional).
# Huawei/Xiaomi IAP bridges and RuStore's Java wrapper are copied in from the Unity games at build time (not in git).
set -euo pipefail
cd "$(dirname "$0")"
CODE=${1:?versionCode}; NAME=${2:?versionName}; shift 2
FLAVORS=(${@:-gp rustore huawei xiaomi})
U=/Volumes/Builds/UnityEditors/2022.3.62f2/PlaybackEngines/AndroidPlayer
FREE=$(df -g / | awk 'NR==2{print $4}'); [ "$FREE" -lt 30 ] && { echo "system disk has ${FREE} GB free (<30): not building"; exit 3; }
export GRADLE_USER_HOME=/Volumes/Builds/islands-android/gradle-home
export JAVA_HOME=$U/OpenJDK ANDROID_HOME=$U/SDK ANDROID_SDK_ROOT=$U/SDK
VAULT=$HOME/relaunch-vault/islands
OUT=/Volumes/Builds/islands-android/builds/$NAME-$CODE
GAMELIB=/Volumes/Builds/relaunch/ecotycoon/xiaomi-iap/EcoTycoon/GameLib
RUSTORE_PKG=$HOME/rustore/samedi/IdleResidence/RuStoreFlavor/packages
REMOTE=https://d2ol7oe51mr4n9.cloudfront.net/user_3MltbGSERLLEunCBA7QS1ZOxugl
ICON_URL="${ICON_URL:-https://d8j0ntlcm91z4.cloudfront.net/user_3MltbGSERLLEunCBA7QS1ZOxugl/hf_20261218_132156_e90c500f-88a4-4c50-a5dc-2df8e08a3ae8.a608bd883b0d7e49847ab58cb6cb730df50dce2efcca68ec59ec50889f5e4c93.png}"

# one build at a time on this Mac (shared with the Unity games)
[ -n "${XB_LOCKED:-}" ] || { export XB_LOCKED=1; exec /usr/bin/lockf -k $HOME/relaunch/tools/.xiaomi_build.lock $0 $CODE $NAME "${FLAVORS[@]}"; }

# 1. Web bundle (offline copy of ../islands without tools) + art, as islands-ios/build.sh
W=app/src/main/assets/web
rm -rf $W && mkdir -p $W/art
rsync -a --exclude tools --exclude '*.md' ../islands/ $W/
grep -oE "^ +[a-z0-9_]+: REMOTE \+ '[^']+'" ../islands/app.js | sed -E "s/^ +([a-z0-9_]+): REMOTE \+ '([^']+)'/\1 \2/" | while read -r name file; do
  curl -sfL --retry 3 -o "$W/art/$name.webp" "$REMOTE/$file"
done
if [ -f ../islands/art-manifest.txt ]; then
  while read -r name url; do [ -n "$name" ] && curl -sfL --retry 3 -o "$W/art/$name" "$url"; done < ../islands/art-manifest.txt
fi
echo "web: $(find $W -type f | wc -l | tr -d ' ') files, $(du -sh $W | cut -f1)"

# 2. Launcher icons (legacy square + round) and the 512 px store icon
curl -sfL -o /tmp/islands-icon.png "$ICON_URL"
for d in mdpi:48 hdpi:72 xhdpi:96 xxhdpi:144 xxxhdpi:192; do
  mkdir -p app/src/main/res/mipmap-${d%%:*}
  sips -s format png -z ${d##*:} ${d##*:} /tmp/islands-icon.png --out app/src/main/res/mipmap-${d%%:*}/ic_launcher.png >/dev/null
done
mkdir -p $OUT && sips -s format png -z 512 512 /tmp/islands-icon.png --out $OUT/icon-512.png >/dev/null

# 3. Shared native pieces from the Unity games
mkdir -p app/src/huawei/java/com/gamelib/huaweiiap app/src/xiaomi/java/com/gamelib/xiaomiiap app/libs
cp $GAMELIB/com.gamelib.iap.huawei/Android~/huaweiiap/src/main/java/com/gamelib/huaweiiap/*.java app/src/huawei/java/com/gamelib/huaweiiap/
cp $GAMELIB/com.gamelib.iap.xiaomi/Android~/xiaomiiap/src/main/java/com/gamelib/xiaomiiap/*.java app/src/xiaomi/java/com/gamelib/xiaomiiap/
T=$(mktemp -d); tar xzf $RUSTORE_PKG/ru.rustore.pay-11.2.0.tgz -C $T; tar xzf $RUSTORE_PKG/ru.rustore.core-10.5.1.tgz -C $T
cp $T/package/Runtime/Android/RuStoreUnityPayClient.aar $T/package/Runtime/Android/RuStoreUnityCore.aar app/libs/; rm -rf $T

# 4. Secrets and versions through the environment only
eval "$(python3 - $VAULT/android <<'PY'
import json, shlex, sys
d = sys.argv[1]; c = json.load(open(d + '/credentials.json'))
for k, v in [('ISLANDS_KEYSTORE', d + '/' + c['keystore']), ('ISLANDS_STOREPASS', c['storePassword']), ('ISLANDS_ALIAS', c['alias']), ('ISLANDS_KEYPASS', c['keyPassword'])]:
    print(f'export {k}={shlex.quote(v)}')
PY
)"
export MAX_SDK_KEY=$(tr -d ' \n' < $VAULT/max_sdk_key)
[ -f $VAULT/android/stores.env ] && source $VAULT/android/stores.env
export ISLANDS_VERSION_CODE=$CODE ISLANDS_VERSION_NAME=$NAME

# 5. Gradle
TASKS=()
for f in "${FLAVORS[@]}"; do F=${(C)f}; TASKS+=(bundle${F}Release); [ $f != gp ] && TASKS+=(assemble${F}Release); done
$JAVA_HOME/bin/java -Xmx64m -cp $U/Tools/gradle/lib/gradle-launcher-7.5.1.jar org.gradle.launcher.GradleMain \
  --no-daemon --continue -q -p . "${TASKS[@]}"

for f in "${FLAVORS[@]}"; do
  cp /Volumes/Builds/islands-android/gradle-build/app/outputs/bundle/${f}Release/app-$f-release.aab $OUT/islands-$NAME-$CODE-$f.aab
  [ $f != gp ] && cp /Volumes/Builds/islands-android/gradle-build/app/outputs/apk/$f/release/app-$f-release.apk $OUT/islands-$NAME-$CODE-$f.apk
done
(cd $OUT && shasum -a 256 *.aab *.apk 2>/dev/null > SHA256SUMS)
ls -l $OUT
