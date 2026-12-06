---
name: blender-bio-script
description: >-
  Write engaging long-form (5–8 min voiceover) or mid-form (2–3 min pure visual)
  animated biographical scripts for famous athletes and public figures (e.g.,
  Cristiano Ronaldo, John Cena) designed for 2D/stick-figure Blender animation.
  Avoids textbook chronological summaries using a 5-part conflict-driven
  structure, visual metaphors, balanced Blender `.blend` chapter splits,
  asset continuity sheets, and strict YouTube policy and fact-check gates.
---

# Blender Animated Biography Script Skill

Use this skill whenever writing a long-form (5–8 min) or mid-form (2–3 min silent) animated biographical script about a real public figure for Blender 2D/stick-figure storytelling.

---

## 1. Core Storytelling Rules (Anti-Textbook)

1. **Central Question, NOT Chronology:** Never write "Born in year X → joined team Y → won trophy Z." Pick **one central obsession, paradox, or turning point** (e.g., *"How did a wrestler one week away from getting fired become the face of WWE for 20 years?"*). Every scene must serve that question.
2. **The "BUT / THEREFORE" Rule:** Every chapter and major beat must connect with **BUT** (conflict/reversal) or **THEREFORE** (consequence). If two scenes only connect with *"And then..."*, cut one or rewrite the transition into a conflict.
3. **Compress Smooth Years:** Any period where the subject simply won steadily without conflict gets compressed into a **3–5 second visual montage** — never narrated in detail.
4. **Show, Don't Redundantly Narrate:** Never write narration that describes what the stick-figure character is already clearly doing on screen. Let narration carry the *hidden stakes, contrast, or irony*.
5. **One Visual Metaphor Per Chapter:** Turn internal psychology into exaggerated 2D/stick-figure visuals in Blender (e.g., public pressure = giant weights dropping on shoulders; rejection = a 5x oversized door slamming shut; financial ruin = an empty car with coins rolling out).

---

## 2. The 5-Part Narrative Structure & Balanced Blender Splits (Target: 5–8 Minutes)

Split the script into **5 narrative chapters**, mapped across **7 separate `.blend` files (~0:30 – 1:30 per file)** so no single file bloats viewport performance or render times.

### Chapter 1 — Cold Open in the Eye of the Storm (`0:00 – 0:30`) → `ch01_cold_open.blend`
- **Rule:** Drop the viewer straight into the subject's **worst crisis or sharpest paradox** — zero birth date or childhood intro.
- **Frame 0 Check:** The very first frame must be instantly legible on a phone screen (clear silhouette, clear danger/irony) and align directly with the Thumbnail concept.
- **Close the Cold Open** with the **Central Question** that pulls the viewer through the entire video.

### Chapter 2 — The Origin Scar (`0:30 – 2:00`) → `ch02_origin.blend`
- Rewind briefly to reveal **why** the subject became so obsessively driven.
- Pick only **1–2 high-contrast visual moments** (e.g., being mocked for a rural accent far from home; sleeping in an old car with a few dollars left). Skip family tree details that don't drive the main conflict.

### Chapter 3 — Three Escalating Walls (`2:00 – 5:30`) → Split into 3 `.blend` files
Divide the rise into **3 distinct mini-arcs (~1:00 – 1:15 each)**, each in its own `.blend` file and ending with a mini-hook into the next:
1. **Wall 1 — Underestimated / Rejected (`2:00 – 3:10`) → `ch03a_wall1.blend`:** They reach the door of their dream, **BUT** the gatekeepers dismiss them (too skinny, too bland, injured, benched).
2. **Wall 2 — The Crazy Pivot (`3:10 – 4:20`) → `ch03b_wall2.blend`:** **THEREFORE**, they make an extreme or unconventional move normal people wouldn't dare (e.g., improvising freestyle rap on a tour bus; sneaking back into the training pitch at night with ankle weights).
3. **Wall 3 — The Price at the Peak (`4:20 – 5:30`) → `ch03c_wall3.blend`:** Success arrives, **BUT** brings a heavier storm (booing crowds, career-threatening injury, critics declaring them finished), forcing one more reinvention.

