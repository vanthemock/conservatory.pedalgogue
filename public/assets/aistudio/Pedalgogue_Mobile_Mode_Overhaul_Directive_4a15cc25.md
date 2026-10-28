# Pedalgogue Trainer Mode — Ultra-Deep-Dive UI/UX Audit & Streamlining Directive

**Target Application:** [Pedalgogue Live Suite (`Trainer` Mode)](https://pedalgogue.mickholdsworth.com/)  
**Reference Artifacts:** [Pedalgogue Trainer Mode System Architecture & Spec](https://docs.google.com/document/d/10UgkCT392YtMfQjWBa4L2AFpDGpd3I4rrhRhqmygnm0/edit?usp=drivesdk&ouid=110147681088193683983) · [Pedalgogue UI & Copy Audit](https://docs.google.com/document/d/118k-u7pHEUrvttJ4_NgBQvw2CL8bueH-CKUJfpqi-p0/edit?usp=drivesdk&ouid=110147681088193683983) · [Pedalgogue Core Source](https://drive.google.com/file/d/1yLLhGEpO4D4uWo6AUqix3gDV6J-PGfzn/view?usp=drivesdk)  
**Objective:** Rigorous, end-to-end UI/UX streamlining, organizational restructuring, and visual modernization directive for **Trainer** mode on [Pedalgogue](https://pedalgogue.mickholdsworth.com/)—promoting **Applied Steel** to the default primary focus, eliminating triple-rendered curriculum matrices and verbose instructional copy, unifying session controls, locking active drills into a clean zero-clutter arena, and strictly enforcing **zero horizontal scrollbars on headers and toolbars** across all display sizes (`flex-wrap` and responsive CSS Grid only).

## 1. Executive Diagnostic: Live Audit of Trainer Mode on `pedalgogue.mickholdsworth.com`

An exhaustive live inspection of **Trainer** mode across Desktop (`1440px`) and Mobile (`375px–430px`) viewports—testing setup configurations, active drills in both **Applied Steel** and **Ear Training**, **Custom (14)**, **Blitz**, and the **End-of-Session Summary**—uncovered **7 major structural and UX bottlenecks**:

| Diagnostic Category | Verbatim Live Behavior on `pedalgogue.mickholdsworth.com` | Root-Cause UX / Organizational Flaw | Severity |
| :--- | :--- | :--- | :--- |
| **1. Inverted Default Track & Collapsed Instruments** | Defaults to `Ear Training` (`World 1 • Scale Degrees`) on entry while collapsing both the **Fretboard Cabinet** (`▼ Show Neck`) and **Pedals & Levers Bay** (`▼ Show`). | Hides Pedalgogue's signature pedal steel mechanics (`Applied Steel`) behind a secondary tab and starts with the Fretboard and Pedal Bay collapsed—so when a user switches to `Applied Steel`, the neck they need to inspect/click is closed. | **CRITICAL** |
| **2. Triple-Rendered Curriculum Matrices (`~650` Words of Duplicate Copy)** | Renders all 14 drill modules in **3 separate places** on the same page:<br>1. Top `Path A Worlds` (5 cards) / `Path B Tiers` (4 cards)<br>2. Bottom `Curriculum Mastery Matrix` (8 Ear cards + 6 Applied Steel cards with 25-word descriptions and `Focus This Ear Module` / `Focus This Applied Category` buttons)<br>3. `Custom (14)` checkbox list. | The bottom 14-card `Curriculum Mastery Matrix` stays permanently visible beneath the setup panel simply to provide per-module `Focus This...` buttons that the top Tier/World cards lack—doubling page height and repeating every module title and description verbatim. | **CRITICAL** |
| **3. Triple-Duplicated Session & Audio Toolbars** | Renders 3 overlapping status/control bars:<br>1. Top Persistent Quiz Bar (`EAR TRAINING • WORLD 1 \| Score: 0/0 • Streak: 🔥 0 \| Replay \| Cadence (C) \| ▶ Start`)<br>2. Setup Priming Bar (`KEY: C (#/b) \| Hear Cadence (C) \| Play Cadence First \| Auto-Play \| Fret Range \| Questions \| ▶ Launch Training Session`)<br>3. Active Question Header (`Score: 0 \| 🔥 Streak: 0 \| Finish & Summary` + `🎹 Replay Cadence \| 🔔 Play Tonic \| 🔊 Replay Audio`). | Three different bars display `Start/Launch`, `Score/Streak`, and `Cadence/Replay` simultaneously, creating severe visual clutter and taking up vertical space. | **HIGH** |
| **4. Setup & Matrix Remain Mounted During Active Quiz** | Launching a session (`▶ Start`) renders the Active Question Arena *without* hiding the Setup Panel above it or the 14-card Curriculum Mastery Matrix and Scoreboard below it. | Surrounds the active question prompt with `>1,200px` of inactive setup chrome and curriculum cards, causing visual distraction and vertical overflow on laptops and mobile screens. | **CRITICAL** |
| **5. Duplicate `Synchronized 13-Fret String Selector Board` in Applied Steel** | In `🎯 String Target Finder`, the prompt instructs the user to click the Fretboard Diagram above, AND renders a separate `SYNCHRONIZED 13-FRET STRING SELECTOR BOARD — STRING 8` (`Fret 0`..`Fret 12`) inside the question card. | Exists as a workaround because the main Fretboard Cabinet starts collapsed (`▼ Show Neck`). Auto-mounting the compact Blind Fretboard Cabinet directly above the prompt makes the duplicate 13-button row completely unnecessary. | **HIGH** |
| **6. `Blitz` Treated as a Separate Tab Instead of a Session Timer Mode** | Places `Blitz` (`1 Min`, `2 Min`, `3 Min`, `5 Min`) as the 4th navigation tab alongside `Ear Training`, `Applied Steel`, and `Custom (14)`, forcing Blitz to pull from all 14 modules indiscriminately. | Prevents users from running a **Timed Blitz on a specific Applied Steel tier or drill** (e.g., a 1-Minute `Fretboard Note Radar` Blitz or a 2-Minute `Changer Mechanics` Blitz). | **HIGH** |
| **7. Verbose Prompts, Subtitles & Repetitive `Deg ` Prefixes** | Question prompts run 35–45 words across two paragraphs (`"Listen to the I–IV–V–I cadential anchor..."` + `"Full 12-Degree Functional Scale Board..."`), and all 12 scale degree buttons repeat `Deg ` (`Deg 1 (I)`..`Deg 7 (vii°)`). | Forces the user to read a paragraph of boilerplate text on every question to find the 2-word target (`Pitch A` on `String 8`, or `Scale Degree`), slowing down rapid recall and Blitz QPM. | **HIGH** |

## 2. Two-Track Architecture & Nomenclature Survival Audit

### 2.1 Why the Two-Track Design (`Applied Steel` + `Ear Training`) Should Be Retained—With `Applied Steel` as Track 1 (Default)

1. **Preserve the Two Pedagogical Tracks, Flip Their Priority Order:**
   - **Track 1 (Default Focus): `Applied Steel` (6 Instrument-Applied Drills across 4 Progressive Tiers)** — Directly exercises neck geography (`Note Radar`, `String Target`), copedent changer mechanics (`Changer & Splits`), multi-string harmony (`Grip Anatomy`, `Staff to Tab`), and stationary-bar voice leading (`Same-Fret Pivots`) using the live C6, E9, or U12 Fretboard and Pedal Bay. Making **`Applied Steel`** the default landing track immediately grounds Trainer mode in the pedal steel guitar.
   - **Track 2: `Ear Training` (8 Functional & Steel-Contextualized Audio Drills across 5 Worlds)** — Exercises tonic-anchored scale degrees, NNS progressions, lead-over-chord separation, pocket triad inversions, pedal-glissando intervals, extended chord qualities, melodic contours, and 4-bar NNS turnarounds.
   - **Track 3: `Custom Mix` (Granular Multi-Drill Builder)** — Allows checking any combination of the 6 `Applied Steel` and 8 `Ear Training` drills (`14 total`).

### 2.2 Convert `Blitz` from a Separate Tab into a Universal Session Mode Toggle (`Standard` vs. `⏱ Blitz`)

Instead of isolating `Blitz` as a 4th tab that only runs a random 14-module soup:
- Replace the 4-tab bar (`Ear Training | Applied Steel | Custom (14) | Blitz`) with a **3-Tab Curriculum Track Selector**:
  **`[ 🎸 Applied Steel (Default) | 🎧 Ear Training | 🎛 Custom Mix ]`**
- Place a **Session Format Switch** right in the Session Control Bar:
  **`Mode: [ 🎯 Standard (10 Qs) | ⏱ Blitz Timer (1m / 2m / 3m / 5m) ]`**
- **Functional Upgrade:** Users can now run a **1-Minute Blitz** on *any* selected track, tier, or individual drill (e.g., a 60-second `Fretboard Note Radar` speed drill, a 2-minute `Same-Fret Pivot` blitz, or a full `Custom Mix` blitz), while also adding a compact custom seconds/questions stepper!

## 3. Eliminating the Triple-Rendered Curriculum Matrix (Unifying Tiers & Individual Drill Focus)

### 3.1 Merge the Bottom 14-Card "Curriculum Mastery Matrix" Directly Into the Top Tier/World Cards

Currently, the top of `Applied Steel` shows 4 Tier cards (`Tier 1`–`Tier 4`), while the bottom of the page renders 6 separate Category cards (`Focus This Applied Category`) just so a user can isolate a single drill (and likewise 5 World cards + 8 Module cards for `Ear Training`).

**Unified Tier & Drill Card Design (Eliminates 14 Duplicate Bottom Cards & ~450 Words of Copy):**
Render a single, clean **2×2 Responsive Grid of Tier Cards** for `Applied Steel` (and a compact grid of World Cards for `Ear Training`) where **each Tier Card contains clickable sub-pills for its individual drills**:

| Unified `Applied Steel` Tier Card | Card Header Action (Selects Full Tier) | Interactive Drill Pills Inside the Card (Click to Focus 1 Drill, or `▶` to Instant-Start) |
| :--- | :--- | :--- |
| **Tier 1 · Neck Geography** | `[ Select Tier 1 (Both) ]` | • **`[ 📍 Note Radar ]`** *(Identify `?` pitch on neck)*<br>• **`[ 🎯 String Target ]`** *(Click target pitch on string)* |
| **Tier 2 · Copedent Mechanics** | `[ Select Tier 2 ]` | • **`[ ⚙ Changer & Splits ]`** *(Click the pedal/lever that pulls the target string)* |
| **Tier 3 · Grips & Sight-Reading** | `[ Select Tier 3 (Both) ]` | • **`[ 🧩 Grip Anatomy ]`** *(Identify interval role `R, 3, 5, 7, 9` in grip)*<br>• **`[ 🎼 Staff to Tab ]`** *(Sight-read staff note onto neck + pedals)* |
| **Tier 4 · Stationary-Bar Voice Leading** | `[ Select Tier 4 ]` | • **`[ 🧭 Same-Fret Pivots ]`** *(Engage pedal/lever combo to pivot chords at one fret)* |

Similarly, inside **`Ear Training`**, each World card (`World 1`–`World 5`) houses its clickable drill pills directly inside the card:
- **World 1 · Scale Degrees:** `[ 🎯 Scale Degree ID (1–7) ]`
- **World 2 · NNS Harmony:** `[ 🏛 NNS Progressions ]` · `[ 🎹 4-Bar Turnaround ID ]`
- **World 3 · Lead Over Chords:** `[ 🎤 Melody Over Harmony ]`
- **World 4 · Pocket Inversions:** `[ 📐 Triad Inversions (R / 1st / 2nd) ]`
- **World 5 · Intervals, Chords & Modes:** `[ 👂 Intervals & Bends ]` · `[ 🎧 Extended Chord Quality ]` · `[ 🎶 Melodic Dictation ]`

**Result:**
1. Clicking a **Tier/World Card Header** selects all drills in that tier; clicking an **individual Drill Pill** inside the card focuses solely on that single drill (with a `1-sentence` hover tooltip `?` explaining the rules).
2. **Delete the entire 14-card bottom `Curriculum Mastery Matrix` (`Track I` & `Track II` bottom grids)**, cutting vertical page length by `>65%` and removing all triplicated module descriptions!

## 4. Streamlining the Session Control Bar & State Transitions (`Setup` ↔ `Active Arena`)

### 4.1 Consolidate the 3 Redundant Control Bars Into 1 Wrap-Safe Studio Control Bar

1. **Delete the Duplicate Top Persistent Quiz Bar (`EAR TRAINING • WORLD 1 | Score: 0/0... | ▶ Start`):**
   - When configuring a session, you only need **one** Session Control Bar directly inside the Trainer header.
2. **Context-Aware Session Control Bar (Zero Horizontal Scrollbars — Uses `flex-wrap`):**
   - **Always Visible:**
     - **Track Tabs:** `[ 🎸 Applied Steel | 🎧 Ear Training | 🎛 Custom (14) ]`
     - **Format & Length:** `[ 🎯 Standard: 10 Qs ▾ | ⏱ Blitz: 1m / 2m / 3m / 5m ]`
     - **Fret Range (Shown for `Applied Steel` & `Custom`):** `[ Frets 0–12 | Frets 0–24 ]`
     - **Key & Cadence Controls (Shown for `Ear Training` & `Custom`; hidden when pure `Applied Steel` is selected unless needed):** `[ Key: C ▾ ]` · `[ 🎹 Hear Cadence ]` · `[ ✓ Cadence First ]` · `[ ✓ Auto-Play ]`
     - **Primary CTA:** **`[ ▶ Start Session ]`**
   - *No-Horizontal-Scrollbar Guarantee:* All header and toolbar groups use `flex flex-wrap items-center gap-2` (never `overflow-x-auto` on headers), wrapping cleanly into 2 balanced lines on smaller tablet/mobile viewports without ever spawning a horizontal scrollbar.

### 4.2 Clean State Machine: Hide Setup & History While a Session Is Active

Currently, clicking `▶ Launch Training Session` leaves the entire Setup Panel above the question and the Scoreboard below the question visible.
- **State 1 — `Setup & Dashboard View` (When Idle):**
  - Displays the **Session Control Bar**, the **4-Card Applied Steel Grid** (or Ear/Custom grid), and the compact **Personal Best & Recent Runs Strip** directly below it. Everything fits on **one single desktop screen (`~720px` total height)** with zero scrolling!
- **State 2 — `Active Training Arena View` (When Session is Running):**
  - Automatically collapses the curriculum setup cards and the bottom Scoreboard.
  - Mounts **only** the required **Blind Instrument Deck** (Fretboard Cabinet and/or Inline Pedal Bay for `Applied Steel`) + the **Active Question Arena Card** right below it, locking the entire active drill experience into a single non-scrolling viewport.
  - Clicking `✕ Exit / Configure` or `Finish & Summary` returns cleanly to `Summary` or `Setup View`.

### 4.3 Smart Instrument Auto-Mounting for `Applied Steel` (And Removing the Duplicate 13-Fret Selector Board)

1. **Auto-Open the Compact Blind Fretboard & Inline Pedal Strip When an `Applied Steel` Drill Starts:**
   - Instead of starting with the Fretboard Cabinet (`▼ Show Neck`) and Pedal Bay (`▼ Show`) collapsed, automatically expand the required instrument in **Compact Blind Mode** when an `Applied Steel` session starts:
     - **`📍 Note Radar` & `🧩 Grip Anatomy`:** Auto-expand the **Compact Fretboard Cabinet** (with `?` target note highlighted) + render the **12-Note Chromatic Pad** or **Interval Role Pad** directly below it.
     - **`🎯 String Target Finder`:** Auto-expand the **Compact Fretboard Cabinet** with the target string row (`String 8`) highlighted so the user clicks the target fret **directly on the 10/12-string Fretboard Cabinet**. **Delete the redundant `SYNCHRONIZED 13-FRET STRING SELECTOR BOARD — STRING 8` button grid** inside the question card!
     - **`⚙ Changer & Splits` & `🧭 Same-Fret Pivots`:** Auto-expand the **Interactive Blind Pedal & Knee Lever Bay** (`P5..P8`, `LKL..RKR` with pull functions masked) and the Fretboard slice so the user toggles the pedals directly in the bay.
     - **`🎼 Staff to Tab`:** Auto-expand both the **Compact Fretboard Cabinet** and **Inline Pedal Strip** right beneath the engraved staff prompt.
2. **Replace the Full-Width Orange `BLIND QUIZ MODE 🎯` Banner with a Compact Header Pill:**
   - Remove the 26-word orange warning banner (`"BLIND QUIZ MODE 🎯 TRAINER & APPLIED STUDIES NECK READY..."`) and replace it with a compact badge inside the Fretboard Cabinet title bar: **`🎯 Blind Quiz Mode (Notes & Pulls Masked)`**.

## 5. Active Question Arena & Copy Tightening Specification

### 5.1 Strip Boilerplate Paragraphs Out of Active Question Prompts

During an active round (especially in `Blitz` mode), users need to parse the target question in **under 0.5 seconds** without reading a 40-word paragraph every turn:

| Drill Module | Current Verbatim Question & Subtitle Copy (`35–45 words`) | Streamlined High-Contrast Prompt (`5–9 words`, Zero Subtitle) |
| :--- | :--- | :--- |
| **`🎯 String Target Finder`** | *"Click the fret along String 8 (Open / Pedals Up) on the Fretboard Diagram above that produces pitch class A:"* + *"Click the target fret cell directly on String 8 of the Fretboard Diagram above (or use the synchronized 13-Fret board below)."* + `NOTE NAMES MASKED UNTIL ANSWERED` | **`Find Pitch [ A ] on String 8 (Open)`** *(Tap the fret on String 8 above)* |
| **`📍 Fretboard Note Radar`** | *"Inspect the Fretboard Diagram in its indicated pedal/lever state (note names hidden) and identify the highlighted '?' note on the Chromatic Answer Board:"* | **`Identify the `?` Note on String 5 · Fret 3 (`P5` Down)`** |
| **`⚙ Changer & Splits`** | *"Click the appropriate animated pedal or knee lever toggle directly in the Pedal Bay (pull functions hidden) that performs the requested string change:"* | **`Which Pedal or Lever Raises String 5 (`G3 → A3`)?`** |
| **`🧩 Grip Voicing Anatomy`** | *"Inspect the multi-string grip displayed on the Fretboard Diagram with its pedals toggled and identify the harmonic role of the target voice:"* | **`Identify the Chord Role of `?` (`String 4 · Fret 5`) in `F Maj7`** |
| **`🧭 Same-Fret Pivot`** | *"Inspect the stationary-bar position on the Fretboard Diagram and click the correct pedal and/or knee lever combination in the Pedal Bay:"* | **`Pivot `C Maj` → `F Maj` at Fret 0: Select Pedal/Lever Combo`** |
| **`🎯 Scale Degree ID`** | *"Listen to the I–IV–V–I cadential anchor in Key of C establishing the tonic, then select the target note's Scale Degree (Chromatic Ref #9):"* + *"Full 12-Degree Functional Scale Board • Tonic reference is marked on the Fretboard above; target note reveals on answer."* | **`Identify the Scale Degree in Key of C`** |

### 5.2 Clean Up Answer Pad Buttons & Scoreboard Footer

1. **Remove Repetitive `Deg ` Prefixes from the 12-Degree Scale Board:**
   - Replace `Deg 1 (I)`, `Deg b2 (bII)`, `Deg 2 (ii)`... `Deg 7 (vii°)` with clean, high-contrast two-tier buttons inside a responsive `6 × 2` (desktop) / `4 × 3` (mobile) CSS Grid:
     - Primary top line (`16px` bold monospace): **`1`**, **`♭2`**, **`2`**, **`♭3`**, **`3`**, **`4`**, **`♯4/♭5`**, **`5`**, **`♭6`**, **`6`**, **`♭7`**, **`7`**
     - Subscript bottom line (`11px` muted): `I`, `♭II`, `ii`, `♭III`, `III`, `IV`, `♯IV/♭V`, `V`, `♭VI`, `vi`, `♭VII`, `vii°`
2. **Condense the Bottom Scoreboard into a Sleek 1-Row Telemetry Strip:**
   - In `Setup View`, replace the tall multi-row `Session History & Personal Best Scoreboard` empty state with a compact horizontal telemetry bar (`Best Score: 0` · `Best QPM: 0.0` · `Best Streak: 🔥 0` · `[ 📜 View Recent Runs (0) ▾ ]` · `[ Reset ]`) that expands only when sessions exist or when clicked.

## 6. Before-vs-After Trainer Mode Comparison

| UX / Structural Dimension | Current Live Trainer Build (`pedalgogue.mickholdsworth.com`) | Optimized Trainer Architecture |
| :--- | :--- | :--- |
| **Default Track on Entry** | `Ear Training` (`World 1`), with Fretboard & Pedal Bay collapsed | **`🎸 Applied Steel` (`Tier 1–4`), with Compact Blind Neck ready** |
| **Curriculum Display** | Rendered **3 times** (Top Path Cards + Bottom 14-Card Matrix + Custom Checkboxes) | **1 Unified Grid of 4 Tier Cards with nested individual Drill Pills** |
| **Time Trial Blitz Scope** | Isolated 4th tab forcing all 14 modules together | **Universal `[ 🎯 Standard \| ⏱ Blitz ]` toggle usable on any Track, Tier, or Single Drill** |
| **Control & Status Bars** | 3 overlapping bars showing `Score`, `Cadence`, and `Start/Replay` | **1 Wrap-Safe Setup Bar (Idle) → 1 Compact Arena Header (Active)** |
| **Active Session Viewport** | Setup cards + 14-card Matrix + Scoreboard stay visible (`>1,400px` tall) | **Clean `Active Arena View` (hides setup & matrix while practicing)** |
| **String Target Finder UI** | Renders both the top Fretboard AND a duplicate 13-button `String Selector Board` | **Clicks directly on the auto-expanded Blind Fretboard Cabinet** |
| **Horizontal Scrollbars on Headers** | Risk of overflow on narrow screens | **Strictly `0` (`flex-wrap` + responsive CSS Grid across all breakpoints)** |