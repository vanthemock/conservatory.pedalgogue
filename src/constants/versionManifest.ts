export interface PgVersionChangelogEntry {
  version: string;
  date: string;
  type: 'major' | 'minor' | 'patch';
  title: string;
  highlights: string[];
}

export interface PgVersionManifest {
  version: string;
  updatedAt: string;
  releaseType: 'major' | 'minor' | 'patch';
  releaseTitle: string;
  changelog: PgVersionChangelogEntry[];
}

export interface PgChangeSpec {
  hasBreakingSchemaOrNewInstrument?: boolean;
  hasNewFeatureOrModule?: boolean;
  tags?: string[];
  title?: string;
  highlights?: string[];
}

export const PG_VERSION_MANIFEST: PgVersionManifest = {
  version: '4.6.0',
  updatedAt: '2026-12-07',
  releaseType: 'minor',
  releaseTitle: 'Ear & Neck Trainer Field-Test Overhaul',
  changelog: [
    {
      version: '4.6.0',
      date: '2026-12-07',
      type: 'minor',
      title: 'Ear & Neck Trainer Field-Test Overhaul',
      highlights: [
        'Added post-audio response timer (Listening… hold until audio prompt finishes), Complete Ear Trainer–aligned 3-star thresholds (75%+), and removed gliss from standard interval drills',
        'Added prominent Bass-Lock banner and synthesized bass voice accompaniment across upper-structure voicings, Chord Atlas, Grip Lab, and Interval Over Band Chord, plus G9sus4 (F Maj / G) support',
        'Cleaned up Interval Over Band Chord to highlight a single target string with zero irrelevant pedals, enforced strict compound intervals (9th–15th) at Lv 3–4, and eliminated unnatural sharp root leaks (A#/D#/G#)',
        'Scoped weak spots, confusion pairs, and neck proficiency per track (E9, C6, U12, Lap, Ear), balanced mixed 20-Q queues via stratified round-robin, added on-the-fly multi-pill batch selection, and calibrated XP for ~20m daily quota time parity'
      ]
    },
    {
      version: '4.5.0',
      date: '2026-12-06',
      type: 'minor',
      title: 'Voice-Leading Studio Overhaul & Independent Ear/Neck Trainer Tracks',
      highlights: [
        'Overhauled Voice-Leading Studio into an un-nested DAW workspace with Voice-Leading Thread Ribbons, active-key chord transposition, pedal/lever continuity badges, and toggleable compact/expanded views',
        'Separated Ear & Neck Trainer gamification into 5 independent tracks (E9th, C6th, U12, Lap Steel, and Ear Training), each with its own Level, XP, Daily Quota, Streak, and Freeze Shields',
        'Calibrated Daily XP Quotas to ~20 min/day (1,500 XP standard, with 750 XP / 10m and 2,250 XP / 30m presets) and tuned the 12-level Conservatory curve to ~6 months (270,000 XP) for max rank',
        'Fixed Grip Chord ID rejecting pure minor triads (requiring 5ths on standalone 6/m6 chords and adding a 3-tone triad acceptance safeguard) and added key-aware sharp/flat enharmonic spelling across trainer keys, cadences, chord wheels, and fretboard badges'
      ]
    },
    {
      version: '4.4.0',
      date: '2026-11-27',
      type: 'minor',
      title: 'Bandstand Chart Writer Overhaul & Studio Ledger Ruled-Lane Tablature',
      highlights: [
        'Introduced Studio Ledger ruled-lane pedal steel tablature with semitone pitch-shift shorthand (+, ++, -, --) toggleable with explicit A/B pedals, 1:1 fixed-pixel alignment with engraved staves, and notehead-to-notehead musical ties and slurs',
        'Upgraded inline chart mini-tabs with toggleable contiguous active-string Auto-Crop (4-8, 3-7), integrated beams/stems/tuplets/rests directly under the tab lanes, SQ (volume squeeze), RLS (release), circled target grips, and * chimes',
        'Added bandstand NNS markings: Beat-Count Dots above split bars, Mid-Line Extension Dots (·), Partial Split-Bar Diamonds, <NC> No-Chord and Fermata Diamonds, oversized Winged Repeat Brackets with x2/x3/x4 multipliers, unbroken cross-barline chord ties, and Two-Column 1-page overflow breaks',
        'Added optional P/U Pickup header row, Swing/Feel badge, combined section labels (V1,2 / C1,2), quick Sideman Cues, multi-bar Continuity Arrows, yellow Danger-Zone Highlighter Pen for roadmaps and modulations, and a streamlined 4-deck Bar Inspector'
      ]
    },
    {
      version: '4.3.0',
      date: '2026-11-26',
      type: 'minor',
      title: 'Next-Gen Ear & Neck Trainer: Challenge-First Prompts, Tailored Inputs, True Procedural Engines & Conservatory Gamification',
      highlights: [
        'Added Challenge Hero Focal Strips and interactive Step-by-Step Audio Stages with 0.65x slow playback, individual [Play A]/[Play B] comparison triggers, and cadential priming across Applied Steel and Ear Training',
        'Tailored input workflows per question type: 1-Tap Quick Pitch Chromatic Ribbon alongside the 7x5 Enharmonic Wheel in Note Radar, 1-Tap Quick Quality Pads alongside Theory Wheels in Ear Drills, mirrored In-Card Pedal & Knee Lever Consoles for Copedent & Pivot drills, and pre-filled anchor slots with Backspace/Enter hotkeys in Dictation & Spelling',
        'Fixed Ear mode prop wiring (Applied Steel Blitz launcher, Slim Neck click entry, Audio Options notation & key locks, Progress reset), stripped all answer-leaking (#N) prompt suffixes, and eliminated deterministic modulo coupling across interval, chord, staff sight-reading, string-target, and melodic dictation engines',
        'Introduced unified Conservatory Gamification across all modes: 12 Mastery Ranks, XP & speed-multiplier combos (1x-8x), Daily XP Goal Ring, Practice Streak with Freeze Shields, and an Adaptive Spaced-Repetition Weak-Spots workout deck'
      ]
    },
    {
      version: '4.2.0',
      date: '2026-11-25',
      type: 'minor',
      title: 'Vertical Fingerboard Slices, Live Chart Authoring, Calm 2-Tier Score Studio & Hi-Fi Timbres',
      highlights: [
        'Rendered Chord Identifier hero, Bass Context, Saved Queue, and Matching Interpretations as standardized Vertical Fingerboard Slices by default',
        'Promoted a clear Master Key selector in Voice-Leading Studio, cleanly separated mechanical Voicing Rules from Cadence & Continuation Ideas, and clarified Grip Spotlight clearing on the main neck',
        'Fixed engraved metric 1-beat beaming and stem geometry in Nashville Charts, authored an accurate 8-bar Key-of-G Swing Low, Sweet Chariot arrangement, and fixed 4/4 sample MIDI phrasing',
        'Enabled universal drag-and-drop and click reordering plus per-element scaling across Nashville Charts bars, rows, split chords, grips, notation, and lyrics with Live Sync Engraver and Interactive Stamped Grip inspection',
        'Streamlined Tab & Staff Studio into a calm 2-tier Luthier chrome with View & Voices and MIDI popovers, and upgraded all 6 soundEngine instruments to 24-harmonic multi-layer synthesis with velvet transients and stereo plate/spring reverb'
      ]
    },
    {
      version: '4.1.0',
      date: '2026-11-25',
      type: 'minor',
      title: 'Sheet-First Engraving, Stand Mode & Complete Modal/Context Parity',
      highlights: [
        'Added true Music Stand Mode toggle to Tab & Staff Studio to hide note-entry chrome during performance/reading and restored clean reactive state',
        'Converted Nashville Charts into a sheet-first canvas with a single toggleable Bar & Notation Inspector drawer, fixed MIDI audition, Volta endings, Segno/Coda cues, and cadence macros',
        'Restyled Quick Jump (⌘K) with full ArrowUp/ArrowDown/Enter keyboard navigation, modernized #pgContextMenu for Dark Lacquer and Nashville Parchment themes, and removed all colored UI emojis across Trainer decks and supporting modals',
        'Resolved 17 subtle runtime and handler bugs across Tab & Staff, Nashville Charts, Sequence Ribbon, Copedent, and Trainer Quiz blitz/reset paths'
      ]
    },
    {
      version: '4.0.0',
      date: '2026-11-19',
      type: 'major',
      title: 'Mid-Century Luthier Studio — Bespoke Mode Workspaces & Modular Instrument Kit',
      highlights: [
        'Redesigned the studio around the Mid-Century Luthier aesthetic across Dark Lacquer and Nashville Parchment themes, reserving signal color strictly for musical intervals and live audio transport',
        'Reorganized all 8 modes into 4 intuitive studio areas (Play, Build, Compose, Practice) with evocative names: Chord Atlas, Scale Maps, Chord Identifier, Voice-Leading Studio, Nashville Charts, Tab & Staff Studio, Ear & Neck Trainer, and Picking Studio',
        'Introduced the Modular Instrument Kit featuring a switchable 1-row Inline Pedal Rail & expandable Mechanical Pedal Deck, unified <InspectorDrawer> and <SendActionMenu> primitives, and custom mode stage geometries (side-by-side Chord Identifier, focused Lobby Trainer, collapsed neck-by-default score studios)',
        'Tailored individual workflows across every mode: un-nested DAW timeline in Voice-Leading Studio, single-row Studio Document Bar in Nashville Charts, clean Staff-only vs Tab+Staff engraving in Tab & Staff Studio, and zero UI emoji chrome'
      ]
    },
    {
      version: '3.5.0',
      date: '2026-11-19',
      type: 'minor',
      title: 'Multi-Neck Voice-Leading Ruler, Physically Accurate String Pulls & Studio Core Modernization',
      highlights: [
        'Eliminated fretboard vertical layout shifts when engaging pedals/knee levers and calibrated string-pull animations to match physical pedal steel mechanics (shifting right on lowers, left on raises)',
        'De-hardcoded Chart Writer Voice-Leading Ruler from E9-only assumptions—now dynamically resolves home frets and authentic pedal/bar pivots for C6 (P5/P6/P7/RKL), U12, E9, and Lap Steel',
        'Upgraded Share Links (#studio=) to compact UTF-8 URL-safe encoding (omitting unmodified stock copedents while remaining backward-compatible with legacy links)',
        'Adopted React StrictMode, pure non-mutating PedalSteelGuitar pedal state, lookahead audio accompaniment scheduling, lazy-loaded views/modals, and moved the version badge cleanly to the bottom footer'
      ]
    },
    {
      version: '3.4.0',
      date: '2026-11-14',
      type: 'minor',
      title: 'Essentials Musical Muscle Rebalance — Full Instrument Power With Clean Progressive Disclosure',
      highlights: [
        'Restored full pedal steel capability to Essentials mode across all 8 views: Lap Steel, 🎛️ Copedent, 🔗 Share, ROLES display, non-locking 12/24 Frets, and ↕ Slim Neck remain immediately accessible',
        'Restored core Chord Explorer tools (6, 9, dim7, + More (31) ▾, 🔍 Fret Lookup, collapsed-by-default 🎛 Filters ▾ with Pulls/Zone/Slants, and full +Prog/+Tab/+Chart card actions) and all 5 Scale Explorer sub-modes & scale selector',
        'Restored Grip Lab (-1/+1 Fret nudge, 🎸 Implied Bass, Matched Chord/Inversion Cards, +Tab/+Chart), Progression Fret Zone & Cadence Assistant, and Trainer Applied Steel / Ear Easy & Classic / Arcade Blitz / Lifetime Proficiency stats',
        'Restored Picking Drills (Workout/Gallery, Quarter/Eighth/Triplet/Sixteenth subdivisions, Dual Card 2x, Auto-Hear), Chart Writer (🪄 Auto-Grip, Paper, ⛶ Stand Mode, 1·2·3·4 Count-In, -> Prog Lab / -> Tab), and core Tab Writer tools (Pluck/Slide/Bend/Rel/Tie, Stack/Auto-Adv, Carry, Morph, 📂 Load .MID, ⛶ Stand Mode, + Stamp to Chart)',
        'Focused Pro Studio strictly on deep academic/engraving micro-controls: 14-type Voicing Taxonomy filters, Key-of-C Diatonic bar, custom Scale Degree bitmasks, Barry Harris 6th-Dim, Grip Queue scratchpad, Custom Trainer matrix, V1–V4 multi-voice tab layers, ⌘K search, and temperament/gliss tweaks',
        'Removed the confusing mobile "Pedals ▾" dropdown next to Root & Harmony and redundant mobile bottom pedal deck, keeping Pedals & Knee Levers docked directly under the Fingerboard as an always-visible 1-line 36px touch strip'
      ]
    },
    {
      version: '3.3.0',
      date: '2026-11-14',
      type: 'minor',
      title: 'Essentials vs. Pro Studio Experience Switch, 4-Job Navigation & Lazy-MIDI Fix',
      highlights: [
        'Added the persistent [ Essentials | Pro Studio ] segmented switch in the Global Header (pg_studio_tier), defaulting to Essentials for a calm, uncluttered 12-fret workspace while keeping every Pro Studio control 1 click away',
        'Reorganized the 8 workstation modes into 4 clear top-level Job tabs — 🔍 Explore (Chords | Scales), 🧪 Workshop (Grip Lab | Progression), 🎯 Practice (Trainer | Picking Drills), and ✍️ Write (Chart Writer | Tab Writer) — with a 2-way sub-mode pill and plain-English summary',
        'Fixed WebMIDI initialization so navigator.requestMIDIAccess() is never called automatically on page load; browser MIDI permission is requested strictly when clicking 🎹 Connect MIDI',
        'Streamlined Grip Cards in Essentials to feature 1-click 🔊 Strum auditioning while keeping +Prog, +Tab, and +Chart stamping actions ready in Pro Studio',
        'Added plain-English 1-line outcome-first empty states across Grip Lab, Progression, and Tab Writer'
      ]
    },
    {
      version: '3.2.0',
      date: '2026-11-08',
      type: 'minor',
      title: 'True Offline-First PWA & Service Worker Fix (Zero "No Wi-Fi" Interruptions)',
      highlights: [
        'Eliminated Google Fonts opaque-response Service Worker crashes (net::ERR_FAILED) by enforcing explicit CORS font fetching (crossorigin="anonymous"), purging opaque font cache entries, and returning a clean system-font CSS fallback when offline',
        'Separated atomic same-origin App Shell & JS/CSS bundle pre-caching from external CDN requests so font network errors can never abort caching index.html and core scripts',
        'Added overscroll-behavior-y: contain on html/body to prevent accidental tablet pull-to-refresh while tapping top Chord Explorer buttons offline',
        'Upgraded the Global Header offline pill to verify that both index.html and the main JS/CSS bundle exist in CacheStorage before displaying ✓ Offline Ready (or ⚡ Working Offline when disconnected)'
      ]
    },
    {
      version: '3.1.0',
      date: '2026-11-06',
      type: 'minor',
      title: 'Touch-Safe Fretboard Context HUD, Static String Column Width & Copedent Modal Title',
      highlights: [
        'Prevented accidental right-click Context Menu popups when pinch-zooming or drag-panning the fingerboard on touchscreens, and added non-intrusive [⋯ S·F] and [🎯 Tap-to-Menu] triggers in the Fretboard Camera HUD',
        'Locked the leftmost string name & number column (STR / TUNE, S1..S12) to a static visual width when zooming the fretboard so only string row height scales while horizontal neck space stays maximized',
        'Reverted the Copedent modal title and header triggers to "Copedent" across E9, C6, and U12 pedal steel necks while preserving "Tuning" in Lap Steel & Dobro mode'
      ]
    },
    {
      version: '3.0.0',
      date: '2026-11-05',
      type: 'major',
      title: 'Pedalgogue v3.0 Release Candidate — 16-Point Desktop & Mobile Studio Polish',
      highlights: [
        'Disambiguated Global Header tuning and studio controls (🎛️ Edit Tuning vs ⚙ Studio Options), consolidated help cluster ([💬 Tips: ON] + [? Guide]), and added contextual [💡 Quick Tip] in active mode toolbars',
        'Added compact 2-row Mobile Pedal & Knee Lever Strip (< 768px) and automatic Lap Steel Slant & Behind-Bar Pull Strip when Lap Steel / Dobro is active',
        'Promoted 🏃 Scale Runs to a 5th top-level Scales sub-tab, standardized Fr 0..Fr 24 fret nomenclature across 5F Pockets and Progression Lab, and unified 4-column Chord Card action grids',
        'Rendered Dual Trainer Wheels side-by-side on mobile with zero vertical scrolling, promoted [Why? ⓘ] breakdown to a top-layer floating popover, and added high-contrast Paper Mode styling in Chart Writer + ResizeObserver 1:1 Staff-to-Tab beat lock in Tab Writer'
      ]
    },
    {
      version: '2.9.0',
      date: '2026-11-04',
      type: 'minor',
      title: 'Google-Maps-Style Smooth 2D Fretboard Camera, Cursor Wheel Zoom & Pinch Pan',
      highlights: [
        'Replaced layout-resizing table zoom with a 60fps GPU-accelerated 2D Fretboard Camera (translate3d + scale) inside a fixed window pane so zooming never resizes the Fretboard bay',
        'Added automatic hover-sensed Mouse Wheel Zoom centered at the exact mouse cursor coordinate with smooth requestAnimationFrame interpolation',
        'Added simultaneous two-finger Pinch-Zoom & Pan anchored directly at the midpoint between the two touch points',
        'Added smooth Mouse & Touch Drag-Panning with release momentum inertia and counter-translated sticky left string headers (STR / TUNE)'
      ]
    },
    {
      version: '2.8.2',
      date: '2026-11-03',
      type: 'patch',
      title: 'Right-Click Context Menu Pass 2 Bug Fixes & 100% Coverage Completion',
      highlights: [
        'Fixed Fretboard Cell Pluck toast note resolution so right-click Pluck always displays the true sounding note name (e.g. G#4) instead of undefined',
        'Fixed Chart Writer Bar right-click NNS parsing, playable Grip synthesis, and Progression Lab argument order so appended bars carry full note/fret/pull metadata',
        'Sanitized Pedal & Knee Lever context menu labels (removing raw btn- prefixes) and injected live copedent pull formulas into Zone 1 headers',
        'Added Spoiler-Safe Active Prompt Guard in Trainer so active ungraded quiz prompts mask the target answer and lock horizontal inspection routes until graded',
        'Completed 100% Right-Click Context Menu coverage across Scale Pills & Degree Cards (4B/4C), Grip Lab Lens & Implied Bass (5A/5C), Picking Drills (7A–7D), Trainer Hub (8A/8B), Chart Sections (9A/9B), and Tab/Staff Noteheads & Barlines (10A–10D) with immediate Smart Tooltip suppression'
      ]
    },
    {
      version: '2.8.1',
      date: '2026-11-02',
      type: 'patch',
      title: 'Fretboard Grip Override & Context Spotlight Safety Fix',
      highlights: [
        'Fixed TypeError when evaluating effectiveGripOverride.strings.map on Fretboard grip spotlighting and slant checks',
        'Normalized data-pg-context-payload grip extraction in StudioContextMenu so right-click Spotlight Neck always passes a validated GripCandidate with strings array'
      ]
    },
    {
      version: '2.8.0',
      date: '2026-11-02',
      type: 'minor',
      title: 'Universal Right-Click Studio OS Context Menu Across All 10 Regions',
      highlights: [
        'Implemented 4-Zone Universal Right-Click & Two-Finger-Tap Studio OS Context Menu (#pgContextMenu) across all 10 UI regions and 49 interactive elements',
        'Added Vertical (intra-mode deep operations) and Horizontal (inter-mode routing & background stamping) workflows plus Universal Musical Clipboard (Copy/Paste & Adapt Payload)',
        'Relocated interactive version badge (#pgVersionBadge) from top header to page footer to launch the What\'s New in Pedalgogue changelog modal'
      ]
    },
    {
      version: '2.7.1',
      date: '2026-11-02',
      type: 'patch',
      title: 'Grip Lab Chord Function Badge Fix',
      highlights: [
        'Fixed "undefined" text appearing next to Nashville/Roman chord function numbers on Grip Lab and Chord Explorer cards',
        'Synchronized Chord.type / Chord.typeName and expanded NNS quality symbol mappings across all 31 chord qualities'
      ]
    },
    {
      version: '2.7.0',
      date: '2026-11-02',
      type: 'minor',
      title: '2D Fretboard Zoom, 4-Mode Scale Runs, Hardware Audio Clock & Trainer Overhaul',
      highlights: [
        'Added 2D Focal-Point Fretboard Map Zoom & Pan (Wheel/Pinch 1.0x–2.8x) with progressive pill un-truncation',
        'Upgraded Harmonized Scale Tracks to infinite Frets 0–24 extensions with 4-tier opacity hierarchy (1.0 / 0.82 / 0.52 / 0.16)',
        'Added 4-Mode Scale Run Topology Engine (Vertical, Horizontal, Diagonal & Hybrid Permutations + Open vs. Pedal mechanics)',
        'Upgraded Picking Drills, Scales & Tab Writer to Hardware-Clock WebAudio Lookahead Scheduler + iPadOS Silent-Switch Unlock',
        'Overhauled Trainer: [Why? ⓘ] Breakdown Popover on misses only, Pedal-Bay entry for Pulls/Pivots, Direct Neck Staff-to-Tab, Anti-Repeat Queue, and Pinned Answer Deck',
        'Standardized Vertical Fingerboard Grip Cards in Grip Lab and unambiguous Fret <N> labels site-wide'
      ]
    },
    {
      version: '2.6.0',
      date: '2026-11-01',
      type: 'minor',
      title: 'Lap Steel & Dobro Expansion, Context Menus & 6-Timbre Synth',
      highlights: [
        'Added 6, 7, 8, 9 & 10-String Lap Steel & Dobro mode with 28+ Star Tunings and auto-hidden Pedal Bay',
        'Added Universal Right-Click Studio Context Menu (#pgContextMenu) across Fretboard, Cards, Prog, Chart & Tab',
        'Fixed Tab Writer missing icon glyphs, Harmonized Scale pitch-sorted inversions, and Grip Lab Implied Bass triads',
        'Upgraded Ear Trainer to 6 physically modeled WebAudio timbres + Lifetime Module Proficiency % badges'
      ]
    }
  ]
};

