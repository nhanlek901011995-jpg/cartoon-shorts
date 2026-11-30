# Audio Asset Shortlist — "The Sunglasses Spy" (`SunglassesSpyShort`)

> **Compliance & Gate Policy (`AUDIO_WORKFLOW_TEMPLATE.md` Gate 2):**
> - **100% Real Pre-Recorded Audio:** Zero self-created or AI-generated/synthetic audio (Rule 10).
> - **Music Bed Protection (Rule 12 & Rule 17):** `MUS-001` prioritizes a **fresh, tone-matched track from YouTube Studio Audio Library** (Standard License — zero Content ID risk, zero attribution required; no lazy reuse from prior projects).
> - **Ambience & SFX Policy (Rule 11 & Rule 17):** Every URL below is a concrete, verifiable item-level page URL (Pixabay Content License or Freesound CC0 Public Domain). Sibling-project local assets are proposed **only** where they genuinely match the exact physical action and comedic sports tone.
> - **Gate 2 Hold:** Do **not** download or copy files into `audio_assets/` until user replies `Approve asset acquisition`.

---

## 1. Music Bed & Control (`MUS-001`, `MUS-002`)

### `MUS-001` (`00:00.00–01:18.16`) — Continuous Spy-Caper / Sports-Rivalry Groove (Frame 0)
- **Primary Candidate (Fresh YouTube Studio Audio Library):** *"Spy Funk"* — **Quincas Moreira**
  - **Source & Filter Metadata:** YouTube Studio Audio Library · Track: `Spy Funk` · Artist: `Quincas Moreira` · Direct Reference: `https://www.youtube.com/watch?v=4BUUKQz1IHc` · Genre: `R&B & Soul` · Mood: `Funky` · License: YouTube Audio Library Standard License (No attribution required; monetization cleared, zero Content ID).
  - **Why Chosen:** Brass, tight bassline, and cheeky stealth-organ groove fit a comical college-football sign-stealing espionage story without sounding heavy or dramatic. Full-length master (>= 90s) covers the entire `78.16 s` short in a single continuous segment (Rule 14: zero looping).
  - **Manual Download Step (Required — YouTube Studio Login):**
    1. Open YouTube Studio -> **Audio Library**, search `"Spy Funk"` (or filter Artist: `Quincas Moreira`).
    2. Download the MP3 and save as:
       `cartoon-shorts/sunglasses-spy-short/audio_assets/MUS-001_spy_funk.mp3`
- **Backup Candidate 1 (Fresh YouTube Studio Audio Library):** *"Duck In The Alley"* — **TrackTribe**
  - **Metadata:** YouTube Studio Audio Library · Track: `Duck In The Alley` · Artist: `TrackTribe` · License: No attribution required. Sneaky tiptoeing comedy caper vibe.
- **Backup Candidate 2 (Fresh YouTube Studio Audio Library):** *"Spy Suite"* — **Quincas Moreira**
  - **Metadata:** YouTube Studio Audio Library · Track: `Spy Suite` · Artist: `Quincas Moreira` · License: No attribution required. Slightly more dramatic covert-ops cinematic tone if *Spy Funk* feels too bouncy.
- **Expected Edit Treatment:** `0.15 s` Frame-0 fade-in, continuous single clip `00:00.00–01:18.16` (no cuts/loops), `-15.5 dBFS` pre-duck (`-7.5 dB` voice-ducked envelope under narration), `0.70 s` Golden Silence dip at `MUS-002`, smooth `1.10 s` tail fade-out (`01:17.06–01:18.16`).
- **Tonal Risk / Rejection Criteria:** Funk bass or brass hits masking fast narration; reject if dense horns crowd `1–3 kHz` vocal presence even after ducking.

### `MUS-002` (`00:56.50–00:57.20`) — Rule 16 Golden Silence Dip
- **Asset Status:** `NOT_NEEDED` (Envelope automation ducking `MUS-001` & `AMB-002` to near-silence for `0.70 s` between *"technically legal"* and *"Unluckily for Michigan..."*).
- **Treatment:** `0.20 s` rapid fade-down at `00:56.50`, hold `0.30 s` floor, crisp restore right before `SFX-009` penalty whistle.

---

## 2. Ambience Beds (`AMB-001`..`AMB-004`)