### Chapter 4 — Return to the Storm & Climax (`5:30 – 6:45`) → `ch04_climax.blend`
- Loop back to the exact crisis teased in the Cold Open (or the defining career climax).
- Because the viewer now understands the full cost behind the moment, give this chapter the **strongest Blender camera movement, lighting shift, music swell, and SFX payoff**.

### Chapter 5 — One Resonant Proof & Closing Punch (`6:45 – 7:30`) → `ch05_payoff.blend`
- **No Wikipedia trophy list.** Choose **1 human detail or 1 unforgettable stat** that proves who they really are (e.g., granting 650+ Make-A-Wish wishes after years of being booed; being the last silhouette left on the training pitch near age 40).
- End with a short, memorable closing line (and an optional bridge to the next episode).

---

## 3. Delivery Modes & Blender Visual Direction

Choose the delivery mode before drafting:

### Mode A — Minimal Voiceover *(Recommended for 5–8 min)*
- **Word count:** Scale at **~130–150 spoken words per minute** (e.g., 5 min ≈ 650–750 words; 6 min ≈ 780–900 words; 8 min ≈ 1,050–1,200 words), leaving 30–40% breathing room for visual acting, music, and SFX.
- **Style:** Short, punchy sentences; energetic, curious, slightly deadpan on ironies.
- **TTS Formatting:** Use `...` or `—` for short pauses, blank lines for 1-second visual breaths, `ALL CAPS` for stressed words, and spell out numbers/years in English words if generating TTS. Never insert invented emotion/pause tags (`<curious>`, `[pause]`); if using Gemini TTS, use only the 13 official vocal bursts (`<argh>`, `<breath>`, `<cackle>`, `<cheer>`, `<chuckle>`, `<cough>`, `<cry>`, `<gasp>`, `<groan>`, `<laugh>`, `<pant>`, `<sigh>`, `<yawn>`), sparingly.

### Mode B — Pure Visual / No Voiceover *(Best for 2–3 min single-chapter stories)*
- **Pacing:** Fast visual beats (2–4 seconds per shot) so the video never resembles a static slideshow.
- **Diegetic Storytelling First:** Communicate time, location, and stakes through **in-world props** (e.g., flipping wall calendars, stadium scoreboards, jersey numbers, empty wallets, car dashboards) rather than floating text.
- **On-Screen Text (Last Resort Only):** If a visual prop cannot clarify the context, use strictly minimalist markers (**2–4 words max**, e.g., `Age 15`, `2002 • Tour Bus`). Never put full sentences on screen.
- **Sound Design:** Every beat must specify concrete **SFX** (whistle, heartbeat, crowd roar, gym clank, bell ring) to carry narrative momentum.

### Blender 2D / Stick-Figure Camera Rules
In every `Blender Visual` note, use concise, rig-safe direction:
- **Shot Size:** Always tag `WS` (Wide Shot), `MS` (Medium Shot), or `CU` (Close-Up).
- **Silhouette & Angle Safety:** Keep camera angles readable for 2D/Grease Pencil/flat-rig characters (front, 3/4, or clean side profile). Avoid extreme oblique or top-down angles that expose 2D rig flatness or muddy the stick-figure silhouette.
- **Camera Moves:** Stick to purposeful moves (`Slow Push-In`, `Whip Pan`, `Handheld Shake`, `Static Lock`) tied to emotional beats.

---

## 4. YouTube Policy, Fact-Check & Legal Safety Gate (Mandatory)

Check every script against these 5 rules before locking it:

1. **Zero-Hallucination Fact-Check Table:** List every key date, stat, and event at the top of `SCRIPT.md`.
   - Cite reputable press/biographical sources **only if verified via live search or user-provided material**.
   - If writing from memory without live verification, **NEVER invent a source name or guess a stat** — explicitly tag the line `[UNVERIFIED — CHECK BEFORE RECORDING]`.
   - For widely told anecdotes without absolute proof, use neutral phrasing (*"as the story goes"*, *"reportedly"*). Never invent scandals, crimes, or fake quotes.
