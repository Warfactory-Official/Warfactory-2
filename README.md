# Warfactory 2

Minecraft 1.21.1 / NeoForge 21.1.248 pack: authored with [pakku](https://github.com/juraj-hrivnak/Pakku),
delivered by [Modpack Assembler](../ModpackAssembler).

## Sources

| What | Where | Updates |
|---|---|---|
| Our mods, published to repo.warfactory.co, downloaded from cdn.warfactory.co (same maven through Cloudflare's cache; `repo` stays DNS only: > 100 MB uploads) | `modpack-assembler.json` `mods`, maven units | every launch (newest snapshot build) |
| Tessellate-patched GregTech 8, AE2 | `modpack-assembler.json` `gtceu`, `ae2`, maven `com.wf.tessellate` | every launch (newest snapshot build) |
| Tessellate (stock) | `modpack-assembler.json` `tessellate` maven `com.wf.tessellate:tessellate-neoforge-held` = GitHub release jar of `ColinVaughn/Tessellate`, uploaded by hand (`side: server`); FIXME held at 1.4.2: 1.4.3 + 1.4.4 crash on any AE2 network (`EnergyServiceMixin` lock null); unhold once fixed upstream; Architectury = lockfile (BOTH) | every launch |
| Voxy (our fork) | `modpack-assembler.json`, maven `com.golem.voxy`; client zip: `tools/slim-voxy.py`. ARR, author permits our builds => NEVER on CurseForge/Modrinth | every launch (new build => full jar) |
| Third-party | `pakku-lock.json` (CurseForge) | republish |
| C2ME + C2ME OpenCL (`c2me-ocl`, `SERVER`) | `pakku-lock.json` (Modrinth); `config/c2me.toml` `openclAccel.enabled=false` | republish |
| Our mods not yet on maven | `tools/local-mods.tsv` -> `mods/*.jar` overrides | republish |
| config / defaultconfigs / kubejs / resourcepacks | pakku overrides -> drops | republish |
| UI theme | `~/projects/wf2-ui-theme/tools/*.py` -> `kubejs/assets/<modid>` (not wflib/combinedassault/warforge/wf2) + `journeymap/icon/theme/wf2` (override; select `WF2` in JM options, config not shipped); KubeJS assets load on top, no player toggle | republish |
| Recommended shader pack (`shaderpacks/photon-wf2.zip`) | Photon 1.4 without clouds, faster passes, own overcast for rain; patch + tools `~/.cache/photon-wf2`. Off by default (`config/iris.properties`). TODO: Nvidia, motion untested; no cloud mod yet | republish |
| Loading window (`wf2-window`, wfcore repo) | `modpack-assembler.json`, maven; stays in the client zip | every launch; update => relaunch |
| Splash texts (`kubejs/assets/minecraft/texts/splashes.txt`) | from Warfactory Lite 1.0.0 `splashtext.txt`; replaces vanilla splashes; read by the wfcore title via `SplashManager` | republish |

- `c2me-ocl` jar = class major 69 => dedicated server needs JDK 25 (`run.sh` aborts on java < 25); client stays JDK 21 (module `SERVER`).
- New dedicated-server world: `level-type=wflib\:warfactory` in `server.properties`; default => stock terrain, no resource rules.
- OpenCL accel OFF: Lithosphere uses `lithostitched:fast_noise/sin/shift/cellular/axis`; module docs: custom density functions unsupported. Re-enable only after worldgen A/B.

Player/server instance = NeoForge + `mods/modpack-assembler-*.jar` + `config/modpack-assembler/assembler.json`.
Everything else installs before FML scans `mods/`, same launch.

## Publish

```sh
tools/build-local-mods.sh                     # local-mods.tsv rows -> mods/, pakku.json overrides
java -jar ../ModpackAssembler/cli/build/libs/cli-2.0.0-all.jar publish --pakku . --out <cdn> --channel stable
```

Upload `<cdn>` to `cdn.warfactory.co/wf2/1.21.1/`. Local test: `config/modpack-assembler/local.json`
`{ "channel": "file:///<cdn>/stable/channel.json" }`.

## Internal build (dev team only)

```sh
tools/build-internal.sh [--build-local]       # build/internal/dist: Prism client zip, server zip, SHA256SUMS
tools/auto-build-internal.sh [--force]        # unattended (cron): pull, rebuild CLI + director jar, build if inputs changed
```

- Zips omit maven units except `wf2-window` (`tools/unbundle-maven.py`): first launch needs cdn.warfactory.co, then relaunch if an early service arrived.
- Extra MineAssault packs: `tools/internal-ma-packs.txt` (`ma_underbarrel`; TACZ Default is CC BY-NC-ND => never on the public CDN).
- Channel `internal` embedded at `config/modpack-assembler/internal/`, `local.json` -> it: snapshot units update every
  launch; lockfile mods, overrides, MA packs = next zip.
- MA packs untracked by the director => tester edits survive launches.
- Server zip: NeoForge installed, `eula.txt` absent.
- Needs this machine: MA pack trees are gitignored local content.
- CI: Jenkins `Warfactory-2` job (`Jenkinsfile`; archives `build/internal/dist`); `MA_CONTENT` env overrides the MA pack source dir. Retire the `auto-build-internal.sh` cron after cut-over.

## Panel server (node1, `Warfactory 2`)

- Panel startup command fetches `userContent/wf2/start.sh` (copy of `tools/panel/start.sh`) from Jenkins and runs it: every start installs the newest green build; world, `server.properties`, ops, bans, own configs stay.
- First start without `world/`: `userContent/wf2/map.tar.gz` (1.21.5 map converted to 1.21.1).
- Jenkins account `panel`: pack job read only.

## Run client

`./run-client.sh [--local] [--server-connect host[:port]] [--dry-run] [--no-launch]`

- Offline session: `WF_USER` (default `Dev`), UUID = v3 `OfflinePlayer:<name>`.
- Flow: `publish --mirror none` -> `apply --side client` + `verify` (Modpack Assembler CLI, maven snapshots newest) -> portablemc installs `neoforge::<pakku-lock loader>` -> launch. `side: server` units (Tessellate) skipped.
- `--local`: own mods built from sibling repos (system `gradle assemble`, `flock /tmp/wf-gradle.lock`) replace maven jars; director jar removed from instance. `WF_LOCAL_ONLY=wflib,boxy` subset. Ids: ahf gemrender wflib wfmedical combinedassault mineassault boxy wfcore warforge wfweight. wfcore builds the checked-out branch (CI = `1.21.1`).
- `--dry-run`: publish + `plan` + command; nothing installed. `--no-launch`: everything but the launch (downloads ~0.7 GB mods + MC).
- env: `WF_XMX` (8G), `WF_JVM_ARGS`, `WF_DEBUG_PORT` (game JVM dials `localhost:<port>`, `server=n`), `WF_INSTANCE` (`../run/wf2-client`), `WF_MAIN_DIR` (`~/.local/share/wf2-client`: versions/libraries/assets/cdn), `WF_CD_CLI`, `JDK_21`/`JDK_25`, `PMC_VERSION`.
- Needs: JDK 21 (autodetect `~/.jdks/temurin-21*`, `/usr/lib/jvm/java-21-openjdk`), `uvx`, `python3`, ModpackAssembler `cli-*-all.jar` built; `--local` also JDK 25 for GemRender/WarForge/UW.
- Re-run = refresh snapshots; previous `--local` jars removed first (`<instance>/.wf-local-jars`).

## IDEA run configs

Root `.idea/runConfigurations/`:

| config | does |
|---|---|
| `WF2 Client (local mods)` | `run-client.sh --local` |
| `WF2 Client (dry run)` | `--local --dry-run` |
| `WF2 Client (debug)` | compound: `WF2 Debug Listener` (Remote, listen :5005) -> `WF2 Client (local mods, debuggee)` (`WF_DEBUG_PORT=5005`) |

- Jars run from `run/wf2-client/mods`, not IDEA classes => breakpoints bind only to source IDEA has indexed; code changes need relaunch (rebuild per launch).
- Listener MUST be up before the game JVM starts (JDWP exits on refused connect).

## Patched mods

- Only GregTech-Modern, AE2 patched; forks `Warfactory-Official/{GregTech-Modern (branch 1.21),Applied-Energistics-2 (branch 1.21.1)}` = upstream + `tessellate/` + CI. Everything else = stock jar + wfcore mixins/transformers.
- Maven `com.wf.tessellate:gtceu-tessellate`, `:appliedenergistics2-tessellate`; modId/version unchanged, jar name = artifact + timestamp.
- AE2 removed from `pakku-lock.json` (stock 19.2.17); fork base 19.2.20. ae2-things/ae2ct stay lockfile.
- TODO verify after first successful CI publish (needs org secrets `WARFACTORY_MAVEN_USER`/`WARFACTORY_MAVEN_TOKEN`): `<repo>/com/wf/tessellate/<artifact>/maven-metadata.xml` resolves; `publish` + `plan` pick the jar.
- TODO verify: Tessellate/architectury `side: server` accepted by a vanilla-mod-list client.
- Not swapped (stock): Jade, voicechat, lithostitched, Hunger Strike, Lithium, KubeJS, Rhino, LDLib2, Placebo.

## Rules

- Mod reaches repo.warfactory.co => delete its `local-mods.tsv` row + jar, add a `mods` entry.
- Client-only CurseForge mod => `pakku.json` `projects.<slug>.side = "CLIENT"`. Wrong side on a dedicated
  server can crash in service discovery, before the director runs => it cannot remove the jar itself.
- `pakku rm`: answer the dependents prompt by hand; `yes |` also removes what depends on the target.
- `mirror` off: CurseForge mods download from forgecdn, not our CDN.
- `defaultconfigs/emi.css`: EMI reads it only while `config/emi.css` is absent => existing instances keep a `transparent` item list (no themed panel).
- EMI required while GT 8 is in: GT `CategoryIcon` reads the JEI runtime at mod construction when EMI is absent
  => NPE.
- First install of Sodium (or any jar declaring an FML discovery service) => director exits after install; the
  player relaunches once.
- Dev launches register GameTests unconditionally (`SharedConstants.IS_RUNNING_IN_IDE`); CombinedAssault's Sable
  GameTests then throw without Sable. Production unaffected; test the pack with a production launch.

## Gaps

- GemRender production: `libktx.so` / `ktx.dll` not found (natives jar only in `META-INF/jarjar`) => atlases stay RGBA8.
