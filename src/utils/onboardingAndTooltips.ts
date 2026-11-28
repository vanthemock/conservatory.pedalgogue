import { WorkstationMode } from '../types/pedalSteel';
import { Note, PedalSteelGuitar } from './musicTheory';

export type CanonicalOnboardingModeId =
  | 'chords'
  | 'scales'
  | 'grips'
  | 'progression'
  | 'drills'
  | 'trainer'
  | 'chart-writer'
  | 'tab-writer';

export interface ModeSplashTutorial {
  modeId: CanonicalOnboardingModeId;
  workstationMode: WorkstationMode;
  icon: string;
  title: string;
  tagline: string;
  steps: [string, string, string];
  proTip: string;
  manualChapterId: string;
}

export interface TooltipEntry {
  title: string;
  kbd?: string;
  body: string;
}

export interface ManualDecoderRow {
  control: string;
  meaning: string;
}

export interface ManualChapterSection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
}

export interface ManualChapter {
  id: string;
  chapterNumber: number;
  shortTitle: string;
  title: string;
  subtitle: string;
  associatedModeId?: CanonicalOnboardingModeId;
  sections: ManualChapterSection[];
  decoderTable: ManualDecoderRow[];
}

export interface GlossaryTerm {
  term: string;
  category: 'Voicings & Chords' | 'Scales & Harmony' | 'Steel Mechanics' | 'Tab & Chart Writing';
  plainEnglish: string;
}

const MODE_TO_CANONICAL: Record<string, CanonicalOnboardingModeId> = {
  chord: 'chords',
  chords: 'chords',
  scale: 'scales',
  scales: 'scales',
  gripanalyzer: 'grips',
  grips: 'grips',
  progression: 'progression',
  righthand: 'drills',
  drills: 'drills',
  quiz: 'trainer',
  trainer: 'trainer',
  nnschart: 'chart-writer',
  'chart-writer': 'chart-writer',
  tabwriter: 'tab-writer',
  'tab-writer': 'tab-writer',
};

const CANONICAL_TO_WORKSTATION: Record<CanonicalOnboardingModeId, WorkstationMode> = {
  chords: 'chord',
  scales: 'scale',
  grips: 'gripanalyzer',
  progression: 'progression',
  drills: 'righthand',
  trainer: 'quiz',
  'chart-writer': 'nnschart',
  'tab-writer': 'tabwriter',
};

export function normalizeOnboardingModeKey(modeId: string): CanonicalOnboardingModeId {
  const key = (modeId || '').trim().toLowerCase();
  return MODE_TO_CANONICAL[key] || 'chords';
}

export function canonicalToWorkstationMode(modeId: CanonicalOnboardingModeId): WorkstationMode {
  return CANONICAL_TO_WORKSTATION[modeId] || 'chord';
}

export const PG_SPLASH_TUTORIALS: Record<CanonicalOnboardingModeId, ModeSplashTutorial> = {
  chords: {
    modeId: 'chords',
    workstationMode: 'chord',
    icon: '🎸',
    title: 'Chords — Find Every Playable Grip',
    tagline: 'Discover where any chord lives on your neck—with or without pedals and knee levers.',
    steps: [
      'Pick a Root note (C–B) and a Chord Quality (Maj7, m7, 9, etc.).',
      'Click any Grip Card below to light up the neck, engage its pedals, and hear it ring.',
      'Open [ 🎛 Filters ▾ ] to narrow by fret zone, pedal count, or voicing style.',
    ],
    proTip: 'Click [ 🔍 Fret Lookup ] and pick a fret to see every chord you can grab right under your bar.',
    manualChapterId: 'chords',
  },
  scales: {
    modeId: 'scales',
    workstationMode: 'scale',
    icon: '🎼',
    title: 'Scales — Pockets, Tracks & Harmonized Runs',
    tagline: 'Turn overwhelming full-neck scales into bite-sized 5-fret boxes and two-note harmony tracks.',
    steps: [
      'Choose a Root note and a Scale (Major, Minor Pentatonic, Mixolydian, Blues).',
      'Switch between 📦 5-Fret Pockets (box shapes), 🎶 2 & 3-Str Tracks, or 🎹 4-Str Harmonized.',
      'Step through the scale degrees on the top neck or click [ ▶ Run ] to hear it played.',
    ],
    proTip: 'In 5-Fret Pockets, click [ 🎸 Show on Neck ] on any card to spotlight just that 5-fret box on the main fingerboard.',
    manualChapterId: 'scales',
  },
  grips: {
    modeId: 'grips',
    workstationMode: 'gripanalyzer',
    icon: '🔬',
    title: 'Grip Lab — "What Chord Is This?"',
    tagline: 'Build any grip on the neck and let Pedalgogue name the chord and its intervals.',
    steps: [
      'Engage any pedals or knee levers (P1–P8, LKL–RKR) you want held down.',
      'Click 2 to 5 strings on the Fretboard above to place your right-hand picks.',
      'Read the exact chord name below—and try [ 🎸 Implied Bass ] to test different bass notes.',
    ],
    proTip: 'Click an already-selected note on the neck to silently un-pick it without losing the rest of your grip.',
    manualChapterId: 'grips',
  },
  progression: {
    modeId: 'progression',
    workstationMode: 'progression',
    icon: '⛓️',
    title: 'Progression Lab — Smooth Voice-Leading',
    tagline: 'Connect chord changes with minimal bar jumping—using smart pedal and lever pivots.',
    steps: [
      'Load a preset song form in [ ⚙ Setup ▾ ] or click any chord card to edit your changes.',
      'Click [ ✨ Auto-Voice Path ] to calculate the closest, smoothest grips across the neck.',
      'Press [ ▶ Play ] to hear the changes, or click [ ⇄ Alts ] on any card to swap grips.',
    ],
    proTip: 'Once you love a chord path, click [ ➔ Tab ] or [ ➔ Chart ] to send the whole progression to your score.',
    manualChapterId: 'progression',
  },
  drills: {
    modeId: 'drills',
    workstationMode: 'righthand',
    icon: '🥁',
    title: 'Picking Drills — Right-Hand Rolls & Speed',
    tagline: 'Lock in your Thumb-Index-Middle (T·I·M) rolls, chiming grips, and pick-blocking accuracy.',
    steps: [
      'Pick a chord grip on the neck (or keep your current bar and pedal position).',
      'Open [ ⚙ Setup ▾ ] to choose a Roll Pattern (Forward, Reverse, Alternating, Arpeggio) and BPM.',
      'Hit [ ▶ Start Workout ] and follow the highlighted strings in time with the metronome.',
    ],
    proTip: 'Start slow at 65 BPM and focus on muting each string cleanly with your pick or palm before the next note rings.',
    manualChapterId: 'drills',
  },
  trainer: {
    modeId: 'trainer',
    workstationMode: 'quiz',
    icon: '🎯',
    title: 'Trainer — Neck Mastery & Ear Training',
    tagline: 'Sharpen your fretboard instincts, copedent knowledge, and musical ear through interactive drills.',
    steps: [
      'Choose a track: 🎸 Applied Steel (neck & pedal drills) or 🎧 Ear Training (intervals & chords).',
      'Click any drill card—like Note Radar, Grip Chord ID, or Same-Fret Pivots—to jump right in.',
      'Answer on the fretboard or the Root + Quality wheels, then check [ Why? ⓘ ] on any miss.',
    ],
    proTip: 'Try ⚡ Arcade Blitz when you have two spare minutes—it is a fast-paced 90-second streak challenge.',
    manualChapterId: 'trainer',
  },
  'chart-writer': {
    modeId: 'chart-writer',
    workstationMode: 'nnschart',
    icon: '📋',
    title: 'Chart Writer — Nashville Number Charts',
    tagline: 'Write clean, bandstand-ready number or letter chord charts that transpose to any key in one click.',
    steps: [
      'Click any bar on the page and tap numbers (1–7) in the Keypad below to enter chords.',
      'Add diamonds (◇ hold), pushes (<), split bars ([A | B]), or vocal lyrics from the Keypad.',
      'Switch the Key dropdown at the top to instantly transpose the entire chart for the band.',
    ],
    proTip: 'When you find a killer grip in Chords or Tab Writer, click [ + Chart ] to stamp that exact grip onto any bar.',
    manualChapterId: 'chart-writer',
  },
  'tab-writer': {
    modeId: 'tab-writer',
    workstationMode: 'tabwriter',
    icon: '🎼',
    title: 'Tab Writer — Pedal Steel Tab & Sheet Music',
    tagline: 'Write 10- or 12-string pedal steel tab locked 1:1 with standard notation—or import a MIDI file.',
    steps: [
      'Click any string and beat cell in the Tab grid and type a fret number (0–24) on your keyboard.',
      'Toggle pedals (P1–P8) or levers (LKL–RKR) to stamp them directly onto that beat.',
      'Use [ ⇄ Pos ] at the bottom of the screen to test the exact same phrase on other frets.',
    ],
    proTip: 'In [ ⚙ Setup ▾ ], switch between 🧱 Stack (build a chord on one beat) and ⏩ Auto-Adv (step forward as you pick a melody).',
    manualChapterId: 'tab-writer',
  },
};

