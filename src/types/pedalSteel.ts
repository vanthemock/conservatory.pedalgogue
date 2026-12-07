export type NeckType = 'c6' | 'e9' | 'u12' | 'lap';

export type ThemePalette = 'pool' | 'vegas' | 'speedway' | 'tiki' | 'studio';

export type MarkerStyle = 'suits' | 'dots';

export type WorkstationMode =
  | 'chord'
  | 'scale'
  | 'gripanalyzer'
  | 'progression'
  | 'tabwriter'
  | 'nnschart'
  | 'righthand'
  | 'quiz';

export type FretboardView = 'both' | 'note' | 'interval';

export type MobileFretboardMode = 'pocket' | 'vertical' | 'scroll';

export type VoicingTypeId =
  | 'four_way_close'
  | 'drop_2'
  | 'drop_3'
  | 'drop_2_4'
  | 'two_note_shell'
  | 'three_note_shell'
  | 'rootless_ab'
  | 'tenth_voicing'
  | 'quartal'
  | 'quintal'
  | 'clusters'
  | 'so_what'
  | 'upper_structures'
  | 'true_polychord'
  | 'overtone_pyramid';

export type GrabFilter = 'all' | '4' | '3' | 'shell' | VoicingTypeId;

export type ScaleView = 'pockets' | 'harmonized' | 'bh4note' | 'runs' | 'single' | 'map';

export interface SplitRule {
  string?: number;
  stringIndex?: number;
  mechanism?: string;
  mechanisms?: string[];
  mech1?: string;
  mech2?: string;
  semitones?: number;
  type?: string;
  returnToNeutral?: boolean;
}

export interface CopedentData {
  openStrings: string[];
  mechanisms: Record<string, number[]>;
  splits?: SplitRule[];
}

export interface CopedentPreset {
  neck: NeckType;
  label: string;
  data: CopedentData;
}

export type ExclusivityRules = Record<string, string[]>;

export interface NoteCellData {
  note: NoteLike | null;
  openFretNote: NoteLike | null;
  openNote?: NoteLike | null;
  delta: number;
  isOutOfTune: boolean;
}

export interface NoteLike {
  num: number;
  name: string;
  getPitchClass(): number;
  addHalfSteps(steps: number): NoteLike;
  getName(preferFlats?: boolean): string;
  getNameWithOctave(preferFlats?: boolean): string;
  getFrequency(centOffset?: number): number;
  equalIgnoreOctave(other: NoteLike | null): boolean;
}

export interface GripCandidate {
  fret: number;
  maxFret?: number;
  isSlant?: boolean;
  slantSpan?: number;
  mechList: string[];
  mechLabel: string;
  strings: (string | number)[];
  stringFrets: (number | null)[];
  bassStringIdx: number;
  bassMidi?: number;
  bassToneType?: string | null;
  score?: number;
  notesData?: (NoteCellData | null)[];
  chord?: any;
  customNoteMeta?: Record<number, { tie?: boolean; art?: string }>;
  voicingTags?: string[];
  primaryVoicingTag?: string;
  voicingBadgeLabel?: string;
  polychordLabel?: string;
  isRootless?: boolean;
  topMidi?: number;
  topStringIdx?: number;
  topToneType?: string | null;
  sisterChords?: string[];
}

export interface BarryHarrisPathwayStep {
  stepNum: number;
  scaleDegreeLabel: string;
  roleCode: string;
  degreeNoteName: string;
  harmonyFamily: 'tonic6' | 'dim7';
  chordSymbol: string;
  inversionLabel: string;
  fret: number;
  mechList: string[];
  mechLabel: string;
  sIndices: number[];
  cellNotes: { sIdx: number; data: NoteCellData; role: string }[];
  voicingBadgeLabel: string;
  borrowPivotHint?: string;
  gripCandidate: GripCandidate;
}

export interface ScalePocket {
  centerFret: number;
  validFrets: number[];
  mechList: string[];
  mechLabel: string;
  matrix: Record<number, (string | number)[]>;
  score: number;
  coverage?: number;
}

