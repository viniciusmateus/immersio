"""The course of a language as the media scripts need it: content/it.json, or it translated by content/<lang>.json.

Voices of a course alternate female, male, female, male... A phrase said in the first person by the pictured person
("speaker" in a translation) gets a voice of that person's gender; Italian borrows those genders from the English
translation (they come from the pictures, the same in every language).
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BASE = "it"


def _read(lang):
    p = ROOT / "content" / f"{lang}.json"
    return json.loads(p.read_text("utf-8")) if p.exists() else None


def load_course(lang):
    base = _read(BASE)
    t = None if lang == BASE else _read(lang)
    if lang != BASE and t is None:
        raise SystemExit(f"content/{lang}.json not found")
    speaker = (t or _read("en") or {}).get("speaker", {})
    course = dict(base)
    if t:
        course.update(language=t["language"], locale=t["locale"], name=t["name"], voices=t["voices"])
    voices = course["voices"]
    i = 0
    for unit in course["units"]:
        for lesson in unit["lessons"]:
            for c in lesson["concepts"]:
                if t:
                    c["text"] = t["texts"].get(c["id"], c["text"])
                    c.pop("voice", None)
                default = voices[i % len(voices)]
                i += 1
                g = speaker.get(c["id"])
                if not c.get("voice"):
                    pool = voices[0::2] if g == "f" else voices[1::2] if g == "m" else [default]
                    c["voice"] = default if default in pool else pool[i % len(pool)]
    return course