export const PG_TOOLTIP_REGISTRY: Record<string, TooltipEntry> = {
  // 1. GLOBAL HEADER & NAVIGATION
  'neck-selector': {
    title: 'Guitar Neck & Copedent Selector',
    body: 'Switch between 10-String E9 (Nashville country/pop), 10-String C6 (Western swing/jazz), 12-String Universal, or Lap Steel & Dobro.',
  },
  'copedent-editor-btn': {
    title: 'Customize Copedent / Tuning',
    body: 'Open the Copedent modal (or Tuning modal in Lap Steel mode) to customize open string pitches and pedal/lever pulls.',
  },
  'btn-copedent-studio': {
    title: 'Customize Copedent / Tuning',
    body: 'Open the Copedent modal (or Tuning modal in Lap Steel mode) to customize open string pitches and pedal/lever pulls.',
  },
  'quick-find-btn': {
    title: 'Command & Quick Find Palette',
    kbd: '⌘K / Ctrl+K',
    body: 'Jump straight to any chord, scale, workstation mode, or studio setting by typing a few letters.',
  },
  'sound-settings-btn': {
    title: 'Studio Synth, Tone & Sweetened Tuning',
    body: 'Shape your steel tone, timbre model, changer glissando, and toggle Newman/Emmons Sweetened Temperament vs. Equal Temperament.',
  },
  'tooltips-mute-toggle': {
    title: 'Hover Tooltips ON / OFF',
    body: 'Mute or unmute instant hover and long-press tooltips across the entire Pedalgogue studio.',
  },
  'version-badge-btn': {
    title: "Pedalgogue Release & What's New",
    body: 'View the current semantic version and release changelog highlights.',
  },
  'slim-neck-toggle': {
    title: 'Slim Neck View',
    body: 'Compact the vertical height of the fretboard by 35% so you can see both the neck and your workspace below without scrolling.',
  },
  'help-handbook-btn': {
    title: "Player's Guide & Button Decoder",
    kbd: '?',
    body: 'Open the plain-English Pedalgogue Manual, button decoder tables, and quick-start mode tips.',
  },
  'mode-quick-tip': {
    title: 'Mode Quick-Start Tip',
    body: 'Pop open the 3-step quick-start card for the current workstation mode.',
  },
  'tip-lens-toggle': {
    title: 'Interactive Tooltip Lens',
    body: 'When enabled, tapping any control previews what it does in plain English before activating it.',
  },
  'mode-tab-chords': {
    title: 'Chords (Chord Explorer)',
    kbd: 'Alt+1',
    body: 'Find every playable grip for any chord across the neck, or look up every chord available at a single fret.',
  },
  'mode-tab-scales': {
    title: 'Scales (Scale Explorer)',
    kbd: 'Alt+2',
    body: 'Explore 5-fret scale pockets, 2- and 3-string harmony tracks, 4-string harmonized chord scales, and full-neck maps.',
  },
  'mode-tab-grips': {
    title: 'Grip Lab (Reverse Chord Finder)',
    kbd: 'Alt+3',
    body: 'Click strings directly on the neck with any pedals engaged and let Pedalgogue tell you what chord you are playing.',
  },
  'mode-tab-progression': {
    title: 'Progression Lab (Voice-Leading)',
    kbd: 'Alt+4',
    body: 'String chords together and automatically calculate the smoothest, closest bar and pedal path through the changes.',
  },
  'mode-tab-drills': {
    title: 'Picking Drills (Right-Hand Workout)',
    kbd: 'Alt+5',
    body: 'Practice right-hand T·I·M rolls, arpeggios, and pick-blocking patterns with a built-in speed trainer.',
  },
  'mode-tab-trainer': {
    title: 'Trainer (Fretboard & Ear Quizzes)',
    kbd: 'Alt+6',
    body: 'Interactive games and structured courses for learning where notes live on the neck, what your pedals do, and training your ear.',
  },
  'mode-tab-chart-writer': {
    title: 'Chart Writer (Nashville Number System)',
    kbd: 'Alt+7',
    body: 'Build printable 1-page Nashville Number or standard chord charts with rhythm diamonds, pushes, lyrics, and stamped steel grips.',
  },
  'mode-tab-tab-writer': {
    title: 'Tab Writer (10/12-String Tab & Notation)',
    kbd: 'Alt+8',
    body: 'Write or import pedal steel tablature synchronized beat-for-beat with a grand staff, complete with pedal/lever markings and audio playback.',
  },

  // 2. FRETBOARD CABINET & PEDAL / KNEE LEVER BAY
  'fretboard-fret-header': {
    title: 'Position Bar at Fret',
    kbd: '← / →',
    body: 'Click any fret number (0–24) to slide your tone bar to that fret and audition the active strings.',
  },
  'fretboard-string-header': {
    title: 'String Audition & Toggle',
    body: 'Click a string label on the left to pluck that string, or toggle it into your active grip.',
  },
  'fretboard-note-cell': {
    title: 'Fretboard Note Cell',
    body: 'Click any note on the neck to hear it ring. In Grip Lab, Tab Writer, or Trainer, clicking selects or stamps that string and fret.',
  },
  'pedal-lever-toggle': {
    title: 'Pedal / Knee Lever Toggle',
    kbd: '1–9',
    body: 'Click to press or release this pedal or knee lever. You can combine multiple compatible pedals and levers at once.',
  },
  'clear-pedals-btn': {
    title: 'Release All Pedals & Levers (Open Neck)',
    kbd: '0 / Esc',
    body: 'Take your feet off all pedals and release all knee levers so the guitar returns to its open tuning.',
  },
  'strum-grip-btn': {
    title: 'Strum Active Grip',
    kbd: 'Space',
    body: 'Sweep across the currently highlighted strings so you can hear how the chord rings together.',
  },
  'arpeggiate-grip-btn': {
    title: 'Roll / Arpeggiate Grip',
    kbd: 'A',
    body: 'Pick the highlighted strings one by one from low to high so you can hear each voice clearly.',
  },
  'show-full-neck-btn': {
    title: 'Show Full Neck',
    kbd: 'Esc',
    body: 'Clear the single spotlighted grip card and return to viewing all matching notes across the fingerboard.',
  },
  'clear-grip-btn': {
    title: 'Clear Custom Grip',
    kbd: 'Esc',
    body: 'Deselect all custom picked strings on the fingerboard and start fresh.',
  },
  'fretboard-camera-zoom': {
    title: 'Fretboard 2D Camera Zoom & Pan',
    kbd: 'Wheel / Pinch / Drag',
    body: 'Hover over the fretboard and roll your mouse wheel to zoom smoothly around your cursor (or pinch with two fingers on touch screens) without resizing the cabinet. Drag to pan across strings and frets.',
  },
  'fretboard-touch-context-btn': {
    title: 'Context Actions for Last Tapped Note',
    body: 'Open the Studio Context Menu for the last tapped string and fret on touchscreens without interrupting pinch-zoom or drag-pan gestures.',
  },
  'fretboard-inspect-mode-btn': {
    title: 'Tap-to-Menu Inspect Mode',
    body: 'When armed, tapping any note or string header on the fingerboard opens its Studio Context Menu instead of auditioning.',
  },

  // 3. CHORDS MODE (CHORD EXPLORER)
  'chord-root-pill': {
    title: 'Chord Root Note',
    body: 'Pick the letter name (C through B) that forms the home base of your chord.',
  },
  'chord-quality-pill': {
    title: 'Chord Quality (Flavor)',
    body: 'Choose the harmonic color of the chord—Major, Minor, Dominant 7th, 9th, Diminished, or Augmented.',
  },
  'chord-fret-lookup-toggle': {
    title: 'Fret Lookup Mode (Home Base)',
    kbd: 'L',
    body: 'Lock your bar at a single fret (like Fret 5 or Fret 7) to discover every chord you can play right there using different pedals and string grabs.',
  },
  'chord-filters-drawer-btn': {
    title: 'Chord Voicing & Mechanical Filters',
    body: 'Filter grips by Voicing Style (Drop 2, Rootless, Shells), Inversion (Root, 1st, 2nd, 3rd), Fret Zone, Pedal Count, or Bar Slants.',
  },
  'voicing-filter-four_way_close': {
    title: 'Four-Way Close Voicing',
    body: 'All four chord notes packed as tightly together as possible within a single octave—classic punchy horn-section sound.',
  },
  'voicing-filter-drop_2': {
    title: 'Drop 2 Voicing',
    body: 'Takes the second-highest note of a close chord and drops it down an octave—gives a warm, wide, piano-like spread that sits naturally on pedal steel.',
  },
  'voicing-filter-drop_3': {
    title: 'Drop 3 Voicing',
    body: 'Drops the third-highest note down an octave for an open, airy voicing with a rich low voice.',
  },
  'voicing-filter-shell': {
    title: 'Shell Voicing (3rds & 7ths)',
    body: 'Strips the chord down to its essential guide tones (Root, 3rd, and 7th)—leaves plenty of breathing room for the rest of the band.',
  },
  'voicing-filter-rootless': {
    title: 'Rootless Voicing (Bill Evans Style)',
    body: 'Leaves out the root note (since the bass player already has it covered) so your 3- or 4-finger grab can pack in lush 9ths, 11ths, and 13ths.',
  },
  'voicing-filter-quartal': {
    title: 'Quartal / "So What" Voicing',
    body: 'Stacks notes in 4ths instead of traditional 3rds—creates a modern, open, modal jazz sound (think Miles Davis or Steely Dan).',
  },
  'voicing-filter-upper_structure': {
    title: 'Upper Structure Triad',
    body: 'Plays a simple bright triad on the upper strings that forms tensions (like #9, #11, or 13) over a lower bass root.',
  },
  'grip-card-stamp-prog': {
    title: 'Send Grip to Progression Lab (+ Prog)',
    body: 'Append this exact chord and fret/pedal grip to the end of your chord progression.',
  },
  'grip-card-stamp-tab': {
    title: 'Stamp Grip to Tab Writer (+ Tab)',
    body: 'Write this exact fret and pedal grip onto the currently selected beat in Tab Writer.',
  },
  'grip-card-stamp-chart': {
    title: 'Stamp Grip to Chart Writer (+ Chart)',
    body: 'Attach this chord and its neck grip to any bar in your Nashville Number chart.',
  },
  'grip-card-queue': {
    title: 'Add to Grip Queue (+ Queue)',
    body: 'Save this grip to your comparison scratchpad so you can audition several voicings side by side.',
  },

  // 4. SCALES MODE (SCALE EXPLORER)
  'scale-topology-pockets': {
    title: '5-Fret Pockets (Box Shapes)',
    body: 'Slices the scale into comfortable 5-fret zones where you can play an entire melody without sliding your bar all over the neck.',
  },
  'scale-topology-tracks': {
    title: '2 & 3-String Harmony Tracks',
    body: 'Shows you how to walk harmonized 3rds, 6ths, or triads up and down a dedicated pair or trio of strings using pedals and levers.',
  },
  'scale-topology-harmonized': {
    title: '4-String Harmonized Chord Scales',
    body: 'Harmonizes every note of the scale into a full 4-note chord (including Barry Harris 6th-Diminished and Diatonic 7th chord scales).',
  },
  'scale-topology-map': {
    title: 'Full-Neck Scale Map',
    body: 'Lights up the entire fingerboard with degree numbers, core chord-tone skeletons (1·3·5·7), or sweet-spot color tensions (9·11·13).',
  },
  'scale-step-scrubber': {
    title: 'Scale Step Scrubber (Step 1..8)',
    body: 'Click any degree step to spotlight and hear that exact harmonized dyad, triad, or 4-note chord directly on the main fretboard.',
  },
  'scale-run-btn': {
    title: 'Play Scale Run (▶ Run)',
    body: 'Automatically walk up the scale step-by-step on the fretboard so you can hear the harmony line in motion.',
  },
  'scale-pocket-show-on-neck': {
    title: 'Spotlight Pocket on Main Neck',
    body: 'Isolate this exact 5-fret box on the big top fretboard (dimming notes outside the pocket) so you can practice it hands-on.',
  },

  // 5. GRIP LAB (REVERSE CHORD ANALYZER)
  'grip-lab-implied-bass-btn': {
    title: 'Implied Bass (Phantom Root)',
    body: 'Pick what note the bass player is holding down underneath you—watch how your exact same steel grip transforms into a 9th, 11th, or 13th chord!',
  },
  'grip-lab-candidates-list': {
    title: 'Harmonic Interpretations',
    body: 'Many steel grips can function as more than one chord depending on context (e.g., Am7 vs. C6). Click any interpretation to see how each string functions.',
  },

  // 6. PROGRESSION LAB
  'prog-setup-drawer-btn': {
    title: 'Progression Setup & Chart Parser',
    body: 'Load classic country, swing, or jazz turnarounds, choose your preferred fret zone, or type a custom chord chart to parse.',
  },
  'prog-auto-voice-btn': {
    title: 'Auto-Voice Smooth Path',
    body: 'Calculates the smartest sequence of grips from chord to chord—prioritizing shared frets and pedal/lever pivots over big bar jumps.',
  },
  'prog-card-alts-btn': {
    title: 'Swap Alternate Grip (⇄ Alts)',
    body: 'Don’t love the suggested grip for this chord? Click here to audition other nearby frets and pedal combinations for this slot.',
  },
  'prog-export-tab-btn': {
    title: 'Send Progression to Tab Writer (➔ Tab)',
    body: 'Lay out your entire voiced chord progression beat-by-beat inside Tab Writer.',
  },
  'prog-export-chart-btn': {
    title: 'Send Progression to Chart Writer (➔ Chart)',
    body: 'Populate your Nashville Number chart bars directly from this chord sequence.',
  },

  // 7. PICKING DRILLS
  'drills-setup-drawer-btn': {
    title: 'Workout Setup (Pattern, Strings & BPM)',
    body: 'Choose your right-hand roll pattern (Forward, Reverse, Alternating, Block Chord, Pinch), target string set, tempo, and timer.',
  },
  'drills-start-btn': {
    title: 'Start / Stop Picking Workout',
    kbd: 'Space',
    body: 'Launch the visual right-hand picking guide and metronome.',
  },

  // 8. TRAINER (APPLIED STEEL & EAR TRAINING)
  'trainer-track-steel': {
    title: 'Applied Steel Track (Neck & Copedent)',
    body: 'Hands-on drills built specifically for pedal steel: Note Radar, String Target, Copedent Pulls, Grip Chord ID, Staff-to-Tab, and Same-Fret Pivots.',
  },
  'trainer-track-ear-classic': {
    title: 'Classic Ear Training Curriculum',
    body: 'A 28-chapter step-by-step ear training course covering intervals, triads, 7th chords, inversions, and melodic dictation.',
  },
  'trainer-track-ear-easy': {
    title: 'Easy Ear Start',
    body: 'Gentle, beginner-friendly listening games to build confidence hearing major vs. minor and high vs. low intervals.',
  },
  'trainer-track-arcade': {
    title: 'Arcade Blitz (90-Second Challenge)',
    body: 'Fast-paced timed streak mode—build multipliers and test your reflexes on the neck or by ear.',
  },
  'trainer-root-wheel': {
    title: 'Circle-of-Fifths Root Wheel',
    body: 'Tap the root note (arranged like a clock with C at 12 o’clock, sharp keys to the right, flat keys to the left).',
  },
  'trainer-quality-wheel': {
    title: 'Chord Quality / Accidental Wheel',
    body: 'Tap the chord quality (Maj7, m7, 7) or accidental (♯, ♭, ♮) to complete your answer.',
  },

  // 9. CHART WRITER (NASHVILLE NUMBER SYSTEM)
  'chart-key-selector': {
    title: 'Concert Key (Instant Transpose)',
    body: 'Change the song’s key signature—all Nashville numbers stay the same while letter chords and audio playback transpose automatically.',
  },
  'chart-display-mode-toggle': {
    title: 'Number vs. Letter Chord View (123 / ABC)',
    body: 'Toggle the chart between Nashville Numbers (1, 4, 5, 6m) and standard concert letter chords (C, F, G, Am).',
  },
  'chart-section-slicer-btn': {
    title: 'Section Slicer (✂ Stamp Section Break)',
    body: 'When armed, click any bar on the chart to start a new song section (Intro, Verse, Chorus, Steel Solo, Tag) right on that bar.',
  },
  'chart-deck-1-tab': {
    title: 'Deck 1: Chords, Rhythm & Song Form',
    body: 'Tap numbers (1–7), chord qualities, rhythm articulation symbols (◇ Diamond hold, < Push, ≥ Walkup), and bar splits.',
  },
  'chart-deck-2-tab': {
    title: 'Deck 2: Notation, Tab & Lyrics',
    body: 'Attach vocal lyrics, dynamics (p, mf, ff), or engrave custom melody notation and pedal steel tab directly inside a chart bar.',
  },
  'chart-deck-3-tab': {
    title: 'Deck 3: Harmony & Pedal Pivot Assistant',
    body: 'Find playable grips for the active bar and discover smooth pedal/lever pivots into the next bar.',
  },

  // 10. TAB WRITER (GRAND STAFF + 10/12-STRING TAB)
  'tab-entry-mode-toggle': {
    title: 'Stack vs. Auto-Advance Entry',
    kbd: 'M',
    body: 'In 🧱 Stack mode, clicking strings builds a multi-string chord on the current beat. In ⏩ Auto-Adv mode, each note you enter automatically steps forward to the next beat for fast melody writing.',
  },
  'tab-duration-pill': {
    title: 'Beat Note Duration',
    body: 'Set the rhythmic value of the selected beat—Whole (𝅝), Half (𝅗𝅥), Quarter (♩), Eighth (♪), or Sixteenth ( sixteenth ).',
  },
  'tab-carry-btn': {
    title: 'Carry Grip to Next Beat (⧉ Carry)',
    kbd: 'C',
    body: 'Copy the current beat’s fret and active strings into the next beat so you can add a pedal press or bar slide without re-typing.',
  },
  'tab-morph-btn': {
    title: 'Morph / Auto-Pivot to Next Chord (✨ Morph)',
    body: 'Let Pedalgogue suggest the closest pedal or knee-lever move from your current beat into a new target chord.',
  },
  'tab-play-beat-btn': {
    title: 'Audition Current Beat (⚡ Play Beat)',
    body: 'Pluck just the currently selected beat column so you can check your grip and pedal pulls.',
  },
  'tab-pos-inspector-pill': {
    title: 'Alternate Neck Position (⇄ Pos)',
    body: 'Plays the exact same sounding pitches on a different fret and pedal combination—click any pill to move your beat to that position in one click.',
  },
  'tab-midi-popover-btn': {
    title: 'MIDI Import & Built-In Licks (🎹 MIDI & Samples)',
    body: 'Import any standard .mid file (with automatic pickup-bar detection) or load classic E9 and C6 pedal steel licks.',
  },
  'tab-stamp-to-chart-btn': {
    title: 'Stamp Phrase to Chart Writer (✂ Stamp to Chart)',
    body: 'Send a 1- to 8-bar lick from Tab Writer directly into your Nashville Number chart asNotation Only, Tab Only, or Both.',
  },
};