export interface HarmonizedPathwayStep {
  degreeNum: number;
  degreeRoman: string;
  degreeRole: string;
  fret: number;
  mechList: string[];
  mechLabel: string;
  sIndices: number[];
  cellNotes: { sIdx: number; data: NoteCellData }[];
  noteComment?: string;
  altPivotText?: string;
}

export interface HarmonizedPathway {
  id: string;
  name: string;
  subtitle: string;
  steps: HarmonizedPathwayStep[];
}

export interface HarmonizedScaleTrack {
  degreeIdx: number;
  degreeRoman: string;
  degreeNoteName: string;
  degreeRole: string;
  best: HarmonizedPathwayStep;
  alternatives: any[];
}

export type VoiceLeadingProfileId = 'pedal_pocket' | 'singing_top' | 'bar_glides' | 'guide_shells';

export interface VoiceLeadingMotionEdge {
  prevStringIdx: number;
  currStringIdx: number;
  prevMidi: number;
  currMidi: number;
  semitoneDelta: number;
  kind: 'tie' | 'pedal_bend' | 'slide' | 'voice_step';
  mechDeltaLabel?: string;
  isGuideToneResolution?: boolean;
}

export interface ProgressionSolverOptions {
  profile?: VoiceLeadingProfileId;
  allowRootless?: boolean;
  includeSlants?: boolean;
  maxFret?: number;
  loopTurnaround?: boolean;
}

export interface ChordSlot {
  root: string;
  type: string;
  bass: string;
  beats?: 1 | 2 | 3 | 4;
  lockedGrip?: GripCandidate;
  customChordLabel?: string;
}

export interface VoiceLeadingTransition {
  fretDelta: number;
  absFretDelta: number;
  commonTones: number;
  sameStringTones: number;
  pedalBendTones?: number;
  sharedPickedStrings?: number;
  topMidiDelta?: number;
  guideToneResolutions?: number;
  mechTransitionPenalty?: number;
  bassDelta: number;
  cost: number;
  voiceMotions?: VoiceLeadingMotionEdge[];
}

export interface ProgressionPathStep extends GripCandidate {
  candidateIdx: number;
  allCandidates: GripCandidate[];
  transition: VoiceLeadingTransition | null;
}

export type NoteDuration = 'w' | 'h' | 'q' | '8' | '16' | '32';

export type ErgonomicStatus = 'playable' | 'slanted' | 'slant' | 'pruned' | 'unplayable';

export interface PrunedMidiVoice {
  midi: number;
  pitchName: string;
  priorityRole?: 'melody' | 'shell' | 'root_fifth';
  role?: 'melody' | 'shell' | 'root_fifth';
  roleLabel?: string;
  priorityTier?: 1 | 2 | 3;
  reason: string;
}

export interface TabNote {
  fret: number;
  mechs: string[];
  art?: 'pluck' | 'slide' | 'bend' | 'release' | 'tie' | string;
  tie?: boolean;
  squeeze?: boolean;
  releaseMark?: boolean;
  circled?: boolean;
  harmonic?: boolean;
  midi?: number;
  openNoteMidi?: number;
  voiceIndex?: number; // 0 = Voice 1 (Melody/Highest), 1 = Voice 2, 2 = Voice 3, 3 = Voice 4 (Bass/Lowest)
  priorityRole?: 'melody' | 'shell' | 'root_fifth';
  ergonomicWarning?: boolean;
}

export interface TabStep {
  type: 'note' | 'rest' | 'bar';
  duration?: 'w' | 'h' | 'q' | '8' | '16' | string;
  dotted?: boolean;
  triplet?: boolean;
  isRest?: boolean;
  chordLabel?: string;
  articulation?: string;
  stepMark?: 'SQ' | 'RLS' | 'CHIME' | '' | (string & {});
  circledGrip?: boolean;
  notes?: Record<number, TabNote>;
  rawNotes?: Record<number, TabNote>;
  prunedNotes?: Record<number, TabNote>;
  droppedVoices?: PrunedMidiVoice[];
  ergonomicStatus?: ErgonomicStatus;
  ergonomicReason?: string;
}

