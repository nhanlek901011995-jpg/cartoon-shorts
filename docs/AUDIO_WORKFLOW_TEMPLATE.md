# Reusable Audio Workflow Template

## Purpose

Use this workflow to create a consistent manual audio-editing package for any
NanoBanana long-video project. It covers narration-led videos edited in CapCut
with music, ambience, transitions, and selective sound effects.

This document is a reusable process contract. Project-specific timestamps,
filenames, cue IDs, license evidence, mix values, and user decisions must live
inside the individual video's output folder.

## Core principles

1. Narration is always the dominant audio layer.
2. Sound supports the story; it is not required merely because the image changes.
3. Music and ambience may cover long sections, but Hero SFX must be selective.
4. All dB values are audition starting points, not universal final settings.
5. Technical QA does not replace listening.
6. A downloaded candidate remains `PENDING_USER_LISTEN` until the user approves it.
7. No LLM may claim to have heard audio unless it used a supported listening mechanism.
8. Do not modify CapCut, download assets, generate audio, or change approval
   records without explicit authorization for that action.
9. **Asset Source Priority:** Strictly prioritize YouTube Studio Audio Library and Pixabay as primary audio sources (*"Ưu tiên sử dụng YT studio và Pixabay"*).
10. **Zero Synthetic / Generated Audio:** Strictly prohibit self-created or AI-generated audio (*"Không được tự tạo âm thanh"*). All audio effects and music must be genuine pre-recorded library assets or authentic field recordings.
11. **Zero Hallucinated Links & Concrete Direct Links Only:** Never fabricate or hallucinate URLs (*"Không được bịa link, dẫn link của âm thanh cụ thể"*). Every candidate link must point directly to a specific, real, verifiable audio asset (specific track/sound effect page with concrete asset ID), never a homepage, generic search query, or fictitious URL.
12. **Music Bed Sourcing & Content ID Protection:** For Music Beds, strictly prioritize **YouTube Studio Audio Library** as the primary source to guarantee zero Content ID copyright claims (*"Music Beds cần ưu tiên YT studio"*). If Pixabay music is ever proposed, it **MUST** possess the Content ID shield badge (*biểu tượng khiên Content ID*) ensuring a downloadable license certificate for dispute/appeal. Never propose or acquire Pixabay music tracks lacking the Content ID shield certificate (e.g., tracks without the shield icon such as `572031`), which leave creators defenseless against automated copyright claims.
13. **Transient-Aware Trimming & Acoustic Anti-Dead-Air Standard:** Never naively place SFX or audio cues starting at source `0.000s` without inspecting the internal waveform (*"Không cắt mù start: 0"*). Library files frequently feature pre-roll room murmur or silence (0.5s to 14s) or multiple takes. All audio cues must align their source trim start directly to the acoustic transient onset / peak impact. Furthermore, clip volume must be dynamically calculated from raw file peak/RMS ($10^{\frac{\text{Target\_dBFS} - \text{Slice\_Peak\_dBFS}}{20}}$) to ensure guaranteed audibility above ambient noise floor (-24 dBFS) and music bed masking (Hero SFX: -12 dBFS, Transitions: -16 dBFS, Tactile Accents: -18 dBFS).
14. **Music Bed Duration Pre-condition & Anti-Looping Standard (Tiêu chuẩn Độ dài & Tuyệt đối Không lặp Nhạc nền):** Every music bed (`MUS-xxx`) must be sourced as a complete, full-length master track from YouTube Studio Audio Library (minimum duration $\ge$ act duration, typically 120s – 240s). Placing stub files (e.g. 1-second dummy files) or short snippets ($< 30\text{s}$) is strictly forbidden. In Gate 5 (CapCut Placement), the automation script MUST strictly assert `music_duration >= act_duration`. Tiling or slicing music back-to-back into multiple consecutive short segments (e.g. 5x, 94x) is STRICTLY PROHIBITED. Each music cue must be exactly ONE single continuous segment on Track 5. If an act exceeds a single track's length, the editor must select a longer track or design a deliberate musical transition, never a mechanical stuttering loop.
15. **Sound-Masked Music Transitions & Anti-Abruptness Standard (Tiêu chuẩn Chuyển Giao Nhạc Nền Sound-Masking):** Never change background music tracks abruptly at arbitrary cut points or during uninterrupted narration (*"Tuyệt đối không đổi nhạc trơ trọi giữa câu nói"*). When moving between contrasting music beds, the placement engine must anchor the transition cut point inside an existing high-energy visual or audio transition event (e.g. `TRN` Whoosh sweep, paper rustle, or bell chime). The outgoing music bed must fade out rapidly (`1.0s - 1.5s`) under the transition sound, while the incoming bed rises (`fade-in: 1.0s - 1.5s`) out of the transition tail, completely masking the musical change (Sound-Masking Standard per [`CINEMATIC_AUDIO_DIRECTOR_GUIDE.md`](file:///c:/Projects/GEM/docs/CINEMATIC_AUDIO_DIRECTOR_GUIDE.md)).
16. **The Power of Silence & Organic Foley Polishing (Khoảng Lặng Vàng & Foley Sinh Học):** To maximize narrative impact and eliminate acoustic fatigue:
    - *The Power of Silence (Khoảng Lặng Vàng):* Right before pivotal climax moments (e.g. predator bites, mechanical snaps, dramatic revelations), cut all music beds (Track 5) and ambience beds (Track 6) to dead silence for $0.6\text{s} - 1.2\text{s}$ with a rapid $0.2\text{s}$ fade-out. The sudden absence of sound creates intense audience tension right before the Hero SFX detonation.
    - *Organic Foley Polishing:* Mute AI video clips must be injected with subtle tactile micro-foley on Track 8 (chitin joint friction, organic bubbling, tiny leg rustle) at $-14\text{ dBFS}$ to $-16\text{ dBFS}$ to eliminate artificial sterility.
    - *Single-Source Transition Audio:* Prevent acoustic flanging by enforcing that either Track 1 (Transition Video) or Track 7 (Transition SFX) is active ($> 0$), never both simultaneously.
17. **Fresh Music Sourcing & Selective Reuse Rule (Ưu tiên Nhạc Mới, Chỉ Dùng Lại Khi Thật Sự Phù Hợp):** Never lazily reuse music beds or SFX from previous projects just because they already exist locally (*"Không được lười biếng sử dụng lại từ video trước"*). Always prioritize sourcing **fresh, tone-matched music** tailored to the current video's mood and pacing. Reusing an existing local asset (e.g., a punch SFX, crowd cheer, or whoosh) is allowed **ONLY when it genuinely fits the exact action and tone** of the current scene. Whenever a new track or SFX is needed and the agent cannot download it directly (due to YouTube Studio login or Cloudflare Turnstile), it MUST **proactively suggest concrete track names/links and search filters** for the user to download into `audio_assets/`.

## Minimum project inputs

Before planning audio, identify:

- Project output folder.
- Final or current narration audio.
- English script and/or subtitle file.
- `mapping.json` or another authoritative visual-scene timing file.
- Current CapCut `draft_content.json`, if a timeline already exists.
- Intended publishing platform and whether the video may be monetized.
- Desired sound direction, if the user has one.

If a CapCut draft exists, inspect it read-only before making placement
recommendations. Record the draft path, modification time, and SHA-256 used for
the inspection so later guidance is tied to a specific timeline snapshot.

## Standard audio layers

| Layer | Function | Default approach |
|---|---|---|
| Narration | Carries meaning and factual content | Keep dominant and intelligible |
| Music | Controls pace, emotion, and section continuity | Use a small number of beds |
| Ambience | Creates environmental space | Use subtle, loopable backgrounds |
| Hero SFX | Emphasizes an important visible action or story beat | Use selectively |
| Transition | Connects meaningful section or visual changes | Short and restrained |
| Support SFX | Adds clarity or texture | Test without it first |
| Optional SFX | Adds minor detail only | Safely skippable |

## Canonical cue naming

Use stable IDs within each project:

- `AMB-001`, `AMB-002`, ... for ambience.
- `MUS-001`, `MUS-002`, ... for music and music-control cues.
- `SFX-001`, `SFX-002`, ... for action effects.
- `TRN-001`, `TRN-002`, ... for transitions.
- `ACC-001`, `ACC-002`, ... for brief tonal accents.

Do not renumber accepted cues later. Add new IDs at the end or document an
explicit migration.

## Required project artifacts

Create new files in the project's output folder. Do not overwrite unrelated
production files.

### 1. `AUDIO_SPOTTING_MAP.md`

Human-readable creative map of the video's sections. For every segment, record:

- Timeline range.
- Visual and narration summary.
- Intended emotional or informational function.
- Recommended active layers.
- Silence or restraint decisions.
- Risks such as masking narration, repetition, or tonal mismatch.

### 2. `AUDIO_CUE_SHEET.csv`

Canonical machine-readable cue list. Required columns:

```text
cue_id,start,end,role,priority,visual_narration,why_needed,necessity,asset_status
```

Allowed `necessity` values:

- `ESSENTIAL`
- `RECOMMENDED`
- `TEST_FIRST`
- `OPTIONAL`

Allowed initial `asset_status` values:

- `NOT_NEEDED`
- `NOT_ACQUIRED`
- `ACQUIRED_PENDING_LISTEN`
- `USER_APPROVED`
- `USER_REJECTED`
- `SKIPPED`

### 3. `AUDIO_ASSET_SHORTLIST.md`

Candidate research grouped by cue. Candidates must strictly prioritize YouTube
Studio Audio Library for Music Beds to eliminate Content ID risks (*"Music Beds cần ưu tiên YT studio"*).
If Pixabay music is ever considered, it must have the Content ID shield badge (*biểu tượng khiên Content ID*)
and a downloadable license certificate; never propose Pixabay music without Content ID clearance.
For Ambience and SFX, prioritize Pixabay with direct, verifiable asset URLs.
Include primary and backup choices, direct source pages pointing to the specific audio item
(never a fabricated link, homepage, or search query), expected edit treatment, tonal risks, and rejection
reasons. Never propose self-created or AI-generated audio. Search results are not
proof of a license and must not be listed as acquired.

### 4. `AUDIO_ASSET_INVENTORY.csv`

One row per downloaded original file. Required columns:

```text
asset_id,filename,relative_path,cue_targets,title,creator,source,source_url,
download_date,license_name,license_url,commercial_use,attribution,
evidence_path,sha256,codec,sample_rate_hz,channels,bit_depth,duration_seconds,
integrated_lufs,true_peak_dbtp,audition_status
```

Use `PENDING_USER_LISTEN` as the default `audition_status`.

### 5. `LICENSE_SNAPSHOT.md`

Record the license terms that were actually visible at acquisition time:

- Library and asset identity.
- Direct asset URL.
- License name and license URL.
- Download date.
- Commercial-use status.
- Attribution requirement and exact credit, if required.
- Restrictions on resale, redistribution, or standalone use.
- Evidence file or screenshot reference.
- SHA-256 of every downloaded original.

Do not describe an asset as public domain unless its exact license says so. Do
not promise zero copyright risk.

### 6. `AUDIO_ASSET_ACQUISITION_REPORT.md`

Technical QA and acquisition summary:

- Files requested, downloaded, rejected, or unavailable.
- Decode status.
- Codec, sample rate, channels, bit depth, and duration.
- Integrated loudness and true peak.
- Silence, clipping, or corruption warnings.
- Duplicate or reused asset notes.
- Validation result: `PASS`, `NEEDS_FIX`, or `BLOCKED`.

`PASS` means the package is technically ready for human audition. It does not
mean the creative choice is approved.

### 7. `AUDIO_CUE_LINK_MAP.md`

Exact relationship between cues and acquired candidates. Required fields:

```text
Cue ID
Timeline start and end
Priority and role
Primary asset ID and relative path
Backup asset ID and relative path
Source-file segment
Trimmed duration
Fade in and fade out
Starting level
Optional processing
Audition status
```

Validate that total fade duration fits inside the trimmed segment. Never invent
a file assignment when no candidate has been acquired.

### 8. `AUDIO_EDITING_HANDOFF.md`

The single entry point for the user or another LLM. It must:

- Name every authoritative source file.
- State which older documents it supersedes.
- List the canonical cue order.
- Route every cue to its exact candidate or `NONE ACQUIRED`.
- Define the one-cue response format.
- Define user commands and approval gates.
- Explain the license boundary.
- Prohibit silent candidate substitution.
- Include a ready-to-copy instruction for another LLM.

## Approval gates

### Gate 0 — Planning authorization

Default state: discussion and read-only inspection only.

Output: proposed workflow scope. Do not create files unless the user asks.

### Gate 1 — Spotting-map approval

Create only the spotting map and cue sheet. Stop for:

```text
Approve pilot
```

or another explicit project-specific approval.

### Gate 2 — Asset-acquisition approval

After the cue design is accepted, prepare a candidate shortlist. Do not
download until the user says:

```text
Approve asset acquisition
```

### Gate 3 — Acquisition validation

After downloading:

1. Hash the exact current files.
2. Run decode and metadata checks.
3. Measure loudness and true peak.
4. Verify inventory-to-cue-map parity.
5. Verify fade durations.
6. Verify license evidence.
7. Keep audition status at `PENDING_USER_LISTEN`.

Return `NEEDS_FIX` until all deterministic checks pass.

### Gate 4 — Human audition

Guide one cue at a time. The user decides:

- `KEEP`
- `TRY BACKUP`
- `REJECT`
- `SKIP`
- `NEXT`

Do not promote a backup silently. Do not interpret silence from the user as
approval.

### Gate 5 — Manual / Automated CapCut placement

When authorized, inspect the current draft and execute placement:

1. Identify the exact track and clip.
2. Give timeline start and end.
3. **Transient-Aware Source Trim**: Never blindly assign `start: 0`. Analyze the waveform and align `source_timerange.start` directly to the transient onset or peak impact of the action in the audio file.
4. Give fade settings.
5. **Dynamic Gain Balancing**: Calculate starting volume to hit target loudness:
   - Hero SFX (Track 8): Target $-12\text{ dBFS}$.
   - Transitions SFX (Track 7): Target $-16\text{ dBFS}$.
   - Tactile Accents (Track 9): Target $-18\text{ dBFS}$.
6. Give one short listening test.
7. Wait for user report or automated validation.
8. Reinspect the draft when precise confirmation is needed.

Do not directly edit `draft_content.json` unless the user explicitly requests that exact operation and a verified pre-mutation backup exists.

### Gate 5.5 — Mandatory Acoustic Audit Gate (CI Verification)

Before progressing to full-timeline review, execute deterministic acoustic verification (`audit_all_audio_cues.py`) across all placed clips:

1. **Dead Air Test:** Slice peak must be $\ge -25.0\text{ dBFS}$ (fail if dead air).
2. **Transient Loss Test:** $\text{File Peak} - \text{Slice Peak} \le 3.0\text{ dB}$ (fail if cut misses transient).
3. **Audibility Test:** $\text{Effective Playback Peak} \ge -24.0\text{ dBFS}$ (fail if masked by music/ambience).

All three tests must return 100% `PASS` with 0 warnings before proceeding to Gate 6.

### Gate 6 — Full-timeline review

Review the complete video for:

- Narration clarity.
- Music and ambience continuity.
- Exposed loops or abrupt joins.
- Excessive layer density.
- Distracting or fake-sounding effects.
- Section transitions.
- Final fade and clean ending.

Final status is:

- `PASS`: technically consistent and user-approved by listening.
- `NEEDS_FIX`: specific correctable problems remain.
- `BLOCKED`: required source, authority, or user decision is missing.

## Asset-source and license policy

Preferred source order:

1. **YouTube Studio Audio Library** (Primary source for background music and standard sound effects).
2. **Pixabay** (Primary source for high-quality environmental ambience, Foley, tactile accents, and action sound effects with verified item-level commercial license evidence).
3. Mixkit or Freesound (Only as secondary backups; Freesound preferring `CC0`, `CC BY` only with exact attribution).

Strict prohibitions & hard constraints:

- **No AI-generated or synthetic audio:** Strictly prohibited from self-creating, synthesizing, or AI-generating any audio effects or music (*"Không được tự tạo âm thanh"*). All assets must be authentic, pre-existing library tracks or field recordings.
- **No fabricated or hallucinated links:** Strictly prohibited from inventing, guessing, or hallucinating URLs (*"Không được bịa link, dẫn link của âm thanh cụ thể"*). Every candidate link must point directly to the specific, real audio asset page with concrete item IDs or verifiable YouTube Studio title/artist metadata. Never link to a homepage, search page, or generic category.
- **No Pixabay music lacking Content ID Shield / License:** For Music Beds, strictly prioritize YouTube Studio Audio Library. Never propose or acquire any Pixabay music track that lacks the Content ID shield icon (*biểu tượng khiên Content ID*) and downloadable license certificate (*"Music Beds cần ưu tiên YT studio, nếu Pixabay phải dùng bài có biểu tượng khiên Content ID, để lấy được giấy phép kháng cáo về sau nếu bị báo bản quyền"*).
- Audio extracted from films, television, games, TikTok, or other YouTube videos.
- Files whose only rights claim is “no copyright” in a title or description.
- `CC BY-NC` assets for monetized or potentially commercial videos.
- In-app music assumed to be cleared for every platform or territory.

Preserve every licensed original unmodified. Apply trims, EQ, fades, pitch, and
speed changes non-destructively in CapCut or to a separate working copy.

## One-cue response contract

Use this exact structure when guiding the user:

```text
Cue: [ID]
Time: [START–END]
Visual/narration: [WHAT HAPPENS]
Role: [LAYER] | [PRIORITY]
Necessity: [ESSENTIAL / RECOMMENDED / TEST_FIRST / OPTIONAL]

Primary candidate:
- Asset: [ASSET ID]
- File: [RELATIVE PATH]
- Status: TRIAL — PENDING_USER_LISTEN
- Source segment: [START–END IN ASSET]

Backup candidate:
- [ASSET, FILE, SEGMENT, OR NONE]

CapCut placement:
- Timeline start: [TIME]
- Trim: [INSTRUCTION]
- Fade: [IN / OUT]
- Starting level: [RANGE]
- Processing caution: [ONLY IF DOCUMENTED]

A/B test: [ONE SIMPLE LISTENING TEST]
Keep if: [AUDIBLE BENEFIT]
Reject if: [MASKING, DISTRACTION, OR WRONG TONE]
Next gate: Wait for KEEP / TRY BACKUP / REJECT / SKIP / NEXT.
```

If there is no acquired candidate, use:

```text
Candidate: NONE ACQUIRED
Available action: SKIP / USE DOCUMENTED FOLEY RECIPE / AUTHORIZE A NEW SEARCH
```

## Long-form music and ambience strategy

After selective SFX are complete, it is acceptable to finish the remaining
video with only narration, music, and ambience.

For every long bed:

- Define the exact timeline coverage.
- Use only one primary music bed at a time unless deliberate layering is approved.
- Use ambience only when it improves spatial continuity.
- Stagger loop joins and use crossfades.
- Duck under narration by listening, not by copying a fixed dB value.
- Remove a layer if it is inaudible at a useful level or audible only as noise.
- Avoid stacking multiple similar wind or insect ambiences without a clear reason.

## Remotion Output & Stems Retention Contract

When this workflow is used for a **Remotion** project (such as `cartoon-shorts/<id>-short/`):

- **Keep stems & mix recipe directly in the project folder:** Store all source/trimmed audio stems in `<project_folder>/audio_assets/` and the cue manifest / mix script (`audio_cues.json`, `AUDIO_CUE_SHEET.csv`, `mix_from_assets.py`) in `<project_folder>/audio/` (e.g. `cartoon-shorts/<id>-short/audio_assets/` and `cartoon-shorts/<id>-short/audio/`). Never leave stems only in `_tmp/` or delete them after mixing.
- **Keep `public/` lean:** Only export the rendered master `mix.wav` (and `voice.wav`) into `remotion-app/public/<id>/` so Remotion's webpack bundle is not bloated by unused raw assets.
- **Mandatory QA before final render:** Run `C:\Projects\GEM\NanoBanana_Video_Automation\QA_Audio_my_test.md` (Mode B — Remotion) across `<project_folder>/audio/` stems/cues and `public/<id>/mix.wav` (`-16` to `-12.5 LUFS`, True Peak `<= -1.0 dBTP`, 0 Dead Air, 0 Transient Loss, 0 Masked SFX).

## Validation checklist

Before handing the package to another LLM, verify:

- Every cue ID is unique.
- Cue order matches the cue sheet.
- Every acquired asset exists at its recorded relative path.
- Every SHA-256 matches the current file.
- Every codec and bit-depth entry matches probe output.
- Every cue target is synchronized between inventory and link map.
- Every fade fits within its trimmed segment.
- Every license entry has a direct source and evidence reference.
- Every unreviewed asset says `PENDING_USER_LISTEN`.
- The handoff routes every cue.
- Files decode successfully.
- Every SFX slice has been acoustically verified with non-zero transient and passes the Dead Air / Audibility audit.
- Text files are strict UTF-8 without replacement characters or mojibake.

## Copy-paste instruction for a new project

```text
Read C:\Projects\GEM\NanoBanana_Video_Automation\AUDIO_WORKFLOW_TEMPLATE.md
completely and treat it as the workflow authority for this project's audio.

Project folder: [ABSOLUTE PROJECT OUTPUT FOLDER]
CapCut draft: [ABSOLUTE draft_content.json PATH, OR NONE]

First inspect the available script, narration, mapping, subtitles, and current
CapCut timeline read-only. Report what exists and what is missing. Strictly
prioritize YouTube Studio for Music Beds (guaranteeing zero Content ID claims);
if Pixabay music is ever used, require the Content ID shield icon and license certificate.
Prioritize Pixabay for Ambience and SFX with direct verifiable URLs.
Never self-create or AI-generate audio, never fabricate or hallucinate links,
and always provide direct links to specific real audio assets. Then prepare only
AUDIO_SPOTTING_MAP.md and AUDIO_CUE_SHEET.csv as new files. Do not modify existing
project files, download audio, generate audio, or edit CapCut. Stop at Gate 1 and
wait for my explicit approval.
```

## Copy-paste instruction after the package is ready

```text
Read AUDIO_EDITING_HANDOFF.md completely and follow it as the current
project-specific audio authority. Help me edit manually in CapCut one cue at a
time. Use the required response format, treat all unapproved candidates as
TRIAL — PENDING_USER_LISTEN, and wait for my explicit decision after every cue.
Do not modify files, download audio, or edit CapCut unless I explicitly
authorize that exact action.

Start with cue [CUE ID].
```
