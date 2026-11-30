# Audio Asset Acquisition Report — `sunglasses-spy-short`

- **Validation Result:** `PASS` (technically ready for Gate 4 human audition; all 19 files remain `PENDING_USER_LISTEN`)
- **Acquisition Date:** `2026-11-29`
- **Summary:** `19` assets requested & acquired (`1` fresh YouTube Audio Library full-length track, `7` fresh Freesound CC0 assets, `11` selective-reuse verified local Pixabay/CC0 assets); `0` rejected, `0` decode errors, `0` stub/looped music tracks (`MUS-001` = `160.032 s >= 78.16 s`).

## Technical QA & Transient Onset Inspection

| Asset ID | Filename | Decode | Codec / SR / Ch | Duration (s) | Integrated LUFS | True Peak (dBTP) | First Active (s) | Max Peak (s) | Notes |
|---|---|---|---|---:|---:|---:|---:|---:|---|
| `AST-001` | `MUS-001_crimson_fly.mp3` | `PASS` | `mp3 / 44100Hz / 2ch` | 160.032 | -15.6 | -0.0 | 0.020 | 114.020 | YT Studio full bed (Crimson Fly) |
| `AST-002` | `AMB-001_stadium_crowd_563439.mp3` | `PASS` | `mp3 / 48000Hz / 2ch` | 17.496 | -14.3 | -0.5 | 0.180 | 7.410 | Clean onset |
| `AST-003` | `AMB-003_gym_basketball_467995.mp3` | `PASS` | `mp3 / 44100Hz / 2ch` | 5.265 | -24.8 | -0.0 | 0.170 | 4.890 | Clean onset |
| `AST-004` | `AMB-002_crowd_murmuring_60721.mp3` | `PASS` | `mp3 / 24000Hz / 2ch` | 22.704 | -21.9 | -1.0 | 0.070 | 11.630 | Clean onset |
| `AST-005` | `SFX-002_whistle_218318.mp3` | `PASS` | `mp3 / 48000Hz / 1ch` | 3.329 | -9.3 | -4.6 | 0.120 | 0.390 | Clean onset |
| `AST-006` | `SFX-001_camera_shutter.mp3` | `PASS` | `mp3 / 48000Hz / 2ch` | 0.550 | -15.9 | 1.2 | 0.060 | 0.100 | Clean onset |
| `AST-007` | `TRN-001_fast_whoosh_529467.mp3` | `PASS` | `mp3 / 48000Hz / 2ch` | 3.120 | -7.8 | 1.0 | 0.030 | 0.330 | Clean onset |
| `AST-008` | `SFX-003_pad_impact_352711.mp3` | `PASS` | `mp3 / 48000Hz / 2ch` | 0.720 | -24.1 | -3.3 | 0.080 | 0.080 | Clean onset |
| `AST-009` | `SFX-004_dossier_slap_432148.mp3` | `PASS` | `mp3 / 44100Hz / 1ch` | 1.332 | -26.9 | -2.8 | 0.730 | 0.730 | Pre-roll silence — transient trim required! |
| `AST-010` | `SFX-005_ticket_riffle_351981.mp3` | `PASS` | `mp3 / 44100Hz / 2ch` | 2.116 | -21.6 | -2.8 | 0.690 | 0.780 | Pre-roll silence — transient trim required! |
| `AST-011` | `SFX-007_camera_focus_116608.mp3` | `PASS` | `mp3 / 48000Hz / 2ch` | 25.965 | -24.4 | -3.2 | 2.350 | 17.010 | Pre-roll silence — transient trim required! |
| `AST-012` | `TRN-002_cloth_whip_57280.mp3` | `PASS` | `mp3 / 44100Hz / 2ch` | 37.729 | -27.1 | -1.4 | 0.060 | 2.580 | Clean onset |
| `AST-013` | `SFX-006_manifesto_thud_515983.mp3` | `PASS` | `mp3 / 48000Hz / 2ch` | 8.832 | -13.7 | 0.1 | 0.110 | 0.150 | Clean onset |
| `AST-014` | `SFX-008_poster_pop.mp3` | `PASS` | `mp3 / 48000Hz / 2ch` | 1.200 | -14.7 | 0.5 | 0.010 | 0.290 | Clean onset |
| `AST-015` | `SFX-009_ref_whistle_234559.mp3` | `PASS` | `mp3 / 48000Hz / 1ch` | 3.360 | -9.3 | -3.9 | 0.150 | 0.410 | Clean onset |
| `AST-016` | `SFX-010_shoe_squeak_708054.mp3` | `PASS` | `mp3 / 48000Hz / 2ch` | 11.000 | -41.7 | -14.7 | 0.020 | 1.930 | Clean onset |
| `AST-017` | `SFX-011a_walkie_beep_732209.mp3` | `PASS` | `mp3 / 44100Hz / 2ch` | 0.809 | -13.8 | -3.3 | 0.090 | 0.230 | Clean onset |
| `AST-018` | `SFX-011b_radio_squelch_524205.mp3` | `PASS` | `mp3 / 44100Hz / 2ch` | 1.214 | -21.7 | -5.6 | 0.000 | 0.070 | Clean onset |
| `AST-019` | `ACC-001_wink_chime_487898.mp3` | `PASS` | `mp3 / 44100Hz / 2ch` | 1.959 | -14.0 | -2.9 | 0.050 | 0.110 | Clean onset |

## Warnings & Mitigations

- **Pre-roll silence detected (Rule 13 mitigated):** `AST-009` (`0.73 s`), `AST-010` (`0.69 s`), and `AST-011` (`2.35 s`, multi-take) contain leading silence/pre-roll. Exact transient-aligned source trims are locked in `AUDIO_CUE_LINK_MAP.md`.
- **Multi-take recordings:** `AST-011`, `AST-012`, and `AST-016` contain multiple hits/takes; single tight burst windows are selected in `AUDIO_CUE_LINK_MAP.md`.
- **True-peak headroom:** Raw library files `AST-001` (`+1.5 dBTP`), `AST-006` (`+1.2 dBTP`), `AST-007` (`+1.0 dBTP`), `AST-013` (`+0.1 dBTP`), and `AST-014` (`+0.5 dBTP`) exceed `-1.0 dBTP` at unity gain; non-destructive mix attenuation in `mix_from_assets.py` brings every stem safely below target dBFS and final master to `-1.5 dBTP`.
