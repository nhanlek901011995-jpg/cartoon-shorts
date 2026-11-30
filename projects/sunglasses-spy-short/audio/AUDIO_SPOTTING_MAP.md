# Audio Spotting Map — SunglassesSpyShort ("The Sunglasses Spy")

## Project Inputs & Pipeline Contract

- **Project Folder:** `cartoon-shorts/sunglasses-spy-short/`
- **Narration Audio:** `cartoon-shorts/sunglasses-spy-short/voice/voice.wav` (`78.16 s`, `2345` frames @ `30 fps`, 14 lines in `voice/lines.json`)
- **Authoritative Visual Timing:** `cartoon-shorts/remotion-app/src/videos/sunglasses-spy/story.ts` (continuous 1-shot 3D world, 27 camera glides, 6 impact `KICKS`)
- **Publishing Platform & Rights:** YouTube Shorts (monetized). Strictly prioritize **YouTube Studio Audio Library** for Music Beds (`MUS-xxx`) to avoid Content ID claims, and **Pixabay (CC0 / Pixabay License)** or **Freesound (CC0)** for Ambience (`AMB-xxx`), Hero/Support SFX (`SFX-xxx`), Transitions (`TRN-xxx`), and Accents (`ACC-xxx`). Zero AI-generated or synthetic audio.
- **Remotion Delivery Workflow:** Store acquired stems in `cartoon-shorts/sunglasses-spy-short/audio_assets/`, cue/mix configuration in `cartoon-shorts/sunglasses-spy-short/audio/`, and export final `mix.wav` (`-16` to `-12.5 LUFS`, `<= -1.0 dBTP`) into `cartoon-shorts/remotion-app/public/sunglasses-spy/mix.wav`.

---

## Global Audio Strategy

1. **Frame-0 Musical Hook (`MUS-001`):** Start an upbeat, driving, slightly quirky spy-caper / college sports brass-and-percussion bed at Frame 0 (`00:00.00` to `01:18.16`, single continuous master track >= 90s, zero looping) to lock viewer attention in the first second.
2. **Spatial Contrast (Exterior Stadium vs. War Room vs. Gym vs. Helmet):** Alternate between open stadium crowd washes (`AMB-001`, `AMB-002`, `AMB-004`), dry interior contrast (War Room `00:21.31–00:36.52`, Helmet Radio `01:07.28–01:10.50`), and reverberant indoor gym hall (`AMB-003`) so each zone feels physically distinct without relying on clutter.
3. **Narration Intelligibility First:** All music and crowd layers duck cleanly underneath the fast-paced narration (`92%` voiced density).
4. **Golden Silence Dip (`MUS-002`):** Pull music and stadium ambience down sharply for `0.70 s` right before Line 11's punchline (*"Unluckily for Michigan..."*) to make the NCAA whistle reveal land hard.

---

## Beat-by-Beat Creative Breakdown

### Beat 1 — Hook: Sideline Spy Filming Signals (`00:00.00–00:08.16` | `f0–f245`)
- **Narration & Visual Summary (Line 1):** *"Two rival universities hated each other so much that an assistant disguised himself like a cartoon spy just to steal the other team's hand signals."* Camera opens on the Big House sideline (`B1_open`), pushes in on the Sunglasses Spy filming with a smartphone (`B1_spy` @ `f95` / `00:03.17`), swings to the gesturing Rival Coach (`B1_signal` @ `f175` / `00:05.83`), then punches (`f240` KICK + `FLASH_AT` `f244`) into the stadium reveal.
- **Emotional / Informational Function:** Immediate comedic intrigue — establish espionage absurdity inside a roaring rivalry stadium within 3 seconds.
- **Active Layers:** Narration + `MUS-001` (Spy/Sports groove) + `AMB-001` (Stadium crowd murmur) + `SFX-001` (Phone camera click/record beep @ `00:03.17`) + `SFX-002` (Short coach whistle @ `00:05.83`) + `TRN-001` (Swoop whoosh @ `00:08.00`).
- **Silence / Restraint:** Keep `AMB-001` low (`-24 dBFS` or lower under voice) so the opening hook words are crystal clear; keep `SFX-002` short and dry so it does not trample *"hand signals"*.
- **Risks:** Phone beep + whistle + whoosh firing within 5 seconds could sound busy if gains are too hot; trim strictly to crisp transients.