export interface TabBeat {
  id: number;
  chordLabel?: string;
  fretHint: number | null;
  strings: (number | string | null)[];
  ties?: boolean[];
  morphs?: (string | null)[];
  voiceIndices?: (number | null)[];
  duration?: NoteDuration;
  dotted?: boolean;
  tuplet?: 3 | null;
  isRest?: boolean;
  barlineAfter?: 'none' | 'single' | 'double' | 'end' | 'repeat-end';
  beamGroup?: number;
  dynamic?: string;
  ergonomicStatus?: ErgonomicStatus;
  ergonomicReason?: string;
  droppedVoices?: PrunedMidiVoice[];
}

export interface TabWriterState {
  title: string;
  timeSig: string;
  keySignature?: string;
  autoBar: boolean;
  bpm: number;
  rhythmEnabled?: boolean;
  inputMode: 'stack' | 'auto';
  clickArt: 'pluck' | 'slide' | 'bend' | 'release' | 'tie';
  duration: 'w' | 'h' | 'q' | '8' | '16';
  dotted: boolean;
  triplet: boolean;
  cursorIdx: number;
  playingIdx: number;
  steps: TabStep[];
}

export interface RightHandExercise {
  exerciseNumber: number;
  permutation: number[];
  fingering: string[];
  isRandom?: boolean;
}

export interface ScoreboardEntry {
  neck: NeckType;
  modeLabel: string;
  score: number;
  attempted: number;
  accuracy: number;
  qpm: number;
  bestStreak: number;
  date: string;
}

export type AnswerBoardType =
  | 'chromatic'
  | 'scale-degree'
  | 'interval'
  | 'nns-progression'
  | 'melody-degree'
  | 'triad-inversion'
  | 'chord-quality'
  | 'melodic-contour'
  | 'cadence'
  | 'copedent-mech'
  | 'harmony-role'
  | 'fretboard-click'
  | 'staff-position'
  | 'grip-chord-wheels'
  | 'interval-wheels'
  | 'chord-input'
  | 'concept-board';

export interface QuizAttemptRecord {
  questionIndex: number;
  module: string;
  prompt: string;
  userChoice: string;
  correctAnswer: string;
  isCorrect: boolean;
  explanation: string;
}

export interface QuizFretboardCellBadge {
  stringIdx: number;
  fret: number;
  label: string;
  variant?:
    | 'quiz-target'
    | 'quiz-grip'
    | 'quiz-correct'
    | 'quiz-wrong'
    | 'quiz-clickable';
  toneClass?:
    | 'quiz-target'
    | 'quiz-grip-member'
    | 'quiz-correct'
    | 'quiz-wrong'
    | 'quiz-selected'
    | 'quiz-clickable-row'
    | 'quiz-ref'
    | string;
  isTarget?: boolean;
}

export interface QuizFretboardConfig {
  blindMode: boolean;
  isAnswered: boolean;
  instructionBanner?: string;
  highlightedStringIdx?: number | null;
  highlightedStringIndices?: number[];
  dimNonGripStrings?: boolean;
  activeGripStringIndices?: number[];
  cellBadges?: QuizFretboardCellBadge[];
  interactiveCellClick?: boolean;
  interactivePedalBay?: boolean;
  revealMusicalObject?: {
    contains: (cellData: NoteCellData) => string | number;
    name?: string;
  } | null;
  revealContextLabel?: string;
}

export interface QuizPedalBayPrompt {
  active: boolean;
  promptLabel: string;
  engagedMechs: string[];
  canSubmit: boolean;
  onSubmitMechs: () => void;
}

