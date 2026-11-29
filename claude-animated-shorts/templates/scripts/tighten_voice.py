"""Trim dead air from the Gemini TTS take, matching the reference pacing.

Two passes: cut frames below SIL_DB outside every word (+-GUARD) keeping
KEEP_SIL of each silence, then enforce a hard cap on every inter-word gap
(punctuation gets a longer cap) and trim head/tail air. Writes
voice/voice.wav (48 kHz mono), voice/words.json retimed to the new file and
voice/lines.json when ScriptTTS.txt exists.

Reference measured on the pirate-cannonballs short: 20.2 chars/s of speech,
91 % of the span voiced, longest pause 0.34 s. If the take lands outside
those numbers, adjust the constants, never atempo alone.
"""
import argparse
import glob
import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
src_candidates = [ROOT / "orus_camxuc.wav"] + [Path(p) for p in glob.glob(str(ROOT / "Generated Audio*.wav"))]
SRC = next((p for p in src_candidates if p.exists()), None)

TS = ROOT / "whisper_timestamps.json"
OUT_DIR = ROOT / "voice"
OUT = OUT_DIR / "voice.wav"

SR = 24000
HOP = 240  # 10 ms
SIL_DB = -28.0
KEEP_SIL = 0.05
GUARD = 0.03
MIN_CUT = 0.10
TEMPO = 1.05  # duration nudge only, not a pace fix
MAX_GAP_MID = 0.12    # pause inside a sentence
MAX_GAP_PUNCT = 0.25  # pause after a comma/period
FORCE_GUARD = 0.02    # speech kept either side of a forced cut
HEAD_KEEP = 0.05
TAIL_KEEP = 0.15
PUNCT_RE = re.compile(r"[.,!?;:]$")

MAX_DURATION = 60.0
TARGET_MIN_WORDS = 165
TARGET_MAX_WORDS = 185
RATE_SLOW = 3.15
RATE_FAST = 3.75
VOCAL_BURST_RE = re.compile(r"<[a-z]+>", re.I)


def count_spoken_words(text: str) -> int:
    """Count spoken words in a narration script, ignoring headers and <vocal> tags."""
    lines = []
    for raw in text.splitlines():
        s = raw.strip()
        if not s or s.startswith("TITLE:") or s.startswith("NARRATION:"):
            continue
        lines.append(s)
    cleaned = VOCAL_BURST_RE.sub(" ", " ".join(lines))
    return len([tok for tok in cleaned.split() if re.search(r"[A-Za-z0-9]", tok)])


def check_script_budget(script_path: Path | None = None) -> int:
    """Validate script spoken-word count against the <= 60s budget before TTS."""
    targets = [script_path] if script_path else [
        p for p in (ROOT / "ScriptTTS.txt", ROOT / "ScriptTTS_Gemini_Emotional.txt") if p.exists()
    ]
    if not targets:
        print(f"No ScriptTTS file found in {ROOT}.")
        return 1

    failed = False
    for path in targets:
        if not path.exists():
            print(f"[FAIL] Script not found: {path}")
            failed = True
            continue
        wc = count_spoken_words(path.read_text(encoding="utf-8"))
        est_fast = wc / RATE_FAST
        est_slow = wc / RATE_SLOW
        if wc > TARGET_MAX_WORDS:
            print(
                f"[FAIL] {path.name}: {wc} spoken words > {TARGET_MAX_WORDS} hard cap "
                f"(est. {est_fast:.1f}-{est_slow:.1f}s tightened; target {TARGET_MIN_WORDS}-180 words for <= {MAX_DURATION:.0f}s)."
            )
            failed = True
        else:
            note = f" (below {TARGET_MIN_WORDS} target, safe)" if wc < TARGET_MIN_WORDS else ""
            print(
                f"[PASS] {path.name}: {wc} spoken words <= {TARGET_MAX_WORDS} cap "
                f"(est. {est_fast:.1f}-{est_slow:.1f}s tightened){note}"
            )
    return 1 if failed else 0


