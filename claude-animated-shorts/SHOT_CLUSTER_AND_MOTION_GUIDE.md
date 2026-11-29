# Shot Clusters, Motion Smoothness and Colour Contract

Supplemental working guide for the cartoon 3D shorts. It does **not** replace
[`SKILL.md`](SKILL.md) or [`../../CLAUDE.md`](../../CLAUDE.md); if they conflict, they win.
Written 2026-11-19 after comparing `AlabamaPilot` against the longer compositions.

Use this guide when starting a new short, when a short "looks jerky", or when Studio colours
do not match the exported master.

---

## 1. What AlabamaPilot actually proves

`AlabamaPilot` is not better because it is short. It is better because it is a **small,
measured, gated scope**:

| Factor | AlabamaPilot | Long shorts |
| --- | --- | --- |
| Length | 228 f / 7.6 s | 1,900-2,300 f / 64-77 s |
| Shots | 3 | 14-26 |
| Light presets | 1 (day) | 2-5 (day/night/dawn/dusk/space/cabin) |
| Crossfades | 0 (`XFADE = {}`) | 3-17 |
| Camera moves | 30-60 f glides, slow exponential dolly | Mixed, several fast punch-ins |
| Audio / subtitles | none | full mix + subtitle layer |
| Review target | look-match against measured reference | built from scratch, QA at the end |

The pilot's camera law is the one everything else should copy:

- `glide()` quintic smootherstep: zero velocity **and** acceleration at both ends.
- `pushK()` exponential push that keeps slowing; no linear drift.
- Holds still creep; a shot never freezes on its last key.
- Rolls of 2-5 degrees; impact shakes flip sign every frame and decay over 7 f.

References: `remotion-app/src/videos/alabama/story.ts` (`glide` ~L58, `CAMS` ~L100),
`remotion-app/src/videos/alabama/Alabama.tsx` (post chain and MSAA 4).

---

## 2. Why long shorts drift

Quality is lost through **degrees of freedom per review pass**, not through duration:

1. **Camera engines diverge.** `kfc`, `superbowl`, `truce`, `hailmelon` use the Alabama
   engine. `apollo8` still uses a 2-key + 10% linear drift; `candy` uses smoothstep (C1,
   acceleration jumps at both ends). Copying halves of the engine produces a different feel.
2. **Crossfades double the per-frame cost.** Each crossfade layer is a full `ThreeCanvas`
   with `RenderPass + InkPass + 2 lens passes + bloom/tone/grade`. In Remotion Studio this
   drops real-time playback to a few fps, which reads as "giật" even though the rendered
   file has no missing frames.
3. **30 fps with no motion blur.** Any camera move above the speed budget strobes. The
   pilot stays slow enough; action shots do not.
4. **Grade presets drift.** The pilot uses day `sat [1.0, 1.05, 1.0]`. Newer shorts use
   `[1.02, 1.15, 1.18-1.20]` plus extra presets, so the palette is intentionally punchier.
5. **Wrong export colour tags.** Remotion 4.0.541 defaults to `color-space=default`
   (= BT.601, no conversion). Masters come out `yuvj420p / pc / bt470bg / unknown`, which
   players and YouTube may interpret differently from Studio's sRGB preview.

---

## 3. Non-negotiable targets

### Motion

- Composition fps stays **30**. Do not change fps mid-project; frame numbers are the timeline.
- Peak screen speed: **≤ 25 px/frame at 720p** (SKILL look target). If a move exceeds it,
  lengthen the move or cut instead of whipping.
- Camera: quintic `glide`, `pushK`, hard cuts on reframes, holds creep 0.15-0.35 %/f,
  punch words up to 0.6 %/f, rolls 2-5 degrees.
- Crossfade budget: **at most 1 per 8-10 s**, and never when both sides are heavy 3D scenes.
  Prefer a hard cut with matched screen direction.
- Every shot ends while still moving. A static hold of 4+ frames is a bug.

### Colour

