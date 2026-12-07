import {
  GripCandidate,
  NeckType,
  NoteCellData,
  QuizFretboardCellBadge,
  QuizFretboardConfig,
  QuizPedalBayPrompt,
  QuizQuestion,
  TabStep
} from '../types/pedalSteel';
import {
  Chord,
  Note,
  findChordPositions,
  PedalSteelGuitar,
  CHROMATIC_FLAT,
  CHROMATIC_SMART,
  FUNCTION_NAMES,
  isSmartFlatKey,
  normalizeCanonicalRoot,
  spellPitchClassForKey,
  spellMidiForKey
} from './musicTheory';
import {
  TrainerGripDifficultyLevel,
  TrainerIntervalDifficultyLevel,
  TrainerChordQualityId,
  computeCopedentFingerprint,
  generateGripChordIdCandidates,
  generateNameThatIntervalCandidates,
  generateViableSameFretPivotCandidates,
  getQualitiesForDifficulty,
  INTERVAL_TYPE_WHEEL_ITEMS,
  resolveAcceptedIntervalIdentities,
  resolveAcceptedIntervalIdentitiesForRoleCode,
  resolveAcceptedGripIdentities,
  formatTrainerChordSymbol,
  cssRoleFromSemitones,
  generateChordInputCandidates,
  findAllFretboardPositionsForMidi,
  pickNonRepeatingQuestion,
  QuestionHistoryState
} from './trainerGripEngine';
import {
  generateSightReadingEtudeSteps,
  BOOK_CLOSED_NNS_CHUNKS as NNS_CHUNKS_V2
} from './trainerEngineV2';
import { buildVoiceLedProgressionVoicings, romanToNnsToken } from './earTrainingCurriculumEngine';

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

export const TRAINER_MODULES_META: {
  id: string;
  curriculumGroup: 'functional_ear' | 'pedal_steel_applied';
  category: 'ear' | 'copedent' | 'harmony' | 'notation' | 'fretboard';
  label: string;
  shortLabel: string;
  badge: string;
  sourceMode: string;
  desc: string;
}[] = [
  // Track A: Pedal Steel Applied Studies (Tiers 1–5)
  {
    id: 'note-radar',
    curriculumGroup: 'pedal_steel_applied',
    category: 'fretboard',
    label: 'Fretboard Note Radar',
    shortLabel: 'Note Radar',
    badge: 'Applied Steel • Tier 1',
    sourceMode: 'Interactive Fretboard & Chromatic Board',
    desc: 'Inspect the Blind Fretboard Cabinet in its indicated pedal/lever state and identify the highlighted "?" note on the 12-Pitch Chromatic Board'
  },
  {
    id: 'string-target',
    curriculumGroup: 'pedal_steel_applied',
    category: 'fretboard',
    label: 'String Target Finder',
    shortLabel: 'String Target',
    badge: 'Applied Steel • Tier 1',
    sourceMode: 'Interactive Fretboard Click',
    desc: 'Click the requested concert pitch directly along the highlighted string row on the Slim Neck Fretboard Cabinet above'
  },
  {
    id: 'copedent-mech',
    curriculumGroup: 'pedal_steel_applied',
    category: 'copedent',
    label: 'Copedent Changer & Split Mechanics',
    shortLabel: 'Copedent Pulls',
    badge: 'Applied Steel • Tier 2',
    sourceMode: 'Animated Pedal & Knee Lever Bay',
    desc: 'Click the animated pedal or knee lever toggle directly in the Pedal Bay (pull functions masked) that performs the requested string raise or lower'
  },
  {
    id: 'name-that-interval',
    curriculumGroup: 'pedal_steel_applied',
    category: 'harmony',
    label: 'Name That Interval (2-Node & Band Context)',
    shortLabel: 'Name That Interval',
    badge: 'Applied Steel • Tier 2',
    sourceMode: '2-Node Fretboard + Interval & Quality Wheels',
    desc: 'Inspect two highlighted nodes on two different strings (or against a band chord [X]) and identify the Interval Type & Quality via the Dual Interval Wheels'
  },
  {
    id: 'grip-anatomy',
    curriculumGroup: 'pedal_steel_applied',
    category: 'harmony',
    label: 'Grip Voicing Anatomy',
    shortLabel: 'Grip Anatomy',
    badge: 'Applied Steel • Tier 3',
    sourceMode: 'Interactive Fretboard & Pedal Bay',
    desc: 'Inspect the multi-string grip displayed on the Fretboard Cabinet with its pedals engaged and identify the harmonic interval role of the "?" voice'
  },
  {
    id: 'grip-chord-id',
    curriculumGroup: 'pedal_steel_applied',
    category: 'harmony',
    label: 'Grip Chord ID (Name That Grip)',
    shortLabel: 'Grip Chord ID',
    badge: 'Applied Steel • Tier 3',
    sourceMode: 'Fretboard Grip + Root & Quality Wheels',
    desc: 'Inspect the 3- or 4-string playable right-hand grip on the Blind Fretboard Cabinet and name its Root + Chord Quality via the Circle-of-Fifths Root Wheel, Quality Wheel, or text box'
  },
  {
    id: 'chord-input',
    curriculumGroup: 'pedal_steel_applied',
    category: 'harmony',
    label: 'Chord Input (Construct Chord on Neck)',
    shortLabel: 'Chord Input',
    badge: 'Applied Steel • Tier 3',
    sourceMode: 'Interactive Neck + Pedal Bay Construction',
    desc: 'Construct the requested chord directly on the Slim Neck Fretboard Cabinet by selecting strings/frets (or clicking a Fret Header bar) and engaging any needed Pedals or Knee Levers'
  },
  {
    id: 'staff-sightread',
    curriculumGroup: 'pedal_steel_applied',
    category: 'notation',
    label: 'Standard Staff to Pedal Steel Tab',
    shortLabel: 'Staff-to-Tab',
    badge: 'Applied Steel • Tier 3',
    sourceMode: 'Staff Engraver + Fretboard & Pedal Bay',
    desc: 'Sight-read the engraved staff note and play it directly using the Fretboard Cabinet and/or animated Pedal & Knee Lever toggles'
  },
  {
    id: 'pedal-pivot',
    curriculumGroup: 'pedal_steel_applied',
    category: 'harmony',
    label: 'Same-Fret Voice-Leading Pivot',
    shortLabel: 'Same-Fret Pivots',
    badge: 'Applied Steel • Tier 4',
    sourceMode: 'Animated Pedal & Knee Lever Bay',
    desc: 'Keep the bar stationary at the anchor fret and engage the exact pedal/knee lever combination that pivots a playable 3- or 4-note grip into the target chord'
  },
  // Tier 5: Conservatory Mastery (Promoted from trainerEngineV2.ts)
  {
    id: 'fretboard-math',
    curriculumGroup: 'pedal_steel_applied',
    category: 'copedent',
    label: 'Fretboard Math & Bar Transformation Chains',
    shortLabel: 'Fretboard Math',
    badge: 'Applied Steel • Tier 5',
    sourceMode: 'Mechanical Chain & Half-Pedal Simulator',
    desc: 'Visualize multi-step fret slides combined with pedal/lever engagements or half-pedal stops without touching the neck'
  },
  {
    id: 'book-closed-nns',
    curriculumGroup: 'pedal_steel_applied',
    category: 'harmony',
    label: 'Book-Closed NNS Guide-Tone Pockets',
    shortLabel: 'Book-Closed NNS',
    badge: 'Applied Steel • Tier 5',
    sourceMode: 'NNS Audio Chunks + 3rd↔7th Voice-Leading',
    desc: 'Hear an unlabelled progression chunk in context and identify its Nashville Number sequence & stationary pocket move'
  },
  {
    id: 'etude-sightread',
    curriculumGroup: 'pedal_steel_applied',
    category: 'notation',
    label: 'Unseen 4-Bar Etude Sight-Reading (2-Take Cap)',
    shortLabel: '4-Bar Sight-Read',
    badge: 'Applied Steel • Tier 5',
    sourceMode: 'Procedural Etude Engraver · Coker 2-Take Rule',
    desc: 'Pre-scan an unseen 4-bar engraved phrase and execute or locate the final Bar 4 target landing cell on the neck'
  },
  {
    id: 'rhythmic-gears',
    curriculumGroup: 'pedal_steel_applied',
    category: 'fretboard',
    label: 'Bergonzi "Switching Gears" Subdivision Reflex',
    shortLabel: 'Rhythmic Gears',
    badge: 'Applied Steel • Tier 5',
    sourceMode: 'Quarter / 8th / Triplet / 16th / Quintuplet Pulse',
    desc: 'Distinguish rhythmic subdivision gears (quarters, eighths, triplets, sixteenths, quintuplets, 3-over-4) on live steel motifs'
  },

  // Track B: Legacy Functional Ear Modules (Retained for explicit programmatic test/replay compatibility)
  {
    id: 'ear-scale-degree',
    curriculumGroup: 'functional_ear',
    category: 'ear',
    label: 'Ear: Functional Scale Degree ID (Cadence-Primed)',
    shortLabel: 'Scale Degrees',
    badge: 'Functional Ear • World 1',
    sourceMode: 'Cadential Tonal Context Engine',
    desc: 'Hear an establishing I–IV–V–I cadence, then identify single target tones on the 12-Degree Scale Board'
  },
  {
    id: 'ear-nns-function',
    curriculumGroup: 'functional_ear',
    category: 'ear',
    label: 'Ear: Functional Harmony & NNS Progression Drills',
    shortLabel: 'NNS Progressions',
    badge: 'Functional Ear • World 2',
    sourceMode: 'NNS Functional Harmony Engine',
    desc: 'Distinguish IV vs V vs vi, borrowed iv minor plagal, and ii–V–I harmonic movements relative to tonic'
  },
  {
    id: 'ear-cadence',
    curriculumGroup: 'functional_ear',
    category: 'ear',
    label: 'Ear: Multi-Bar NNS Cadence & Turnaround ID',
    shortLabel: 'NNS Turnarounds',
    badge: 'Functional Ear • World 2',
    sourceMode: 'Progression Lab & Chart Writer',
    desc: 'Listen to a 4-chord voice-led pedal steel progression and identify its Nashville Number cadence'
  },
  {
    id: 'ear-melody-over-chord',
    curriculumGroup: 'functional_ear',
    category: 'ear',
    label: 'Ear: Simultaneous Melodic Tone Over Harmony',
    shortLabel: 'Lead Over Chord',
    badge: 'Functional Ear • World 3',
    sourceMode: 'Lead Voice Separation Engine',
    desc: 'Separate and identify the prominent upper lead scale degree sounding simultaneously over a chord voicing'
  },
  {
    id: 'ear-triad-inversion',
    curriculumGroup: 'functional_ear',
    category: 'ear',
    label: 'Ear: Triad Inversions & Pocket Grip Quality',
    shortLabel: 'Triad Inversions',
    badge: 'Functional Ear • World 4',
    sourceMode: 'Pocket Voicing Ear Lab',
    desc: 'Identify Root Position (1–3–5), 1st Inversion (3–5–1), and 2nd Inversion (5–1–3) triad grips in Major & Minor'
  },
  {
    id: 'ear-interval',
    curriculumGroup: 'functional_ear',
    category: 'ear',
    label: 'Ear: Melodic, Harmonic & Bend Intervals',
    shortLabel: '12 Intervals',
    badge: 'Functional Ear • World 5',
    sourceMode: 'Interval Recognition Audio Engine',
    desc: 'Identify ascending, descending, and harmonic intervals across the full 12-Interval Board'
  },
  {
    id: 'ear-dictation',
    curriculumGroup: 'functional_ear',
    category: 'ear',
    label: 'Ear: Extended Chord Quality Recognition',
    shortLabel: 'Chord Quality',
    badge: 'Functional Ear • World 5',
    sourceMode: 'Chords & Grip Lab',
    desc: 'Identify Major, Minor, Dom7, Maj7, m7, Maj6, m7b5, Dim7, and Augmented chord qualities by ear'
  },
  {
    id: 'ear-scale-melody',
    curriculumGroup: 'functional_ear',
    category: 'ear',
    label: 'Ear: Scale Modes & Melodic Dictation',
    shortLabel: 'Melodic Contours',
    badge: 'Functional Ear • World 5',
    sourceMode: 'Scales & Staff Engraver',
    desc: 'Recognize 4-note Nashville melodic scale-degree contours after hearing the cadential key center'
  }
];

