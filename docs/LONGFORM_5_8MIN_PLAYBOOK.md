# Long-Form 5–8 Minute Playbook (16:9 Animated Explainers & Biographies)

Canonical production guide for **5–8 minute horizontal (`16:9`)** animated videos in `cartoon-shorts`.  
Keeps 100% of the channel's visual DNA so viewers coming from 9:16 Shorts immediately recognize the same brand, while adapting pacing, script structure, audio progression, and rendering for long-form retention.

---

## 1. Scope & Format
- **Aspect Ratio & Resolution:** `1920×1080` Studio preview / **`2560×1440` (2K 16:9)** final master.
- **Frame Rate & Duration:** `30 fps`, target **`5:00–8:00`** (`9,000–14,400 frames`).
- **Exemption from Shorts Cap:** Long-form episodes are **exempt** from the Shorts `≤ 60.0 s` duration ceiling and `185`-word hard cap defined in `CLAUDE.md` Section 5.

---

## 2. Script Structure — Multi-Chapter Cinematic Escalation (`~850–1,250` Spoken Words)
Do **not** stretch a 60-second joke into 6 minutes, and do **not** use retired Formula A / Formula B or `"Luckily / Unluckily"` templates. Build a multi-chapter escalation arc using **measurable visual stakes**, **short direct character quotes (`4–9` words)**, ***False Proof* turns**, and **plain-language reveals**:

1. **Cold Open Hook (`0:00–0:35`):** Present the absurd paradox or central mystery immediately and promise the big turn.
2. **Chapters 1–3 — Escalating Layers / Common Myths (`~60–90 s` each):** Explore 3 distinct misconceptions, experiments, or biographical milestones. End each chapter with a **mini-cliffhanger** leading straight into the next.
3. **Chapter 4 — The Big Turn (`~60–90 s`):** Reveal the underlying mechanism, hidden motive, or scientific principle using a vivid everyday analogy.
4. **Chapter 5 — Payoff, Callback & Practical Takeaway (`~45–60 s`):** Answer the opening question from `0:00`, tie back to the hook visual, and leave the viewer with one memorable thought or test.

---

## 3. Voice & Pacing
- **Natural Long-Form Cadence:** Target **`~2.4–2.9 words/sec`** (`~145–175 WPM`) with breathing room between thoughts and **`0.35–0.55 s`** pauses between chapters/major beats.
- **Do NOT Over-Tighten:** Never run the Shorts `tighten_voice.py` `MAX_GAP_PUNCT = 0.25 s` / `3.5 w/s` squeeze on a 5–8 minute narration — listeners fatigue quickly without natural pauses.
- **TTS Hygiene (`docs/GEMINI_SPEECH_EMOTIONAL_DIRECTOR_GUIDE.md`):** Spell out all numbers and years in English words, NEVER insert invented emotion/pause tags (`<curious>`, `<pause>`, `[...]`), and use at most a handful of official vocal bursts (`<gasp>`, `<chuckle>`, `<sigh>`, `<breath>`, etc.) where genuinely earned.

---

## 4. Shared Brand DNA & Scaled Channel Signature
Keep the **exact same visual identity** locked in `CLAUDE.md` Sections 6 & 7:
- **Base Human Character (`BeanCharacter2D`):** `remotion-app/src/videos/_shared/mascots/BeanCharacter2D.tsx` (`400×780` tall/slim wide-neck pear-bean body, organic `blobPts` head, lanky tapered stick limbs, warm espresso brown ink `#312119`, one-hemisphere calligraphic thick-thin outline `3.0→15.5 px` head / `3.4→13.5 px` torso). Customize hair, hat, glasses, facial hair, outfit, and props only.
- **2D-in-3D Rules (`_shared/mascots/stage3d.ts`):**
  1. Y-axis-only billboard (`computeActorBillboardYaw`) + synced `torsoTurn` (`computeActorRelativeTurn`), never X-pitch.
  2. Camera pitch clamped inside **`-18°` to `+25°`** (`clampCameraLookFor2D`).
  3. Minimum `≥ 0.25–0.35 m` camera-depth clearance (`checkActorClearance`), foot pivot anchored at `y = 0`, 3D plane (`alphaTest: 0.5`, `depthTest: true`) when behind 3D props or SVG overlay (`project2DActorIn3D`) when unobstructed.
  4. Layer `NOINK`, ground contact shadow at `y ≈ 0.005`, synced `lightAngle` (`computeScreenLightAngle`).
  5. Sharp vector SVG overlay or `≥ 1024×2048` `SRGBColorSpace` plane textures.
