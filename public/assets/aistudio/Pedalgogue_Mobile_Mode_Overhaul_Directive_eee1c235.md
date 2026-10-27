# Pedalgogue Tab Writer Mode — Ultra-Deep-Dive UI/UX Audit & Streamlining Directive

**Target Application:** [Pedalgogue Live Suite (`Tab Writer` Mode)](https://pedalgogue.mickholdsworth.com/)  
**Reference Artifacts:** [Pedalgogue Core Source](https://drive.google.com/file/d/1yLLhGEpO4D4uWo6AUqix3gDV6J-PGfzn/view?usp=drivesdk) · [Pedalgogue UI & Copy Audit](https://docs.google.com/document/d/118k-u7pHEUrvttJ4_NgBQvw2CL8bueH-CKUJfpqi-p0/edit?usp=drivesdk&ouid=110147681088193683983) · [Pedalgogue Feature & UX Requirements Note](https://docs.google.com/document/d/1U7AdY01w_SL44aFZ8-n9jbvVjATWgY892viXGffOI8A/edit?usp=drivesdk&ouid=110147681088193683983)  
**Objective:** Exhaustive architectural, layout, and UX optimization directive for **Tab Writer** mode on the newly deployed production build of [Pedalgogue](https://pedalgogue.mickholdsworth.com/)—streamlining duplicated controls, eliminating vertical scroll fatigue between the Fretboard and Score, unifying the Grand Staff and Tablature timelines, and modernizing desktop and mobile workflows while retaining **100% of existing functionality**.

## 1. Executive Diagnostic: Live Audit of the New Tab Writer Build

An end-to-end live inspection of **Tab Writer** on [Pedalgogue](https://pedalgogue.mickholdsworth.com/) across Desktop (`1440px`) and Mobile (`375px–430px`) viewports revealed that while the underlying engine is remarkably capable (bi-directional Grand Staff + 10/12-string Tablature, 4-voice separation, ergonomic copedent solver, alternative position cycler `⇄ Pos`, 16-pattern stamper, and section slicer to Chart Writer), the UI suffers from **severe control duplication, vertical fragmentation across 4 separate draggable cards, and a 600px–800px spatial disconnect between note input and score output**.

### 1.1 The Duplication & Redundancy Audit (Zero-Loss Consolidation Map)

Currently, identical controls and state inputs are repeated **2 to 4 times** across different horizontal bars inside Tab Writer:

| Duplicated Function | Where It Currently Appears on the Live Site (Verbatim) | Why It Hurts UX & Layout Density | Single Canonical Target Location |
| :--- | :--- | :--- | :--- |
| **`Load .MID` (Rendered 4×)** | 1. Top Transport Bar (`📂 Load .MID`)<br>2. Grand Staff Sub-Bar 1 (`📂 Load .MID File`)<br>3. Voice Inspector Header (`📂 Load .MID File...`)<br>4. Bottom Track Footer (`Load .MID`) | Clutters 4 separate toolbars with the exact same file-picker trigger while scattering MIDI sample files (`G Maj Steel Lick.mid`, etc.) to the bottom of the page. | **1 Button (`📂 MIDI & Samples ▾`)** in the Master Studio Bar opening a unified MIDI Import, Sample Preset & Solver Popover. |
| **`Print Score` (Rendered 3×)** | 1. Top Transport Bar (`🖨 Print Score`)<br>2. Grand Staff Sub-Bar 1 (`🖨 Export / Print Grand Staff Score`)<br>3. Bottom Track Footer (`🖨 Print`) | Three identical print triggers compete visually with note-entry tools. | **1 Split Menu (`🖨 Export / Print ▾`)** in the Master Studio Bar (housing `Print Score`, `Export .MID`, `Copy ASCII`, `Share Link`). |
| **`Play`, `Track Title` & `BPM` (Rendered 2×)** | 1. Top Header Bar (`🎵 [Title]`, `▶ Play`, `BPM: [108]`)<br>2. Bottom Track Footer (`SONG / TRACK TITLE`, `BPM: 108`, `▶ Play`) | Duplicating transport and metadata at the very top and very bottom of the module wastes an entire footer row. | **Master Studio Bar (Top of Tab Writer)** — delete the redundant bottom footer bar entirely. |
| **`Scroll` vs. `Page (1p)` Toggle (Rendered 2×)** | 1. Top Transport Bar (`Scroll` \| `Page (1p)`)<br>2. Tablature Header Bar (`⇄ Horizontal Scroll` \| `📄 Paginated Sheet (1p)`) | Having two separate layout mode switches confuses whether pagination applies to the whole score or only the Tablature grid. | **Unified Score Canvas Header** (`⇄ Scroll | 📄 Page`) controlling both Grand Staff and Tablature together. |
| **`+ Stamp to Chart` (Rendered 2×)** | 1. Grand Staff Sub-Bar 2 (`+ Stamp B1-B1 to Chart`)<br>2. Bottom Track Footer (`+ STAMP B1-B1 TO CHART`) | Separates the bottom stamp button from the `✂ Select Section` range controls inside the Grand Staff header. | **Unified `✂ Stamp Section to Chart` Bar** docked directly above the Score Ruler when active. |
| **Key Signature Selector (Rendered 3×)** | 1. Global Top Root/Key Bar (`C`..`B`)<br>2. Rhythm & Articulation Row 2 (`Key: C (0) ˅`)<br>3. Grand Staff Header (`+ Key Sig: C Maj / A min (0) ˅`) | Three independent key selectors on the same screen create visual noise and state confusion. | **1 Score Key & Spelling Pill (`Key: C Maj · ♯/♭ ▾`)** in the Master Studio Bar, synced globally. |
| **Beat Step, Mode & Delete Controls (Rendered 3×)** | 1. Fretboard Active Beat Bar (`FROZEN BEAT #1/1`)<br>2. Top Row 3 (`STACK BEAT`, `AUTO-ADVANCE`, `Next Beat ->`)<br>3. Tablature Sub-Bar (`◀ Beat`, `Step X/Y`, `Beat ▶`, `STACK` badge, `Delete Step (Del)`, `🗑 Del`) | Forces users to look in three different places to step through beats, check `STACK` vs `AUTO-ADVANCE`, or delete a step. | **Unified Transport & Step Ribbon** directly above the Score Canvas (mirrored compactly in the Fretboard status strip). |

### 1.2 The 4 Structural UX Bottlenecks in Tab Writer

1. **The 600px–800px "Scroll Fatigue" Gap Between Input (Fretboard/Pedals) and Output (Score):**
   - When switching to **Tab Writer**, the global **Chord Explorer Root/Quality/Inversion/Slants/Fret Lookup Bar** ($y \approx 70\text{px}–150\text{px}$), the **10-String Fretboard Cabinet** ($y \approx 150\text{px}–480\text{px}$), the **Pedals & Levers Bay** ($y \approx 480\text{px}–640\text{px}$), and the **Roles & Tuning Drawer** remain expanded above Tab Writer.
   - Below those, the user must scroll past `Tab Writer Header Rows 1–3`, `Rhythm & Articulation Rows 1–2`, and `Rhythm Pattern Presets (16)` before finally reaching `:: GRAND STAFF` and `:: v Tablature` at $y \approx 950\text{px}–1,400\text{px}$.
   - **Result:** A user clicking notes on the Fretboard Cabinet cannot see the Tablature Grid or Grand Staff on the same screen, requiring constant 700px vertical scrolling after every note click.
2. **Desynchronized `Grand Staff` and `Tablature` Cards:**
   - Because `:: GRAND STAFF` and `:: v Tablature` are rendered as two separate, independently collapsible/reorderable cards with separate horizontal scroll containers, scrolling to Measure 6 in the Tablature matrix leaves the Grand Staff above it stuck at Measure 1, and beat columns between the staff and tab do not visually lock 1:1 down a vertical axis.
3. **Buried Active-Beat Voice Inspector (`⇄ Pos` & Articulation Cycler):**
   - The `Voice Inspector & MIDI` card sits at the very bottom of the page (below the Tablature grid). Its most powerful interactive feature—the **Active Beat Voice Chips (`S2: 2↗P6 (G4) [⇄ Pos]`)** that let you cycle a note's articulation or audition alternative string/fret positions for the same pitch—is hidden below the fold when you click a beat in the Tablature or Grand Staff!
4. **Lack of Direct In-Grid Keyboard / Touch Note Entry:**
   - Currently, the Tablature Matrix (`CHORD`, `RHYTHM`, `S1–S10`) only selects a beat column when clicked; users cannot click directly on String 5 of Beat 3 and type a fret number (`3`, `8`, `12`) or toggle a pedal pull (`P6`, `A`, `B`) in place without scrolling back up to the top Fretboard Cabinet.

## 2. Target Architecture: The Streamlined 3-Tier Tab Writer Studio

To modernize **Tab Writer** without losing a single control, reorganize the workspace into **3 tightly integrated horizontal tiers** that fit comfortably inside a single `1080p` desktop viewport (and under `900px` on mobile):

```
+-----------------------------------------------------------------------------------+
| TIER 1: COMPACT INPUT DECK (Fretboard Cabinet + Inline Pedal/Lever Strip)         |
|  • Auto-hides Chord Explorer filters (Inversions, Slants, Fret Lookup, Qualities) |
|  • Docks Pedals (P5..P8) & Levers (LKL..RKR) into a 1-line strip under the neck   |
+-----------------------------------------------------------------------------------+
| TIER 2: UNIFIED 2-ROW STUDIO RIBBON (Replaces 9 Scattered Toolbar & Footer Rows)  |
|  • Row A (Master Score Bar): Title | Key/Clef | Meter | BPM | ▶ Play | MIDI/Print |
|  • Row B (Note & Rhythm Strip): Step ◀/▶ | Stack/Auto | Durations | Artics | 16-Pat|
+-----------------------------------------------------------------------------------+
| TIER 3: SYNCHRONIZED SCORE CANVAS (Grand Staff + Tablature + Docked Inspector)    |
|  • Shared Horizontal Scroll Container (1:1 vertical beat alignment: Staff ↔ Tab)  |
|  • Direct In-Cell Fret/Pedal Entry + Docked 1-Line Active Beat Voice Inspector    |
+-----------------------------------------------------------------------------------+
```

### 2.1 Tier 1: Compact Input Deck (Eliminating the 700px Scroll Gap)

1. **Auto-Hide Non-Tab Global Bars When `appState.mode === 'tabwriter'`:**
   - Automatically hide the **Chord Explorer Filter Bar** (`Maj, Min, 7...`, `Formula Dropdown`, `Any Bass / Root / 1st–3rd Inv`, `Bar Slants`, `Fret Lookup`) and the **Roles & Tuning Reference Drawer** whenever the user switches to **Tab Writer** (restoring them automatically when returning to `Chords` or `Scales`). This immediately recovers `~160px` of vertical screen height at the top of the viewport.
2. **Merge an Inline Pedal & Lever Strip Into the Fretboard Cabinet Footer (`Tab Writer Compact Neck Mode`):**
   - Instead of rendering the full multi-box `Pedals & Levers Bay` (`~180px` tall) as a separate card between the Fretboard and Tab Writer, mount a **1-Line Inline Changer Bar (`40px` tall)** directly in the bottom bezel of the Fretboard Cabinet while in Tab Writer:
     - `[ Copedent: Studio Default ▾ ]` · `[ P5 ] [ P6 ] [ P7 ] [ P8 ]` · `|` · `[ LKL ] [ LKV ] [ LKR ] [ RKL ] [ RKV ] [ RKR ]` · `[ ↺ Open ]` · `[ ▷ Play Beat on Neck ]` · `[ Beat #1/8 · F0 Open ]`.
   - Add a `Compact Neck (Strings Only)` toggle that slims fretboard row padding (`24px` per string row), allowing the entire **Fretboard + Inline Pedals** to fit in `~250px` of height so the **Unified Score Canvas sits immediately visible in the lower half of the screen**.

### 2.2 Tier 2: Unified 2-Row Studio Ribbon (Replacing 9 Scattered Toolbar Rows)

Remove the reorderable `::` drag handles and `↑`/`↓` arrows from internal Tab Writer toolbars (a note-entry toolbar should never be reordered below the canvas it controls) and consolidate the 9 existing toolbar/footer rows into a **2-Row Sticky Studio Ribbon**:

#### **Row 1: Master Score, Transport & Studio Utilities Bar (`44px` height)**
* **Left (Score Metadata & Meter):**
  * **Editable Title Pill:** `🎵 Untitled Arrangement` (click-to-edit inline; remove duplicate bottom title input)
  * **Unified Key & Clef Pill:** `Key: C (0) · ♯/♭ ▾` (consolidates the 3 separate Key/Spelling dropdowns + `Grand Staff (G+F) | Treble (G) | Bass (F)` clef selector)
  * **Meter & Tempo Group:** `[ 4/4 ▾ ]` (expanded to `4/4, 3/4, 2/4, 2/2, 6/8, 9/8, 12/8, 5/4, 7/8`) · `[ BPM: 108 ]` · `[ | Auto-Bar ]`
* **Center (Transport & Speed):**
  * **`[ ▶ Play ]`** · **`[ 0.5x | 0.75x | 1.0x ]`** (segmented pill group)
* **Right (Consolidated Studio Action Menus — Eliminates 8 Duplicate Buttons):**
  * **`[ 📂 MIDI & Samples ▾ ]`** (Consolidates all 4 `Load .MID` buttons, the 5 sample `.mid` tracks, `Transpose`, `Pickup / Bar 1 Shift`, `Playable Fit vs Raw MIDI`, and `V1–V4 Voice Filters`)
  * **`[ ✂ Stamp to Chart ]`** (Toggles the inline Section Slicer bar above the score ruler)
  * **`[ 🖨 Export / Print ▾ ]`** (Dropdown containing `🖨 Print Full Score / PDF`, `💾 Export Standard .MID`, `📋 Copy ASCII Tab`, and `🔗 Share Score Link`)
  * **`[ ⇄ Scroll | 📄 Page ]`** · **`[ ⤢ Maximize ]`**

#### **Row 2: Unified Note-Entry, Rhythm & Articulation Strip (`46px` height)**
* **Group 1 — Cursor & Step Mode:**
  * `[ ◀ ] [ Step 1/8 ] [ ▶ ]` · `[ Stack | Auto-Adv ]` · `[ + Next Beat ]` · `[ Carry Tied (+Morph) ]`
* **Group 2 — Note Durations (`Keys 1–5`) & Rhythm Modifiers:**
  * `[ 𝅝 1/1 ] [ 𝅗𝅥 1/2 ] [ 𝅘𝅥 1/4 ] [ 𝅘𝅥𝅮 1/8 ] [ 𝅘𝅥𝅯 1/16 ]` · `[ 𝄽 Rest (R) ]` · `[ • Dot (.) ] [ ┌3┐ Trip (G) ] [ Beamed ] [ || +Bar (B) ]`
  * *(Remove the permanent instructional text `1/8 = 1 Flag · 1/16 = 2 Flags`; place keyboard shortcut hints `Key: 1..5` inside hover tooltips.)*
* **Group 3 — Articulations & Harmonic Context:**
  * `[ Pluck | / Slide | ^ Bend | v Release | ⌢ Tie ]` · `[ Morph (M) ]` · `[ Chord: e.g. G7 ]`
* **Group 4 — Pattern Stamper Popover & Edit History:**
  * **`[ 🥁 16 Patterns ▾ ]`** (Opens the 16 Rhythm Pattern Presets in a clean `4 × 4` floating popover grid so it doesn't permanently consume vertical height)
  * **`[ ↶ Undo ] [ ↷ Redo ]`** · **`[ 🗑 Del Step ] [ ↺ Clear ]`**

### 2.3 Context Drawers: Clean On-Demand Panels (`MIDI & Samples` and `Section Slicer`)

1. **The Unified `📂 MIDI & Samples` Studio Drawer:**
   - When the user clicks `[ 📂 MIDI & Samples ▾ ]` (or loads a `.MID` file), open a sleek, single-row studio drawer directly beneath Row 2 containing:
     - **Source Loader:** `[ 📂 Upload .MID File ]` · `[ Load Built-In Sample: Select Sample (G Maj Lick, C6 Swing 6ths, F Maj Ballad, Wide-Stretch, 160-Bar Suite) ▾ ]`
     - **Timing & Transposition:** `[ Transpose: 0 st ▾ ]` · `[ Pickup: Auto ▾ ]` · `[ ◀ Shift Bar 1 | Shift Bar 1 ▶ ]`
     - **Ergonomic Solver & Voice Separation:** `[ ✓ Playable Fit | ⚠ Raw MIDI ]` · `[ All | ● V1 | ● V2 | ● V3 | ● V4 ]` · `[ 🎨 Colors ]`
   - *Benefit:* Replaces 4 duplicate `Load .MID` buttons, 5 wide sample buttons at the bottom of the page, and Toolbar Sub-Row 3 of Grand Staff with one cohesive MIDI control center.
2. **The Inline `✂ Stamp Section to Chart` Ruler Bar:**
   - Clicking `[ ✂ Stamp to Chart ]` (or Shift-clicking two beat headers on the score timeline) reveals a compact inline bar above the score:
     - `[ Range: Beat 1 ▾ to Beat 4 ▾ ]` · `[ Layer: 𝄞 Notation | ⌗ Tab | 𝄞+⌗ Both ]` · `[ Target: Choose Chart Measure... ▾ ]` · `[ Label: ___ ]` · **`[ + Stamp to Chart ➔ ]`**
   - Delete the duplicate `+ STAMP B1-B1 TO CHART` button at the bottom of the page.

### 2.4 Tier 3: Unified Synchronized Score Canvas & Docked Active-Beat Voice Inspector

Instead of rendering `:: GRAND STAFF`, `:: v Tablature`, and `:: v Voice Inspector & MIDI` as three separate cards, combine them into a **Single Unified Score Viewport**:

1. **Score Lens Toggle Bar (Top of Canvas):**
   - Provide a 3-way view selector at the top-left of the score canvas:
     - **`[ 𝄞+⌗ Split Score (Staff + Tab) ]`** (Default: renders Grand Staff directly above the 10/12-String Tablature inside the same scroll container)
     - **`[ ⌗ Tablature Only ]`** (Hides the Grand Staff for maximum vertical compactness on laptops and phones)
     - **`[ 𝄞 Grand Staff Only ]`** (Hides the Tablature matrix for pure standard notation sight-reading)
   - Include a `[ ♩ Rhythm Row: ON/OFF ]` toggle right next to the lens selector.
2. **Synchronized Lock-Step Horizontal Scroll & Shared Beat Columns:**
   - Mount both the **Grand Staff SVG** and the **10/12-String Tablature Table** inside a **single shared horizontal scroll wrapper (`#unifiedScoreScrollContainer`)** where every beat column $b \in \{1 \dots N\}$ shares the exact same horizontal pixel width (`colWidthPx`, e.g., `64px` minimum per beat) and sticky left header width (`88px` desktop / `56px` mobile).
   - **Result:** Measure barlines, chord symbols (`1 G`, `4 C`), rhythm flags (`𝅘𝅥 Q`, `𝅘𝅥𝅮 E`), Grand Staff noteheads, and Tablature string/fret cells (`2 ↗ P6`) align down a **single unbroken vertical line** for every beat, and scrolling horizontally moves both the Staff and Tablature in lock-step!
3. **Direct In-Cell Keyboard & Touch Editing on the Tablature Matrix:**
   - Allow clicking any specific cell `(String S, Beat B)` in the Tablature Matrix to focus that exact string/beat intersection (highlighted with an amber focus ring):
     - **Direct Keyboard Entry (Desktop):** Typing `0`–`24` enters or updates the fret number on String `S` at Beat `B` immediately (with a `350ms` two-digit buffer so typing `1` then `2` enters Fret `12`); pressing `P`, `A`, `B`, `C`, `L`, `R` toggles the corresponding copedent pedal/lever pull on that string; pressing `/` cycles `Slide`, `^` cycles `Pedal Bend`, `T` toggles `Tie`, and `Backspace`/`Del` clears that single string cell.
     - **Direct Touch Micro-Pad (Mobile):** Double-tapping or long-pressing a cell opens a floating 1-row touch popover (`[ -1f ] [ Fret X ] [ +1f ] | [ P5 ] [ P6 ] | [ / ] [ ^ ] [ ⌢ ] | [ ⇄ Pos ] [ ✕ ]`) right above the cell.
4. **Dock the Active-Beat Voice Inspector Bar Directly Below the Tablature Matrix:**
   - Move the **Active Beat Voice Inspector** out of the bottom `Voice Inspector & MIDI` card and mount it as a sleek, permanent **1-Line Docked Inspector Footer (`42px` height)** at the bottom bezel of the Unified Score Canvas:
     - **Left:** Active Beat & Solver Status badge (`Beat 1 (F2) · ✓ Playable Fit`).
     - **Center (Interactive Voice Chips for the Selected Beat):** `[ ● V1 S2: 2↗P6 (G4) | Pluck ▾ | ⇄ Pos (3) ]` · `[ ● V2 S3: 2 (D4) | Pluck ▾ | ⇄ Pos (2) ]` · `[ ● V3 S5: 2 (G3) | ⇄ Pos (2) ]`.
     - **Right:** Quick `[ 🔊 Audition Beat ]` and `[ ⇄ Auto-Optimize Grip ]` buttons.
   - *Why this is transformative:* When you click any beat column in the Tablature or Grand Staff, its voice chips and `⇄ Pos` alternative string/fret buttons update **immediately beneath your cursor**, with zero scrolling!

## 3. Mobile & Tablet Optimization for Tab Writer (`375px–768px`)

Applying the 3-Tier Studio Architecture transforms the mobile Tab Writer experience from a **3,500px vertical scroll marathon** into a **single-viewport mobile score workstation**:

| Mobile Component | Current Mobile Behavior (`375px`) | Optimized Mobile UX Directive |
| :--- | :--- | :--- |
| **1. Viewport Allocation (`100dvh`)** | Uncollapsed global bars + 4 drawers stack past `3,500px` vertically; user cannot see the fretboard and tab grid together. | **Split-Screen Composer Layout:**<br>• **Top (`32dvh`):** Sticky Compact Fretboard + 1-line swipeable Pedal Strip.<br>• **Middle (`48px`):** Single horizontal swipeable Note-Entry Ribbon (`Step ◀/▶`, `Stack/Auto`, `1/1..1/16`, `Articulation`, `More ▾`).<br>• **Bottom (`48dvh`):** Unified Score Canvas (defaults to `⌗ Tablature Only` on portrait phones with a 1-tap `[ +𝄞 Staff ]` toggle) + Docked 1-Line Voice Inspector. |
| **2. Score Horizontal Navigation** | Scrolling the 10-string tab table scrolls the `S1–S10` string labels off-screen or requires tiny scrollbar dragging. | Pin the left string header column (`position: sticky; left: 0; z-index: 20; width: 52px` showing `S1..S10`), add `scroll-snap-type: x proximity` on measure boundaries, and auto-scroll the active beat cursor (`cursorIdx`) to the horizontal center of the viewport whenever `Next Beat` or `Auto-Advance` is triggered. |
| **3. Toolbar Wrapping Prevention** | Rows of 10–14 buttons wrap into 5–6 stacked vertical lines on `< 430px` screens. | Place Row 1 and Row 2 studio controls inside horizontal momentum-scroll flex tracks (`flex-nowrap overflow-x-auto no-scrollbar`) with `42px` minimum touch target height and grouped dividers (`|`), collapsing secondary utilities (`MIDI`, `16 Patterns`, `Stamp`, `Export`) into bottom-sheet popovers. |
| **4. Voice Inspector Touch Targets** | Voice chips (`S2: 2↗P6 (G4)` `⇄ Pos`) are `< 26px` tall at the very bottom of the page. | Render the Docked Voice Inspector as a horizontally swipeable strip of `40px`-tall pills directly below the tab grid, where tapping a voice pill opens a clean bottom action bar (`Cycle Articulation` | `⇄ Next String/Fret Position` | `Mute/Delete Voice`). |

## 4. Before-vs-After Structural Summary

| Metric / Workflow | Current Tab Writer Production Build | Optimized 3-Tier Tab Writer Architecture |
| :--- | :--- | :--- |
| **Total Vertical Height (Desktop / Mobile)** | `~1,850px` Desktop / `>3,500px` Mobile | **`~880px` Desktop (1 Screen) / `100dvh` Split-Screen Mobile** |
| **Scroll Distance from Fretboard to Tab Grid** | `600px–800px` (4 intermediate toolbars + Pedal Bay) | **`0px` (Adjacent inside the same viewport)** |
| **Duplicate `Load .MID` / `Print` / `Play` / `Stamp` Buttons** | `11` redundant button instances across 4 bars | **`0` duplicates (1 canonical control per action)** |
| **Grand Staff ↔ Tablature Scroll Sync** | Separate cards with independent horizontal scrollbars | **1 Shared Lock-Step Scroll Container (1:1 beat alignment)** |
| **Direct In-Grid Fret & Pedal Editing** | Click only selects beat; must scroll to top fretboard to edit notes | **Direct keyboard fret typing (`0–24`) & cell touch popover in-grid** |
| **Active-Beat Voice Inspector (`⇄ Pos`)** | Buried at the bottom of the page below all drawers | **Docked as a 1-line context bar directly beneath the Tab Grid** |
| **16 Rhythm Pattern Presets** | Permanent expandable drawer pushing the score down | **Floating `4 × 4` popover menu anchored to `[ 🥁 16 Patterns ▾ ]`** |