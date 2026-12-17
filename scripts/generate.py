"""Generated photos (OpenRouter, Recraft) for concepts no free photo shows exactly.

  python scripts/generate.py [lang] [id ...]   -> media-src/generated/<id>/<n>.png, then public/img/<lang>/<id>.jpg

A concept with a "prompt" in content/<lang>.json gets a generated picture instead of a Wikimedia one
(images.py build leaves it alone). Each run adds one more take; "take" in the concept picks which one is used
(default: the latest). The API key is read from ~/.openrouter-key (never from the project).
"""
import base64, io, json, sys, time, urllib.request
from pathlib import Path
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
from images import ROOT, cover, concepts  # noqa: E402

sys.stdout.reconfigure(encoding="utf-8")
MODEL = "recraft/recraft-v4.1-flash-v2"
STYLE = ("Realistic documentary photograph, natural light, true colours. The subject is in the middle of the frame, "
         "whole and clearly visible, nothing important near the edges, simple uncluttered background. "
         "No text, no letters, no logos, no watermark.")


def generate(prompt):
    key = (Path.home() / ".openrouter-key").read_text().strip()
    body = json.dumps({"model": MODEL, "prompt": f"{prompt}. {STYLE}", "aspect_ratio": "4:3", "response_format": "b64_json"}).encode()
    for i in range(4):
        try:
            req = urllib.request.Request("https://openrouter.ai/api/v1/images", data=body, headers={
                "Authorization": f"Bearer {key}", "Content-Type": "application/json"})
            with urllib.request.urlopen(req, timeout=180) as r:
                data = json.loads(r.read())
            d = data["data"][0]
            raw = base64.b64decode(d["b64_json"]) if d.get("b64_json") else urllib.request.urlopen(d["url"], timeout=60).read()
            return raw, (data.get("usage") or {}).get("cost")
        except Exception as e:
            print("  retry", e, flush=True)
            time.sleep(5 * (i + 1))
    raise RuntimeError("generation failed")


def main(lang, only):
    out_dir = ROOT / "public" / "img" / lang
    credits_path = out_dir / "credits.json"
    credits = json.loads(credits_path.read_text("utf-8")) if credits_path.exists() else {}
    spent = 0.0
    for _, cs in concepts(lang):
        for c in cs:
            if not c.get("prompt") or (only and c["id"] not in only):
                continue
            src_mark = out_dir / f".{c['id']}.src"
            if src_mark.exists() and src_mark.read_text().startswith("manual:") and c["id"] not in only:
                continue  # made by hand (scripts/manual.py): never overwritten
            d = ROOT / "media-src" / "generated" / c["id"]
            d.mkdir(parents=True, exist_ok=True)
            if only or not any(d.glob("*.png")):  # named ids: one more take; otherwise only the missing ones
                raw, cost = generate(c["prompt"])
                n = len(list(d.glob("*.png")))
                Image.open(io.BytesIO(raw)).convert("RGB").save(d / f"{n}.png")
                spent += cost or 0
                print(f"{c['id']}: take {n}", f"(${cost})" if cost else "", flush=True)
            takes = sorted(d.glob("*.png"), key=lambda p: int(p.stem))
            src = d / f"{c['take']}.png" if "take" in c else takes[-1]
            cover(Image.open(src)).save(out_dir / f"{c['id']}.jpg", quality=82, optimize=True, progressive=True)
            (out_dir / f".{c['id']}.src").write_text(f"generated:{src.name}")
            credits[c["id"]] = {"page": "", "creator": f"generated ({MODEL})", "license": "generated", "source": "openrouter"}
    credits_path.write_text(json.dumps(credits, indent=1, ensure_ascii=False), "utf-8")
    print(f"spent ${spent:.3f}")


if __name__ == "__main__":
    lang = sys.argv[1] if len(sys.argv) > 1 else "it"
    main(lang, set(sys.argv[2:]))