export interface QuizQuestion {
  module: string;
  moduleId?: string;
  signatureKey?: string;
  boardType?: AnswerBoardType;
  category?: 'ear' | 'copedent' | 'harmony' | 'notation' | 'fretboard';
  preferFlats?: boolean;
  type:
    | 'mc'
    | 'grip-diagram'
    | 'chromatic-pad'
    | 'fretboard-click'
    | 'ear'
    | 'staff-sightread'
    | 'grip-chord-id'
    | 'name-that-interval'
    | 'chord-input';
  prompt: string;
  subPrompt?: string;
  answer: string;
  options?: string[];
  explanation: string;
  targetStringIdx?: number;
  targetFret?: number;
  targetNoteName?: string;
  targetMidi?: number;
  mechKey?: string | null;
  requiredMechs?: string[];
  startingMechs?: string[];
  pivotChordRoot?: string;
  pivotChordQuality?: string;
  startingGrip?: GripCandidate;
  grip?: GripCandidate;
  gripDifficulty?: 1 | 2 | 3 | 4;
  chordInputDifficulty?: 1 | 2 | 3;
  chordInputRoot?: string;
  chordInputType?: string;
  chordInputSymbol?: string;
  chordInputRequiredNotes?: number;
  targetStringGroupIndices?: number[] | null;
  targetStringGroupLabel?: string;
  chordInputTargetRoot?: string;
  chordInputTargetQuality?: string;
  chordInputTargetSymbol?: string;
  chordInputTargetStrings?: number[] | null;
  chordInputCanonicalGrip?: GripCandidate;
  intervalDifficulty?: 1 | 2 | 3 | 4;
  intervalVariant?: 'dyad' | 'band_chord';
  bandChordSymbol?: string | null;
  bandChordRoot?: string | null;
  bandChordQuality?: string | null;
  bandChordNotesData?: (NoteCellData | null)[];
  bandChordMask?: (string | number)[] | null;
  intervalNodeA?: {
    stringIdx: number;
    fret: number;
    midi: number;
    noteName: string;
    noteNameWithOctave: string;
    roleLabel?: string;
  };
  intervalNodeB?: {
    stringIdx: number;
    fret: number;
    midi: number;
    noteName: string;
    noteNameWithOctave: string;
    roleLabel?: string;
  };
  intervalSemitones?: number;
  acceptedIntervalIdentities?: {
    typeId: string;
    qualityId: string;
    semitones: number;
    shortCode: string;
    displayName: string;
  }[];
  bassRootNote?: string | null;
  bassMidi?: number | null;
  acceptedIdentities?: {
    root: string;
    rootPc: number;
    quality: string;
    displaySymbol: string;
  }[];
  previewNote?: NoteLike;
  previewStartNote?: NoteLike;
  strumNotesData?: (NoteCellData | null)[];
  strumMask?: (string | number)[] | null;
  tonicMidi?: number;
  tonicLabel?: string;
  cadenceKeyRoot?: string;
  cadenceMode?: 'major' | 'minor';
  cadenceChords?: { label: string; notesData: (NoteCellData | null)[]; mask?: (string | number)[] | null; delaySec: number; durationSec?: number }[];
  earSequenceNotes?: { midi: number; startMidi?: number; delaySec: number; durationSec?: number }[];
  earProgressionChords?: { label: string; notesData: (NoteCellData | null)[]; mask?: (string | number)[] | null; delaySec: number; durationSec?: number; overlayMelodyMidi?: number }[];
  earPromptFret?: number;
  earPromptBadges?: QuizFretboardCellBadge[];
  earRevealFret?: number;
  earRevealMechs?: string[];
  earRevealBadges?: QuizFretboardCellBadge[];
  staffSteps?: TabStep[];
  staffClef?: 'treble' | 'bass' | 'grand';
  isRetry?: boolean;
  etudeHash?: string;
  etudePreScanCue?: string;
  challengeSpecs?: {
    actionLabel: string;
    heroToken: string;
    secondaryToken?: string;
    pills: Array<{
      label: string;
      value: string;
      tone?: 'brass' | 'emerald' | 'sky' | 'neutral';
    }>;
  };
}

export type NotationStampLayerMode = 'notation' | 'tab' | 'both';

export interface NnsMelodyNoteEvent {
  id?: string;
  degree: string;       // e.g. '1', '3', '5', '6↓', '1↑', 'b7', '#4', 'R'
  accidental?: '#' | 'b' | 'n' | '';
  octaveShift?: -1 | 0 | 1 | number;
  midi?: number;        // Explicit MIDI pitch when clicked on staff
  staffLineOffset?: number; // Explicit staff line/space offset when clicked on staff
  isRest?: boolean;
  duration: NoteDuration;
  dotted?: boolean;
  tuplet?: 3 | boolean | null;
  triplet?: boolean;
  tied?: boolean;
  tieNext?: boolean;
  articulation?:
    | 'none'
    | 'slide'
    | 'bend'
    | 'release'
    | 'vibrato'
    | 'staccato'
    | 'accent'
    | 'marcato'
    | 'fermata';
  pedalLabel?: string;  // e.g. 'A+B', 'LKL', 'P5'
}

