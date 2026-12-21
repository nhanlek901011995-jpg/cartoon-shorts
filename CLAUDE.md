# Cartoon 3D Shorts — Agent Operating Instructions

This file is the canonical source for repository agent rules in `cartoon-shorts`.

## Mandatory Startup Protocol for Cartoon Shorts

Before answering any message, modifying files, or running commands in this workspace:

1. **Read Root Guidelines**: Read `CLAUDE.md` from the workspace root.
2. **Confirm Load**: After reading it in a new session, explicitly say `Loaded CLAUDE.md`.
3. **Read Skill Authority**: Read [`claude-animated-shorts/SKILL.md`](claude-animated-shorts/SKILL.md). This is the single canonical guide for 2D characters in a painted 3D world (Three.js + Remotion).
4. **Follow Operating Rules strictly**: Never skip ahead or bypass the rules below.

## Scratch & Cloud Rules

- **Scratch Location (`_tmp/`)**: Place all temporary scripts and debug outputs strictly inside `_tmp/<task-name>/` (never clutter the repo root or `remotion-app/`), and delete temporary artifacts before the final response unless asked to keep them.
- **Static Reference Docs (`docs/`)**: Read-only reference guides when needed (no session logs or task logs are required):
  - `docs/GEMINI_SPEECH_EMOTIONAL_DIRECTOR_GUIDE.md` — Gemini TTS emotional/speech formatting rules.
  - `docs/LONGFORM_5_8MIN_PLAYBOOK.md` — Playbook for **5–8 minute 16:9 long-form videos** (exempt from Shorts `≤ 60 s / 185-word` cap).
- **CPU / Cloud Fallback**: When running on a headless/CPU-only environment without a GPU (e.g., Cloud sandbox), use `python scripts/render_master.py ... --no-hw-accel --gl=swiftshader` instead of `--hardware-acceleration=required`.
- **New Short Entry Rule**: Start new shorts from `claude-animated-shorts/templates/bridge/` and use the latest evolved references in `remotion-app/src/videos/` (`nba-cup`, `snowplow-game`, `masvidal-knee`, `sunglasses-spy`, `christmas-ban`, `wargames`, `fury-usyk`) as the quality standard for characters, lighting, shaders, and rigs; run `remotion` with `--entry src/entry_<id>.tsx` (do not rely on legacy `src/index.ts` imports).

---

## Operating Rules

### 1. ZERO Per-Scene Video Renders (`.mp4`)
- During scene-by-scene development, **NEVER render `.mp4` video clips** (`npx remotion render`).
- **Still frame captures ONLY** (`npx remotion still src/index.ts <Id> out/<id>/<scene>_clean_f<frame>.jpg --frame=<frame> --props=props_nosubs.json`) for visual QA and alignment checks.
- Master video render (`.mp4`) is executed strictly **ONCE** after **ALL scenes** are complete, verified, and explicitly approved by the user.

### 2. Hardware-Accelerated 2K Master Export
- **Resolution**: 1440x2560 native (9:16 vertical).
- **GPU Flags**: `--gl=angle --hardware-acceleration=required --video-bitrate=30M --concurrency=1`.
- **Fatal Error Prevention**: NEVER pass `--crf` alongside hardware acceleration (Remotion rejects it with an error). Always use `--video-bitrate=30M`.
- **Command Template**:
  ```bash
  npx remotion render src/index.ts <Id> <out.mp4> --frames=<range> --width=1440 --height=2560 --concurrency=1 --codec=h264 --video-bitrate=30M --gl=angle --hardware-acceleration=required --timeout-in-milliseconds=180000 --props=props_nosubs.json --muted
  ```
- **Subtitles**: Export clean (`props_nosubs.json` with `{"subs": false, "subtitles": false}`) unless burned subtitles are explicitly requested.
- **Audio Mux**: AAC 192k stereo multiplexed from `public/<id>/mix.wav`.

### 3. Architecture & File Mapping
- **Skill Guide**: `claude-animated-shorts/SKILL.md`
- **Remotion Project**: `remotion-app/` (all vertical 3D toon compositions).
  - Code: `remotion-app/src/videos/<id>/` (`cast.ts`, `story.ts`, `world.ts`, `paint.ts`, `lights.ts`, `grade.ts`, `<Id>.tsx`).