export const PG_USER_MANUAL_CHAPTERS: ManualChapter[] = [
  {
    id: 'basics',
    chapterNumber: 1,
    shortTitle: 'Ch 1 · Neck, Bar & Pedals',
    title: 'Chapter 1: Getting Your Bearings — The Neck, Bar & Pedals',
    subtitle: 'How the top Fretboard Cabinet, Tone Bar, and Pedal & Knee Lever Bay work together across every mode.',
    sections: [
      {
        heading: 'How to Read the Fretboard Cabinet',
        paragraphs: [
          'The wooden Fingerboard at the top of Pedalgogue is your live pedal steel neck. String 1 (highest string nearest the audience) is at the top, and String 10 or 12 (lowest string nearest you) is at the bottom—just like looking down at your guitar from behind the seat.',
          'The left column is frozen in place as you scroll and shows each string number (S1–S10/S12) along with its current pitch. Whenever you engage a pedal or knee lever, you will see the string tuning and note badges update immediately.',
        ],
        bullets: [
          'Move Your Tone Bar: Click any Fret Number (0–24) along the top rail (or press the Left/Right arrow keys) to slide your steel bar to that fret.',
          'Pluck Any Note: Click any cell on the neck to hear that note ring through the WebAudio pedal steel synth.',
          'Slim Neck View ([ ↕ Slim Neck ]): Compacts the vertical height of the neck by 35% so you can comfortably see both the fretboard and your chord cards, charts, or tab below.',
        ],
      },
      {
        heading: 'Using Pedals (P1–P8) & Knee Levers (LKL–RKR)',
        paragraphs: [
          'Directly beneath or beside the neck sits your Pedal & Knee Lever Bay. Clicking a pedal or lever presses it down and holds it (latching mode) so you can keep your hands free to explore the neck.',
          'Hover over (or touch-and-hold on mobile) any pedal or lever button to see a live plain-English readout of exactly which strings it raises or lowers on your active tuning.',
        ],
      },
    ],
    decoderTable: [
      { control: 'Fret Header (0–24)', meaning: 'Slides your tone bar to that fret and highlights the notes underneath.' },
      { control: 'P1–P8 / LKL–RKR', meaning: 'Presses or releases a floor pedal or knee lever (keyboard shortcuts 1–9).' },
      { control: '[ Open / Clear ] (0)', meaning: 'Releases all pedals and knee levers at once, returning to open tuning.' },
      { control: '[ ↕ Slim Neck ]', meaning: 'Shrinks the fretboard height so more workspace fits on your screen.' },
      { control: '[ 🔊 Strum ] / [ 🎶 Roll ]', meaning: 'Strums all active strings together (Space) or picks them low-to-high (A).' },
    ],
  },
  {
    id: 'copedent',
    chapterNumber: 2,
    shortTitle: 'Ch 2 · Your Guitar Setup',
    title: 'Chapter 2: Setting Up Your Guitar (E9, C6, U12 & Custom Copedents)',
    subtitle: 'Choosing your neck, customizing your pedal pulls, and dialing in Sweetened Temperament.',
    sections: [
      {
        heading: 'Switching Necks (E9, C6 & 12-String Universal)',
        paragraphs: [
          'Use the Neck Selector dropdown in the top header to switch between Standard 10-String E9 (Nashville tuning with A, B, C pedals and Emmons/Day levers), 10-String C6 (Texas swing and jazz tuning with P4–P8), and 12-String Universal (E9/B6).',
          'Every single tool in Pedalgogue—Chord Explorer, Scale Pockets, Grip Lab, Progression Lab, and Trainer—recalculates its grips in real time to match your active neck.',
        ],
      },
      {
        heading: 'Customizing Your Personal Guitar & Sweetened Tuning',
        paragraphs: [
          'Does your guitar have a split on LKV, a lower on RKL, or a custom pedal setup? Click the Copedent Studio button in the header to edit open string pitches and change any pedal raise or lower in semitones.',
          'In the Sound & Studio popover, you can also toggle between Equal Temperament (standard piano tuning) and Sweetened Temperament (classic pedal steel cabinet-drop and 3rd/6th sweetening so your major triads ring beatless and pure).',
        ],
      },
    ],
    decoderTable: [
      { control: 'Neck Dropdown (E9 / C6 / U12)', meaning: 'Switches the entire workstation between E9, C6, Universal 12, or Saved Custom presets.' },
      { control: '🔧 Copedent Studio', meaning: 'Opens the tuning & pull matrix so you can match your physical guitar.' },
      { control: '🔊 Studio Synth & Tone', meaning: 'Adjusts volume, reverb, vibrato, and Sweetened vs. Equal Temperament.' },
    ],
  },
  {
    id: 'chords',
    chapterNumber: 3,
    shortTitle: 'Ch 3 · Chords',
    title: 'Chapter 3: Chords (Chord Explorer) — Finding Grips & Reverse Lookup',
    subtitle: 'Find every playable grip for any chord—or lock in a fret and see every chord hiding right under your bar.',
    associatedModeId: 'chords',
    sections: [
      {
        heading: 'Two Ways to Explore Chords',
        bullets: [
          '1. Standard Chord Search: Pick a Root Note (C–B) and a Chord Quality (Maj7, m7, 9, m7b5, etc.). Pedalgogue scans your entire neck and pedal combinations to find every playable 3- and 4-string right-hand grab.',
          '2. [ 🔍 Fret Lookup ] ("Pocket Home Base"): Click Fret Lookup and pick a single fret (say, Fret 5). Instead of jumping all over the neck, Pedalgogue shows you every chord you can play right at Fret 5 just by changing your pedals, levers, and string grabs.',
        ],
      },
      {
        heading: 'Reading a Grip Card & Plain-English Voicing Styles',
        paragraphs: [
          'Every Grip Card shows a true 10- or 12-string vertical slice of your neck so you can immediately see the physical string gaps between your Thumb, Index, and Middle picks. Clicking any card spotlights that grip on the top neck, presses its pedals, and plays the chord.',
          'Open [ 🎛 Filters ▾ ] to filter grips by mechanical or jazz voicing styles without needing a music degree:',
        ],
        bullets: [
          'Drop 2: Takes the second-highest note of a tight chord and drops it an octave—gives a warm, wide spread that falls naturally under a 3- or 4-finger steel grab.',
          'Shell Voicing: Just the essential Root, 3rd, and 7th—great when playing behind a singer or horn section.',
          'Rootless (A & B): Leaves out the root note (since your bass player already plays it) so your fingers can grab rich 9ths and 13ths.',
          'Quartal / "So What": Stacks 4ths instead of 3rds for an open, modern jazz/fusion sound.',
        ],
      },
    ],
    decoderTable: [
      { control: '[ 🔍 Fret Lookup ]', meaning: 'Shows every chord available at a single fret without moving your bar.' },
      { control: '[ 🎛 Filters ▾ ]', meaning: 'Opens filters for Voicing Style, Inversion, Fret Zone, Pedal Count, and Bar Slants.' },
      { control: '[ + Prog ] / [ + Tab ] / [ + Chart ]', meaning: 'Stamps that exact grip into Progression Lab, Tab Writer, or Chart Writer.' },
      { control: '[ + Queue ]', meaning: 'Pins the grip into your comparison tray to audition side-by-side.' },
    ],
  },
  {
    id: 'scales',
    chapterNumber: 4,
    shortTitle: 'Ch 4 · Scales',
    title: 'Chapter 4: Scales (Scale Explorer) — Pockets, Harmony Tracks & Chord Scales',
    subtitle: 'Break full-neck scales into playable 5-fret boxes, two-string harmony tracks, and 4-note harmonized chord scales.',
    associatedModeId: 'scales',
    sections: [
      {
        heading: 'The 4 Scale Views Explained Simply',
        bullets: [
          '🗂 5F Pockets (Box Shapes): Slices the scale into comfortable 5-fret zones. Each pocket card is a miniature physical cutout of your neck showing which strings, frets, and pedals let you play the scale without big bar slides.',
          '🎶 2 & 3-Str Tracks (Harmonized Runs): Shows you how to walk double-stops (3rds and 6ths) or 3-string triads up and down a dedicated set of strings—the bread-and-butter of classic E9 and C6 fills.',
          '🎹 4-Str Harmonized (Chord Scales): Turns every single step of the scale into a full 4-note grip. Includes Diatonic 7th scales and Barry Harris Major & Minor 6th-Diminished scales (an 8-note scale that alternates tonic 6th chords with diminished passing chords).',
          '🗺 Full-Neck Map: Lights up the whole fingerboard with scale degrees, chord-tone skeletons (1·3·5·7), or diagonal multi-octave runs.',
        ],
      },
      {
        heading: 'Practicing directly on the Main Fingerboard',
        paragraphs: [
          'When you are in 2 & 3-Str Tracks or 4-Str Harmonized mode, use the Step Scrubber (Step 1..8) right in the fretboard header to walk through each harmonized grip directly on the main fingerboard, or press [ ▶ Run ] to hear the entire harmonized line played in sequence.',
        ],
      },
    ],
    decoderTable: [
      { control: '🗂 5F Pockets', meaning: 'Displays compact 5-fret box positions for playing melodies in one area of the neck.' },
      { control: '🎶 2 & 3-Str Tracks', meaning: 'Shows harmonized 2-note (dyad) and 3-note (triad) string tracks across the scale.' },
      { control: '🎹 4-Str Harmonized', meaning: 'Builds 4-note chords on every step of the scale (Diatonic 7th or Barry Harris 6th-Dim).' },
      { control: '[ 🎸 Show on Neck ]', meaning: 'Spotlights that specific 5-fret pocket or track step directly on the top fretboard.' },
      { control: '[ ▶ Run ]', meaning: 'Plays the active scale pocket or harmonized track from low to high.' },
    ],
  },
  {
    id: 'grips',
    chapterNumber: 5,
    shortTitle: 'Ch 5 · Grip Lab',
    title: 'Chapter 5: Grip Lab — "What Chord Is This?"',
    subtitle: 'Place any combination of strings and pedals on the neck and see every chord name and interval role.',
    associatedModeId: 'grips',
    sections: [
      {
        heading: 'Reverse-Engineering Any Grip on Your Neck',
        paragraphs: [
          'Stumbled onto a great-sounding grip on your guitar and want to know what to call it? Switch to Grip Lab, press any pedals or knee levers you are holding, and click the strings you are picking on the fretboard.',
          'Tip: Clicking a string adds it and plays its note; clicking an already-selected string removes it silently so you can tweak notes cleanly.',
        ],
      },
      {
        heading: 'Implied Bass (Playing With a Bass Player)',
        paragraphs: [
          'On pedal steel, the same 3- or 4-string grab can act as five different chords depending on what note the bass player is hitting underneath you. Click [ 🎸 Implied Bass ▾ ] and pick a bass root—for example, play an E minor triad on your upper strings over a C bass note, and Grip Lab will show you how you are actually playing a lush Cmaj7!',
        ],
      },
    ],
    decoderTable: [
      { control: 'Fretboard String Click', meaning: 'Adds a string/fret to your custom grip (click again to silently remove it).' },
      { control: '[ 🎸 Implied Bass ▾ ]', meaning: 'Tests your current steel grip over any bass player root note (C–B).' },
      { control: '[ ✕ Clear Grip (N) ]', meaning: 'Clears all picked strings on the neck so you can build a new grip.' },
      { control: 'Candidate Chord Cards', meaning: 'Shows all valid chord names for your notes, ranked from most direct to rootless extensions.' },
    ],
  },
  {
    id: 'progression',
    chapterNumber: 6,
    shortTitle: 'Ch 6 · Progression Lab',
    title: 'Chapter 6: Progression Lab — Smooth Voice-Leading Through Changes',
    subtitle: 'Stop jumping 7 frets between chords—find the closest bar slides and pedal pivots across any chord progression.',
    associatedModeId: 'progression',
    sections: [
      {
        heading: 'Building & Auto-Voicing a Progression',
        bullets: [
          '1. Set Your Changes: Open [ ⚙ Setup ▾ ] to pick a built-in progression (Country Turnaround, I–vi–ii–V, Blues, Jazz Rhythm Changes), type a quick chart (like C | Am7 | Dm7 | G7), or click any chord badge directly on the progression strip to edit it.',
          '2. Click [ ✨ Auto-Voice Path ]: Pedalgogue analyzes every chord in sequence and chooses grips that stay in the same neck neighborhood—maximizing common tones and pedal/lever pivots.',
          '3. Audition & Swap ([ ⇄ Alts ]): Click any card in the strip to hear it and see its fret/pedal delta from the previous chord. Click [ ⇄ Alts ] on any card to try alternative grips for that chord.',
        ],
      },
    ],
    decoderTable: [
      { control: '[ ⚙ Setup ▾ ]', meaning: 'Opens presets, target Fret Zone, Voicing style preference, and text chart parser.' },
      { control: '[ ✨ Auto-Voice Path ]', meaning: 'Calculates the smoothest, minimum-movement grip path across your chords.' },
      { control: '[ ⇄ Alts ]', meaning: 'Opens a picker of alternate playable grips for that specific chord slot.' },
      { control: '[ ➔ Tab ] / [ ➔ Chart ]', meaning: 'Exports the entire voiced progression into Tab Writer or Chart Writer.' },
    ],
  },
  {
    id: 'drills',
    chapterNumber: 7,
    shortTitle: 'Ch 7 · Picking Drills',
    title: 'Chapter 7: Picking Drills — Right-Hand Rolls & Pick Blocking',
    subtitle: 'Build smooth, effortless right-hand Thumb-Index-Middle (T·I·M) rolls and pinpoint string accuracy.',
    associatedModeId: 'drills',
    sections: [
      {
        heading: 'How to Run a Right-Hand Workout',
        paragraphs: [
          'Your right hand is the engine of your tone. Picking Drills lets you hold any chord grip on the neck while practicing classic pedal steel picking patterns against a steady pulse.',
        ],
        bullets: [
          'Choose Your Pattern in [ ⚙ Setup ▾ ]: Forward Rolls (T → I → M), Reverse Rolls (M → I → T), Alternating Thumb-Finger rolls, Pinch/Block Chords, or Wide String Skips.',
          'Pick Your String Group: Practice on tight adjacent grips (S3·S4·S5), classic E9 grips (S4·S5·S6, S5·S6·S8), or wide C6 grabs.',
          'Press [ ▶ Start Workout ]: Watch the live finger prompt (T / I / M) and string highlight step in time with the synth and metronome.',
        ],
      },
    ],
    decoderTable: [
      { control: '[ ⚙ Setup ▾ ]', meaning: 'Configures Pattern Set, String Group, Workout Minutes, and Tempo (BPM).' },
      { control: '[ ▶ Start Workout ]', meaning: 'Starts or stops the interactive right-hand picking trainer and auto-collapses setup.' },
      { control: 'T · I · M Badges', meaning: 'Shows which right-hand finger (Thumb, Index, Middle, or Ring) plucks each step.' },
    ],
  },
  {
    id: 'trainer',
    chapterNumber: 8,
    shortTitle: 'Ch 8 · Trainer',
    title: 'Chapter 8: Trainer — Fretboard Quizzes & Ear Training',
    subtitle: 'Master your neck geography, pedal pulls, sight-reading, and musical ear with instant feedback.',
    associatedModeId: 'trainer',
    sections: [
      {
        heading: '🎸 Applied Steel Drills vs. 🎧 Ear Training',
        bullets: [
          '🎸 Applied Steel (Default): Built specifically for pedal steel players—includes Note Radar (find notes on the neck), String Target, Copedent Pulls (which pedal raises/lowers which string), Grip Chord ID, Chord Input, Staff-to-Tab sight reading, and Same-Fret Pivots.',
          '🎧 Ear Training (Classic & Easy): Structured listening courses where you identify intervals, triads, 7th chords, and scale degrees by ear.',
          '⚡ Arcade Blitz: A 90-second high-score streak mode for quick daily warmups.',
        ],
      },
      {
        heading: 'Using the Two-Wheel Answer Pad',
        paragraphs: [
          'Whenever a quiz asks you to name a chord or a single note, you can answer using the dual Circle-of-Fifths wheels: tap the Root Note on the left wheel (with C at 12 o’clock) and the Chord Quality or Accidental (♯, ♭, ♮, 𝄪, 𝄫) on the right wheel—or simply type the answer in the text box.',
        ],
      },
    ],
    decoderTable: [
      { control: '🎸 Applied Steel', meaning: 'Fretboard, copedent, grip identification, and sight-reading drills for your active neck.' },
      { control: '🎧 Ear: Classic / 🌱 Easy', meaning: 'Progressive ear-training chapters for intervals, chords, and progressions.' },
      { control: '⚡ Arcade Blitz', meaning: '90-second rapid-fire challenge with streak multipliers.' },
      { control: '[ ← Back ]', meaning: 'Exits the active quiz round and returns to the Trainer curriculum hub.' },
      { control: '[ Why? ⓘ ]', meaning: 'Explains the notes and intervals of the answer whenever you miss a question.' },
    ],
  },
  {
    id: 'chart-writer',
    chapterNumber: 9,
    shortTitle: 'Ch 9 · Chart Writer',
    title: 'Chapter 9: Chart Writer — Bandstand Number & Mini-Tab Charts',
    subtitle: 'Build 1-page gig charts with P/U pickups, inline auto-cropped mini-tabs, winged repeats, cross-bar ties, and danger-zone highlights.',
    associatedModeId: 'chart-writer',
    sections: [
      {
        heading: 'Writing a Bandstand Chart in 4 Focused Decks',
        paragraphs: [
          'Click any bar on the chart canvas to select it and scale individual elements inline, or open the Bar Inspector:',
        ],
        bullets: [
          'Deck 1 — Chords & NNS: Tap 1–7 or NC (No-Chord Diamond) to enter harmonies, apply Beat Dots (•, ••, •••) for split-bar beat counts, Mid-Line Extension Dots (·), partial split-bar ◇ Diamonds, ^ Push anticipations, and cross-barline ‿ Ties.',
          'Deck 2 — Form & Highlighter: Drop oversized Winged Repeat Brackets ([||: and :||] x3), mark ⇥ Start Col 2 Here for 1-page two-column overflow, attach Sideman Playing Cues and Continuity Arrows, and use the yellow Danger-Zone Highlighter Pen on D.S./D.C. jumps and Modulations.',
          'Deck 3 — Mini-Tab & Grips: Stamp tab directly into any measure cell with Auto-Crop Active Strings and Integrated Stems/Beams enabled, toggle SQ (Volume Squeeze), RLS (Release), * Chime, or ◯ Circled Target Grips per beat step, and edit Vertical Grip Slices.',
          'Deck 4 — Notation & Harmony: Switch between the Live Staff/Slash Engraver and Functional Harmony & 4-Bar Cadence Macros.',
        ],
      },
      {
        heading: 'Bandstand Header, P/U Pickups & 1-Page Print Fit',
        paragraphs: [
          'Click the top chart header (Key circle, Tempo, Swing/Feel badge) to toggle and configure an optional P/U (Pickup) count-in row with rhythm cues and instrument tags (GTR, AC GTR, DRUMS / SN, FIDDLE, STEEL). Switch between 1 Col and 2 Col right in the top bar so long charts stay comfortably on one page.',
        ],
      },
    ],
    decoderTable: [
      { control: 'Key Circle + P/U Row', meaning: 'Top-left circled key transposes the chart; optional P/U row shows the pickup rhythm and lead instrument.' },
      { control: '[1 Col | 2 Col] & ⇥ Col 2', meaning: 'Splits later sections into a second column for single-page bandstand reading and printing.' },
      { control: 'Auto-Crop Mini-Tab', meaning: 'Shows only the contiguous active strings of a stamped lick with integrated stems, beams, SQ, and RLS markings.' },
      { control: 'Highlighter Pen', meaning: 'Applies high-contrast yellow danger-zone highlighting to D.C./D.S. jumps, trap callouts, and modulations.' },
      { control: '[Print / Paper]', meaning: 'Renders crisp black-ink-on-paper styling with preserved yellow highlights, winged repeats, and 2-column page layout.' },
    ],
  },
  {
    id: 'tab-writer',
    chapterNumber: 10,
    shortTitle: 'Ch 10 · Tab Writer',
    title: 'Chapter 10: Tab Writer — Composing Tab, Sheet Music & Converting MIDI',
    subtitle: 'Write 10- or 12-string pedal steel tab locked 1:1 with a Grand Staff—or convert any MIDI file into playable steel tab.',
    associatedModeId: 'tab-writer',
    sections: [
      {
        heading: 'Entering Notes: Stack vs. Auto-Advance',
        bullets: [
          'Direct Fret Typing: Click any cell in the Tab grid and type a fret number (0–24) on your keyboard, or click a string/fret on the top Fingerboard. Use the Arrow Keys (↑/↓/←/→) to move around the grid like a spreadsheet.',
          '🧱 Stack Mode vs. ⏩ Auto-Advance: In Stack Mode, clicking strings adds notes to the same beat column so you can build a 3- or 4-note chord. In Auto-Advance Mode, each note you pick automatically steps forward to the next beat so you can write single-note melodies fast.',
          '⧉ Carry & ✨ Morph: Click [ ⧉ Carry ] to duplicate your current grip into the next beat (great for holding a chord while engaging a pedal), or [ ✨ Morph ] to voice-lead into a new chord.',
        ],
      },
      {
        heading: 'Exploring Alternate Positions (⇄ Pos) & Importing MIDI',
        paragraphs: [
          'At the bottom of Tab Writer sits the 1-line Voice Inspector (⇄ Pos). Whenever you click a beat, Pedalgogue calculates every other fret and pedal combination on your neck that produces those exact same pitches—click any pill to move your lick to a smoother spot on the neck.',
          'Open [ 🎹 MIDI & Samples ▾ ] to load built-in E9/C6 licks or drop in a .mid file. Pedalgogue automatically detects pickup bars (anacrusis) and maps the notes onto playable pedal steel strings and pedals.',
        ],
      },
    ],
    decoderTable: [
      { control: '🧱 Stack / ⏩ Auto-Adv', meaning: 'Chooses whether new notes stack into a chord on the current beat or advance to the next beat.' },
      { control: '[ ⧉ Carry ] (C)', meaning: 'Copies the current beat’s fret and strings into the next beat.' },
      { control: '[ ⚡ Play Beat ]', meaning: 'Auditions only the currently selected beat column.' },
      { control: '⇄ Pos Inspector Pills', meaning: 'Moves the current beat’s notes to an alternate fret and pedal combination.' },
      { control: '[ ✂ Stamp to Chart ]', meaning: 'Sends a 1- to 8-bar tab phrase into Chart Writer as Notation, Tab, or Both.' },
    ],
  },
];