export interface NnsStampedNotationSnippet {
  id?: string;
  label?: string;
  clef: 'treble' | 'bass' | 'grand' | 'nns_staff' | 'none';
  mode?: 'slash' | 'rhythm' | 'pitched';
  scale?: number;
  events?: NnsMelodyNoteEvent[];
  notes?: NnsMelodyNoteEvent[];
  rawSummary?: string;
}

export interface NnsChordItem {
  id: string;
  degree: string;       // e.g. '1', '2', 'b3', '3', '4', '#4', '5', 'b6', '6', 'b7', '7'
  quality: string;      // e.g. '', '-', 'Δ', 'Δ9', '7', '6', '9', 'add9', 'sus', '7sus', '+', '+7', '°', '°7', '-7b5', 'ø', '7b9', '-7'
  bassDegree?: string;  // e.g. '3', '4', '5', '7' for inversions like 5/7 or 1/4
  hashMarks?: number;   // 0, 1 (' ), 2 ('' ), 3 (''' ) beat ticks above chord in uneven split bars
  beatDots?: number;    // 0, 1 (•), 2 (••), 3 (•••) beat dots above chord
  subUnderline?: boolean; // Double underline for 1/8th-note sub-split inside a split bar
  diamond?: boolean;    // <1> diamond around chord (let ring)
  cutOff?: 'none' | 'caret' | 'dot' | 'fermata' | 'tenuto'; // ▲, •, 𝄐, or — above chord
  push?: boolean;       // > or ^ push / anticipation symbol above chord
  tieNext?: boolean;    // tie arc to next beat/measure
  walkDir?: 'none' | 'up' | 'down'; // ↗ walk-up or ↘ walk-down arrow
  rhythmStampId?: string;
  chordMelodyNumbers?: string; // Notation-driven melody snippet stamped directly onto this chord
  chordMelodyClef?: 'treble' | 'bass' | 'grand' | 'nns_staff' | 'none';
  stampedNotation?: NnsStampedNotationSnippet | null;
  stampedGrip?: NnsStampedGrip | null;
  scale?: number;
}

export interface NnsStampedGrip {
  fret: number;
  isSlant?: boolean;
  mechList: string[];
  mechLabel: string;
  strings: (string | number)[];
  stringFrets?: (number | null)[];
  notesSummary: string; // e.g. "S3·S5·S6 (C·E·G)"
  customLabel?: string;
  scale?: number;
}

