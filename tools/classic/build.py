"""Verify the standalone Classic runtime, including its inline field modules."""
import hashlib
import json
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
HASHES = {
    "react": "4b4969fa4ef3594324da2c6d78ce8766fbbc2fd121fff395aedf997db0a99a06",
    "react-dom": "21758ed084cd0e37e735722ee4f3957ea960628a29dfa6c3ce1a1d47a2d6e4f7",
}


def verified(path, digest):
    data = path.read_bytes()
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError(f"SHA-256 mismatch for {path}")
    return data.decode("utf-8")


def build():
    runtime = json.loads((ROOT / "runtime/MANIFEST.json").read_bytes())["runtime"]
    html = verified(ROOT / runtime["path"], runtime["sha256"])
    for name, digest in HASHES.items():
        if verified(HERE / "vendor" / (name + ".js"), digest) not in html:
            raise ValueError("Missing bundled React dependency")
    panel = (HERE / "aura.html").read_text(encoding="utf-8")
    reader = (HERE / "stream.js").read_text(encoding="utf-8")
    if html.count("</body>") < 1 or panel.count("/* STREAM */") != 1:
        raise ValueError("Missing field view insertion point")
    cfd = HERE / "vendor/cfd"
    sources = ["/*" + (cfd / "LICENSE").read_text(encoding="utf-8") + "*/"]
    for module in ("signals.mjs", "field.mjs"):
        source = (cfd / module).read_text(encoding="utf-8")
        sources.append(re.sub(r"^export ", "", source, flags=re.MULTILINE))
    for name in ("phichord", "phitrip"):
        license_text = (HERE / "vendor" / name / "LICENSE").read_text(encoding="utf-8")
        sources.append("/*" + license_text + "*/")
    chord = (HERE / "vendor/phichord/music.mjs").read_text(encoding="utf-8")
    sources.extend(["const PhiChord = (()=>{", re.sub(r"^export ", "", chord, flags=re.MULTILINE),
                    "return {chord, diatonic, fresh, validate, label, voicing};})();"])
    sources.append((HERE / "garden.js").read_text(encoding="utf-8"))
    sources.append((HERE / "family.js").read_text(encoding="utf-8"))
    sources.append((HERE / "evolution.js").read_text(encoding="utf-8"))
    sources.append((HERE / "team.js").read_text(encoding="utf-8"))
    sources.append((HERE / "wyld.js").read_text(encoding="utf-8"))
    sources.append((HERE / "music.js").read_text(encoding="utf-8"))
    sources.append((HERE / "field.js").read_text(encoding="utf-8"))
    if panel.count("/* CFD */") != 1:
        raise ValueError("Missing CFD insertion point")
    panel = panel.replace("/* CFD */", "\n".join(sources))
    expected = panel.replace("/* STREAM */", reader)
    if html.count((HERE / "aptitude.js").read_text(encoding="utf-8")) != 1:
        raise ValueError("Local aptitude panel differs from source")
    if html.count((HERE / "tournament.js").read_text(encoding="utf-8")) != 1:
        raise ValueError("Local tournament differs from source")
    if html.count((HERE / "creative.js").read_text(encoding="utf-8")) != 1:
        raise ValueError("Creative review differs from source")
    if html.count((HERE / "ensemble.js").read_text(encoding="utf-8")) != 1:
        raise ValueError("Ensemble preview differs from source")
    if html.count((HERE / "rehearsal.js").read_text(encoding="utf-8")) != 1:
        raise ValueError("Rehearsal differs from source")
    if html.count((HERE / "memory.js").read_text(encoding="utf-8")) != 1:
        raise ValueError("Ensemble memory differs from source")
    if html.count((HERE / "workspace.js").read_text(encoding="utf-8")) != 1:
        raise ValueError("Live workspace differs from source")
    if html.count((HERE / "projects.js").read_text(encoding="utf-8")) != 1:
        raise ValueError("Project memory differs from source")
    if html.count((HERE / "confluence.js").read_text(encoding="utf-8")) != 1:
        raise ValueError("Project confluence differs from source")
    if html.count((HERE / "command.js").read_text(encoding="utf-8")) != 1:
        raise ValueError("Command interface differs from source")
    if html.count(expected) != 1:
        raise ValueError("Inline Aura modules differ from tools/classic")
    return ROOT / runtime["path"]


if __name__ == "__main__":
    print(build())