- **Short Asset Folders**: `projects/<id>-short/` (`SCRIPT.md`, `ScriptTTS.txt`, `voice/`, `audio/`, `06_METADATA.md`).

### 4. Mandatory Attribution Rule for Audio & Real-Life Media (`cc_batbuoc.txt`)
- **Attribution Audit**: Whenever audio (music beds, SFX, foley) or real-life imagery (historical photos, archival scans, editorial textures) are used in a short, agents must inspect their licensing terms.
- **Mandatory Creation of `cc_batbuoc.txt`**:
  - If ANY asset carries a license that requires attribution/crediting (e.g., Creative Commons `CC BY`, `CC BY-SA`, `CC BY-NC`, or equivalent attribution-required licenses), agents **MUST** create a dedicated file named `cc_batbuoc.txt` directly inside the short's project directory (`projects/<id>-short/cc_batbuoc.txt`).
  - The `cc_batbuoc.txt` file must provide clean, ready-to-paste attribution text formatted for the YouTube video description following the CC TASL standard (Title, Author/Creator, Source URL, License Deed URL).
- **Clean Screen Enforcement**:
  - Never burn attribution text or license watermarks onto the video frame or canvas.
  - All attribution belongs strictly in `cc_batbuoc.txt` for the video upload description.
- **Exemptions**: Assets that are 100% free from attribution requirements (e.g., CC0 Public Domain, YouTube Audio Library "No attribution required", Pixabay Content License) do not require entry in `cc_batbuoc.txt`.

### 5. Strict ≤ 60-Second Duration, Word Budget & Mandatory Script Formula (9:16 Shorts)
- **Format Routing:** The `≤ 60.0 s` ceiling, `165–180` (`185` max) word budget, and single-arc **Cinematic Escalation Formula** below apply strictly to **9:16 Vertical Shorts**. For **5–8 minute 16:9 Long-Form videos**, follow [`docs/LONGFORM_5_8MIN_PLAYBOOK.md`](docs/LONGFORM_5_8MIN_PLAYBOOK.md) (multi-chapter Cinematic Escalation, `~850–1,250` words, `~2.4–2.9 w/s`, scaled mascot cameos, chunked/Colab `2560×1440` render) while keeping Sections 6 (`BeanCharacter2D` / `stage3d.ts`) and 7 visual DNA intact.
- **Mandatory Script Formula (`Cinematic Escalation Formula` ONLY):** All **new** shorts MUST follow [`claude-animated-shorts/SKILL.md`](claude-animated-shorts/SKILL.md) **Mode 1 — Cinematic Underdog** (3rd person) or **Mode 2 — Immersive POV** (`Imagine...`, 2nd person): **zero names/dates/jargon in the Hook**, **measurable visual escalation**, **`1–2` short direct quotes (`4–9` words)**, a midpoint ***False Proof*** (hero looks 100% wrong), and **Late Mechanism Reveal in the final `10–14 s`** cut cold with zero outro/CTA. **Do NOT use retired Formula A or Formula B, and do NOT force `"Luckily / Unluckily"` templates.**
- **Hard Ceiling**: Every Cartoon 3D Short MUST be strictly **≤ 60.0 s** (target **48–58 s**) after Gemini TTS + `tighten_voice.py`.
- **Spoken Word Budget**: Write **165–180 spoken words** (**hard cap 185 spoken words**), counting spelled-out numbers as spoken words and excluding the 13 valid `<vocal>` bursts.
- **Automated Gates**:
  1. Run `python scripts/tighten_voice.py --check-script` **before** generating TTS (exits non-zero if spoken words > 185).
  2. `tighten_voice.py` enforces `MAX_DURATION = 60.0` (`MAX_GAP_PUNCT = 0.25`, `TEMPO = 1.05`) and fails if tightened voice exceeds `60.0 s` — trim `ScriptTTS.txt` and regenerate TTS rather than pushing `atempo`.

