import {
  BarSlantState,
  MechanicalSolutionState,
  NeckId,
  ProceduralQuizQuestion,
  QuizCategoryMetaV2,
  QuizCategoryV2,
  QuizMasteryNodeV2,
  RootMotionCycle
} from '../types/quizEngineV2';
import {
  Chord,
  CHROMATIC_FLAT,
  CHROMATIC_SHARP,
  CHROMATIC_SMART,
  FUNCTION_NAMES,
  Note,
  PedalSteelGuitar,
  normalizeCanonicalRoot
} from './musicTheory';
import {
  DEFAULT_C6_COPEDENT,
  DEFAULT_E9_COPEDENT,
  C6_EXCLUSIVITY,
  E9_EXCLUSIVITY
} from '../constants/copedents';
import {
  buildChordVoicingStaffAndMidi,
  buildMutationStaffAndMidi,
  buildSingleNoteStaffAndMidi,
  buildVoiceLeadingProgressionStaffAndMidi,
  chooseClefForMidiNotes,
  midiToVexKey
} from './StaffAndMidiBridge';

export const FRET_RATIO_V2 = 17.817;
export const FRET_MARKER_POSITIONS_V2 = [3, 5, 7, 9, 12, 15, 17, 19, 21, 24];
export const DOUBLE_DOT_FRETS_V2 = [12, 24];

export const SHARP_TO_FLAT_MAP: Record<string, string> = {
  'C#': 'Db',
  'D#': 'Eb',
  'F#': 'Gb',
  'G#': 'Ab',
  'A#': 'Bb'
};

export const FLAT_TO_SHARP_MAP: Record<string, string> = {
  Db: 'C#',
  Eb: 'D#',
  Gb: 'F#',
  Ab: 'G#',
  Bb: 'A#'
};

const STANDARD_FUNCTION_KEYS = [
  'R', 'm2', 'M2', 'm3', 'M3', 'P4', 'd5', 'P5', 'A5', 'm6',
  'M6', 'd7', 'm7', 'M7', 'b9', 'M9', 's9', 'P11', 's11', 'M13'
] as const;

export const FUNCTION_NAME_MAP_V2: Record<string, string> = Object.fromEntries(
  STANDARD_FUNCTION_KEYS.map(key => [
    key,
    key === 'd5' ? 'Diminished 5th' : key === 'P11' ? '11th' : FUNCTION_NAMES[key]
  ])
);

export const QUIZ_CATEGORIES_V2_META: QuizCategoryMetaV2[] = [
  // Part A: 6 Upgraded Legacy Categories from quizv4.html
  {
    id: 'note-id-no-pedals',
    group: 'legacy_upgraded',
    minTier: 1,
    title: 'Note ID (Pedals Up)',
    shortBadge: 'Legacy #1 • Staff + Aural',
    description:
      'Identify notes on specific strings and frets (pedals up) with engraved staff key signature and MIDI pitch playback.'
  },
  {
    id: 'note-id-pedals',
    group: 'legacy_upgraded',
    minTier: 2,
    title: 'Note ID (With Pedals/Levers)',
    shortBadge: 'Legacy #2 • Pitch Mutation',
    description:
      'Identify the resulting pitch and interval shift when single or combined pedals/levers mutate a string.'
  },
  {
    id: 'visual-note-identification',
    group: 'legacy_upgraded',
    minTier: 1,
    title: 'Visual Note ID ↔ Staff',
    shortBadge: 'Legacy #3 • Fretboard ↔ Staff',
    description:
      'Identify the highlighted (?) cell on the proportional 24-fret neck diagram with synchronized staff and MIDI playback.'
  },
  {
    id: 'visual-note-location',
    group: 'legacy_upgraded',
    minTier: 1,
    title: 'Visual Note Location',
    shortBadge: 'Legacy #4 • Click Fretboard',
    description:
      'Sight-read and hear a target note on the engraved staff, then click its exact (string, fret) cell on the visual neck.'
  },
  {
    id: 'dynamic-grip',
    group: 'legacy_upgraded',
    minTier: 4,
    title: 'Dynamic Grips (Ergonomic)',
    shortBadge: 'Legacy #5 • Grip + Staff',
    description:
      'Identify the chord-tone function of a highlighted (?) string inside an idiomatic 3- or 4-note grip with staff and MIDI voicing.'
  },
  {
    id: 'function-id',
    group: 'legacy_upgraded',
    minTier: 4,
    title: 'Contextual Function ID',
    shortBadge: 'Legacy #6 • Interval Role',
    description:
      'Hear the underlying chord pad and root reference, then identify the harmonic interval role of the highlighted (?) fretboard note.'
  },

  // Part B: 6 New Suite-Enabled Procedural Categories
  {
    id: 'fret-zero-math',
    group: 'suite_procedural',
    minTier: 2,
    title: 'Fret-0 Offset Calculator',
    shortBadge: 'New #7 • Doing the Math',
    description:
      'Calculate the target fret and pedal/lever state from Fret-0 open/pedal pockets to place a requested melody degree on top.'
  },
  {
    id: 'voice-leading-pivots',
    group: 'suite_procedural',
    minTier: 3,
    title: 'Stationary-Bar Voice-Leading',
    shortBadge: 'New #8 • Arrow Sheet Pivots',
    description:
      'Connect chords smoothly within a stationary ±2 fret bar window using pedals and knee levers to move guide tones (3rd ↔ 7th).'
  },
  {
    id: 'slant-vs-split',
    group: 'suite_procedural',
    minTier: 3,
    title: 'Bar Slant vs. Changer Split',
    shortBadge: 'New #9 • Slant Geometry',
    description:
      'Locate harmonized dyads and triads using forward/reverse bar slants (pedals up) or their straight-bar pedal/lever equivalents.'
  },
  {
    id: 'staff-to-steel-routes',
    group: 'suite_procedural',
    minTier: 3,
    title: 'Sight-Reading Route Optimizer',
    shortBadge: 'New #10 • Ephemeral Etudes',
    description:
      'Translate engraved 4-note melodic cells onto stationary-pedal, forward-visibility, or minimal-travel steel routes.'
  },
  {
    id: 'aural-pedal-inflection',
    group: 'suite_procedural',
    minTier: 2,
    title: 'Aural Pedal Glissando Sleuth',
    shortBadge: 'New #11 • Book-Closed Ear',
    description:
      'Listen with the staff hidden ("Book Closed") to a continuous pedal/lever bend and identify the harmonic movement and actuator.'
  },
  {
    id: 'schema-translator',
    group: 'suite_procedural',
    minTier: 4,
    title: 'Cross-Neck Schema Translator',
    shortBadge: 'New #12 • C6 ↔ E9 Bottom-Up',
    description:
      'Translate an engraved concert-pitch chord voicing from one neck schema (e.g. C6th pocket) onto the target neck (e.g. E9th lower strings).'
  }
];

export const ROOT_MOTION_SEQUENCES: Record<Exclude<RootMotionCycle, 'random'>, string[]> = {
  cycle_of_5ths: ['C', 'F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb', 'B', 'E', 'A', 'D', 'G'],
  chromatic: ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'],
  whole_step: ['C', 'D', 'E', 'F#', 'Ab', 'Bb', 'Db', 'Eb', 'F', 'G', 'A', 'B'],
  minor_3rds: ['C', 'Eb', 'F#', 'A', 'Db', 'E', 'G', 'Bb', 'D', 'F', 'Ab', 'B']
};

const MASTERY_LEDGER_STORAGE_KEY = 'psg_quiz_engine_v2_mastery_ledger';

/**
 * Returns the next key center in the chosen RootMotionCycle using canonical musical key roots.
 */
export function getNextRootInCycle(
  startingKey: string,
  cycle: RootMotionCycle,
  stepIndex: number
): string {
  const normStart = normalizeCanonicalRoot(startingKey || 'C');
  if (cycle === 'random') {
    return CHROMATIC_SMART[(stepIndex * 5 + Math.floor(Math.random() * 12)) % 12];
  }
  const seq = ROOT_MOTION_SEQUENCES[cycle] || ROOT_MOTION_SEQUENCES.cycle_of_5ths;
  const startIdx = Math.max(
    0,
    seq.findIndex(k => Note.pitchClassFromName(k) === Note.pitchClassFromName(normStart))
  );
  return seq[(startIdx + stepIndex) % seq.length];
}

/**
 * Proportional logarithmic fret widths ported from `quizv4.html` (`FRET_RATIO = 17.817`).
 */
