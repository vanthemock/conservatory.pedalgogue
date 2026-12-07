// ============================================================================
// PEDALGOGUE CONSERVATORY — SPELLED PITCH & LINE-OF-FIFTHS THEORY CORE
// Authoritative pitch, interval, key signature, chord spelling & acoustics engine
// Grounded in Aldwell & Schachter, Piston, Hindemith, and Gerou & Lusk
// ============================================================================

export type PitchLetter = 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'B';
export type Alter = -2 | -1 | 0 | 1 | 2;

export interface SpelledPitch {
  letter: PitchLetter;
  alter: Alter;
  octave: number;
}

export type IntervalQuality = 'dd' | 'd' | 'm' | 'P' | 'M' | 'A' | 'AA';

export interface SpelledInterval {
  diatonicSteps: number;
  semitones: number;
  genericNumber: number;
  simpleNumber: number;
  quality: IntervalQuality;
  direction: -1 | 0 | 1;
  shortName: string;
  isCompound: boolean;
}

export type KeyMode = 'major' | 'minor';

export interface KeySignature {
  tonic: { letter: PitchLetter; alter: -1 | 0 | 1 };
  mode: KeyMode;
  fifths: number; // -7..+7
  label: string;
  accidentals: Record<PitchLetter, -1 | 0 | 1>;
  accidentalOrder: Array<{ letter: PitchLetter; alter: -1 | 1 }>;
}

export interface HarmonicPartial {
  partialNumber: number;
  ratioLabel: string;
  frequencyHz: number;
  nearestMidi: number;
  centsDeviation: number;
  intervalLabel: string;
  spelledPitch: SpelledPitch;
}

export const PITCH_LETTERS: readonly PitchLetter[] = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

export const LETTER_INDEX: Record<PitchLetter, number> = {
  C: 0,
  D: 1,
  E: 2,
  F: 3,
  G: 4,
  A: 5,
  B: 6
};

export const NATURAL_PC: Record<PitchLetter, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11
};

// Line-of-fifths offsets where C = 0
const LOF_BASE: Record<PitchLetter, number> = {
  F: -1,
  C: 0,
  G: 1,
  D: 2,
  A: 3,
  E: 4,
  B: 5
};

const FIFTHS_ORDER_LETTERS: readonly PitchLetter[] = ['F', 'C', 'G', 'D', 'A', 'E', 'B'];
const SHARP_ORDER: readonly PitchLetter[] = ['F', 'C', 'G', 'D', 'A', 'E', 'B'];
const FLAT_ORDER: readonly PitchLetter[] = ['B', 'E', 'A', 'D', 'G', 'C', 'F'];

const MAJOR_SCALE_SEMITONES = [0, 2, 4, 5, 7, 9, 11] as const;

function buildKeySignature(
  tonicLetter: PitchLetter,
  tonicAlter: -1 | 0 | 1,
  mode: KeyMode,
  fifths: number
): KeySignature {
  const accidentals: Record<PitchLetter, -1 | 0 | 1> = {
    C: 0,
    D: 0,
    E: 0,
    F: 0,
    G: 0,
    A: 0,
    B: 0
  };
  const accidentalOrder: Array<{ letter: PitchLetter; alter: -1 | 1 }> = [];

  if (fifths > 0) {
    for (let i = 0; i < fifths; i++) {
      const l = SHARP_ORDER[i];
      accidentals[l] = 1;
      accidentalOrder.push({ letter: l, alter: 1 });
    }
  } else if (fifths < 0) {
    for (let i = 0; i < -fifths; i++) {
      const l = FLAT_ORDER[i];
      accidentals[l] = -1;
      accidentalOrder.push({ letter: l, alter: -1 });
    }
  }

  const tonicAcc = tonicAlter === 1 ? '♯' : tonicAlter === -1 ? '♭' : '';
  const label = `${tonicLetter}${tonicAcc} ${mode === 'major' ? 'Major' : 'Minor'}`;

  return {
    tonic: { letter: tonicLetter, alter: tonicAlter },
    mode,
    fifths,
    label,
    accidentals,
    accidentalOrder
  };
}