### 6. Canonical 2D 360° Character Standard (`BeanCharacter2D` in `_shared/mascots`)
- **Single Source of Truth (New Human Characters):** All **new** animated shorts MUST reuse **`<BeanCharacter2D />`** from `remotion-app/src/videos/_shared/mascots/BeanCharacter2D.tsx` (instead of building a new body base or using legacy `ToonCharacter3D`). For every new character, keep the locked base body and **only customize hair, hat, glasses, facial hair, mouth prop, outfit, belt, and props** via `preset` or `appearance` (add new presets to `BEAN_PRESETS` / style options when needed).
- **Locked Visual Identity (`BeanCharacter2D` Base Body):**
  - `viewBox="0 0 400 780"` tall, slim, lanky proportions: organic hand-warped bean head (`blobPts`, `a=105, b=96, nTop=1.82, nBot=2.28`), wide-shouldered pear-bean torso tucked directly under the chin (`a=62, b=122, nTop=2.9, nBot=2.55, egg=0.03`, no narrow neck pinch), and long tapered stick arms/legs (`shoulderY=294`, `hipY=478`, `footBaseY=736`).
  - Warm espresso brown ink (`BEAN_INK = "#312119"`, **NOT** 100% pure black) with **one-hemisphere calligraphic thick-thin outline** (`inkRingPath`: `3.0 → 15.5 px` head, `3.4 → 13.5 px` torso — thin on lit side, bold thick on shaded jaw/cheek).
  - Full 360° cylindrical yaw (`torsoTurn` in `[-π, π]`), independent head follow/offset (`headFollowRatio`, `headTurnOffset`, `headTurn`), 3 head zones (`front` / `profile` / `back`), cylinder-projected clothes/vest/belt/holster (`clothesOnCylinder`, `projectCylinder`), directional key-light (`lightAngle`), `mouthOpen` lip-sync from `words.json`, `blink`, `eyeLookX`/`eyeLookY`, `headTilt`, `armLeft`/`armRight`, and `walkPhase`/`walkAmount` (driven via `getMascotMotion`, `evaluateThreeBeatTurn`, `getHeadLeadsTorsoTurn`).
- **Animal 360° References:** `Raccoon2D.tsx` and `Owl2D.tsx` in `_shared/mascots/` remain as reference templates for animal 2D 360° rigs.
- **2D-in-3D Camera & Staging Rules (`_shared/mascots/stage3d.ts`):**
  1. **Y-Axis Billboard + Synced `torsoTurn`:** Orient 2D planes on the **Y axis only** (`computeActorBillboardYaw`) — never X-pitch — and feed `computeActorRelativeTurn(actorFacingYaw, actorPos, camPos)` into `torsoTurn` so orbiting cameras drive `front → 3/4 → profile → back` instead of thinning a flat card.
  2. **Camera Pitch Clamp:** Keep camera pitch inside **`-18°` to `+25°`** (`clampCameraLookFor2D`) whenever 2D actors are in frame; avoid steep `60–90°` top-down views that expose flat planes.
  3. **Z-Clearance, Foot Pivot & Occlusion:** Keep `≥ 0.25–0.35 m` camera-depth separation between overlapping actors (`checkActorClearance`), anchor foot-sole pivot on the floor (`y = 0`), and place **100% of characters (`BeanCharacter2D`, `Raccoon2D`, `Owl2D`) inside `<ThreeCanvas>` via `<CharacterPlane3D />`** (`_shared/mascots/CharacterPlane3D.tsx`, alias `MascotPlane3D` retained for legacy projects; `alphaTest: 0.45`, `depthTest: true`) so they receive **real spherical-head + cylindrical-torso lighting**, colored `PointLight` bounce, and true 3D prop occlusion. **ZERO 2D SVG overlays for characters or explainer boards.**
  4. **No-Sticker Integration:** Pass `noInkLayer={3}` (`NOINK`) on `<CharacterPlane3D />`, keep ground contact shadow enabled (`y ≈ 0.004`), enable cutout silhouette shadows (`customDepthMaterial`), and sync `lightAngle` via `computeScreenLightAngle(sunDirWorld, camPos, camLook)`.
  5. **2K Close-Up Sharpness:** Rasterize `<CharacterPlane3D />` at `textureHeight >= 1024` (`SRGBColorSpace`; bump to `1536–2048` for extreme 2K `1440×2560` close-ups) so characters stay razor-sharp in 3D.
- **Legacy 3D Characters (`ToonCharacter3D` — Frozen / Do Not Use for New Projects):** Keep `remotion-app/src/videos/_shared/toon-character/` untouched **only** so existing projects (`hardy-boyz`, `andre-the-giant`, `dog-insomnia`, `dog-signs`, `water-jug-physics`, etc.) continue to build and render. **NEVER** use `<ToonCharacter3D />` in new shorts.

