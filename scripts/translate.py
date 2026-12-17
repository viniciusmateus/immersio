"""Course in another language: the Italian course translated phrase by phrase (same lessons, same pictures).

  python scripts/translate.py <lang> [unit-id ...]   -> content/<lang>.json

content/<lang>.json only holds what changes: language, locale, name, voices and, per concept id, the phrase
("texts") and, for first-person phrases said by the pictured person, the speaker's gender ("speaker": f|m),
so a woman's line is read by a female voice. Everything else (lessons, Portuguese meanings, confusable groups,
pictures) comes from content/it.json. Re-running a unit replaces just that unit's phrases.
The translation is made by Claude through OpenRouter; the key is read from ~/.openrouter-key.
"""
import json, sys, time, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.stdout.reconfigure(encoding="utf-8")
MODEL = "anthropic/claude-opus-5.5"

LANGS = {
    "en": {"locale": "en-US", "name": "Inglês", "label": "American English",
           "voices": ["en-US-JennyNeural", "en-US-GuyNeural", "en-US-AvaNeural", "en-US-AndrewNeural"]},
    "es": {"locale": "es-MX", "name": "Espanhol", "label": "neutral Latin American Spanish (as spoken in Mexico)",
           "voices": ["es-MX-DaliaNeural", "es-MX-JorgeNeural", "es-US-PalomaNeural", "es-US-AlonsoNeural"]},
    "fr": {"locale": "fr-FR", "name": "Francês", "label": "standard French (France)",
           "voices": ["fr-FR-YvetteNeural", "fr-FR-YvesNeural"]},
    "de": {"locale": "de-DE", "name": "Alemão", "label": "standard German (Germany)",
           "voices": ["de-DE-TanjaNeural", "de-DE-ChristophNeural"]},
}

RULES = """You translate the phrases of an immersion language course for Brazilian beginners. There is no translation
in the app: each phrase is learned only from its picture and the native audio, so the phrase must say exactly what the
picture shows, nothing more and nothing less.

Rules:
- Translate into {label}. Natural, everyday, the simplest words a native would use for that picture. Beginner level.
- Keep the form of the Italian: a noun with its article stays a noun with its article ("il pane" -> "the bread" /
  "el pan" / "le pain" / "das Brot"; "una mela" -> "an apple" / "una manzana" / "une pomme" / "ein Apfel"),
  a full sentence stays a full sentence with the same punctuation (".", "!", "?"), a greeting stays the greeting a
  native really says in that situation ("Pronto?" on the phone -> "Hello?" / "¿Bueno?" / "Allô ?" / "Hallo?").
- Same number, same gender, same tense, same person as the Italian and the picture. Counts must stay exact.
- Use the vocabulary consistently: the same Italian word gets the same translation across the unit, so that phrases
  that share a word in Italian ("un cane", "il cane salta") share it in the translation too.
- Every phrase in the list must get a DIFFERENT translation. If two Italian phrases would naturally become the same
  phrase, choose for one of them another natural phrase that still fits its picture.
- French: normal French typography (space before ? ! : ;). German: nouns capitalised, ß where standard.
- "speaker": only when the phrase is in the first person ("I am tired", "I am a woman") and is said by the person in
  the picture, give "f" or "m" for that person's gender (and make the grammar agree with it). Otherwise leave it out.

Answer with JSON only: {{"<id>": {{"text": "...", "speaker": "f"}}, ...}} with every id of the list."""


def ask(prompt, system):
    key = (Path.home() / ".openrouter-key").read_text().strip()
    body = json.dumps({"model": MODEL, "max_tokens": 8000, "temperature": 0.2,
                       "messages": [{"role": "system", "content": system}, {"role": "user", "content": prompt}]}).encode()
    for i in range(4):
        try:
            req = urllib.request.Request("https://openrouter.ai/api/v1/chat/completions", data=body, headers={
                "Authorization": f"Bearer {key}", "Content-Type": "application/json"})
            with urllib.request.urlopen(req, timeout=300) as r:
                data = json.loads(r.read())
            out = data["choices"][0]["message"]["content"].strip()
            out = out[out.index("{"):out.rindex("}") + 1]
            return json.loads(out), (data.get("usage") or {}).get("cost") or 0
        except Exception as e:
            print("  retry", e, flush=True)
            time.sleep(5 * (i + 1))
    raise RuntimeError("translation failed")


def describe(c):
    pic = c.get("prompt") or c.get("query", "")
    return {"id": c["id"], "italian": c["text"], "meaning_pt": c["pt"], "picture": pic}


def main(lang, only):
    meta = LANGS[lang]
    it = json.loads((ROOT / "content" / "it.json").read_text("utf-8"))
    path = ROOT / "content" / f"{lang}.json"
    old = json.loads(path.read_text("utf-8")) if path.exists() else {}
    texts, speaker = old.get("texts", {}), old.get("speaker", {})
    system = RULES.format(label=meta["label"])
    spent = 0.0
    for u in it["units"]:
        if only and u["id"] not in only:
            continue
        if not only and all(c["id"] in texts for l in u["lessons"] for c in l["concepts"]):
            continue
        items = [describe(c) for l in u["lessons"] for c in l["concepts"]]
        done = {c["id"]: texts[c["id"]] for x in it["units"] if x["id"] != u["id"] for l in x["lessons"] for c in l["concepts"] if c["id"] in texts}
        prompt = (f"Unit: {u['title']} (lessons: {', '.join(l['title'] for l in u['lessons'])}).\n"
                  f"Phrases already used elsewhere in the course (yours must differ from these too): {json.dumps(sorted(set(done.values())), ensure_ascii=False)}\n\n"
                  f"Phrases to translate:\n{json.dumps(items, ensure_ascii=False, indent=1)}")
        res, cost = ask(prompt, system)
        spent += cost
        for c in items:
            r = res[c["id"]]
            texts[c["id"]] = r["text"].strip()
            if r.get("speaker") in ("f", "m"):
                speaker[c["id"]] = r["speaker"]
            else:
                speaker.pop(c["id"], None)
        print(f"{lang} {u['id']}: {len(items)} phrases (${cost:.3f})", flush=True)
        save(path, lang, meta, texts, speaker)
    save(path, lang, meta, texts, speaker)
    print(f"spent ${spent:.2f}")


def save(path, lang, meta, texts, speaker):
    data = {"language": lang, "locale": meta["locale"], "name": meta["name"], "voices": meta["voices"],
            "texts": texts, "speaker": dict(sorted(speaker.items()))}
    path.write_text(json.dumps(data, indent=1, ensure_ascii=False) + "\n", "utf-8")


if __name__ == "__main__":
    main(sys.argv[1], set(sys.argv[2:]))
