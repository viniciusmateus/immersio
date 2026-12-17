"""Photo pipeline for lesson concepts (Wikimedia Commons: free licenses, no API key).

  python scripts/images.py candidates [lang]   -> media-src/candidates/<id>/*.jpg + one contact sheet per lesson
  python scripts/images.py build [lang]        -> public/img/<lang>/<id>.jpg from content/picks-<lang>.json (+ credits)

picks-<lang>.json maps concept id -> candidate index (int). Missing ids default to 0.
A concept's "center" (0..1, where the subject is across the original photo) centres the 4:3 crop on it.
Change a concept's "query" in content/<lang>.json and rerun candidates to search again.
"""
import io, json, re, sys, time, urllib.error, urllib.parse, urllib.request
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parent.parent
sys.stdout.reconfigure(encoding="utf-8")  # Windows consoles default to cp1252
UA = {"User-Agent": "immersio-build/1.0 (language-learning app, offline asset build)"}
N_CANDIDATES = 8
OUT_W, OUT_H = 960, 720  # 4:3, like the lesson cards


def get(url, tries=8):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=40) as r:
                return r.read()
        except urllib.error.HTTPError as e:  # 429: Wikimedia asks us to slow down
            if e.code == 429 and "GHai" in (e.read() or b"").decode("utf-8", "ignore"):
                raise  # non-standard thumbnail size: retrying won't help
            if i == tries - 1 or e.code not in (429, 500, 502, 503, 504):
                raise
            wait = int(e.headers.get("Retry-After") or 0) or 5 * (i + 1)
            time.sleep(min(wait, 30))
        except Exception:  # flaky network
            if i == tries - 1:
                raise
            time.sleep(3 * (i + 1))


_last_api = [0.0]