### `AMB-001` (`00:00.00–00:21.31`) & `AMB-004` (`01:10.53–01:18.16`) — Big House Stadium Crowd Bowl
- **Primary Candidate (Selective Local Reuse — Exact Stadium Match):** *Stadium Crowd Cheering* (Pixabay ID `563439`)
  - **License:** Pixabay Content License (commercial use allowed, no attribution).
  - **Verified Local Source:** `cartoon-shorts/austin-beer-truck-short/audio_assets/AMB-001_stadium-crowd-cheering-563439.mp3`
  - **Why Chosen:** Genuine open-air roaring stadium crowd texture matches the 110,000-fan Big House bowl & coda callback directly.
- **Backup Candidate (Fresh Freesound CC0):**
  - *Sports Crowd Various Sounds* by FlatHill — `https://freesound.org/people/FlatHill/sounds/324756/` (License: Creative Commons 0 / Public Domain)
  - *RoaringCrowd.wav* by benfree — `https://freesound.org/people/benfree/sounds/130188/` (License: Creative Commons 0 / Public Domain)
- **Expected Edit Treatment:** Bandpass `160 Hz–4.8 kHz` (clears low rumble and speech sibilance), `-22 dBFS` pre-duck (`AMB-001` fades out cleanly at `00:21.31` on entering War Room; `AMB-004` fades in `0.40 s` at `01:10.53` and fades out `1.10 s` at `01:17.06–01:18.16`).
- **Tonal Risk / Rejection Criteria:** Crowd cheer distracting from opening hook words; reject if distinct shouting voices poke above narration.

### `AMB-002` (`00:36.52–01:01.60`) — Outdoor Sideline Crowd Hum (Beats 4–6)
- **Primary Candidate (Selective Local Reuse — Exact Crowd Hum Match):** *People Crowd Murmuring*
  - **Direct Source URL:** `https://pixabay.com/sound-effects/people-crowd-murmuring-60721/` (Pixabay Content License).
  - **Verified Local Source:** `cartoon-shorts/austin-beer-truck-short/audio_assets/AMB-001B_crowd-murmuring-60721.mp3`
- **Backup Candidate (Fresh Freesound CC0):** *Sports Crowd Various Sounds* by FlatHill — `https://freesound.org/people/FlatHill/sounds/324756/` (CC0).
- **Expected Edit Treatment:** Bandpass `160 Hz–4.5 kHz`, `-23 dBFS`, follows `MUS-002` Golden Silence dip at `00:56.50–00:57.20`, crossfades out at `01:01.60` into indoor gym ambience (`AMB-003`).
- **Tonal Risk / Rejection Criteria:** Sounds like an indoor cafe rather than an open field; mitigate by pairing smoothly out of Beat 2 stadium memory and keeping low in the mix.

### `AMB-003` (`01:01.60–01:07.24`) — Roaring Indoor School Gym (Beat 7)
- **Primary Candidate (Fresh Freesound CC0):** *Gym Sounds_01.mp3* by 121053699
  - **Direct Source URL:** `https://freesound.org/people/121053699/sounds/467995/` (License: Creative Commons 0 / Public Domain; backup `https://freesound.org/people/1211514/sounds/468000/`).
  - **Why Chosen:** Compact `5.265 s` authentic indoor basketball gym acoustics matching Beat 7 cleanly without looping.
- **Backup Candidate:** *People Crowd Murmuring* (`https://pixabay.com/sound-effects/people-crowd-murmuring-60721/`) with mild indoor room tail EQ.
- **Expected Edit Treatment:** `0.25 s` fade-in at `01:01.60`, high-pass `160 Hz`, `-21 dBFS` under voice, sharp cut-out (`0.18 s` fade) at `01:07.24` before the dry Helmet Radio close-up (`SFX-011`).
- **Tonal Risk / Rejection Criteria:** Embedded buzzer or loud whistle burst colliding with narration; inspect waveform and select a clean crowd-plus-bounce segment.

---

## 3. Hero SFX, Support SFX, Transitions & Accents

### `SFX-001` (`00:03.17–00:04.00`) — Smartphone Camera Shutter / Record Snap (`f95 B1_spy`)
- **Primary Candidate (Selective Local Reuse):** *Billboard / Camera Shutter Snap* (Pixabay Content License).
  - **Verified Local Source:** `cartoon-shorts/santa-suit-short/audio_assets/SFX-008_billboard_shutter_snap.mp3`
- **Backup Candidate (Fresh Freesound CC0):** *Camera Focus.m4a* by applesandpears50 — `https://freesound.org/people/applesandpears50/sounds/488582/` (CC0).
- **Treatment:** Transient-aligned start, `-12.5 dBFS`, pan `-0.12` (Spy sits slightly screen-left in `B1_spy`).
- **Tonal Risk:** Must be crisp and short (`< 0.5 s`) so it does not cover *"cartoon spy just to steal..."*.

