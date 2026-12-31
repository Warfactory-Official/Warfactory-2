#!/usr/bin/env bash
# Offline-session WF2 client: Modpack Assembler resolves the mod set, portablemc installs NeoForge and launches.
#
#   ./run-client.sh                        resolve mods, install loader, launch
#   ./run-client.sh --local                own mods from sibling repos (system gradle) instead of maven
#   ./run-client.sh --server-connect h:p   quick-play join
#   ./run-client.sh --dry-run              print plan + command; no apply/install/launch
#   ./run-client.sh --no-launch            resolve + install only
#
# env: WF_USER=Dev WF_XMX=8G WF_JVM_ARGS= WF_DEBUG_PORT=<port> WF_INSTANCE=<src root>/run/wf2-client WF_MAIN_DIR=~/.local/share/wf2-client
#      WF_CD_CLI=<ModpackAssembler cli-*-all.jar> JDK_21 JDK_25 WF_LOCAL_ONLY=wflib,combinedassault PMC_VERSION=5.0.6
set -euo pipefail

PACK_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SRC_ROOT="$(dirname "$PACK_DIR")"
INSTANCE="$(realpath -m "${WF_INSTANCE:-$SRC_ROOT/run/wf2-client}")"
MAIN_DIR="$(realpath -m "${WF_MAIN_DIR:-$HOME/.local/share/wf2-client}")"
USERNAME="${WF_USER:-Dev}"
XMX="${WF_XMX:-8G}"
PMC="portablemc@${PMC_VERSION:-5.0.6}"
CDN="$MAIN_DIR/cdn"
LOCAL=0 DRY=0 LAUNCH=1 SERVER=""

die() { echo "error: $*" >&2; exit 1; }
log() { echo ">> $*"; }

while [ $# -gt 0 ]; do
    case "$1" in
        --local)          LOCAL=1 ;;
        --dry-run)        DRY=1 ;;
        --no-launch)      LAUNCH=0 ;;
        --server-connect) [ $# -ge 2 ] || die "--server-connect needs host[:port]"; SERVER="$2"; shift ;;
        -h|--help)        sed -n '2,14p' "$0"; exit 0 ;;
        *)                die "unknown argument $1" ;;
    esac
    shift
done

# ---- pack metadata -------------------------------------------------------------------------------------------------
read -r MC_VERSION NEOFORGE < <(python3 -I - "$PACK_DIR/pakku-lock.json" <<'EOF'
import json, sys
lock = json.load(open(sys.argv[1]))
print(lock["mc_versions"][0], lock["loaders"]["neoforge"])
EOF
)

# Java's UUID.nameUUIDFromBytes: md5, version 3, IETF variant.
OFFLINE_UUID="$(python3 -I - "$USERNAME" <<'EOF'
import hashlib, sys
b = bytearray(hashlib.md5(("OfflinePlayer:" + sys.argv[1]).encode()).digest())
b[6] = b[6] & 0x0F | 0x30
b[8] = b[8] & 0x3F | 0x80
h = b.hex()
print(f"{h[:8]}-{h[8:12]}-{h[12:16]}-{h[16:20]}-{h[20:]}")
EOF
)"

# ---- JDK -----------------------------------------------------------------------------------------------------------
find_jdk() {
    local major="$1" override="JDK_$1" cand
    local -a cands=()
    [ -n "${!override:-}" ] && cands+=("${!override}")
    while IFS= read -r cand; do cands+=("$cand"); done < <(
        { ls -d "$HOME"/.jdks/temurin-"$major"* "$HOME"/.jdks/openjdk-"$major"* 2>/dev/null || true; } | sort -rV)
    cands+=("/usr/lib/jvm/java-$major-openjdk")
    for cand in "${cands[@]}"; do
        if [ -x "$cand/bin/java" ] && "$cand/bin/java" -version 2>&1 | grep -qE "version \"$major[.\"]"; then
            echo "$cand"; return 0
        fi
    done
    die "no JDK $major found (set JDK_$major to a JDK home)"
}
JDK21="$(find_jdk 21)"
JAVA="$JDK21/bin/java"

# ---- Modpack Assembler CLI ------------------------------------------------------------------------------------------
CD_CLI="${WF_CD_CLI:-$(ls -t "$SRC_ROOT"/ModpackAssembler/cli/build/libs/cli-*-all.jar 2>/dev/null | head -1 || true)}"
[ -f "$CD_CLI" ] || die "Modpack Assembler CLI jar missing; build: cd $SRC_ROOT/ModpackAssembler && flock -w 7200 /tmp/wf-gradle.lock gradle :cli:fatJar"
cd_cli() { "$JAVA" -jar "$CD_CLI" "$@"; }