- Pick **one palette family per project** and write it down before building shots:
  - "pilot palette": day `sat [1.0, 1.05, 1.0]`, vignette 0.12.
  - "new punchy palette": day `sat [1.02, 1.15, 1.18-1.20]`, stronger S-curve.
- Do not mix palettes between clusters. Night/dawn/dusk presets are variants of the chosen
  family, not a second look.
- Every master render uses the colour contract in section 6.

---

## 4. Cluster workflow

A cluster is **4-8 shots / 10-20 s** (roughly 300-600 f), aligned to one narrative beat.
Proven sizes: `AlabamaPilot` = 228 f / 3 shots, NORAD Cluster 1 = 342 f / 11.4 s,
NORAD Cluster 2 = 562 f / 18.7 s.

Do not split below a beat. Arbitrary 2-second chunks break pacing and create integration work.

### Phase 0 - Lock the style spine (once per project)

- One `story.ts` camera helper set (`glide`, `pushK`, `mix`, `dolly`, `kickAt`), imported,
  never copy-pasted per shot.
- One grade module (`GRADES`, `GRADE_STRENGTH`, `gradeFor`) shared by all clusters.
- One lens/DOF table and one character kit.
- One render contract (section 6) stored in the project's render script.
- Record the decisions in the project's `SCRIPT.md` or a short `STYLE_LOCK.md`.

If the spine changes, change it once and re-check the already-approved clusters' boundary
frames, not every shot.

### Phase 1 - Write a cluster card

Each cluster gets one markdown block:

```text
Cluster:   C2 "the letter arrives"
Frames:    f342-f904 (18.7 s)
Beats:     hook -> reaction -> reveal
Shots:     4 (ids 5-8), light: day
Camera:    3 glides (24-40 f), 1 punch-in on "arrives", 1 hard cut
DOF:       CU cInf 12, wide 0
Cast:      boy (blinkAt), mother (reach), crowd background
Audio:     VO cues 5-8, SFX door, no music change
Risk:      fast crosswalk pan at f700; keep <=25 px/f
```

### Phase 2 - Implement only that cluster

- Add only the camera keys, world poses and cast entries that belong to the cluster.
- No `.mp4` renders during development. Stills only (repo rule).
- Keep every new constant next to its shot; do not create global values that only one shot uses.

### Phase 3 - Gate the cluster

Run the QA commands in section 5 and hand the user:

- typecheck result,
- 3-6 stills (start / middle / end + at least one 1:1 crop on a face or prop),
- a written note of the fastest camera move and its measured px/frame,
- a note of any intentional crossfade and why.

Wait for explicit `Approve cluster N` before starting the next cluster.

### Phase 4 - Continuity pass

After all clusters are approved:

- Compare boundary frames: grade preset, lens/DOF, sun direction, camera screen direction.
- Check the audio mix across cuts (no level jump, no gap).
- Fix only continuity issues; do not reopen approved shots for taste changes.

### Phase 5 - One master render

Render the master once, with the full flags (section 6). Then run `ffprobe` on the result
before uploading. Mux audio with `-c:v copy` only after the video stream is verified.

---

## 5. QA commands

```bash
# 1. Types
npx tsc --noEmit

# 2. Stills (1:1). Render start/mid/end of the cluster.
npx remotion still src/index.ts <Id> out/<id>/c2_f400.png --frame=400 --scale=1 \
  --gl=angle --browser-executable="C:/Program Files/Google/Chrome/Application/chrome.exe"

# 3. Colour contract probe (10-frame software test render; --crf is fine here,
#    hardware acceleration is NOT used).
npx remotion render src/index.ts <Id> out/_color_test.mp4 --frames=400-409 --scale=0.5 \
  --codec=h264 --crf=10 --muted --concurrency=1 --gl=angle \
  --color-space=bt709 --pixel-format=yuv420p --image-format=png \
  --browser-executable="C:/Program Files/Google/Chrome/Application/chrome.exe"

ffprobe -v error -select_streams v:0 \
  -show_entries stream=pix_fmt,color_range,color_space,color_transfer,color_primaries \
  -of default=nw=1 out/_color_test.mp4
# Expected: yuv420p / tv / bt709 / bt709 / bt709
```