def build_lines(words, script_lines):
    """Map script lines to start/end timestamps and frames (30 fps)."""
    clean_words = []
    for w in words:
        clean_words.append({
            "w": re.sub(r'[^a-zA-Z0-9]', '', w["w"]).lower(),
            "s": w["s"],
            "e": w["e"],
            "orig": w["w"]
        })

    lines_out = []
    w_idx = 0
    total_w = len(clean_words)

    for line_num, line_text in enumerate(script_lines, 1):
        line_tokens = [re.sub(r'[^a-zA-Z0-9]', '', t).lower() for t in line_text.split() if re.sub(r'[^a-zA-Z0-9]', '', t)]
        if not line_tokens:
            continue

        start_idx = w_idx
        match_len = len(line_tokens)
        end_idx = min(start_idx + match_len, total_w)

        if start_idx < total_w:
            s_time = clean_words[start_idx]["s"]
            e_time = clean_words[min(end_idx - 1, total_w - 1)]["e"]
            w_idx = end_idx
        else:
            s_time = lines_out[-1]["end"] if lines_out else 0.0
            e_time = s_time + 1.0

        lines_out.append({
            "line": line_num,
            "start": round(s_time, 2),
            "end": round(e_time, 2),
            "text": line_text,
            "f0": int(round(s_time * 30)),
            "f1": int(round(e_time * 30))
        })
    return lines_out


def pacing(out_words):
    gaps = [max(0.0, out_words[i + 1]["s"] - out_words[i]["e"]) for i in range(len(out_words) - 1)]
    speech = sum(w["e"] - w["s"] for w in out_words)
    span = out_words[-1]["e"] - out_words[0]["s"]
    chars = sum(len(re.sub(r'[^A-Za-z0-9]', '', w["w"])) for w in out_words)
    return span, speech / span, len(out_words) / span, chars / speech, max(gaps)


