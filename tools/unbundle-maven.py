#!/usr/bin/env python3
"""unbundle-maven.py <game dir>: drop maven units from an assembled instance; Modpack Assembler installs them at first launch."""
import json, pathlib, sys

KEEP = {
    "mod:wf2-window",  # early service: downloaded => first launch asks for a relaunch
    "mod:voxy",  # slim-voxy.py
}

game = pathlib.Path(sys.argv[1])
director = game / "config/modpack-assembler"
state = json.loads((director / "state.json").read_text())
(manifest,) = (director / "internal/releases").glob("*/manifest.json")
size = 0
dropped = []
for unit in json.loads(manifest.read_text())["content"]:
    if unit.get("source", {}).get("type") != "maven" or unit["id"] not in state["units"] or unit["id"] in KEEP:
        continue
    for file in state["units"].pop(unit["id"])["files"]:
        size += file["size"]
        (game / file["path"]).unlink()
    dropped.append(unit["id"].removeprefix("mod:"))
if not dropped:
    sys.exit("no maven units installed")
(director / "state.json").write_text(json.dumps(state, indent=2) + "\n")
print(f"left to maven: {len(dropped)} units, {size / 1e6:.0f} MB: {' '.join(dropped)}")
