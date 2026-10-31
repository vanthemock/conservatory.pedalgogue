# Pedalgogue Scale Explorer ("Scales") Mode — Full-Scale UI/UX, Functional & Pedagogical Overhaul Directive

**Target Application:** [Pedalgogue Live Suite (`Scales` Mode)](https://pedalgogue.mickholdsworth.com/)  
**Reference Artifacts:** [Pedalgogue UI & Copy Audit](https://docs.google.com/document/d/118k-u7pHEUrvttJ4_NgBQvw2CL8bueH-CKUJfpqi-p0/edit?usp=drivesdk&ouid=110147681088193683983) · [Pedalgogue Core Source](https://drive.google.com/file/d/1yLLhGEpO4D4uWo6AUqix3gDV6J-PGfzn/view?usp=drivesdk)  
**Objective:** Exhaustive architectural, functional, pedagogical, and UI/UX overhaul directive for **Scale Explorer (`Scales`)** mode on [Pedalgogue](https://pedalgogue.mickholdsworth.com/) across `C6`, `E9`, and `U12` necks—fixing top-bar redundancies, adding 1-tap Quick Scale Family pills, introducing progressive-disclosure filtering and per-card audio/stamping to `5-Fret Pockets`, upgrading `2-Str Pairs` and `4-Str 6th-Dim` harmonization engines, replacing the duplicate `Full Neck` workbench with a true **Full-Neck Degree Spotlight & Diagonal Connector Workbench**, and enforcing single-column vertical fingerboard slice fidelity across all viewports.

## 1. Executive Diagnostic: Live Audit of `Scales` Mode on `pedalgogue.mickholdsworth.com`

An end-to-end live inspection of **Scales** mode across all 4 topology sub-views (`5F Pockets`, `2-Str Pairs`, `4-Str 6th-Dim`, and `Full Neck`), all 3 necks (`C6`, `E9`, `U12`), and Desktop (`1440px`) vs. Mobile (`375×812px`) viewports uncovered **8 high-impact UX, functional, and layout bottlenecks**:

| Diagnostic Area | Verbatim Live State on `pedalgogue.mickholdsworth.com` | Root-Cause UX, Functional or Pedagogical Defect | Priority |
| :--- | :--- | :--- | :--- |
| **1. Duplicate Accidental Toggles & Root-Prefixed Dropdown Options** | Renders `0#/#` on the left of the Root strip AND `#/b` on the right (`0#/# C Db D ... B #/b`), while prefixing every `<option>` in the 26-scale dropdown with the active root (`C Major (Ionian)`, `C Mixolydian`, `C Dorian`...). | Flanking the root strip with two accidental toggles wastes horizontal space, and prefixing `"C "` onto all 26 scale names in the dropdown adds visual noise and widens the selector. | **HIGH** |
| **2. No Quick Scale Pills (Unlike `Chords` Mode)** | Forces users to open a 26-item `<select>` dropdown for every scale change, even when switching between everyday staples (`Major`, `Mixolydian`, `Major Pentatonic`, `Minor Pentatonic / Blues`, `Dorian`, `6th-Dim`). | Creates unnecessary interaction friction compared to `Chord Explorer`'s 1-tap Quick Quality pills. | **HIGH** |
| **3. `Full Neck` Sub-View Duplicates `5-Fret Pockets` Workbench** | Clicking `Full Neck` shows the full neck at the top, but the workbench section below `Roles & Tuning` falls back to rendering the exact same `24 Pockets` card grid as `5F Pockets`. | Leaves `Full Neck` with zero dedicated workbench value—missing degree/skeleton spotlight filters (`1–3–5`, `Pentatonic`, `Guide Tones`), nut-to-octave diagonal runs, and diatonic chord family mapping. | **CRITICAL** |
| **4. Zero Filtering or Per-Card Actions in `5F Pockets` (`24 Pockets`)** | Dumps all `24 Pockets` into an unfiltered grid where individual pocket cards lack audio playback (`🔊`), `+ Tab`, or `+ Chart` buttons, and mini-grid cells only show interval roles (`R`, `M2`, `M3`) even when the Fretboard Cabinet is set to `NOTES` or `BOTH`. | Users cannot filter pockets by `Open Only`, `Active Pedals`, or `Neck Zone`, cannot audition or stamp a pocket directly from its card header, and cannot see note names inside pocket mini-grids. | **CRITICAL** |
| **5. Misleading `2-Str Pairs` Label & Static Pathway Steps** | The tab is labeled `2-Str Pairs`, yet its String-Group dropdown also houses **3-String Triads** (`Strings 3, 4 & 5 Upper Triad`, `Strings 4, 5 & 6 Core Pedal Triad`). Furthermore, horizontal pathway steps cannot be toggled between slide vs. same-fret pedal pivot alternatives in place. | Hides the existence of 3-string triad scale tracks behind a `"2-Str"` label and misses 1-click inline swapping between slide and stationary-pivot options. | **HIGH** |
| **6. `4-Str 6th-Dim` Ignores Active 7-Note Minor/Modal Scales** | Clicking `4-Str 6th-Dim` always loads `C Major 6th Diminished (I6 + vii°7)`—even when the user selected a minor scale (`C Dorian`, `C Aeolian`) or dominant scale (`C Mixolydian`), and offers no toggle to view 4-note **Diatonic 7th (`Imaj7..viiø7`)** harmonization. | Overrides the user's selected minor/dominant tonality instead of adapting (`Major 6th-Dim`, `Minor 6th-Dim`, `Dominant 7th-Dim`, or `7-Note Diatonic 7ths`). | **HIGH** |
| **7. Fretboard Spotlight Disconnect on Pocket Selection** | Clicking a `5-Fret Pocket` card (`Frets 5–9 · Root @ F7`) jumps the bar to `F7` and engages pedals, but leaves all 12/24 frets on the main Fretboard Cabinet at full opacity. | Fails to visually frame the 5-fret pocket (`Frets 5–9`) on the main neck by dimming out-of-pocket frets (`0–4` and `10–24`) to `20%` opacity. | **MEDIUM** |
| **8. Mobile (`375px`) Pathway Scrolling & Header Height** | Root buttons, scale dropdown, and topology buttons stack into 4–5 rows above the neck, and horizontal 7/8-step pathway tables in `2-Str` / `4-Str` scroll their `S1–S10` string labels off the left edge of the screen. | Scrolling to Degree `V` or `vi` in a harmonized pathway on a phone hides which string row (`S1–S10`) each fret number belongs to. | **HIGH** |

## 2. Stage 1 Overhaul: Unified Scale & Topology Control Bar

Reorganize the top Scale Explorer bar so it mirrors the clean, wrap-safe hierarchy of `Chord Explorer` with **zero duplicate toggles and zero horizontal scrollbars**:

```
+-----------------------------------------------------------------------------------+
| STAGE 1: UNIFIED SCALE & TOPOLOGY BAR (Wrap-Safe, Zero Duplicate Toggles)         |
|  • Row A (Root & Quick Scales):                                                   |
|    [Root: C Db D Eb E F F# G Ab A Bb B] [♯/♭]  ||  [Maj] [Mix 7] [Maj Pent]       |
|    [Min Pent/Blues] [Dorian] [BH 6th-Dim] [+ All Scales (26) ▾]   [🔊 Play Scale] |
|  • Row B (Topology Views & Contextual Filters):                                   |
|    [📦 5F Pockets] [🎶 2 & 3-Str Tracks] [🎹 4-Str Harmonized] [🗺 Full-Neck Map] |
|    ||  (Contextual: [🎛 Pocket Filters ▾] OR [Strings: S3 & S5 ▾] OR [Degrees ▾]) |
+-----------------------------------------------------------------------------------+
```

### 2.1 Specific Top-Bar Cleanups & Upgrades

1. **Remove the Duplicate Left `0#/#` Button & Strip Root Prefixes from Dropdown Options:**
   - Delete the redundant left `0#/#` button before `C` in the Root strip; keep only the single `[ ♯ / ♭ ]` toggle at the right end of the 12 chromatic root pills (`C..B`).
   - Strip the redundant active-root prefix (`"C "`) from all 26 `<option>` labels inside `#selectScaleType` (displaying `Major (Ionian)`, `Mixolydian (Dominant 7)`, `Barry Harris Major 6th Diminished (I6 + vii°7)`, etc.) and display the active scale's interval formula (`1 – 2 – 3 – 4 – 5 – 6 – 7`) in a hover/long-press tooltip.
2. **Add 6 One-Tap `Quick Scale` Pills Beside `+ All Scales (26) ▾`:**
   - Mount 6 high-use pedal steel scale pills for instant 1-tap switching:
     **`[ Major | Mixolydian | Maj Pent | Min Pent | Blues | BH 6th-Dim ]`** + **`[ + All Scales (26) ▾ ]`**.
   - When an extended/modal scale (e.g., `Lydian Dominant` or `Harmonic Minor`) is selected from `+ All Scales (26) ▾`, highlight the dropdown pill with that scale's name (`Lydian Dom ▾`).
3. **Rename the 4 Topology Tabs to Accurately Reflect Their Scope:**
   - `5F Pockets` $\rightarrow$ **`[ 📦 5F Pockets ]`**
   - `2-Str Pairs` $\rightarrow$ **`[ 🎶 2 & 3-Str Tracks ]`** *(accurately signaling that both 2-string dyads and 3-string triad tracks live here!)*
   - `4-Str 6th-Dim` $\rightarrow$ **`[ 🎹 4-Str Harmonized ]`** *(supporting both 8-note Barry Harris `6th-Dim` and 7-note `Diatonic 7th` 4-voice harmonizations)*
   - `Full Neck` $\rightarrow$ **`[ 🗺 Full-Neck Map ]`**

## 3. Sub-View Overhauls: Enhancing All 4 Scale Topologies

### 3.1 Sub-View 1: `📦 5F Pockets` — Progressive-Disclosure Filtering, Note/Role Sync & Per-Card Actions

1. **Collapsible Pocket Filter Bar (`[ 🎛 Filter Pockets (24) ▾ ]`):**
   - Add a wrap-safe filter strip directly in the `5F Pockets` header so users don't have to hunt through 24 unsorted cards:
     - **`Mechanics:`** `[ All | Open Only | Single Pull | Active Pedals ]`
     - **`Neck Zone:`** `[ All | Low (0–5) | Mid (4–10) | Octave+ (9–16) ]`
     - **`Sort By:`** `[ Ergonomic Score | Lowest Fret | Minimal Pulls ]`
2. **Sync Pocket Mini-Grids with `BOTH | NOTES | ROLES` & Enlarge Readability:**
   - Inside each 5-Fret Pocket card's `10-String × 5-Fret` mini-grid, respect the Fretboard Cabinet's active display mode (`BOTH`: `E·M3`, `NOTES`: `E`, `ROLES`: `M3`) rather than hardcoding interval roles only.
   - Maintain **all 10 (or 12) strings (`S1` to `S10`/`S12`) in a single vertical column**, using proportional row height (`18px` for strings containing scale tones in that pocket; `8px` muted wire line for strings with zero scale tones in that pocket) so the pocket's vertical fingerboard geometry is crystal clear.
3. **Add Direct `🔊 Play` & `+ Send Run` Actions to Every Pocket Card:**
   - In the top-right header of every 5-Fret Pocket card, mount:
     - **`[ 🔊 ]`** — Auditions the ascending (or ascending + descending) scale degrees within that specific 5-fret pocket and triggers the **5-Fret Box Spotlight** on the main Fretboard Cabinet (dimming frets outside `[startFret..endFret]` to `20%` opacity, with a `[ ✕ Show All Frets ]` reset pill on the neck).
     - **`[ + Tab ]`** — Stamps that pocket's ascending 1-octave/pocket scale run directly into **Tab Writer** (firing an actionable toast: `✓ Stamped F5–F9 Scale Pocket to Tab Writer [ Open Tab ➔ ]`).

### 3.2 Sub-View 2: `🎶 2 & 3-Str Tracks` (`Harmonized Pairs & Triads`) — Interactive Pathway Columns & Inline Pivot Toggles

1. **Categorized String-Group Selector (`2-String Dyads` vs. `3-String Triads` + `Connected Pocket`):**
   - Clearly label the selector **`Track Voicing:`** with three `<optgroup>` sections:
     - *2-String Dyads (3rds & 6ths):* `S3 & S5 (Classic E9 3rds/6ths)`, `S4 & S5 (A+B Track)`, `S5 & S6 (B+C / P5+P6 Track)`, `S5 & S8 (Wide 6ths)`, `S6 & S8`, `S8 & S10`, `S1 & S2`, `S2 & S4`, `S3 & S4`.
     - *3-String Triads:* `S3·4·5 (Upper Triad)`, `S4·5·6 (Core Pedal Triad)`, `S5·6·8 (Mid-Register Triad)`, `S6·8·10 (Lower Grip Triad)`.
     - *Connected Box:* `Connected Multi-Pair Pocket (Minimal Bar Movement)`.
2. **Interactive Beat Columns & Inline Stationary-Pivot Swapper in Horizontal Pathways:**
   - In the horizontal 10-string tablature pathway (`I`, `ii`, `iii`, `IV`, `V`, `vi`, `vii°`):
     - Clicking any degree column (`e.g. IV`) plays that dyad/triad, spotlights those strings/fret/pedals on the main Fretboard Cabinet, and highlights the corresponding **Degree Breakdown Card** below.
     - Whenever a scale degree has a **Same-Fret Stationary Pivot** alternative (`altPivotText`), mount a 1-tap toggle badge **`[ ⇄ Pivot F3(A+B) ]`** right in the column header so the user can toggle that step between **Slide Position** and **Stationary Pedal Pivot** directly inside the tablature pathway!
     - Add **`[ + Stamp Run to Chart ]`** alongside `[ 🔊 Play Run ]` and `[ + Stamp Run to Tab ]`.

### 3.3 Sub-View 3: `🎹 4-Str Harmonized` — Dual-Engine Harmonizer (`Barry Harris 6th-Dim` + `Diatonic 7th Chords`)

Currently, clicking `4-Str 6th-Dim` forcibly overrides any active 7-note scale with `C Major 6th Diminished`. Upgrade it into a true **Context-Aware 4-Voice Chord-Scale Harmonizer**:

1. **Smart Tonality Adaptation + 2-Way System Toggle:**
   - Add a 2-way **Harmonization Engine Switch** in the sub-view header:
     **`Engine: [ 🎩 Barry Harris 6th-Dim (8-Step: 6th ↔ vii°7) | 🎼 Diatonic 7th Chords (7-Step: Imaj7..viiø7) ]`**
   - **When `🎩 Barry Harris 6th-Dim (8-Step)` is active:** Automatically match the Barry Harris family to the active scale's quality (instead of always forcing Major!):
     - *Major modes (`Ionian`, `Lydian`, `Maj Pent`, `BH Maj 6th-Dim`):* Harmonizes **`Major 6th Diminished`** (`I6 ↔ vii°7` = `C6, D°7, C6/E, F°7, C6/G, Ab°7, C6/A, B°7`).
     - *Minor modes (`Dorian`, `Aeolian`, `Melodic/Harmonic Minor`, `Min Pent`, `BH Min 6th-Dim`):* Harmonizes **`Minor 6th Diminished`** (`Im6 ↔ vii°7` = `Cm6, D°7, Cm6/Eb, F°7, Cm6/G, Ab°7, Cm6/A, B°7`).
     - *Dominant modes (`Mixolydian`, `Bebop Dom`, `Lydian Dom`, `Blues`):* Harmonizes **`Dominant 7th Diminished`** (`I7 ↔ vii°7`).
   - **When `🎼 Diatonic 7th Chords (7-Step)` is active:** Harmonizes the 7 degrees of the currently selected 7-note scale (`I`, `ii`, `iii`, `IV`, `V`, `vi`, `vii`) as 4-note `Drop 2` / `4-Way Close` 7th chords along the selected 4-string group!
2. **Single-Column Vertical Fingerboard Slice on All Degree Cards:**
   - Render all 7 or 8 Degree Voicing Cards with an unbroken single-column `S1..S10/12` vertical slice (played strings at `22px` height; unplayed strings compressed to `9px` horizontal wire tracks) and add `+ Chart` alongside `+ Send to Tab Writer` and `+ Send to Progression Lab`.

### 3.4 Sub-View 4: `🗺 Full-Neck Map` — Dedicated Full-Neck Degree Spotlight, Diagonal Runs & Modal Chords

Replace the current fallback (which mistakenly duplicates the `24 Pockets` list) with a purpose-built **Full-Neck Mastery Workbench** directly beneath the Fretboard Cabinet:

1. **Module A — Interactive Scale-Degree & Skeleton Spotlight Filter (`Filter Active Neck Pills`):**
   - A 1-line interactive toggle bar that filters which scale degrees stay illuminated on the 24-fret Fretboard Cabinet above (dimming unselected degrees to `15%` opacity):
     - **Quick Skeleton Presets:** **`[ All Scale Notes ]`** · **`[ Triad Skeleton (1–3–5) ]`** · **`[ 7th Arpeggio (1–3–5–7) ]`** · **`[ Pentatonic Core (1–2–3–5–6) ]`** · **`[ Guide Tones (3 & 7) ]`** · **`[ Color Tones (2/9, 4/11, 6/13) ]`**
     - **Individual Degree Toggles:** `[ 1 (R) ]` `[ 2 ]` `[ 3 ]` `[ 4 ]` `[ 5 ]` `[ 6 ]` `[ 7 ]` (plus `[ ♭6° ]` in 8-note scales).
   - *Pedagogical Payoff:* A player viewing `Full Neck` can toggle `[ Triad Skeleton (1–3–5) ]` vs. `[ Pentatonic Core ]` vs. `[ All Scale Notes ]` to see how every scale pocket on the neck is built around the underlying triad grips!
2. **Module B — Nut-to-Octave Diagonal Express Pathways (`Fret 0 → Fret 15`):**
   - Generate and display 3 playable **2-Octave Diagonal Scale Pathways** across the full neck (`Open Diagonal Run`, `Pedal-Assisted Express Run`, and `Single-String / Sister-String Linear Slide Run`) as horizontal 10-string tablature strips with `[ 🔊 Play Diagonal Run ]` and `[ + Send to Tab ]`.
3. **Module C — Diatonic Chord Family & Parent Scale Reference Strip:**
   - Display a 1-row grid of the **7 (or 8) Diatonic Chords** native to the active scale (`I`, `ii`, `iii`, `IV`, `V`, `vi`, `vii`), where clicking any chord card plays that diatonic chord, spotlights its chord tones inside the full-neck scale map, or offers a 1-click `[ Open in Chord Explorer ➔ ]` jump!

## 4. Mobile Modalities (`375px–767px`) for `Scales` Mode

1. **Compact 3-Row Wrap-Safe Mobile Header (`Zero Horizontal Overflow`):**
   - **Row 1:** `6 × 2` Root Note Grid (`C..B`) + single `[ ♯/♭ ]` toggle.
   - **Row 2:** `[ Scale Dropdown (flex-1) ]` + `[ 🔊 Play ]` + `[ 🎛 Filters ▾ ]`.
   - **Row 3 (`2 × 2` CSS Grid):** `[ 📦 5F Pockets ]` `[ 🎶 2–3 Str Tracks ]` `[ 🎹 4-Str Chords ]` `[ 🗺 Full Neck ]`.
2. **Sticky Left String Column (`S1–S10`) on Horizontal Pathway Tables:**
   - In `2 & 3-Str Tracks`, `4-Str Harmonized`, and `Full-Neck Diagonal Runs`, apply `position: sticky; left: 0; z-index: 20; background: var(--pg-bg-card); width: 48px;` to the left `Str` column of every horizontal tablature pathway table so scrolling horizontally through scale degrees on a `375px` phone never scrolls the string labels (`S1–S10`) off screen.
3. **Single-Column Card Stack with True Fingerboard Slice Proportions:**
   - On `< 640px` screens, stack all `5-Fret Pocket` cards and `Degree Voicing` cards in a single vertical column, preserving all 10/12 strings (`S1` through `S10`/`S12`) with proportional row scaling (`22px` played rows, `9px` unplayed wire rows).

## 5. Reference Implementation Snippet (Full-Neck Degree Spotlight & Tonality-Aware 6th-Dim Resolver)

```javascript
// 1. RESOLVE BARRY HARRIS 6TH-DIM VARIANT FROM ANY ACTIVE SCALE TONALITY
export function resolveBarryHarrisScaleVariant(activeScaleKey) {
  const minorKeys = new Set([
    'bhMinor6Dim', 'dorian', 'aeolian', 'melodicMinor', 'harmonicMinor',
    'minorPentatonic', 'dorianB2', 'locrian', 'locrianS2'
  ]);
  const dominantKeys = new Set([
    'mixolydian', 'bebopDominant', 'lydianDominant', 'blues', 'countryBlues',
    'phrygianDominant', 'mixolydianB6', 'altered', 'halfWholeDim'
  ]);
  if (minorKeys.has(activeScaleKey)) return 'bhMinor6Dim';
  if (dominantKeys.has(activeScaleKey)) return 'bhMajor6Dim'; // or bhDom7Dim (1-2-3-4-5-b6-b7-7)
  return 'bhMajor6Dim';
}

// 2. FULL-NECK DEGREE & SKELETON SPOTLIGHT FILTER
export const FULL_NECK_SKELETON_PRESETS = {
  all:        { label: 'All Scale Notes',      match: (role) => Boolean(role) },
  triad:      { label: 'Triad Core (1-3-5)',   match: (role) => ['R', 'M3', 'm3', 'P5', 'b5', '#5'].includes(role) },
  seventh:    { label: '7th Arpeggio (1-3-5-7)', match: (role) => ['R', 'M3', 'm3', 'P5', 'b5', 'M7', 'm7', 'M6', 'dim7'].includes(role) },
  pentatonic: { label: 'Pentatonic (1-2-3-5-6)', match: (role) => ['R', 'M2', 'M3', 'm3', 'P4', 'P5', 'M6', 'm7'].includes(role) },
  guideTones: { label: 'Guide Tones (3 & 7/6)', match: (role) => ['M3', 'm3', 'M7', 'm7', 'M6', 'dim7'].includes(role) }
};
```