# Pedalgogue — Chord Explorer Overhaul, Voicing Engine, Barry Harris 6th-Dim & Trainer Directive

**Target Application:** [Pedalgogue Live Suite](https://pedalgogue.mickholdsworth.com/)  
**Reference Artifacts:** `Ear Training App Feature Spec.md` (Attached PRD) · [Pedalgogue Trainer Mode System Architecture & Spec](https://docs.google.com/document/d/10UgkCT392YtMfQjWBa4L2AFpDGpd3I4rrhRhqmygnm0/edit?usp=drivesdk&ouid=110147681088193683983) · [Pedalgogue UI & Copy Audit](https://docs.google.com/document/d/118k-u7pHEUrvttJ4_NgBQvw2CL8bueH-CKUJfpqi-p0/edit?usp=drivesdk&ouid=110147681088193683983) · [Pedalgogue Core Source](https://drive.google.com/file/d/1yLLhGEpO4D4uWo6AUqix3gDV6J-PGfzn/view?usp=drivesdk)  
**Objective:** Comprehensive architectural and UX directive covering:
1. **Exhaustive Overhaul of `Chord Explorer` Mode (`Chords`)**—the primary landing mode of [Pedalgogue](https://pedalgogue.mickholdsworth.com/)—upgrading its visual hierarchy, first-time user intuitiveness, filter organization, grip card design, and mobile ergonomics with zero horizontal scrollbars on headers/toolbars.
2. **Parallel Upgrade #1 — Barry Harris 6th Diminished Scale in `Scale Explorer`** (both as an 8-note single-note scale and as an 8-step **4-Note Harmonized Chord Scale** alternating Tonic `6th`/`m6` and `vii°7` diminished passing voicings).
3. **Parallel Upgrade #2 — Comprehensive 14-Type Voicing Selector Across `Chord Explorer` & `Progression Lab`** (spanning *Mechanical*, *Functional*, *Interval Stacking*, *Polyphonic*, and *Acoustic* voicings).
4. **Parallel Upgrade #3 — New `Applied Steel` Trainer Question Type: `🎹 Chord Input (Construct Chord on Neck)`** (plus the complete unified `Applied Steel` & `Ear Training` Trainer specification and global `Slim Neck` / `Grip Lab` upgrades).

## 1. Exhaustive Critical Analysis & Overhaul of `Chord Explorer` Mode (`Chords`)

Because **Chord Explorer** is the default landing screen of [Pedalgogue](https://pedalgogue.mickholdsworth.com/), it sets the visual and ergonomic standard for the entire suite. Our live inspection across Desktop (`1440px`) and Mobile (`375px–430px`) identified **6 structural UX bottlenecks** in the current build:

| Diagnostic Area | Verbatim Live State on `pedalgogue.mickholdsworth.com` | Root-Cause UX & Hierarchy Problem | Severity |
| :--- | :--- | :--- | :--- |
| **1. Split & Fragmented Grip Filters** | Places `INVERSION:` (`Any Bass \| Root \| 1st–3rd Inv`) and `Bar Slants` at the very top of the page (above the Fretboard), while placing `SIZE:` (`ALL \| 4 \| 3 \| Shell`), `PULLS:` (`ALL \| Open \| Pedals \| Active`), and `ZONE:` (`ALL \| Low \| Mid \| High`) `700px` lower inside the `Available Fretboard Grips` header. | Both sets of controls filter the exact same `Available Fretboard Grips` list, yet they are separated by the Fretboard Cabinet, Pedal Bay, Reference Drawer, and Diatonic Chords strip. | **CRITICAL** |
| **2. Redundant Quality & Root Selectors** | Renders 8 `QUALITY:` pills (`Maj..m7b5`) AND a wide dropdown (`C Major Triad (M) - 1 - 3 - 5`) side-by-side at the top, plus a second `Song Key: C (0#/#b • 1 = C)` selector inside the `Diatonic Chords (1–7)` accordion lower down. | Selecting `C` and `Maj` prints `"C"` three times and `"Major"` twice in the top bar while forcing users to manage two separate Key/Root concepts (`Root` vs `Song Key`). | **HIGH** |
| **3. Middle Reference Drawer Clutter** | Mounts a full-width horizontal bar beneath the Pedal Bay reading: `3 Interval Roles · All Pedals Up \| Gliss \| ET 440 Hz \| Glossary \| Expand All \| Collapse All \| Reset`. | Interrupts the visual flow between the Pedal Bay and the Chord Grips with global studio settings (`ET 440 Hz`, `Glossary`, `Expand/Collapse All`) that belong in `⚙ Studio Options` or `?` Manual. | **HIGH** |
| **4. Disconnected `Diatonic Chords (1–7)` Accordion** | Mounts `Key of C — Diatonic Chords (1–7)` (`1 (I) -> C`, `2- (ii) -> Dm` .. `27 (V7/V) -> D7`) as a separate collapsible card below the Pedal Bay. | Users exploring chords in a key want the Nashville `1–7` diatonic chord switcher right next to the top Harmony Bar so clicking `4 (IV) -> F` or `57 (V7) -> G7` updates the Fretboard directly beneath it. | **MEDIUM** |
| **5. Full-Neck Clutter vs. Selected Grip Spotlight** | On initial load, the Fretboard highlights every `C, E, G` note across all 10 strings and 12/24 frets (`36+` colored pills simultaneously). When a user clicks a Grip Card below, there is no clear header badge indicating that the neck is now isolating a specific grip, nor a 1-tap button on the neck to return to full-chord view. | Overwhelms first-time visitors with a dense wall of colored pills before they understand playable 3- and 4-string grips. | **HIGH** |
| **6. Mobile Portrait Stack (`375px–430px`)** | Root pills (`Db/C#`), Quick Qualities, Inversions, and Tool buttons wrap into 5–6 lines above the neck, while the 10-string neck and 8-pedal hardware bay require horizontal scrolling before the user ever reaches a single chord grip card. | Pushes the playable chord voicings `>950px` below the fold on mobile phones. | **CRITICAL** |

### 1.1 Target Architecture: The Streamlined 3-Stage Chord Explorer Layout

Reorganize **Chord Explorer** into **3 logical, high-contrast stages** that guide both first-time visitors and working pros effortlessly from **1. Harmony Selection $\rightarrow$ 2. Neck & Pedal Visualization $\rightarrow$ 3. Voicing & Grip Filtering**:

```
+-----------------------------------------------------------------------------------+
| STAGE 1: UNIFIED HARMONY & KEY BAR (Top of Workspace — Wrap-Safe, Zero Duplication)|
|  • Row A: [Root: C Db D Eb E F F# G Ab A Bb B] [♯/♭] | [Maj m 7 Maj7 m7 6 9 m7b5] |
|           [+ More Chords (36) ▾]  ||  [🎹 Chord Grips | 🔍 Fret Lookup] [1–7 Key ▾]|
|  • Row B (Collapsible 1-Line Diatonic Ribbon):                                    |
|           Key of C: [1 C] [2- Dm] [3- Em] [4 F] [57 G7] [6- Am] [4- Fm] [♭7 Bb]   |
+-----------------------------------------------------------------------------------+
| STAGE 2: INTERACTIVE INSTRUMENT DECK (Fretboard Cabinet + Pedals & Levers Bay)    |
|  • Fretboard Header: [C6 Neck] [◀ F0 ▶] [0 3♦ 5♠ 7♣ 9♥ 12♠♠] [🔊 Strum] [+ Send ▾]|
|                      [BOTH|NOTES|ROLES] [12F|24F] [↕ Slim Neck] [▲ Collapse]      |
|  • Compact Pedal & Lever Bay (with Gliss/JI moved to ⚙ Options; middle bar deleted)|
+-----------------------------------------------------------------------------------+
| STAGE 3: UNIFIED VOICING & GRIP WORKBENCH (All Voicing & Position Filters Together)|
|  • Header: C Major (1–3–5) · 23 Voicings   [✕ Clear Active Grip Filter]           |
|  • Unified Filter Bar: [Voicing Type: All (14 Types) ▾] [Inversion: Any ▾]        |
|                        [Pulls: All|Open|Pedals|Active] [Zone: All|Low|Mid|High]   |
|                        [╱╲ Bar Slants: Off | ±1f | ±2f]                           |
|  • Responsive Grip Card Grid (Explicit Chord + Voicing Badge, 1-Tap 🔊 Strum)     |
+-----------------------------------------------------------------------------------+
```

#### **Stage 1 Specifications (Unified Harmony & Key Bar):**
1. **Clean Single-Label Chromatic Root Pills (`C`..`B`):**
   - Display only the single active enharmonic name on each root button (`Db` or `C#` based on the `[ ♯ / ♭ ]` toggle—never `Db/C#` on the same pill), keeping all 12 root buttons uniform in width (`12 columns` on desktop, `6 × 2` grid on mobile).
2. **Merge Quick Qualities (`8 Pills`) + Extended Selector (`+ More (36) ▾`):**
   - Keep the 8 most-used qualities as 1-tap pills (`Maj`, `m`, `7`, `Maj7`, `m7`, `6`, `9`, `m7♭5` with hover formula tooltips) and replace the wide, redundant `C Major Triad (M) - 1 - 3 - 5` dropdown with a compact **`[ + Extended / Altered ▾ ]`** pill (which displays the selected extended quality name, e.g., `Maj9 ▾` or `7♯9 ▾`, whenever a non-quick quality is active).
3. **Explicit 2-Way Mode Switch (`[ 🎹 Find Chord Grips | 🔍 Fret Lookup ]`):**
   - When the user clicks **`🔍 Fret Lookup`**, visually collapse/dim the Quality pills (since Reverse Fret Lookup scans *all* chord qualities playable at the active fret + pedal state) and display a clear inline prompt: **`Scanning Fret 0 (Open) — Click any fret header (0–24) or latch pedals below to identify all playable chords`**.
4. **Dock the `1–7 Diatonic Key Ribbon` Directly Inside Stage 1:**
   - Move the `Diatonic Chords (1–7)` strip out of the middle of the page and dock it as a collapsible 1-line ribbon directly beneath the Root/Quality row (`[ 🎼 Key of C Diatonic (1–7) ▾ ]`). Sync its key automatically to the selected Root (with a lock icon `🔓/🔒` if the user wants to lock `Song Key: C` while exploring secondary chords).

#### **Stage 2 Specifications (Fretboard Cabinet & Pedal Bay Cleanup):**
1. **Delete the Redundant Middle `Reference Drawer` Row:**
   - Remove the bar reading `3 Interval Roles · All Pedals Up | Gliss | ET 440 Hz | Glossary | Expand All | Collapse All | Reset` from beneath the Pedal Bay. Move `Glissando` and `Tuning (ET 440 / Sweetened JI)` into `⚙ Studio Options` (and a tiny status pill in the Pedal Bay header), and keep `Glossary` inside the `?` Manual modal.
2. **Active Grip Spotlight vs. Full-Neck Chord Map:**
   - When a user clicks any **Grip Card** in Stage 3:
     - Dim all non-participating fretboard cells to `20%` opacity so the active 3-, 4-, or 5-string grip and its `[B]` bass anchor stand out immediately on the neck.
     - Mount a high-contrast pill in the Fretboard header: **`🎯 Showing Grip: C Maj (Fret 7 · P6 · S3·4·5·6) [ ✕ Show Full Neck ]`**.

#### **Stage 3 Specifications (Unified Voicing & Grip Workbench):**
1. **Consolidate All Grip Filters Into One Wrap-Safe Bar Above the Grip Cards:**
   - Relocate `INVERSION` (`Any Bass | Root | 1st Inv | 2nd Inv | 3rd Inv | Slash /`) and `Bar Slants` (`Off | ±1f | ±2f`) from the top bar into the **Stage 3 Grip Filter Bar** alongside the new **14-Type Voicing Selector**, `Pulls` (`All | Open | Pedals | Active`), and `Zone` (`All | Low (0–4) | Mid (5–9) | High (10+)`).
2. **Upgraded Grip Card Anatomy:**
   - **Header Left:** Explicit **Chord Symbol + NNS Badge** (`C Maj7 · IΔ7`) + **Voicing Type Pill** (`Drop 2`, `3-Note Shell`, `Rootless A`, `Quartal`).
   - **Header Right:** **`Fret 7 · P6`** + dedicated 1-tap **`[ 🔊 ]`** audition button.
   - **Body:** Compact vertical string slice (`S1–S10`) highlighting only the active strings with high-contrast note/role pills (`E·M3`, `C·R`) and pull badges (`+1P6`).
   - **Footer:** Voice count & bass string (`4v · Bass S8`) + clean action pills (`+ Prog`, `+ Tab`, `+ Chart`).

## 2. Parallel Upgrade #1: Barry Harris 6th Diminished Scale (`Scale Explorer`)

Add the **Barry Harris 6th Diminished** harmonic system to **Scale Explorer (`Scales`)** both as an **8-note single-note scale** and as an **8-step 4-note harmonized chord scale**:

### 2.1 Music Theory & Pitch Architecture (Octatonic 8-Note Scale = `6th` + `vii°7`)

| Scale Name | Interval Formula (8 Notes) | Pitch Classes in Key of `C` | Structural Decomposition (Alternating 4-Note Chords) |
| :--- | :--- | :--- | :--- |
| **`Barry Harris Major 6th Diminished`** | `1 – 2 – 3 – 4 – 5 – ♭6 – 6 – 7` (`[0, 2, 4, 5, 7, 8, 9, 11]`) | `C – D – E – F – G – Ab – A – B` | **Odd Degrees (`1, 3, 5, 6`):** Tonic Major 6th (`C6` = `C–E–G–A`)<br>**Even Degrees (`2, 4, ♭6, 7`):** Leading-Tone Dim 7th (`B°7` = `D–F–Ab–B` / Rootless `G7♭9`) |
| **`Barry Harris Minor 6th Diminished`** | `1 – 2 – ♭3 – 4 – 5 – ♭6 – 6 – 7` (`[0, 2, 3, 5, 7, 8, 9, 11]`) | `C – D – Eb – F – G – Ab – A – B` | **Odd Degrees (`1, ♭3, 5, 6`):** Tonic Minor 6th (`Cm6` = `C–Eb–G–A`)<br>**Even Degrees (`2, 4, ♭6, 7`):** Leading-Tone Dim 7th (`B°7` = `D–F–Ab–B` / Rootless `G7♭9`) |

### 2.2 Single-Note & 4-Note Harmonized Implementation in `Scale Explorer`

1. **Single-Note Scale Mode (`5-Fret Pockets` & `Full Neck` Views):**
   - Add `Barry Harris Major 6th Diminished` and `Barry Harris Minor 6th Diminished` to the Scale Selector dropdown under a dedicated **`Bebop & Barry Harris 6th-Dim`** group.
   - On the Fretboard Cabinet and inside `5-Fret Pocket` cards, badge the 4 **Tonic 6th** tones (`1, 3/♭3, 5, 6`) as primary chord tones and the 4 **Diminished (`°7`)** passing tones (`2, 4, ♭6, 7`) with a distinct `°` passing indicator (`2°`, `4°`, `♭6°`, `7°`).
2. **4-Note Harmonized Scale View (`[ 4-Note Harmonized (6th-Dim) ]` Topology Tab):**
   - Add a 4th topology pill in Scale Explorer: **`[ 5-Fret Pockets | Harmonized Pairs (2-Str) | 4-Note Harmonized (6th-Dim) | Full Neck ]`**.
   - Provide a **4-String Group Selector** tailored to `C6`, `E9`, and `U12` grips (`Strings 3·4·5·6`, `Strings 4·5·6·7`, `Strings 5·6·7·8`, `Strings 3·5·6·8`, `Strings 4·6·7·9`, `Strings 5·6·8·10`, or `Auto Best Drop-2 / Close Path`).
   - **8-Step Alternating Chord-Scale Pathway Generator (`buildBarryHarris4NotePathway`):**
     - For each of the 8 scale degrees $d \in \{1, 2, 3, 4, 5, 6, ♭6, 7\}$ as the **top melody voice** on the highest string of the selected 4-string group, solve for the ergonomic 4-note voicing on `C6`, `E9`, or `U12`:
       - **Steps 1, 3, 5, 7 (Tonic `6th` / `m6` Inversions):** `1` (`C6` Drop-2/Close: `E–G–A–C`), `3` (`C6/G`: `G–A–C–E`), `5` (`C6/A = Am7`: `A–C–E–G`), `6` (`C6`: `C–E–G–A`).
       - **Steps 2, 4, 6, 8 (`vii°7` Diminished Passing Inversions):** `2` (`D°7`: `F–Ab–B–D`), `4` (`F°7`: `Ab–B–D–F`), `♭6` (`Ab°7`: `B–D–F–Ab`), `7` (`B°7`: `D–F–Ab–B`).
     - Render:
       1. **Synchronized 8-Step Horizontal 10/12-String Tablature Pathway** with **`[ ▶ Play 8-Chord Pathway ]`**, **`[ + Send to Tab Writer ]`**, and **`[ + Send to Progression Lab ]`**.
       2. **8 Interactive Degree Voicing Cards** showing the exact fret, active pedals/levers (e.g., on C6th: Open `C6` frets alternating with `P6` / `RKR` diminished pulls; on E9th: `A` pedal / `LKR` 6th grips alternating with `F`-lever / `B+RKR` diminished grips), and same-fret borrow/pivot hints!

## 3. Parallel Upgrade #2: Comprehensive 14-Type Voicing Selector (`Chord Explorer` & `Progression Lab`)

Replace the basic 4-item size filter (`ALL | 4 | 3 | Shell`) in **Chord Explorer** and the 4-item `Voicing` dropdown in **Progression Lab** with a unified **5-Category, 14-Type Voicing Engine & Selector**:

### 3.1 Algorithmic Voicing Classification & Solver Specification

For any candidate grip with $k$ active strings and sorted MIDI pitches $p_1 < p_2 < \dots < p_k$ (lowest bass pitch $p_1$ to highest lead pitch $p_k$) and adjacent intervals $\Delta_i = p_{i+1} - p_i$:

| Category | Voicing Type | Structural Construction & Solver Rule on `C6 / E9 / U12` | Harmonic Character & Primary Environment (Tooltip / Badge) |
| :--- | :--- | :--- | :--- |
| **1. Mechanical** | **`Four-Way Close`** | $k = 4$ distinct chord tones within 1 octave ($p_4 - p_1 < 12$ st; tertian/2nd intervals $\Delta_i \in \{1..4\}$). | *Dense, linear, tight* · Sax/brass solis, locked hands |
| **1. Mechanical** | **`Drop 2`** | $k = 4$ distinct chord tones ($12 \le p_4 - p_1 \le 18$ st) where raising bass voice $p_1 + 12$ places it directly between $p_2$ and $p_3$ (Voice 2 from top dropped 1 octave). | *Balanced, articulate, clear* · Guitar chords, 4-horn pads |
| **1. Mechanical** | **`Drop 3`** | $k = 4$ distinct chord tones where raising bass voice $p_1 + 12$ places it directly between $p_3$ and $p_4$ (Voice 3 from top dropped 1 octave; wide lower gap $p_2 - p_1 \ge 7$ st). | *Grounded bass, open middle* · Rhythm guitar, low-register pads |
| **1. Mechanical** | **`Drop 2 & 4`** | $k = 4$ distinct chord tones ($14 \le p_4 - p_1 \le 22$ st) where raising $p_1 + 12$ and $p_2 + 12$ interleaves them as Voices 4 and 2 of close position. | *Broad, cinematic, vast* · Strings, full brass, two-hand piano |
| **2. Functional** | **`Two-Note Shell`** | $k = 2$ notes: `{Root, 3rd}` or `{Root, 7th/6th}` (or `{3rd, 7th}` guide-tone dyad). | *Minimalist, skeletal* · Early swing, rhythm guitar comping |
| **2. Functional** | **`Three-Note Shell`** | $k = 3$ notes: `{Root, 3rd, 7th}` or `{Root, 3rd, 6th}` (strictly omits the 5th). | *Defined, punchy, traditional* · Stride piano, classic bebop |
| **2. Functional** | **`Rootless (A & B)`** | $k = 3$ or $4$ notes **omitting the Root (`R`)**, containing `{3rd, 7th/6th}` + extensions (`9, 13, 5, ♯11, ♭9, ♯9`). Labeled **`Rootless A`** (`3rd` in bass: `3–5–7–9`) or **`Rootless B`** (`7th` in bass: `7–9–3–13`). | *Smooth, modern, complex* · Jazz piano trio, guitar with upright bass |
| **2. Functional** | **`10th Voicings`** | $k = 2..4$ notes with `Root` in bass ($p_1$) and the **3rd placed 1 octave + 3rd higher (`10th`: $15$ or $16$ st above $p_1$)** (`R + 10th`, `R + 5 + 10th`, `R + 7 + 10th`). | *Wide, resonant, transparent* · Solo fingerstyle guitar, stride |
| **3. Interval Stacking** | **`Quartal`** | $k = 3$ or $4$ notes stacked in **4ths (`P4 = 5 st` or `A4 = 6 st`)** ($\Delta_i \in \{5, 6\}$ for all adjacent pairs). | *Ambiguous, suspended, modern* · Post-bop, modal comping |
| **3. Interval Stacking** | **`Quintal`** | $k = 3$ or $4$ notes stacked in **5ths (`P5 = 7 st`)** ($\Delta_i = 7$ across wide string skips). | *Open, static, crystalline* · Modern acoustic, ambient, film score |
| **3. Interval Stacking** | **`Clusters`** | $k = 3$ or $4$ notes containing **at least one adjacent `m2` or `M2` rub ($\Delta_i \in \{1, 2\}$)** via cross-string open/pulled pitch proximity. | *Abrasive, shimmering, tight* · Modern big band, impressionism |
| **3. Interval Stacking** | **`"So What"`** | $k = 4$ or $5$ notes stacked bottom-to-top in **Perfect 4ths (`5 st`) topped by a Major 3rd (`4 st`)** (`[5, 5, 4]` or 5-note `[5, 5, 5, 4]` = `1–4–♭7–♭3–5` / `3–6–9–5–7`). | *Rich, open, characteristic modal* · Bill Evans, modal comping |
| **4. Polyphonic** | **`Upper Structures`** | $k = 4$ or $5$ notes: lower 1–2 strings play the **tritone shell (`3rd + ♭7`)** while the upper 3 strings form a **close-position Major or Minor Triad** on an extension degree (`US II`, `US ♭VI`, `US ♯IV`, `US ♭II`). | *Highly altered dominant color* · Ensemble hits, modern dominant comping |
| **4. Polyphonic** | **`True Polychord`** | $k = 5$ or $6$ notes dividing into **two distinct complete 3-note triads** (`Upper Triad / Lower Triad`, e.g., `D/C`, `Bm/C`, `F♯/C`). | *Massive harmonic tension* · Modern orchestral, avant-garde |
| **5. Acoustic** | **`Overtone / Pyramid`** | $k = 4$ or $5$ notes where adjacent intervals **monotonically narrow from bottom to top** ($\Delta_1 \ge 7\text{ st} \ge \Delta_2 \ge \Delta_{\text{top}} \le 4\text{ st}$). | *Highly resonant, acoustic stability* · Orchestration, large brass sections |

### 3.2 UI Implementation in `Chord Explorer` & `Progression Lab`

1. **Categorized Voicing Selector Control (`#selectVoicingType` + Quick Filter Pills):**
   - Mount a unified **Voicing Type Selector** in both **Chord Explorer (Stage 3 Filter Bar)** and **Progression Lab (Setup Bar & Per-Slot Override)**:
     - Include quick 1-tap pills for everyday steel grabs (`All`, `Drop 2`, `3-Note Shell`, `Rootless A/B`, `4-Way Close`, `Quartal`, `Triads (3v)`) plus a structured **`[ Voicing Type: All (14) ▾ ]`** dropdown grouped into the 5 `<optgroup>` categories (*Mechanical*, *Functional*, *Interval Stacking*, *Polyphonic*, *Acoustic*).
2. **Smart Harmonic Superset Expansion (When a Specialized Voicing Type Is Selected):**
   - If the user is viewing a basic chord (e.g. `C Maj` or `G7`) and selects a voicing type that structurally requires 4th/9th/13th tones or altered upper structures (such as `Rootless (A & B)`, `"So What"`, `Quartal`, `Upper Structures`, or `True Polychord`), **automatically expand the chord evaluation tolerance** to include diatonic/dominant extensions (`6, 7, 9, 11, 13` or altered dominant upper triads) rather than returning `"0 Grips Found"`!
3. **Voicing Character Info Pill & Per-Card Badges:**
   - When a specific Voicing Type is selected, display a sleek 1-line **Voicing Spec Badge** right under the filter bar:
     > **`Drop 2`** · *Voice 2 dropped 1 octave* · *Balanced, articulate, clear (Guitar chords, 4-horn pads)*
   - On every Grip Card in `Chord Explorer` and `Progression Lab`, print its classified **Voicing Type Tag** (`Drop 2`, `Drop 3`, `Rootless A`, `10th`, `Cluster`, `Pyramid`, `US II/7`) in the card header.

## 4. Parallel Upgrade #3: New `Applied Steel` Trainer Question Type — `🎹 Chord Input (Construct Chord on Neck)`

Add **`🎹 Chord Input` (`Construct Chord on Neck & Pedals`)** as the 8th core drill in **Track 1: `🎸 Applied Steel`** (placed inside **Tier 3 · Grips, Chord Construction & Sight-Reading** alongside `🏷 Grip Chord ID`, `🧩 Grip Anatomy`, and `🎼 Staff to Tab`):

### 4.1 Gameplay Mechanics & Progressive 3-Tier Difficulty Rules

In **`🎹 Chord Input`**, the roles of `Grip Chord ID` are reversed: the Trainer prompts the user with a target **Chord Symbol** (and, on Medium/Advanced levels, a specific **playable string group**), and the user must **click the fret cells on the `Slim Neck` Blind Fretboard Cabinet AND/OR engage the required Pedals & Knee Levers** in the Blind Pedal Bay to build that chord!

| Difficulty Tier | Target Chord Pool | Instance & String-Group Constraints | Minimum-String & Playability Guarantee |
| :--- | :--- | :--- | :--- |
| **Level 1: `Easy (Major & Minor Triads)`** | **Major (`Maj`) & Minor (`m`) Triads** across all 12 roots (`C`..`B`). | **Any Valid Instance:** User may construct the triad at *any* fret (`0–12`) using *any* playable 3-string (or 4-string) grab, Open or with pedals/levers. | Requires **minimum 3 strings** containing all 3 triad tones (`1, 3, 5`) at a single bar fret (or valid $\pm 1\text{f}$ slant) with zero non-chord tones. |
| **Level 2: `Medium (4-Note Chords)`** | **Core 4-Note Chords:** `Maj7`, `7` (`dom7`), `m7`, `6`, `m6`, `m7♭5` (`ø7`), `dim7` (`°7`). | **Any Instance OR Viable 3/4-String Group:** Half of prompts allow any position; half specify a verified playable string group (e.g., **`Build: F Maj7 on Strings 4 · 5 · 6 · 8`**). | Never requests more than **4 strings** (or **3 strings** when prompting a `3-Note Shell 1–3–7`). Pre-verified against the active copedent before prompting. |
| **Level 3: `Advanced (Extensions & Altered Chords on Target Strings)`** | **Extended & Altered Chords:** `9`, `Maj9`, `m9`, `11`, `13`, `Maj13`, `6/9`, `7sus4`, `7♭5`, `7♯5`, `7♭9`, `7♯9`, `7♯11`, `7alt`. | **Specific Viable String Combination Required:** Prompts specify an exact, pre-solved playable 3- or 4-string grab (e.g., **`Build: Bb9 on Strings 3 · 4 · 5 · 6`** or **`Build: E7♯9 on Strings 4 · 5 · 6 · 7`**). | **Strict Minimum-String Rule:** Requests **at most 4 strings** (for 4-voice rootless/extended voicings like `3–5–♭7–9` or `1–3–♭7–♯9`) or **3 strings** (for 3-note extended shells `3–♭7–9`), always verified as 100% playable at a single bar fret with a valid pedal/lever combination on the active `C6`, `E9`, or `U12` neck! |

### 4.2 Procedural Solvability Engine & Fretboard Interaction Flow

1. **Pre-Solved Procedural Prompt Generator (`generateChordInputPrompt`):**
   - To guarantee that every requested chord + string group is **100% physically playable** on the user's active neck (`C6`, `E9`, `U12`, or custom copedent):
     - First, query the copedent solver across Frets `0–12` and all valid pedal/lever combinations (`getMechanismCombinations(psg)`) using only ergonomic 3- and 4-string grabs (`VIABLE_GRIP_STRING_SETS`).
     - Select a verified solution `(targetChord, targetStringSet, validSolutions[])` where `targetStringSet.length` is strictly the minimum required voice count (`3` for triads/3-note shells; `4` for 4-note 7ths/extensions).
2. **Interactive Construction on the `Slim Neck` Blind Fretboard + Inline Pedal Strip:**
   - **Visual String-Row Guide:** When the prompt specifies a string group (e.g., `Strings 3 · 4 · 5 · 6`), highlight the `S3, S4, S5, S6` row headers in cyan/amber and dim unused string rows so the user can target those exact strings effortlessly.
   - **Single-Fret-Per-String Click Logic:**
     - Clicking cell `(String S, Fret F)` places an active grip node on String `S` at Fret `F` (automatically moving the node if String `S` already had another fret selected) and plays that note's pitch (reflecting any currently latched pedals/levers).
     - Clicking an already-selected cell `(String S, Fret F)` deselects it **silently** (matching our `Grip Lab` silent-deselection rule).
     - Clicking a Fret Header number (`Fret 5`) places nodes across the target string group at Fret 5 in 1 click!
   - **Live Pedal & Lever Engagement:** The user can latch/unlatch any pedal or knee lever (`P5..P8`, `A, B, C`, `LKL..RKR`) in the **Blind Pedal Strip** at any point; active grip nodes on the neck immediately update their sounding pitches.
   - **Action Bar:** **`[ 🔊 Strum My Grip ]`** · **`[ ✕ Clear Grip ]`** · **`[ ✓ Submit Chord Grip (Enter) ]`**.
3. **Smart Grading & Visual Solution Reveal:**
   - Upon clicking `✓ Submit Chord Grip`, evaluate whether the user's selected cells + engaged pedals produce a valid voicing of `targetChord` (and lie on `targetStringSet` if specified) at **any** valid fret/pedal combination (so if the user finds an alternative valid fret/pedal combo on those strings, it grades as **`✓ Correct!`**).
   - Reveal all note names and interval roles (`R, 3, 5, ♭7, 9`) on the neck, play the arpeggiated chord, and—if incorrect—highlight both the user's submitted pitches and the nearest canonical solution (`e.g. Fret 5 · Pedals A + F on S4·5·6·8`)!

## 5. Summary of Unified Trainer & Cross-Mode Deliverables

This directive unifies with all previously established **Trainer Mode (`Applied Steel` + `Ear Training` PRD Redesign)** and **Cross-Mode** specifications in a single implementation plan:

| System Module | Key Deliverables to Implement |
| :--- | :--- |
| **1. `Chord Explorer` (`Chords`)** | • Consolidate all grip filters (`Voicing Type`, `Inversion`, `Pulls`, `Zone`, `Bar Slants`) into the Stage 3 Grip Workbench header.<br>• Clean up the Stage 1 Harmony Bar (single-label `C..B` root pills, 8 Quick Qualities + `+ Extended ▾`, explicit `[ 🎹 Chord Grips \| 🔍 Fret Lookup ]` toggle, and docked 1-line `1–7 Diatonic Key Ribbon`).<br>• Delete the redundant middle `Reference Drawer` row and add `🎯 Active Grip Spotlight` dimming on the neck. |
| **2. `Scale Explorer` (`Scales`)** | • Add **`Barry Harris Major 6th Diminished`** and **`Barry Harris Minor 6th Diminished`** (`1–2–3/♭3–4–5–♭6–6–7`) to the scale catalog.<br>• Add the **`[ 4-Note Harmonized (6th-Dim) ]`** view rendering the 8-step alternating `Tonic 6th/m6 ↔ vii°7` 4-string chord pathway across C6, E9, and U12. |
| **3. `Voicing Selector` (`Chords` & `Progression Lab`)** | • Implement the **5-Category, 14-Type Voicing Classifier & Filter Engine** (*Mechanical*: `4-Way Close`, `Drop 2`, `Drop 3`, `Drop 2 & 4`; *Functional*: `2-Note Shell`, `3-Note Shell`, `Rootless A & B`, `10th Voicings`; *Interval Stacking*: `Quartal`, `Quintal`, `Clusters`, `"So What"`; *Polyphonic*: `Upper Structures`, `True Polychord`; *Acoustic*: `Overtone / Pyramid`). |
| **4. `Trainer Mode` (`Applied Steel` + `Ear Training` PRD)** | • Add **`🎹 Chord Input`** (`Easy: Maj/Min`, `Medium: 4-Note`, `Advanced: Extensions/Altered on minimum-string viable groups`) and **`🏷 Grip Chord ID`** (Circle-of-Fifths Root Wheel + Quality Wheel + Text Input + Implied Bass Roots) to `Applied Steel`, plus 3–4 note viable grips in **`🧭 Same-Fret Pivots`**.<br>• Complete the 5-Mode (`Applied Steel`, `Ear: Classic`, `Ear: Easy`, `Arcade Blitz`, `Custom & Programs`) and 11-Module Fretboard-Integrated `Ear Training` redesign. |
| **5. Global `Slim Neck` & `Grip Lab` Polish** | • Expose `[ ↕ Slim Neck ]` in the global Fretboard Cabinet header across all 8 modes; silence audio on note deselection in `Grip Lab` and `Chord Input`. |


## 6. Reference Engine Algorithms (Drop-In JS/TS Logic for the 3 Parallel Upgrades)

```javascript
// 1. BARRY HARRIS 6TH DIMINISHED SCALE & 4-NOTE HARMONIZED SOLVER
export const BARRY_HARRIS_SCALES = {
  bhMajor6Dim: {
    label: 'Barry Harris Major 6th Diminished',
    semitones: [0, 2, 4, 5, 7, 8, 9, 11],
    roles: ['R', '2°', 'M3', '4°', 'P5', 'b6°', 'M6', '7°'],
    stepTypes: ['tonic6', 'dim7', 'tonic6', 'dim7', 'tonic6', 'dim7', 'tonic6', 'dim7']
  },
  bhMinor6Dim: {
    label: 'Barry Harris Minor 6th Diminished',
    semitones: [0, 2, 3, 5, 7, 8, 9, 11],
    roles: ['R', '2°', 'm3', '4°', 'P5', 'b6°', 'M6', '7°'],
    stepTypes: ['tonicMin6', 'dim7', 'tonicMin6', 'dim7', 'tonicMin6', 'dim7', 'tonicMin6', 'dim7']
  }
};

// 2. 14-TYPE VOICING CLASSIFIER ENGINE (CHORD EXPLORER & PROGRESSION LAB)
export function classifyVoicingTypes(sortedMidiPitches, intervalRoles, rootPitchClass) {
  const k = sortedMidiPitches.length;
  if (k < 2) return [];
  const tags = [];
  const span = sortedMidiPitches[k - 1] - sortedMidiPitches[0];
  const deltas = [];
  for (let i = 0; i < k - 1; i++) {
    deltas.push(sortedMidiPitches[i + 1] - sortedMidiPitches[i]);
  }
  const hasRoot = intervalRoles.includes('R') || sortedMidiPitches.some(p => p % 12 === rootPitchClass);
  const has3rd = intervalRoles.some(r => r === 'M3' || r === 'm3' || r === '3' || r === 'b3');
  const has7thOr6th = intervalRoles.some(r => ['M7', 'm7', 'M6', 'm6', 'dim7', '7', 'b7', '6'].includes(r));

  // Mechanical (4-voice)
  if (k === 4) {
    if (span < 12 && deltas.every(d => d >= 1 && d <= 4)) tags.push('four_way_close');
    const p1Up = sortedMidiPitches[0] + 12;
    if (span >= 12 && span <= 18 && p1Up > sortedMidiPitches[1] && p1Up < sortedMidiPitches[2]) {
      tags.push('drop_2');
    }
    if (span >= 13 && span <= 21 && p1Up > sortedMidiPitches[2] && p1Up < sortedMidiPitches[3]) {
      tags.push('drop_3');
    }
    const p2Up = sortedMidiPitches[1] + 12;
    if (span >= 14 && span <= 23 && p1Up < sortedMidiPitches[2] && p2Up > sortedMidiPitches[2]) {
      tags.push('drop_2_4');
    }
  }

  // Functional
  if (k === 2 && hasRoot && (has3rd || has7thOr6th)) tags.push('two_note_shell');
  if (k === 3 && hasRoot && has3rd && has7thOr6th) tags.push('three_note_shell');
  if ((k === 3 || k === 4) && !hasRoot && has3rd && has7thOr6th) tags.push('rootless_ab');
  if (k >= 2 && (sortedMidiPitches[0] % 12 === rootPitchClass) &&
      sortedMidiPitches.some(p => p - sortedMidiPitches[0] === 15 || p - sortedMidiPitches[0] === 16)) {
    tags.push('tenth_voicing');
  }

  // Interval Stacking
  if (k >= 3 && deltas.every(d => d === 5 || d === 6)) tags.push('quartal');
  if (k >= 3 && deltas.every(d => d === 7)) tags.push('quintal');
  if (k >= 3 && deltas.some(d => d === 1 || d === 2)) tags.push('clusters');
  if ((k === 4 && deltas[0] === 5 && deltas[1] === 5 && deltas[2] === 4) ||
      (k === 5 && deltas[0] === 5 && deltas[1] === 5 && deltas[2] === 5 && deltas[3] === 4)) {
    tags.push('so_what');
  }

  // Polyphonic & Acoustic
  if (k >= 4 && has3rd && has7thOr6th) {
    const top3Deltas = deltas.slice(k - 3);
    if ((top3Deltas[0] === 4 && top3Deltas[1] === 3) || (top3Deltas[0] === 3 && top3Deltas[1] === 4)) {
      tags.push('upper_structures');
    }
  }
  if (k >= 5) {
    const lowTriad = (deltas[0] === 3 || deltas[0] === 4) && (deltas[1] === 3 || deltas[1] === 4);
    const highTriad = (deltas[k - 3] === 3 || deltas[k - 3] === 4) && (deltas[k - 2] === 3 || deltas[k - 2] === 4);
    if (lowTriad && highTriad) tags.push('true_polychord');
  }
  if (k >= 4 && deltas[0] >= 7 && deltas[deltas.length - 1] <= 4 &&
      deltas.every((d, idx) => idx === 0 || d <= deltas[idx - 1])) {
    tags.push('overtone_pyramid');
  }

  return tags;
}
```