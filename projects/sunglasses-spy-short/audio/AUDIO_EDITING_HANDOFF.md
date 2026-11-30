# Audio Editing Handoff — `sunglasses-spy-short` (`SunglassesSpyShort`)

> Single authoritative entry point for Gate 4 (Human Audition) and Gate 5/7 (Remotion audio mix & QA parity). Supersedes any ad-hoc notes outside `audio/`.

## Authoritative Source Files
- **Narration:** `voice/voice.wav` (`78.16 s`, `2345` frames @ `30 fps`), `voice/lines.json` (14 lines)
- **Visual Timing Contract:** `../remotion-app/src/videos/sunglasses-spy/story.ts`
- **Spotting & Cue Sheet:** `audio/AUDIO_SPOTTING_MAP.md`, `audio/AUDIO_CUE_SHEET.csv`
- **Asset Inventory & Licenses:** `audio/AUDIO_ASSET_INVENTORY.csv`, `audio/LICENSE_SNAPSHOT.md`, `audio/AUDIO_ASSET_ACQUISITION_REPORT.md`
- **Cue Link Map & Mix Scripts:** `audio/AUDIO_CUE_LINK_MAP.md`, `audio/mix_from_assets.py`, `audio/qa_audio_test.py`
- **Target Remotion Output (Gate 7 PASS):** `voice/mix.wav` & `../remotion-app/public/sunglasses-spy/mix.wav` (`SHA-256: c5da7f370948cb19a7f033f0d88f35c85bba4762e6b7ad2e5f83c4b850ad8c93`, `48 kHz` stereo, `-14.00 LUFS`, `-1.50 dBTP`, `0 us` drift, 8/8 QA `PASS`, music bed: *"Crimson Fly"* by Huma-Huma)

## Canonical Cue Order (20 Cues)
`MUS-001`, `AMB-001`, `SFX-001`, `SFX-002`, `TRN-001`, `SFX-003`, `SFX-004`, `SFX-005`, `SFX-006`, `AMB-002`, `SFX-007`, `TRN-002`, `SFX-008`, `MUS-002`, `SFX-009`, `AMB-003`, `SFX-010`, `SFX-011`, `AMB-004`, `ACC-001`

## License Boundary & Non-Substitution Rule
- All 19 acquired assets in `audio_assets/` are licensed under **YouTube Audio Library Standard License**, **Pixabay Content License**, or **Creative Commons 0 (CC0)** (`0` CC BY attributions needed for audio; `cc_batbuoc.txt` holds only 3D `.glb` CC BY 3.0 credits).
- Do **not** substitute unapproved assets or synthetic/AI-generated sounds. Every file starts at `PENDING_USER_LISTEN`.

## User Commands & Gate 4 One-Cue Response Format
- Audition commands accepted from the user: `KEEP`, `TRY BACKUP`, `REJECT`, `SKIP`, `NEXT`, or batch `Approve all` (after auditioning files in `audio_assets/`).
- When auditioning cue-by-cue, follow the `One-cue response contract` in `NanoBanana_Video_Automation/AUDIO_WORKFLOW_TEMPLATE.md` (`Status: TRIAL — PENDING_USER_LISTEN`).

## Copy-Paste Instruction for Another LLM
```text
Read C:\Projects\GEM\cartoon-shorts\sunglasses-spy-short\audio\AUDIO_EDITING_HANDOFF.md completely and follow it as the current project-specific audio authority. Guide me through Gate 4 audition one cue at a time using the One-cue response contract, treat all unapproved candidates as TRIAL — PENDING_USER_LISTEN, and wait for my explicit decision (KEEP / TRY BACKUP / REJECT / SKIP / NEXT, or Approve all) before mixing mix.wav. Start with cue MUS-001.
```