export const PG_PLAIN_ENGLISH_GLOSSARY: GlossaryTerm[] = [
  {
    term: 'Copedent',
    category: 'Steel Mechanics',
    plainEnglish: 'The setup chart of your pedal steel—which notes your open strings are tuned to, and which strings each floor pedal and knee lever raises or lowers.',
  },
  {
    term: 'Drop 2 Voicing',
    category: 'Voicings & Chords',
    plainEnglish: 'Takes the second-highest note of a tight 4-note chord and drops it down an octave. This creates a warm, balanced spread that fits naturally under a 3- or 4-finger pedal steel grab.',
  },
  {
    term: 'P/U (Pickup Header)',
    category: 'Bandstand Charts',
    plainEnglish: 'A short intro cue bar above the Intro showing who plays the pickup notes (for example GTR, DRUMS / SN, or STEEL) and the exact pickup rhythm so the whole band lands Beat 1 together.',
  },
  {
    term: 'SQ & RLS (Squeeze / Release)',
    category: 'Steel Mechanics',
    plainEnglish: 'Bandstand mini-tab markings: SQ marks a smooth volume-pedal swell or squeeze into a pedal pull, and RLS marks smoothly releasing an engaged pedal or knee lever off a held note.',
  },
  {
    term: 'Auto-Crop Mini-Tab & Split-Bar Beat Dots',
    category: 'Bandstand Charts',
    plainEnglish: 'Auto-Crop trims unused outer strings so a measure mini-tab shows only the contiguous active band (like Strings 4–8) with stems and beams underneath; Beat Dots (•, ••) above split-bar numbers show how many beats each chord gets.',
  },
  {
    term: 'Danger-Zone Highlighter',
    category: 'Bandstand Charts',
    plainEnglish: 'A high-visibility yellow marker highlight reserved specifically for D.S./D.C. jumps, conditional traps (1ST TIME ONLY), and key modulations (MOD ↑ 1W in A) so your eye catches them on stage.',
  },
  {
    term: 'Shell Voicing',
    category: 'Voicings & Chords',
    plainEnglish: 'A lean 2- or 3-note grip using just the essential guide tones (the Root, 3rd, and 7th) so your chord defines the harmony clearly without muddying up the band.',
  },
  {
    term: 'Rootless Voicing',
    category: 'Voicings & Chords',
    plainEnglish: 'A chord grip that leaves out the root note (since the bass player is already playing it) so your fingers can grab colorful 9ths, 11ths, and 13ths.',
  },
  {
    term: 'Quartal / "So What" Voicing',
    category: 'Voicings & Chords',
    plainEnglish: 'Stacks notes in intervals of 4ths instead of standard 3rds—giving an open, modern jazz or Western swing texture.',
  },
  {
    term: 'Implied Bass (Phantom Root)',
    category: 'Voicings & Chords',
    plainEnglish: 'How your steel grip sounds when a bass player hits a different root note underneath you (for example, playing an E minor grip over a C bass note creates a Cmaj7 sound).',
  },
  {
    term: 'Barry Harris 6th-Diminished',
    category: 'Scales & Harmony',
    plainEnglish: 'An 8-note scale that adds a passing half-step between the 5th and 6th degrees. When harmonized in 4-note grips, every other chord alternates smoothly between a rich 6th chord and a diminished 7th chord.',
  },
  {
    term: '5-Fret Pocket',
    category: 'Scales & Harmony',
    plainEnglish: 'A compact 5-fret neighborhood on the neck where you can play an entire scale or melody using your pedals and levers without making big bar jumps.',
  },
  {
    term: 'Sweetened Temperament',
    category: 'Steel Mechanics',
    plainEnglish: 'Slight, intentional tuning offsets (inspired by Jeff Newman and Buddy Emmons) that tame the harsh "beats" of equal temperament so your major 3rds and 6ths ring pure and smooth.',
  },
  {
    term: 'Anacrusis (Pickup Bar)',
    category: 'Tab & Chart Writing',
    plainEnglish: 'A partial measure of pickup notes at the very beginning of a song that leads into the first strong downbeat of Bar 1.',
  },
  {
    term: 'Diamond (◇) & Push (<)',
    category: 'Tab & Chart Writing',
    plainEnglish: 'In Nashville Number charts, a Diamond (◇) means strike the chord once and let it ring; a Push (<) means hit the chord a half-beat early (on the "and" of 4).',
  },
  {
    term: 'Stack vs. Auto-Advance',
    category: 'Tab & Chart Writing',
    plainEnglish: 'In Tab Writer, Stack mode lets you click multiple strings to build a chord on a single beat; Auto-Advance steps forward to the next beat automatically each time you pick a note.',
  },
];