export const MAJOR_KEY_SIGNATURES: readonly KeySignature[] = [
  buildKeySignature('C', -1, 'major', -7),
  buildKeySignature('G', -1, 'major', -6),
  buildKeySignature('D', -1, 'major', -5),
  buildKeySignature('A', -1, 'major', -4),
  buildKeySignature('E', -1, 'major', -3),
  buildKeySignature('B', -1, 'major', -2),
  buildKeySignature('F', 0, 'major', -1),
  buildKeySignature('C', 0, 'major', 0),
  buildKeySignature('G', 0, 'major', 1),
  buildKeySignature('D', 0, 'major', 2),
  buildKeySignature('A', 0, 'major', 3),
  buildKeySignature('E', 0, 'major', 4),
  buildKeySignature('B', 0, 'major', 5),
  buildKeySignature('F', 1, 'major', 6),
  buildKeySignature('C', 1, 'major', 7)
];

export const MINOR_KEY_SIGNATURES: readonly KeySignature[] = [
  buildKeySignature('A', -1, 'minor', -7),
  buildKeySignature('E', -1, 'minor', -6),
  buildKeySignature('B', -1, 'minor', -5),
  buildKeySignature('F', 0, 'minor', -4),
  buildKeySignature('C', 0, 'minor', -3),
  buildKeySignature('G', 0, 'minor', -2),
  buildKeySignature('D', 0, 'minor', -1),
  buildKeySignature('A', 0, 'minor', 0),
  buildKeySignature('E', 0, 'minor', 1),
  buildKeySignature('B', 0, 'minor', 2),
  buildKeySignature('F', 1, 'minor', 3),
  buildKeySignature('C', 1, 'minor', 4),
  buildKeySignature('G', 1, 'minor', 5),
  buildKeySignature('D', 1, 'minor', 6),
  buildKeySignature('A', 1, 'minor', 7)
];

/**
 * Parses a pitch string such as "C4", "F#5", "Bb3", "E#4", "F##4", "Fx4", "Bbb3", "𝄪", "𝄫".
 * Defaults octave to 4 if omitted.
 */