2. **Original Expression:** Write 100% original prose. Never copy sentences or structure from a single book, documentary, or rival YouTube video.
3. **No Celebrity Voice Cloning:** Always use an independent narrator voice (or silent mode). Never clone the celebrity's voice with AI.
4. **Logo-Free Stylized Visuals:** In the Asset Sheet, Blender scene notes, and Thumbnail Briefs, specify **recognizable color palettes** (e.g., red kit, white kit, denim shorts) while **explicitly omitting copyrighted logos** (football club crests, WWE logos, Nike/Adidas marks, sponsor badges).
5. **Clean Audio Only:** Specify only licensed/CC0/YouTube Audio Library tracks and SFX. Never reference copyrighted entrance themes or broadcast clips. Never tie the celebrity's likeness to a sponsor read or merch pitch.

---

## 5. Required Output Format (`SCRIPT.md`)

Always output the completed script using this exact structure:

```markdown
# [Working Title]
- **Subject:** [Name]
- **Target Duration:** [e.g., 6–7 min]
- **Mode:** [Minimal Voiceover / Pure Visual]
- **Central Question:** [1 sentence]
- **Blender Chapter Split:** `ch01_cold_open.blend`, `ch02_origin.blend`, `ch03a_wall1.blend`, `ch03b_wall2.blend`, `ch03c_wall3.blend`, `ch04_climax.blend`, `ch05_payoff.blend`

## Packaging (Title & Thumbnail Brief)
- **Title Options (2–3):** [Curiosity-driven, aligned with Central Question]
- **Thumbnail Concept (Synced with Frame 0):** [High-contrast stick-figure visual, clear emotion/irony, 0–3 words max, 100% logo-free]

## Verified Facts & Sources
- [Year / Event / Stat] — [Verified Source OR `[UNVERIFIED — CHECK BEFORE RECORDING]`]

## Asset & Continuity Sheet (Cross-File Blender Reference)
- **Character Variants:** [e.g., `Subject_Young` (thin rig, oversized tee), `Subject_Peak` (broad shoulders, headband)]
- **Logo-Free Outfits by Era:** [e.g., Era 1: plain green-white kit; Era 2: plain red kit; Era 3: plain white kit]
- **Reusable Hero Props:** [e.g., old sedan, giant iron weights, oversized wooden door, microphone]
- **Lighting & Color Mood:** [e.g., Ch1/Ch4: stormy blue + hard rim light; Ch2: warm muted sepia; Ch5: golden spotlight]

---

## Chapter 1: [Title] (`0:00 – 0:30`) — `ch01_cold_open.blend`
**Visual Metaphor:** [Concrete Blender visual idea]

### Beat 1.1 (`0:00 – 0:08`) — Frame 0 Hook
- **Blender Visual:** [`WS/MS/CU` + rig-safe angle, character pose/action, camera move, logo-free outfit]
- **SFX / Music:** [Specific copyright-safe sound cue + mood]
- **VO / Diegetic Cue:** [Spoken line (Mode A) OR in-world prop / 2–4 word marker (Mode B)]

...
```

---

## 6. Final Self-Audit Before Delivery

- [ ] Does Frame 0 make immediate visual sense on a phone screen and align with the Thumbnail Brief?
- [ ] Is every `.blend` file kept under ~1.5–2 minutes (with Chapter 3 properly split into `ch03a`, `ch03b`, `ch03c`)?
- [ ] Does every chapter transition pass the **"BUT / THEREFORE"** test (zero *"And then..."* chains)?
- [ ] Does every chapter include at least **1 exaggerated stick-figure visual metaphor**?
- [ ] Are all smooth/uneventful years cut or compressed into a ≤5s montage?
- [ ] Is the `Asset & Continuity Sheet` complete so outfits, rigs, and props stay consistent across `.blend` files?
- [ ] Are all unverified facts tagged `[UNVERIFIED — CHECK BEFORE RECORDING]`, logos stripped, and audio cues 100% copyright-safe?