### 7. Channel Signature Rules (Mandatory in Every New Short)
1. **Unified Visual DNA:** Every 2D character (`BeanCharacter2D`, `Raccoon2D`, `Owl2D`) uses warm espresso brown ink (`#312119`, never 100% pure black) + one-hemisphere calligraphic thick-thin head outlines (`3.0→15.5 px` / `3.2→16.5 px`) inside vibrant sun-lit 3D worlds.
2. **Mascot Duo Cameos & Background Easter Egg:**
   - **False Proof / 2nd Mockery beat (`~0:20–0:36`):** **100% in-world 3D** — place `Raccoon2D` directly inside `<ThreeCanvas>` via `<CharacterPlane3D normalProfile="mascot" />` on a natural foreground/midground surface (counter, windowsill, railing, table edge, or peeking right behind a close-up 3D prop) facing the camera (`armLeft="mug"`, `smug`/`deadpan`) for `1.5–2.0 s` to break the 4th wall under real 3D lighting.
   - **Late Mechanism Reveal (`~0:47–0:58`, 100% in-world 3D):** Place `Owl2D` directly inside `<ThreeCanvas>` via `<CharacterPlane3D normalProfile="mascot" />` (`armRight="point"`, `smug`/`curious`, `mouthOpen` lip-synced to `voice/words.json`):
     - **Beside the real 3D mechanism** (default): stand next to the 3D prop, cutaway, X-ray, or slow-mo physics, pointing and lip-syncing — or give a brief `1.2–1.5 s` in-world smug nod if the climax visuals already explain everything cleanly.
     - **Beside an in-world 3D cream board / easel / wall poster / notebook** (for purely abstract, legal, or mental topics): build a real 3D prop textured with cream paper (`#FFF9DF` / `#F6E9A8`, `#312119` border) and 2–3 simple 2D ink sketches inside the room, and have `Owl2D` stand beside it pointing & lip-syncing.
     - **No 2D screen overlays for characters or boards:** 2D screen layer (`Overlays.tsx`) is strictly reserved for Studio preview subtitles (disabled on render) and brief transition flashes/vignettes. All explainer props keep `#FFF9DF` cream + `#312119` espresso ink + earless `Owl2D`.
   - **Hidden Easter Egg:** Hide `Raccoon2D` peeking out once in the 3D background (window, bleachers, behind props/bushes) in every episode to drive comments and replays.
3. **False Proof → Climax Snap Flip (Visual + Audio):**
   - **False Proof beat:** Smug bright **teal/warm-gold beat** + crisp CC0 *ding* SFX + `smug`/`happy` face.
   - **Climax snap:** Camera `kick` + snap shift to **dramatic red-orange/dark tone** + punchy CC0 *impact/thud* SFX + blink-hidden snap (`4–6 frames`) to `shock`/`deadpan`.

### 8. Endless 3D World & Zero Hard Cuts (Mandatory in Every New Short)
1. **Zero Hard Cuts (`0` `cut: true`, `0` `XFADE`):** Every Short runs inside **1 `<ThreeCanvas>`** with **1 continuous camera trajectory (`True One-Take`)** from frame `0` to `TOTAL`. **NEVER** hard-cut (`cut: true`) or crossfade (`XFADE`) between scenes or angles.
2. **Continuous Camera Transitions:** Move between beats/zones via smooth, snappy camera glides (`12–26 f` smootherstep / easeInOutCubic), whip-pan/dolly swoops, foreground wipes, or natural pass-throughs (gliding through open doorways, windows, archways, or over rooftops/roads — never clipping through solid walls or actors). Keep camera pitch inside `-18°..+25°` (`clampCameraLookFor2D`) whenever 2D actors are in frame.
3. **Endless 3D Horizon (No Floating Dioramas / No Void Edges):** Build an expansive repeating ground plane (`≥ 220–400 m` with `RepeatWrapping`) ringed `360°` by distant hills, trees, or city silhouettes blending smoothly into horizon-matched fog (`fog = horizonColor`) and a full sky dome — the camera must **never** reveal a floating floor edge or blank void from any angle.
4. **Connected Interior-to-Exterior Floorplan:** Place all story zones contiguously on one connected world map (`4–14 m` apart via roads, corridors, open doors, bridges, or tree lines); indoor rooms must open onto the real 3D exterior via doorways/windows so the camera can glide seamlessly from outdoors → indoors → outdoors without a single cut. Interpolate lighting/time-of-day (`todAt(f)`) continuously.
