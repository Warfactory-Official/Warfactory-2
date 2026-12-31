#!/usr/bin/env python3
"""slim-voxy.py <game dir>: drop bundled natives for platforms Voxy cannot run on (it ships zstd natives for win/linux x64 only).

state.json `sha256`/`size` follow the slim jar, `sourceHash` stays the asset's => Modpack Assembler keeps it until the next Voxy release.
"""
import hashlib, io, json, pathlib, re, sys, zipfile

KEEP = {
    "rocksdbjni": {"librocksdbjni-linux64.so", "librocksdbjni-win64.dll"},
    "sqlite-jdbc": {"org/sqlite/native/Linux/x86_64/libsqlitejdbc.so", "org/sqlite/native/Windows/x86_64/sqlitejdbc.dll"},
}
NATIVE = re.compile(r"\.(so|dll|dylib|jnilib|a)$")


def rewrite(data, edit):
    out = io.BytesIO()
    with zipfile.ZipFile(io.BytesIO(data)) as src, zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as dst:
        for info in {i.filename: i for i in src.infolist()}.values():  # shadow merge leaves duplicate entries
            body = edit(info.filename, src.read(info))
            if body is not None:
                dst.writestr(info, body, zipfile.ZIP_DEFLATED)
    return out.getvalue()


def slim(name, body):
    lib = next((k for k in KEEP if re.fullmatch(rf"META-INF/jarjar/{k}-[\d.]+\.jar", name)), None)
    if lib is None:
        return body
    found = set()

    def natives(entry, data):
        if not NATIVE.search(entry):
            return data
        if entry not in KEEP[lib]:
            return None
        found.add(entry)
        return data

    body = rewrite(body, natives)
    if found != KEEP[lib]:
        sys.exit(f"{name}: natives missing: {sorted(KEEP[lib] - found)}")
    done.add(lib)
    return body


game = pathlib.Path(sys.argv[1])
state_path = game / "config/modpack-assembler/state.json"
state = json.loads(state_path.read_text())


def records(node):
    if isinstance(node, dict):
        if isinstance(node.get("mod:voxy"), dict):
            yield from node["mod:voxy"]["files"]
        for child in node.values():
            yield from records(child)


(record,) = records(state)
jar = game / record["path"]
before = jar.read_bytes()
if hashlib.sha256(before).hexdigest() != record["sha256"]:
    sys.exit(f"{jar.name} != state.json")
done = set()
after = rewrite(before, slim)
if done != set(KEEP):
    sys.exit(f"{jar.name}: bundled jars missing: {sorted(set(KEEP) - done)}")
jar.write_bytes(after)
record["sha256"], record["size"] = hashlib.sha256(after).hexdigest(), len(after)
state_path.write_text(json.dumps(state, indent=2) + "\n")
print(f"voxy {len(before) / 1e6:.1f} -> {len(after) / 1e6:.1f} MB")
