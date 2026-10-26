# Pedalgogue (v2 Deployment) — Comprehensive Mobile, Desktop & Feature Overhaul Directive

**Target Application:** [Pedalgogue Live Suite](https://pedalgogue.mickholdsworth.com/)  
**Reference Artifacts:** [Pedalgogue Core Source](https://drive.google.com/file/d/1yLLhGEpO4D4uWo6AUqix3gDV6J-PGfzn/view?usp=drivesdk) · [Pedalgogue UI & Copy Audit](https://docs.google.com/document/d/118k-u7pHEUrvttJ4_NgBQvw2CL8bueH-CKUJfpqi-p0/edit?usp=drivesdk&ouid=110147681088193683983) · [Pedalgogue Feature & UX Requirements Note](https://docs.google.com/document/d/1U7AdY01w_SL44aFZ8-n9jbvVjATWgY892viXGffOI8A/edit?usp=drivesdk&ouid=110147681088193683983) · [Pedalgogue Trainer Mode Specification](https://docs.google.com/document/d/10UgkCT392YtMfQjWBa4L2AFpDGpd3I4rrhRhqmygnm0/edit?usp=drivesdk&ouid=110147681088193683983)  
**Objective:** Exhaustive engineering and UX action plan for the newly deployed version of [Pedalgogue](https://pedalgogue.mickholdsworth.com/), addressing all live desktop and mobile regressions, eliminating redundant copy, fixing `Stand View` and the `Pedal Dock`, upgrading `Chord Explorer`, `Grip Lab`, and the `Tab Writer` MIDI parser, and overhauling `Chart Writer`'s notation engraver, studio keypad, and cross-mode stamping architecture.

## 1. Executive Audit of the New Deployment (`pedalgogue.mickholdsworth.com`)

A full live inspection of the newly deployed build at [Pedalgogue](https://pedalgogue.mickholdsworth.com/) across Desktop (`1440px`) and Mobile (`375px–430px`) viewports revealed the following root-cause architectural issues across the workstation:

| Functional Area | Live Site Behavior in New Deployment | Root-Cause UX / Technical Defect | Priority |
| :--- | :--- | :--- | :--- |
| **1. Desktop Top Bar Mode Selector (`#headerModeNav`)** | Constrained inside a flex container with `overflow-x: auto` alongside wide right-hand utility buttons (`Quick Find Ctrl+K`, `Synth`, `Stand View`, `?`, `Options`). | Creates a tiny horizontal scroll window on desktop (`1440px`), clipping `Progression Lab`, `Picking Drills`, `Trainer`, `Chart Writer`, and `Tab Writer` out of view. | **CRITICAL** |
| **2. `Stand View` & `#mobilePedalDock`** | Toggling `Stand View` ON hides the entire Key/Root bar, Chord Quality selector, Inversions (`0–3`), `Bar Slants`, and `Fret Lookup`, while mounting a `~200px` bottom dock with an arbitrary `Combos` row (`P5+P6`, `P6+P7`, `P7+RKR`). | Renders `Chords` and `Scales` modes unusable because the user cannot pick a root, chord quality, scale, inversion, or slant. The `Combos` row wastes vertical space for pedals that are trivial to toggle manually, and the `200px` dock occludes lower module controls. | **CRITICAL** |
| **3. Missing Chord Name & Quality on Grip Cards** | Grip cards render `Fret 0 Open` / `Fret 7 P5` in the header, string/degree tags (`D·R`, `E·M9`, `C·m7`) in the body, and `9v · Bass S10 F0` in the footer. | **Omits the explicit Chord Name & Quality string** (`CMaj7`, `Dm9`, `G13`) on grip cards—making `Fret Lookup` (Reverse Fret Scan) nearly unusable since dozens of different chords at the same fret look identical at a glance. | **CRITICAL** |
| **4. Chord Formula Badge Layout Shift** | Displays a variable-width chord formula badge (`1 - 3 - 5` vs `1 - 3 - 5 - b7 - 9`) next to the top Key selector. | Causes top-bar layout shifting as chord qualities change and takes up horizontal space needed for root/harmony controls. | **HIGH** |
| **5. Buried `Clear` Button in Grip Lab** | The Fretboard Cabinet toolbar (`< Bar @ Fret X >`, `0..15♦`, `🔊 Strum`, `+ Tab ∨`, `BOTH | NOTES | ROLES`, `12F | 24F`, `^ Hide`) has no clear button. | Users clicking notes on the top fretboard must either un-click every cell one by one or scroll past the entire Pedal Bay into the lower Grip Lab toolbar to click `Clear`. | **HIGH** |
| **6. Tab Writer MIDI Parser (`Load .MID`)** | Only supports `4/4`, `3/4`, and `6/8` time signatures; anchors Measure 1 Beat 1 (`1.1`) blindly to the first MIDI event without pickup (anacrusis) detection. | Misidentifies pickup notes as Beat 1 of Measure 1 (shifting every barline in the song off by the pickup length) and fails on common meters like `2/4`, `2/2`, `12/8`, `9/8`, and `5/4`. | **HIGH** |
| **7. Chart Writer Keypad (`F1–F6`) & Notation Stamper** | Splits chart editing across 6 tabs (`F1`–`F6`) with verbose labels (`Maj (1)`, `Min (1-)`), restricts `F3` rhythmic notation to 8 static preset figures, and locks Tab Writer stamps into combined Staff + Tab blocks. | Prevents free-form engraved notation entry, forces constant `F1–F6` tab switching, lacks drag-and-drop for notation/tab stamps, fails to scale 2+ bar phrases across chart bars, and stamps items blindly without letting the user pick a destination bar/chord. | **CRITICAL** |
| **8. Mobile Portrait Layout (`375px`)** | Header utilities wrap into multiple lines, `#mobilePedalDock` overlaps bottom workbench buttons, and `F1–F6` palettes collapse into long single-column lists. | Excessive vertical scrolling before reaching the active canvas, occluded bottom action bars, and cramped touch targets. | **HIGH** |

## 2. Global Chrome, Desktop Header & Zero-Redundancy Copy Directive

### 2.1 Fix the Desktop Top Bar Mode Selector (`#headerModeNav`) — Zero Scrollbars on Desktop

1. **Unconstrain `#headerModeNav` on Desktop (`>= 1024px`):**
   - Set `#headerModeNav` to `flex: 1 1 auto; overflow: visible; max-width: none;` on desktop breakpoints so all 8 module tabs (`Chords`, `Scales`, `Grip Lab`, `Progression Lab`, `Picking Drills`, `Trainer`, `Chart Writer`, `Tab Writer`) always display in full without an internal horizontal scrollbar.
2. **Tighten Left & Right Header Clusters to Free `~220px` of Horizontal Width:**
   - **Left Cluster:** Render the neck switcher as compact segmented pills (`C6 | E9 | U12`) and shorten `Copedent Studio` to an icon-plus-label pill (`⚙ Copedent`).
   - **Right Utility Cluster:** Convert verbose text buttons into compact icon/shortcut pills:
     - `Quick Find Ctrl+K` → `🔍 ⌘K`
     - `Synth: On` → `🔊 Synth` (active fill communicates state; never append `: On` / `: Off`)
     - `Manual` → `?`
     - `Options` → `⚙`
     - Remove the `Stand View` button from the top header (see Section 3 below).

### 2.2 Move Chord Formulae from Top-Bar Badges to Hover / Long-Press Tooltips

1. **Remove the Variable-Width Formula Badge Next to the Key Selector:**
   - Delete the inline chord formula readout badge (`1 - 3 - 5`, `1 - 3 - 5 - b7 - 9`) from the top Key / Root bar so the bar maintains a fixed, rock-solid layout regardless of which chord quality is selected.
2. **Attach Instant Formula Tooltips to Chord Selection Pills:**
   - Add a high-contrast CSS/ARIA tooltip (`data-formula-tooltip`) to every Quick Chord pill (`Maj`, `Min`, `7`, `Maj7`, `m7`, `6`, `9`, `m7♭5`) and to the 30-chord selector in Chord Explorer mode:
     - **Desktop:** Appears immediately (`120ms` delay) on `:hover` / `:focus-visible` directly above the pill (e.g., `Maj7 · 1 – 3 – 5 – 7`).
     - **Mobile:** Appears as a non-intrusive floating micro-pill on long-press (`300ms`) or inside the compact header of the `Available Grips` card list (`C Maj7 (1–3–5–7) · 39 Grips`).

### 2.3 Eliminate Remaining Redundant Copy Across All Modules

- **Strip `: ON` / `: OFF` and Parenthetical Key/Degree Clutter:**
  - In **Chart Writer**, change `KEY ENTRY: ON (1-7, D, P, R, S, F1-F6)` to a compact `⌨ Key Entry` pill with a `?` shortcut tooltip.
  - In **Chart Writer (`F1` Keypad)**, strip the redundant `(1)` degree examples out of all 18 Chord Quality buttons (`Maj`, `Min`, `7`, `Maj7`, `m7`, `6`, `m6`, `add9`, `Maj9`, `9`, `sus4`, `7sus`, `aug`, `dim`, `dim7`, `ø7`, `7♭9`, `13` instead of `Maj (1)`, `Min (1-)`, `Dom7 (17)`).
  - Fix the E9 copedent hint typo in Chart Writer (`A+F` → `A+B` or `F-lever`).

## 3. Reworking / Removing "Stand View" & Overhauling the Mobile Mode & Pedal Dock

### 3.1 Remove the Broken Global "Stand View" Mode

As confirmed in the live audit of [Pedalgogue](https://pedalgogue.mickholdsworth.com/), toggling `Stand View` ON suppresses the Root/Key selector, Chord Quality selector, Scale selector, Inversion controls (`0, 1, 2, 3`), `Bar Slants`, and `Fret Lookup`—crippling `Chord Explorer` and `Scale Explorer`.

1. **Remove `Stand View` as a Global Layout Mode:**
   - Remove the `Stand View` toggle from both the global header and `Studio Options`.
   - **Never hide mode-critical harmonic controls (`Root/Key`, `Chord Quality`, `Scale Type`, `Inversions`, `Bar Slants`, `Fret Lookup`)** in `Chords`, `Scales`, or `Grip Lab`—whether on desktop, tablet, or phone.
2. **Replace with Automatic Responsive Breakpoints + Per-Canvas `⛶ Expand Canvas` (Practice / Write Modes Only):**
   - Make responsive mobile ergonomics **100% automatic** based on viewport width (`< 768px` phone/compact tablet vs `>= 1024px` desktop) while retaining every single feature on both platforms.
   - If a user wants to maximize a lead sheet in `Chart Writer`, a score in `Tab Writer`, or a roll card in `Picking Drills`, provide a local **`⛶ Maximize Sheet`** toggle inside that module's card header that expands only that score canvas while keeping a compact 1-line `Key / Tempo / ▶ Play` bar at the top of the card.

### 3.2 Remove the Arbitrary `Combos` Row from `#mobilePedalDock` & Fix Dock Occlusion

1. **Delete the Arbitrary Pedal Combos Row (`#mobileDockCombosMount`):**
   - Remove the `Combos` row (`P5+P6`, `P6+P7`, `P5+P7`, `P7+RKR`, `P6+RKR`, `A+B`, `B+C`) from `#mobilePedalDock`. Because the individual pedal and knee lever buttons (`P5`, `P6`, `P7`, `P8`, `LKL`, `LKV`, `LKR`, `RKL`, `RKR`) already toggle independently as latching switches (with `Open` / `0-UP` to release all at once), users can tap any two pedals manually without needing a separate hardcoded macro row.
2. **Slim `#mobilePedalDock` to a Non-Occluding 2-Row Bar (`<= 88px` Expanded / `40px` Minimized):**
   - **Row 1 (Compact Transport & Status):** `[ C6/E9/U12 ]` · `[ ◀ F0 ▶ ]` · `[ Open (0-UP) ]` · `[ 🔊 Strum ]` · `[ + Stamp ▾ ]` · `[ ▼ Minimize ]`.
   - **Row 2 (Individual Pedals & Levers):** Single horizontal strip of `42px`-tall latching buttons for each pedal and knee lever in the active copedent.
   - **Dynamic Body Padding Sync (`ResizeObserver`):** Attach a `ResizeObserver` to `#mobilePedalDock` that sets `--pg-dock-offset` on `document.body` (`padding-bottom: calc(var(--pg-dock-offset, 0px) + env(safe-area-inset-bottom, 0px) + 16px)`) so the dock **never** covers lower controls in `Progression Lab`, `Chart Writer`, `Tab Writer`, or `Trainer`.

### 3.3 Mobile Mode (`< 768px`) Ergonomics Without Losing Any Desktop Functionality

1. **Compact Sticky Harmony Control Strip (`Chords` & `Scales`):**
   - Keep the 12 Root buttons (`6 × 2` grid), Quick Chord pills (`4 × 2` grid), All-Chords/Scales dropdown, Inversion pills (`Any | R | 1 | 2 | 3` + `Slash`), `Bar Slants`, and `Fret Lookup` visible in a compact collapsible card directly above the Fretboard Cabinet so changing roots, qualities, slants, or inversions on a phone takes 1 tap.
2. **Sticky / Pinnable Fretboard Cabinet (`📌 Pin Neck`):**
   - Allow pinning the Fretboard Cabinet to the top of the mobile viewport (`position: sticky; top: 48px; z-index: 30`) while scrolling through `Available Grips`, `Scale Pockets`, `Progression Lab`, or `Tab Writer`, with touch-slop filtering (`> 8px` drag threshold) so horizontal scrolling never triggers accidental note auditions.

## 4. Chord Cards & Grip Lab Overhaul Directive

### 4.1 Explicit Chord Name & Quality on All Chord Grip Cards (Critical for `Fret Lookup`)

1. **Always Render the Chord Symbol & Quality in the Primary Card Header:**
   - Update the grip card component across **Chord Explorer**, **Reverse Fret Lookup (`Fret Lookup`)**, **Grip Lab (`Direct Chord & Inversion Matches`)**, and **Progression Lab (`Optimal Voice-Leading Path`)** so the top-left badge prominently displays the **Chord Root, Quality, and Slash Bass** (e.g., **`C Maj7`**, **`D m9`**, **`E7♯9`**, **`G/B`**) alongside its NNS Roman numeral badge (`IΔ7`, `ii-9`, `V7/3` when a song key is active).
   - **Card Header Layout:**
     - **Left:** **`Dm9`** (Bold `14px` primary badge, color-coded by chord family) + `ii-9` pill.
     - **Right:** **`Fret 7 · P5`** (Fret & active pedal/lever badge).
   - **Why This Matters Most in `Fret Lookup`:** When `Fret Lookup` scans Fret 0 or Fret 7 and returns 20+ playable voicings across different string subsets (`C6`, `Am7`, `Fmaj9`, `Dm7`, `G13`), every card immediately announces *which chord* that string grab produces before the user inspects the `STR / ROLE / PULL` matrix below.

### 4.2 Prominent `✕ Clear Grip` Action in Grip Lab & Fretboard Cabinet

1. **Add `✕ Clear Grip` Directly to the Fretboard Cabinet Toolbar:**
   - Whenever `appState.mode === 'gripanalyzer'` (or whenever individual notes are selected on the neck), mount a high-contrast **`✕ Clear Grip (N)`** button (styled in rose/amber border next to `🔊 Strum` and `+ Stamp ▾`) right inside the **Fretboard Cabinet header bar** AND inside the **Mobile Neck Control Bar**.
   - Clicking `✕ Clear Grip` (or pressing `Esc` / `Backspace` on desktop) immediately clears `selectedStrings`, resets the active harmonic lens readout, and updates the fretboard—eliminating the need to scroll down past the Pedal Bay to the lower Grip Lab panel or manually un-click each string cell.
2. **Sync the Lower Grip Lab Header:**
   - Elevate the lower `Clear Grip`, `◄ -1f`, `+1f ►`, `+ Queue Grip`, `+ Tab`, and `+ Chart` controls into the top sticky header of the Grip Lab card so they remain visible while scrolling through `Direct Chord & Inversion Matches`.

## 5. Tab Writer MIDI Parser Overhaul: Pickup Detection & Expanded Time Signatures

### 5.1 Expand Time Signatures Across Tab Writer & Chart Writer

Upgrade the meter selector (`#selectTabTimeSig` and Chart Writer's meter dropdown) and internal beat/measure quantization math (`getMeasureCapacityBeats`) from the current 3 options (`4/4`, `3/4`, `6/8`) to a comprehensive studio set:

| Meter Category | Time Signatures to Support | Beat / Subdivision Grid Mapping |
| :--- | :--- | :--- |
| **Simple Duple & Quadruple** | `4/4` (Common), `2/4` (Country Cut / Polka), `2/2` (Cut Time / Alla Breve) | `4`, `2`, or `4` quarter-note beats per bar (`16th` / `triplet` subdivision grid). |
| **Simple Triple** | `3/4` (Waltz), `3/8` | `3` quarter-note beats (or `3` eighth-note beats) per bar. |
| **Compound Duple, Triple & Quadruple** | `6/8` (2 dotted-quarter beats), `9/8` (3 dotted-quarter beats), `12/8` (4 dotted-quarter Slow Blues / Shuffle) | Compound dotted-quarter beat groupings (`3` eighth-notes per macro-beat) with proper compound auto-barline insertion. |
| **Odd / Modern Meters** | `5/4` (`3+2` / `2+3`), `7/8` (`2+2+3` / `3+2+2`) | `5` quarter-note or `7` eighth-note beats per bar. |

### 5.2 Intelligent Pickup Note (Anacrusis) vs. Measure 1 Downbeat Detection

Currently, importing a `.MID` file treats the very first MIDI `noteOn` event (or Tick 0) as Beat 1 of Measure 1 (`1.1`), which shifts every barline in the score whenever a tune starts with a 1-, 2-, or 3-beat pickup phrase. Upgrade the MIDI parser with a **2-Stage Anacrusis & Downbeat Solver**:

1. **Stage 1 — Automated Downbeat & Pickup Heuristics (`detectMidiAnacrusisAndMeter`):**
   - **Read Full MIDI Meta Track Events:** Parse all `0xFF 0x58` (Time Signature) and `0xFF 0x51` (Tempo) meta events across all tracks, preserving exact `ticksPerQuarter` (`ppq`) timing from Tick 0 rather than normalizing the first `noteOn` to `t = 0`.
   - **Pre-Bar Silence Check:** If the first `noteOn` occurs at a non-zero tick offset $t_0$ inside the first MIDI measure (e.g., on Beat 4 of a 4/4 count-in bar), compute `pickupBeats = capacityBeats - (t0 / ppq) % capacityBeats`.
   - **Harmonic & Metric Weight Downbeat Scoring (When MIDI Starts at Tick 0):** Evaluate candidate downbeat offsets $\delta \in \{0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5\}$ beats across the first 8 bars by scoring periodic barline alignment against:
     - **Polyphonic / Chord Onset Weight (+3.0):** Multi-note dyads/triads or bass notes (`MIDI < 55`) landing on candidate Beat 1.
     - **Agogic (Duration) Weight (+2.0):** Notes with duration $\ge 1$ beat landing on candidate Beat 1 vs. short `1/8` or `1/16` melodic run-up notes before it.
     - **Velocity Accent Weight (+1.5):** `noteOn` velocity exceeding the local phrase mean.
   - When $\delta > 0$ maximizes periodic barline alignment across the piece, classify the opening $\delta$ beats as **Measure 0 (`Pickup / Bar 0`)** and place the first full barline (`| Bar 1`) immediately after the pickup!
2. **Stage 2 — Interactive MIDI Import Bar & 1-Click Downbeat Nudge (`#midiImportAlignBar`):**
   - Whenever a `.MID` file is loaded in Tab Writer, display a compact **MIDI Timing & Downbeat Alignment Bar** directly above the Grand Staff:
     - **Meter Override:** Dropdown to switch the parsed meter (`4/4`, `3/4`, `2/4`, `2/2`, `6/8`, `12/8`, `5/4`, `7/8`) and re-bar live.
     - **Pickup (Anacrusis) Selector & Nudge Buttons:** Displays `Pickup: Auto (1 Beat)` with **`[ ◀ Shift Bar 1 (-1/8) ]`**, **`[ ◀ -1 Beat ]`**, **`[ +1 Beat ▶ ]`**, and **`[ Shift Bar 1 (+1/8) ▶ ]`** buttons—or allows clicking any note in the first two measures and clicking **`Set as Measure 1 Downbeat`** to instantly re-anchor all barlines across the entire arrangement!

## 6. Chart Writer Overhaul: Free Engraved Notation, Keypad Ergonomics & Universal Stamping

### 6.1 Replace the Predetermined Notation Palette with Free Engraved Notation Input (`Item #8`)

1. **Interactive Free-Input Notation Engraver (Powered by the Existing Notation Engine):**
   - In Chart Writer, remove the limitation of picking only from the 8 hardcoded rhythmic figure stamps in `F3`.
   - Embed a **Live Custom Notation & Rhythm Engraver Strip** inside the Chart Writer Studio Deck that reuses Pedalgogue's existing staff notation renderer:
     - **Rhythmic & Melodic Entry:** Users can freely enter any sequence of note/rest durations (`1/1`, `1/2`, `1/4`, `1/8`, `1/16`, `• Dotted`, `3 Triplet`, `⌢ Tie`, `+ Rest`) and choose between **Rhythmic Slash / Stem Notation** (for comping kicks/pushes above a chord) or **Pitched Staff Notation** (entering scale degrees `1–7` / pitches via mini-keypad, fretboard tap, or MIDI input, complete with articulations, slides, and pedal pull labels like `A+B`).
     - **Live Engraved SVG Preview:** Displays the engraved measure/chord snippet in real time as notes are added, with **`Stamp to Selected Chord`** and **`Stamp to Selected Bar(s)`** actions.
     - **Click-to-Edit Existing Stamps:** Clicking any engraved notation block already stamped on the chart loads it back into the Engraver Strip for instant editing.

### 6.2 Overhaul the Studio Keypad, Functional Harmony & Notation Stamper (`Item #8.1`)

Currently, the 6-tab (`F1`–`F6`) Studio Keypad scatters everyday chart-writing actions across 6 separate screens and collapses poorly on mobile. Reorganize it into a **Streamlined 3-Deck Studio Console**:

| New Studio Deck Tab | Consolidated Controls & Layout Ergonomics | Mobile (`< 768px`) Adaptation |
| :--- | :--- | :--- |
| **Deck 1: `Chord, Rhythm & Form` (Core NNS Pad)** | Combines the essential controls of `F1`, `F3`, and `F5` into a single non-scrolling view so 95% of chart writing requires **zero tab switching**:<br>• **Row 1 (Degrees & Accidentals):** Clean `1` `2` `3` `4` `5` `6` `7` buttons + `♭` `♯` modifier pills (replacing the cluttered 12-button chromatic grid).<br>• **Row 2 (Clean Qualities & Slash Bass):** `-` `7` `Δ7` `-7` `6` `-6` `9` `Δ9` `add9` `sus` `7sus` `°7` `ø7` `+` `7♭9` `13` (no `(1)` clutter) + `/ Bass` selector.<br>• **Row 3 (Bar Splits, NNS Holds & Barlines):** `+ Split Bar`, `◇ Diamond`, `^ Push`, `⌢ Tie`, `• Staccato`, `𝄐 Fermata`, `[ Box ]`, `% Repeat`, `||:`, `:||`, `1.`, `2.`. | Renders as a sticky bottom **NNS Quick-Keypad Sheet** (`44px` button grid) when editing a bar on a phone, preventing the native OS QWERTY keyboard from popping up. |
| **Deck 2: `Notation, Tab & Dynamics Engraver`** | Houses the **Free-Input Engraved Notation Builder**, **Tab/Grip Stamp Manager**, **Dynamics (`pp`–`ff`)**, **Volume Pedal Hairpins (`<` `>`)**, and **Section / Road-Map Markers (`Intro`, `Verse`, `Chorus`, `Solo`, `D.S.`, `Coda`)**. | Collapsible bottom drawer with touch-friendly duration/pitch pills and swipeable dynamics bar. |
| **Deck 3: `Harmony & Pivot Assistant`** | Houses the `F2` **Next-Chord Cadence & Steel Pedal Pivot Assistant** (Diatonic resolutions, Secondary Dominants `V7/X`, Borrowed Minor `iv-`, and exact copedent pivot instructions like `Engage A+B @ F3`) with 1-tap `Replace` and `-> Next Bar` triggers. | Compact horizontal swipe cards showing `Target Chord + Pedal Pivot` above the active bar. |

### 6.3 Separate Tab vs. Engraved Notation Stamping, Drag-and-Drop & Multi-Bar Visual Scaling (`Item #8.2`)

1. **Decouple Tablature and Engraved Notation Stamping (`Notation Only` | `Tab Only` | `Both`):**
   - In **Tab Writer** (inside the `✂ Select Section` / `Send to Chart` toolbar) and in **Chart Writer**, replace the locked dual-layer stamp with an explicit **Stamp Layer Selector**:
     - **`[ 𝄞 Engraved Notation Only ]`** — Stamps only the standard notation staff (melody/rhythm) without the 10-string tab grid.
     - **`[ ⌗ Pedal Steel Tab Only ]`** — Stamps only the 10/12-string pedal steel tablature (with string numbers, frets, and `A`/`B`/`P5` pedal pull markings) without the standard notation staff.
     - **`[ 𝄞+⌗ Both (Notation + Tab) ]`** — Stamps both layers together.
   - Add a 1-click layer toggle icon (`𝄞` / `⌗`) on every stamped phrase block inside Chart Writer so the user can toggle Notation or Tab on/off independently even after stamping.
2. **Full Drag-and-Drop Capability for All Stamped Notation, Tab & Grip Blocks:**
   - Upgrade Chart Writer's stamp data model so **engraved notation stamps**, **tablature stamps**, and **chord grip stamps** all share the same interactive drag-and-drop wrapper (`draggable="true"` on desktop + touch-drag handle `⋮⋮` on mobile):
     - **Chord-Level Stamps (Single Grip or 1-Chord Notation Figure):** Can be dragged and dropped onto **any chord slot or split** inside any measure on the chart.
     - **Bar / Multi-Bar Phrase Stamps (1-Bar or $K$-Bar Tab / Engraved Notation Phrase):** Can be dragged by their header handle and dropped onto **any starting measure $M$** on the chart, automatically re-anchoring the phrase across Measures $M \dots M + K - 1$.
3. **Intelligent Multi-Bar Proportional Scaling & Barline Alignment:**
   - When a user stamps a multi-bar phrase (e.g., a **2-bar** or **4-bar** phrase of tablature and/or engraved notation from Tab Writer) starting at Measure $M$:
     - Instead of cramming a 2-bar SVG into the width of a single measure card, render the stamped phrase across a **Multi-Bar Spanning Phrase Lane** that spans the exact combined width of Measures $M$ through $M + K - 1$ in the chart row (`grid-column: span K`).
     - Partition the SVG's horizontal measure widths so **Bar 1 of the stamped notation/tab scales to match the exact pixel width of Chart Measure $M$, and Bar 2 of the stamped notation/tab scales to match the exact pixel width of Chart Measure $M+1$**, with internal beat positions (`Beat 1, 2, 3, 4`) vertically aligned underneath the corresponding chords/splits in each chart bar!
     - **Automatic Row-Wrap Slicing:** If a 2-bar phrase is dropped onto the last measure of Row 1 (e.g., Measure 4 of a 4-bar row), automatically slice the phrase rendering at the barline so Bar 1 renders under Measure 4 at the end of Row 1 and Bar 2 renders under Measure 5 at the start of Row 2.

### 6.4 Universal Intelligent Stamp Target Picker Across All Modes (`Item #8.3`)

Whenever the user clicks **`+ Chart`** or **`Send to Chart`** from **any** mode (**Chord Explorer**, **Grip Lab**, **Progression Lab**, **Tab Writer**, **Picking Drills**, or the **Fretboard Cabinet**):

1. **Launch the Universal Stamp Placement Picker (`#chartStampTargetModal`):**
   - Present a fast, visual **Chart Mini-Map & Target Selector** popover showing the current chart's sections and measures as clickable tiles (e.g., `Intro: [M1: 1] [M2: 4] [M3: 57] [M4: 1]`, `Verse: [M5: 1]...`, plus `[ + New Measure at End ]`).
2. **Context-Aware Placement Modes by Source Type:**
   - **Stamping a Single Chord Grip (from `Grip Lab`, `Chord Explorer`, or `Fretboard`):**
     - Clicking any measure tile `[M3: 57]` (or a specific split chord inside a split bar, e.g., `M3.1` vs `M3.2`) attaches the grip stamp to that exact chord/bar.
     - Includes a toggle **`[✓] Also set bar chord symbol to D7 (57)`** if the target bar is empty or differs.
   - **Stamping a Multi-Chord Sequence (from `Progression Lab`):**
     - Selecting a start measure $M$ previews the $K$-bar span (`M` to `M + K - 1`) on the mini-map and offers:
       1. **`Stamp Grips onto Existing Bars M..M+K-1`**
       2. **`Overwrite Bars M..M+K-1 (Chords + Grips)`**
       3. **`Insert as New Bars After Bar M / Append to End`**
   - **Stamping Tablature and/or Engraved Notation (from `Tab Writer` or `Picking Drills`):**
     - Includes the **Layer Selector (`[ 𝄞 Notation Only | ⌗ Tab Only | 𝄞+⌗ Both ]`)** right at the top of the picker.
     - Selecting start measure $M$ highlights the $K$-bar destination span (`M..M+K-1`) on the chart mini-map and aligns each measure of the phrase 1:1 with the target chart bars.
   - **Workflow Continuity Toggle:** Provides two action buttons at the bottom of the picker—**`Stamp & Stay Here`** (keeps the user in Grip Lab / Tab Writer with a toast confirmation `Stamped to Measure 3!`) and **`Stamp & Open Chart ➔`** (stamps and switches to Chart Writer with the target measure scrolled into view).

## 7. Prioritized Implementation Roadmap

| Phase | Target Systems | Concrete Deliverables |
| :--- | :--- | :--- |
| **Phase 1: Global Chrome, Stand View Removal & Card Labels** | Header (`#headerModeNav`), `Stand View`, `#mobilePedalDock`, Chord Cards, Formula Tooltips, Grip Lab `Clear Grip` | 1. Fix desktop `#headerModeNav` flex sizing so all 8 mode tabs display with zero scrollbar.<br>2. Remove global `Stand View` mode and delete the arbitrary `Combos` row from `#mobilePedalDock`.<br>3. Move chord formulas to hover/long-press tooltips on Chord Quality pills.<br>4. Render explicit **Chord Name & Quality (`Dm9`, `CMaj7`)** on all grip cards across `Chord Explorer`, `Fret Lookup`, `Grip Lab`, and `Progression Lab`.<br>5. Add a prominent **`✕ Clear Grip`** button to the Fretboard Cabinet toolbar in Grip Lab. |
| **Phase 2: Tab Writer MIDI Parser Upgrade** | `Tab Writer` MIDI Importer (`Load .MID`) & Meter Engine | 1. Add `2/4`, `2/2`, `3/8`, `9/8`, `12/8`, `5/4`, and `7/8` to the time signature engine.<br>2. Implement `detectMidiAnacrusisAndMeter` (polyphonic, bass, duration, and velocity downbeat scoring) to separate **Measure 0 (Pickup)** from **Measure 1 Downbeat**.<br>3. Mount the interactive **MIDI Downbeat Nudge & Meter Alignment Bar** (`◀/▶ Shift Bar 1`) upon MIDI load. |
| **Phase 3: Chart Writer Engraver, Keypad & Stamping Architecture** | `Chart Writer` (`F1–F6` Keypad, Notation Engraver, Multi-Bar Scaling, Drag-and-Drop) & Universal `+ Chart` Router | 1. Consolidate `F1–F6` into the **3-Deck Studio Console** and strip redundant `(1)` labels.<br>2. Replace the static 8-figure rhythm palette with the **Free-Input Engraved Notation Builder**.<br>3. Decouple Tab Writer stamping into **`Notation Only`**, **`Tab Only`**, and **`Both`**.<br>4. Implement **Multi-Bar Proportional SVG Scaling** (`grid-column: span K` + row-wrap slicing) and full **Drag-and-Drop** for notation, tab, and grip stamps.<br>5. Build the **Universal Stamp Target Picker (`#chartStampTargetModal`)** across all modes. |
| **Phase 4: Mobile Ergonomics Polish (`< 768px`)** | Mobile Viewport Layout, Sticky Fretboard, Dynamic Dock Padding | 1. Enforce `ResizeObserver` dynamic bottom padding for the slimmed 1-row `#mobilePedalDock`.<br>2. Add sticky `📌 Pin Neck` split-screen support and `8px` touch-slop scroll protection.<br>3. Ensure all mobile touch targets meet the `42px–44px` minimum height floor. |