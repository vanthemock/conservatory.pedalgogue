# Pedalgogue — Zero-Loss De-Bloat & `Essentials` / `Pro Studio` Architecture Directive

**Target Application:** [Pedalgogue](https://pedalgogue.mickholdsworth.com/)  
**Core Goal:** Cut visible UI clutter and cognitive overload in half—without removing a single feature—by separating **Everyday Steel Playing (`Essentials`)** from **Full Workstation Power (`Pro Studio`)**, grouping 8 modes into 4 clear jobs, and fixing eager browser permission prompts.

## 1. The 4-Part De-Bloat Architecture

### 1.1 The `[ Essentials | Pro Studio ]` Experience Switch (Zero-Loss Tiering)
* **Default for First-Time Visitors (`'essentials'`):** Presents a calm, approachable instrument—12 frets, core chord types (`Maj, m, 7, Maj7, m7`), common scales (`Major, Maj Pent, Min Pent, Mixolydian, Blues`), standard `E9 / C6` pedals, and single-click card auditioning.
* **1-Click Upgrade (`'pro'`):** Clicking **`[ Pro Studio ]`** in the Global Header (persisted in `localStorage.getItem('pg_studio_tier')`) instantly reveals all 31 chord qualities, 14 voicing taxonomies, 24 frets, U12 & Lap Steel star tunings, Barry Harris 6th-Diminished harmonization, `Carry` / `Morph` / `V1–V4` engraving layers, MIDI, and card quick-stamp footers.
* **CSS-First Toggling:** Attach `data-studio-tier="essentials" | "pro"` to `document.body` so pro-only controls (`class="pg-pro-only"`) hide cleanly with zero layout thrashing:
  ```css
  body[data-studio-tier="essentials"] .pg-pro-only {
    display: none !important;
  }
  ```

### 1.2 Group 8 Competing Mode Tabs Into 4 Clear "Jobs" (Desktop + Mobile Parity)
Replace the flat 8-tab row with **4 intuitive job workspaces**, each paired with a clean 2-way sub-mode pill inside its workspace header:

| Top-Level Job Tab | Sub-Mode 1 (Default) | Sub-Mode 2 | Plain-English Job Summary |
| :--- | :--- | :--- | :--- |
| **1. `🔍 Explore`** | `Chords` | `Scales` | *"Find any chord or scale on your neck."* |
| **2. `🧪 Workshop`** | `Grip Lab` | `Progression` | *"Identify any grip or connect chord changes."* |
| **3. `🎯 Practice`** | `Trainer` | `Picking Drills` | *"Quiz your neck, ears, and right hand."* |
| **4. `✍️ Write`** | `Chart Writer` | `Tab Writer` | *"Write Nashville number charts or pedal steel tab."* |

### 1.3 De-Crowded Global Header & Lazy WebMIDI Permission Fix
* **Keep Only 5 Clean Items in the Global Header:**
  1. **`PEDALGOGUE`** logo + compact version pill (`vX.Y.Z`)
  2. **`[ Essentials | Pro Studio ]`** segmented switch
  3. **`🔊 Sound`** mute/unmute toggle
  4. **`? Guide`** (opens the plain-English Player's Manual)
  5. **`⚙ Studio`** (single popover holding `🎹 Connect MIDI`, `🔗 Share Permalink`, `📥 Offline Cache`, `💬 Hover Tips: ON/OFF`, and `🎨 Theme`)
* **Fix the Eager MIDI Permission Popup on Page Load:**
  * **Never** call `navigator.requestMIDIAccess()` automatically on page load (which triggers the intimidating browser `"Control and reprogram your MIDI devices"` prompt before a new visitor clicks anything).
  * Only call `navigator.requestMIDIAccess({ sysex: false })` when the user explicitly clicks **`🎹 Connect MIDI`** inside `⚙ Studio` (or if they previously enabled auto-connect via `pg_midi_autoconnect = '1'`).

### 1.4 Clean Cards & Plain-English Empty States
* **Card Action De-Bloat:** In `Essentials`, Chord and Scale cards show only their clean vertical fingerboard diagram, chord/fret title, and **`🔊 Strum`** (while keeping all cross-mode actions accessible via right-click). Switching to `Pro Studio` reveals the full 4-button footer (`🔊 Strum`, `+ Prog`, `+ Tab`, `+ Chart`).
* **Outcome-First Empty States:** Whenever `Grip Lab`, `Progression Lab`, `Chart Writer`, or `Tab Writer` starts empty, display a single calm, 1-line prompt instead of stacked setup bars:
  * *Grip Lab:* `"Tap any 2–4 strings on the neck above to name your chord."`
  * *Progression Lab:* `"Pick a preset or type chords like 'C Am Dm G7' to map the smoothest bar path."`
  * *Tab Writer:* `"Pick a note length, then tap strings on the neck—or click any tab box and type a fret number."`

## 2. Complete `Essentials` vs. `Pro Studio` Feature Visibility Matrix

| Surface / Mode | Visible in `Essentials` (80/20 Everyday View) | Unlocked in `Pro Studio` (100% Workstation Power) |
| :--- | :--- | :--- |
| **Global Header** | `Logo`, `[ Essentials \| Pro ]`, `🔊 Sound`, `? Guide`, `⚙ Studio` | Same clean header + `🎹 MIDI` & `🔗 Share` quick-badges when active |
| **Neck & Pedal Bay** | `E9` \| `C6` \| `U12`, `12 Frets`, `BOTH` \| `NOTES`, `🔊 Strum`, `P1–P8` & `LKL–RKR` | `+ 🎸 Lap & Dobro (6–10 Str)`, `24 Frets`, `ROLES`, `↕ Slim Neck`, `GLISS`, `ET/Sweetened`, `🎛 Edit Copedent` |
| **1. `Chords`** | Root (`C..B`), Core Qualities (`Maj, m, 7, Maj7, m7`), `🔊 Strum` cards | `+ More (31 Qualities)`, `🔍 Fret Lookup`, `Key Diatonic`, `🎛 Filters` (14 Voicing Types, Inversions, Pulls, Slants), 4-btn card footers |
| **2. `Scales`** | Quick Scales (`Major, Maj Pent, Min Pent, Mixolydian, Blues`), `5-Fret Pockets` | Full Scale Dropdown (Barry Harris 6th-Dim, Bebop, Exotic), `2&3-Str Tracks`, `4-Str Harmonized`, `Scale Runs`, `Full-Neck Map` |
| **3. `Grip Lab`** | Tap neck strings $\rightarrow$ Chord Name + `🔊 Strum` + `✕ Clear` | `🎸 Implied Bass`, `◄ -1 / +1 Fret ►`, `📋 Grip Queue`, full Inversion/Rootless match cards |
| **4. `Progression`** | Preset selector + Step Cards + `▶ Play on Neck` | Plain-text NNS/Chord parser, Fret Zone constraints, Lock Step, Passing Chord insertion |
| **5. `Trainer`** | `🎸 Applied Steel` & `🌱 Ear: Easy` core drills | `🎧 Ear: Classic`, `⚡ Arcade Blitz`, `🎛 Custom & Programs`, `🔊 Timbre (6 Voices)`, Lifetime Proficiency ledger |
| **6. `Picking Drills`** | String-set roll card + `BPM` + `▶ Start` | `Gallery` browser, `Dual Card (2x)`, `Auto-Hear`, custom playlists & subdivision overrides |
| **7. `Chart Writer`** | Song Key + NNS Bar Grid + `▶ Play` + `🖨 Print` | `🪄 Auto-Grip`, `🔔 Click & Count-In`, `Paper: ON`, `⛶ Stand Mode`, `🔮 Harmony`, `+ Stamp Tab to Row` |
| **8. `Tab Writer`** | Note durations (`1/4, 1/8`), Neck click / Fret typing, `▶ Play`, `🖨 Print` | `Stack Auto-Adv`, `Carry`, `Morph`, `VOICES (V1–V4)`, `Articulations`, `📁 Load .MID`, `Fit / Raw / Scroll / Page` |

## 3. Drop-In `Essentials` / `Pro Studio` & Lazy-MIDI Engine (`pg-debloat-tier-engine.js`)

```javascript
/**
 * Pedalgogue Zero-Loss Experience Tiering & Lazy-MIDI Engine
 */
export function initStudioExperienceTiering() {
  const savedTier = localStorage.getItem('pg_studio_tier') || 'essentials';
  applyStudioTier(savedTier, false);

  document.addEventListener('click', (e) => {
    const tierBtn = e.target.closest('[data-set-studio-tier]');
    if (!tierBtn) return;
    const nextTier = tierBtn.getAttribute('data-set-studio-tier');
    applyStudioTier(nextTier, true);
  });
}

export function applyStudioTier(tier = 'essentials', showToast = true) {
  const normalized = tier === 'pro' ? 'pro' : 'essentials';
  document.body.setAttribute('data-studio-tier', normalized);
  localStorage.setItem('pg_studio_tier', normalized);

  // Sync [ Essentials | Pro Studio ] header segmented pills
  document.querySelectorAll('[data-set-studio-tier]').forEach(btn => {
    const isActive = btn.getAttribute('data-set-studio-tier') === normalized;
    btn.classList.toggle('is-active', isActive);
    btn.setAttribute('aria-pressed', String(isActive));
  });

  // In Essentials, default to 12 Frets for cleaner tablet/desktop targets
  if (normalized === 'essentials' && typeof window.setFretboardSpan === 'function') {
    window.setFretboardSpan(12);
  }

  if (showToast && typeof window.showStudioToast === 'function') {
    window.showStudioToast(
      normalized === 'pro'
        ? '🎛️ Pro Studio unlocked — all 31 chord types, 24 frets, voicing filters & composer tools visible'
        : '✨ Essentials view active — clean everyday controls (switch to Pro Studio anytime)'
    );
  }
}

/**
 * Lazy WebMIDI Connector — NEVER prompts for MIDI permissions on initial page load!
 */
export async function connectMidiOnUserClick() {
  if (!navigator.requestMIDIAccess) {
    window.showStudioToast?.('WebMIDI is not supported in this browser (try Chrome or Edge).');
    return null;
  }
  try {
    const midiAccess = await navigator.requestMIDIAccess({ sysex: false });
    localStorage.setItem('pg_midi_autoconnect', '1');
    window.bindPedalgogueMidiInputs?.(midiAccess);
    window.showStudioToast?.('🎹 MIDI Ready — play your controller to light up the steel neck.');
    return midiAccess;
  } catch (_) {
    window.showStudioToast?.('MIDI permission was declined. You can re-enable it in browser site settings.');
    return null;
  }
}
```

## 4. System Instructions Addendum (Paste into Google AI Studio)

### Pillar XII — Zero-Loss De-Bloat, `[ Essentials | Pro Studio ]` Tiering & Lazy-MIDI Guardrail

1. **Two-Tier Experience Architecture (`data-studio-tier="essentials" | "pro"`):**
   * Always maintain the **`[ Essentials | Pro Studio ]`** segmented switch in the Global Header (`localStorage` key `pg_studio_tier`, defaulting to `'essentials'` for new visitors).
   * Mark advanced/power-user controls (31-quality `+ More`, 14-type Voicing Filters, 24-fret span, Lap Steel star tunings, Barry Harris 6th-Dim, `Carry` / `Morph` / `V1–V4` engraving layers, and 4-button card footers) with `.pg-pro-only` so `Essentials` stays calm and approachable while `Pro Studio` restores 100% workstation depth in one click.
2. **4-Job Navigation Grouping (`Explore` · `Workshop` · `Practice` · `Write`):**
   * Present the 8 workstation modes inside **4 intuitive job tabs** (`🔍 Explore`: `Chords`/`Scales`; `🧪 Workshop`: `Grip Lab`/`Progression`; `🎯 Practice`: `Trainer`/`Picking Drills`; `✍️ Write`: `Chart Writer`/`Tab Writer`) rather than 8 competing flat tabs.
3. **De-Crowded Global Header & Strict Lazy-MIDI Rule:**
   * Keep only `Logo + Version`, `[ Essentials | Pro Studio ]`, `🔊 Sound`, `? Guide`, and `⚙ Studio` in the top header—tucking `MIDI`, `Share`, `Offline Cache`, `Tips ON/OFF`, and `Theme` inside `⚙ Studio`.
   * **NEVER call `navigator.requestMIDIAccess()` on initial page load.** Only request WebMIDI permission when the user explicitly clicks `Connect MIDI` (or if `pg_midi_autoconnect === '1'`).
