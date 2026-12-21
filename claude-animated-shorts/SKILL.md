---
name: cartoon-3d-short
description: Make a strictly ≤ 60 s (target 48–58 s) vertical cartoon story short in the "2D characters in a colourful 3D world" style (flat bean-head cartoon cards with ink outlines, painted 3D town/world with black ink lines, saturated sky, depth-of-field backgrounds, gliding cameras, voice narration, licensed music/SFX or voice-only audio), rendered with three.js inside Remotion. Proven on "The Bridge That Fell for a Song" (2026-10-31). Use when the user asks for another video "like the bridge video", "like the soldiers/bridge short", "in that cartoon 3D style", a history/science story short with cartoon characters in 3D, or says "use the cartoon short skill".
---

# Cartoon 3D story short (three.js + Remotion)

Proven example: **The Bridge That Fell for a Song**. It is an original 67 s short about the 1831 Broughton bridge and 74 soldiers marching in step.
- Code: `src/videos/bridge/` of your Remotion project (composition `BridgeShort`, 1080x1920, 30 fps).
- Script, voice and sound: `~/bridge-short/`.
- Style research: `references/`.

The style reference is a channel studied privately (`references/`: STYLE_BIBLE.md, reports/*.md, frames/).
- Those videos are private study material. Never upload, publish or send them.
- Never copy their scripts, characters or shots. Story, characters and voice are always OUR OWN.
- Never say the channel's name in a voice-over or description.

User rules that apply:
- Final export is clean: no burned captions or labels; English only for narration and story text. A historical outro title is allowed (it is a citation, not a caption); keep source credit in the asset LICENSE file, not on screen.
- Vietnamese subtitle cards are allowed for the localhost preview/draft only. Gate them with a `subtitles` input prop (default on in Studio, off during render) and strip them from the final render.
- Voice: an energetic, curious storyteller with a light mischievous edge. Lift the pitch on the hook and on every reveal, punch the numbers, keep it clean and confident (no shouting, no news-anchor drama, no monotone). Keep the exact prompt and TTS settings in `<id>-short/VOICE_GENERATION_CONFIG.md`; a per-short voice may differ, but the config is always stored.
- Gemini 3.8 Flash TTS formatting (`docs/GEMINI_SPEECH_EMOTIONAL_DIRECTOR_GUIDE.md`): **NEVER** insert invented emotion/pause tags (`<curious>`, `<excited>`, `<deadpan>`, `<warmly>`, `<short pause>`, `<pause>`, `<long pause>`, or `[...]`) — the engine reads them aloud. Control pacing and emphasis with natural punctuation (`...` or `—` for ~0.5s pause, blank lines for 0.8–1s breaks, ALL CAPS for keyword stress, `!`/`?` for peaks), spell out all numbers/years in English words, and only use the 13 official vocal bursts (`<argh>`, `<breath>`, `<cackle>`, `<cheer>`, `<chuckle>`, `<cough>`, `<cry>`, `<gasp>`, `<groan>`, `<laugh>`, `<pant>`, `<sigh>`, `<yawn>`), max 2–4 per short.
- **Hard Duration Cap (≤ 60.0 s):** Target **48–58 s** and strictly **≤ 60.0 s** after Gemini TTS + `tighten_voice.py`. Write **165–180 spoken words** (**hard cap 185 spoken words**, counting spelled-out numbers as spoken words and excluding valid `<vocal>` bursts), and run `python scripts/tighten_voice.py --check-script` **before** generating TTS.
- Jokes are researched real facts.
- Audio: never synthesize music or foley. Use voice-only, or licensed tracks with the licence evidence (YouTube Audio Library / Pixabay / CC) recorded in `cc_music.txt`. Master to ≈ −14 LUFS integrated with a limiter around −1.5 dBTP, measured on the delivered file.
- **ZERO per-scene video renders (`.mp4`)**: During scene development, NEVER render `.mp4` video clips. Only still frame captures (`remotion still`) for visual QA. Master video render happens strictly ONCE at the end on user command.
- **Final export 2K vertical (MANDATORY GPU ACCELERATION)**: 1440x2560 native, flags: `--gl=angle --hardware-acceleration=required --video-bitrate=30M --concurrency=1`. (Never use `--crf` with hardware acceleration; Remotion rejects it). Delivers ~3.3 fps on NVIDIA GPU (~11 min for 70s) vs 0.15 fps (3.5+ hours) on CPU software rendering.
- `ThreeCanvas` dynamic sizing: Inside `<Id>.tsx`, `ThreeCanvas` MUST read `const { width, height } = useVideoConfig();` and pass `<ThreeCanvas width={width} height={height} ...>`, NEVER hardcoded `1080x1920`.
- Opus max verifies every check.
- Save after every step.
- "Just do it" once the script is approved.

## The hook (first 6-8 s) — the one part that is never "good enough"
The hook is a trailer, not an establishing scene: it must make a scrolling viewer say "wait, what?" before the voice finishes one sentence.
- **Frame 0 must answer "what is this?" alone.** The subject whole and legible inside the frame. Never open on a cropped word, a page of small type, or a prop whose meaning depends on the next shot. If a 2K still at 1080 phone size can't be named in one glance, the frame is wrong.
- **The image performs the hook line.** The absurdity or threat must be visible while it is spoken. If the line is about a document, the prop needs a readable headline in big type (e.g. `ULTIMATUM`) and a second, contrasting object for the punchline (e.g. the typed `NUTS!` page); both must be legible in one frame at some point.
- **Reveal on the phrase, punch on the word.** Set up first, reveal the answer while its phrase is spoken ("The American answer was... one word"), and let the spoken word hit a frame that already carries it: punch-in + impact kick + flash, all within 4-8 frames. A punchline revealed 4 s before it is spoken is spent.
- **Motion every second.** Pull-back, arc, or creep; never a static insert longer than ~1.5 s. The camera should have a reason to move at the beat where the sentence turns.
- **Proven hook grammar:** people queueing in the snow (KFC), one object in the mud under moonlight (Truce), the trophy on the spotlit turf (Super Bowl). A tabletop of paper is the weakest hook there is — it only works when the type itself is the story, framed big and synced to the words.
- **Verify from the master, not the source:** extract frames at 0, 0.5 s, 1 s, ... 6.5 s from the delivered mp4 and read them like a viewer. If you cannot say what you are looking at, rebuild the hook before touching anything else.

## Pipeline
1. **Topic and facts.** Pick one surprising true story with a physical cause and effect (it should be visual), plus a simple everyday analogy that explains it.
   - Write the facts with their source at the top of `SCRIPT.md`.
2. **Script** (strictly ≤ 60 s after tightening: target 48–58 s, **165–180 spoken words**, **hard cap 185 spoken words**, 10–12 punchy lines; empirical Gemini TTS tightened rate 3.15–3.75 w/s, median 3.45 w/s). **ALWAYS use the `Cinematic Escalation Formula` below (Formula A and Formula B are retired/legacy — do NOT use `"Luckily / Unluckily"` templates):**
   - **Global Writing Rules:** Zero proper names, dates, or academic jargon in the hook (use everyman roles like *"the youngest engineer"*, *"the inventor"*, *"the guy in the corner"*). Use concrete **visual, measurable scales** (e.g. finger-wide → coin → sheet of paper → snake; zero ripples → 1 ball → all 8 balls). Include **1–2 short direct character quotes (`4–9` words)**. Push any explanation strictly into the **final `10–14 s`** — **cut cold** on the last line with **zero outro/CTA**.
   - **Mode 1 — Cinematic Underdog (3rd person):**
     - **`0:00–0:04` Cold Hook:** One absurd visual action + stakes (no names, dates, or jargon).
     - **`0:04–0:18` Stakes & 1st Mockery:** Show the conventional method winning early + a short direct quote (`4–9` words) mocking the hero.
     - **`0:18–0:36` Measurable Visual Escalation & *False Proof*:** Escalate with visible props until the hero looks 100% wrong (*False Proof*), capped by a 2nd sharper mockery line.
     - **`0:36–0:47` Climax / Disaster:** The "right" side breaks dramatically or the warning proves fatally true.
     - **`0:47–0:59` Late Mechanism Reveal:** Plain-language `"You see, ..."` reveal in 2–3 tight lines (or let the climax speak for itself) — cut cold.
   - **Mode 2 — Immersive POV (`Imagine...`, 2nd person):**
     - **`0:00–0:04` Paradox Hook:** One impossible rule or twist + high tension.
     - **`0:04–0:20` False Paradise:** Drop the viewer straight into the scene (*"Imagine your boss..."*) + a short internal quote (`4–9` words).
     - **`0:20–0:38` Creeping Concrete Clues & Acceptance:** Stack quiet visual red flags while the viewer relaxes and buys into the trap.
     - **`0:38–0:46` Sudden Shock:** The benchmark disappears / the trap snaps shut.
     - **`0:46–0:59` Late `"You see, ..."` Reveal:** Cold, plain-language twist explaining the real mechanism — cut cold.
   - Never describe on screen what the viewer already sees.
   - **Channel Signature Beats (MANDATORY in every new short):**
     1. **Unified Visual DNA:** all 2D characters (`BeanCharacter2D`, earless `Raccoon2D`, earless `Owl2D`) share warm espresso brown ink (`#312119`, never 100% pure black) + one-hemisphere calligraphic thick-thin head outlines (`3.0→15.5 px` / `3.2→16.5 px`) inside vibrant sun-lit 3D worlds.
     2. **Mascot Duo Cameos & Easter Egg (100% In-World 3D — ZERO 2D Character/Board Overlays):** **All mascots live inside `<ThreeCanvas>` via `<CharacterPlane3D normalProfile="mascot" />`.** `Raccoon2D` (`armLeft="mug"`, `smug`/`deadpan`) stands in foreground/midground 3D (on a counter/ledge/railing or peeking behind a close-up 3D prop, facing camera for `1.5–2.0 s`, 4th-wall break under real 3D lighting) on **False Proof / 2nd Mockery (`~0:20–0:36`)** + hides once small in the distant 3D background (window/bleachers/bushes) as an Easter egg; **`Owl2D` (`armRight="point"`, `smug`/`curious`, `mouthOpen` lip-synced from `words.json`) at Late Mechanism Reveal (`~0:47–0:58`)** stands beside the real 3D object/cutaway/slow-mo physics pointing & explaining (or gives a brief `1.2–1.5 s` in-world smug nod if the climax speaks for itself) — for abstract/legal/mental mechanisms, build a physical **in-world 3D cream easel/board/poster/notebook prop** (`#FFF9DF`/`#F6E9A8`, `#312119` border, 2–3 simple ink sketches) and have `Owl2D` stand beside it. Screen-space `Overlays.tsx` is strictly for Studio preview subtitles and brief transition flashes/vignettes.
     3. **False Proof → Climax Snap Flip (Visual + Audio):** **False Proof** → smug bright teal/warm-gold beat + crisp CC0 *ding* + `smug`/`happy`; **Climax** → camera `kick` + snap to **dramatic red-orange/dark tone** + punchy CC0 *impact/thud* + blink-hidden snap (`4–6 f`) to `shock`/`deadpan`.
3. **Voice.** Record or generate `voice.wav`, then make its word timings `words.json` (any speech-to-text with word times).
   - Put them in the project folder, e.g. `~/bridge-short/voice/`.
   - Hand-fix the word timings. Everything is timed to words.json.
   - Tighten with `templates/scripts/tighten_voice.py` (raw Gemini take + `whisper_timestamps.json`): it cuts dead air and caps pauses, then retimes `words.json` / `lines.json`. Target the measured reference pacing: ~20 chars/s of speech, ~90 % of the span voiced, longest pause ≤0.25 s (our takes at 1.05x already match its articulation; pace is dead air, never atempo).
   - Empirical Gemini TTS rate after `tighten_voice.py` (1.05x, max punct gap 0.25 s) is 3.15–3.75 w/s (median 3.45 w/s) — 250+ words consistently produces 62–86 s. Keep `ScriptTTS.txt` strictly at **165–180 spoken words (hard cap 185)** and verify via `tighten_voice.py --check-script` BEFORE generating TTS. If tightened audio exceeds 60.0 s, trim `ScriptTTS.txt` and regenerate (never abuse `atempo`). Lock the voice before `story.ts`: recutting it later shifts every word.
4. **Shot plan** in `story.ts`: copy `templates/bridge/` (the final bridge source, same as `src/videos/bridge/` of your Remotion project) to `src/videos/<name>/`, register a new composition next to `BridgeShort` in `src/Root.tsx`, and rename it.
   - `SHOTS`: **1 continuous shot for Shorts** (`SHOTS = [{ id: 1, a: 0, b: TOTAL }]`), light day/golden/night via continuous `todAt(f)`, crowd mode, `tau` story time.
   - `XFADE`: **empty (`{}`)** in Shorts — zero crossfades or scene cuts.
   - `FLASH_AT`: optional impact flash after the hook (never used as a fake cut).
   - `CAMS`: continuous per-shot keys `{f, dur?, s: f => {pos, look, fov, roll}}` — **ZERO `cut: true` in Shorts**.
   - `KICKS`: impact flip-shakes.
   - `DOF`/`dofAt`: lens blur per beat.
   - `FOREGROUND`: near framing props.
   - Every visual reaction lands 0-3 frames before its word.
   - Preview captions: for a Vietnamese review pass, add a `subtitles` input prop and gate it with `getRemotionEnvironment().isRendering`, so Studio shows subtitles and the CLI render does not. Never burn them into the final.
5. **World.**
   - `lights.ts`: LIGHTS plus the LOOK sky/river/cloud palette per light.
   - `shade.ts`: two-tone shading and `untone()`.
   - `build.ts`: town, houses and Kenney CC0 kit props, recoloured, with sight-line culling of anything blocking a camera.
   - `paint.ts`: HD Canvas2D painted textures with seams painted in as dark tints.
   - `world.ts`: sky shader, fog = horizon colour, river, per-frame posing, sun frozen per shot and camera-relative.
6. **Characters (Canonical `BeanCharacter2D` 360° Standard for New Projects).**
   - **Default for ALL new human characters:** reuse **`<BeanCharacter2D />`** from `remotion-app/src/videos/_shared/mascots/BeanCharacter2D.tsx` (`400×780` tall/slim wide-neck pear-bean body, organic `blobPts` head, lanky tapered stick limbs, warm espresso brown ink `BEAN_INK = "#312119"` — NOT 100% black, one-hemisphere calligraphic thick-thin outline `3.0→15.5 px` head / `3.4→13.5 px` torso). Only add/customize `hair`, `hat`, `glasses`, `facialHair`, `mouthProp`, `outfit`, `belt`, and `holster`/props via `preset` or `appearance`.
   - **Animal 360° references:** `Raccoon2D.tsx` and `Owl2D.tsx` in `_shared/mascots/` (sharing `types.ts` and `helpers.ts`: `getMascotMotion`, `evaluateThreeBeatTurn`, `getHeadLeadsTorsoTurn`).
   - **2D-in-3D staging (`_shared/mascots/stage3d.ts` + `<CharacterPlane3D />` — 100% In-World 3D):** (1) Y-axis-only billboard (`computeActorBillboardYaw`) + synced `torsoTurn` (`computeActorRelativeTurn`), never X-pitch; (2) clamp camera pitch inside `-18°` to `+25°` (`clampCameraLookFor2D`); (3) keep `≥ 0.25–0.35 m` depth clearance (`checkActorClearance`), anchor foot pivot at `y = 0`, wrap **100% of 2D actors** (`BeanCharacter2D`, `Raccoon2D`, `Owl2D`) inside `<ThreeCanvas>` with **`<CharacterPlane3D />`** (`_shared/mascots/CharacterPlane3D.tsx`, alias `MascotPlane3D` legacy; `alphaTest: 0.45`, `depthTest: true`, spherical-head + cylindrical-torso `normalMap`, `customDepthMaterial` cutout shadows, `contactShadow` at `y = 0.004`, `noInkLayer={3}`) — **no 2D character or board overlays**; (4) sync `lightAngle` via `computeScreenLightAngle()`; (5) keep close-ups sharp with `textureHeight={1024}` (`SRGBColorSpace`; bump to `1536–2048` for extreme 2K close-ups).
   - **Legacy only:** `remotion-app/src/videos/_shared/toon-character/` (`ToonCharacter3D`) is frozen for existing projects only — do NOT use it in new projects.
   - *(Legacy bridge Canvas2D reference)*: `toon.ts` (600x1000 design canvas), `cast.ts` (billboards on `NOINK`), `cardshade.ts`.
7. **Post** (`Bridge.tsx` + `ink.ts` + `lensblur.ts` + `grade.ts`).
   - Composer order: ink → lens pre → lens main → bloom → NEUTRAL tone map → grade (MSAA 4).
   - Every pixel parameter scales with output height / 1920.
8. **Sound.**
   - Voice-only is the default and the safest for monetised history shorts: one `mix.wav` (48 kHz, exact picture length) normalised to ≈ −14 LUFS.
   - Any music/SFX bed must be licensed and evidenced (YouTube Audio Library "no attribution required" / Pixabay / CC with `cc_music.txt`). Never synthesize a score or foley. Never tile one short music bed across the whole film.
   - Lock the picture's time constants before the mix. A later timing change means re-running the mix (or re-muxing, if the picture length did not move).
9. **Look checks.** Run `node scripts/bridge-stills.mjs out/<name>/x_ 100,400 0.5`.
   - Set `BRIDGE_ENTRY=src/sandboxes/<n>/index.tsx` to render a sandbox copy.
   - Make side-by-sides against reference frames with `python scripts/sbs_sheet.py out.jpg --ours ... --ref ...`.
   - Send them to an Opus max verifier: 1-3 images, a ≤200-word verdict.
   - **Mandatory Pre-Render & Post-Render Audit:** Run all 8 pillars of [`QA_CHECKLIST.md`](QA_CHECKLIST.md) (`Pre-Render QA` using stills + `qa_audio_test.py` before rendering, and `Final Master QA` after rendering) and output the Gap-Fix Scorecard (`P0 / P1 / P2`).
10. **Final render (once, on approval).** Always use `python scripts/render_master.py --comp <CompId> --dest ../projects/<id>-short/<Name>_2K_nosubs.mp4 --audio public/<id>/mix.wav --props src/videos/<id>/props_nosubs.json` (1440x2560, `--video-bitrate=30M --gl=angle --hardware-acceleration=required --concurrency=1` on local GPU, or `--no-hw-accel --gl=swiftshader` on headless/CPU Cloud; never `--crf` with hardware acceleration).
    - Pass `--entry src/entry_<id>.tsx` when the shared `src/index.ts` is being edited by another build (see Gotchas).
    - The script renders raw video to `_tmp/`, muxes `-map 0:v:0 -map 1:a:0` (AAC 192k stereo, `-af apad -shortest`) directly to `--dest`, and auto-deletes the temp raw file. NEVER leave `.mp4` files in `remotion-app/out/` or copy `.mp4` files between `out/` and `projects/<id>-short/`.
    - QA: ffprobe the delivered file (resolution, fps, bitrate, duration), measure loudness (ebur128), extract stills from the master at the hook and at two later beats, and run the frame sweep for black/white/frozen frames.
    - Fix anything it finds, then run a deep Opus audit.
11. **Deliver.** SendUserFile the final mp4, update memory, write notes.

## Final look values (bridge after 4 verifier rounds; all in `templates/bridge/`)
Start every new short from `templates/bridge/` (copy to `src/videos/<name>/`): the look lives in these values, the
story lives in story.ts / build.ts layout / cast.ts roles. Opus max scores at the end: colour day 7, golden 5-6,
lighting 5-6, ink 6, textures 5-6, characters 7, depth 6-7, composition 6-7 (from 5/3/4/5/4/7/4/6 at the start).
- **Light presets** (`lights.ts`, sun camera-relative and frozen per shot):
  - day: az 75 / el 48, lit [1.58,1.5,1.33], shade [.30,.29,.36], lift [.05,.06,.11] (cool tint ONLY in shade), sky
    top #3e7fd2 → horizon #b8d0ec, fog = horizon, 25→300 m, uSat 1.08, ~15 % blue haze past 60 m.
  - golden: az 6 / el 7 (backlit low sun), key toward #FFB36B ×1.5, violet-blue shade (facade ≈ #444380), sky
    #ffc47c → #8a6f8a, peach fog only past 50 m, sun disc #ffcf9e + bloom, contact blobs + real card shadows.
- **Albedos** (`paint.ts`/`build.ts`): muted brick / cream / ochre / terracotta houses with plinth, cornice, sills,
  hoods, door step, chimney + pot, heights 7 / 8.4 / 9.8 m; warm grey/beige stone (saturation −35 % from "storybook");
  ochre wood deck C* ~51-58 with near-black seams; iron dark and desaturated. Never lemon, never lavender lit faces.
- **Ink** (`ink.ts`): #030303, 5.1 px near (6 m) → 3.3 px far (90 m) at 1080x1920, creases ×0.8 from 35°, depth
  jumps from 1 %, fog tint 0.3 only far; character cards on layer `NOINK` (they carry their own plum ink).
- **Lens** (`lensblur.ts` + `dofAt` in story.ts): cInf px at 1080: hook/river CU 15-16, close-ups 12-14, MS 10-12,
  park 7, golden sway 5, wides/aerials 0. Focus on the eyes of the front row.
- **Post** (`Bridge.tsx`): ink → lens pre → lens main → bloom (thr 1.0, int .5, 6 levels, radius .6) → NEUTRAL tone
  map → grade; MSAA 4. Film grain exists but is OFF (reference measures no grain; it quadruples the file size).
- **Characters** (`toon.ts`/`cast.ts`/`cardshade.ts`): cute round heads (generous white forehead clearance below `cap` cut `0.23 * HH` + clipped rounded temple hair puffs, `ey = cy + 4.5u`, eyes `14.8u` apart, `11u` 3D `facing` slide), plum ink `#241726`, uniform `2.6u` round-capped brows, clean `2.0–2.3u` eye outlines, subtle smile blush & gradient teardrop sweat, pink tongue in `o`/`O` mouths, compact rounded `teeth`, sky-gradient rounded sunglasses (`o.sunglasses`); adults 3.5 head-heights; walk bob 5 %, lean 1-7°, planted 0.8 m stride; blinks 0.5-2.3 s; tight contact shadow ~.5 under the feet + sun-direction tail by day; golden rim inner only (never an offset outer copy).
- **Camera** (`story.ts`): cuts on big jumps, smootherstep glides 18-40 f, every hold creeps (no static hold ≥4 f),
  flip kicks decaying over 7 f on impacts, 4-4.6° rolls, foreground props (`FOREGROUND`) in ~1/3 of shots.

## Look targets (measured from the reference; see references/reports/)
- **Ink:**
  - World lines: about 3 px at 1080 wide, near-black #0b0a0c, nearly constant with distance. Silhouettes, depth jumps and normal creases only. No line on wall/floor joins or the horizon. Character cards are never outlined by the world ink.
  - Character ink: dark plum #201628-#2f1d28, thicker on the bottom/shadow side.
- **Colour:**
  - Day median luma ~.57. Non-ink p5 ~.23 (no crushed blacks). Lit chroma C* p90 ~55. Day sky top ~#5e93d9, horizon 1.28x brighter.
  - Golden: peach horizon #ffd08a, violet-blue shadows (never brown), backlit sun.
- **Depth:**
  - DOF on about 1/3 of screen time (CU, MS, inserts), cInf 10-16 px at 1080, focus on the eyes. Establishing and wide shots stay sharp.
  - Fog = horizon colour, 25→420 m day, 20→360 m golden.
  - Bloom only on HDR emissives: threshold 1.0.
- **Camera:**
  - **ZERO hard cuts (`cut: true` forbidden in Shorts).** Every transition is a continuous camera glide: snappy `12–26 f` smootherstep/speed-ramp glides, whip-pans, foreground wipes, or natural pass-throughs (open doorways, windows, roads) through a single endless 3D world.
  - Every hold pushes in 0.15-0.35 %/f, with 0.6 %/f on punch words.
  - Rolls of 4-5°.
  - No hand-held float. Impact shakes flip sign every frame and decay over 7 f.
- **Characters:**
  - About 3.5 head-heights tall, legs 1.4 HH.
  - Stick limbs about 0.055 of head width, ink-dot hands.
  - Cute round head (`headBlob`: `b ≈ 1.0 * a`, `nTop ≈ 2.0`, `nBot ≈ 2.04`) with clear white forehead above the brows (`cap` cut `0.23 * HH`, `ey = cy + 4.5u`) and rounded clipped temple hair.
  - Open round eyes (`wide`, `deadpan`, cute high-lid `angry`, `shock`), uniform thin brows (`2.6u`), subtle smile blush (`rgba(244,152,170,0.30)`), gradient teardrop sweat, pink tongue in `o`/`O` mouths, and bright white faces (`#f8f9fc`) with soft spherical lavender shading (`card12`: `uGain = 0.985`, `sphereDark`, `headSpec`, `headRim`).
  - Walk bob 3-7 %, lean 1-7°, planted feet.
  - Blinks every 0.5-2.3 s, lasting 4 f.

## Look-match loop (how the bridge look was reached; reuse for any "make it look like X" pass)
1. **Measure the reference first.** One analysis agent per topic (motion, depth, textures, characters, lighting, outlines, grade), each writing numbers, not adjectives, to `references/reports/<topic>.md`. Shared brief: `compare/CONTEXT.md`. Reports are the source of truth for every agent after.
2. **Sandboxes, one owner per file.** Copy the project folder to `src/videos/<name>_{cam,world,mat,char,post}` with entries `src/sandboxes/<n>/index.tsx` (same `index.tsx` as main, only the import path changed). Ownership used for the bridge:
   - cam: story.ts (camera keys, cuts, kicks, DOF table, foreground props)
   - world: world.ts, lights.ts, shade.ts, grade.ts (sun, sky, fog, river, colour, grade)
   - mat: paint.ts, build.ts (painted textures, buildings, props)
   - char: toon.ts, cast.ts, cardshade.ts (character drawing, posing, card lighting, fx cards)
   - post: ink.ts, Bridge.tsx, lensblur.ts (outline pass, composer, lens blur, bloom)
   Agents only edit their own files in their own sandbox and render stills with `BRIDGE_ENTRY=src/sandboxes/<n>/index.tsx node scripts/bridge-stills.mjs out/<name>/<n>/x_ <frames> 0.5`.
3. **Merge** with `python scripts/bridge_merge.py [cam,world,mat,char,post]` (backs main up to `backup/bridge_<time>/`, copies owned files only). Then `npx tsc --noEmit` (filter to the project folder), then **re-sync every sandbox from main** (`cp -f src/videos/<name>/* src/videos/<name>_<n>/`) before the next round.
4. **Verify** with a fresh Opus max agent: side-by-side sheets (`python scripts/sbs_sheet.py out.jpg --ours a b --ref r1 r2`), score each area out of 10 (colour day / golden, lighting, ink, textures, characters, depth, composition) plus a numbered fix list with frame numbers. Map each fix to the file owner and resume that owner's agent with SendMessage (keeps its context). Bridge scores: round 1 5/3/4/5/4/7/4/6 → round 2 5/4/5/6/4/7/6/6 → round 3 see notes.
5. Contracts between owners live in exported constants (e.g. `NOINK` layer from ink.ts, `dofAt`/`FOREGROUND` from story.ts, `LIGHTS`/`LOOK` from lights.ts). Changing a contract means telling every owner that reads it.

## Gotchas
- Kenney nature-kit materials are teal: recolour them by material name in build.ts.
- Cameras end up inside houses: the sight-line culler in build.ts/world.ts removes anything blocking any camera ray.
- Ink in the same merged effect pass as DOF gets overwritten. Ink must be its own pass before the blur.
- Pixel-sized post parameters must scale with resolution: stills are at 0.5, the final at 1.333. R3F clamps dpr to ≥ 1, so `--scale 0.5` stills still render a 1080x1920 buffer.
- **Disk:** every Remotion bundle copies `public/` (~1.3 GB) into `the temp folder\remotion-webpack-bundle-*` and never deletes it. 60+ GB filled the system drive during the bridge passes and a render died with ENOSPC. Always render with `export TEMP='<big drive>/remotion-tmp' TMP='<big drive>/remotion-tmp'` (bridge-stills.mjs sets it itself) and ask the user before deleting old bundle folders in the shared the temp folder (auto mode blocks the sweep). <big drive>/remotion-tmp fills too (~500 folders / 110 GB after the 4 bridge rounds): when a project is finished and nothing is rendering, delete its `remotion-webpack-bundle-*` and `puppeteer_dev_chrome_profile-*` folders there.
- In JS strings write `"<big drive>/remotion-tmp"`, never `"<big drive>\remotion-tmp"` (`\r` becomes a carriage return).
- Remotion writes a silent audio track: mux with `-map 0:v:0 -map 1:a:0`.
- Preview captions: `getRemotionEnvironment().isRendering` is false in Studio and true in a CLI render. Use `subtitles ?? !isRendering` so the localhost preview is subtitled and the final export stays clean; an explicit `--props='{"subtitles":true}'` can force them for a review still.
- Sub-agents can't write report files in this harness: ask them for a ≤150-word final message and save it yourself to `out/<name>/<n>/REPORT.md`.
- Scratch `.ts` files inside `out/` break `tsc`: name them `.txt`.
- 2K renders run ~4 fps (≈10 min for 67 s). Stills at 0.5 take 3-8 s each after a ~40 s bundle.
- **Parallel builds break `src/index.ts`.** Another session's half-written short (an import that does not resolve yet) takes the whole bundle down for everyone. Do not touch their files: create `src/entry_<id>.tsx` registering only your composition, render through it, and let the stills script take an entry env override.
- Audio mux: `-af apad` before `-shortest`. Without it a 75.145 s mix truncated a 75.5 s picture and silently dropped the last 11 frames.
- Audio workflow & QA (`AUDIO_WORKFLOW_TEMPLATE.md` + `QA_Audio_my_test.md`): keep all raw/trimmed stems in `cartoon-shorts/<id>-short/audio_assets/` and the cue manifest / mix script (`mix_from_assets.py`) in `cartoon-shorts/<id>-short/audio/` (never in `_tmp/` and never inside `public/`), export only `mix.wav` + `voice.wav` to `public/<id>/`, and run all 7 deterministic checks in Mode Remotion before final `.mp4` render.
- WebGL context exhaustion on crossfades: inside `<Id>.tsx` `PostChain` / `Inner`, dispose `EffectComposer` and call `(gl as THREE.WebGLRenderer).forceContextLoss()` in the unmount cleanup so stacked crossfade canvases never exhaust browser WebGL contexts.
- **WebGL & Studio performance (keep Remotion Studio smooth & 2K renders fast without sacrificing look):**
  - **Batch static geometry (`Batch` + `mergeGeometries`):** Merge static world/prop meshes by material in `build.ts` with `mesh.matrixAutoUpdate = false` instead of spawning 100+ separate `THREE.Mesh` objects (`InkPass` renders the world a second time, doubling draw calls). Set `castShadow = false` and `receiveShadow = false` on dense thin geometry (cages, fences, grilles).
  - **Shadow map `2048×2048` default:** Use `sun.shadow.mapSize.set(2048, 2048)` by default (4× fewer shadow-pass pixels than `4096×4096`); only raise to `4096` if close-up shadows show aliasing after tightening the `shadow.camera` frustum.
  - **Minimize `PointLight`s (`0–2` max):** Rely on the single shadow-casting `DirectionalLight` + `HemisphereLight` (+ optional non-shadow `SpotLight`). Avoid placing many `PointLight`s across the set, as each multiplies per-pixel fragment shader cost.
  - **Discrete texture cache keys (`Pool` / `TexCache`):** Never put continuous frame numbers `f` or unquantized floats in `CanvasTexture` cache keys; quantize poses/expressions/blinks to discrete states so Canvas2D redraws and GPU texture uploads do not run every frame. Keep `cardShade()` + `receiveShadow = true` on character cards and `fxBlob` contact shadows under feet.
- Coplanar Z-fighting & shadow acne on flat floors/mats: never place two horizontal boxes/planes (e.g. ring apron lip and canvas mat, or floor and puddle) at the same `y` — separate by at least `0.015–0.02 m`, set `castShadow = false` on flat floor/mat meshes, and keep `shadow.bias = -0.0015` / `shadow.normalBias = 0.045` so creeping cameras do not trigger diagonal black texel-swimming on mats.
- Text inserts: keep the lens blur at `cInf <= 10` when type has to be read; the usual hook CU values (15-16) soften the edges of a page and cost legibility.
- One `--crf` render is not the deliverable, whatever it looks like: the spec is the 2K bitrate command plus a separate AAC mux, and it must be verified with ffprobe (a `--crf 16` master slipped through once and had to be re-rendered).
- Film grain at 2.5 % made the 2K file 910 MB instead of ~250 MB and will turn to mush on YouTube; the reference has none. Keep it off.

## Readability traps the verifier caught (check every new prop/shot for these)
- **A swing drawn as one rope that disappears behind the kid reads as a HANGING.** Always two ropes to a wide plank
  with the kid between them (`swingKid` in toon.ts), and a frame whose legs clear the arc (A-frame at each end).
- Props or flotsam closer than ~2 m to a lens become huge cut-off blobs at the frame edge. When a camera moves, re-check
  every prop near its new position (the river cameras moved into the floating hats).
- A foreground bush cut by the frame edge reads as a "green ball"; a foreground prop must be recognisable or gone.
- Flags: red + yellow star/diamond reads as Vietnam's. Use a period-correct flag (St George's cross for England 1831).
- Painted signs lit by a side sun go grey-blue and unreadable: give the sign face an unlit material.
- Golden rim light done as an offset outer copy turns every hat into a picture frame: inner rim only, head/torso only.
- Balcony/railing rails at chest height through characters: put the lens ~2.5 m up so rails cross legs, not torsos.
- Flat holds read as freezes in QA (frozen span ≥12 f): every hold needs a creeping push-in.
- Moving vehicles/props clipping through rings or actors: route vehicles to turn wide outside static stage footprints (e.g. `|x| > 3.6` before `z > -4.5` for a 6m ring) and sync any driver/passenger card position to the exact same path function.
- Static cameras losing moving subjects or cropping 9:16 two-shots: when a vehicle/character travels across the set, `pos` and `look` must pan/track the full travel span (`lerp3`), and two-shots in 9:16 require `fov 44–48` with enough pullback (`z ~ 9–12 m`) so neither side is clipped.
- **Active Hero Focus & Framing (No Dead Space):** Never leave the camera parked on empty floor/scenery while the active hero shifts to a corner. Whenever the story beat changes (e.g. a vehicle stops and the driver steps out), `pos` and `look` must actively push in and re-center on the acting hero (`~35–55%` frame height in the center/thirds) rather than holding a wide static angle.
- Duplicate 2D/3D labels in diagram/X-ray shots: render diagram labels either as 3D unlit plates in `build.ts` OR as 2D `fx` cards in `cast.ts`, never both.
- **Endless 3D Horizon & Connected Floorplan (No Floating Dioramas / No Void):** Build an expansive repeating ground plane (`≥ 220–400 m` with `RepeatWrapping`) ringed `360°` by distant hills/trees/city silhouettes blending smoothly into horizon-matched fog (`fog = horizonColor`) and a full sky dome — the camera must **never** show a floor edge or blank void from any angle. Place all story zones contiguously on one connected map (`4–14 m` apart via roads, corridors, open doors, bridges, or tree lines), with indoor rooms opening onto the real 3D exterior via doorways/windows so the camera glides seamlessly outdoors → indoors → outdoors with **0 cuts**.
- **Pre-Subagent Floorplan & Collision Lock:** When writing the Plan before delegating to parallel subagents (`world.ts`, `cast.ts`, `story.ts`), explicitly check every actor's standing/walking coordinates against wall, counter, table, cart, and podium bounding boxes (and camera sight-lines) so no character clips through props or walls from the start.
- **3D Billboard Z-Buffer Separation (`Δz ≥ 0.20 m`):** Whenever two `lookAt(cam)` character billboards overlap horizontally (grapples, collisions, close two-shots), separate their `z` coordinates by at least `0.20–0.25 m`; smaller gaps (`~0.06 m`) cause the planes' relative yaw to intersect and slice vertically through a character's head or body.
- **2D Character Canvas Bounds (`600×1000`):** Keep Canvas2D `tilt ≤ 26°` and extended arm/glove targets inside `x ∈ [30, 570]`; combine moderate `tilt` with 3D billboard `roll` for deep leans so heads and gloves are never clipped by the canvas edge.
- **Peak-Action QA Stills & Hero GLBs:** Replace prominent signature/training props (punching bags, dummies, dumbbells, stools, cameras) with lightweight CC0/CC-BY `.glb` models (`< 2 MB`, logged in `cc_batbuoc.txt`) rather than bare primitive cylinders/spheres, and capture QA stills at every peak beat (Frame 0, Wide Two-Shot, Moving Subject Track, Collision/Grapple, and Lying-Down/Consequence) — not just 2–3 arbitrary frames.

## Upgraded Template Capabilities (Phases 1–3 in `templates/bridge/`)
All new shorts scaffolded from `templates/bridge/` include these opt-in upgrades (backward-compatible with existing `bridge` calls):
- **Expression Blending & Blink-Hide (`toon.ts`):** pass `ExprBlend` (`{ from, to, t }`) instead of a static `Expr` to `bodyFront`, `bodySide`, or `swingKid`, and use `exprKey(expr)` in `Pool` cache keys. Brows lead (`0..0.55`), mouth follows (`0.3..0.9`), eye-shape switches hide inside an automatic blink at `t = 0.48`, and the head adds a subtle bounce.
- **Night Preset & Continuous Time-of-Day (`lights.ts`, `world.ts`):** `LIGHTS.night` / `LOOK.night` (and night cloud maps) are built in; `lightAt(tod)` and `lookAt(tod)` interpolate `0` (`day`) → `1` (`golden`) → `2` (`night`). Add an optional `tod: (t) => number` callback on a `ShotDef` to transition lighting continuously mid-shot.
- **Continuous Head & Body Turn (`toon.ts`):** pass continuous `yaw` (torso) and `headYaw` (head/face/cap/sunglasses) in `[-1, 1]` to `FrontOpts` so buttons, collars, stripes, face cluster (`fx`, `mx`, `ex`), cap panels/brim, and sunglasses smoothly slide and foreshorten around a 3D sphere/cylinder (quantize `yaw`/`headYaw`, e.g. `q(v, 24)`, in `Pool` cache keys).
- **3D Skeleton + 2D Projection (`rig3d.ts`, `toon.ts`, `cast.ts`):** use `solveIK3D` / `buildPose3D` to build grounded 3D poses (standing, walking, sitting, kneeling, or world-space `handL`/`handR`/`footL`/`footR` targets) and `drawHeroRig(actor, pool, cam, outfit, okey, pose, opts)` in `cast.ts` to project and draw hero characters directly over 3D joints (`bodyRig`), while keeping `Pool` billboards for crowds.
- **Reactive 3D Props & Impact FX (`reactive.ts`, `toon.ts`, `cast.ts`):** `createReactiveRail()` (`bendAt(hitZ, amount)`), `createArticulatedCar()` (`openLeft`/`openRight`, `spinWheels`, `steer`, `dent`), and `createSurfaceGroove()` (`setProgress`) provide `twoTone()`-matched interactive props; `sparksFx()` and `dustFx()` (backed by `fxSparks`/`fxDust`) render 2D impact bursts.
- **Soft Spherical Head & 3D Capsule Body Shading (`cardshade.ts`, `toon.ts`):** `card13` computes 3D normals on both the head sphere (`nHead`) and capsule torso (`nBody`) with soft falloff (`sphereDark` / `bodyDark`), cool-lavender `headTint`, localized `headSpec`, dark-side ambient rims (`headRim` & `bodyRim`, `uGain = 0.985`), and soft lavender cast-shadow tinting (`castK = mix(uSideTint * uCharShade, vec3(1.0), sunVis)`), while clothing keeps its daytime soft sheen (`daySheen`/`dayEdge`) and waist fabric fold lines.
- **Inter-Character Soft Shadows, Practical Color Bounce & Atmospheric Depth (`lights.ts`, `grade.ts`, `dressing.ts`):** Enable `LIGHTS.day.actorShadow = true` (`sun.shadow.radius = 4.5`) so characters cast soft-penumbra head-torso-leg silhouettes onto the floor and onto characters behind them; pair cool-lavender shadow bounce (`LOOK.day.bounce: [0.03, 0.03, 0.06]`, light `GRADE_DAY2` vignette `[0.08, 0.48]`) with warm/colored practical bounce rims (`CHAR.uBounceCol` / `CHAR.uBounceDir` / `LightPreset.bounceCol` from glowing doorways, signs, or windows) plus `makeLightShaft()` + `makeDustMotes()` in close-up/medium beats.
- **Unified 1-Canvas Endless World & Zero Hard Cuts (True One-Take):** Every Short uses a **single-canvas (`SHOTS = [{ id: 1, a: 0, b: TOTAL }]`, `XFADE = {}`, `1 <ThreeCanvas>`)** architecture where all story zones sit in one endless, connected 3D world. **ZERO hard cuts (`cut: true` is forbidden in Shorts).** Move continuously between zones via connected roads, open doorways, windows, archways, whip-pans, or foreground wipes using snappy `12–26 f` glides (never lazy empty-void drifts and never clipping through solid walls or actors). Drive lighting continuously with `todAt(f)` → `lightAt(tod)` / `lookAt(tod)` and drive `cast.ts` / `world.ts` / `dofAt(f)` directly from frame `f` ranges instead of `shotId`.

## Soft Organic Character & Dappled Shadow Guidelines
When designing bespoke or hero characters that need soft, illustrative proportions and realistic environmental shadows (tree canopies, roofs, awnings):
1. **Tailored Capsule Torso (`capsulePts` in `toon.ts`):** Prefer `capsulePts(cx, cy, tw, th, 0.56, 0.68)` over a plain ellipse for vests/coats/shirts so sides stay straighter and tailored rather than bulging like an oval melon; curve vertical plaid/pinstripe lines gently (`0.9 + 0.12 * Math.sin(s * Math.PI)`) inside `p.clip()`.
2. **Smooth Curves Over Hard Polygons:** Use `sampleClosed()` + trigonometric/power domes for multi-panel caps/brims (keep brim high enough that eyebrows and spiky side-hair tufts remain visible), `bezierCurveTo()` for handlebar moustaches, and `quadraticCurveTo()` + rounded hand dots for arms cradling 3D props.
3. **3D Held Props Material Separation:** For dark, glossy, or metallic 3D props (e.g. bombs, helmets, glass), use smooth `MeshPhongMaterial` without `twoTone()` so toon quantization does not paint flat grey-blue bands across dark spheres; add fine detail meshes (equatorial torus seams, brass collars, `TubeGeometry` fuses).
4. **Dappled Foliage / Roof Shadow Alignment:** Place alpha-mapped `PlaneGeometry` canopies (with matching `MeshDepthMaterial` `customDepthMaterial` and `alphaTest: 0.5`) along the sun-to-head ray (`sunPos → headPos`) tilted perpendicular to the sun vector, and use `shadow-radius >= 4.0` on the directional light so shadows fall organically across the face, hat, clothing, props, and ground instead of stretching into straight stripes.
5. **Cohesive Background & Horizon Depth:** Pair a `twoTone()` shadow-receiving ground with a dense horizon grass strip (`~600–750` thin `coneGeometry` blades, `radius ~ 0.015` at `z = -2.6..-5.4`, rather than sparse chunky cones), soft low-opacity background clouds (`MeshBasicMaterial` `opacity ~ 0.65` at `z ~ -5.5..-6.0`) that do not compete with character ink, and simple `twoTone()` midground props (benches, fences at `z ~ -1.1`) with `castShadow` + `receiveShadow` so overhead dappled shadows unify the character, prop, and ground.
6. **Drifting Cloud Shadows:** For outdoor wide/field shots, place high overhead alpha-mapped cloud shadow planes (`castShadow`, `MeshDepthMaterial` with matching `alphaTest`, positioned outside camera frustum) that drift slowly in `x/z` over time so soft cloud shadows glide across the fields and ground.
7. **Surface Micro-Textures & Vehicle Interior Details:** Paint subtle tactile details into `paint.ts` and `build.ts` rather than flat surfaces: cracks and small pebbles on asphalt/roads, stitching lines on car seats, dirt streaks and corner bolts on road signs, and pedals + thick inner door panels inside articulated vehicle cabs.
8. **Head-Synced Hats & Hair Highlights:** Redraw hats and hair every frame to match the head's exact tilt/rotation (`p.rot`) rather than leaving them static, and give hats/hair their own light-facing highlight stroke or crescent.
9. **Clean White Faces at Night:** Keep `LIGHTS.night.charTint` and `uCharShade` calibrated so white-skinned character faces stay crisp and clean in night scenes (never muddy grey), while headlights illuminate the road ahead and surroundings remain dark.
10. **Creative Camera Angle Vocabulary:** Beyond standard establishing/medium shots, actively use: low road-level angles next to tires/grooves, framing *through* a car's open/side window, driver POV over the steering wheel, and smooth voice-synced zoom-ins onto mentioned props (spilling coffee, spinning saw, gauges) that ease back out.

## Procedural Micro-Texture Recipes (Canvas2D + Three.js)
When generating textures in `paint.ts` or `build.ts` for close-up / hero props, avoid flat solid fills by layering these deterministic procedural details:
- **Sign & Metal Weathering:** Layer vertical rain-drip grime streaks (`rgba(40,30,15,0.12)` drawn downward from top edge and corner bolts), random speckled dust/mud dots, slight edge darkening, and 3D hex/cylinder corner bolts.
- **Perforated Leather & Hammered Metal:** For car seats, pair a warm saddle-brown `MeshStandardMaterial` (`roughness ~ 0.62`) with an evenly spaced perforation dot grid and parallel double-row dashed cream stitching (`setLineDash([6, 5])`). For metal props (thermos, tools, cans), paint mottled radial blotches (`hammered metal`) with `metalness ~ 0.4–0.7`.
- **Weathered Asphalt & Painted Stripes:** Mix fine pebble speckles and branching cracks into asphalt, AND break up painted white/yellow road stripes with tiny worn asphalt speckles so lane lines never look like sterile digital tape; give carved road grooves real 3D depth with interior shadow walls.
- **Horizon Fields & Night Driving:** Layer green roadside grass + golden outer fields fading into horizon-matched fog, wooden utility poles with sagging catenary wires, drifting alpha-mapped cloud shadows, bright red unlit taillights, and headlight cones illuminating roadside grass + trailing dust puffs.

## Mandatory v1 Visual Quality Gate (~80% Reference Fidelity on First Pass)
Every new `cartoon-shorts/` project MUST clear these 12 gates in **v1** (not deferred to a later polish round), tuned for **GTX 1050 (3GB VRAM)**:
1. **Shared PBR & Set-Dressing Kit (`src/videos/_shared/pbr.ts` & `dressing.ts`):**
   - Import `pbrWood`, `pbrPlaster`, `pbrCarpet`, `pbrFabric`, `pbrConcrete`, `pbrMetal`, `pbrTurf` instead of flat untextured solid-color fills on floors, walls, tables, rugs, or props.
   - Enable `attachRoomEnv(gl, scene)` on indoor/diorama scenes so PBR wood, metal, and wallpaper catch realistic environment reflections (dispose on unmount).
   - Ground furniture, benches, and hero props with `makeContactShadow()`, and use `makeSheerCurtain`, `makeLightShaft`, `makeDustMotes`, `makePanelDoor`, `makeBraidedRug`, and `makeCloudShadow` where the scene calls for them (paired with `LIGHTS.day.actorShadow = true`, cool-lavender shadow bounce in `lights.ts` / `grade.ts`, and warm/colored `CHAR.uBounceCol` rim near practical portals/lights).
   - For indoor walls, always compose 3 architectural tiers (`wood wainscoting` + PBR main wall `map + bumpMap + roughnessMap` + `crown molding`) lit by `1–2` warm `PointLight`s; optionally mount `2–6` lightweight `.glb` hero props (`< 2 MB/file`, CC0/CC-BY logged in `cc_batbuoc.txt`).
2. **Mandatory 3-Layer Depth:** Every shot must compose Foreground framing (`FOREGROUND` / props near lens) + Midground hero & lived-in set-dressing + Background depth (window exterior, horizon fields, or stadium bowl fading into fog + DOF).
3. **Build & Verify Hero Frame 0 First:** Get Frame 0 + 1 main beat up to ~80% reference fidelity (bright white round faces with `card13` 3D spherical head + capsule torso shading, inter-character soft-penumbra cast shadows, practical warm-vs-cool bounce rim, clear forehead spacing below raised caps, uniform thin brows & open expressive eyes, organic curved limbs, tailored outfits, PBR surfaces) and still-verify it before scaling out remaining beats.
4. **Mandatory Reference Self-Audit Before v1 Handoff:** When inspecting v1 QA stills, read 1–2 frames from `references/frames/` side-by-side and run at least 1 self-audit polish pass before presenting v1 to the user.
5. **GTX 1050 3GB VRAM Budget:** Keep procedural PBR maps at `512×512`, `sun.shadow.mapSize` at `2048×2048` (`shadow.radius = 4.5`), merge static meshes with `Batch`, and limit `PointLight`s to `0–2`.
6. **Directorial Camera Priority (Story & Framing > Metrics) & Line-by-Line Shot Plan:**
   - **9:16 Framing Math:** Always verify horizontal clearance on Wide/Two-Shots (`halfW = d * tan(fov/2) * 0.5625`) so ALL active characters fit with ≥10% margin (zero edge-cropping).
   - **Decisive Voice-Synced Cuts & Snaps:** Cut decisively (`cut: true`) or snap-zoom (`8–14 f`) straight onto the named character or dramatic action, locking tracking shots to the actor's exact trajectory formula from `cast.ts`.
   - **Zero Filler Drifts:** Never invent aimless sideways/vertical keyframes just to hit a move-count quota; hold a beat with a subtle `pushK` (`0.0014–0.0024`) to prevent static-freeze QA flags while keeping the subject centered.
   - **Shot Plan & Creative Angles:** Present a concise **Line-by-Line Shot Plan** (voice line → Wide / Cut-In / Action Snap) before coding `story.ts`, and include `≥ 2–3` creative angles per short (mat/ground-level `y = 0.25–0.4m`, overhead bird's-eye, frame-within-a-frame, or character POV).
7. **Frame-0 Music & `1 Action = 1 SFX`:** Start the music bed on **Frame 0 (`0.00 s`)** at a driving, clearly audible level (never buried too quiet), and pair every visible on-screen action (impact, sign pop, switch, radio pulse, whip-pan) with a transient-trimmed SFX (`-14 LUFS`, `-1.5 dBTP`).
8. **Voice-Synced Mouths, Living Neck/Eye Motion & Blink-Hidden Expression Transitions:** Drive mouth open/close state from the active `[w.s, w.e]` speech intervals in `voice/words.json` rather than a fixed `Math.sin(t)` timer whenever an on-screen character speaks directly. Keep ALL standing/speaking characters alive with automatic subtle neck tilt (`headTilt` via `neckTiltAt`), neck micro-turn (`headYaw` via `neckYawAt`), and saccadic eye-gaze darts (`look` via `eyeLookAt`, quantized for `Pool`) so nobody looks stiff or frozen. Never hard-snap expressions in 1 frame: transition over `4–6` frames (eyebrows lead, mouth follows, and eye-shape switches happen inside a `blink` + subtle head bounce).
9. **Quantitative Self-Scorecard Before v1 Handoff:** Before reporting v1 complete, measure and report: duration `≤ 60.0 s` hard cap (target `48–58 s`), speaking rate (`~190–225 wpm` / `3.15–3.75 w/s`, max pause `≤ 0.26 s`), decisive voice-synced cuts/snaps (zero aimless drifts, zero cropped two-shots, verified on peak-action stills), PBR + 3-layer depth status, audio cues (`Frame-0 music`, `1 action = 1 SFX`), and confirmation of the reference side-by-side polish pass.
10. **Balanced 9:16 Shot-Scale Mix (`20 / 40 / 40`):** Never shoot every beat full-body head-to-toe; balance each short across `~15–20%` Wide/Establishing (3D world showcase & spatial glides), `~35–45%` Medium/Two-Shot (characters with props at `~30–40%` frame height), and `~35–45%` Medium Close-Up/Close-Up (chest-up or face filling `45–60%` vertical frame height on hooks, reactions, punchlines, and codas).
11. **Reactive 3D World & Micro-FX:** Whenever the narration describes a physical action or impact, the 3D prop/world must visibly react (grooves/sparks/dust, bent rails, spilled liquids, flying papers, radio pulses, dents) rather than remaining static.
12. **Expressive Poses & Prop Interaction (`toon.ts`):** Go beyond static standing when the story calls for it — support bent-knee sitting, kneeling, or crouching with planted non-sliding feet and hands reaching/gripping actual 3D props (steering wheels, laptops, tools, binders).
