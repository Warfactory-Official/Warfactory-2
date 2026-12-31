#!/bin/sh
# Panel startup, cwd = server root. WF_AUTH = Jenkins user:password, WF_JENKINS = base URL.
# Newest green pack build -> server files; world, server.properties, ops, bans, own configs stay. Jenkins down => installed build.
set -u
JOB="$WF_JENKINS/job/Warfactory-2/job/master"
FILES="$WF_JENKINS/userContent/wf2"
get() { curl -fsS --retry 3 --connect-timeout 10 -u "$WF_AUTH" "$@"; }

have=$(cat .wf2-build 2>/dev/null || echo none)
want=$(get "$JOB/lastSuccessfulBuild/buildNumber") || want=
if [ -n "$want" ] && [ "$want" != "$have" ]; then
  echo "[wf2] build $have -> $want"
  rm -rf .wf2-new && mkdir .wf2-new
  if get "$JOB/$want/artifact/Warfactory-2/build/internal/panel/wf2-server.tar.gz" -o .wf2-new.tgz \
      && tar -xzf .wf2-new.tgz -C .wf2-new && [ -f .wf2-new/run.sh ]; then
    rm -f .wf2-build  # interrupted swap => reinstall at next start
    rm -rf mods kubejs libraries mineassault defaultconfigs resourcepacks shaderpacks config/modpack-assembler
    cp -a .wf2-new/. . && echo "$want" > .wf2-build || exit 1
  else
    echo "[wf2] build $want has no usable server bundle, staying on $have"
  fi
  rm -rf .wf2-new .wf2-new.tgz
fi
if [ ! -f run.sh ]; then
  echo "[wf2] installing the seed bundle"
  get "$FILES/wf2-server.tar.gz" -o .wf2-new.tgz && tar -xzf .wf2-new.tgz && echo seed > .wf2-build
  rm -f .wf2-new.tgz
fi
[ -f run.sh ] || { echo "[wf2] nothing installed and no build available" >&2; exit 1; }

if [ ! -f world/level.dat ]; then
  echo "[wf2] installing the map"
  rm -rf .wf2-map && mkdir .wf2-map
  get "$FILES/map.tar.gz" -o .wf2-map.tgz && tar -xzf .wf2-map.tgz -C .wf2-map && [ -f .wf2-map/world/level.dat ] || exit 1
  mkdir -p world && cp -a .wf2-map/world/. world/
  rm -rf .wf2-map .wf2-map.tgz
fi

[ -f eula.txt ] || echo "eula=true" > eula.txt
if ! grep -q '^level-type=' server.properties 2>/dev/null; then
  cat >> server.properties <<'P'
level-name=world
level-type=wflib\:warfactory
motd=Warfactory 2
enable-command-block=true
gamemode=adventure
allow-flight=true
spawn-protection=0
P
fi
if [ -n "${SERVER_PORT:-}" ]; then
  sed -i '/^server-port=/d; /^query.port=/d' server.properties
  printf 'server-port=%s\nquery.port=%s\n' "$SERVER_PORT" "$SERVER_PORT" >> server.properties
fi
if [ ! -f config/voicechat/voicechat-server.properties ]; then
  mkdir -p config/voicechat
  echo "port=-1" > config/voicechat/voicechat-server.properties  # -1 = game port, the only one the panel opens
fi
exec sh run.sh nogui
