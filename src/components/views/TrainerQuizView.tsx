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
import {
  soundEngine,
  TIMBRE_PROFILES_META,
  TimbreProfileId,
  AutoRotateTimbreMode,
  SustainMode
} from '../../services/soundEngine';
import { StandardStaffEngraver } from '../StandardStaffEngraver';
import { convertTabStepsToEngravedBeats } from '../../utils/notationEngravingEngine';
import { Star, Check, X, RotateCcw, Timer, Volume2, Sparkles, SlidersHorizontal } from 'lucide-react';
import { validateSameFretVoiceLeadingPivot } from '../../utils/ProceduralQuizEngine';
import { showStudioToast } from '../../utils/studioToast';
import { useStudioActionRegistry } from '../../contexts/StudioContexts';
import { useViewportClampedPopover } from '../../utils/popoverPosition';
import {
  TrainerGripDifficultyLevel,
  TrainerIntervalDifficultyLevel,
  TrainerChordQualityId,
  computeCopedentFingerprint,
  generateGripChordIdCandidates,
  generateNameThatIntervalCandidates,
  generateViableSameFretPivotCandidates,
  validateGripChordAnswer,
  validateTrainerIntervalAnswer,
  getQualitiesForDifficulty,
  INTERVAL_TYPE_WHEEL_ITEMS,
  resolveAcceptedIntervalIdentities,
  resolveAcceptedIntervalIdentitiesForRoleCode,
  resolveAcceptedGripIdentities,
  formatTrainerChordSymbol,
  cssRoleFromSemitones,
  createIntervalRevealMusicalObject,
  createChordRevealMusicalObject,
  createPitchRevealMusicalObject,
  createScaleRevealMusicalObject,
  generateChordInputCandidates,
  validateChordInputSubmission,
  validateTrainerSingleNoteAnswer,
  validateStaffSightreadSubmission,
  findAllFretboardPositionsForMidi,
  pickNonRepeatingQuestion,
  QuestionHistoryState
} from '../../utils/trainerGripEngine';
import { TrainerChordWheelsDeck } from '../TrainerChordWheelsDeck';
import { TrainerIntervalWheelsDeck } from '../TrainerIntervalWheelsDeck';
import { TrainerNoteWheelsDeck } from '../TrainerNoteWheelsDeck';
import {
  NotationSystemId,
  EarDrillEngineId,
  computeStreakMultiplier,
  evaluateDrillAttemptStars
} from '../../utils/earTrainingCurriculumEngine';
import { TrainerEarModeWorkspace } from '../TrainerEarModeWorkspace';
import { TrainerMasteryBar } from '../TrainerMasteryBar';
import {
  TrainerGamificationProfile,
  WeakSpotRecord,
  loadGamificationProfile,
  saveGamificationProfile,
  resetGamificationProfile,
  computeQuestionXpGain,
  computeRoundCompletionBonusXp,
  recordPracticeActivityForDate,
  recordConceptAttempt
} from '../../utils/trainerGamificationEngine';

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
  onSessionActiveChange?: (active: boolean) => void;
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
  // Track A: Pedal Steel Applied Studies (7 Interactive Fretboard & Pedal Bay Drills)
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

  // Track B: Functional Ear Training Curriculum (8 Modules)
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
    sourceMode: 'Audio Engine & Changer Gliss',
    desc: 'Identify ascending, descending, harmonic, and pedal-gliss intervals across the full 12-Interval Board'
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

const ALL_MODULE_IDS = TRAINER_MODULES_META.map(m => m.id);
const APPLIED_STUDIES_MODULE_IDS = TRAINER_MODULES_META.filter(
  m => m.curriculumGroup === 'pedal_steel_applied'
).map(m => m.id);
const FUNCTIONAL_EAR_MODULE_IDS = TRAINER_MODULES_META.filter(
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
  {
    id: 'maj_top_3',
    label: 'Major 3rd (Degree 3) in Top Lead Voice',
    chordIntervals: [0, 7, 12],
    melodyOffsetSemitones: 16
  },
  {
    id: 'maj_top_5',
    label: 'Perfect 5th (Degree 5) in Top Lead Voice',
    chordIntervals: [0, 4, 12],
    melodyOffsetSemitones: 19
  },
  {
    id: 'maj_top_1',
    label: 'Root / Tonic (Degree 1) in Top Lead Voice',
    chordIntervals: [0, 4, 7],
    melodyOffsetSemitones: 12
  },
  {
    id: 'maj_top_6',
    label: 'Major 6th (Degree 6) Country Color Tone on Top',
    chordIntervals: [0, 4, 7],
    melodyOffsetSemitones: 21
  },
  {
    id: 'maj_top_7',
    label: 'Major 7th (Degree 7) Lush Canopy Tone on Top',
    chordIntervals: [0, 4, 7],
    melodyOffsetSemitones: 23
  },
  {
    id: 'dom_top_b7',
    label: 'Flat-7th (Degree b7) Dominant Blues Tone on Top',
    chordIntervals: [0, 4, 7],
    melodyOffsetSemitones: 22
  },
  {
    id: 'maj_top_9',
    label: 'Major 9th / 2nd (Degree 2) Suspended/Add9 Lead on Top',
    chordIntervals: [0, 4, 7],
    melodyOffsetSemitones: 14
  },
  {
    id: 'min_top_b3',
    label: 'Minor 3rd (Degree b3) Minor Lead Voice on Top',
    chordIntervals: [0, 7, 12],
    melodyOffsetSemitones: 15
  }
];

