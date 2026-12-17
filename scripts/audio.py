"""Native-speaker audio for every concept, with neural voices (edge-tts, free).

  python scripts/audio.py [lang] [--force]
  -> public/audio/<lang>/<id>.mp3 (normal) and <id>.slow.mp3 (slower, for the turtle button)

Voices rotate per concept so the learner hears several speakers.
"""
import asyncio, json, sys
from pathlib import Path
import edge_tts

ROOT = Path(__file__).resolve().parent.parent
sys.stdout.reconfigure(encoding="utf-8")  # Windows consoles default to cp1252


async def synth(text, voice, rate, path):
    await edge_tts.Communicate(text, voice, rate=rate).save(str(path))


async def main(lang, force):
    course = json.loads((ROOT / "content" / f"{lang}.json").read_text("utf-8"))
    voices = course["voices"]
    out = ROOT / "public" / "audio" / lang
    out.mkdir(parents=True, exist_ok=True)
    jobs, i = [], 0
    for unit in course["units"]:
        for lesson in unit["lessons"]:
            for c in lesson["concepts"]:
                voice = c.get("voice") or voices[i % len(voices)]
                i += 1
                for suffix, rate in (("", "-5%"), (".slow", "-35%")):
                    p = out / f"{c['id']}{suffix}.mp3"
                    if force or not p.exists():
                        jobs.append((c.get("say") or c["text"], voice, rate, p))  # "say": spelled as an Italian says it (loanwords)
    sem = asyncio.Semaphore(4)

    async def run(job):
        async with sem:
            for attempt in range(4):
                try:
                    await synth(*job)
                    print("✓", job[3].name, job[1])
                    return
                except Exception as e:
                    print("retry", job[3].name, e)
                    await asyncio.sleep(2 * (attempt + 1))

    await asyncio.gather(*(run(j) for j in jobs))
    print(f"{len(jobs)} files generated")


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    asyncio.run(main(args[0] if args else "it", "--force" in sys.argv))
