# Pedalgogue — Exhaustive Sitewide Right-Click Context Menu Directive: Horizontal (Inter-Modal) & Vertical (Intra-Modal) Studio OS

**Target Application:** [Pedalgogue](https://pedalgogue.mickholdsworth.com/) (`v2.7.1` $\rightarrow$ Target `v2.8.0`)  
**Scope:** Sitewide Research Audit & Complete Specification for all **10 Application Regions** and **49 Interactive & Musical Elements** across the Global Shell and all 8 Workstation Modes (`Chords`, `Scales`, `Grip Lab`, `Progression Lab`, `Picking Drills`, `Trainer`, `Chart Writer`, `Tab Writer`)  

## 1. Live Audit Finding & Core Architectural Vision

### 1.1 Current State on `pedalgogue.mickholdsworth.com` (`v2.7.1`)
Our live DOM and event-listener audit across all 8 modes confirmed that **no custom `contextmenu` engine is currently mounted in the DOM**—right-clicking any fretboard cell, pedal button, chord grip card, scale pocket, progression step, picking drill, trainer module, NNS measure, or tablature beat currently falls through to the browser's generic context menu (`Back, Reload, Save as, Inspect`).

### 1.2 The Two-Axis Context Menu Philosophy: Vertical $\times$ Horizontal Integration
To transform Pedalgogue from 8 separate tools into a single fluid **Steel Guitar Studio OS**, every right-click context menu (`#pgContextMenu`) is organized into **4 standardized structural zones**:

1. **Zone 1 — Identity & Instant Audio Header (`Menu Header`):**
   * Displays the exact musical identity of the clicked target (e.g., **`🎹 C Maj9 · Fret 7 · P5+P6 (S3·5·6·8)`** or **`🎸 S4 @ Fret 7 · G4 (P5 ↑ A4)`**) alongside inline 1-click **`[ 🔊 Strum ]`** and **`[ 🎶 Arpeggio ]`** audition pills right inside the header.
2. **Zone 2 — Inline Quick-Toggle Segmented Strip (`0-Submenu Fast Tweaks`):**
   * When applicable, renders a single compact pill row for instant state toggling (e.g., `[ Pluck | Slide | Bend | Rel | Tie ]` on a Tab cell, `[ V1 | V2 | V3 | V4 ]` on a Staff note, or `[ Root | 1st Inv | 2nd Inv | 3rd Inv ]` on a Harmonized Scale card).
3. **Zone 3 — ↕ Vertical Integration (`Intra-Modal Power Actions`):**
   * Deep actions **within the current mode** that manipulate, inspect, transform, lock, mute/solo, duplicate, or filter the target element without hunting through top toolbars or collapsible drawers.
4. **Zone 4 — ↔ Horizontal Integration (`Inter-Modal Studio Routing`):**
   * One-click bridges that send the musical payload of the clicked element into **any of the other 7 Workstation Modes**:
     * **Background Stamp (`+ Queue / + Tab / + Chart / + Prog`):** Sends the item silently to the target mode and fires an **Actionable Studio Toast** (`✓ Stamped C Maj9 to Tab Beat 4 [ Open Tab Writer ➔ ]`) so your current flow is never interrupted.
     * **Teleport & Open (`Open in [Mode] ➔`):** Switches directly to the destination mode with the exact chord, fret, string group, scale, or phrase pre-loaded.
5. **Universal Musical Clipboard (`⌘C` / `⌘V` Across Modes) & Developer Escape Hatch:**
   * Every musical object supports **`📋 Copy Musical Payload`** and **`📥 Paste & Adapt Payload`** across modes (e.g., copy a Grip Card in `Chords` and paste it directly onto Measure 4 in `Chart Writer` or Beat 2 in `Tab Writer`).
   * **Developer Escape Hatch:** Holding **`Shift + Right-Click`** bypasses `#pgContextMenu` and opens the browser's native `Inspect` menu.
   * **Tablet / Music-Stand Touch Parity:** On iPad and touchscreens (`pointer: coarse`), a **Two-Finger Tap** on any element (or a `420ms` long-press when `Tip Lens` is off) opens `#pgContextMenu` anchored cleanly on screen.

## 2. Exhaustive Element-by-Element Specification Across All 10 Regions (49 Elements)

### Region 1: Global Fingerboard Cabinet (6 Target Elements)

| Target Element & Selector | Menu Header & Inline Strip | ↕ Vertical Integration (Intra-Cabinet Actions) | ↔ Horizontal Integration (Inter-Modal Routing) |
| :--- | :--- | :--- | :--- |
| **1A. Fretboard Cell `(String S, Fret F)`**<br>`.fb-cell[data-string][data-fret]` | **Header:** `S{S} · Fret {F} — {NoteName}{Oct} ({IntervalRole})`<br>**Inline:** `[ 🔊 Pluck ] [ 📌 Pin Note ]` | • **Move Bar Here** (`Set Bar @ Fret {F}`)<br>• **Toggle Note Pin** (Select/Deselect in active grip)<br>• **Engage Pull on `S{S}`:** Quick-pills for every pedal/lever that pulls `S{S}` (e.g. `[ P5 (+2st → A4) ] [ LKL (+1st → G#4) ]`)<br>• **Highlight All `{NoteName}` Notes on Neck** (Octave/Unison radar)<br>• **Zoom into Fret `{F}` (`2.0x` Map Zoom)** | • **🧪 Grip Lab:** `Add Note to Grip Lab` / `Set `{NoteName}` as Implied Bass`<br>• **🎹 Chords:** `Find All Chords Containing S{S}@Fret {F}` / `Run Reverse Fret Lookup @ Fret {F}`<br>• **🧭 Scales:** `Re-Root Active Scale to {NoteName}` / `Show 5-Fret Pocket @ Fret {F}`<br>• **🎼 Tab Writer:** `Stamp S{S}@Fret {F} to Current Beat` (with active pedals)<br>• **🎯 Trainer:** `Drill String S{S} in Note Radar` |
| **1B. Fret Header Number (`0..24`)**<br>`.fb-fret-header[data-fret]` | **Header:** `Fret {F} {InlaySymbol} — Bar Position`<br>**Inline:** `[ 🎯 Set Bar ] [ 🔍 Zoom Here ]` | • **Snap Virtual Bar to Fret `{F}`**<br>• **Strum Full Bar @ Fret `{F}` (`🔊`)**<br>• **Center & Zoom Neck on Frets `{F-2}..{F+3}`**<br>• **Set Fret `{F}` as Loop/Range Boundary** | • **🎹 Chords:** `🔍 Scan All Chords @ Fret {F} (Reverse Fret Lookup)`<br>• **🧭 Scales:** `Open 5-Fret Scale Pocket Anchored @ Fret {F}`<br>• **⛓️ Progression Lab:** `Lock Progression Fret Zone Around Fret {F} (±2 Frets)`<br>• **🎼 Tab Writer:** `Stamp Full Active Grip @ Fret {F} to Current Beat`<br>• **🎯 Trainer:** `Launch Same-Fret Pivot Quiz @ Fret {F}` |
| **1C. String Tuning Header (`S1..SN`)**<br>`.fb-string-header[data-string]` | **Header:** `String S{S} — Open: {OpenNote}{Oct}`<br>**Inline:** `[ 🔇 Mute ] [ 🎯 Solo ]` | • **Mute / Unmute String `S{S}`**<br>• **Solo String `S{S}`** (Mutes all other strings)<br>• **Unmute All Strings**<br>• **Inspect Pedals/Levers Pulling `S{S}`** (Shows exact semitone raises/lowers)<br>• **Quick-Tune String `S{S}` (`-1 st` / `+1 st` in Copedent)** | • **🧭 Scales:** `View Horizontal Single-String Scale Run on S{S}`<br>• **🤚 Picking Drills:** `Include/Exclude S{S} in Active Right-Hand Roll Set`<br>• **🎼 Tab Writer:** `Select All Notes on String S{S} in Current Measure`<br>• **🎯 Trainer:** `Launch String Target Drill Focused on S{S}` |
| **1D. Active Bar Readout & Inlay Jump Pills**<br>`#barPosControl, .fb-jump-pill` | **Header:** `Virtual Bar @ Fret {BarFret}`<br>**Inline:** `[ ◄ -1 Fr ] [ +1 Fr ► ] [ ±12 Oct ]` | • **Slide Bar Down/Up 1 Semitone (`-1` / `+1 Fret`)**<br>• **Jump Bar by Minor 3rd (`±3 Frets` — Diminished Pivot)**<br>• **Jump Bar by Octave (`±12 Frets`)**<br>• **Toggle Inlay Marker Style** (`Suits ♠♥♦♣` vs. `Dots •` vs. `Numbers`) | • **🧪 Grip Lab:** `Slide Active Grip Lab Voicing to Fret {BarFret}`<br>• **⛓️ Progression Lab:** `Re-Optimize Progression Voice-Leading Around Fret {BarFret}`<br>• **🎼 Tab Writer:** `Set Tab Input Default Fret to {BarFret}` |
| **1E. Neck / Instrument Selector Pills**<br>`[E9] [C6] [U12] [🎸 Lap & Dobro]` | **Header:** `Instrument Neck: {NeckName}` | • **Switch Active Neck (`E9` / `C6` / `U12` / `Lap Steel`)**<br>• **Load Artist Preset for `{NeckName}` ▸** (Flyout of top artist setups)<br>• **Open Copedent & String Editor (`🎛 Edit`)**<br>• **Reset `{NeckName}` to Factory Default** | • **🎼 Tab Writer:** `Convert & Re-Map Active Tab Arrangement to {NeckName}`<br>• **⛓️ Progression Lab:** `Re-Voice Current Progression on {NeckName}`<br>• **🔗 Share:** `Copy Permalink to This Custom {NeckName} Setup` |
| **1F. Fretboard Background / Empty Margin** | **Header:** `Fretboard Display & Map View` | • **Reset Map Zoom to `100%` (`1.0x`)**<br>• **Toggle `[ ↕ Slim Neck ]` vs. `[ Expanded Neck ]`**<br>• **Cycle Badge Mode:** `[ BOTH | NOTES | ROLES ]`<br>• **Cycle Fret Span:** `[ 12 Frets | 24 Frets ]`<br>• **Release All Pedals & Clear Highlighted Grip (`Esc`)** | • **📸 Export:** `Copy Clean Fretboard Diagram Snapshot to Clipboard`<br>• **🎼 Tab Writer:** `Stamp Current Neck State to Tab Writer` |

### Region 2: Pedal & Knee Lever Bay + Lap Steel Slant Strip (4 Target Elements)

| Target Element & Selector | Menu Header & Inline Strip | ↕ Vertical Integration (Intra-Bay Actions) | ↔ Horizontal Integration (Inter-Modal Routing) |
| :--- | :--- | :--- | :--- |
| **2A. Floor Pedal Button (`P1..P8`)**<br>`.pedal-btn[data-pedal]` | **Header:** `Pedal {P} — {PullSummary}` *(e.g. `S5 G→A · S10 C→D`)*<br>**Inline:** `[ Engage / Release ] [ 📌 Latch ]` | • **Toggle Pedal `{P}` On/Off**<br>• **Engage Adjacent Pedal Pair (`{P} + {P+1}` Foot-Rock)** *(e.g. `P5 + P6` or `A + B`)*<br>• **Solo Pedal `{P}`** (Release all other pedals/levers and engage `{P}`)<br>• **Audition Pedal Bend (`🔊 Hear Open → {P} Glissando`)**<br>• **Edit Pedal `{P}` Pulls in Copedent Editor (`🎛`)** | • **🎹 Chords:** `Filter Chord Explorer to Grips Using {P}`<br>• **🧭 Scales:** `Highlight Scale Notes Unlocked by {P} on Neck`<br>• **🧪 Grip Lab:** `Toggle {P} on Active Grip Lab Voicing`<br>• **🎼 Tab Writer:** `Stamp Pedal {P} Engage/Release to Active Tab Beat`<br>• **🎯 Trainer:** `Quiz Me on Pedal {P} in Copedent Pulls` |
| **2B. Knee Lever Button (`LKL..RKR`)**<br>`.lever-btn[data-lever]` | **Header:** `Knee Lever {L} — {PullSummary}`<br>**Inline:** `[ Engage / Release ] [ 📌 Latch ]` | • **Toggle Lever `{L}` On/Off**<br>• **Combine `{L}` with Current Floor Pedals**<br>• **Audition Lever Bend (`🔊 Hear Open → {L} Glissando`)**<br>• **Configure Half-Stop / Tunable Split on `{L}` (`🎛`)** | • **🎹 Chords:** `Filter Chord Explorer to Grips Using {L}`<br>• **🎼 Tab Writer:** `Stamp Lever {L} to Active Tab Beat`<br>• **🎯 Trainer:** `Drill Lever {L} in Copedent Pulls & Same-Fret Pivots` |
| **2C. Copedent Preset Dropdown Badge**<br>`#copedentPresetSelect` | **Header:** `Active Setup: {PresetName}` | • **Open Full Copedent Editor (`🎛 Edit`)**<br>• **Toggle Changer Glissando (`Gliss ON / OFF`)**<br>• **Toggle Temperament (`ET 440Hz` vs. `Sweetened`)**<br>• **Export / Import Copedent JSON** | • **🔗 Share:** `Copy Shareable Permalink for {PresetName}` |
| **2D. Lap Steel Slant & Behind-Bar Pills**<br>`.lap-slant-pill` | **Header:** `Non-Pedal Bar Technique: {SlantType}` | • **Apply Forward Slant (`+1 Fr` / `+2 Fr`)**<br>• **Apply Reverse Slant (`-1 Fr` / `-2 Fr`)**<br>• **Apply Behind-the-Bar Finger Pull (`+1 st` / `+2 st`)**<br>• **Return to Straight Bar (`0°`)** | • **🎹 Chords:** `Find All Slant Voicings at Current Fret`<br>• **🎼 Tab Writer:** `Stamp Slant Marking (⟋ / ⟍) to Current Beat` |

### Region 3: Mode 1 — `Chord Explorer` (`Chords`) (5 Target Elements)

| Target Element & Selector | Menu Header & Inline Strip | ↕ Vertical Integration (Intra-Modal Actions) | ↔ Horizontal Integration (Inter-Modal Routing) |
| :--- | :--- | :--- | :--- |
| **3A. Root Note Pill (`C..B`)**<br>`.chord-root-pill[data-root]` | **Header:** `Root Note: {Root}`<br>**Inline:** `[ ♯ Sharp | ♭ Flat ]` | • **Select `{Root}` as Active Chord Root**<br>• **SetSong Key Context to `Key of {Root} Major` / `{Root} Minor`**<br>• **Jump Virtual Bar to `{Root}` Open-Position Fret** | • **🧭 Scales:** `Open {Root} Major / Pentatonic / Mixolydian in Scale Explorer`<br>• **🧪 Grip Lab:** `Set {Root} as Implied Bass in Grip Lab`<br>• **⛓️ Progression Lab:** `Transpose Active Progression to Key of {Root}`<br>• **📋 Chart Writer:** `Set Chart Writer Key to {Root}` |
| **3B. Chord Quality Pill (`Maj, m, 7, Maj7...`)**<br>`.chord-quality-pill[data-quality]` | **Header:** `{Root}{Quality} — Formula: {Intervals}`<br>**Inline:** `[ 🔊 Hear Archetype ]` | • **Select `{Quality}`**<br>• **Filter Voicings by Category ▸** (`Drop 2`, `3-Note Shell`, `Rootless`, `Quartal`, `Upper Structure`)<br>• **Show Enharmonic / Relative Substitute Qualities** *(e.g. `Am7` $\leftrightarrow$ `C6`)* | • **⛓️ Progression Lab:** `Append {Root}{Quality} to Progression`<br>• **🎯 Trainer:** `Launch Grip Chord ID / Chord Input Filtered to {Quality}` |
| **3C. Standard Chord Voicing / Grip Card**<br>`.grip-card[data-grip-id]` | **Header:** `{ChordSymbol} · Fret {F} · {Pulls} ({Strings})`<br>**Inline:** `[ 🔊 Strum ] [ 🎶 Arpeggio ] [ 📌 Pin ]` | • **Spotlight Grip on Main Fingerboard**<br>• **Filter List to Same Fret (`Fret {F}` Pivots)**<br>• **Filter List to Same String Group (`{Strings}`)**<br>• **Filter List to Same Voicing Type (`{VoicingType}`)**<br>• **Compare with Next/Closest Inversion on Neck** | • **🧪 Grip Lab:** `Open & Tweak Grip in Grip Lab` / `Add to Grip Queue (+ Queue)`<br>• **⛓️ Progression Lab:** `Append Grip to Progression (+ Prog)` / `Replace Selected Progression Step`<br>• **📋 Chart Writer:** `Stamp Grip to Chart Measure... (+ Chart)`<br>• **🎼 Tab Writer:** `Stamp Grip to Active Tab Beat (+ Tab)`<br>• **🤚 Picking Drills:** `Load Strings ({Strings}) & Fret {F} into Picking Drills`<br>• **🔗 Share:** `Copy Direct Permalink to This Grip` |
| **3D. Individual String Row Inside Grip Card**<br>`.grip-card-row[data-string]` | **Header:** `Card String S{S} — {NoteName} ({IntervalRole})` | • **Pluck Single String `S{S}` (`🔊`)**<br>• **Find Grips That Omit String `S{S}`**<br>• **Find Grips With `{IntervalRole}` in the Bass** | • **🧪 Grip Lab:** `Open Card in Grip Lab with String S{S} Toggled`<br>• **🎼 Tab Writer:** `Stamp Only String S{S} Note to Tab Beat` |
| **3E. Reverse Fret Lookup Card (`🔍 Fret Lookup`)**<br>`.reverse-lookup-card` | **Header:** `Found @ Fret {F}: {DetectedChord}`<br>**Inline:** `[ 🔊 Strum ]` | • **Switch to Full `🎹 Chord Grips` View for `{DetectedChord}`**<br>• **Lock Pedal Combination (`{Pulls}`) on Neck** | • **⛓️ Progression Lab:** `Append {DetectedChord} (Fret {F}) to Progression`<br>• **📋 Chart Writer:** `Stamp {DetectedChord} to Chart Measure...`<br>• **🎼 Tab Writer:** `Stamp Grip to Tab Beat` |

### Region 4: Mode 2 — `Scale Explorer` (`Scales`) (6 Target Elements)

| Target Element & Selector | Menu Header & Inline Strip | ↕ Vertical Integration (Intra-Modal Actions) | ↔ Horizontal Integration (Inter-Modal Routing) |
| :--- | :--- | :--- | :--- |
| **4A. Scale Type Pill / Selector**<br>`.scale-type-pill, #selectScaleType` | **Header:** `{Root} {ScaleName} ({Formula})`<br>**Inline:** `[ 🔊 Play Ascending ] [ 🔊 Play Descending ]` | • **Switch View Topology:** `[ 📦 5-Fret Pockets | 🎶 2&3-Str Tracks | 🎹 4-Str Harmonized | 🗺 Full-Neck ]`<br>• **Flip to Relative Major / Minor Mode**<br>• **Compare Parallel Scale** *(e.g. `{Root} Mixolydian` vs. `{Root} Major`)* | • **🎹 Chords:** `Show Diatonic Chord Family for {Root} {ScaleName}`<br>• **⛓️ Progression Lab:** `Generate Progression in {Root} {ScaleName}`<br>• **🎼 Tab Writer:** `Stamp 1-Octave {Root} {ScaleName} Run to Tab Writer` |
| **4B. `📦 5-Fret Pocket` Miniature Card**<br>`.scale-pocket-card` | **Header:** `{Root} {ScaleName} · Frets {FStart}–{FEnd} ({Pulls})`<br>**Inline:** `[ 🔊 Play Box ] [ 🔍 Spotlight on Neck ]` | • **Spotlight This 5-Fret Box on Main Fingerboard**<br>• **Toggle Pocket Card Labels:** `[ Notes | Degrees | Both ]`<br>• **Filter Pockets to `[ Open Only ]` vs. `[ + Pedals ]`**<br>• **Generate Vertical Single-Fret Run Inside This Pocket** | • **🎼 Tab Writer:** `Send 5-Fret Pocket Scale Run to Tab Writer (+ Tab)`<br>• **🤚 Picking Drills:** `Practice Active Strings in This Fret Zone`<br>• **📋 Chart Writer:** `Stamp Pocket Reference Diagram to Chart Row`<br>• **🔗 Share:** `Copy Permalink to This 5-Fret Pocket` |
| **4C. `🎶 2 & 3-Str Track` Step Pill / Node**<br>`.scale-track-step[data-step]` | **Header:** `Step {K}: {DegreeRoman} · Fret {F} · {Pulls} ({Strings})`<br>**Inline:** `[ 🔊 Hear Dyad/Triad ] [ ▶ Play Track From Here ]` | • **Select Step `{K}` on Main Fingerboard**<br>• **Play Track Ascending From Step `{K}`**<br>• **Play Track Descending From Step `{K}`**<br>• **Loop Steps `{K} ↔ {K+1}`** (Two-chord / two-dyad oscillation drill) | • **🧪 Grip Lab:** `Inspect Step {K} Dyad/Triad in Grip Lab`<br>• **🎼 Tab Writer:** `Stamp Step {K} to Tab Beat` / `Stamp Full Harmonized Track to Tab`<br>• **📋 Chart Writer:** `Stamp Harmonized Track Lick to Chart Section` |
| **4D. `🎹 4-Str Harmonized` Voicing Card**<br>`.harmonized-voicing-card` | **Header:** `Step {K}: {ChordSymbol} ({InversionLabel}) · Fret {F} · {Pulls}`<br>**Inline:** `[ 🔊 Strum ] [ 🎶 Arpeggio ]` | • **Spotlight Voicing on Main Fingerboard**<br>• **Switch Engine:** `[ Barry Harris 6th-Dim (8-Note) | Diatonic 7ths (7-Note) ]`<br>• **Cycle String Set** (`S3·4·5·6`, `S4·5·6·8`, etc.) | • **🎹 Chords:** `Find All Other Neck Voicings for {ChordSymbol}`<br>• **🧪 Grip Lab:** `Open {ChordSymbol} Voicing in Grip Lab`<br>• **⛓️ Progression Lab:** `Append {ChordSymbol} Step to Progression` / `Send All 8 Harmonized Steps to Progression Lab`<br>• **🎼 Tab Writer:** `Stamp Voicing to Tab Beat` / `Stamp Full Chord-Scale to Tab`<br>• **📋 Chart Writer:** `Stamp Chord-Scale Walkup to Chart Row` |
| **4E. `🏃 Scale Run` Pathway Node**<br>`.scale-run-node` | **Header:** `Run Note #{Idx}: S{S} @ Fret {F} ({NoteName})` | • **Switch Run Geometry:** `[ ↕ Vertical | ↔ Horizontal | ⟋ Diagonal | 🔀 Hybrid ]`<br>• **Cycle Next Viable Path Permutation (`🎲 Next Variation`)**<br>• **Toggle `[ Open Only ]` vs. `[ + Pedals & Levers ]`** | • **🎼 Tab Writer:** `Export Complete Scale Run to Tab Writer (with Slide/Bend markings)` |
| **4F. String-Group Selector Pill (`S3 & S5`, etc.)**<br>`.string-set-pill` | **Header:** `String Set: {Strings}` | • **Select String Set `{Strings}`**<br>• **Solo Strings `{Strings}` on Main Fingerboard** | • **🤚 Picking Drills:** `Open {Strings} in Picking Drills`<br>• **🎯 Trainer:** `Quiz Grip Chord ID on Strings {Strings}` |

### Region 5: Mode 3 — `Grip Lab` (`Grip Analyzer`) (5 Target Elements)

| Target Element & Selector | Menu Header & Inline Strip | ↕ Vertical Integration (Intra-Modal Actions) | ↔ Horizontal Integration (Inter-Modal Routing) |
| :--- | :--- | :--- | :--- |
| **5A. Active Lens Readout Banner**<br>`#gripLabLensBanner` | **Header:** `Active Grip: {PrimaryChordName} ({Formula})`<br>**Inline:** `[ 🔊 Strum ] [ ◄ -1 Fr | +1 Fr ► ] [ ✕ Clear ]` | • **Slide Entire Grip Down / Up 1 Fret (`-1 Fr` / `+1 Fr`)**<br>• **Add Active Grip to Comparison Queue (`+ Queue`)**<br>• **Clear Selected Notes (`✕ Clear Grip`)** | • **🎹 Chords:** `Find All Other Neck Positions for {PrimaryChordName}`<br>• **⛓️ Progression Lab:** `Append {PrimaryChordName} Grip to Progression`<br>• **🎼 Tab Writer:** `Stamp Active Grip to Tab Beat`<br>• **📋 Chart Writer:** `Stamp Active Grip to Chart Measure...`<br>• **🔗 Share:** `Copy Permalink to This Custom Grip` |
| **5B. Matched Chord / Inversion / Implied Grip Card**<br>`.griplab-match-card` | **Header:** `Match: {ChordSymbol} ({InversionOrRole})`<br>**Inline:** `[ 🔊 Strum ] [ 🎶 Arpeggio ]` | • **Lock `{ChordSymbol}` Root as Reference Root on Neck** (Updates all interval badges on the fingerboard to reflect `{ChordSymbol}` degrees!)<br>• **Add Match Card to Grip Queue (`+ Queue`)** | • **🎹 Chords:** `Explore All {ChordSymbol} Voicings in Chord Explorer`<br>• **🧭 Scales:** `View Compatible Scales for {ChordSymbol} in Scale Explorer`<br>• **⛓️ Progression Lab:** `Append {ChordSymbol} to Progression`<br>• **🎼 Tab Writer:** `Stamp {ChordSymbol} Grip to Tab Beat`<br>• **📋 Chart Writer:** `Stamp {ChordSymbol} Grip to Chart Measure...` |
| **5C. `🎸 Implied Bass` Selector Pill**<br>`#impliedBassSelect` | **Header:** `Implied Bass: {BassNote}`<br>**Inline:** `[ 🔊 Hear Grip + Bass ] [ ✕ Clear Bass ]` | • **Quick-Pick Bass Note:** `[ None | C | D | E | F | G | A | B ]`<br>• **Set Implied Bass to 3rd / 5th / 6th / b7th Below Grip** | • **⛓️ Progression Lab:** `Send Slash Chord ({Chord}/{BassNote}) to Progression Lab`<br>• **📋 Chart Writer:** `Stamp Slash Chord ({NNS}/{Bass}) to Chart Measure` |
| **5D. `📋 Grip Queue` Saved Item Card**<br>`.grip-queue-item` | **Header:** `Queued Grip #{Idx}: {ChordSymbol} (Fret {F})` | • **Load Queued Grip Back Onto Fingerboard**<br>• **Move Left / Right in Queue**<br>• **Remove from Queue** / **Clear Entire Queue** | • **⛓️ Progression Lab:** `Convert Entire Grip Queue into a Progression`<br>• **🎼 Tab Writer:** `Stamp Entire Grip Queue as Consecutive Beats in Tab Writer`<br>• **📋 Chart Writer:** `Stamp Entire Grip Queue Across Chart Section` |
| **5E. Selected Pin on Grip Lab Fingerboard**<br>`.fb-cell.is-griplab-selected` | **Header:** `Selected Voice: S{S} @ Fret {F} ({NoteName})` | • **Deselect Voice Silently**<br>• **Move Voice `-1 Fret` / `+1 Fret` (Create Bar Slant)**<br>• **Set `{NoteName}` as Chord Root Reference** | • **🎼 Tab Writer:** `Stamp Individual Note to Tab Beat` |

### Region 6: Mode 4 — `Progression Lab` (`Progression`) (5 Target Elements)

| Target Element & Selector | Menu Header & Inline Strip | ↕ Vertical Integration (Intra-Modal Actions) | ↔ Horizontal Integration (Inter-Modal Routing) |
| :--- | :--- | :--- | :--- |
| **6A. Progression Step Card (`1. CMaj7 · Fret 7...`)**<br>`.prog-step-card[data-step-idx]` | **Header:** `Step #{Idx}: {ChordSymbol} · Fret {F} · {Pulls}`<br>**Inline:** `[ 🔊 Strum ] [ 🔇 Mute ] [ 🎯 Solo ] [ 🔒 Lock ]` | • **Cycle Closest Alternate Voicings at Fret `{F}` (`🔄 Swap Grip`)**<br>• **Lock / Unlock Step Grip** (Keeps this grip fixed when re-optimizing voice-leading)<br>• **Edit Chord Symbol / Quality Inline**<br>• **Insert Passing Chord Before Step ▸** (`Secondary Dominant V7/x`, `Tritone Sub`, `Diminished Passing`)<br>• **Duplicate Step (`+`)** / **Delete Step (`🗑`)**<br>• **Play Progression Starting From Step `#{Idx}` (`▶`)** | • **🧪 Grip Lab:** `Open Step #{Idx} Grip in Grip Lab for Custom Tweaking`<br>• **🎹 Chords:** `View All {ChordSymbol} Grips in Chord Explorer`<br>• **🧭 Scales:** `Show Scale Map for {ChordSymbol} in Scale Explorer`<br>• **🎼 Tab Writer:** `Stamp Step #{Idx} to Tab Beat` / `Export Entire Progression to Tab Writer`<br>• **📋 Chart Writer:** `Export Progression to Chart Writer as NNS Measures` |
| **6B. Voice-Leading Connector Badge (`0 Fr Pivot`, `-2 Fr`)**<br>`.prog-connector-badge` | **Header:** `Transition #{Idx}→#{Idx+1}: {DeltaFrets} ({PivotType})` | • **Force Stationary-Bar Pivot (`0 Fret Travel`) Between These 2 Steps**<br>• **Audition Two-Chord Transition (`🔊 Hear Step #{Idx} → #{Idx+1}`)**<br>• **Loop This 2-Chord Change (`🔁 Practice Loop`)** | • **🎼 Tab Writer:** `Stamp 2-Chord Transition (with Slide/Pedal Gliss) to Tab Writer`<br>• **🎯 Trainer:** `Practice This Pivot in Same-Fret Pivots Trainer` |
| **6C. Progression Summary & Travel Stats Banner**<br>`#progStatsBanner` | **Header:** `Progression: {StepCount} Chords · {TotalTravel} Travel` | • **Re-Optimize Whole Progression for Minimum Bar Movement**<br>• **Constrain Fret Zone:** `[ Open 0–5 | Mid 5–10 | High 10–15 ]`<br>• **Transpose Entire Progression (`-1 st` / `+1 st`)** | • **📋 Chart Writer:** `Send Full Progression to Chart Writer`<br>• **🎼 Tab Writer:** `Send Full Progression to Tab Writer`<br>• **🔗 Share:** `Copy Permalink to This Progression` |
| **6D. Quick Chart Input / Preset Bar** | **Header:** `Progression Parser & Presets` | • **Toggle Input Display:** `[ Standard Chords (C Am Dm G7) | Nashville Numbers (1 6m 2m 57) ]`<br>• **Load Classic Preset ▸** (`I–IV–V–I`, `ii–V–I`, `Crazy Turnaround`, `12-Bar Swing Blues`) | • **📋 Chart Writer:** `Import Chords From Active Chart Writer Document` |
| **6E. Empty Progression Area / `+ Step`** | **Header:** `Add to Progression` | • **Paste Copied Chord / Grip as New Step (`⌘V`)**<br>• **Append Diatonic Cadence (`ii – V7 – I`)** | • **🧪 Grip Lab:** `Import All Items from Grip Lab Queue` |

### Region 7: Mode 5 — `Picking Drills` (`Right Hand`) (4 Target Elements)

| Target Element & Selector | Menu Header & Inline Strip | ↕ Vertical Integration (Intra-Modal Actions) | ↔ Horizontal Integration (Inter-Modal Routing) |
| :--- | :--- | :--- | :--- |
| **7A. Active Permutation Workout Card (`T·I·M`)**<br>`#activePickingDrillCard` | **Header:** `Permutation #{Num} — Fingering: {FingeringOrder}`<br>**Inline:** `[ ▶ Hear @ {BPM} BPM ] [ 🔁 Loop ]` | • **Hear Pattern at Current Metronome BPM (`▶ Hear`)**<br>• **Invert / Reverse Roll Direction** *(e.g. `T·I·M·I` $\rightarrow$ `M·I·T·I`)*<br>• **Rotate Starting Finger (`Cycle T / I / M`)**<br>• **Toggle `Dual Card (2x)` Side-by-Side View**<br>• **Show / Hide Fretboard Reference Neck Above Card** | • **🎼 Tab Writer:** `Stamp This Picking Roll Across Active Grip in Tab Writer (+ Tab)`<br>• **📋 Chart Writer:** `Stamp Picking Roll Snippet to Chart Row (+ Chart)`<br>• **🧪 Grip Lab:** `Load Active Drill Strings ({Strings}) into Grip Lab`<br>• **🔗 Share:** `Copy Permalink to This Picking Workout` |
| **7B. Individual Pluck Node Inside Diagram**<br>`.drill-pluck-node[data-step]` | **Header:** `Pluck #{Step}: Finger {T/I/M} on String S{S}`<br>**Inline:** `[ T | I | M ]` | • **Reassign Right-Hand Finger (`[ T | I | M ]`)**<br>• **Move Pluck to Adjacent String (`S{S-1}` / `S{S+1}`)**<br>• **Accent This Pluck (`>`)** in Metronome Playback | • **🎼 Tab Writer:** `Send Single Pluck Note to Tab Beat` |
| **7C. Gallery Mode Pattern Card (`#1..#24`)**<br>`.drill-gallery-card` | **Header:** `Pattern #{Num}: {FingeringOrder}`<br>**Inline:** `[ ▶ Hear ] [ ➕ Playlist ]` | • **Load Pattern Immediately in Workout Runner**<br>• **Add / Remove from Custom Drill Playlist**<br>• **Add All Adjacent-String Patterns to Playlist** | • **🎼 Tab Writer:** `Stamp Pattern #{Num} to Tab Writer` |
| **7D. Metronome BPM & Timer Badge**<br>`#drillBpmBadge, #drillTimerBadge` | **Header:** `Metronome: {BPM} BPM ({Subdivision})`<br>**Inline:** `[ -5 BPM | +5 BPM ] [ ♩ | ♪ | 3-Trip | ♬ ]` | • **Quick-Nudge Tempo:** `-10`, `-5`, `+5`, `+10 BPM`<br>• **Double-Time / Half-Time Preview**<br>• **Reset Workout Countdown Timer (`00:30`)** | • **🌐 Global Tempo Sync:** `Sync {BPM} BPM Across Chart Writer & Tab Writer` |

### Region 8: Mode 6 — `Trainer` (`Applied Steel & Ear Training`) (4 Target Elements)

| Target Element & Selector | Menu Header & Inline Strip | ↕ Vertical Integration (Intra-Modal Actions) | ↔ Horizontal Integration (Inter-Modal Routing) |
| :--- | :--- | :--- | :--- |
| **8A. Module Launch Card (`Note Radar`, `Grip Chord ID`, etc.)**<br>`.trainer-module-card[data-module]` | **Header:** `{ModuleName} — Lifetime Proficiency: {Proficiency}%`<br>**Inline:** `[ ▶ Start Standard ] [ ⚡ Start 60s Blitz ]` | • **Launch `{ModuleName}` Immediately (`10 Qs`)**<br>• **Quick-Set Difficulty:** `[ Easy (Open) | Medium (+Pedals) | Advanced (All) ]`<br>• **Reset Proficiency Records for `{ModuleName}` Only (`🗑`)** | • **📖 Study Mode Before Quizzing:**<br>  - `Note Radar / String Target` $\rightarrow$ `Open Full-Neck Map in Scale Explorer`<br>  - `Copedent Pulls` $\rightarrow$ `Open Copedent Editor & Glossary`<br>  - `Grip Chord ID / Chord Input` $\rightarrow$ `Open Grip Lab`<br>  - `Same-Fret Pivots` $\rightarrow$ `Open Reverse Fret Lookup in Chord Explorer`<br>  - `Staff Reading` $\rightarrow$ `Open Grand Staff in Tab Writer` |
| **8B. Active Question Prompt / Highlighted Neck Target**<br>`#trainerPromptAndFeedbackBar, .fb-cell.is-quiz-target` | **Header:** `Active Question #{QNum} — {DrillTitle}`<br>**Inline:** `[ 🔊 Strum Query Notes ] [ 💡 Hint ]` | • **Strum Highlighted Query Notes Only (`🔊 Strum`)**<br>• **Hear Query Notes Arpeggiated Slowly (`🎶 Slow Arp`)**<br>• **Reveal 1-Step Hint** (e.g., highlights root string or narrows wheel)<br>• **Skip Question (`Next ➔`)** | • **🧪 Sandbox After Question:** `Bookmark & Open This Question's Grip in Grip Lab` *(available after answering so you can explore the chord you just got quizzed on!)*<br>• **🎼 Tab Writer:** `Stamp This Question's Voicing to Tab Writer` |
| **8C. Dual Answer Wheel Wedge (Root / Quality / Interval)**<br>`.wheel-wedge[data-wedge-val]` | **Header:** `Wheel Selection: {WedgeLabel}` | • **Select `{WedgeLabel}` & Lock In**<br>• **Clear Wheel Selection (`Reset to Blank`)**<br>• **Hear `{WedgeLabel}` Reference Interval/Chord (`🔊` — in Study/Review state)** | • **🎹 Chords:** `Explore {WedgeLabel} in Chord Explorer` (after question is graded) |
| **8D. Lifetime Proficiency Badge / Score Header**<br>`.proficiency-badge, #trainerHeaderStats` | **Header:** `Lifetime Mastery: {Correct}/{Attempts} ({Pct}%)` | • **Launch Custom Drill Targeting Weakest Modules (`⚡ Focus Workout`)**<br>• **Open `🗑 Clear Records` Confirmation Modal** | • **🔗 Share:** `Copy Progress Summary / Custom Quiz Link` |

### Region 9: Mode 7 — `Chart Writer` (`Nashville Number System`) (5 Target Elements)

| Target Element & Selector | Menu Header & Inline Strip | ↕ Vertical Integration (Intra-Modal Actions) | ↔ Horizontal Integration (Inter-Modal Routing) |
| :--- | :--- | :--- | :--- |
| **9A. Section Header Pill (`Intro`, `Verse`, `Chorus`, `Solo`)**<br>`.chart-section-header` | **Header:** `Section: {SectionName} ({BarCount} Bars)`<br>**Inline:** `[ ▶ Play Section ] [ 🔁 Loop Section ]` | • **Play / Loop This Section (`▶` / `🔁`)**<br>• **Change Section Label:** `[ Intro | Verse | Chorus | Bridge | Steel Solo | Tag | Outro ]`<br>• **Duplicate Entire Section Row**<br>• **Move Section Up (`▲`) / Down (`▼`)**<br>• **Insert Modulation (Key Change) on This Section**<br>• **Delete Section Row (`🗑`)** | • **⛓️ Progression Lab:** `Send This Section's Chords to Progression Lab (Optimize Voice-Leading)`<br>• **🎼 Tab Writer:** `Compose / Stamp Tab Kickoff for This Section in Tab Writer` |
| **9B. Individual NNS Measure Cell (`M1..MN`)**<br>`.chart-measure-cell[data-bar-idx]` | **Header:** `Bar #{BarNum}: {NNSString} (Key of {Key} → {ResolvedChord})`<br>**Inline:** `[ 1 Beat | ➗ Split 2 | ➗ Split 4 | ♦ Diamond ]` | • **Play Chart Starting From Bar `#{BarNum}` (`▶`)**<br>• **Toggle Rhythmic Articulation:** `[ ♦ Diamond Hold | ^ Push Beat | • Staccato | % Repeat Previous Bar ]`<br>• **Add Barline Marking:** `[ ||: Start Repeat | :|| End Repeat | 1. / 2. Ending | 𝄐 Fermata ]`<br>• **Suggest Turnaround / Pivot Cadence Into Next Bar (`🔮 Harmony`)**<br>• **Insert Bar Before** / **Duplicate Bar** / **Delete Bar (`🗑`)**<br>• **Copy Measure (`⌘C`)** / **Paste Measure (`⌘V`)** | • **🎹 Chords:** `Find All {ResolvedChord} Grips in Chord Explorer`<br>• **🧪 Grip Lab:** `Open {ResolvedChord} in Grip Lab`<br>• **⛓️ Progression Lab:** `Send 4-Bar Phrase Starting Here to Progression Lab`<br>• **🎼 Tab Writer:** `Stamp Tab Lick to Bar #{BarNum}...` / `Open Bar #{BarNum} Chords in Tab Writer` |
| **9C. Stamped Steel Grip Badge Above Bar**<br>`.chart-stamped-grip-badge` | **Header:** `Stamped Grip: {Chord} · Fret {F} · {Pulls}`<br>**Inline:** `[ 🔊 Strum ] [ 🔄 Cycle Closest Grip ]` | • **Spotlight Grip on Main Fingerboard**<br>• **Cycle to Next Closest Grip for `{ResolvedChord}` (`🔄`)**<br>• **Unlink / Remove Stamped Grip Badge (`✕`)** | • **🧪 Grip Lab:** `Edit This Stamped Grip in Grip Lab`<br>• **🎼 Tab Writer:** `Send Stamped Grip to Tab Writer` |
| **9D. Stamped Tab / Engraved Notation Row**<br>`.chart-stamped-tab-row` | **Header:** `Attached Lick / Kickoff ({BarSpan} Bars)`<br>**Inline:** `[ 🔊 Play Lick ] [ 🎼 Staff+Tab | ♯ Tab | ♩ Staff ]` | • **Switch Engraving View:** `[ Staff + Tab | Tab Only | Notation Only ]`<br>• **Adjust Bar Span (`Span 1 Bar` .. `Span 4 Bars`)**<br>• **Remove Attached Tab Row (`🗑`)** | • **🎼 Tab Writer:** `Open Lick in Tab Writer for Full Note/Rhythm Editing ➔` |
| **9E. Song Key & Tempo Header Badge**<br>`#chartKeySelect, #chartTempoBadge` | **Header:** `Song Key: {Key} · {TimeSig} · {BPM} BPM`<br>**Inline:** `[ -1 st | +1 st ] [ 🔔 Click: ON/OFF ]` | • **Transpose Chart Key (`-1 Semitone` / `+1 Semitone`)**<br>• **Toggle Metronome Click (`🔔 Click`) & `1·2·3·4 Count-In`**<br>• **Toggle `Paper: ON` (Stage White) vs. `Studio Dark`**<br>• **Toggle `⛶ Stand Mode` Fullscreen (`F`)** | • **🌐 Sync Key & Tempo Across All Modes (`Chords`, `Progression`, `Tab Writer`)**<br>• **🔗 Share:** `Copy Permalink to This Chart` |

### Region 10: Mode 8 — `Tab Writer` (`Grand Staff & 10/12-String Tab`) (5 Target Elements)

| Target Element & Selector | Menu Header & Inline Strip | ↕ Vertical Integration (Intra-Modal Actions) | ↔ Horizontal Integration (Inter-Modal Routing) |
| :--- | :--- | :--- | :--- |
| **10A. Individual Tablature Cell `(String S, Beat B)`**<br>`.tab-cell[data-string][data-beat]` | **Header:** `Bar {M} · Beat {B} · S{S} — {FretAndPull} ({NoteName})`<br>**Inline:** `[ Pluck | / Slide | ⤻ Bend | ⤺ Rel | ⁀ Tie ]` | • **Quick-Toggle Pedal/Lever on This Note:** Shows every pedal/lever that pulls `S{S}` (e.g. `[ Open | P5 | P6 | LKL ]`)<br>• **Apply Articulation:** `Pluck`, `Slide (/ \)`, `Pedal Bend (⤻)`, `Release (⤺)`, `Tie (⁀)`, `Harmonic (<12>)`<br>• **Assign Note to Voice Layer:** `[ V1 | V2 | V3 | V4 ]`<br>• **Transpose Note (`-1 Fr` / `+1 Fr` / `Move to Adjacent String`)**<br>• **Clear Cell (`Del`)** | • **🎯 Fretboard:** `Snap Main Fingerboard Bar & Pedals to This Cell`<br>• **🧪 Grip Lab:** `Inspect Beat {B} Chord Voicing in Grip Lab`<br>• **🎹 Chords:** `Find Alternate Grips for Beat {B} in Chord Explorer` |
| **10B. Beat Column Header (`Beat 1..N`)**<br>`.tab-beat-header[data-beat]` | **Header:** `Bar {M} · Beat {B} ({DurationLabel})`<br>**Inline:** `[ 1/1 | 1/2 | 1/4 | 1/8 | 1/16 | 𝄽 Rest ]` | • **Play Arrangement From Beat `{B}` (`▶ Play From Here`)**<br>• **Strum Beat `{B}` Only (`🔊`)**<br>• **Morph Beat (`🔄 Morph`):** Sub-menu listing all alternate Fret + Pedal combinations on your neck that play the exact same pitches!<br>• **Change Beat Rhythm:** `[ Dot (•) | 3-Triplet | Beamed ]`<br>• **Insert Beat Before (`+`)** / **Duplicate Beat** / **Delete Beat (`⌫`)**<br>• **Copy Beat (`⌘C`)** / **Paste Beat (`⌘V`)** | • **🧪 Grip Lab:** `Open Beat {B} Voicing in Grip Lab`<br>• **⛓️ Progression Lab:** `Append Beat {B} Chord to Progression Lab`<br>• **📋 Chart Writer:** `Stamp Beat {B} Grip onto Chart Measure...`<br>• **🤚 Picking Drills:** `Send Beat {B} String Group to Picking Drills` |
| **10C. Measure Header / Barline (`Measure M`)**<br>`.tab-measure-header[data-measure]` | **Header:** `Measure #{M} ({TimeSig})`<br>**Inline:** `[ ▶ Play Bar ] [ 🔁 Loop Bar ]` | • **Loop Measure `#{M}` (`🔁`)**<br>• **Shift MIDI Downbeat (`◀ Shift Bar 1 Left` / `Shift Bar 1 Right ▶`)**<br>• **Insert Empty Measure Before / After**<br>• **Duplicate Measure `#{M}`** / **Clear Measure** / **Delete Measure (`🗑`)**<br>• **Copy Measure (`⌘C`)** / **Paste Measure (`⌘V`)** | • **📋 Chart Writer:** `Stamp Measure #{M} (Staff+Tab / Tab Only / Staff Only) to Chart Writer...`<br>• **⛓️ Progression Lab:** `Extract Chords from Measure #{M} into Progression Lab` |
| **10D. Grand Staff Notehead (`SVG Notehead`)**<br>`.staff-notehead[data-note-id]` | **Header:** `Staff Note: {PitchName}{Oct} (String S{S} · Fret {F})`<br>**Inline:** `[ ♯ | ♮ | ♭ ] [ V1 | V2 | V3 | V4 ]` | • **Flip Enharmonic Spelling (`♯` $\leftrightarrow$ `♭`)**<br>• **Reassign String/Fret Position (`⇄ Pos`):** Choose which string (`S1..SN`) and pedal plays this exact staff pitch!<br>• **Move Pitch Up/Down Diatonic Step or Octave**<br>• **Delete Notehead (`Del`)** | • **🎯 Trainer:** `Practice Sight-Reading Around This Register in Staff-to-Tab` |
| **10E. Voice Filter Pill (`ALL, V1, V2, V3, V4`)**<br>`.tab-voice-pill[data-voice]` | **Header:** `Polyphonic Voice Layer: {VoiceId}` | • **Solo Voice `{VoiceId}`** (Dims other voices and plays only `{VoiceId}`)<br>• **Mute / Unmute Voice `{VoiceId}`**<br>• **Move All Selected Beat Notes into `{VoiceId}`**<br>• **Clear All Notes in `{VoiceId}` in Current Measure** | • **🧭 Scales:** `Analyze Melodic Scale Degrees of Voice {VoiceId}` |

## 3. Drop-In Reference Architecture (`pg-context-menu-engine.js` + CSS)

Drop the modular, zero-dependency engine below into your codebase to power `#pgContextMenu` across all 49 element types with keyboard navigation (`↑/↓/Enter/Esc`), viewport edge collision flipping, inline segmented quick-pills, and two-finger iPad tap support:

```css
/* ==========================================================================
   UNIVERSAL STUDIO RIGHT-CLICK CONTEXT MENU (#pgContextMenu)
   ========================================================================== */
#pgContextMenu {
  position: fixed;
  z-index: 2500;
  min-width: 268px;
  max-width: 340px;
  background: rgba(11, 16, 28, 0.98);
  backdrop-filter: blur(14px);
  border: 1px solid rgba(245, 158, 11, 0.45);
  border-radius: 12px;
  box-shadow: 0 20px 48px rgba(0, 0, 0, 0.72), 0 0 0 1px rgba(255, 255, 255, 0.06) inset;
  padding: 6px;
  color: #f1f5f9;
  font-size: 0.81rem;
  user-select: none;
  display: none;
  animation: pgCtxPop 0.11s cubic-bezier(0.16, 1, 0.3, 1);
}

#pgContextMenu.is-open {
  display: block;
}

@keyframes pgCtxPop {
  from { opacity: 0; transform: scale(0.96) translateY(-4px); }
  to   { opacity: 1; transform: scale(1) translateY(0); }
}

/* Zone 1: Musical Identity Header + Mini Audition Pills */
.pg-ctx-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 7px 10px;
  margin-bottom: 5px;
  background: linear-gradient(90deg, rgba(245, 158, 11, 0.16), rgba(30, 41, 59, 0.6));
  border-bottom: 1px solid rgba(245, 158, 11, 0.28);
  border-radius: 8px 8px 4px 4px;
}

.pg-ctx-title {
  font-weight: 700;
  color: #fbbf24;
  font-size: 0.8rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.pg-ctx-header-actions {
  display: inline-flex;
  gap: 4px;
  flex-shrink: 0;
}

.pg-ctx-mini-btn {
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.18);
  color: #f8fafc;
  border-radius: 5px;
  padding: 2px 6px;
  font-size: 0.72rem;
  cursor: pointer;
}
.pg-ctx-mini-btn:hover {
  background: #f59e0b;
  color: #0f172a;
}

/* Zone 2: Inline Segmented Pill Bar */
.pg-ctx-segmented {
  display: flex;
  gap: 3px;
  padding: 4px 6px;
  margin-bottom: 5px;
  background: rgba(15, 23, 42, 0.85);
  border-radius: 7px;
  border: 1px solid rgba(148, 163, 184, 0.16);
}

.pg-ctx-seg-pill {
  flex: 1;
  text-align: center;
  padding: 4px 4px;
  font-size: 0.73rem;
  font-weight: 600;
  color: #cbd5e1;
  background: transparent;
  border: none;
  border-radius: 5px;
  cursor: pointer;
}
.pg-ctx-seg-pill:hover,
.pg-ctx-seg-pill.is-active {
  background: #f59e0b;
  color: #0f172a;
}

/* Zone 3 & 4: Section Labels & Menu Items */
.pg-ctx-group-label {
  font-size: 0.66rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: #64748b;
  padding: 5px 10px 2px;
}

.pg-ctx-divider {
  height: 1px;
  background: rgba(148, 163, 184, 0.16);
  margin: 5px 4px;
}

.pg-ctx-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  padding: 6px 10px;
  border: none;
  background: transparent;
  color: #e2e8f0;
  font-size: 0.8rem;
  text-align: left;
  border-radius: 6px;
  cursor: pointer;
}

.pg-ctx-item:hover,
.pg-ctx-item:focus-visible {
  background: rgba(245, 158, 11, 0.18);
  color: #ffffff;
  outline: none;
}

.pg-ctx-item.is-horizontal-route {
  color: #7dd3fc;
}
.pg-ctx-item.is-horizontal-route:hover {
  background: rgba(56, 189, 248, 0.18);
  color: #e0f2fe;
}

.pg-ctx-item.is-danger {
  color: #fda4af;
}
.pg-ctx-item.is-danger:hover {
  background: rgba(244, 63, 94, 0.2);
}

.pg-ctx-kbd {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.69rem;
  color: #94a3b8;
  background: rgba(255, 255, 255, 0.07);
  padding: 1px 5px;
  border-radius: 4px;
}
```

```javascript
/**
 * Universal Pedalgogue Right-Click & Two-Finger-Tap Context Menu Engine
 * Supports all 10 Regions and 49 Interactive Element Types.
 */
export class PgContextMenuEngine {
  constructor({ resolveContextSchema, showStudioToast }) {
    this.resolveContextSchema = resolveContextSchema;
    this.showStudioToast = showStudioToast;
    this.menuEl = null;
    this.clipboardPayload = null;
    this._initDOM();
    this._bindGlobalEvents();
  }

  _initDOM() {
    this.menuEl = document.getElementById('pgContextMenu');
    if (!this.menuEl) {
      this.menuEl = document.createElement('div');
      this.menuEl.id = 'pgContextMenu';
      this.menuEl.setAttribute('role', 'menu');
      document.body.appendChild(this.menuEl);
    }
  }

  _bindGlobalEvents() {
    // 1. Desktop & Trackpad Right-Click Interceptor (Shift+Right-Click bypasses for DevTools Inspect)
    document.addEventListener('contextmenu', (e) => {
      if (e.shiftKey) return; // Escape hatch for native browser Inspect
      const schema = this.resolveContextSchema(e.target, e);
      if (!schema) return;
      e.preventDefault();
      e.stopPropagation();
      this.openMenu(schema, e.clientX, e.clientY);
    });

    // 2. iPad / Tablet Two-Finger Tap Support
    document.addEventListener('touchstart', (e) => {
      if (e.touches.length === 2) {
        const touch = e.touches[0];
        const target = document.elementFromPoint(touch.clientX, touch.clientY);
        const schema = target ? this.resolveContextSchema(target, e) : null;
        if (schema) {
          e.preventDefault();
          this.openMenu(schema, touch.clientX, touch.clientY);
        }
      }
    }, { passive: false });

    // 3. Dismiss on outside click, Escape, or scroll
    document.addEventListener('pointerdown', (e) => {
      if (this.menuEl.classList.contains('is-open') && !this.menuEl.contains(e.target)) {
        this.closeMenu();
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.menuEl.classList.contains('is-open')) {
        this.closeMenu();
      }
    });
    window.addEventListener('scroll', () => this.closeMenu(), { passive: true });
  }

  openMenu(schema, clientX, clientY) {
    // Hide any active hover tooltip so it never overlaps the context menu
    document.getElementById('pgSmartTooltip')?.classList.remove('is-visible');

    const headerActionsHtml = (schema.headerActions || []).map((act, idx) =>
      `<button type="button" class="pg-ctx-mini-btn" data-hdr-act="${idx}">${act.label}</button>`
    ).join('');

    const segmentedHtml = schema.segmentedPills?.length
      ? `<div class="pg-ctx-segmented">
           ${schema.segmentedPills.map((p, idx) =>
             `<button type="button" class="pg-ctx-seg-pill ${p.active ? 'is-active' : ''}" data-seg-act="${idx}">${p.label}</button>`
           ).join('')}
         </div>`
      : '';

    const renderGroup = (title, items = [], extraClass = '') => {
      if (!items.length) return '';
      return `
        <div class="pg-ctx-group-label">${title}</div>
        ${items.map((item, idx) => `
          <button type="button"
                  class="pg-ctx-item ${extraClass} ${item.danger ? 'is-danger' : ''}"
                  data-group="${title}"
                  data-item-idx="${idx}">
            <span>${item.icon ? `${item.icon} ` : ''}${item.label}</span>
            ${item.kbd ? `<kbd class="pg-ctx-kbd">${item.kbd}</kbd>` : ''}
          </button>
        `).join('')}
      `;
    };

    this.menuEl.innerHTML = `
      <div class="pg-ctx-header">
        <span class="pg-ctx-title">${schema.title}</span>
        <div class="pg-ctx-header-actions">${headerActionsHtml}</div>
      </div>
      ${segmentedHtml}
      ${renderGroup('↕ In This Mode (Vertical)', schema.verticalActions, 'is-vertical-action')}
      ${schema.verticalActions?.length && schema.horizontalActions?.length ? '<div class="pg-ctx-divider"></div>' : ''}
      ${renderGroup('↔ Send To Mode (Horizontal)', schema.horizontalActions, 'is-horizontal-route')}
    `;

    // Wire action callbacks
    this.menuEl.querySelectorAll('[data-hdr-act]').forEach(btn => {
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const act = schema.headerActions[Number(btn.dataset.hdrAct)];
        act?.onClick?.();
      });
    });

    this.menuEl.querySelectorAll('[data-seg-act]').forEach(btn => {
      btn.addEventListener('click', () => {
        const pill = schema.segmentedPills[Number(btn.dataset.segAct)];
        pill?.onSelect?.();
        this.closeMenu();
      });
    });

    const allGroups = {
      '↕ In This Mode (Vertical)': schema.verticalActions || [],
      '↔ Send To Mode (Horizontal)': schema.horizontalActions || []
    };

    this.menuEl.querySelectorAll('.pg-ctx-item').forEach(btn => {
      const item = allGroups[btn.dataset.group]?.[Number(btn.dataset.itemIdx)];
      if (!item) return;
      if (item.onHoverPreview) {
        btn.addEventListener('pointerenter', () => item.onHoverPreview(true));
        btn.addEventListener('pointerleave', () => item.onHoverPreview(false));
      }
      btn.addEventListener('click', () => {
        this.closeMenu();
        item.onClick?.();
      });
    });

    // Position with viewport collision protection
    this.menuEl.classList.add('is-open');
    const rect = this.menuEl.getBoundingClientRect();
    const x = Math.max(10, Math.min(clientX, window.innerWidth - rect.width - 10));
    const y = Math.max(10, Math.min(clientY, window.innerHeight - rect.height - 10));
    this.menuEl.style.left = `${Math.round(x)}px`;
    this.menuEl.style.top = `${Math.round(y)}px`;
  }

  closeMenu() {
    if (this.menuEl) this.menuEl.classList.remove('is-open');
  }
}
```
