#!/usr/bin/env bash
# Internal dev-team build: Prism client instance + dedicated server, one zip each, from this pakku project.
#
#   tools/build-internal.sh                  publish + assemble from mods/ as it is
#   tools/build-internal.sh --build-local    tools/build-local-mods.sh first
#   tools/build-internal.sh --out <dir>      default build/internal
#
# <out>/panel = complete server for tools/panel/start.sh.
# Upload <out>/dist/*. Maven/GitHub units re-resolve every launch => testers track snapshots between builds.
set -euo pipefail

PACK_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SRC_ROOT="$(dirname "$PACK_DIR")"
JAVA="${JDK_21:-/usr/lib/jvm/java-21-openjdk}/bin/java"
MA_CONTENT="${MA_CONTENT:-$SRC_ROOT/MineAssault/content/client}"
OUT="$PACK_DIR/build/internal"
BUILD_LOCAL=0

while [ $# -gt 0 ]; do
    case "$1" in
        --build-local) BUILD_LOCAL=1; shift ;;
        --out)         OUT="$(realpath -m "$2")"; shift 2 ;;
        --help|-h)     sed -n '2,8p' "$0"; exit 0 ;;
        *)             echo "unknown argument $1" >&2; exit 2 ;;
    esac
done

[ "$BUILD_LOCAL" -eq 1 ] && "$PACK_DIR/tools/build-local-mods.sh"

CLI="$(ls -t "$SRC_ROOT"/ModpackAssembler/cli/build/libs/cli-*-all.jar | head -1)"
read -r VERSION MC LOADER < <(python3 - "$PACK_DIR" <<'EOF'
import json, pathlib, sys
pack = pathlib.Path(sys.argv[1])
lock = json.loads((pack / "pakku-lock.json").read_text())
print(json.loads((pack / "pakku.json").read_text())["version"], lock["mc_versions"][0], lock["loaders"]["neoforge"])
EOF
)
RELEASE="$VERSION-internal.$(date -u +%Y%m%d-%H%M)"
CHANNEL="$OUT/cdn/internal"
DIST="$OUT/dist"

# Pack ids from internal-ma-packs.txt.
PACKS_OUT=$(python3 - "$MA_CONTENT" "$PACK_DIR/tools/internal-ma-packs.txt" <<'EOF'
import fnmatch, pathlib, sys
root = pathlib.Path(sys.argv[1])
lines = [l.strip() for l in open(sys.argv[2]) if l.strip() and not l.startswith("#")]
include = [g for g in lines if not g.startswith("!")]
exclude = [g[1:] for g in lines if g.startswith("!")]
ids = sorted(p.name for p in root.iterdir() if (p / "pack.mcmeta").is_file()
             and any(fnmatch.fnmatch(p.name, g) for g in include) and not any(fnmatch.fnmatch(p.name, g) for g in exclude))
print("\n".join(ids))
EOF
)
mapfile -t PACKS <<< "$PACKS_OUT"
[ -n "$PACKS_OUT" ] || PACKS=()

echo ">> $RELEASE: minecraft $MC, neoforge $LOADER, ${#PACKS[@]} MineAssault pack(s), $(basename "$CLI")"
rm -rf "$OUT/cdn" "$OUT/client" "$OUT/server" "$DIST"
mkdir -p "$DIST" "$OUT/cache"
"$JAVA" -jar "$CLI" publish --pakku "$PACK_DIR" --out "$OUT/cdn" --channel internal --release "$RELEASE"

apply() {
    for try in 1 2 3; do  # 60+ third-party downloads; finished ones are kept
        "$JAVA" -jar "$CLI" apply --instance "$1" --side "$2" && return
        sleep 15
    done
    return 1
}