### Beat 2 — "The Game" 120+ Yrs & 110,000 Big House Clash (`00:08.16–00:21.31` | `f245–f639`)
- **Narration & Visual Summary (Lines 2–3):** *"Every late November, Michigan and Ohio State collide... One hundred ten thousand fans pack The Big House in a wall of red and blue, with a twelve-team playoff ticket on the line."* Camera rises over the packed 2-tier bowl (`B2_bowl` @ `f245`), swoops onto midfield (`B2_swoop` @ `f355`), and frames QB #2 vs. QB #1 colliding/facing off (`B2_clash` @ `f474`, `KICK` @ `f515` / `00:17.17`, `B2_clash_cu` @ `f555`).
- **Emotional / Informational Function:** Scale up the stakes from quirky spy gag to massive 110,000-fan playoff showdown.
- **Active Layers:** Narration + `MUS-001` + `AMB-001` (Swells slightly on 110,000 bowl wide, then settles) + `SFX-003` (Helmet/pads collision crunch @ `00:17.17`).
- **Silence / Restraint:** Let `AMB-001` breathe briefly between Line 1 and Line 2 (`8.16–8.32`), then duck smoothly under Line 3. No repetitive cheer bursts.
- **Risks:** Heavy stadium crowd roar shares midrange frequencies with male/narrator vocal chest tone — apply high-pass/low-shelf hygiene if needed in mix.

### Beat 3 — War Room: 30-Game Spy Ring & 600-Page Manifesto (`00:21.31–00:36.52` | `f639–f1096`)
- **Narration & Visual Summary (Lines 4–6):** *"To crack the code, Michigan staffer Connor Stalions built the funniest spy ring... bought tickets to over thirty rival games... wrote a six-hundred-page manifesto..."* Camera glides inside the War-Room table (`B3_war` @ `f639`, `B3_war_cu` @ `f715`, `B3_scouts` @ `f793`, `B3_tickets` @ `f895`, `B3_manifesto` @ `f996`, `KICK` @ `f1018` / `00:33.93`).
- **Emotional / Informational Function:** Comedic mastermind montage — tactile paper/dossier escalation culminating in the oversized 600-page manifesto drop.
- **Active Layers:** Narration + `MUS-001` + `SFX-004` (Binder/folder slap @ `00:21.31`) + `SFX-005` (Paper ticket fan riffle @ `00:29.83`) + `SFX-006` (Heavy manifesto book thud @ `00:33.93`).
- **Silence / Restraint:** **Intentional drop of stadium ambience (`AMB-001` ends at `00:21.31`)** to signal stepping indoors into the War Room and give comedic dryness to the paper/book props.
- **Risks:** Three paper/book SFX in 15 seconds — ensure distinct timbres (folder slap vs. crisp ticket flutter vs. deep heavy book thud).

### Beat 4 — Caught on Live TV (`00:36.52–00:44.45` | `f1096–f1333`)
- **Narration & Visual Summary (Line 7):** *"Then TV cameras caught the ultimate disguise: a mysterious guy in dark sunglasses, a goatee, and rival gear standing right on another team's sideline."* Camera cuts/glides to TV Sideline (`B4_wide` @ `f1096`, `KICK` @ `f1120` / `00:37.33`, `B4_cu` @ `f1185`, `B4_spy_zoom` @ `f1260`) as golden-hour sun hits and TV camera zooms in on the Spy.
- **Emotional / Informational Function:** Busted! Comedic reveal of the disguised spy caught red-handed on national broadcast.
- **Active Layers:** Narration + `MUS-001` + `AMB-002` (Outdoor stadium sideline crowd hum starting at `00:36.52`) + `SFX-007` (TV broadcast camera servo zoom whir + tally click @ `00:37.33`).
- **Silence / Restraint:** Keep `SFX-007` snappy (`~1.0 s`) so it sits neatly on *"Then TV cameras caught..."* without muddying *"ultimate disguise"*.
- **Risks:** Overly loud mechanical servo sound could feel sci-fi; keep it authentic broadcast-lens zoom / shutter tone.

### Beat 5 — Paranoia: Tarps, Pizza & Pikachu Boards (`00:44.45–00:53.65` | `f1333–f1609`)
- **Narration & Visual Summary (Lines 8–9):** *"Paranoia instantly swept college football. Coaches hid behind giant sideline tarps and flashed absurd poster boards—giant slices of pizza, cartoon Pikachus, random memes—just to confuse any spy's camera."* Camera whips to `PARANOIA_ORIGIN` (`B5_tarp` @ `f1333` / `00:44.45`, `B5_pizza` @ `f1395`, `B5_boards` @ `f1455`, `KICK` @ `f1475` / `00:49.17`, `B5_decoy` @ `f1530`).
- **Emotional / Informational Function:** Escalating absurdity — rapid-fire visual comedy of coaches hiding behind tarps and waving meme boards.
- **Active Layers:** Narration + `MUS-001` + `AMB-002` + `TRN-002` (Tarp snap / whip whoosh @ `00:44.45`) + `SFX-008` (Comedic poster-board pop/flip @ `00:49.17`).
- **Silence / Restraint:** Resist adding separate pops for every board (pizza, Pikachu, memes); use **one** well-placed Hero SFX (`SFX-008`) at the `KICK` (`00:49.17`) to represent the absurd board flip cleanly.
- **Risks:** Rapid narration phrasing across Line 9 leaves little gap — keep `SFX-008` concise (`< 0.8 s`).