export const ALL_MODULE_IDS = TRAINER_MODULES_META.map(m => m.id);
export const APPLIED_STUDIES_MODULE_IDS = TRAINER_MODULES_META.filter(
  m => m.curriculumGroup === 'pedal_steel_applied'
).map(m => m.id);
export const FUNCTIONAL_EAR_MODULE_IDS = TRAINER_MODULES_META.filter(
  m => m.curriculumGroup === 'functional_ear'
).map(m => m.id);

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
  { semitones: 0, degree: '1', displayDeg: '1', roman: 'I', shortSub: 'Tonic', label: 'Degree 1 — Tonic (Stable Home Resolution)', diatonic: true },
  { semitones: 1, degree: 'b2', displayDeg: '♭2', roman: '♭II', shortSub: 'Flat-2', label: 'Degree b2 — Flat-2 (Phrygian Upper Neighbor)', diatonic: false },
  { semitones: 2, degree: '2', displayDeg: '2', roman: 'ii', shortSub: 'Supertonic', label: 'Degree 2 — Supertonic (Whole Step Above Tonic)', diatonic: true },
  { semitones: 3, degree: 'b3', displayDeg: '♭3', roman: '♭III', shortSub: 'Minor 3rd', label: 'Degree b3 — Minor 3rd (Blues / Minor Inflection)', diatonic: false },
  { semitones: 4, degree: '3', displayDeg: '3', roman: 'III', shortSub: 'Major 3rd', label: 'Degree 3 — Major 3rd (Primary Major Quality Tone)', diatonic: true },
  { semitones: 5, degree: '4', displayDeg: '4', roman: 'IV', shortSub: 'Subdominant', label: 'Degree 4 — Subdominant (Plagal Suspension Tone)', diatonic: true },
  { semitones: 6, degree: '#4 / b5', displayDeg: '♯4/♭5', roman: '♯IV/♭V', shortSub: 'Tritone', label: 'Degree #4 / b5 — Tritone (Lydian / Blues Inflection)', diatonic: false },
  { semitones: 7, degree: '5', displayDeg: '5', roman: 'V', shortSub: 'Dominant', label: 'Degree 5 — Dominant (Fifth Pillar Tone)', diatonic: true },
  { semitones: 8, degree: 'b6', displayDeg: '♭6', roman: '♭VI', shortSub: 'Minor 6th', label: 'Degree b6 — Minor 6th (Borrowed Aeolian Pull)', diatonic: false },
  { semitones: 9, degree: '6', displayDeg: '6', roman: 'vi', shortSub: 'Submediant', label: 'Degree 6 — Submediant (Country 6th / Relative Minor)', diatonic: true },
  { semitones: 10, degree: 'b7', displayDeg: '♭7', roman: '♭VII', shortSub: 'Subtonic', label: 'Degree b7 — Subtonic (Dominant 7th / Mixolydian)', diatonic: false },
  { semitones: 11, degree: '7', displayDeg: '7', roman: 'vii°', shortSub: 'Leading Tone', label: 'Degree 7 — Leading Tone (Half-Step Pull to Tonic)', diatonic: true }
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
    id: 'iii_vi_ii_v',
    shortCode: '1 → 6- → 2- → 57',
    label: '1 → 6- → 2- → 57 (Classic Country Circle-of-Fifths Turnaround)',
    chords: [
      { rel: 0, intervals: [0, 4, 7, 12], deg: '1' },
      { rel: 9, intervals: [0, 3, 7, 12], deg: '6-' },
      { rel: 2, intervals: [0, 3, 7, 10], deg: '2-7' },
      { rel: 7, intervals: [0, 4, 7, 10], deg: '57' }
    ]
  },
  {
    id: 'secondary_dom_v_of_v',
    shortCode: '1 → 27 → 57 → 1',
    label: '1 → 27 → 57 → 1 (Secondary Dominant V7/V Ragtime/Swing Drive)',
    chords: [
      { rel: 0, intervals: [0, 4, 7, 12], deg: '1' },
      { rel: 2, intervals: [0, 4, 7, 10], deg: '27' },
      { rel: 7, intervals: [0, 4, 7, 10], deg: '57' },
      { rel: 0, intervals: [0, 4, 7, 12], deg: '1' }
    ]
  }
];

export const MELODY_OVER_CHORD_VOICINGS = [
  { id: 'maj_top_3', label: 'Major 3rd (Degree 3) in Top Lead Voice', chordIntervals: [0, 7, 12], melodyOffsetSemitones: 16 },
  { id: 'maj_top_5', label: 'Perfect 5th (Degree 5) in Top Lead Voice', chordIntervals: [0, 4, 12], melodyOffsetSemitones: 19 },
  { id: 'maj_top_1', label: 'Root / Tonic (Degree 1) in Top Lead Voice', chordIntervals: [0, 4, 7], melodyOffsetSemitones: 12 },
  { id: 'maj_top_6', label: 'Major 6th (Degree 6) Country Color Tone on Top', chordIntervals: [0, 4, 7], melodyOffsetSemitones: 21 },
  { id: 'maj_top_7', label: 'Major 7th (Degree 7) Lush Canopy Tone on Top', chordIntervals: [0, 4, 7], melodyOffsetSemitones: 23 },
  { id: 'dom_top_b7', label: 'Flat-7th (Degree b7) Dominant Blues Tone on Top', chordIntervals: [0, 4, 7], melodyOffsetSemitones: 22 },
  { id: 'maj_top_9', label: 'Major 9th / 2nd (Degree 2) Suspended/Add9 Lead on Top', chordIntervals: [0, 4, 7], melodyOffsetSemitones: 14 },
  { id: 'min_top_b3', label: 'Minor 3rd (Degree b3) Minor Lead Voice on Top', chordIntervals: [0, 7, 12], melodyOffsetSemitones: 15 }
];

export const TRIAD_INVERSION_CATALOG = [
  { id: 'maj_root', label: 'Major Triad — Root Position (1–3–5 • Root in Bass)', intervals: [0, 4, 7] },
  { id: 'maj_first', label: 'Major Triad — 1st Inversion (3–5–1 • 3rd in Bass)', intervals: [4, 7, 12] },
  { id: 'maj_second', label: 'Major Triad — 2nd Inversion (5–1–3 • 5th in Bass / Pedal A+B Shape)', intervals: [7, 12, 16] },
  { id: 'min_root', label: 'Minor Triad — Root Position (1–b3–5 • Root in Bass)', intervals: [0, 3, 7] },
  { id: 'min_first', label: 'Minor Triad — 1st Inversion (b3–5–1 • b3rd in Bass)', intervals: [3, 7, 12] },
  { id: 'min_second', label: 'Minor Triad — 2nd Inversion (5–1–b3 • 5th in Bass)', intervals: [7, 12, 15] }
];

export const NNS_16_BAR_STUDIO_PROGRESSION: {
  bar: number;
  section: string;
  nns: string;
  relSemitones: number;
  qual: string;
  pedalHint: string;
  roleDesc: string;
}[] = [
  { bar: 1, section: 'A1 • Opening', nns: '1', relSemitones: 0, qual: 'M', pedalHint: 'Open Base Fret', roleDesc: 'Tonic Home Anchor' },
  { bar: 2, section: 'A1 • Opening', nns: '4', relSemitones: 5, qual: 'M', pedalHint: 'A + B Pedals (Same Fret)', roleDesc: 'Subdominant Plagal Expansion' },
  { bar: 3, section: 'A1 • Opening', nns: '1', relSemitones: 0, qual: 'M', pedalHint: 'Release A + B → Open', roleDesc: 'Plagal Return to Tonic' },
  { bar: 4, section: 'A1 • Opening', nns: '57', relSemitones: 7, qual: 'dom7', pedalHint: 'B + LKR (or Slide +7)', roleDesc: 'Half-Cadence Dominant Tension' },
  { bar: 5, section: 'A2 • Answer', nns: '1', relSemitones: 0, qual: 'M', pedalHint: 'Open Base Fret', roleDesc: 'Re-establish Tonic Pillar' },
  { bar: 6, section: 'A2 • Answer', nns: '4', relSemitones: 5, qual: 'M', pedalHint: 'A + B Pedals', roleDesc: 'Subdominant Lift' },
  { bar: 7, section: 'A2 • Answer', nns: '4-', relSemitones: 5, qual: 'm', pedalHint: 'B + LKL (or Slide Minor)', roleDesc: 'Borrowed Minor Plagal Heartbreak' },
  { bar: 8, section: 'A2 • Answer', nns: '1', relSemitones: 0, qual: 'M', pedalHint: 'Open Base Fret', roleDesc: 'Chromatic 6 → b6 → 5 Voice-Led Home' },
  { bar: 9, section: 'B • Bridge', nns: '6-', relSemitones: 9, qual: 'm', pedalHint: 'A + LKL (or B + C)', roleDesc: 'Relative Minor Pivot' },
  { bar: 10, section: 'B • Bridge', nns: '3-', relSemitones: 4, qual: 'm', pedalHint: 'B + C @ -5 Frets', roleDesc: 'Mediant Minor Step' },
  { bar: 11, section: 'B • Bridge', nns: '4', relSemitones: 5, qual: 'M', pedalHint: 'A + B Pedals', roleDesc: 'Bridge Subdominant Arrival' },
  { bar: 12, section: 'B • Bridge', nns: '27', relSemitones: 2, qual: 'dom7', pedalHint: 'Secondary Dominant V7/V', roleDesc: 'Bright Lydian Pull Toward V' },
  { bar: 13, section: 'C • Turnaround', nns: '2-7', relSemitones: 2, qual: 'm7', pedalHint: 'A Pedal Minor 7th Pocket', roleDesc: 'ii–V–I Supertonic Prep' },
  { bar: 14, section: 'C • Turnaround', nns: '57', relSemitones: 7, qual: 'dom7', pedalHint: 'B + LKR Dominant Pocket', roleDesc: 'Primary V7 Cadential Drive' },
  { bar: 15, section: 'C • Turnaround', nns: '1', relSemitones: 0, qual: 'M', pedalHint: 'Open Base Fret + Amen Tag', roleDesc: 'Authentic Resolution' },
  { bar: 16, section: 'C • Turnaround', nns: '57', relSemitones: 7, qual: 'dom7', pedalHint: 'Turnaround Pickup to Top', roleDesc: 'Looping Dominant Pickup' }
];

const CHORD_QUALITY_BOARD_OPTIONS = [
  { key: 'M', label: 'Major Triad (1 – 3 – 5)' },
  { key: 'm', label: 'Minor Triad (1 – b3 – 5)' },
  { key: 'dom7', label: 'Dominant 7th (1 – 3 – 5 – b7)' },
  { key: 'M7', label: 'Major 7th (1 – 3 – 5 – 7)' },
  { key: 'm7', label: 'Minor 7th (1 – b3 – 5 – b7)' },
  { key: '6', label: 'Major 6th (1 – 3 – 5 – 6)' },
  { key: 'm7b5', label: 'Half-Diminished m7b5 (1 – b3 – b5 – b7)' },
  { key: 'dim7', label: 'Diminished 7th (1 – b3 – b5 – bb7)' },
  { key: 'aug', label: 'Augmented Triad (1 – 3 – #5)' }
];

const MELODIC_PHRASE_PATTERNS = [
  { label: '1 – 2 – 3 – 5 (Major Pentatonic Ascent)', semitones: [0, 2, 4, 7] },
  { label: '5 – 3 – 2 – 1 (Country Pentatonic Descent)', semitones: [7, 4, 2, 0] },
  { label: '1 – 3 – 5 – 6 (Major 6th Arpeggio Climb)', semitones: [0, 4, 7, 9] },
  { label: '1 – b3 – 4 – 5 (Minor Pentatonic / Blues Box)', semitones: [0, 3, 5, 7] },
  { label: '3 – 4 – 5 – 1 (Pedal A+B Sus4-to-Tonic Resolution)', semitones: [4, 5, 7, 12] },
  { label: '5 – 6 – 5 – 3 (Classic E9th Country Turn)', semitones: [7, 9, 7, 4] },
  { label: '1 – 7 – 6 – 5 (Major Scale Upper Tetrachord Descent)', semitones: [12, 11, 9, 7] },
  { label: '1 – b7 – 5 – 4 (Mixolydian Blues Descent)', semitones: [12, 10, 7, 5] }
];

