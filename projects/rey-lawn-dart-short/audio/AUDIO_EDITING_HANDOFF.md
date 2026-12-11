# Audio Editing Handoff — Rey Lawn Dart Short

## Authoritative Source Files
- **Voice:** `voice/voice.wav` (52.057s), `voice/words.json`, `voice/lines.json`
- **Spotting & Cue Sheet:** `audio/AUDIO_SPOTTING_MAP.md`, `audio/AUDIO_CUE_SHEET.csv`
- **Asset Inventory & Licenses:** `audio/AUDIO_ASSET_INVENTORY.csv`, `audio/LICENSE_SNAPSHOT.md`
- **Link Map & QA:** `audio/AUDIO_CUE_LINK_MAP.md`, `audio/AUDIO_ASSET_ACQUISITION_REPORT.md`
- **Mix & Audit Scripts:** `audio/mix_from_assets.py`, `audio/audio_cues.json`, `audio/qa_audio_test.py`
- **Master Output:** `voice/mix.wav` synced to `remotion-app/public/rey-lawn-dart/mix.wav`

## Canonical Cue Order
`MUS-001 (NOT_ACQUIRED)` -> `AMB-001` -> `SFX-001` -> `TRN-001` -> `SFX-001b` -> `SFX-002` -> `SFX-003` -> `SFX-004` -> `SFX-005` -> `SFX-006` -> `SFX-007` -> `SFX-008` -> `ACC-001`

## Adding YouTube Studio Music Bed (`MUS-001`)
1. Download a full-length (`>= 90s`) track from YouTube Studio Audio Library (e.g., *Dark Step* or *Don't Change A Thing* by Silent Partner) and save it as `audio_assets/MUS-001_<track>.mp3`.
2. Re-run `python3 audio/mix_from_assets.py && python3 audio/qa_audio_test.py` — the script automatically applies voice-activity ducking (`-7.5 dB`), Golden Silence dip (`20.70–21.38s`), and 2-pass `-14.0 LUFS / -1.5 dBTP` loudnorm.

## Approval Gate & Policy
- All 14 acquired assets are `TRIAL — PENDING_USER_LISTEN` until approved by the user (`KEEP / TRY BACKUP / REJECT / SKIP / NEXT`).
- Silent candidate substitution is prohibited. All acquired assets are verified CC0 1.0 (commercial use allowed, no attribution required).
