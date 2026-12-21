#!/usr/bin/env bash
# Unattended internal build: pull sources -> Content Director CLI + local mods -> tools/build-internal.sh.
# Inputs unchanged since the last successful run => no rebuild.
#
#   tools/auto-build-internal.sh              pull, build if inputs changed
#   tools/auto-build-internal.sh --force      build even if unchanged
#   tools/auto-build-internal.sh --no-pull    use source trees as they are
#
# cron:  0 5 * * *  <pack>/tools/auto-build-internal.sh
# Log: build/internal-build.log. Output: build/internal/dist.
set -euo pipefail

PACK_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SRC_ROOT="$(dirname "$PACK_DIR")"
JDK_21="${JDK_21:-/usr/lib/jvm/java-21-openjdk}"
STAMP="$PACK_DIR/build/internal/.inputs.sha256"
# Trees the build reads: director CLI + jar, MineAssault packs.
REPOS=(Content-Director MineAssault)
PULL=1
FORCE=0

while [ $# -gt 0 ]; do
    case "$1" in
        --force)   FORCE=1; shift ;;
        --no-pull) PULL=0; shift ;;
        --help|-h) sed -n '2,10p' "$0"; exit 0 ;;
        *)         echo "unknown argument $1" >&2; exit 2 ;;
    esac
done

mkdir -p "$PACK_DIR/build/internal"
exec 9> "$PACK_DIR/build/.internal.lock"
flock -n 9 || { echo "another internal build is running" >&2; exit 1; }
exec > >(tee "$PACK_DIR/build/internal-build.log") 2>&1
echo ">> $(date -Is) auto internal build"

if [ "$PULL" -eq 1 ]; then
    for repo in "${REPOS[@]}"; do
        branch="$(git -C "$SRC_ROOT/$repo" branch --show-current)"
        if git -C "$SRC_ROOT/$repo" remote get-url origin > /dev/null 2>&1; then
            echo ">> pull $repo origin/$branch"
            git -C "$SRC_ROOT/$repo" pull --ff-only origin "$branch"
        else
            echo ">> $repo: no origin, local HEAD"
        fi
    done
fi

inputs() {
    for repo in "${REPOS[@]}"; do
        git -C "$SRC_ROOT/$repo" rev-parse HEAD
        git -C "$SRC_ROOT/$repo" status --porcelain
    done
    # MA pack trees are gitignored => stat, not git.
    find -L "$SRC_ROOT/MineAssault/content/client" -type f -printf '%P %s %T@\n' | sort
    # mods/content-director-* is rebuilt every run; covered by its git state above.
    ( cd "$PACK_DIR" && find pakku.json pakku-lock.json content-director.json tools config defaultconfigs kubejs \
        resourcepacks mods -type f ! -name 'content-director-*.jar' -print0 | sort -z | xargs -0 sha256sum )
}
SUM="$(inputs | sha256sum | cut -d' ' -f1)"
if [ "$FORCE" -eq 0 ] && [ -f "$STAMP" ] && [ "$(cat "$STAMP")" = "$SUM" ] && compgen -G "$PACK_DIR/build/internal/dist/*.zip" > /dev/null; then
    echo ">> inputs unchanged since last build, nothing to do (--force to rebuild)"
    exit 0
fi

echo ">> Content Director CLI"
( cd "$SRC_ROOT/Content-Director" && JAVA_HOME="$JDK_21" sh gradlew :cli:fatJar -q ) < /dev/null
# FIXME: openpersistence omitted: Open-Persistence build broken (README Gaps) => frozen jar in mods/.
"$PACK_DIR/tools/build-local-mods.sh" --only content-director
"$PACK_DIR/tools/build-internal.sh"

echo "$SUM" > "$STAMP"
echo ">> $(date -Is) done"
