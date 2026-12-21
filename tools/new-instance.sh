#!/usr/bin/env bash
# Fresh Prism instance from the newest internal client build.
#
#   tools/new-instance.sh                    pull + build if inputs changed, then install
#   tools/new-instance.sh --build-local      also rebuild local-mods.tsv jars first (our latest wflib/CA/MA/...)
#   tools/new-instance.sh --no-build         install the newest existing zip in build/internal/dist
#   tools/new-instance.sh --force            rebuild even if inputs unchanged
#   tools/new-instance.sh --name <n>         instance dir/name, default = zip basename
#   tools/new-instance.sh --instances <dir>  default ~/.local/share/PrismLauncher/instances
set -euo pipefail

PACK_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DIST="$PACK_DIR/build/internal/dist"
JDK_21="${JDK_21:-/usr/lib/jvm/java-21-openjdk}"
INSTANCES="${PRISM_INSTANCES:-$HOME/.local/share/PrismLauncher/instances}"
BUILD=1
BUILD_LOCAL=0
FORCE=0
NAME=""

while [ $# -gt 0 ]; do
    case "$1" in
        --build-local) BUILD_LOCAL=1; shift ;;
        --no-build)    BUILD=0; shift ;;
        --force)       FORCE=1; shift ;;
        --name)        NAME="$2"; shift 2 ;;
        --instances)   INSTANCES="$(realpath -m "$2")"; shift 2 ;;
        --help|-h)     sed -n '2,9p' "$0"; exit 0 ;;
        *)             echo "unknown argument $1" >&2; exit 2 ;;
    esac
done

if [ "$BUILD" -eq 1 ]; then
    [ "$BUILD_LOCAL" -eq 1 ] && "$PACK_DIR/tools/build-local-mods.sh"
    args=()
    [ "$FORCE" -eq 1 ] && args+=(--force)
    "$PACK_DIR/tools/auto-build-internal.sh" "${args[@]}"
fi

ZIP="$(ls -t "$DIST"/wf2-internal-client-*.zip 2>/dev/null | head -1 || true)"
[ -n "$ZIP" ] || { echo "no client zip in $DIST" >&2; exit 1; }
( cd "$DIST" && sha256sum -c --ignore-missing SHA256SUMS ) > /dev/null \
    || { echo "SHA256SUMS mismatch for $ZIP" >&2; exit 1; }

NAME="${NAME:-$(basename "$ZIP" .zip)}"
TARGET="$INSTANCES/$NAME"
[ ! -e "$TARGET" ] || { echo "$TARGET exists; pick another --name or remove it" >&2; exit 1; }

mkdir -p "$TARGET"
unzip -q "$ZIP" -d "$TARGET"
# Pack targets MC 1.21.1 => Java 21; Prism's default may pick a newer JDK.
cat >> "$TARGET/instance.cfg" <<EOF
OverrideJavaLocation=true
JavaPath=$JDK_21/bin/java
IgnoreJavaCompatibility=false
EOF
sed -i "s/^name=.*/name=$NAME/" "$TARGET/instance.cfg"

echo ">> installed $TARGET"
echo ">> restart Prism if it is running; instance appears as '$NAME'"