### Beat 6 — Deadpan Legal vs. Illegal Double Line (`00:53.65–01:01.60` | `f1609–f1848`)
- **Narration & Visual Summary (Lines 10–11):** *"Luckily for the spies, reading signs live during a game was technically legal. Unluckily for Michigan, sending a disguised camera crew to thirty stadiums definitely wasn't."* Camera frames deadpan midfield standoff (`B6_legal` @ `f1609`, `B6_illegal` @ `f1713`, `KICK` @ `f1755` / `00:58.50`).
- **Emotional / Informational Function:** Deadpan comedic setup-and-reversal ("technically legal" -> "definitely wasn't").
- **Active Layers:** Narration + `MUS-001` + `AMB-002` + `MUS-002` (**Golden Silence Dip** `00:56.50–00:57.20`) + `SFX-009` (Sharp referee penalty whistle & flag thud @ `00:58.50`).
- **Silence / Restraint:** **Rule 16 Golden Silence Dip (`MUS-002`)** rapidly drops `MUS-001` and `AMB-002` right after *"technically legal"* (`00:56.50–00:57.20`), letting *"Unluckily for Michigan..."* hit dead silence before music returns and the penalty whistle (`SFX-009`) slams at `00:58.50`.
- **Risks:** Ensure dip fade-out/fade-in (`0.2 s`) has zero clicks or pops.

### Beat 7 — Rock-Paper-Scissors Roaring Gym Analogy (`01:01.60–01:07.24` | `f1848–f2017`)
- **Narration & Visual Summary (Line 12):** *"Think of sideline play-calling like playing rock-paper-scissors across a roaring gym, except someone in the stands is filming your hands in slow motion."* Camera glides into the Gym Diorama (`B7_gym` @ `f1848`, `B7_gym_rps` @ `f1935`).
- **Emotional / Informational Function:** Playful, relatable analogy inside a lively indoor high-school gym.
- **Active Layers:** Narration + `MUS-001` + `AMB-003` (Indoor gym crowd murmur replacing outdoor stadium `AMB-002`) + `SFX-010` (Basketball sneaker squeak on court @ `01:02.00`).
- **Silence / Restraint:** Avoid artificial slow-motion pitch-down warps that distract from narration; let crisp sneaker squeak + indoor gym acoustic establish the space naturally.
- **Risks:** Stacking `AMB-002` and `AMB-003` — crossfade cleanly at `01:01.60` so stadium outdoor air never bleeds into the indoor gym.

### Beat 8 — 2024 NCAA Fix: Helmet Radios (`01:07.28–01:10.50` | `f2018–f2115`)
- **Narration & Visual Summary (Line 13):** *"The scandal finally forced the NCAA to put radios inside quarterbacks' helmets."* Camera pushes into the Helmet Radio diorama (`B8_helmet` @ `f2018` / `01:07.27`, `B8_earpiece` @ `f2068`) with pulsing green radio rings on the 3D helmet ear hole.
- **Emotional / Informational Function:** Crisp technological resolution — modern comms end the analog signal-stealing era.
- **Active Layers:** Narration + `MUS-001` + `SFX-011` (Radio squelch + crisp comms beep @ `01:07.30`).
- **Silence / Restraint:** **Drop crowd ambience (`AMB-003` ends at `01:07.24`)** so the helmet radio static/chirp reads intimately in close-up.
- **Risks:** High-pitched radio tone overlapping spoken consonants; keep beep pitch clean and brief.

### Beat 9 — Callback Coda: Pizza Signs & Sunglasses Wink (`01:10.53–01:18.16` | `f2116–f2345`)
- **Narration & Visual Summary (Line 14 + tail):** *"Yet every November inside The Big House, coaches still wave giant pizza signs—because in The Game, nobody trusts a pair of sunglasses."* Camera sweeps back to `PARANOIA_ORIGIN` (`B9_pizza` @ `f2116`) and finishes with the Sunglasses Spy winking in MCU (`B9_coda` @ `f2225` / `01:14.17`).
- **Emotional / Informational Function:** Satisfying full-circle callback button and clean ending.
- **Active Layers:** Narration + `MUS-001` + `AMB-004` (Warm stadium crowd coda returning at `01:10.53`) + `ACC-001` (Sunglasses flick/click + playful wink ding @ `01:14.17`).
- **Silence / Restraint:** Clean `~1.0 s` musical & ambient tail-out from `01:17.00` to `01:18.16` after the final word (*"sunglasses"*) finishes at `01:16.96`.
- **Risks:** Abrupt cut at `78.16 s` — ensure `MUS-001` and `AMB-004` end with a smooth natural fade-out before frame `2345`.