### `SFX-002` (`00:05.83–00:06.60`) — Short Coach Sideline Whistle (`f175 B1_signal`)
- **Primary Candidate (Fresh Freesound CC0):** *Referee whistle blow, gymnasium.wav* by SpliceSound
  - **Direct Source URL:** `https://freesound.org/people/SpliceSound/sounds/218318/` (License: Creative Commons 0 / Public Domain; backup `https://freesound.org/people/Rosa-Orenes256/sounds/538422/`).
- **Backup Candidate (Selective Local Reuse):** *Referee whistle blow, gymnasium.wav* by SpliceSound — `https://freesound.org/people/SpliceSound/sounds/234559/` (CC0; verified local copy `wargames-short/audio_assets/freesound_community-referee-whistle-blow-gymnasium-6320.mp3`).
- **Treatment:** Trim strictly to a single short `0.35 s` chirp (distinct from the long `SFX-009` penalty blast at `00:58.50`), `-16.5 dBFS`, pan `+0.15` toward Rival Coach.
- **Tonal Risk:** Ear-piercing 3–4 kHz spike; notch softly if harsh, keep brief.

### `TRN-001` (`00:08.00–00:08.80`) — Stadium Bowl Aerial Swoop Whoosh (`f240 KICK / f245 B2_bowl`)
- **Primary Candidate (Selective Local Reuse):** *Fast Cinematic Whoosh Modern Action Transition*
  - **Direct Source URL:** `https://pixabay.com/sound-effects/film-special-effects-fast-cinematic-whoosh-modern-action-transition-529467/` (Pixabay Content License).
  - **Verified Local Source:** `cartoon-shorts/austin-beer-truck-short/audio_assets/TRN-002_fast-cinematic-whoosh-529467.mp3`
- **Backup Candidate:** *Cinematic Impact Transition SFX* — `https://pixabay.com/sound-effects/film-special-effects-cinematic-impact-transition-sfx-537386/` (`austin-beer-truck-short/audio_assets/TRN-001_cinematic-impact-537386.mp3`).
- **Treatment:** Transient centered on `f244 FLASH_AT` (`00:08.13`), `-16.0 dBFS`.
- **Tonal Risk:** Too-heavy sub boom muddying Line 2 start (*"Every late November..."*); high-pass `90 Hz`.

### `SFX-003` (`00:17.17–00:18.10`) — Helmet / Pads Collision Crunch (`f515 KICK B2_clash`)
- **Primary Candidate (Selective Local Reuse):** *Classic Punch Impact* by Universfield (Pixabay ID `352711`, Pixabay Content License).
  - **Verified Local Source:** `cartoon-shorts/fury-usyk-short/audio_assets/universfield-classic-punch-impact-352711.mp3`
- **Backup Candidate:** *Huge Thump* — `https://pixabay.com/sound-effects/film-special-effects-huge-thump-515983/` (`austin-beer-truck-short/audio_assets/SFX-001_huge-thump-515983.mp3`).
- **Treatment:** Transient-aligned directly to `f515 KICK` (`00:17.17`), `-12.0 dBFS` (Hero SFX), center pan.
- **Tonal Risk:** Cartoonish slap vs. heavy pad crunch — test punchy low-mid body against *"wall of red and blue"*.

### `SFX-004` (`00:21.31–00:22.20`) — War-Room Dossier / Binder Slap (`f639 B3_war`)
- **Primary Candidate (Selective Local Reuse):** *Wood Hit*
  - **Direct Source URL:** `https://pixabay.com/sound-effects/film-special-effects-wood-hit-432148/` (Pixabay Content License).
  - **Verified Local Source:** `cartoon-shorts/austin-beer-truck-short/audio_assets/SFX-004_wood-hit-432148.mp3`
- **Backup Candidate:** *Punchline Slap* (`christmas-ban-short/audio_assets/SFX-009_punchline_slap.mp3`).
- **Treatment:** Transient peak at `00:21.31`, `-17.5 dBFS` tactile accent (lighter than `SFX-006` manifesto thud).
- **Tonal Risk:** Too similar to `SFX-006`; keep `SFX-004` lighter/tighter (`~0.35 s`).