def api(params):
    """Commons API call, spaced out (>= 1.5 s apart) and patient with rate limits."""
    for i in range(10):
        time.sleep(max(0, _last_api[0] + 1.5 - time.time()))
        _last_api[0] = time.time()
        try:
            data = json.loads(get("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(params), tries=1))
            if "error" not in data:
                return data
        except urllib.error.HTTPError as e:
            if e.code != 429:
                raise
        print("  api busy, waiting", 20 * (i + 1), "s", flush=True)
        time.sleep(20 * (i + 1))
    raise RuntimeError("Commons API kept refusing")


def commons(query, limit):
    q = ({
        "action": "query", "format": "json", "generator": "search", "gsrnamespace": 6,
        "gsrsearch": f"filetype:bitmap {query}", "gsrlimit": limit,
        "prop": "imageinfo", "iiprop": "url|size", "iiurlwidth": 120,  # category-page size: almost always already cached; licenses are fetched at build
    })
    data = api(q)
    pages = sorted(data.get("query", {}).get("pages", {}).values(), key=lambda p: p.get("index", 0))
    out = []
    for p in pages:
        ii = (p.get("imageinfo") or [{}])[0]
        if (ii.get("width") or 0) < 900 or ii.get("height", 0) > ii.get("width", 0) * 1.25:
            continue
        thumb = ii.get("thumburl") or ii["url"]
        # Wikimedia only serves standard thumbnail widths (330, 1280...); smaller originals: use the original.
        big = thumb.replace("/120px-", "/1280px-") if ii.get("width", 0) >= 1280 and "/120px-" in thumb else ii["url"]
        out.append({
            "url": big,
            "thumbnail": thumb,
            "foreign_landing_url": ii.get("descriptionurl"), "creator": "", "license": "", "license_version": "", "source": "wikimedia",
            "title": p.get("title"), "width": ii.get("width"), "height": ii.get("height"),
        })
    return out


def license_of(title):
    """Author and license of one Commons file (asked only for the photos actually used)."""
    pages = api({"action": "query", "format": "json", "titles": title, "prop": "imageinfo", "iiprop": "extmetadata"}).get("query", {}).get("pages", {})
    md = ((next(iter(pages.values()), {}).get("imageinfo") or [{}])[0]).get("extmetadata", {})
    strip = lambda v: re.sub(r"<[^>]+>", "", (md.get(v, {}) or {}).get("value", "")).strip()
    return {"creator": strip("Artist")[:120], "license": strip("LicenseShortName")}


def search(query):
    """Commons 'Quality images' first (reviewed photos), topped up with a plain search.
    A query starting with "plain:" skips the quality filter (e.g. "plain:intitle:shaving")."""
    if query.startswith("plain:"):
        return commons(query[6:], 24)[:N_CANDIDATES]
    res = commons(f'{query} incategory:"Quality_images"', 12)
    seen = {r["url"] for r in res}
    if len(res) < N_CANDIDATES:
        res += [r for r in commons(query, 16) if r["url"] not in seen]
    return res[:N_CANDIDATES]


def concepts(lang=None):
    """Lessons and their concepts (pictures are the same in every language: content/course.json)."""
    course = json.loads((ROOT / "content" / "course.json").read_text("utf-8"))
    for unit in course["units"]:
        for lesson in unit["lessons"]:
            yield lesson, lesson["concepts"]


def cover(img, center=None):
    """4:3 crop. `center` = where the subject is across the original (0..1): the crop is slid to put it in the middle,
    and if the subject is too near an edge for that, tightened (up to 1.33x, still >= 960 px from a 1280 px source)."""
    img = img.convert("RGB")
    if center is None:
        return ImageOps.fit(img, (OUT_W, OUT_H), Image.LANCZOS, centering=(0.5, 0.4))
    W, H = img.size
    cw, ch = (H * 4 / 3, H) if W / H > 4 / 3 else (W, W * 3 / 4)
    cy = (H - ch) * 0.4 + ch / 2  # vertical middle of the default crop
    x = center * W
    if cw / 2 > min(x, W - x):
        cw = max(cw * 0.75, 2 * min(x, W - x))
        ch = cw * 3 / 4
    left = min(max(0, x - cw / 2), W - cw)
    top = min(max(0, cy - ch / 2), H - ch)
    return img.resize((OUT_W, OUT_H), Image.LANCZOS, box=(left, top, left + cw, top + ch))


def fetch_concept(c, base):
    """Downloads (or completes) the candidate thumbnails of one concept. Returns its meta."""
    d = base / c["id"]
    d.mkdir(parents=True, exist_ok=True)
    meta_path = d / "meta.json"
    old = json.loads(meta_path.read_text("utf-8")) if meta_path.exists() else {}
    if old.get("query") == c["query"] and old.get("raw"):
        meta = old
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
            time.sleep(0.2)
    meta_path.write_text(json.dumps(meta, indent=1, ensure_ascii=False), "utf-8")
    print(f"{c['id']}: {sum(1 for r in meta['results'] if r)} candidates", flush=True)
    return meta


def cmd_candidates(lang):
    from concurrent.futures import ThreadPoolExecutor
    base = ROOT / "media-src" / "candidates"
    font = ImageFont.load_default(size=22) if hasattr(ImageFont, "load_default") else None
    lessons = list(concepts(lang))
    def safe(c):
        try:
            return fetch_concept(c, base)
        except Exception as e:  # one failure must not stop the others; rerun to retry
            print("! failed", c["id"], e, flush=True)
            return {"results": []}

    with ThreadPoolExecutor(1) as pool:  # one at a time: the API rate-limits bursts (HTTP 429)
        metas = dict(zip(
            [c["id"] for _, cs in lessons for c in cs],
            pool.map(safe, [c for _, cs in lessons for c in cs]),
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
    credits_path = out_dir / "credits.json"
    known = json.loads(credits_path.read_text("utf-8")) if credits_path.exists() else {}  # licenses already looked up
    for _, cs in concepts(lang):
        for c in cs:
            if c.get("prompt"):  # generated picture (scripts/generate.py)
                if c["id"] in known:
                    credits[c["id"]] = known[c["id"]]
                continue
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
            old = known.get(c["id"])
            if not r.get("license") and old and old.get("page") == r.get("foreign_landing_url") and old.get("license"):
                r.update(creator=old["creator"], license=old["license"])
            if not r.get("license") and r.get("title"):
                r.update(license_of(r["title"]))
            credits[c["id"]] = {"page": r["foreign_landing_url"], "creator": r["creator"], "license": r["license"], "source": r["source"]}
            stamp = out_dir / f".{c['id']}.src"
            key = r["url"] + (f"#center={c['center']}" if c.get("center") is not None else "")
            if target.exists() and stamp.exists() and stamp.read_text() == key:
                continue
            # 1280px thumb first; if Wikimedia has none, the original file (thumb/x/xy/Name/NNNpx-Name -> x/xy/Name)
            original = re.sub(r"/thumb(/\w/\w\w/[^/]+)/\d+px-[^/?]+", r"\1", r["url"]).split("?")[0]
            raw = None
            for u in dict.fromkeys([r["url"], orig_url, original, orig_url.split("?")[0]]):
                try:
                    raw = get(u)
                    break
                except Exception as e:
                    print("  retry", c["id"], str(e)[:60])
                    time.sleep(3)
            if raw is None:
                print("! download failed for", c["id"])
                continue
            time.sleep(0.5)
            img = cover(Image.open(io.BytesIO(raw)), c.get("center"))
            img.save(target, quality=82, optimize=True, progressive=True)
            stamp.write_text(key)
            print("✓", c["id"])
    (out_dir / "credits.json").write_text(json.dumps(credits, indent=1, ensure_ascii=False), "utf-8")
    print("credits ->", out_dir / "credits.json")


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "candidates"
    lang = sys.argv[2] if len(sys.argv) > 2 else "it"
    {"candidates": cmd_candidates, "build": cmd_build}[cmd](lang)