# ---- own mods from source (--local) ---------------------------------------------------------------------------------
# id|repo|jdk|gradle args|libs dir|local jar regex|instance jar prefix replaced
LOCAL_MODS='ahf|Advanced-Hitbox-Framework|21|:1.21.1:assemble|versions/1.21.1/build/libs|ahf-1.21.1-NeoForge-[0-9][0-9A-Za-z.]*\.jar|ahf-
gemrender|GemRender|25|:1.21.1:assemble|versions/1.21.1/build/libs|gemrender-[0-9][0-9A-Za-z.]*\.jar|gemrender-
wflib|WF-Ballistics|21|assemble|build/libs|wflib-[0-9][0-9A-Za-z.]*\.jar|wflib-
wfmedical|WFMedical|21|assemble|build/libs|wfmedical-[0-9][0-9A-Za-z.]*\.jar|wfmedical-
combinedassault|CombinedAssault|21|assemble|build/libs|combinedassault-1\.21\.1-[0-9][0-9A-Za-z.]*\.jar|combinedassault-
mineassault|MineAssault|21|assemble|build/libs|mineassault-[0-9][0-9A-Za-z.]*\.jar|mineassault-
boxy|Boxy|21|assemble|build/libs|boxy-[0-9][0-9.]*-[a-z]+\.[0-9]+\.jar|boxy-
wfcore|Warfactory-Modern-Core|21|assemble|build/libs|wfcore-[0-9][0-9A-Za-z.]*\.jar|wfcore-
warforge|WarForge-Remaintained|25|:1.21.1-neoforge:assemble|versions/1.21.1-neoforge/build/libs|warforge-remaintained-1\.21\.1-neoforge-[0-9][0-9A-Za-z.]*\.jar|warforge-remaintained-
wfweight|Ultimate-Weight|25|:1.21.1:neoforge:assemble :1.21.1:neoforge:shadowJar|versions/1.21.1/neoforge/build/libs|wfweight-1\.21\.1-NeoForge-[0-9][0-9A-Za-z.]*\.jar|wfweight-'

wanted_local() {
    [ -z "${WF_LOCAL_ONLY:-}" ] || case ",$WF_LOCAL_ONLY," in *",$1,"*) return 0 ;; *) return 1 ;; esac
}

local_mods_each() { # callback receives: id repo jdk gradle libs regex prefix
    local id repo jdk gradle libs regex prefix
    while IFS='|' read -r id repo jdk gradle libs regex prefix; do
        wanted_local "$id" || continue
        "$1" "$id" "$repo" "$jdk" "$gradle" "$libs" "$regex" "$prefix"
    done <<< "$LOCAL_MODS"
}

show_local() { log "local $1: $2 \$ gradle $4 (jdk $3) -> $5/$6, replaces mods/$7*"; }

build_local() {
    local id="$1" repo="$2" jdk="$3" gradle="$4" libs="$5" regex="$6" prefix="$7"
    local dir="$SRC_ROOT/$repo" jdk_home jar
    [ -d "$dir" ] || die "$id: no source tree $dir"
    jdk_home="$(find_jdk "$jdk")"
    log "$id: gradle $gradle in $repo ($(git -C "$dir" branch --show-current 2>/dev/null || echo no-git), jdk $jdk)"
    # shellcheck disable=SC2086  # $gradle holds 1-2 tasks
    ( cd "$dir" && JAVA_HOME="$jdk_home" flock -w 7200 /tmp/wf-gradle.lock gradle --console=plain $gradle ) </dev/null \
        || die "$id: gradle failed in $dir"
    jar="$(find "$dir/$libs" -maxdepth 1 -type f -regex ".*/$regex" -printf '%T@ %p\n' 2>/dev/null | sort -rn | head -1 | cut -d' ' -f2-)"
    [ -n "$jar" ] || die "$id: no jar matching $regex in $dir/$libs"
    find "$INSTANCE/mods" -maxdepth 1 -type f -iname "$prefix*.jar" -delete
    cp "$jar" "$INSTANCE/mods/"
    echo "$(basename "$jar")" >> "$INSTANCE/.wf-local-jars"
    log "$id -> mods/$(basename "$jar")"
}

# ---- launch command ------------------------------------------------------------------------------------------------
PMC_CMD=(uvx "$PMC" start "neoforge::$NEOFORGE"
    --main-dir "$MAIN_DIR" --mc-dir "$INSTANCE"
    --jvm "$JAVA"
    "--jvm-arg=-Xms2G,-Xmx$XMX"
    -u "$USERNAME" -i "$OFFLINE_UUID")
if [ -n "${WF_JVM_ARGS:-}" ]; then
    # shellcheck disable=SC2206  # intentional word splitting
    extra=($WF_JVM_ARGS)
    for a in "${extra[@]}"; do PMC_CMD+=("--jvm-arg=$a"); done