export interface NnsMeasure {
  id: string;
  chords: NnsChordItem[];   // 1 chord = full bar; 2..4 chords = underlined split bar
  boxed?: boolean;          // [ ... ] rectangular box around measure for syncopated rhythm or time-sig change
  repeatPrevBar?: boolean;  // % single-measure repeat glyph
  roadmapMark?: string;     // e.g. 'D.S. al Coda', 'To Coda ⊕', '⊕ Coda', 'D.C. al Fine', 'Fine'
  timeSigChange?: string;   // e.g. '2/4', '3/4', '4/4'
  rhythmBelow?: string;     // e.g. '♩ ♩', '♩. ♪ ♩', '𝅗𝅥 𝅗𝅥', '↑1 ↓3 ↑5'
  melodyNumbers?: string;   // e.g. '3:q 1↓:8 3:8 1:h' or '3 1↓ 3 1 1 6↓ 5↓'
  melodyClef?: 'treble' | 'bass' | 'grand' | 'nns_staff' | 'none';
  stampedNotation?: NnsStampedNotationSnippet | null;
  lyricsBelow?: string;     // e.g. 'Swing low sweet cha-ri-ot'
  repeatStart?: boolean;    // |:
  repeatEnd?: boolean;      // :|
  endingNum?: string;       // '1.' or '2.' numbered ending bracket
  phraseDotBefore?: boolean;// • dot before extra measure at end of 4-bar phrase
  freestyleNote?: string;   // Freeform note/cue inside or below the measure
  dynamicMark?: 'pp' | 'p' | 'mp' | 'mf' | 'f' | 'ff' | 'fp' | 'sfz' | ''; // Engraved dynamic expression marking
  hairpin?: 'none' | 'cresc' | 'dim';                  // Crescendo (<) or decrescendo (>) hairpin wedge
  tempoText?: string;       // Tempo or expression text above bar (e.g. 'rit.', 'a tempo', 'Swell')
  rehearsalMark?: string;   // Boxed rehearsal letter (e.g. 'A', 'B', 'SOLO')
  barlineStyle?: 'standard' | 'double' | 'final' | 'dashed' | 'repeat_both'; // Engraved barline style
  barlineRight?: 'normal' | 'double' | 'final' | 'dashed';
  rhythmPresetId?: string;  // ID of stamped engraved rhythmic figure preset
  rhythmFigureId?: string;
  stampedGrip?: NnsStampedGrip | null;
  stampedTabSteps?: TabStep[] | null; // Optional stamped pedal steel tab lick directly on this frame
  stampedTabLabel?: string;
  stampedLayerMode?: NotationStampLayerMode;
  stampedPhraseSpanBars?: number;
  stampedPhraseSliceIdx?: number;
  repeatMultiplier?: number;      // e.g. 2, 3, 4 -> renders x3 outside closing repeat bracket
  passCallout?: string;           // e.g. '1ST TIME ONLY', 'ON RPT ONLY', 'DRUM FILL'
  dangerHighlight?: boolean;      // Warm yellow/amber Danger-Zone Highlighter on roadmap/traps
  continuityArrowSpan?: number;   // 0 | 2 | 3 | 4 consecutive bars spanned by continuity arrow
  continuityCue?: string;         // Optional label above continuity arrow (e.g. 'Intro Riff', 'Piano', 'Pads')
  stampedTabAutoCrop?: boolean;   // Contiguous active-string crop (default true for chart mini-tabs)
  stampedTabShowRhythm?: boolean; // Integrated stem/beam/rest rhythm strip below mini-tab
  stampedTabScale?: number;
  elementScale?: number;
  notationScale?: number;
  gripScale?: number;
  lyricsScale?: number;
}

export interface NnsChartRow {
  id: string;
  sectionBadge?: string;    // e.g. 'I', 'V1,2', 'C1,2', 'B', 'SOLO', 'TAG', 'END', 'OUT'
  sectionUnderline?: boolean;
  rightMarginCue?: string;  // e.g. 'Steel Lead', 'Gtr. Fill', 'Steel Fill', 'Fiddle Fill'
  sidemanCue?: string;      // Clean sideman playing cue (e.g. 'Layout (GTR)', 'Pads', '1st: Fiddle / 2nd: GTR')
  modulationText?: string;  // e.g. 'MOD ↑ 1W', 'Mod ↗ 1 step'
  modulationKey?: string;   // e.g. 'A', 'B' -> circled "in (A)" key change badge
  dangerHighlightMod?: boolean; // Apply yellow Danger-Zone Highlighter to modulation & new key badge
  columnBreakBefore?: boolean;  // Explicit right-column split point in 2-column 1-page overflow mode
  rowNote?: string;         // Freestyle note across the row
  measures: NnsMeasure[];
  stampedTabSteps?: TabStep[] | null; // Optional stamped pedal steel tab lick beneath this row
  stampedTabLabel?: string;
  stampedLayerMode?: NotationStampLayerMode;
  rowScale?: number;
}

export type ScoreViewFilter = 'full' | 'lead_sheet' | 'rhythm' | 'steel_arranger';

