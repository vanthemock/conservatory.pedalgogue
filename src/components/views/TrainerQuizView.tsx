import React from 'react';
import {
  GripCandidate,
  NeckType,
  NoteCellData,
  QuizAttemptRecord,
  QuizFretboardCellBadge,
  QuizFretboardConfig,
  QuizPedalBayPrompt,
  QuizQuestion,
  ScoreboardEntry,
  TabStep
} from '../../types/pedalSteel';
import {
  Chord,
  Note,
  findChordPositions,
  PedalSteelGuitar,
  CHROMATIC_SHARP,
  CHROMATIC_FLAT,
  CHROMATIC_SMART,
  getSmartKeySignatureMeta,
  isSmartFlatKey,
  FUNCTION_NAMES
} from '../../utils/musicTheory';
import { soundEngine } from '../../services/soundEngine';
import { StandardStaffEngraver } from '../StandardStaffEngraver';
import { convertTabStepsToEngravedBeats } from '../../utils/notationEngravingEngine';
import {
  ModularSection,
  ModuleLayoutToolbar,
  useModuleLayout,
  ModuleLayoutConfig
} from '../ModularSection';
import { Star, Check, X, RotateCcw } from 'lucide-react';
import { WoodshedCockpitV2 } from './WoodshedCockpitV2';
import { validateSameFretVoiceLeadingPivot } from '../../utils/ProceduralQuizEngine';

export interface QuizNeckSyncPayload {
  actuated?: Record<string, boolean>;
  highlightedFret?: number;
  activeGripOverride?: GripCandidate | null;
  quizFretboardConfig?: QuizFretboardConfig | null;
  quizInteractivePrompt?: QuizPedalBayPrompt | null;
}

export interface QuizExternalInteractionHandlers {
  onCellClick?: (s: number, f: number, cellD: NoteCellData) => void;
  onPedalToggle?: (mech: string, nextActuated: Record<string, boolean>) => void;
  onFretClick?: (f: number) => void;
}

interface TrainerQuizViewProps {
  currentNeck: NeckType;
  psg: PedalSteelGuitar;
  onAuditionNote: (note: any) => void;
  onStrumGrip: (notesData: any[], mask?: any) => void;
  onOpenCopedentStudio?: () => void;
  onSyncQuizNeckState?: (state: QuizNeckSyncPayload) => void;
  quizInteractionRef?: React.MutableRefObject<QuizExternalInteractionHandlers | null>;
  onRequestFretboardCollapsed?: (collapsed: boolean) => void;
}

export const TRAINER_MODULES_META: {
  id: string;
  curriculumGroup: 'functional_ear' | 'pedal_steel_applied';
  category: 'ear' | 'copedent' | 'harmony' | 'notation' | 'fretboard';
  label: string;
  badge: string;
  sourceMode: string;
  desc: string;
}[] = [
  // Track A: Functional Ear Training Curriculum
  {
    id: 'ear-scale-degree',
    curriculumGroup: 'functional_ear',
    category: 'ear',
    label: '🎯 Ear: Functional Scale Degree ID (Cadence-Primed)',
    badge: 'Functional Ear • World 1',
    sourceMode: 'Cadential Tonal Context Engine',
    desc: 'Hear an establishing I–IV–V–I cadence, then identify single target tones on the 12-Degree Scale Board'
  },
  {
    id: 'ear-nns-function',
    curriculumGroup: 'functional_ear',
    category: 'ear',
    label: '🏛️ Ear: Functional Harmony & NNS Progression Drills',
    badge: 'Functional Ear • World 2',
    sourceMode: 'NNS Functional Harmony Engine',
    desc: 'Distinguish IV vs V vs vi, borrowed iv minor plagal, and ii–V–I harmonic movements relative to tonic'
  },
  {
    id: 'ear-melody-over-chord',
    curriculumGroup: 'functional_ear',
    category: 'ear',
    label: '🎤 Ear: Simultaneous Melodic Tone Over Harmony',
    badge: 'Functional Ear • World 3',
    sourceMode: 'Lead Voice Separation Engine',
    desc: 'Separate and identify the prominent upper lead scale degree sounding simultaneously over a chord voicing'
  },
  {
    id: 'ear-triad-inversion',
    curriculumGroup: 'functional_ear',
    category: 'ear',
    label: '📐 Ear: Triad Inversions & Pocket Grip Quality',
    badge: 'Functional Ear • World 4',
    sourceMode: 'Pocket Voicing Ear Lab',
    desc: 'Identify Root Position (1–3–5), 1st Inversion (3–5–1), and 2nd Inversion (5–1–3) triad grips in Major & Minor'
  },
  {
    id: 'ear-interval',
    curriculumGroup: 'functional_ear',
    category: 'ear',
    label: '👂 Ear: Melodic, Harmonic & Bend Intervals',
    badge: 'Functional Ear • World 5',
    sourceMode: 'Audio Engine & Changer Gliss',
    desc: 'Identify ascending, descending, harmonic, and pedal-gliss intervals across the full 12-Interval Board'
  },
  {
    id: 'ear-dictation',
    curriculumGroup: 'functional_ear',
    category: 'ear',
    label: '🎧 Ear: Extended Chord Quality Recognition',
    badge: 'Functional Ear • World 5',
    sourceMode: 'Chords & Grip Lab',
    desc: 'Identify Major, Minor, Dom7, Maj7, m7, Maj6, m7b5, Dim7, and Augmented chord qualities by ear'
  },
  {
    id: 'ear-scale-melody',
    curriculumGroup: 'functional_ear',
    category: 'ear',
    label: '🎶 Ear: Scale Modes & Melodic Dictation',
    badge: 'Functional Ear • World 5',
    sourceMode: 'Scales & Staff Engraver',
    desc: 'Recognize 4-note Nashville melodic scale-degree contours after hearing the cadential key center'
  },
  {
    id: 'ear-cadence',
    curriculumGroup: 'functional_ear',
    category: 'ear',
    label: '🎹 Ear: Multi-Bar NNS Cadence & Turnaround ID',
    badge: 'Functional Ear • World 2',
    sourceMode: 'Progression Lab & Chart Writer',
    desc: 'Listen to a 4-chord voice-led pedal steel progression and identify its Nashville Number cadence'
  },
  // Track B: Pedal Steel Applied Studies (6 Interactive Fretboard & Pedal Bay Categories)
  {
    id: 'note-radar',
    curriculumGroup: 'pedal_steel_applied',
    category: 'fretboard',
    label: '📍 Fretboard Note Radar',
    badge: 'Applied Steel • Tier 1',
    sourceMode: 'Interactive Fretboard & Chromatic Board',
    desc: 'Inspect the Fretboard Diagram in its indicated pedal/lever state (note names hidden) and identify the highlighted note on the Chromatic Answer Board'
  },
  {
    id: 'string-target',
    curriculumGroup: 'pedal_steel_applied',
    category: 'fretboard',
    label: '🎯 String Target Finder',
    badge: 'Applied Steel • Tier 1',
    sourceMode: 'Interactive Fretboard Click',
    desc: 'Inspect the Fretboard Diagram in its indicated pedal/lever state (note names hidden) and click the requested note directly on the neck'
  },
  {
    id: 'copedent-mech',
    curriculumGroup: 'pedal_steel_applied',
    category: 'copedent',
    label: '⚙️ Copedent Changer & Split Mechanics',
    badge: 'Applied Steel • Tier 2',
    sourceMode: 'Animated Pedal & Knee Lever Bay',
    desc: 'Click the appropriate animated pedal or knee lever toggle directly in the Pedal Bay (pull functions hidden) that performs the requested string change'
  },
  {
    id: 'grip-anatomy',
    curriculumGroup: 'pedal_steel_applied',
    category: 'harmony',
    label: '🧩 Grip Voicing Anatomy',
    badge: 'Applied Steel • Tier 3',
    sourceMode: 'Interactive Fretboard & Pedal Bay',
    desc: 'Inspect the multi-string grip displayed on the Fretboard Diagram with its pedals toggled and identify the harmonic role of the target voice'
  },
  {
    id: 'pedal-pivot',
    curriculumGroup: 'pedal_steel_applied',
    category: 'harmony',
    label: '🧭 Same-Fret Voice-Leading Pivot',
    badge: 'Applied Steel • Tier 4',
    sourceMode: 'Animated Pedal & Knee Lever Bay',
    desc: 'Inspect the stationary-bar position on the Fretboard Diagram and click the correct pedal and/or knee lever combination in the Pedal Bay'
  },
  {
    id: 'staff-sightread',
    curriculumGroup: 'pedal_steel_applied',
    category: 'notation',
    label: '🎼 Standard Staff to Pedal Steel Tab',
    badge: 'Applied Steel • Tier 3',
    sourceMode: 'Staff Engraver + Fretboard & Pedal Bay',
    desc: 'Read the engraved staff music and select the matching note directly using the Fretboard Diagram and/or animated Pedal & Knee Lever toggles'
  }
];

const ALL_MODULE_IDS = TRAINER_MODULES_META.map(m => m.id);
const APPLIED_STUDIES_MODULE_IDS = TRAINER_MODULES_META.filter(
  m => m.curriculumGroup === 'pedal_steel_applied'
).map(m => m.id);

const DEFAULT_TRAINER_SECTIONS: ModuleLayoutConfig[] = [
  { id: 'trainer_arena', title: 'Ear Trainer & Pedal Steel Applied Studies Arena', defaultCollapsed: false },
  { id: 'curriculum_matrix', title: 'Curriculum Mastery Matrix (Functional Ear vs. Pedal Steel Applied Studies)', defaultCollapsed: false },
  { id: 'scoreboard_telemetry', title: 'Session History & Personal Best Scoreboard', defaultCollapsed: false }
];

export const INTERVAL_CATALOG = [
  { semitones: 1, name: 'Minor 2nd (m2 • 1 semitone)', short: 'm2' },
  { semitones: 2, name: 'Major 2nd (M2 • Whole Step)', short: 'M2' },
  { semitones: 3, name: 'Minor 3rd (m3 • 3 semitones)', short: 'm3' },
  { semitones: 4, name: 'Major 3rd (M3 • 4 semitones)', short: 'M3' },
  { semitones: 5, name: 'Perfect 4th (P4 • 5 semitones)', short: 'P4' },
  { semitones: 6, name: 'Tritone (b5 / #4 • 6 semitones)', short: 'TT' },
  { semitones: 7, name: 'Perfect 5th (P5 • 7 semitones)', short: 'P5' },
  { semitones: 8, name: 'Minor 6th (m6 • 8 semitones)', short: 'm6' },
  { semitones: 9, name: 'Major 6th (M6 • 9 semitones)', short: 'M6' },
  { semitones: 10, name: 'Minor 7th (m7 • 10 semitones)', short: 'm7' },
  { semitones: 11, name: 'Major 7th (M7 • 11 semitones)', short: 'M7' },
  { semitones: 12, name: 'Perfect Octave (P8 • 12 semitones)', short: 'P8' }
];

export const FUNCTIONAL_SCALE_DEGREES = [
  { semitones: 0, degree: '1', roman: 'I', label: 'Degree 1 — Tonic (Stable Home Resolution)', diatonic: true },
  { semitones: 1, degree: 'b2', roman: 'bII', label: 'Degree b2 — Flat-2 (Phrygian Upper Neighbor)', diatonic: false },
  { semitones: 2, degree: '2', roman: 'ii', label: 'Degree 2 — Supertonic (Whole Step Above Tonic)', diatonic: true },
  { semitones: 3, degree: 'b3', roman: 'bIII', label: 'Degree b3 — Minor 3rd (Blues / Minor Inflection)', diatonic: false },
  { semitones: 4, degree: '3', roman: 'III', label: 'Degree 3 — Major 3rd (Primary Major Quality Tone)', diatonic: true },
  { semitones: 5, degree: '4', roman: 'IV', label: 'Degree 4 — Subdominant (Plagal Suspension Tone)', diatonic: true },
  { semitones: 6, degree: '#4 / b5', roman: '#IV/bV', label: 'Degree #4 / b5 — Tritone (Lydian / Blues Inflection)', diatonic: false },
  { semitones: 7, degree: '5', roman: 'V', label: 'Degree 5 — Dominant (Fifth Pillar Tone)', diatonic: true },
  { semitones: 8, degree: 'b6', roman: 'bVI', label: 'Degree b6 — Minor 6th (Borrowed Aeolian Pull)', diatonic: false },
  { semitones: 9, degree: '6', roman: 'vi', label: 'Degree 6 — Submediant (Country 6th / Relative Minor)', diatonic: true },
  { semitones: 10, degree: 'b7', roman: 'bVII', label: 'Degree b7 — Subtonic (Dominant 7th / Mixolydian)', diatonic: false },
  { semitones: 11, degree: '7', roman: 'vii°', label: 'Degree 7 — Leading Tone (Half-Step Pull to Tonic)', diatonic: true }
];

export const FUNCTIONAL_NNS_MOVEMENTS = [
  {
    id: 'plagal_iv',
    shortCode: '1 → 4 → 1',
    label: '1 → 4 → 1 (Subdominant Plagal Resolution • A+B Pedal Bounce)',
    chords: [
      { rel: 0, intervals: [0, 4, 7, 12], deg: '1' },
      { rel: 5, intervals: [0, 4, 7, 12], deg: '4' },
      { rel: 0, intervals: [0, 4, 7, 12], deg: '1' }
    ]
  },
  {
    id: 'authentic_v',
    shortCode: '1 → 57 → 1',
    label: '1 → 57 → 1 (Dominant Authentic Resolution • V7 to I)',
    chords: [
      { rel: 0, intervals: [0, 4, 7, 12], deg: '1' },
      { rel: 7, intervals: [0, 4, 7, 10], deg: '57' },
      { rel: 0, intervals: [0, 4, 7, 12], deg: '1' }
    ]
  },
  {
    id: 'deceptive_vi',
    shortCode: '1 → 57 → 6-',
    label: '1 → 57 → 6- (Deceptive Cadence into Relative Minor • B+C Pull)',
    chords: [
      { rel: 0, intervals: [0, 4, 7, 12], deg: '1' },
      { rel: 7, intervals: [0, 4, 7, 10], deg: '57' },
      { rel: 9, intervals: [0, 3, 7, 12], deg: '6-' }
    ]
  },
  {
    id: 'minor_plagal_ivm',
    shortCode: '1 → 4 → 4- → 1',
    label: '1 → 4 → 4- → 1 (Borrowed Minor Plagal Heartbreak Cadence)',
    chords: [
      { rel: 0, intervals: [0, 4, 7, 12], deg: '1' },
      { rel: 5, intervals: [0, 4, 7, 12], deg: '4' },
      { rel: 5, intervals: [0, 3, 7, 12], deg: '4-' },
      { rel: 0, intervals: [0, 4, 7, 12], deg: '1' }
    ]
  },
  {
    id: 'ii_v_i',
    shortCode: '2- → 57 → 1',
    label: '2- → 57 → 1 (Supertonic-Dominant-Tonic ii–V–I Turnaround)',
    chords: [
      { rel: 2, intervals: [0, 3, 7, 10], deg: '2-7' },
      { rel: 7, intervals: [0, 4, 7, 10], deg: '57' },
      { rel: 0, intervals: [0, 4, 7, 12], deg: '1' }
    ]
  },
  {
    id: 'backdoor_bvii',
    shortCode: '1 → b7 → 4 → 1',
    label: '1 → b7 → 4 → 1 (Mixolydian Subtonic Double-Plagal Cadence)',
    chords: [
      { rel: 0, intervals: [0, 4, 7, 12], deg: '1' },
      { rel: 10, intervals: [0, 4, 7, 12], deg: 'b7' },
      { rel: 5, intervals: [0, 4, 7, 12], deg: '4' },
      { rel: 0, intervals: [0, 4, 7, 12], deg: '1' }
    ]
  },
  {
    id: 'sec_dom_v_of_v',
    shortCode: '1 → 27 → 57 → 1',
    label: '1 → 27 (V7/V) → 57 → 1 (Secondary Dominant Ragtime Turnaround)',
    chords: [
      { rel: 0, intervals: [0, 4, 7, 12], deg: '1' },
      { rel: 2, intervals: [0, 4, 7, 10], deg: '27' },
      { rel: 7, intervals: [0, 4, 7, 10], deg: '57' },
      { rel: 0, intervals: [0, 4, 7, 12], deg: '1' }
    ]
  },
  {
    id: 'vi_iv_i_v',
    shortCode: '6- → 4 → 1 → 5',
    label: '6- → 4 → 1 → 5 (Relative Minor Opening Progression)',
    chords: [
      { rel: 9, intervals: [0, 3, 7, 12], deg: '6-' },
      { rel: 5, intervals: [0, 4, 7, 12], deg: '4' },
      { rel: 0, intervals: [0, 4, 7, 12], deg: '1' },
      { rel: 7, intervals: [0, 4, 7, 12], deg: '5' }
    ]
  }
];

export const MELODY_OVER_CHORD_VOICINGS = [
  {
    id: 'melody_deg_1',
    shortDeg: 'Deg 1 (Root)',
    label: 'Scale Degree 1 (Root Lead Voice on Top of Harmony)',
    chordIntervals: [0, 4, 7],
    melodyOffsetSemitones: 12
  },
  {
    id: 'melody_deg_2',
    shortDeg: 'Deg 2 (9th)',
    label: 'Scale Degree 2 / 9th (Added 9th Color Lead Voice on Top)',
    chordIntervals: [0, 4, 7],
    melodyOffsetSemitones: 14
  },
  {
    id: 'melody_deg_b3',
    shortDeg: 'Deg b3 (Blue 3rd)',
    label: 'Scale Degree b3 (Blues Minor 3rd Lead Voice on Top)',
    chordIntervals: [0, 7, 10],
    melodyOffsetSemitones: 15
  },
  {
    id: 'melody_deg_3',
    shortDeg: 'Deg 3 (Maj 3rd)',
    label: 'Scale Degree 3 (Major 3rd Lead Voice on Top of Harmony)',
    chordIntervals: [0, 7, 12],
    melodyOffsetSemitones: 16
  },
  {
    id: 'melody_deg_4',
    shortDeg: 'Deg 4 (Sus4)',
    label: 'Scale Degree 4 (Suspended 4th Lead Voice on Top)',
    chordIntervals: [0, 7, 12],
    melodyOffsetSemitones: 17
  },
  {
    id: 'melody_deg_5',
    shortDeg: 'Deg 5 (5th)',
    label: 'Scale Degree 5 (Perfect 5th Lead Voice on Top of Harmony)',
    chordIntervals: [0, 4, 12],
    melodyOffsetSemitones: 19
  },
  {
    id: 'melody_deg_6',
    shortDeg: 'Deg 6 (Maj 6th)',
    label: 'Scale Degree 6 (Major 6th Western Swing Lead Voice on Top)',
    chordIntervals: [0, 4, 7],
    melodyOffsetSemitones: 21
  },
  {
    id: 'melody_deg_b7',
    shortDeg: 'Deg b7 (Dom 7th)',
    label: 'Scale Degree b7 (Dominant 7th Blues Lead Voice on Top)',
    chordIntervals: [0, 4, 7],
    melodyOffsetSemitones: 22
  }
];

export const TRIAD_INVERSION_CATALOG = [
  {
    id: 'maj_root',
    shortLabel: 'Major • Root Pos (1–3–5)',
    label: 'Major Triad — Root Position (1–3–5 • Root in Bass)',
    intervals: [0, 4, 7]
  },
  {
    id: 'maj_first',
    shortLabel: 'Major • 1st Inv (3–5–1)',
    label: 'Major Triad — 1st Inversion (3–5–1 • 3rd in Bass)',
    intervals: [4, 7, 12]
  },
  {
    id: 'maj_second',
    shortLabel: 'Major • 2nd Inv (5–1–3)',
    label: 'Major Triad — 2nd Inversion (5–1–3 • 5th in Bass)',
    intervals: [7, 12, 16]
  },
  {
    id: 'min_root',
    shortLabel: 'Minor • Root Pos (1–b3–5)',
    label: 'Minor Triad — Root Position (1–b3–5 • Root in Bass)',
    intervals: [0, 3, 7]
  },
  {
    id: 'min_first',
    shortLabel: 'Minor • 1st Inv (b3–5–1)',
    label: 'Minor Triad — 1st Inversion (b3–5–1 • Minor 3rd in Bass)',
    intervals: [3, 7, 12]
  },
  {
    id: 'min_second',
    shortLabel: 'Minor • 2nd Inv (5–1–b3)',
    label: 'Minor Triad — 2nd Inversion (5–1–b3 • 5th in Bass)',
    intervals: [7, 12, 15]
  }
];

