# Voice Generation Config — The Human Lawn Dart That Made Viewers Call 911

- **Video title:** `The Human Lawn Dart That Made Viewers Call 911`
- **Title alternates:** `Why Viewers Called 911 Over a Wrestling Stunt` · `The Night Kevin Nash Threw Rey Mysterio Into a Truck` · `The Fake Stunt That Triggered a Real 911 Response`
- **Project:** `rey-lawn-dart-short`
- **Source script:** `SCRIPT.md` (168 spoken words)
- **Raw narration:** `ScriptTTS.txt` — clean text without headers
- **Tagged narration:** `ScriptTTS_Gemini_Emotional.txt`
- **Voice:** `Orus` (locked — used for generation)
- **Speed:** `1.05x` — fast end of approved 1.02–1.05x range
- **Estimated duration:** ~48–54 s target duration (~1440–1620 frames at 30 fps; strictly ≤ 60.0 s after `tighten_voice.py`)
- **Audio profile:** 48 kHz, 16-bit Mono, Energetic Curious Storyteller pacing

## Style prompt (locked)

```text
Energetic, curious storyteller with a slightly mischievous edge. Bright, quick delivery, crisp consonants. Lift the pitch on the hook and on every reveal, punch the numbers, sound genuinely surprised by the facts and amused by the absurd details. Keep it clean and confident: no shouting, no news-anchor drama, no monotone.
```

## Generation parameters

| Parameter | Value |
|---|---|
| Voice | `Orus` |
| Speed | `1.05x` |
| Input file | `ScriptTTS_Gemini_Emotional.txt` (UTF-8 without BOM) |
| Style prompt | verbatim block above (single line, 323 chars) |
| Language | English |
| Output target | `voice/voice.wav` (48 kHz, 16-bit mono after `scripts/tighten_voice.py`) |

## Direction notes (Gemini 3.8 Flash TTS)

- **No invented emotion/pause tags:** Zero `<curious>`, `<excited>`, `<deadpan>`, `<warmly>`, `<short pause>`, `<pause>`, or `[...]` tags inside spoken text (the engine reads them aloud).
- **Valid vocal bursts:** Uses 3 official Gemini 3.8 Flash TTS vocal bursts (`<gasp>` on line 5, `<chuckle>` on line 8, `<chuckle>` on line 11).
- **Natural punctuation & emphasis:** Uses `...` / `—` (~0.5s pause), blank lines (0.8–1s break), ALL CAPS on punch words (`LAWN DART`, `REAL`, `DIE`, `HOLLOW`), and `!` / `?`.
- **Numbers:** All numbers and years spelled out in full English words (`nineteen ninety-six`, `seven-foot`, `nine-one-one`, `twenty-ninth`, `three-second`, `eighty-three-week`, `one`).
- **Word budget:** `168` spoken words (`<= 185` hard cap, verified with `python scripts/tighten_voice.py --check-script`).
- Pronunciation guidance:
  - *nWo*: N-W-oh (letter by letter)
  - *Mysterio*: mih-STEER-ee-oh
  - *Nitro*: NYE-troh
  - *Disney-MGM*: DIZ-nee M-G-M
  - *luchador*: LOO-chah-dor