const CADENCE_PATTERNS = [
  {
    label: '1 → 4 → 57 → 1 (Classic Authentic Country Cadence)',
    chords: [
      { deg: '1', rel: 0, qual: 'M' },
      { deg: '4', rel: 5, qual: 'M' },
      { deg: '57', rel: 7, qual: 'dom7' },
      { deg: '1', rel: 0, qual: 'M' }
    ]
  },
  {
    label: '1 → 6- → 2- → 57 (Standard I–vi–ii–V7 Turnaround)',
    chords: [
      { deg: '1', rel: 0, qual: 'M' },
      { deg: '6-', rel: 9, qual: 'm' },
      { deg: '2-', rel: 2, qual: 'm' },
      { deg: '57', rel: 7, qual: 'dom7' }
    ]
  },
  {
    label: '2- → 57 → 1 → 6- (Jazz / Western Swing ii–V–I–vi)',
    chords: [
      { deg: '2-', rel: 2, qual: 'm' },
      { deg: '57', rel: 7, qual: 'dom7' },
      { deg: '1', rel: 0, qual: 'M' },
      { deg: '6-', rel: 9, qual: 'm' }
    ]
  },
  {
    label: '1 → 4 → 1 → 57 (Bakersfield Shuffle Half-Cadence)',
    chords: [
      { deg: '1', rel: 0, qual: 'M' },
      { deg: '4', rel: 5, qual: 'M' },
      { deg: '1', rel: 0, qual: 'M' },
      { deg: '57', rel: 7, qual: 'dom7' }
    ]
  },
  {
    label: '1 → 4 → 4- → 1 (Minor Plagal Gospel / Ballad Resolution)',
    chords: [
      { deg: '1', rel: 0, qual: 'M' },
      { deg: '4', rel: 5, qual: 'M' },
      { deg: '4-', rel: 5, qual: 'm' },
      { deg: '1', rel: 0, qual: 'M' }
    ]
  },
  {
    label: '1 → b7 → 4 → 1 (Southern Rock / Mixolydian Double Plagal)',
    chords: [
      { deg: '1', rel: 0, qual: 'M' },
      { deg: 'b7', rel: 10, qual: 'M' },
      { deg: '4', rel: 5, qual: 'M' },
      { deg: '1', rel: 0, qual: 'M' }
    ]
  }
];

const HARMONY_ROLE_BOARD_OPTIONS = [
  'Root',
  'Minor 3rd',
  'Major 3rd',
  'Perfect 4th (11th)',
  'Diminished 5th',
  'Perfect 5th',
  'Augmented 5th',
  'Major 6th (13th)',
  'Minor 7th',
  'Major 7th',
  'Major 9th'
];

const RHYTHMIC_GEAR_SPECS = [
  {
    id: 'quarters',
    label: 'Quarter Pulse (1× per beat)',
    notesPerBeat: 1,
    notesInBar: [0, 4, 7, 12],
    desc: 'Broad, steady 1-note-per-beat pocket pulse'
  },
  {
    id: 'eighths',
    label: 'Eighth Groove (2× per beat)',
    notesPerBeat: 2,
    notesInBar: [0, 2, 4, 7, 9, 12, 9, 7],
    desc: 'Forward-moving 2-notes-per-beat eighth flow'
  },
  {
    id: 'triplets',
    label: 'Eighth Triplets (3× per beat)',
    notesPerBeat: 3,
    notesInBar: [0, 4, 7, 4, 7, 12, 9, 7, 4, 7, 4, 0],
    desc: 'Rolling 3-notes-per-beat triple feel'
  },
  {
    id: 'sixteenths',
    label: 'Sixteenth Drive (4× per beat)',
    notesPerBeat: 4,
    notesInBar: [0, 2, 4, 7, 4, 7, 9, 12],
    desc: 'Crisp chicken-pickin 4-notes-per-beat burst'
  },
  {
    id: 'quintuplets',
    label: 'Quintuplet Burst (5× in a beat)',
    notesPerBeat: 5,
    notesInBar: [0, 2, 4, 5, 7, 0, 2, 4, 5, 7],
    desc: '5-notes-per-beat Bergonzi quintuplet cascade'
  },
  {
    id: '3_over_4',
    label: '3-Over-4 Cross Polyrhythm (Dotted-Quarter)',
    notesPerBeat: 1.5,
    notesInBar: [0, 4, 7, 12, 7, 4],
    desc: 'Three evenly spaced hits cutting across four quarter beats'
  }
];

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

function buildDynamicStaffSightreadPositions(
  psg: PedalSteelGuitar,
  maxFret: number
): { strIdx: number; fret: number; mech: string | null; label: string }[] {
  const numStrings = psg.notes.length;
  const activeMechs = psg.allMechanisms.filter(m => psg.pedals[m]?.some(v => v !== 0));
  const candidateStrings = Array.from({ length: numStrings }, (_, s) => s);
  const candidateFrets = [0, 1, 2, 3, 5, 7, 8, 10, 12, 14, 15].filter(f => f <= maxFret);

  const positions: { strIdx: number; fret: number; mech: string | null; label: string }[] = [];
  const seenLabels = new Set<string>();

  for (const f of candidateFrets) {
    for (const sIdx of candidateStrings) {
      const openLabel = `String ${sIdx + 1} • Fret ${f} (Open)`;
      if (!seenLabels.has(openLabel)) {
        seenLabels.add(openLabel);
        positions.push({ strIdx: sIdx, fret: f, mech: null, label: openLabel });
      }
      const pullingMechs = activeMechs.filter(m => (psg.pedals[m]?.[sIdx] || 0) !== 0);
      if (pullingMechs.length > 0 && [0, 3, 5, 7, 8, 10].includes(f)) {
        const pullingMech = pullingMechs[(sIdx + f) % pullingMechs.length];
        const cleanMech = pullingMech.replace('_Half', ' ½').replace('_Full', ' Full');
        const mechLabel = `String ${sIdx + 1} • Fret ${f} (+${cleanMech})`;
        if (!seenLabels.has(mechLabel)) {
          seenLabels.add(mechLabel);
          positions.push({ strIdx: sIdx, fret: f, mech: pullingMech, label: mechLabel });
        }
      }
    }
  }

  return shuffleArray(positions).slice(0, 24);
}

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

