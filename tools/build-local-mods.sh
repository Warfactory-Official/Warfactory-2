#!/usr/bin/env bash
# Build the Warfactory mods from source and assemble mods/.
#
#   tools/build-local-mods.sh                 build everything in local-mods.tsv
#   tools/build-local-mods.sh --only wfcore,gtceu
#   tools/build-local-mods.sh --no-build      collect jars already built, skip gradle
#   tools/build-local-mods.sh --list          show the manifest and exit
#
# Afterwards the mods/*.jar entries in pakku.json match what is actually in mods/.
set -uo pipefail

PACK_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SRC_ROOT="$(dirname "$PACK_DIR")"
MANIFEST="$PACK_DIR/tools/local-mods.tsv"
MODS_DIR="$PACK_DIR/mods"

# A gradle launcher per major version. Override from the environment for a different layout.
JDK_21="${JDK_21:-/usr/lib/jvm/java-21-openjdk}"
JDK_25="${JDK_25:-/usr/lib/jvm/java-25-openjdk}"

ONLY=""
DO_BUILD=1
GRADLE_ARGS=()

while [ $# -gt 0 ]; do
    case "$1" in
        --only)     ONLY="$2"; shift 2 ;;
        --only=*)   ONLY="${1#*=}"; shift ;;
        --no-build) DO_BUILD=0; shift ;;
        --list)     grep -v '^#' "$MANIFEST" | grep -v '^$' | column -t -s "$(printf '\t')"; exit 0 ;;
        --help|-h)  sed -n '2,10p' "$0"; exit 0 ;;
        *)          GRADLE_ARGS+=("$1"); shift ;;
    esac
done

mkdir -p "$MODS_DIR"
built=(); failed=(); skipped=()

wanted() {
    [ -z "$ONLY" ] && return 0
    case ",$ONLY," in *",$1,"*) return 0 ;; *) return 1 ;; esac
}

# Newest jar matching the glob, ignoring the variants gradle leaves beside the real one.
pick_jar() {
    find "$1" -maxdepth 1 -name "$2" -type f 2>/dev/null \
        | grep -vE -- '-(sources|dev|javadoc|slim|shadow|all)\.jar$' \
        | xargs -r ls -t 2>/dev/null | head -1
}

while IFS=$'\t' read -r id repo task libs glob java; do
    case "$id" in ''|\#*) continue ;; esac
    wanted "$id" || continue

    # The glob doubles as the delete key against mods/ below, so a bare '*.jar' would
    # take every other mod's jar with it. Refuse anything that is not anchored to a name.
    glob_prefix="${glob%%\**}"
    if [ -z "$glob" ] || [ "${#glob_prefix}" -lt 3 ]; then
        echo "!! $id: jar glob '$glob' is too broad to use as a pruning key"
        failed+=("$id"); continue
    fi

    repo_dir="$SRC_ROOT/$repo"
    if [ ! -d "$repo_dir" ]; then
        echo "!! $id: no source tree at $repo_dir"
        failed+=("$id"); continue
    fi

    if [ "$DO_BUILD" -eq 1 ]; then
        case "$java" in
            25) jdk="$JDK_25" ;;
            *)  jdk="$JDK_21" ;;
        esac
        if [ ! -d "$jdk" ]; then
            echo "!! $id: needs a Java $java JDK, none at $jdk"
            failed+=("$id"); continue
        fi
        echo ">> $id: $repo \$ gradlew $task  (java $java)"
        # sh gradlew, not ./gradlew: not every tree has the exec bit set on the wrapper.
        # </dev/null matters: gradle otherwise reads the rest of the manifest off this
        # loop's stdin and the build stops after whichever mod ran first.
        if ! ( cd "$repo_dir" && JAVA_HOME="$jdk" sh gradlew "$task" "${GRADLE_ARGS[@]+"${GRADLE_ARGS[@]}"}" ) \
            < /dev/null > "/tmp/wf2-build-$id.log" 2>&1
        then
            echo "!! $id: build failed, see /tmp/wf2-build-$id.log"
            tail -15 "/tmp/wf2-build-$id.log" | sed 's/^/     /'
            failed+=("$id"); continue
        fi
    fi

    jar="$(pick_jar "$repo_dir/$libs" "$glob")"
    if [ -z "$jar" ]; then
        echo "!! $id: no jar matching $glob in $repo/$libs"
        [ "$DO_BUILD" -eq 0 ] && skipped+=("$id") || failed+=("$id")
        continue
    fi

    others="$(find "$repo_dir/$libs" -maxdepth 1 -name "$glob" -type f 2>/dev/null \
        | grep -vE -- '-(sources|dev|javadoc|slim|shadow|all)\.jar$' | wc -l)"
    if [ "$others" -gt 1 ]; then
        echo "   ?? $id: $others candidate jars in $libs, took the newest; check for a stale build"
    fi

    # The glob is the mod's identity here, so an old version is removed rather than
    # left to load alongside the new one.
    find "$MODS_DIR" -maxdepth 1 -name "$glob" -type f -delete 2>/dev/null
    cp "$jar" "$MODS_DIR/"
    chmod 644 "$MODS_DIR/$(basename "$jar")"
    echo "   $id -> mods/$(basename "$jar")"
    built+=("$id")
done < "$MANIFEST"

python3 "$PACK_DIR/tools/update-overrides.py" "$PACK_DIR"

echo
echo "collected ${#built[@]}${failed:+, failed ${#failed[@]}: ${failed[*]}}${skipped:+, not built yet ${#skipped[@]}: ${skipped[*]}}"
[ ${#failed[@]} -eq 0 ]