- **Scaled Mascot Duo & Signature Frequency (for 5–8 min pacing):**
  - **`Raccoon2D` (earless, `#312119`):** `2–3` brief False Proof / mockery cameos (`1.5–2.5 s`, `armLeft="mug"`, `smug`/`deadpan`) at major misconceptions — **Priority 1 (In-World 3D)** via `<CharacterPlane3D normalProfile="mascot" />` in the foreground/midground facing the camera (2D corner SVG overlay only as fallback on tight shots) + **`1` small hidden distant 3D background Easter egg** per episode.
  - **`Owl2D` (earless, `#312119`):** `2–3` explainer beats (`2.0–4.0 s`, `armRight="point"`) using the **3-mode priority hierarchy (C → A → B)**: **Priority 1 (Mode C)** stands in-world via `<CharacterPlane3D normalProfile="mascot" />` beside the real 3D object, pointing & lip-syncing (`mouthOpen` from `words.json`) (or brief smug nod if visuals speak for themselves); **Fallback A** = full-screen 3D cutaway/X-ray + corner `Owl2D` + `#FFF9DF`/`#312119` callouts; **Fallback B** = cream sketchpad board (`#FFF9DF` / `#F6E9A8`, `#312119` border) only for abstract mechanisms or intentional *3D → 2D paper → 3D* chapter resets.
  - **False Proof → Climax Snap Flip:** Use **`1–2` times** at the sharpest ironic turns so the smug teal/gold *ding* ↔ red-orange/dark *impact/thud* contrast stays punchy and never feels repetitive.

---

## 5. 16:9 Camera Framing & Shot-Scale Mix
- **Shot-Scale Mix:** `~25%` Wide / Establishing · `~45%` Medium / Two-Shot · `~30%` Medium Close-Up / Close-Up.
- **Lens & Pitch:** Vertical **`fov 40–45°`**, keep camera pitch clamped within **`-18°` to `+25°`** when 2D characters are visible.
- **Visual Variety:** Let characters breathe spatially inside the 16:9 frame — use horizontal staging (actor left + prop/diagram right) instead of crowding everything dead-center.

---

## 6. Multi-Act Audio & Licensing
- **3–4 Distinct Music Beds (YouTube Audio Library):** Progress mood across acts (never loop one short track across 6–8 minutes):
  - *Act 1 (Hook):* Curious / playful / mysterious groove starting at `0:00`.
  - *Act 2 (Investigation / Escalation):* Driving rhythmic or tense underscore.
  - *Golden Silence (`1–2 s`):* Drop music cleanly right before the Big Turn for dramatic weight.
  - *Act 3 (Payoff / Coda):* Warm acoustic/piano resolution.
- **Mastering & Attribution:** `48 kHz` stereo, **`-14 LUFS`** integrated, **`-1.5 dBTP`** peak limiter. Log every asset in `audio/LICENSE_SNAPSHOT.md`. If any CC BY asset is used, create `projects/<id>/cc_batbuoc.txt` following the CC TASL standard (clean screen, zero burned credits).

---

## 7. VRAM Management, Rendering & Metadata
- **Still-Frame QA Only During Development:** **ZERO** per-scene `.mp4` renders while iterating. Inspect scenes using `npx remotion still` (clean frame captures only).
- **Chapter-Based 3D Mounting (GTX 1050 3GB VRAM Budget):** Toggle/mount only the active chapter's 3D set, keep procedural PBR maps at `512×512`, `sun.shadow.mapSize` at `2048×2048`, and limit active `PointLight`s to `0–2`.
- **Master Export (`2560×1440` 16:9):**
  - Render via **Google Colab GPU** notebook or **chunked `--frames=<start>-<end>`** passes, concatenate losslessly with `ffmpeg -f concat -safe 0 -c copy`, and mux `public/<id>/mix.wav` as AAC `192k` stereo.
  - Never pass `--crf` alongside hardware acceleration (`--video-bitrate=30M` on GPU).
- **YouTube Metadata:** Generate `projects/<id>/06_METADATA.md` following `docs/Custom_3_Metadata.md`, including exact timestamped `CHAPTERS` and verified clickable `RESEARCH & SOURCES` URLs/DOIs.
