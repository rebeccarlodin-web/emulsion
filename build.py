"""Builds both versions of Emulsion from src/, vendor/ and docs/assets/. Needs only Python 3.

    python3 build.py

laptop:  laptop/Emulsion.html   one self-contained file, opened straight from disk
Android: docs/                an installable web app, served by GitHub Pages
"""
import base64, gzip, hashlib, json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent
SRC, VENDOR, WEB = ROOT / "src", ROOT / "vendor", ROOT / "docs"
manifest = json.loads((VENDOR / "manifest.json").read_text(encoding="utf-8"))
b64 = lambda b: base64.b64encode(b).decode()
text = lambda name: (SRC / name).read_text(encoding="utf-8")
ORDER = ["gl", "params", "io", "core", "ui", "albums", "music", "video", "posters", "memes", "artists", "stylize", "app"]

parts = {k: (WEB / "assets" / f"{k}.gz").read_bytes() for k in manifest["assets"]}
fonts = "".join(
    f'@font-face{{font-family:"{n}";font-weight:{w};font-style:{s};{x}src:url(data:font/woff2;base64,{b64((VENDOR / "fonts" / f).read_bytes())}) format("woff2")}}\n'
    for n, f, w, s, x in manifest["fonts"]
)
js = "\n".join(text(f + ".js") for f in ORDER)
assert "</script" not in js
worker = '<script type="text/plain" id="w-cv">' + text("cv.worker.js") + "</script>"


def page(assets, head=""):
    p = text("index.html")
    for mark, value in (("<style>/*FONTS*/", head + "<style>/*FONTS*/"), ("/*FONTS*/", fonts), ("/*CSS*/", text("style.css")), ("<!--ASSETS-->", assets), ("/*JS*/", js)):
        assert mark in p, mark
        p = p.replace(mark, value, 1)
    return p


# laptop: everything inside one file
out = ROOT / "laptop" / "Emulsion.html"
out.parent.mkdir(exist_ok=True)
packed = "".join(f'<script type="application/octet-stream" id="a-{k}">{b64(v)}</script>\n' for k, v in parts.items())
out.write_text(page(packed + worker), encoding="utf-8")

# Android: a small page that fetches each part when it is first needed and keeps it
ver = {k: [hashlib.sha256(v).hexdigest()[:10], len(v)] for k, v in parts.items()}
head = '<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icon-192.png">'
web = page(f"<script>window.ASSETV={json.dumps(ver, separators=(',', ':'))}</script>\n" + worker, head)
(WEB / "index.html").write_text(web, encoding="utf-8")
(WEB / "manifest.webmanifest").write_text(text("manifest.webmanifest"), encoding="utf-8")
names = json.dumps([f"{k}.gz?v={v[0]}" for k, v in ver.items()])
sw = text("sw.js").replace("/*PARTS*/", names)
sw = sw.replace("/*VERSION*/", hashlib.sha256((web + sw + text("manifest.webmanifest")).encode()).hexdigest()[:12])
(WEB / "sw.js").write_text(sw, encoding="utf-8")
(WEB / ".nojekyll").write_text("")

print(f"laptop   {out.relative_to(ROOT)}   {out.stat().st_size / 1e6:.1f} MB")
print(f"Android  docs/   starts with {len(web.encode()) / 1e6:.1f} MB, {sum(map(len, parts.values())) / 1e6:.1f} MB in all")