export function calculateProportionalFretWidths(maxFret: number): number[] {
  const fretPositions = [0];
  const scaleLength = 100;
  for (let n = 1; n <= maxFret; n++) {
    const prevPos = fretPositions[n - 1];
    const remainingLength = scaleLength - prevPos;
    const fretOffset = remainingLength / FRET_RATIO_V2;
    fretPositions[n] = prevPos + fretOffset;
  }
  const totalDisplayedLength = fretPositions[maxFret];
  if (totalDisplayedLength === 0) return [];
  const widths: number[] = [];
  for (let n = 1; n <= maxFret; n++) {
    const width = fretPositions[n] - fretPositions[n - 1];
    widths.push((width / totalDisplayedLength) * 100);
  }
  return widths;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getRandomElement<T>(arr: T[]): T | undefined {
  if (!arr || arr.length === 0) return undefined;
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Ported & enhanced note distractor generator from `quizv4.html`:
 * Prioritizes the un-pedaled open string pitch at the same fret and adjacent string pitches.
 */
export function getNoteDistractorsV2(
  correctNote: Note,
  psg: PedalSteelGuitar,
  strIdx: number | null = null,
  fret: number | null = null,
  mechCombo: string | null = null
): string[] {
  const distractors = new Set<string>();
  const correctName = correctNote.getName();

  const addDistractor = (note?: Note | null) => {
    if (!note) return false;
    const name = note.getName();
    if (name !== correctName && distractors.size < 3) {
      distractors.add(name);
      return true;
    }
    return false;
  };

  if (strIdx !== null && fret !== null && psg && strIdx < psg.notes.length && psg.notes[strIdx]) {
    const openNote = new Note(psg.notes[strIdx]);
    if (mechCombo) addDistractor(openNote.addHalfSteps(fret));
    let adjStrIdx = -1;
    if (strIdx > 0 && psg.notes[strIdx - 1]) adjStrIdx = strIdx - 1;
    else if (strIdx < psg.stringNames.length - 1 && psg.notes[strIdx + 1]) adjStrIdx = strIdx + 1;
    if (adjStrIdx !== -1) {
      const tempPsg = psg.getCopy();
      if (mechCombo) {
        const mechs = mechCombo.split('+');
        const actuated: Record<string, boolean> = {};
        mechs.forEach(m => {
          if (tempPsg.pedals[m]) actuated[m] = true;
        });
        tempPsg.applyActuatedState(actuated);
      }
      const adjCellNote = tempPsg.getNoteAt(adjStrIdx, fret)?.note;
      if (adjCellNote) addDistractor(adjCellNote instanceof Note ? adjCellNote : new Note(adjCellNote.num));
    }
  }

  let attempts = 0;
  const shifts = [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5];
  while (distractors.size < 3 && attempts < 30) {
    const shift = getRandomElement(shifts);
    if (shift) addDistractor(correctNote.addHalfSteps(shift));
    attempts++;
  }

  if (distractors.size < 3) {
    const fallbackPool = Note.globalPreferFlats ? CHROMATIC_FLAT : CHROMATIC_SHARP;
    const available = shuffle(fallbackPool.filter(n => n !== correctName));
    for (const n of available) {
      if (distractors.size >= 3) break;
      distractors.add(n);
    }
  }

  return Array.from(distractors);
}

/**
 * Ported & enhanced harmonic function distractor generator from `quizv4.html`.
 */
export function getFunctionDistractorsV2(correctFunction: string): string[] {
  const distractors = new Set<string>();
  const allFunctions = Object.values(FUNCTION_NAME_MAP_V2);
  const neighborMap: Record<string, string[]> = {
    Root: ['Major 3rd', 'Perfect 5th', 'Minor 7th'],
    'Minor 2nd': ['Major 2nd', 'Root', 'Minor 3rd'],
    'Major 2nd': ['Minor 2nd', 'Major 3rd', 'Root'],
    'Minor 3rd': ['Major 3rd', 'Perfect 4th', 'Major 2nd'],
    'Major 3rd': ['Minor 3rd', 'Perfect 4th', 'Perfect 5th'],
    'Perfect 4th': ['Major 3rd', 'Diminished 5th', 'Perfect 5th'],
    'Diminished 5th': ['Perfect 4th', 'Perfect 5th', 'Minor 6th'],
    'Perfect 5th': ['Diminished 5th', 'Minor 6th', 'Major 6th'],
    'Minor 6th': ['Perfect 5th', 'Major 6th', 'Minor 7th'],
    'Major 6th': ['Minor 6th', 'Minor 7th', 'Major 7th'],
    'Minor 7th': ['Major 6th', 'Major 7th', 'Root'],
    'Major 7th': ['Minor 7th', 'Root', 'Major 6th']
  };

  if (neighborMap[correctFunction]) {
    neighborMap[correctFunction].forEach(f => {
      if (distractors.size < 3 && f !== correctFunction) distractors.add(f);
    });
  }
  while (distractors.size < 3) {
    const rf = getRandomElement(allFunctions);
    if (rf && rf !== correctFunction && !distractors.has(rf)) {
      distractors.add(rf);
    }
  }
  return Array.from(distractors);
}

export interface ErgonomicChordPositionV2 {
  fret: number;
  actuators: string[];
  mechComboLabel: string;
  strings: Array<string | 0>; // Selected ergonomic 3- or 4-note grip mask per string
  activeStringIndices: number[]; // 0-indexed strings in the ergonomic grip
  ergonomicScore: number;
  voices: Array<{ strIdx: number; fret: number; midi: number; toneCode: string }>;
}

/**
 * Upgraded `findChordPositions()` with an Ergonomic Preference Filter:
 * Replaces the legacy `tones.size * 10 + total` algorithm (which produced unplayable 6-string clusters)
 * by extracting authentic 3- and 4-string grip masks (adjacent pockets on C6; standard 3-4-5, 4-5-6,
 * 5-6-8, 6-8-10, 4-5-6-8, 5-6-8-10 grips on E9/U12) and rejecting out-of-tune split conflicts.
 */
export function findErgonomicQuizChordPositions(
  chord: Chord,
  psg: PedalSteelGuitar,
  maxFret = 12
): ErgonomicChordPositionV2[] {
  const results: ErgonomicChordPositionV2[] = [];
  const tempPsg = psg.getCopy();
  const allMechs = tempPsg.allMechanisms.filter(m => tempPsg.pedals[m]?.some(c => c !== 0));
  const pedals = allMechs.filter(m => m.startsWith('P') || ['A', 'B', 'C', 'D'].includes(m));
  const levers = allMechs.filter(m => !pedals.includes(m));

  const candidateActuatorSets: string[][] = [[]];
  pedals.forEach(p => candidateActuatorSets.push([p]));
  levers.forEach(l => candidateActuatorSets.push([l]));

  // Valid Pedal + Lever pairs
  pedals.forEach(p => {
    levers.forEach(l => {
      const exclP = tempPsg.exclusivityRules?.[p] || [];
      const exclL = tempPsg.exclusivityRules?.[l] || [];
      if (!exclP.includes(l) && !exclL.includes(p)) {
        candidateActuatorSets.push([p, l]);
      }
    });
  });

  // Adjacent floor pedal pairs (e.g. A+B, B+C, P5+P6, P6+P7)
  for (let i = 0; i < pedals.length - 1; i++) {
    const p1 = pedals[i];
    const p2 = pedals[i + 1];
    const excl1 = tempPsg.exclusivityRules?.[p1] || [];
    if (!excl1.includes(p2)) {
      candidateActuatorSets.push([p1, p2]);
    }
  }

  // Idiomatic 3- and 4-string masks (0-indexed)
  const idiomaticMasks: number[][] = [
    [2, 3, 4], // Strings 3-4-5
    [3, 4, 5], // Strings 4-5-6
    [4, 5, 7], // Strings 5-6-8
    [5, 7, 9], // Strings 6-8-10
    [1, 2, 3, 4], // Strings 2-3-4-5 (C6th / E9th)
    [2, 3, 4, 5], // Strings 3-4-5-6
    [3, 4, 5, 6], // Strings 4-5-6-7 (C6th pocket)
    [4, 5, 6, 7], // Strings 5-6-7-8 (C6th pocket)
    [2, 3, 4, 7], // Strings 3-4-5-8
    [3, 4, 5, 7], // Strings 4-5-6-8
    [4, 5, 7, 9] // Strings 5-6-8-10
  ];

  const seenKeys = new Set<string>();

  for (const actuators of candidateActuatorSets) {
    const actuatedMap: Record<string, boolean> = {};
    actuators.forEach(a => {
      actuatedMap[a] = true;
    });
    tempPsg.applyActuatedState(actuatedMap);

    for (let fret = 0; fret <= Math.min(maxFret, 15); fret++) {
      const notesData = tempPsg.getNotesAt(fret);
      const rawMapping = chord.getStringMapping(notesData);

      for (const mask of idiomaticMasks) {
        const validMask = mask.filter(sIdx => sIdx < tempPsg.notes.length);
        if (validMask.length < 3) continue;

        // Every string in the mask must be an in-tune chord tone
        let allValid = true;
        const toneSet = new Set<string>();
        const midiSet = new Set<number>();
        for (const sIdx of validMask) {
          const d = notesData[sIdx];
          const tone = rawMapping[sIdx];
          if (!d || !d.note || d.isOutOfTune || !tone) {
            allValid = false;
            break;
          }
          toneSet.add(String(tone));
          midiSet.add(d.note.num);
        }
        if (!allValid) continue;

        // Require at least 3 distinct chord tones (no redundant unison-heavy clusters)
        const minDistinctTones = Math.min(3, chord.essentialTones.length);
        if (toneSet.size < minDistinctTones || midiSet.size < validMask.length) continue;

        // Check that essential guide tones (Root or 3rd/7th) are well represented
        const essentialPresent = chord.essentialTones.filter(et => toneSet.has(et)).length;
        if (essentialPresent < Math.min(2, chord.essentialTones.length)) continue;

        // Build clean per-string mapping limited to the ergonomic grip mask
        const maskedStrings: Array<string | 0> = Array.from(
          { length: tempPsg.notes.length },
          (_, sIdx) => (validMask.includes(sIdx) ? (rawMapping[sIdx] as string | 0) : 0)
        );

        const mechLabel = actuators.length > 0 ? [...actuators].sort().join('+') : '';
        const dedupeKey = `${fret}:${mechLabel}:${validMask.join(',')}`;
        if (seenKeys.has(dedupeKey)) continue;
        seenKeys.add(dedupeKey);

        // Compute ergonomic preference score:
        // Reward distinct chord tones, essential guide tones, compact string span, and clean open/single-mech grips
        const span = validMask[validMask.length - 1] - validMask[0];
        const spanBonus = Math.max(0, 10 - span * 2);
        const essentialBonus = essentialPresent * 12;
        const mechSimplicityBonus = actuators.length === 0 ? 6 : actuators.length === 1 ? 4 : 2;
        const ergonomicScore = toneSet.size * 15 + essentialBonus + spanBonus + mechSimplicityBonus;

        const voices = validMask.map(sIdx => ({
          strIdx: sIdx,
          fret,
          midi: notesData[sIdx].note!.num,
          toneCode: String(rawMapping[sIdx])
        }));

        results.push({
          fret,
          actuators,
          mechComboLabel: mechLabel,
          strings: maskedStrings,
          activeStringIndices: validMask,
          ergonomicScore,
          voices
        });
      }
    }
  }

  return results.sort((a, b) => b.ergonomicScore - a.ergonomicScore);
}

/**
 * Loads the persistent EWMA mastery ledger from localStorage.
 */
export function loadQuizMasteryLedger(): Record<string, QuizMasteryNodeV2> {
  try {
    if (typeof localStorage === 'undefined') return {};
    const raw = localStorage.getItem(MASTERY_LEDGER_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return {};
}

/**
 * Updates and persists the user's EWMA mastery ledger after each question attempt.
 */
export function recordQuizAttemptInLedger(params: {
  category: QuizCategoryV2;
  neckId: NeckId;
  keyCenter: string;
  fret: number;
  isCorrect: boolean;
  responseMs: number;
  isTimedFluency: boolean;
}): Record<string, QuizMasteryNodeV2> {
  const ledger = loadQuizMasteryLedger();
  const fretZone: 'low_0_12' | 'high_12_24' = params.fret > 12 ? 'high_12_24' : 'low_0_12';
  const nodeKey = `${params.category}:${params.neckId}:${params.keyCenter}:${fretZone}`;
  const prev = ledger[nodeKey];

  const alpha = 0.25;
  const currentAcc = params.isCorrect ? 1 : 0;
  const ewmaAccuracy = prev ? prev.ewmaAccuracy * (1 - alpha) + currentAcc * alpha : currentAcc;
  const ewmaResponseMs = prev
    ? prev.ewmaResponseMs * (1 - alpha) + params.responseMs * alpha
    : params.responseMs;
  const attempts = (prev?.attempts || 0) + 1;
  const correct = (prev?.correct || 0) + (params.isCorrect ? 1 : 0);

  // Flag mastered combinations (>= 92% EWMA accuracy across >= 4 attempts under fluency timer)
  const masteredPhaseOut =
    attempts >= 4 && ewmaAccuracy >= 0.92 && (params.isTimedFluency || ewmaResponseMs <= 6500);

  ledger[nodeKey] = {
    key: nodeKey,
    category: params.category,
    neckId: params.neckId,
    keyCenter: params.keyCenter,
    fretZone,
    attempts,
    correct,
    ewmaAccuracy,
    ewmaResponseMs,
    masteredPhaseOut,
    lastPracticedAt: Date.now()
  };

  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(MASTERY_LEDGER_STORAGE_KEY, JSON.stringify(ledger));
    }
  } catch (e) {}

  return ledger;
}

/**
 * In-Session Immediate Reinforcement (`+4` Splice from `quizv4.html`):
 * When a question is missed (`!q.isRetry`), flags `isRetry = true` and splices it 4 positions ahead.
 */
export function spliceMissedQuestionForRetry(
  questions: ProceduralQuizQuestion[],
  currentQuestionIndex: number,
  missedQuestion: ProceduralQuizQuestion
): ProceduralQuizQuestion[] {
  if (missedQuestion.isRetry) return questions;
  const nextQueue = [...questions];
  const retryCopy: ProceduralQuizQuestion = {
    ...missedQuestion,
    isRetry: true
  };
  const reinsertIndex = Math.min(currentQuestionIndex + 4, nextQueue.length);
  nextQueue.splice(reinsertIndex, 0, retryCopy);
  return nextQueue;
}

function getValidSingleMechanisms(psg: PedalSteelGuitar): string[] {
  return psg.allMechanisms.filter(m => psg.pedals[m]?.some(c => c !== 0));
}

function getValidMultiMechCombos(psg: PedalSteelGuitar): string[][] {
  const mechs = getValidSingleMechanisms(psg);
  const combos: string[][] = [];
  for (let i = 0; i < mechs.length; i++) {
    for (let j = i + 1; j < mechs.length; j++) {
      const m1 = mechs[i];
      const m2 = mechs[j];
      const excl1 = psg.exclusivityRules?.[m1] || [];
      const excl2 = psg.exclusivityRules?.[m2] || [];
      if (!excl1.includes(m2) && !excl2.includes(m1)) {
        combos.push([m1, m2].sort());
      }
    }
  }
  return combos;
}

/**
 * Generates a single procedural question for any of the 12 `QuizCategoryV2` categories.
 */
export function generateProceduralQuizQuestion(params: {
  category: QuizCategoryV2;
  psg: PedalSteelGuitar;
  neckId: NeckId;
  maxFret: number;
  difficultyTier: 1 | 2 | 3 | 4;
  keyCenter: string;
  playCadencePrimer?: boolean;
  stepSeed?: number;
}): ProceduralQuizQuestion | null {
  const {
    category,
    psg,
    neckId,
    maxFret,
    difficultyTier,
    keyCenter,
    playCadencePrimer = false,
    stepSeed = 0
  } = params;

  const validStringIndices = psg.notes
    .map((n, idx) => (n ? idx : -1))
    .filter(idx => idx !== -1);
  if (validStringIndices.length === 0) return null;

  const pickFret = (limit = maxFret) => {
    const cleanLimit = Math.max(0, Math.min(24, limit));
    return Math.floor(Math.random() * (cleanLimit + 1));
  };

  // =========================================================================
  // 1. note-id-no-pedals (Legacy #1 — Staff & Aural Upgraded)
  // =========================================================================
  if (category === 'note-id-no-pedals') {
    const fret = pickFret();
    const strIdx = getRandomElement(validStringIndices)!;
    const tempPsg = psg.getCopy();
    tempPsg.resetStrings();
    const noteData = tempPsg.getNoteAt(strIdx, fret);
    if (!noteData?.note) return null;

    const answer = noteData.note.getName();
    const concreteNote = noteData.note instanceof Note ? noteData.note : new Note(noteData.note.num);
    const distractors = getNoteDistractorsV2(concreteNote, tempPsg, strIdx, fret, null);
    const options = shuffle([...distractors, answer]);
    const { staffPayload, midiPayload } = buildSingleNoteStaffAndMidi({
      midi: noteData.note.num,
      strIdx,
      fret,
      actuators: [],
      keySignature: keyCenter,
      playCadencePrimer,
      revealOnAnswerOnly: true
    });

    return {
      id: `note-id-no-pedals:${neckId}:s${strIdx}:f${fret}:${keyCenter}:${stepSeed}`,
      category,
      difficultyTier,
      keyCenter,
      isRetry: false,
      questionText: `What note is on String ${psg.stringNames[strIdx]} at Fret ${fret} (pedals up)?`,
      subPromptText: `Key Context: ${keyCenter} Major • Select the concert pitch class on the 12-Note Chromatic Board.`,
      mechComboDisplay: null,
      targetStrIdx: strIdx,
      targetFret: fret,
      targetNoteName: answer,
      staffPayload,
      midiPayload,
      inputType: 'chromatic_12',
      options,
      expectedAnswer: answer,
      explanation: {
        summary: `String ${psg.stringNames[strIdx]} open is ${psg.notes[strIdx]}. Raising by ${fret} semitones at Fret ${fret} yields ${noteData.note.getNameWithOctave()} (${answer}).`,
        fretboardMathNote: `Open ${psg.notes[strIdx]} + ${fret} frets = ${noteData.note.getNameWithOctave()}`
      }
    };
  }

  // =========================================================================
  // 2. note-id-pedals (Legacy #2 — Mechanical Pitch Mutation Upgraded)
  // =========================================================================
  if (category === 'note-id-pedals') {
    const singleMechs = getValidSingleMechanisms(psg);
    if (singleMechs.length === 0) {
      return generateProceduralQuizQuestion({ ...params, category: 'note-id-no-pedals' });
    }

    const useMulti = difficultyTier >= 4 && Math.random() < 0.5;
    const multiCombos = useMulti ? getValidMultiMechCombos(psg) : [];
    const chosenActuators: string[] =
      multiCombos.length > 0 ? getRandomElement(multiCombos)! : [getRandomElement(singleMechs)!];

    // Pick a string actually mutated by at least one of the chosen actuators
    const mutatedStrings = validStringIndices.filter(sIdx =>
      chosenActuators.some(m => (psg.pedals[m]?.[sIdx] || 0) !== 0)
    );
    const strIdx =
      mutatedStrings.length > 0
        ? getRandomElement(mutatedStrings)!
        : getRandomElement(validStringIndices)!;
    const fret = pickFret();

    const openPsg = psg.getCopy();
    openPsg.resetStrings();
    const openNote = openPsg.getNoteAt(strIdx, fret).note!;

    const tempPsg = psg.getCopy();
    const actMap: Record<string, boolean> = {};
    chosenActuators.forEach(m => {
      actMap[m] = true;
    });
    tempPsg.applyActuatedState(actMap);
    const mutatedData = tempPsg.getNoteAt(strIdx, fret);
    if (!mutatedData?.note || mutatedData.isOutOfTune) return null;

    const mechCombo = chosenActuators.join('+');
    const answer = mutatedData.note.getName();
    const delta = mutatedData.note.num - openNote.num;
    const deltaLabel = delta > 0 ? `+${delta}` : `${delta}`;
    const concreteMutated = mutatedData.note instanceof Note ? mutatedData.note : new Note(mutatedData.note.num);
    const distractors = getNoteDistractorsV2(concreteMutated, psg, strIdx, fret, mechCombo);

    const { staffPayload, midiPayload } = buildMutationStaffAndMidi({
      openMidi: openNote.num,
      mutatedMidi: mutatedData.note.num,
      strIdx,
      fret,
      actuators: chosenActuators,
      keySignature: keyCenter,
      revealOnAnswerOnly: true
    });

    return {
      id: `note-id-pedals:${neckId}:s${strIdx}:f${fret}:${mechCombo}:${stepSeed}`,
      category,
      difficultyTier,
      keyCenter,
      isRetry: false,
      questionText: `String ${psg.stringNames[strIdx]}, Fret ${fret} (starts at ${openNote.getNameWithOctave()} open), with '${mechCombo}' engaged. What is the resulting note?`,
      subPromptText: `Mechanical Pitch Mutation: ${openNote.getNameWithOctave()} → ? (${mechCombo} engaged)`,
      mechComboDisplay: mechCombo,
      targetStrIdx: strIdx,
      targetFret: fret,
      targetNoteName: answer,
      staffPayload,
      midiPayload,
      inputType: 'chromatic_12',
      options: shuffle([...distractors, answer]),
      expectedAnswer: answer,
      explanation: {
        summary: `At Fret ${fret}, String ${psg.stringNames[strIdx]} starts at ${openNote.getNameWithOctave()}. Engaging '${mechCombo}' shifts the string by ${deltaLabel} semitone(s) to ${mutatedData.note.getNameWithOctave()} (${answer}).`,
        fretboardMathNote: `${openNote.getNameWithOctave()} (${deltaLabel} st via ${mechCombo}) = ${mutatedData.note.getNameWithOctave()}`
      }
    };
  }

  // =========================================================================
  // 3. visual-note-identification (Legacy #3 — Visual Fretboard <-> Staff)
  // =========================================================================
  if (category === 'visual-note-identification') {
    const singleMechs = getValidSingleMechanisms(psg);
    const useMech = difficultyTier >= 2 && singleMechs.length > 0 && Math.random() < 0.65;
    const mech = useMech ? getRandomElement(singleMechs)! : null;
    const fret = pickFret();
    const strIdx = getRandomElement(validStringIndices)!;

    const tempPsg = psg.getCopy();
    if (mech) tempPsg.applyActuatedState({ [mech]: true });
    else tempPsg.resetStrings();

    const noteData = tempPsg.getNoteAt(strIdx, fret);
    if (!noteData?.note || noteData.isOutOfTune) return null;

    const answer = noteData.note.getName();
    const concreteVisual = noteData.note instanceof Note ? noteData.note : new Note(noteData.note.num);
    const distractors = getNoteDistractorsV2(concreteVisual, psg, strIdx, fret, mech);
    const { staffPayload, midiPayload } = buildSingleNoteStaffAndMidi({
      midi: noteData.note.num,
      strIdx,
      fret,
      actuators: mech ? [mech] : [],
      keySignature: keyCenter,
      playCadencePrimer,
      revealOnAnswerOnly: true
    });

    return {
      id: `visual-note-id:${neckId}:s${strIdx}:f${fret}:${mech || 'open'}:${stepSeed}`,
      category,
      difficultyTier,
      keyCenter,
      isRetry: false,
      visualType: 'note-identification',
      questionText: `Identify the highlighted '?' note on String ${psg.stringNames[strIdx]}, Fret ${fret} (${
        mech ? `'${mech}' engaged` : 'pedals up'
      }).`,
      subPromptText: 'Inspect the proportional neck diagram and select the concert pitch class below.',
      mechComboDisplay: mech,
      targetStrIdx: strIdx,
      targetFret: fret,
      targetNoteName: answer,
      staffPayload,
      midiPayload,
      fretboardHighlight: {
        targetCells: [{ strIdx, fret, label: '?', styleClass: 'highlighted' }]
      },
      inputType: 'chromatic_12',
      options: shuffle([...distractors, answer]),
      expectedAnswer: answer,
      explanation: {
        summary: `The highlighted cell at String ${psg.stringNames[strIdx]}, Fret ${fret}${
          mech ? ` with '${mech}' engaged` : ''
        } sounds ${noteData.note.getNameWithOctave()} (${answer}).`
      }
    };
  }

  // =========================================================================
  // 4. visual-note-location (Legacy #4 — Pocket-Constrained Visual Location)
  // =========================================================================
  if (category === 'visual-note-location') {
    const singleMechs = getValidSingleMechanisms(psg);
    const useMech = difficultyTier >= 2 && singleMechs.length > 0 && Math.random() < 0.6;
    const mech = useMech ? getRandomElement(singleMechs)! : null;
    const fret = pickFret();
    const strIdx = getRandomElement(validStringIndices)!;

    const tempPsg = psg.getCopy();
    if (mech) tempPsg.applyActuatedState({ [mech]: true });
    else tempPsg.resetStrings();

    const noteData = tempPsg.getNoteAt(strIdx, fret);
    if (!noteData?.note || noteData.isOutOfTune) return null;

    const targetNoteName = noteData.note.getName();
    const { staffPayload, midiPayload } = buildSingleNoteStaffAndMidi({
      midi: noteData.note.num,
      strIdx,
      fret,
      actuators: mech ? [mech] : [],
      keySignature: keyCenter,
      playCadencePrimer,
      revealOnAnswerOnly: false
    });

    return {
      id: `visual-note-loc:${neckId}:s${strIdx}:f${fret}:${mech || 'open'}:${stepSeed}`,
      category,
      difficultyTier,
      keyCenter,
      isRetry: false,
      visualType: 'note-location',
      questionText: `Find the note '${targetNoteName}' (${noteData.note.getNameWithOctave()} on the staff) on String ${
        psg.stringNames[strIdx]
      } (${mech ? `'${mech}' engaged` : 'pedals up'}).`,
      subPromptText: `Click the exact fret cell on String ${psg.stringNames[strIdx]} in the fretboard diagram below.`,
      mechComboDisplay: mech,
      targetStrIdx: strIdx,
      targetFret: fret,
      targetNoteName,
      staffPayload,
      midiPayload,
      inputType: 'fretboard_cell_click',
      expectedAnswer: `s${strIdx}-f${fret}`,
      explanation: {
        summary: `'${targetNoteName}' on String ${psg.stringNames[strIdx]}${
          mech ? ` ('${mech}' engaged)` : ''
        } is located at Fret ${fret} (and its octave at Fret ${(fret + 12) % 25}).`
      }
    };
  }

  // =========================================================================
  // 5. dynamic-grip (Legacy #5 — Ergonomic Dynamic Grips + Staff & MIDI)
  // =========================================================================
  if (category === 'dynamic-grip') {
    const chordQualities = ['M', 'm', 'M7', 'm7', 'dom7', 'm6', 'maj9', 'm9'];
    const chordType = getRandomElement(chordQualities)!;
    const chord = new Chord(keyCenter, chordType);

    const positions = findErgonomicQuizChordPositions(chord, psg, Math.min(maxFret, 12));
    if (positions.length === 0) {
      return generateProceduralQuizQuestion({ ...params, category: 'function-id' });
    }

    // Weight selection toward the top ergonomic positions
    const topPositions = positions.slice(0, Math.min(12, positions.length));
    const chosenPos = getRandomElement(topPositions)!;
    const strIdx = getRandomElement(chosenPos.activeStringIndices)!;
    const toneCode = String(chosenPos.strings[strIdx]);
    const answer = FUNCTION_NAME_MAP_V2[toneCode] || FUNCTION_NAMES[toneCode] || 'Root';
    const distractors = getFunctionDistractorsV2(answer);

    const { staffPayload, midiPayload } = buildChordVoicingStaffAndMidi({
      chordName: chord.name,
      keySignature: keyCenter,
      voices: chosenPos.voices,
      actuators: chosenPos.actuators,
      playbackStyle: 'arpeggio_up',
      revealOnAnswerOnly: false
    });

    return {
      id: `dynamic-grip:${neckId}:${chord.name}:f${chosenPos.fret}:${chosenPos.mechComboLabel || 'open'}:s${strIdx}:${stepSeed}`,
      category,
      difficultyTier,
      keyCenter,
      isRetry: false,
      visualType: 'dynamic-grip-visual',
      questionText: `Identify the harmonic function of the highlighted '?' note (String ${
        psg.stringNames[strIdx]
      }) in this ${chord.name} grip at Fret ${chosenPos.fret}.`,
      subPromptText: `Ergonomic ${chosenPos.activeStringIndices.length}-Note Grip [Strings ${chosenPos.activeStringIndices
        .map(i => psg.stringNames[i])
        .join('-')}] • ${chosenPos.mechComboLabel || 'Open Neck'}`,
      mechComboDisplay: chosenPos.mechComboLabel || null,
      targetStrIdx: strIdx,
      targetFret: chosenPos.fret,
      staffPayload,
      midiPayload,
      fretboardHighlight: {
        gripStrings: chosenPos.strings
      },
      inputType: 'multiple_choice',
      options: shuffle([...distractors, answer]),
      expectedAnswer: answer,
      explanation: {
        summary: `In ${chord.name} at Fret ${chosenPos.fret} (${
          chosenPos.mechComboLabel || 'Open'
        }), String ${psg.stringNames[strIdx]} sounds the ${answer} (${toneCode}).`,
        voiceLeadingNote: `Grip voices [${chosenPos.voices.map(v => `S${v.strIdx + 1}:${v.toneCode}`).join(', ')}].`
      }
    };
  }

  // =========================================================================
  // 6. function-id (Legacy #6 — Contextual Harmonic Function & Guide-Tone ID)
  // =========================================================================
  if (category === 'function-id') {
    const rootNote = new Note(`${keyCenter}3`);
    const singleMechs = getValidSingleMechanisms(psg);
    const useMech = Math.random() < 0.7 && singleMechs.length > 0;
    const mech = useMech ? getRandomElement(singleMechs)! : null;
    const fret = pickFret();
    const strIdx = getRandomElement(validStringIndices)!;

    const tempPsg = psg.getCopy();
    if (mech) tempPsg.applyActuatedState({ [mech]: true });
    else tempPsg.resetStrings();

    const noteData = tempPsg.getNoteAt(strIdx, fret);
    if (!noteData?.note || noteData.isOutOfTune) return null;

    const concreteFuncNote = noteData.note instanceof Note ? noteData.note : new Note(noteData.note.num);
    const intervalCode = concreteFuncNote.getInterval(rootNote);
    const answer = FUNCTION_NAME_MAP_V2[intervalCode];
    if (!answer) return null;

    const distractors = getFunctionDistractorsV2(answer);
    const { staffPayload, midiPayload } = buildSingleNoteStaffAndMidi({
      midi: noteData.note.num,
      strIdx,
      fret,
      actuators: mech ? [mech] : [],
      keySignature: keyCenter,
      chordSymbol: `${keyCenter} Root Context`,
      playCadencePrimer: true,
      revealOnAnswerOnly: false
    });

    return {
      id: `function-id:${neckId}:${keyCenter}:s${strIdx}:f${fret}:${mech || 'open'}:${stepSeed}`,
      category,
      difficultyTier,
      keyCenter,
      isRetry: false,
      visualType: 'function-id',
      questionText: `If ${keyCenter} is the Root, the note at String ${psg.stringNames[strIdx]}, Fret ${fret}${
        mech ? ` ('${mech}' engaged)` : ''
      } is the...?`,
      subPromptText: `Root '${keyCenter}' cells are outlined in red on the fretboard diagram.`,
      mechComboDisplay: mech,
      targetStrIdx: strIdx,
      targetFret: fret,
      rootNoteName: keyCenter,
      staffPayload,
      midiPayload,
      fretboardHighlight: {
        targetCells: [{ strIdx, fret, label: '?', styleClass: 'highlighted' }]
      },
      inputType: 'multiple_choice',
      options: shuffle([...distractors, answer]),
      expectedAnswer: answer,
      explanation: {
        summary: `At String ${psg.stringNames[strIdx]}, Fret ${fret}${
          mech ? ` ('${mech}' engaged)` : ''
        }, the sounding pitch is ${noteData.note.getNameWithOctave()}, which is the ${answer} (${intervalCode}) relative to ${keyCenter}.`
      }
    };
  }

  // =========================================================================
  // 7. fret-zero-math (New #7 — "Doing the Math" Fret-0 Offset Calculator)
  // =========================================================================
  if (category === 'fret-zero-math') {
    const leadCandidateStrings = validStringIndices.slice(0, Math.min(6, validStringIndices.length));
    const strIdx = getRandomElement(leadCandidateStrings)!;
    const singleMechs = getValidSingleMechanisms(psg);
    const useMech = difficultyTier >= 2 && singleMechs.length > 0 && Math.random() < 0.65;
    const mech = useMech ? getRandomElement(singleMechs)! : null;

    const tempPsg = psg.getCopy();
    if (mech) tempPsg.applyActuatedState({ [mech]: true });
    else tempPsg.resetStrings();

    const fret0Note = tempPsg.getNoteAt(strIdx, 0).note!;
    const degreeChoices = [
      { code: 'R', name: 'Root (1)', semitonesFromRoot: 0 },
      { code: 'M3', name: 'Major 3rd (3)', semitonesFromRoot: 4 },
      { code: 'P5', name: 'Perfect 5th (5)', semitonesFromRoot: 7 },
      { code: 'm7', name: 'Flat 7th (b7)', semitonesFromRoot: 10 }
    ];
    const targetDeg = getRandomElement(degreeChoices)!;
    const rootPc = Note.pitchClassFromName(keyCenter);
    const targetPc = (rootPc + targetDeg.semitonesFromRoot) % 12;
    const fret0Pc = ((fret0Note.num % 12) + 12) % 12;
    const targetFret = (targetPc - fret0Pc + 12) % 12;

    const targetSoundingNote = tempPsg.getNoteAt(strIdx, targetFret).note!;
    const { staffPayload, midiPayload } = buildSingleNoteStaffAndMidi({
      midi: targetSoundingNote.num,
      strIdx,
      fret: targetFret,
      actuators: mech ? [mech] : [],
      keySignature: keyCenter,
      chordSymbol: `${keyCenter}7 (${targetDeg.code} on S${psg.stringNames[strIdx]})`,
      playCadencePrimer
    });

    const expectedMechState: MechanicalSolutionState = {
      neckId,
      fret: targetFret,
      barSlant: 'straight',
      actuators: mech ? [mech] : [],
      stringIndices: [strIdx]
    };

    const correctLabel = `Fret ${targetFret} (${mech || 'Pedals Up'}) — S${psg.stringNames[strIdx]} = ${targetSoundingNote.getName()}`;
    const wrongFrets = [(targetFret + 2) % 12, (targetFret + 5) % 12, (targetFret + 7) % 12];
    const distractorLabels = wrongFrets.map(wf => {
      const wn = tempPsg.getNoteAt(strIdx, wf).note!;
      return `Fret ${wf} (${mech || 'Pedals Up'}) — S${psg.stringNames[strIdx]} = ${wn.getName()}`;
    });

    return {
      id: `fret-zero-math:${neckId}:${keyCenter}:${targetDeg.code}:s${strIdx}:${mech || 'open'}:${stepSeed}`,
      category,
      difficultyTier,
      keyCenter,
      isRetry: false,
      visualType: 'note-identification',
      questionText: `"Doing the Math" from Fret 0: At Fret 0 (${
        mech ? `'${mech}' engaged` : 'pedals up'
      }), String ${psg.stringNames[strIdx]} sounds ${fret0Note.getNameWithOctave()}. Which bar fret places the ${
        targetDeg.name
      } of ${keyCenter} (${targetSoundingNote.getName()}) on String ${psg.stringNames[strIdx]}?`,
      subPromptText: `Calculate the semitone offset from Fret 0 (${fret0Note.getName()}) to ${targetSoundingNote.getName()} (${targetDeg.code} of ${keyCenter}) or configure the Virtual Steel Console.`,
      mechComboDisplay: mech,
      targetStrIdx: strIdx,
      targetFret,
      targetNoteName: targetSoundingNote.getName(),
      staffPayload,
      midiPayload,
      inputType: 'multiple_choice',
      options: shuffle([correctLabel, ...distractorLabels]),
      expectedAnswer: correctLabel,
      allValidMechanicalSolutions: [expectedMechState],
      explanation: {
        summary: `At Fret 0 (${mech ? `'${mech}'` : 'Open'}), String ${
          psg.stringNames[strIdx]
        } is ${fret0Note.getName()}. The ${targetDeg.name} of ${keyCenter} is ${targetSoundingNote.getName()}, which is +${targetFret} semitones above ${fret0Note.getName()} → Fret ${targetFret}.`,
        fretboardMathNote: `Fret 0 (${fret0Note.getName()}) + ${targetFret} semitones = Fret ${targetFret} (${targetSoundingNote.getNameWithOctave()})`
      }
    };
  }

  // =========================================================================
  // 8. voice-leading-pivots (New #8 — Stationary-Bar "Arrow Sheet" Pivots)
  // =========================================================================
  if (category === 'voice-leading-pivots') {
    const chord1 = new Chord(keyCenter, 'M');
    const subdomRoot = new Note(`${keyCenter}3`).addHalfSteps(5).getName();
    const relMinRoot = new Note(`${keyCenter}3`).addHalfSteps(9).getName();
    const candidateTargets = shuffle([
      { chord: new Chord(subdomRoot, 'M'), roleLabel: `IV (${subdomRoot} Major)` },
      { chord: new Chord(relMinRoot, 'm'), roleLabel: `vi (${relMinRoot} Minor)` }
    ]);

    const openPositions = findErgonomicQuizChordPositions(chord1, psg, 11).filter(
      p => p.actuators.length === 0
    );
    const startPos =
      openPositions.length > 0
        ? getRandomElement(openPositions)!
        : findErgonomicQuizChordPositions(chord1, psg, 11)[0];
    if (!startPos) {
      return generateProceduralQuizQuestion({ ...params, category: 'dynamic-grip' });
    }

    let targetSpec = candidateTargets[0];
    let chosenTarget: ErgonomicChordPositionV2 | undefined;

    for (const candSpec of candidateTargets) {
      const allTargetPos = findErgonomicQuizChordPositions(candSpec.chord, psg, 12);
      const validStationaryMatches = allTargetPos.filter(tp => {
        if (Math.abs(tp.fret - startPos.fret) > 1 || tp.actuators.length === 0) return false;
        const stringsMask: (string | number)[] = Array(psg.notes.length).fill(0);
        tp.activeStringIndices.forEach(sIdx => {
          stringsMask[sIdx] = 'R';
        });
        return validateSameFretVoiceLeadingPivot({
          psg,
          fret: tp.fret,
          gripStrings: stringsMask,
          startingMechs: startPos.actuators,
          requiredMechs: tp.actuators,
          targetChord: candSpec.chord
        }).valid;
      });

      if (validStationaryMatches.length > 0) {
        // Prefer exact same-fret stationary pivots first
        const exactSameFret = validStationaryMatches.filter(tp => tp.fret === startPos.fret);
        chosenTarget = exactSameFret.length > 0 ? exactSameFret[0] : validStationaryMatches[0];
        targetSpec = candSpec;
        break;
      }

      const fallbackValidated = allTargetPos.filter(tp => {
        if (tp.actuators.length === 0) return false;
        const stringsMask: (string | number)[] = Array(psg.notes.length).fill(0);
        tp.activeStringIndices.forEach(sIdx => {
          stringsMask[sIdx] = 'R';
        });
        return validateSameFretVoiceLeadingPivot({
          psg,
          fret: tp.fret,
          gripStrings: stringsMask,
          startingMechs: startPos.actuators,
          requiredMechs: tp.actuators,
          targetChord: candSpec.chord
        }).valid;
      });
      if (fallbackValidated.length > 0 && !chosenTarget) {
        chosenTarget = fallbackValidated[0];
        targetSpec = candSpec;
      }
    }

    if (!chosenTarget) {
      return generateProceduralQuizQuestion({ ...params, category: 'dynamic-grip' });
    }

    const { staffPayload, midiPayload } = buildVoiceLeadingProgressionStaffAndMidi({
      keySignature: keyCenter,
      chords: [
        {
          symbol: `${chord1.name} (F${startPos.fret} Open)`,
          actuators: startPos.actuators,
          voices: startPos.voices
        },
        {
          symbol: `${targetSpec.chord.name} (?)`,
          actuators: chosenTarget.actuators,
          voices: chosenTarget.voices
        }
      ]
    });

    const correctLabel = `Fret ${chosenTarget.fret} • Engage ${
      chosenTarget.mechComboLabel || 'Open'
    } [Strings ${chosenTarget.activeStringIndices.map(i => psg.stringNames[i]).join('-')}]`;

    const singleMechs = getValidSingleMechanisms(psg);
    const distractorCombos = shuffle(
      [
        'Open (No Pedals)',
        ...singleMechs,
        ...getValidMultiMechCombos(psg)
          .slice(0, 4)
          .map(c => c.join('+'))
      ].filter(c => c !== (chosenTarget.mechComboLabel || 'Open (No Pedals)'))
    ).slice(0, 3);

    const distractorOptions = distractorCombos.map(
      dc =>
        `Fret ${chosenTarget.fret} • Engage ${dc} [Strings ${chosenTarget.activeStringIndices
          .map(i => psg.stringNames[i])
          .join('-')}]`
    );

    return {
      id: `voice-leading-pivots:${neckId}:${keyCenter}:f${startPos.fret}:${targetSpec.chord.name}:${stepSeed}`,
      category,
      difficultyTier,
      keyCenter,
      isRetry: false,
      visualType: 'stationary-pivot',
      stationaryFretWindow: [Math.max(0, startPos.fret - 1), Math.min(24, startPos.fret + 1)],
      questionText: `Stationary-Bar Pivot: Starting from ${chord1.name} (I) at Fret ${startPos.fret} (${
        startPos.mechComboLabel || 'Open'
      }), which actuator pivot voices ${targetSpec.roleLabel} within the stationary bar window?`,
      subPromptText: `Stationary Bar Window: Frets ${Math.max(0, startPos.fret - 1)}–${
        startPos.fret + 1
      } • Hold common tones and move guide tones via pedals/levers.`,
      mechComboDisplay: chosenTarget.mechComboLabel || null,
      targetFret: chosenTarget.fret,
      staffPayload,
      midiPayload,
      inputType: 'multiple_choice',
      options: shuffle([correctLabel, ...distractorOptions]),
      expectedAnswer: correctLabel,
      allValidMechanicalSolutions: [
        {
          neckId,
          fret: chosenTarget.fret,
          barSlant: 'straight',
          actuators: chosenTarget.actuators,
          stringIndices: chosenTarget.activeStringIndices
        }
      ],
      explanation: {
        summary: `From ${chord1.name} at Fret ${startPos.fret}, engaging '${
          chosenTarget.mechComboLabel || 'Open'
        }' at Fret ${chosenTarget.fret} smoothly pivots into ${targetSpec.chord.name} without sliding the bar out of pocket.`,
        voiceLeadingNote: `Common tones remain anchored while '${
          chosenTarget.mechComboLabel || 'Open'
        }' shifts the moving voices.`
      }
    };
  }

  // =========================================================================
  // 9. slant-vs-split (New #9 — Bar Slant Geometry vs. Changer Equivalence)
  // =========================================================================
  if (category === 'slant-vs-split') {
    const tempPsg = psg.getCopy();
    tempPsg.resetStrings();

    // Pick a non-adjacent or adjacent string pair for a forward or reverse bar slant
    const highIdx = validStringIndices[Math.min(2, validStringIndices.length - 2)];
    const lowIdx = validStringIndices[Math.min(4, validStringIndices.length - 1)];
    const baseFret = Math.max(2, Math.min(10, pickFret(10)));
    const slantChoice: { state: BarSlantState; label: string; highOffset: number } =
      Math.random() < 0.5
        ? { state: 'forward_1', label: 'Forward Slant (+1 Fret on Higher String)', highOffset: 1 }
        : { state: 'reverse_1', label: 'Reverse Slant (-1 Fret on Higher String)', highOffset: -1 };

    const lowNote = tempPsg.getNoteAt(lowIdx, baseFret).note!;
    const highNote = tempPsg.getNoteAt(highIdx, baseFret + slantChoice.highOffset).note!;

    const { staffPayload, midiPayload } = buildChordVoicingStaffAndMidi({
      chordName: `Slanted Dyad (${lowNote.getName()} + ${highNote.getName()})`,
      keySignature: keyCenter,
      voices: [
        { strIdx: lowIdx, fret: baseFret, midi: lowNote.num },
        { strIdx: highIdx, fret: baseFret + slantChoice.highOffset, midi: highNote.num }
      ],
      actuators: [],
      playbackStyle: 'block_chord'
    });

    const correctOption = `Base Fret ${baseFret} • ${slantChoice.label} on Strings ${psg.stringNames[highIdx]} & ${psg.stringNames[lowIdx]}`;
    const distractors = [
      `Base Fret ${baseFret} • Straight Bar (0 Slant) on Strings ${psg.stringNames[highIdx]} & ${psg.stringNames[lowIdx]}`,
      `Base Fret ${baseFret} • ${
        slantChoice.highOffset > 0
          ? 'Reverse Slant (-1 Fret on Higher String)'
          : 'Forward Slant (+1 Fret on Higher String)'
      } on Strings ${psg.stringNames[highIdx]} & ${psg.stringNames[lowIdx]}`,
      `Base Fret ${baseFret + 2} • Straight Bar (0 Slant) on Strings ${psg.stringNames[highIdx]} & ${psg.stringNames[lowIdx]}`
    ];

    return {
      id: `slant-vs-split:${neckId}:f${baseFret}:${slantChoice.state}:s${highIdx}-s${lowIdx}:${stepSeed}`,
      category,
      difficultyTier,
      keyCenter,
      isRetry: false,
      visualType: 'slant-equivalence',
      questionText: `Bar Slant Geometry (Pedals Up): Which bar orientation at Base Fret ${baseFret} voices the engraved dyad ${lowNote.getNameWithOctave()} (String ${
        psg.stringNames[lowIdx]
      }) + ${highNote.getNameWithOctave()} (String ${psg.stringNames[highIdx]}) without pedals?`,
      subPromptText: `String ${psg.stringNames[lowIdx]} at Fret ${baseFret} is ${lowNote.getNameWithOctave()}; String ${
        psg.stringNames[highIdx]
      } straight at Fret ${baseFret} is ${tempPsg.getNoteAt(highIdx, baseFret).note?.getNameWithOctave()}.`,
      mechComboDisplay: 'Pedals Up (Bar Slant)',
      targetFret: baseFret,
      staffPayload,
      midiPayload,
      inputType: 'multiple_choice',
      options: shuffle([correctOption, ...distractors]),
      expectedAnswer: correctOption,
      allValidMechanicalSolutions: [
        {
          neckId,
          fret: baseFret,
          barSlant: slantChoice.state,
          actuators: [],
          stringIndices: [highIdx, lowIdx]
        }
      ],
      explanation: {
        summary: `At Base Fret ${baseFret} (pedals up), String ${psg.stringNames[lowIdx]} sounds ${lowNote.getNameWithOctave()} and String ${
          psg.stringNames[highIdx]
        } sounds ${tempPsg.getNoteAt(highIdx, baseFret).note?.getNameWithOctave()}. Applying a ${
          slantChoice.label
        } shifts String ${psg.stringNames[highIdx]} to Fret ${
          baseFret + slantChoice.highOffset
        } (${highNote.getNameWithOctave()}).`
      }
    };
  }

  // =========================================================================
  // 10. staff-to-steel-routes (New #10 — Sight-Reading & Scalar Route Optimizer)
  // =========================================================================
  if (category === 'staff-to-steel-routes') {
    const singleMechs = getValidSingleMechanisms(psg);
    const primaryMech = singleMechs[0] || '';
    const pocketFret = Math.max(1, Math.min(10, (Note.pitchClassFromName(keyCenter) + 3) % 11));

    // Construct a 4-note stationary-pocket melodic cell at `pocketFret`
    const sA = validStringIndices[Math.min(4, validStringIndices.length - 1)];
    const sB = validStringIndices[Math.min(3, validStringIndices.length - 1)];
    const sC = validStringIndices[Math.min(2, validStringIndices.length - 1)];

    const openPsg = psg.getCopy();
    openPsg.resetStrings();
    const mechPsg = psg.getCopy();
    if (primaryMech) mechPsg.applyActuatedState({ [primaryMech]: true });

    const phraseSteps = [
      { strIdx: sA, fret: pocketFret, mechs: [] as string[], note: openPsg.getNoteAt(sA, pocketFret).note! },
      { strIdx: sB, fret: pocketFret, mechs: [] as string[], note: openPsg.getNoteAt(sB, pocketFret).note! },
      {
        strIdx: sB,
        fret: pocketFret,
        mechs: primaryMech ? [primaryMech] : [],
        note: mechPsg.getNoteAt(sB, pocketFret).note!
      },
      { strIdx: sC, fret: pocketFret, mechs: [] as string[], note: openPsg.getNoteAt(sC, pocketFret).note! }
    ];

    const midis = phraseSteps.map(p => p.note.num);
    const clef = chooseClefForMidiNotes(midis);

    const staffPayload = {
      clef,
      keySignature: keyCenter,
      chordSymbols: [`Stationary Pocket @ Fret ${pocketFret}`],
      measures: [
        {
          notes: phraseSteps.map(p => ({
            keys: [midiToVexKey(p.note.num, keyCenter)],
            midiNotes: [p.note.num],
            stringIndices: [p.strIdx],
            frets: [p.fret],
            actuators: p.mechs,
            duration: 'q' as const
          }))
        }
      ]
    };

    const midiPayload = {
      playCadencePrimer,
      events: phraseSteps.map((p, idx) => ({
        timeOffsetMs: idx * 380,
        durationMs: 340,
        midiNotes: [p.note.num],
        playbackStyle: 'single' as const
      }))
    };

    const correctRoute = `Stationary Pedal Route @ Fret ${pocketFret}: S${psg.stringNames[sA]} → S${psg.stringNames[sB]} → S${psg.stringNames[sB]}(+${primaryMech || 'Open'}) → S${psg.stringNames[sC]}`;
    const distractorRoutes = [
      `Single-String Horizontal Slide on S${psg.stringNames[sA]}: Frets ${pocketFret} → ${pocketFret + 2} → ${pocketFret + 4} → ${pocketFret + 7}`,
      `Wide Cross-Neck Jump: Fret ${(pocketFret + 5) % 12} (S${psg.stringNames[sA]}) → Fret ${pocketFret} (S${psg.stringNames[sC]})`,
      `Un-pedaled Open String Arpeggio at Fret 0: S${psg.stringNames[sA]} → S${psg.stringNames[sB]} → S${psg.stringNames[sC]}`
    ];

    return {
      id: `staff-to-steel-routes:${neckId}:${keyCenter}:f${pocketFret}:${stepSeed}`,
      category,
      difficultyTier,
      keyCenter,
      isRetry: false,
      visualType: 'sight-route',
      stationaryFretWindow: [pocketFret, pocketFret],
      questionText: `Sight-Reading Route Optimizer: Which pedal steel routing executes the engraved 4-note melodic cell (${phraseSteps
        .map(p => p.note.getNameWithOctave())
        .join(' → ')}) as a Stationary-Bar Route at Fret ${pocketFret}?`,
      subPromptText: 'Ephemeral 4-Note Sight-Reading Cell • Zero horizontal bar movement required.',
      mechComboDisplay: primaryMech || null,
      targetFret: pocketFret,
      staffPayload,
      midiPayload,
      inputType: 'multiple_choice',
      options: shuffle([correctRoute, ...distractorRoutes]),
      expectedAnswer: correctRoute,
      explanation: {
        summary: `Holding the bar stationary at Fret ${pocketFret} and picking Strings ${psg.stringNames[sA]} → ${
          psg.stringNames[sB]
        } → ${psg.stringNames[sB]} (${primaryMech || 'Open'}) → ${
          psg.stringNames[sC]
        } executes the entire 4-note phrase with zero bar travel.`
      }
    };
  }

  // =========================================================================
  // 11. aural-pedal-inflection (New #11 — "Book-Closed" Aural Pedal Glissando)
  // =========================================================================
  if (category === 'aural-pedal-inflection') {
    const singleMechs = getValidSingleMechanisms(psg);
    if (singleMechs.length === 0) {
      return generateProceduralQuizQuestion({ ...params, category: 'note-id-no-pedals' });
    }
    const mech = getRandomElement(singleMechs)!;
    const mutatedStrings = validStringIndices.filter(sIdx => (psg.pedals[mech]?.[sIdx] || 0) !== 0);
    const strIdx =
      mutatedStrings.length > 0 ? getRandomElement(mutatedStrings)! : validStringIndices[0];
    const fret = Math.max(0, Math.min(10, Note.pitchClassFromName(keyCenter)));

    const openPsg = psg.getCopy();
    openPsg.resetStrings();
    const startNote = openPsg.getNoteAt(strIdx, fret).note!;

    const actPsg = psg.getCopy();
    actPsg.applyActuatedState({ [mech]: true });
    const endNote = actPsg.getNoteAt(strIdx, fret).note!;

    const delta = endNote.num - startNote.num;
    const directionWord = delta > 0 ? 'Raise' : 'Lower';
    const stepWord = Math.abs(delta) === 1 ? 'Half-Step (1 st)' : `Whole-Step (${Math.abs(delta)} st)`;

    const { staffPayload, midiPayload } = buildMutationStaffAndMidi({
      openMidi: startNote.num,
      mutatedMidi: endNote.num,
      strIdx,
      fret,
      actuators: [mech],
      keySignature: keyCenter,
      revealOnAnswerOnly: true // "Book-Closed" until answered!
    });

    const correctOption = `${mech} — ${directionWord}s String ${psg.stringNames[strIdx]} by a ${stepWord} (${startNote.getName()} → ${endNote.getName()})`;
    const otherMechs = singleMechs.filter(m => m !== mech);
    const distractorOptions: string[] = [];
    for (const om of otherMechs) {
      if (distractorOptions.length >= 3) break;
      const omStrings = validStringIndices.filter(s => (psg.pedals[om]?.[s] || 0) !== 0);
      const omStr = omStrings[0] ?? strIdx;
      const omDelta = psg.pedals[om]?.[omStr] || 1;
      distractorOptions.push(
        `${om} — ${omDelta > 0 ? 'Raises' : 'Lowers'} String ${psg.stringNames[omStr]} by ${Math.abs(
          omDelta
        )} st`
      );
    }
    while (distractorOptions.length < 3) {
      distractorOptions.push(
        `Bar Slide +${distractorOptions.length + 1} Frets (Pedals Up on String ${psg.stringNames[strIdx]})`
      );
    }

    return {
      id: `aural-pedal-inflection:${neckId}:${mech}:s${strIdx}:f${fret}:${stepSeed}`,
      category,
      difficultyTier,
      keyCenter,
      isRetry: false,
      visualType: 'aural-sleuth',
      questionText: `"Book-Closed" Aural Pedal Sleuth: Listen to the pitch-glissando inflection at Fret ${fret}. Which actuator created that ${directionWord.toLowerCase()} on String ${
        psg.stringNames[strIdx]
      }?`,
      subPromptText: 'Staff notation is hidden ("Book Closed") until you submit your answer • Click Play Prompt Audio to hear the bend.',
      mechComboDisplay: 'Hidden (Book-Closed Aural Prompt)',
      targetStrIdx: strIdx,
      targetFret: fret,
      staffPayload,
      midiPayload,
      inputType: 'multiple_choice',
      options: shuffle([correctOption, ...distractorOptions.slice(0, 3)]),
      expectedAnswer: correctOption,
      explanation: {
        summary: `Engaging '${mech}' at Fret ${fret} ${directionWord.toLowerCase()}s String ${
          psg.stringNames[strIdx]
        } by ${delta > 0 ? `+${delta}` : delta} semitone(s) from ${startNote.getNameWithOctave()} to ${endNote.getNameWithOctave()}.`
      }
    };
  }

  // =========================================================================
  // 12. schema-translator (New #12 — Cross-Neck Schema & "Bottom-Up" Equivalence)
  // =========================================================================
  const sourceNeckLabel = neckId === 'c6' ? 'E9th (Strings 4-5-6 Open)' : 'C6th (Strings 3-4-5 Open)';
  const chord = new Chord(keyCenter, 'M');
  const targetPositions = findErgonomicQuizChordPositions(chord, psg, 11);
  const chosenTarget = targetPositions[0];
  if (!chosenTarget) {
    return generateProceduralQuizQuestion({ ...params, category: 'note-id-no-pedals' });
  }

  const { staffPayload, midiPayload } = buildChordVoicingStaffAndMidi({
    chordName: `${chord.name} (Cross-Neck Target)`,
    keySignature: keyCenter,
    voices: chosenTarget.voices,
    actuators: chosenTarget.actuators,
    playbackStyle: 'block_chord'
  });

  const correctSchema = `${neckId.toUpperCase()} Fret ${chosenTarget.fret} • ${
    chosenTarget.mechComboLabel || 'Pedals Up'
  } • Strings [${chosenTarget.activeStringIndices.map(i => psg.stringNames[i]).join('-')}]`;

  const distractorSchemas = [
    `${neckId.toUpperCase()} Fret ${(chosenTarget.fret + 5) % 12} • Pedals Up • Strings [1-2-3]`,
    `${neckId.toUpperCase()} Fret ${(chosenTarget.fret + 2) % 12} • ${
      chosenTarget.mechComboLabel || 'Pedals Up'
    } • Strings [${chosenTarget.activeStringIndices.map(i => psg.stringNames[i]).join('-')}]`,
    `${neckId.toUpperCase()} Fret ${(chosenTarget.fret + 7) % 12} • Pedals Up • Strings [${chosenTarget.activeStringIndices
      .map(i => psg.stringNames[i])
      .join('-')}]`
  ];

  return {
    id: `schema-translator:${neckId}:${chord.name}:f${chosenTarget.fret}:${stepSeed}`,
    category: 'schema-translator',
    difficultyTier,
    keyCenter,
    isRetry: false,
    visualType: 'schema-translation',
    sourceNeckLabel,
    questionText: `Cross-Neck Schema Translator: Translate this engraved ${chord.name} triad voicing from ${sourceNeckLabel} onto your active ${neckId.toUpperCase()} neck:`,
    subPromptText: `Match the exact concert harmony (${chord.name}) using an idiomatic ${neckId.toUpperCase()} pocket.`,
    mechComboDisplay: chosenTarget.mechComboLabel || null,
    targetFret: chosenTarget.fret,
    staffPayload,
    midiPayload,
    inputType: 'multiple_choice',
    options: shuffle([correctSchema, ...distractorSchemas]),
    expectedAnswer: correctSchema,
    allValidMechanicalSolutions: [
      {
        neckId,
        fret: chosenTarget.fret,
        barSlant: 'straight',
        actuators: chosenTarget.actuators,
        stringIndices: chosenTarget.activeStringIndices
      }
    ],
    explanation: {
      summary: `On the ${neckId.toUpperCase()} neck, ${chord.name} is voiced at Fret ${chosenTarget.fret} (${
        chosenTarget.mechComboLabel || 'Pedals Up'
      }) on Strings ${chosenTarget.activeStringIndices.map(i => psg.stringNames[i]).join('-')}.`
    }
  };
}

/**
 * Generates a deduplicated batch or stream of procedural questions across the 5 Orthogonal Generative Vectors.
 */
export function generateProceduralQuizBatch(params: {
  count: number;
  psg: PedalSteelGuitar;
  neckId: NeckId;
  runMode: 'mixed' | 'practice' | 'infinite_woodshed';
  difficultyTier: 1 | 2 | 3 | 4;
  fretRange: 12 | 24;
  categories: QuizCategoryV2[];
  rootMotionCycle: RootMotionCycle;
  startingKey: string;
  playCadencePrimer?: boolean;
  startStepIndex?: number;
}): ProceduralQuizQuestion[] {
  const {
    count,
    psg,
    neckId,
    runMode,
    difficultyTier,
    fretRange,
    categories,
    rootMotionCycle,
    startingKey,
    playCadencePrimer = false,
    startStepIndex = 0
  } = params;

  const maxFret: number =
    runMode === 'practice' || runMode === 'infinite_woodshed'
      ? fretRange
      : difficultyTier >= 3
      ? 24
      : 12;

  let activeCategories: QuizCategoryV2[] = [];
  if (runMode === 'practice' || runMode === 'infinite_woodshed') {
    activeCategories =
      categories.length > 0
        ? categories
        : QUIZ_CATEGORIES_V2_META.map(c => c.id);
  } else {
    // Mixed Bag tiered pool matching and expanding quizv4.html levels 1..4
    if (difficultyTier === 1) {
      activeCategories = [
        'note-id-no-pedals',
        'visual-note-identification',
        'visual-note-location'
      ];
    } else if (difficultyTier === 2) {
      activeCategories = [
        'note-id-no-pedals',
        'note-id-pedals',
        'visual-note-identification',
        'visual-note-location',
        'fret-zero-math',
        'aural-pedal-inflection'
      ];
    } else if (difficultyTier === 3) {
      activeCategories = [
        'note-id-no-pedals',
        'note-id-pedals',
        'visual-note-identification',
        'visual-note-location',
        'fret-zero-math',
        'voice-leading-pivots',
        'slant-vs-split',
        'staff-to-steel-routes'
      ];
    } else {
      activeCategories = QUIZ_CATEGORIES_V2_META.map(c => c.id);
    }
  }

  const questions: ProceduralQuizQuestion[] = [];
  const seenPrompts = new Set<string>();
  let stepIdx = startStepIndex;
  let attempts = 0;
  const maxAttempts = Math.max(40, count * 15);

  while (questions.length < count && attempts < maxAttempts) {
    const cat = activeCategories[stepIdx % activeCategories.length];
    const keyCenter = getNextRootInCycle(startingKey, rootMotionCycle, stepIdx);

    const q = generateProceduralQuizQuestion({
      category: cat,
      psg,
      neckId,
      maxFret,
      difficultyTier,
      keyCenter,
      playCadencePrimer,
      stepSeed: stepIdx + attempts
    });

    if (q) {
      const sig = `${q.category}|${q.questionText}|${String(q.expectedAnswer)}`;
      if (!seenPrompts.has(sig)) {
        seenPrompts.add(sig);
        questions.push(q);
        stepIdx++;
      }
    }
    attempts++;
  }

  return questions;
}

/**
 * Checks whether a user's selected answer string (or enharmonic equivalent) matches the expected answer.
 */
export function checkQuizAnswerMatchV2(
  selectedAnswer: string | null,
  question: ProceduralQuizQuestion
): boolean {
  if (!selectedAnswer) return false;
  const expected =
    typeof question.expectedAnswer === 'string' ? question.expectedAnswer : '';
  if (selectedAnswer === expected) return true;

  if (question.inputType === 'chromatic_12') {
    if (SHARP_TO_FLAT_MAP[selectedAnswer] === expected) return true;
    if (FLAT_TO_SHARP_MAP[selectedAnswer] === expected) return true;
  }
  return false;
}

/**
 * Evaluates a full Virtual Steel Console `MechanicalSolutionState` against a question's valid solutions.
 */
export function evaluateMechanicalSolutionState(
  userState: MechanicalSolutionState,
  question: ProceduralQuizQuestion
): boolean {
  const validStates = question.allValidMechanicalSolutions || [];
  if (validStates.length === 0) return false;

  const userActSorted = [...userState.actuators].sort().join('+');
  for (const target of validStates) {
    const targetActSorted = [...target.actuators].sort().join('+');
    const fretMatches = userState.fret === target.fret;
    const slantMatches = userState.barSlant === target.barSlant;
    const actMatches = userActSorted === targetActSorted;
    if (fretMatches && slantMatches && actMatches) {
      return true;
    }
  }
  return false;
}

/**
 * Helper to create standalone default C6 or E9 `PedalSteelGuitar` instances when testing.
 */
export function createDefaultQuizPsg(neckId: 'c6' | 'e9' = 'c6'): PedalSteelGuitar {
  if (neckId === 'e9') {
    return new PedalSteelGuitar(DEFAULT_E9_COPEDENT, E9_EXCLUSIVITY);
  }
  return new PedalSteelGuitar(DEFAULT_C6_COPEDENT, C6_EXCLUSIVITY);
}

/**
 * Validates that a same-fret voice-leading pivot drill satisfies:
 * a) The sounding pitches on the active highlighted strings (`grip.strings` where role is truthy)
 *    in `startingMechs` are strictly different from `requiredMechs`, and do not already form `targetChord`.
 * b) Every mechanism in the symmetric difference between `startingMechs` and `requiredMechs`
 *    mutates at least one string index `sIdx` that is actively highlighted in `grip.strings[sIdx]`.
 */
export function validateSameFretVoiceLeadingPivot(params: {
  psg: PedalSteelGuitar;
  fret: number;
  gripStrings?: (string | number)[];
  strings?: (string | number)[];
  stringFrets?: (number | null)[];
  startingMechs: string[];
  requiredMechs: string[];
  targetChord?: Chord;
}): {
  valid: boolean;
  startPitchClasses: number[];
  targetPitchClasses: number[];
  mutatedActiveStringIndices: number[];
  irrelevantMechs: string[];
} {
  const {
    psg,
    fret,
    gripStrings,
    strings,
    stringFrets,
    startingMechs,
    requiredMechs,
    targetChord
  } = params;

  const resolvedStrings = gripStrings || strings || [];
  const activeStringIndices: number[] = [];
  resolvedStrings.forEach((role, sIdx) => {
    if (role !== 0 && role !== '' && role !== null && role !== undefined) {
      activeStringIndices.push(sIdx);
    }
  });

  if (activeStringIndices.length === 0) {
    return {
      valid: false,
      startPitchClasses: [],
      targetPitchClasses: [],
      mutatedActiveStringIndices: [],
      irrelevantMechs: [...requiredMechs]
    };
  }

  const startSet = new Set(startingMechs);
  const reqSet = new Set(requiredMechs);
  const diffMechs = [
    ...startingMechs.filter(m => !reqSet.has(m)),
    ...requiredMechs.filter(m => !startSet.has(m))
  ];

  // Must require at least one mechanism toggle
  if (diffMechs.length === 0) {
    return {
      valid: false,
      startPitchClasses: [],
      targetPitchClasses: [],
      mutatedActiveStringIndices: [],
      irrelevantMechs: []
    };
  }

  const startPsg = psg.getCopy();
  const startAct: Record<string, boolean> = {};
  startingMechs.forEach(m => { startAct[m] = true; });
  startPsg.applyActuatedState(startAct);

  const targetPsg = psg.getCopy();
  const targetAct: Record<string, boolean> = {};
  requiredMechs.forEach(m => { targetAct[m] = true; });
  targetPsg.applyActuatedState(targetAct);

  const startPitchClasses: number[] = [];
  const targetPitchClasses: number[] = [];
  const mutatedActiveStringIndices: number[] = [];

  for (const sIdx of activeStringIndices) {
    const f = stringFrets && stringFrets[sIdx] !== null && stringFrets[sIdx] !== undefined
      ? stringFrets[sIdx]!
      : fret;
    const sNote = startPsg.getNoteAt(sIdx, f)?.note;
    const tNote = targetPsg.getNoteAt(sIdx, f)?.note;
    const sMidi = sNote ? sNote.num : -1;
    const tMidi = tNote ? tNote.num : -1;
    startPitchClasses.push(sNote ? sNote.getPitchClass() : -1);
    targetPitchClasses.push(tNote ? tNote.getPitchClass() : -1);
    if (sMidi !== tMidi) {
      mutatedActiveStringIndices.push(sIdx);
    }
  }

  // Every mechanism in diffMechs (and in requiredMechs) must affect at least one active string
  const mechsToInspect = new Set([...diffMechs, ...requiredMechs]);
  const irrelevantMechs: string[] = [];
  const pedalMap = (psg as any).pedals || (psg as any).modifications || {};

  mechsToInspect.forEach(mechId => {
    const modDef = pedalMap[mechId];
    if (!modDef) {
      irrelevantMechs.push(mechId);
      return;
    }
    const affectsActiveString = activeStringIndices.some(sIdx => {
      const single = psg.getCopy();
      single.applyActuatedState({ [mechId]: true });
      const openCell = psg.getCopy();
      openCell.applyActuatedState({});
      const delta = (single.getNoteAt(sIdx, 0)?.delta ?? 0) - (openCell.getNoteAt(sIdx, 0)?.delta ?? 0);
      return delta !== 0;
    });
    if (!affectsActiveString) {
      irrelevantMechs.push(mechId);
    }
  });

  // Check if starting state already voices targetChord on the active strings,
  // AND verify that the target state (with requiredMechs engaged) actually forms targetChord on those strings!
  let startAlreadyFormsTargetChord = false;
  let targetFormsTargetChord = true;
  if (targetChord && typeof targetChord.contains === 'function') {
    const startRoles = activeStringIndices.map(sIdx => {
      const f = stringFrets && stringFrets[sIdx] !== null && stringFrets[sIdx] !== undefined
        ? stringFrets[sIdx]!
        : fret;
      const cell = startPsg.getNoteAt(sIdx, f);
      return cell?.note ? targetChord.contains(cell.note) : false;
    });
    const startRoleSet = new Set(startRoles.filter(Boolean));
    const hasAllRoles = startRoles.every(Boolean);
    const hasEssentials = (targetChord.essentialTones || []).every((t: string) => startRoleSet.has(t));
    if (hasAllRoles && hasEssentials) {
      startAlreadyFormsTargetChord = true;
    }

    const targetRoles = activeStringIndices.map(sIdx => {
      const f = stringFrets && stringFrets[sIdx] !== null && stringFrets[sIdx] !== undefined
        ? stringFrets[sIdx]!
        : fret;
      const cell = targetPsg.getNoteAt(sIdx, f);
      return cell?.note ? targetChord.contains(cell.note) : false;
    });
    const targetRoleSet = new Set(targetRoles.filter(Boolean));
    const targetHasAllRoles = targetRoles.every(Boolean);
    const targetHasEssentials = (targetChord.essentialTones || []).every((t: string) =>
      targetRoleSet.has(t)
    );
    const distinctTargetPcs = new Set(targetPitchClasses.filter(pc => pc >= 0)).size;
    const hasMinDistinctPcs = distinctTargetPcs >= Math.min(3, activeStringIndices.length);

    targetFormsTargetChord =
      targetHasAllRoles && targetHasEssentials && hasMinDistinctPcs;
  }

  const pitchesDiffer = mutatedActiveStringIndices.length > 0 &&
    startPitchClasses.join(',') !== targetPitchClasses.join(',');

  const valid =
    pitchesDiffer &&
    !startAlreadyFormsTargetChord &&
    targetFormsTargetChord &&
    irrelevantMechs.length === 0;

  return {
    valid,
    startPitchClasses,
    targetPitchClasses,
    mutatedActiveStringIndices,
    irrelevantMechs
  };
}


