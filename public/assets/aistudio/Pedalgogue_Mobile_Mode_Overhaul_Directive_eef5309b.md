# Pedalgogue — 15-Point Production Feedback, Lap Steel Expansion, Context-Menu Architecture & Audio/Theory Engine Directive

**Target Application:** [Pedalgogue](https://pedalgogue.mickholdsworth.com/)  
**Scope:** Live Production Audit & Architectural Implementation Plan for all 15 User Feedback Items (Pages 1–3)  

## 1. Executive Summary & Live Root-Cause Diagnostic Matrix

| # | Feedback Item | Live Root-Cause Diagnosis on `pedalgogue.mickholdsworth.com` | Architectural Solution Summary |
| :--- | :--- | :--- | :--- |
| **1** | **Blank symbols (`▯`) in `Tab Writer` (`Staff+Tab`, `Tab Only`, `Maximize`, `Raw`)** | Unicode Astral Plane musical symbols (`𝄞` `U+1D11E`, `𝄢` `U+1D122`) and uncommon geometric characters (`🗖` `U+1F5D6`) lack system font fallbacks on many devices, rendering as blank tofu boxes (`[ ▯+𝄢 Staff + Tab ]`, `[ ▯ Maximize ]`, `[ ▯ Raw ]`). | Replace all Astral Plane Unicode icons (`U+10000+`) with a **Safe Icon Helper (`PG_ICONS`)** using inline crisp SVGs or universally supported BMP symbols (`♯`, `♩`, `⛶`, `≡`). |
| **2** | **Add Lap Steel & Dobro Modes (`6, 7, 8, 9, 10-String` + Star Tunings)** | Top neck selector only exposes `E9 | C6 | U12` (10/12-string pedal steel), and the Pedal & Knee Lever Bay stays permanently mounted even if a user removes pulls. | Add a compact **`[ 🎸 Lap / Non-Pedal ▾ ]`** selector pill right beside `E9 | C6 | U12` in the Fretboard Cabinet Header. Selecting any Lap Steel or Dobro tuning (`6, 7, 8, 9, or 10 strings`) **auto-hides the Pedal & Knee Lever Bay**, dynamically scales the fretboard/cards to `N` strings (`S1..SN`), and prioritizes **Straight Bar + Forward/Reverse Bar Slants**. |
| **3** | **Inversions naming incorrectly on Harmonized Scale Voicing Cards** | On `Scales` $\rightarrow$ `🎹 4-Str Harmonized`, Voicing Card #3 (`C6` open on `S2·S3·S4·S5`) labels the grip `1st Inv (6th)` even though `S5` (`G3`, 196 Hz) is the lowest sounding note (**2nd Inversion**). The algorithm checks the smallest string index (`S2 = E4`) instead of the **lowest sounding MIDI pitch**. | Fix `getVoicingInversion()` to sort all notes in the grip by **actual sounding MIDI pitch (`midiNote` / Hz ascending)** rather than string number (`S1..S12`), accounting for re-entrant high strings and lower bass strings alike. |
| **4** | **Full-neck dimmed scale degrees in `Scales` mode (`Tracks` & `Harmonized`)** | In `2 & 3-Str Tracks` and `4-Str Harmonized`, the main 0–24 fret fingerboard only renders badges at the specific frets in the 7/8-step sequence, leaving lower frets (before the root) and upper octave frets completely blank. | Render a **3-Layer Fretboard Overlay** in `Scales` mode: **Layer 1 (Active Step):** `100%` opacity + glow; **Layer 2 (Pathway Sibling Steps):** `55%` opacity; **Layer 3 (All Remaining Diatonic Scale Degrees on Selected Strings or Full Neck across Frets `0–24`):** `26%` dimmed ghost badges so intervals like `dim7` or `6` before the root and above the octave are always visible. |
| **5** | **Vestigial controls retained in `Picking Drills` & `Progression Lab`** | Switching to `Picking Drills` or `Progression Lab` leaves the entire `Chord Explorer` Root/Quality bar (`C..B`, `Maj..m7b5`, `🔍 Fret Lookup`) and the redundant `Roles & Tuning` strip visible above the fretboard. | Enforce a strict **Mode-Scoped DOM Visibility Matrix (`syncModeChromeVisibility(modeId)`)** that hides the `Chord Explorer` Root/Quality/Fret-Lookup bar whenever `mode !== 'chords'` and permanently removes the duplicate `Roles & Tuning` middle strip. |
| **6** | **Toggle to turn Tooltips OFF** | Tooltips can feel busy during fast editing or practice once a player knows the layout, and there is currently no quick mute switch. | Add a 1-click **`[ 💬 Tips: ON / OFF ]`** toggle button in the Global Header (next to `?` and synced inside `⚙ Studio Options`), persisted to `localStorage.getItem('pg_tooltips_enabled')`. |
| **7** | **Metronome in `Chart Writer` playback** | `Chart Writer` has `▶ Play` and a `4/4 · 76 BPM` readout, but no audible metronome click, count-in, or visual beat flash on the music stand. | Add **`[ 🔔 Click: ON/OFF ]`** and **`[ 1-2-3-4 Count-In ]`** pills to the `Chart Writer` transport bar, scheduling crisp WebAudio woodblock ticks (high downbeat `1100 Hz` on Beat 1, `750 Hz` on Beats 2–4) plus a visual beat-pulse border on the active measure. |
| **8** | **`🗖 Maximize Sheet` useless in `Picking Drills` & weak across modes** | In `Picking Drills`, clicking `🗖 Maximize Sheet` only collapses the inner setup drawer while leaving 6 stacked header/fretboard/pedal bars eating 65% of the screen. | **Remove `🗖 Maximize Sheet` from `Picking Drills`** (since `Picking Drills` now auto-folds the Fretboard & Pedal Bay by default), and upgrade `🗖 Stand Fullscreen` in `Chart Writer` & `Tab Writer` into a true **Bandstand Mode** that hides all top chrome and fills `100vh`. |
| **9** | **Horizontal Integration + Context-Sensitive Right-Click Menu** | Right-clicking anywhere in the app currently triggers the browser's default context menu (`Back, Reload, Inspect`), missing a massive opportunity for fast studio routing. | Implement the **Universal Studio Context Menu (`#pgContextMenu`)** on `contextmenu` (and two-finger tap on iPad) with context-aware actions for **(A) Fretboard Cells**, **(B) Chord & Scale Cards**, **(C) Progression Step Cards**, **(D) Chart Writer Bars**, and **(E) Tab Writer Beats**. |
| **10** | **Remove arbitrary `Quick Grip Selector` pills in `Grip Lab`** | `Grip Lab` displays hardcoded `3-STR TRIADS: S3-4-5, S4-5-6...` and `4-STR VOICINGS: S3-4-5-6...` pills that clutter the workbench with arbitrary string sets. | Remove the `#gripLabQuickPresets` row completely; players select strings directly on the fingerboard (or via right-click context actions). |
| **11** | **`E + C#` over `A` Implied Bass fails to identify `A Major` in `Grip Lab`** | Selecting `C#` and `E` on the neck with `🎸 Implied Bass: A` outputs `A (Rootless P5 - M3 over A)` instead of `A Major` because `identifyChord()` analyzes `{C#, E}` before unioning the Implied Bass pitch class. | Fix `analyzeGripWithImpliedBass()` so whenever `Implied Bass` is set (`bassPc !== null`) and $\ge 2$ neck strings are selected, the engine forms the **combined pitch-class set `unionPcs = [bassPc, ...neckPcs]`** with `bassPc` locked as the true root/bass *before* running triad and 7th-chord template matching. |
| **12** | **Too much clutter above `Picking Drills`** | Six separate horizontal bars (`Global Header`, `Mode Bar`, `Chord Root/Quality Bar`, `Fretboard Cabinet`, `Pedal Bay`, `Roles & Tuning`) stack above `Picking Drills`, pushing the actual drill card below the fold. | When entering `Picking Drills`, **auto-hide the Chord Bar & Roles Bar** and **auto-collapse the Fretboard & Pedal Bay into a single compact 1-line strip** (`[ ▼ Show Neck Reference ]`), placing the `Picking Drills` workout card immediately below the Mode Navigation Bar. |
| **13** | **Fix or remove Timbre types in `Ear Trainer` (all sound the same)** | All 9 choices in `🔊 Timbre` (`Pedal Steel`, `Grand Piano`, `Rhodes EP`, `Clean Guitar`, etc.) route to the same basic WebAudio oscillator/envelope, making them indistinguishable. | Prune redundant look-alike labels down to **6 Distinct, Physically Modeled WebAudio Instrument Voices** (`Pedal Steel`, `Grand Piano`, `Rhodes EP`, `Drawbar Organ`, `Acoustic Guitar`, `Warm Strings`) using custom `PeriodicWave` Fourier harmonic spectra, FM tine modulation, pluck low-pass filter sweeps, and distinct ADSR envelopes. |
| **14** | **Lifetime Overall Proficiency % per module + `Clear Records` dialog in `Trainer`** | Module cards in `Trainer` show no lifetime accuracy/proficiency percentages, and there is no way to wipe saved stats. | Persist per-module `attempts`, `correct`, and `avgLatencyMs` in `localStorage` (`pg_trainer_lifetime_v1`), display a color-coded **Lifetime Proficiency Badge (`88% · 140 Qs`)** on every module card and header summary, and add a **`[ 🗑 Clear Records ]`** button with an `"Are you sure?"` confirmation modal. |
| **15** | **Surface MIDI Input & 1-Click Permalink Shareability without clutter** | Both `MIDI Input` and `Copy Share Link` are buried inside the `⚙` Settings drawer, and the browser URL doesn't serialize mode/chord/tab/chart state into a shareable link. | Add a compact **`[ 🎹 MIDI ]`** status pill (auto-glowing emerald when a USB/Bluetooth MIDI controller is detected) and a **`[ 🔗 Share ]`** button directly in the Global Header that encodes the active mode, tuning/copedent, grip, progression, chart, or tab into a compressed URL permalink (`?s=...`) and copies it with a Studio Toast. |

## 2. Detailed Engineering Specifications & Drop-In Code by Item

### Item 1: Fix Blank Unicode Symbols (`▯`) in `Tab Writer` & Mode Toolbars

* **Why It Happens:** Characters in the Unicode Musical Symbols block (`U+1D100`–`U+1D1FF`, such as `𝄞` `U+1D11E` and `𝄢` `U+1D122`) and extended UI symbols (`🗖` `U+1F5D6`, `🗗`) are missing from standard Windows/Android/iOS system UI fonts, producing `▯` tofu boxes in `[ ▯+𝄢 Staff + Tab ]`, `[ ▯ Maximize ]`, and `[ ▯ Raw ]`.
* **Fix:** Replace all `U+1D1xx` and `U+1F5xx` characters in button labels with inline `<svg>` micro-icons (`14×14px`, `currentColor`) or universally supported Basic Multilingual Plane (BMP) glyphs:

```javascript
export const SAFE_UI_LABELS = {
  staffAndTab: '<svg class="pg-ico" viewBox="0 0 16 16" width="14" height="14"><path fill="currentColor" d="M2 3h12v1.5H2V3zm0 3.2h12v1.5H2V6.2zm0 3.2h12v1.5H2V9.4zm0 3.2h12v1.5H2v-1.5zM5 1v14h1.5V1H5zm5 0v14h1.5V1H10z"/></svg> Staff + Tab',
  tabOnly:     '<span class="pg-bmp-ico">♯</span> Tab Only',
  staffOnly:   '<span class="pg-bmp-ico">♩</span> Staff Only',
  clefBoth:    'G+F Clef',
  clefTreble:  'G Clef',
  clefBass:    'F Clef',
  maximize:    '<svg class="pg-ico" viewBox="0 0 16 16" width="13" height="13"><path fill="currentColor" d="M2 2h5v1.6H3.6V7H2V2zm7 0h5v5h-1.6V3.6H9V2zM3.6 9v3.4H7V14H2V9h1.6zm8.8 3.4V9H14v5H9v-1.6h3.4z"/></svg> Stand View',
  rawLayout:   '<span class="pg-bmp-ico">≡</span> Raw'
};
```

### Item 2: Lap Steel & Dobro Expansion (`6, 7, 8, 9, 10-String` + Star Tunings Library)

#### 2.1 Non-Intrusive UI Placement (Keeping Pedal Steel First)
* In the **Fretboard Cabinet Header**, right next to the existing **`[ E9 ] [ C6 ] [ U12 ]`** pedal steel pills, add a fourth segmented pill: **`[ 🎸 Lap & Dobro ▾ ]`**.
* **When `E9`, `C6`, or `U12` is active:** Pedalgogue behaves 100% as a pedal steel workstation with the Pedal & Knee Lever Bay visible.
* **When `[ 🎸 Lap & Dobro ▾ ]` is clicked:**
  1. Opens a categorized popover menu (and updates the preset dropdown) organized by **String Count Filter Pills (`All | 6-Str | 7-Str | 8-Str | 9-Str | 10-Str`)** and **3 Curated Groups**:
     * **Foundational Lap Steel & Dobro Tunings** (`C6`, `Open G Dobro`, `Open D`, `A6`, `E13`, `B11`, `E7`, `C#m7`)
     * **Western Swing & Hawaiian Star Setups** (Joaquin Murphey, Speedy West, Jerry Byrd, Herb Remington, Noel Boggs, Leon McAuliffe, Sol Hoʻopiʻi, Kayton Roberts, Don Helms, Cindy Cashdollar, Tom Morrell)
     * **Roots, Blues, Sacred & Hybrid Star Setups** (Junior Brown *Guit-Steel*, Brother Oswald, Jerry Douglas, Bud Tutmarc *Sacred Steel*, David Lindley, Eddie Alkire *10-Str E Harp*, Billy Robinson *10-Str C6*, Bill Leavitt)
  2. **Automatic Non-Pedal Workspace Adaptation:**
     * **Auto-Hides the Pedal & Knee Lever Bay (`#pedalLeverBay`):** Replaces the bulky pedal bay with a sleek 1-line **Lap Steel Bar & Slant Strip**:
       `[ Straight Bar ] [ ⟋ Forward Slant (+1..+2F) ] [ ⟍ Reverse Slant (-1..-2F) ] [  Behind-Bar Pull (+1/+2) ] [ 🎛 Edit Strings (6–10) ]`
     * **Dynamic String-Count Rendering (`6, 7, 8, 9, or 10 Strings`):** The Main Fingerboard, Chord Grip Cards, Scale Pocket Cards, and Tab Writer staff dynamically render **only the exact string count `N` (`S1..S6`, `S1..S7`, `S1..S8`, `S1..S9`, or `S1..S10`)** at uniform `22px` row height!
     * **Slant-First Chord & Voice-Leading Engine:** Because non-pedal steel has `pulls: []`, the Chord Explorer and Progression Lab automatically enable **2- and 3-string Forward/Reverse Bar Slants ($\pm 1$ to $\pm 2$ frets across adjacent or 1-skip string pairs)** as first-class voicings alongside straight-bar grips.

#### 2.2 Complete Verified Lap Steel & Dobro Tuning Database (`PG_LAP_STEEL_TUNINGS`)
Grounded in historical steel tuning archives ([SteelC6th](https://steelc6th.com/tunings.htm), [S.I.T. Strings](https://sitstrings.com/blogs/news/lap-steel-tuning-chart), [Papa Dafoe's Tuning Database](https://papadafoe.com/lap-steel-tuning-database), and [Volk Media Books](https://www.volkmediabooks.com/single-arrangements-2/peelin-taters-junior-brown-c6th-tuning)), all strings are listed **High-to-Low (`S1` = thinnest treble string $\rightarrow$ `SN` = bottom string)**:

| Category | Tuning Name & Artist ("Star") Attribution | Strings | High-to-Low String Notes (`S1` $\rightarrow$ `SN`) | Musical Character & Era |
| :--- | :--- | :---: | :--- | :--- |
| **6-String Core & Dobro** | **Standard C6th (Jerry Byrd / Junior Brown 6-Str)** | `6` | `E4 · C4 · A3 · G3 · E3 · C3` | The universal "Swiss-army knife" 6-string lap steel tuning for Western Swing, Hawaiian, and Junior Brown's *Peelin' Taters*. |
| **6-String Core & Dobro** | **Dobro Open G — High Bass (Brother Oswald / Jerry Douglas)** | `6` | `D4 · B3 · G3 · D3 · B2 · G2` | Standard bluegrass and country resophonic Dobro tuning (`G B D G B D` low-to-high). |
| **6-String Core & Dobro** | **Blues & Slide Open D (Duane Allman / Old-Time Dobro)** | `6` | `D4 · A3 · F#3 · D3 · A2 · D2` | Deep, resonant root-fifth-third tuning (`D A D F# A D` low-to-high) for blues, gospel, and Weissenborn. |
| **6-String Core & Dobro** | **Open E Slide & Rock (David Gilmour / Derek Trucks)** | `6` | `E4 · B3 · G#3 · E3 · B2 · E2` | Brighter whole-step-up cousin of Open D (`E B E G# B E` low-to-high). |
| **6-String Core & Dobro** | **C6th / A7th Hybrid (Jerry Byrd / Andy Volk 6-Str)** | `6` | `E4 · C4 · A3 · G3 · E3 · C#3` | Swaps bottom `C` to `C#` so strings `1–5` give `C6` and strings `2–6` give a dominant `A7` or `A9` without moving the bar. |
| **6-String Core & Dobro** | **A6th Western Swing (Vance Terry 6-Str)** | `6` | `E4 · C#4 · A3 · F#3 · E3 · C#3` | Fat, warm Western Swing 6th tuning pitched 3 semitones below high-G C6. |
| **6-String Core & Dobro** | **Sol Hoʻopiʻi / Bud Tutmarc C# Minor ("Sacred Steel" Roots)** | `6` | `E4 · C#4 · G#3 · E3 · B2 · E2` | Invented by Sol Hoʻopiʻi in 1929 and popularized by Bud Tutmarc; gives `C#m` on top and a booming `E` major/octave on the bottom. |
| **6-String Core & Dobro** | **Sol Hoʻopiʻi / Dick McIntire F# Minor 9th** | `6` | `E4 · C#4 · G#3 · E3 · A#2 · F#2` | Two tunings in one: `C#m` on `S1–S4` and a lush `F#9` / `F#m9` strum across all 6 strings. |
| **6-String Core & Dobro** | **Bill Leavitt Jazz Diminished 9th (`C9/C#`)** | `6` | `D4 · C4 · Bb3 · G3 · E3 · C#3` | Berklee educator Bill Leavitt's close-interval modern jazz tuning featuring built-in `Gm6`, `C9`, and `C#°7` voicings. |
| **7-String Setups** | **Jerry Byrd 7-String Rickenbacher C6th (High G)** | `7` | `G4 · E4 · C4 · A3 · G3 · E3 · C3` | Adds the high `G4` on String 1 for a close-voiced major triad on the top 3 strings. |
| **7-String Setups** | **Jerry Byrd 7-String C Diatonic** | `7` | `E4 · C4 · B3 · A3 · G3 · F3 · E3` | Jerry Byrd's famous 1960 scale tuning (heard on Ferlin Husky's *"Next to Jimmy"*), packing a full diatonic scale under a straight bar. |
| **7-String Setups** | **David Lindley 7-String Open G** | `7` | `G4 · D4 · B3 · G3 · D3 · G2 · D2` | Extended 7-string modal/major tuning with a soaring high `G4` treble string. |
| **7-String Setups** | **Bobby Koefer 7-String Cm6 Western Swing** | `7` | `G4 · Eb4 · C4 · A3 · G3 · Eb3 · A2` | Minor 6th / diminished swing neck for dark jazz-swing horn voicings. |
| **8-String Star Setups** | **Joaquin Murphey C6th / A7th (`Spade Cooley` Lead)** | `8` | `E4 · C4 · A3 · G3 · E3 · C#3 · A2 · B2` | Joaquin Murphey's legendary Hollywood Western Swing tuning with `C#` on `S6` and a re-entrant `B2` on `S8` yielding `A9` and `C6` in one grip. |
| **8-String Star Setups** | **Joaquin Murphey D9th (Root Omitted / `C6/D9`)** | `8` | `E4 · C4 · A3 · G3 · E3 · C3 · A2 · F#2` | Puts a low `F#2` (the 3rd of `D9`) on `S8` beneath a `C6` core for instant 9th-chord bebop flights. |
| **8-String Star Setups** | **Speedy West / Don Helms Classic E13th** | `8` | `G#4 · E4 · C#4 · B3 · G#3 · E3 · D3 · B2` | The bright, hard-driving country & swing tuning heard on Hank Williams and Speedy West & Jimmy Bryant records (Speedy also pulled `S4` `A#→B`). |
| **8-String Star Setups** | **Junior Brown 8-String *Guit-Steel* C13th** | `8` | `G4 · E4 · C4 · A3 · G3 · E3 · C3 · Bb2` | Combines a high `G4` on `S1` with a dominant `Bb2` on `S8` so `A` (`S4`) + `Bb` (`S8`) form a roaring `C13` under a straight bar. |
| **8-String Star Setups** | **Jerry Byrd Classic 8-String C6th / A7th** | `8` | `E4 · C4 · A3 · G3 · E3 · C#3 · C3 · A2` | Keeps both `C#3` (`S6`) and `C3` (`S7`) so you never lose the low `C` root while gaining the `A7` passing chord. |
| **8-String Star Setups** | **Herb Remington / Cindy Cashdollar 8-String A6th** | `8` | `E4 · C#4 · A3 · F#3 · E3 · C#3 · A2 · F#2` | The cornerstone Texas Playboys / Asleep at the Wheel Western Swing tuning (*"Remington Ride"*, *"Sweetnin'"*). |
| **8-String Star Setups** | **Noel Boggs 8-String E13th** | `8` | `E4 · C#4 · G#3 · F#3 · D3 · B2 · G#2 · E2` | Places the 9th (`F#3`) and `b7` (`D3`) right in the middle strings (`S4–S5`) for velvety lush 13th chord grabs. |
| **8-String Star Setups** | **Leon McAuliffe 8-String E13th** | `8` | `E4 · C#4 · B3 · G#3 · F#3 · D3 · G#2 · E2` | *"Panhandle Rag"* & *"Steel Guitar Rag"* master tuning with full `E6` on top and `E7/E9` in the middle. |
| **8-String Star Setups** | **Jerry Byrd / Hawaiian Classic 8-String B11th** | `8` | `E4 · C#4 · A3 · F#3 · D#3 · B2 · F#2 · B1` | Iconic Hawaiian tuning (*"Sand"*, *"Estrellita"*) stacking `A6`, `F#m7`, and `B9/B11` with a deep `B1` boom string. |
| **8-String Star Setups** | **Kayton Roberts C6th with Low Octave A (`Hank Snow`)** | `8` | `E4 · C4 · A3 · G3 · E3 · C#3 · A2 · A1` | Features a sub-octave `A1` on `S8` for Kayton's signature "thump" bass style plus behind-the-bar `C→C#` pulls on `S2`. |
| **9-String Setups** | **Western Swing 9-String C13th (`C6 + A7 + Bb`)** | `9` | `G4 · E4 · C4 · A3 · G3 · E3 · C#3 · C3 · Bb2` | Unites the high `G4` (`S1`), middle `C#3` (`S7`), `C3` (`S8`), and low `Bb2` (`S9`) so every 6th, 7th, 9th, and 13th grip is available without retuning. |
| **9-String Setups** | **Hawaiian & Swing 9-String E13th (`High G# + F#9`)** | `9` | `G#4 · E4 · C#4 · B3 · G#3 · F#3 · E3 · D3 · B2` | Combines the Don Helms high-`G#` top with the Leon McAuliffe `F#` 9th in the center. |
| **10-String Non-Pedal** | **Billy Robinson 10-String Extended C6th (*"Crazy"*)** | `10` | `D4 · G4 · E4 · C4 · A3 · G3 · E3 · C3 · A2 · F2` | Standard 10-string C6th intervals played non-pedal with dramatic multi-string bar slants and behind-the-bar `S1` pulls. |
| **10-String Non-Pedal** | **Tom Morrell 10-String Western Swing E13th** | `10` | `G#4 · F#4 · E4 · C#4 · B3 · G#3 · F#3 · E3 · D3 · E2` | Close-voiced `F#4/G#4` top strings over a rich 10-string `E13` spread. |
| **10-String Non-Pedal** | **Eddie Alkire 10-String "E Harp" (Half-Chromatic / Diatonic)** | `10` | `E4 · C#4 · B3 · A3 · G#3 · G3 · F#3 · F3 · E3 · C#3` | Cluster-tuned chromatic/diatonic layout enabling rapid harp-like cascades and complex jazz chords under a straight bar. |

### Item 3: Fix Harmonized Scale "Voicing Cards" Inversion Naming Bug (`Scales` Mode)

* **Root Cause on Live Site:** In `Scales` $\rightarrow$ `🎹 4-Str Harmonized`, the inversion labeler currently inspects the note on the lowest string index (`notes[0]`, e.g., String 2 `E4`) or highest string index without sorting by **actual sounding MIDI pitch**. On C6 (`S1=D4, S2=G4, S3=E4, S4=C4, S5=A3...`) and E9 (`S1=F#4, S2=D#4, S3=G#4, S4=E4...`), string numbers are **re-entrant** (not strictly ordered in pitch from `S1` to `S10`), and higher string numbers (`S5` vs `S2`) are lower in pitch!
* **Exact Code Fix (`getTrueVoicingInversion`):**

```javascript
/**
 * Computes true chord inversion by finding the lowest SOUNDING pitch (minimum MIDI note),
 * never relying on string number index (which fails on re-entrant E9/C6/Lap Steel tunings).
 * @param {Array<{stringNumber: number, midiPitch: number, pitchClass: number}>} voicingNotes
 * @param {number} chordRootPc - Pitch class (0..11) of the chord's harmonic root
 * @param {Array<number>} chordTemplateIntervals - e.g. [0, 4, 7, 9] for 6th, [0, 4, 7, 11] for Maj7
 */
export function getTrueVoicingInversion(voicingNotes, chordRootPc, chordTemplateIntervals) {
  if (!voicingNotes || voicingNotes.length === 0) return 'Root Pos';

  // Sort strictly by sounding MIDI pitch ascending (lowest frequency first)
  const sortedByPitch = [...voicingNotes].sort((a, b) => a.midiPitch - b.midiPitch);
  const bassNote = sortedByPitch[0];
  const bassIntervalFromRoot = ((bassNote.pitchClass - chordRootPc) % 12 + 12) % 12;

  if (bassIntervalFromRoot === 0) return 'Root Pos';
  if (bassIntervalFromRoot === 3 || bassIntervalFromRoot === 4) return '1st Inv (3rd in Bass)';
  if (bassIntervalFromRoot === 6 || bassIntervalFromRoot === 7) return '2nd Inv (5th in Bass)';
  if (bassIntervalFromRoot === 9 || bassIntervalFromRoot === 10 || bassIntervalFromRoot === 11) {
    // Distinguish 6th vs 7th in the bass
    const suffix = bassIntervalFromRoot === 9 && chordTemplateIntervals.includes(9) ? '6th in Bass' : '7th in Bass';
    return `3rd Inv (${suffix})`;
  }
  return `Slash / Ext in Bass`;
}
```

### Item 4: Full-Neck Dimmed Scale Degrees Across Frets `0–24` in `Scales` Mode

* **Root Cause on Live Site:** When `🎶 2 & 3-Str Tracks` or `🎹 4-Str Harmonized` is active on `https://pedalgogue.mickholdsworth.com`, the fretboard renderer clears all fretboard cells and *only* paints the 7 or 8 discrete positions in the calculated step sequence (`Step 1` through `Step 7/8`). Any diatonic scale degrees or harmonized pairs sitting **below the root fret** (e.g., `vii°7` or `vi6` at Frets 1–4 when the root is at Fret 5) or **above the final step** (Frets 15–24) vanish completely.
* **Fix (`renderFullNeckScaleContextWithActiveTrack`):**
  1. **Base Layer (All Frets `0–24` across the Selected String Set—or all strings if `[Show All Strings]` is toggled):** Compute every fret `0..24` on the active strings whose open or active-pedal pitch belongs to the selected scale (including the `♭6` passing degree in Barry Harris 6th-Diminished mode). Render these as **Dimmed Context Badges (`opacity: 0.28; filter: saturate(0.65)`)** displaying their exact scale degree (`1, 2, 3, 4, 5, ♭6, 6, 7`) and note name.
  2. **Middle Layer (Full Diatonic / Harmonized Track Extended Across `0–24`):** Extend the harmonized pair/voicing generator both **downward to Fret 0** (steps `-3, -2, -1` before the root) and **upward to Fret 24** (octave continuation steps `+8, +9, +10`). Render pre-root and post-octave track grips at `opacity: 0.42` with a dashed border (`1px dashed rgba(251, 191, 36, 0.45)`).
  3. **Foreground Layer (Active Step `1..8`):** Render the currently selected step at `opacity: 1.0; transform: scale(1.1)` with a solid gold/cyan halo.

### Item 5 & Item 12: Purge Vestigial Controls & Radically Declutter `Picking Drills` and `Progression Lab`

* **Live Audit Finding:** Currently, switching to `Picking Drills` or `Progression Lab` leaves the `Chord Explorer` Root/Quality selector bar (`C..B`, `Maj..m7b5`, `🔍 Fret Lookup`) and the middle `Roles & Tuning` strip permanently visible. In `Picking Drills`, 6 stacked bars sit above the actual drill card!
* **Mode-Scoped Chrome Visibility Matrix (`syncModeChromeVisibility`):**

| UI Region / Bar | `Chords` | `Scales` | `Grip Lab` | `Progression` | `Picking Drills` | `Trainer` | `Chart Writer` | `Tab Writer` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Chord Root / Quality / `🔍 Fret Lookup` Bar** | **SHOW** | HIDE | HIDE | HIDE | **HIDE** | HIDE | HIDE | HIDE |
| **Middle `Roles & Tuning` Strip (`3 Interval Roles...`)** | **HIDE** | **HIDE** | **HIDE** | **HIDE** | **HIDE** | **HIDE** | **HIDE** | **HIDE** |
| **Main Fretboard Cabinet** | Expanded | Expanded | Expanded | Expanded (Slim) | **Auto-Collapsed** (`[▼ Show Neck]`) | Expanded (Slim) | **Auto-Collapsed** | Expanded (Slim) |
| **Pedal & Knee Lever Bay** | Expanded | Expanded | Expanded | Compact Strip | **Auto-Collapsed** | Expanded (Quiz-Safe) | **Auto-Collapsed** | Compact Strip |
| **Fretboard Header `+ Tab ▾` / `🔊 Strum`** | Show | Show | Show | Show | **Hide** | Hide in Quiz | Hide | Show |

* **Result in `Picking Drills`:** The moment the user clicks `Picking Drills`, the Chord Bar and Roles Bar disappear and the Fretboard/Pedal Bay fold into a single slim header pill (`[ ▼ Show Fretboard Reference ]`). The `Picking Drills` workout timer, metronome, and `T · I · M` roll card move **380px higher up the screen**, sitting right below the primary mode bar!

### Item 6: 1-Click Toggle to Turn Tooltips OFF (`[ 💬 Tips: ON / OFF ]`)

* Add a compact icon-pill **`[ 💬 ]`** (with tooltip `"Tooltips: ON — Click to mute hover tips"`) in the Global Header right beside `?`, and mirror it as a labeled switch (`Show Hover & Long-Press Tooltips`) inside `⚙ Studio Options`.
* When toggled `OFF`:
  * Sets `localStorage.setItem('pg_tooltips_enabled', '0')` and adds `document.body.dataset.tooltips = 'off'`.
  * `#pgSmartTooltip` immediately hides and ignores all `pointerover` / `pointerdown` events (except when the user explicitly clicks the `?` Handbook button).
  * Fires a quick confirmation toast: `💬 Hover tooltips muted (re-enable anytime in Header or ⚙ Settings)`.

### Item 7: Built-In Metronome Click & Count-In for `Chart Writer` Playback

* **UI Addition in `Chart Writer` Transport Bar:** Right next to `▶ Play` and the `4/4 · 76 BPM` pill, add:
  * **`[ 🔔 Click ]`** toggle pill (lights up amber when active; persisted in `localStorage`).
  * **`[ 1·2·3·4 Count-In ]`** toggle pill (optional 1-bar count-in before Measure 1 starts).
* **WebAudio Lookahead Metronome Scheduler (`chartMetronomeEngine`):**
  * Uses the WebAudio hardware clock (`audioCtx.currentTime` with a `25ms` lookahead timer) so clicks never drift even during heavy DOM updates.
  * Synthesizes a woody, non-fatiguing studio click:
    * **Downbeat (Beat 1):** Short triangle-wave burst (`1150 Hz` $\rightarrow$ `680 Hz` pitch drop over `18ms`) + visual gold pulse on the active chart bar's border.
    * **Sub-beats (Beats 2, 3, 4):** Crisp woodblock click (`780 Hz` over `14ms`).

### Item 8: Fix / Prune `🗖 Maximize Sheet` Across Modes

1. **In `Picking Drills`:** **Remove the `🗖 Maximize Sheet` button completely.** Because Item 12 already removes the vestigial bars and auto-folds the Fretboard/Pedal Bay upon entering `Picking Drills`, the workout card already commands the full viewport height naturally, and the existing `[ ⚙ Drill Setup ▲/▼ ]` toggle directly controls the setup drawer.
2. **In `Chart Writer` & `Tab Writer`:** Rename `🗖 Maximize Sheet` / `🗖 Maximize` to **`[ ⛶ Stand Mode ]`** (and bind to keyboard shortcut `F` or `Esc` to exit). Clicking it applies `body.is-stand-fullscreen`, which:
   * Hides the Global Header, Mode Navigation Bar, Fretboard Cabinet, and Pedal Bay (`display: none`).
   * Pins a ultra-slim floating corner pill (`[ ▶ Play ] [ 🔔 Click ] [ ✕ Exit Stand Mode (Esc) ]`) at the top-right of the viewport so the NNS Chart or Tablature Sheet fills **100% of the tablet/music-stand screen**.

### Item 9: Universal Context-Sensitive Right-Click Menu (`#pgContextMenu`) & Horizontal Integration

* **Why This Transforms the Workflow:** Instead of hunting through top toolbars or sub-menus to send a chord, note, or bar from one mode to another, right-clicking (or two-finger tapping on iPad/tablet) any musical object opens a crisp, keyboard-navigable **Studio Context Menu (`#pgContextMenu`)** tailored to the exact element under the cursor:

#### Context Menu Matrix Across All 5 Interactive Surfaces

| Right-Clicked Surface | Context Header Shown at Top of Menu | Context-Sensitive Actions (Horizontal Integration & Power Tools) |
| :--- | :--- | :--- |
| **1. Fretboard Cell `(String S, Fret F)`** | **`S4 · Fret 7 — Note: G4 (P5)`** | • `🔊 Pluck Note` / `🔊 Strum Active Grip at Fret 7`<br>• `🧪 Send Active Grip to Grip Lab`<br>• `🔍 Scan All Chords at Fret 7 (Reverse Lookup)`<br>• `🎼 Stamp Note/Grip to Tab Writer (Current Beat)`<br>• `📋 Stamp Grip to Chart Writer...`<br>• `🔇 Mute / Unmute String S4`<br>• `🎯 Lock Bar @ Fret 7` |
| **2. Chord Grip Card or Scale Pocket Card** | **`C Maj7 — Fret 7 · P5+P6 (S3·4·5·6)`** | • `🔊 Audition Grip on Main Fingerboard`<br>• `⛓️ Append to Progression Lab (+ Prog)`<br>• `🎼 Stamp to Tab Writer (+ Tab)`<br>• `📋 Stamp to Chart Writer Bar... (+ Chart)`<br>• `🧪 Open & Tweak in Grip Lab`<br>• `📌 Add to Grip Comparison Queue`<br>• `🔗 Copy Direct Share Link to This Grip` |
| **3. Progression Lab Step Card (`Step #K`)** | **`Step 3: Am7 (Fret 7 · P5+P6)`** | • `🔄 Swap Voicing (Cycle Closest Grips at Fret 7)`<br>• `🔒 Lock Grip Position for Voice-Leading`<br>• `🧪 Edit Notes in Grip Lab`<br>• `➕ Insert Passing Chord / Triton Sub Before Step`<br>• `➕ Duplicate Step` / `🗑 Delete Step`<br>• `🎼 Send Entire Progression to Tab Writer`<br>• `📋 Send Entire Progression to Chart Writer` |
| **4. Chart Writer Measure (`Bar #M`)** | **`Measure 5 — 4 (C Major · 4/4)`** | • `🪄 Choose Custom Steel Grip for This Bar...`<br>• `🎼 Stamp Tab Lick / Kickoff to This Bar...`<br>• `🔮 Suggest Turnaround / Pivot Cadence Here`<br>• `➗ Split Bar (2 Chords)` / `💎 Toggle Diamond Hold`<br>• `➕ Insert Bar Before` / `➕ Duplicate Bar` / `🗑 Delete Bar` |
| **5. Tab Writer Beat Column (`Bar #M, Beat #B`)** | **`Bar 2 · Beat 3 (Quarter Note)`** | • `🔄 Morph Beat (Find Alternate Fret/Pedal Positions)`<br>• `🧪 Inspect Beat Voicing in Grip Lab`<br>• `📋 Stamp Selected Measure(s) to Chart Writer...`<br>• `🎸 Apply Articulation: [ Slide | Bend | Release | Tie ]`<br>• `✂ Copy Beat` / `📋 Paste Beat` / `➕ Insert Rest`<br>• `🗑 Clear Beat Notes (Del)` |

### Item 10 & Item 11: `Grip Lab` Cleanup & Implied Bass Chord Identification Fix (`C# + E` over `A` Bass $\rightarrow$ `A Major`)

1. **Remove Arbitrary Quick Grip Selector Pills (Item 10):**
   * Delete the `3-STR TRIADS: S3·4·5, S4·5·6, S5·6·8` and `4-STR VOICINGS: S3·4·5·6, S3·5·6·8` button strip from `#gripLabWorkbench`.
2. **Fix Implied Bass Chord Identification (`C# + E` over `A` Bass $\rightarrow$ `A Major`, Item 11):**
   * **Why It Failed on Live Site:** When the user selects only 2 notes on the fretboard (`C#` and `E`) and chooses `A` in `🎸 Implied Bass`, the current analyzer runs `identifyChord([C#, E])` *first*—which sees only a 2-note interval (`M3` + `P5` of `A`, or `m3` of `C#m`) and outputs a fallback string `A (Rootless P5 - M3 over A)` instead of recognizing that `{A (Bass), C#, E}` is a complete **`A Major` (`A`)** triad!
   * **Exact Algorithmic Fix (`identifyGripWithImpliedBass`):**

```javascript
/**
 * Identifies both the standalone neck grip AND the composite chord formed when
 * an Implied Bass note is active (so C# + E on the neck over an A bass is
 * immediately identified as "A Major (1 - 3 - 5)"!).
 */
export function identifyGripWithImpliedBass(selectedNeckNotes, impliedBassPc = null) {
  const neckPcs = [...new Set(selectedNeckNotes.map(n => ((n.midiPitch % 12) + 12) % 12))];
  if (neckPcs.length === 0) return { primaryName: 'No notes selected', candidates: [] };

  // When Implied Bass is selected, merge the bass pitch class as the locked root/bass
  // BEFORE running triad, 7th, 6th, and extended chord template matching!
  if (impliedBassPc !== null && impliedBassPc !== undefined) {
    const combinedPcs = [...new Set([impliedBassPc, ...neckPcs])];
    // 1. Test full chord templates rooted directly on impliedBassPc (e.g. {A, C#, E} -> A Major!)
    const rootedMatches = matchChordTemplatesForRoot(impliedBassPc, combinedPcs, {
      allowRootlessOnNeck: true,
      neckNoteCount: selectedNeckNotes.length
    });
    // 2. Also compute what the neck notes alone are (e.g. "C# + E dyad (3rd & 5th of A)")
    const standaloneMatches = matchAllRoots(neckPcs);

    if (rootedMatches.length > 0) {
      const best = rootedMatches[0]; // e.g., { name: 'A Major', symbol: 'A', formula: '1 · 3 · 5', neckRoles: '3 · 5 over A Bass' }
      return {
        primaryName: `${best.symbol} (${best.name})`,
        subtitle: `Neck plays ${best.neckRoles} + Implied ${NOTE_NAMES[impliedBassPc]} Bass → Complete ${best.symbol} (${best.formula})`,
        candidates: [...rootedMatches, ...standaloneMatches]
      };
    }
  }

  // Standard neck-only identification (when Implied Bass is None)
  return matchAllRootsWithInversions(selectedNeckNotes, neckPcs);
}
```

### Item 13: Upgrade `Ear Trainer` Multi-Timbre Synth Engine (Distinct Physical & Harmonic Models)

* **Why All 9 Timbres Sound the Same Today:** Currently, changing `🔊 Timbre` in `Trainer` (`Pedal Steel`, `Grand Piano`, `Upright Piano`, `Rhodes EP`, `Clean Guitar`, `Harpsichord`, `Concert Harp`, `Strings Arco`, `Strings Pizz`) routes every choice to the exact same single-oscillator WebAudio note generator.
* **Solution — Prune to 6 Distinct, Authentic WebAudio Instrument Synthesizers (`PG_SYNTH_PATCHES`):**
  Replace the 9 identical options with **6 unmistakably distinct instrument synthesis topologies**:

| Timbre Option | Synthesis Architecture (`WebAudio API`) | Envelope (`A / D / S / R`) & Filter | Sonic Signature |
| :--- | :--- | :--- | :--- |
| **1. `Pedal Steel` (Default)** | Custom `PeriodicWave` (strong 2nd, 3rd, 4th, 6th overtones modeling a bridge single-coil pickup) + subtle delayed `5.5 Hz` LFO bar vibrato (`±4 cents` after `280ms`). | `A: 18ms, D: 900ms, S: 0.55, R: 450ms` + warm `2.8 kHz` low-pass | Singing, mid-forward steel sustain with natural changer bloom. |
| **2. `Grand Piano`** | Dual detuned oscillators (`±1.8 cents`) + hammer-strike transient noise burst (`8ms` bandpass at `3.2 kHz`) + dynamic low-pass filter that closes from `4.5 kHz` to `900 Hz` as the note decays. | `A: 4ms, D: 650ms, S: 0.12, R: 320ms` (percussive piano decay) | Crisp hammer attack with natural acoustic string darkening. |
| **3. `Rhodes EP`** | **2-Operator FM Synthesis:** Carrier (`1×` fundamental sine) modulated by a `14×` metallic "tine" modulator (fast `90ms` decay) + `1×` warm "tonebar" modulator + stereo `3.8 Hz` tremolo pan. | `A: 5ms, D: 800ms, S: 0.25, R: 380ms` | Bell-like Fender Rhodes tine chime over a warm fundamental. |
| **4. `Drawbar Organ` (`B3`)** | Additive 5-drawbar Hammond synthesis (`16'`, `8'`, `5⅓'`, `4'`, `2⅔'` sine harmonics) + key-click transient + `6.2 Hz` rotary Leslie chorus modulation. | `A: 8ms, D: 10ms, S: 0.95, R: 40ms` (zero decay while held!) | Sustaining organ pad—ideal for hearing pure vertical intervals in ear training. |
| **5. `Acoustic Guitar / Dobro`** | Pluck waveguide approximation: Sawtooth + Triangle pair through a steep `12 dB/oct` low-pass filter envelope (`5.2 kHz` $\rightarrow$ `650 Hz` in `140ms`) + body resonance peaking filter at `220 Hz`. | `A: 3ms, D: 480ms, S: 0.08, R: 240ms` | Snappy plucked string transient with woody acoustic decay. |
| **6. `Warm Strings (Arco)`** | 3 detuned sawtooth oscillators (`-7, 0, +7 cents`) through a warm `1.6 kHz` low-pass filter with a slow bowed swell attack. | `A: 220ms, D: 300ms, S: 0.85, R: 550ms` | Lush, non-percussive bowed string section for harmonic dictation. |

### Item 14: Lifetime Overall Proficiency % Per Module + `[ 🗑 Clear Records ]` Dialog in `Trainer`

1. **Persistent Per-Module Lifetime Ledger (`localStorage` key `pg_trainer_lifetime_v1`):**
   * For every module ID (`noteRadar`, `stringTarget`, `copedentPulls`, `nameInterval`, `gripAnatomy`, `gripChordId`, `chordInput`, `staffToTab`, `sameFretPivots`, plus each Ear Training chapter), store:
     ```json
     {
       "attempts": 142,
       "correct": 125,
       "totalResponseMs": 298200,
       "lastPlayedAt": 1793540000000
     }
     ```
   * **Lifetime Proficiency Score Formula:**
     $$\text{Proficiency \%} = \text{round}\left(\frac{\text{correct}}{\text{attempts}} \times 100\right)$$
     *(Displays `—` if `attempts === 0`, or e.g. **`88%`** `(125/142)` once $\ge 1$ question has been answered).*
2. **Visual Proficiency Badges on Every Module Card & Trainer Header:**
   * On every module launch card in `Trainer`, render a top-right **Lifetime Proficiency Pill** color-coded by mastery tier so the player can spot their weakest and strongest skills at a glance:
     * **Emerald (`85%–100%`):** Strong mastery (`background: rgba(16, 185, 129, 0.16); color: #34d399`)
     * **Amber (`65%–84%`):** Developing (`background: rgba(245, 158, 11, 0.16); color: #fbbf24`)
     * **Coral (`< 65%`):** Needs Woodshedding (`background: rgba(244, 63, 94, 0.18); color: #fb7185` + subtle `⚡ Focus Area` tag on the lowest-scoring module!)
   * In the `Trainer` header bar, display **`Overall Proficiency: 82% (410 Qs)`** right beside **`[ 🗑 Clear Records ]`**.
3. **`[ 🗑 Clear Records ]` Button & `"Are You Sure?"` Confirmation Dialog:**
   * Clicking `[ 🗑 Clear Records ]` opens a compact, unmistakable confirmation modal (`#pgClearRecordsModal`):
     * **Title:** `Clear Trainer Proficiency Records?`
     * **Scope Radio Options:**
       * `(•) Reset Current Track Only (Applied Steel)`
       * `( ) Reset All Trainer & Ear Training Records`
     * **Buttons:** **`[ Cancel ]`** and **`[ 🗑 Yes, Clear Records ]`** (which wipes the selected keys in `pg_trainer_lifetime_v1`, re-renders all module cards to `—`, and fires a toast: `✓ Trainer proficiency records cleared`).

### Item 15: Surface MIDI Input (`🎹 MIDI`) & 1-Click Permalink Shareability (`🔗 Share`) Without Clutter

1. **Global Header `[ 🎹 MIDI ]` Status & Quick-Popover Pill:**
   * Move MIDI out of hiding in the `⚙` Settings drawer and place a compact **`[ 🎹 MIDI ]`** pill in the Global Header (right beside `🔊 Synth`).
   * **Zero-Config WebMIDI Auto-Detection:** On page load, if `navigator.requestMIDIAccess` detects a connected USB/Bluetooth MIDI keyboard or guitar controller, the pill automatically lights up with an emerald dot (`[ 🎹 MIDI · Connected ]`) and fires a 1-line toast (`🎹 MIDI Connected: Tap keys to light up the steel neck or enter chords/tab`).
   * **Clicking `[ 🎹 MIDI ]`** opens a compact floating popover (never a full page):
     * **MIDI Input Device Selector** (`All Inputs` or specific device)
     * **MIDI Action Mode:** `Light Up Neck & Grip Lab` | `Step-Enter into Tab Writer` | `Answer Trainer Quizzes`
     * **Quick shortcut:** `[ 📁 Convert .MID File to Steel Tab ➔ ]`
2. **Universal 1-Click Permalink Sharing (`[ 🔗 Share ]` in Global Header + Context Menus):**
   * Place a **`[ 🔗 Share ]`** button in the Global Header (and inside the right-click context menu of every Chord Card, Scale Track, Progression, NNS Chart, and Tab arrangement).
   * **How State Permalinks Work (`?s=<compressedBase64Url>`):**
     * Clicking `[ 🔗 Share ]` serializes the exact active context (`mode`, `tuning/copedent`, `root/scale/chord`, `selectedGrip`, `progressionSteps`, `nnsChartData`, or `tabDocument`) into a URL-safe LZ/Base64 parameter (`https://pedalgogue.mickholdsworth.com/?s=...`), updates `window.history.replaceState` so the browser address bar matches, copies the link to the clipboard, and triggers an **Actionable Studio Toast**:
       > `🔗 Permalink copied! Anyone opening this link will load your exact C6 Tuning + Tab Arrangement.`