# Installed state == embedded manifest => first launch keeps everything and only moves snapshot units.
# MineAssault packs stay untracked: not in the manifest, never touched by the director.
assemble() {
    local game="$1" side="$2" client_content="$3"
    local cd="$game/config/modpack-assembler"
    mkdir -p "$cd" "$game/mineassault/packs"
    cp -r "$CHANNEL" "$cd/internal"
    printf '{\n  "packId": "wf2",\n  "channel": "config/modpack-assembler/internal/channel.json",\n  "distributeClientContent": %s\n}\n' \
        "$client_content" > "$cd/local.json"
    apply "$game" "$side"
    rm -rf "$cd/cache"
    for id in "${PACKS[@]}"; do
        cp -rL "$MA_CONTENT/$id" "$game/mineassault/packs/$id"
    done
    "$PACK_DIR/tools/check-ma-packs.py" "$game"
    "$PACK_DIR/tools/unbundle-maven.py" "$game"
}

echo ">> client"
assemble "$OUT/client/minecraft" client true
"$PACK_DIR/tools/slim-voxy.py" "$OUT/client/minecraft"
cat > "$OUT/client/instance.cfg" <<EOF
InstanceType=OneSix
name=Warfactory 2 Internal $RELEASE
iconKey=warfactory2
OverrideMemory=true
MinMemAlloc=2048
MaxMemAlloc=8192
EOF
cp "$PACK_DIR/tools/icon.png" "$OUT/client/warfactory2.png"  # Prism import: <iconKey>.png in the instance root
cat > "$OUT/client/mmc-pack.json" <<EOF
{
    "components": [
        { "uid": "org.lwjgl3", "version": "3.3.3", "dependencyOnly": true },
        { "uid": "net.minecraft", "version": "$MC", "important": true },
        { "uid": "net.neoforged", "version": "$LOADER" }
    ],
    "formatVersion": 1
}
EOF

echo ">> server"
INSTALLER="$OUT/cache/neoforge-$LOADER-installer.jar"
[ -f "$INSTALLER" ] || curl -fsSL -o "$INSTALLER" \
    "https://maven.neoforged.net/releases/net/neoforged/neoforge/$LOADER/neoforge-$LOADER-installer.jar"
mkdir -p "$OUT/server"
for try in 1 2 3; do  # downloads from Mojang + NeoForge, no retry of its own
    ( cd "$OUT/server" && "$JAVA" -jar "$INSTALLER" --install-server . > "$OUT/cache/server-install.log" 2>&1 ) && break
    tail -20 "$OUT/cache/server-install.log"
    [ "$try" -lt 3 ] || exit 1
    sleep 20
done
rm -f "$OUT/server/"*installer*.log
printf '\n-Xmx8G\n' >> "$OUT/server/user_jvm_args.txt"  # installer writes no trailing newline
assemble "$OUT/server" server false
# c2me-ocl is Java 25 bytecode: fail fast on an older host java.
python3 - "$OUT/server/run.sh" <<'EOF'
import pathlib, sys
run = pathlib.Path(sys.argv[1])
lines = run.read_text().splitlines(keepends=True)
guard = ('JV=$(java -version 2>&1 | sed -n \'s/.*version "\\([0-9]*\\).*/\\1/p\' | head -1)\n'
         '[ "${JV:-0}" -ge 25 ] || { echo "Java 25+ required, found ${JV:-none}" >&2; exit 1; }\n')
run.write_text(lines[0] + guard + "".join(lines[1:]))
EOF

echo ">> zips"
( cd "$OUT/client" && zip -qr -1 "$DIST/wf2-internal-client-$RELEASE.zip" . )
( cd "$OUT/server" && zip -qr -1 "$DIST/wf2-internal-server-$RELEASE.zip" . )
( cd "$DIST" && sha256sum ./*.zip > SHA256SUMS )

# Panel host cannot reach repo.warfactory.co (no NAT hairpin) => maven units included.
echo ">> panel bundle"
rm -rf "$OUT/panel"
mkdir -p "$OUT/panel"
apply "$OUT/server" server
rm -rf "$OUT/server/config/modpack-assembler/cache"
tar -C "$OUT/server" -czf "$OUT/panel/wf2-server.tar.gz" .
ls -la "$DIST"
