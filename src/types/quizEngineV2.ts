export type NeckId = 'c6' | 'e9' | 'u12' | string;

export type QuizCategoryV2 =
  // Upgraded Legacy Categories from quizv4.html
  | 'note-id-no-pedals'
  | 'note-id-pedals'
  | 'visual-note-identification'
  | 'visual-note-location'
  | 'dynamic-grip'
  | 'function-id'
  // New Suite-Enabled Procedural Categories
  | 'fret-zero-math'
  | 'voice-leading-pivots'
  | 'slant-vs-split'
  | 'staff-to-steel-routes'
  | 'aural-pedal-inflection'
  | 'schema-translator';

export type RootMotionCycle =
  | 'random'
  | 'cycle_of_5ths'
  | 'chromatic'
  | 'whole_step'
  | 'minor_3rds';

export type BarSlantState =
  | 'straight'
  | 'forward_1'
  | 'forward_2'
  | 'reverse_1'
  | 'reverse_2';

export interface StaffNotationPayload {
  clef: 'treble' | 'bass' | 'grand';
  keySignature: string; // e.g., 'C', 'G', 'Bb', 'F#'
  chordSymbols?: string[];
  measures: Array<{
    notes: Array<{
      keys: string[]; // e.g., ['f#/4', 'a/4', 'd/5'] in VexFlow/engraver format
      midiNotes?: number[]; // Exact MIDI numbers for direct staff engraving
      stringIndices?: number[]; // Corresponding string indices (0-indexed)
      frets?: number[]; // Corresponding fret numbers
      actuators?: string[]; // Engaged pedals/levers
      duration: 'w' | 'h' | 'q' | '8';
      highlightColor?: string;
      voiceLeadingArrow?: 'up' | 'down' | 'hold';
    }>;
  }>;
  revealOnAnswerOnly?: boolean; // True for "Book-Closed" aural dictation prompts
}

export interface MidiPlaybackPayload {
  playCadencePrimer?: boolean; // Optional I-IV-V-I in keyCenter
  events: Array<{
    timeOffsetMs: number;
    durationMs: number;
    midiNotes: number[];
    playbackStyle: 'single' | 'block_chord' | 'arpeggio_up' | 'pedal_glissando';
    glissandoTargetMidiNotes?: number[]; // Used for 'aural-pedal-inflection' bends
  }>;
}

export interface MechanicalSolutionState {
  neckId: NeckId;
  fret: number; // 0 - 24
  barSlant: BarSlantState;
  actuators: string[]; // e.g., ['A', 'B'] or ['P5', 'RKL']
  stringIndices: number[]; // 0-indexed strings involved
}

export interface ProceduralQuizQuestion {
  id: string; // Unique runtime UUID or deterministic state hash
  category: QuizCategoryV2;
  difficultyTier: 1 | 2 | 3 | 4;
  keyCenter: string;
  isRetry: boolean;

  // Text & Visual Prompts
  questionText: string;
  subPromptText?: string;
  mechComboDisplay?: string | null;
  stationaryFretWindow?: [number, number]; // e.g., [7, 9]

  // Legacy-compatible visual fields for quizv4 fretboard/grip rendering
  visualType?:
    | 'note-identification'
    | 'note-location'
    | 'dynamic-grip-visual'
    | 'function-id'
    | 'stationary-pivot'
    | 'slant-equivalence'
    | 'sight-route'
    | 'aural-sleuth'
    | 'schema-translation';
  targetStrIdx?: number;
  targetFret?: number;
  targetNoteName?: string;
  rootNoteName?: string;
  sourceNeckLabel?: string;

  // Multi-Modal Engine Payloads
  staffPayload?: StaffNotationPayload;
  midiPayload?: MidiPlaybackPayload;
  fretboardHighlight?: {
    targetCells?: Array<{ strIdx: number; fret: number; label: string; styleClass: string }>;
    gripStrings?: Array<string | 0>; // Tone functions per string for Dynamic Grips
  };

  // Evaluation & Input Mode
  inputType:
    | 'chromatic_12'
    | 'multiple_choice'
    | 'fretboard_cell_click'
    | 'virtual_steel_console'
    | 'staff_pitch_click';
  options?: string[]; // Populated for multiple_choice
  expectedAnswer: string | MechanicalSolutionState;
  allValidMechanicalSolutions?: MechanicalSolutionState[]; // Allows alternate valid copedent realizations

  // Post-Answer Diagnostic Breakdown
  explanation: {
    summary: string;
    fretboardMathNote?: string;
    voiceLeadingNote?: string;
  };
}

export interface QuizCategoryMetaV2 {
  id: QuizCategoryV2;
  group: 'legacy_upgraded' | 'suite_procedural';
  minTier: 1 | 2 | 3 | 4;
  title: string;
  shortBadge: string;
  description: string;
}

export interface QuizMasteryNodeV2 {
  key: string; // `${category}:${neckId}:${keyCenter}:${fretZone}`
  category: QuizCategoryV2;
  neckId: NeckId;
  keyCenter: string;
  fretZone: 'low_0_12' | 'high_12_24';
  attempts: number;
  correct: number;
  ewmaAccuracy: number; // 0..1
  ewmaResponseMs: number;
  masteredPhaseOut: boolean;
  lastPracticedAt: number;
}

export type QuizRunModeV2 = 'mixed' | 'practice' | 'infinite_woodshed';
export type FluencyTimerSettingV2 = 'off' | 'easy' | 'medium' | 'hard';

export interface QuizSessionConfigV2 {
  runMode: QuizRunModeV2;
  difficultyTier: 1 | 2 | 3 | 4;
  fretRange: 12 | 24;
  categories: QuizCategoryV2[];
  rootMotionCycle: RootMotionCycle;
  startingKey: string;
  fluencyMode: FluencyTimerSettingV2;
  numQuestions: number; // Infinity when runMode === 'infinite_woodshed'
  playCadencePrimer: boolean;
  autoPlayAudio: boolean;
}