def main(allow_over: bool = False) -> None:
    if not SRC or not SRC.exists():
        print(f"Source file not found in {ROOT}. Generate TTS first.")
        return
    if not TS.exists():
        print(f"Timestamp file {TS} not found. Run whisper first.")
        return

    print(f"Using audio source: {SRC.name}")
    raw_data = json.loads(TS.read_text(encoding="utf-8"))
    words = raw_data["words"] if "words" in raw_data else raw_data

    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(SRC), "-f", "s16le", "-ac", "1", "-ar", str(SR), "-"],
        capture_output=True,
    ).stdout
    x = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    n = len(x) // HOP
    rms = np.sqrt((x[: n * HOP].reshape(n, HOP) ** 2).mean(axis=1) + 1e-12)
    db = 20 * np.log10(rms)
    dur = len(x) / SR

    protected = np.zeros(n, dtype=bool)
    for w in words:
        a = max(0, int((float(w["start"]) - GUARD) * 100))
        b = min(n, int((float(w["end"]) + GUARD) * 100) + 1)
        protected[a:b] = True

    cuttable = (db < SIL_DB) & ~protected
    removed = np.zeros(n, dtype=bool)
    i = 0
    while i < n:
        if not cuttable[i]:
            i += 1
            continue
        j = i
        while j < n and cuttable[j]:
            j += 1
        if (j - i) * 0.01 >= MIN_CUT:
            keep = int(round(KEEP_SIL * 100))
            end = max(i, j - keep)
            removed[i:end] = True
        i = j

    def cut_span(a: float, b: float) -> None:
        ia, ib = max(0, int(a * 100)), min(n, int(b * 100))
        if ib > ia:
            removed[ia:ib] = True

    head = float(words[0]["start"]) - HEAD_KEEP
    if head > 0:
        cut_span(0.0, head)
    tail = float(words[-1]["end"]) + TAIL_KEEP
    if tail < dur:
        cut_span(tail, dur)

    for a, b in zip(words, words[1:]):
        gap = float(b["start"]) - float(a["end"])
        cap = MAX_GAP_PUNCT if PUNCT_RE.search(a["word"].strip()) else MAX_GAP_MID
        if gap > cap + FORCE_GUARD:
            cut_span(float(a["end"]) + cap, float(b["start"]) - FORCE_GUARD)

    cuts = removed.reshape(n, 1) * np.ones((n, HOP), dtype=bool)
    cuts = cuts.reshape(-1)
    keep = ~cuts
    keep = np.concatenate([keep, np.ones(len(x) - len(keep), dtype=bool)])

    idx = np.flatnonzero(keep)
    if len(idx) == 0:
        raise SystemExit("everything was cut")
    breaks = np.flatnonzero(np.diff(idx) > 1)
    starts = np.concatenate([[idx[0]], idx[breaks + 1]])
    ends = np.concatenate([idx[breaks], [idx[-1]]])
    spans = [(s / SR, (e + 1) / SR) for s, e in zip(starts, ends)]
    spans = [(a, b) for a, b in spans if b - a > 0.005]

    OUT_DIR.mkdir(exist_ok=True)
    parts = []
    for k, (a, b) in enumerate(spans):
        parts.append(f"[0:a]atrim=start={a:.3f}:end={b:.3f},asetpts=PTS-STARTPTS[p{k}]")
    parts.append("".join(f"[p{k}]" for k in range(len(spans))) + f"concat=n={len(spans)}:v=0:a=1[cat]")
    parts.append(f"[cat]atempo={TEMPO}[out]")
    filt = OUT_DIR / "trim_filter.txt"
    filt.write_text(";\n".join(parts), encoding="utf-8")

    subprocess.run(
        [
            "ffmpeg", "-v", "error", "-y", "-i", str(SRC),
            "-filter_complex_script", str(filt), "-map", "[out]",
            "-ar", "48000", "-ac", "1", str(OUT),
        ],
        check=True,
    )

    rem_spans = []
    prev = 0.0
    for a, b in spans:
        if a - prev > 0.001:
            rem_spans.append((prev, a))
        prev = b
    if dur - prev > 0.001:
        rem_spans.append((prev, dur))

    def remap(t: float) -> float:
        shift = sum((b - a) for a, b in rem_spans if b <= t)
        for a, b in rem_spans:
            if a < t < b:
                shift += t - a
                break
        return (t - shift) / TEMPO

    out_words = [
        {"w": w["word"].strip(), "s": round(remap(float(w["start"])), 3), "e": round(remap(float(w["end"])), 3)}
        for w in words
    ]
    new_dur = remap(dur)
    (OUT_DIR / "words.json").write_text(
        json.dumps({"duration": round(new_dur, 3), "words": out_words}, ensure_ascii=False, indent=1),
        encoding="utf-8",
    )

    removed_total = dur - new_dur
    print(f"source {dur:.2f}s -> {new_dur:.2f}s (removed {removed_total:.2f}s of silence)")
    print(f"cuts {len(rem_spans)}, words {len(words)}, first s {out_words[0]['s']}, last e {out_words[-1]['e']}")
    span, voiced, wps, cps, max_gap = pacing(out_words)
    print(f"pacing: {voiced:.0%} voiced, {wps:.2f} words/s, {cps:.1f} chars/s of speech, max gap {max_gap:.2f}s")
    print(f"wrote {OUT}")

    tts_file = ROOT / "ScriptTTS.txt"
    if tts_file.exists():
        raw_lines = [l.strip() for l in tts_file.read_text(encoding="utf-8").splitlines()]
        narration_lines = [l for l in raw_lines if l and not l.startswith("TITLE:") and not l.startswith("NARRATION:")]
        lines_data = build_lines(out_words, narration_lines)
        (OUT_DIR / "lines.json").write_text(
            json.dumps(lines_data, ensure_ascii=False, indent=1),
            encoding="utf-8"
        )
        print(f"wrote {OUT_DIR / 'lines.json'} with {len(lines_data)} lines")

    if new_dur <= MAX_DURATION:
        print(f"[PASS] Duration {new_dur:.2f}s <= {MAX_DURATION:.2f}s")
    else:
        print(
            f"[FAIL] Duration {new_dur:.2f}s exceeds {MAX_DURATION:.2f}s hard cap "
            f"(+{new_dur - MAX_DURATION:.2f}s). Trim ScriptTTS.txt to {TARGET_MIN_WORDS}-{TARGET_MAX_WORDS} "
            f"spoken words and regenerate TTS (do not abuse atempo)."
        )
        if not allow_over:
            sys.exit(1)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Tighten Gemini TTS voiceover and enforce <= 60s budget.")
    parser.add_argument("--check-script", action="store_true", help="Check script spoken-word count before TTS.")
    parser.add_argument("--script", type=Path, default=None, help="Path to script file for --check-script.")
    parser.add_argument("--allow-over", action="store_true", help="Do not exit non-zero if duration exceeds 60.0s.")
    args = parser.parse_args()
    if args.check_script:
        sys.exit(check_script_budget(args.script))
    main(allow_over=args.allow_over)
