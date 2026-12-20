"""Build an offline derivative, leaving the canonical artifact intact."""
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
    license_text = (HERE / "vendor/LICENSE").read_text(encoding="utf-8")
    for name, digest in HASHES.items():
        js = verified(HERE / "vendor" / (name + ".js"), digest)
        url = f"https://cdnjs.cloudflare.com/ajax/libs/{name}/18.2.0/umd/{name}.production.min.js"
        pattern = '<script src="' + re.escape(url) + '"[^>]*></script>'
        tag = f"<script>/*{license_text}*/\n{js}\n</script>"
        html, count = re.subn(pattern, lambda _: tag, html)
        if count != 1:
            raise ValueError(f"Unexpected script layout for {name}")
    html, count = re.subn(r'<link href="https://fonts\.googleapis\.com/[^"]+" rel="stylesheet">', "", html)
    if count != 1:
        raise ValueError("Check font dependencies before rebuilding")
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
    sources.append((HERE / "wyld.js").read_text(encoding="utf-8"))
    sources.append((HERE / "music.js").read_text(encoding="utf-8"))
    sources.append((HERE / "field.js").read_text(encoding="utf-8"))
    if panel.count("/* CFD */") != 1:
        raise ValueError("Missing CFD insertion point")
    panel = panel.replace("/* CFD */", "\n".join(sources))
    before, end, after = html.rpartition("</body>")
    html = before + panel.replace("/* STREAM */", reader) + end + after
    out = ROOT / "dist" / "classic" / "Vessie.html"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_bytes(html.encode("utf-8"))
    return out


if __name__ == "__main__":
    print(build())
