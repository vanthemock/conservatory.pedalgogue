# Pedalgogue Tab Writer Mode (Pass 2) — Live UI/UX Refinement & Polish Directive

**Target Application:** [Pedalgogue Live Suite (`Tab Writer` Mode — Updated Build)](https://pedalgogue.mickholdsworth.com/)  
**Reference Artifacts:** [Pedalgogue Core Source](https://drive.google.com/file/d/1yLLhGEpO4D4uWo6AUqix3gDV6J-PGfzn/view?usp=drivesdk) · [Pedalgogue UI & Copy Audit](https://docs.google.com/document/d/118k-u7pHEUrvttJ4_NgBQvw2CL8bueH-CKUJfpqi-p0/edit?usp=drivesdk&ouid=110147681088193683983) · [Pedalgogue Feature & UX Requirements Note](https://docs.google.com/document/d/1U7AdY01w_SL44aFZ8-n9jbvVjATWgY892viXGffOI8A/edit?usp=drivesdk&ouid=110147681088193683983)  
**Objective:** Second-pass surgical UX, layout, and organizational optimization directive for the newly updated **Tab Writer** mode on [Pedalgogue](https://pedalgogue.mickholdsworth.com/)—building on the newly landed 3-Tier architecture (auto-hidden Chord Explorer filters, `Slim Neck` + inline pedal strip, unified Score Canvas, direct in-cell typing, and `Stamp Phrase` mini-map modal) to eliminate the remaining toolbar crowding, sub-bar duplication, glyph quirks, and Staff-to-Tab column drift.

## 1. Executive Summary: What Landed in the New Update vs. What Still Needs Polish

The latest deployment on [Pedalgogue](https://pedalgogue.mickholdsworth.com/) successfully resolved the largest structural blockers from Pass 1:
- **Chord Explorer Filter Bar Auto-Hides:** Switching to Tab Writer now cleanly hides the global Chord Explorer bar (`C..B`, `Maj..m7b5`, `Inversions`, `Slants`, `Fret Lookup`).
- **Compact `Slim Neck` + 1-Line Inline Pedal Strip:** The Fretboard Cabinet now offers `Slim Neck` mode with an inline pedal/lever bar (`Studio Default - C6th`, `P5..RKR`, `↻ Open`, `⇶ Copedent`, `▷ Play Beat`, `BEAT #1/8 · F2 · P6`), moving the top of Tab Writer up to $y \approx 518\text{px}$.
- **Unified Score Container & Direct Cell Editing:** Grand Staff and Tablature now live inside one card with lens switching (`Split Score`, `Tablature Only`, `Grand Staff Only`), direct in-cell keyboard entry (`0–24`, `P/A/B/C/L/R`, `/`, `^`, `t`, `⌫`), a docked bottom Voice Inspector (`S3: 7 (G4) ⇄ Pos`), and the new `Stamp Phrase` Chart Mini-Map modal.

However, our deep-dive inspection of the updated build identified **7 high-impact UI/UX friction points** that still clutter the workspace and slow down composition:

| Area in Updated Build | Current Verbatim State on `pedalgogue.mickholdsworth.com` | Root-Cause UX / Organizational Issue | Priority |
| :--- | :--- | :--- | :--- |
| **1. Overcrowded Row 1 Master Bar (`16+` Controls)** | Packs `Title` (`Untitled Pedalgogue Arrang`), `Key: C (0)`, `4/4 (Common)`, `Grand (G+F) | Treble | Bass`, `Key (0) | b | ♮ | #`, `Spell: #`, `| Auto-Bar: ON`, `► Play`, `BPM: 108`, `0.5x | 0.75x | 1.0x`, `📁 Load .MIDI`, `🎹 Samples & MIDI ▾`, `🖨 Print ▾`, `⇄ Scroll | 📄 Page (1p)`, and `⤢ Maximize Sheet` into Row 1. | Truncates the Title input mid-word (`"Untitled Pedalgogue Arrang"`), repeats `Key (0)` twice in the same row, keeps 8 staff-clef/spelling buttons in the transport bar even when `Tablature Only` is active, and puts two separate MIDI buttons (`📁 Load .MIDI` and `🎹 Samples & MIDI ▾`) side-by-side. | **HIGH** |
| **2. Row 2 Glyph Quirks, Shortcut Clutter & Truncated Input** | Renders `o 1/1` and `d 1/2` (using raw lowercase letters `o` and `d` as note icons), `🎂 16 Patterns ▾` (birthday cake emoji), truncated `Chord (e.g.` input, and parenthetical shortcut suffixes on 9 buttons (`+ Rest (R)`, `• Dot (.)`, `┌3┐ Trip (G)`, `|| +Bar (B)`, `Slide (/)`, `Pedal Bend (^)`, `Release (v)`, `MORPH (M)`, `Delete Step (Del)`). | Raw letters `o`/`d` and the `🎂` cake emoji look unpolished; parenthetical shortcut strings make buttons 40% wider than needed; and `STACK` gives no visual indication that clicking it switches to `AUTO-ADVANCE`. | **HIGH** |
| **3. Three Stacked Sub-Bars Above the Score Canvas** | Stacks 3 separate horizontal bars between Row 2 and the Grand Staff:<br>1. `✀ Select Section | 🖹 Engraved Notation Only | 🖹 Pedal Steel Tab Only | ⎚+🖹 Both | + Stamp to Chart`<br>2. `⎚+🖹 Split Score (Staff + Tab) | 🖹 Tablature Only | 🖹 Grand Staff Only | ♩ Rhythm: ON`<br>3. `VOICES: All Voices | ● V1..V4 | 🎨 Voice Colors: ON | ✓ Playable Fit | ⚠ Raw MIDI` | **Triple-duplication of layer toggles:** The `Engraved Notation Only / Tab Only / Both` buttons in the Section Slicer bar duplicate the `Split Score / Tab Only / Staff Only` lens buttons directly below them AND appear a third time inside the `Stamp Phrase` modal! Together, these 3 sub-bars consume `~115px` of vertical height above the score. | **CRITICAL** |
| **4. Stacking Drawers & Duplicate Meter Selector** | Opening `🎹 Samples & MIDI ▾` and `🎂 16 Patterns ▾` stacks both drawers open simultaneously, and the MIDI drawer repeats `Meter: 4/4 (Common)`. | Pushes the score canvas down by `~250px` and duplicates the Row 1 meter selector. | **MEDIUM** |
| **5. Grand Staff SVG ↔ Tablature Column Drift** | Grand Staff SVG uses proportional note spacing across the SVG width while the Tablature Matrix uses fixed HTML table column widths. | On measures with 16th notes, triplets, or chord symbols, Grand Staff noteheads and measure barlines drift horizontally out of vertical alignment with the Tablature beat columns below them. | **CRITICAL** |
| **6. In-Grid Cell Focus & Keyboard Navigation** | Clicking a Tablature cell highlights the whole beat column (`B1`..`B8`) in orange rather than showing which individual string row (`S1–S10`) is armed for keyboard typing, and lacks arrow-key (`↑/↓/←/→`) cell traversal. | Users don't immediately know that they can type fret numbers (`0–24`) directly into a string cell, or which string will receive their keystroke. | **HIGH** |
| **7. Mobile Portrait Wrapping (`375px–430px`)** | Row 1, Row 2, and the 3 Canvas Sub-Bars wrap into 8–10 vertical rows of buttons above the score on mobile screens. | Pushes the actual Tablature grid below the mobile fold despite the compact neck above. | **HIGH** |

## 2. Surgical Cleanup of Row 1 & Row 2 (The Studio Ribbon)

### 2.1 De-Crowd Row 1 (Master Score & Transport Bar) from 16 Controls Down to 8 Clean Groups

1. **Merge `📁 Load .MIDI` and `🎹 Samples & MIDI ▾` into One Split Control:**
   - Replace the two adjacent MIDI buttons with a single split button **`[ 📂 Load .MID | 🎹 Samples & Timing ▾ ]`** (or place `📂 Upload .MID File...` as the first prominent action inside the `🎹 MIDI & Samples ▾` popover).
2. **Relocate Staff-Only Clef & Spelling Buttons Out of Row 1:**
   - Remove `Grand (G+F)`, `Treble`, `Bass`, `Key (0)`, `b`, `♮`, `#`, and `Spell: #` (8 buttons total!) from Row 1:
     - Move the Clef selector (`G+F | G | F`) and Enharmonic Spelling toggle (`Spell: ♯ / ♭`) into the **Unified Score Canvas Header** (and automatically hide them when the user switches the canvas view to `Tablature Only`).
     - Move the per-note accidental override pills (`♭ | ♮ | ♯`) into **Row 2** right next to the note/pitch controls where notes are actually edited.
3. **Fix the Truncated Title Input & Redundant Default Name:**
   - Change the default title from `"Untitled Pedalgogue Arrangement"` (which truncates to `"Untitled Pedalgogue Arrang"`) to **`"Untitled Arrangement"`**, and give the input `min-w-[180px] sm:min-w-[220px]` so song titles (`G Major Country Steel Lick`) are always fully readable.
4. **Strip `: ON` Suffixes from Toggle Pills:**
   - Change `| Auto-Bar: ON` to **`| Auto-Bar`** (using active button fill/border to indicate state).

**Resulting Row 1 Layout (Fits comfortably on 1 line with generous breathing room):**
`[ 🎵 Title Input (8b) ]` · `[ Key: G (1♯) ▾ ]` · `[ 4/4 ▾ ]` · `[ | Auto-Bar ]`  `||`  `[ ▶ Play ]` · `[ BPM: 108 ]` · `[ 0.5x | 0.75x | 1x ]`  `||`  `[ 🎹 MIDI & Samples ▾ ]` · `[ 🖨 Print / Export ▾ ]` · `[ ⤢ Maximize ]`

### 2.2 Polish Row 2 (Note-Entry, Rhythm & Articulation Bar)

1. **Fix Broken Note Glyphs (`o 1/1`, `d 1/2`) and the Birthday Cake Emoji (`🎂 16 Patterns ▾`):**
   - Replace the raw ASCII letters `o` and `d` on the Whole and Half note buttons with proper musical notation glyphs (`𝅝 1/1`, `𝅗𝅥 1/2`, `𝅘𝅥 1/4`, `𝅘𝅥𝅮 1/8`, `𝅘𝅥𝅯 1/16`) or clean bold fractions (`1/1`, `1/2`, `1/4`, `1/8`, `1/16`).
   - Replace `🎂 16 Patterns ▾` with **`𝅘𝅥𝅮 Patterns (16) ▾`** (or `🥁 Patterns ▾`).
2. **Move Keyboard Shortcut Hints (`(R)`, `(.)`, `(G)`, `(B)`, `(/)`, `(^)`, `(v)`, `(M)`, `(Del)`) into Hover Tooltips:**
   - Stripping those 9 parenthetical shortcut strings from the visible button text recovers `~190px` of horizontal space in Row 2:
     - `𝄽 + Rest (R)` → **`𝄽 Rest`** *(Tooltip: `Insert Rest (Key: R)`)*
     - `• Dot (.)` → **`• Dot`** *(Tooltip: `Dotted Duration (Key: .)`)*
     - `┌3┐ Trip (G)` → **`┌3┐ Trip`** *(Tooltip: `Triplet (Key: G)`)*
     - `|| +Bar (B)` → **`| +Bar`** *(Tooltip: `Insert Barline (Key: B)`)*
     - `Slide (/)` → **`/ Slide`** *(Tooltip: `Bar Slide (Key: /)`)*
     - `Pedal Bend (^)` → **`↗ Bend`** *(Tooltip: `Pedal/Lever Bend (Key: ^)`)*
     - `Release (v)` → **`↘ Release`** *(Tooltip: `Pedal/Lever Release (Key: v)`)*
     - `MORPH (M)` → **`Morph`** *(Tooltip: `Morph Tied Beat with Active Pedals (Key: M)`)*
     - `Delete Step (Del)` → **`⌫ Step`** *(Tooltip: `Delete Active Step (Key: Del)`)*
3. **Make `STACK` vs. `AUTO-ADVANCE` a Explicit 2-Segment Toggle:**
   - Currently, Row 2 shows a single orange `STACK` button, forcing users to guess what clicking it switches to. Render it as a compact 2-way segmented pill **`[ Stack | Auto-Adv ]`** so both entry modes are self-evident.
4. **Fix the Truncated `Chord (e.g.` Input:**
   - Change the placeholder from `"Chord (e.g. G7)"` (which cuts off as `"Chord (e.g."`) to **`"Chord (G7)"`** with `w-24` width.

## 3. Collapse the 3 Score Sub-Bars Into 1 Unified Canvas Header

Currently, three separate horizontal bars sit stacked on top of the Grand Staff:
1. **Section Slicer Bar:** `✀ Select Section` | `🖹 Engraved Notation Only` | `🖹 Pedal Steel Tab Only` | `⎚+🖹 Both` | `+ Stamp to Chart`
2. **Score Lens Bar:** `⎚+🖹 Split Score (Staff + Tab)` | `🖹 Tablature Only` | `🖹 Grand Staff Only` | `♩ Rhythm: ON`
3. **Voice & Solver Bar:** `VOICES: All Voices` | `● V1 Melody` | `● V2 Upper` | `● V3 Inner` | `● V4 Bass` | `🎨 Voice Colors: ON` | `✓ Playable Fit` | `⚠ Raw MIDI`

### 3.1 Eliminate the Duplicate Layer Toggles & Merge Into a Single `40px` Score Header Bar

1. **Remove `Engraved Notation Only | Pedal Steel Tab Only | Both` from the Permanent Sub-Bar:**
   - Those three buttons are 100% redundant with the `Split Score | Tablature Only | Grand Staff Only` lens buttons right below them AND are already present inside the `Stamp Phrase` modal when `+ Stamp to Chart` is clicked!
   - Replace the entire Section Slicer sub-bar with two compact buttons on the right side of the unified Score Header Bar: **`[ ✂ Select Range ]`** (which highlights a beat range on the timeline ruler when active) and **`[ + Stamp to Chart ➔ ]`** (which opens the `Stamp Phrase` modal, defaulting its layer selection to match the active Score Lens).
2. **Condense Voice Separation (`V1–V4`) into Compact Dots:**
   - Shorten `VOICES: All Voices | ● V1 Melody | ● V2 Upper | ● V3 Inner | ● V4 Bass | 🎨 Voice Colors: ON` into a tight, single-cluster segmented pill:
     - **`Voices: [ All | ●V1 | ●V2 | ●V3 | ●V4 | 🎨 ]`** · **`Solver: [ ✓ Fit | ⚠ Raw ]`** (with full descriptions `V1 Melody`, `V2 Upper`, `V3 Inner`, `V4 Bass` on hover).
3. **Combine Lens, Clef, Voices, Scroll/Page & Chart Stamp Into One Unified Canvas Bar:**
   - **Left:** `[ ⎚+🖹 Staff + Tab | 🖹 Tab Only | 𝄞 Staff Only ]` · `[ G+F | G | F ]` · `[ Spell: ♯/♭ ]` · `[ ♩ Rhythm ]`
   - **Center:** `[ Voices: All | ●V1 | ●V2 | ●V3 | ●V4 | 🎨 ]` · `[ ✓ Fit | ⚠ Raw ]`
   - **Right:** `[ ⇄ Scroll | 📄 Page ]` · `[ ✂ Range ]` · **`[ + Stamp to Chart ]`**
   - *Impact:* Collapses 3 full-width sub-bars (`~115px` tall) into **1 clean `40px` bar**, moving the Grand Staff and Tablature Matrix up by `75px`!

## 4. Fix Drawer Stacking & MIDI Timing Ergonomics

1. **Mutually Exclusive Floating Popover for `𝅘𝅥𝅮 Patterns (16) ▾`:**
   - Render the 16 Rhythm Pattern Presets as an **absolutely positioned floating popover grid** (`4 columns × 4 rows`, `position: absolute; z-index: 40; shadow-2xl`) anchored below the `𝅘𝅥𝅮 Patterns (16) ▾` button rather than an inline block that pushes the entire score down the page.
   - Ensure opening `Patterns ▾` automatically closes `🎹 MIDI & Samples ▾` (and vice versa) so two drawers can never stack vertically.
2. **Clean Up the `🎹 MIDI & Samples ▾` Drawer:**
   - Remove the duplicate `Meter: 4/4 (Common)` dropdown from inside the MIDI Timing section (since Meter is already in Row 1).
   - Organize the MIDI drawer into a clean 2-column studio strip:
     - **Left (`Load & Audition`):** `[ 📁 Upload .MID File ]` + `[ Preset Samples: G Maj Steel Lick | C6 Swing 6ths | F Maj Ballad | Wide-Stretch | 160-Bar Suite ]`
     - **Right (`MIDI Timing & Downbeat Alignment`):** `[ Transpose: 0 st ▾ ]` · `[ Pickup: Auto (1 Beat) ]` · `[ ◀ -1/8 | -1 Beat | +1 Beat | +1/8 ▶ ]` · `[ 🎯 Set Beat as Bar 1 ]`

## 5. True 1:1 Vertical Alignment Between Grand Staff SVG & Tablature Columns

### 5.1 Shared Column Coordinate Engine (`beatColumnMetrics`)

In the current build, when `Split Score (Staff + Tab)` is active in `⇄ Scroll` mode, the Grand Staff SVG spaces notes proportionally while the HTML Tablature table below it uses fixed column widths—causing noteheads and barlines on the Grand Staff to drift horizontally out of alignment with the corresponding fret numbers and barlines in the Tablature grid.

1. **Compute a Single Shared `beatColumnX` Coordinate Map Before Rendering:**
   - Define a shared left header width (`HEADER_W = 84px` on desktop, `54px` on mobile) used by both:
     - The left `<col>` (`CHORD`, `RHYTHM`, `S1–S10`) of the Tablature table, AND
     - The Clef + Key Signature + Time Signature preamble of the Grand Staff SVG.
   - For each step $i \in \{0 \dots N-1\}$ in `tabWriter.steps`:
     - If `steps[i].type === 'bar'`, assign a fixed barline column width (`BAR_W = 16px`) and draw both the Grand Staff SVG vertical barline and the Tablature barline cell at the exact same $X$ coordinate!
     - If `steps[i].type === 'note' | 'rest'`, assign an identical width $W_i$ (e.g., `64px` minimum, or duration-weighted `56px` for 16ths up to `84px` for whole/half notes) to both the `<col>` in the Tablature table and the horizontal beat slot in the Grand Staff SVG.
   - Center every Grand Staff notehead, stem, and rest glyph at $X_{\text{center}}(i) = X_{\text{start}}(i) + \frac{W_i}{2}$—matching the `text-center` alignment of the Tablature cell below it to the exact pixel!

## 6. In-Grid Keyboard Navigation & Voice Inspector Refinements

### 6.1 Active String/Beat Cell Focus Ring & Arrow-Key Matrix Navigation

1. **Distinct Cell Focus Ring (`(String S, Beat B)`):**
   - While the active beat column (`Beat B`) keeps its subtle vertical column highlight, add a bright **cyan/amber cell focus border** around the specific clicked string cell `(String S, Beat B)` so the user always sees which exact string will receive typed fret numbers (`0–24`) or pedal pulls (`P/A/B/C/L/R`).
2. **Full Arrow-Key Traversal (`↑`, `↓`, `←`, `→`) & `Tab` / `Enter`:**
   - When the Tablature Matrix has focus:
     - `↑` / `↓` moves the focused cell up and down strings (`S1` ↔ `S10`/`S12`) within the current beat.
     - `←` / `→` moves the focused cell across beats (`Beat 1` ↔ `Beat N`), auto-scrolling the score container to keep the cursor centered.
     - Typing `0`–`24` sets the fret on `(String S, Beat B)` and immediately plays the synthesized steel note (with active pedals applied).

### 6.2 Streamline the Docked Bottom Voice Inspector Bar

1. **Tighten the Status Prefix & Add Quick Actions:**
   - Shorten `✓ Ergonomic Copedent Solver Status: Feasible Grip` to a compact pill **`✓ Feasible Grip`** (or **`⚠ Stretch / Pull Conflict`**).
   - Keep the interactive voice chips (`[ ● V1 S3: 7 (G4) · Pluck ▾ · ⇄ Pos ]`) front and center, and append a muted keyboard cheat-sheet badge on the far right (`Keys: 0–24 Fret · P/A/B Pull · / ^ T Artic · ⌫ Clear`) that disappears on narrow screens.

## 7. Mobile Viewport Polish (`375px–430px`)

1. **Horizontal Swipe Ribbons Instead of Multi-Line Button Wrapping:**
   - On `< 768px`, set Row 1, Row 2, and the unified Canvas Header Bar to `flex-nowrap overflow-x-auto no-scrollbar` with compact `min-h-[40px]` touch pills so the toolbars stay strictly **3 single-line horizontal strips (`120px` total height)** instead of wrapping into 8–10 vertical rows.
2. **Auto-Collapse Fretboard Cabinet When Typing Directly in the Tab Grid on Mobile:**
   - Add a 1-tap **`[ ▲ Collapse Neck ]`** toggle in the `Slim Neck` bar (and automatically collapse the neck into a `36px` status strip `Neck: C6 · Beat #1/8 · F2 P6 [ ▼ Show Neck ]` when the user taps inside the Tablature grid on `< 640px` portrait screens), giving the score and tablature matrix **75%+ of the mobile viewport height**.