export interface NnsChartDocument {
  id: string;
  title: string;
  subtitle: string;
  artist?: string;
  keyRoot: string;          // e.g. 'G', 'C', 'A', 'D', 'E', 'F'
  timeSig: string;          // '4/4', '3/4', '6/8', '2/4', '¢'
  bpm: number;
  feelText: string;         // e.g. 'Med. Shuffle'
  swingFeel?: 'straight' | 'swing' | 'shuffle' | 'cut' | '';
  referenceSong?: string;   // e.g. 'Style Reference'
  pickupBoxText?: string;   // e.g. '"1 2 3 4 . 1 2 .." Band P\'ups'
  pickupEnabled?: boolean;
  pickupRhythmText?: string;
  pickupInstrument?: string;
  columnLayout?: 1 | 2;     // 1 = standard single column, 2 = two-column split (earlier left, latter right)
  autoFitOnePage?: boolean; // Automatically scale chart to fit on a single printed page
  manualPrintScale?: number;// Fine-tune print scale multiplier (0.35 to 1.15)
  chromaticColorMode?: boolean; // Chromatic scale-degree color coding (1=Red..7=Pink)
  showMelodyStrip?: boolean;    // Visual scale-degree melody blocks lane
  showMelodyDegreeStrip?: boolean;
  scoreViewFilter?: ScoreViewFilter; // Dynamic score layer filter
  category?: string;        // Library folder/category tag
  updatedAt?: string;       // ISO timestamp for library sorting
  rows: NnsChartRow[];
}

// ============================================================================
// PEDALGOGUE CONTEXTUAL TRAINING ENGINE (v2.0 SPECIFICATION SCHEMAS)
// ============================================================================

export type TuningSchemaId = 'E9_standard' | 'C6_standard' | 'U12_universal' | string;

export type InputModality =
  | 'away_from_steel'     // Virtual fretboard/pedal matrix & Fretboard Math
  | 'monophonic_mic'      // Web Audio YIN pitch detection (Voice "Sing First" + Single-note/Arpeggiated Steel)
  | 'unmonitored_steel';  // Live backing track + Self-Critique Rubric ("Listening From Afar")

export type PerformanceMode = 'monophonic' | 'dyadic' | 'chordal' | 'textural_glissando';

export type MasteryStage =
  | 1 // Tuning In, Spellings & Basic Grips
  | 2 // Digital Patterns (1-2-3-5) & Root Cycles (5ths, Chromatic, Whole-Step, Min3)
  | 3 // Guided Restrictions (Pocket Lock, Slant-Only, Rhythmic Gears, Editing/Space)
  | 4; // Contextual Voice-Leading & Reflexive Call-and-Response

export type RootMotionCycle =
  | 'static_drone'
  | 'cycle_of_5ths'
  | 'chromatic'
  | 'whole_step'
  | 'minor_3rds'
  | 'diatonic_nns';

export type PillarId =
  | 'p1_interminable_ear'
  | 'p2_schema_math'
  | 'p3_nns_chunks'
  | 'p4_sight_reading'
  | 'p5_reflexive_gears';

export interface MechanicalState {
  fret: number; // 0 - 24
  barSlant: 'straight' | 'forward_1' | 'forward_2' | 'reverse_1' | 'reverse_2';
  activePedals: Array<{ id: string; depression: 0.5 | 1.0 }>; // Supports half-pedals!
  activeLevers: string[];
  activeStrings: number[]; // 1-indexed string numbers, e.g., [3, 4, 5]
  blockingMethod?: 'palm' | 'pick' | 'trailing_finger';
}

export interface AccompanimentSpec {
  style: 'modal_drone' | 'western_swing' | 'country_shuffle' | 'ballad' | 'bebop_2_5_1';
  tempoBpm: number; // Target fluency benchmark: 120 BPM
  timeSignature: '4/4' | '3/4' | '6/8';
  rootMotion: RootMotionCycle;
  chords: Array<{
    romanNns: string;        // e.g., '2m7', 'b27', '1Maj7'
    concertSymbol: string;   // Hidden during "Book Closed" mode!
    durationBeats: number;
    voicingMidi: number[];
    bassLineMidi: number[];
  }>;
  bookClosedMode: boolean;   // Hides visual chord symbols until user answers by ear
}

export interface ProceduralExercisePrompt {
  id: string;
  pillarId: PillarId;
  tuningSchema: TuningSchemaId;
  keyCenter: string; // All 12 keys supported and tracked
  masteryStage: MasteryStage;
  performanceMode: PerformanceMode;
  requiredModality: InputModality;