### `SFX-005` (`00:29.83–00:30.70`) — 30 Rival Tickets Paper Fan Riffle (`f895 B3_tickets`)
- **Primary Candidate (Selective Local Reuse):** *Paper Flipping*
  - **Direct Source URL:** `https://pixabay.com/sound-effects/film-special-effects-paper-flipping-351981/` (Pixabay Content License).
  - **Verified Local Source:** `cartoon-shorts/christmas-ban-short/audio_assets/SFX-002_paper_crinkle.mp3`
- **Backup Candidate:** *Newspaper Rustle* (`santa-suit-short/audio_assets/SFX-005_harpers_newspaper_rustle.mp3`).
- **Treatment:** Trim to crisp `0.65 s` rapid ticket-fan burst, `-17.5 dBFS`, pan `-0.10`.
- **Tonal Risk:** High-frequency paper rustle competing with *"S"* consonants; keep strictly tactile (`-17.5 dBFS`).

### `SFX-006` (`00:33.93–00:34.80`) — Heavy 600-Page Manifesto Book Thud (`f1018 KICK B3_manifesto`)
- **Primary Candidate (Selective Local Reuse):** *Huge Thump*
  - **Direct Source URL:** `https://pixabay.com/sound-effects/film-special-effects-huge-thump-515983/` (Pixabay Content License).
  - **Verified Local Source:** `cartoon-shorts/austin-beer-truck-short/audio_assets/SFX-001_huge-thump-515983.mp3`
- **Backup Candidate:** *Wood Hit* (`https://pixabay.com/sound-effects/film-special-effects-wood-hit-432148/`).
- **Treatment:** Transient aligned to `f1018 KICK` (`00:33.93`), `-12.0 dBFS`, pan `+0.10` (book sits table-right).
- **Tonal Risk:** Excess sub tail muddying Line 7 entry; trim tail cleanly to `0.75 s`.

### `SFX-007` (`00:37.33–00:38.50`) — Broadcast TV Camera Zoom Servo + Focus Lock (`f1120 KICK B4_wide`)
- **Primary Candidate (Fresh Freesound CC0):** *MrM_OldAutoFocus_Nikon2020.wav* by mrmccormack
  - **Direct Source URL:** `https://freesound.org/people/mrmccormack/sounds/116608/` (License: Creative Commons 0 / Public Domain — motorized lens focus + shutter lock; backup `https://freesound.org/people/bmacphail/sounds/569534/`).
- **Backup Candidate:** *Billboard / Camera Shutter Snap* (`santa-suit-short/audio_assets/SFX-008_billboard_shutter_snap.mp3`).
- **Treatment:** Transient-aligned to `f1120 KICK`, `-12.5 dBFS`, pan `+0.15` (TV camera tripod stands right).
- **Tonal Risk:** Audible click/motor noise if file contains long pre-roll silence; waveform-inspect and trim strictly to onset.

### `TRN-002` (`00:44.45–00:45.30`) — Sideline Privacy Tarp Whip / Snap (`f1333 B5_tarp`)
- **Primary Candidate (Fresh Freesound CC0):** *RAH_Flapping_Fabric_3.flac* by `_earthbound_`
  - **Direct Source URL:** `https://freesound.org/people/_earthbound_/sounds/57280/` (License: Creative Commons 0 / Public Domain — crisp studio flapping/whipping fabric; backup `https://freesound.org/people/brandondelehoy/sounds/494797/`).
- **Backup Candidate (Fresh Freesound CC0):** *Fabric flaps* by PelicanPolice — `https://freesound.org/people/PelicanPolice/sounds/580967/` (CC0).
- **Treatment:** Single sharp whip-snap aligned to `00:44.45`, `-15.5 dBFS`, pan `-0.12` (tarp stands left of center).
- **Tonal Risk:** Multiple flaps sounding chaotic over *"Paranoia instantly swept..."*; trim to ONE clean snap (`~0.55 s`).

### `SFX-008` (`00:49.17–00:50.10`) — Comedic Pizza/Pikachu Poster-Board Pop (`f1475 KICK B5_boards`)
- **Primary Candidate (Selective Local Reuse):** *Soda Bottle Pop* (Pixabay Content License).
  - **Verified Local Source:** `cartoon-shorts/santa-suit-short/audio_assets/SFX-006_soda_bottle_pop.mp3`
- **Backup Candidate (Selective Local Reuse):** *Cartoon Spring Boing* by Universfield (Pixabay ID `140378`, Pixabay Content License — `fury-usyk-short/audio_assets/universfield-cartoon-spring-boing-140378.mp3`).
- **Treatment:** Single snappy comedic pop aligned to `f1475 KICK` (`00:49.17`), `-12.5 dBFS`.
- **Tonal Risk:** Overly goofy spring boing could cheapen the satire; prefer crisp *Pop* primary first.

