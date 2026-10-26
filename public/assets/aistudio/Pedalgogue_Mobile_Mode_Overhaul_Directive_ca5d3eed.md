# Pedalgogue — Comprehensive Mobile Mode Overhaul Directive

**Target Application:** [Pedalgogue Live Suite](https://pedalgogue.mickholdsworth.com/)  
**Reference Artifacts:** [Pedalgogue HTML/JS Core Source](https://drive.google.com/file/d/1yLLhGEpO4D4uWo6AUqix3gDV6J-PGfzn/view?usp=drivesdk) · [Pedalgogue UI & Copy Audit](https://docs.google.com/document/d/118k-u7pHEUrvttJ4_NgBQvw2CL8bueH-CKUJfpqi-p0/edit?usp=drivesdk&ouid=110147681088193683983) · [Pedalgogue Trainer Mode Specification](https://docs.google.com/document/d/10UgkCT392YtMfQjWBa4L2AFpDGpd3I4rrhRhqmygnm0/edit?usp=drivesdk&ouid=110147681088193683983)  
**Objective:** Engineering and UX directive to transform [Pedalgogue](https://pedalgogue.mickholdsworth.com/) from a desktop-first multi-panel workstation with bolt-on mobile toggles into a cohesive, thumb-ergonomic, zero-overflow mobile and tablet experience across portrait (`360px–430px`), landscape (`667px–932px`), and music-stand tablet (`768px–1024px`) viewports.

## 1. Executive Diagnostic: Why Current Mobile Mode Breaks Down

The existing mobile implementation in [Pedalgogue](https://pedalgogue.mickholdsworth.com/) and [pedalgogue_c6_e9_u12_pedal_steel_explorer.html](https://drive.google.com/file/d/1yLLhGEpO4D4uWo6AUqix3gDV6J-PGfzn/view?usp=drivesdk) (`appState.isMobileMode`, `#mobileNeckControlBar`, `#mobileBaySwitcherBar`, and `#mobilePedalDock`) introduces smart pedal steel concepts—such as a 5/6-fret touch pocket, a vertical neck transpose, one-thumb pedal combo macros, and a 3-bay switcher—but fails in practice due to seven systemic architectural flaws:

| System Layer | Current Implementation & Live Behavior | Root-Cause Mobile Defect | Severity |
| :--- | :--- | :--- | :--- |
| **1. Viewport & Mode State Desync** | `isMobileMode` initializes once on load (`window.innerWidth < 768`), while `#mobilePedalDock` renders at `< 1024px` (`lg:hidden`). No `resize` or `matchMedia` listener updates `isMobileMode`. | Rotating a phone or resizing a tablet leaves `isMobileMode`, `fbMaxFret`, and `mobileFretboardMode` out of sync. Worse, `html.mobile-mode body { padding-bottom: 13.5rem }` only applies when `mobile-mode` is active, so when `mobile-mode` is off on `<1024px` screens, `#mobilePedalDock` still renders and occludes the bottom `160px` of content. | **CRITICAL** |
| **2. Destructive Dock Close Action** | Clicking `×` (`#btnMobileDockHide`) executes `appState.mobileDockForceVisible = false; appState.isMobileMode = false;`. | Closing the bottom pedal dock to see occluded cards silently disables Mobile Mode globally, reverting the neck to a 24-fret desktop table and expanding all 3 bays simultaneously. | **CRITICAL** |
| **3. Top-of-Screen Chrome Stack** | 4 stacked rows above the neck: Header (`C6/E9/U12` + 8 tabs + utilities), Status Bar (`C6 (10-Str)...`), Workspace Module Banner (`Drag any module...`), and `KEY / ROOT` bar. | Consumes `240px–310px` (35–45% of a portrait phone viewport) before the user even sees Fret 0 of the neck. | **HIGH** |
| **4. Split Viewport Disconnect** | Fretboard sits at the very top of `<main>`, while interactive results (`Available Grips`, `Scale Pockets`, `Progression Slots`, `Tab Writer Grid`) render `800px–1,600px` below. | Tapping a chord grip card, progression step, or scale pocket down the page updates the fretboard completely out of view; tapping the fretboard in `Tab Writer` enters notes into a score staff scrolled far off-screen. | **CRITICAL** |
| **5. Fretboard Touch & Layout Flaws** | Three mobile views (`6F Touch Pocket`, `Vertical Neck`, `Full Scroll`) use static `<table>` cells with immediate `onclick` firing and rigid column sizing. | `Vertical Neck` hard-caps at Fret 15 (`Math.min(15, appState.fbMaxFret)`) and crushes 12 strings (`U12`) + Fret header into `26px` columns without a sticky header. `Full Scroll` triggers accidental note auditions when horizontally swiping. `Touch Pocket` lacks swipe-to-pan and clips `BOTH` (`Note + Role`) pills. | **HIGH** |
| **6. Sub-44px Touch Targets** | Mode buttons, fret jumpers, inversion pills (`py-0.5 text-[9px]`), and bottom dock 7/8-column tabs (`py-1 text-[10px]`) measure `18px–28px` tall. | Violates WCAG 2.1 target size (`44px × 44px` minimum), causing constant mis-taps during live practice with fingerpicks and bar in hand. | **HIGH** |
| **7. Unresponsive Modals & Tables** | `Copedent Studio` (`min-w-[620px]`), `Chart Writer` (17 toolbar buttons), and `Trainer` answer + feedback stacks exceed mobile screen bounds. | Modals overflow horizontally or get buried under the mobile OS virtual keyboard when editing semitone pull inputs or chart chords. | **HIGH** |

## 2. Global Responsive Architecture & State Overhaul Directive

### 2.1 Replace Manual `MOBILE: ON/OFF` Toggle with Reactive Breakpoint + Layout Modes

1. **Reactive Viewport Listener (`matchMedia`):**
   - Replace the one-time `window.innerWidth < 768` check with `window.matchMedia('(max-width: 767px)')` and `window.matchMedia('(max-width: 1023px)')` listeners that automatically synchronize responsive layout tiers across portrait phone (`< 640px`), landscape phone / compact tablet (`640px–1023px`), and desktop (`>= 1024px`).
2. **Repurpose Header Button as `MUSIC STAND` Mode (`isMusicStandMode`):**
   - Instead of requiring phone users to manually manage a `MOBILE: ON/OFF` switch, make mobile ergonomics automatic on `< 768px` viewports and convert `#btnToggleMobileMode` into a **Music Stand View** toggle (`Stand View`) that strips out editing chrome and locks the Fretboard + Pedal Dock + Active Workbench into a single zero-scroll viewport on any device.
3. **Decouple `#mobilePedalDock` Visibility from `isMobileMode`:**
   - Remove `appState.isMobileMode = false` from `#btnMobileDockHide`.
   - Replace the destructive `×` button on `#mobilePedalDock` with a clean **Minimize to Pill / Expand Dock** toggle (`appState.mobileDockCollapsed`). When collapsed, the dock shrinks to a single `44px` bottom transport bar (`[ C6 | ◀ F0 ▶ | Open | ▶ Strum | ▲ Pedals ]`) and dynamically updates `--pg-dock-height` on `document.documentElement` so `body { padding-bottom: calc(var(--pg-dock-height, 0px) + env(safe-area-inset-bottom, 0px)) }` never leaves dead whitespace or occluded cards.

### 2.2 Collapse Top Chrome into a Single `52px` Mobile App Bar

On viewports `< 768px`, eliminate the 4-row vertical header stack documented in the [Pedalgogue UI & Copy Audit](https://docs.google.com/document/d/118k-u7pHEUrvttJ4_NgBQvw2CL8bueH-CKUJfpqi-p0/edit?usp=drivesdk&ouid=110147681088193683983):

1. **Row 1 — Compact Sticky Top Bar (`height: 52px`):**
   - **Left:** Suit-crest icon (`♥♠♣♦`) + compact neck segmented pill (`C6 | E9 | U12`, `min-height: 38px`).
   - **Center:** Active Root & Target readout pill (e.g., `Key: C Maj · F0`) — tapping opens a slide-down **Quick Root & Harmony Sheet** so the user can change Key/Chord from anywhere on the page.
   - **Right:** Icon-only utility triggers (`🔍` Quick Find, `🔊` Synth toggle, `🎹` MIDI status indicator, `⚙️` Studio Drawer for Copedent Studio, Theme, Manual, and Layout Reset).
2. **Eliminate Row 2 & Row 3 on Mobile:**
   - Hide the redundant full-width status bar (`C6 (10-Str) · Studio Default...`) and the permanent `Workspace Modules: Drag any module header...` instruction banner.
3. **Relocate Primary Module Navigation to a Dedicated Bottom Tab Bar:**
   - Hide `#headerModeNav` on `< 768px` so top screen real estate goes immediately to the Fretboard Cabinet.

## 3. Fretboard Cabinet & Touch Ergonomics Directive

### 3.1 Sticky Split-Screen Fretboard ("Pin Neck to Top")

To solve the #1 mobile workflow failure—where tapping cards in `Chords`, `Scales`, `Progression Lab`, or `Tab Writer` updates a fretboard scrolled off-screen:

1. **Sticky Compact Neck Container:**
   - On `< 768px`, wrap the Fretboard Cabinet in a sticky container (`position: sticky; top: 52px; z-index: 30`) with a quick **Pin / Unpin (`📌`)** and **Compact / Full Strings** toggle.
   - When pinned while scrolling down through `Available Grips`, `Progression Lab`, or `Tab Writer`, automatically condense fret row heights from `36px` to `24px` (or highlight only the active grip strings) so the neck occupies `<= 32%` of viewport height while remaining live and audible above the scrolling workbench.
2. **Auto-Scroll & Pocket Sync on External Selection:**
   - Whenever any chord grip card, progression step, harmonized dyad, or scale pocket is tapped, always update `appState.highlightedFret` to the target fret (or `pk.centerFret`) and smoothly center `#fretboardScrollContainer` (`scrollTo({ left, behavior: 'smooth' })`) or shift the active Pocket window to frame the voicing.

### 3.2 Overhaul the Three Mobile Fretboard Modes (`#mobileNeckControlBar`)

| Mobile Neck View | Current Flaws in `renderMainFretboard` | Required Engineering Overhaul |
| :--- | :--- | :--- |
| **1. `Pocket` Mode (`6F Touch Pocket`)** | Static 6-fret window (`startFret` to `startFret + 5`); requires tapping `-1F`/`+1F` buttons; clips slant grips (`±2f`) at edges; truncates `BOTH` (`Pitch + Role`) pills. | **Add Horizontal Touch Swipe & Slant Framing:** Attach `touchstart`/`touchmove`/`touchend` momentum swipe handlers on `#fretboardMount` to slide `startFret` naturally by finger drag. When `activeGripOverride.isSlant` or a `5-Fret Scale Pocket` is active, automatically set `startFret = Math.min(...activeFrets)` so the entire pocket/slant fits unbroken. Stack `Note` (top, `11px bold`) over `Role` (bottom, `9px`) inside `.note-pill` when `fbView === 'both'`. |
| **2. `Vertical` Mode (`Portrait Neck`)** | Hard-capped at Fret 15 (`Math.min(15, appState.fbMaxFret)`); `U12` crams 13 columns into `375px` (`~26px/col`); `thead` scrolls out of view; string order (`S10 -> S1`) lacks an inversion option. | **Remove Fret 15 Cap & Add Sticky String Header:** Render up to `appState.fbMaxFret` (`12` or `24`). Make `vHead` sticky (`position: sticky; top: 0; z-index: 20`) so string numbers (`S12–S1`) and open tunings stay pinned while scrolling down to Fret 24. On `U12` in portrait `< 400px`, abbreviate string headers to `12..1` with pitch below (`E2`) and allow horizontal pinch-zoom or toggle between `Bass Left (S10→S1)` and `High Left (S1→S10)`. |
| **3. `Scroll` Mode (`Full Scroll`)** | `onclick` fires during horizontal touch-panning, triggering unwanted synth notes and toggling Grip Lab / Tab Writer cells. | **Touch-Slop Disambiguation & Scroll-Snap:** Track pointer travel between `pointerdown` and `pointerup`; suppress `handleCellTap` and `handleFretHeaderTap` if horizontal or vertical displacement exceeds `8px`. Add `scroll-snap-type: x proximity` on fret columns and programmatic centering when `highlightedFret` changes. |

### 3.3 Clean Up the Fretboard Action Toolbar on Mobile

- Consolidate `+ STAMP TO TAB` and `Send To v` into a single split button (`[ + Tab | ▾ ]`).
- Replace text-heavy toggle groups (`BOTH | NOTES | ROLES` and `12F | 24F`) with compact segmented icons/pills (`min-height: 36px`), and remove the helper text `Click any string cell to audition or Fret # to strum`.

## 4. Mobile Pedal Dock & 3-Bay Console Consolidation Directive

### 4.1 Redesign `#mobilePedalDock` into a Two-Tier Ergonomic Thumb Deck

Currently, `#mobilePedalDock` stacks 4 rows (`Transport`, `Individual Pedals`, `Combos`, and a `7-column Mode Switcher`), creating visual clutter and sub-standard touch targets. Restructure it into a clean **Bottom Navigation + Expandable Pedal Drawer**:

1. **Permanent Bottom Navigation Bar (`height: 56px + env(safe-area-inset-bottom)`):**
   - Use a 4-group primary navigation bar matching the suite's mental model instead of cramming 8 tiny buttons into one row:
     - **1. Explore** (`Chords` | `Scales` sub-pill switcher)
     - **2. Labs** (`Grip Lab` | `Progression Lab` sub-pill switcher)
     - **3. Practice** (`Picking Drills` | `Trainer` sub-pill switcher)
     - **4. Write** (`Chart Writer` | `Tab Writer` sub-pill switcher)
   - Each primary tab gets a full `>= 48px` height and `>= 80px` width touch zone.
2. **Floating Pedal & Transport Deck (Directly Above Bottom Nav):**
   - **Collapsed Bar (`44px` height):** Displays `[ C6/E9/U12 ]`, `[ ◀ F0 ▶ ]`, active pulls badge (`A+B` in high-contrast amber `#fbbf24`), `[ 0-UP ]`, `[ ▶ STRUM ]`, and `[ ▲ PEDALS ]`.
   - **Expanded Thumb Drawer:** Reveals two horizontal touch-scroll strips with `min-height: 44px`, `min-width: 52px` buttons:
     - **Row A — Individual Pedals & Spatial Knee Paddles:** Group knee levers spatially (`[ ← LKL | ↑ LKV | → LKR ]` and `[ ← RKL | ↑ RKV | → RKR ]`) with high-contrast raise (`#fbbf24` amber `↑`) and lower (`#38bdf8` cyan `↓`) indicators.
     - **Row B — One-Thumb Combo Macros:** Keep the dynamic combo generator (`A+B`, `B+C`, `A+E↑`, `A+E↓`, `P5+P6`, `P6+P7`, `B6 Lock + P5/P6/P7`) with `40px` tall pill targets and optional tactile feedback (`navigator.vibrate?.(10)` on actuation).

### 4.2 Eliminate Redundancy Between `#mobileBaySwitcherBar` and `#mobilePedalDock`

- When `#mobilePedalDock` is active on mobile, **Bay 2 (`#detailsPedalsCard`) is redundant** because pedals, knee levers, presets, and `B6 Lock` are already accessible in the dock.
- Condense `#mobileBaySwitcherBar` into a sleek **Control Drawer Bar** with 3 tabs (`Harmony & Root`, `Copedent & Pulls`, `Tuning & Gliss`) that defaults to **collapsed (`none`)** automatically whenever the user enters `Picking Drills`, `Trainer`, `Chart Writer`, or `Tab Writer`, and auto-collapses when scrolling down into grip/pocket results.

## 5. Module-by-Module Mobile Overhaul Specifications

### 5.1 Chords & Scales (`EXPLORE`)

1. **Key / Root Selector (`#rootNoteGrid`):**
   - Strip concatenated key-signature counts out of the 12 root buttons (`C, Db, D, Eb, E, F, F#, G, Ab, A, Bb, B` instead of `Db5b`, `F#6#`). Display the active key signature (`5♭`) once as a compact badge next to the `♯ / ♭` toggle.
   - Use a `6 × 2` grid (`min-height: 42px` per button) on portrait phones so all 12 chromatic roots are thumb-tappable without horizontal scrolling.
2. **Quick Chord Quality Buttons (`#quickChordPills`):**
   - Strip parenthetical interval formulas out of the 8 buttons (`Maj`, `Min`, `7`, `Maj7`, `m7`, `6`, `9`, `m7♭5` in a `4 × 2` grid, `min-height: 40px`) and show the active formula (`1 – 3 – 5 – ♭7`) in the section header badge.
3. **Voicing Filter Bar (`Available Fretboard Grips`):**
   - Replace the 3 multi-row filter groups (`VOICING SIZE`, `MECHANICS`, `FRET ZONE`) with a single horizontal chip strip (`Size: All▾`, `Pulls: All▾`, `Zone: All▾`, `Inversion: Any▾`, `Slants`) that fits on one `40px` line.
4. **Voicing & Scale Pocket Cards (`#resultsMount`):**
   - Render grip cards in a `2-column` compact grid on portrait phones (`360px–430px`) with enlarged `40px` `▶ Strum` and `+ Tab` footer buttons.
   - For `Scales > Harmonized Pairs`, make the horizontal 10-string pathway tablature (`renderHarmonizedPathwayTabElement`) scroll-snap by beat column with a sticky left string-label column (`S1–S10`) so string numbers never scroll off-screen when following a pathway up the neck.

### 5.2 Grip Lab (`LABS > Grip Lab`)

1. **Hide Irrelevant Chord-Explorer Controls:**
   - Automatically hide `INVERSION`, `Bar Slants`, and `Reverse Fret Scan` when `appState.mode === 'gripanalyzer'`.
2. **Remove Duplicate 10-String Vertical Slice Table:**
   - Remove the standalone `Selected Grip Voices (10 Strings) — Active Vertical Fretboard Slice` panel on mobile (which duplicates the main fretboard immediately above it). Replace it with a compact `1-line` floating chip summary (`Selected: S8(C3) · S6(E3) · S5(G3) · S4(B3) → CMaj7`) directly above the harmonic match cards.
3. **Quick-Grab String Presets:**
   - Convert the `Quick Grabs` bar (`S3·4·5`, `S4·5·6`, `S5·6·8`, `S3·4·5·6`, `S3·5·6·8`, `◀ -1f`, `+1f ▶`, `+ Tab`, `Clear`) into a swipeable horizontal pill strip with `40px` touch height.

### 5.3 Progression Lab (`LABS > Progression Lab`)

1. **Replace 7 Stacked Vertical Slot Cards with a Horizontal Chord Strip:**
   - On mobile, `#progressionSlotsMount` currently stacks 7 full-width edit cards vertically (`>900px` of scrolling). Replace this on `< 768px` with a **Horizontal Scrollable Chord Timeline** (`flex overflow-x-auto gap-2 snap-x`) of compact `110px`-wide chord pills (`[ 1. CMaj7 ] → [ 2. Am7 ] → [ 3. Dm7 ] → [ 4. G7 ]`).
   - Tapping any chord pill in the timeline auditions that step on the sticky fretboard, highlights its corresponding grip in `Optimal Voice-Leading Path`, and opens a single shared inline **Active Step Editor** (`Root | Quality | Slash Bass | Delete`) directly beneath the timeline.
2. **Reorder Cadence Assistant Below Voice-Leading Path:**
   - Move `Functional Harmony / Cadence Assistant` beneath `Optimal Voice-Leading Path` and collapse it into an accordion (`<details>`) by default on mobile so the playable voice-leading grip cards sit immediately below the chord timeline.

### 5.4 Picking Drills (`LABS > Picking Drills`)

1. **Auto-Collapse Upper Bays on Entry:**
   - Entering `Picking Drills` on mobile must auto-collapse the 3-Bay Console so the Fretboard, Timer/Transport Bar (`00:30`, `▶ Start`, `◀ Prev`, `Next ▶`, `▶ Hear`), and active Picking Roll SVG card fit inside a single non-scrolling portrait screen.
2. **Responsive SVG Roll Scaling (`createRightHandSvgElement`):**
   - Force single-card display on portrait phones (auto-stacking or swiping when `Dual Card (2x)` is enabled) and increase the relative SVG font size and circle radius of the `T · I · M · R` finger badges by `35%` on viewports `< 480px` so right-hand patterns are readable on a music stand.
   - Move Workout Setup parameters (`Pattern Set`, `String Group`, `Total Mins`, `# Drills`, `Click BPM`) into a collapsible `⚙️ Drill Setup` drawer that automatically collapses when `▶ START DRILL` is tapped.

### 5.5 Trainer Mode (`LABS > Trainer`)

1. **Single-Viewport Arena Lock (Zero Vertical Overflow):**
   - Auto-collapse the Fretboard during pure `Functional Ear Training` modules (`Worlds 1–5`), and auto-collapse all setup controls (`Mode Tabs`, `Key Center`, `Cadential Priming`) once `▶ Start` is tapped, replacing them with a `40px` session status header (`Q 4/10 · Streak: 4 · Score: 350 · [Exit]`).
2. **Fixed Bottom `Next Question ⤓` & Overlay Feedback Card:**
   - In the current implementation, answering a question renders a multi-line harmonic explanation card that pushes `Next Question ⤓` below the viewport fold (and underneath `#mobilePedalDock`).
   - Pin the `Replay Audio` and `Next Question ➔` buttons to a fixed bottom action bar inside the Trainer card, and render the harmonic explanation inside a compact, scrollable `max-h-32` drawer above the action bar so the user never has to scroll the page between questions.
3. **Interactive Fretboard Prompts in `Applied Steel` (`Tiers 1–4`):**
   - Re-enable the `6F Touch Pocket` and `Vertical Neck` view switchers inside `Trainer` whenever an `Applied Steel` question (`Fretboard Note Radar`, `String Target Finder`, `Chord Grip Anatomy`) mounts a fretboard prompt on `< 768px`.

### 5.6 Chart Writer & Tab Writer (`WRITE`)

1. **Chart Writer Toolbar Consolidation:**
   - Collapse the 17 top-level toolbar controls into 4 primary mobile action buttons (`▶ Play`, `+ Measure`, `Templates ▾`, `View / Export ▾`), moving display toggles (`Staff Melody`, `Colors`, `Letters`, `Paper`, `1 Col | 2 Col`, `Print`, `To Prog Lab`, `To Tab`) into the `View / Export ▾` bottom sheet.
   - Default Chart Writer to `1 Col` layout on portrait phones (`< 640px`) with `44px` tall measure cells and a custom bottom **NNS & Chord Quick-Keypad** (`1–7`, `m`, `7`, `maj7`, `♭`, `♯`, `/`, `|`) so users don't have to fight the native mobile OS QWERTY keyboard.
2. **Tab Writer Split-View & Note-Entry Streamlining:**
   - Merge the 5 redundant Rest buttons (`W Rest`..`16th Rest`) into a single `+ Rest (R)` toggle that uses the active note duration (`1/1`–`1/16`).
   - Place the `16-Button Pattern Stamper`, `✂ Select Section` slicer, and `Grand Staff` engraving view inside collapsible drawers (`hidden` by default on `< 768px`) so the **Interactive 10/12-String Tablature Grid** sits directly beneath the sticky Fretboard Cabinet.
   - Make the `Str` column (`S1–S10/S12`) of `#tabInteractiveCanvasMount` sticky on the left (`position: sticky; left: 0; z-index: 10`), auto-scroll the active beat cursor (`cursorIdx`) to center horizontally as notes are entered, and add a compact **Step Nudge & Edit Strip** (`◀ Beat`, `Beat ▶`, `STACK / AUTO`, `CARRY TIED`, `⌫ Del`) docked immediately above the tab grid.

### 5.7 Modals & Overlays (`Copedent Studio`, `MIDI Studio`, `Manual & Tour`)

1. **Copedent Configuration Studio (`#settingsModal`) Mobile Card Layout:**
   - Convert the `min-w-[620px]` horizontal 10/12-string mechanism matrix into **Per-Mechanism Accordion Cards** on `< 768px`. Each mechanism card (`P5`, `P6`, `P7`, `LKL`, `RKR`) displays only its active pulls by default (e.g., `P5: S5 -1, S9 +1, S10 +2`) with `[ -1 ] [ -½ ] [ +½ ] [ +1 ] [ +2 ]` stepper buttons per string—eliminating horizontal scrolling and native keyboard popups.
   - Pin the modal header (`C6 | E9 | U12` + Preset selector + `×`) and footer (`Reset to Default` | `Save Copedent`) with `max-h-[90dvh]` (`100dvh` dynamic viewport height) so action buttons are never pushed off-screen by mobile browser address bars.
2. **MIDI Studio Drawer (`#midiStudioDrawer`):**
   - On `< 768px`, collapse the Virtual Piano (`#virtualPianoMount`) to a 2-octave swipeable ribbon with `36px`-wide white keys and condense the 3 MIDI configuration boxes into a single collapsible settings row.
3. **Walkthrough Tour & Manual (`#helpModal`):**
   - Condense the 5 walkthrough lessons to scannable bullet lists with prominent `► Try It Live` buttons that automatically close the modal and scroll/focus the demonstrated module on the mobile screen.

## 6. Target CSS & DOM Implementation Checklist

Use the following concrete CSS and DOM specifications when executing the overhaul:

```css
/* 1. Dynamic Viewport & Safe-Area Foundation */
:root {
  --pg-header-h: 52px;
  --pg-dock-height: 100px;
  --pg-safe-bottom: env(safe-area-inset-bottom, 0px);
}

@media (max-width: 767px) {
  body {
    padding-bottom: calc(var(--pg-dock-height) + var(--pg-safe-bottom) + 12px) !important;
    overflow-x: hidden;
  }

  /* 2. WCAG 44x44px Touch Target Floor for Interactive Controls */
  .hw-pedal-treadle,
  .hw-knee-paddle,
  .mfb-mode-btn,
  .mobile-fzone-btn,
  .mobile-bay-tab,
  .mobile-dock-mode-btn,
  #rootNoteGrid button,
  #quickChordPills button {
    min-height: 42px;
    min-width: 42px;
    touch-action: manipulation;
  }

  /* 3. Sticky Split-Viewport Fretboard Cabinet */
  .neck-cabinet-frame.is-pinned-mobile {
    position: sticky;
    top: var(--pg-header-h);
    z-index: 30;
    max-height: 36dvh;
    overflow-y: auto;
    padding: 6px 8px;
  }

  /* 4. Stacked Note + Role Pill for Narrow Pocket/Vertical Cells */
  .note-pill.is-stacked-mobile {
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    line-height: 1.05;
    padding: 2px 4px !important;
  }

  /* 5. Dynamic Viewport Modal Sizing (Prevents iOS Safari Toolbar Clipping) */
  #settingsModal > div,
  #helpModal > div,
  #printSheetModal > div {
    width: 96vw;
    max-height: 90dvh;
  }
}
```
