"""Photo pipeline for lesson concepts (Wikimedia Commons: free licenses, no API key).

  python scripts/images.py candidates [lang]   -> media-src/candidates/<id>/*.jpg + one contact sheet per lesson
  python scripts/images.py build [lang]        -> public/img/<lang>/<id>.jpg from content/picks-<lang>.json (+ credits)

picks-<lang>.json maps concept id -> candidate index (int). Missing ids default to 0.
Change a concept's "query" in content/<lang>.json and rerun candidates to search again.
"""
import io, json, re, sys, time, urllib.parse, urllib.request
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parent.parent
sys.stdout.reconfigure(encoding="utf-8")  # Windows consoles default to cp1252
UA = {"User-Agent": "immersio-build/1.0 (language-learning app, offline asset build)"}
N_CANDIDATES = 8
OUT_W, OUT_H = 960, 720  # 4:3, like the lesson cards


def get(url, tries=5):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=40) as r:
                return r.read()
        except Exception as e:  # rate limits / flaky hosts
            if i == tries - 1:
                raise
            time.sleep(3 * (i + 1))


def commons(query, limit):
    q = urllib.parse.urlencode({
        "action": "query", "format": "json", "generator": "search", "gsrnamespace": 6,
        "gsrsearch": f"filetype:bitmap {query}", "gsrlimit": limit,
        "prop": "imageinfo", "iiprop": "url|size|extmetadata", "iiurlwidth": 1280,
    })
    data = json.loads(get(f"https://commons.wikimedia.org/w/api.php?{q}"))
    pages = sorted(data.get("query", {}).get("pages", {}).values(), key=lambda p: p.get("index", 0))
    out = []
    for p in pages:
        ii = (p.get("imageinfo") or [{}])[0]
        if (ii.get("width") or 0) < 900 or ii.get("height", 0) > ii.get("width", 0) * 1.25:
            continue
        md = ii.get("extmetadata", {})
        strip = lambda v: re.sub(r"<[^>]+>", "", (md.get(v, {}) or {}).get("value", "")).strip()
        out.append({
            "url": ii.get("thumburl") or ii["url"],
            "thumbnail": ii.get("thumburl", "").replace("/1280px-", "/330px-") or ii["url"],
            "foreign_landing_url": ii.get("descriptionurl"), "creator": strip("Artist")[:120],
            "license": strip("LicenseShortName"), "license_version": "", "source": "wikimedia",
            "title": p.get("title"), "width": ii.get("width"), "height": ii.get("height"),
        })
    return out


def search(query):
    """Commons 'Quality images' first (reviewed photos), topped up with a plain search."""
    res = commons(f'{query} incategory:"Quality_images"', 20)
    seen = {r["url"] for r in res}
    if len(res) < N_CANDIDATES:
        res += [r for r in commons(query, 30) if r["url"] not in seen]
    return res[:N_CANDIDATES]


def concepts(lang):
    course = json.loads((ROOT / "content" / f"{lang}.json").read_text("utf-8"))
    for unit in course["units"]:
        for lesson in unit["lessons"]:
            yield lesson, lesson["concepts"]


def cover(img):
    return ImageOps.fit(img.convert("RGB"), (OUT_W, OUT_H), Image.LANCZOS, centering=(0.5, 0.4))


def fetch_concept(c, base):
    """Downloads (or completes) the candidate thumbnails of one concept. Returns its meta."""
    d = base / c["id"]
    d.mkdir(parents=True, exist_ok=True)
    meta_path = d / "meta.json"
    if meta_path.exists() and json.loads(meta_path.read_text("utf-8")).get("query") == c["query"]:
        meta = json.loads(meta_path.read_text("utf-8"))
        for i, r in enumerate(meta.get("raw", [])):  # retry thumbnails a rate limit made us skip
            if not (d / f"{i}.jpg").exists():
                try:
                    Image.open(io.BytesIO(get(r["thumbnail"]))).convert("RGB").save(d / f"{i}.jpg", quality=85)
                    meta["results"][i] = {k: r.get(k) for k in ("url", "foreign_landing_url", "creator", "license", "license_version", "source", "title", "width", "height")}
                except Exception as e:
                    print("  skip", c["id"], i, e)
    else:
        for f in d.glob("*.jpg"):  # thumbnails from an older query must not linger
            f.unlink()
        results = search(c["query"])
        meta = {"query": c["query"], "results": [], "raw": results}
        for i, r in enumerate(results):
            try:
                raw = get(r.get("thumbnail") or r["url"])
                Image.open(io.BytesIO(raw)).convert("RGB").save(d / f"{i}.jpg", quality=85)
                meta["results"].append({k: r.get(k) for k in ("url", "foreign_landing_url", "creator", "license", "license_version", "source", "title", "width", "height")})
            except Exception as e:
                print("  skip", c["id"], i, e)
                meta["results"].append(None)
            time.sleep(0.4)
    meta_path.write_text(json.dumps(meta, indent=1, ensure_ascii=False), "utf-8")
    print(f"{c['id']}: {sum(1 for r in meta['results'] if r)} candidates", flush=True)
    return meta