Delete `_color_test.mp4` after probing; it is not a deliverable.

Motion check: project the fastest-moving world point (or the frame edge of the subject) for
two consecutive frames and convert to pixels at 720p. If it exceeds 25 px/frame, slow the
move or replace it with a cut. Do not "fix" it with frame interpolation; `minterpolate` warps
ink lines and toon faces.

---

## 6. Colour contract for exports

All masters produced before 2026-11-19 carry:

```text
pix_fmt=yuvj420p  color_range=pc  color_space=bt470bg  color_transfer=unknown  color_primaries=unknown
```

That is Remotion's default (`color-space=default` = BT.601, no conversion). HD players and
YouTube expect BT.709 limited range, so the same file can look different from Studio.

Every future master render must append:

```text
--color-space=bt709 --pixel-format=yuv420p --image-format=png
```

The master template becomes:

```bash
npx remotion render src/index.ts <Id> <out.mp4> --frames=<range> \
  --width=1440 --height=2560 --concurrency=1 --codec=h264 --video-bitrate=30M \
  --gl=angle --hardware-acceleration=required --timeout-in-milliseconds=180000 \
  --props=props_nosubs.json --muted \
  --color-space=bt709 --pixel-format=yuv420p --image-format=png
```

Rules:

- Never add `--crf` when `--hardware-acceleration` is used (Remotion rejects it).
- `ffmpeg -c:v copy` during audio mux preserves the tags; re-probe after muxing.
- Old masters cannot be fixed by re-tagging alone; re-render them if colour accuracy matters.
- Studio preview is sRGB and uncompressed; it is not a colour reference for the uploaded file.
- `AlabamaPilot` has no master `.mp4` in the repo. Do not compare a Studio preview of one
  composition with an uploaded master of another and call it a look difference.

---

## 7. Failure modes

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| Studio preview stutters, file plays fine | 2 crossfade layers x full post chain at 1080x1920 | Reduce crossfades; judge the file, not Studio |
| Exported file jerks on fast pans | Camera exceeds 25 px/frame at 30 fps | Lengthen move, slow punch, or cut |
| Shot freezes before the cut | Camera key reached early; no creep | Add drift/creep through the hold |
| Roll has no effect | `cam.lookAt()` wipes roll | `cam.rotateZ(roll)` then `updateMatrixWorld()` |
| Colours differ from Studio | Wrong export tags + 4:2:0 + different grade preset | Apply section 6 flags; confirm palette |
| Every cluster looks slightly different | Constants copied instead of imported | One style spine, imported everywhere |
| Audio crackle in Studio only | WebGL preview starving the audio element | Do not judge audio from a lagging preview; keep master PCM 16-bit |

---

## 8. Checklist for the next session

Before building:

- [ ] Style spine locked (camera helpers, grade family, lens table, character kit).
- [ ] Clusters defined by beat, 4-8 shots / 10-20 s each.
- [ ] Cluster cards written with frame ranges and risk notes.
- [ ] Palette family chosen and recorded.

Per cluster:

- [ ] Camera moves use `glide` + `pushK`; rolls applied.
- [ ] Fastest move measured at <=25 px/frame at 720p.
- [ ] Crossfade budget respected.
- [ ] Typecheck clean; stills verified at 1:1.
- [ ] Explicit `Approve cluster N` received.

Before master:

- [ ] All clusters approved; continuity pass done.
- [ ] Render flags include `--color-space=bt709 --pixel-format=yuv420p --image-format=png`.
- [ ] `ffprobe` shows `yuv420p / tv / bt709 / bt709 / bt709`.
- [ ] Audio muxed with `-c:v copy`; tags re-probed; one listen-through done.