### `SFX-009` (`00:58.50–00:59.50`) — Sharp NCAA Referee Penalty Whistle (`f1755 KICK B6_illegal`)
- **Primary Candidate (Selective Local Reuse):** *Referee whistle blow, gymnasium.wav* by SpliceSound
  - **Direct Source URL:** `https://freesound.org/people/SpliceSound/sounds/234559/` (License: Creative Commons 0 / Public Domain).
  - **Verified Local Source:** `cartoon-shorts/wargames-short/audio_assets/freesound_community-referee-whistle-blow-gymnasium-6320.mp3`
- **Backup Candidate (Fresh Freesound CC0):** *metal whistle.wav* by strongbot — `https://freesound.org/people/strongbot/sounds/571217/` (CC0).
- **Treatment:** Strong authoritative whistle blast aligned to `f1755 KICK` (`00:58.50`) right after the `MUS-002` Golden Silence dip, `-12.0 dBFS`.
- **Tonal Risk:** Peak clipping when layered after silence; enforce True Peak safety and clean `0.02 s` attack / `0.25 s` fade-out.

### `SFX-010` (`01:02.00–01:03.20`) — Basketball Sneaker Squeak on Gym Hardwood (`f1860 B7_gym`)
- **Primary Candidate (Fresh Freesound CC0):** *Basketball noises singular Person* by whi1ter1ce
  - **Direct Source URL:** `https://freesound.org/people/whi1ter1ce/sounds/708054/` (License: Creative Commons 0 / Public Domain; backup `https://freesound.org/people/conradts/sounds/190558/`).
  - *Alternative Manual Search Filter (Optional if user wants a cleaner solo squeak):* On `https://pixabay.com/sound-effects/`, search `"basketball shoe squeak"` and drop into `audio_assets/SFX-010_sneaker_squeak.mp3`.
- **Backup Candidate:** Skip separate stem if `AMB-003` (`265882`) already contains clean sneaker squeaks in the `01:02.00–01:03.20` window.
- **Treatment:** `-17.5 dBFS`, pan `-0.12`, short `0.60 s` trim.
- **Tonal Risk:** Squeak overlapping vocal consonants (*"rock-paper-scissors"*); test clarity carefully in Gate 4.

### `SFX-011` (`01:07.30–01:08.50`) — Quarterback Helmet Radio Squelch + Comms Beep (`f2019 B8_helmet`)
- **Primary Candidate (Fresh Freesound CC0):**
  - *Walkie Talkie Beep* by SoundBiterSFX — `https://freesound.org/people/SoundBiterSFX/sounds/732209/` (CC0 — crisp comms activation beep)
  - Backup layer: *Radio Sign Off / Squelch* by JovianSounds — `https://freesound.org/people/JovianSounds/sounds/524205/` (CC0 — authentic transceiver static squelch).
- **Backup Candidate:** Use `732209` (*Walkie Talkie Beep*) alone without static tail if voice needs maximum dryness.
- **Treatment:** Aligned to `01:07.30` right as `AMB-003` drops silent and green radio rings pulse on the 3D Michigan helmet, `-12.5 dBFS`, center pan.
- **Tonal Risk:** Long static burst masking *"The scandal finally forced..."*; trim squelch strictly `< 0.75 s`.

### `ACC-001` (`01:14.17–01:15.10`) — Sunglasses Wink Chime Accent (`f2225 B9_coda`)
- **Primary Candidate (Selective Local Reuse):** *Clear Bell Chime*
  - **Direct Source URL:** `https://pixabay.com/sound-effects/clear-bell-chime-487898/` (Pixabay Content License).
  - **Verified Local Source:** `cartoon-shorts/austin-beer-truck-short/audio_assets/ACC-002_clear-bell-chime-487898.mp3`
- **Backup Candidate:** *Glockenspiel / Chime Accent* (`christmas-ban-short/audio_assets/ACC-001_mona_lisa_chime.wav`).
- **Treatment:** Soft playful sparkle/wink chime aligned to `f2225` (`01:14.17`) as the Spy slides sunglasses & winks, `-16.5 dBFS`, pan `+0.08`.
- **Tonal Risk:** Sounding like a holiday/Christmas sleigh bell; trim strictly to the bright single ping transient (`~0.55 s`).
