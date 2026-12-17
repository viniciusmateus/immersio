"""Audio companion: one looping track per unit, built from the phrase audio already generated.

  python scripts/companion.py [lang]
  -> public/audio/<lang>/unit-<id>.mp3   every phrase of the unit, lessons mixed in a random order
                                        (seeded by the unit id): phrase, 2.5 s pause, phrase, 3 s pause
     public/audio/<lang>/unit-<id>.json  [{"id", "start"}] start time (s) of each phrase, to show its picture

One file per unit so it keeps playing with the screen off (timers stop in the background; an <audio loop> doesn't).
No encoder needed: the phrase files are constant-bitrate MP3, so their frames are joined as they are and
the pauses are silent frames of the same format. Standard library only.
"""
import json, random, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from course import load_course  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
FIRST_PAUSE, SECOND_PAUSE = 2.5, 3.0

# MPEG audio header tables (version -> bitrates kbps / sample rates)
BITRATES = {
    1: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320],    # MPEG-1 layer III
    2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160],        # MPEG-2/2.5 layer III
}
RATES = {3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000]}


def frames(data: bytes):
    """Yields (header, frame bytes) of every MP3 frame, skipping ID3 tags and Xing/Info/LAME header frames."""
    i = 0
    if data[:3] == b"ID3":
        i = 10 + ((data[6] << 21) | (data[7] << 14) | (data[8] << 7) | data[9])
    while i + 4 <= len(data):
        h = int.from_bytes(data[i:i + 4], "big")
        if h >> 21 != 0x7FF:  # not a frame sync: look further
            i += 1
            continue
        ver = (h >> 19) & 3  # 3 = MPEG-1, 2 = MPEG-2, 0 = MPEG-2.5
        layer = (h >> 17) & 3
        br_i, sr_i, pad = (h >> 12) & 15, (h >> 10) & 3, (h >> 9) & 1
        if ver == 1 or layer != 1 or br_i in (0, 15) or sr_i == 3:
            i += 1
            continue
        rate = RATES[ver][sr_i]
        size = (144 if ver == 3 else 72) * BITRATES[1 if ver == 3 else 2][br_i] * 1000 // rate + pad
        frame = data[i:i + size]
        if b"Xing" not in frame[:64] and b"Info" not in frame[:64]:
            yield h, frame
        i += size


def spec(h):
    ver = (h >> 19) & 3
    rate = RATES[ver][(h >> 10) & 3]
    return rate, (1152 if ver == 3 else 576)


def silence(h, seconds):
    """Silent frames shaped like `h` (no padding, no CRC): an all-zero side info decodes as silence.
    The CRC is dropped (protection bit set) so the zeros after the header are side info, not a wrong checksum;
    phrase frames with a CRC keep theirs."""
    rate, per = spec(h)
    h = (h & ~(1 << 9)) | (1 << 16)
    ver = (h >> 19) & 3
    size = (144 if ver == 3 else 72) * BITRATES[1 if ver == 3 else 2][(h >> 12) & 15] * 1000 // rate
    n = round(seconds * rate / per)
    return h.to_bytes(4, "big") + bytes(size - 4), n


def mixed(unit):
    """The unit's phrases in a random order (same order on every build), never two from the same lesson in a row
    when another lesson still has phrases left."""
    rng = random.Random(unit["id"])
    pools = [list(l["concepts"]) for l in unit["lessons"]]
    for p in pools:
        rng.shuffle(p)
    out, last = [], None
    while any(pools):
        # pick among the other lessons, weighted by what they have left (so no lesson is left over at the end)
        choices = [i for i, p in enumerate(pools) if p and i != last] or [i for i, p in enumerate(pools) if p]
        i = rng.choices(choices, weights=[len(pools[j]) for j in choices])[0]
        out.append(pools[i].pop())
        last = i
    return out


def main(lang):
    course = load_course(lang)
    out = ROOT / "public" / "audio" / lang
    for unit in course["units"]:
        track, marks, n_frames, fmt = bytearray(), [], 0, None
        for c in mixed(unit):
            fs = list(frames((out / f"{c['id']}.mp3").read_bytes()))
            head = fs[0][0] & 0xFFFEFC00  # sync, version, layer, bitrate, sample rate (padding/mode bits vary)
            if fmt is None:
                fmt = head
                rate, per = spec(fs[0][0])
            elif head != fmt:
                raise SystemExit(f"{c['id']}: different MP3 format, can't join without re-encoding")
            marks.append({"id": c["id"], "start": round(n_frames * per / rate, 3)})
            for pause in (FIRST_PAUSE, SECOND_PAUSE):
                for _, f in fs:
                    track += f
                quiet, n = silence(fs[0][0], pause)
                track += quiet * n
                n_frames += len(fs) + n
        (out / f"unit-{unit['id']}.mp3").write_bytes(bytes(track))
        (out / f"unit-{unit['id']}.json").write_text(json.dumps(marks, ensure_ascii=False), "utf-8")
        print(f"unit-{unit['id']}: {len(marks)} phrases, {n_frames * per / rate / 60:.1f} min")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "it")
