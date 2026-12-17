"""Pictures made by hand from a numbered list (docs/imagens-unidade-N.md).

  python scripts/manual.py docs/imagens-unidade-2.md D:/fotos [lang]

Files are named <number>_<anything>.jpg|png, the number being the picture's number in the list (the rest is ignored).
Each one is kept as is in media-src/manual/<id>.<ext> and goes to public/img/<lang>/<id>.jpg (4:3, 960x720),
marked "manual" so generate.py never overwrites it.
"""
import json, re, shutil, sys
from pathlib import Path
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
from images import ROOT, cover  # noqa: E402

sys.stdout.reconfigure(encoding="utf-8")


def main(doc, folder, lang="it"):
    ids = {int(n): i for n, i in re.findall(r"^\|\s*(\d+)\s*\|.*`([a-z0-9-]+)`\s*\|\s*$", Path(doc).read_text("utf-8"), re.M)}
    out = ROOT / "public" / "img" / lang
    keep = ROOT / "media-src" / "manual"
    keep.mkdir(parents=True, exist_ok=True)
    credits_path = out / "credits.json"
    credits = json.loads(credits_path.read_text("utf-8"))
    for f in sorted(Path(folder).iterdir()):
        m = re.match(r"(\d+)_", f.name)
        if not m or f.suffix.lower() not in (".jpg", ".jpeg", ".png", ".webp"):
            continue
        n = int(m.group(1))
        if n not in ids:
            print("! no picture", n, "in the list:", f.name)
            continue
        cid = ids[n]
        shutil.copyfile(f, keep / f"{cid}{f.suffix.lower()}")
        cover(Image.open(f)).save(out / f"{cid}.jpg", quality=82, optimize=True, progressive=True)
        (out / f".{cid}.src").write_text(f"manual:{f.name}")
        credits[cid] = {"page": "", "creator": "generated (manual)", "license": "generated", "source": "manual"}
        print(f"{n:>3} {cid}")
    credits_path.write_text(json.dumps(credits, indent=1, ensure_ascii=False), "utf-8")


if __name__ == "__main__":
    main(*sys.argv[1:])