def cmd_candidates(lang):
    from concurrent.futures import ThreadPoolExecutor
    base = ROOT / "media-src" / "candidates"
    font = ImageFont.load_default(size=22) if hasattr(ImageFont, "load_default") else None
    lessons = list(concepts(lang))
    with ThreadPoolExecutor(4) as pool:  # polite to Wikimedia, ~4x faster than one by one
        metas = dict(zip(
            [c["id"] for _, cs in lessons for c in cs],
            pool.map(lambda c: fetch_concept(c, base), [c for _, cs in lessons for c in cs]),
        ))
    for lesson, cs in lessons:
        rows = [(c, base / c["id"], metas[c["id"]]) for c in cs]
        # contact sheet: one row per concept, columns = candidate index
        tw, th, lw = 200, 150, 190
        sheet = Image.new("RGB", (lw + tw * N_CANDIDATES, th * len(rows)), "white")
        dr = ImageDraw.Draw(sheet)
        for y, (c, d, meta) in enumerate(rows):
            dr.text((6, y * th + 60), c["id"], fill="black", font=font)
            for i in range(N_CANDIDATES):
                p = d / f"{i}.jpg"
                if p.exists():
                    t = ImageOps.fit(Image.open(p).convert("RGB"), (tw - 4, th - 4))
                    sheet.paste(t, (lw + i * tw + 2, y * th + 2))
                    dr.rectangle([lw + i * tw + 2, y * th + 2, lw + i * tw + 30, y * th + 28], fill="black")
                    dr.text((lw + i * tw + 8, y * th + 3), str(i), fill="white", font=font)
        out = ROOT / "media-src" / f"sheet-{lesson['id']}.jpg"
        sheet.save(out, quality=80)
    print("sheets ->", ROOT / "media-src")


def cmd_build(lang):
    picks_path = ROOT / "content" / f"picks-{lang}.json"
    picks = json.loads(picks_path.read_text("utf-8")) if picks_path.exists() else {}
    out_dir = ROOT / "public" / "img" / lang
    out_dir.mkdir(parents=True, exist_ok=True)
    credits = {}
    for _, cs in concepts(lang):
        for c in cs:
            meta_path = ROOT / "media-src" / "candidates" / c["id"] / "meta.json"
            idx = picks.get(c["id"], 0)
            r = json.loads(meta_path.read_text("utf-8"))["results"][idx] if meta_path.exists() else None
            if r is None or not (r.get("url")):
                print("! no photo for", c["id"], "(run candidates, then set its index in picks)")
                continue
            # Wikimedia serves (and caches) standard thumbnail widths; 1280 is one of them.
            orig_url = r["url"]
            r["url"] = re.sub(r"/\d+px-", "/1280px-", r["url"])
            target = out_dir / f"{c['id']}.jpg"
            credits[c["id"]] = {"page": r["foreign_landing_url"], "creator": r["creator"], "license": r["license"], "source": r["source"]}
            stamp = out_dir / f".{c['id']}.src"
            if target.exists() and stamp.exists() and stamp.read_text() == r["url"]:
                continue
            try:
                raw = get(r["url"])
            except Exception:  # smaller than 1280px: Wikimedia has no such thumb, use what search returned
                raw = get(orig_url)
            img = cover(Image.open(io.BytesIO(raw)))
            img.save(target, quality=82, optimize=True, progressive=True)
            stamp.write_text(r["url"])
            print("✓", c["id"])
    (out_dir / "credits.json").write_text(json.dumps(credits, indent=1, ensure_ascii=False), "utf-8")
    print("credits ->", out_dir / "credits.json")


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "candidates"
    lang = sys.argv[2] if len(sys.argv) > 2 else "it"
    {"candidates": cmd_candidates, "build": cmd_build}[cmd](lang)