export const CHORD_QUALITY_BOARD_OPTIONS = [
  { key: 'M', label: 'Major Triad (1–3–5)' },
  { key: 'm', label: 'Minor Triad (1–b3–5)' },
  { key: 'dom7', label: 'Dominant 7th (1–3–5–b7)' },
  { key: 'M7', label: 'Major 7th (1–3–5–7)' },
  { key: 'm7', label: 'Minor 7th (1–b3–5–b7)' },
  { key: '6', label: 'Major 6th (1–3–5–6)' },
  { key: 'm7b5', label: 'Half-Diminished m7b5 (1–b3–b5–b7)' },
  { key: 'dim7', label: 'Diminished 7th (1–b3–b5–bb7)' },
  { key: 'aug', label: 'Augmented Triad (1–3–#5)' }
];

export const HARMONY_ROLE_BOARD_OPTIONS = [
  'Root',
  'Minor 2nd',
  'Major 2nd',
  'Minor 3rd',
  'Major 3rd',
  'Perfect 4th',
  'Tritone (b5)',
  'Perfect 5th',
  'Major 6th',
  'Minor 7th',
  'Major 7th'
];

export const MELODIC_PHRASE_PATTERNS = [
  { label: '1 – 2 – 3 – 5 (Major Country Walk-Up)', semitones: [0, 2, 4, 7] },
  { label: '5 – 3 – 2 – 1 (Classic Turnaround Descent)', semitones: [7, 4, 2, 0] },
  { label: '1 – 3 – 4 – 5 (Diapason Pedal Climb)', semitones: [0, 4, 5, 7] },
  { label: '1 – b3 – 4 – 5 (Blues Minor-Pentatonic Hook)', semitones: [0, 3, 5, 7] },
  { label: '5 – 6 – 5 – 3 (Bakersfield Major Pentatonic Cry)', semitones: [7, 9, 7, 4] },
  { label: '1 – 7↓ – 6↓ – 5↓ (Descending Baseline Walk)', semitones: [0, -1, -3, -5] },
  { label: '3 – 4 – #4 – 5 (Chromatic Passing Climb)', semitones: [4, 5, 6, 7] },
  { label: '1 – b7 – 4 – 1 (Mixolydian Backdoor Motif)', semitones: [0, 10, 5, 0] }
];

export const CADENCE_PATTERNS = [
  {
    label: '1 – 4 – 5 – 1 (Authentic Country Cadence)',
    chords: [
      { rel: 0, qual: 'M', deg: '1' },
      { rel: 5, qual: 'M', deg: '4' },
      { rel: 7, qual: 'M', deg: '5' },
      { rel: 0, qual: 'M', deg: '1' }
    ]
  },
  {
    label: '1 – 6- – 4 – 5 (Classic 50s/Nashville Ballad)',
    chords: [
      { rel: 0, qual: 'M', deg: '1' },
      { rel: 9, qual: 'm', deg: '6-' },
      { rel: 5, qual: 'M', deg: '4' },
      { rel: 7, qual: 'M', deg: '5' }
    ]
  },
  {
    label: '2- – 57 – 1 – 1 (Jazz/Western Swing ii–V–I)',
    chords: [
      { rel: 2, qual: 'm', deg: '2-' },
      { rel: 7, qual: 'dom7', deg: '57' },
      { rel: 0, qual: 'M', deg: '1' },
      { rel: 0, qual: 'M', deg: '1' }
    ]
  },
  {
    label: '1 – b7 – 4 – 1 (Mixolydian Double-Plagal)',
    chords: [
      { rel: 0, qual: 'M', deg: '1' },
      { rel: 10, qual: 'M', deg: 'b7' },
      { rel: 5, qual: 'M', deg: '4' },
      { rel: 0, qual: 'M', deg: '1' }
    ]
  },
  {
    label: '1 – 4 – 4- – 1 (Minor Plagal Heartbreak Resolution)',
    chords: [
      { rel: 0, qual: 'M', deg: '1' },
      { rel: 5, qual: 'M', deg: '4' },
      { rel: 5, qual: 'm', deg: '4-' },
      { rel: 0, qual: 'M', deg: '1' }
    ]
  },
  {
    label: '1 – 27 (V7/V) – 57 – 1 (Ragtime Secondary Dominant)',
    chords: [
      { rel: 0, qual: 'M', deg: '1' },
      { rel: 2, qual: 'dom7', deg: '27' },
      { rel: 7, qual: 'dom7', deg: '57' },
      { rel: 0, qual: 'M', deg: '1' }
    ]
  }
];

export const NNS_16_BAR_STUDIO_PROGRESSION: {
  bar: number;
  degree: string;
  relSemitones: number;
  intervals: number[];
  roleLabel: string;
}[] = [
  { bar: 1, degree: '1', relSemitones: 0, intervals: [0, 4, 7, 12], roleLabel: 'Tonic Opening' },
  { bar: 2, degree: '4', relSemitones: 5, intervals: [0, 4, 7, 12], roleLabel: 'Subdominant Neighbor (A+B)' },
  { bar: 3, degree: '1', relSemitones: 0, intervals: [0, 4, 7, 12], roleLabel: 'Tonic Return' },
  { bar: 4, degree: '57', relSemitones: 7, intervals: [0, 4, 7, 10], roleLabel: 'Dominant Half-Cadence' },
  { bar: 5, degree: '1', relSemitones: 0, intervals: [0, 4, 7, 12], roleLabel: 'Verse Phrase 2 Tonic' },
  { bar: 6, degree: '4', relSemitones: 5, intervals: [0, 4, 7, 12], roleLabel: 'Subdominant Expansion' },
  { bar: 7, degree: '4-', relSemitones: 5, intervals: [0, 3, 7, 12], roleLabel: 'Borrowed Minor Plagal' },
  { bar: 8, degree: '1', relSemitones: 0, intervals: [0, 4, 7, 12], roleLabel: 'Plagal Tonic Resolution' },
  { bar: 9, degree: '6-', relSemitones: 9, intervals: [0, 3, 7, 12], roleLabel: 'Bridge Relative Minor (B+C)' },
  { bar: 10, degree: '3-', relSemitones: 4, intervals: [0, 3, 7, 12], roleLabel: 'Mediant Minor Step' },
  { bar: 11, degree: '4', relSemitones: 5, intervals: [0, 4, 7, 12], roleLabel: 'Bridge Subdominant' },
  { bar: 12, degree: '27 (V7/V)', relSemitones: 2, intervals: [0, 4, 7, 10], roleLabel: 'Secondary Dominant of V' },
  { bar: 13, degree: '57', relSemitones: 7, intervals: [0, 4, 7, 10], roleLabel: 'Dominant Turnaround Prep' },
  { bar: 14, degree: '2-7', relSemitones: 2, intervals: [0, 3, 7, 10], roleLabel: 'ii–V Turnaround Predominant' },
  { bar: 15, degree: '57', relSemitones: 7, intervals: [0, 4, 7, 10], roleLabel: 'Authentic Dominant Cadence' },
  { bar: 16, degree: '1', relSemitones: 0, intervals: [0, 4, 7, 12], roleLabel: 'Final Tonic Resolution' }
];

const SCALE_POCKET_CONCEPT_BOARD = [
  'Strings 4 & 6 (Upper E & G# Harmonized 3rds/6ths Track)',
  'Strings 5 & 8 (Middle B & Lower E Dyad Track)',
  'Strings 3 & 5 (High G# & B Country Major Dyad Track)',
  'Strings 6 & 8 (G# & E Lower Grip Pocket Track)',
  'Major 3rd / Major 6th Dyad (Pedal A + LKL Split Interval)',
  'Minor 3rd / Major 6th Dyad (Pedal B + LKR Split Interval)',
  '4–5 Fret Stationary Zone (All 7 Diatonic Degrees via Pedals/Levers)',
  'Split-Tuning Combination (Simultaneous Raise + Lower to Hit Exact Target)'
];

const APPLIED_NNS_CONCEPT_BOARD = [
  '1 (I) — Tonic Home Chord (Open E9th / A+B at IV Fret)',
  '2- (ii) — Supertonic Minor Predominant (Pedal A + LKR)',
  '27 (V7/V) — Secondary Dominant of the 5 Chord (II7)',
  '37 (V7/vi) — Secondary Dominant Resolving to 6- Relative Minor',
  '4 (IV) — Subdominant Major (A+B Pedals at Tonic Fret)',
  '4- (iv) — Minor Plagal Borrowed Subdominant (Pedal A + LKL)',
  '57 (V7) — Dominant 7th Cadential Tension (Pedal B + RKR/LKR)',
  '6- (vi) — Relative Minor Tonic (B+C Pedals at Tonic Fret)',
  'b7 (bVII) — Mixolydian Subtonic / Backdoor Cadence Chord'
];

const STAFF_SIGHTREAD_BOARD_POSITIONS = [
  { strIdx: 2, fret: 0, mech: null, label: 'String 3 • Fret 0 (Open)' },
  { strIdx: 3, fret: 0, mech: null, label: 'String 4 • Fret 0 (Open)' },
  { strIdx: 4, fret: 0, mech: 'A', label: 'String 5 • Fret 0 (+A)' },
  { strIdx: 5, fret: 0, mech: 'B', label: 'String 6 • Fret 0 (+B)' },
  { strIdx: 3, fret: 3, mech: null, label: 'String 4 • Fret 3 (Open)' },
  { strIdx: 4, fret: 3, mech: 'A', label: 'String 5 • Fret 3 (+A)' },
  { strIdx: 5, fret: 5, mech: 'B', label: 'String 6 • Fret 5 (+B)' },
  { strIdx: 7, fret: 0, mech: null, label: 'String 8 • Fret 0 (Open)' },
  { strIdx: 4, fret: 5, mech: null, label: 'String 5 • Fret 5 (Open)' },
  { strIdx: 3, fret: 7, mech: null, label: 'String 4 • Fret 7 (Open)' },
  { strIdx: 4, fret: 8, mech: 'A', label: 'String 5 • Fret 8 (+A)' },
  { strIdx: 5, fret: 10, mech: 'B', label: 'String 6 • Fret 10 (+B)' }
];

/**
 * Cadential Priming sequence builder.
 * Generates the scheduled notes for a I - IV - V7 - I (or i - iv - V7 - i) cadence
 * so the listener's ear is firmly anchored to the tonic before testing target tones.
 */
export function buildCadentialPrimingEvents(
  tonicMidi: number,
  isMinor = false
): {
  events: { midi: number; delaySec: number; durationSec: number }[];
  totalDurationSec: number;
} {
  const baseRoot = tonicMidi >= 60 ? tonicMidi - 12 : tonicMidi;
  const chordSpecs = isMinor
    ? [
        [0, 3, 7, 12],
        [5, 8, 12, 17],
        [7, 11, 14, 17],
        [0, 3, 7, 12]
      ]
    : [
        [0, 4, 7, 12],
        [5, 9, 12, 17],
        [7, 11, 14, 17],
        [0, 4, 7, 12]
      ];

  const events: { midi: number; delaySec: number; durationSec: number }[] = [];
  const stepSpacingSec = 0.34;
  chordSpecs.forEach((intervals, chordIdx) => {
    const startSec = chordIdx * stepSpacingSec;
    const durSec = chordIdx === chordSpecs.length - 1 ? 0.48 : 0.3;
    intervals.forEach((semi, voiceIdx) => {
      events.push({
        midi: baseRoot + semi,
        delaySec: startSec + voiceIdx * 0.012,
        durationSec: durSec
      });
    });
  });

  return {
    events,
    totalDurationSec: chordSpecs.length * stepSpacingSec + 0.32
  };
}

/**
 * Audits a generated QuizQuestion to ensure the target answer, pitch values, or note names
 * never leak into the question prompt, subPrompt, or title card.
 */