export const TRIAD_INVERSION_CATALOG = [
  {
    id: 'maj_root',
    label: 'Major Triad — Root Position (1–3–5 • Root in Bass)',
    intervals: [0, 4, 7]
  },
  {
    id: 'maj_first',
    label: 'Major Triad — 1st Inversion (3–5–1 • 3rd in Bass)',
    intervals: [4, 7, 12]
  },
  {
    id: 'maj_second',
    label: 'Major Triad — 2nd Inversion (5–1–3 • 5th in Bass / Pedal A+B Shape)',
    intervals: [7, 12, 16]
  },
  {
    id: 'min_root',
    label: 'Minor Triad — Root Position (1–b3–5 • Root in Bass)',
    intervals: [0, 3, 7]
  },
  {
    id: 'min_first',
    label: 'Minor Triad — 1st Inversion (b3–5–1 • b3rd in Bass)',
    intervals: [3, 7, 12]
  },
  {
    id: 'min_second',
    label: 'Minor Triad — 2nd Inversion (5–1–b3 • 5th in Bass)',
    intervals: [7, 12, 15]
  }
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

/**
 * Dynamically builds staff sight-reading fretboard positions specific to the active
 * neck (`psg.notes`) and active copedent (`psg.allMechanisms` & `psg.pedals`).
 */
function buildDynamicStaffSightreadPositions(
  psg: PedalSteelGuitar,
  maxFret: number
): {
  strIdx: number;
  fret: number;
  mech: string | null;
  label: string;
}[] {
  const numStrings = psg.notes.length;
  const activeMechs = psg.allMechanisms.filter(m => psg.pedals[m]?.some(v => v !== 0));
  const candidateStrings = Array.from({ length: numStrings }, (_, s) => s);
  const candidateFrets = [0, 1, 2, 3, 5, 7, 8, 10, 12, 14, 15].filter(f => f <= maxFret);

  const positions: {
    strIdx: number;
    fret: number;
    mech: string | null;
    label: string;
  }[] = [];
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

/**
 * Cadential Priming sequence builder.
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
 * `count` questions using an anti-repetition queue with spaced recall priority.
 */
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
    encounteredSignatures = new Set<string>()
  } = params;

  const activeMods = allowedMods.length > 0 ? allowedMods : ALL_MODULE_IDS;
  const copedentFp = computeCopedentFingerprint(psg, currentNeck);
  const activeMechsPool = psg.allMechanisms
    .filter(m => psg.pedals[m]?.some(v => v !== 0))
    .map(m => m.replace('_Half', ' ½').replace('_Full', ' Full'));
  const rawActiveMechs = psg.allMechanisms.filter(m => psg.pedals[m]?.some(v => v !== 0));

  const rovingKeys = shuffleArray([...CHROMATIC_SHARP]);
  const orderedKeysForPool =
    earTonicKey && earTonicKey !== 'random'
      ? [earTonicKey, ...rovingKeys.filter(k => k !== earTonicKey)]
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
        const targetNote = new Note(targetMidi);

        allCandidates.push({
          module: 'Ear: Functional Scale Degree ID (Cadence-Primed)',
          moduleId: 'ear-scale-degree',
          signatureKey: `ear-scale-degree:${picked.degree}:${kName}`,
          boardType: 'scale-degree',
          category: 'ear',
          type: 'ear',
          prompt: `Identify the Scale Degree in Key of ${kName}`,
          answer: picked.label,
          options: FUNCTIONAL_SCALE_DEGREES.map(d => d.label),
          explanation: `In the Key of ${kName}, the target pitch was ${targetNote.getNameWithOctave()}, which functions as ${picked.label}.`,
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
        const tonicGrip = tonicGrips[0];

        allCandidates.push({
          module: 'Ear: Functional Harmony & NNS Progression Drills',
          moduleId: 'ear-nns-function',
          signatureKey: `ear-nns-function:${mov.id}:${kName}`,
          boardType: 'nns-progression',
          category: 'ear',
          type: 'ear',
          prompt: `Identify the ${mov.chords.length}-Chord NNS Progression in Key of ${kName}`,
          answer: mov.label,
          options: FUNCTIONAL_NNS_MOVEMENTS.map(m => m.label),
          explanation: `In the Key of ${kName}, the chord progression followed ${mov.label}.`,
          tonicMidi: tMidi,
          tonicLabel: `Tonic (${kName})`,
          grip: tonicGrip,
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
          module: 'Ear: Triad Inversions & Pocket Grip Quality',
          moduleId: 'ear-triad-inversion',
          signatureKey: `ear-triad-inversion:${picked.id}:${kName}`,
          boardType: 'triad-inversion',
          category: 'ear',
          type: 'ear',
          prompt: `Identify 3-String Triad Quality & Inversion in ${kName}`,
          answer: picked.label,
          options: TRIAD_INVERSION_CATALOG.map(t => t.label),
          explanation: `That 3-string pocket voicing in ${kName} was ${picked.label}.`,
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
      const styles = ['Ascending Gliss', 'Descending', 'Harmonic Dyad'] as const;
      const intervalAnchorRoots = shuffleArray([...CHROMATIC_SHARP]);
      INTERVAL_CATALOG.forEach((picked, pIdx) => {
        const styleIdx = Math.floor(Math.random() * styles.length);
        const styleLabel = styles[styleIdx];
        const isDescending = styleLabel === 'Descending';
        const isHarmonic = styleLabel === 'Harmonic Dyad';
        const anchorRootName = intervalAnchorRoots[pIdx % intervalAnchorRoots.length];
        const anchorPc = Note.pitchClassFromName(anchorRootName);
        const baseMidi = 53 + anchorPc;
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
                startMidi: styleLabel === 'Ascending Gliss' ? baseMidi : undefined,
                delaySec: 0.6,
                durationSec: 0.75
              }
            ];

        const acceptedInt = resolveAcceptedIntervalIdentities(picked.semitones);
        const primaryInt = acceptedInt[0];
        const anchorName = baseNote.getName();

        allCandidates.push({
          module: 'Ear: Melodic, Harmonic & Bend Intervals',
          moduleId: 'ear-interval',
          signatureKey: `ear-interval:${picked.semitones}:${styleIdx}:${baseMidi}`,
          boardType: 'interval-wheels',
          category: 'ear',
          type: 'ear',
          prompt: `Identify ${styleLabel} Interval (Anchor: ${anchorName})`,
          answer: primaryInt?.displayName || picked.name,
          options: INTERVAL_CATALOG.map(i => i.name),
          explanation: `${baseNote.getNameWithOctave()} → ${secondNote.getNameWithOctave()} is a ${primaryInt?.displayName || picked.name} (${picked.semitones} semitones).`,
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
        M: 'Maj',
        m: 'm',
        dom7: '7',
        M7: 'Maj7',
        m7: 'm7',
        '6': '6',
        m7b5: 'm7b5',
        dim7: 'dim7',
        aug: 'aug'
      };
      const dictRoots = shuffleArray([...CHROMATIC_SHARP]);
      CHORD_QUALITY_BOARD_OPTIONS.forEach((qSpec, qIdx) => {
        const root = dictRoots[qIdx % dictRoots.length];
        const chord = new Chord(root, qSpec.key, 'any');
        const grips = findChordPositions(chord, psg, false);
        if (grips.length > 0) {
          const g = grips[Math.floor(Math.random() * Math.min(5, grips.length))];
          const rootMidi = 60 + Note.pitchClassFromName(root);
          const wheelQualId = qualKeyToWheelMap[qSpec.key] || 'Maj';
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
          module: 'Ear: Scale Modes & Melodic Dictation',
          moduleId: 'ear-scale-melody',
          signatureKey: `ear-scale-melody:${pattern.label}:${kName}`,
          boardType: 'melodic-contour',
          category: 'ear',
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
          module: 'Ear: Multi-Bar NNS Cadence & Turnaround ID',
          moduleId: 'ear-cadence',
          signatureKey: `ear-cadence:${cad.label}:${kName}`,
          boardType: 'cadence',
          category: 'ear',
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
      for (let sIdx = 0; sIdx < psg.notes.length; sIdx++) {
        const stringPullMechs = rawActiveMechs.filter(m => (psg.pedals[m]?.[sIdx] || 0) !== 0);
        for (const f of fretsToSample) {
          // Procedurally sample Open (~50%) or a pulled mechanism (~50%) without parity coupling
          const usePull = stringPullMechs.length > 0 && Math.random() < 0.48;
          const chosenMech = usePull
            ? stringPullMechs[Math.floor(Math.random() * stringPullMechs.length)]
            : null;
          const tempPsg = psg.getCopy();
          tempPsg.applyActuatedState(chosenMech ? { [chosenMech]: true } : {});
          const cellD = tempPsg.getNoteAt(sIdx, f);
          const ansNote = cellD.note!.getName();
          const mechShort = chosenMech
            ? `+${chosenMech.replace('_Half', ' ½').replace('_Full', ' Full')}`
            : 'Open';

          allCandidates.push({
            module: 'Fretboard Note Radar',
            moduleId: 'note-radar',
            signatureKey: `note-radar:${copedentFp}:S${sIdx + 1}:F${f}:${chosenMech || 'open'}`,
            boardType: 'chromatic',
            category: 'fretboard',
            type: 'chromatic-pad',
            prompt: `Name Sounding Pitch on String ${sIdx + 1} · Fret ${f} (${mechShort})`,
            targetStringIdx: sIdx,
            targetFret: f,
            mechKey: chosenMech,
            requiredMechs: chosenMech ? [chosenMech] : [],
            answer: ansNote,
            options: [...CHROMATIC_SHARP],
            explanation: `On ${currentNeck.toUpperCase()}, String ${sIdx + 1} at Fret ${f} (${mechShort}) sounds ${cellD.note!.getNameWithOctave()}.`,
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
          const targetName = targetCell.note!.getName();
          const mechShort = chosenMech
            ? `+${chosenMech.replace('_Half', ' ½').replace('_Full', ' Full')}`
            : 'Open';

          allCandidates.push({
            module: 'String Target Finder',
            moduleId: 'string-target',
            signatureKey: `string-target:${copedentFp}:S${sIdx + 1}:${targetName}:${chosenMech || 'open'}`,
            boardType: 'fretboard-click',
            category: 'fretboard',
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
          const dirWord = delta > 0 ? 'raises' : 'lowers';
          const cleanMech = targetMech.replace('_Half', ' ½').replace('_Full', ' Full');

          allCandidates.push({
            module: 'Copedent Changer & Split Mechanics',
            moduleId: 'copedent-mech',
            signatureKey: `copedent-mech:${copedentFp}:${targetMech}:S${targetStrIdx + 1}:F${pickedFret}`,
            boardType: 'copedent-mech',
            category: 'copedent',
            type: 'mc',
            targetStringIdx: targetStrIdx,
            targetFret: pickedFret,
            mechKey: targetMech,
            requiredMechs: [targetMech],
            prompt: `Engage Pull for String ${targetStrIdx + 1} @ Fret ${pickedFret}: ${openNote.getName()} → ${bentNote.getName()}`,
            answer: cleanMech,
            options: activeMechsPool,
            explanation: `On ${currentNeck.toUpperCase()} at Fret ${pickedFret}, ${cleanMech} ${dirWord} String ${targetStrIdx + 1} (${openNote.getNameWithOctave()} → ${bentNote.getNameWithOctave()}).`,
            previewNote: bentNote,
            previewStartNote: openNote,
            challengeSpecs: {
              actionLabel: 'ENGAGE COPEDENT PEDAL OR LEVER',
              heroToken: `${openNote.getName()}  ──▶  ${bentNote.getName()}`,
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
        const dyadSequenceNotes = [
          { midi: cand.nodeA.midi, delaySec: 0, durationSec: 0.95 },
          { midi: cand.nodeB.midi, delaySec: 0.04, durationSec: 0.95 },
          { midi: cand.nodeA.midi, delaySec: 0.65, durationSec: 0.5 },
          { midi: cand.nodeB.midi, delaySec: 1.05, durationSec: 0.65 }
        ];
        const isBand = cand.variant === 'band_chord' && Boolean(cand.bandChordSymbol);
        const spanText =
          cand.nodeA.fret === cand.nodeB.fret
            ? `S${cand.nodeA.stringIdx + 1} ↔ S${cand.nodeB.stringIdx + 1} @ Fret ${cand.nodeA.fret}`
            : `S${cand.nodeA.stringIdx + 1}@Fr ${cand.nodeA.fret} ↔ S${cand.nodeB.stringIdx + 1}@Fr ${cand.nodeB.fret}`;

        allCandidates.push({
          module: 'Name That Interval (2-Node & Band Context)',
          moduleId: 'name-that-interval',
          signatureKey: cand.signatureKey,
          boardType: 'interval-wheels',
          category: 'harmony',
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
      const roots = shuffleArray([...CHROMATIC_SHARP]);
      const quals = ['M', 'm', 'dom7', 'M7', 'm7', '6'];
      roots.forEach((root, rIdx) => {
        const qual = quals[(rIdx + Math.floor(Math.random() * quals.length)) % quals.length];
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
            allCandidates.push({
              module: 'Grip Voicing Anatomy',
              moduleId: 'grip-anatomy',
              signatureKey: `grip-anatomy:${copedentFp}:${chord.name}:F${g.fret}:S${targetS + 1}`,
              boardType: 'interval-wheels',
              category: 'harmony',
              type: 'grip-diagram',
              prompt: `Role of String ${targetS + 1} in [ ${chord.name} ] @ Fret ${g.fret}`,
              grip: g,
              targetStringIdx: targetS,
              targetFret: g.fret,
              requiredMechs: g.mechList || [],
              answer: primaryRoleInterval?.displayName || ansName,
              options: HARMONY_ROLE_BOARD_OPTIONS,
              explanation: `On ${currentNeck.toUpperCase()} at Fret ${g.fret} (${g.mechLabel}), String ${targetS + 1} sounds ${
                targetNoteObj?.getNameWithOctave() || ''
              }, which is the ${primaryRoleInterval?.displayName || ansName} (${roleCode}) of ${chord.name}.`,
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
                    noteName: rootNoteObj.getName(),
                    noteNameWithOctave: rootNoteObj.getNameWithOctave()
                  }
                : undefined,
              intervalNodeB: targetNoteObj
                ? {
                    stringIdx: targetS,
                    fret: g.stringFrets?.[targetS] ?? g.fret,
                    midi: targetNoteObj.num,
                    noteName: targetNoteObj.getName(),
                    noteNameWithOctave: targetNoteObj.getNameWithOctave()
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
      const wheelQualOptions = getQualitiesForDifficulty(gripDifficulty, true).map(
        q => `C ${q.wheelLabel}`
      );
      const fallbackOptions =
        wheelQualOptions.length >= 6
          ? wheelQualOptions
          : ['C Maj', 'C m', 'C 7', 'C Maj7', 'C m7', 'C 6'];

      gripCandidates.forEach(cand => {
        allCandidates.push({
          module: 'Grip Chord ID (Name That Grip)',
          moduleId: 'grip-chord-id',
          signatureKey: cand.signatureKey,
          boardType: 'grip-chord-wheels',
          category: 'harmony',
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
            actionLabel: 'NAME HIGHLIGHTED FRETBOARD GRIP',
            heroToken: `FRET ${cand.fret}  ·  [ ? CHORD ]`,
            pills: [
              { label: 'STRINGS', value: `S${cand.stringIndices.map(s => s + 1).join('·')}`, tone: 'sky' },
              { label: 'PULLS', value: cand.mechLabel, tone: cand.mechList.length > 0 ? 'brass' : 'neutral' },
              ...(cand.bassRootNote ? [{ label: 'BASS LOCK', value: cand.bassRootNote, tone: 'emerald' as const }] : [])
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
      const viablePivots = generateViableSameFretPivotCandidates({
        psg,
        maxFret
      });
      const pivotOptionPool = Array.from(
        new Set([
          ...activeMechsPool,
          ...viablePivots.map(p => p.targetMechLabel)
        ])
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

        const allMatchingOpenPositions = findAllFretboardPositionsForMidi(
          psg,
          targetNote.num,
          maxFret,
          false
        );
        const equivLabels = allMatchingOpenPositions
          .map(p => p.label)
          .filter(lbl => lbl !== pos.label);
        const equivSummary =
          equivLabels.length > 0
            ? ` (Also valid at ${equivLabels.slice(0, 4).join(', ')})`
            : '';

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
    }
  }

  // Deduplicate strictly by signatureKey (never reject distinct items with clean uniform prompts)
  const uniqueBySig = new Map<string, QuizQuestion>();
  for (const q of allCandidates) {
    const sig = q.signatureKey || `${q.module}:${q.prompt}:${q.answer}:${q.targetStringIdx ?? ''}:${q.targetFret ?? ''}`;
    if (!uniqueBySig.has(sig)) {
      uniqueBySig.set(sig, q);
    }
  }

  const uniquePool = Array.from(uniqueBySig.values());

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
  const historyState: QuestionHistoryState = {
    lastSignature: null,
    recentSignatures: [],
    maxCooldown: Math.min(4, Math.max(0, interleaved.length - 1)),
    deck: []
  };

  while (result.length < count && interleaved.length > 0) {
    const nextItem = pickNonRepeatingQuestion(interleaved, historyState);
    if (!nextItem) break;
    result.push(nextItem);
  }

  return result;
}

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
  onSyncQuizNeckState,
  quizInteractionRef,
  onRequestFretboardCollapsed,
  onSessionActiveChange
}) => {
  const actionRegistry = useStudioActionRegistry();
  // Default landing track: 'levels' (Applied Steel) with Slim Neck & Pedal Bay expanded
  const [mode, setMode] = React.useState<
    'levels' | 'ear_classic' | 'ear_easy' | 'arcade_blitz' | 'custom' | 'ear_academy'
  >('levels');
  const [sessionFormat, setSessionFormat] = React.useState<'standard' | 'blitz'>('standard');
  const [gripDifficulty, setGripDifficulty] = React.useState<TrainerGripDifficultyLevel>(2);
  const [intervalVariantMode, setIntervalVariantMode] = React.useState<'both' | 'dyad' | 'band_chord'>('both');

  // Studio Timbre, Auto-Rotate, Sustain Mode & International Notation State
  const [selectedTimbre, setSelectedTimbre] = React.useState<TimbreProfileId>(
    soundEngine.timbreProfile || 'pedal_steel'
  );
  const [autoRotateTimbre, setAutoRotateTimbre] = React.useState<AutoRotateTimbreMode>(
    soundEngine.autoRotateTimbre || 'off'
  );
  const [sustainMode, setSustainMode] = React.useState<SustainMode>(
    soundEngine.sustainMode || 'natural'
  );
  const [notationSystem, setNotationSystem] = React.useState<NotationSystemId>('english');
  const [audioPopoverOpen, setAudioPopoverOpen] = React.useState<boolean>(false);
  const audioPopoverRef = React.useRef<HTMLDivElement | null>(null);
  const audioPopoverStyle = useViewportClampedPopover(audioPopoverRef, audioPopoverOpen, 320, 12, 'right');
  const [earDrillActive, setEarDrillActive] = React.useState<boolean>(false);
  const [continueBannerLabel, setContinueBannerLabel] = React.useState<string>(
    'Ch 1.1 · Open Consonances (P4, P5, P8)'
  );
  const externalResumeTriggerRef = React.useRef<(() => void) | null>(null);

  const handleSelectTimbre = React.useCallback((nextTimbre: TimbreProfileId) => {
    setSelectedTimbre(nextTimbre);
    soundEngine.timbreProfile = nextTimbre;
    try {
      localStorage.setItem('pedalgogue_timbre_profile', nextTimbre);
    } catch (e) {}
    soundEngine.init();
    soundEngine.playNote(new Note(60), { duration: 0.9 });
  }, []);

  const handleChangeAutoRotate = React.useCallback((nextMode: AutoRotateTimbreMode) => {
    setAutoRotateTimbre(nextMode);
    soundEngine.autoRotateTimbre = nextMode;
    try {
      localStorage.setItem('pedalgogue_autorotate_timbre', nextMode);
    } catch (e) {}
  }, []);

  const handleChangeSustainMode = React.useCallback((nextSustain: SustainMode) => {
    setSustainMode(nextSustain);
    soundEngine.sustainMode = nextSustain;
    try {
      localStorage.setItem('pedalgogue_sustain_mode', nextSustain);
    } catch (e) {}
  }, []);

  React.useEffect(() => {
    // Keep Slim Neck Fretboard & Pedal Bay expanded across Applied Steel and Ear Training
    onRequestFretboardCollapsed?.(false);
  }, [mode, onRequestFretboardCollapsed]);

  const [appliedCategoryFilter, setAppliedCategoryFilter] = React.useState<string>('tier');
  const [earCategoryFilter, setEarCategoryFilter] = React.useState<string>('world');
  const [earWorld, setEarWorld] = React.useState<number>(1);
  const [level, setLevel] = React.useState<number>(1);
  const [fretRange, setFretRange] = React.useState<number>(12);
  const [questionCount, setQuestionCount] = React.useState<number>(10);
  const [blitzSec, setBlitzSec] = React.useState<number>(60);
  const [selectedMods, setSelectedMods] = React.useState<string[]>(ALL_MODULE_IDS);
  const [autoPlayEarAudio, setAutoPlayEarAudio] = React.useState<boolean>(true);
  const [cadentialPrimingEnabled, setCadentialPrimingEnabled] = React.useState<boolean>(true);
  const [earTonicKey, setEarTonicKey] = React.useState<string>('random');
  const [gamificationProfile, setGamificationProfile] = React.useState<TrainerGamificationProfile>(() =>
    loadGamificationProfile()
  );
  const [recentXpToast, setRecentXpToast] = React.useState<{
    xp: number;
    speedTier: string;
    multiplier: number;
    key: number;
  } | null>(null);
  const [appliedRoundXp, setAppliedRoundXp] = React.useState<number>(0);
  const [appliedLatencies, setAppliedLatencies] = React.useState<number[]>([]);
  const [earWorkspaceResetNonce, setEarWorkspaceResetNonce] = React.useState<number>(0);
  const [earLiveStreak, setEarLiveStreak] = React.useState<number>(0);
  const [earLiveMultiplier, setEarLiveMultiplier] = React.useState<1 | 2 | 4 | 8>(1);
  const [isWeakSpotAppliedSession, setIsWeakSpotAppliedSession] = React.useState<boolean>(false);
  const [weakSpotEarLaunch, setWeakSpotEarLaunch] = React.useState<{
    nonce: number;
    label: string;
    engine: EarDrillEngineId;
    poolIds: string[];
  } | null>(null);
  const questionShownMsRef = React.useRef<number>(Date.now());

  const [sessionActive, setSessionActive] = React.useState<boolean>(false);
  const [sessionSummaryOpen, setSessionSummaryOpen] = React.useState<boolean>(false);

  React.useEffect(() => {
    onSessionActiveChange?.(Boolean(sessionActive || earDrillActive));
  }, [sessionActive, earDrillActive, onSessionActiveChange]);

  React.useEffect(
    () => () => {
      onSessionActiveChange?.(false);
    },
    [onSessionActiveChange]
  );
  const [recentRunsExpanded, setRecentRunsExpanded] = React.useState<boolean>(false);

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
  const [whyExplanationOpen, setWhyExplanationOpen] = React.useState<boolean>(false);
  const [userEngagedMechs, setUserEngagedMechs] = React.useState<Record<string, boolean>>({});
  const [userClickedCell, setUserClickedCell] = React.useState<{ stringIdx: number; fret: number } | null>(null);
  const [userConstructedStrings, setUserConstructedStrings] = React.useState<Record<number, number>>({});
  const [blitzRemainingSec, setBlitzRemainingSec] = React.useState<number>(60);
  const [scoreboard, setScoreboard] = React.useState<ScoreboardEntry[]>([]);

  const failedSignaturesRef = React.useRef<Set<string>>(new Set());
  const encounteredSignaturesRef = React.useRef<Set<string>>(new Set());
  const sessionRunIdRef = React.useRef<number>(0);
  const lastAutoPlayedQuestionKeyRef = React.useRef<string | null>(null);
  const playQuestionAudioRef = React.useRef<(q: QuizQuestion) => void>(() => {});

  const [moduleStats, setModuleStats] = React.useState<
    Record<string, { correct: number; total: number; attempts?: number; totalResponseMs?: number; lastPlayedAt?: number }>
  >(() => {
    try {
      const lifetimeRaw = localStorage.getItem('pg_trainer_lifetime_v1');
      if (lifetimeRaw) {
        const parsed = JSON.parse(lifetimeRaw);
        if (parsed && typeof parsed === 'object') {
          const normalized: Record<string, any> = {};
          Object.entries(parsed).forEach(([k, v]: [string, any]) => {
            const total = Number(v?.attempts ?? v?.total ?? 0);
            const correct = Number(v?.correct ?? 0);
            normalized[k] = {
              correct,
              total,
              attempts: total,
              totalResponseMs: Number(v?.totalResponseMs ?? 0),
              lastPlayedAt: Number(v?.lastPlayedAt ?? Date.now())
            };
          });
          return normalized;
        }
      }
      const raw = localStorage.getItem('psg_trainer_module_stats_v2');
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return {};
  });
  const [showClearRecordsModal, setShowClearRecordsModal] = React.useState<boolean>(false);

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

  const recordModuleAttempt = (modLabel: string, isCorrect: boolean, responseMs = 1500) => {
    const matchedMeta = TRAINER_MODULES_META.find(m => modLabel.includes(m.label.slice(3)) || m.label === modLabel);
    const key = matchedMeta ? matchedMeta.id : modLabel;
    setModuleStats(prev => {
      const curr = prev[key] || { correct: 0, total: 0, attempts: 0, totalResponseMs: 0, lastPlayedAt: 0 };
      const nextTotal = (curr.total || curr.attempts || 0) + 1;
      const nextCorrect = (curr.correct || 0) + (isCorrect ? 1 : 0);
      const next = {
        ...prev,
        [key]: {
          correct: nextCorrect,
          total: nextTotal,
          attempts: nextTotal,
          totalResponseMs: (curr.totalResponseMs || 0) + responseMs,
          lastPlayedAt: Date.now()
        }
      };
      try {
        localStorage.setItem('psg_trainer_module_stats_v2', JSON.stringify(next));
        localStorage.setItem('pg_trainer_lifetime_v1', JSON.stringify(next));
      } catch (e) {}
      return next;
    });
  };

  const overallProficiencySummary = React.useMemo(() => {
    let totalAttempts = 0;
    let totalCorrect = 0;
    Object.values(moduleStats).forEach(st => {
      const t = Number(st?.total ?? st?.attempts ?? 0);
      const c = Number(st?.correct ?? 0);
      totalAttempts += t;
      totalCorrect += c;
    });
    const pct = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;
    return { totalAttempts, totalCorrect, pct };
  }, [moduleStats]);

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

      if (q.moduleId === 'name-that-interval') {
        if (q.intervalVariant === 'band_chord' && q.bandChordNotesData) {
          onStrumGrip(q.bandChordNotesData, q.bandChordMask);
          offsetSec += 0.55;
        }
        if (q.earSequenceNotes && q.earSequenceNotes.length > 0) {
          q.earSequenceNotes.forEach(item => {
            soundEngine.playNote(new Note(item.midi), {
              delay: offsetSec + item.delaySec,
              duration: item.durationSec || 0.65
            });
          });
          return;
        }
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
      if (q.moduleId === 'pedal-pivot' && q.startingGrip?.notesData && q.strumNotesData) {
        soundEngine.scheduleTimeout(() => {
          onStrumGrip(q.startingGrip!.notesData!, q.startingGrip!.strings);
        }, Math.round(offsetSec * 1000));
        soundEngine.scheduleTimeout(() => {
          onStrumGrip(q.strumNotesData!, q.strumMask);
        }, Math.round((offsetSec + 0.65) * 1000));
        return;
      }
      if (q.strumNotesData) {
        if (q.bassMidi) {
          soundEngine.playNote(new Note(q.bassMidi), {
            delay: offsetSec,
            duration: 1.15
          });
        }
        soundEngine.scheduleTimeout(() => {
          onStrumGrip(q.strumNotesData!, q.strumMask);
        }, Math.round((offsetSec + (q.bassMidi ? 0.08 : 0)) * 1000));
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
      if (earCategoryFilter !== 'world' && FUNCTIONAL_EAR_MODULE_IDS.includes(earCategoryFilter)) {
        return [earCategoryFilter];
      }
      if (earWorld === 1) return ['ear-scale-degree'];
      if (earWorld === 2) return ['ear-nns-function', 'ear-cadence'];
      if (earWorld === 3) return ['ear-melody-over-chord'];
      if (earWorld === 4) return ['ear-triad-inversion'];
      return FUNCTIONAL_EAR_MODULE_IDS;
    }
    if (mode === 'levels') {
      if (appliedCategoryFilter === 'all_applied') {
        return APPLIED_STUDIES_MODULE_IDS;
      }
      if (appliedCategoryFilter !== 'tier' && APPLIED_STUDIES_MODULE_IDS.includes(appliedCategoryFilter)) {
        return [appliedCategoryFilter];
      }
      if (level === 1) return ['note-radar', 'string-target'];
      if (level === 2) return ['copedent-mech', 'name-that-interval'];
      if (level === 3) return ['grip-anatomy', 'grip-chord-id', 'chord-input', 'staff-sightread'];
      return ['pedal-pivot', 'chord-input', 'name-that-interval', 'grip-chord-id', 'copedent-mech', 'grip-anatomy', 'staff-sightread'];
    }
    if (mode === 'custom') {
      return selectedMods.length > 0 ? selectedMods : ALL_MODULE_IDS;
    }
    return ALL_MODULE_IDS;
  }, [mode, earWorld, earCategoryFilter, level, appliedCategoryFilter, selectedMods]);

  const handleStartSession = (
    overrideQuestionList?: QuizQuestion[],
    overrideMods?: string[],
    overrideFormat?: 'standard' | 'blitz',
    overrideBlitzSec?: number,
    isWeakSpotRun = false
  ) => {
    soundEngine.init();
    soundEngine.stopAllVoices();
    sessionRunIdRef.current += 1;
    lastAutoPlayedQuestionKeyRef.current = null;
    questionShownMsRef.current = Date.now();

    setScore(0);
    setAttempted(0);
    setStreak(0);
    setBestStreak(0);
    setAppliedRoundXp(0);
    setAppliedLatencies([]);
    setIsWeakSpotAppliedSession(isWeakSpotRun);
    setCurrentIdx(0);
    setAnsweredCurrent(false);
    setLastFeedback(null);
    setUserEngagedMechs({});
    setUserClickedCell(null);
    setUserConstructedStrings({});
    setSessionAttempts([]);
    setSessionSummaryOpen(false);

    const maxFret = fretRange;
    const allowedMods = overrideMods && overrideMods.length > 0 ? overrideMods : resolveAllowedModules();
    const effectiveFormat = overrideFormat ?? sessionFormat;
    const effectiveBlitzSec = overrideBlitzSec ?? blitzSec;
    const isBlitz = effectiveFormat === 'blitz';
    const targetCount = isBlitz ? 40 : questionCount;

    // Ensure fretboard is expanded if any Applied Steel drill is in the session
    if (allowedMods.some(m => APPLIED_STUDIES_MODULE_IDS.includes(m))) {
      onRequestFretboardCollapsed?.(false);
    }

    const queue =
      overrideQuestionList && overrideQuestionList.length > 0
        ? overrideQuestionList
        : buildSessionQuestionQueue(targetCount, {
            allowedMods,
            psg,
            currentNeck,
            earTonicKey,
            maxFret,
            gripDifficulty,
            intervalVariantMode,
            failedSignatures: failedSignaturesRef.current,
            encounteredSignatures: encounteredSignaturesRef.current
          });

    if (isBlitz) {
      setBlitzRemainingSec(effectiveBlitzSec);
    }

    setQuestions(queue);
    setSessionActive(true);
    showStudioToast('Blind Quiz Active — Note names & pull functions masked', {
      duration: 2800
    });
  };

  // Rebuild active Applied Steel question queue automatically if user changes Neck (C6/E9/U12) or Copedent mid-session
  const activeCopedentFp = React.useMemo(
    () => computeCopedentFingerprint(psg, currentNeck),
    [psg, currentNeck]
  );
  const lastSessionFpRef = React.useRef<string>(activeCopedentFp);

  React.useEffect(() => {
    if (lastSessionFpRef.current === activeCopedentFp) return;
    lastSessionFpRef.current = activeCopedentFp;
    if (!sessionActive) return;

    const allowedMods = resolveAllowedModules();
    const isBlitz = sessionFormat === 'blitz';
    const targetCount = isBlitz ? 40 : questionCount;
    const rebuiltQueue = buildSessionQuestionQueue(targetCount, {
      allowedMods,
      psg,
      currentNeck,
      earTonicKey,
      maxFret: fretRange,
      gripDifficulty,
      intervalVariantMode,
      failedSignatures: failedSignaturesRef.current,
      encounteredSignatures: encounteredSignaturesRef.current
    });
    setQuestions(rebuiltQueue);
    setCurrentIdx(0);
    setAnsweredCurrent(false);
    setLastFeedback(null);
    setUserEngagedMechs({});
    setUserClickedCell(null);
    setUserConstructedStrings({});
  }, [
    activeCopedentFp,
    sessionActive,
    resolveAllowedModules,
    sessionFormat,
    questionCount,
    psg,
    currentNeck,
    earTonicKey,
    fretRange,
    gripDifficulty,
    intervalVariantMode
  ]);

  React.useEffect(() => {
    questionShownMsRef.current = Date.now();
    setUserEngagedMechs({});
    setWhyExplanationOpen(false);
    setUserClickedCell(null);
    setUserConstructedStrings({});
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
    if (!sessionActive || sessionFormat !== 'blitz') return;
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
  }, [sessionActive, sessionFormat]);

  const handleFinishSession = (finalScoreOverride?: number, finalAttemptedOverride?: number, finalBestStreakOverride?: number) => {
    soundEngine.stopAllVoices();
    setSessionActive(false);
    setSessionSummaryOpen(true);

    const finalScore = finalScoreOverride !== undefined ? finalScoreOverride : score;
    const finalAttempted = finalAttemptedOverride !== undefined ? finalAttemptedOverride : attempted;
    const finalBestStreak = finalBestStreakOverride !== undefined ? finalBestStreakOverride : bestStreak;

    const isBlitz = sessionFormat === 'blitz';
    const elapsedMin = isBlitz ? blitzSec / 60 : Math.max(0.25, finalAttempted * 0.12);
    const qpm = finalScore / elapsedMin;
    const acc = finalAttempted > 0 ? Math.round((finalScore / finalAttempted) * 100) : 0;
    const baseTrackLabel =
      mode === 'ear_academy'
        ? earCategoryFilter !== 'world'
          ? `Ear: ${earCategoryFilter}`
          : `Ear World ${earWorld}`
        : mode === 'levels'
        ? appliedCategoryFilter !== 'tier'
          ? `Applied: ${appliedCategoryFilter}`
          : `Applied Tier ${level}`
        : 'Custom Mix';
    const modeLabel = isBlitz ? `Blitz ${blitzSec}s (${baseTrackLabel})` : baseTrackLabel;

    if (finalAttempted > 0) {
      const avgLat =
        appliedLatencies.length > 0
          ? appliedLatencies.reduce((a, b) => a + b, 0) / appliedLatencies.length
          : 2.8;
      const evalStars = evaluateDrillAttemptStars({
        correctCount: finalScore,
        totalQuestions: finalAttempted,
        avgLatencySec: avgLat,
        targetFastSec: 2.4,
        targetPassSec: 4.5
      });
      const bonusXp = computeRoundCompletionBonusXp(evalStars.stars, finalAttempted);
      if (bonusXp > 0) {
        setAppliedRoundXp(prev => prev + bonusXp);
        setGamificationProfile(prev => {
          const nextProf = recordPracticeActivityForDate(prev, bonusXp);
          if (finalScore === finalAttempted && finalAttempted >= 5) {
            nextProf.flawlessRoundsCount = (nextProf.flawlessRoundsCount || 0) + 1;
          }
          nextProf.bestComboStreak = Math.max(nextProf.bestComboStreak || 0, finalBestStreak);
          saveGamificationProfile(nextProf);
          return nextProf;
        });
      }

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
    const isBlitz = sessionFormat === 'blitz';
    if (answeredCurrent && !isBlitz) return;

    soundEngine.stopAllVoices();

    const latencySec = Math.max(0.2, Number(((Date.now() - questionShownMsRef.current) / 1000).toFixed(2)));
    const nextAttempted = attempted + 1;
    const nextScore = isCorrect ? score + 1 : score;
    const nextStreak = isCorrect ? streak + 1 : 0;
    const nextBestStreak = Math.max(bestStreak, nextStreak);

    const xpRes = computeQuestionXpGain({
      isCorrect,
      streakAfterAnswer: nextStreak,
      responseLatencySec: latencySec,
      targetFastSec: 2.4,
      isWeakSpotRemediation: isWeakSpotAppliedSession
    });

    setAppliedRoundXp(prev => prev + xpRes.totalXp);
    setAppliedLatencies(prev => [...prev, latencySec]);
    setRecentXpToast({
      xp: xpRes.totalXp,
      speedTier: xpRes.speedTier,
      multiplier: xpRes.multiplier,
      key: Date.now()
    });

    setGamificationProfile(prev => {
      const conceptKey = `applied:${q.moduleId || q.module}:${q.challengeSpecs?.heroToken || q.answer}`;
      const withAttempt = recordConceptAttempt(prev, {
        key: conceptKey,
        category: 'applied',
        moduleOrEngine: q.moduleId || q.module,
        label: `${q.module}: ${q.answer}`,
        isCorrect,
        latencyMs: latencySec * 1000
      });
      const updated = recordPracticeActivityForDate(withAttempt, xpRes.totalXp);
      updated.bestComboStreak = Math.max(updated.bestComboStreak || 0, nextStreak);
      saveGamificationProfile(updated);
      return updated;
    });

    setAttempted(nextAttempted);
    setScore(nextScore);
    setStreak(nextStreak);
    setBestStreak(nextBestStreak);
    recordModuleAttempt(q.module, isCorrect, Math.round(latencySec * 1000));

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

    if (q.type !== 'ear' && !isBlitz) {
      if (q.moduleId === 'pedal-pivot' && q.startingGrip?.notesData && q.strumNotesData) {
        onStrumGrip(q.startingGrip.notesData, q.startingGrip.strings);
        soundEngine.scheduleTimeout(() => {
          onStrumGrip(q.strumNotesData!, q.strumMask);
        }, 550);
      } else if (q.moduleId === 'name-that-interval' && q.earSequenceNotes) {
        playQuestionAudio(q);
      } else if (q.previewNote) {
        onAuditionNote(q.previewNote);
      } else if (q.strumNotesData) {
        if (q.bassMidi) {
          soundEngine.playNote(new Note(q.bassMidi), { duration: 1.0 });
        }
        onStrumGrip(q.strumNotesData, q.strumMask);
      }
    }

    if (isBlitz) {
      if (currentIdx + 1 >= questions.length) {
        const more = buildSessionQuestionQueue(20, {
          allowedMods: resolveAllowedModules(),
          psg,
          currentNeck,
          earTonicKey,
          maxFret: fretRange,
          gripDifficulty,
          intervalVariantMode,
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

  React.useEffect(() => {
    actionRegistry.current.trainerState = {
      sessionActive: Boolean(sessionActive || earDrillActive),
      isQuestionGraded: Boolean(sessionActive ? answeredCurrent : false),
      currentQuestion: currentQ || null,
      difficultyTier: gripDifficulty
    };
    actionRegistry.current.trainer = {
      startQuick10: (moduleId: string = 'grip-chord-id') => {
        actionRegistry.current.trainer?.startModuleQuiz(moduleId, 'standard', 10);
      },
      startModuleQuiz: (moduleId: string, format: 'standard' | 'blitz', countOrSec: number) => {
        setMode('levels');
        if (format === 'blitz') {
          setSessionFormat('blitz');
          setBlitzSec(countOrSec || 60);
        } else {
          setSessionFormat('standard');
          setQuestionCount(countOrSec || 10);
        }
        if (moduleId.startsWith('tier-')) {
          const tLvl = parseInt(moduleId.replace('tier-', ''), 10) || 1;
          setAppliedCategoryFilter('tier');
          setLevel(tLvl);
          handleStartSession(undefined, undefined, format, countOrSec);
        } else if (moduleId === 'all_applied') {
          setAppliedCategoryFilter('all_applied');
          handleStartSession(undefined, APPLIED_STUDIES_MODULE_IDS, format, countOrSec);
        } else {
          setAppliedCategoryFilter(moduleId);
          handleStartSession(undefined, [moduleId], format, countOrSec);
        }
      },
      setDifficultyTier: (tierLabel: string) => {
        if (tierLabel.includes('Easy')) setGripDifficulty(1);
        else if (tierLabel.includes('Medium')) setGripDifficulty(2);
        else setGripDifficulty(3);
      },
      resetModuleStats: (moduleId: string) => {
        setModuleStats(prev => {
          const next = { ...prev };
          delete next[moduleId];
          try {
            localStorage.setItem('psg_trainer_module_stats_v2', JSON.stringify(next));
            localStorage.setItem('pg_trainer_lifetime_v1', JSON.stringify(next));
          } catch (e) {}
          return next;
        });
      },
      strumTargetPrompt: () => {
        if (currentQ) playQuestionAudioRef.current(currentQ);
      },
      hearSlowArpeggio: () => {
        if (!currentQ) return;
        soundEngine.init();
        soundEngine.stopAllVoices();
        if (currentQ.strumNotesData && currentQ.strumMask) {
          const activeNotes: Note[] = [];
          currentQ.strumMask.forEach((role, sIdx) => {
            const n = currentQ.strumNotesData?.[sIdx]?.note;
            if (role && n) activeNotes.push(n);
          });
          activeNotes
            .sort((a, b) => a.num - b.num)
            .forEach((n, idx) => {
              soundEngine.playNote(n, { delay: idx * 0.24, duration: 0.75 });
            });
        } else {
          playQuestionAudioRef.current(currentQ);
        }
      },
      revealHint: (): string => {
        if (!currentQ) return 'No active question.';
        const f = currentQ.targetFret ?? currentQ.grip?.fret;
        if (typeof f === 'number') {
          const low = Math.max(0, f - 1);
          const high = Math.min(24, f + 1);
          return `Hint: Target is in Fret Zone ${low}–${high}`;
        }
        if (currentQ.requiredMechs && currentQ.requiredMechs.length > 0) {
          return `Hint: Uses ${currentQ.requiredMechs.length} pedal/lever pull(s)`;
        }
        return 'Hint: Listen carefully to the bass and top voice interval';
      },
      skipQuestion: () => {
        soundEngine.init();
        soundEngine.stopAllVoices();
        setAnsweredCurrent(false);
        setLastFeedback(null);
        setWhyExplanationOpen(false);
        if (currentIdx + 1 >= questions.length) {
          handleFinishSession();
        } else {
          setCurrentIdx(ci => ci + 1);
        }
      }
    };
  }, [actionRegistry, sessionActive, earDrillActive, answeredCurrent, currentQ, gripDifficulty, currentIdx, questions.length]);

  React.useEffect(
    () => () => {
      actionRegistry.current.trainerState = undefined;
      actionRegistry.current.trainer = undefined;
    },
    [actionRegistry]
  );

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

      if (!isCorrect && q.moduleId === 'pedal-pivot' && q.pivotChordRoot && q.pivotChordQuality) {
        const targetChord = new Chord(q.pivotChordRoot, q.pivotChordQuality, 'any');
        const activeStrSet = q.grip
          ? q.grip.strings.map((r, idx) => (r ? idx : -1)).filter(idx => idx !== -1)
          : [];
        if (activeStrSet.length >= 3) {
          const check = validateSameFretVoiceLeadingPivot({
            psg,
            fret: q.targetFret ?? 0,
            gripStrings: q.grip!.strings,
            startingMechs: q.startingMechs || [],
            requiredMechs: engagedRaw,
            targetChord
          });
          const expectedTargetPcs = activeStrSet.map(sIdx => {
            const n = q.grip?.notesData?.[sIdx]?.note;
            return n ? n.getPitchClass() : -1;
          });
          const matchesExpectedTargetVoicing =
            expectedTargetPcs.every(pc => pc >= 0) &&
            check.targetPitchClasses.join(',') === expectedTargetPcs.join(',');

          if (check.valid && matchesExpectedTargetVoicing) {
            isCorrect = true;
          }
        }
      }

      handleAnswer(isCorrect, isCorrect ? q.answer : cleanChoice, q);
    },
    [psg, answeredCurrent, sessionFormat, attempted, score, streak, bestStreak, currentIdx, questions]
  );

  const strumUserConstructedGrip = React.useCallback(
    (stringsMap: Record<number, number>, engagedMap: Record<string, boolean>) => {
      const selectedEntries = Object.entries(stringsMap)
        .map(([sKey, fVal]) => ({ sIdx: Number(sKey), fret: fVal }))
        .filter(item => Number.isFinite(item.sIdx) && Number.isFinite(item.fret))
        .sort((a, b) => b.sIdx - a.sIdx); // Strum low string to high string
      if (selectedEntries.length === 0) return;

      soundEngine.init();
      const tempPsg = psg.getCopy();
      tempPsg.applyActuatedState(engagedMap);
      selectedEntries.forEach((item, idx) => {
        const cellD = tempPsg.getNoteAt(item.sIdx, item.fret);
        if (cellD.note) {
          soundEngine.playNote(cellD.note, {
            startNote: cellD.openFretNote,
            stringIdx: item.sIdx,
            fret: item.fret,
            delay: idx * 0.035,
            duration: 0.95
          });
        }
      });
    },
    [psg]
  );

  const evaluateChordInputSelection = React.useCallback(
    (q: QuizQuestion) => {
      const engagedRaw = Object.keys(userEngagedMechs).filter(k => userEngagedMechs[k]);
      const validation = validateChordInputSubmission({
        psg,
        selectedCells: userConstructedStrings,
        engagedMechs: engagedRaw,
        targetRoot: q.chordInputRoot || 'C',
        targetQuality: (q.chordInputType as TrainerChordQualityId) || 'maj',
        targetStringIndices: q.targetStringGroupIndices || null
      });

      handleAnswer(
        validation.isCorrect,
        validation.isCorrect ? q.answer : validation.userSummary,
        q
      );
    },
    [psg, userConstructedStrings, userEngagedMechs, answeredCurrent, sessionFormat, attempted, score, streak, bestStreak, currentIdx, questions]
  );

  // Enter key shortcut to submit Chord Input grip
  React.useEffect(() => {
    if (!sessionActive || answeredCurrent || !currentQ || currentQ.moduleId !== 'chord-input') {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && Object.keys(userConstructedStrings).length >= 3) {
        e.preventDefault();
        evaluateChordInputSelection(currentQ);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sessionActive, answeredCurrent, currentQ, userConstructedStrings, evaluateChordInputSelection]);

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
          return;
        }

        if (currentQ.moduleId === 'chord-input') {
          const existingStrings = Object.keys(userConstructedStrings)
            .map(Number)
            .filter(Number.isFinite);
          const targetGroup =
            currentQ.targetStringGroupIndices && currentQ.targetStringGroupIndices.length > 0
              ? currentQ.targetStringGroupIndices
              : existingStrings.length >= (currentQ.chordInputRequiredNotes || 3)
              ? existingStrings
              : (currentQ.chordInputRequiredNotes || 3) >= 4
              ? [3, 4, 5, 7]
              : [3, 4, 5];

          const nextMap: Record<number, number> = {};
          targetGroup.forEach(sIdx => {
            if (sIdx >= 0 && sIdx < psg.notes.length) {
              nextMap[sIdx] = f;
            }
          });
          setUserConstructedStrings(nextMap);
          strumUserConstructedGrip(nextMap, userEngagedMechs);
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

        if (currentQ.moduleId === 'chord-input') {
          // Single-fret-per-string click logic with SILENT DESELECTION on re-click
          if (userConstructedStrings[s] === f) {
            setUserConstructedStrings(prev => {
              const next = { ...prev };
              delete next[s];
              return next;
            });
            // Silent deselection: do NOT play any note audio when deselecting a cell!
            return;
          }

          setUserConstructedStrings(prev => ({
            ...prev,
            [s]: f
          }));

          const tempPsg = psg.getCopy();
          tempPsg.applyActuatedState(userEngagedMechs);
          const activeCell = tempPsg.getNoteAt(s, f);
          if (activeCell.note) {
            soundEngine.init();
            soundEngine.playNote(activeCell.note, {
              startNote: activeCell.openFretNote,
              stringIdx: s,
              fret: f
            });
          }
          return;
        }

        if (currentQ.moduleId === 'staff-sightread') {
          const engagedUserList = Object.keys(userEngagedMechs).filter(k => userEngagedMechs[k]);
          const engagedActuatedList = Object.keys(psg.actuated).filter(k => psg.actuated[k]);
          const effectiveEngaged =
            engagedUserList.length > 0 ? engagedUserList : engagedActuatedList;
          const expectedMidi =
            currentQ.targetMidi ?? currentQ.previewNote?.num ?? 60;

          const validation = validateStaffSightreadSubmission({
            psg,
            targetMidi: expectedMidi,
            clickedStringIdx: s,
            clickedFret: f,
            engagedMechs: effectiveEngaged,
            canonicalAnswerLabel: currentQ.answer
          });

          const isCorrect =
            validation.isCorrect ||
            (s === currentQ.targetStringIdx &&
              f === currentQ.targetFret &&
              effectiveEngaged.length === (currentQ.requiredMechs?.length || 0));

          setUserClickedCell({ stringIdx: s, fret: f });
          handleAnswer(
            isCorrect,
            validation.userChoiceLabel || currentQ.answer,
            currentQ
          );
          return;
        }

        if (cellD.note) {
          soundEngine.playNote(cellD.note, {
            startNote: cellD.openFretNote,
            stringIdx: s,
            fret: f
          });
        }
      },
      onPedalToggle: (_mech: string, nextActuated: Record<string, boolean>) => {
        setUserEngagedMechs({ ...nextActuated });
        const targetFret = currentQ.targetFret ?? 0;
        const tempPsg = psg.getCopy();
        tempPsg.applyActuatedState(nextActuated);
        if (currentQ.moduleId === 'chord-input') {
          if (Object.keys(userConstructedStrings).length > 0) {
            strumUserConstructedGrip(userConstructedStrings, nextActuated);
          }
          return;
        }
        if (currentQ.targetStringIdx !== undefined) {
          const cellD = tempPsg.getNoteAt(currentQ.targetStringIdx, targetFret);
          if (cellD.note) {
            soundEngine.playNote(cellD.note, {
              startNote: cellD.openFretNote,
              stringIdx: currentQ.targetStringIdx,
              fret: targetFret
            });
          }
        } else if (currentQ.moduleId === 'pedal-pivot' && currentQ.grip) {
          const notesAtFret = tempPsg.getNotesAt(targetFret);
          onStrumGrip(notesAtFret, currentQ.grip.strings);
        }
      }
    };
  }, [
    quizInteractionRef,
    sessionActive,
    currentQ,
    answeredCurrent,
    psg,
    userConstructedStrings,
    userEngagedMechs,
    strumUserConstructedGrip,
    evaluatePedalBaySelection
  ]);

  // Synchronize the persistent top <Fretboard /> and <PedalKneeLeverBay /> with the active question
  React.useEffect(() => {
    if (!onSyncQuizNeckState) return;

    if (!sessionActive || !currentQ) {
      if (mode !== 'levels') return;
      onSyncQuizNeckState({
        actuated: {},
        highlightedFret: 0,
        activeGripOverride: null,
        quizFretboardConfig: {
          blindMode: true,
          isAnswered: false,
          instructionBanner: 'Blind Quiz Mode',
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

      const radarPc =
        currentQ.previewNote?.getPitchClass() ?? Note.pitchClassFromName(currentQ.answer || 'C');

      onSyncQuizNeckState({
        actuated: actMap,
        highlightedFret: f,
        activeGripOverride: null,
        quizFretboardConfig: {
          blindMode: true,
          isAnswered: answeredCurrent,
          highlightedStringIdx: sIdx,
          instructionBanner: answeredCurrent
            ? `✓ String ${sIdx + 1} · Fret ${f} = ${currentQ.answer}`
            : `Note Radar: S${sIdx + 1} · Fret ${f}`,
          revealMusicalObject: answeredCurrent
            ? createPitchRevealMusicalObject({
                targetPitchClass: radarPc,
                label: `${currentQ.answer} Unisons & Octaves`
              })
            : null,
          revealContextLabel: answeredCurrent ? `${currentQ.answer} Locations` : undefined,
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
            label: `Fr ${f}`,
            variant: 'quiz-clickable'
          });
        }
      } else {
        badges.push({
          stringIdx: sIdx,
          fret: targetFret,
          label: `✓ ${currentQ.targetNoteName} (Fr ${targetFret})`,
          variant: 'quiz-correct'
        });
        if (!isCorrect && userClickedCell && userClickedCell.fret !== targetFret) {
          badges.push({
            stringIdx: userClickedCell.stringIdx,
            fret: userClickedCell.fret,
            label: `✗ Fr ${userClickedCell.fret}`,
            variant: 'quiz-wrong'
          });
        }
      }

      const targetPc = Note.pitchClassFromName(currentQ.targetNoteName || 'C');

      onSyncQuizNeckState({
        actuated: actMap,
        highlightedFret: answeredCurrent ? targetFret : 0,
        activeGripOverride: null,
        quizFretboardConfig: {
          blindMode: true,
          isAnswered: answeredCurrent,
          highlightedStringIdx: sIdx,
          instructionBanner: answeredCurrent
            ? `✓ ${currentQ.targetNoteName} on S${sIdx + 1} = Fret ${targetFret}`
            : `Click [ ${currentQ.targetNoteName} ] on String ${sIdx + 1}`,
          revealMusicalObject: answeredCurrent
            ? createPitchRevealMusicalObject({
                targetPitchClass: targetPc,
                label: `${currentQ.targetNoteName} Locations`
              })
            : null,
          revealContextLabel: answeredCurrent
            ? `${currentQ.targetNoteName} Locations`
            : undefined,
          cellBadges: badges
        },
        quizInteractivePrompt: null
      });
      return;
    }

    // 3. COPEDENT CHANGER & SPLIT MECHANICS
    if (modId === 'copedent-mech') {
      const sIdx = currentQ.targetStringIdx ?? 0;
      const targetF = currentQ.targetFret ?? 0;
      const targetMechs: Record<string, boolean> = {};
      (currentQ.requiredMechs || []).forEach(m => {
        targetMechs[m] = true;
      });
      const activeActuated = answeredCurrent ? targetMechs : userEngagedMechs;
      const engagedLabels = Object.keys(activeActuated)
        .filter(k => activeActuated[k])
        .map(m => m.replace('_Half', ' ½').replace('_Full', ' Full'));

      const pulledPc = currentQ.previewNote?.getPitchClass() ?? 0;
      const openPc = currentQ.previewStartNote?.getPitchClass() ?? null;
      const pullLabel = `${currentQ.previewStartNote?.getName() || ''} → ${currentQ.previewNote?.getName() || ''}`;

      onSyncQuizNeckState({
        actuated: activeActuated,
        highlightedFret: targetF,
        activeGripOverride: null,
        quizFretboardConfig: {
          blindMode: true,
          isAnswered: answeredCurrent,
          highlightedStringIdx: sIdx,
          instructionBanner: answeredCurrent
            ? `✓ ${currentQ.answer} pulls String ${sIdx + 1}`
            : `Select Pedal/Lever for String ${sIdx + 1} @ Fret ${targetF}`,
          revealMusicalObject: answeredCurrent
            ? createPitchRevealMusicalObject({
                targetPitchClass: pulledPc,
                secondaryPitchClass: openPc,
                label: pullLabel
              })
            : null,
          revealContextLabel: answeredCurrent
            ? `${currentQ.answer} (${pullLabel})`
            : undefined,
          cellBadges: [
            {
              stringIdx: sIdx,
              fret: targetF,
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
              promptLabel: `Select the Pedal or Knee Lever that pulls String ${sIdx + 1} at Fret ${targetF}`,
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

      const activeGripIndices: number[] = [];
      const badges: QuizFretboardCellBadge[] = [];
      g.strings.forEach((role, sIdx) => {
        if (!role) return;
        activeGripIndices.push(sIdx);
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
          dimNonGripStrings: true,
          activeGripStringIndices: activeGripIndices,
          instructionBanner: answeredCurrent
            ? `✓ S${targetS + 1} in ${g.chord?.name || 'Grip'} = ${currentQ.answer}`
            : `Role of '?' on String ${targetS + 1} (${g.chord?.name || ''})`,
          revealMusicalObject: answeredCurrent ? g.chord || null : null,
          revealContextLabel: answeredCurrent
            ? `${g.chord?.name || 'Chord'} Tones`
            : undefined,
          cellBadges: badges
        },
        quizInteractivePrompt: null
      });
      return;
    }

    // 5. GRIP CHORD ID (NAME THAT GRIP)
    if (modId === 'grip-chord-id' && currentQ.grip) {
      const g = currentQ.grip;
      const actMap: Record<string, boolean> = {};
      (g.mechList || []).forEach(m => {
        actMap[m] = true;
      });

      const activeGripIndices: number[] = [];
      const badges: QuizFretboardCellBadge[] = [];
      g.strings.forEach((role, sIdx) => {
        if (!role) return;
        activeGripIndices.push(sIdx);
        const sFret = g.stringFrets && g.stringFrets[sIdx] !== null ? g.stringFrets[sIdx]! : g.fret;
        const noteName = g.notesData?.[sIdx]?.note?.getName() || '';
        badges.push({
          stringIdx: sIdx,
          fret: sFret,
          label: answeredCurrent ? `✓ ${noteName} (${role})` : `? S${sIdx + 1}`,
          variant: answeredCurrent
            ? isCorrect
              ? 'quiz-correct'
              : 'quiz-grip'
            : 'quiz-target'
        });
      });

      const revealChordObj =
        g.chord ||
        createChordRevealMusicalObject({
          rootName: currentQ.acceptedIdentities?.[0]?.root || currentQ.bassRootNote || 'C',
          label: currentQ.answer
        });

      onSyncQuizNeckState({
        actuated: actMap,
        highlightedFret: g.fret,
        activeGripOverride: answeredCurrent ? g : null,
        quizFretboardConfig: {
          blindMode: true,
          isAnswered: answeredCurrent,
          dimNonGripStrings: true,
          activeGripStringIndices: activeGripIndices,
          instructionBanner: answeredCurrent
            ? `✓ Grip = ${currentQ.answer}`
            : `Name the ${activeGripIndices.length}-String Grip @ Fret ${g.fret}`,
          revealMusicalObject: answeredCurrent ? revealChordObj : null,
          revealContextLabel: answeredCurrent ? `${currentQ.answer} Chord Tones` : undefined,
          cellBadges: badges
        },
        quizInteractivePrompt: null
      });
      return;
    }

    // 5A. CHORD INPUT (CONSTRUCT CHORD ON NECK)
    if (modId === 'chord-input') {
      const targetMechs: Record<string, boolean> = {};
      (currentQ.requiredMechs || []).forEach(m => {
        targetMechs[m] = true;
      });
      const activeActuated = answeredCurrent ? targetMechs : userEngagedMechs;
      const engagedLabels = Object.keys(activeActuated)
        .filter(k => activeActuated[k])
        .map(m => m.replace('_Half', ' ½').replace('_Full', ' Full'));

      const targetGroup = currentQ.targetStringGroupIndices || [];
      const userEntries = Object.entries(userConstructedStrings)
        .map(([sKey, fret]) => ({ stringIdx: Number(sKey), fret }))
        .filter(item => Number.isFinite(item.stringIdx) && Number.isFinite(item.fret));

      const badges: QuizFretboardCellBadge[] = [];
      if (!answeredCurrent) {
        userEntries.forEach(item => {
          badges.push({
            stringIdx: item.stringIdx,
            fret: item.fret,
            label: `● S${item.stringIdx + 1}·F${item.fret}`,
            variant: 'quiz-target'
          });
        });
      } else if (currentQ.grip) {
        const g = currentQ.grip;
        g.strings.forEach((role, sIdx) => {
          if (!role) return;
          const sFret = g.stringFrets && g.stringFrets[sIdx] !== null ? g.stringFrets[sIdx]! : g.fret;
          const noteName = g.notesData?.[sIdx]?.note?.getName() || '';
          badges.push({
            stringIdx: sIdx,
            fret: sFret,
            label: `✓ ${noteName} (${role})`,
            variant: 'quiz-correct'
          });
        });
        if (!isCorrect) {
          userEntries.forEach(item => {
            const matchesCanonical = badges.some(
              b => b.stringIdx === item.stringIdx && b.fret === item.fret
            );
            if (!matchesCanonical) {
              badges.push({
                stringIdx: item.stringIdx,
                fret: item.fret,
                label: `✗ S${item.stringIdx + 1}·F${item.fret}`,
                variant: 'quiz-wrong'
              });
            }
          });
        }
      }

      const chordObj = createChordRevealMusicalObject({
        rootName: currentQ.chordInputRoot || 'C',
        qualityId: (currentQ.chordInputType as TrainerChordQualityId) || 'maj',
        label: currentQ.chordInputSymbol || currentQ.answer
      });

      onSyncQuizNeckState({
        actuated: activeActuated,
        highlightedFret: answeredCurrent
          ? currentQ.targetFret ?? 0
          : userEntries[0]?.fret ?? 0,
        activeGripOverride: answeredCurrent && currentQ.grip ? currentQ.grip : null,
        quizFretboardConfig: {
          blindMode: true,
          isAnswered: answeredCurrent,
          highlightedStringIndices: targetGroup.length > 0 ? targetGroup : undefined,
          dimNonGripStrings: targetGroup.length > 0,
          activeGripStringIndices:
            targetGroup.length > 0
              ? targetGroup
              : userEntries.map(u => u.stringIdx),
          instructionBanner: answeredCurrent
            ? `✓ ${currentQ.chordInputSymbol || currentQ.answer}`
            : `Construct [ ${currentQ.chordInputSymbol || ''} ]${
                currentQ.targetStringGroupLabel ? ` on ${currentQ.targetStringGroupLabel}` : ''
              } (${userEntries.length}/${currentQ.chordInputRequiredNotes || 3} strings placed)`,
          revealMusicalObject: answeredCurrent ? chordObj : null,
          revealContextLabel: answeredCurrent
            ? `${currentQ.chordInputSymbol || chordObj.name} Chord Tones`
            : undefined,
          cellBadges: badges
        },
        quizInteractivePrompt: !answeredCurrent
          ? {
              active: true,
              promptLabel: `Engage any needed Pedals/Levers & click Fretboard cells (or Fret Header number) to build [ ${
                currentQ.chordInputSymbol || ''
              } ]`,
              engagedMechs: engagedLabels,
              canSubmit: userEntries.length >= (currentQ.chordInputRequiredNotes || 3),
              onSubmitMechs: () => evaluateChordInputSelection(currentQ)
            }
          : null
      });
      return;
    }

    // 5B. NAME THAT INTERVAL (TWO-NODE DYAD & BAND CHORD CONTEXT)
    if (modId === 'name-that-interval' && currentQ.intervalNodeA && currentQ.intervalNodeB) {
      const nodeA = currentQ.intervalNodeA;
      const nodeB = currentQ.intervalNodeB;
      const actMap: Record<string, boolean> = {};
      (currentQ.requiredMechs || []).forEach(m => {
        actMap[m] = true;
      });

      const activeIndices = [nodeA.stringIdx, nodeB.stringIdx];
      const isBandContext = currentQ.intervalVariant === 'band_chord' && Boolean(currentQ.bandChordSymbol);
      const centerFret = currentQ.targetFret ?? Math.round((nodeA.fret + nodeB.fret) / 2);

      const badges: QuizFretboardCellBadge[] = [
        {
          stringIdx: nodeA.stringIdx,
          fret: nodeA.fret,
          label: answeredCurrent
            ? `✓ ${nodeA.noteName}${isBandContext ? ' (Root)' : ''}`
            : isBandContext
            ? `${currentQ.bandChordRoot || 'ROOT'} (S${nodeA.stringIdx + 1})`
            : `● NODE 1 (S${nodeA.stringIdx + 1})`,
          variant: answeredCurrent
            ? isCorrect
              ? 'quiz-correct'
              : 'quiz-grip'
            : isBandContext
            ? 'quiz-grip'
            : 'quiz-target'
        },
        {
          stringIdx: nodeB.stringIdx,
          fret: nodeB.fret,
          label: answeredCurrent
            ? `✓ ${nodeB.noteName} (${currentQ.answer})`
            : `? NODE 2 (S${nodeB.stringIdx + 1})`,
          variant: answeredCurrent
            ? isCorrect
              ? 'quiz-correct'
              : 'quiz-wrong'
            : 'quiz-target'
        }
      ];

      const intervalContextLabel = isBandContext
        ? `${currentQ.bandChordSymbol} (${nodeA.noteName} ↔ ${nodeB.noteName})`
        : `${nodeA.noteName} ↔ ${nodeB.noteName} (${currentQ.answer})`;

      onSyncQuizNeckState({
        actuated: actMap,
        highlightedFret: centerFret,
        activeGripOverride: null,
        quizFretboardConfig: {
          blindMode: true,
          isAnswered: answeredCurrent,
          highlightedStringIdx: nodeB.stringIdx,
          highlightedStringIndices: activeIndices,
          dimNonGripStrings: true,
          activeGripStringIndices: activeIndices,
          instructionBanner: answeredCurrent
            ? `✓ Interval = ${currentQ.answer} (${nodeA.noteName} ↔ ${nodeB.noteName})`
            : isBandContext
            ? `Band Playing [ ${currentQ.bandChordSymbol} ] — ID Interval: S${nodeA.stringIdx + 1}@Fr ${nodeA.fret} ↔ S${nodeB.stringIdx + 1}@Fr ${nodeB.fret}`
            : `Name That Interval: S${nodeA.stringIdx + 1}@Fr ${nodeA.fret} ↔ S${nodeB.stringIdx + 1}@Fr ${nodeB.fret}`,
          revealMusicalObject: answeredCurrent
            ? createIntervalRevealMusicalObject({
                nodeAPitchClass: nodeA.midi % 12,
                nodeBPitchClass: nodeB.midi % 12,
                semitones: currentQ.intervalSemitones ?? Math.abs(nodeA.midi - nodeB.midi),
                bandChordRoot: currentQ.bandChordRoot,
                bandChordQuality: currentQ.bandChordQuality,
                label: intervalContextLabel
              })
            : null,
          revealContextLabel: answeredCurrent ? intervalContextLabel : undefined,
          cellBadges: badges
        },
        quizInteractivePrompt: null
      });
      return;
    }

    // 6. SAME-FRET VOICE-LEADING PIVOT (VIABLE 3- & 4-NOTE GRIPS)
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

      const activeGripIndices: number[] = [];
      const badges: QuizFretboardCellBadge[] = [];
      const displayGrip = answeredCurrent ? currentQ.grip : currentQ.startingGrip || currentQ.grip;
      if (displayGrip) {
        displayGrip.strings.forEach((role, sIdx) => {
          if (!role) return;
          activeGripIndices.push(sIdx);
          const startRole = currentQ.startingGrip?.strings?.[sIdx] || role;
          const targetRole = currentQ.grip?.strings?.[sIdx] || role;
          badges.push({
            stringIdx: sIdx,
            fret: f,
            label: answeredCurrent
              ? `${startRole}→${targetRole}`
              : `● S${sIdx + 1} (${startRole})`,
            variant: answeredCurrent
              ? isCorrect
                ? 'quiz-correct'
                : 'quiz-grip'
              : 'quiz-target'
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
          dimNonGripStrings: activeGripIndices.length > 0,
          activeGripStringIndices: activeGripIndices,
          instructionBanner: answeredCurrent
            ? `✓ ${currentQ.answer} pivots into ${currentQ.grip?.chord?.name || ''}`
            : `Same-Fret Pivot @ Fret ${f}`,
          revealMusicalObject: answeredCurrent ? currentQ.grip?.chord || null : null,
          revealContextLabel: answeredCurrent
            ? `${currentQ.grip?.chord?.name || 'Target'} Chord Tones`
            : undefined,
          cellBadges: badges
        },
        quizInteractivePrompt: !answeredCurrent
          ? {
              active: true,
              promptLabel: `Select Pedals/Levers to pivot Fret ${f} into ${currentQ.grip?.chord?.name || 'target chord'}`,
              engagedMechs: engagedLabels,
              canSubmit: engagedLabels.length > 0,
              onSubmitMechs: () => evaluatePedalBaySelection(userEngagedMechs, currentQ)
            }
          : null
      });
      return;
    }

    // 7. STANDARD STAFF TO PEDAL STEEL TAB
    if (modId === 'staff-sightread') {
      const targetS = currentQ.targetStringIdx ?? 0;
      const targetF = currentQ.targetFret ?? 0;
      const targetMechs: Record<string, boolean> = {};
      (currentQ.requiredMechs || []).forEach(m => {
        targetMechs[m] = true;
      });
      const activeActuated = answeredCurrent
        ? isCorrect && userClickedCell && (userClickedCell.stringIdx !== targetS || userClickedCell.fret !== targetF)
          ? userEngagedMechs
          : targetMechs
        : userEngagedMechs;
      const engagedLabels = Object.keys(activeActuated)
        .filter(k => activeActuated[k])
        .map(m => m.replace('_Half', ' ½').replace('_Full', ' Full'));

      const badges: QuizFretboardCellBadge[] = [];
      const seenBadgeCoords = new Set<string>();
      const pushBadge = (b: QuizFretboardCellBadge) => {
        const key = `${b.stringIdx}:${b.fret}`;
        if (seenBadgeCoords.has(key)) return;
        seenBadgeCoords.add(key);
        badges.push(b);
      };

      if (answeredCurrent) {
        if (isCorrect && userClickedCell) {
          pushBadge({
            stringIdx: userClickedCell.stringIdx,
            fret: userClickedCell.fret,
            label: `✓ S${userClickedCell.stringIdx + 1}·F${userClickedCell.fret}`,
            variant: 'quiz-correct'
          });
        }
        pushBadge({
          stringIdx: targetS,
          fret: targetF,
          label: `✓ S${targetS + 1}·F${targetF}`,
          variant: 'quiz-correct'
        });
        if (currentQ.targetMidi !== undefined) {
          const equivOpen = findAllFretboardPositionsForMidi(
            psg,
            currentQ.targetMidi,
            fretRange,
            false
          );
          equivOpen.forEach(pos => {
            pushBadge({
              stringIdx: pos.stringIdx,
              fret: pos.fret,
              label: `✓ S${pos.stringIdx + 1}·F${pos.fret}`,
              variant: 'quiz-correct'
            });
          });
        }
        if (
          !isCorrect &&
          userClickedCell &&
          (userClickedCell.stringIdx !== targetS || userClickedCell.fret !== targetF)
        ) {
          pushBadge({
            stringIdx: userClickedCell.stringIdx,
            fret: userClickedCell.fret,
            label: `✗ S${userClickedCell.stringIdx + 1}·F${userClickedCell.fret}`,
            variant: 'quiz-wrong'
          });
        }
      }

      const staffNoteName = currentQ.previewNote?.getName() || 'C';
      const staffPc = currentQ.previewNote?.getPitchClass() ?? ((currentQ.targetMidi ?? 60) % 12);
      const revealPrimaryPos =
        answeredCurrent && isCorrect && lastFeedback?.userChoice
          ? lastFeedback.userChoice
          : currentQ.answer;

      onSyncQuizNeckState({
        actuated: activeActuated,
        highlightedFret: answeredCurrent
          ? isCorrect && userClickedCell
            ? userClickedCell.fret
            : targetF
          : 0,
        activeGripOverride: null,
        quizFretboardConfig: {
          blindMode: true,
          isAnswered: answeredCurrent,
          highlightedStringIdx: answeredCurrent
            ? isCorrect && userClickedCell
              ? userClickedCell.stringIdx
              : targetS
            : undefined,
          instructionBanner: answeredCurrent
            ? `✓ Staff Note = ${revealPrimaryPos}`
            : 'Sight-Read Staff Note on Neck',
          revealMusicalObject: answeredCurrent
            ? createPitchRevealMusicalObject({
                targetPitchClass: staffPc,
                label: `${staffNoteName} Locations`
              })
            : null,
          revealContextLabel: answeredCurrent
            ? `${currentQ.previewNote?.getNameWithOctave() || staffNoteName} Locations`
            : undefined,
          cellBadges: badges
        },
        quizInteractivePrompt: !answeredCurrent
          ? {
              active: true,
              promptLabel: 'Toggle any needed Pedal/Lever, then click any matching (String, Fret) cell above',
              engagedMechs: engagedLabels,
              canSubmit: false
            }
          : null
      });
      return;
    }

    // 8. FUNCTIONAL EAR TRAINING (8 Modules)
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

    let earRevealObject: { contains: (cellData: NoteCellData) => string | number; name?: string } | null = null;
    let earRevealLabel: string | undefined;

    if (answeredCurrent) {
      if (modId === 'ear-interval' && currentQ.tonicMidi && currentQ.targetMidi) {
        const nA = new Note(currentQ.tonicMidi);
        const nB = new Note(currentQ.targetMidi);
        earRevealLabel = `${nA.getName()} ↔ ${nB.getName()} (${currentQ.answer})`;
        earRevealObject = createIntervalRevealMusicalObject({
          nodeAPitchClass: currentQ.tonicMidi % 12,
          nodeBPitchClass: currentQ.targetMidi % 12,
          semitones: currentQ.intervalSemitones ?? Math.abs(currentQ.targetMidi - currentQ.tonicMidi),
          label: earRevealLabel
        });
      } else if (modId === 'ear-melody-over-chord' && currentQ.tonicMidi && currentQ.targetMidi) {
        const nA = new Note(currentQ.tonicMidi);
        const nB = new Note(currentQ.targetMidi);
        earRevealLabel = `${currentQ.bandChordSymbol || nA.getName()} + ${nB.getName()} (${currentQ.answer})`;
        earRevealObject = createIntervalRevealMusicalObject({
          nodeAPitchClass: currentQ.tonicMidi % 12,
          nodeBPitchClass: currentQ.targetMidi % 12,
          semitones: currentQ.intervalSemitones ?? Math.abs(currentQ.targetMidi - currentQ.tonicMidi),
          bandChordRoot: currentQ.bandChordRoot || nA.getName(),
          bandChordQuality: currentQ.bandChordQuality || 'M',
          label: earRevealLabel
        });
      } else if (currentQ.grip?.chord) {
        earRevealObject = currentQ.grip.chord;
        earRevealLabel = `${currentQ.grip.chord.name} Tones`;
      } else if (currentQ.tonicMidi) {
        const tonicNote = new Note(currentQ.tonicMidi);
        const seqIntervals =
          currentQ.earSequenceNotes && currentQ.earSequenceNotes.length > 0
            ? Array.from(
                new Set([
                  0,
                  ...currentQ.earSequenceNotes.map(n => ((n.midi - currentQ.tonicMidi!) % 12 + 12) % 12)
                ])
              )
            : [0, 2, 4, 5, 7, 9, 11];
        earRevealLabel = `${tonicNote.getName()} Key Context (${currentQ.answer})`;
        earRevealObject = createScaleRevealMusicalObject({
          rootPitchClass: currentQ.tonicMidi % 12,
          intervals: seqIntervals,
          targetPitchClass: currentQ.targetMidi !== undefined ? currentQ.targetMidi % 12 : null,
          label: earRevealLabel
        });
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
          ? `✓ ${currentQ.answer}`
          : 'Ear Training Reference',
        revealMusicalObject: earRevealObject,
        revealContextLabel: earRevealLabel,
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
    userConstructedStrings,
    psg,
    evaluatePedalBaySelection,
    evaluateChordInputSelection
  ]);

  const bestScore = scoreboard.reduce((max, s) => Math.max(max, s.score || 0), 0);
  const bestQpm = scoreboard.reduce((max, s) => Math.max(max, s.qpm || 0), 0);
  const bestHistoricalStreak = scoreboard.reduce((max, s) => Math.max(max, s.bestStreak || 0), 0);

  const renderFullPaletteAnswerBoard = (q: QuizQuestion) => {
    const boardType = q.boardType;

    // 0A. Interactive Neck & Pedal Bay Chord Input Construction Bar
    if (q.type === 'chord-input' || boardType === 'chord-input') {
      const placedEntries = Object.entries(userConstructedStrings)
        .map(([sKey, fVal]) => ({ stringIdx: Number(sKey), fret: fVal }))
        .filter(it => Number.isFinite(it.stringIdx) && Number.isFinite(it.fret))
        .sort((a, b) => a.stringIdx - b.stringIdx);
      const activeMechsList = Object.keys(userEngagedMechs)
        .filter(k => userEngagedMechs[k])
        .map(m => m.replace('_Half', ' ½').replace('_Full', ' Full'));
      const reqCount = q.chordInputRequiredNotes || 3;

      return (
        <div
          data-testid="full-palette-answer-board"
          data-board-type="chord-input"
          className="p-3 rounded-xl bg-slate-950 border border-indigo-500/50 space-y-2.5 font-mono text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              className="text-[11px] text-slate-300 flex flex-wrap items-center gap-2"
              data-tooltip="Click Fretboard cells (or Fret Header #) & toggle Pedals/Levers above. Click an active cell again to silently deselect."
            >
              <span>
                Strings ({placedEntries.length}/{reqCount}):{' '}
                <strong className="text-amber-300">
                  {placedEntries.length > 0
                    ? placedEntries.map(it => `S${it.stringIdx + 1}@F${it.fret}`).join(', ')
                    : 'None'}
                </strong>
              </span>
              <span>·</span>
              <span>
                Pedals:{' '}
                <strong className="text-emerald-300">
                  {activeMechsList.length > 0 ? activeMechsList.join(' + ') : 'Open'}
                </strong>
              </span>
              {q.targetStringGroupLabel && (
                <>
                  <span>·</span>
                  <span className="px-1.5 py-0.5 rounded bg-indigo-950 border border-indigo-500/40 text-indigo-200 font-bold">
                    Target: {q.targetStringGroupLabel}
                  </span>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-testid="chord-input-strum-btn"
                disabled={placedEntries.length === 0}
                onClick={() => strumUserConstructedGrip(userConstructedStrings, userEngagedMechs)}
                data-tooltip="Audition constructed grip"
                className="min-h-[42px] touch-manipulation px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-600 text-amber-300 font-extrabold text-xs cursor-pointer"
              >
                Strum Grip
              </button>
              {!answeredCurrent && (
                <>
                  <button
                    type="button"
                    data-testid="chord-input-clear-btn"
                    onClick={() => {
                      setUserConstructedStrings({});
                      setUserEngagedMechs({});
                    }}
                    data-tooltip="Clear selected strings and pedals"
                    className="min-h-[42px] touch-manipulation px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-rose-950/60 border border-slate-700 hover:border-rose-500/50 text-slate-300 hover:text-rose-200 font-bold text-xs cursor-pointer"
                  >
                    ✕ Clear Grip
                  </button>
                  <button
                    type="button"
                    data-testid="chord-input-submit-btn"
                    disabled={placedEntries.length < 3}
                    onClick={() => evaluateChordInputSelection(q)}
                    data-tooltip="Submit constructed chord grip (Shortcut: Enter)"
                    className="min-h-[42px] touch-manipulation px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-extrabold text-xs shadow cursor-pointer"
                  >
                    ✓ Submit Grip
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      );
    }

    // 0. Dual-Input Root + Chord Quality Wheels Deck for Grip Chord ID
    if (q.type === 'grip-chord-id' || boardType === 'grip-chord-wheels') {
      return (
        <TrainerChordWheelsDeck
          difficulty={q.gripDifficulty || gripDifficulty}
          bassRootNote={q.bassRootNote}
          isAnswered={answeredCurrent}
          isCorrect={lastFeedback?.isCorrect}
          correctAnswerSymbol={q.answer}
          acceptedIdentities={q.acceptedIdentities}
          onStrumGrip={() => playQuestionAudio(q)}
          onSubmitChordAnswer={rawSubmission => {
            const validation = validateGripChordAnswer(
              rawSubmission,
              q.acceptedIdentities || []
            );
            handleAnswer(
              validation.isCorrect,
              validation.matchedIdentity?.displaySymbol || rawSubmission,
              q
            );
          }}
        />
      );
    }

    // 0B. Dual-Input Interval Type + Quality Wheels Deck for Name That Interval & Grip Anatomy
    if (q.type === 'name-that-interval' || boardType === 'interval-wheels') {
      return (
        <TrainerIntervalWheelsDeck
          difficulty={(q.intervalDifficulty || gripDifficulty) as TrainerIntervalDifficultyLevel}
          bandChordSymbol={q.bandChordSymbol}
          isChordRoleContext={
            q.moduleId === 'grip-anatomy' ||
            q.moduleId === 'ear-melody-over-chord' ||
            Boolean(q.bandChordSymbol)
          }
          nodeA={q.intervalNodeA}
          nodeB={q.intervalNodeB}
          isAnswered={answeredCurrent}
          isCorrect={lastFeedback?.isCorrect}
          correctAnswerSymbol={q.answer}
          acceptedIdentities={q.acceptedIntervalIdentities as any}
          onAuditionDyad={() => playQuestionAudio(q)}
          onSubmitIntervalAnswer={rawSubmission => {
            const validation = validateTrainerIntervalAnswer(
              rawSubmission,
              (q.acceptedIntervalIdentities as any) || []
            );
            handleAnswer(
              validation.isCorrect,
              validation.matchedIdentity?.displayName || rawSubmission,
              q
            );
          }}
        />
      );
    }

    // 1. Two-Wheel Single-Note Answer Deck (Left Wheel: Note Names C..B, Right Wheel: Accidentals ♮, ♯, ♭, 𝄪, ♭♭)
    if (q.type === 'chromatic-pad' || boardType === 'chromatic') {
      return (
        <div
          data-testid="full-palette-answer-board"
          data-board-type="chromatic-12"
          className="space-y-1.5"
        >
          <TrainerNoteWheelsDeck
            isAnswered={answeredCurrent}
            isCorrect={lastFeedback?.isCorrect}
            correctAnswerSymbol={q.answer}
            notationSystem={notationSystem}
            onAuditionNote={q.previewNote ? () => playQuestionAudio(q) : undefined}
            onSubmitNoteAnswer={rawSubmission => {
              const validation = validateTrainerSingleNoteAnswer(rawSubmission, q.answer, {
                requireExactSpelling: false
              });
              handleAnswer(
                validation.isCorrect,
                validation.parsed?.prettySymbol || rawSubmission,
                q
              );
            }}
          />
        </div>
      );
    }

    // 2. Direct Fretboard String Target Finder (Zero Duplicate 13-Fret Strip)
    if (q.type === 'fretboard-click' || boardType === 'fretboard-click') {
      const targetS = (q.targetStringIdx ?? 0) + 1;
      return (
        <div
          data-testid="full-palette-answer-board"
          data-board-type="fretboard-direct"
          data-tooltip="Click any fret cell F0–F12 directly along the highlighted string on the Fretboard Cabinet above"
          className="p-2.5 rounded-xl bg-sky-950/35 border border-sky-500/40 flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-sky-200"
        >
          <span>
            Click target fret on <strong className="text-white">String {targetS}</strong> above
          </span>
          <span className="px-2 py-0.5 rounded bg-slate-900 border border-sky-500/40 text-[10px] font-extrabold text-sky-300 uppercase">
            Direct Neck Input
          </span>
        </div>
      );
    }

    // 3. Streamlined 12-Degree Scale Degree / Roman Numeral Board (No "Deg" Prefix Clutter)
    if (boardType === 'scale-degree') {
      return (
        <div
          data-testid="full-palette-answer-board"
          data-board-type="scale-degree-12"
          className="space-y-1.5"
        >
          <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2">
            {FUNCTIONAL_SCALE_DEGREES.map((degItem, dIdx) => {
              const isSelected = answeredCurrent && lastFeedback?.userChoice === degItem.label;
              const isCorrectAns = answeredCurrent && q.answer === degItem.label;
              return (
                <button
                  key={degItem.degree}
                  type="button"
                  data-testid={`quiz-option-${dIdx}`}
                  onClick={() => handleAnswer(degItem.label === q.answer, degItem.label, q)}
                  className={`min-h-[54px] px-3 py-2 rounded-xl border text-left font-mono transition-colors flex flex-col justify-between cursor-pointer ${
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
                    <span className="text-sm font-extrabold text-amber-300">
                      {degItem.displayDeg}
                    </span>
                    <span className="text-[10.5px] px-1.5 py-0.5 rounded bg-slate-800 text-sky-300 font-bold">
                      {degItem.roman}
                    </span>
                  </div>
                  <div className="text-[10px] leading-snug truncate opacity-85">
                    {degItem.shortSub}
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
          className="space-y-1.5"
        >
          <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2">
            {INTERVAL_CATALOG.map((intItem, iIdx) => {
              const isSelected = answeredCurrent && lastFeedback?.userChoice === intItem.name;
              const isCorrectAns = answeredCurrent && q.answer === intItem.name;
              return (
                <button
                  key={intItem.short}
                  type="button"
                  data-testid={`quiz-option-${iIdx}`}
                  onClick={() => handleAnswer(intItem.name === q.answer, intItem.name, q)}
                  className={`min-h-[54px] p-2.5 rounded-xl border text-left font-mono transition-colors flex flex-col justify-between cursor-pointer ${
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
                  <div className="text-[10px] leading-tight truncate">{intItem.name.split('(')[0].trim()}</div>
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    // 5. Direct Fretboard Sight-Reading Input for Staff-to-Tab (No Multiple-Choice Text Pills)
    if (q.moduleId === 'staff-sightread' || boardType === 'staff-position') {
      const engagedRaw = Object.keys(userEngagedMechs).filter(k => userEngagedMechs[k]);
      return (
        <div
          data-testid="full-palette-answer-board"
          data-board-type="staff-direct-neck"
          className="p-3 rounded-xl bg-sky-950/35 border border-sky-500/40 flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-sky-200"
        >
          <span>
            Sight-read the engraved staff note above: toggle any needed Pedal/Lever (
            <strong className="text-amber-300">
              {engagedRaw.length > 0 ? engagedRaw.join(' + ') : 'Open'}
            </strong>
            ), then <strong className="text-white">click the matching String &amp; Fret cell</strong> directly on the Fingerboard above.
          </span>
          <span className="px-2 py-0.5 rounded bg-slate-900 border border-sky-500/40 text-[10px] font-extrabold text-sky-300 uppercase">
            Direct Neck Sight-Read
          </span>
        </div>
      );
    }

    // 6. Interactive Mirrored Pedal & Knee Lever Console for Copedent Pulls & Same-Fret Pivots
    if (
      (boardType === 'copedent-mech' ||
        boardType === 'pedal-pivot' ||
        q.moduleId === 'copedent-mech' ||
        q.moduleId === 'pedal-pivot') &&
      psg.allMechanisms.length > 0
    ) {
      const activeUserMechsList = Object.keys(userEngagedMechs)
        .filter(k => userEngagedMechs[k])
        .sort();
      const validMechs = psg.allMechanisms.filter(m => psg.pedals[m]?.some(v => v !== 0));
      const cleanMechName = (m: string) => m.replace('_Half', ' ½').replace('_Full', ' Full');
      const expectedMechsSet = new Set(q.requiredMechs || (q.mechKey ? [q.mechKey] : []));

      return (
        <div
          data-testid="full-palette-answer-board"
          data-board-type="pedal-bay-direct"
          className="space-y-2.5 font-mono text-xs"
        >
          <div
            data-testid="quiz-card-pedal-bay-control"
            className="p-3.5 rounded-xl bg-slate-900/90 border border-amber-500/40 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                  Interactive Pedal &amp; Knee Lever Console (Synced with Pedal Bay)
                </div>
                <div className="text-[11px] text-slate-300">
                  Engaged:{' '}
                  <strong className="text-amber-300">
                    {activeUserMechsList.length > 0
                      ? activeUserMechsList.map(cleanMechName).join(' + ')
                      : 'Open (Pedals Up)'}
                  </strong>
                </div>
              </div>

              {!answeredCurrent && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setUserEngagedMechs({})}
                    className="luthier-btn px-2.5 py-1.5 text-[11px] cursor-pointer"
                  >
                    Release Open
                  </button>
                  <button
                    type="button"
                    data-testid="quiz-card-confirm-pedals-btn"
                    onClick={() => evaluatePedalBaySelection(userEngagedMechs, q)}
                    className="luthier-btn-brass min-h-[38px] touch-manipulation px-4 py-1.5 text-xs font-extrabold cursor-pointer"
                  >
                    ✓ Submit Pulls ({activeUserMechsList.length > 0 ? activeUserMechsList.map(cleanMechName).join('+') : 'Open'})
                  </button>
                </div>
              )}
            </div>

            {/* Mirrored Tactile Pedal / Lever Grid inside Card */}
            <div className="flex flex-wrap gap-1.5">
              {validMechs.map(mech => {
                const isEngaged = Boolean(userEngagedMechs[mech]);
                const isExpected = answeredCurrent && expectedMechsSet.has(mech);
                const isWrongPick = answeredCurrent && isEngaged && !isExpected;

                return (
                  <button
                    key={mech}
                    type="button"
                    data-testid={`card-mech-btn-${mech}`}
                    disabled={answeredCurrent}
                    onClick={() => {
                      if (answeredCurrent) return;
                      const nextActuated = { ...userEngagedMechs, [mech]: !isEngaged };
                      if (!nextActuated[mech]) delete nextActuated[mech];
                      setUserEngagedMechs(nextActuated);
                      quizInteractionRef?.current?.onPedalToggle?.(mech, nextActuated);
                    }}
                    className={`min-w-[64px] px-3 py-2 rounded-lg border font-extrabold text-xs transition-all cursor-pointer ${
                      isExpected
                        ? 'border-emerald-400 bg-emerald-600 text-white shadow ring-1 ring-emerald-300/60'
                        : isWrongPick
                        ? 'border-rose-400 bg-rose-700 text-white'
                        : isEngaged
                        ? 'border-amber-300 bg-amber-500 text-slate-950 shadow'
                        : 'border-slate-700 bg-slate-950 text-slate-200 hover:border-amber-400/60'
                    }`}
                  >
                    {cleanMechName(mech)}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      );
    }

    // 7. Generic Contextual Answer Board
    const boardOptions = q.options || [];
    const gridColsClass =
      boardOptions.length >= 9
        ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'
        : boardOptions.length === 8
        ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
        : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';

    return (
      <div
        data-testid="full-palette-answer-board"
        data-board-type={boardType || 'contextual-palette'}
        className="space-y-2"
      >
        <div className={`grid ${gridColsClass} gap-2`}>
          {boardOptions.map((opt, optIdx) => {
            const isSelected = answeredCurrent && lastFeedback?.userChoice === opt;
            const isCorrectAns = answeredCurrent && opt === q.answer;
            return (
              <button
                key={opt}
                type="button"
                data-testid={`quiz-option-${optIdx}`}
                onClick={() => handleAnswer(opt === q.answer, opt, q)}
                className={`min-h-[48px] p-2.5 rounded-xl border text-xs font-bold text-left font-mono transition-colors flex items-center cursor-pointer ${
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

  const finalAccuracy = attempted > 0 ? Math.round((score / attempted) * 100) : 0;
  const starCount = finalAccuracy >= 90 ? 3 : finalAccuracy >= 70 ? 2 : 1;
  const milestoneBadge =
    finalAccuracy >= 90
      ? 'Gold Conservatory Master'
      : finalAccuracy >= 70
      ? 'Silver Session Pro'
      : 'Bronze Studio Apprentice';

  const appliedTiersSpec = [
    {
      lvl: 1,
      tag: 'Tier 1 • Neck Geography',
      title: 'Fretboard Radar & String Targets',
      desc: 'Identify masked pitches and click target notes directly along strings.',
      color: 'border-sky-500',
      moduleIds: ['note-radar', 'string-target']
    },
    {
      lvl: 2,
      tag: 'Tier 2 • Copedent & Intervals',
      title: 'Copedent Pulls & Name That Interval',
      desc: 'Identify string raises/lowers and two-node intervals (Lv 1–4 & Band [X] Context) via the Dual Wheels.',
      color: 'border-emerald-500',
      moduleIds: ['copedent-mech', 'name-that-interval']
    },
    {
      lvl: 3,
      tag: 'Tier 3 • Grips, Chord Input & Staff',
      title: 'Grip Anatomy, Name That Grip, Chord Input & Staff',
      desc: 'Name 3/4-string grips, construct chords directly on the neck, identify chord roles & sight-read.',
      color: 'border-amber-500',
      moduleIds: ['grip-anatomy', 'grip-chord-id', 'chord-input', 'staff-sightread']
    },
    {
      lvl: 4,
      tag: 'Tier 4 • Stationary-Bar Pivots',
      title: 'Same-Fret Voice-Leading Pivots',
      desc: 'Pivot playable 3- and 4-note grips into target chords at the same fret.',
      color: 'border-purple-500',
      moduleIds: ['pedal-pivot']
    }
  ];

  const earWorldsSpec = [
    {
      w: 1,
      tag: 'World 1 • Scale Degrees',
      title: 'Tonic-Anchored Degrees (1–7)',
      desc: 'Hear the I–IV–V–I cadence, then identify single notes on the 12-Degree Board.',
      color: 'border-emerald-500',
      moduleIds: ['ear-scale-degree']
    },
    {
      w: 2,
      tag: 'World 2 • NNS Harmony',
      title: 'NNS Progressions & Turnarounds',
      desc: 'Distinguish IV vs V vs vi, minor plagal (4-), and 4-bar turnarounds.',
      color: 'border-sky-500',
      moduleIds: ['ear-nns-function', 'ear-cadence']
    },
    {
      w: 3,
      tag: 'World 3 • Lead Over Chords',
      title: 'Melodic Tone Over Harmony',
      desc: 'Separate and identify the upper melody scale degree over chords.',
      color: 'border-amber-500',
      moduleIds: ['ear-melody-over-chord']
    },
    {
      w: 4,
      tag: 'World 4 • Pocket Inversions',
      title: 'Triad Inversions (Root/1st/2nd)',
      desc: 'Identify Root Position, 1st Inversion, and 2nd Inversion pocket grips.',
      color: 'border-purple-500',
      moduleIds: ['ear-triad-inversion']
    },
    {
      w: 5,
      tag: 'World 5 • Conservatory Mix',
      title: 'Intervals, Qualities & Contours',
      desc: '12 Intervals, Extended Chord Qualities, and 4-Note Melodic Contours.',
      color: 'border-rose-500',
      moduleIds: ['ear-interval', 'ear-dictation', 'ear-scale-melody']
    }
  ];

  return (
    <div className="space-y-3" data-testid="ear-neck-trainer-view">
      <div className="luthier-surface p-2.5 sm:p-4 space-y-2.5 sm:space-y-3.5">
        {/* Conservatory XP, Daily Goal Ring, Practice Streak & Weak-Spot SRS Bar */}
        <TrainerMasteryBar
          profile={gamificationProfile}
          compactActiveMode={Boolean(sessionActive || earDrillActive)}
          liveStreak={earDrillActive ? earLiveStreak : streak}
          liveMultiplier={earDrillActive ? earLiveMultiplier : computeStreakMultiplier(streak)}
          recentXpToast={recentXpToast}
          onChangeDailyGoal={goal => {
            setGamificationProfile(prev => {
              const next = { ...prev, dailyXpGoal: goal };
              saveGamificationProfile(next);
              return next;
            });
          }}
          onClearWeakSpots={() => {
            setGamificationProfile(prev => {
              const next = { ...prev, weakSpots: {} };
              saveGamificationProfile(next);
              return next;
            });
          }}
          onLaunchWeakSpotWorkout={spots => {
            if (!spots || spots.length === 0) return;
            const appliedSpots = spots.filter(s => s.category === 'applied');
            const earSpots = spots.filter(s => s.category === 'ear');
            if (appliedSpots.length >= earSpots.length) {
              const weakModIds = Array.from(
                new Set(
                  appliedSpots
                    .map(s => s.moduleOrEngine)
                    .filter(id => APPLIED_STUDIES_MODULE_IDS.includes(id))
                )
              );
              setMode('levels');
              handleStartSession(
                undefined,
                weakModIds.length > 0 ? weakModIds : APPLIED_STUDIES_MODULE_IDS,
                'standard',
                undefined,
                true
              );
            } else {
              const topEar = earSpots[0];
              const engine = (topEar.moduleOrEngine as EarDrillEngineId) || 'interval_id';
              setMode('ear_classic');
              setWeakSpotEarLaunch({
                nonce: Date.now(),
                label: topEar.label.split(':')[0] || 'Mixed Ear Concepts',
                engine,
                poolIds: []
              });
            }
          }}
        />

        {/* ================================================================= */}
        {/* SINGLE WRAP-SAFE SESSION CONTROL BAR (ZERO HORIZONTAL SCROLL)     */}
        {/* ================================================================= */}
        <div
          data-testid="trainer-session-control-bar"
          className="relative flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b"
          style={{ borderColor: 'var(--pg-border)' }}
        >
          {/* Left: 5-Tab Operating Mode Selector (Hidden during Active Question Arena for Strict Arena Isolation) */}
          <div className="flex flex-wrap items-center gap-2">
            {sessionActive ? (
              <button
                type="button"
                data-testid="trainer-arena-back-btn"
                onClick={() => {
                  if (attempted === 0) {
                    soundEngine.stopAllVoices();
                    setSessionActive(false);
                    setSessionSummaryOpen(false);
                  } else {
                    handleFinishSession();
                  }
                }}
                className="luthier-btn px-3 py-1.5 text-xs font-semibold"
              >
                ← Back to Curriculum
              </button>
            ) : !earDrillActive ? (
              <>
                <div className="inline-flex flex-wrap rounded-lg luthier-well p-0.5 text-xs">
                  <button
                    type="button"
                    data-testid="trainer-mode-levels"
                    onClick={() => {
                      soundEngine.stopAllVoices();
                      setMode('levels');
                      setSessionActive(false);
                      setSessionSummaryOpen(false);
                    }}
                    className={`px-2.5 py-1.5 rounded-md font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      mode === 'levels'
                        ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] font-bold shadow'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Applied Steel
                  </button>
                  <button
                    type="button"
                    data-testid="trainer-mode-ear-academy"
                    onClick={() => {
                      soundEngine.stopAllVoices();
                      setMode('ear_classic');
                      setSessionActive(false);
                      setSessionSummaryOpen(false);
                    }}
                    className={`px-2.5 py-1.5 rounded-md font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      mode === 'ear_classic'
                        ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] font-bold shadow'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Ear: Classic
                  </button>
                  <button
                    type="button"
                    data-testid="trainer-mode-ear-easy"
                    onClick={() => {
                      soundEngine.stopAllVoices();
                      setMode('ear_easy');
                      setSessionActive(false);
                      setSessionSummaryOpen(false);
                    }}
                    className={`px-2.5 py-1.5 rounded-md font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      mode === 'ear_easy'
                        ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] font-bold shadow'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Ear: Foundations
                  </button>
                  <button
                    type="button"
                    data-testid="trainer-mode-arcade-blitz"
                    onClick={() => {
                      soundEngine.stopAllVoices();
                      setMode('arcade_blitz');
                      setSessionActive(false);
                      setSessionSummaryOpen(false);
                    }}
                    className={`px-2.5 py-1.5 rounded-md font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      mode === 'arcade_blitz'
                        ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] font-bold shadow'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Arcade Blitz
                  </button>
                  <button
                    type="button"
                    data-trainer-tab="custom"
                    data-testid="trainer-mode-custom"
                    onClick={() => {
                      soundEngine.stopAllVoices();
                      setMode('custom');
                      setSessionActive(false);
                      setSessionSummaryOpen(false);
                    }}
                    className={`px-2.5 py-1.5 rounded-md font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      mode === 'custom'
                        ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] font-bold shadow'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Custom Programs
                  </button>
                </div>

                {/* Persistent Quick-Resume Continue Pill */}
                {continueBannerLabel && (
                  <button
                    type="button"
                    data-testid="trainer-continue-pill"
                    onClick={() => {
                      if (mode === 'levels') {
                        handleStartSession();
                      } else if (externalResumeTriggerRef.current) {
                        externalResumeTriggerRef.current();
                      } else {
                        setMode('ear_classic');
                        setTimeout(() => externalResumeTriggerRef.current?.(), 40);
                      }
                    }}
                    className="luthier-btn px-2.5 py-1.5 text-[11px] font-semibold text-emerald-300 leading-snug"
                    title={`Resume ${continueBannerLabel}`}
                  >
                    Resume: {continueBannerLabel}
                  </button>
                )}

                {/* Applied Steel Format Switch: Standard vs Timed Round */}
                {mode === 'levels' && (
                  <div className="inline-flex flex-wrap items-center gap-1 rounded-lg luthier-well p-0.5 text-xs">
                    <button
                      type="button"
                      data-testid="trainer-format-standard"
                      onClick={() => {
                        setSessionFormat('standard');
                        setSessionActive(false);
                      }}
                      className={`px-2.5 py-1.5 rounded-md font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        sessionFormat === 'standard'
                          ? 'bg-[var(--pg-bg-elevated)] text-white border border-[var(--pg-border-bright)]'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Standard
                    </button>
                    {sessionFormat === 'standard' && (
                      <select
                        aria-label="Question Count"
                        value={questionCount}
                        onChange={e => setQuestionCount(parseInt(e.target.value, 10) || 10)}
                        className="px-1.5 py-1 rounded border border-[var(--pg-border)] bg-[var(--pg-bg-card)] text-amber-300 font-mono font-bold text-[11px]"
                      >
                        <option value={5}>5 Qs</option>
                        <option value={10}>10 Qs</option>
                        <option value={15}>15 Qs</option>
                        <option value={20}>20 Qs</option>
                        <option value={30}>30 Qs</option>
                      </select>
                    )}
                    <button
                      type="button"
                      data-testid="trainer-mode-timetrial"
                      onClick={() => {
                        setSessionFormat('blitz');
                        setSessionActive(false);
                      }}
                      className={`px-2.5 py-1.5 rounded-md font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        sessionFormat === 'blitz'
                          ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] font-bold shadow'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Timed Round
                    </button>
                    {sessionFormat === 'blitz' && (
                      <div className="inline-flex items-center gap-0.5 pr-1 font-mono">
                        {[60, 120, 180, 300].map(s => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => setBlitzSec(s)}
                            className={`px-1.5 py-0.5 rounded text-[11px] font-bold cursor-pointer ${
                              blitzSec === s
                                ? 'bg-amber-400 text-slate-950'
                                : 'bg-[var(--pg-bg-card)] text-slate-300 hover:text-white'
                            }`}
                          >
                            {s / 60}m
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </>
            ) : null}
          </div>

          {/* Center/Right Context Controls: Multi-Timbre Selector + Audio Options + Primary Action */}
          <div className="flex flex-wrap items-center gap-2 font-ui text-xs">
            {/* Multi-Timbre Studio Quick Pill */}
            <div className="inline-flex items-center gap-1.5 rounded-lg luthier-well px-2 py-1">
              <span className="text-[11px] font-semibold text-amber-300">Timbre:</span>
              <select
                aria-label="Timbre Profile"
                data-testid="trainer-timbre-select"
                value={selectedTimbre}
                onChange={e => handleSelectTimbre(e.target.value as TimbreProfileId)}
                className="border border-[var(--pg-border)] bg-[var(--pg-bg-card)] rounded px-1.5 py-0.5 text-[11px] font-semibold cursor-pointer"
                style={{ color: 'var(--pg-text-main)' }}
              >
                {TIMBRE_PROFILES_META.map(t => (
                  <option key={t.id} value={t.id}>
                    {t.shortLabel}
                  </option>
                ))}
              </select>
            </div>

            {/* Audio / Options Popover Button */}
            <div className="relative" ref={audioPopoverRef}>
              <button
                type="button"
                data-testid="trainer-audio-options-btn"
                onClick={() => setAudioPopoverOpen(prev => !prev)}
                className={`luthier-btn px-2.5 py-1.5 text-xs ${
                  audioPopoverOpen ? 'border-[var(--pg-accent-amber)] text-amber-300' : ''
                }`}
              >
                Audio Options ▾
              </button>

              {audioPopoverOpen && (
                <div
                  data-testid="trainer-audio-options-popover"
                  style={audioPopoverStyle}
                  className="luthier-popover absolute right-0 mt-1.5 w-80 p-3.5 z-50 space-y-3 text-xs font-ui"
                >
                  <div className="flex items-center justify-between pb-1.5 border-b" style={{ borderColor: 'var(--pg-border)' }}>
                    <span className="font-semibold text-amber-300 uppercase text-[11px] tracking-wider">
                      Audio &amp; Ear Studio Options
                    </span>
                    <button
                      type="button"
                      onClick={() => setAudioPopoverOpen(false)}
                      className="text-slate-400 hover:text-white font-bold cursor-pointer"
                    >
                      ×
                    </button>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold uppercase text-amber-300">
                      Instrument Timbre Patch
                    </label>
                    <select
                      aria-label="Audio Popover Timbre Profile"
                      data-testid="trainer-popover-timbre-select"
                      value={selectedTimbre}
                      onChange={e => handleSelectTimbre(e.target.value as TimbreProfileId)}
                      className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white font-bold text-xs"
                    >
                      {TIMBRE_PROFILES_META.map(t => (
                        <option key={t.id} value={t.id}>
                          {t.shortLabel}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold uppercase text-slate-400">
                      Auto-Rotate Timbre (Prevent Timbre Memorization)
                    </label>
                    <select
                      aria-label="Auto-Rotate Timbre"
                      data-testid="trainer-autorotate-timbre-select"
                      value={autoRotateTimbre}
                      onChange={e =>
                        handleChangeAutoRotate(e.target.value as AutoRotateTimbreMode)
                      }
                      className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white font-bold text-xs"
                    >
                      <option value="off">Off (Fixed Instrument)</option>
                      <option value="every_drill">Every New Drill</option>
                      <option value="every_1">Every Question (1 Q)</option>
                      <option value="every_4">Every 4 Questions</option>
                      <option value="every_6">Every 6 Questions</option>
                      <option value="every_8">Every 8 Questions</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold uppercase text-slate-400">
                      Sustain &amp; Gate Mode
                    </label>
                    <select
                      aria-label="Sustain Mode"
                      data-testid="trainer-sustain-mode-select"
                      value={sustainMode}
                      onChange={e => handleChangeSustainMode(e.target.value as SustainMode)}
                      className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white font-bold text-xs"
                    >
                      <option value="natural">Natural Decay</option>
                      <option value="gated_on_answer">Gated on Answer (Auto-Mute on Submit)</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold uppercase text-slate-400">
                      Notation Display System
                    </label>
                    <select
                      aria-label="Notation System"
                      data-testid="trainer-notation-system-select"
                      value={notationSystem}
                      onChange={e =>
                        setNotationSystem(e.target.value as NotationSystemId)
                      }
                      className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white font-bold text-xs"
                    >
                      <option value="english">Pitch Letters (C, D, E)</option>
                      <option value="solfege">Movable-Do Solfege (Do, Re, Mi)</option>
                      <option value="nashville">Nashville Numbers (1, 2, 3)</option>
                      <option value="german">Germanic (C, D, E ... H, B)</option>
                    </select>
                  </div>

                  <div className="space-y-1.5 pt-1 border-t border-slate-800">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-emerald-400">Tonic Key:</span>
                      <select
                        aria-label="Ear Training Tonic Key"
                        data-testid="ear-tonic-key-select"
                        value={earTonicKey}
                        onChange={e => {
                          const nextK = e.target.value;
                          if (nextK !== 'random') {
                            Note.setGlobalPreferFlats(isSmartFlatKey(nextK));
                          }
                          setEarTonicKey(nextK);
                        }}
                        className="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-xs font-bold text-amber-300"
                      >
                        <option value="random">Roving (All 12 Keys)</option>
                        {CHROMATIC_SMART.map(k => {
                          const kMeta = getSmartKeySignatureMeta(k);
                          return (
                            <option key={k} value={k}>
                              {k} ({kMeta.signatureBadge})
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <label className="inline-flex items-center gap-1.5 text-amber-300 text-[11px] cursor-pointer">
                        <input
                          type="checkbox"
                          data-testid="toggle-cadential-priming"
                          checked={cadentialPrimingEnabled}
                          onChange={e => setCadentialPrimingEnabled(e.target.checked)}
                          className="rounded text-amber-500"
                        />
                        <span>Cadence I–IV–V7–I</span>
                      </label>
                      <label className="inline-flex items-center gap-1.5 text-slate-300 text-[11px] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={autoPlayEarAudio}
                          onChange={e => setAutoPlayEarAudio(e.target.checked)}
                          className="rounded text-emerald-500"
                        />
                        <span>Auto-Play Audio</span>
                      </label>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {!sessionActive && !earDrillActive && (mode === 'levels' || mode === 'custom') && (
              <>
                <select
                  aria-label="Fret Range"
                  value={fretRange}
                  onChange={e => setFretRange(parseInt(e.target.value, 10))}
                  className="px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-200 font-bold text-xs"
                >
                  <option value={12}>Frets 0–12</option>
                  <option value={24}>Frets 0–24</option>
                </select>

                {(appliedCategoryFilter === 'grip-chord-id' ||
                  appliedCategoryFilter === 'chord-input' ||
                  appliedCategoryFilter === 'name-that-interval' ||
                  appliedCategoryFilter === 'all_applied' ||
                  (appliedCategoryFilter === 'tier' && level >= 2) ||
                  (mode === 'custom' &&
                    selectedMods.some(m =>
                      ['grip-chord-id', 'chord-input', 'name-that-interval'].includes(m)
                    ))) && (
                  <div
                    data-testid="trainer-grip-difficulty-selector"
                    className="inline-flex items-center rounded-lg bg-slate-950 p-0.5 border border-slate-700 text-[11px]"
                    title="Applied Steel Difficulty Level (Lv 1: Adjacent/Single Fret • Lv 2: ≤3 Frets & ≤1 Oct • Lv 3: All Strings & ≤3 Frets • Lv 4: All Strings & ±12 Frets)"
                  >
                    {([1, 2, 3, 4] as TrainerGripDifficultyLevel[]).map(dLvl => (
                      <button
                        key={dLvl}
                        type="button"
                        data-testid={`trainer-difficulty-lv-${dLvl}`}
                        onClick={() => setGripDifficulty(dLvl)}
                        className={`px-2 py-1 rounded font-extrabold cursor-pointer transition-colors ${
                          gripDifficulty === dLvl
                            ? 'bg-amber-500 text-slate-950'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        Lv {dLvl}
                      </button>
                    ))}
                  </div>
                )}

                {(appliedCategoryFilter === 'name-that-interval' ||
                  (mode === 'custom' && selectedMods.includes('name-that-interval'))) && (
                  <div
                    data-testid="trainer-interval-variant-selector"
                    className="inline-flex items-center rounded-lg bg-slate-950 p-0.5 border border-slate-700 text-[11px]"
                    title="Name That Interval Variant Mode: Both, 2-Node Dyad Only, or Band Chord [X] Context"
                  >
                    {(
                      [
                        { id: 'both', label: 'Both' },
                        { id: 'dyad', label: '2-Node' },
                        { id: 'band_chord', label: 'Band [X]' }
                      ] as const
                    ).map(vOpt => (
                      <button
                        key={vOpt.id}
                        type="button"
                        data-testid={`trainer-interval-variant-${vOpt.id}`}
                        onClick={() => setIntervalVariantMode(vOpt.id)}
                        className={`px-2 py-1 rounded font-extrabold cursor-pointer transition-colors ${
                          intervalVariantMode === vOpt.id
                            ? 'bg-emerald-500 text-slate-950'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {vOpt.label}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}

            {mode === 'levels' && !sessionActive && (
              <button
                type="button"
                data-testid="launch-training-session-btn"
                onClick={() => handleStartSession()}
                className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-extrabold text-white shadow-md cursor-pointer"
              >
                ▶ Start {sessionFormat === 'blitz' ? `Blitz (${blitzSec / 60}m)` : 'Session'}
              </button>
            )}

            {sessionActive && (
              <div className="flex flex-wrap items-center gap-2">
                <span
                  data-testid="trainer-hud-score-streak"
                  className="inline-flex flex-wrap items-center gap-2 px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono text-slate-200"
                >
                  {sessionFormat === 'blitz' ? (
                    <strong className="inline-flex items-center gap-1 text-amber-400">
                      <Timer className="w-3.5 h-3.5" />
                      <span>
                        {Math.floor(blitzRemainingSec / 60)}:
                        {String(blitzRemainingSec % 60).padStart(2, '0')}
                      </span>
                    </strong>
                  ) : (
                    <strong className="text-sky-300">
                      Q {currentIdx + 1}/{questions.length || questionCount}
                    </strong>
                  )}
                  <span className="text-slate-600">·</span>
                  <span>
                    Score <strong className="text-emerald-400">{score}/{attempted}</strong>
                  </span>
                  <span className="text-slate-600">·</span>
                  <span className="inline-flex items-center gap-1">
                    <strong className="text-amber-300">Streak {streak}</strong>
                    <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-black text-amber-300">
                      {computeStreakMultiplier(streak)}×
                    </span>
                  </span>
                  <span className="text-slate-600">·</span>
                  <strong className="text-amber-300">+{appliedRoundXp} XP</strong>
                </span>
                <button
                  type="button"
                  data-testid="end-session-btn"
                  onClick={() => handleFinishSession()}
                  className="px-3 py-1.5 rounded-lg bg-rose-600/90 hover:bg-rose-500 text-white text-xs font-extrabold cursor-pointer"
                >
                  ✕ Exit &amp; Summary
                </button>
              </div>
            )}
          </div>
        </div>

        {/* ================================================================= */}
        {/* STATE 1: DEDICATED SESSION SUMMARY & SCORING SCREEN               */}
        {/* ================================================================= */}
        {!sessionActive && sessionSummaryOpen ? (() => {
          const avgAppliedLatency =
            appliedLatencies.length > 0
              ? appliedLatencies.reduce((a, b) => a + b, 0) / appliedLatencies.length
              : 2.8;
          const evalStars = evaluateDrillAttemptStars({
            correctCount: score,
            totalQuestions: Math.max(1, attempted),
            avgLatencySec: avgAppliedLatency,
            targetFastSec: 2.4,
            targetPassSec: 4.5
          });
          const missedIndices = new Set(
            sessionAttempts.filter(a => !a.isCorrect).map(a => a.questionIndex - 1)
          );
          const missedQuestions = questions.filter((_, idx) => missedIndices.has(idx));

          return (
          <div
            data-testid="quiz-session-summary-screen"
            className="p-4 rounded-2xl bg-slate-950 border-2 border-emerald-500/60 space-y-4 shadow-2xl"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-300 text-xs font-mono font-extrabold">
                  <span>{milestoneBadge}</span>
                  <span>•</span>
                  <span
                    className="inline-flex items-center gap-0.5"
                    aria-label={`${evalStars.stars} out of 5 stars`}
                  >
                    {[1, 2, 3, 4, 5].map(starIdx => (
                      <Star
                        key={starIdx}
                        className={`w-3.5 h-3.5 ${
                          starIdx <= evalStars.stars
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-600'
                        }`}
                      />
                    ))}
                  </span>
                </div>
                <h3 className="text-base font-console font-extrabold text-white">
                  Session Summary ({currentNeck.toUpperCase()})
                </h3>
              </div>

              <div className="flex items-center gap-2 flex-wrap font-mono">
                {missedQuestions.length > 0 && (
                  <button
                    type="button"
                    data-testid="retry-missed-questions-btn"
                    onClick={() =>
                      handleStartSession(missedQuestions, undefined, 'standard', undefined, true)
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-xs font-extrabold text-slate-950 shadow cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Retry Missed ({missedQuestions.length})</span>
                  </button>
                )}
                <button
                  type="button"
                  data-testid="start-new-session-btn"
                  onClick={() => handleStartSession()}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-extrabold text-white shadow cursor-pointer"
                >
                  ▶ New Round
                </button>
                <button
                  type="button"
                  data-testid="return-to-setup-btn"
                  onClick={() => setSessionSummaryOpen(false)}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
                >
                  Curriculum Setup
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 font-mono text-center">
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <div className="text-[10px] font-bold uppercase text-slate-400">Accuracy</div>
                <div
                  data-testid="summary-accuracy-pct"
                  className="text-xl font-extrabold text-emerald-400 mt-0.5"
                >
                  {finalAccuracy}%
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <div className="text-[10px] font-bold uppercase text-slate-400">Correct / Missed</div>
                <div
                  data-testid="summary-correct-breakdown"
                  className="text-base font-extrabold text-white mt-1 inline-flex items-center justify-center gap-1.5"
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
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <div className="text-[10px] font-bold uppercase text-slate-400">Best Streak</div>
                <div
                  data-testid="summary-best-streak"
                  className="text-xl font-extrabold text-amber-400 mt-0.5"
                >
                  {bestStreak}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <div className="text-[10px] font-bold uppercase text-slate-400">Avg Speed</div>
                <div className="text-xl font-extrabold text-sky-400 mt-0.5">
                  {avgAppliedLatency.toFixed(1)}s
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 col-span-2 sm:col-span-1">
                <div className="text-[10px] font-bold uppercase text-slate-400">XP Earned</div>
                <div className="text-xl font-extrabold text-amber-300 mt-0.5 inline-flex items-center justify-center gap-1">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>+{appliedRoundXp}</span>
                </div>
              </div>
            </div>

            <div
              data-testid="session-review-list"
              className="max-h-72 overflow-y-auto studio-scroll space-y-1.5 pr-1"
            >
              {sessionAttempts.map(rec => (
                <div
                  key={rec.questionIndex}
                  className={`p-2.5 rounded-xl border text-xs font-mono space-y-1 ${
                    rec.isCorrect
                      ? 'bg-emerald-950/20 border-emerald-500/40'
                      : 'bg-rose-950/25 border-rose-500/50'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-white">
                      #{rec.questionIndex} • {rec.prompt}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-extrabold ${
                        rec.isCorrect ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
                      }`}
                    >
                      {rec.isCorrect ? '✓ CORRECT' : `✗ ${rec.userChoice} → ${rec.correctAnswer}`}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400">{rec.explanation}</div>
                </div>
              ))}
            </div>
          </div>
          );
        })() : !sessionActive ? (
          /* ================================================================= */
          /* STATE 2: UNIFIED CURRICULUM CARDS & NEXT-GEN EAR TRAINING HUB     */
          /* ================================================================= */
          <div className="space-y-3">
            {mode === 'levels' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-sky-400 font-mono">
                    Applied Steel Curriculum
                  </span>
                  <button
                    type="button"
                    data-testid="applied-category-all_applied"
                    data-module-id="all_applied"
                    data-module-title={`All ${APPLIED_STUDIES_MODULE_IDS.length} Applied Steel Drills Mix`}
                    data-module-accuracy={overallProficiencySummary.pct}
                    onClick={() => setAppliedCategoryFilter('all_applied')}
                    className={`trainer-module-card drill-launch-card min-h-[42px] touch-manipulation px-2.5 py-1 rounded-lg text-[11px] font-mono font-extrabold cursor-pointer transition-colors ${
                      appliedCategoryFilter === 'all_applied'
                        ? 'bg-amber-500 text-slate-950 shadow'
                        : 'bg-slate-950 text-amber-300 border border-slate-700 hover:border-amber-500/50'
                    }`}
                  >
                    All {APPLIED_STUDIES_MODULE_IDS.length} Applied Steel Drills Mix
                  </button>
                </div>

                {/* Unified 2x2 Grid of 4 Applied Steel Tier Cards with Nested Individual Drill Pills */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {appliedTiersSpec.map(tier => {
                    const isTierSelected =
                      appliedCategoryFilter === 'tier' && level === tier.lvl;
                    const tierMods = tier.moduleIds
                      .map(id => TRAINER_MODULES_META.find(m => m.id === id))
                      .filter(Boolean) as typeof TRAINER_MODULES_META;

                    return (
                      <div
                        key={tier.lvl}
                        data-testid={`applied-tier-btn-${tier.lvl}`}
                        data-module-id={`tier-${tier.lvl}`}
                        data-module-title={`${tier.tag}: ${tier.title}`}
                        data-module-accuracy={overallProficiencySummary.pct}
                        data-tooltip={tier.desc}
                        title={tier.desc}
                        onClick={() => {
                          setAppliedCategoryFilter('tier');
                          setLevel(tier.lvl);
                        }}
                        className={`trainer-module-card drill-launch-card p-3.5 rounded-xl border-2 transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                          isTierSelected
                            ? `${tier.color} bg-sky-950/25 shadow-md`
                            : 'border-slate-800 bg-slate-950 hover:border-slate-700'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-extrabold uppercase text-sky-400 font-mono">
                              {tier.tag}
                            </span>
                            {isTierSelected && (
                              <span className="px-2 py-0.5 rounded bg-sky-600 text-[10px] font-mono font-extrabold text-white">
                                Active Tier
                              </span>
                            )}
                          </div>
                          <div className="text-sm font-bold text-white mt-0.5">{tier.title}</div>
                        </div>

                        {/* Embedded Individual Drill Pills */}
                        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-800/80">
                          {tierMods.map(modItem => {
                            const isFocused = appliedCategoryFilter === modItem.id;
                            const st = moduleStats[modItem.id];
                            const totalQs = st ? Number(st.total ?? st.attempts ?? 0) : 0;
                            const pctVal = totalQs > 0 ? Math.round((st.correct / totalQs) * 100) : null;
                            const badgeColorClass =
                              pctVal === null
                                ? isFocused
                                  ? 'bg-slate-950/25 text-slate-900'
                                  : 'bg-slate-800/80 text-slate-400'
                                : pctVal >= 85
                                ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-500/40'
                                : pctVal >= 65
                                ? 'bg-amber-500/25 text-amber-300 border border-amber-500/40'
                                : 'bg-rose-500/25 text-rose-300 border border-rose-500/40';
                            return (
                              <div
                                key={modItem.id}
                                data-module-id={modItem.id}
                                data-module-title={modItem.label}
                                data-module-accuracy={pctVal ?? 0}
                                className={`trainer-module-card drill-launch-card inline-flex items-center rounded-lg border text-[11px] font-mono transition-colors ${
                                  isFocused
                                    ? 'bg-amber-500 text-slate-950 border-amber-300 font-extrabold shadow'
                                    : 'bg-slate-900 text-slate-200 border-slate-700 hover:border-sky-400'
                                }`}
                              >
                                <button
                                  type="button"
                                  data-testid={`applied-category-${modItem.id}`}
                                  data-module-id={modItem.id}
                                  data-module-title={modItem.label}
                                  data-module-accuracy={pctVal ?? 0}
                                  onClick={e => {
                                    e.stopPropagation();
                                    setAppliedCategoryFilter(modItem.id);
                                  }}
                                  title={modItem.desc}
                                  className="px-2.5 py-1 cursor-pointer flex items-center gap-1.5"
                                >
                                  <span>{modItem.shortLabel}</span>
                                  <span
                                    data-testid={`module-proficiency-badge-${modItem.id}`}
                                    className={`text-[9.5px] px-1.5 py-0.2 rounded font-bold ${badgeColorClass}`}
                                  >
                                    {pctVal !== null ? `${pctVal}% · ${totalQs} Qs` : 'New'}
                                  </span>
                                </button>
                                <button
                                  type="button"
                                  data-testid={`quick-start-${modItem.id}`}
                                  onClick={e => {
                                    e.stopPropagation();
                                    setAppliedCategoryFilter(modItem.id);
                                    handleStartSession(undefined, [modItem.id]);
                                  }}
                                  title={`Launch ${modItem.label} immediately`}
                                  className={`px-2 py-1 border-l cursor-pointer font-extrabold ${
                                    isFocused
                                      ? 'border-amber-700/40 hover:bg-amber-400 text-slate-950'
                                      : 'border-slate-700 hover:bg-emerald-600 hover:text-white text-emerald-400'
                                  }`}
                                >
                                  ▶
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {(mode === 'ear_classic' || mode === 'ear_easy' || mode === 'arcade_blitz') && (
              <TrainerEarModeWorkspace
                psg={psg}
                currentNeck={currentNeck}
                activeSubMode={mode}
                tonicKey={earTonicKey}
                cadentialPrimingEnabled={cadentialPrimingEnabled}
                autoPlayAudio={autoPlayEarAudio}
                notationSystem={notationSystem}
                resetNonce={earWorkspaceResetNonce}
                externalWeakSpotLaunch={weakSpotEarLaunch}
                onSyncQuizNeckState={onSyncQuizNeckState}
                quizInteractionRef={quizInteractionRef}
                onOpenAudioPopover={() => setAudioPopoverOpen(true)}
                onLaunchAppliedSteelBlitz={(moduleId, durationSec) => {
                  setMode('levels');
                  setSessionFormat('blitz');
                  setBlitzSec(durationSec);
                  setAppliedCategoryFilter(moduleId);
                  handleStartSession(undefined, [moduleId], 'blitz', durationSec);
                }}
                onActiveDrillChange={(isActive, resumeInfo) => {
                  setEarDrillActive(isActive);
                  if (resumeInfo?.label) {
                    setContinueBannerLabel(resumeInfo.label);
                  }
                }}
                onQuestionGraded={info => {
                  setEarLiveStreak(info.streakAfterAnswer);
                  setEarLiveMultiplier(info.multiplier);
                  setRecentXpToast({
                    xp: info.xpEarned,
                    speedTier: info.speedTier,
                    multiplier: info.multiplier,
                    key: Date.now()
                  });
                  setGamificationProfile(prev => {
                    const withAttempt = recordConceptAttempt(prev, {
                      key: info.key,
                      category: 'ear',
                      moduleOrEngine: info.engine,
                      label: info.label,
                      isCorrect: info.isCorrect,
                      latencyMs: info.latencySec * 1000
                    });
                    const updated = recordPracticeActivityForDate(withAttempt, info.xpEarned);
                    updated.bestComboStreak = Math.max(updated.bestComboStreak || 0, info.streakAfterAnswer);
                    saveGamificationProfile(updated);
                    return updated;
                  });
                }}
                onRoundCompleted={info => {
                  if (info.bonusXp > 0) {
                    setGamificationProfile(prev => {
                      const nextProf = recordPracticeActivityForDate(prev, info.bonusXp);
                      if (info.stars === 5) {
                        nextProf.flawlessRoundsCount = (nextProf.flawlessRoundsCount || 0) + 1;
                      }
                      saveGamificationProfile(nextProf);
                      return nextProf;
                    });
                  }
                }}
                externalResumeTriggerRef={externalResumeTriggerRef}
              />
            )}

            {mode === 'custom' && (
              <div className="space-y-4">
                <TrainerEarModeWorkspace
                  psg={psg}
                  currentNeck={currentNeck}
                  activeSubMode="custom_programs"
                  tonicKey={earTonicKey}
                  cadentialPrimingEnabled={cadentialPrimingEnabled}
                  autoPlayAudio={autoPlayEarAudio}
                  notationSystem={notationSystem}
                  resetNonce={earWorkspaceResetNonce}
                  externalWeakSpotLaunch={weakSpotEarLaunch}
                  onSyncQuizNeckState={onSyncQuizNeckState}
                  quizInteractionRef={quizInteractionRef}
                  onOpenAudioPopover={() => setAudioPopoverOpen(true)}
                  onLaunchAppliedSteelBlitz={(moduleId, durationSec) => {
                    setMode('levels');
                    setSessionFormat('blitz');
                    setBlitzSec(durationSec);
                    setAppliedCategoryFilter(moduleId);
                    handleStartSession(undefined, [moduleId], 'blitz', durationSec);
                  }}
                  onActiveDrillChange={(isActive, resumeInfo) => {
                    setEarDrillActive(isActive);
                    if (resumeInfo?.label) {
                      setContinueBannerLabel(resumeInfo.label);
                    }
                  }}
                  onQuestionGraded={info => {
                    setEarLiveStreak(info.streakAfterAnswer);
                    setEarLiveMultiplier(info.multiplier);
                    setRecentXpToast({
                      xp: info.xpEarned,
                      speedTier: info.speedTier,
                      multiplier: info.multiplier,
                      key: Date.now()
                    });
                    setGamificationProfile(prev => {
                      const withAttempt = recordConceptAttempt(prev, {
                        key: info.key,
                        category: 'ear',
                        moduleOrEngine: info.engine,
                        label: info.label,
                        isCorrect: info.isCorrect,
                        latencyMs: info.latencySec * 1000
                      });
                      const updated = recordPracticeActivityForDate(withAttempt, info.xpEarned);
                      updated.bestComboStreak = Math.max(updated.bestComboStreak || 0, info.streakAfterAnswer);
                      saveGamificationProfile(updated);
                      return updated;
                    });
                  }}
                  onRoundCompleted={info => {
                    if (info.bonusXp > 0) {
                      setGamificationProfile(prev => {
                        const nextProf = recordPracticeActivityForDate(prev, info.bonusXp);
                        if (info.stars === 5) {
                          nextProf.flawlessRoundsCount = (nextProf.flawlessRoundsCount || 0) + 1;
                        }
                        saveGamificationProfile(nextProf);
                        return nextProf;
                      });
                    }
                  }}
                  externalResumeTriggerRef={externalResumeTriggerRef}
                />

                {!earDrillActive && (
                  <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold uppercase text-sky-400 font-mono">
                        Applied Steel Custom Module Mix ({selectedMods.length} of{' '}
                        {TRAINER_MODULES_META.length} active):
                      </span>
                      <div className="flex flex-wrap gap-1.5 font-mono">
                        <button
                          type="button"
                          onClick={() => setSelectedMods(APPLIED_STUDIES_MODULE_IDS)}
                          className="px-2.5 py-1 rounded bg-sky-950/60 border border-sky-500/40 text-sky-300 hover:text-white font-semibold cursor-pointer"
                        >
                          All {APPLIED_STUDIES_MODULE_IDS.length} Applied Steel ({APPLIED_STUDIES_MODULE_IDS.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedMods([])}
                          className="px-2.5 py-1 rounded bg-slate-900 text-slate-400 hover:text-white cursor-pointer"
                        >
                          Clear
                        </button>
                        <button
                          type="button"
                          data-testid="launch-custom-applied-session-btn"
                          onClick={() => handleStartSession(undefined, selectedMods)}
                          className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold cursor-pointer"
                        >
                          ▶ Launch Custom Applied Mix
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
                      {TRAINER_MODULES_META.filter(m =>
                        APPLIED_STUDIES_MODULE_IDS.includes(m.id)
                      ).map(modItem => {
                        const checked = selectedMods.includes(modItem.id);
                        return (
                          <label
                            key={modItem.id}
                            title={modItem.desc}
                            className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border transition-colors cursor-pointer ${
                              checked
                                ? 'bg-slate-900 border-sky-500/50 text-white'
                                : 'bg-slate-950/60 border-slate-800 text-slate-400 opacity-75'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={e => {
                                  if (e.target.checked)
                                    setSelectedMods([...selectedMods, modItem.id]);
                                  else
                                    setSelectedMods(selectedMods.filter(m => m !== modItem.id));
                                }}
                                className="rounded text-sky-500 shrink-0"
                              />
                              <span className="font-bold truncate">{modItem.label}</span>
                            </div>
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-950 text-sky-400 shrink-0">
                              {modItem.badge.split('•')[1]?.trim() || modItem.badge}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Compact 1-Row Collapsible Scoreboard Telemetry Strip (Setup View) */}
            {!earDrillActive && (
              <div
                data-testid="trainer-compact-scoreboard-strip"
                className="pt-2 border-t border-slate-800 space-y-2"
              >
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs">
                <div className="flex flex-wrap items-center gap-3">
                  <span
                    data-testid="trainer-overall-proficiency-badge"
                    className="text-slate-300 font-bold"
                  >
                    Overall Proficiency:{' '}
                    <strong
                      className={
                        overallProficiencySummary.totalAttempts === 0
                          ? 'text-slate-400'
                          : overallProficiencySummary.pct >= 85
                          ? 'text-emerald-400'
                          : overallProficiencySummary.pct >= 65
                          ? 'text-amber-400'
                          : 'text-rose-400'
                      }
                    >
                      {overallProficiencySummary.pct}% ({overallProficiencySummary.totalAttempts} Qs)
                    </strong>
                  </span>
                  <span className="text-slate-600">·</span>
                  <span className="text-slate-400">
                    Best Score: <strong className="text-amber-400">{bestScore}</strong>
                  </span>
                  <span className="text-slate-600">·</span>
                  <span className="text-slate-400">
                    Best QPM: <strong className="text-sky-400">{bestQpm.toFixed(1)}</strong>
                  </span>
                  <span className="text-slate-600">·</span>
                  <span className="text-slate-400">
                    Best Streak: <strong className="text-emerald-400">{bestHistoricalStreak}</strong>
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    data-testid="toggle-recent-runs-btn"
                    onClick={() => setRecentRunsExpanded(prev => !prev)}
                    className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-bold text-slate-300 cursor-pointer"
                  >
                    View Recent Runs ({scoreboard.length}) {recentRunsExpanded ? '▴' : '▾'}
                  </button>
                  <button
                    type="button"
                    data-testid="trainer-clear-records-btn"
                    onClick={() => setShowClearRecordsModal(true)}
                    className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-rose-950/60 border border-slate-700 hover:border-rose-500/60 text-[11px] font-bold text-slate-300 hover:text-rose-300 cursor-pointer transition-colors"
                  >
                    Clear Records
                  </button>
                </div>
              </div>

              {showClearRecordsModal && (
                <div
                  id="pgClearRecordsModal"
                  data-testid="pg-clear-records-modal"
                  className="fixed inset-0 z-[120] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
                  onClick={() => setShowClearRecordsModal(false)}
                >
                  <div
                    className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl p-4 space-y-3 font-mono"
                    onClick={e => e.stopPropagation()}
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-extrabold text-white">Clear Trainer Records</h4>
                      <button
                        type="button"
                        onClick={() => setShowClearRecordsModal(false)}
                        className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 hover:text-white text-xs cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Choose whether to reset the current curriculum track or clear all lifetime Trainer &amp; Ear Training records across Pedalgogue.
                    </p>
                    <div className="flex flex-col gap-2 pt-1">
                      <button
                        type="button"
                        data-testid="clear-current-track-records-btn"
                        onClick={() => {
                          if (mode === 'levels') {
                            setModuleStats({});
                            try {
                              localStorage.removeItem('psg_trainer_module_stats_v2');
                              localStorage.removeItem('pg_trainer_lifetime_v1');
                            } catch (e) {}
                          } else {
                            try {
                              localStorage.removeItem('pedalgogue_ear_curriculum_progress_v1');
                              localStorage.removeItem('pedalgogue_ear_arcade_leaderboard_v1');
                              localStorage.removeItem('pg_ear_progress_v1');
                            } catch (e) {}
                            setEarWorkspaceResetNonce(n => n + 1);
                          }
                          setShowClearRecordsModal(false);
                        }}
                        className="w-full px-3 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/60 text-amber-200 font-bold text-xs cursor-pointer text-left"
                      >
                        Reset Current Track Only (
                        {mode === 'levels'
                          ? 'Applied Steel'
                          : mode === 'ear_classic'
                          ? 'Ear: Classic'
                          : mode === 'ear_easy'
                          ? 'Ear: Foundations'
                          : mode === 'arcade_blitz'
                          ? 'Arcade Blitz'
                          : 'Custom Programs'}
                        )
                      </button>
                      <button
                        type="button"
                        data-testid="clear-all-trainer-records-btn"
                        onClick={() => {
                          setModuleStats({});
                          setScoreboard([]);
                          setGamificationProfile(resetGamificationProfile());
                          try {
                            localStorage.removeItem('psg_trainer_module_stats_v2');
                            localStorage.removeItem('pg_trainer_lifetime_v1');
                            localStorage.removeItem('psg_quiz_scoreboard_v1');
                            localStorage.removeItem('pedalgogue_ear_curriculum_progress_v1');
                            localStorage.removeItem('pedalgogue_ear_arcade_leaderboard_v1');
                            localStorage.removeItem('pg_ear_progress_v1');
                          } catch (e) {}
                          setEarWorkspaceResetNonce(n => n + 1);
                          setShowClearRecordsModal(false);
                        }}
                        className="w-full px-3 py-2 rounded-xl bg-rose-600/25 hover:bg-rose-600/40 border border-rose-400/60 text-rose-200 font-bold text-xs cursor-pointer text-left"
                      >
                        Reset All Trainer &amp; Ear Training Records
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {recentRunsExpanded && (
                <div className="max-h-52 overflow-y-auto studio-scroll space-y-1.5 px-1 text-xs font-mono">
                  {scoreboard.length === 0 ? (
                    <p className="text-slate-500 text-center py-3">
                      No sessions recorded yet. Start a session above to log your accuracy and QPM.
                    </p>
                  ) : (
                    scoreboard.map((entry, sIdx) => (
                      <div
                        key={sIdx}
                        className="p-2 rounded-lg bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-2"
                      >
                        <div>
                          <span className="font-extrabold text-amber-400 mr-1.5">#{sIdx + 1}</span>
                          <strong className="text-white">{entry.neck.toUpperCase()}</strong>
                          <span className="text-[11px] text-slate-400 ml-1.5">
                            ({entry.modeLabel})
                          </span>
                        </div>
                        <div className="text-[11px]">
                          <span className="font-extrabold text-emerald-400">{entry.score} pts</span> •{' '}
                          <span className="text-sky-400">{entry.qpm.toFixed(1)} QPM</span> •{' '}
                          <span className="text-slate-400">{entry.accuracy}%</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
            )}
          </div>
        ) : (
          /* ================================================================= */
          /* STATE 3: ZERO-CLUTTER ACTIVE QUESTION ARENA (PINNED DECK)         */
          /* ================================================================= */
          <div id="trainerPinnedDeck" className="space-y-3 min-h-[340px]">
            {currentQ ? (
              <div
                id="quizPromptCard"
                data-testid="active-quiz-card"
                className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-3"
              >
                <div id="trainerPromptAndFeedbackBar" className="space-y-2.5">
                  {/* Challenge-First Hero Focal Strip */}
                  <div className="luthier-well p-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1 flex-1 min-w-[230px]">
                      {currentQ.challengeSpecs ? (
                        <>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[10px] font-extrabold uppercase tracking-widest text-emerald-400">
                              {currentQ.challengeSpecs.actionLabel}
                            </span>
                            <span
                              data-testid="quiz-module-badge"
                              className="px-2 py-0.5 rounded bg-sky-950/90 border border-sky-700/70 text-sky-300 text-[10px] font-mono font-bold"
                            >
                              {currentQ.module}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-baseline gap-2.5">
                            <div
                              data-testid="quiz-question-prompt"
                              className="font-mono text-xl sm:text-2xl font-black tracking-tight text-amber-300 leading-tight"
                            >
                              {currentQ.challengeSpecs.heroToken}
                            </div>
                            {currentQ.challengeSpecs.secondaryToken && (
                              <span className="font-mono text-sm font-extrabold text-white">
                                {currentQ.challengeSpecs.secondaryToken}
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                            {currentQ.challengeSpecs.pills.map((pill, pIdx) => (
                              <span
                                key={pIdx}
                                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-bold ${
                                  pill.tone === 'brass'
                                    ? 'border-amber-500/50 bg-amber-500/15 text-amber-200'
                                    : pill.tone === 'emerald'
                                    ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-200'
                                    : pill.tone === 'sky'
                                    ? 'border-sky-500/50 bg-sky-500/15 text-sky-200'
                                    : 'border-slate-700 bg-slate-900 text-slate-300'
                                }`}
                              >
                                <span className="text-[9.5px] uppercase opacity-75">{pill.label}:</span>
                                <span>{pill.value}</span>
                              </span>
                            ))}
                          </div>
                        </>
                      ) : (
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            data-testid="quiz-module-badge"
                            className="px-2 py-0.5 rounded bg-sky-950 border border-sky-700 text-sky-300 text-[11px] font-mono font-bold"
                          >
                            {currentQ.module}
                          </span>
                          <div
                            data-testid="quiz-question-prompt"
                            className="text-sm sm:text-base font-extrabold text-white"
                          >
                            {currentQ.prompt}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 flex-wrap font-mono">
                      {currentQ.tonicMidi && (
                        <>
                          <button
                            type="button"
                            data-testid="replay-cadence-btn"
                            onClick={() => playCadentialAnchorOnly(currentQ.tonicMidi!)}
                            className="luthier-btn px-2.5 py-1.5 text-[11px] text-sky-200 cursor-pointer"
                          >
                            Cadence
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
                            className="luthier-btn px-2.5 py-1.5 text-[11px] text-amber-200 cursor-pointer"
                          >
                            {currentQ.tonicLabel || 'Tonic'}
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
                          className="luthier-btn-live inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>Hear Prompt</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Standard Staff Sight-Reading or Melodic Reveal */}
                  {currentQ.staffSteps &&
                    (currentQ.type === 'staff-sightread' || answeredCurrent) && (
                      <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-700/80 shadow-inner">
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
                          compact={false}
                        />
                      </div>
                    )}

                  {/* Fixed-Height Answer Evaluation Bar (Zero Vertical Layout Shift Between Prompts) */}
                  <div
                    data-testid={answeredCurrent && lastFeedback ? 'quiz-feedback-banner' : 'quiz-feedback-slot'}
                    className={`w-full min-h-[46px] px-3 py-1.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 font-mono text-xs transition-colors ${
                      !answeredCurrent || !lastFeedback
                        ? 'bg-slate-900/60 border-slate-800/90 text-slate-400'
                        : lastFeedback.isCorrect
                        ? 'bg-emerald-950/60 border-emerald-500 text-emerald-200'
                        : 'bg-red-950/60 border-red-500 text-red-200'
                    }`}
                  >
                    {answeredCurrent && lastFeedback ? (
                      <>
                        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[200px]">
                          <div className="font-extrabold text-sm inline-flex items-center gap-1.5">
                            {lastFeedback.isCorrect ? (
                              <>
                                <Check className="w-4 h-4 text-emerald-400" />
                                <span>Correct!</span>
                              </>
                            ) : (
                              <>
                                <X className="w-4 h-4 text-rose-400" />
                                <span>
                                  Missed ({lastFeedback.userChoice}) · Target: {currentQ.answer}
                                </span>
                              </>
                            )}
                          </div>
                          {!lastFeedback.isCorrect && lastFeedback.explanation && (
                            <button
                              type="button"
                              data-action="explain-trainer-miss"
                              data-testid="trainer-why-btn"
                              onClick={() => setWhyExplanationOpen(prev => !prev)}
                              data-tooltip={lastFeedback.explanation}
                              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-slate-900/90 hover:bg-sky-950 border border-sky-500/60 text-[11px] font-bold text-sky-300 cursor-pointer"
                            >
                              Why? ⓘ
                              <span className="sr-only">{lastFeedback.explanation}</span>
                            </button>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            data-testid="next-question-btn"
                            onClick={() => {
                              soundEngine.init();
                              soundEngine.stopAllVoices();
                              setAnsweredCurrent(false);
                              setLastFeedback(null);
                              setWhyExplanationOpen(false);
                              if (currentIdx + 1 >= questions.length) {
                                handleFinishSession();
                              } else {
                                setCurrentIdx(ci => ci + 1);
                              }
                            }}
                            className="min-h-[34px] touch-manipulation px-3.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-extrabold text-white shadow cursor-pointer"
                          >
                            {currentIdx + 1 >= questions.length ? 'Summary ➔' : 'Next ➔'}
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="flex items-center justify-between w-full text-[11px] text-slate-400">
                        <span>Submit your answer below or on the Fretboard Cabinet</span>
                        <span className="text-slate-500">
                          {currentNeck.toUpperCase()} · Q {currentIdx + 1}/{questions.length || questionCount}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Interactive Theory & Copedent Breakdown Card (When Why? ⓘ is clicked on a miss) */}
                  {answeredCurrent && lastFeedback && !lastFeedback.isCorrect && whyExplanationOpen && (
                    <div
                      id="trainerWhyExplanationCard"
                      data-testid="trainer-why-explanation-card"
                      className="pg-why-popover p-3.5 rounded-xl bg-slate-950/98 border-2 border-sky-400/80 text-xs font-mono space-y-1.5 shadow-[0_20px_45px_rgba(0,0,0,0.85)] z-[1800]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sky-300 font-extrabold uppercase tracking-wider text-[11px]">
                          Theory &amp; Copedent Breakdown
                        </span>
                        <button
                          type="button"
                          onClick={() => setWhyExplanationOpen(false)}
                          className="text-slate-400 hover:text-white text-[11px] font-bold px-1.5 py-0.5 rounded bg-slate-800 cursor-pointer"
                        >
                          ✕ Close
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] pt-1">
                        <div className="p-2 rounded bg-slate-950/90 border border-rose-500/30">
                          <span className="text-slate-400 block text-[10px]">Your Answer</span>
                          <strong className="text-rose-300">{lastFeedback.userChoice}</strong>
                        </div>
                        <div className="p-2 rounded bg-slate-950/90 border border-emerald-500/30">
                          <span className="text-slate-400 block text-[10px]">Target Answer</span>
                          <strong className="text-emerald-300">{currentQ.answer}</strong>
                        </div>
                        <div className="p-2 rounded bg-slate-950/90 border border-amber-500/30">
                          <span className="text-slate-400 block text-[10px]">Active Copedent Pulls</span>
                          <strong className="text-amber-300">
                            {currentQ.requiredMechs && currentQ.requiredMechs.length > 0
                              ? currentQ.requiredMechs.map(m => m.replace('_Half', ' ½').replace('_Full', ' Full')).join(' + ')
                              : 'Open (Pedals Up)'}
                          </strong>
                        </div>
                      </div>
                      <div className="text-slate-200 leading-relaxed pt-1">
                        {lastFeedback.explanation}
                      </div>
                    </div>
                  )}
                </div>

                {/* Pinned Answer Board */}
                <div id="trainerPinnedAnswerDeck">
                  {renderFullPaletteAnswerBoard(currentQ)}
                </div>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
};
