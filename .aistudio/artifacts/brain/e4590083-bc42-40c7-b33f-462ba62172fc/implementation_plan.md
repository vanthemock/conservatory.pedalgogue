# Single-Page Dynamic Chart Printing, Progression Lab Audio Fix & Universal Vertical Fretboard Slices

Deliver a comprehensive upgrade across **Chart Writer**, **Progression Lab**, **Chords & Scales**, and **Grip Lab**:
1. Suppress the top neck diagram when printing charts and dynamically scale any song (in 1-column or 2-column layout) onto a single printed page.
2. Fix real-time audio synthesis and neck synchronization when pressing **Play Progression** in **Progression Lab**.
3. Replace all compact grip cards in **Progression Lab**'s Optimal Voice-Leading Path—and across **Chords**, **Scales**, and **Grip Lab**—with full vertical 10/12-string fretboard slice cards (`VerticalGripSlice`) that physically represent the instrument.

## User Review & Critical Decisions

> [!IMPORTANT]
> This revised plan preserves all previously approved Chart Writer print features and expands the scope to address Progression Lab audio playback and universal vertical fretboard slice visualization.

- **Confirmed Decision 1 — Neck Diagram & Workspace Chrome Exclusion in Print**: The interactive Pedal Steel Fretboard cabinet, hardware console bays, and workspace banners are completely excluded from print output so only the Nashville Number System lead sheet prints.
- **Confirmed Decision 2 — Dynamic Proportional Fit-to-Page with Manual Fine-Tune Slider & Two-Column Mode**: Chart Writer automatically computes the proportional scale factor to fit any length song onto a single US Letter sheet, includes a manual fine-tune slider (`35%` to `115%`), and offers a `1 Column | 2 Columns` split layout (earlier song rows top-to-bottom on the left, latter song rows top-to-bottom on the right). All stamped vertical grips and inline tab frames print and scale proportionally.
- **Confirmed Decision 3 — Real-Time Progression Lab Audio & Neck Synchronization**: Pressing **Play Progression** initializes the Web Audio synthesizer (`soundEngine.ensureRunning()`), immediately strums Step 1 and subsequent steps on beat intervals using each step's active `GripCandidate` (respecting user voicing overrides), and synchronizes the main fretboard bar position and pedal/lever actuation in real time.
- **Confirmed Decision 4 — Universal Full Vertical Fretboard Slices (Retiring Compact Cards)**:
  - **Progression Lab**: Every step in the *Optimal Voice-Leading Path* renders as a full vertical fretboard slice card (`VerticalGripSlice`) paired with its voice-leading transition telemetry (`Common Tones`, `Pedal Pivot`, `Fret Delta`), voicing candidate selector, and `+ Tab` / `+ Chart` actions.
  - **Chords & Reverse Lookup**: The `Compact` density mode and toggle are removed so Chords Explorer and Reverse Fret Scan always display full vertical fretboard slice cards.
  - **Scales & Grip Lab**: Scale Degree Breakdown cards and Grip Lab chord match cards are upgraded to render full vertical fretboard slices (`VerticalGripSlice`) instead of condensed horizontal pill lists.

---

## 1. Overview & Core Concept

- **What It Does**:
  - **Single-Sheet Chart Printing**: Guarantees any Nashville Number chart prints on one page without the top interactive neck cabinet, supporting both 1-column and chronological 2-column layouts.
  - **Audible, Playable Progression Lab**: Turns Progression Lab into a live audio-visual sequencer where pressing **Play Progression** strums each voice-led pedal steel grip through the audio engine while animating the neck and highlighting the active vertical grip slice.
  - **Physical Vertical Slice Consistency**: Standardizes every chord/grip readout across the workstation on the full vertical 10/12-string fretboard slice (`Str | F{f} | Pull` with string gauges, wound/plain styling, harmonic interval badges, and bass anchor rings).
- **Target Audience / Persona**: Pedal steel guitarists and session arrangers who think vertically across the 10- or 12-string neck and need immediate physical grip clarity on screen and single-page lead sheets on the stand.
- **Key Value**: Eliminates abstract compact text summaries in favor of intuitive physical neck slices, restores reliable progression playback, and guarantees zero-page-turn printed charts.

---

## 2. User Experience & Visual Design

- **Key User Flows**:
  1. **Progression Lab Audio & Vertical Slice Path**:
     - Clicking **Play Progression** immediately strums the first chord slot's selected vertical grip and steps through the progression at the selected BPM (with optional loop), updating both the audio synth and the top fretboard's bar/pedal state.
     - Each step in the **Optimal Voice-Leading Path** is presented as a full vertical fretboard slice card showing all 10/12 strings from String 1 (top) to String 10/12 (bottom), the engaged pedals/levers, a dropdown to audition alternative voicings for that slot, and one-click `+ Tab` and `+ Chart` stamp buttons.
  2. **Universal Vertical Grip Cards in Chords, Scales & Grip Lab**:
     - In **Chords Mode** (and Reverse Fret Lookup), all voicings render directly as full vertical fretboard slice cards without a redundant Compact toggle.
     - In **Grip Lab**, the active custom string grab and each Direct / Rootless Chord Match card display a full vertical fretboard slice showing how the selected notes sit across the physical string set.
     - In **Scales Mode** (Harmonized Scale Degree Breakdown), each scale degree card renders its primary dyad/triad position as a vertical fretboard slice.
  3. **Chart Writer Single-Page Print & Two-Column Split**:
     - Toggling **1 Col / 2 Col** splits the song chronologically into left (earlier rows, top-to-bottom) and right (latter rows, top-to-bottom) columns.
     - **Auto-Fit 1 Page** and the **Print Scale** slider (`35%`–`115%`) dynamically scale the chart—including stamped vertical grips and tab frames—to fit onto a single printed page with the top neck diagram hidden.

