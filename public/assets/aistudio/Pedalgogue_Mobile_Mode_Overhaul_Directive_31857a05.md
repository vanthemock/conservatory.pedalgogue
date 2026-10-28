# Pedalgogue — Unified Trainer Mode & Next-Gen Ear Training Redesign Directive

**Target Application:** [Pedalgogue Live Suite (`Trainer` Mode)](https://pedalgogue.mickholdsworth.com/)  
**Reference Artifacts:** `Ear Training App Feature Spec.md` (Attached PRD) · [Pedalgogue Trainer Mode System Architecture & Spec](https://docs.google.com/document/d/10UgkCT392YtMfQjWBa4L2AFpDGpd3I4rrhRhqmygnm0/edit?usp=drivesdk&ouid=110147681088193683983) · [Pedalgogue UI & Copy Audit](https://docs.google.com/document/d/118k-u7pHEUrvttJ4_NgBQvw2CL8bueH-CKUJfpqi-p0/edit?usp=drivesdk&ouid=110147681088193683983) · [Pedalgogue Core Source](https://drive.google.com/file/d/1yLLhGEpO4D4uWo6AUqix3gDV6J-PGfzn/view?usp=drivesdk)  
**Objective:** Single, unified architectural and UX directive to:
1. **Streamline & Modernize the Global Trainer Shell** (promoting `Applied Steel` to Track 1 Default, eliminating triple-rendered curriculum matrices, removing redundant toolbars/copy, and strictly enforcing wrap-safe `flex-wrap` headers with **zero horizontal scrollbars**).
2. **Completely Redesign & Reimplement `Ear Training` Mode** based on the attached **Relative Pitch & Ear Training PRD**—integrating its 4 progression modes (`Classic`, `Easy`, `Arcade`, `Custom/Programs`), **11 core drill engines**, **5-star accuracy + latency gating**, **Theory Wizard audition popovers**, and **multi-timbre audio banks** directly with Pedalgogue's existing **`Slim Neck` Fretboard Cabinet**, **Inline Pedal Bay**, and **Dual SVG Selector Wheels**.
3. **Deliver All New `Applied Steel` & Cross-Mode Enhancements** (`🏷 Grip Chord ID` with Circle-of-Fifths Root Wheel + Quality Wheel + implied bass roots, 3–4 note viable grips in `🧭 Same-Fret Pivots`, global `[ ↕ Slim Neck ]` across all 8 modes, and silent note deselection in `Grip Lab`).

## 1. Core Design Principles & Zero-Clutter UI Rules

To prevent the new 200+ drill curriculum and 11 question engines from re-introducing screen bloat, enforce these five architectural rules across the entire implementation:

1. **Zero Redundant Copy or Self-Describing Paragraphs:**
   - Never print 30-word instructional subtitles under module headers or inside active question cards. Every question prompt must be a single high-contrast badge (`<= 8 words`, e.g., **`Eb  ↑ M6  =  ?`** or **`Identify Interval (Harmonic)`**).
2. **Strict State-Machine View Isolation (`Hub View` $\leftrightarrow$ `Active Gameplay View` $\leftrightarrow$ `Results & Ledger View`):**
   - **Never render the Active Gameplay Arena alongside the Chapter Hub or Scoreboard.** Launching a drill immediately replaces the curriculum browser with a focused, zero-scroll gameplay screen; finishing or clicking `[ ← Back ]` returns cleanly to the Hub or Results screen.
3. **Every Ear Training Question Maps to the `Slim Neck` Fretboard Diagram:**
   - Instead of treating Ear Training as an abstract, disembodied audio quiz, use Pedalgogue's **`Slim Neck` Fretboard Cabinet** (`C6`, `E9`, or `U12`) on every drill:
     - **During Prompt:** Highlight the **Anchor Pitch / Tonic Root** on the neck (with target notes masked as `?`, or optional neck-hide for pure blind listening).
     - **On Answer Submission:** Immediately illuminate the exact **interval dyad, chord grip (with active pedal pulls), inversion bass note (`[B]`), 5-fret scale pocket, or melodic phrase** directly on the fretboard diagram!
4. **Reuse Unified Input Components Across `Applied Steel` and `Ear Training`:**
   - Share the **Circle-of-Fifths Root / Note Wheel + Accidental Ring (`♭♭, ♭, ♮, ♯, ♯♯`)**, the **Dynamic Quality Wheel**, and the **Synchronized Keyboard Text Input** across `Grip Chord ID`, `Interval Spelling`, `Chord Spelling`, `Scale Spelling`, and `Melodic Dictation`.
5. **Wrap-Safe Responsive Layouts (Zero Horizontal Scrollbars on Headers/Toolbars):**
   - Use `flex-wrap` and responsive CSS Grids (`grid-template-columns: repeat(auto-fit, minmax(...))`) on all headers, mode bars, and answer matrices—never `overflow-x: auto` on toolbars.

## 2. Global & Cross-Mode Enhancements (`Slim Neck` & `Grip Lab`)

### 2.1 Global `[ ↕ Slim Neck ]` Toggle Across All 8 Workstation Modes
- Expose the **`[ ↕ Slim Neck ]`** toggle button permanently inside the **global Fretboard Cabinet header bar** (next to `BOTH | NOTES | ROLES`, `12F | 24F`, and `▲ Hide / ▼ Show`) across **all 8 modes** (`Chords`, `Scales`, `Grip Lab`, `Progression Lab`, `Picking Drills`, `Trainer`, `Chart Writer`, `Tab Writer`).
- Persist `appState.isSlimNeck` in `localStorage` (`pedalgogue_slim_neck`) and auto-enable `Slim Neck` inside `Trainer` and `Tab Writer` so the Fretboard Cabinet (`~180px` tall) and active arena fit comfortably in one viewport.

### 2.2 `Grip Lab`: Sound Notes ONLY on Selection, Never on Deselection
- In `Grip Lab` (`appState.mode === 'gripanalyzer'`), update the fretboard cell click handler so `soundEngine.playNote(...)` is called **only when adding/selecting a cell** (`selectedStrings[s] !== f`). When clicking an already-selected cell to remove it (`delete selectedStrings[s]`), execute the removal **silently**.

## 3. Redesigned Trainer Top-Level Navigation & Progression Architecture

When entering **Trainer**, present a clean, wrap-safe **Top Studio Bar** with **`🎸 Applied Steel`** as the default primary track, alongside the redesigned **`🎧 Ear Training`** modes and a single **`[ ▶ Continue ]`** quick-resume pill:

```
+-----------------------------------------------------------------------------------+
| [🎸 Applied Steel] [🎧 Ear: Classic] [🌱 Ear: Easy] [⚡ Arcade Blitz] [🎛 Custom]  |
| [▶ Continue: Ch 4.2 · m3 vs M3 (38/45 ★)]     [🔊 Timbre: Rhodes ▾] [⚙ Options ▾] |
+-----------------------------------------------------------------------------------+
```

### 3.1 The Five Unified Trainer Operating Modes

| Mode Tab | Purpose & Pedagogical Structure | Scoring, Gating & Persistence |
| :--- | :--- | :--- |
| **1. `🎸 Applied Steel` *(Default Focus)*** | **7 Instrument-Applied Pedal Steel Drills** organized into **4 Progressive Tiers** (`Neck Geography`, `Copedent Mechanics`, `Grips & Engraving`, `Stationary-Bar Pivots`). Directly drives the `Slim Neck` Blind Fretboard and Inline Pedal Bay. | Supports both **Standard Rounds** (`10–50 Qs`), **5-Star Latency Evaluation**, and **Timed Blitz (`1m–5m`)** per Tier or per individual drill pill. |
| **2. `🎧 Ear: Classic` *(Guided Mastery)*** | **4 Sequential Levels · 28 Thematic Chapters · 150+ Progressive Drills** (Level 1: *Diatonic & Chromatic Intervals* $\rightarrow$ Level 2: *Compound Intervals, Triads & Inversions* $\rightarrow$ Level 3: *36 Chords & 28 Scales/Modes* $\rightarrow$ Level 4: *Functional Harmony, Progressions & Melodic Dictation*). | **5-Star Mastery Gate (Accuracy + Latency):** Must earn **$\ge 3 / 5$ Stars (`★★★☆☆`)** on every drill in Chapter $N$ to unlock Chapter $N+1$. Earning `★★★★★` requires $\ge 95\%$ accuracy under calibrated latency thresholds (`< 1.8s` avg). |
| **3. `🌱 Ear: Easy` *(Onboarding Ramp)*** | **12 Progressive Chapters · 50+ Scaffolding Drills.** Isolates pitch direction (`High vs Low`), relative interval width (`Wider vs Narrower`), small diatonic steps (`m2/M2/m3/M3`), and open `Maj/Min` triads with generous time thresholds. | Unlocked from Chapter 1; 3-star progression gate per chapter with visual fretboard distance guides enabled by default. |
| **4. `⚡ Arcade Blitz` *(High-Speed Reflex)*** | **21 Curated High-Speed Challenge Drills** across both `Ear Training` and `Applied Steel` (plus 1m/2m/3m/5m countdown blitzes). Continuous rapid-fire prompts under a per-question countdown bar with **consecutive-streak multipliers (`1× → 2× → 4× → 8×`)**. | Logs high scores, max streaks, and Questions Per Minute (QPM) to the local & shareable **Arcade Leaderboard**. |
| **5. `🎛 Custom & Programs` *(Sandbox & Teacher Builder)*** | **A. Quick Custom Sandbox:** 1-screen filter pills to isolate any custom combination of intervals, chords, inversions, scales, playback directions, or Applied Steel mechanics.<br>**B. Custom Program Authoring & Class Sharing:** Build structured curricula (up to **20 Chapters × 20 Drills** with custom star/latency rules), exportable via **Shareable URL Hash, QR Code, or Class Code/JSON**, with a **Student Roster / Heatmap Import** view for instructors. | Persists custom programs in `localStorage` and encodes full curriculum definitions into compressed URL hashes (`#program=...`) or downloadable `.json` files. |

### 3.2 Chapter Hub & Interactive "Theory Wizard" Audition Cards

To eliminate the old 650-word wall of text while providing rich pedagogical scaffolding:
1. **Compact Chapter Accordion Grid (Desktop 2-Pane Split / Mobile 1-Column):**
   - **Left Pane (or Top Bar on Mobile):** Level switcher (`Lv 1`–`Lv 4`) + scrollable list of the 28 Chapters showing chapter title, lock state (`🔒` / `✓`), and star tally (`38 / 45 ★`).
   - **Right Pane (Active Chapter Hub):** Displays the Chapter's 5–7 progressive drill rows (e.g., `4.1: m3 Ascending`, `4.2: M3 Ascending`, `4.3: m3 vs M3 Asc/Desc`, `4.4: m3 vs M3 Harmonic`) with each drill's best stars (`★★★★☆`), best latency (`1.1s`), and **`[ ▶ Play ]`** button.
2. **Integrated Theory "Wizard" & Sound Audition Popover (`[ 📘 Theory & Audition ]`):**
   - At the top of every Chapter Hub card sits a single **`[ 📘 Theory Primer & Audition ]`** button.
   - Clicking it expands a compact **Interactive Audition Card** displaying the exact items tested in that chapter—showing semitone distances (`m3 = 3 st`, `M3 = 4 st`), chord formulas (`1 – ♭3 – 5 – ♭7`), or scale degrees alongside **1-tap `🔊 Audition` buttons**.
   - Tapping any `🔊 Audition` pill plays the interval/chord/scale and **simultaneously lights up its exact geometry and pedal pulls on the `Slim Neck` Fretboard Cabinet above**!

## 4. Specification of All 11 Ear Training Drill Engines (Fretboard-Integrated)

Every drill module below runs inside the unified **Active Gameplay Arena** and integrates directly with the **`Slim Neck` Fretboard Cabinet** and **Pedal Bay**:

| # | Drill Module | Audio & Visual Prompt Mechanics | Answer Input UI | Fretboard Diagram Integration (`Slim Neck`) |
| :--- | :--- | :--- | :--- | :--- |
| **3.1** | **Interval Recognition** *(24 Intervals: Unison to M15 / 2 Octaves)* | Plays 2 pitches: **Melodic Asc (`↑`)**, **Melodic Desc (`↓`)**, **Harmonic (`‖`)**, or **Pedal Bend Gliss (`↗`)**. Includes a **`[ 🎶 Break Interval ]`** button during harmonic prompts to replay the two notes sequentially. | Wrap-safe grid of standard interval pills (`m2`, `M2`, `m3`, `M3`, `P4`, `TT`, `P5`, `m6`, `M6`, `m7`, `M7`, `P8` .. `M15`), scoped to active drill pool. | Marks the anchor note on the `Slim Neck` during prompt; on answer, illuminates the 2nd note (showing both same-string fret span and adjacent-string dyad grab). |
| **3.2** | **Interval Comparison** *(Relative Distance)* | Plays **Interval/Pair A**, pauses `400ms`, then plays **Interval/Pair B**. | 2- or 3-pill selector: `[ A is Wider ]` · `[ Equal ]` · `[ B is Wider ]` (or `Higher` vs `Lower` in Easy Mode). | Illuminates Span A (cyan) vs Span B (amber) on the `Slim Neck` upon submission. |
| **3.3** | **Interval Spelling** *(Mental Construction)* | **Silent visual prompt** displaying starting pitch + directional interval badge: **`[ Eb ]  ↑ M6  =  [ ? ]`**. Plays confirmation audio on answer. | **Circle-of-Fifths Note Wheel (`C..F♯`) + Accidental Ring (`♭♭, ♭, ♮, ♯, ♯♯`)** or direct keyboard typing (`C`, `Eb`, `F##`). | Highlights `Eb` on the `Slim Neck`; upon submission, illuminates `C` (`↑ M6`) and plays the interval. |
| **3.4** | **Chord Quality Recognition** *(36 Chord Types)* | Plays **Block Harmonic**, **Arp `↑`**, **Arp `↓`**, or **Hybrid (`Arp → Block`)** across 36 chord types: Triads (`Maj, m, dim, aug, sus2, sus4`), 7ths (`7, Maj7, m7, dim7, m7♭5, m(Maj7), Maj7♯5, 7♯5`), Extended/Altered (`9, add9, m9, Maj9, 11, 13, 7♭9, 7♯9, 7♯11, 7♭13, m7♭9♭13, 7♭9♭13, 7sus4`). Includes `[ 🎶 Arpeggiate ]` deconstruct replay. | **Dynamic Chord Quality Wheel** or wrap-safe categorized pill matrix with customizable shorthand (`m7b5` vs `ø7`, `Maj7` vs `Δ7`). | On answer, illuminates a **playable 3- or 4-string grip and its active pedal/lever pulls** on the `Slim Neck` for the heard chord! |
| **3.5** | **Chord Inversion Recognition** *(Close & Open Voicings)* | Plays Triads and 4-note 7th chords in close or open voicings. | Segmented selector: `[ Root Pos ]` · `[ 1st Inv ]` · `[ 2nd Inv ]` · `[ 3rd Inv ]` (optionally paired with Quality selector). | Highlights the inversion grip on the `Slim Neck` with the **`[B]` Bass Anchor Ring** on the lowest sounding string. |
| **3.6** | **Chord Spelling** *(Harmonic Construction)* | Visual badge: **`Spell: [ Ab m7♭5 ]`** with sequential pitch slots (`[ 1: ? ] [ ♭3: ? ] [ ♭5: ? ] [ ♭7: ? ]`). | Sequential entry via **Note Wheel + Accidentals (`♭♭..♯♯`)** or keyboard typing. | Highlights misspelled notes in **bold red** (`#ef4444`) vs correct in **green**, provides **`[ 🔊 Hear Yours vs. Target ]`** audio buttons, and maps the chord tones onto the `Slim Neck`. |
| **3.7** | **Scale & Mode Recognition** *(28 Scale Systems)* | Plays scale **Ascending**, **Descending**, or in **Randomized Permutation** (non-overlapping) across 28 scales: *Diatonic (7)*, *Melodic Minor (7)*, *Harmonic Minor (7)*, and *Symmetrical/World (7: Maj/Min Pentatonic, Blues, Whole Tone, H-W / W-H Dim, Hungarian Minor, Double Harmonic)*. | Categorized pill matrix grouped by parent family (scoped to the active drill's candidate scales). | On answer, illuminates the **5-Fret Scale Pocket** and pedal pulls for that exact scale on the `Slim Neck`! |
| **3.8** | **Scale Spelling** *(Theoretical Scale Construction)* | Visual badge: **`Spell: [ Bb Mixolydian ]`** with sequential degree slots (`1` through `7`). | Sequential entry via **Note Wheel + Accidentals** or keyboard typing. | Lights up each scale degree live inside the `Slim Neck` 5-fret pocket as typed; flags enharmonic spelling errors in red on submit. |
| **3.9** | **Melodic Dictation** *(3 to 8 Note Transcription)* | Plays a monophonic 3–8 note melody anchored to the active key/scale pool. | Horizontal transcription slots (`[ 1 ] [ 2 ] .. [ N ]`) populated via **Note Wheel / Scale Degree Pad OR by clicking frets directly on the `Slim Neck`**! | Clicking any note slot after submission replays that pitch in isolation and flashes its exact string/fret cell on the `Slim Neck`. |
| **3.10** | **Functional Harmony: Chords & Degrees** | Plays an establishing **`I – IV – V – I` cadence**, brief silence, then an isolated target pitch or chord within the key. | Clean 2-tier **Roman Numeral / Scale Degree Pad** (`1 / I` .. `7 / vii°` + chromatic degrees; zero `Deg ` text clutter). | Marks Tonic (`1`) on the `Slim Neck` during prompt; reveals target degree/chord grip and pedal pivot (`e.g. A+B`) on answer. |
| **3.11** | **Chord Progressions** *(3 to 6 Chord Sequences)* | Plays a rhythmic 3-to-6 chord progression in tempo. | Sequential bar slots (`[ Bar 1 ] → [ Bar 2 ] ...`) populated via the Roman Numeral pad. | On answer, clicking any bar slot displays the **Optimal Voice-Leading Grip** for that step on the `Slim Neck`. |

## 5. Specification of the 7 `Applied Steel` Drill Engines (Including New `Grip Chord ID` & Upgraded `Same-Fret Pivots`)

### 5.1 NEW `Applied Steel` Drill: `🏷 Grip Chord ID (Name That Grip)`

1. **Infinite Procedural 3- & 4-String Viable Grip Generator (`generateGripChordIdPrompt`):**
   - Samples authentic, ergonomically playable 3-string (`S3·4·5`, `S4·5·6`, `S5·6·7`, `S6·7·8`, `S3·4·6`, `S4·5·7`, `S5·6·8`) and 4-string (`S3·4·5·6`, `S4·5·6·7`, `S5·6·7·8`, `S3·5·6·8`, `S4·6·7·9`, `S5·6·8·10`) right-hand grabs dynamically from the active `C6`, `E9`, or `U12` copedent:
     - **Level 1 (`Basic — Open Neck Maj/Min Triads`):** `Open` pedals only (`0` pulls); `Maj` and `m` triads (Root, 1st Inv, 2nd Inv) across Frets `0–12`.
     - **Level 2 (`Intermediate — Active Pedals/Levers & Core 7ths/6ths`):** Open or 1–2 valid pedal/lever combinations (`A+B`, `B+C`, `A+F`, `P5`, `P6`, `P5+P6`, `P7+RKR`); expands qualities to `Maj, m, 6, m6, 7, Maj7, m7, m7♭5, dim7, aug`.
     - **Level 3 (`Advanced — All Chords + Implied Rootless Voicings Over Bass`):** Full 30-chord studio vocabulary + **Implied Bass Player Context (`🎸 Bass Root: [ C ]`)** on ~50% of prompts (e.g., an `Em` triad grip on steel + `🎸 Bass Root: C` = **`CMaj7`**; an `Am7` grip on steel + `🎸 Bass Root: F` = **`FMaj9`**; a `Bm7♭5` grip on steel + `🎸 Bass Root: G` = **`G9`**).
   - Illuminates ONLY the **3 or 4 active string cells** on the `Slim Neck` Blind Fretboard Cabinet (with engaged pedals shown on the Inline Pedal Strip) and accepts enharmonically/harmonically equivalent answers (`C6 === Am7` when no external bass root is specified).
2. **Dual-Mode Full-Spectrum Answer Console (Text Input + Dual SVG Wheels):**
   - **Synchronized Keyboard Text Input:** Auto-focused input (`Type chord e.g. Fmaj9, C#m7b5, G7#9 & press Enter`) that highlights the matching wheel wedges live as the user types.
   - **Wheel 1 — `Root Selector Wheel` (Circle of Fifths SVG Dial):** Interactive radial dial with **`C` at 12 o'clock (`0°`)**, proceeding clockwise by 5ths (`G, D, A, E, B, F♯`) and counter-clockwise by 4ths (`F, B♭, E♭, A♭, D♭`), plus an optional outer/inner accidental modifier ring (`♭♭, ♭, ♮, ♯, ♯♯`) when used in Spelling drills.
   - **Wheel 2 — `Chord Quality Wheel` (Dynamic Difficulty-Scoped SVG Dial):** Evenly spaces the active difficulty tier's chord qualities around the circle ($\theta_k = \frac{360^\circ}{K} \times k$) so whether 2, 10, or 16 chord types are active, the ring is balanced and 1-tap accessible.

### 5.2 UPGRADED `Applied Steel` Drill: `🧭 Same-Fret Voice-Leading Pivot` (3–4 Note Viable Grips)
- Generates every prompt from a **pair of viable, playable 3- or 4-note grips (`Grip A → Grip B`) at the same anchor fret $F$**.
- Illuminates the specific 3 or 4 active strings of `Grip A` on the `Slim Neck` Blind Fretboard Cabinet; the user toggles the target pedals/levers in the Blind Pedal Bay to pivot into `Grip B`, triggering Web Audio glissando playback across those 3–4 strings on submission.

### 5.3 Streamlined `Applied Steel` Drills (`Note Radar`, `String Target`, `Changer Mechanics`, `Grip Anatomy`, `Staff to Tab`)
- **`🎯 String Target Finder`:** Auto-expands the `Slim Neck` Blind Fretboard with the target string row highlighted so the user taps the fret **directly on the main Fretboard Cabinet**—**deleting the redundant `SYNCHRONIZED 13-FRET STRING SELECTOR BOARD` button grid**.

## 6. Active Gameplay Screen, Multi-Timbre Audio Engine & Deficit Coaching

### 6.1 Frictionless Active Gameplay Arena Layout

```
+-----------------------------------------------------------------------------------+
| [← Back]  Ch 4.2: Minor vs Major 3rds            [⏸ Pause] [↻ Restart] [⚙ Audio] |
| Progress: [━━━━━━━━━━░░░░░░░░░░] 8/15    ⏱ 1.1s    🔥 6 (2x)    Score: 4,200 ★   |
+-----------------------------------------------------------------------------------+
|  [ SLIM NECK FRETBOARD CABINET — Anchor Note Illuminated / Reveals on Answer ]    |
+-----------------------------------------------------------------------------------+
|       [ ((( 🔊 Replay Audio (R) ))) ]        [ 🎶 Break / Arpeggiate (B) ]        |
+-----------------------------------------------------------------------------------+
|    [  Answer Pad / Dual SVG Wheels (Root + Quality) / Note Transcription Slots ]  |
+-----------------------------------------------------------------------------------+
| [📘 Theory Hint]                                  [Advance: ● Auto (0.8s) | ○ Tap]|
+-----------------------------------------------------------------------------------+
```

- **Full Hardware Keyboard Support:** `Space` / `Enter` to submit or advance, `R` to replay audio, `B` to play broken/arpeggiated deconstruction, `Backspace` to undo slot entry, `1–9` for multi-choice options, or direct chord/note typing.
- **Tap-Blank-Space to Mute:** Tapping empty background space inside the audio strip immediately gates/mutes active synth sustain.

### 6.2 Multi-Timbre Audio Engine, Random Rotation & International Notation

1. **8 Studio Acoustic/Electric Timbre Profiles + Pedal Steel Synth:**
   - Extend `soundEngine` with 9 selectable multi-octave (`C1–C6`) synthesis/sample profiles pre-buffered with zero attack clipping:
     1. **Pedal Steel Guitar** *(Warm show-pro console tone with audible pedal glissando bends)*
     2. **Concert Grand Piano**
     3. **Vintage Upright Piano**
     4. **Rhodes Electric Piano**
     5. **Clean Electric Guitar**
     6. **Harpsichord**
     7. **Concert Harp**
     8. **Orchestral Strings (Sustained Arco)**
     9. **Pizzicato Strings (Transient Pluck)**
2. **Random Timbre Rotation & Sustain Gate Settings (`[ ⚙ Audio ]` Popover):**
   - **Auto-Rotate Timbre:** `Off` | `Every Drill` | `Every 1 Q` | `Every 4 Qs` | `Every 6 Qs` | `Every 8 Qs` (prevents timbre-dependent pitch memorization).
   - **Sustain Mode:** `Natural Decay` vs. `Gated Cutoff on Answer`.
   - **Notation System:** `English (C, D, E, F, G, A, B)` | `Solfège (Do, Re, Mi, Fa, Sol, La, Si)` | `German (C, D, E, F, G, A, H/B)` | `Nashville (1–7)`.

### 6.3 Post-Round Diagnostic Screen, 5-Star Latency Engine & Deficit Coaching

1. **5-Star Evaluation & Explicit Deficit Coaching Banner:**
   - Displays **Stars Awarded (`1–5 ★`)**, **Accuracy (`%`)**, **Calibrated Average Response Latency (`s`)**, and **Total Score**.
   - When `< 3 ★` is earned in `Classic` or `Easy` mode, display a 1-line **Deficit Coaching Callout**:
     > *"Need **+2 more correct answers** and **0.3s faster average response** (`1.5s` target) to earn ★★★ and unlock Drill 4.3."*
2. **Interactive Question Ledger & Spaced-Repetition Retry:**
   - Lists every prompt from the round (`#` | `Prompt / Target` | `Your Answer` | `Latency (s)` | `[ 🔊 Replay & View on Neck ]`).
   - Action bar: **`[ ↻ Retry Missed Only ]`** · **`[ ↻ Replay Drill ]`** · **`[ ▶ Next Drill (4.3) ➔ ]`**.