/**
 * Intelligently classifies a set of code/UX changes and computes the next
 * Semantic Version (MAJOR.MINOR.PATCH) automatically.
 *
 * @param {string} currentVersion - e.g. '2.6.0'
 * @param {PgChangeSpec} changeSpec
 * @returns {Object} Updated PG_VERSION_MANIFEST entry
 */
export function bumpPedalgogueVersion(currentVersion: string, changeSpec: PgChangeSpec = {}) {
  const parts = String(currentVersion || '2.0.0')
    .replace(/^v/i, '')
    .split('.')
    .map(n => parseInt(n, 10) || 0);

  let [major, minor, patch] = [parts[0] || 2, parts[1] || 0, parts[2] || 0];
  const tags = (changeSpec.tags || []).map(t => String(t).toLowerCase());

  const isMajor = Boolean(
    changeSpec.hasBreakingSchemaOrNewInstrument ||
    tags.some(t => ['major', 'architecture', 'breaking', 'new-instrument-family', 'schema-migration'].includes(t))
  );

  const isMinor = !isMajor && Boolean(
    changeSpec.hasNewFeatureOrModule ||
    tags.some(t => ['minor', 'feature', 'new-mode', 'new-drill', 'audio-engine', 'context-menu', 'presets'].includes(t))
  );

  let releaseType: 'major' | 'minor' | 'patch' = 'patch';
  if (isMajor) {
    major += 1;
    minor = 0;
    patch = 0;
    releaseType = 'major';
  } else if (isMinor) {
    minor += 1;
    patch = 0;
    releaseType = 'minor';
  } else {
    patch += 1;
    releaseType = 'patch';
  }

  const nextVersion = `${major}.${minor}.${patch}`;
  const todayIso = new Date().toISOString().slice(0, 10);

  return {
    version: nextVersion,
    updatedAt: todayIso,
    releaseType,
    releaseTitle: changeSpec.title || `Pedalgogue v${nextVersion} Update`,
    entry: {
      version: nextVersion,
      date: todayIso,
      type: releaseType,
      title: changeSpec.title || `Pedalgogue v${nextVersion} Update`,
      highlights: changeSpec.highlights || []
    }
  };
}

/**
 * Mounts the live version pill in the Global Header and notifies returning users
 * via a non-blocking Studio Toast whenever a new version has been deployed.
 */
export function initPedalgogueVersionBadge(
  showStudioToast?: (msg: string, opts?: { actionLabel?: string; onAction?: () => void }) => void,
  onOpenChangelog?: () => void
) {
  if (typeof localStorage !== 'undefined') {
    const lastSeen = localStorage.getItem('pg_last_seen_version');
    if (lastSeen && lastSeen !== PG_VERSION_MANIFEST.version && typeof showStudioToast === 'function') {
      showStudioToast(
        `✨ Updated to v${PG_VERSION_MANIFEST.version}: ${PG_VERSION_MANIFEST.releaseTitle}`,
        {
          actionLabel: "What's New",
          onAction: () => {
            onOpenChangelog?.();
          }
        }
      );
    }
    localStorage.setItem('pg_last_seen_version', PG_VERSION_MANIFEST.version);
  }
}
