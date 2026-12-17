"""The course as the media scripts need it: content/course.json (pictures, meanings) + content/phrases/<lang>.json.

Each concept gets "text" (the phrase in that language), "say" (what the voice reads, when it differs) and "voice".
Voices alternate female, male, female, male... as listed in the phrases file; a phrase said in the first person by
the pictured person ("speaker" in course.json) gets a voice of that person's gender.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def structure():
    return json.loads((ROOT / "content" / "course.json").read_text("utf-8"))


def phrases(lang):
    p = ROOT / "content" / "phrases" / f"{lang}.json"
    if not p.exists():
        raise SystemExit(f"{p} not found")
    return json.loads(p.read_text("utf-8"))


def load_course(lang):
    course, ph = structure(), phrases(lang)
    course.update(language=ph["language"], locale=ph["locale"], name=ph["name"], voices=ph["voices"])
    voices, fixed, say = ph["voices"], ph.get("voice", {}), ph.get("say", {})
    i = 0
    for unit in course["units"]:
        for lesson in unit["lessons"]:
            for c in lesson["concepts"]:
                c["text"] = ph["phrases"].get(c["id"], "")
                c["say"] = say.get(c["id"]) or c["text"]
                default = voices[i % len(voices)]
                i += 1
                g = c.get("speaker")
                pool = voices[0::2] if g == "f" else voices[1::2] if g == "m" else [default]
                c["voice"] = fixed.get(c["id"]) or (default if default in pool else pool[i % len(pool)])
    return course