/**
 * Formats a plain-English summary of which strings a pedal or knee lever pulls
 * on the active PedalSteelGuitar copedent (e.g., "Pulls: S5 (B → C♯) · S10 (B → C♯)").
 */
export function getDynamicCopedentPullSummary(
  controlId: string | null | undefined,
  psg: PedalSteelGuitar | null | undefined
): string | null {
  if (!controlId || !psg || !psg.pedals) return null;
  const normalized = controlId.trim().toUpperCase();
  const aliasMap: Record<string, string[]> = {
    P1: ['P1', 'A'],
    P2: ['P2', 'B'],
    P3: ['P3', 'C'],
    A: ['A', 'P1'],
    B: ['B', 'P2'],
    C: ['C', 'P3'],
  };
  const candidates = aliasMap[normalized] || [normalized];
  const mechKey = Object.keys(psg.pedals).find((k) =>
    candidates.includes(k.toUpperCase())
  );
  if (!mechKey) return null;
  const pullsArray = psg.pedals[mechKey];
  if (!Array.isArray(pullsArray) || pullsArray.length === 0) return null;

  const parts: string[] = [];
  for (let sIdx = 0; sIdx < pullsArray.length; sIdx++) {
    const semitoneDelta = pullsArray[sIdx] || 0;
    if (semitoneDelta === 0) continue;
    const strNum = sIdx + 1;
    const openNoteStr = psg.notes?.[sIdx];
    if (openNoteStr) {
      const fromNote = new Note(openNoteStr);
      const toNote = fromNote.addHalfSteps(semitoneDelta);
      const arrow = semitoneDelta > 0 ? '↑' : '↓';
      parts.push(`S${strNum} (${fromNote.getName()} → ${toNote.getName()}${arrow})`);
    } else {
      const sign = semitoneDelta > 0 ? `+${semitoneDelta}` : `${semitoneDelta}`;
      parts.push(`S${strNum} (${sign}st)`);
    }
  }

  if (parts.length === 0) return null;
  return `Pulls: ${parts.join(' · ')}`;
}