export function auditQuizQuestionSanitization(q: QuizQuestion): {
  clean: boolean;
  reason?: string;
} {
  const promptText = `${q.module} ${q.prompt} ${q.subPrompt || ''}`.toLowerCase();
  const ansLower = (q.answer || '').trim().toLowerCase();
  if (!ansLower) {
    return { clean: false, reason: 'Empty answer' };
  }

  if (ansLower.length > 2 && promptText.includes(ansLower)) {
    return {
      clean: false,
      reason: `Target answer "${q.answer}" leaked into prompt/subPrompt`
    };
  }

  if (
    q.type === 'ear' ||
    q.type === 'staff-sightread' ||
    q.type === 'chromatic-pad'
  ) {
    const octavePitchRegex = /\b[A-G][#b]?[2-6]\b/;
    if (octavePitchRegex.test(q.prompt) || octavePitchRegex.test(q.subPrompt || '')) {
      return {
        clean: false,
        reason: `Octave pitch literal leaked in prompt/subPrompt: "${q.prompt}" / "${q.subPrompt || ''}"`
      };
    }
  }

  if (q.type === 'staff-sightread' && q.options) {
    for (const opt of q.options) {
      if (/\b[A-G][#b]?[2-6]\b/.test(opt)) {
        return {
          clean: false,
          reason: `Staff sight-reading option leaked pitch name: "${opt}"`
        };
      }
    }
  }

  return { clean: true };
}

/**
 * Deterministic Fisher-Yates shuffle helper.
 */
function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/**
 * Builds a complete, deduplicated candidate pool for the requested modules and selects
 * `count` questions using an anti-repetition queue with spaced recall priority for
 * unencountered or previously failed items. Guarantees zero duplicate prompts or closely
 * transposed items until the entire pool has cycled.
 */
export function buildSessionQuestionQueue(
  count: number,
  params: {
    allowedMods: string[];
    psg: PedalSteelGuitar;
    currentNeck: NeckType;
    earTonicKey: string;
    maxFret: number;
    failedSignatures?: Set<string>;
    encounteredSignatures?: Set<string>;
  }
): QuizQuestion[] {
  const {
    allowedMods,
    psg,
    currentNeck,
    earTonicKey,
    maxFret,
    failedSignatures = new Set<string>(),
    encounteredSignatures = new Set<string>()
  } = params;

  const activeMods = allowedMods.length > 0 ? allowedMods : ALL_MODULE_IDS;
  const activeMechsPool = psg.allMechanisms
    .filter(m => psg.pedals[m]?.some(v => v !== 0))
    .map(m => m.replace('_Half', ' ½').replace('_Full', ' Full'));
  const rawActiveMechs = psg.allMechanisms.filter(m => psg.pedals[m]?.some(v => v !== 0));

  const tonicKeysCycle = [earTonicKey || 'C', 'G', 'D', 'A', 'E', 'F', 'Bb', 'Eb'];
  const allCandidates: QuizQuestion[] = [];

  for (const mod of activeMods) {
    if (mod === 'ear-scale-degree') {
      FUNCTIONAL_SCALE_DEGREES.forEach((picked, degIdx) => {
        const kName = tonicKeysCycle[degIdx % tonicKeysCycle.length];
        const kPc = Note.pitchClassFromName(kName);
        const tMidi = 60 + kPc;
        const targetMidi = tMidi + picked.semitones;
        const targetNote = new Note(targetMidi);

        allCandidates.push({
          module: '🎯 Ear: Functional Scale Degree ID (Cadence-Primed)',
          moduleId: 'ear-scale-degree',
          signatureKey: `ear-scale-degree:${picked.degree}:${kName}`,
          boardType: 'scale-degree',
          category: 'ear',
          type: 'ear',
          prompt: `Listen to the I–IV–V–I cadential anchor in Key of ${kName} establishing the tonic, then select the target note's Scale Degree (${picked.diatonic ? 'Diatonic' : 'Chromatic'} Ref #${degIdx + 1}):`,
          subPrompt: 'Full 12-Degree Functional Scale Board • Tonic reference is marked on the Fretboard above; target note reveals on answer.',
          answer: picked.label,
          options: FUNCTIONAL_SCALE_DEGREES.map(d => d.label),
          explanation: `In the Key of ${kName}, the target pitch was ${targetNote.getNameWithOctave()}, which functions as ${picked.label}.`,
          tonicMidi: tMidi,
          targetMidi,
          tonicLabel: `Tonic (${kName})`,
          earSequenceNotes: [{ midi: targetMidi, delaySec: 0.05, durationSec: 0.85 }]
        });
      });
    } else if (mod === 'ear-nns-function') {
      FUNCTIONAL_NNS_MOVEMENTS.forEach((mov, mIdx) => {
        const kName = tonicKeysCycle[mIdx % tonicKeysCycle.length];
        const kPc = Note.pitchClassFromName(kName);
        const tMidi = 60 + kPc;
        const baseRoot = tMidi - 12;
        const earSequenceNotes: { midi: number; delaySec: number; durationSec: number }[] = [];

        mov.chords.forEach((ch, cIdx) => {
          const startSec = cIdx * 0.65;
          ch.intervals.forEach((semi, vIdx) => {
            earSequenceNotes.push({
              midi: baseRoot + ch.rel + semi,
              delaySec: startSec + vIdx * 0.015,
              durationSec: 0.58
            });
          });
        });

        const tonicGrips = findChordPositions(new Chord(kName, 'M', 'any'), psg, false);
        const tonicGrip = tonicGrips[0];

        allCandidates.push({
          module: '🏛️ Ear: Functional Harmony & NNS Progression Drills',
          moduleId: 'ear-nns-function',
          signatureKey: `ear-nns-function:${mov.id}:${kName}`,
          boardType: 'nns-progression',
          category: 'ear',
          type: 'ear',
          prompt: `After the cadential key anchor in Key of ${kName}, identify this ${mov.chords.length}-chord Nashville Number System (NNS) harmonic progression (Drill #${mIdx + 1}):`,
          subPrompt: 'Full NNS Functional Harmony Board • Distinguish subdominant (4), dominant (57), relative minor (6-), and borrowed modal movements.',
          answer: mov.label,
          options: FUNCTIONAL_NNS_MOVEMENTS.map(m => m.label),
          explanation: `In the Key of ${kName}, the chord progression followed ${mov.label}.`,
          tonicMidi: tMidi,
          tonicLabel: `Tonic (${kName})`,
          grip: tonicGrip,
          earSequenceNotes
        });
      });
    } else if (mod === 'ear-melody-over-chord') {
      MELODY_OVER_CHORD_VOICINGS.forEach((target, vIdx) => {
        const kName = tonicKeysCycle[vIdx % tonicKeysCycle.length];
        const kPc = Note.pitchClassFromName(kName);
        const tMidi = 60 + kPc;
        const baseRoot = tMidi - 12;
        const melodyMidi = baseRoot + target.melodyOffsetSemitones;
        const earSequenceNotes: { midi: number; delaySec: number; durationSec: number }[] = [];

        target.chordIntervals.forEach((semi, voiceIdx) => {
          earSequenceNotes.push({
            midi: baseRoot + semi,
            delaySec: voiceIdx * 0.015,
            durationSec: 1.05
          });
        });
        earSequenceNotes.push({
          midi: melodyMidi,
          delaySec: 0.06,
          durationSec: 1.15
        });

        const tonicGrips = findChordPositions(new Chord(kName, 'M', 'any'), psg, false);

        allCandidates.push({
          module: '🎤 Ear: Simultaneous Melodic Tone Over Harmony',
          moduleId: 'ear-melody-over-chord',
          signatureKey: `ear-melody-over-chord:${target.id}:${kName}`,
          boardType: 'melody-degree',
          category: 'ear',
          type: 'ear',
          prompt: `In Key of ${kName}, listen to the chord voicing while a prominent upper lead note rings on top, and select the Scale Degree of the top melody voice (Voicing #${vIdx + 1}):`,
          subPrompt: 'Full Upper-Voice Scale Degree Board • Separate the highest lead voice from the lower harmonic accompaniment.',
          answer: target.label,
          options: MELODY_OVER_CHORD_VOICINGS.map(m => m.label),
          explanation: `The prominent upper melody voice over the ${kName} chord was ${target.label}.`,
          tonicMidi: tMidi,
          targetMidi: melodyMidi,
          grip: tonicGrips[0],
          tonicLabel: `Tonic (${kName})`,
          earSequenceNotes
        });
      });
    } else if (mod === 'ear-triad-inversion') {
      TRIAD_INVERSION_CATALOG.forEach((picked, invIdx) => {
        const kName = tonicKeysCycle[invIdx % tonicKeysCycle.length];
        const kPc = Note.pitchClassFromName(kName);
        const baseRoot = 55 + kPc;
        const earSequenceNotes: { midi: number; delaySec: number; durationSec: number }[] = [];

        picked.intervals.forEach((semi, vIdx) => {
          earSequenceNotes.push({
            midi: baseRoot + semi,
            delaySec: vIdx * 0.02,
            durationSec: 0.75
          });
        });
        picked.intervals.forEach((semi, vIdx) => {
          earSequenceNotes.push({
            midi: baseRoot + semi,
            delaySec: 0.85 + vIdx * 0.26,
            durationSec: 0.45
          });
        });

        const qual = picked.id.startsWith('min') ? 'm' : 'M';
        const grips = findChordPositions(new Chord(kName, qual, 'any'), psg, false);

        allCandidates.push({
          module: '📐 Ear: Triad Inversions & Pocket Grip Quality',
          moduleId: 'ear-triad-inversion',
          signatureKey: `ear-triad-inversion:${picked.id}:${kName}`,
          boardType: 'triad-inversion',
          category: 'ear',
          type: 'ear',
          prompt: `Listen to this 3-string pocket triad in ${kName} (strummed then arpeggiated from lowest bass string to highest) and select its Quality & Inversion (Pocket #${invIdx + 1}):`,
          subPrompt: 'Full 6-Inversion Pocket Board • Listen for whether the Root (1), Third (3/b3), or Fifth (5) sits in the lowest bass voice.',
          answer: picked.label,
          options: TRIAD_INVERSION_CATALOG.map(t => t.label),
          explanation: `That 3-string pocket voicing in ${kName} was ${picked.label}.`,
          tonicMidi: baseRoot,
          grip: grips[0],
          tonicLabel: 'Triad Root Reference',
          earSequenceNotes
        });
      });
    } else if (mod === 'ear-interval') {
      INTERVAL_CATALOG.forEach((picked, intIdx) => {
        const styles = ['Melodic Ascending (with Pedal Bend)', 'Melodic Descending', 'Harmonic Dyad (Simultaneous)'] as const;
        const styleLabel = styles[intIdx % styles.length];
        const isDescending = styleLabel === 'Melodic Descending';
        const isHarmonic = styleLabel === 'Harmonic Dyad (Simultaneous)';
        const baseMidi = 55 + (intIdx % 11);
        const secondMidi = isDescending ? baseMidi - picked.semitones : baseMidi + picked.semitones;
        const baseNote = new Note(baseMidi);
        const secondNote = new Note(secondMidi);

        const earSequenceNotes = isHarmonic
          ? [
              { midi: baseMidi, delaySec: 0, durationSec: 1.05 },
              { midi: secondMidi, delaySec: 0.015, durationSec: 1.05 }
            ]
          : [
              { midi: baseMidi, delaySec: 0, durationSec: 0.55 },
              {
                midi: secondMidi,
                startMidi: styleLabel === 'Melodic Ascending (with Pedal Bend)' ? baseMidi : undefined,
                delaySec: 0.6,
                durationSec: 0.75
              }
            ];

        allCandidates.push({
          module: '👂 Ear: Melodic, Harmonic & Bend Intervals',
          moduleId: 'ear-interval',
          signatureKey: `ear-interval:${picked.semitones}:${styleLabel}`,
          boardType: 'interval',
          category: 'ear',
          type: 'ear',
          prompt: `Listen to this ${styleLabel} interval on the pedal steel (Interval Drill #${intIdx + 1}) and select the exact interval distance on the 12-Interval Board:`,
          subPrompt: 'Full 12-Interval Chromatic Board (m2 through Octave) • Reference tone is marked on the Fretboard above; interval dyad reveals on answer.',
          answer: picked.name,
          options: INTERVAL_CATALOG.map(i => i.name),
          explanation: `${baseNote.getNameWithOctave()} → ${secondNote.getNameWithOctave()} is a ${picked.name} (${picked.semitones} semitones).`,
          tonicMidi: baseMidi,
          targetMidi: secondMidi,
          tonicLabel: 'Reference Tone',
          earSequenceNotes
        });
      });
    } else if (mod === 'ear-dictation') {
      CHORD_QUALITY_BOARD_OPTIONS.forEach((qSpec, qIdx) => {
        const root = CHROMATIC_SHARP[(qIdx * 5) % 12];
        const chord = new Chord(root, qSpec.key, 'any');
        const grips = findChordPositions(chord, psg, false);
        if (grips.length > 0) {
          const g = grips[0];
          const rootMidi = 60 + Note.pitchClassFromName(root);
          allCandidates.push({
            module: '🎧 Ear: Extended Chord Quality Recognition',
            moduleId: 'ear-dictation',
            signatureKey: `ear-dictation:${qSpec.key}:${root}`,
            boardType: 'chord-quality',
            category: 'ear',
            type: 'ear',
            prompt: `Listen to this ${currentNeck.toUpperCase()} pedal steel voicing (Voicing Set #${qIdx + 1}) and select its chord quality on the Full Chord Quality Board:`,
            subPrompt: 'Full 9-Quality Chord Board • Voicing is masked on the Fretboard above and reveals its full grip & pedals on answer.',
            answer: qSpec.label,
            options: CHORD_QUALITY_BOARD_OPTIONS.map(o => o.label),
            explanation: `That voicing was ${chord.name} (${qSpec.label}) at Fret ${g.fret} (${g.mechLabel}).`,
            grip: g,
            targetFret: g.fret,
            requiredMechs: g.mechList || [],
            strumNotesData: g.notesData,
            strumMask: g.strings,
            tonicMidi: rootMidi,
            tonicLabel: 'Root Reference'
          });
        }
      });
    } else if (mod === 'ear-scale-melody') {
      MELODIC_PHRASE_PATTERNS.forEach((pattern, pIdx) => {
        const kName = tonicKeysCycle[pIdx % tonicKeysCycle.length];
        const kPc = Note.pitchClassFromName(kName);
        const tMidi = 60 + kPc;
        const earSequenceNotes = pattern.semitones.map((semi, idx) => ({
          midi: tMidi + semi,
          delaySec: idx * 0.42,
          durationSec: 0.45
        }));
        const staffSteps: TabStep[] = pattern.semitones.map(semi => ({
          type: 'note',
          duration: 'q',
          notes: {
            3: {
              fret: Math.max(0, Math.min(24, semi)),
              mechs: [],
              art: 'pluck',
              tie: false,
              midi: tMidi + semi
            }
          }
        }));

        allCandidates.push({
          module: '🎶 Ear: Scale Modes & Melodic Dictation',
          moduleId: 'ear-scale-melody',
          signatureKey: `ear-scale-melody:${pattern.label}:${kName}`,
          boardType: 'melodic-contour',
          category: 'ear',
          type: 'ear',
          prompt: `In Key of ${kName}, listen to this 4-note pedal steel phrase (Phrase #${pIdx + 1}) and select its Nashville Scale-Degree contour:`,
          subPrompt: 'Full 8-Contour Melodic Board • Click "Replay Cadence" to re-establish the tonic key center.',
          answer: pattern.label,
          options: MELODIC_PHRASE_PATTERNS.map(p => p.label),
          explanation: `In the Key of ${kName}, those pitches followed the ${pattern.label} contour.`,
          tonicMidi: tMidi,
          tonicLabel: `Tonic (${kName})`,
          earSequenceNotes,
          staffSteps,
          staffClef: 'treble'
        });
      });
    } else if (mod === 'ear-cadence') {
      CADENCE_PATTERNS.forEach((cad, cIdx) => {
        const kName = tonicKeysCycle[cIdx % tonicKeysCycle.length];
        const kPc = Note.pitchClassFromName(kName);
        const tMidi = 60 + kPc;
        const earProgressionChords: {
          label: string;
          notesData: any[];
          mask?: any;
          delaySec: number;
        }[] = [];

        let firstGrip: GripCandidate | undefined;
        cad.chords.forEach((cSpec, idx) => {
          const cRootName = CHROMATIC_SHARP[(kPc + cSpec.rel) % 12];
          const chordObj = new Chord(cRootName, cSpec.qual, 'any');
          const grips = findChordPositions(chordObj, psg, false);
          const chosenGrip = grips[0];
          if (idx === 0 && chosenGrip) firstGrip = chosenGrip;
          if (chosenGrip && chosenGrip.notesData) {
            earProgressionChords.push({
              label: `${cSpec.deg} (${chordObj.name})`,
              notesData: chosenGrip.notesData,
              mask: chosenGrip.strings,
              delaySec: idx * 0.85
            });
          }
        });

        const chordNamesList = cad.chords
          .map(
            cSpec =>
              `${cSpec.deg} (${CHROMATIC_SHARP[(kPc + cSpec.rel) % 12]}${
                cSpec.qual === 'm' ? 'm' : cSpec.qual === 'dom7' ? '7' : ''
              })`
          )
          .join(' → ');

        allCandidates.push({
          module: '🎹 Ear: Multi-Bar NNS Cadence & Turnaround ID',
          moduleId: 'ear-cadence',
          signatureKey: `ear-cadence:${cad.label}:${kName}`,
          boardType: 'cadence',
          category: 'ear',
          type: 'ear',
          prompt: `In Key of ${kName}, listen to this 4-chord pedal steel turnaround (Cadence #${cIdx + 1}) and select its Nashville Number progression:`,
          subPrompt: 'Full 6-Cadence Turnaround Board • 4 functional chords strummed in sequence relative to the established tonic.',
          answer: cad.label,
          options: CADENCE_PATTERNS.map(c => c.label),
          explanation: `In the Key of ${kName}, the progression was ${cad.label}: ${chordNamesList}.`,
          tonicMidi: tMidi,
          grip: firstGrip,
          tonicLabel: `Tonic (${kName})`,
          earProgressionChords
        });
      });
    } else if (mod === 'note-radar') {
      const fretsToSample = [0, 3, 5, 7, 8, 10, 12].filter(f => f <= maxFret);
      for (let sIdx = 0; sIdx < Math.min(10, psg.notes.length); sIdx++) {
        for (const f of fretsToSample) {
          const chosenMech =
            rawActiveMechs.length > 0 && (sIdx + f) % 2 === 1
              ? rawActiveMechs[(sIdx + f) % rawActiveMechs.length]
              : null;
          const tempPsg = psg.getCopy();
          tempPsg.applyActuatedState(chosenMech ? { [chosenMech]: true } : {});
          const cellD = tempPsg.getNoteAt(sIdx, f);
          const ansNote = cellD.note!.getName();
          const mechText = chosenMech
            ? `with ${chosenMech.replace('_Half', ' ½').replace('_Full', ' Full')} engaged`
            : '(Open / Pedals Up)';

          allCandidates.push({
            module: '📍 Fretboard Note Radar',
            moduleId: 'note-radar',
            signatureKey: `note-radar:S${sIdx + 1}:F${f}:${chosenMech || 'open'}`,
            boardType: 'chromatic',
            category: 'fretboard',
            type: 'chromatic-pad',
            prompt: `Identify the concert pitch class of the '?' cell on String ${sIdx + 1} at Fret ${f} ${mechText} on the Fretboard Diagram above:`,
            subPrompt: 'Fretboard & Pedal Bay are set to the indicated state above (note names hidden) • Select the pitch on the 12-Note Chromatic Answer Board.',
            targetStringIdx: sIdx,
            targetFret: f,
            mechKey: chosenMech,
            requiredMechs: chosenMech ? [chosenMech] : [],
            answer: ansNote,
            options: [...CHROMATIC_SHARP],
            explanation: `String ${sIdx + 1} at Fret ${f} ${mechText} sounds ${cellD.note!.getNameWithOctave()}.`,
            previewNote: cellD.note!,
            previewStartNote: cellD.openFretNote!
          });
        }
      }
    } else if (mod === 'string-target') {
      for (let sIdx = 0; sIdx < Math.min(10, psg.notes.length); sIdx++) {
        for (const targetFret of [0, 2, 3, 5, 7, 8, 10, 12]) {
          const chosenMech =
            rawActiveMechs.length > 0 && targetFret % 3 === 1
              ? rawActiveMechs[sIdx % rawActiveMechs.length]
              : null;
          const tempPsg = psg.getCopy();
          tempPsg.applyActuatedState(chosenMech ? { [chosenMech]: true } : {});
          const targetCell = tempPsg.getNoteAt(sIdx, targetFret);
          const targetName = targetCell.note!.getName();
          const mechText = chosenMech
            ? `with ${chosenMech.replace('_Half', ' ½').replace('_Full', ' Full')} engaged`
            : '(Open / Pedals Up)';

          allCandidates.push({
            module: '🎯 String Target Finder',
            moduleId: 'string-target',
            signatureKey: `string-target:S${sIdx + 1}:${targetName}:${chosenMech || 'open'}`,
            boardType: 'fretboard-click',
            category: 'fretboard',
            type: 'fretboard-click',
            prompt: `Click the fret along String ${sIdx + 1} ${mechText} on the Fretboard Diagram above that produces pitch class ${targetName}:`,
            subPrompt: `Click the target fret cell directly on String ${sIdx + 1} of the Fretboard Diagram above (or use the synchronized 13-Fret board below).`,
            targetStringIdx: sIdx,
            targetFret,
            targetNoteName: targetName,
            mechKey: chosenMech,
            requiredMechs: chosenMech ? [chosenMech] : [],
            answer: `Fret ${targetFret}`,
            options: Array.from({ length: 13 }, (_, f) => `Fret ${f}`),
            explanation: `On String ${sIdx + 1} ${mechText}, ${targetName} is located at Fret ${targetFret}.`,
            previewNote: targetCell.note!
          });
        }
      }
    } else if (mod === 'copedent-mech' && rawActiveMechs.length > 0) {
      rawActiveMechs.forEach(targetMech => {
        const pulls = psg.pedals[targetMech];
        const changedIndices = pulls.map((v, i) => (v !== 0 ? i : -1)).filter(i => i !== -1);
        changedIndices.forEach(targetStrIdx => {
          const delta = pulls[targetStrIdx];
          const openNote = psg.getNoteAt(targetStrIdx, 0).openFretNote!;
          const bentNote = openNote.addHalfSteps(delta);
          const dirWord = delta > 0 ? 'raises' : 'lowers';
          const cleanMech = targetMech.replace('_Half', ' ½').replace('_Full', ' Full');

          allCandidates.push({
            module: '⚙️ Copedent Changer & Split Mechanics',
            moduleId: 'copedent-mech',
            signatureKey: `copedent-mech:${targetMech}:S${targetStrIdx + 1}`,
            boardType: 'copedent-mech',
            category: 'copedent',
            type: 'mc',
            targetStringIdx: targetStrIdx,
            targetFret: 0,
            mechKey: targetMech,
            requiredMechs: [targetMech],
            prompt: `On ${currentNeck.toUpperCase()} (Open Fret 0), which pedal/lever pull ${dirWord} String ${targetStrIdx + 1} by ${delta > 0 ? '+' : ''}${delta} semitone${Math.abs(delta) > 1 ? 's' : ''} (${openNote.getName()} → ${bentNote.getName()})?`,
            subPrompt: `Which pedal/lever pull is engaged?`,
            answer: cleanMech,
            options: activeMechsPool,
            explanation: `${cleanMech} ${dirWord} String ${targetStrIdx + 1} (${openNote.getNameWithOctave()} → ${bentNote.getNameWithOctave()}).`,
            previewNote: bentNote,
            previewStartNote: openNote
          });
        });
      });
    } else if (mod === 'grip-anatomy') {
      const roots = ['C', 'G', 'D', 'A', 'E', 'F'];
      const quals = ['M', 'm', 'dom7', 'M7', 'm7', '6'];
      roots.forEach((root, rIdx) => {
        const qual = quals[rIdx % quals.length];
        const chord = new Chord(root, qual, 'any');
        const grips = findChordPositions(chord, psg, false);
        if (grips.length > 0) {
          const g = grips[0];
          const activeStrings = g.strings.map((r, i) => (r ? i : -1)).filter(i => i !== -1);
          activeStrings.slice(0, 3).forEach(targetS => {
            const roleCode = String(g.strings[targetS]);
            const ansName = FUNCTION_NAMES[roleCode] || 'Root';
            allCandidates.push({
              module: '🧩 Grip Voicing Anatomy',
              moduleId: 'grip-anatomy',
              signatureKey: `grip-anatomy:${chord.name}:F${g.fret}:S${targetS + 1}`,
              boardType: 'harmony-role',
              category: 'harmony',
              type: 'grip-diagram',
              prompt: `In the ${chord.name} grip displayed at Fret ${g.fret} (${g.mechLabel}) on the Fretboard Diagram above, what is the harmonic interval role of String ${targetS + 1} (marked '?')?`,
              subPrompt: 'The grip & engaged pedals are displayed on the Fretboard Diagram & Pedal Bay above • Select the harmonic role of String ' + (targetS + 1) + ' below.',
              grip: g,
              targetStringIdx: targetS,
              targetFret: g.fret,
              requiredMechs: g.mechList || [],
              answer: ansName,
              options: HARMONY_ROLE_BOARD_OPTIONS,
              explanation: `At Fret ${g.fret} (${g.mechLabel}), String ${targetS + 1} sounds ${
                g.notesData?.[targetS]?.note?.getNameWithOctave() || ''
              }, which is the ${ansName} (${roleCode}) of ${chord.name}.`,
              strumNotesData: g.notesData,
              strumMask: g.strings
            });
          });
        }
      });
    } else if (mod === 'pedal-pivot') {
      const pivotFrets = [0, 3, 5, 7, 8, 10];
      const mechCombos: string[][] = rawActiveMechs.slice(0, 8).map(m => [m]);
      // Also include iconic 2-mechanism same-fret pivot combinations (e.g. A+B, B+C, A+LKL) when present on the neck
      const multiCandidates = [
        ['A', 'B'],
        ['B', 'C'],
        ['A', 'LKL'],
        ['B', 'LKR'],
        ['P5', 'P6'],
        ['P6', 'P7']
      ];
      multiCandidates.forEach(pair => {
        if (pair.every(m => rawActiveMechs.includes(m))) {
          mechCombos.push(pair);
        }
      });

      const pivotOptionPool = Array.from(
        new Set([
          ...activeMechsPool,
          ...mechCombos
            .filter(c => c.length > 1)
            .map(c => c.map(m => m.replace('_Half', ' ½').replace('_Full', ' Full')).join(' + '))
        ])
      );

      pivotFrets.forEach(pivotFret => {
        mechCombos.forEach(combo => {
          const tempPsg = psg.getCopy();
          const actMap: Record<string, boolean> = {};
          combo.forEach(m => {
            actMap[m] = true;
          });
          tempPsg.applyActuatedState(actMap);
          const notesData = tempPsg.getNotesAt(pivotFret);
          const quals = ['M', 'm', 'dom7', 'M7', 'm7', '6'];
          let matchedChord: Chord | null = null;
          let matchedStrings: (string | number)[] | null = null;
          for (const r of CHROMATIC_SHARP) {
            for (const q of quals) {
              const tc = new Chord(r, q, 'any');
              const ev = tc.evaluateVoicingAtFret(notesData, new Set());
              if (!ev) continue;
              const check = validateSameFretVoiceLeadingPivot({
                psg,
                fret: pivotFret,
                gripStrings: ev.strings,
                startingMechs: [],
                requiredMechs: combo,
                targetChord: tc
              });
              if (check.valid) {
                matchedChord = tc;
                matchedStrings = ev.strings;
                break;
              }
            }
            if (matchedChord) break;
          }
          if (matchedChord && matchedStrings) {
            const cleanMech = combo
              .map(m => m.replace('_Half', ' ½').replace('_Full', ' Full'))
              .join(' + ');
            const pivotGrip: GripCandidate = {
              fret: pivotFret,
              isSlant: false,
              mechList: combo,
              mechLabel: cleanMech,
              strings: matchedStrings,
              notesData,
              bassStringIdx: matchedStrings.lastIndexOf('R'),
              chord: matchedChord
            };
            allCandidates.push({
              module: '🧭 Same-Fret Voice-Leading Pivot',
              moduleId: 'pedal-pivot',
              signatureKey: `pedal-pivot:F${pivotFret}:${cleanMech}:${matchedChord.name}`,
              boardType: 'copedent-mech',
              category: 'harmony',
              type: 'mc',
              targetFret: pivotFret,
              requiredMechs: combo,
              pivotChordRoot: matchedChord.rootName,
              pivotChordQuality: matchedChord.type,
              grip: pivotGrip,
              prompt: `Keeping the bar stationary at Fret ${pivotFret} on the Fretboard Diagram above, click the animated pedal/knee lever combination in the Pedal Bay that pivots into a ${matchedChord.name} voicing:`,
              subPrompt: 'Toggle the target pedal and/or knee lever combination directly in the Pedal Bay above (or select below).',
              answer: cleanMech,
              options: pivotOptionPool,
              explanation: `At Fret ${pivotFret}, engaging ${cleanMech} pivots the active grip strings into ${matchedChord.name}.`,
              strumNotesData: notesData,
              strumMask: matchedStrings
            });
          }
        });
      });
    } else if (mod === 'staff-sightread') {
      const allPosOptions = STAFF_SIGHTREAD_BOARD_POSITIONS.map(p => p.label);
      STAFF_SIGHTREAD_BOARD_POSITIONS.forEach((pos, idx) => {
        if (pos.strIdx >= psg.notes.length) return;
        const hasMech = Boolean(pos.mech && rawActiveMechs.includes(pos.mech));
        const tempPsg = psg.getCopy();
        tempPsg.applyActuatedState(hasMech && pos.mech ? { [pos.mech]: true } : {});
        const cellD = tempPsg.getNoteAt(pos.strIdx, pos.fret);
        const targetNote = cellD.note!;

        const staffSteps: TabStep[] = [
          {
            type: 'note',
            duration: 'h',
            chordLabel: '',
            notes: {
              [pos.strIdx]: {
                fret: pos.fret,
                mechs: hasMech && pos.mech ? [pos.mech] : [],
                art: 'pluck',
                tie: false,
                midi: targetNote.num
              }
            }
          }
        ];

        allCandidates.push({
          module: '🎼 Standard Staff to Pedal Steel Tab',
          moduleId: 'staff-sightread',
          signatureKey: `staff-sightread:${pos.label}:${idx}`,
          boardType: 'staff-position',
          category: 'notation',
          type: 'staff-sightread',
          targetStringIdx: pos.strIdx,
          targetFret: pos.fret,
          mechKey: hasMech && pos.mech ? pos.mech : null,
          requiredMechs: hasMech && pos.mech ? [pos.mech] : [],
          targetMidi: targetNote.num,
          prompt: `Sight-read the engraved note on the Standard Staff below (Sight-Read #${idx + 1}) and select it using the ${currentNeck.toUpperCase()} Fretboard Diagram & Pedal Bay above:`,
          subPrompt: 'Toggle any needed pedal/lever in the Pedal Bay above, then click the matching (String, Fret) cell on the Fretboard Diagram (or select below).',
          answer: pos.label,
          options: allPosOptions,
          explanation: `The engraved note is ${targetNote.getNameWithOctave()} (MIDI ${targetNote.num}), played at ${pos.label}.`,
          previewNote: targetNote,
          staffSteps,
          staffClef: 'grand'
        });
      });
    }
  }

  // Deduplicate by signatureKey and prompt text
  const uniqueBySig = new Map<string, QuizQuestion>();
  const seenPromptTexts = new Set<string>();
  for (const q of allCandidates) {
    const sig = q.signatureKey || `${q.module}:${q.prompt}:${q.answer}`;
    if (!uniqueBySig.has(sig) && !seenPromptTexts.has(q.prompt)) {
      uniqueBySig.set(sig, q);
      seenPromptTexts.add(q.prompt);
    }
  }

  const uniquePool = Array.from(uniqueBySig.values());

  // Spaced Recall Priority:
  // 1. Previously failed items first (shuffled)
  // 2. Unencountered items second (shuffled)
  // 3. Previously mastered items last (shuffled)
  const failedTier = shuffleArray(
    uniquePool.filter(q => q.signatureKey && failedSignatures.has(q.signatureKey))
  );
  const unencounteredTier = shuffleArray(
    uniquePool.filter(
      q =>
        (!q.signatureKey || !failedSignatures.has(q.signatureKey)) &&
        (!q.signatureKey || !encounteredSignatures.has(q.signatureKey))
    )
  );
  const masteredTier = shuffleArray(
    uniquePool.filter(
      q =>
        q.signatureKey &&
        !failedSignatures.has(q.signatureKey) &&
        encounteredSignatures.has(q.signatureKey)
    )
  );

  // Interleave across active modules so a single module doesn't clump if multiple modules are active
  const prioritizedPool = [...failedTier, ...unencounteredTier, ...masteredTier];
  const byModule = new Map<string, QuizQuestion[]>();
  for (const q of prioritizedPool) {
    const list = byModule.get(q.module) || [];
    list.push(q);
    byModule.set(q.module, list);
  }

  const interleaved: QuizQuestion[] = [];
  const modKeys = shuffleArray(Array.from(byModule.keys()));
  let added = true;
  while (added) {
    added = false;
    for (const mKey of modKeys) {
      const list = byModule.get(mKey);
      if (list && list.length > 0) {
        interleaved.push(list.shift()!);
        added = true;
      }
    }
  }

  const result: QuizQuestion[] = [];
  let cycleIndex = 0;
  while (result.length < count && interleaved.length > 0) {
    const cycleSlice = cycleIndex === 0 ? interleaved : shuffleArray(interleaved);
    for (const item of cycleSlice) {
      if (result.length >= count) break;
      result.push(item);
    }
    cycleIndex++;
  }

  return result;
}

/**
 * Helper to find the cleanest open-neck (stringIdx, fret) coordinate for a MIDI pitch
 * so Ear Training prompts can anchor the Tonic Reference and reveal target pitches on the neck.
 */
function findCleanFretboardCellForMidi(
  psg: PedalSteelGuitar,
  targetMidi: number,
  preferredFret?: number
): { stringIdx: number; fret: number } {
  const openPsg = psg.getCopy();
  openPsg.applyActuatedState({});
  let best = { stringIdx: Math.min(3, openPsg.notes.length - 1), fret: 0, score: 999 };

  for (let s = 0; s < openPsg.notes.length; s++) {
    for (let f = 0; f <= 12; f++) {
      const cell = openPsg.getNoteAt(s, f);
      if (!cell.note) continue;
      const exactMatch = cell.note.num === targetMidi;
      const pcMatch = cell.note.num % 12 === ((targetMidi % 12) + 12) % 12;
      if (!exactMatch && !pcMatch) continue;
      const distPenalty = preferredFret !== undefined ? Math.abs(f - preferredFret) * 2 : f;
      const octavePenalty = exactMatch ? 0 : 25;
      const stringPenalty = Math.abs(s - 4);
      const score = octavePenalty + distPenalty + stringPenalty;
      if (score < best.score) {
        best = { stringIdx: s, fret: f, score };
      }
    }
  }
  return { stringIdx: best.stringIdx, fret: best.fret };
}

export const TrainerQuizView: React.FC<TrainerQuizViewProps> = ({
  currentNeck,
  psg,
  onAuditionNote,
  onStrumGrip,
  onOpenCopedentStudio,
  onSyncQuizNeckState,
  quizInteractionRef,
  onRequestFretboardCollapsed
}) => {
  const [engineVersion, setEngineVersion] = React.useState<'v2' | 'v1'>('v1');
  const [mode, setMode] = React.useState<'ear_academy' | 'levels' | 'custom' | 'timetrial'>('ear_academy');

  React.useEffect(() => {
    onRequestFretboardCollapsed?.(mode === 'ear_academy');
  }, [mode, onRequestFretboardCollapsed]);
  const [appliedCategoryFilter, setAppliedCategoryFilter] = React.useState<string>('tier');
  const [earWorld, setEarWorld] = React.useState<number>(1);
  const [level, setLevel] = React.useState<number>(1);
  const [fretRange, setFretRange] = React.useState<number>(12);
  const [questionCount, setQuestionCount] = React.useState<number>(10);
  const [blitzSec, setBlitzSec] = React.useState<number>(60);
  const [selectedMods, setSelectedMods] = React.useState<string[]>(ALL_MODULE_IDS);
  const [autoPlayEarAudio, setAutoPlayEarAudio] = React.useState<boolean>(true);
  const [cadentialPrimingEnabled, setCadentialPrimingEnabled] = React.useState<boolean>(true);
  const [earTonicKey, setEarTonicKey] = React.useState<string>('C');

  const [sessionActive, setSessionActive] = React.useState<boolean>(false);
  const [mobileQuizSetupOpen, setMobileQuizSetupOpen] = React.useState<boolean>(false);
  const [sessionSummaryOpen, setSessionSummaryOpen] = React.useState<boolean>(false);

  React.useEffect(() => {
    if (sessionActive) {
      setMobileQuizSetupOpen(false);
    }
  }, [sessionActive]);
  const [sessionAttempts, setSessionAttempts] = React.useState<QuizAttemptRecord[]>([]);
  const [questions, setQuestions] = React.useState<QuizQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = React.useState<number>(0);
  const [score, setScore] = React.useState<number>(0);
  const [attempted, setAttempted] = React.useState<number>(0);
  const [streak, setStreak] = React.useState<number>(0);
  const [bestStreak, setBestStreak] = React.useState<number>(0);
  const [answeredCurrent, setAnsweredCurrent] = React.useState<boolean>(false);
  const [lastFeedback, setLastFeedback] = React.useState<{
    isCorrect: boolean;
    userChoice: string;
    explanation: string;
  } | null>(null);
  const [userEngagedMechs, setUserEngagedMechs] = React.useState<Record<string, boolean>>({});
  const [userClickedCell, setUserClickedCell] = React.useState<{ stringIdx: number; fret: number } | null>(null);
  const [blitzRemainingSec, setBlitzRemainingSec] = React.useState<number>(60);
  const [scoreboard, setScoreboard] = React.useState<ScoreboardEntry[]>([]);

  // Spaced recall memory across sessions in the current browser session
  const failedSignaturesRef = React.useRef<Set<string>>(new Set());
  const encounteredSignaturesRef = React.useRef<Set<string>>(new Set());
  const sessionRunIdRef = React.useRef<number>(0);
  const lastAutoPlayedQuestionKeyRef = React.useRef<string | null>(null);
  const playQuestionAudioRef = React.useRef<(q: QuizQuestion) => void>(() => {});

  // Per-module mastery tracking stored in localStorage
  const [moduleStats, setModuleStats] = React.useState<Record<string, { correct: number; total: number }>>(() => {
    try {
      const raw = localStorage.getItem('psg_trainer_module_stats_v2');
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return {};
  });

  const layout = useModuleLayout('pedalgogue_layout_trainer_v1', DEFAULT_TRAINER_SECTIONS);

  React.useEffect(() => {
    try {
      const raw = localStorage.getItem('psg_quiz_scoreboard_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setScoreboard(parsed);
      }
    } catch (e) {}
  }, []);

  React.useEffect(() => {
    return () => {
      soundEngine.stopAllVoices();
    };
  }, []);

  const saveScoreEntry = (entry: ScoreboardEntry) => {
    setScoreboard(prev => {
      const next = [...prev, entry].sort((a, b) => b.score - a.score || b.qpm - a.qpm).slice(0, 25);
      try {
        localStorage.setItem('psg_quiz_scoreboard_v1', JSON.stringify(next));
      } catch (e) {}
      return next;
    });
  };

  const recordModuleAttempt = (modLabel: string, isCorrect: boolean) => {
    const matchedMeta = TRAINER_MODULES_META.find(m => modLabel.includes(m.label.slice(3)) || m.label === modLabel);
    const key = matchedMeta ? matchedMeta.id : modLabel;
    setModuleStats(prev => {
      const curr = prev[key] || { correct: 0, total: 0 };
      const next = {
        ...prev,
        [key]: {
          correct: curr.correct + (isCorrect ? 1 : 0),
          total: curr.total + 1
        }
      };
      try {
        localStorage.setItem('psg_trainer_module_stats_v2', JSON.stringify(next));
      } catch (e) {}
      return next;
    });
  };

  const playCadentialAnchorOnly = React.useCallback((tonicMidi: number) => {
    soundEngine.init();
    soundEngine.stopAllVoices();
    const { events } = buildCadentialPrimingEvents(tonicMidi, false);
    events.forEach(ev => {
      soundEngine.playNote(new Note(ev.midi), {
        delay: ev.delaySec,
        duration: ev.durationSec
      });
    });
  }, []);

  const playQuestionAudio = React.useCallback(
    (q: QuizQuestion) => {
      soundEngine.init();
      soundEngine.stopAllVoices();

      let offsetSec = 0;
      const needsCadentialAnchor =
        cadentialPrimingEnabled &&
        q.type === 'ear' &&
        Boolean(q.tonicMidi) &&
        (q.boardType === 'scale-degree' ||
          q.boardType === 'melody-degree' ||
          q.boardType === 'melodic-contour');

      if (needsCadentialAnchor && q.tonicMidi) {
        const cad = buildCadentialPrimingEvents(q.tonicMidi, false);
        cad.events.forEach(ev => {
          soundEngine.playNote(new Note(ev.midi), {
            delay: ev.delaySec,
            duration: ev.durationSec
          });
        });
        offsetSec = cad.totalDurationSec + 0.12;
      }

      if (q.earSequenceNotes && q.earSequenceNotes.length > 0) {
        q.earSequenceNotes.forEach(item => {
          soundEngine.playNote(new Note(item.midi), {
            startNote: item.startMidi ? new Note(item.startMidi) : undefined,
            delay: offsetSec + item.delaySec,
            duration: item.durationSec || 0.55
          });
        });
        return;
      }
      if (q.earProgressionChords && q.earProgressionChords.length > 0) {
        q.earProgressionChords.forEach(ch => {
          soundEngine.scheduleTimeout(() => {
            onStrumGrip(ch.notesData, ch.mask);
          }, Math.round((offsetSec + ch.delaySec) * 1000));
        });
        return;
      }
      if (q.strumNotesData) {
        soundEngine.scheduleTimeout(() => {
          onStrumGrip(q.strumNotesData!, q.strumMask);
        }, Math.round(offsetSec * 1000));
        return;
      }
      if (q.previewNote) {
        soundEngine.playNote(q.previewNote as Note, {
          startNote: q.previewStartNote as Note | undefined,
          delay: offsetSec,
          duration: 0.75
        });
      }
    },
    [onStrumGrip, cadentialPrimingEnabled]
  );

  playQuestionAudioRef.current = playQuestionAudio;

  const resolveAllowedModules = React.useCallback((): string[] => {
    if (mode === 'ear_academy') {
      if (earWorld === 1) return ['ear-scale-degree'];
      if (earWorld === 2) return ['ear-nns-function', 'ear-cadence'];
      if (earWorld === 3) return ['ear-melody-over-chord'];
      if (earWorld === 4) return ['ear-triad-inversion'];
      return [
        'ear-scale-degree',
        'ear-nns-function',
        'ear-melody-over-chord',
        'ear-triad-inversion',
        'ear-interval',
        'ear-dictation',
        'ear-scale-melody',
        'ear-cadence'
      ];
    }
    if (mode === 'levels') {
      if (appliedCategoryFilter === 'all_applied') {
        return APPLIED_STUDIES_MODULE_IDS;
      }
      if (appliedCategoryFilter !== 'tier' && APPLIED_STUDIES_MODULE_IDS.includes(appliedCategoryFilter)) {
        return [appliedCategoryFilter];
      }
      // Progressive Applied Studies Tiers (6 Categories)
      if (level === 1) return ['note-radar', 'string-target'];
      if (level === 2) return ['copedent-mech'];
      if (level === 3) return ['grip-anatomy', 'staff-sightread'];
      return ['pedal-pivot', 'copedent-mech', 'grip-anatomy', 'staff-sightread'];
    }
    if (mode === 'custom') {
      return selectedMods.length > 0 ? selectedMods : ALL_MODULE_IDS;
    }
    return ALL_MODULE_IDS;
  }, [mode, earWorld, level, appliedCategoryFilter, selectedMods]);

  const handleStartSession = (overrideQuestionList?: QuizQuestion[], overrideMods?: string[]) => {
    soundEngine.init();
    soundEngine.stopAllVoices();
    sessionRunIdRef.current += 1;
    lastAutoPlayedQuestionKeyRef.current = null;

    setScore(0);
    setAttempted(0);
    setStreak(0);
    setBestStreak(0);
    setCurrentIdx(0);
    setAnsweredCurrent(false);
    setLastFeedback(null);
    setUserEngagedMechs({});
    setUserClickedCell(null);
    setSessionAttempts([]);
    setSessionSummaryOpen(false);

    const maxFret = mode === 'levels' ? (level >= 3 ? 24 : 12) : fretRange;
    const allowedMods = overrideMods && overrideMods.length > 0 ? overrideMods : resolveAllowedModules();
    const targetCount = mode === 'timetrial' ? 40 : questionCount;

    const queue =
      overrideQuestionList && overrideQuestionList.length > 0
        ? overrideQuestionList
        : buildSessionQuestionQueue(targetCount, {
            allowedMods,
            psg,
            currentNeck,
            earTonicKey,
            maxFret,
            failedSignatures: failedSignaturesRef.current,
            encounteredSignatures: encounteredSignaturesRef.current
          });

    if (mode === 'timetrial') {
      setBlitzRemainingSec(blitzSec);
    }

    setQuestions(queue);
    setSessionActive(true);
  };

  React.useEffect(() => {
    setUserEngagedMechs({});
    setUserClickedCell(null);
  }, [currentIdx, sessionActive]);

  React.useEffect(() => {
    if (!sessionActive || !autoPlayEarAudio || answeredCurrent) return;
    const q = questions[currentIdx];
    if (!q || q.type !== 'ear') return;

    const autoPlayKey = `${sessionRunIdRef.current}:${currentIdx}:${q.signatureKey || q.prompt}`;
    if (lastAutoPlayedQuestionKeyRef.current === autoPlayKey) {
      return;
    }

    const t = setTimeout(() => {
      if (lastAutoPlayedQuestionKeyRef.current === autoPlayKey) return;
      lastAutoPlayedQuestionKeyRef.current = autoPlayKey;
      playQuestionAudioRef.current(q);
    }, 120);
    return () => clearTimeout(t);
  }, [sessionActive, currentIdx, answeredCurrent, autoPlayEarAudio, questions]);

  React.useEffect(() => {
    if (!sessionActive || mode !== 'timetrial') return;
    const timer = setInterval(() => {
      setBlitzRemainingSec(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          handleFinishSession();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [sessionActive, mode]);

  const handleFinishSession = (finalScoreOverride?: number, finalAttemptedOverride?: number, finalBestStreakOverride?: number) => {
    soundEngine.stopAllVoices();
    setSessionActive(false);
    setSessionSummaryOpen(true);

    const finalScore = finalScoreOverride !== undefined ? finalScoreOverride : score;
    const finalAttempted = finalAttemptedOverride !== undefined ? finalAttemptedOverride : attempted;
    const finalBestStreak = finalBestStreakOverride !== undefined ? finalBestStreakOverride : bestStreak;

    const elapsedMin = mode === 'timetrial' ? blitzSec / 60 : Math.max(0.25, finalAttempted * 0.12);
    const qpm = finalScore / elapsedMin;
    const acc = finalAttempted > 0 ? Math.round((finalScore / finalAttempted) * 100) : 0;
    const modeLabel =
      mode === 'timetrial'
        ? `Blitz ${blitzSec}s`
        : mode === 'ear_academy'
        ? `Functional Ear World ${earWorld}`
        : mode === 'levels'
        ? appliedCategoryFilter !== 'tier'
          ? `Applied: ${appliedCategoryFilter}`
          : `Applied Steel Tier ${level}`
        : 'Custom Curriculum';

    if (finalAttempted > 0) {
      saveScoreEntry({
        neck: currentNeck,
        modeLabel,
        score: finalScore,
        attempted: finalAttempted,
        accuracy: acc,
        qpm,
        bestStreak: finalBestStreak,
        date: new Date().toLocaleDateString()
      });
    }
  };

  const handleAnswer = (isCorrect: boolean, userChoice: string, q: QuizQuestion) => {
    if (answeredCurrent && mode !== 'timetrial') return;

    // Immediately stop any still-running cadence or progression from the active question
    soundEngine.stopAllVoices();

    const nextAttempted = attempted + 1;
    const nextScore = isCorrect ? score + 1 : score;
    const nextStreak = isCorrect ? streak + 1 : 0;
    const nextBestStreak = Math.max(bestStreak, nextStreak);

    setAttempted(nextAttempted);
    setScore(nextScore);
    setStreak(nextStreak);
    setBestStreak(nextBestStreak);
    recordModuleAttempt(q.module, isCorrect);

    if (q.signatureKey) {
      encounteredSignaturesRef.current.add(q.signatureKey);
      if (isCorrect) {
        failedSignaturesRef.current.delete(q.signatureKey);
      } else {
        failedSignaturesRef.current.add(q.signatureKey);
      }
    }

    setSessionAttempts(prev => [
      ...prev,
      {
        questionIndex: currentIdx + 1,
        module: q.module,
        prompt: q.prompt,
        userChoice,
        correctAnswer: q.answer,
        isCorrect,
        explanation: q.explanation
      }
    ]);

    // Only play confirmatory preview audio for non-ear visual questions (never re-trigger ear prompts on answer)
    if (q.type !== 'ear' && mode !== 'timetrial') {
      if (q.previewNote) onAuditionNote(q.previewNote);
      else if (q.strumNotesData) onStrumGrip(q.strumNotesData, q.strumMask);
    }

    if (mode === 'timetrial') {
      if (currentIdx + 1 >= questions.length) {
        const more = buildSessionQuestionQueue(20, {
          allowedMods: resolveAllowedModules(),
          psg,
          currentNeck,
          earTonicKey,
          maxFret: fretRange,
          failedSignatures: failedSignaturesRef.current,
          encounteredSignatures: encounteredSignaturesRef.current
        });
        setQuestions(prev => [...prev, ...more]);
      }
      setCurrentIdx(ci => ci + 1);
      return;
    }

    setAnsweredCurrent(true);
    setLastFeedback({ isCorrect, userChoice, explanation: q.explanation });
  };

  const currentQ = questions[currentIdx];

  // Evaluate pedal/lever selections made directly in the persistent top PedalKneeLeverBay
  const evaluatePedalBaySelection = React.useCallback(
    (engagedMap: Record<string, boolean>, q: QuizQuestion) => {
      const engagedRaw = Object.keys(engagedMap).filter(k => engagedMap[k]);
      const cleanChoice =
        engagedRaw.length > 0
          ? engagedRaw.map(m => m.replace('_Half', ' ½').replace('_Full', ' Full')).join(' + ')
          : 'Open (Pedals Up)';

      const expectedList = q.requiredMechs || (q.mechKey ? [q.mechKey] : []);
      const sortedEngaged = [...engagedRaw].sort().join(',');
      const sortedExpected = [...expectedList].sort().join(',');

      let isCorrect = sortedEngaged === sortedExpected || cleanChoice === q.answer;

      // For Same-Fret Voice-Leading Pivots, also accept any equivalent mechanism combo that forms the target chord at targetFret
      if (!isCorrect && q.moduleId === 'pedal-pivot' && q.pivotChordRoot && q.pivotChordQuality) {
        const tempPsg = psg.getCopy();
        tempPsg.applyActuatedState(engagedMap);
        const notesAtFret = tempPsg.getNotesAt(q.targetFret ?? 0);
        const targetChord = new Chord(q.pivotChordRoot, q.pivotChordQuality, 'any');
        if (targetChord.evaluateVoicingAtFret(notesAtFret, new Set())) {
          isCorrect = true;
        }
      }

      handleAnswer(isCorrect, isCorrect ? q.answer : cleanChoice, q);
    },
    [psg, answeredCurrent, mode, attempted, score, streak, bestStreak, currentIdx, questions]
  );

  // Register live Fretboard & PedalBay click handlers into quizInteractionRef so the top neck drives the active question
  React.useEffect(() => {
    if (!quizInteractionRef) return;
    if (!sessionActive || !currentQ || answeredCurrent) {
      quizInteractionRef.current = {
        onCellClick: (s, f, cellD) => {
          if (cellD.note) {
            soundEngine.playNote(cellD.note, {
              startNote: cellD.openFretNote,
              stringIdx: s,
              fret: f
            });
          }
        }
      };
      return;
    }

    quizInteractionRef.current = {
      onFretClick: (f: number) => {
        if (currentQ.moduleId === 'string-target') {
          const targetS = currentQ.targetStringIdx ?? 0;
          const tempPsg = psg.getCopy();
          tempPsg.applyActuatedState(currentQ.mechKey ? { [currentQ.mechKey]: true } : {});
          const cell = tempPsg.getNoteAt(targetS, f);
          const isAns = cell.note?.getName() === currentQ.targetNoteName;
          setUserClickedCell({ stringIdx: targetS, fret: f });
          handleAnswer(isAns, `Fret ${f}`, currentQ);
        }
      },
      onCellClick: (s: number, f: number, cellD: NoteCellData) => {
        if (currentQ.moduleId === 'string-target') {
          const targetS = currentQ.targetStringIdx ?? s;
          const tempPsg = psg.getCopy();
          tempPsg.applyActuatedState(currentQ.mechKey ? { [currentQ.mechKey]: true } : {});
          const cell = tempPsg.getNoteAt(targetS, f);
          const isAns = s === targetS && cell.note?.getName() === currentQ.targetNoteName;
          setUserClickedCell({ stringIdx: s, fret: f });
          handleAnswer(isAns, `Fret ${f}`, currentQ);
          return;
        }

        if (currentQ.moduleId === 'staff-sightread') {
          const engagedRaw = Object.keys(psg.actuated).filter(k => psg.actuated[k]);
          const mechSuffix =
            engagedRaw.length > 0
              ? ` (+${engagedRaw.map(m => m.replace('_Half', ' ½').replace('_Full', ' Full')).join('+')})`
              : ' (Open)';
          const choiceLabel = `String ${s + 1} • Fret ${f}${mechSuffix}`;
          const soundedMidi = cellD.note?.num;
          const isCorrect =
            (currentQ.targetMidi !== undefined && soundedMidi === currentQ.targetMidi) ||
            (s === currentQ.targetStringIdx &&
              f === currentQ.targetFret &&
              engagedRaw.length === (currentQ.requiredMechs?.length || 0));
          setUserClickedCell({ stringIdx: s, fret: f });
          handleAnswer(isCorrect, isCorrect ? currentQ.answer : choiceLabel, currentQ);
          return;
        }

        // For Note Radar, Grip Anatomy, or Ear Training, clicking a cell auditions it without revealing note names
        if (cellD.note) {
          soundEngine.playNote(cellD.note, {
            startNote: cellD.openFretNote,
            stringIdx: s,
            fret: f
          });
        }
      },
      onPedalToggle: (mech: string, nextActuated: Record<string, boolean>) => {
        setUserEngagedMechs({ ...nextActuated });
        const targetFret = currentQ.targetFret ?? 0;
        const tempPsg = psg.getCopy();
        tempPsg.applyActuatedState(nextActuated);
        if (currentQ.targetStringIdx !== undefined) {
          const cellD = tempPsg.getNoteAt(currentQ.targetStringIdx, targetFret);
          if (cellD.note) {
            soundEngine.playNote(cellD.note, {
              startNote: cellD.openFretNote,
              stringIdx: currentQ.targetStringIdx,
              fret: targetFret
            });
          }
        }
      }
    };
  }, [
    quizInteractionRef,
    sessionActive,
    currentQ,
    answeredCurrent,
    psg,
    evaluatePedalBaySelection
  ]);

  // Synchronize the persistent top <Fretboard /> and <PedalKneeLeverBay /> with the active question
  React.useEffect(() => {
    if (!onSyncQuizNeckState) return;

    // When idle/setup on the Trainer page, keep note names & pedal functions masked (anti-spoiler)
    if (!sessionActive || !currentQ) {
      onSyncQuizNeckState({
        actuated: {},
        highlightedFret: 0,
        activeGripOverride: null,
        quizFretboardConfig: {
          blindMode: true,
          isAnswered: false,
          instructionBanner:
            '🎯 TRAINER & APPLIED STUDIES NECK READY: Launch any session below — note names & pedal pull functions are masked during questions.',
          cellBadges: []
        },
        quizInteractivePrompt: null
      });
      return;
    }

    const modId = currentQ.moduleId || '';
    const isCorrect = Boolean(lastFeedback?.isCorrect);

    // 1. FRETBOARD NOTE RADAR
    if (modId === 'note-radar') {
      const sIdx = currentQ.targetStringIdx ?? 0;
      const f = currentQ.targetFret ?? 0;
      const actMap: Record<string, boolean> = {};
      (currentQ.requiredMechs || []).forEach(m => {
        actMap[m] = true;
      });

      onSyncQuizNeckState({
        actuated: actMap,
        highlightedFret: f,
        activeGripOverride: null,
        quizFretboardConfig: {
          blindMode: true,
          isAnswered: answeredCurrent,
          highlightedStringIdx: sIdx,
          instructionBanner: answeredCurrent
            ? `✓ REVEALED: String ${sIdx + 1}, Fret ${f} = ${currentQ.answer}`
            : `📍 FRETBOARD NOTE RADAR: Inspect '?' on String ${sIdx + 1}, Fret ${f} above (pedals animated in bay) and select its pitch on the Chromatic Board below.`,
          cellBadges: [
            {
              stringIdx: sIdx,
              fret: f,
              label: answeredCurrent
                ? isCorrect
                  ? `✓ ${currentQ.answer}`
                  : `✗ ${currentQ.answer}`
                : '? PITCH',
              variant: answeredCurrent
                ? isCorrect
                  ? 'quiz-correct'
                  : 'quiz-wrong'
                : 'quiz-target'
            }
          ]
        },
        quizInteractivePrompt: null
      });
      return;
    }

    // 2. STRING TARGET FINDER
    if (modId === 'string-target') {
      const sIdx = currentQ.targetStringIdx ?? 0;
      const targetFret = currentQ.targetFret ?? 0;
      const actMap: Record<string, boolean> = {};
      (currentQ.requiredMechs || []).forEach(m => {
        actMap[m] = true;
      });

      const badges: QuizFretboardCellBadge[] = [];
      if (!answeredCurrent) {
        for (let f = 0; f <= 12; f++) {
          badges.push({
            stringIdx: sIdx,
            fret: f,
            label: `F${f}`,
            variant: 'quiz-clickable'
          });
        }
      } else {
        badges.push({
          stringIdx: sIdx,
          fret: targetFret,
          label: `✓ ${currentQ.targetNoteName} (F${targetFret})`,
          variant: 'quiz-correct'
        });
        if (!isCorrect && userClickedCell && userClickedCell.fret !== targetFret) {
          badges.push({
            stringIdx: userClickedCell.stringIdx,
            fret: userClickedCell.fret,
            label: `✗ F${userClickedCell.fret}`,
            variant: 'quiz-wrong'
          });
        }
      }

      onSyncQuizNeckState({
        actuated: actMap,
        highlightedFret: answeredCurrent ? targetFret : 0,
        activeGripOverride: null,
        quizFretboardConfig: {
          blindMode: true,
          isAnswered: answeredCurrent,
          highlightedStringIdx: sIdx,
          instructionBanner: answeredCurrent
            ? `✓ REVEALED: ${currentQ.targetNoteName} on String ${sIdx + 1} is at Fret ${targetFret}`
            : `🎯 STRING TARGET FINDER: Click the fret cell along String ${sIdx + 1} on the Fretboard Diagram above that produces pitch ${currentQ.targetNoteName}!`,
          cellBadges: badges
        },
        quizInteractivePrompt: null
      });
      return;
    }

    // 3. COPEDENT CHANGER & SPLIT MECHANICS
    if (modId === 'copedent-mech') {
      const sIdx = currentQ.targetStringIdx ?? 0;
      const targetMechs: Record<string, boolean> = {};
      (currentQ.requiredMechs || []).forEach(m => {
        targetMechs[m] = true;
      });
      const activeActuated = answeredCurrent ? targetMechs : userEngagedMechs;
      const engagedLabels = Object.keys(activeActuated)
        .filter(k => activeActuated[k])
        .map(m => m.replace('_Half', ' ½').replace('_Full', ' Full'));

      onSyncQuizNeckState({
        actuated: activeActuated,
        highlightedFret: 0,
        activeGripOverride: null,
        quizFretboardConfig: {
          blindMode: true,
          isAnswered: answeredCurrent,
          highlightedStringIdx: sIdx,
          instructionBanner: answeredCurrent
            ? `✓ REVEALED: ${currentQ.answer} pulls String ${sIdx + 1}`
            : `⚙️ COPEDENT MECHANICS: Click the animated Pedal or Knee Lever toggle in the Pedal Bay directly below the neck that pulls String ${sIdx + 1}!`,
          cellBadges: [
            {
              stringIdx: sIdx,
              fret: 0,
              label: answeredCurrent
                ? isCorrect
                  ? `✓ ${currentQ.answer}`
                  : `✗ ${currentQ.answer}`
                : `TARGET S${sIdx + 1}`,
              variant: answeredCurrent
                ? isCorrect
                  ? 'quiz-correct'
                  : 'quiz-wrong'
                : 'quiz-target'
            }
          ]
        },
        quizInteractivePrompt: !answeredCurrent
          ? {
              active: true,
              promptLabel: `Click the animated Pedal or Knee Lever toggle in the bay below that performs the String ${sIdx + 1} pull`,
              engagedMechs: engagedLabels,
              canSubmit: engagedLabels.length > 0,
              onSubmitMechs: () => evaluatePedalBaySelection(userEngagedMechs, currentQ)
            }
          : null
      });
      return;
    }

    // 4. GRIP VOICING ANATOMY
    if (modId === 'grip-anatomy' && currentQ.grip) {
      const g = currentQ.grip;
      const targetS = currentQ.targetStringIdx ?? 0;
      const actMap: Record<string, boolean> = {};
      (g.mechList || []).forEach(m => {
        actMap[m] = true;
      });

      const badges: QuizFretboardCellBadge[] = [];
      g.strings.forEach((role, sIdx) => {
        if (!role) return;
        const sFret = g.stringFrets && g.stringFrets[sIdx] !== null ? g.stringFrets[sIdx]! : g.fret;
        if (sIdx === targetS) {
          badges.push({
            stringIdx: sIdx,
            fret: sFret,
            label: answeredCurrent
              ? isCorrect
                ? `✓ ${role} (${currentQ.answer})`
                : `✗ ${role} (${currentQ.answer})`
              : '? ROLE',
            variant: answeredCurrent
              ? isCorrect
                ? 'quiz-correct'
                : 'quiz-wrong'
              : 'quiz-target'
          });
        } else {
          badges.push({
            stringIdx: sIdx,
            fret: sFret,
            label: answeredCurrent ? `${role}` : '● GRIP',
            variant: 'quiz-grip'
          });
        }
      });

      onSyncQuizNeckState({
        actuated: actMap,
        highlightedFret: g.fret,
        activeGripOverride: answeredCurrent ? g : null,
        quizFretboardConfig: {
          blindMode: true,
          isAnswered: answeredCurrent,
          highlightedStringIdx: targetS,
          instructionBanner: answeredCurrent
            ? `✓ REVEALED: String ${targetS + 1} in ${g.chord?.name || 'Grip'} @ Fret ${g.fret} (${g.mechLabel}) is the ${currentQ.answer}`
            : `🧩 GRIP VOICING ANATOMY: Inspect the ${g.chord?.name || ''} grip at Fret ${g.fret} (${g.mechLabel}) above (● = active grip strings). Identify the role of '?' on String ${targetS + 1}!`,
          cellBadges: badges
        },
        quizInteractivePrompt: null
      });
      return;
    }

    // 5. SAME-FRET VOICE-LEADING PIVOT
    if (modId === 'pedal-pivot') {
      const f = currentQ.targetFret ?? 0;
      const targetMechs: Record<string, boolean> = {};
      (currentQ.requiredMechs || []).forEach(m => {
        targetMechs[m] = true;
      });
      const activeActuated = answeredCurrent ? targetMechs : userEngagedMechs;
      const engagedLabels = Object.keys(activeActuated)
        .filter(k => activeActuated[k])
        .map(m => m.replace('_Half', ' ½').replace('_Full', ' Full'));

      const badges: QuizFretboardCellBadge[] = [];
      if (currentQ.grip) {
        currentQ.grip.strings.forEach((role, sIdx) => {
          if (!role) return;
          badges.push({
            stringIdx: sIdx,
            fret: f,
            label: answeredCurrent ? `${role}` : `● F${f}`,
            variant: answeredCurrent
              ? isCorrect
                ? 'quiz-correct'
                : 'quiz-grip'
              : 'quiz-grip'
          });
        });
      }

      onSyncQuizNeckState({
        actuated: activeActuated,
        highlightedFret: f,
        activeGripOverride: answeredCurrent ? currentQ.grip || null : null,
        quizFretboardConfig: {
          blindMode: true,
          isAnswered: answeredCurrent,
          instructionBanner: answeredCurrent
            ? `✓ REVEALED: Engaging ${currentQ.answer} at Fret ${f} pivots into ${currentQ.grip?.chord?.name || ''}`
            : `🧭 SAME-FRET PIVOT: Bar is stationed at Fret ${f}. Click the animated Pedal / Knee Lever combination in the Pedal Bay below to pivot into ${currentQ.grip?.chord?.name || 'the target chord'}!`,
          cellBadges: badges
        },
        quizInteractivePrompt: !answeredCurrent
          ? {
              active: true,
              promptLabel: `Toggle the Pedal / Knee Lever combination in the bay below that pivots Fret ${f} into ${currentQ.grip?.chord?.name || 'the target chord'}`,
              engagedMechs: engagedLabels,
              canSubmit: engagedLabels.length > 0,
              onSubmitMechs: () => evaluatePedalBaySelection(userEngagedMechs, currentQ)
            }
          : null
      });
      return;
    }

    // 6. STANDARD STAFF TO PEDAL STEEL TAB
    if (modId === 'staff-sightread') {
      const targetS = currentQ.targetStringIdx ?? 0;
      const targetF = currentQ.targetFret ?? 0;
      const targetMechs: Record<string, boolean> = {};
      (currentQ.requiredMechs || []).forEach(m => {
        targetMechs[m] = true;
      });
      const activeActuated = answeredCurrent ? targetMechs : userEngagedMechs;
      const engagedLabels = Object.keys(activeActuated)
        .filter(k => activeActuated[k])
        .map(m => m.replace('_Half', ' ½').replace('_Full', ' Full'));

      const badges: QuizFretboardCellBadge[] = [];
      if (answeredCurrent) {
        badges.push({
          stringIdx: targetS,
          fret: targetF,
          label: `✓ S${targetS + 1}·F${targetF}`,
          variant: 'quiz-correct'
        });
        if (
          !isCorrect &&
          userClickedCell &&
          (userClickedCell.stringIdx !== targetS || userClickedCell.fret !== targetF)
        ) {
          badges.push({
            stringIdx: userClickedCell.stringIdx,
            fret: userClickedCell.fret,
            label: `✗ S${userClickedCell.stringIdx + 1}·F${userClickedCell.fret}`,
            variant: 'quiz-wrong'
          });
        }
      }

      onSyncQuizNeckState({
        actuated: activeActuated,
        highlightedFret: answeredCurrent ? targetF : 0,
        activeGripOverride: null,
        quizFretboardConfig: {
          blindMode: true,
          isAnswered: answeredCurrent,
          highlightedStringIdx: answeredCurrent ? targetS : undefined,
          instructionBanner: answeredCurrent
            ? `✓ REVEALED: Engraved note is played at ${currentQ.answer}`
            : '🎼 STAFF TO PEDAL STEEL TAB: Toggle any needed Pedal/Lever in the bay below, then click the matching (String, Fret) cell on the Fretboard Diagram above!',
          cellBadges: badges
        },
        quizInteractivePrompt: !answeredCurrent
          ? {
              active: true,
              promptLabel:
                'Step 1: Toggle any needed Pedal/Lever in the bay below • Step 2: Click the target (String, Fret) cell on the Fretboard Diagram above',
              engagedMechs: engagedLabels,
              canSubmit: false
            }
          : null
      });
      return;
    }

    // 7. FUNCTIONAL EAR TRAINING (8 Modules — Intelligent Tonic Reference & Voicing/Note Reveal)
    const badges: QuizFretboardCellBadge[] = [];
    let earFret = 0;
    const earActuated: Record<string, boolean> = {};

    if (currentQ.grip) {
      const g = currentQ.grip;
      earFret = g.fret;
      if (answeredCurrent) {
        (g.mechList || []).forEach(m => {
          earActuated[m] = true;
        });
      }
      g.strings.forEach((role, sIdx) => {
        if (!role) return;
        const sFret = g.stringFrets && g.stringFrets[sIdx] !== null ? g.stringFrets[sIdx]! : g.fret;
        badges.push({
          stringIdx: sIdx,
          fret: sFret,
          label: answeredCurrent ? `✓ ${role}` : '? VOICE',
          variant: answeredCurrent ? 'quiz-correct' : 'quiz-grip'
        });
      });
      if (answeredCurrent && currentQ.targetMidi) {
        const leadCell = findCleanFretboardCellForMidi(psg, currentQ.targetMidi, g.fret);
        badges.push({
          stringIdx: leadCell.stringIdx,
          fret: leadCell.fret,
          label: '★ LEAD',
          variant: 'quiz-target'
        });
      }
    } else if (currentQ.tonicMidi) {
      const tonicCell = findCleanFretboardCellForMidi(psg, currentQ.tonicMidi);
      earFret = tonicCell.fret;
      badges.push({
        stringIdx: tonicCell.stringIdx,
        fret: tonicCell.fret,
        label: currentQ.tonicLabel || 'TONIC REF',
        variant: 'quiz-grip'
      });

      if (answeredCurrent) {
        if (currentQ.targetMidi) {
          const targetCell = findCleanFretboardCellForMidi(psg, currentQ.targetMidi, tonicCell.fret);
          earFret = targetCell.fret;
          badges.push({
            stringIdx: targetCell.stringIdx,
            fret: targetCell.fret,
            label: isCorrect ? '✓ TARGET' : '★ TARGET',
            variant: isCorrect ? 'quiz-correct' : 'quiz-target'
          });
        } else if (currentQ.earSequenceNotes && currentQ.earSequenceNotes.length > 0) {
          currentQ.earSequenceNotes.slice(0, 4).forEach((n, idx) => {
            const c = findCleanFretboardCellForMidi(psg, n.midi, tonicCell.fret);
            badges.push({
              stringIdx: c.stringIdx,
              fret: c.fret,
              label: `♪ ${idx + 1}`,
              variant: 'quiz-correct'
            });
          });
        }
      }
    }

    onSyncQuizNeckState({
      actuated: earActuated,
      highlightedFret: earFret,
      activeGripOverride: answeredCurrent && currentQ.grip ? currentQ.grip : null,
      quizFretboardConfig: {
        blindMode: true,
        isAnswered: answeredCurrent,
        instructionBanner: answeredCurrent
          ? `✓ EAR TRAINING REVEAL: ${currentQ.answer} displayed on the Fretboard Diagram & Pedal Bay`
          : `🎧 FUNCTIONAL EAR TRAINING: Reference position is marked on the Fretboard above (note names hidden until answered). Listen and select below!`,
        cellBadges: badges
      },
      quizInteractivePrompt: null
    });
  }, [
    onSyncQuizNeckState,
    sessionActive,
    currentQ,
    answeredCurrent,
    lastFeedback,
    userEngagedMechs,
    userClickedCell,
    psg,
    evaluatePedalBaySelection
  ]);

  const bestScore = scoreboard.reduce((max, s) => Math.max(max, s.score || 0), 0);
  const bestQpm = scoreboard.reduce((max, s) => Math.max(max, s.qpm || 0), 0);
  const bestHistoricalStreak = scoreboard.reduce((max, s) => Math.max(max, s.bestStreak || 0), 0);

  const renderFullPaletteAnswerBoard = (q: QuizQuestion) => {
    const boardType = q.boardType;

    // 1. Complete 12-Pitch Chromatic Answer Board
    if (q.type === 'chromatic-pad' || boardType === 'chromatic') {
      return (
        <div
          data-testid="full-palette-answer-board"
          data-board-type="chromatic-12"
          className="space-y-2"
        >
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
            <span className="font-bold uppercase text-sky-400">
              Full 12-Pitch Chromatic Answer Board (Static Spatial Layout)
            </span>
            <span>All 12 Pitch Classes</span>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-12 gap-1.5">
            {(Note.globalPreferFlats ? CHROMATIC_FLAT : CHROMATIC_SMART).map((sName, cIdx) => {
              const altName = Note.globalPreferFlats ? CHROMATIC_SHARP[cIdx] : CHROMATIC_FLAT[cIdx];
              const isSelected = answeredCurrent && lastFeedback?.userChoice === sName;
              const isCorrectAns =
                answeredCurrent &&
                (q.answer === sName ||
                  Note.pitchClassFromName(q.answer) === Note.pitchClassFromName(sName));
              return (
                <button
                  key={sName}
                  type="button"
                  data-testid={`quiz-option-${cIdx}`}
                  onClick={() =>
                    handleAnswer(
                      sName === q.answer ||
                        Note.pitchClassFromName(sName) === Note.pitchClassFromName(q.answer),
                      sName,
                      q
                    )
                  }
                  className={`h-14 px-2 rounded-xl border font-mono text-xs font-extrabold transition-colors flex flex-col items-center justify-center cursor-pointer ${
                    isCorrectAns
                      ? 'bg-emerald-600 border-emerald-300 text-white shadow'
                      : isSelected
                      ? 'bg-rose-700 border-rose-400 text-white'
                      : 'bg-slate-900 hover:bg-sky-600 border-slate-700 text-white'
                  }`}
                >
                  <span>{sName}</span>
                  {altName !== sName && (
                    <span className="text-[10px] text-slate-300 font-normal">
                      {altName}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    // 2. Complete 13-Fret String Target Selector Board (Plus Direct Fretboard Click)
    if (q.type === 'fretboard-click' || boardType === 'fretboard-click') {
      return (
        <div
          data-testid="full-palette-answer-board"
          data-board-type="fretboard-13"
          className="space-y-2.5"
        >
          <div className="p-2.5 rounded-xl bg-sky-950/40 border border-sky-500/40 flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-sky-200">
            <span>
              🎯 <strong>Direct Fretboard Input Active:</strong> Click the target fret directly on{' '}
              <strong>String {(q.targetStringIdx || 0) + 1}</strong> on the main Fretboard Diagram above, or select from the synchronized 13-Fret strip below.
            </span>
            <span className="px-2 py-0.5 rounded bg-sky-900/80 border border-sky-500/50 text-[10px] font-extrabold text-amber-300 uppercase">
              Note Names Masked Until Answered
            </span>
          </div>
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
            <span className="font-bold uppercase text-sky-400">
              Synchronized 13-Fret String Selector Board — String {(q.targetStringIdx || 0) + 1}
            </span>
            <span>Frets 0 – 12</span>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-7 lg:grid-cols-13 gap-1.5">
            {Array.from({ length: 13 }, (_, f) => {
              const tempPsg = psg.getCopy();
              tempPsg.applyActuatedState(q.mechKey ? { [q.mechKey]: true } : {});
              const cell = tempPsg.getNoteAt(q.targetStringIdx || 0, f);
              const nName = cell.note!.getName();
              const isAns = nName === q.targetNoteName;
              const choiceLabel = `Fret ${f}`;
              const isSelected = answeredCurrent && lastFeedback?.userChoice === choiceLabel;
              const isCorrectHighlight = answeredCurrent && isAns;

              return (
                <button
                  key={f}
                  type="button"
                  data-testid={`quiz-option-${f}`}
                  onClick={() => handleAnswer(isAns, choiceLabel, q)}
                  className={`h-12 rounded-xl border text-center font-mono text-xs font-extrabold transition-colors cursor-pointer ${
                    isCorrectHighlight
                      ? 'bg-emerald-600 border-emerald-300 text-white shadow'
                      : isSelected
                      ? 'bg-rose-700 border-rose-400 text-white'
                      : 'bg-slate-900 hover:bg-sky-600 border-slate-700 text-white'
                  }`}
                >
                  Fret {f}
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    // 3. Complete 12-Degree Scale Degree / Roman Numeral Board
    if (boardType === 'scale-degree') {
      return (
        <div
          data-testid="full-palette-answer-board"
          data-board-type="scale-degree-12"
          className="space-y-2"
        >
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
            <span className="font-bold uppercase text-emerald-400">
              Complete 12-Degree Scale Degree &amp; Roman Numeral Answer Board
            </span>
            <span>Degrees 1 – 7 + Chromatic Alterations</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2">
            {FUNCTIONAL_SCALE_DEGREES.map((degItem, dIdx) => {
              const isSelected = answeredCurrent && lastFeedback?.userChoice === degItem.label;
              const isCorrectAns = answeredCurrent && q.answer === degItem.label;
              return (
                <button
                  key={degItem.degree}
                  type="button"
                  data-testid={`quiz-option-${dIdx}`}
                  onClick={() => handleAnswer(degItem.label === q.answer, degItem.label, q)}
                  className={`min-h-[60px] p-2.5 rounded-xl border text-left font-mono transition-colors flex flex-col justify-between cursor-pointer ${
                    isCorrectAns
                      ? 'bg-emerald-600 border-emerald-300 text-white shadow'
                      : isSelected
                      ? 'bg-rose-700 border-rose-400 text-white'
                      : degItem.diatonic
                      ? 'bg-slate-900 hover:bg-emerald-700 border-slate-700 text-white'
                      : 'bg-slate-950 hover:bg-sky-700 border-slate-800 text-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-extrabold text-amber-300">
                      Deg {degItem.degree}
                    </span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-sky-300 font-bold">
                      {degItem.roman}
                    </span>
                  </div>
                  <div className="text-[10.5px] leading-snug line-clamp-1 opacity-90">
                    {degItem.label.split('—')[1]?.trim() || degItem.label}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    // 4. Complete 12-Interval Chromatic Board
    if (boardType === 'interval') {
      return (
        <div
          data-testid="full-palette-answer-board"
          data-board-type="interval-12"
          className="space-y-2"
        >
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
            <span className="font-bold uppercase text-emerald-400">
              Complete 12-Interval Chromatic Answer Board (m2 through Octave)
            </span>
            <span>All 12 Intervals</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2">
            {INTERVAL_CATALOG.map((intItem, iIdx) => {
              const isSelected = answeredCurrent && lastFeedback?.userChoice === intItem.name;
              const isCorrectAns = answeredCurrent && q.answer === intItem.name;
              return (
                <button
                  key={intItem.short}
                  type="button"
                  data-testid={`quiz-option-${iIdx}`}
                  onClick={() => handleAnswer(intItem.name === q.answer, intItem.name, q)}
                  className={`min-h-[58px] p-2.5 rounded-xl border text-left font-mono transition-colors flex flex-col justify-between cursor-pointer ${
                    isCorrectAns
                      ? 'bg-emerald-600 border-emerald-300 text-white shadow'
                      : isSelected
                      ? 'bg-rose-700 border-rose-400 text-white'
                      : 'bg-slate-900 hover:bg-sky-600 border-slate-700 text-white'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-amber-300">{intItem.short}</span>
                    <span className="text-[10px] text-slate-400">{intItem.semitones} st</span>
                  </div>
                  <div className="text-[10.5px] leading-tight truncate">{intItem.name}</div>
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    // 5. Generic Full-Palette Static Contextual Board (with Interactive Pedal Bay / Fretboard Banner when applicable)
    const boardOptions = q.options || [];
    const gridColsClass =
      boardOptions.length >= 9
        ? 'grid-cols-1 sm:grid-cols-3 lg:grid-cols-3'
        : boardOptions.length === 8
        ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
        : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';

    const activeUserMechsList = Object.keys(userEngagedMechs)
      .filter(k => userEngagedMechs[k])
      .sort();

    return (
      <div
        data-testid="full-palette-answer-board"
        data-board-type={boardType || 'contextual-palette'}
        className="space-y-2.5"
      >
        {(boardType === 'copedent-mech' || boardType === 'pedal-pivot') && (
          <div
            data-testid="quiz-card-pedal-bay-control"
            className="p-3 rounded-xl bg-amber-950/35 border border-amber-500/50 flex flex-wrap items-center justify-between gap-2.5 text-xs font-mono"
          >
            <div className="space-y-0.5">
              <div className="font-extrabold text-amber-300 uppercase">
                🦿 Interactive Pedal &amp; Knee Lever Bay Input Active
              </div>
              <div className="text-[11px] text-slate-300">
                Toggle the animated pedals/knee levers in the <strong>Pedal &amp; Knee Lever Bay</strong> directly under the Fretboard above (currently engaged:{' '}
                <strong className="text-amber-300">
                  {activeUserMechsList.length > 0 ? activeUserMechsList.join(' + ') : 'Open (None)'}
                </strong>
                ), then click Confirm — or click an option below:
              </div>
            </div>
            {!answeredCurrent && (
              <button
                type="button"
                data-testid="quiz-card-confirm-pedals-btn"
                onClick={() => evaluatePedalBaySelection(userEngagedMechs, q)}
                className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs shadow cursor-pointer shrink-0"
              >
                ✓ Confirm Engaged Pedals ({activeUserMechsList.length > 0 ? activeUserMechsList.join('+') : 'Open'})
              </button>
            )}
          </div>
        )}

        {q.type === 'staff-sightread' && (
          <div
            data-testid="quiz-card-staff-fretboard-control"
            className="p-3 rounded-xl bg-sky-950/40 border border-sky-500/50 flex flex-wrap items-center justify-between gap-2.5 text-xs font-mono"
          >
            <div className="space-y-0.5">
              <div className="font-extrabold text-sky-300 uppercase">
                🎼 Interactive Fretboard &amp; Pedal Bay Sight-Reading Input Active
              </div>
              <div className="text-[11px] text-slate-300">
                1) Optional: Engage any required pedals/knee levers in the <strong>Pedal Bay</strong> above (currently:{' '}
                <strong className="text-amber-300">
                  {activeUserMechsList.length > 0 ? activeUserMechsList.join(' + ') : 'Open'}
                </strong>
                ). 2) Click the matching <strong>(String, Fret)</strong> cell directly on the <strong>Fretboard Diagram</strong> above — or choose from the tab locations below:
              </div>
            </div>
          </div>
        )}

        {boardType === 'harmonic-role' && (
          <div className="p-2.5 rounded-xl bg-amber-950/30 border border-amber-500/40 text-xs font-mono text-amber-200">
            🔍 <strong>Fretboard Grip Display Active:</strong> Inspect the active chord grip on the main <strong>Fretboard Diagram</strong> and <strong>Pedal Bay</strong> above. Identify the harmonic role of the string marked <strong className="text-amber-300">? ROLE</strong> on String {(q.targetStringIdx ?? 0) + 1}:
          </div>
        )}

        <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
          <span className="font-bold uppercase text-sky-400">
            Full Contextual Selector Board ({boardOptions.length} Complete Module Options)
          </span>
          <span>Static Input Positions</span>
        </div>
        <div className={`grid ${gridColsClass} gap-2`}>
          {boardOptions.map((opt, optIdx) => {
            const isSelected = answeredCurrent && lastFeedback?.userChoice === opt;
            const isCorrectAns = answeredCurrent && q.answer === opt;
            return (
              <button
                key={opt}
                type="button"
                data-testid={`quiz-option-${optIdx}`}
                onClick={() => handleAnswer(opt === q.answer, opt, q)}
                className={`min-h-[56px] p-3 rounded-xl border text-xs font-bold text-left font-mono transition-colors flex items-center cursor-pointer ${
                  isCorrectAns
                    ? 'bg-emerald-600 border-emerald-300 text-white shadow'
                    : isSelected
                    ? 'bg-rose-700 border-rose-400 text-white'
                    : 'bg-slate-900 hover:bg-sky-600 border-slate-700 text-white'
                }`}
              >
                {opt}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const activeHudQuestion = sessionActive ? questions[currentIdx] : undefined;
  const activeHudTonicMidi =
    activeHudQuestion?.tonicMidi ?? 60 + Note.pitchClassFromName(earTonicKey || 'C');

  return (
    <div className="space-y-4">
      {/* Quiz HUD Bar directly under the Pedal Bay / Neck */}
      <div
        data-testid="trainer-sticky-hud"
        className="relative z-20 rounded-xl bg-slate-950/95 backdrop-blur-md border border-slate-700/90 shadow-lg px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5"
      >
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="px-2.5 py-1 rounded-md bg-emerald-950/80 border border-emerald-500/40 text-[11px] font-mono font-extrabold text-emerald-300 uppercase tracking-wider">
            {sessionActive
              ? `Active Drill Q${currentIdx + 1}/${questions.length || questionCount}`
              : mode === 'ear_academy'
              ? `Ear Training • World ${earWorld}`
              : `Applied Studies • Tier ${level}`}
          </span>
          <span
            data-testid="trainer-hud-score-streak"
            className="px-2.5 py-1 rounded-md bg-slate-900 border border-slate-700 text-xs font-mono text-slate-200"
          >
            Score: <strong className="text-emerald-400">{score}/{attempted}</strong>
            {' · '}
            Streak: <strong className="text-amber-300">🔥 {streak}</strong>
          </span>
          {activeHudQuestion && (
            <span className="text-xs font-mono text-slate-300 hidden md:inline truncate max-w-[340px]">
              {activeHudQuestion.module}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            data-testid="trainer-hud-replay-audio"
            disabled={!activeHudQuestion}
            onClick={() => {
              if (activeHudQuestion) {
                playQuestionAudio(activeHudQuestion);
              }
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold border transition-colors ${
              activeHudQuestion
                ? 'bg-sky-600 hover:bg-sky-500 border-sky-400 text-white cursor-pointer shadow-sm'
                : 'bg-slate-900 border-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            🔊 Replay
          </button>

          <button
            type="button"
            data-testid="trainer-hud-play-cadence"
            onClick={() => playCadentialAnchorOnly(activeHudTonicMidi)}
            className="px-3 py-1.5 rounded-lg text-xs font-mono font-bold bg-indigo-950/90 hover:bg-indigo-800 border border-indigo-500/50 text-indigo-200 cursor-pointer transition-colors"
            title="Play I – IV – V7 – I cadential key anchor"
          >
            🎹 Cadence ({earTonicKey})
          </button>

          {sessionActive ? (
            <button
              type="button"
              data-testid="trainer-hud-stop-session"
              onClick={() => {
                soundEngine.stopAllVoices();
                setSessionActive(false);
              }}
              className="px-3.5 py-1.5 rounded-lg text-xs font-mono font-extrabold bg-rose-600 hover:bg-rose-500 border border-rose-400 text-white cursor-pointer shadow-sm"
            >
              ⏹ Stop
            </button>
          ) : (
            <button
              type="button"
              data-testid="trainer-hud-launch-session"
              onClick={() => handleStartSession()}
              className="px-3.5 py-1.5 rounded-lg text-xs font-mono font-extrabold bg-emerald-600 hover:bg-emerald-500 border border-emerald-400 text-white cursor-pointer shadow-sm"
            >
              ▶ Start
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center justify-end flex-wrap gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <ModuleLayoutToolbar
            onExpandAll={layout.expandAll}
            onCollapseAll={layout.collapseAll}
            onResetLayout={layout.resetLayout}
          />
        </div>
      </div>

      {layout.order.map((sectionId, idx) => {
        // =====================================================================
        // MODULE 1: EAR TRAINER & PEDAL STEEL APPLIED STUDIES ARENA
        // =====================================================================
        if (sectionId === 'trainer_arena') {
          const finalAccuracy = attempted > 0 ? Math.round((score / attempted) * 100) : 0;
          const starCount = finalAccuracy >= 90 ? 3 : finalAccuracy >= 70 ? 2 : 1;
          const milestoneBadge =
            finalAccuracy >= 90
              ? '🏆 Gold Conservatory Master'
              : finalAccuracy >= 70
              ? '🥈 Silver Session Pro'
              : '🥉 Bronze Studio Apprentice';

          return (
            <ModularSection
              key={sectionId}
              id={sectionId}
              title="Trainer"
              isCollapsed={Boolean(layout.collapsed[sectionId])}
              onToggleCollapse={() => layout.toggleCollapse(sectionId)}
              onMoveUp={() => layout.moveSection(sectionId, 'up')}
              onMoveDown={() => layout.moveSection(sectionId, 'down')}
              isFirst={idx === 0}
              isLast={idx === layout.order.length - 1}
              onDragStart={layout.handleDragStart}
              onDragOver={layout.handleDragOver}
              onDrop={layout.handleDrop}
            >
              <div className="p-5 space-y-4">
                {/* Compact 40px Mobile Active Session Bar (Shown on < 768px when sessionActive) */}
                {sessionActive && (
                  <div
                    data-testid="trainer-mobile-compact-session-bar"
                    className="md:hidden h-10 px-3 rounded-xl bg-slate-950 border border-emerald-500/40 flex items-center justify-between gap-2 font-mono text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0 truncate">
                      <span className="font-extrabold text-emerald-300">
                        Q {currentIdx + 1}/{questions.length || questionCount}
                      </span>
                      <span className="text-slate-600">·</span>
                      <span className="text-amber-300 font-bold">🔥 {streak}</span>
                      <span className="text-slate-600">·</span>
                      <span className="text-slate-200 font-bold">
                        Score {score}/{attempted}
                      </span>
                    </div>
                    <button
                      type="button"
                      data-testid="trainer-mobile-setup-toggle-btn"
                      onClick={() => setMobileQuizSetupOpen(prev => !prev)}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-extrabold shrink-0 cursor-pointer ${
                        mobileQuizSetupOpen
                          ? 'bg-amber-500 text-slate-950 border-amber-300'
                          : 'bg-slate-900 text-slate-200 border-slate-700'
                      }`}
                    >
                      ⚙ Setup {mobileQuizSetupOpen ? '▲' : '▼'}
                    </button>
                  </div>
                )}

                <div
                  className={`${
                    sessionActive && !mobileQuizSetupOpen ? 'hidden md:flex' : 'flex'
                  } flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800`}
                >
                  <div>
                    <h2 className="text-base font-console uppercase tracking-wider font-bold text-white">
                      Trainer
                    </h2>
                  </div>
                  <div className="inline-flex flex-wrap rounded-sm bg-slate-950 p-0.5 border border-slate-700 text-xs font-mono">
                    <button
                      type="button"
                      data-testid="trainer-mode-ear-academy"
                      onClick={() => {
                        soundEngine.stopAllVoices();
                        setMode('ear_academy');
                        setSessionActive(false);
                        setSessionSummaryOpen(false);
                      }}
                      className={`px-3 py-1.5 rounded-sm font-bold cursor-pointer ${
                        mode === 'ear_academy'
                          ? 'bg-emerald-600 text-white shadow'
                          : 'text-emerald-300 hover:text-white'
                      }`}
                    >
                      Ear Training
                    </button>
                    <button
                      type="button"
                      data-testid="trainer-mode-levels"
                      onClick={() => {
                        soundEngine.stopAllVoices();
                        setMode('levels');
                        setSessionActive(false);
                        setSessionSummaryOpen(false);
                      }}
                      className={`px-3 py-1.5 rounded-sm font-bold cursor-pointer ${
                        mode === 'levels'
                          ? 'bg-sky-600 text-white shadow'
                          : 'text-sky-300 hover:text-white'
                      }`}
                    >
                      Applied Steel
                    </button>
                    <button
                      type="button"
                      data-testid="trainer-mode-custom"
                      onClick={() => {
                        soundEngine.stopAllVoices();
                        setMode('custom');
                        setSessionActive(false);
                        setSessionSummaryOpen(false);
                      }}
                      className={`px-3 py-1.5 rounded-sm font-bold cursor-pointer ${
                        mode === 'custom'
                          ? 'bg-indigo-600 text-white shadow'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Custom ({TRAINER_MODULES_META.length})
                    </button>
                    <button
                      type="button"
                      data-testid="trainer-mode-timetrial"
                      onClick={() => {
                        soundEngine.stopAllVoices();
                        setMode('timetrial');
                        setSessionActive(false);
                        setSessionSummaryOpen(false);
                      }}
                      className={`px-3 py-1.5 rounded-sm font-bold cursor-pointer ${
                        mode === 'timetrial'
                          ? 'bg-amber-500 text-slate-950 shadow'
                          : 'text-amber-300 hover:text-white'
                      }`}
                    >
                      Blitz
                    </button>
                  </div>
                </div>

                {/* Compact Tonic Key & Cadence Reference Bar */}
                <div
                  className={`${
                    sessionActive && !mobileQuizSetupOpen ? 'hidden md:flex' : 'flex'
                  } p-3 rounded-xl bg-slate-950 border border-slate-800 flex-wrap items-center justify-between gap-3 font-mono text-xs`}
                >
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="font-bold text-emerald-400 uppercase">
                      Key:
                    </span>
                    <select
                      aria-label="Ear Training Tonic Key"
                      data-testid="ear-tonic-key-select"
                      value={earTonicKey}
                      onChange={e => {
                        const nextK = e.target.value;
                        Note.setGlobalPreferFlats(isSmartFlatKey(nextK));
                        setEarTonicKey(nextK);
                      }}
                      className="px-2.5 py-1 rounded bg-slate-900 border border-slate-700 text-xs font-bold text-amber-300"
                    >
                      {CHROMATIC_SMART.map(k => {
                        const kMeta = getSmartKeySignatureMeta(k);
                        return (
                          <option key={k} value={k}>
                            {k} ({kMeta.signatureBadge})
                          </option>
                        );
                      })}
                    </select>
                    <button
                      type="button"
                      data-testid="play-cadence-anchor-btn"
                      onClick={() =>
                        playCadentialAnchorOnly(60 + Note.pitchClassFromName(earTonicKey))
                      }
                      className="px-3 py-1 rounded-lg bg-sky-600/30 hover:bg-sky-600/50 border border-sky-400/50 text-xs font-bold text-sky-200 cursor-pointer"
                    >
                      ▶ Hear Cadence ({earTonicKey})
                    </button>
                  </div>

                  <div className="flex items-center gap-4 flex-wrap">
                    <label className="inline-flex items-center gap-1.5 text-amber-300 cursor-pointer">
                      <input
                        type="checkbox"
                        data-testid="toggle-cadential-priming"
                        checked={cadentialPrimingEnabled}
                        onChange={e => setCadentialPrimingEnabled(e.target.checked)}
                        className="rounded text-amber-500"
                      />
                      <span>Play Cadence First</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={autoPlayEarAudio}
                        onChange={e => setAutoPlayEarAudio(e.target.checked)}
                        className="rounded text-emerald-500"
                      />
                      <span>Auto-Play</span>
                    </label>
                  </div>
                </div>

                {/* ========================================================= */}
                {/* STATE 1: DEDICATED SESSION SUMMARY & SCORING SCREEN       */}
                {/* ========================================================= */}
                {!sessionActive && sessionSummaryOpen ? (
                  <div
                    data-testid="quiz-session-summary-screen"
                    className="p-5 rounded-2xl bg-slate-950 border-2 border-emerald-500/60 space-y-5 shadow-2xl"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-800">
                      <div className="space-y-1">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-300 text-xs font-mono font-extrabold">
                          <span>{milestoneBadge}</span>
                          <span>•</span>
                          <span
                            className="inline-flex items-center gap-0.5"
                            aria-label={`${starCount} out of 3 stars`}
                          >
                            {[1, 2, 3].map(starIdx => (
                              <Star
                                key={starIdx}
                                className={`w-3.5 h-3.5 ${
                                  starIdx <= starCount
                                    ? 'fill-amber-400 text-amber-400'
                                    : 'text-slate-600'
                                }`}
                              />
                            ))}
                          </span>
                        </div>
                        <h3 className="text-lg font-console font-extrabold text-white">
                          Training Session Complete — Performance &amp; Recall Summary
                        </h3>
                        <p className="text-xs text-slate-400">
                          Spaced-recall deduplication tracked {sessionAttempts.length} prompts on the {currentNeck.toUpperCase()} neck.
                        </p>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap font-mono">
                        {sessionAttempts.some(a => !a.isCorrect) && (
                          <button
                            type="button"
                            data-testid="retry-missed-questions-btn"
                            onClick={() => handleStartSession()}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-xs font-extrabold text-slate-950 shadow cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Retry Session (Prioritize Missed)</span>
                          </button>
                        )}
                        <button
                          type="button"
                          data-testid="start-new-session-btn"
                          onClick={() => handleStartSession()}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-extrabold text-white shadow cursor-pointer"
                        >
                          ▶ New Training Round
                        </button>
                        <button
                          type="button"
                          data-testid="return-to-setup-btn"
                          onClick={() => setSessionSummaryOpen(false)}
                          className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
                        >
                          Configure Curriculum
                        </button>
                      </div>
                    </div>

                    {/* 4-Card KPI Metrics Strip */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-center">
                      <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
                        <div className="text-[10px] font-bold uppercase text-slate-400">
                          Session Accuracy
                        </div>
                        <div
                          data-testid="summary-accuracy-pct"
                          className="text-2xl font-extrabold text-emerald-400 mt-0.5"
                        >
                          {finalAccuracy}%
                        </div>
                      </div>
                      <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
                        <div className="text-[10px] font-bold uppercase text-slate-400">
                          Correct / Incorrect
                        </div>
                        <div
                          data-testid="summary-correct-breakdown"
                          className="text-lg font-extrabold text-white mt-1 inline-flex items-center justify-center gap-1.5"
                        >
                          <span className="text-emerald-400 inline-flex items-center gap-0.5">
                            {score} <Check className="w-4 h-4" />
                          </span>
                          <span className="text-slate-500">/</span>
                          <span className="text-rose-400 inline-flex items-center gap-0.5">
                            {Math.max(0, attempted - score)} <X className="w-4 h-4" />
                          </span>
                        </div>
                      </div>
                      <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
                        <div className="text-[10px] font-bold uppercase text-slate-400">
                          Best Streak
                        </div>
                        <div
                          data-testid="summary-best-streak"
                          className="text-2xl font-extrabold text-amber-400 mt-0.5"
                        >
                          🔥 {bestStreak}
                        </div>
                      </div>
                      <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
                        <div className="text-[10px] font-bold uppercase text-slate-400">
                          Prompts Completed
                        </div>
                        <div className="text-2xl font-extrabold text-sky-400 mt-0.5">
                          {attempted}
                        </div>
                      </div>
                    </div>

                    {/* Prompt-by-Prompt Session Review List */}
                    <div className="space-y-2">
                      <div className="text-xs font-mono font-bold uppercase text-slate-300">
                        Prompt-by-Prompt Session Review ({sessionAttempts.length} Items):
                      </div>
                      <div
                        data-testid="session-review-list"
                        className="max-h-80 overflow-y-auto studio-scroll space-y-2 pr-1"
                      >
                        {sessionAttempts.map(rec => (
                          <div
                            key={rec.questionIndex}
                            className={`p-3 rounded-xl border text-xs font-mono space-y-1 ${
                              rec.isCorrect
                                ? 'bg-emerald-950/20 border-emerald-500/40'
                                : 'bg-rose-950/25 border-rose-500/50'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-bold text-white">
                                #{rec.questionIndex} • {rec.module}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10.5px] font-extrabold ${
                                  rec.isCorrect
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-rose-600 text-white'
                                }`}
                              >
                                {rec.isCorrect ? (
                                  <>
                                    <Check className="w-3 h-3" />
                                    <span>CORRECT</span>
                                  </>
                                ) : (
                                  <>
                                    <X className="w-3 h-3" />
                                    <span>MISSED</span>
                                  </>
                                )}
                              </span>
                            </div>
                            <div className="text-slate-300">{rec.prompt}</div>
                            <div className="flex flex-wrap items-center gap-4 pt-1 text-[11px]">
                              <span className="text-slate-400">
                                Your Answer:{' '}
                                <strong className={rec.isCorrect ? 'text-emerald-300' : 'text-rose-300'}>
                                  {rec.userChoice}
                                </strong>
                              </span>
                              {!rec.isCorrect && (
                                <span className="text-slate-400">
                                  Target Answer:{' '}
                                  <strong className="text-emerald-300">{rec.correctAnswer}</strong>
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-400 pt-0.5">
                              {rec.explanation}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : !sessionActive ? (
                  /* ========================================================= */
                  /* STATE 2: CURRICULUM CONFIGURATION & MODULE SELECTION      */
                  /* ========================================================= */
                  <div className="space-y-4">
                    {mode === 'ear_academy' && (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div>
                            <span className="font-bold uppercase tracking-wider text-emerald-400 font-mono">
                              Path A — Functional Ear Training Worlds (With Intelligent Fretboard &amp; Pedal Bay Display):
                            </span>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              Tonic reference notes and chord grips are displayed on the Fretboard above (with note names hidden until you answer, then revealing the exact scale degree, interval, or chord voicing).
                            </p>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-2.5">
                          {[
                            {
                              w: 1,
                              tag: 'World 1 • Scale Degrees',
                              title: 'Tonic-Anchored Degrees (1–7)',
                              desc: 'Hear the I–IV–V–I cadence, then identify single notes on the Full 12-Degree Scale Board',
                              color: 'border-emerald-500'
                            },
                            {
                              w: 2,
                              tag: 'World 2 • NNS Harmony',
                              title: 'Functional NNS Progressions',
                              desc: 'Distinguish IV vs V vs vi, borrowed minor plagal (4-), and ii–V–I harmonic movements',
                              color: 'border-sky-500'
                            },
                            {
                              w: 3,
                              tag: 'World 3 • Lead Over Chords',
                              title: 'Melodic Tone Over Harmony',
                              desc: 'Separate and identify the prominent upper melody degree sounding simultaneously over chords',
                              color: 'border-amber-500'
                            },
                            {
                              w: 4,
                              tag: 'World 4 • Pocket Inversions',
                              title: 'Triad Inversions (Root/1st/2nd)',
                              desc: 'Identify Root Position, 1st Inversion, and 2nd Inversion Major & Minor pocket grips',
                              color: 'border-purple-500'
                            },
                            {
                              w: 5,
                              tag: 'World 5 • Conservatory Mix',
                              title: 'Complete Functional Mastery',
                              desc: 'Combined rotation of Scale Degrees, NNS Harmony, Lead Over Chords, Inversions & 12 Intervals',
                              color: 'border-rose-500'
                            }
                          ].map(item => (
                            <button
                              key={item.w}
                              type="button"
                              data-testid={`ear-world-btn-${item.w}`}
                              onClick={() => setEarWorld(item.w)}
                              className={`p-3 rounded-xl border-2 text-left transition-all cursor-pointer ${
                                earWorld === item.w
                                  ? `${item.color} bg-emerald-950/30 shadow-md`
                                  : 'border-slate-800 bg-slate-950 hover:border-slate-700'
                              }`}
                            >
                              <div className="text-[10px] font-extrabold uppercase text-emerald-400 font-mono">
                                {item.tag}
                              </div>
                              <div className="text-sm font-bold text-white mt-0.5">{item.title}</div>
                              <p className="text-[11px] text-slate-400 mt-1">{item.desc}</p>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {mode === 'levels' && (
                      <div className="space-y-4">
                        <div>
                          <span className="text-xs font-bold uppercase tracking-wider text-sky-400 font-mono">
                            Path B — Pedal Steel Applied Studies (Interactive Fretboard &amp; Animated Pedal Bay):
                          </span>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            Every question drives and reads from the main <strong>Fretboard Diagram</strong> and animated <strong>Pedal &amp; Knee Lever Bay</strong> above (with note names and pedal functions masked until answered). Choose a Progressive Tier or focus a specific category below:
                          </p>
                        </div>

                        {/* Progressive Tiers (Tiers 1–4) */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
                          {[
                            {
                              lvl: 1,
                              tag: 'Applied Tier 1 • Neck Geography',
                              title: 'Fretboard Radar & String Targets',
                              desc: 'Fretboard Note Radar (? PITCH -> Chromatic Board) & String Target Finder (click target note directly on Fretboard)',
                              color: 'border-sky-500'
                            },
                            {
                              lvl: 2,
                              tag: 'Applied Tier 2 • Copedent Mechanics',
                              title: 'Animated Pedal & Split Mechanics',
                              desc: 'Click the correct animated pedal or knee lever toggle directly in the Pedal & Knee Lever Bay',
                              color: 'border-emerald-500'
                            },
                            {
                              lvl: 3,
                              tag: 'Applied Tier 3 • Grips & Engraving',
                              title: 'Grip Voicing Anatomy & Staff-to-Tab',
                              desc: 'Identify ? ROLE in displayed Fretboard grips & sight-read engraved staff notes by clicking the Fretboard + Pedal Bay',
                              color: 'border-amber-500'
                            },
                            {
                              lvl: 4,
                              tag: 'Applied Tier 4 • Stationary-Bar Pivots',
                              title: 'Same-Fret Voice-Leading Pivots',
                              desc: 'Toggle the exact pedal/knee lever combination in the Pedal Bay to pivot chords without moving the bar',
                              color: 'border-purple-500'
                            }
                          ].map(item => (
                            <button
                              key={item.lvl}
                              type="button"
                              data-testid={`applied-tier-btn-${item.lvl}`}
                              onClick={() => {
                                setAppliedCategoryFilter('tier');
                                setLevel(item.lvl);
                              }}
                              className={`p-3 rounded-xl border-2 text-left transition-all cursor-pointer ${
                                appliedCategoryFilter === 'tier' && level === item.lvl
                                  ? `${item.color} bg-sky-950/30 shadow-md`
                                  : 'border-slate-800 bg-slate-950 hover:border-slate-700'
                              }`}
                            >
                              <div className="text-[10px] font-extrabold uppercase text-sky-400 font-mono">
                                {item.tag}
                              </div>
                              <div className="text-sm font-bold text-white mt-0.5">{item.title}</div>
                              <p className="text-[11px] text-slate-400 mt-1">{item.desc}</p>
                            </button>
                          ))}
                        </div>

                        {/* Direct 6-Category Applied Studies Selector */}
                        <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] font-mono font-bold uppercase text-amber-300">
                              Or Focus a Single Applied Studies Category Directly (6 Interactive Categories):
                            </span>
                            <button
                              type="button"
                              data-testid="applied-category-all_applied"
                              onClick={() => setAppliedCategoryFilter('all_applied')}
                              className={`px-2.5 py-1 rounded text-[11px] font-mono font-extrabold cursor-pointer transition-colors ${
                                appliedCategoryFilter === 'all_applied'
                                  ? 'bg-amber-500 text-slate-950 shadow'
                                  : 'bg-slate-900 text-amber-300 border border-slate-700 hover:border-amber-500/50'
                              }`}
                            >
                              All 6 Applied Categories Mix
                            </button>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                            {TRAINER_MODULES_META.filter(
                              m => m.curriculumGroup === 'pedal_steel_applied'
                            ).map(modItem => {
                              const active = appliedCategoryFilter === modItem.id;
                              return (
                                <button
                                  key={modItem.id}
                                  type="button"
                                  data-testid={`applied-category-${modItem.id}`}
                                  onClick={() => setAppliedCategoryFilter(modItem.id)}
                                  className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer ${
                                    active
                                      ? 'bg-sky-950/50 border-sky-400 text-white shadow'
                                      : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-700'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="text-xs font-bold text-white truncate">
                                      {modItem.label}
                                    </span>
                                    <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-sky-300 font-bold shrink-0">
                                      {modItem.badge}
                                    </span>
                                  </div>
                                  <div className="text-[10.5px] text-slate-400 mt-1 line-clamp-2">
                                    {modItem.desc}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}

                    {mode === 'custom' && (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-bold uppercase text-slate-300 font-mono">
                            Custom Curriculum Selector ({selectedMods.length} of {TRAINER_MODULES_META.length} active):
                          </span>
                          <div className="flex flex-wrap gap-2 font-mono">
                            <button
                              type="button"
                              onClick={() => setSelectedMods(ALL_MODULE_IDS)}
                              className="px-2 py-0.5 rounded bg-slate-800 text-sky-400 hover:text-white font-semibold cursor-pointer"
                            >
                              Select All ({TRAINER_MODULES_META.length})
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedMods(
                                  TRAINER_MODULES_META.filter(
                                    m => m.curriculumGroup === 'functional_ear'
                                  ).map(m => m.id)
                                )
                              }
                              className="px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 hover:text-white font-semibold cursor-pointer"
                            >
                              Functional Ear Only (8)
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedMods(
                                  TRAINER_MODULES_META.filter(
                                    m => m.curriculumGroup === 'pedal_steel_applied'
                                  ).map(m => m.id)
                                )
                              }
                              className="px-2 py-0.5 rounded bg-sky-950/60 border border-sky-500/40 text-sky-300 hover:text-white font-semibold cursor-pointer"
                            >
                              Pedal Steel Applied Studies Only (6)
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelectedMods([])}
                              className="px-2 py-0.5 rounded bg-slate-900 text-slate-400 hover:text-white cursor-pointer"
                            >
                              Clear
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
                          {TRAINER_MODULES_META.map(modItem => {
                            const checked = selectedMods.includes(modItem.id);
                            return (
                              <label
                                key={modItem.id}
                                className={`flex items-start gap-2 p-2.5 rounded-lg border transition-colors cursor-pointer ${
                                  checked
                                    ? 'bg-slate-900/90 border-sky-500/50'
                                    : 'bg-slate-950 border-slate-800 opacity-75'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={e => {
                                    if (e.target.checked)
                                      setSelectedMods([...selectedMods, modItem.id]);
                                    else
                                      setSelectedMods(selectedMods.filter(m => m !== modItem.id));
                                  }}
                                  className="mt-0.5 rounded text-sky-500"
                                />
                                <span className="min-w-0">
                                  <div className="flex items-center justify-between gap-1">
                                    <strong className="text-white truncate">{modItem.label}</strong>
                                  </div>
                                  <div className="text-[10px] font-mono text-sky-400 mt-0.5">
                                    {modItem.badge} • {modItem.sourceMode}
                                  </div>
                                  <div className="text-[11px] text-slate-400 mt-0.5">
                                    {modItem.desc}
                                  </div>
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {mode === 'timetrial' && (
                      <div className="p-3.5 rounded-xl bg-amber-950/20 border border-amber-500/40 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="text-xs font-extrabold uppercase text-amber-400">
                              ⏱️ Time Trial (Blitz) Duration
                            </span>
                            <p className="text-[11px] text-slate-300">
                              Answer as many deduplicated prompts as possible across Functional Ear Training &amp; Pedal Steel Applied Studies before the clock expires.
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {[60, 120, 180, 300].map(s => (
                              <button
                                key={s}
                                type="button"
                                onClick={() => setBlitzSec(s)}
                                className={`px-2.5 py-1 rounded text-xs font-extrabold cursor-pointer ${
                                  blitzSec === s
                                    ? 'bg-amber-500 text-slate-950'
                                    : 'bg-slate-800 text-slate-300'
                                }`}
                              >
                                {s / 60} Min
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800 text-xs">
                      <div className="flex items-center gap-3 flex-wrap">
                        <div className="flex items-center gap-1.5">
                          <label className="text-slate-400 font-semibold">Fret Range:</label>
                          <select
                            value={fretRange}
                            onChange={e => setFretRange(parseInt(e.target.value, 10))}
                            className="p-1.5 rounded bg-slate-800 border border-slate-700 text-white font-mono"
                          >
                            <option value="12">Frets 0–12</option>
                            <option value="24">Frets 0–24</option>
                          </select>
                        </div>
                        {mode !== 'timetrial' && (
                          <div className="flex items-center gap-1.5">
                            <label className="text-slate-400 font-semibold">Questions:</label>
                            <input
                              type="number"
                              min="5"
                              max="50"
                              value={questionCount}
                              onChange={e =>
                                setQuestionCount(
                                  Math.max(5, Math.min(50, parseInt(e.target.value, 10) || 10))
                                )
                              }
                              className="w-16 p-1.5 rounded bg-slate-800 border border-slate-700 text-center font-mono text-white"
                            />
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        data-testid="launch-training-session-btn"
                        onClick={() => handleStartSession()}
                        className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-extrabold text-white shadow-lg cursor-pointer"
                      >
                        ▶ Launch Training Session
                      </button>
                    </div>
                  </div>
                ) : (
                  /* ========================================================= */
                  /* STATE 3: ACTIVE QUESTION ARENA (STATIC ANSWER BOARDS)     */
                  /* ========================================================= */
                  <div className="space-y-4">
                    {currentQ ? (
                      <div
                        data-testid="active-quiz-card"
                        className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              data-testid="quiz-module-badge"
                              className="px-2.5 py-0.5 rounded bg-sky-950 border border-sky-700 text-sky-300 font-bold"
                            >
                              {currentQ.module}
                            </span>
                            {mode === 'timetrial' ? (
                              <span className="px-2.5 py-0.5 rounded bg-amber-500 text-slate-950 font-mono font-extrabold">
                                ⏱️ {Math.floor(blitzRemainingSec / 60)}:
                                {String(blitzRemainingSec % 60).padStart(2, '0')}
                              </span>
                            ) : (
                              <span className="font-mono text-slate-400">
                                Question {currentIdx + 1} of {questions.length}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-3 font-mono font-bold">
                            <span className="text-emerald-400">Score: {score}</span>
                            <span className="text-amber-400">🔥 Streak: {streak}</span>
                            <button
                              type="button"
                              data-testid="end-session-btn"
                              onClick={() => handleFinishSession()}
                              className="px-2.5 py-0.5 rounded bg-slate-800 hover:bg-red-900/60 text-slate-300 text-[11px] cursor-pointer"
                            >
                              Finish &amp; Summary
                            </button>
                          </div>
                        </div>

                        {/* Fixed Min-Height Question Prompt Container (Zero Layout Shift) */}
                        <div className="min-h-[64px] flex flex-wrap items-center justify-between gap-3">
                          <div className="space-y-1 flex-1 min-w-[260px]">
                            <div
                              data-testid="quiz-question-prompt"
                              className="text-sm sm:text-base font-bold text-white"
                            >
                              {currentQ.prompt}
                            </div>
                            {currentQ.subPrompt && (
                              <div
                                data-testid="quiz-question-subprompt"
                                className="text-xs text-slate-400 font-mono"
                              >
                                {currentQ.subPrompt}
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0 flex-wrap">
                            {currentQ.tonicMidi && (
                              <>
                                <button
                                  type="button"
                                  data-testid="replay-cadence-btn"
                                  onClick={() => playCadentialAnchorOnly(currentQ.tonicMidi!)}
                                  className="px-3 py-1.5 rounded-lg bg-sky-600/30 hover:bg-sky-600/50 border border-sky-400/50 text-xs font-bold text-sky-200 font-mono cursor-pointer"
                                  title="Replay the key-establishing I–IV–V–I cadential anchor"
                                >
                                  🎹 Replay Cadence (I–IV–V–I)
                                </button>
                                <button
                                  type="button"
                                  data-testid="play-tonic-reference-btn"
                                  onClick={() => {
                                    soundEngine.init();
                                    soundEngine.playNote(new Note(currentQ.tonicMidi!), {
                                      duration: 0.85
                                    });
                                  }}
                                  className="px-3 py-1.5 rounded-lg bg-amber-600/30 hover:bg-amber-600/50 border border-amber-500/50 text-xs font-bold text-amber-200 font-mono cursor-pointer"
                                >
                                  🔔 Play {currentQ.tonicLabel || 'Tonic'}
                                </button>
                              </>
                            )}
                            {(currentQ.type === 'ear' ||
                              currentQ.strumNotesData ||
                              currentQ.earSequenceNotes ||
                              currentQ.earProgressionChords ||
                              currentQ.previewNote) && (
                              <button
                                type="button"
                                data-testid="replay-question-audio-btn"
                                onClick={() => playQuestionAudio(currentQ)}
                                className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white shadow cursor-pointer"
                              >
                                🔊 Replay Audio
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Standard Staff Sight-Reading or Melodic Reveal */}
                        {currentQ.staffSteps &&
                          (currentQ.type === 'staff-sightread' || answeredCurrent) && (
                            <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1.5">
                              <div className="text-[11px] font-mono font-bold text-sky-400">
                                {currentQ.type === 'staff-sightread'
                                  ? '🎼 Sight-Read Engraved Pitch on Standard Staff (Click Note on Fretboard & Pedal Bay Above):'
                                  : '🎼 Engraved Melodic Phrase Reveal:'}
                              </div>
                              <StandardStaffEngraver
                                beats={
                                  convertTabStepsToEngravedBeats(
                                    currentQ.staffSteps,
                                    psg.notes.length
                                  ).beats
                                }
                                psg={psg}
                                clefMode={currentQ.staffClef || 'grand'}
                                timeSig="4/4"
                                activeBeatIdx={0}
                                compact={true}
                              />
                            </div>
                          )}

                        {/* Static Full-Palette Contextual Answer Board (Rendered BEFORE Feedback Slot so Coordinates Never Shift) */}
                        {renderFullPaletteAnswerBoard(currentQ)}

                        {/* Reserved Fixed-Height Feedback & Navigation Slot (Eliminates Layout Shift Between Questions) */}
                        <div className="min-h-[76px] flex items-center sticky bottom-0 z-10 bg-slate-950/95 backdrop-blur-xs pt-1">
                          {answeredCurrent && lastFeedback ? (
                            <div
                              data-testid="quiz-feedback-banner"
                              className={`w-full p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${
                                lastFeedback.isCorrect
                                  ? 'bg-emerald-950/40 border-emerald-500 text-emerald-200'
                                  : 'bg-red-950/40 border-red-500 text-red-200'
                              }`}
                            >
                              <div className="text-xs flex-1 min-w-[200px] max-h-36 overflow-y-auto studio-scroll pr-1">
                                <div className="font-extrabold text-sm inline-flex items-center gap-1.5">
                                  {lastFeedback.isCorrect ? (
                                    <>
                                      <Check className="w-4 h-4 text-emerald-400" />
                                      <span>Correct!</span>
                                    </>
                                  ) : (
                                    <>
                                      <X className="w-4 h-4 text-rose-400" />
                                      <span>Incorrect (You selected: {lastFeedback.userChoice})</span>
                                    </>
                                  )}
                                </div>
                                <div className="mt-0.5 text-slate-200">
                                  {lastFeedback.explanation}
                                </div>
                              </div>
                              <div className="flex items-center gap-2 w-full sm:w-auto justify-end shrink-0">
                                {(currentQ.type === 'ear' ||
                                  currentQ.strumNotesData ||
                                  currentQ.earSequenceNotes ||
                                  currentQ.earProgressionChords ||
                                  currentQ.previewNote) && (
                                  <button
                                    type="button"
                                    onClick={() => playQuestionAudio(currentQ)}
                                    className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-sky-200 cursor-pointer"
                                  >
                                    🔊 Replay Audio
                                  </button>
                                )}
                                <button
                                  type="button"
                                  data-testid="next-question-btn"
                                  onClick={() => {
                                    soundEngine.init();
                                    soundEngine.stopAllVoices();
                                    setAnsweredCurrent(false);
                                    setLastFeedback(null);
                                    if (currentIdx + 1 >= questions.length) {
                                      handleFinishSession();
                                    } else {
                                      setCurrentIdx(ci => ci + 1);
                                    }
                                  }}
                                  className="flex-1 sm:flex-initial px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-extrabold text-white shadow cursor-pointer"
                                >
                                  {currentIdx + 1 >= questions.length
                                    ? 'View Session Summary ➔'
                                    : 'Next Question ➔'}
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/50 border border-slate-800/80 text-xs font-mono text-slate-400 flex flex-wrap items-center justify-between gap-2">
                              <span className="text-[11px]">
                                Use the Fretboard &amp; Pedal Bay above or select from the answer board.
                              </span>
                              <div className="flex items-center gap-2 ml-auto">
                                {(currentQ.type === 'ear' ||
                                  currentQ.strumNotesData ||
                                  currentQ.earSequenceNotes ||
                                  currentQ.earProgressionChords ||
                                  currentQ.previewNote) && (
                                  <button
                                    type="button"
                                    onClick={() => playQuestionAudio(currentQ)}
                                    className="md:hidden px-2.5 py-1 rounded-md bg-emerald-600 text-white font-bold text-[11px] cursor-pointer"
                                  >
                                    🔊 Replay Audio
                                  </button>
                                )}
                                <span className="text-[11px]">
                                  Queue: {questions.length - currentIdx - 1} left
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    ) : null}
                  </div>
                )}
              </div>
            </ModularSection>
          );
        }

        // =====================================================================
        // MODULE 2: CURRICULUM MASTERY MATRIX (DEMARCATED BY TRACK)
        // =====================================================================
        if (sectionId === 'curriculum_matrix') {
          const functionalEarMods = TRAINER_MODULES_META.filter(
            m => m.curriculumGroup === 'functional_ear'
          );
          const appliedSteelMods = TRAINER_MODULES_META.filter(
            m => m.curriculumGroup === 'pedal_steel_applied'
          );

          return (
            <ModularSection
              key={sectionId}
              id={sectionId}
              title="Curriculum Mastery Matrix — Functional Ear vs. Pedal Steel Applied Studies"
              badge="8 Functional Ear Modules • 6 Interactive Pedal Steel Applied Studies"
              isCollapsed={Boolean(layout.collapsed[sectionId])}
              onToggleCollapse={() => layout.toggleCollapse(sectionId)}
              onMoveUp={() => layout.moveSection(sectionId, 'up')}
              onMoveDown={() => layout.moveSection(sectionId, 'down')}
              isFirst={idx === 0}
              isLast={idx === layout.order.length - 1}
              onDragStart={layout.handleDragStart}
              onDragOver={layout.handleDragOver}
              onDrop={layout.handleDrop}
            >
              <div className="p-5 space-y-6">
                {/* Section A: General Functional Ear Training */}
                <div className="space-y-2.5">
                  <div className="pb-2 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-400 font-mono">
                        Track I — Functional Ear Training Curriculum (8 Modules)
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        Tonic-anchored scale degree recognition, Nashville Number System harmonic progressions, simultaneous melody-over-chord separation, triad inversions, and interval perception.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    {functionalEarMods.map(m => {
                      const st = moduleStats[m.id] || { correct: 0, total: 0 };
                      const pct = st.total > 0 ? Math.round((st.correct / st.total) * 100) : 0;
                      return (
                        <div
                          key={m.id}
                          className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex flex-col justify-between gap-2"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-[10px] font-mono font-bold uppercase text-emerald-400">
                                {m.badge}
                              </span>
                              <span className="text-[10px] font-mono text-emerald-300 font-bold">
                                {st.total > 0 ? `${pct}% (${st.correct}/${st.total})` : 'Untested'}
                              </span>
                            </div>
                            <div className="text-xs font-bold text-white mt-0.5">{m.label}</div>
                            <p className="text-[10px] text-slate-400 mt-1">{m.desc}</p>
                          </div>
                          <button
                            type="button"
                            data-testid={`practice-module-${m.id}`}
                            onClick={() => {
                              setMode('custom');
                              setSelectedMods([m.id]);
                              setSessionActive(false);
                              setSessionSummaryOpen(false);
                            }}
                            className="w-full py-1.5 rounded bg-slate-900 hover:bg-emerald-600 border border-slate-700 text-[10px] font-mono font-bold text-emerald-300 hover:text-white transition-colors cursor-pointer"
                          >
                            Focus This Ear Module
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Section B: Pedal Steel Applied Studies (6 Interactive Fretboard & Pedal Bay Categories) */}
                <div className="space-y-2.5">
                  <div className="pb-2 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-sky-400 font-mono">
                        Track II — Pedal Steel Applied Studies (6 Interactive Fretboard &amp; Pedal Bay Modules)
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        Fretboard Note Radar, String Target Finder, Copedent Changer &amp; Split Mechanics, Grip Voicing Anatomy, Same-Fret Voice-Leading Pivots, and Standard Staff to Pedal Steel Tab.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {appliedSteelMods.map(m => {
                      const st = moduleStats[m.id] || { correct: 0, total: 0 };
                      const pct = st.total > 0 ? Math.round((st.correct / st.total) * 100) : 0;

                      return (
                        <div
                          key={m.id}
                          className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex flex-col justify-between gap-2"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-[10px] font-mono font-bold uppercase text-sky-400">
                                {m.badge}
                              </span>
                              <span className="text-[10px] font-mono text-sky-300 font-bold">
                                {st.total > 0 ? `${pct}% (${st.correct}/${st.total})` : 'Untested'}
                              </span>
                            </div>
                            <div className="text-xs font-bold text-white mt-0.5">
                              {m.label}
                            </div>
                            <p className="text-[10px] text-slate-400 mt-1">{m.desc}</p>
                          </div>
                          <button
                            type="button"
                            data-testid={`practice-applied-${m.id}`}
                            onClick={() => {
                              setAppliedCategoryFilter(m.id);
                              setMode('levels');
                              setSessionActive(false);
                              setSessionSummaryOpen(false);
                            }}
                            className="w-full py-1.5 rounded bg-slate-900 hover:bg-sky-600 border border-slate-700 text-[10px] font-mono font-bold text-sky-300 hover:text-white transition-colors cursor-pointer"
                          >
                            Focus This Applied Category
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </ModularSection>
          );
        }

        // =====================================================================
        // MODULE 3: SESSION HISTORY & PERSONAL BEST SCOREBOARD
        // =====================================================================
        return (
          <ModularSection
            key={sectionId}
            id={sectionId}
            title="Session History & Personal Best Scoreboard"
            badge={`${scoreboard.length} Recorded Runs • Best QPM: ${bestQpm.toFixed(1)}`}
            isCollapsed={Boolean(layout.collapsed[sectionId])}
            onToggleCollapse={() => layout.toggleCollapse(sectionId)}
            onMoveUp={() => layout.moveSection(sectionId, 'up')}
            onMoveDown={() => layout.moveSection(sectionId, 'down')}
            isFirst={idx === 0}
            isLast={idx === layout.order.length - 1}
            onDragStart={layout.handleDragStart}
            onDragOver={layout.handleDragOver}
            onDrop={layout.handleDrop}
          >
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Best Score</div>
                  <div className="text-base font-extrabold text-amber-400 font-mono">
                    {bestScore}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Best QPM</div>
                  <div className="text-base font-extrabold text-sky-400 font-mono">
                    {bestQpm.toFixed(1)}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Best Streak</div>
                  <div className="text-base font-extrabold text-emerald-400 font-mono">
                    {bestHistoricalStreak}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-400 font-mono">
                  Recent Session Runs
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setScoreboard([]);
                    try {
                      localStorage.removeItem('psg_quiz_scoreboard_v1');
                    } catch (e) {}
                  }}
                  className="text-[11px] text-slate-400 hover:text-red-400 cursor-pointer font-mono"
                >
                  Clear History
                </button>
              </div>

              <div className="max-h-72 overflow-y-auto studio-scroll space-y-1.5 text-xs">
                {scoreboard.length === 0 ? (
                  <p className="text-slate-500 text-center py-6">
                    No sessions recorded yet. Complete a training round to log your accuracy and QPM!
                  </p>
                ) : (
                  scoreboard.map((entry, sIdx) => (
                    <div
                      key={sIdx}
                      className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between"
                    >
                      <div>
                        <span className="font-extrabold text-amber-400 mr-1.5">#{sIdx + 1}</span>
                        <strong className="text-white">{entry.neck.toUpperCase()}</strong>
                        <span className="text-[11px] text-slate-400 ml-1.5">
                          ({entry.modeLabel})
                        </span>
                      </div>
                      <div className="text-right font-mono text-[11px]">
                        <span className="font-extrabold text-emerald-400">{entry.score} pts</span> •{' '}
                        <span className="text-sky-400">{entry.qpm.toFixed(1)} QPM</span> •{' '}
                        <span className="text-slate-400">{entry.accuracy}%</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </ModularSection>
        );
      })}
    </div>
  );
};