export function findCleanFretboardCellForMidi(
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

/**
 * Splices a missed Applied Steel question 4 positions ahead inside the active session queue
 * (max 1 retry per card so standard sessions always finish).
 */
export function spliceAppliedQuestionForRetry(
  questions: QuizQuestion[],
  currentIdx: number,
  missedQ: QuizQuestion,
  aheadOffset = 4
): QuizQuestion[] {
  if (missedQ.isRetry) return questions;
  const retryCopy: QuizQuestion = {
    ...missedQ,
    signatureKey: `${missedQ.signatureKey || missedQ.moduleId}-retry`,
    isRetry: true
  };
  const insertAt = Math.min(questions.length, Math.max(currentIdx + 1, currentIdx + aheadOffset));
  const next = [...questions];
  next.splice(insertAt, 0, retryCopy);
  return next;
}

/**
 * Synthesizes comparative audio ("Yours" vs "Target") for wrong answers in Applied Steel
 * harmony/copedent modules (Same-Fret Pivots, Copedent Pulls, Grip Chord ID, Intervals).
 */
export function buildAppliedComparativeAudioEvents(
  q: QuizQuestion,
  psg: PedalSteelGuitar,
  userChoice: string
): {
  yoursEvents: Array<{ midi: number; delaySec: number; durationSec: number }>;
  targetEvents: Array<{ midi: number; delaySec: number; durationSec: number }>;
  yoursLabel: string;
  targetLabel: string;
} | null {
  if (!userChoice) return null;

  // 1. Pedal Pivot / Copedent Mech: strum user's engaged pedal state vs expected pedal state at targetFret
  if (
    (q.moduleId === 'pedal-pivot' || q.moduleId === 'copedent-mech') &&
    typeof q.targetFret === 'number'
  ) {
    const parseMechs = (raw: string): Record<string, boolean> => {
      if (!raw || raw.toLowerCase().includes('open')) return {};
      const out: Record<string, boolean> = {};
      raw.split('+').forEach(tok => {
        const clean = tok
          .trim()
          .replace(/\s*½$/, '_Half')
          .replace(/\s*Full$/, '_Full');
        if (clean && psg.allMechanisms.includes(clean)) {
          out[clean] = true;
        }
      });
      return out;
    };

    const sampleAtMechs = (mechs: Record<string, boolean>): number[] => {
      const tempPsg = psg.getCopy();
      tempPsg.applyActuatedState(mechs);
      if (q.grip?.strings) {
        const out: number[] = [];
        q.grip.strings.forEach((role, sIdx) => {
          if (!role) return;
          const cell = tempPsg.getNoteAt(sIdx, q.targetFret!);
          if (cell.note) out.push(cell.note.num);
        });
        return out;
      }
      const sIdx = q.targetStringIdx ?? 4;
      const cell = tempPsg.getNoteAt(sIdx, q.targetFret!);
      return cell.note ? [cell.note.num] : [];
    };

    const userMidis = sampleAtMechs(parseMechs(userChoice));
    const targetMap: Record<string, boolean> = {};
    (q.requiredMechs || []).forEach(m => {
      targetMap[m] = true;
    });
    const targetMidis = sampleAtMechs(targetMap);
    if (userMidis.length === 0 || targetMidis.length === 0) return null;

    return {
      yoursEvents: userMidis.map((midi, i) => ({ midi, delaySec: i * 0.03, durationSec: 0.9 })),
      targetEvents: targetMidis.map((midi, i) => ({ midi, delaySec: i * 0.03, durationSec: 0.95 })),
      yoursLabel: userChoice,
      targetLabel: q.answer
    };
  }

  // 2. Grip Chord ID: voice user's submitted Root+Quality alongside the grip's true MIDI notes
  if (q.moduleId === 'grip-chord-id' && q.strumNotesData && q.strumMask) {
    const targetMidis: number[] = [];
    q.strumMask.forEach((role, sIdx) => {
      const n = q.strumNotesData?.[sIdx]?.note;
      if (role && n) targetMidis.push(n.num);
    });
    if (targetMidis.length === 0) return null;
    const baseMidi = Math.min(...targetMidis);
    const parts = userChoice.trim().split(/\s+/);
    const rootToken = parts[0] || q.bassRootNote || 'C';
    const qualToken = parts.slice(1).join(' ').toLowerCase() || 'maj';
    const rootPc = Note.pitchClassFromName(rootToken);
    const rootMidi = Math.floor(baseMidi / 12) * 12 + rootPc;
    const intervals = qualToken.includes('m7b5')
      ? [0, 3, 6, 10]
      : qualToken.includes('dim')
      ? [0, 3, 6, 9]
      : qualToken.includes('maj7')
      ? [0, 4, 7, 11]
      : qualToken.includes('m7')
      ? [0, 3, 7, 10]
      : qualToken.includes('7')
      ? [0, 4, 7, 10]
      : qualToken.startsWith('m')
      ? [0, 3, 7]
      : [0, 4, 7];

    return {
      yoursEvents: intervals.map((semi, i) => ({
        midi: rootMidi + semi,
        delaySec: i * 0.03,
        durationSec: 0.9
      })),
      targetEvents: targetMidis.map((midi, i) => ({
        midi,
        delaySec: i * 0.03,
        durationSec: 0.95
      })),
      yoursLabel: userChoice,
      targetLabel: q.answer
    };
  }

  return null;
}

export function buildSessionQuestionQueue(
  count: number,
  params: {
    allowedMods: string[];
    psg: PedalSteelGuitar;
    currentNeck: NeckType;
    earTonicKey: string;
    maxFret: number;
    gripDifficulty?: TrainerGripDifficultyLevel;
    intervalVariantMode?: 'both' | 'dyad' | 'band_chord';
    failedSignatures?: Set<string>;
    encounteredSignatures?: Set<string>;
    excludedSightReadingHashes?: string[];
    weakSpotModuleIds?: string[];
  }
): QuizQuestion[] {
  const {
    allowedMods,
    psg,
    currentNeck,
    earTonicKey,
    maxFret,
    gripDifficulty = 2,
    intervalVariantMode = 'both',
    failedSignatures = new Set<string>(),
    encounteredSignatures = new Set<string>(),
    excludedSightReadingHashes = [],
    weakSpotModuleIds = []
  } = params;

  const activeMods = allowedMods.length > 0 ? allowedMods : ALL_MODULE_IDS;
  const copedentFp = computeCopedentFingerprint(psg, currentNeck);
  const activeMechsPool = psg.allMechanisms
    .filter(m => psg.pedals[m]?.some(v => v !== 0))
    .map(m => m.replace('_Half', ' ½').replace('_Full', ' Full'));
  const rawActiveMechs = psg.allMechanisms.filter(m => psg.pedals[m]?.some(v => v !== 0));

  const rovingKeys = shuffleArray([...CHROMATIC_SMART]);
  const normalizedTonic =
    earTonicKey && earTonicKey !== 'random' ? normalizeCanonicalRoot(earTonicKey, 'M') : null;
  const orderedKeysForPool =
    normalizedTonic
      ? [normalizedTonic, ...rovingKeys.filter(k => k !== normalizedTonic)]
      : rovingKeys;
  const pickKeyForItem = (idx: number): string =>
    orderedKeysForPool[idx % orderedKeysForPool.length];
  const allCandidates: QuizQuestion[] = [];

  for (const mod of activeMods) {
    if (mod === 'ear-scale-degree') {
      FUNCTIONAL_SCALE_DEGREES.forEach((picked, degIdx) => {
        const kName = pickKeyForItem(degIdx);
        const kPc = Note.pitchClassFromName(kName);
        const octShift = (Math.floor(Math.random() * 2) - 0) * 12;
        const tMidi = 60 + kPc;
        const targetMidi = tMidi + picked.semitones + (octShift > 0 && picked.semitones < 5 ? 12 : 0);
        const targetNameWithOct = spellMidiForKey(targetMidi, kName, 'M', true);
        const useFlats = isSmartFlatKey(kName, 'M');

        allCandidates.push({
          module: 'Ear: Functional Scale Degree ID (Cadence-Primed)',
          moduleId: 'ear-scale-degree',
          signatureKey: `ear-scale-degree:${picked.degree}:${kName}`,
          boardType: 'scale-degree',
          category: 'ear',
          preferFlats: useFlats,
          type: 'ear',
          prompt: `Identify the Scale Degree in Key of ${kName}`,
          answer: picked.label,
          options: FUNCTIONAL_SCALE_DEGREES.map(d => d.label),
          explanation: `In the Key of ${kName}, the target pitch was ${targetNameWithOct}, which functions as ${picked.label}.`,
          tonicMidi: tMidi,
          targetMidi,
          tonicLabel: `Tonic (${kName})`,
          earSequenceNotes: [{ midi: targetMidi, delaySec: 0.05, durationSec: 0.85 }],
          challengeSpecs: {
            actionLabel: 'IDENTIFY SCALE DEGREE',
            heroToken: `KEY OF ${kName} · [ ? ]`,
            pills: [
              { label: 'TONAL CENTER', value: kName, tone: 'brass' },
              { label: 'PRIME', value: 'I–IV–V–I', tone: 'sky' }
            ]
          }
        });
      });
    } else if (mod === 'ear-nns-function') {
      FUNCTIONAL_NNS_MOVEMENTS.forEach((mov, mIdx) => {
        const kName = pickKeyForItem(mIdx);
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
        allCandidates.push({
          module: 'Ear: Functional Harmony & NNS Progression Drills',
          moduleId: 'ear-nns-function',
          signatureKey: `ear-nns-function:${mov.id}:${kName}`,
          boardType: 'nns-progression',
          category: 'ear',
          preferFlats: isSmartFlatKey(kName, 'M'),
          type: 'ear',
          prompt: `Identify the ${mov.chords.length}-Chord NNS Progression in Key of ${kName}`,
          answer: mov.label,
          options: FUNCTIONAL_NNS_MOVEMENTS.map(m => m.label),
          explanation: `In the Key of ${kName}, the chord progression followed ${mov.label}.`,
          tonicMidi: tMidi,
          tonicLabel: `Tonic (${kName})`,
          grip: tonicGrips[0],
          earSequenceNotes,
          challengeSpecs: {
            actionLabel: 'IDENTIFY NNS MOVEMENT',
            heroToken: `${mov.chords.length}-CHORD PROGRESSION`,
            pills: [
              { label: 'KEY CENTER', value: kName, tone: 'brass' },
              { label: 'TIMBRE', value: 'Pad Chords', tone: 'sky' }
            ]
          }
        });
      });
    } else if (mod === 'ear-melody-over-chord') {
      MELODY_OVER_CHORD_VOICINGS.forEach((target, vIdx) => {
        const kName = pickKeyForItem(vIdx);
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
        const roleCode = cssRoleFromSemitones(target.melodyOffsetSemitones);
        const acceptedIntervals = resolveAcceptedIntervalIdentitiesForRoleCode(roleCode);
        const primaryInterval = acceptedIntervals[0];

        allCandidates.push({
          module: 'Ear: Simultaneous Melodic Tone Over Harmony',
          moduleId: 'ear-melody-over-chord',
          signatureKey: `ear-melody-over-chord:${target.id}:${kName}`,
          boardType: 'interval-wheels',
          category: 'ear',
          preferFlats: isSmartFlatKey(kName, 'M'),
          type: 'ear',
          prompt: `Identify Upper Melody Interval Over [ ${kName} ]`,
          answer: primaryInterval?.displayName || target.label,
          options: MELODY_OVER_CHORD_VOICINGS.map(m => m.label),
          explanation: `The prominent upper melody voice over the ${kName} chord was ${primaryInterval?.displayName || target.label} (${target.label}).`,
          tonicMidi: tMidi,
          targetMidi: melodyMidi,
          grip: tonicGrips[0],
          tonicLabel: `Root (${kName})`,
          bandChordSymbol: kName,
          bandChordRoot: kName,
          bandChordQuality: 'M',
          intervalSemitones: target.melodyOffsetSemitones % 12,
          intervalDifficulty: 3,
          acceptedIntervalIdentities: acceptedIntervals,
          earSequenceNotes,
          challengeSpecs: {
            actionLabel: 'SEPARATE UPPER LEAD VOICE',
            heroToken: `BAND [ ${kName} ] · TOP ?`,
            pills: [
              { label: 'CHORD ROOT', value: kName, tone: 'brass' },
              { label: 'TASK', value: 'Name Top Role', tone: 'sky' }
            ]
          }
        });
      });
    } else if (mod === 'ear-triad-inversion') {
      TRIAD_INVERSION_CATALOG.forEach((picked, invIdx) => {
        const kName = pickKeyForItem(invIdx);
        const kPc = Note.pitchClassFromName(kName);
        const baseRoot = 53 + Math.floor(Math.random() * 6) + (kPc % 7);
        const earSequenceNotes: { midi: number; delaySec: number; durationSec: number }[] = [];

        picked.intervals.forEach((semi, vIdx) => {
          earSequenceNotes.push({ midi: baseRoot + semi, delaySec: vIdx * 0.02, durationSec: 0.75 });
        });
        picked.intervals.forEach((semi, vIdx) => {
          earSequenceNotes.push({ midi: baseRoot + semi, delaySec: 0.85 + vIdx * 0.26, durationSec: 0.45 });
        });

        const qual = picked.id.startsWith('min') ? 'm' : 'M';
        const triadKeyRoot = normalizeCanonicalRoot(kName, qual);
        const grips = findChordPositions(new Chord(triadKeyRoot, qual, 'any'), psg, false);

        allCandidates.push({
          module: 'Ear: Triad Inversions & Pocket Grip Quality',
          moduleId: 'ear-triad-inversion',
          signatureKey: `ear-triad-inversion:${picked.id}:${triadKeyRoot}`,
          boardType: 'triad-inversion',
          category: 'ear',
          preferFlats: isSmartFlatKey(triadKeyRoot, qual),
          type: 'ear',
          prompt: `Identify 3-String Triad Quality & Inversion in ${triadKeyRoot}`,
          answer: picked.label,
          options: TRIAD_INVERSION_CATALOG.map(t => t.label),
          explanation: `That 3-string pocket voicing in ${triadKeyRoot} was ${picked.label}.`,
          tonicMidi: baseRoot,
          grip: grips[0],
          tonicLabel: 'Triad Root Reference',
          earSequenceNotes,
          challengeSpecs: {
            actionLabel: 'IDENTIFY TRIAD INVERSION',
            heroToken: '3-VOICE POCKET GRIP',
            pills: [
              { label: 'KEY CENTER', value: kName, tone: 'brass' },
              { label: 'LISTEN FOR', value: 'Lowest Bass Tone', tone: 'sky' }
            ]
          }
        });
      });
    } else if (mod === 'ear-interval') {
      const styles = ['Ascending', 'Descending', 'Harmonic Dyad'] as const;
      const intervalAnchorRoots = shuffleArray([...CHROMATIC_SMART]);
      INTERVAL_CATALOG.forEach((picked, pIdx) => {
        const styleIdx = Math.floor(Math.random() * styles.length);
        const styleLabel = styles[styleIdx];
        const isDescending = styleLabel === 'Descending';
        const isHarmonic = styleLabel === 'Harmonic Dyad';
        const anchorRootName = intervalAnchorRoots[pIdx % intervalAnchorRoots.length];
        const anchorPc = Note.pitchClassFromName(anchorRootName);
        const baseMidi = 53 + anchorPc;
        const secondMidi = isDescending ? baseMidi - picked.semitones : baseMidi + picked.semitones;
        const useFlats = isSmartFlatKey(anchorRootName, 'M');
        const baseNameWithOct = spellMidiForKey(baseMidi, anchorRootName, 'M', true);
        const secondNameWithOct = spellMidiForKey(secondMidi, anchorRootName, 'M', true);

        const earSequenceNotes = isHarmonic
          ? [
              { midi: baseMidi, delaySec: 0, durationSec: 1.05 },
              { midi: secondMidi, delaySec: 0.015, durationSec: 1.05 }
            ]
          : [
              { midi: baseMidi, delaySec: 0, durationSec: 0.55 },
              {
                midi: secondMidi,
                delaySec: 0.6,
                durationSec: 0.75
              }
            ];

        const acceptedInt = resolveAcceptedIntervalIdentities(picked.semitones);
        const primaryInt = acceptedInt[0];
        const anchorName = spellMidiForKey(baseMidi, anchorRootName, 'M', false);

        allCandidates.push({
          module: 'Ear: Melodic, Harmonic & Bend Intervals',
          moduleId: 'ear-interval',
          signatureKey: `ear-interval:${picked.semitones}:${styleIdx}:${baseMidi}`,
          boardType: 'interval-wheels',
          category: 'ear',
          preferFlats: useFlats,
          type: 'ear',
          prompt: `Identify ${styleLabel} Interval (Anchor: ${anchorName})`,
          answer: primaryInt?.displayName || picked.name,
          options: INTERVAL_CATALOG.map(i => i.name),
          explanation: `${baseNameWithOct} → ${secondNameWithOct} is a ${primaryInt?.displayName || picked.name} (${picked.semitones} semitones).`,
          tonicMidi: baseMidi,
          targetMidi: secondMidi,
          tonicLabel: 'Reference Tone',
          intervalSemitones: picked.semitones,
          intervalDifficulty: 2,
          acceptedIntervalIdentities: acceptedInt,
          earSequenceNotes,
          challengeSpecs: {
            actionLabel: 'IDENTIFY INTERVAL BY EAR',
            heroToken: styleLabel.toUpperCase(),
            pills: [
              { label: 'ANCHOR', value: anchorName, tone: 'brass' },
              { label: 'STYLE', value: styleLabel, tone: 'sky' }
            ]
          }
        });
      });
    } else if (mod === 'ear-dictation') {
      const qualKeyToWheelMap: Record<string, TrainerChordQualityId> = {
        M: 'Maj', m: 'm', dom7: '7', M7: 'Maj7', m7: 'm7', '6': '6', m7b5: 'm7b5', dim7: 'dim7', aug: 'aug'
      };
      const dictRoots = shuffleArray([...CHROMATIC_SMART]);
      CHORD_QUALITY_BOARD_OPTIONS.forEach((qSpec, qIdx) => {
        const wheelQualId = qualKeyToWheelMap[qSpec.key] || 'Maj';
        const root = normalizeCanonicalRoot(dictRoots[qIdx % dictRoots.length], wheelQualId);
        const useFlats = isSmartFlatKey(root, wheelQualId);
        const chord = new Chord(root, qSpec.key, 'any');
        const grips = findChordPositions(chord, psg, false);
        if (grips.length > 0) {
          const g = grips[Math.floor(Math.random() * Math.min(5, grips.length))];
          const rootMidi = 60 + Note.pitchClassFromName(root);
          const soundingPcs = (g.notesData || [])
            .map((nd: NoteCellData | null) => (nd?.note ? nd.note.getPitchClass() : -1))
            .filter((pc: number) => pc >= 0);
          const acceptedIdentities = resolveAcceptedGripIdentities({
            primaryRoot: root,
            primaryQuality: wheelQualId,
            soundingPitchClasses: soundingPcs.length > 0 ? soundingPcs : [Note.pitchClassFromName(root)],
            bassRootNote: root
          });
          const primarySymbol = formatTrainerChordSymbol(root, wheelQualId);
          allCandidates.push({
            module: 'Ear: Extended Chord Quality Recognition',
            moduleId: 'ear-dictation',
            signatureKey: `ear-dictation:${qSpec.key}:${root}:F${g.fret}`,
            boardType: 'grip-chord-wheels',
            category: 'ear',
            preferFlats: useFlats,
            type: 'ear',
            prompt: `Identify ${currentNeck.toUpperCase()} Chord Quality (${root} Root)`,
            answer: primarySymbol,
            options: CHORD_QUALITY_BOARD_OPTIONS.map(o => o.label),
            explanation: `That voicing was ${primarySymbol} (${qSpec.label}) at Fret ${g.fret} (${g.mechLabel}).`,
            grip: g,
            targetFret: g.fret,
            requiredMechs: g.mechList || [],
            strumNotesData: g.notesData,
            strumMask: g.strings,
            tonicMidi: rootMidi,
            tonicLabel: `Root (${root})`,
            bassRootNote: root,
            gripDifficulty: 4,
            acceptedIdentities,
            challengeSpecs: {
              actionLabel: 'IDENTIFY CHORD VOICING BY EAR',
              heroToken: `${root}  [ ? QUALITY ]`,
              pills: [
                { label: 'ROOT GIVEN', value: root, tone: 'brass' },
                { label: 'NECK', value: currentNeck.toUpperCase(), tone: 'neutral' }
              ]
            }
          });
        }
      });
    } else if (mod === 'ear-scale-melody') {
      MELODIC_PHRASE_PATTERNS.forEach((pattern, pIdx) => {
        const kName = pickKeyForItem(pIdx);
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
            3: { fret: Math.max(0, Math.min(24, semi)), mechs: [], art: 'pluck', tie: false, midi: tMidi + semi }
          }
        }));

        allCandidates.push({
          module: 'Ear: Scale Modes & Melodic Dictation',
          moduleId: 'ear-scale-melody',
          signatureKey: `ear-scale-melody:${pattern.label}:${kName}`,
          boardType: 'melodic-contour',
          category: 'ear',
          preferFlats: isSmartFlatKey(kName, 'M'),
          type: 'ear',
          prompt: `Identify 4-Note Melodic Contour in Key of ${kName}`,
          answer: pattern.label,
          options: MELODIC_PHRASE_PATTERNS.map(p => p.label),
          explanation: `In the Key of ${kName}, those pitches followed the ${pattern.label} contour.`,
          tonicMidi: tMidi,
          tonicLabel: `Tonic (${kName})`,
          earSequenceNotes,
          staffSteps,
          staffClef: 'treble',
          challengeSpecs: {
            actionLabel: 'IDENTIFY MELODIC CONTOUR',
            heroToken: `KEY OF ${kName} · 4 NOTES`,
            pills: [
              { label: 'KEY', value: kName, tone: 'brass' },
              { label: 'LENGTH', value: '4 Notes', tone: 'sky' }
            ]
          }
        });
      });
    } else if (mod === 'ear-cadence') {
      CADENCE_PATTERNS.forEach((cad, cIdx) => {
        const kName = pickKeyForItem(cIdx);
        const kPc = Note.pitchClassFromName(kName);
        const tMidi = 60 + kPc;
        const useFlats = isSmartFlatKey(kName, 'M');
        const earProgressionChords: { label: string; notesData: any[]; mask?: any; delaySec: number }[] = [];

        let firstGrip: GripCandidate | undefined;
        cad.chords.forEach((cSpec, idx) => {
          const cRootName = spellPitchClassForKey((kPc + cSpec.rel) % 12, kName, 'M');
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
              `${cSpec.deg} (${spellPitchClassForKey((kPc + cSpec.rel) % 12, kName, 'M')}${
                cSpec.qual === 'm' ? 'm' : cSpec.qual === 'dom7' ? '7' : ''
              })`
          )
          .join(' → ');

        allCandidates.push({
          module: 'Ear: Multi-Bar NNS Cadence & Turnaround ID',
          moduleId: 'ear-cadence',
          signatureKey: `ear-cadence:${cad.label}:${kName}`,
          boardType: 'cadence',
          category: 'ear',
          preferFlats: useFlats,
          type: 'ear',
          prompt: `Identify 4-Chord NNS Turnaround in Key of ${kName}`,
          answer: cad.label,
          options: CADENCE_PATTERNS.map(c => c.label),
          explanation: `In the Key of ${kName}, the progression was ${cad.label}: ${chordNamesList}.`,
          tonicMidi: tMidi,
          grip: firstGrip,
          tonicLabel: `Tonic (${kName})`,
          earProgressionChords,
          challengeSpecs: {
            actionLabel: 'IDENTIFY NNS TURNAROUND',
            heroToken: `KEY OF ${kName} · 4 BARS`,
            pills: [
              { label: 'KEY', value: kName, tone: 'brass' },
              { label: 'PROGRESSION', value: '4 Chords', tone: 'sky' }
            ]
          }
        });
      });
    } else if (mod === 'note-radar') {
      const fretsToSample = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15].filter(f => f <= maxFret);
      const useFlats = Note.globalPreferFlats;
      const chromaticBoard = useFlats ? [...CHROMATIC_FLAT] : [...CHROMATIC_SMART];
      for (let sIdx = 0; sIdx < psg.notes.length; sIdx++) {
        const stringPullMechs = rawActiveMechs.filter(m => (psg.pedals[m]?.[sIdx] || 0) !== 0);
        for (const f of fretsToSample) {
          const usePull = stringPullMechs.length > 0 && Math.random() < 0.48;
          const chosenMech = usePull
            ? stringPullMechs[Math.floor(Math.random() * stringPullMechs.length)]
            : null;
          const tempPsg = psg.getCopy();
          tempPsg.applyActuatedState(chosenMech ? { [chosenMech]: true } : {});
          const cellD = tempPsg.getNoteAt(sIdx, f);
          const pc = cellD.note!.getPitchClass();
          const ansNote = chromaticBoard[pc];
          const ansOctave = Math.floor(cellD.note!.num / 12) - 1;
          const mechShort = chosenMech
            ? `+${chosenMech.replace('_Half', ' ½').replace('_Full', ' Full')}`
            : 'Open';

          allCandidates.push({
            module: 'Fretboard Note Radar',
            moduleId: 'note-radar',
            signatureKey: `note-radar:${copedentFp}:S${sIdx + 1}:F${f}:${chosenMech || 'open'}`,
            boardType: 'chromatic',
            category: 'fretboard',
            preferFlats: useFlats,
            type: 'chromatic-pad',
            prompt: `Name Sounding Pitch on String ${sIdx + 1} · Fret ${f} (${mechShort})`,
            targetStringIdx: sIdx,
            targetFret: f,
            mechKey: chosenMech,
            requiredMechs: chosenMech ? [chosenMech] : [],
            answer: ansNote,
            options: chromaticBoard,
            explanation: `On ${currentNeck.toUpperCase()}, String ${sIdx + 1} at Fret ${f} (${mechShort}) sounds ${ansNote}${ansOctave}.`,
            previewNote: cellD.note!,
            previewStartNote: cellD.openFretNote!,
            challengeSpecs: {
              actionLabel: 'IDENTIFY BLIND FRETBOARD NOTE',
              heroToken: `STRING ${sIdx + 1}  ·  FRET ${f}`,
              pills: [
                { label: 'STATE', value: mechShort, tone: chosenMech ? 'brass' : 'neutral' },
                { label: 'NECK', value: currentNeck.toUpperCase(), tone: 'sky' }
              ]
            }
          });
        }
      }
    } else if (mod === 'string-target') {
      const targetFretsToSample = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter(f => f <= maxFret);
      for (let sIdx = 0; sIdx < psg.notes.length; sIdx++) {
        const stringPullMechs = rawActiveMechs.filter(m => (psg.pedals[m]?.[sIdx] || 0) !== 0);
        for (const targetFret of targetFretsToSample) {
          const usePull = stringPullMechs.length > 0 && Math.random() < 0.42;
          const chosenMech = usePull
            ? stringPullMechs[Math.floor(Math.random() * stringPullMechs.length)]
            : null;
          const tempPsg = psg.getCopy();
          tempPsg.applyActuatedState(chosenMech ? { [chosenMech]: true } : {});
          const targetCell = tempPsg.getNoteAt(sIdx, targetFret);
          const smartBoard = Note.globalPreferFlats ? CHROMATIC_FLAT : CHROMATIC_SMART;
          const targetName = smartBoard[targetCell.note!.getPitchClass()];
          const mechShort = chosenMech
            ? `+${chosenMech.replace('_Half', ' ½').replace('_Full', ' Full')}`
            : 'Open';

          allCandidates.push({
            module: 'String Target Finder',
            moduleId: 'string-target',
            signatureKey: `string-target:${copedentFp}:S${sIdx + 1}:${targetName}:${chosenMech || 'open'}`,
            boardType: 'fretboard-click',
            category: 'fretboard',
            preferFlats: Note.globalPreferFlats || isSmartFlatKey(targetName, 'M'),
            type: 'fretboard-click',
            prompt: `Click [ ${targetName} ] on String ${sIdx + 1} (${mechShort})`,
            targetStringIdx: sIdx,
            targetFret,
            targetNoteName: targetName,
            mechKey: chosenMech,
            requiredMechs: chosenMech ? [chosenMech] : [],
            answer: `Fret ${targetFret}`,
            options: Array.from({ length: 13 }, (_, f) => `Fret ${f}`),
            explanation: `On ${currentNeck.toUpperCase()} String ${sIdx + 1} (${mechShort}), ${targetName} is located at Fret ${targetFret}.`,
            previewNote: targetCell.note!,
            challengeSpecs: {
              actionLabel: 'CLICK CONCERT PITCH ON NECK',
              heroToken: targetName,
              secondaryToken: `ON STRING ${sIdx + 1}`,
              pills: [
                { label: 'ACTIVE PULL', value: mechShort, tone: chosenMech ? 'brass' : 'neutral' },
                { label: 'RANGE', value: `Frets 0–${Math.min(12, maxFret)}`, tone: 'sky' }
              ]
            }
          });
        }
      }
    } else if (mod === 'copedent-mech' && rawActiveMechs.length > 0) {
      const copedentFrets = [0, 3, 5, 7, 8, 10].filter(f => f <= maxFret);
      rawActiveMechs.forEach(targetMech => {
        const pulls = psg.pedals[targetMech];
        const changedIndices = pulls.map((v, i) => (v !== 0 ? i : -1)).filter(i => i !== -1);
        changedIndices.forEach(targetStrIdx => {
          const delta = pulls[targetStrIdx];
          const pickedFret = copedentFrets[Math.floor(Math.random() * copedentFrets.length)] ?? 0;
          const openCell = psg.getNoteAt(targetStrIdx, pickedFret);
          const openNote = openCell.openFretNote!;
          const bentNote = openNote.addHalfSteps(delta);
          const smartBoard = Note.globalPreferFlats ? CHROMATIC_FLAT : CHROMATIC_SMART;
          const openName = smartBoard[openNote.getPitchClass()];
          const bentName = smartBoard[bentNote.getPitchClass()];
          const openWithOct = `${openName}${Math.floor(openNote.num / 12) - 1}`;
          const bentWithOct = `${bentName}${Math.floor(bentNote.num / 12) - 1}`;
          const dirWord = delta > 0 ? 'raises' : 'lowers';
          const cleanMech = targetMech.replace('_Half', ' ½').replace('_Full', ' Full');

          allCandidates.push({
            module: 'Copedent Changer & Split Mechanics',
            moduleId: 'copedent-mech',
            signatureKey: `copedent-mech:${copedentFp}:${targetMech}:S${targetStrIdx + 1}:F${pickedFret}`,
            boardType: 'copedent-mech',
            category: 'copedent',
            preferFlats: Note.globalPreferFlats || isSmartFlatKey(bentName, 'M'),
            type: 'mc',
            targetStringIdx: targetStrIdx,
            targetFret: pickedFret,
            mechKey: targetMech,
            requiredMechs: [targetMech],
            prompt: `Engage Pull for String ${targetStrIdx + 1} @ Fret ${pickedFret}: ${openName} → ${bentName}`,
            answer: cleanMech,
            options: activeMechsPool,
            explanation: `On ${currentNeck.toUpperCase()} at Fret ${pickedFret}, ${cleanMech} ${dirWord} String ${targetStrIdx + 1} (${openWithOct} → ${bentWithOct}).`,
            previewNote: bentNote,
            previewStartNote: openNote,
            challengeSpecs: {
              actionLabel: 'ENGAGE COPEDENT PEDAL OR LEVER',
              heroToken: `${openName}  ──▶  ${bentName}`,
              secondaryToken: `STRING ${targetStrIdx + 1} @ FRET ${pickedFret}`,
              pills: [
                { label: 'SHIFT', value: `${delta > 0 ? '+' : ''}${delta} st (${delta > 0 ? 'Raise' : 'Lower'})`, tone: 'brass' },
                { label: 'NECK', value: currentNeck.toUpperCase(), tone: 'sky' }
              ]
            }
          });
        });
      });
    } else if (mod === 'name-that-interval') {
      const intervalCandidates = generateNameThatIntervalCandidates({
        psg,
        currentNeck,
        difficulty: gripDifficulty as TrainerIntervalDifficultyLevel,
        maxFret,
        variantMode: intervalVariantMode
      });
      const fallbackIntervalOptions = INTERVAL_TYPE_WHEEL_ITEMS.slice(0, 8).map(
        it => `${it.defaultQuality === 'P' ? 'Perfect' : 'Major'} ${it.wheelLabel}`
      );

      intervalCandidates.forEach(cand => {
        const isBand = cand.variant === 'band_chord' && Boolean(cand.bandChordSymbol);
        const isSingleTargetBand = isBand && cand.nodeA.stringIdx < 0;
        const dyadSequenceNotes = isSingleTargetBand
          ? [{ midi: cand.nodeB.midi, delaySec: 0, durationSec: 1.05 }]
          : [
              { midi: cand.nodeA.midi, delaySec: 0, durationSec: 0.95 },
              { midi: cand.nodeB.midi, delaySec: 0.04, durationSec: 0.95 },
              { midi: cand.nodeA.midi, delaySec: 0.65, durationSec: 0.5 },
              { midi: cand.nodeB.midi, delaySec: 1.05, durationSec: 0.65 }
            ];
        const spanText = isSingleTargetBand
          ? `S${cand.nodeB.stringIdx + 1} @ Fret ${cand.nodeB.fret}`
          : cand.nodeA.fret === cand.nodeB.fret
          ? `S${cand.nodeA.stringIdx + 1} ↔ S${cand.nodeB.stringIdx + 1} @ Fret ${cand.nodeA.fret}`
          : `S${cand.nodeA.stringIdx + 1}@Fr ${cand.nodeA.fret} ↔ S${cand.nodeB.stringIdx + 1}@Fr ${cand.nodeB.fret}`;
        const keyCtxRoot = normalizeCanonicalRoot(
          cand.bandChordRoot || cand.nodeA.noteName || 'C',
          cand.bandChordQuality || 'M'
        );

        allCandidates.push({
          module: 'Name That Interval (2-Node & Band Context)',
          moduleId: 'name-that-interval',
          signatureKey: cand.signatureKey,
          boardType: 'interval-wheels',
          category: 'harmony',
          preferFlats: isSmartFlatKey(keyCtxRoot, cand.bandChordQuality || 'M'),
          type: 'name-that-interval',
          prompt: cand.prompt,
          targetFret: cand.centerFret,
          requiredMechs: cand.mechList,
          intervalDifficulty: cand.difficulty,
          intervalVariant: cand.variant,
          bandChordSymbol: cand.bandChordSymbol,
          bandChordRoot: cand.bandChordRoot,
          bandChordQuality: cand.bandChordQuality,
          bandChordNotesData: cand.bandChordNotesData,
          bandChordMask: cand.bandChordMask,
          intervalNodeA: cand.nodeA,
          intervalNodeB: cand.nodeB,
          intervalSemitones: cand.semitones,
          acceptedIntervalIdentities: cand.acceptedIdentities,
          answer: cand.targetDisplaySymbol,
          options: fallbackIntervalOptions,
          explanation: cand.explanation,
          earSequenceNotes: dyadSequenceNotes,
          challengeSpecs: {
            actionLabel: isBand ? 'INTERVAL OVER BAND CHORD' : 'NAME FRETBOARD INTERVAL',
            heroToken: isBand ? `BAND [ ${cand.bandChordSymbol} ]` : spanText,
            secondaryToken: isBand ? spanText : undefined,
            pills: [
              { label: 'LEVEL', value: `Lv ${cand.difficulty}`, tone: 'sky' },
              { label: 'PULLS', value: cand.mechLabel, tone: cand.mechList.length > 0 ? 'brass' : 'neutral' }
            ]
          }
        });
      });
    } else if (mod === 'grip-anatomy') {
      const roots = shuffleArray([...CHROMATIC_SMART]);
      const quals = ['M', 'm', 'dom7', 'M7', 'm7', '6'];
      roots.forEach((rawRoot, rIdx) => {
        const qual = quals[(rIdx + Math.floor(Math.random() * quals.length)) % quals.length];
        const root = normalizeCanonicalRoot(rawRoot, qual);
        const useFlats = isSmartFlatKey(root, qual);
        const chord = new Chord(root, qual, 'any');
        const grips = findChordPositions(chord, psg, false);
        if (grips.length > 0) {
          const g = grips[Math.floor(Math.random() * Math.min(6, grips.length))];
          const activeStrings = g.strings.map((r, i) => (r ? i : -1)).filter(i => i !== -1);
          activeStrings.forEach(targetS => {
            const roleCode = String(g.strings[targetS]);
            const ansName = FUNCTION_NAMES[roleCode] || 'Root';
            const acceptedRoleIntervals = resolveAcceptedIntervalIdentitiesForRoleCode(roleCode);
            const primaryRoleInterval = acceptedRoleIntervals[0];
            const rootS = activeStrings.find(s => String(g.strings[s]) === 'R') ?? activeStrings[0];
            const targetNoteObj = g.notesData?.[targetS]?.note;
            const rootNoteObj = g.notesData?.[rootS]?.note;
            const targetNoteSpelled = targetNoteObj
              ? spellMidiForKey(targetNoteObj.num, root, qual, true)
              : '';
            allCandidates.push({
              module: 'Grip Voicing Anatomy',
              moduleId: 'grip-anatomy',
              signatureKey: `grip-anatomy:${copedentFp}:${chord.name}:F${g.fret}:S${targetS + 1}`,
              boardType: 'interval-wheels',
              category: 'harmony',
              preferFlats: useFlats,
              type: 'grip-diagram',
              prompt: `Role of String ${targetS + 1} in [ ${chord.name} ] @ Fret ${g.fret}`,
              grip: g,
              targetStringIdx: targetS,
              targetFret: g.fret,
              requiredMechs: g.mechList || [],
              answer: primaryRoleInterval?.displayName || ansName,
              options: HARMONY_ROLE_BOARD_OPTIONS,
              explanation: `On ${currentNeck.toUpperCase()} at Fret ${g.fret} (${g.mechLabel}), String ${targetS + 1} sounds ${targetNoteSpelled}, which is the ${primaryRoleInterval?.displayName || ansName} (${roleCode}) of ${chord.name}.`,
              bandChordSymbol: chord.name,
              bandChordRoot: root,
              bandChordQuality: qual,
              intervalDifficulty: 3,
              acceptedIntervalIdentities: acceptedRoleIntervals,
              intervalNodeA: rootNoteObj
                ? {
                    stringIdx: rootS,
                    fret: g.stringFrets?.[rootS] ?? g.fret,
                    midi: rootNoteObj.num,
                    noteName: spellPitchClassForKey(rootNoteObj.getPitchClass(), root, qual),
                    noteNameWithOctave: spellMidiForKey(rootNoteObj.num, root, qual, true)
                  }
                : undefined,
              intervalNodeB: targetNoteObj
                ? {
                    stringIdx: targetS,
                    fret: g.stringFrets?.[targetS] ?? g.fret,
                    midi: targetNoteObj.num,
                    noteName: spellPitchClassForKey(targetNoteObj.getPitchClass(), root, qual),
                    noteNameWithOctave: spellMidiForKey(targetNoteObj.num, root, qual, true)
                  }
                : undefined,
              strumNotesData: g.notesData,
              strumMask: g.strings,
              challengeSpecs: {
                actionLabel: 'IDENTIFY CHORD TONE FUNCTION',
                heroToken: `STRING ${targetS + 1}  IN  [ ${chord.name} ]`,
                pills: [
                  { label: 'FRET', value: `Fret ${g.fret}`, tone: 'sky' },
                  { label: 'PULLS', value: g.mechLabel || 'Open', tone: (g.mechList?.length || 0) > 0 ? 'brass' : 'neutral' }
                ]
              }
            });
          });
        }
      });
    } else if (mod === 'grip-chord-id') {
      const gripCandidates = generateGripChordIdCandidates({
        psg,
        currentNeck,
        difficulty: gripDifficulty,
        maxFret
      });
      const wheelQualOptions = getQualitiesForDifficulty(gripDifficulty, true).map(q => `C ${q.wheelLabel}`);
      const fallbackOptions =
        wheelQualOptions.length >= 6 ? wheelQualOptions : ['C Maj', 'C m', 'C 7', 'C Maj7', 'C m7', 'C 6'];

      gripCandidates.forEach(cand => {
        allCandidates.push({
          module: 'Grip Chord ID (Name That Grip)',
          moduleId: 'grip-chord-id',
          signatureKey: cand.signatureKey,
          boardType: 'grip-chord-wheels',
          category: 'harmony',
          preferFlats: isSmartFlatKey(cand.targetRoot, cand.targetQuality),
          type: 'grip-chord-id',
          prompt: cand.prompt,
          targetFret: cand.fret,
          requiredMechs: cand.mechList,
          grip: cand.grip,
          gripDifficulty: cand.difficulty,
          bassRootNote: cand.bassRootNote,
          bassMidi: cand.bassMidi,
          acceptedIdentities: cand.acceptedIdentities,
          answer: cand.targetDisplaySymbol,
          options: fallbackOptions,
          explanation: cand.explanation,
          strumNotesData: cand.grip.notesData,
          strumMask: cand.grip.strings,
          challengeSpecs: {
            actionLabel: cand.bassRootNote
              ? 'UPPER STRUCTURE OVER BAND BASS'
              : 'NAME HIGHLIGHTED FRETBOARD GRIP',
            heroToken: cand.bassRootNote
              ? `BAND BASS: [ ${cand.bassRootNote} ]  +  STEEL GRIP @ FR ${cand.fret}`
              : `FRET ${cand.fret}  ·  [ ? CHORD ]`,
            secondaryToken: cand.bassRootNote
              ? `Bass player holds ${cand.bassRootNote} — name the resulting ${cand.bassRootNote} chord`
              : undefined,
            pills: [
              ...(cand.bassRootNote
                ? [{ label: 'BASS LOCK', value: `${cand.bassRootNote} Root`, tone: 'brass' as const }]
                : []),
              { label: 'STRINGS', value: `S${cand.stringIndices.map(s => s + 1).join('·')}`, tone: 'sky' },
              { label: 'PULLS', value: cand.mechLabel, tone: cand.mechList.length > 0 ? 'brass' : 'neutral' }
            ]
          }
        });
      });
    } else if (mod === 'chord-input') {
      const chordInputTier = Math.min(3, Math.max(1, gripDifficulty)) as 1 | 2 | 3;
      const chordInputCandidates = generateChordInputCandidates({
        psg,
        currentNeck,
        difficulty: chordInputTier,
        maxFret
      });

      chordInputCandidates.forEach(cand => {
        const strGroupIndices = cand.targetStringIndices || undefined;
        const strGroupLabel = strGroupIndices
          ? `Strings ${strGroupIndices.map(s => s + 1).join(' · ')}`
          : undefined;
        const activeCanonicalCount = cand.canonicalGrip.strings.filter(Boolean).length;

        allCandidates.push({
          module: 'Chord Input (Construct Chord on Neck)',
          moduleId: 'chord-input',
          signatureKey: cand.signatureKey,
          boardType: 'chord-input',
          category: 'harmony',
          preferFlats: isSmartFlatKey(cand.targetRoot, cand.targetQuality),
          type: 'chord-input',
          prompt: cand.prompt,
          targetFret: cand.canonicalGrip.fret,
          requiredMechs: cand.canonicalGrip.mechList || [],
          grip: cand.canonicalGrip,
          chordInputRoot: cand.targetRoot,
          chordInputType: cand.targetQuality,
          chordInputSymbol: cand.targetDisplaySymbol,
          chordInputRequiredNotes: Math.max(3, activeCanonicalCount),
          targetStringGroupIndices: strGroupIndices,
          targetStringGroupLabel: strGroupLabel,
          answer: `${cand.targetDisplaySymbol} (Fret ${cand.canonicalGrip.fret} · ${cand.canonicalGrip.mechLabel})`,
          options: [],
          explanation: cand.explanation,
          strumNotesData: cand.canonicalGrip.notesData,
          strumMask: cand.canonicalGrip.strings,
          challengeSpecs: {
            actionLabel: 'CONSTRUCT VOICING ON NECK',
            heroToken: cand.targetDisplaySymbol,
            secondaryToken: strGroupLabel ? `ON ${strGroupLabel.toUpperCase()}` : 'ANY 3+ STRINGS',
            pills: [
              { label: 'MIN VOICES', value: `${Math.max(3, activeCanonicalCount)} Notes`, tone: 'sky' },
              { label: 'NECK', value: currentNeck.toUpperCase(), tone: 'brass' }
            ]
          }
        });
      });
    } else if (mod === 'pedal-pivot') {
      const viablePivots = generateViableSameFretPivotCandidates({ psg, maxFret });
      const pivotOptionPool = Array.from(
        new Set([...activeMechsPool, ...viablePivots.map(p => p.targetMechLabel)])
      );

      viablePivots.forEach(cand => {
        allCandidates.push({
          module: 'Same-Fret Voice-Leading Pivot',
          moduleId: 'pedal-pivot',
          signatureKey: cand.signatureKey,
          boardType: 'copedent-mech',
          category: 'harmony',
          type: 'mc',
          targetFret: cand.fret,
          requiredMechs: cand.targetMechs,
          pivotChordRoot: cand.targetChordRoot,
          pivotChordQuality: cand.targetChordQuality,
          startingGrip: cand.startingGrip,
          grip: cand.targetGrip,
          prompt: cand.prompt,
          answer: cand.targetMechLabel,
          options:
            cand.options && cand.options.length >= 6
              ? cand.options
              : pivotOptionPool.length >= 6
              ? pivotOptionPool
              : [...pivotOptionPool, 'A + B', 'B + C', 'A + LKL', 'B + LKR', 'P5 + P6', 'P6 + P7'].slice(
                  0,
                  Math.max(6, pivotOptionPool.length)
                ),
          explanation: cand.explanation,
          strumNotesData: cand.targetGrip.notesData,
          strumMask: cand.targetGrip.strings,
          challengeSpecs: {
            actionLabel: 'STATIONARY VOICE-LEADING PIVOT',
            heroToken: `${cand.startingChordName}  ──▶  ${cand.targetChordName}`,
            secondaryToken: `BAR STATIONARY @ FRET ${cand.fret}`,
            pills: [
              { label: 'STRINGS', value: `S${cand.stringIndices.map(s => s + 1).join('·')}`, tone: 'sky' },
              { label: 'START', value: cand.startingMechLabel, tone: 'neutral' }
            ]
          }
        });
      });
    } else if (mod === 'staff-sightread') {
      const dynamicPositions = buildDynamicStaffSightreadPositions(psg, maxFret);
      const allPosOptions = dynamicPositions.map(p => p.label);
      dynamicPositions.forEach((pos, idx) => {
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

        const allMatchingOpenPositions = findAllFretboardPositionsForMidi(psg, targetNote.num, maxFret, false);
        const equivLabels = allMatchingOpenPositions.map(p => p.label).filter(lbl => lbl !== pos.label);
        const equivSummary = equivLabels.length > 0 ? ` (Also valid at ${equivLabels.slice(0, 4).join(', ')})` : '';

        allCandidates.push({
          module: 'Standard Staff to Pedal Steel Tab',
          moduleId: 'staff-sightread',
          signatureKey: `staff-sightread:${copedentFp}:${pos.label}:${idx}`,
          boardType: 'staff-position',
          category: 'notation',
          type: 'staff-sightread',
          targetStringIdx: pos.strIdx,
          targetFret: pos.fret,
          mechKey: hasMech && pos.mech ? pos.mech : null,
          requiredMechs: hasMech && pos.mech ? [pos.mech] : [],
          targetMidi: targetNote.num,
          prompt: `Sight-Read Engraved Note on ${currentNeck.toUpperCase()} (${pos.label.replace(/•.*$/, '').trim()} · Fr ${pos.fret})`,
          answer: pos.label,
          options: allPosOptions,
          explanation: `On ${currentNeck.toUpperCase()}, the engraved note is ${targetNote.getNameWithOctave()} (MIDI ${targetNote.num}), playable at ${pos.label}${equivSummary}.`,
          previewNote: targetNote,
          staffSteps,
          staffClef: 'grand',
          challengeSpecs: {
            actionLabel: 'SIGHT-READ STAFF TO FRETBOARD',
            heroToken: 'LOCATE ENGRAVED PITCH',
            pills: [
              { label: 'NECK', value: currentNeck.toUpperCase(), tone: 'brass' },
              { label: 'INPUT', value: 'Click Any Valid Fret Cell', tone: 'sky' }
            ]
          }
        });
      });
    } else if (mod === 'fretboard-math' && rawActiveMechs.length > 0) {
      // Tier 5: Multi-Step Fretboard Math & Half-Pedal Chain Simulations
      const anchorFrets = [3, 5, 7, 8, 10].filter(f => f <= maxFret);
      const slideDeltas = [-2, -1, +1, +2, +3];
      rawActiveMechs.slice(0, 6).forEach((mech, mIdx) => {
        const pulls = psg.pedals[mech];
        const changedStrs = pulls.map((v, i) => (v !== 0 ? i : -1)).filter(i => i !== -1);
        changedStrs.slice(0, 3).forEach((sIdx, sOrder) => {
          const baseFret = anchorFrets[(mIdx + sOrder) % Math.max(1, anchorFrets.length)] ?? 3;
          const deltaFret = slideDeltas[(mIdx + sIdx) % slideDeltas.length];
          const destFret = Math.max(0, Math.min(maxFret, baseFret + deltaFret));
          const isHalfStop = sOrder === 2 && Math.abs(pulls[sIdx]) >= 2;
          const openStart = psg.getNoteAt(sIdx, baseFret).openFretNote;
          const tempPsg = psg.getCopy();
          tempPsg.applyActuatedState({ [mech]: true });
          const destOpen = tempPsg.getNoteAt(sIdx, destFret).openFretNote;
          const pullSemis = isHalfStop ? Math.round(pulls[sIdx] * 0.5) : pulls[sIdx];
          if (!openStart || !destOpen) return;
          const finalNote = destOpen.addHalfSteps(pullSemis);
          const cleanMech = mech.replace('_Half', ' ½').replace('_Full', ' Full');
          const pullLabel = isHalfStop ? `${cleanMech} (Half-Stop)` : `${cleanMech} (Full)`;
          const slideText = deltaFret >= 0 ? `slide +${deltaFret}` : `slide ${deltaFret}`;
          const useFlats = Note.globalPreferFlats;
          const chromaticBoard = useFlats ? [...CHROMATIC_FLAT] : [...CHROMATIC_SMART];
          const openStartName = chromaticBoard[openStart.getPitchClass()];
          const destOpenName = chromaticBoard[destOpen.getPitchClass()];
          const finalName = chromaticBoard[finalNote.getPitchClass()];
          const finalOctave = Math.floor(finalNote.num / 12) - 1;

          allCandidates.push({
            module: 'Fretboard Math & Bar Transformation Chains',
            moduleId: 'fretboard-math',
            signatureKey: `fretboard-math:${copedentFp}:S${sIdx + 1}:F${baseFret}:${deltaFret}:${mech}:${isHalfStop ? 'h' : 'f'}`,
            boardType: 'chromatic',
            category: 'copedent',
            preferFlats: useFlats,
            type: 'chromatic-pad',
            targetStringIdx: sIdx,
            targetFret: destFret,
            mechKey: mech,
            requiredMechs: isHalfStop ? [] : [mech],
            targetMidi: finalNote.num,
            prompt: `Chain Math: S${sIdx + 1} @ Fret ${baseFret} → ${slideText} frets → engage ${pullLabel}`,
            answer: finalName,
            options: chromaticBoard,
            explanation: `Start S${sIdx + 1} Open @ Fr ${baseFret} (${openStartName}) → Fret ${destFret} Open (${destOpenName}) → apply ${pullLabel} (${pullSemis > 0 ? '+' : ''}${pullSemis} st) = ${finalName}${finalOctave}.`,
            previewNote: finalNote,
            previewStartNote: openStart,
            challengeSpecs: {
              actionLabel: 'SOLVE MENTAL NECK CHAIN',
              heroToken: `S${sIdx + 1} @ Fr ${baseFret}  ──▶  ${slideText.toUpperCase()} + ${cleanMech}`,
              pills: [
                { label: 'PULL DEPTH', value: isHalfStop ? 'Half-Pedal (½)' : 'Full Stop', tone: 'brass' },
                { label: 'NECK', value: currentNeck.toUpperCase(), tone: 'sky' }
              ]
            }
          });
        });
      });
    } else if (mod === 'book-closed-nns') {
      // Tier 5: Book-Closed NNS Chunks + 3rd↔7th Guide-Tone Reasoning
      NNS_CHUNKS_V2.forEach((chunk, cIdx) => {
        const kName = pickKeyForItem(cIdx);
        const kPc = Note.pitchClassFromName(kName);
        const tMidi = 60 + kPc;
        const romanTokens = chunk.steps.map(st =>
          st.romanNns.includes('b77')
            ? 'bVII'
            : st.romanNns.includes('4m')
            ? 'iv'
            : st.romanNns.includes('6m')
            ? 'vi'
            : st.romanNns.includes('2m')
            ? 'ii'
            : st.romanNns.includes('57')
            ? 'V'
            : st.romanNns.includes('4')
            ? 'IV'
            : 'I'
        );
        const voiceLed = buildVoiceLedProgressionVoicings(tMidi, romanTokens);
        const earSequenceNotes: { midi: number; delaySec: number; durationSec: number }[] = [];
        voiceLed.forEach((step, idx) => {
          step.allMidis.forEach((midi, vIdx) => {
            earSequenceNotes.push({
              midi,
              delaySec: idx * 0.72 + vIdx * 0.02,
              durationSec: 0.65
            });
          });
        });

        const tonicGrips = findChordPositions(new Chord(kName, 'M', 'any'), psg, false);
        allCandidates.push({
          module: 'Book-Closed NNS Guide-Tone Pockets',
          moduleId: 'book-closed-nns',
          signatureKey: `book-closed-nns:${chunk.id}:${kName}`,
          boardType: 'nns-progression',
          category: 'harmony',
          type: 'ear',
          prompt: `Identify Hidden NNS Chunk in Key of ${kName} (${chunk.steps.length} Bars)`,
          answer: chunk.label,
          options: NNS_CHUNKS_V2.map(c => c.label),
          explanation: `In ${kName}, that pocket progression was ${chunk.label}. Guide-tone lock: ${chunk.guideToneSummary}`,
          tonicMidi: tMidi,
          tonicLabel: `Tonic (${kName})`,
          grip: tonicGrips[0],
          earSequenceNotes,
          challengeSpecs: {
            actionLabel: 'BOOK-CLOSED NNS CHUNK ID',
            heroToken: `KEY OF ${kName} · ${chunk.steps.length}-BAR POCKET`,
            pills: [
              { label: 'GUIDE TONES', value: '3rd ↔ 7th Path', tone: 'brass' },
              { label: 'SYMBOLS', value: 'Hidden Until Answered', tone: 'sky' }
            ]
          }
        });
      });
    } else if (mod === 'etude-sightread') {
      // Tier 5: 4-Bar Procedural Sight-Reading Etudes with strict 2-take recycling cap
      for (let vIdx = 0; vIdx < 8; vIdx++) {
        const kName = pickKeyForItem(vIdx);
        const etude = generateSightReadingEtudeSteps(
          kName,
          Math.min(4, Math.max(1, gripDifficulty)) as 1 | 2 | 3 | 4,
          psg,
          excludedSightReadingHashes,
          vIdx * 7 + Math.floor(Math.random() * 13)
        );
        const landingStrIdx = Math.max(0, (etude.targetLandingState.activeStrings[0] || 5) - 1);
        const landingFret = etude.targetLandingState.fret;
        const landingMechs = etude.targetLandingState.activePedals.map(p => p.id);
        const tempPsg = psg.getCopy();
        const actMap: Record<string, boolean> = {};
        landingMechs.forEach(m => {
          actMap[m] = true;
        });
        tempPsg.applyActuatedState(actMap);
        const targetCell = tempPsg.getNoteAt(landingStrIdx, landingFret);
        const targetNote = targetCell.note || new Note(60);
        const mechStr = landingMechs.length > 0 ? `+${landingMechs.join('+')}` : 'Open';
        const answerLabel = `String ${landingStrIdx + 1} · Fret ${landingFret} (${mechStr})`;

        allCandidates.push({
          module: 'Unseen 4-Bar Etude Sight-Reading (2-Take Cap)',
          moduleId: 'etude-sightread',
          signatureKey: `etude-sightread:${copedentFp}:${etude.hash}`,
          boardType: 'staff-position',
          category: 'notation',
          type: 'staff-sightread',
          targetStringIdx: landingStrIdx,
          targetFret: landingFret,
          requiredMechs: landingMechs,
          targetMidi: targetNote.num,
          etudeHash: etude.hash,
          etudePreScanCue: `Pre-Scan: Key of ${kName} Major · ${etude.barsCount} Bars · Check pedals before clicking final Bar ${etude.barsCount} cell`,
          prompt: `Pre-Scan 4-Bar Etude in ${kName} & Locate Final Landing Pitch`,
          answer: answerLabel,
          options: [
            answerLabel,
            `String ${landingStrIdx + 1} · Fret ${(landingFret + 2) % 12} (Open)`,
            `String ${((landingStrIdx + 1) % psg.notes.length) + 1} · Fret ${landingFret} (Open)`,
            `String ${landingStrIdx + 1} · Fret ${Math.max(0, landingFret - 1)} (+A)`
          ],
          explanation: `${etude.performanceCueSummary} (Sounding landing tone: ${etude.targetLandingNote}). Retired after 2 takes to keep reading fresh.`,
          previewNote: targetNote,
          staffSteps: etude.steps,
          staffClef: 'treble',
          challengeSpecs: {
            actionLabel: 'SIGHT-READ UNSEEN 4-BAR PHRASE',
            heroToken: `${etude.barsCount}-BAR ETUDE · KEY OF ${kName}`,
            pills: [
              { label: '2-TAKE CAP', value: 'Unseen Score', tone: 'brass' },
              { label: 'TASK', value: 'Locate Final Tone', tone: 'sky' }
            ]
          }
        });
      }
    } else if (mod === 'rhythmic-gears') {
      // Tier 5: Bergonzi "Switching Gears" Subdivision Reflex
      RHYTHMIC_GEAR_SPECS.forEach((gear, gIdx) => {
        const kName = pickKeyForItem(gIdx);
        const kPc = Note.pitchClassFromName(kName);
        const tMidi = 60 + kPc;
        const beatSec = 0.54; // ~111 BPM
        const earSequenceNotes: { midi: number; delaySec: number; durationSec: number }[] = [];

        // 1-bar quarter click reference (hi-hat/woodblock pitch C6)
        for (let b = 0; b < 4; b++) {
          earSequenceNotes.push({
            midi: b === 0 ? 91 : 84,
            delaySec: b * beatSec,
            durationSec: 0.08
          });
        }

        // Bar 2: Steel pocket motif in the target rhythmic gear over 2 beats
        const stepDur = beatSec / gear.notesPerBeat;
        const notesCount = Math.min(gear.notesInBar.length, Math.max(3, Math.round(gear.notesPerBeat * 2)));
        for (let i = 0; i < notesCount; i++) {
          earSequenceNotes.push({
            midi: tMidi + gear.notesInBar[i % gear.notesInBar.length],
            delaySec: 4 * beatSec + i * stepDur,
            durationSec: Math.max(0.11, stepDur * 0.85)
          });
        }

        allCandidates.push({
          module: 'Bergonzi "Switching Gears" Subdivision Reflex',
          moduleId: 'rhythmic-gears',
          signatureKey: `rhythmic-gears:${gear.id}:${kName}`,
          boardType: 'concept-board',
          category: 'fretboard',
          type: 'ear',
          prompt: `Hear 4-Beat Count-Off → Identify Bar 2 Subdivision Feeling in ${kName}`,
          answer: gear.label,
          options: RHYTHMIC_GEAR_SPECS.map(g => g.label),
          explanation: `Bar 2 shifted into ${gear.label} — ${gear.desc}.`,
          tonicMidi: tMidi,
          tonicLabel: `Pocket Key (${kName})`,
          earSequenceNotes,
          challengeSpecs: {
            actionLabel: 'IDENTIFY RHYTHMIC GEAR SHIFT',
            heroToken: `4-BEAT PULSE ──▶ BAR 2 [ ? ]`,
            pills: [
              { label: 'PULSE', value: '111 BPM', tone: 'brass' },
              { label: 'FOCUS', value: 'Notes Per Beat', tone: 'sky' }
            ]
          }
        });
      });
    }
  }

  const uniqueBySig = new Map<string, QuizQuestion>();
  for (const q of allCandidates) {
    const sig = q.signatureKey || `${q.module}:${q.prompt}:${q.answer}:${q.targetStringIdx ?? ''}:${q.targetFret ?? ''}`;
    if (!uniqueBySig.has(sig)) {
      uniqueBySig.set(sig, q);
    }
  }

  const uniquePool = Array.from(uniqueBySig.values());
  const failedTier = shuffleArray(uniquePool.filter(q => q.signatureKey && failedSignatures.has(q.signatureKey)));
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

  const prioritizedPool = [...failedTier, ...unencounteredTier, ...masteredTier];
  const byModule = new Map<string, QuizQuestion[]>();
  for (const q of prioritizedPool) {
    const bucketKey = q.moduleId || q.module;
    const list = byModule.get(bucketKey) || [];
    list.push(q);
    byModule.set(bucketKey, list);
  }

  // Interleave dyad vs band_chord variants evenly inside name-that-interval so neither sub-variant floods
  const intervalBucket = byModule.get('name-that-interval');
  if (intervalBucket && intervalBucket.length > 1) {
    const dyads = intervalBucket.filter(q => q.intervalVariant !== 'band_chord');
    const bandChords = intervalBucket.filter(q => q.intervalVariant === 'band_chord');
    if (dyads.length > 0 && bandChords.length > 0) {
      const mergedIntervals: QuizQuestion[] = [];
      let di = 0;
      let bi = 0;
      const bandFirst = Math.random() < 0.5;
      while (di < dyads.length || bi < bandChords.length) {
        if (bandFirst) {
          if (bi < bandChords.length) mergedIntervals.push(bandChords[bi++]);
          if (di < dyads.length) mergedIntervals.push(dyads[di++]);
        } else {
          if (di < dyads.length) mergedIntervals.push(dyads[di++]);
          if (bi < bandChords.length) mergedIntervals.push(bandChords[bi++]);
        }
      }
      byModule.set('name-that-interval', mergedIntervals);
    }
  }

  const allModKeys = shuffleArray(Array.from(byModule.keys()));
  const weakSpotSet = new Set(weakSpotModuleIds);
  const weakModKeys = allModKeys.filter(k => weakSpotSet.has(k));

  const selected: QuizQuestion[] = [];
  const seenPrompts = new Set<string>();
  const seenSigs = new Set<string>();

  const pullNextFromBucket = (modKey: string, allowDuplicatePrompt = false): QuizQuestion | null => {
    const bucket = byModule.get(modKey);
    if (!bucket || bucket.length === 0) return null;
    for (let i = 0; i < bucket.length; i++) {
      const cand = bucket[i];
      const sig =
        cand.signatureKey ||
        `${modKey}:${cand.prompt}:${cand.answer}:${cand.targetStringIdx ?? ''}:${cand.targetFret ?? ''}`;
      const promptKey = `${modKey}::${cand.prompt}::${cand.answer}`;
      if (seenSigs.has(sig)) continue;
      if (!allowDuplicatePrompt && seenPrompts.has(promptKey)) continue;
      bucket.splice(i, 1);
      seenSigs.add(sig);
      seenPrompts.add(promptKey);
      return cand;
    }
    if (allowDuplicatePrompt && bucket.length > 0) {
      return bucket.shift() || null;
    }
    return null;
  };

  // Cap weak-spot priority boost at ~30% of queue when multiple modules are active
  if (allModKeys.length > 1 && weakModKeys.length > 0 && count >= 3) {
    const weakBudget = Math.min(Math.max(1, Math.round(count * 0.3)), count - 1);
    let weakIdx = 0;
    let guard = 0;
    while (selected.length < weakBudget && guard < weakModKeys.length * 4) {
      guard++;
      const modKey = weakModKeys[weakIdx % weakModKeys.length];
      weakIdx++;
      const picked = pullNextFromBucket(modKey, false);
      if (picked) {
        selected.push(picked);
      }
    }
  }

  // Stratified round-robin across all active modules so no high-volume module floods the session
  while (selected.length < count) {
    let addedInPass = false;
    const passOrder = shuffleArray([...allModKeys]);
    for (const modKey of passOrder) {
      if (selected.length >= count) break;
      const picked = pullNextFromBucket(modKey, false);
      if (picked) {
        selected.push(picked);
        addedInPass = true;
      }
    }
    if (!addedInPass) break;
  }

  // Fallback if unique prompt pool was smaller than requested count (e.g., single-module long blitz)
  if (selected.length < count) {
    while (selected.length < count) {
      let addedInPass = false;
      for (const modKey of allModKeys) {
        if (selected.length >= count) break;
        const picked = pullNextFromBucket(modKey, true);
        if (picked) {
          selected.push(picked);
          addedInPass = true;
        }
      }
      if (!addedInPass) break;
    }
  }

  return shuffleArray(selected);
}
