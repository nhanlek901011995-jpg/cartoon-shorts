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

### 5. Strict ≤ 60-Second Duration & Word Budget
- **Hard Ceiling**: Every Cartoon 3D Short MUST be strictly **≤ 60.0 s** (target **48–58 s**) after Gemini TTS + `tighten_voice.py`.
- **Spoken Word Budget**: Write **165–180 spoken words** (**hard cap 185 spoken words**), counting spelled-out numbers as spoken words and excluding the 13 valid `<vocal>` bursts.
- **Automated Gates**:
  1. Run `python scripts/tighten_voice.py --check-script` **before** generating TTS (exits non-zero if spoken words > 185).
  2. `tighten_voice.py` enforces `MAX_DURATION = 60.0` (`MAX_GAP_PUNCT = 0.25`, `TEMPO = 1.05`) and fails if tightened voice exceeds `60.0 s` — trim `ScriptTTS.txt` and regenerate TTS rather than pushing `atempo`.

### 6. Canonical 3D Character Standard (`ToonCharacter3D`)
- **Single Source of Truth**: All new 3D animated shorts MUST import and reuse `<ToonCharacter3D />` from `remotion-app/src/videos/_shared/toon-character` (`core.ts`, `expressions.ts`, `outfits.ts`, `hairAndHats.tsx`, `ToonCharacter3D.tsx`) instead of building new head/torso primitives from scratch.
- **Locked Visual Identity (v6 Standard)**:
  - Hand-warped organic 3D head (`evalHeadPoint`) + plump capsule torso + slight A-stance legs.
  - Bright 2-tone flat cel-shading (`#FFFFFF` head with light shadow, vibrant outfit colors) and calligraphic variable-thickness Inverted Hull outlines (`#251d20`).
  - Independent 360° head/torso rotation (`bodyYaw`, `torsoYaw`, `headYaw`, `headPitch`, `headRoll`) with surface-fitted hair, hats, and 3D glasses (zero clipping/floating at 3/4 and 90°).
- **Extending for New Shorts**: To add a new hairstyle/hat, outfit, or expression for a future episode, add a preset in `hairAndHats.tsx`, `outfits.ts`, or `expressions.ts` rather than duplicating the base character mesh.