- **Visual Identity & Theme**:
  - *Aesthetic Direction*: Hardware-authentic studio console on screen (`#0F172A` / `--pg-bg-deep`) with physical vertical string-and-fret slices, paired with high-contrast black-on-white Nashville Studio Lead Sheet styling (`#000000` on `#FFFFFF`) in Paper Preview and Print.
  - *Typography & Hierarchy*: All string indices (`S1`–`S12`), fret numbers (`F0`–`F24`), semitone pulls (`A+1`, `E-½`), and print scale percentages enforce `font-mono tabular-nums` alignment.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1: Unified `VerticalGripSlice` Component Across All Modes**
  - *Chosen Approach*: Use the full vertical 10/12-string slice architecture across Progression Lab steps, Chords Explorer, Reverse Chord Lookup, Scale Degree Breakdowns, Grip Lab matches, MIDI Converter results, and Chart Writer measure stamps, removing the legacy `compact` card branch.
  - *Why*: A pedal steel bar sits vertically across the strings; horizontal pill lists force the player to mentally rotate and map string numbers, whereas a vertical slice showing all strings in physical order (`S1` at top to `S10/S12` at bottom) provides instant muscle-memory recognition.

- **Decision 2: Path-Aware Progression Playback Engine**
  - *Chosen Approach*: Drive progression playback directly from the solved `computedPath` (including any per-step voicing overrides selected in Progression Lab) and invoke `soundEngine.ensureRunning()` followed by `soundEngine.strumGrip()` and neck state updates on every step transition, starting immediately on Beat 1 when **Play Progression** is clicked.
  - *Why*: Previously, the playback effect in the parent container only incremented a step index counter without triggering `soundEngine.strumGrip()` or syncing with `SequencerView`'s solved `GripCandidate` path.

- **Decision 3: Explicit Chronological Two-Column Partition + Layout-Level Print Scaling**
  - *Chosen Approach*: Partition `doc.rows` chronologically into balanced left (`1..K`) and right (`K+1..N`) columns and apply a measured `--nns-print-scale` zoom factor while hiding `.neck-cabinet-frame` and non-chart chrome in `@media print`.
  - *Why*: Ensures predictable top-to-bottom reading order in both columns and prevents browser print engines from emitting extra pages.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

- **Architecture & Component Diagram**:

```
┌────────────────────────────────────────────────────────────────────────────┐
│                        Application State & Audio Engine                    │
│  • soundEngine.ensureRunning() + soundEngine.strumGrip(notesData, strings) │
│  • Synchronizes Progression Lab Playback -> Fretboard Bar & Pedals + Audio │
└───────────────────┬────────────────────────────────────┬───────────────────┘
                    │                                    │
                    ▼                                    ▼
┌───────────────────────────────────────┐  ┌─────────────────────────────────┐
│   Universal VerticalGripSlice Engine  │  │  Chart Writer Print Controller  │
│  • Progression Lab Voice-Leading Path │  │  • Hides .neck-cabinet-frame    │
│  • Chords & Reverse Lookup Cards      │  │  • 1-Col / 2-Col Split Engine   │
│  • Grip Lab & Scale Degree Cards      │  │  • Auto-Fit 1 Page + Scale %    │
│  • MIDI Converter & Chart Stamps      │  │  • Scales Grips & Tabs in Print │
└───────────────────────────────────────┘  └─────────────────────────────────┘
```

- **Data Model & State**:
  - **Progression Playback Synchronization**: Lift or pass a callback/effect so when `progPlaying` is active, each step transition resolves the active `ProgressionPathStep` candidate (`chosen`), calls `soundEngine.strumGrip(chosen.notesData, chosen.strings)`, and updates `highlightedFret`, `psg.applyActuatedState(...)`, and `activeGripOverride`.
  - **Chart Print & Layout State**: Extend `NnsChartDocument` with `columnLayout?: 1 | 2`, `autoFitOnePage?: boolean`, and `manualPrintScale?: number`, combined with a `ResizeObserver` measuring the natural height of `.nns-chart-canvas`.
  - **Vertical Slice Standardization**: Remove `cardDensity = 'compact'` state and `DensityToggle` from `ChordsAndScalesView`, replace the compact step card markup in `SequencerView` with `VerticalGripSlice`, and embed `VerticalGripSlice` in `GripLabView` and Harmonized Scale Degree cards.
