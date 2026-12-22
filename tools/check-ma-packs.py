#!/usr/bin/env python3
"""check-ma-packs.py <game dir>: loose MineAssault packs vs the ones inside its jar. Duplicate id or unmet `requires` => game refuses to start."""
import json, pathlib, re, sys, zipfile

game = pathlib.Path(sys.argv[1])
(jar,) = (game / "mods").glob("mineassault-*.jar")
with zipfile.ZipFile(jar) as z:
    built_in = {m[1] for n in z.namelist() if (m := re.fullmatch(r"mineassault_packs/([^/]+)/pack\.mcmeta", n))}
if not built_in:
    sys.exit(f"{jar.name}: no built-in packs found")
loose = {p.parent.name: json.loads(p.read_text())["mineassault"].get("requires", [])
         for p in (game / "mineassault/packs").glob("*/pack.mcmeta")}
errors = [f"{i}: also in {jar.name}" for i in sorted(loose.keys() & built_in)]
errors += [f"{i}: requires {r}" for i, requires in sorted(loose.items()) for r in requires if r not in built_in | loose.keys()]
if errors:
    sys.exit("MineAssault packs: " + "; ".join(errors))
