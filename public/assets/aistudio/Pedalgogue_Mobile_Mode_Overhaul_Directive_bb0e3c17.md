# Pedalgogue — 19-Point Live Update Audit, 2D Fretboard Map Zoom, Infinite Scale Highways, Scale Run Topologies, Hardware-Clock Audio & Trainer Ergonomics Directive

**Target Application:** [Pedalgogue](https://pedalgogue.mickholdsworth.com/)  
**Scope:** Live Production Audit & Drop-In Architectural Plan for all 19 Feedback Items (Pages 1–4)  
**Target Version Bump:** `v2.7.0` (`minor` release via `bumpPedalgogueVersion`)

## 1. Executive Summary & Live Root-Cause Diagnostic Matrix (Pages 1–4)

| # | Page & Feedback Item | Live Root-Cause Diagnosis on `pedalgogue.mickholdsworth.com` | Engineering & UX Solution |
| :--- | :--- | :--- | :--- |
| **1** | **P1.1 — Trainer `[ Why? ⓘ ]` pill shows on correct answers & doesn't work** | The feedback banner renders `[ Why? ⓘ ]` unconditionally on both `✓ Correct` and `✕ Missed` states, and the pill has **no `onclick` handler or popover state wired to it**. | Render `[ Why? ⓘ ]` **only when `isCorrect === false`**, and bind a delegated click handler (`[data-action="open-why-popover"]`) that opens an inline **Theory & Copedent Breakdown Card** explaining the exact interval/string/pull math. |
| **2** | **P1.2 — Display Pedal Bay on pedal-entry questions (`Pivots`, `Pulls`) INSTEAD of answer pills** | `Copedent Pulls` and `Same-Fret Pivots` render multiple-choice text pills at the bottom instead of using the Pedal & Knee Lever switches as the answer input surface. | Hide multiple-choice text pills on all pedal-entry drills (`Copedent Pulls`, `Same-Fret Pivots`). Unlock the **Interactive Pedal & Knee Lever Bay** (with pull spoilers masked as `?`) directly beneath the Fretboard alongside a **`[ ✓ Submit Pedals & Levers ]`** button so players click the actual pedals (`P1–P8`, `LKL–RKR`) to answer. |
| **3** | **P1.3 — Two-finger pinch or Mouse-Wheel zoom on Fretboard diagram (Google Maps style) to expand truncated pills** | Small cells truncate complex badges (`C#·3(LKL)` $\rightarrow$ `C#·3...`) with CSS ellipsis, and existing scroll/zoom doesn't anchor to the cursor/pinch focal point or dynamically un-truncate badge text. | Implement the **2D Focal-Point Fretboard Map Zoom & Pan Engine (`initFretboardMapZoom`)**: supports `Wheel` / `Trackpad Pinch` / `2-Finger Touch Pinch` (`1.0x` to `2.8x`) anchored to the exact fret/string under the cursor, plus **3-Tier Progressive Label Expansion** (`tier-1` compact $\rightarrow$ `tier-2` un-truncated pull badges $\rightarrow$ `tier-3` full two-line note + interval + pull formula). |
| **4** | **P1.4 — No back-to-back repeat questions in `Ear Training`** | Question generator calls stateless `Math.floor(Math.random() * pool.length)` with no recency filter, frequently dealing the exact same prompt twice in a row. | Implement a **Stateful Anti-Repeat Cooldown Queue & Fisher-Yates Deck (`pickNonRepeatingQuestion`)** that strictly blocks back-to-back identical `promptSignature`s and enforces a sliding cooldown window of `min(4, pool.length - 1)` questions. |
| **5** | **P1.5 — Fix opacities & infinite left/right extension in Harmonized Scale Tracks** | Track generator stops at the 1-octave boundaries (`Step 1` to `Step 7/8`) instead of treating the scale as an infinite line extending leftward to `Fret 0` and rightward to `Fret 24`, and opacity contrast between unselected track steps, extensions, and background scale notes is muddy. | Generate harmonized track groupings as an **infinite bi-directional line across all Frets `0–24`** with a **4-Tier Opacity Hierarchy**: **Tier 1 (`1.00` + glow):** Active step; **Tier 2 (`0.82`):** Unselected track pairs in main octave; **Tier 3 (`0.52` + dashed border):** Infinite track extensions *behind* the bar (`Fret 0 .. startFret-1`) and *past* the end (`endFret+1 .. Fret 24`); **Tier 4 (`0.16`):** Remaining background scale notes on the neck ("visible, but only just"). |
| **6** | **P2.1 — Augment Diagonal Runs with Vertical (Single-Fret Pedal), Horizontal (Single-String), and Hybrid Permutations** | `Scales` currently offers only a basic diagonal run preset, missing how steel players actually combine single-fret pedal boxes, single-string slides/pulls, diagonal staircases, and hybrid paths. | Replace the single diagonal preset with the **4-Mode Scale Run Topology & Permutation Engine**: **`↕ Vertical (Single-Fret Box ±1–2 Fr)`**, **`↔ Horizontal (Single-String)`**, **`⟋ Diagonal (Cross-String)`**, and **`🔀 Hybrid Permutation Cycler`**—each toggleable between **`Open Only`** and **`Pedal-Assisted`**, with SVG directional path arrows drawn on the neck. |
| **7** | **P2.2 — Display Chord, Inversion, Rootless & Implied matches as standard Grip Cards in `Grip Lab`** | `Grip Lab` renders matched chords, inversions, and implied-bass voicings as flat text pills rather than the vertical fingerboard Grip Cards used in `Chord Explorer`. | Render all `Grip Lab` harmonic matches (Direct, Inversion, Rootless, and Implied-Bass Composite) as **Standard Vertical Fingerboard Grip Cards (`22px` uniform string rows)** with `🔊 Strum`, `+ Prog`, `+ Tab`, `+ Chart`, and right-click context menus. |
| **8** | **P2.3 & P2.4 — Fix stilted/laggy playback of fingering permutations, scales & long MIDI files + sync perms to Picking Drill BPM** | Playback in `Picking Drills`, `Scales`, and `Tab Writer` uses main-thread `setTimeout` loops (causing jitter and severe DOM lag on long MIDI files), and `Picking Drills` (`▶ Hear`) ignores the user's `Click BPM` setting. | Replace all `setTimeout` note loops with a **Hardware-Clock WebAudio Lookahead Scheduler (`PgTransportScheduler`)** (`120ms` audio lookahead + decoupled `requestAnimationFrame` playhead), virtualize `Tab Writer` DOM updates to visible measures only, and lock `Picking Drills` (`▶ Hear`) strictly to `60 / (BPM * subdivisionMultiplier)`. |
| **9** | **P2.5 — `🔊 Synth` tooltip is wrong & click handler is cross-wired** | Hovering `🔊 Synth` describes *"Studio Synth, Tone & Sweetened Tuning"*, while clicking `🔊 Synth` actually mutes hover tooltips (`data-tooltips="off"`)! | Separate `#btnHeaderSynth` (`🔊 Synth` — opens the compact Synth Tone/Reverb/Sweetened Tuning popover & audio toggle) from `#btnHeaderTipsToggle` (`💬 Tips` — mutes/unmutes hover tooltips) and align both tooltips 1:1 with their actions. |
| **10** | **P2.6 — Intermittent WebAudio silence on iPad Pro (Safari & Chrome) until playing audio in another app** | iPadOS WebKit places `AudioContext` in the `ambient` session category (muted by the iPad silent state / tab switch) and enters the WebKit-specific `"interrupted"` state until another app like YouTube Music forces iPadOS into `"playback"` mode. | Implement **`initIpadOsAudioSessionUnlock()`**: set `navigator.audioSession.type = 'playback'` (iOS 17+), trigger a 10ms silent HTML5 `<audio>` PCM `.wav` tag on first touch to force CoreAudio into the media playback channel, and auto-resume from both `"suspended"` and `"interrupted"` states on `visibilitychange` and `pointerdown`. |
| **11** | **P3.1 & P3.2 — Desktop `Trainer` screen bouncing like crazy + pin Answer Bay closer to Fretboard** | Question prompts, feedback bars, and answer pads sit at the bottom of the screen and dynamically resize between `100px` and `350px` on every question, causing violent vertical layout jumping and excessive eye/mouse travel. | Mount the **Pinned Trainer Control & Answer Deck (`#trainerPinnedDeck`) immediately below the Fretboard Cabinet** (above any session stats) inside a **fixed-height CSS Grid container (`height: 248px`)** so the Fretboard and Answer Deck never shift by a single pixel between questions. |
| **12** | **P3.3, P3.4 & P3.5 — Blank wheels on init, `"Root"` instead of `"Unison"` in chord contexts, and de-emphasize rare enharmonic answers** | Dual wheels pre-select wedge `0` on question init; the left wheel says `"Unison"` even on chord questions; and rare theoretical enharmonics (`Diminished 3rd`) receive the same visual weight as the primary answer (`Major 2nd`). | Initialize both wheels with `selectedIndex = null` (100% blank on init); dynamically label wedge `0` **`"Root"`** in all chord contexts (and `"Unison"` only in 2-note interval drills); and grade the canonical answer (`Major 2nd`) with a bold emerald badge while rendering rare enharmonics (`Also enharmonic: dim3`) at `45%` opacity in a small dashed footnote pill. |
| **13** | **P4.1 & P4.2 — Remove answer pills for Sight-Reading (`Staff-to-Tab`) + make `Trainer` `🔊 Strum` play only query notes** | `Staff-to-Tab` shows multiple-choice text pills instead of requiring fretboard input, and clicking `🔊 Strum` in `Trainer` strums all 10 strings at the bar fret instead of the highlighted question notes. | Remove multiple-choice pills in `Staff-to-Tab` so players answer by **clicking the target string/fret directly on the Main Fingerboard**; and scope `🔊 Strum` in `Trainer` to strum **only `activeQuestion.targetNotes`**. |
| **14** | **P4.3 — Replace `"F"` abbreviation for Fret site-wide (`"F7"` looks like an `F7` chord)** | Strings like `"CMaj7 F7·Open"`, `"F5·P5"`, `"-1f"`, `"12F"` use `"F"` for fret, which musicians read as an `F7` or `F5` chord. | Replace all `"F<number>"` fret abbreviations across the entire codebase with **`Fret <number>`** (e.g., `Fret 7 · Open`, `-1 Fret`, `12 Frets`, `5-Fret Pockets`) or **`Fr <number>`** (`Fr 7`) inside ultra-compact mobile pills. |

## 2. Detailed Engineering Specifications & Drop-In Code (Pages 1–4)

### 2.1 Trainer Fixes: `[ Why? ⓘ ]` Only on Missed Answers, Direct Pedal Bay Input, Pinned Non-Bouncing Deck, Sight-Reading Neck Input & Query-Scoped `🔊 Strum`

#### A. Pinned Non-Bouncing Trainer Layout (`#trainerPinnedDeck`)
Place the active trainer prompt and input surface **immediately beneath the Fretboard Cabinet** (and Pedal Bay when active) with a locked vertical footprint so the screen never jumps on desktop or tablet:

```css
/* ==========================================================================
   PINNED, ZERO-BOUNCE TRAINER WORKSPACE DIRECTLY UNDER FRETBOARD
   ========================================================================== */
#trainerWorkspaceContainer {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

/* 1. Prompt + Fixed-Height Feedback Header (Docked directly under Fretboard/Pedal Bay) */
#trainerPromptAndFeedbackBar {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  min-height: 48px;
  max-height: 48px;
  padding: 6px 14px;
  background: #0f172a;
  border: 1px solid rgba(148, 163, 184, 0.24);
  border-radius: 10px;
}

/* 2. Locked-Height Input Deck — Never changes height between question types! */
#trainerPinnedAnswerDeck {
  position: relative;
  height: 244px;
  min-height: 244px;
  max-height: 244px;
  background: #111827;
  border: 1px solid rgba(148, 163, 184, 0.22);
  border-radius: 12px;
  padding: 12px 16px;
  display: flex;
   flex-direction: column;
  justify-content: center;
  overflow: hidden;
}
```

#### B. `[ Why? ⓘ ]` Only on Missed Answers + Working Breakdown Popover, Direct Pedal Bay Entry, Wheel Init/Root/Enharmonic Grading & Query-Scoped Strum

```javascript
/**
 * 1. Render Trainer Evaluation Banner:
 *    - NEVER show [Why? ⓘ] on correct answers.
 *    - Highlight primary canonical answer (e.g. "Major 2nd") with 100% prominence,
 *      and show rare enharmonic alternates (e.g. "Diminished 3rd") as a subtle muted footnote.
 */
export function renderTrainerFeedbackBanner(evaluation, activeQuestion) {
  const { isCorrect, userAnswerLabel, primaryAnswerLabel, enharmonicAltLabels = [] } = evaluation;

  const altHtml = enharmonicAltLabels.length > 0
    ? `<span class="pg-enharmonic-alt" style="opacity:0.45;font-size:0.73rem;margin-left:8px;padding:1px 6px;border:1px dashed rgba(148,163,184,0.4);border-radius:4px;">
         Also enharmonic to: ${enharmonicAltLabels.join(', ')}
       </span>`
    : '';

  if (isCorrect) {
    // NO [Why? ⓘ] pill on correct answers!
    return `
      <div class="pg-trainer-feedback is-correct">
        <strong>✓ Correct!</strong>
        <span class="pg-primary-ans">${primaryAnswerLabel}</span>
        ${altHtml}
      </div>
    `;
  }

  // On missed answers ONLY: render working [Why? ⓘ] button wired to explainTrainerQuestion()
  return `
    <div class="pg-trainer-feedback is-missed">
      <span><strong>✕ Missed</strong> · Target: <strong class="pg-primary-ans">${primaryAnswerLabel}</strong> ${altHtml}</span>
      <button type="button" class="pg-why-btn" data-action="explain-trainer-miss">Why? ⓘ</button>
    </div>
  `;
}

/**
 * 2. Working [Why? ⓘ] Explanation Popover Handler
 */
document.addEventListener('click', (e) => {
  const whyBtn = e.target.closest('[data-action="explain-trainer-miss"]');
  if (!whyBtn) return;
  const q = window.pgTrainerState?.activeQuestion;
  if (!q) return;
  mountTrainerWhyPopover(whyBtn, {
    title: `Why the answer is ${q.primaryAnswerLabel}`,
    fretAndStrings: q.notes?.map(n => `S${n.stringNumber} @ Fret ${n.fret} (${n.noteName})`).join(' · ') || '—',
    pedalPulls: q.requiredPulls?.length ? q.requiredPulls.join(' + ') : 'Open (No Pedals)',
    theorySummary: q.explanationText || buildAutomaticTheoryExplanation(q)
  });
});

/**
 * 3. Direct Input Mode Routing (No Answer Pills for Pedal-Entry or Sight-Reading!):
 *    - 'copedentPulls' & 'sameFretPivots': User clicks the Pedal & Knee Lever Bay switches directly!
 *    - 'staffToTab' & 'noteRadar' & 'chordInput': User clicks the Main Fingerboard directly!
 */
export function configureTrainerInputSurface(question) {
  const pedalBay = document.getElementById('pedalLeverBay');
  const answerPillsBox = document.getElementById('trainerAnswerPillsContainer');
  const wheelBox = document.getElementById('trainerWheelInputContainer');

  const isPedalEntryQuestion = ['copedentPulls', 'sameFretPivots'].includes(question.drillType);
  const isFretboardDirectQuestion = ['staffToTab', 'noteRadar', 'stringTarget', 'chordInput'].includes(question.drillType);
  const isWheelQuestion = ['gripChordId', 'nameInterval', 'gripAnatomy'].includes(question.drillType);

  // Hide multiple-choice pills whenever Pedal Bay, Fretboard, or Wheel is the primary input!
  if (answerPillsBox) {
    answerPillsBox.style.display = (isPedalEntryQuestion || isFretboardDirectQuestion || isWheelQuestion) ? 'none' : 'flex';
  }

  // Unlock Pedal Bay as the direct answer input pad for Copedent Pulls & Same-Fret Pivots
  if (pedalBay) {
    pedalBay.classList.toggle('is-quiz-pedal-input-active', isPedalEntryQuestion || question.drillType === 'chordInput');
    // Reset all engaged pedals/levers to blank on question init
    releaseAllQuizPedalsSilently();
  }

  // Initialize Dual Wheels completely BLANK (no pre-highlighted wedges!)
  if (isWheelQuestion && wheelBox) {
    wheelBox.style.display = 'flex';
    initDualAnswerWheels({
      selectedRootIndex: null,      // Strictly null on init — ZERO highlighted wedges!
      selectedQualityIndex: null,   // Strictly null on init — ZERO highlighted wedges!
      zeroDegreeLabel: question.contextType === 'chord' ? 'Root' : 'Unison' // "Root" in chord contexts!
    });
  }
}

/**
 * 4. Query-Scoped [🔊 Strum] in Trainer Mode:
 *    Strums ONLY the highlighted notes relevant to the active question, never the whole fret!
 */
export function handleFretboardStrumButtonClick() {
  if (window.pgActiveMode === 'trainer' && window.pgTrainerState?.activeQuestion?.targetNotes?.length) {
    const queryNotes = window.pgTrainerState.activeQuestion.targetNotes;
    // Sort low-to-high pitch and strum only the highlighted query notes
    const sorted = [...queryNotes].sort((a, b) => a.midiPitch - b.midiPitch);
    sorted.forEach((n, idx) => {
      window.pgAudioScheduler.scheduleNoteAtOffset(n.midiPitch, idx * 0.045, 0.9);
    });
    return;
  }
  // Default full-neck active grip strum for non-trainer modes
  strumAllActiveFretboardStrings();
}
```

### 2.2 Google-Maps-Style 2D Fretboard Pinch & Mouse-Wheel Zoom (`initFretboardMapZoom`)

Allows the player to use **two-finger pinch on iPad/touchscreens** or **mouse-wheel (`Ctrl/Cmd + Wheel` or `Alt + Wheel`)** over any region of the Fingerboard Diagram to smoothly zoom `X` (fret width) and `Y` (string row height) around the cursor focal point—automatically expanding truncated pills as you zoom in:

```javascript
export function initFretboardMapZoom(fretboardViewportEl, fretboardTableEl) {
  let zoomX = 1.0;
  let zoomY = 1.0;
  const MIN_ZOOM = 1.0;
  const MAX_ZOOM_X = 2.8;
  const MAX_ZOOM_Y = 2.0;

  function applyZoomWithFocalPoint(nextZoomX, nextZoomY, clientX, clientY) {
    const rect = fretboardViewportEl.getBoundingClientRect();
    const offsetX = clientX - rect.left;
    const offsetY = clientY - rect.top;

    // Record exact fractional fret/string coordinate under the cursor BEFORE scaling
    const contentX = (fretboardViewportEl.scrollLeft + offsetX) / zoomX;
    const contentY = (fretboardViewportEl.scrollTop + offsetY) / zoomY;

    zoomX = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM_X, nextZoomX));
    zoomY = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM_Y, nextZoomY));

    fretboardTableEl.style.setProperty('--fb-zoom-x', zoomX.toFixed(3));
    fretboardTableEl.style.setProperty('--fb-zoom-y', zoomY.toFixed(3));

    // Progressive Pill Un-Truncation Tiers:
    // tier-1 (<1.3x): standard pill | tier-2 (1.3x-1.75x): un-truncate pulls | tier-3 (>=1.75x): full expanded detail
    const zoomTier = zoomX >= 1.75 ? '3' : (zoomX >= 1.30 ? '2' : '1');
    fretboardTableEl.setAttribute('data-zoom-tier', zoomTier);

    // Keep the exact fret/string under the cursor locked in place (Google Maps focal math)
    fretboardViewportEl.scrollLeft = Math.max(0, contentX * zoomX - offsetX);
    fretboardViewportEl.scrollTop = Math.max(0, contentY * zoomY - offsetY);

    updateZoomResetBadge(zoomX, zoomY);
  }

  // 1. Desktop Mouse Wheel / Trackpad Pinch Zoom
  fretboardViewportEl.addEventListener('wheel', (e) => {
    // Trigger zoom on trackpad pinch (e.ctrlKey) or direct wheel over fingerboard cells
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest('.fb-grid-cell')) {
      e.preventDefault();
      const factor = Math.exp(-e.deltaY * 0.0022);
      applyZoomWithFocalPoint(zoomX * factor, zoomY * Math.pow(factor, 0.65), e.clientX, e.clientY);
    }
  }, { passive: false });

  // 2. Two-Finger Touch Pinch-to-Zoom for iPad / Mobile
  let initialPinchDist = null;
  let startZoomX = 1.0;
  let startZoomY = 1.0;

  fretboardViewportEl.addEventListener('touchstart', (e) => {
    if (e.touches.length === 2) {
      e.preventDefault();
      initialPinchDist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      startZoomX = zoomX;
      startZoomY = zoomY;
    }
  }, { passive: false });

  fretboardViewportEl.addEventListener('touchmove', (e) => {
    if (e.touches.length === 2 && initialPinchDist > 12) {
      e.preventDefault();
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      const scale = dist / initialPinchDist;
      const midX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
      const midY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
      applyZoomWithFocalPoint(startZoomX * scale, startZoomY * Math.pow(scale, 0.7), midX, midY);
    }
  }, { passive: false });
}
```

```css
/* Progressive Pill Un-Truncation Rules Driven by data-zoom-tier */
#fretboardTable {
  --fb-zoom-x: 1;
  --fb-zoom-y: 1;
}
#fretboardTable .fb-fret-col {
  width: calc(var(--base-fret-w, 52px) * var(--fb-zoom-x));
}
#fretboardTable .fb-string-row {
  height: calc(var(--base-row-h, 28px) * var(--fb-zoom-y));
}
/* When zoomed in (>= 1.30x), remove ellipsis truncation so full pull & interval labels expand cleanly */
#fretboardTable[data-zoom-tier="2"] .fb-note-pill,
#fretboardTable[data-zoom-tier="3"] .fb-note-pill {
  max-width: none !important;
  overflow: visible !important;
  text-overflow: clip !important;
  white-space: nowrap !important;
  padding: 2px 7px;
  font-size: calc(0.74rem * min(1.35, var(--fb-zoom-y)));
}
```

### 2.3 Infinite Left/Right Harmonized Scale Highway & 4-Tier Opacity Engine (`Scales` Mode)

Treats every harmonized scale track (`2 & 3-Str Tracks` and `4-Str Harmonized`) as an **infinite continuous line extending leftward from the starting bar all the way to `Fret 0` and rightward past the octave end all the way to `Fret 24`**, with 4 unmistakable visual opacity tiers:

```javascript
/**
 * Generates the complete bi-directional harmonized track across Frets 0..24
 * and assigns each note/cell to one of 4 strict opacity tiers:
 *   Tier 1 (1.00 opacity): Active/selected step in the primary octave
 *   Tier 2 (0.82 opacity): Unselected track steps in the primary octave [barFret .. octaveEndFret]
 *   Tier 3 (0.52 opacity + dashed border): Infinite track extensions BEFORE barFret (left to Fret 0)
 *                                          and AFTER octaveEndFret (right to Fret 24)
 *   Tier 4 (0.16 opacity): All other in-scale notes across the rest of the fingerboard ("visible, but only just")
 */
export function buildInfiniteHarmonizedScaleMap({
  scaleRootPc,
  scaleIntervals, // e.g. [0, 2, 4, 5, 7, 9, 11] or 8-note Barry Harris [0, 2, 4, 5, 7, 8, 9, 11]
  targetStringSet, // e.g. [3, 5] or [3, 4, 5, 6]
  anchorStartFret,
  activeStepIndex
}) {
  const N = scaleIntervals.length;
  const primarySteps = generateOneOctaveTrackSteps(scaleRootPc, scaleIntervals, targetStringSet, anchorStartFret);
  const minPrimaryFret = Math.min(...primarySteps.map(s => s.fret));
  const maxPrimaryFret = Math.max(...primarySteps.map(s => s.fret));

  // Generate Lower-Octave Pre-Bar Extensions (steps -N .. -1 down to Fret 0)
  // and Upper-Octave Post-Scale Extensions (steps +N .. +2N up to Fret 24)
  const extensionSteps = [];
  for (const octaveShift of [-12, +12, +24]) {
    for (const step of primarySteps) {
      const shiftedFret = step.fret + octaveShift;
      if (shiftedFret >= 0 && shiftedFret <= 24) {
        if (shiftedFret < minPrimaryFret || shiftedFret > maxPrimaryFret) {
          extensionSteps.push({
            ...step,
            fret: shiftedFret,
            zone: shiftedFret < minPrimaryFret ? 'pre-bar-extension' : 'post-octave-extension'
          });
        }
      }
    }
  }

  return {
    tier1ActiveStep: primarySteps[activeStepIndex] || primarySteps[0], // Opacity: 1.00
    tier2PrimarySiblings: primarySteps.filter((_, i) => i !== activeStepIndex), // Opacity: 0.82
    tier3InfiniteExtensions: extensionSteps, // Opacity: 0.52 (dashed border, full interval/pull labels!)
    tier4BackgroundNeckOpacity: 0.16 // Faint ghost scale notes across remaining strings/frets
  };
}
```

### 2.4 Comprehensive 4-Mode Scale Run Topology Engine (`Vertical`, `Horizontal`, `Diagonal`, `Hybrid`)

In `Scales` mode, replace the single "Diagonal Run" button with the **Scale Run Explorer Bar**:

1. **Run Topology Pills (`Geometry`):**
   * **`↕ Vertical (Single-Fret Anchor)`:** Climbs from low string to high string (`S10 → S1`) staying anchored at your chosen fret and using pedals/levers plus occasional $\pm 1$ to $\pm 2$ fret bar micro-shifts only where required.
   * **`↔ Horizontal (Single-String)`:** Runs linearly up and down a single selected string (`S1..S10`) from Fret 0 to Fret 24, either by sliding the bar (`Open`) or alternating bar slides with pedal/lever pulls (`Pedal-Assisted`).
   * **`⟋ Diagonal (Cross-String)`:** Stair-steps diagonally across the strings (`2` or `3` notes per string) from low fret/low string up to high fret/high string.
   * **`🔀 Hybrid Permutations`:** Combines vertical pedal-box segments, horizontal single-string slides, and diagonal climbs into playable musical runs—with a **`[ 🎲 Next Variation (k / M) ]`** button to cycle through valid paths across the neck.
2. **Mechanics Filter Pill (Applies to All 4 Run Geometries):**
   * **`[ Open Strings Only ]`** vs. **`[ + Pedals & Levers ]`**

### 2.5 Hardware-Clock WebAudio Scheduler (`PgTransportScheduler`) & iPadOS Audio Unlock (`initIpadOsAudioSessionUnlock`)

```javascript
/**
 * 1. Bulletproof iPadOS / iOS Safari & Chrome WebAudio Unlocker:
 *    - Sets navigator.audioSession.type = 'playback' (bypasses iPad silent/ambient mute in iOS 17+)
 *    - Plays a tiny 10ms silent HTML5 <audio> WAV on first touch to switch CoreAudio to media channel
 *    - Automatically resumes from both 'suspended' and WebKit's 'interrupted' state
 */
export function initIpadOsAudioSessionUnlock(getAudioContext) {
  if (typeof navigator !== 'undefined' && 'audioSession' in navigator) {
    try { navigator.audioSession.type = 'playback'; } catch (_) {}
  }

  const SILENT_WAV_URI = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
  let html5Unlocked = false;

  function unlockAndResumeAudio() {
    const ctx = getAudioContext();
    if (ctx && (ctx.state === 'suspended' || ctx.state === 'interrupted')) {
      ctx.resume().catch(() => {});
    }
    if (!html5Unlocked) {
      const a = new Audio(SILENT_WAV_URI);
      a.volume = 0.01;
      a.play().then(() => { html5Unlocked = true; }).catch(() => {});
    }
  }

  ['pointerdown', 'touchstart', 'keydown'].forEach(evt =>
    window.addEventListener(evt, unlockAndResumeAudio, { capture: true, passive: true })
  );
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') unlockAndResumeAudio();
  });
  window.addEventListener('pageshow', unlockAndResumeAudio);
}

/**
 * 2. Drift-Free WebAudio Hardware-Clock Lookahead Scheduler:
 *    Used by Picking Drills (synced to Click BPM!), Scale Playback, and Tab Writer MIDI Playback.
 */
export class PgTransportScheduler {
  constructor(getAudioContext, triggerSynthVoice, onVisualStepChange) {
    this.getAudioContext = getAudioContext;
    this.triggerSynthVoice = triggerSynthVoice;
    this.onVisualStepChange = onVisualStepChange;
    this.lookaheadMs = 25;
    this.scheduleAheadSec = 0.12;
    this.events = []; // Sorted by startTimeSec ascending
    this.cursor = 0;
    this.visualCursor = 0;
    this.startWallTimeSec = 0;
    this.timerId = null;
    this.rafId = null;
  }

  /**
   * Helper for Picking Drills: builds exact timestamps from Click BPM and Subdivision
   */
  playPickingPermutation(notePitches, bpm = 100, notesPerBeat = 2) {
    const stepSec = 60 / (Math.max(30, bpm) * Math.max(1, notesPerBeat));
    const events = notePitches.map((midiPitch, i) => ({
      stepIndex: i,
      startTimeSec: i * stepSec,
      durationSec: stepSec * 0.88,
      midiPitch
    }));
    this.startSequence(events);
  }

  startSequence(events) {
    this.stop();
    const ctx = this.getAudioContext();
    if (ctx.state !== 'running') ctx.resume();
    this.events = events;
    this.cursor = 0;
    this.visualCursor = 0;
    this.startWallTimeSec = ctx.currentTime + 0.05;

    this.timerId = setInterval(() => this._scheduleAudioSlice(), this.lookaheadMs);
    const tickVisual = () => {
      this._syncVisualPlayhead();
      if (this.timerId !== null) this.rafId = requestAnimationFrame(tickVisual);
    };
    this.rafId = requestAnimationFrame(tickVisual);
  }

  _scheduleAudioSlice() {
    const ctx = this.getAudioContext();
    const horizon = ctx.currentTime - this.startWallTimeSec + this.scheduleAheadSec;
    while (this.cursor < this.events.length && this.events[this.cursor].startTimeSec <= horizon) {
      const ev = this.events[this.cursor];
      const absTime = this.startWallTimeSec + ev.startTimeSec;
      this.triggerSynthVoice(ev.midiPitch, absTime, ev.durationSec, ev.articulation);
      this.cursor++;
    }
    if (this.cursor >= this.events.length) {
      const lastEv = this.events[this.events.length - 1];
      if (ctx.currentTime > this.startWallTimeSec + (lastEv ? lastEv.startTimeSec + lastEv.durationSec : 0)) {
        this.stop();
      }
    }
  }

  _syncVisualPlayhead() {
    const ctx = this.getAudioContext();
    const elapsed = ctx.currentTime - this.startWallTimeSec;
    let latestStep = -1;
    while (this.visualCursor < this.events.length && this.events[this.visualCursor].startTimeSec <= elapsed) {
      latestStep = this.events[this.visualCursor].stepIndex;
      this.visualCursor++;
    }
    // Throttle DOM updates strictly to when the active step/beat index changes!
    if (latestStep !== -1 && typeof this.onVisualStepChange === 'function') {
      this.onVisualStepChange(latestStep);
    }
  }

  stop() {
    if (this.timerId !== null) { clearInterval(this.timerId); this.timerId = null; }
    if (this.rafId !== null) { cancelAnimationFrame(this.rafId); this.rafId = null; }
  }
}
```

### 2.6 Site-Wide Replacement of Ambiguous `"F"` Fret Abbreviations

Replace every instance of `"F<number>"` or `"<number>F"` fret shorthand across all UI templates so `"F7"` or `"F5"` can never be misread as an `F7` or `F5` chord:

| Location in App | Ambiguous String Today | Unambiguous Replacement |
| :--- | :--- | :--- |
| **Progression Lab Step Pills** | `1. CMaj7 F7·Open`, `4. Am7/G F5·Open` | `1. CMaj7 · Fret 7 · Open` *(or `Fr 7 · Open` on narrow screens)* |
| **Chord & Scale Voicing Cards** | `F7 · P5+P6` | `Fret 7 · P5+P6` |
| **Grip Lab Fret Transpose Buttons** | `◄ -1f`, `+1f ►` | `◄ -1 Fret`, `+1 Fret ►` |
| **Fretboard Header Range Pills** | `12F`, `24F` | `12 Frets`, `24 Frets` *(or `12 Fr`, `24 Fr`)* |
| **Scale Explorer Pocket Tab** | `📦 5F Pockets` | `📦 5-Fret Pockets` |
| **Actionable Toast Messages** | `Stamped C Maj7 (F7 · P6)` | `Stamped C Maj7 (Fret 7 · P6)` |