fi
if [ -n "${WF_DEBUG_PORT:-}" ]; then
    # pmc splits --jvm-arg on commas => JDWP spec via argfile; server=n: game JVM dials the IDE listener.
    mkdir -p "$MAIN_DIR"
    echo "-agentlib:jdwp=transport=dt_socket,server=n,suspend=n,address=localhost:$WF_DEBUG_PORT" > "$MAIN_DIR/jdwp.args"
    PMC_CMD+=("--jvm-arg=@$MAIN_DIR/jdwp.args")
fi
if [ -n "$SERVER" ]; then
    PMC_CMD+=(--join-server "${SERVER%%:*}")
    [ "$SERVER" = "${SERVER%%:*}" ] || PMC_CMD+=(--join-server-port "${SERVER##*:}")
fi

log "pack $PACK_DIR: minecraft $MC_VERSION, neoforge $NEOFORGE"
log "instance $INSTANCE | main dir $MAIN_DIR | jdk $JDK21 | user $USERNAME ($OFFLINE_UUID) | Xmx $XMX"

# ---- 1. resolve ----------------------------------------------------------------------------------------------------
log "publish pack -> $CDN (maven snapshot units re-resolve now)"
rm -rf "$CDN"
mkdir -p "$CDN"
cd_cli publish --pakku "$PACK_DIR" --out "$CDN" --channel local --mirror none >"$MAIN_DIR/publish.log" 2>&1 \
    || { tail -20 "$MAIN_DIR/publish.log" >&2; die "publish failed (maven artifact absent? full log $MAIN_DIR/publish.log)"; }
grep -E '^\[info\] mod +(ahf|wflib|gemrender|wfmedical|combinedassault|mineassault|boxy|voxy|gtceu|ae2|wfweight|wfcore|warforge|tessellate) ' \
    "$MAIN_DIR/publish.log" | sed 's/^\[info\] /   /'
CHANNEL="$CDN/local/channel.json"

if [ "$DRY" -eq 1 ]; then
    PLAN_INSTANCE="$INSTANCE"
    if [ ! -d "$INSTANCE" ]; then PLAN_INSTANCE="$(mktemp -d)"; trap 'rm -rf "$PLAN_INSTANCE"' EXIT; fi
    log "plan (client side)"
    cd_cli plan --instance "$PLAN_INSTANCE" --channel "file://$CHANNEL" --side client
    if [ "$LOCAL" -eq 1 ]; then local_mods_each show_local; fi
    log "launch command"
    printf '%q ' "${PMC_CMD[@]}"; echo
    exit 0
fi

mkdir -p "$INSTANCE/mods" "$MAIN_DIR"

# Local jars of a previous --local run would sit beside the maven ones.
if [ -f "$INSTANCE/.wf-local-jars" ]; then
    while IFS= read -r jar; do rm -f "$INSTANCE/mods/$jar"; done < "$INSTANCE/.wf-local-jars"
    rm -f "$INSTANCE/.wf-local-jars"
fi

# Embedded channel: the in-game director updates snapshot units from it without the live CDN.
rm -rf "$INSTANCE/config/modpack-assembler/local"
mkdir -p "$INSTANCE/config/modpack-assembler"
cp -r "$CDN/local" "$INSTANCE/config/modpack-assembler/local"
printf '{\n  "packId": "wf2",\n  "channel": "config/modpack-assembler/local/channel.json",\n  "distributeClientContent": true\n}\n' \
    > "$INSTANCE/config/modpack-assembler/local.json"

log "apply (client side): mods, config, kubejs"
cd_cli apply --instance "$INSTANCE" --side client || die "apply failed"
[ "$LOCAL" -eq 1 ] || cd_cli verify --instance "$INSTANCE" || die "verify failed"

if [ "$LOCAL" -eq 1 ]; then
    local_mods_each build_local
    # Director would re-install the maven jars at launch.
    rm -f "$INSTANCE"/mods/modpack-assembler-*.jar
fi

# Fresh options.txt => accessibility onboarding blocks quick-play.
[ -f "$INSTANCE/options.txt" ] || echo "onboardAccessibility:false" > "$INSTANCE/options.txt"

# ---- 2. loader + game install, 3. launch -----------------------------------------------------------------------------
if [ "$LAUNCH" -eq 0 ]; then
    log "install neoforge $NEOFORGE, libraries, assets (no launch)"
    "${PMC_CMD[@]}" --dry
    log "ready: $INSTANCE ($(find "$INSTANCE/mods" -maxdepth 1 -name '*.jar' | wc -l) mod jars)"
    exit 0
fi
log "launch"
printf '%q ' "${PMC_CMD[@]}"; echo
cd "$INSTANCE"
exec "${PMC_CMD[@]}"
