# Pedalgogue Scale Explorer ("Scales") Mode (Pass 2) — Fretboard-Direct Rendering, True Fingerboard Pocket Chunks & Uniform String Geometry Directive

**Target Application:** [Pedalgogue Live Suite (`Scales` Mode — Pass 2 Update)](https://pedalgogue.mickholdsworth.com/)  
**Reference Artifacts:** [Pedalgogue UI & Copy Audit](https://docs.google.com/document/d/118k-u7pHEUrvttJ4_NgBQvw2CL8bueH-CKUJfpqi-p0/edit?usp=drivesdk&ouid=110147681088193683983) · [Pedalgogue Core Source](https://drive.google.com/file/d/1yLLhGEpO4D4uWo6AUqix3gDV6J-PGfzn/view?usp=drivesdk)  
**Objective:** Second-pass architectural, visual, and UX overhaul directive for **Scale Explorer (`Scales`)** mode (and cross-mode Chord/Voicing Cards) on [Pedalgogue](https://pedalgogue.mickholdsworth.com/):
1. **Enforcing Uniform String Row Height (`22px`) for All Strings (Played & Unplayed)** on all Chord, Grip, and Voicing Cards across all modes.
2. **Rebuilding 5-Fret Pocket Scale Cards as True Miniature Chunks of the Main Fingerboard Diagram** (`table-layout: fixed` with locked `<colgroup>` vertical fret columns, physical vertical fret wires, horizontal metallic/wound string wires, and inlay markers on all screen sizes).
3. **Rendering `2 & 3-Str Tracks`, `4-Str Harmonized`, and `Full-Neck Map` Selectors & Visual Pathways Directly Onto the Main Fingerboard Diagram** (eliminating the 500px scroll disconnect to a buried lower workbench).
4. **Reordering Quick Scale Pills and the Scale Selector Dropdown** from most common/foundational scales at the top to exotic/symmetrical scales at the bottom.
5. **Eliminating All Parenthetical Track Voicing Descriptors** (`(Classic E9 3rds/6ths)`, `(A+B Track)`, etc.) in favor of clean string numbers (`S3 & S5`, `S3 · S4 · S5 · S6`).

## 1. Executive Diagnostic: Pass 2 Live Audit Findings on `pedalgogue.mickholdsworth.com`

Our live inspection of the updated **Scales** build across Desktop (`1440px`) and Mobile (`375×812px`) viewports identified **6 concrete structural issues** that this Pass 2 directive resolves:

| Diagnostic Area | Verbatim Live State on `pedalgogue.mickholdsworth.com` | Root-Cause Defect & Required Overhaul | Priority |
| :--- | :--- | :--- | :--- |
| **1. Fretboard vs. Lower Workbench Disconnect (`2 & 3-Str`, `4-Str`, `Full-Neck`)** | When `🎶 2 & 3-Str Tracks`, `🎹 4-Str Harmonized`, or `🗺 Full-Neck Map` is selected, the **Main Fretboard Cabinet** at the top continues to show a static 10-string full-neck dump, while the interactive scrubbers (`Step 1..8`), `Engine` switch, and pathway results are buried **450px–550px down the page** below the Pedal Bay. Worse, `TRACK VOICING:` / `4-STRING SET:` dropdowns are duplicated in both the top bar and lower workbench. | Forces users to scroll up and down past the Pedal Bay to correlate lower pathway steps with the static top neck. **Fix:** Mount the interactive step scrubber, degree/skeleton filter pills, and visual pathways **directly onto/into the Main Fretboard Cabinet itself**. | **CRITICAL** |
| **2. Misaligned Fret Columns on `5F Pocket` Cards** | Pocket cards use fluid/flex row wrappers where cells size to text content (`C·1` vs `5(P7)`), lacking fixed `<colgroup>` widths, vertical fret-wire borders, or horizontal string wires. On smaller screens (`375px`), fret columns shift horizontally out of vertical alignment from row to row. | A 5-fret pocket card should look and behave like a literal **5-fret physical cutout of the main fingerboard diagram**. **Fix:** Rebuild with a single `table-layout: fixed` `<table>` + `<colgroup>`, vertical fret wires, horizontal string wires, and suit inlay markers. | **CRITICAL** |
| **3. Compressed Unplayed String Rows on Chord/Voicing Cards** | On Chord and Degree Voicing cards across modes, unplayed strings (`is-unplayed`) use compressed row height (`9px`) relative to played strings (`22px`). | Compressing unplayed string rows distorts the true equal-spaced physical geometry of the 10- or 12-string pedal steel neck. **Fix:** Render **all** strings (played and unplayed) at the **exact same uniform row height (`22px`)** across all chord/voicing cards. | **CRITICAL** |
| **4. Inverted Scale Dropdown Hierarchy (`Barry Harris` at Top)** | `#selectScaleType` places `<optgroup label="Bebop & Barry Harris 6th-Dim">` at the very top of the dropdown above `Major (Ionian)`, `Mixolydian`, and `Major/Minor Pentatonic`. | Places specialized jazz/bebop scales ahead of foundational everyday scales. **Fix:** Order both Quick Scale pills and the dropdown strictly from **most common/foundational at the top to exotic/symmetrical at the bottom**. | **HIGH** |
| **5. Verbose Track Voicing Descriptors** | String-set options include long parenthetical commentary: `S3 & S5 (Classic E9 3rds/6ths)`, `S4 & S5 (A+B Track)`, `Strings 3 · 4 · 5 · 6 (Upper Core 4-Way Close / Drop 2)`, etc. | Clutters the UI, widens selectors, and hardcodes E9/C6 assumptions. **Fix:** Strip all parenthetical descriptors; display clean string numbers only (`S3 & S5`, `S4 · S5 · S6`, `S3 · S4 · S5 · S6`). | **HIGH** |
| **6. Mobile (`375px`) Non-Sticky Fretboard `STR / TUNE` Column** | On a `375px` screen, scrolling the main Fretboard Cabinet horizontally scrolls the left `STR / TUNE` (`S1–S10`) column off-screen, and the middle `Roles & Tuning` bar (`7 Interval Roles · All Pedals Up \| Gliss \| ET 440 Hz \| Glossary`) still consumes vertical space below the Pedal Bay. | Users lose track of which string row is which when scrolling past Fret 5 on mobile. **Fix:** Freeze the left `STR` column (`position: sticky; left: 0; z-index: 20`) and remove the redundant middle `Roles & Tuning` bar. | **HIGH** |

## 2. Rule #1: Uniform String Row Height (`22px`) on All Chord & Voicing Cards Across All Modes

Across **Chord Explorer**, **Scale Explorer**, **Grip Lab**, **Progression Lab**, and **Trainer**:
1. **Identical Vertical Row Height for Played and Unplayed Strings:**
   - Every vertical fingerboard slice card (`renderGripCardElement`, Degree Voicing cards, Harmony match cards) must render all 10 (or 12) strings (`S1` at top to `S10`/`S12` at bottom) in a single vertical column where **every string row—whether played or unplayed—shares the exact same fixed height (`height: 22px; min-height: 22px;`)**.
   - **Never shrink or compress the vertical height of unplayed strings.**
2. **Visual Differentiation via Contrast & String Wire Only:**
   - **Played String Row (`height: 22px`):** High-contrast string label (`S4`), continuous horizontal string wire in background, bright `Note · Role` pill (`E · M3`), and active pedal pull badge (`+1 P6`).
   - **Unplayed String Row (`height: 22px`):** Muted string label (`S2` at `40%` opacity), continuous horizontal metallic/wound string wire across the full width of the slice, and a subtle center dot (`·`)—preserving the exact 1:1 physical string spacing of the pedal steel neck.

```css
/* Canonical Uniform String-Row Slice CSS (All Chord & Voicing Cards Across Modes) */
.grip-card-slice-column {
  display: flex;
  flex-direction: column;
  width: 100%;
  border-left: 2px solid var(--pg-border-bright);
  border-right: 2px solid var(--pg-border-bright);
  background: var(--pg-fretboard-bg);
}

.grip-slice-string-row,
.grip-slice-string-row.is-played,
.grip-slice-string-row.is-unplayed {
  height: 22px !important;
  min-height: 22px !important;
  max-height: 22px !important;
  padding: 0 6px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  position: relative;
  border-bottom: 1px solid rgba(148, 163, 184, 0.12);
}

/* Continuous horizontal string wire across both played and unplayed rows */
.grip-slice-string-row::before {
  content: '';
  position: absolute;
  left: 28px;
  right: 6px;
  top: 50%;
  height: var(--wire-w, 1.2px);
  transform: translateY(-50%);
  background: rgba(148, 163, 184, 0.32);
  pointer-events: none;
  z-index: 0;
}

.grip-slice-string-row.is-unplayed {
  opacity: 0.42;
}
```

## 3. Rule #2: Rebuild `5F Pocket` Scale Cards as True Miniature Chunks of the Fingerboard Diagram

To eliminate column misalignment on all screen sizes (`375px` to `1440px`) and make every 5-Fret Pocket card immediately recognizable as a physical section of the pedal steel neck:

### 3.1 Single `table-layout: fixed` Matrix with Locked `<colgroup>` Proportions

1. **Ban Per-Row Flex Containers; Use a Single Fixed-Layout `<table>`:**
   - Construct each 5-Fret Pocket card's neck diagram as **one `<table>` element** (`class="pocket-fretboard-chunk w-full border-collapse select-none"`, `style="table-layout: fixed; width: 100%;"`):
     - **`<colgroup>` Definition:**
       - Column 0 (`Str` header column): `<col style="width: 42px;">` (`38px` on `< 430px` screens).
       - Columns 1–5 (The 5 Fret Columns `f_1 .. f_5`): Five identical `<col style="width: calc((100% - 42px) / 5);">` elements!
     - Because `table-layout: fixed` enforces column widths strictly from `<colgroup>` and ignores inner cell text length, **Fret Columns 1 through 5 are mathematically locked into razor-straight vertical alignment across the header and all 10/12 string rows on every device size**.
2. **Authentic Fingerboard Visual Anatomy (Horizontal Strings + Vertical Fret Wires + Suit Inlays):**
   - **Fretboard Woodgrain Surface:** `background-color: var(--pg-fretboard-bg); border: 2px solid var(--pg-border-bright); border-radius: 6px; overflow: hidden;`.
   - **Fret Header Row (`<thead>`):**
     - Displays `Str` in Column 0, and `F5♠`, `F6`, `F7♣`, `F8`, `F9♥` (including the exact playing-card suit inlay icon `3♦, 5♠, 7♣, 9♥, 12♠♠, 15♦` from `SUIT_INLAY_MAP[f]`) in Columns 1–5!
     - Highlights the pocket's **Root / Center Fret header** with an amber/sky top border and bold badge.
   - **Vertical Fret Wires (`<td>` & `<th>` borders):**
     - Every fret cell `td` carries a continuous vertical fret-wire border (`border-right: 2px solid rgba(148, 163, 184, 0.32)`), upgrading to `border-right: 3px double #2dd4bf` at Octave Fret 12 (`f === 12`) and `border-left: 4px solid #cbd5e1` at the Nut (`f === 0`).
   - **Horizontal String Wires (`tr` / `td::before`) & Uniform `22px` Row Height:**
     - Every string row (`S1` through `S10`/`S12`) has a uniform `height: 22px`.
     - Each fret cell `td` renders a continuous horizontal string line (`::before` at `top: 50%; left: 0; right: 0; height: var(--wire-w);`) gauged from plain steel (`S1–S5`, `1.1px` silver) to wound bronze (`S6–S10/12`, `2.0px` amber-bronze).
   - **Centered, Non-Wrapping Note Pills (`z-index: 1`):**
     - Scale notes inside cells render as compact centered `.note-pill` badges (`position: relative; z-index: 1; display: inline-block; max-width: 92%; white-space: nowrap; font-size: 10px; line-height: 1.1; padding: 1px 4px;`) sitting directly on top of the horizontal string wire!

## 4. Rule #3: Render `2 & 3-Str Tracks`, `4-Str Harmonized`, and `Full-Neck Map` Directly Onto the Main Fingerboard Diagram

Instead of hiding the controls and visual results for `2 & 3-Str Tracks`, `4-Str Harmonized`, and `Full-Neck Map` in a separate workbench 500px below the Pedal Bay (and duplicating dropdowns in two places), **make the Main Fretboard Cabinet the primary interactive canvas for all three modes**:

```
+-----------------------------------------------------------------------------------+
| MAIN FRETBOARD CABINET (Now Houses the Active Scale Topology Bar & Live Results!) |
|  • Row 1 (Cabinet Header): [C6 Neck] [◀ F0 ▶] [0 3♦ 5♠ 7♣ 9♥ 12♠♠] [🔊 Play]      |
|                            [BOTH|NOTES|ROLES] [12F|24F] [↕ Slim Neck]             |
|  • Row 2 (Docked Topology Controls — Changes Dynamically by Active Scale View):   |
|    - In 🗺 Full-Neck Map:  [All] [Triad 1-3-5] [7th 1-3-5-7] [Pentatonic] [3 & 7] |
|                            | Degrees: [1][2][3][4][5][6][7] | [Diagonal Runs ▾]   |
|    - In 🎶 2 & 3-Str:      Strings: [S3&5][S4&5][S5&6][S5&8][S3·4·5][S4·5·6][More▾]|
|                            Steps: [All Steps] [I F0]→[ii F2]→[iii F3 A+B]...[vii°]|
|    - In 🎹 4-Str Chords:   [🎩 BH 6th-Dim | 🎼 Diatonic 7ths] | Strings: [S3·4·5·6▾]|
|                            Steps: [All] [1 C6 F0]→[2° B°7 F1 P6]→[3 C6 F3]...[7°] |
+-----------------------------------------------------------------------------------+
|  [ 10 / 12-STRING MAIN FINGERBOARD DIAGRAM — Renders the Selected Track, 4-Note   |
|    Harmonized Voicings, or Filtered Degree Skeleton DIRECTLY on the Wood Neck! ]  |
+-----------------------------------------------------------------------------------+
```

### 4.1 How Each Topology Renders Directly on the Main Fingerboard Diagram

1. **When `🗺 Full-Neck Map` Is Active (Direct Fretboard Rendering):**
   - **Controls Docked in Fretboard Cabinet Sub-Bar:**
     - **Skeleton Presets:** `[ All Notes ]` · `[ Triad (1–3–5) ]` · `[ 7th Arp (1–3–5–7) ]` · `[ Pentatonic (1–2–3–5–6) ]` · `[ Guide Tones (3 & 7) ]`
     - **Individual Degree Toggles:** `[ 1 ]` `[ 2 ]` `[ 3 ]` `[ 4 ]` `[ 5 ]` `[ 6 ]` `[ 7 ]` (plus `[ ♭6° ]` in 8-note scales)
     - **Diagonal Run Overlay Selector:** `[ Diagonal Run: Off | Open Nut→12F | Pedal Express Nut→15F ]` + `[ 🔊 Play ]` `[ + Tab ]`
   - **Direct Fingerboard Visualization:**
     - Toggling `[ Triad (1–3–5) ]` or `[ Guide Tones (3 & 7) ]` immediately dims non-matching scale degrees on the Main Fingerboard Diagram to `12%` opacity so the triad or guide-tone skeleton pops across all 12/24 frets!
     - Selecting a `Diagonal Run` highlights the exact step-by-step diagonal path (`① → ② → ③ ...`) across strings and frets directly on the Main Fingerboard Diagram!

2. **When `🎶 2 & 3-Str Tracks` Is Active (Direct Fretboard Rendering):**
   - **Controls Docked in Fretboard Cabinet Sub-Bar (Delete Duplicate Lower Dropdown!):**
     - **Clean String-Set Pills / Selector:** Quick pills `[ S3 & S5 ]` `[ S4 & S5 ]` `[ S5 & S6 ]` `[ S5 & S8 ]` `[ S3·4·5 ]` `[ S4·5·6 ]` + `[ All Sets ▾ ]` (with zero verbose text descriptors).
     - **Interactive Degree Scrubber Strip (Directly Above the Strings):**
       `[ 👁 All Steps on Neck ]` · **`[ 1 (I) · F0 Open ]`** $\rightarrow$ **`[ 2 (ii) · F2 Open ]`** $\rightarrow$ **`[ 3 (iii) · F3 A+B ]`** $\rightarrow$ **`[ 4 (IV) · F0 A+B ⇄ ]`** $\rightarrow$ **`[ 5 (V) · F7 Open ]`** $\rightarrow$ **`[ 6 (vi) · F5 A+B ]`** $\rightarrow$ **`[ 7 (vii°) · F7 LKL ]`** + **`[ ▶ Play Run ]`** **`[ + Tab ]`** **`[ + Chart ]`**.
   - **Direct Fingerboard Visualization:**
     - On the Main Fingerboard Diagram, **non-participating strings (e.g., all strings except `S3` and `S5`) automatically dim to `18%` opacity** so the player's eyes lock immediately onto the active 2- or 3-string track!
     - **In `[ 👁 All Steps on Neck ]` mode:** Only the scale degrees (`I` through `vii°`) that belong to the solved 2- or 3-string pathway light up along `S3 & S5` on the Main Fingerboard Diagram, each badged with its degree and required pedal pull (`I (Open)`, `ii (Open)`, `iii (A+B)`, `IV (A+B)`).
     - **When Clicking/Scrubbing any Step Pill (`e.g. [ 3 (iii) · F3 A+B ]`) or Clicking a Fret on the Neck:** The Main Fingerboard Diagram spotlights that exact dyad/triad at Fret 3, automatically engages `A+B` on the visual Pedal Bay, and plays the harmonized dyad/triad! If that step has a stationary pedal-pivot alternative (`⇄`), clicking the `⇄` badge swaps the step's fret/pedal position live on the main neck!

3. **When `🎹 4-Str Harmonized` Is Active (Direct Fretboard Rendering):**
   - **Controls Docked in Fretboard Cabinet Sub-Bar (Delete Duplicate Lower Dropdown!):**
     - **Engine Switch:** `[ 🎩 BH 6th-Dim (8-Step) | 🎼 Diatonic 7ths (7-Step) ]`
     - **Clean 4-String Set Selector:** `[ Auto Best ]` `[ S3·4·5·6 ]` `[ S4·5·6·7 ]` `[ S5·6·7·8 ]` `[ S3·5·6·8 ]` `[ S4·6·7·9 ]` `[ S5·6·8·10 ]`
     - **Interactive Chord-Step Scrubber Strip (Directly Above the Strings):**
       `[ 👁 Full Path ]` · **`[ 1 C6 · F0 ]`** $\rightarrow$ **`[ 2° B°7 · F1 P6 ]`** $\rightarrow$ **`[ 3 C6 · F3 ]`** $\rightarrow$ **`[ 4° B°7 · F4 P6 ]`** $\rightarrow$ **`[ 5 C6 · F7 ]`** $\rightarrow$ **`[ ♭6° B°7 · F7 RKL ]`** $\rightarrow$ **`[ 6 C6 · F10 ]`** $\rightarrow$ **`[ 7° B°7 · F10 P6 ]`** + **`[ ▶ Play ]`** **`[ + Tab ]`** **`[ + Prog ]`** **`[ + Chart ]`**.
   - **Direct Fingerboard Visualization:**
     - Dims unused strings on the Main Fingerboard Diagram and illuminates the **4-string harmonized chord positions directly on the main wood neck**!
     - Clicking or stepping through `1 C6` $\rightarrow$ `2° B°7` $\rightarrow$ `3 C6` animates the 4-note grip and its active pedals/levers right on the Main Fingerboard Diagram and Pedal Bay—so the player never has to scroll down past the Pedal Bay to play through the harmonized scale!
   - **Progressive Disclosure for Secondary Tab/Card Reference:**
     - Tuck the horizontal printable tablature table and individual breakdown cards inside a clean collapsible drawer (`[ ▼ Show Tablature Grid & Voicing Cards ]`) below the neck.

## 5. Rule #4: Canonical Ordering of Quick Scale Pills & Scale Selector Dropdown (Common First $\rightarrow$ Exotic Last)

Reorder both the Quick Scale pills and `#selectScaleType` so foundational everyday scales appear first and specialized/exotic scales appear further down:

### 5.1 Quick Scale Selector Pills (Left-to-Right Order)
1. **`Major`** *(Major / Ionian)*
2. **`Maj Pent`** *(Major Pentatonic)*
3. **`Min Pent`** *(Minor Pentatonic)*
4. **`Mixolydian`** *(Dominant 7th Scale)*
5. **`Blues`** *(Country / Hexatonic Blues)*
6. **`Dorian`** *(Minor Workhorse)*

### 5.2 Scale Selector Dropdown (`<optgroup>` Order from Common to Exotic)

| Optgroup Order | Category Label | Exact `<option>` Order Inside Group |
| :--- | :--- | :--- |
| **1st Group** | **`Foundational & Pentatonic`** | 1. `Major (Ionian)` *(Default)*<br>2. `Major Pentatonic`<br>3. `Natural Minor (Aeolian)`<br>4. `Minor Pentatonic`<br>5. `Country / Hybrid Blues`<br>6. `Blues Scale (Hexatonic)` |
| **2nd Group** | **`Core Diatonic Modes`** | 7. `Mixolydian (Dominant 7)`<br>8. `Dorian Minor`<br>9. `Lydian (♯4)`<br>10. `Phrygian`<br>11. `Locrian (m7♭5)` |
| **3rd Group** | **`Bebop & Barry Harris 6th-Dim`** | 12. `Bebop Dominant`<br>13. `Bebop Major`<br>14. `Barry Harris Major 6th Diminished`<br>15. `Barry Harris Minor 6th Diminished` |
| **4th Group** | **`Melodic & Harmonic Minor`** | 16. `Jazz Melodic Minor`<br>17. `Harmonic Minor`<br>18. `Lydian Dominant (♯4, ♭7)`<br>19. `Phrygian Dominant`<br>20. `Altered Dominant (Super Locrian)`<br>21. `Locrian ♮2 (Half-Dim)`<br>22. `Dorian ♭2`<br>23. `Lydian Augmented (♯5)`<br>24. `Mixolydian ♭6`<br>25. `Harmonic Major` |
| **5th Group** | **`Symmetrical & Exotic`** | 26. `Half-Whole Diminished (Dom7♭9)`<br>27. `Whole-Half Diminished (°7)`<br>28. `Whole Tone (Augmented)` |

## 6. Rule #5: Eliminate All Track Voicing Descriptors (Clean String Numbers Only)

Remove all parenthetical prose descriptors (`(Classic E9 3rds/6ths)`, `(A+B Track)`, `(Upper Core 4-Way Close / Drop 2)`, etc.) from every string-group selector and badge in `Scales` mode:

| Selector Context | Old Verbose Labels (To Eliminate) | New Clean String Labels (Exact Verbatim Replacement) |
| :--- | :--- | :--- |
| **`🎶 2 & 3-Str Tracks` — 2-String Pairs** | `S3 & S5 (Classic E9 3rds/6ths)`, `S4 & S5 (A+B Track)`, `S5 & S6 (B+C / P5+P6 Track)`, `S5 & S8 (Wide 6ths)`, `S6 & S8 (Lower Dyad Track)`, `S8 & S10 (Low Bass Dyads)`, `S1 & S2 (High Register Dyads)`, `S2 & S3 (C6 P6+P7 Pivot Track)`, `S2 & S4 (Upper 3rds/6ths)`, `S3 & S4 (Adjacent Upper Dyads)` | `S1 & S2`, `S2 & S3`, `S2 & S4`, `S3 & S4`, `S3 & S5`, `S4 & S5`, `S5 & S6`, `S5 & S8`, `S6 & S8`, `S8 & S10` |
| **`🎶 2 & 3-Str Tracks` — 3-String Triads & Box** | `S3·4·5 (Upper Triad)`, `S4·5·6 (Core Pedal Triad)`, `S5·6·8 (Mid-Register Triad)`, `S6·8·10 (Lower Grip Triad)`, `Connected Multi-Pair Pocket (Minimal Bar Movement)` | `S3 · S4 · S5`, `S4 · S5 · S6`, `S5 · S6 · S8`, `S6 · S8 · S10`, `Connected Pocket` |
| **`🎹 4-Str Harmonized` — 4-String Sets** | `✨ Auto Best Drop-2 / Close 4-Note Path`, `Strings 3 · 4 · 5 · 6 (Upper Core 4-Way Close / Drop 2)`, `Strings 4 · 5 · 6 · 7 (Mid-Neck 4-Way Close / Drop 2)`, `Strings 5 · 6 · 7 · 8 (Lower Core 4-Way Close / Drop 2)`, `Strings 3 · 5 · 6 · 8 (E9/C6 Skip-String Drop 2)`, `Strings 4 · 6 · 7 · 9 (Mid-Low Skip-String Drop 2)`, `Strings 5 · 6 · 8 · 10 (Wide Bass Drop 2 / Drop 3)` | `Auto Best`, `S3 · S4 · S5 · S6`, `S4 · S5 · S6 · S7`, `S5 · S6 · S7 · S8`, `S3 · S5 · S6 · S8`, `S4 · S6 · S7 · S9`, `S5 · S6 · S8 · S10` |

## 7. Reference Implementation Code (`5F Pocket` Fingerboard Chunk Table & CSS)

```javascript
// Render a 5-Fret Pocket Card as an Authentic Fixed-Column Chunk of the Main Fingerboard
export function renderFiveFretPocketChunkTable(pk, psg, musicalObject, fbViewMode = 'both') {
  const tbl = document.createElement('table');
  tbl.className = 'pocket-fretboard-chunk w-full border-collapse select-none';
  tbl.style.tableLayout = 'fixed';
  tbl.style.width = '100%';

  // 1. Locked <colgroup> guarantees 100% vertical fret column alignment on all screens
  const colgroup = document.createElement('colgroup');
  const strCol = document.createElement('col');
  strCol.style.width = '40px';
  colgroup.appendChild(strCol);

  pk.validFrets.forEach(() => {
    const fCol = document.createElement('col');
    fCol.style.width = 'calc((100% - 40px) / 5)';
    colgroup.appendChild(fCol);
  });
  tbl.appendChild(colgroup);

  // 2. Fret Header Row with Suit Inlays & Root Fret Highlight
  const thead = tbl.createTHead();
  const hr = thead.insertRow();
  hr.className = 'bg-slate-900 border-b-2 border-slate-700 font-mono text-[10px]';
  hr.innerHTML = `<th class="py-1 px-1 text-left font-bold text-sky-400 border-r border-slate-700">Str</th>`;

  pk.validFrets.forEach((f) => {
    const isRootFret = f === pk.centerFret;
    const suit = SUIT_INLAY_MAP[f]?.symbol || '';
    const th = document.createElement('th');
    th.className = `py-1 px-0.5 text-center font-mono font-bold border-r border-slate-700/80 ${
      isRootFret ? 'bg-amber-500/20 text-amber-300 border-t-2 border-t-amber-400' : 'text-slate-300'
    }`;
    th.textContent = `F${f}${suit}`;
    hr.appendChild(th);
  });

  // 3. Uniform 22px String Rows with Horizontal String Wires & Vertical Fret Wire Borders
  const tbody = tbl.createTBody();
  for (let s = 0; s < psg.notes.length; s++) {
    const tr = tbody.insertRow();
    tr.className = 'h-[22px] border-b border-slate-800/60';

    const sTh = document.createElement('th');
    sTh.className = 'px-1 text-left font-mono text-[10px] font-bold text-slate-300 bg-slate-900/90 border-r border-slate-700';
    sTh.textContent = `S${s + 1}`;
    tr.appendChild(sTh);

    pk.validFrets.forEach((f) => {
      const td = tr.insertCell();
      const isRootFret = f === pk.centerFret;
      const wireBorder = f === 12 ? 'border-r-2 border-r-teal-400/70' : 'border-r border-r-slate-600/45';
      td.className = `pocket-fret-cell relative p-0 text-center align-middle ${wireBorder} ${
        s >= 5 ? 'wound-string-row' : 'plain-string-row'
      } ${isRootFret ? 'bg-amber-500/5' : ''}`;
      td.style.setProperty('--wire-w', `${(1.1 + s * 0.12).toFixed(2)}px`);

      const role = pk.matrix[f]?.[s];
      if (role) {
        const cellD = psg.getNoteAt(s, f);
        const nName = cellD?.note ? cellD.note.getName() : '';
        const text = fbViewMode === 'note' ? nName : fbViewMode === 'interval' ? role : `${nName}·${role}`;
        const pill = document.createElement('span');
        pill.className = `note-pill relative z-10 inline-block px-1 py-0.5 rounded font-mono font-bold text-[9.5px] leading-none whitespace-nowrap shadow ${role}`;
        pill.textContent = text;
        td.appendChild(pill);
      }
    });
  }
  return tbl;
}
```