export function parseSpelledPitch(input: string): SpelledPitch {
  const cleaned = String(input || 'C4')
    .trim()
    .replace(/♯/g, '#')
    .replace(/♭/g, 'b')
    .replace(/𝄪/g, '##')
    .replace(/𝄫/g, 'bb')
    .replace(/♮/g, 'n');

  const match = /^([A-Ga-g])(##|x|#|bb|b|n)?(-?\d+)?$/.exec(cleaned);
  if (!match) {
    return { letter: 'C', alter: 0, octave: 4 };
  }

  const letter = match[1].toUpperCase() as PitchLetter;
  const accRaw = match[2] || '';
  let alter: Alter = 0;
  if (accRaw === '##' || accRaw === 'x') alter = 2;
  else if (accRaw === '#') alter = 1;
  else if (accRaw === 'bb') alter = -2;
  else if (accRaw === 'b') alter = -1;

  const octave = match[3] !== undefined ? parseInt(match[3], 10) : 4;
  return {
    letter,
    alter,
    octave: Number.isFinite(octave) ? octave : 4
  };
}

export function formatAlter(alter: Alter, style: 'ascii' | 'unicode' = 'ascii'): string {
  if (alter === 2) return style === 'unicode' ? '𝄪' : '##';
  if (alter === 1) return style === 'unicode' ? '♯' : '#';
  if (alter === -1) return style === 'unicode' ? '♭' : 'b';
  if (alter === -2) return style === 'unicode' ? '𝄫' : 'bb';
  return '';
}

export function formatSpelledPitch(
  p: SpelledPitch,
  style: 'ascii' | 'unicode' = 'ascii',
  includeOctave = true
): string {
  const acc = formatAlter(p.alter, style);
  return includeOctave ? `${p.letter}${acc}${p.octave}` : `${p.letter}${acc}`;
}

export function spelledPitchToMidi(p: SpelledPitch): number {
  return (p.octave + 1) * 12 + NATURAL_PC[p.letter] + p.alter;
}

export function spelledPitchToPitchClass(p: { letter: PitchLetter; alter: Alter }): number {
  return ((NATURAL_PC[p.letter] + p.alter) % 12 + 12) % 12;
}

export function spelledPitchToDiatonicStep(p: SpelledPitch): number {
  return p.octave * 7 + LETTER_INDEX[p.letter];
}

export function diatonicStepToLetterAndOctave(step: number): {
  letter: PitchLetter;
  octave: number;
} {
  const letterIdx = ((step % 7) + 7) % 7;
  const octave = Math.floor(step / 7);
  return { letter: PITCH_LETTERS[letterIdx], octave };
}

export function spelledPitchToLineOfFifths(p: { letter: PitchLetter; alter: Alter }): number {
  return LOF_BASE[p.letter] + p.alter * 7;
}

export function lineOfFifthsToPitchClass(lof: number): { letter: PitchLetter; alter: Alter } {
  let working = lof;
  // Keep within [-2..2] alter bounds by enharmonically wrapping +/-12 on the line of fifths
  while (working > 19) working -= 12; // B## = 19
  while (working < -15) working += 12; // Fbb = -15
  const idx = ((working + 1) % 7 + 7) % 7;
  const rawAlter = Math.floor((working + 1) / 7);
  const alter = Math.max(-2, Math.min(2, rawAlter)) as Alter;
  return { letter: FIFTHS_ORDER_LETTERS[idx], alter };
}

/**
 * Transposes a SpelledPitch by an exact number of diatonic letter steps and chromatic semitones.
 * Preserves strict spelling (e.g. D4 + (8 steps, 15 semitones) => E#5).
 */
export function transposeSpelledPitch(
  p: SpelledPitch,
  diatonicSteps: number,
  semitones: number
): SpelledPitch {
  const startStep = spelledPitchToDiatonicStep(p);
  const startMidi = spelledPitchToMidi(p);
  const targetStep = startStep + diatonicSteps;
  const targetMidi = startMidi + semitones;

  const { letter, octave } = diatonicStepToLetterAndOctave(targetStep);
  const naturalTargetMidi = (octave + 1) * 12 + NATURAL_PC[letter];
  let diff = targetMidi - naturalTargetMidi;

  // If extreme chromatic alteration exceeds double sharp/flat, fold enharmonically while matching targetMidi
  if (diff > 2 || diff < -2) {
    const lof = spelledPitchToLineOfFifths({ letter, alter: 0 }) + diff * 7;
    const wrapped = lineOfFifthsToPitchClass(lof);
    const wrappedNatural = (octave + 1) * 12 + NATURAL_PC[wrapped.letter];
    const octaveAdjust = Math.round((targetMidi - (wrappedNatural + wrapped.alter)) / 12);
    return {
      letter: wrapped.letter,
      alter: wrapped.alter,
      octave: octave + octaveAdjust
    };
  }

  return {
    letter,
    alter: diff as Alter,
    octave
  };
}

/**
 * Computes exact spelled interval between two SpelledPitch values.
 * Distinguishes enharmonic intervals (e.g. A2 vs m3, A4 vs d5, d7 vs M6).
 */
export function intervalBetween(p1: SpelledPitch, p2: SpelledPitch): SpelledInterval {
  const step1 = spelledPitchToDiatonicStep(p1);
  const step2 = spelledPitchToDiatonicStep(p2);
  const midi1 = spelledPitchToMidi(p1);
  const midi2 = spelledPitchToMidi(p2);

  const rawSteps = step2 - step1;
  const rawSemis = midi2 - midi1;

  let direction: -1 | 0 | 1 = 0;
  if (rawSteps > 0 || (rawSteps === 0 && rawSemis > 0)) direction = 1;
  else if (rawSteps < 0 || (rawSteps === 0 && rawSemis < 0)) direction = -1;

  const absSteps = direction === -1 ? -rawSteps : rawSteps;
  const absSemis = direction === -1 ? -rawSemis : rawSemis;

  const genericNumber = absSteps + 1;
  const simpleStep = absSteps % 7;
  const simpleNumber = simpleStep + 1;
  const isCompound = absSteps >= 7;
  const octaves = Math.floor(absSteps / 7);
  const expectedMajorOrPerfect = octaves * 12 + MAJOR_SCALE_SEMITONES[simpleStep];
  const diff = absSemis - expectedMajorOrPerfect;

  const isPerfectClass = simpleNumber === 1 || simpleNumber === 4 || simpleNumber === 5;
  let quality: IntervalQuality = isPerfectClass ? 'P' : 'M';

  if (isPerfectClass) {
    if (diff === 0) quality = 'P';
    else if (diff === 1) quality = 'A';
    else if (diff >= 2) quality = 'AA';
    else if (diff === -1) quality = 'd';
    else quality = 'dd';
  } else {
    if (diff === 0) quality = 'M';
    else if (diff === -1) quality = 'm';
    else if (diff === -2) quality = 'd';
    else if (diff <= -3) quality = 'dd';
    else if (diff === 1) quality = 'A';
    else quality = 'AA';
  }

  return {
    diatonicSteps: rawSteps,
    semitones: rawSemis,
    genericNumber,
    simpleNumber,
    quality,
    direction,
    shortName: `${quality}${genericNumber}`,
    isCompound
  };
}

/**
 * Resolves a KeySignature by tonic string and mode ('major' | 'minor').
 * Accepts formats like ('C', 'major'), ('C', 'minor'), ('Cm'), ('F#m'), ('Eb'), ('Cb'), ('A#m').
 */
export function getKeySignature(tonicStr: string, mode?: KeyMode): KeySignature {
  const trimmed = String(tonicStr || 'C')
    .trim()
    .replace(/♭/g, 'b')
    .replace(/♯/g, '#');
  const hasMinorSuffix = /^[A-Ga-g][#b]?m$/i.test(trimmed);
  const resolvedMode: KeyMode = mode || (hasMinorSuffix ? 'minor' : 'major');
  const cleanTonic = hasMinorSuffix ? trimmed.slice(0, -1) : trimmed;
  const parsed = parseSpelledPitch(`${cleanTonic}4`);
  const clampedAlter = Math.max(-1, Math.min(1, parsed.alter)) as -1 | 0 | 1;

  const pool = resolvedMode === 'minor' ? MINOR_KEY_SIGNATURES : MAJOR_KEY_SIGNATURES;
  const exact = pool.find(
    ks => ks.tonic.letter === parsed.letter && ks.tonic.alter === clampedAlter
  );
  if (exact) return exact;

  // Enharmonic fallback to canonical key signature (e.g. G# major -> Ab major, D# major -> Eb major)
  const targetPc = ((NATURAL_PC[parsed.letter] + clampedAlter) % 12 + 12) % 12;
  const byPc = pool.find(
    ks => ((NATURAL_PC[ks.tonic.letter] + ks.tonic.alter) % 12 + 12) % 12 === targetPc
  );
  return byPc || pool[7]; // C major or A minor fallback
}

export function getRelativeKey(ks: KeySignature): KeySignature {
  if (ks.mode === 'major') {
    return MINOR_KEY_SIGNATURES.find(m => m.fifths === ks.fifths) || MINOR_KEY_SIGNATURES[7];
  }
  return MAJOR_KEY_SIGNATURES.find(m => m.fifths === ks.fifths) || MAJOR_KEY_SIGNATURES[7];
}

export function getParallelKey(ks: KeySignature): KeySignature {
  const targetMode: KeyMode = ks.mode === 'major' ? 'minor' : 'major';
  const tonicStr = `${ks.tonic.letter}${formatAlter(ks.tonic.alter, 'ascii')}`;
  return getKeySignature(tonicStr, targetMode);
}

/**
 * Spells a MIDI pitch in the context of a KeySignature, preferring diatonic key members first,
 * and choosing sharp/flat chromatic spelling aligned with the key's line-of-fifths direction.
 */
export function spellMidiInKey(
  midi: number,
  ks: KeySignature,
  preferDirection: 'up' | 'down' | 'auto' = 'auto'
): SpelledPitch {
  const safeMidi = Math.round(midi);
  const pc = ((safeMidi % 12) + 12) % 12;
  const baseOctave = Math.floor(safeMidi / 12) - 1;

  // 1. Check diatonic members of the key signature first
  for (const letter of PITCH_LETTERS) {
    const alter = ks.accidentals[letter];
    const letterPc = ((NATURAL_PC[letter] + alter) % 12 + 12) % 12;
    if (letterPc === pc) {
      let oct = baseOctave;
      const candidateMidi = (oct + 1) * 12 + NATURAL_PC[letter] + alter;
      if (candidateMidi - safeMidi > 6) oct -= 1;
      else if (safeMidi - candidateMidi > 6) oct += 1;
      return { letter, alter, octave: oct };
    }
  }

  // 2. For minor keys, raise leading tone (scale degree 7) as default over b7-altered-down
  if (ks.mode === 'minor') {
    const tonicStep = LETTER_INDEX[ks.tonic.letter];
    const leadingLetter = PITCH_LETTERS[(tonicStep + 6) % 7];
    const tonicPc = (NATURAL_PC[ks.tonic.letter] + ks.tonic.alter + 12) % 12;
    const leadingPc = (tonicPc + 11) % 12;
    if (pc === leadingPc) {
      const naturalLeadingPc = NATURAL_PC[leadingLetter];
      let diff = leadingPc - naturalLeadingPc;
      if (diff > 6) diff -= 12;
      if (diff < -6) diff += 12;
      if (diff >= -2 && diff <= 2) {
        let oct = baseOctave;
        const candMidi = (oct + 1) * 12 + naturalLeadingPc + diff;
        if (candMidi - safeMidi > 6) oct -= 1;
        else if (safeMidi - candMidi > 6) oct += 1;
        return { letter: leadingLetter, alter: diff as Alter, octave: oct };
      }
    }
  }

  // 3. Chromatic pitch: use key's fifths or directional hint
  const tonicLof = LOF_BASE[ks.tonic.letter] + ks.tonic.alter * 7;
  const centerLof =
    preferDirection === 'up'
      ? tonicLof + 4
      : preferDirection === 'down'
      ? tonicLof - 4
      : ks.fifths >= 0
      ? tonicLof + 2
      : tonicLof - 2;

  let bestChoice: { letter: PitchLetter; alter: Alter; dist: number } | null = null;
  for (const letter of PITCH_LETTERS) {
    for (const alter of [-1, 0, 1] as const) {
      const candPc = ((NATURAL_PC[letter] + alter) % 12 + 12) % 12;
      if (candPc !== pc) continue;
      const lof = LOF_BASE[letter] + alter * 7;
      const dist = Math.abs(lof - centerLof);
      if (!bestChoice || dist < bestChoice.dist) {
        bestChoice = { letter, alter, dist };
      }
    }
  }

  if (bestChoice) {
    let oct = baseOctave;
    const candMidi = (oct + 1) * 12 + NATURAL_PC[bestChoice.letter] + bestChoice.alter;
    if (candMidi - safeMidi > 6) oct -= 1;
    else if (safeMidi - candMidi > 6) oct += 1;
    return { letter: bestChoice.letter, alter: bestChoice.alter, octave: oct };
  }

  return { letter: 'C', alter: 0, octave: baseOctave };
}

type ChordIntervalPattern = ReadonlyArray<readonly [diatonicSteps: number, semitones: number]>;

const STRICT_CHORD_PATTERNS: Record<string, ChordIntervalPattern> = {
  M: [[0, 0], [2, 4], [4, 7]],
  Maj: [[0, 0], [2, 4], [4, 7]],
  m: [[0, 0], [2, 3], [4, 7]],
  min: [[0, 0], [2, 3], [4, 7]],
  dim: [[0, 0], [2, 3], [4, 6]],
  aug: [[0, 0], [2, 4], [4, 8]],
  '+': [[0, 0], [2, 4], [4, 8]],
  sus2: [[0, 0], [1, 2], [4, 7]],
  sus4: [[0, 0], [3, 5], [4, 7]],
  '6': [[0, 0], [2, 4], [4, 7], [5, 9]],
  m6: [[0, 0], [2, 3], [4, 7], [5, 9]],
  '6/9': [[0, 0], [2, 4], [4, 7], [5, 9], [8, 14]],
  'm6/9': [[0, 0], [2, 3], [4, 7], [5, 9], [8, 14]],
  dom7: [[0, 0], [2, 4], [4, 7], [6, 10]],
  '7': [[0, 0], [2, 4], [4, 7], [6, 10]],
  M7: [[0, 0], [2, 4], [4, 7], [6, 11]],
  Maj7: [[0, 0], [2, 4], [4, 7], [6, 11]],
  maj7: [[0, 0], [2, 4], [4, 7], [6, 11]],
  m7: [[0, 0], [2, 3], [4, 7], [6, 10]],
  m7b5: [[0, 0], [2, 3], [4, 6], [6, 10]],
  'ø7': [[0, 0], [2, 3], [4, 6], [6, 10]],
  dim7: [[0, 0], [2, 3], [4, 6], [6, 9]],
  '°7': [[0, 0], [2, 3], [4, 6], [6, 9]],
  mMaj7: [[0, 0], [2, 3], [4, 7], [6, 11]],
  'm(maj7)': [[0, 0], [2, 3], [4, 7], [6, 11]],
  'Maj7#5': [[0, 0], [2, 4], [4, 8], [6, 11]],
  'maj7s5': [[0, 0], [2, 4], [4, 8], [6, 11]],
  '7#5': [[0, 0], [2, 4], [4, 8], [6, 10]],
  '7s5': [[0, 0], [2, 4], [4, 8], [6, 10]],
  '7b5': [[0, 0], [2, 4], [4, 6], [6, 10]],
  '7sus4': [[0, 0], [3, 5], [4, 7], [6, 10]],
  add9: [[0, 0], [2, 4], [4, 7], [8, 14]],
  'm(add9)': [[0, 0], [2, 3], [4, 7], [8, 14]],
  '9': [[0, 0], [2, 4], [4, 7], [6, 10], [8, 14]],
  dom9: [[0, 0], [2, 4], [4, 7], [6, 10], [8, 14]],
  Maj9: [[0, 0], [2, 4], [4, 7], [6, 11], [8, 14]],
  maj9: [[0, 0], [2, 4], [4, 7], [6, 11], [8, 14]],
  m9: [[0, 0], [2, 3], [4, 7], [6, 10], [8, 14]],
  '11': [[0, 0], [2, 4], [4, 7], [6, 10], [8, 14], [10, 17]],
  m11: [[0, 0], [2, 3], [4, 7], [6, 10], [8, 14], [10, 17]],
  '13': [[0, 0], [2, 4], [4, 7], [6, 10], [8, 14], [12, 21]],
  dom13: [[0, 0], [2, 4], [4, 7], [6, 10], [8, 14], [12, 21]],
  Maj13: [[0, 0], [2, 4], [4, 7], [6, 11], [8, 14], [12, 21]],
  maj13: [[0, 0], [2, 4], [4, 7], [6, 11], [8, 14], [12, 21]],
  m13: [[0, 0], [2, 3], [4, 7], [6, 10], [8, 14], [12, 21]],
  '7b9': [[0, 0], [2, 4], [4, 7], [6, 10], [8, 13]],
  '7#9': [[0, 0], [2, 4], [4, 7], [6, 10], [8, 15]],
  '7s9': [[0, 0], [2, 4], [4, 7], [6, 10], [8, 15]],
  '7#11': [[0, 0], [2, 4], [4, 7], [6, 10], [10, 18]],
  '7s11': [[0, 0], [2, 4], [4, 7], [6, 10], [10, 18]],
  '7b13': [[0, 0], [2, 4], [4, 7], [6, 10], [12, 20]],
  '7alt': [[0, 0], [2, 4], [6, 10], [8, 13], [8, 15], [12, 20]]
};

/**
 * Spells any chord using strict tertian/extended letter-step rules.
 * E.g. D7#9 -> [D4, F#4, A4, C5, E#5]; Gb -> [Gb4, Bb4, Db5]; Cdim7 -> [C4, Eb4, Gb4, Bbb4].
 */
export function spellChordStrict(
  rootStr: string,
  quality: string,
  baseOctave = 4
): SpelledPitch[] {
  const root = parseSpelledPitch(`${rootStr}${baseOctave}`);
  const normQual = (quality || 'M')
    .trim()
    .replace(/♭/g, 'b')
    .replace(/♯/g, '#');
  const pattern = STRICT_CHORD_PATTERNS[normQual] || STRICT_CHORD_PATTERNS.M;
  return pattern.map(([steps, semis]) => transposeSpelledPitch(root, steps, semis));
}

const PARTIAL_META: ReadonlyArray<{
  ratioLabel: string;
  intervalLabel: string;
  stepsFromFundamental: number;
}> = [
  { ratioLabel: '1:1', intervalLabel: 'Fundamental (P1)', stepsFromFundamental: 0 },
  { ratioLabel: '2:1', intervalLabel: 'Octave (P8)', stepsFromFundamental: 7 },
  { ratioLabel: '3:1', intervalLabel: 'Twelfth (P12 / 5th)', stepsFromFundamental: 11 },
  { ratioLabel: '4:1', intervalLabel: 'Double Octave (P15)', stepsFromFundamental: 14 },
  { ratioLabel: '5:1', intervalLabel: 'Pure Major 3rd + 2 Oct', stepsFromFundamental: 16 },
  { ratioLabel: '6:1', intervalLabel: '5th + 2 Oct', stepsFromFundamental: 18 },
  { ratioLabel: '7:1', intervalLabel: 'Harmonic Septimal ♭7', stepsFromFundamental: 20 },
  { ratioLabel: '8:1', intervalLabel: 'Triple Octave (P22)', stepsFromFundamental: 21 },
  { ratioLabel: '9:1', intervalLabel: 'Pythagorean Major 9th', stepsFromFundamental: 22 },
  { ratioLabel: '10:1', intervalLabel: 'Major 3rd + 3 Oct', stepsFromFundamental: 23 },
  { ratioLabel: '11:1', intervalLabel: 'Acoustic ♯11 (Quarter-flat)', stepsFromFundamental: 24 },
  { ratioLabel: '12:1', intervalLabel: '5th + 3 Oct', stepsFromFundamental: 25 },
  { ratioLabel: '13:1', intervalLabel: 'Harmonic Neutral 13th', stepsFromFundamental: 26 },
  { ratioLabel: '14:1', intervalLabel: 'Harmonic ♭7 + 3 Oct', stepsFromFundamental: 27 },
  { ratioLabel: '15:1', intervalLabel: 'Pure Major 7th + 3 Oct', stepsFromFundamental: 27 },
  { ratioLabel: '16:1', intervalLabel: 'Quadruple Octave (P29)', stepsFromFundamental: 28 }
];

/**
 * Generates acoustic harmonic series partials (1..count, up to 16) from a fundamental MIDI pitch.
 * Used in Tier 1 Acoustics & Sweetened Pedal Steel Tuning lessons.
 */
export function getHarmonicSeriesPartials(
  fundamentalMidi: number,
  count = 16,
  a4Hz = 440
): HarmonicPartial[] {
  const safeCount = Math.max(1, Math.min(16, Math.round(count)));
  const f1 = a4Hz * Math.pow(2, (fundamentalMidi - 69) / 12);
  const fundKs = getKeySignature('C', 'major');
  const baseSpelled = spellMidiInKey(fundamentalMidi, fundKs);
  const partials: HarmonicPartial[] = [];

  for (let n = 1; n <= safeCount; n++) {
    const freq = f1 * n;
    const exactMidiFloat = 69 + 12 * Math.log2(freq / a4Hz);
    const nearestMidi = Math.round(exactMidiFloat);
    const centsDeviation = Math.round((exactMidiFloat - nearestMidi) * 1000) / 10;
    const meta = PARTIAL_META[n - 1];
    const semiDiff = nearestMidi - fundamentalMidi;
    const spelledPitch = transposeSpelledPitch(
      baseSpelled,
      meta.stepsFromFundamental,
      semiDiff
    );

    partials.push({
      partialNumber: n,
      ratioLabel: meta.ratioLabel,
      frequencyHz: Math.round(freq * 100) / 100,
      nearestMidi,
      centsDeviation,
      intervalLabel: meta.intervalLabel,
      spelledPitch
    });
  }

  return partials;
}