/**
 * Resolves a tooltip entry and optional pedal/lever ID from any interactive DOM element.
 */
export function inferTooltipFromElement(
  el: HTMLElement | null
): { entry: TooltipEntry; mechId?: string } | null {
  if (!el) return null;

  // 1. Explicit data-tip-key
  const explicitKey = el.getAttribute('data-tip-key');
  if (explicitKey && PG_TOOLTIP_REGISTRY[explicitKey]) {
    const mechId = el.getAttribute('data-mech-id') || undefined;
    return { entry: PG_TOOLTIP_REGISTRY[explicitKey], mechId };
  }

  // 2. Check data-testid patterns
  const testId = (el.getAttribute('data-testid') || '').toLowerCase();
  if (testId) {
    if (testId === 'nav-mode-chord' || testId === 'mobile-tab-explore') {
      return { entry: PG_TOOLTIP_REGISTRY['mode-tab-chords'] };
    }
    if (testId === 'nav-mode-scale') {
      return { entry: PG_TOOLTIP_REGISTRY['mode-tab-scales'] };
    }
    if (testId === 'nav-mode-gripanalyzer' || testId === 'mobile-tab-labs') {
      return { entry: PG_TOOLTIP_REGISTRY['mode-tab-grips'] };
    }
    if (testId === 'nav-mode-progression') {
      return { entry: PG_TOOLTIP_REGISTRY['mode-tab-progression'] };
    }
    if (testId === 'nav-mode-righthand') {
      return { entry: PG_TOOLTIP_REGISTRY['mode-tab-drills'] };
    }
    if (testId === 'nav-mode-quiz' || testId === 'mobile-tab-practice') {
      return { entry: PG_TOOLTIP_REGISTRY['mode-tab-trainer'] };
    }
    if (testId === 'nav-mode-nnschart' || testId === 'mobile-tab-write') {
      return { entry: PG_TOOLTIP_REGISTRY['mode-tab-chart-writer'] };
    }
    if (testId === 'nav-mode-tabwriter') {
      return { entry: PG_TOOLTIP_REGISTRY['mode-tab-tab-writer'] };
    }
    if (testId === 'header-quick-find-btn') {
      return { entry: PG_TOOLTIP_REGISTRY['quick-find-btn'] };
    }
    if (testId === 'header-synth-toggle-btn') {
      return { entry: PG_TOOLTIP_REGISTRY['sound-settings-btn'] };
    }
    if (testId === 'header-tooltips-toggle-btn') {
      return { entry: PG_TOOLTIP_REGISTRY['tooltips-mute-toggle'] };
    }
    if (testId === 'pg-version-badge') {
      return { entry: PG_TOOLTIP_REGISTRY['version-badge-btn'] };
    }
    if (testId === 'header-manual-btn') {
      return { entry: PG_TOOLTIP_REGISTRY['help-handbook-btn'] };
    }
    if (testId === 'header-copedent-studio-btn') {
      return { entry: PG_TOOLTIP_REGISTRY['copedent-editor-btn'] };
    }
    if (testId === 'header-mode-tip-btn') {
      return { entry: PG_TOOLTIP_REGISTRY['mode-quick-tip'] };
    }
    if (
      testId.startsWith('pedal-btn-') ||
      testId.startsWith('lever-btn-') ||
      testId.startsWith('rack-pedal-btn-') ||
      testId.startsWith('rack-lever-btn-')
    ) {
      const rawId = testId
        .replace(/^(rack-pedal-btn-|rack-lever-btn-|pedal-btn-|lever-btn-)/i, '')
        .toUpperCase();
      return {
        entry: PG_TOOLTIP_REGISTRY['pedal-lever-toggle'],
        mechId: rawId,
      };
    }
    if (testId.startsWith('fret-header-')) {
      return { entry: PG_TOOLTIP_REGISTRY['fretboard-fret-header'] };
    }
    if (testId.startsWith('string-header-')) {
      return { entry: PG_TOOLTIP_REGISTRY['fretboard-string-header'] };
    }
    if (testId.startsWith('fret-cell-')) {
      return { entry: PG_TOOLTIP_REGISTRY['fretboard-note-cell'] };
    }
  }

  // 3. Check pedal/lever button text (P1..P8, A, B, C, LKL, LKV, LKR, RKL, RKR)
  const text = (el.textContent || '').trim();
  const mechMatch = text.match(/^(P[1-8]|LKL|LKV|LKR|RKL|RKR|F|G|K[1-5])\b/i);
  if (mechMatch) {
    return {
      entry: PG_TOOLTIP_REGISTRY['pedal-lever-toggle'],
      mechId: mechMatch[1].toUpperCase(),
    };
  }

  // 4. Common button labels across all 8 modes
  const cleanText = text.replace(/\s+/g, ' ').toLowerCase();
  if (cleanText.includes('slim neck')) return { entry: PG_TOOLTIP_REGISTRY['slim-neck-toggle'] };
  if (cleanText.includes('fret lookup')) return { entry: PG_TOOLTIP_REGISTRY['chord-fret-lookup-toggle'] };
  if (cleanText.includes('5-fret pockets') || cleanText.includes('5f pockets')) {
    return { entry: PG_TOOLTIP_REGISTRY['scale-topology-pockets'] };
  }
  if (cleanText.includes('2 & 3-str tracks') || cleanText.includes('2 & 3-str')) {
    return { entry: PG_TOOLTIP_REGISTRY['scale-topology-tracks'] };
  }
  if (cleanText.includes('4-str harmonized')) return { entry: PG_TOOLTIP_REGISTRY['scale-topology-harmonized'] };
  if (cleanText.includes('full-neck map')) return { entry: PG_TOOLTIP_REGISTRY['scale-topology-map'] };
  if (cleanText.includes('show on neck')) return { entry: PG_TOOLTIP_REGISTRY['scale-pocket-show-on-neck'] };
  if (cleanText.includes('show full neck')) return { entry: PG_TOOLTIP_REGISTRY['show-full-neck-btn'] };
  if (cleanText.includes('clear grip')) return { entry: PG_TOOLTIP_REGISTRY['clear-grip-btn'] };
  if (cleanText.includes('implied bass')) return { entry: PG_TOOLTIP_REGISTRY['grip-lab-implied-bass-btn'] };
  if (cleanText.includes('auto-voice')) return { entry: PG_TOOLTIP_REGISTRY['prog-auto-voice-btn'] };
  if (cleanText.includes('start workout') || cleanText.includes('stop workout')) {
    return { entry: PG_TOOLTIP_REGISTRY['drills-start-btn'] };
  }
  if (cleanText === '+ prog') return { entry: PG_TOOLTIP_REGISTRY['grip-card-stamp-prog'] };
  if (cleanText === '+ tab') return { entry: PG_TOOLTIP_REGISTRY['grip-card-stamp-tab'] };
  if (cleanText === '+ chart') return { entry: PG_TOOLTIP_REGISTRY['grip-card-stamp-chart'] };
  if (cleanText === '+ queue') return { entry: PG_TOOLTIP_REGISTRY['grip-card-queue'] };
  if (cleanText.includes('play beat')) return { entry: PG_TOOLTIP_REGISTRY['tab-play-beat-btn'] };
  if (cleanText.includes('carry')) return { entry: PG_TOOLTIP_REGISTRY['tab-carry-btn'] };
  if (cleanText.includes('morph')) return { entry: PG_TOOLTIP_REGISTRY['tab-morph-btn'] };
  if (cleanText.includes('stamp to chart')) return { entry: PG_TOOLTIP_REGISTRY['tab-stamp-to-chart-btn'] };
  if (cleanText.includes('midi & samples')) return { entry: PG_TOOLTIP_REGISTRY['tab-midi-popover-btn'] };
  if (cleanText.includes('applied steel')) return { entry: PG_TOOLTIP_REGISTRY['trainer-track-steel'] };
  if (cleanText.includes('ear: classic')) return { entry: PG_TOOLTIP_REGISTRY['trainer-track-ear-classic'] };
  if (cleanText.includes('ear: easy')) return { entry: PG_TOOLTIP_REGISTRY['trainer-track-ear-easy'] };
  if (cleanText.includes('arcade blitz')) return { entry: PG_TOOLTIP_REGISTRY['trainer-track-arcade'] };
  if (cleanText.includes('filters')) return { entry: PG_TOOLTIP_REGISTRY['chord-filters-drawer-btn'] };
  if (cleanText.includes('setup')) return { entry: PG_TOOLTIP_REGISTRY['prog-setup-drawer-btn'] };

  // 5. Fallback to existing data-tooltip or title attribute if present
  const existingTooltip = el.getAttribute('data-tooltip') || el.getAttribute('aria-label');
  if (existingTooltip && existingTooltip.length > 2) {
    const label = text && text.length <= 28 ? text : 'Studio Control';
    return {
      entry: {
        title: label,
        body: existingTooltip,
      },
    };
  }

  return null;
}
