#!/usr/bin/env python3
"""Point pakku.json's overrides at whatever jars are currently in mods/.

The Warfactory mods are not published anywhere pakku can resolve, so they ride along
as single-file overrides. Every mods/*.jar entry is rewritten from the directory
listing; entries pakku itself manages (directories, non-mod files) are left alone.
"""
import json
import pathlib
import sys

pack = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".").resolve()
cfg_path = pack / "pakku.json"
cfg = json.loads(cfg_path.read_text())

jars = sorted(f"mods/{p.name}" for p in (pack / "mods").glob("*.jar"))
kept = [o for o in cfg.get("overrides", []) if not (o.startswith("mods/") and o.endswith(".jar"))]

cfg["overrides"] = kept + jars
cfg_path.write_text(json.dumps(cfg, indent=4) + "\n")
print(f"pakku.json: {len(jars)} local mod override(s)")