  // Human-readable prompt header & instructions for the Cockpit Context Panel
  title: string;
  directiveText: string;
  subDirectiveText: string;
  mathChainSteps?: string[];      // Multi-step "Fretboard Math" chain for Pillar 2
  nnsChunkOptions?: string[];     // Full NNS chunk choices for Pillar 3 Step 1
  targetNnsChunk?: string;        // Correct NNS chunk for Pillar 3 Step 1
  sightReadingHash?: string;      // Unique hash for Pillar 4 etude (max 2 takes)
  sightReadingSteps?: TabStep[];  // Engraved 4-to-8 bar sight-reading etude steps
  callPhraseNotes?: Array<{ midi: number; startMidi?: number; delaySec: number; durationSec: number }>;

  // Contextual Audio & Visual Ground
  accompaniment: AccompanimentSpec;
  requirePreSinging: boolean; // Enforces "Ears -> Mind -> Hands" pre-hearing phase

  // Guiding Restrictions imposed on this prompt
  restrictions: {
    fretWindow?: [number, number]; // e.g., [7, 9] for stationary bar pivot drills
    allowedStrings?: number[];
    forbidPedals?: boolean;        // Forces bar-slant solutions
    maxSightReadingTakes?: 2;      // Hard cap of 2 takes for Pillar 4 sight-reading
    digitalPatternCell?: number[]; // e.g., [1, 2, 3, 5] or [3, 5, 7, 9]
    rhythmicGear?: 'quarters' | 'eighths' | 'triplets' | 'quintuplets' | '3_over_4';
  };

  // Multi-step or Single-step Target Solution(s)
  targetSolutions: Array<{
    stepIndex: number;
    targetPitchesConcert: string[]; // e.g., ['F#4', 'A4', 'D5']
    targetScaleDegrees: string[];   // e.g., ['3', '5', '1']
    validMechanicalStates: MechanicalState[]; // All valid copedent ways to execute within restrictions
    centTolerance?: number;         // e.g., +/- 15 cents for monophonic_mic intonation/glissando
  }>;

  // Pedagogical Explanation & Feedback
  explanation: {
    title: string;
    fretboardMathBreakdown: string; // e.g., "Open E9 Fret 8 (Ab) + Pedal A & F-lever = Fm7"
    voiceLeadingNotes: string;      // e.g., "7th of Dm7 (C) resolves down a half-step to 3rd of G7 (B) via Pedal B release"
    historicalContext?: string;     // e.g., "Bud Isaacs 'Slowly' pedal glissando / Joaquin Murphey C6 dyad approach"
  };
}

export interface ConceptMasteryNode {
  nodeKey: string; // `${pillarId}:${tuningSchema}:${keyCenter}:stage${masteryStage}:pocket${fretZone}`
  attempts: number;
  consecutiveCleanSessions?: number;
  accuracyEWMA: number;        // Exponentially Weighted Moving Average accuracy
  avgLatencyMs: number;
  maxCleanTempoBpm: number;
  status: 'active_learning' | 'consolidating' | 'phased_out_mastered';
  phasedOutUntilTimestamp?: number; // Enforces Coker's 6-month Turnover Rule
  lastPracticedTimestamp: number;
}

export interface WoodshedSessionState {
  sessionId: string;
  activeTuning: TuningSchemaId; // Strict schema separation in analytics
  inputModality: InputModality;
  sessionPhase: 'invocation_warmup' | 'deliberate_work' | 'creative_application' | 'self_critique_summary';
  targetDurationMinutes: 15 | 30 | 45 | 60;
  elapsedActiveSeconds: number;
  fatigueWarningTriggered: boolean; // Triggers at 45-60 mins per Ericsson effort constraint
  currentPrompt: ProceduralExercisePrompt | null;
  sightReadingHashesUsedToday: string[]; // Prevents ever repeating a sight-reading score
  sightReadingTakesByHash: Record<string, number>; // Hard cap of 2 takes per score
  selfCritiqueLog?: {
    intonationRating: 1 | 2 | 3 | 4 | 5;
    blockingCleanlinessRating: 1 | 2 | 3 | 4 | 5;
    timeFeelAndSpaceRating: 1 | 2 | 3 | 4 | 5;
    workingNotes: string; // Exportable directly to weekly practice diary!
  };
}
