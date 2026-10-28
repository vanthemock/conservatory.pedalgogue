# Pedalgogue — Unified Trainer Mode Overhaul & Cross-Mode Enhancements Directive

**Target Application:** [Pedalgogue Live Suite](https://pedalgogue.mickholdsworth.com/)  
**Reference Artifacts:** [Pedalgogue Trainer Mode System Architecture & Spec](https://docs.google.com/document/d/10UgkCT392YtMfQjWBa4L2AFpDGpd3I4rrhRhqmygnm0/edit?usp=drivesdk&ouid=110147681088193683983) · [Pedalgogue UI & Copy Audit](https://docs.google.com/document/d/118k-u7pHEUrvttJ4_NgBQvw2CL8bueH-CKUJfpqi-p0/edit?usp=drivesdk&ouid=110147681088193683983) · [Pedalgogue Core Source](https://drive.google.com/file/d/1yLLhGEpO4D4uWo6AUqix3gDV6J-PGfzn/view?usp=drivesdk)  
**Objective:** Single, unified engineering and UX directive covering:
1. **Complete UI/UX Streamlining & Modernization of `Trainer` Mode** (promoting `Applied Steel` to the default primary focus, eliminating triple-rendered curriculum matrices, removing redundant toolbars/copy, and locking active drills into a clean zero-clutter arena with **zero horizontal scrollbars** on headers or toolbars).
2. **New `Applied Steel` Drill — `🏷 Grip Chord ID (Name That Grip)`** featuring infinite procedural 3- and 4-string viable grip generation across 3 difficulty tiers (including implied rootless voicings over a Bass Player root) and a dual-input **Text Parser + Circle-of-Fifths Root Wheel & Dynamic Quality Wheel**.
3. **Upgraded `🧭 Same-Fret Voice-Leading Pivot` Drill** built strictly around viable, playable 3- and 4-note grips on the Fretboard Diagram.
4. **Global `Slim Neck` Fretboard Option** persisted and accessible across all 8 workstation modes.
5. **Silent Note Deselection in `Grip Lab`** (sounding notes only when selected, never when deselected).

## 1. Executive Diagnostic: Live Audit of Trainer Mode on `pedalgogue.mickholdsworth.com`

An exhaustive live inspection of **Trainer** mode across Desktop (`1440px`) and Mobile (`375px–430px`) viewports uncovered **7 major structural and UX bottlenecks** that must be cleaned up alongside the new feature additions:

| Diagnostic Category | Verbatim Live Behavior on `pedalgogue.mickholdsworth.com` | Root-Cause UX / Organizational Flaw | Severity |
| :--- | :--- | :--- | :--- |
| **1. Inverted Default Track & Collapsed Instruments** | Defaults to `Ear Training` (`World 1 • Scale Degrees`) on entry while collapsing both the **Fretboard Cabinet** (`▼ Show Neck`) and **Pedals & Levers Bay** (`▼ Show`). | Hides Pedalgogue's signature pedal steel mechanics (`Applied Steel`) behind a secondary tab and starts with the Fretboard and Pedal Bay collapsed—so when a user switches to `Applied Steel`, the neck they need to inspect/click is closed. | **CRITICAL** |
| **2. Triple-Rendered Curriculum Matrices (`~650` Words of Duplicate Copy)** | Renders all drill modules in **3 separate places** on the same page:<br>1. Top `Path A Worlds` (5 cards) / `Path B Tiers` (4 cards)<br>2. Bottom `Curriculum Mastery Matrix` (8 Ear cards + 6 Applied Steel cards with 25-word descriptions and `Focus This Ear Module` / `Focus This Applied Category` buttons)<br>3. `Custom` checkbox list. | The bottom `Curriculum Mastery Matrix` stays permanently visible beneath the setup panel simply to provide per-module `Focus This...` buttons that the top Tier/World cards lack—doubling page height and repeating every module title and description verbatim. | **CRITICAL** |
| **3. Triple-Duplicated Session & Audio Toolbars** | Renders 3 overlapping status/control bars:<br>1. Top Persistent Quiz Bar (`EAR TRAINING • WORLD 1 \| Score: 0/0 • Streak: 🔥 0 \| Replay \| Cadence (C) \| ▶ Start`)<br>2. Setup Priming Bar (`KEY: C (#/b) \| Hear Cadence (C) \| Play Cadence First \| Auto-Play \| Fret Range \| Questions \| ▶ Launch Training Session`)<br>3. Active Question Header (`Score: 0 \| 🔥 Streak: 0 \| Finish & Summary` + `🎹 Replay Cadence \| 🔔 Play Tonic \| 🔊 Replay Audio`). | Three different bars display `Start/Launch`, `Score/Streak`, and `Cadence/Replay` simultaneously, creating severe visual clutter and consuming vertical space. | **HIGH** |
| **4. Setup & Matrix Remain Mounted During Active Quiz** | Launching a session (`▶ Start`) renders the Active Question Arena *without* hiding the Setup Panel above it or the Curriculum Mastery Matrix and Scoreboard below it. | Surrounds the active question prompt with `>1,200px` of inactive setup chrome and curriculum cards, causing visual distraction and vertical overflow on laptops and mobile screens. | **CRITICAL** |
| **5. Duplicate `Synchronized 13-Fret String Selector Board` in Applied Steel** | In `🎯 String Target Finder`, the prompt instructs the user to click the Fretboard Diagram above, AND renders a separate `SYNCHRONIZED 13-Fret STRING SELECTOR BOARD — STRING 8` (`Fret 0`..`Fret 12`) inside the question card. | Exists as a workaround because the main Fretboard Cabinet starts collapsed (`▼ Show Neck`). Auto-mounting the compact `Slim Neck` Blind Fretboard Cabinet directly above the prompt makes the duplicate 13-button row completely unnecessary. | **HIGH** |
| **6. `Blitz` Treated as a Separate Tab Instead of a Session Timer Mode** | Places `Blitz` (`1 Min`, `2 Min`, `3 Min`, `5 Min`) as the 4th navigation tab alongside `Ear Training`, `Applied Steel`, and `Custom`, forcing Blitz to pull from all modules indiscriminately. | Prevents users from running a **Timed Blitz on a specific Applied Steel tier or drill** (e.g., a 1-Minute `Grip Chord ID` Blitz or a 2-Minute `Changer Mechanics` Blitz). | **HIGH** |
| **7. Verbose Prompts, Subtitles & Repetitive `Deg ` Prefixes** | Question prompts run 35–45 words across two paragraphs (`"Listen to the I–IV–V–I cadential anchor..."` + `"Full 12-Degree Functional Scale Board..."`), and all 12 scale degree buttons repeat `Deg ` (`Deg 1 (I)`..`Deg 7 (vii°)`). | Forces the user to read a paragraph of boilerplate text on every question to find the 2-word target (`Pitch A` on `String 8`, or `Scale Degree`), slowing down rapid recall and Blitz QPM. | **HIGH** |

## 2. Global & Cross-Mode Enhancements (`Slim Neck` Everywhere & Silent Deselection in `Grip Lab`)

Before diving into the Trainer curriculum and question engines, implement these two cross-workstation upgrades so every mode benefits from them (including Trainer):

### 2.1 Promote `Slim Neck` to a Global Fretboard Cabinet Control Across All 8 Modes

1. **Mount `[ ↕ Slim Neck ]` Permanently in the Global Fretboard Cabinet Header:**
   - The `Slim Neck` toggle introduced for `Tab Writer` (which condenses string row height from `36px` to `22px–24px` and tightens bezel padding while keeping all note pills, suit inlays `3♦ 5♠ 7♣ 9♥ 12♠♠`, and string mute headers 100% interactive) must be exposed in the **global Fretboard Cabinet toolbar** across **all 8 modes** (`Chords`, `Scales`, `Grip Lab`, `Progression Lab`, `Picking Drills`, `Trainer`, `Chart Writer`, and `Tab Writer`).
   - Place the **`[ ↕ Slim Neck ]`** toggle pill right alongside `[ BOTH | NOTES | ROLES ]`, `[ 12F | 24F ]`, and `[ ▲ Hide / ▼ Show ]`.
2. **State Persistence & Smart Defaults:**
   - Persist `appState.isSlimNeck` in `localStorage` (`pedalgogue_slim_neck`).
   - Automatically default `Slim Neck` to `ON` when entering `Trainer` (`Applied Steel` active arena) or `Tab Writer` so the Fretboard Cabinet and the active module workspace fit comfortably inside a single non-scrolling viewport.

### 2.2 `Grip Lab`: Play Note Audio ONLY on Selection, Never on Deselection

1. **Current Defect in `Grip Lab` Cell Click Handler:**
   - Currently, clicking an already-selected note on the Fretboard Cabinet in `Grip Lab` (`selectedStrings[s] === f`) fires `soundEngine.playNote(...)` right as the note is removed from the grip.
2. **Required Fix:**
   - In `Grip Lab` (`appState.mode === 'gripanalyzer'`), check selection state *before* triggering audio synthesis:
     - **Deselecting an active string cell (`selectedStrings[s] === f`):** Delete `selectedStrings[s]` **silently (do NOT call `soundEngine.playNote`)** and re-render the grip analysis.
     - **Selecting a new string cell (`selectedStrings[s] !== f`):** Set `selectedStrings[s] = f`, **call `soundEngine.playNote(cellD.note, ...)`**, and re-render the grip analysis.

## 3. Trainer Mode Two-Track Architecture & Unified Curriculum Grid

### 3.1 Make `🎸 Applied Steel` Track 1 (Default) & Convert `Blitz` into a Universal Timer Toggle

1. **3-Tab Curriculum Track Bar (Wrap-Safe `flex-wrap`, Zero Horizontal Scrollbars):**
   - Replace the 4-tab bar (`Ear Training | Applied Steel | Custom (14) | Blitz`) with **3 Curriculum Track Tabs**:
     1. **`🎸 Applied Steel` (Default Landing Track — 7 Instrument-Applied Modules across 4 Tiers)**
     2. **`🎧 Ear Training` (8 Functional Audio Modules across 5 Worlds)**
     3. **`🎛 Custom Mix` (15 Checkboxes with `All (15)`, `Applied Steel (7)`, `Ear Training (8)`, and `Clear` presets)**
2. **Universal Session Format Toggle (`Standard` vs. `⏱ Blitz`):**
   - Move `Blitz` out of the track tabs and into the **Session Control Bar** as a mode switch:
     **`Format: [ 🎯 Standard (10 Qs ▾) | ⏱ Blitz (1m / 2m / 3m / 5m) ]`**
   - Users can now run a timed Blitz on **any** selected track, tier, or individual drill (e.g., a 2-Minute `Grip Chord ID` Blitz or a 1-Minute `Same-Fret Pivot` Blitz).

### 3.2 Eliminate the Bottom 14-Card Matrix by Embedding Drill Pills Inside the Tier/World Cards

Delete the entire bottom `Curriculum Mastery Matrix` (`Focus This Applied Category` / `Focus This Ear Module`) and its ~450 words of duplicate descriptions. Instead, render **one single 2×2 Responsive Grid of Tier Cards** in `Applied Steel` (and a 5-card grid in `Ear Training`) where clicking the **Card Header** selects the whole Tier, and clicking any **Drill Pill** inside the card focuses exclusively on that single drill:

| Unified `Applied Steel` Tier Card | Card Header Action | Clickable Individual Drill Pills Inside the Card (with `?` Hover Tooltip) |
| :--- | :--- | :--- |
| **Tier 1 · Neck Geography** | `[ Select Tier 1 ]` | • **`[ 📍 Note Radar ]`** *(Identify `?` pitch on neck)*<br>• **`[ 🎯 String Target ]`** *(Tap target pitch on string)* |
| **Tier 2 · Copedent Mechanics** | `[ Select Tier 2 ]` | • **`[ ⚙ Changer & Splits ]`** *(Tap the pedal/lever that pulls the target string)* |
| **Tier 3 · Grips & Sight-Reading** | `[ Select Tier 3 ]` | • **`[ 🏷 Grip Chord ID ]`** *(NEW: Name the 3–4 string chord grip via Wheel or Text)*<br>• **`[ 🧩 Grip Anatomy ]`** *(Identify interval role `R, 3, 5, 7, 9` in grip)*<br>• **`[ 🎼 Staff to Tab ]`** *(Sight-read staff note onto neck + pedals)* |
| **Tier 4 · Stationary-Bar Voice Leading** | `[ Select Tier 4 ]` | • **`[ 🧭 Same-Fret Pivots ]`** *(UPGRADED: Pivot a 3–4 note grip between chords at one fret)* |

And inside **`🎧 Ear Training`** (`Worlds 1–5`):
- **World 1 · Scale Degrees:** `[ 🎯 Scale Degree ID (1–7) ]`
- **World 2 · NNS Harmony:** `[ 🏛 NNS Progressions ]` · `[ 🎹 4-Bar Turnaround ID ]`
- **World 3 · Lead Over Chords:** `[ 🎤 Melody Over Harmony ]`
- **World 4 · Pocket Inversions:** `[ 📐 Triad Inversions (R / 1st / 2nd) ]`
- **World 5 · Intervals, Chords & Modes:** `[ 👂 Intervals & Bends ]` · `[ 🎧 Extended Chord Quality ]` · `[ 🎶 Melodic Dictation ]`

## 4. Deep Specification: New & Upgraded `Applied Steel` Question Types

### 4.1 NEW Question Type: `🏷 Grip Chord ID (Name That Grip)`

In this drill, the user is presented with a procedurally generated, musically and ergonomically viable **3- or 4-string grip** on the active neck (`C6`, `E9`, or `U12`) in **Blind Quiz Mode** (note names and interval roles masked on the fretboard) and must identify the chord's **Root** and **Quality**.

#### **A. Procedural Viable 3- & 4-String Grip Generator (`generateGripChordIdPrompt`)**
To ensure questions are **infinite, randomized, and 100% physically playable** on whichever copedent (`C6`, `E9`, `U12`, or custom copedent) is active:
1. **Ergonomic Right-Hand String-Set Templates (`VIABLE_GRIP_STRING_SETS`):**
   - Constrain string subsets to authentic pedal steel right-hand grabs (`T·I·M` and `T·I·M·R` with at most 1 adjacent string skip between picked voices, and never using muted strings):
     - **3-String Grabs:** `[2,3,4]` (`S3·4·5`), `[3,4,5]` (`S4·5·6`), `[4,5,6]` (`S5·6·7`), `[5,6,7]` (`S6·7·8`), `[1,2,3]` (`S2·3·4`), `[0,1,2]` (`S1·2·3`), `[6,7,8]` (`S7·8·9`), `[7,8,9]` (`S8·9·10`), plus 1-skip grabs `[2,3,5]` (`S3·4·6`), `[3,4,6]` (`S4·5·7`), `[4,5,7]` (`S5·6·8`), `[5,7,8]` (`S6·8·9`).
     - **4-String Grabs:** `[2,3,4,5]` (`S3·4·5·6`), `[3,4,5,6]` (`S4·5·6·7`), `[4,5,6,7]` (`S5·6·7·8`), `[5,6,7,8]` (`S6·7·8·9`), `[1,2,3,4]` (`S2·3·4·5`), plus classic 1-skip grips `[2,4,5,7]` (`S3·5·6·8`), `[3,5,6,8]` (`S4·6·7·9`), `[4,5,7,9]` (`S5·6·8·10`), `[1,3,4,5]` (`S2·4·5·6`).
2. **Three Difficulty Tiers (`Basic` | `Intermediate` | `Advanced`):**
   - Provide a compact 3-way **Grip Difficulty Pill (`[ Lv 1: Open Maj/Min | Lv 2: Pedals & 7ths | Lv 3: All + Implied Bass ]`)** in the Trainer setup bar when `Grip Chord ID` or `Tier 3` is selected (or scale automatically from Lv 1 → Lv 3 across progressive rounds):

| Difficulty Level | Allowed Pedal / Lever States | Included Chord Qualities (on Quality Wheel) | Voicing & Bass Root Rules |
| :--- | :--- | :--- | :--- |
| **Level 1: `Basic (Open Triads)`** | **Open Neck Only** (`0` pedals/levers engaged). | **2 Core Qualities:** `Maj`, `m` (plus optional `dim`, `aug`, `sus4` if toggled). | Complete 3- or 4-string Major and Minor triads (Root Position, 1st Inv, 2nd Inv) across Frets `0–12`. No external bass root. |
| **Level 2: `Intermediate (Pedals & Core 7ths/6ths)`** | **Open OR 1–2 Active Pedals/Levers** from valid copedent combinations (`A`, `B`, `A+B`, `B+C`, `A+F`, `B+LKR`, `P5`, `P6`, `P5+P6`, `P7+RKR`, etc.). | **10 Core Studio Qualities:** `Maj`, `m`, `6`, `m6`, `7`, `Maj7`, `m7`, `m7♭5` (`ø7`), `dim7` (`°7`), `aug` (`+`). | Playable 3- or 4-string grips containing complete triads, 6ths, 7ths, or authentic 3-note shells (`1–3–7` / `1–3–6`). |
| **Level 3: `Advanced (All Chords + Implied Bass Voicings)`** | **All Valid Open & Multi-Pedal/Lever Combinations** across the selected fret range (`0–12` or `0–24`). | **16 Full Studio Qualities:** `Maj`, `m`, `6`, `m6`, `6/9`, `7`, `Maj7`, `m7`, `m7♭5`, `dim7`, `9`, `Maj9`, `m9`, `13`, `7sus4`, `7alt` (`7♭9/♯9`). | **Includes Implied Rootless Voicings Over Bass (`~50%` of Lv 3 prompts):** Displays a prominent **`🎸 Bass Player Root: [ C ]`** badge. Combining the bass player's root with the 3- or 4-string upper-structure grip on the neck yields the target extended chord (e.g., `Em` grip on steel + `🎸 Bass: C` = **`CMaj7`**; `Am7` grip on steel + `🎸 Bass: F` = **`FMaj9`**; `Bm7♭5` grip on steel + `🎸 Bass: G` = **`G9`**; `Dm7` grip on steel + `🎸 Bass: G` = **`G9sus4 / G11`**). |

3. **Enharmonic & Dual-Identity Validation (`C6 === Am7` When No Bass Is Specified):**
   - In Levels 1–2 (when no external `🎸 Bass Root` is specified), if a 4-string grip contains the exact pitch classes `{C, E, G, A}`, accept **both `C6` and `Am7`** (or for a symmetrical `dim7` / `aug` grip, accept any of its chord tones as the root) as `✓ Correct!`, and note both harmonic identities in the explanation card. When a `🎸 Bass Player Root` IS specified in Level 3 (or when `Lowest String = Root` is enforced), grade against the exact implied root and quality.

#### **B. Fretboard Cabinet Presentation During `Grip Chord ID`**
- Auto-expand the **`Slim Neck` Blind Fretboard Cabinet** and **Inline Pedal Strip** directly above the Arena:
  - Mask all note names and interval roles across the neck.
  - Highlight the target fret column $F$ and illuminate the **3 or 4 active grip cells** with high-contrast glowing `[ ? ]` badges, while dimming non-picked strings to `25%` opacity.
  - Highlight any engaged pedals/levers (`A+B`, `P5+P6`, `LKL`) in amber/teal on the Inline Pedal Strip and in the prompt header (`Fret 5 · Engaged: A + B` · `🎸 Bass Root: C`).
  - Provide a `🔊 Strum Grip` button that arpeggiates the 3–4 steel strings (plus the low bass root note when a `🎸 Bass Root` is active).

#### **C. Full-Spectrum Dual Answer Interface: Text Input + Dual SVG Selector Wheels (`Root Wheel` + `Quality Wheel`)**
Instead of limiting the user to 4 multiple-choice buttons, mount a clean, modern **Dual-Input Chord Answer Deck** directly beneath the Fretboard where the user can either **type the chord** OR **click the two SVG wheels**:

```
+-----------------------------------------------------------------------------------+
|  IDENTIFY THE 4-STRING GRIP AT FRET 3 (PEDALS: A + B)      [ 🎸 Bass Root: F ]    |
+-----------------------------------------------------------------------------------+
|  [ ⌨ Type Chord Symbol:  e.g. FMaj9, C#m7b5, G7...  ]  [ ✓ Submit Answer (↵) ]   |
+-----------------------------------------------------------------------------------+
|         WHEEL 1: ROOT (Circle of 5ths)        WHEEL 2: CHORD QUALITY (Even Ring)  |
|                     [ C ]                                   [ Maj ]               |
|               [ F ]       [ G ]                       [ 13 ]       [ m ]          |
|            [ Bb ]           [ D ]                  [ Maj9 ]         [ 6 ]         |
|           [ Eb ]   (  F  )   [ A ]                [ 9 ]   ( Maj9 )   [ m6 ]       |
|            [ Ab ]           [ E ]                  [ dim7 ]         [ 7 ]         |
|               [ Db ]     [ B ]                        [ m7b5 ]   [ Maj7 ]         |
|                    [ F# ]                                   [ m7 ]                |
+-----------------------------------------------------------------------------------+
```

1. **Synchronized Direct Text Input (`#trainerChordTextInput`):**
   - A clean, keyboard-accessible text field (`placeholder="Type chord (e.g. Fmaj9, Cm7, G7#9) & press Enter"`).
   - Uses a forgiving chord symbol parser that accepts standard notation (`Fmaj7`, `FM7`, `FΔ7`, `fm7`, `F-7`, `Fmin7`, `F7`, `Fdom7`, `Fm7b5`, `Fø7`, `Fdim7`, `F°7`, `F6/9`, `F7alt`, etc.).
   - Typing a root and quality automatically highlights the matching **Root wedge on Wheel 1** and **Quality wedge on Wheel 2** in real time; pressing `Enter` submits the answer immediately.
2. **Wheel 1 — `Root Selector Wheel` (Circle of Fifths SVG Dial):**
   - A responsive SVG radial wheel (`220px × 220px`) modeled strictly on the **Circle of Fifths**:
     - **`C` sits at 12 o'clock (`0°`)**.
     - Proceeding **clockwise by 5ths (`+30°` per step):** `G` (`30°`), `D` (`60°`), `A` (`90°`), `E` (`120°`), `B` (`150°`), `F♯/G♭` (`180°`).
     - Proceeding **counter-clockwise by 4ths (`-30°` per step):** `F` (`330°`), `B♭` (`300°`), `E♭` (`270°`), `A♭` (`240°`), `D♭/C♯` (`210°`).
   - Clicking any of the 12 angular wedges selects that Root pitch and updates the center hub readout.
3. **Wheel 2 — `Chord Quality Wheel` (Dynamic Difficulty-Scoped SVG Dial):**
   - A matching `220px × 220px` SVG radial wheel positioned beside Wheel 1 (stacking cleanly via `flex-wrap` on narrow mobile screens with zero horizontal scrollbars).
   - Dynamically populates its angular wedges (`N` qualities spaced evenly at $\frac{360^\circ}{N}$ intervals around the circle) based on the active difficulty level (`Basic: 2–5 wedges`, `Intermediate: 10 wedges`, `Advanced: 16 wedges`), so every quality label is evenly distributed, legible, and clickable in 1 tap.
   - Selecting both a Root on Wheel 1 and a Quality on Wheel 2 updates the center hub and illuminates **`[ ✓ Submit: F Maj9 ]`**.

---

### 4.2 UPGRADED Question Type: `🧭 Same-Fret Voice-Leading Pivot` (Viable 3- or 4-Note Playable Grips)

1. **Replace Whole-Fret 10-String Slices with Authentic 3- or 4-Note Grips:**
   - Update `Same-Fret Voice-Leading Pivot` so every question is generated from a **pair of viable, playable 3- or 4-note grips (`Grip A → Grip B`) at the same anchor fret $F$**:
     - **Starting State (Displayed on the Blind Fretboard Cabinet):** Illuminates the exact **3 or 4 strings** of `Grip A` (e.g., `C Major` on `S4·5·6` or `S3·4·5·6` at Fret $F$, with its starting pedals/levers shown) and labels the chord tones (`R, 3, 5` or `?`).
     - **Target Prompt:** **`Pivot `C Maj` → `F Maj` at Fret 8 (Strings 4·5·6): Engage Target Pedals/Levers`** (or when a 1-string right-hand grab shift accompanies the pivot on C6/E9, clearly highlights the 3–4 target strings on the neck).
     - **Interactive Answer Execution:** The user clicks the exact pedal(s) and/or knee lever(s) in the **Interactive Pedal & Knee Lever Bay** (with pull descriptions masked) and clicks **`[ ✓ Engage Pivot ]`**.
     - **Audio-Visual Payoff:** On submission, Pedalgogue plays the 3- or 4-note starting grip (`C Maj`), audibly glides the pulled strings via Web Audio pitch-bend glissando into the 3- or 4-note target grip (`F Maj`), and reveals the exact note names and interval roles (`1, 3, 5, 6/7`) on those 3–4 strings!

## 5. Streamlining the Session Control Bar, Active Arena & Copy Tightening

### 5.1 Consolidate the 3 Redundant Control Bars Into 1 Wrap-Safe Studio Control Bar

1. **Delete the Duplicate Top Persistent Quiz Bar (`EAR TRAINING • WORLD 1 | Score: 0/0... | ▶ Start`):**
   - Remove the persistent quiz bar above the Trainer card so session controls exist in **one** canonical place.
2. **Single Wrap-Safe Session Control Bar (`flex-wrap`, Zero Horizontal Scrollbars):**
   - **Track Selector:** `[ 🎸 Applied Steel (Default) | 🎧 Ear Training | 🎛 Custom (15) ]`
   - **Session Format:** `[ 🎯 Standard: 10 Qs ▾ | ⏱ Blitz: 1m / 2m / 3m / 5m ]`
   - **Context Controls:**
     - When `Applied Steel` is active: `[ Frets 0–12 | Frets 0–24 ]` · `[ Difficulty: Lv 1 | Lv 2 | Lv 3 ]` · `[ ✓ Auto-Play ]`
     - When `Ear Training` is active: `[ Key: C ▾ ]` · `[ 🎹 Hear Cadence ]` · `[ ✓ Cadence First ]` · `[ ✓ Auto-Play ]`
   - **Primary Action:** **`[ ▶ Start Session ]`**

### 5.2 Clean Two-State View Switch (`Setup View` ↔ `Active Arena View`)

1. **Hide Setup Cards & Scoreboard During an Active Session:**
   - When `▶ Start Session` is clicked (or when any individual drill pill's quick-start `▶` icon is clicked), collapse the curriculum setup grid and bottom scoreboard so only the **Blind Fretboard / Pedal Deck** and the **Active Question Arena** are mounted on screen.
2. **Smart Instrument Auto-Docking (And Removing the Duplicate 13-Fret String Selector Board):**
   - Automatically expand the **`Slim Neck` Blind Fretboard Cabinet** and/or **Inline Pedal Strip** whenever an `Applied Steel` session starts.
   - In `🎯 String Target Finder`, highlight the target string row (`String 8`) directly on the main `Slim Neck` Fretboard Cabinet so the user taps the target fret cell right on the neck—and **delete the duplicate `SYNCHRONIZED 13-FRET STRING SELECTOR BOARD` button grid** below.
   - Replace the 26-word orange `BLIND QUIZ MODE 🎯` banner with a compact pill inside the Fretboard header: **`🎯 Blind Quiz Mode`**.

### 5.3 Strip Boilerplate Paragraphs Out of Prompts & Clean Up Answer Buttons

| Drill Module | Current Verbose Prompt (`35–45 words`) | Streamlined High-Contrast Prompt (`6–10 words`, Zero Subtitle) |
| :--- | :--- | :--- |
| **`🏷 Grip Chord ID` *(NEW)*** | *(New Module)* | **`Name the 4-String Grip at Fret 3 (`A + B`)`** *(+ `🎸 Bass Root: F` badge in Lv 3)* |
| **`🧭 Same-Fret Pivot` *(UPGRADED)*** | *"Inspect the stationary-bar position on the Fretboard Diagram and click the correct pedal and/or knee lever combination in the Pedal Bay:"* | **`Pivot 3-Note Grip `C Maj` → `F Maj` at Fret 0 (`S4·5·6`): Select Pedals`** |
| **`🎯 String Target Finder`** | *"Click the fret along String 8 (Open / Pedals Up) on the Fretboard Diagram above that produces pitch class A..."* | **`Find Pitch [ A ] on String 8 (Open)`** *(Tap the fret on String 8 above)* |
| **`📍 Fretboard Note Radar`** | *"Inspect the Fretboard Diagram in its indicated pedal/lever state (note names hidden) and identify the highlighted '?' note..."* | **`Identify the `?` Note on String 5 · Fret 3 (`P5` Down)`** |
| **`⚙ Changer & Splits`** | *"Click the appropriate animated pedal or knee lever toggle directly in the Pedal Bay (pull functions hidden)..."* | **`Which Pedal or Lever Raises String 5 (`G3 → A3`)?`** |
| **`🧩 Grip Voicing Anatomy`** | *"Inspect the multi-string grip displayed on the Fretboard Diagram with its pedals toggled and identify the harmonic role..."* | **`Identify the Chord Role of `?` (`String 4 · Fret 5`) in `F Maj7`** |
| **`🎯 Scale Degree ID`** | *"Listen to the I–IV–V–I cadential anchor in Key of C establishing the tonic, then select the target note's Scale Degree..."* | **`Identify the Scale Degree in Key of C`** *(Buttons cleaned from `Deg 1 (I)` to **`1` / `I`**)* |

## 6. Consolidated Implementation Checklist

| # | Scope Area | Concrete Engineering Action |
| :--- | :--- | :--- |
| **1** | **Global `Slim Neck` Across All Modes** | Expose `[ ↕ Slim Neck ]` in the global Fretboard Cabinet header across all 8 workstation modes (`Chords`, `Scales`, `Grip Lab`, `Progression Lab`, `Picking Drills`, `Trainer`, `Chart Writer`, `Tab Writer`) and persist in `localStorage`. |
| **2** | **`Grip Lab` Silent Deselection** | In `Grip Lab` (`gripanalyzer`), only invoke `soundEngine.playNote(...)` when adding a string cell to `selectedStrings`; never play audio when deselecting/removing a cell. |
| **3** | **Trainer Track Priority & Unified Grid** | Make `🎸 Applied Steel` the default landing track; merge individual drill focus pills into the 4 Tier cards and 5 World cards; delete the duplicate 14-card bottom `Curriculum Mastery Matrix`; convert `Blitz` into a universal `[ 🎯 Standard \| ⏱ Blitz ]` session mode toggle. |
| **4** | **New `🏷 Grip Chord ID` Drill (`Applied Steel`)** | Implement procedural viable 3- & 4-string grip generation across `Basic` (Open Maj/Min), `Intermediate` (Pedals + 7ths/6ths/Dim/Aug), and `Advanced` (All chords + `🎸 Bass Player Root` implied upper-structure voicings), paired with the synchronized **Text Input + Circle-of-Fifths Root Wheel + Dynamic Quality Wheel**. |
| **5** | **Upgraded `🧭 Same-Fret Pivot` Drill** | Generate all Same-Fret Pivot prompts from viable 3- or 4-note playable grips illuminated on the Blind Fretboard Cabinet, with glissando audio playback from Grip A → Grip B. |
| **6** | **Zero-Clutter Active Arena & Wrap-Safe Bars** | Hide setup cards and scoreboard while a session is active; auto-expand the `Slim Neck` Blind Fretboard for `Applied Steel`; delete the duplicate 13-Fret String Selector Board; enforce `flex-wrap` with **zero horizontal scrollbars** on all headers and toolbars. |