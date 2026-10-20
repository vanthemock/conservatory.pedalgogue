import { NoteDuration, TabBeat, TabStep } from '../types/pedalSteel';
import {
  Note,
  PedalSteelGuitar,
  CHROMATIC_SHARP,
  CHROMATIC_FLAT,
  getMechanismCombinations
} from './musicTheory';

export function convertTabStepsToEngravedBeats(
  steps: TabStep[],
  numStrings: number = 10,
  defaultDuration: NoteDuration = 'q'
): {
  beats: TabBeat[];
  beatToStepIdx: number[];
  stepToBeatIdx: Record<number, number>;
} {
  const beats: TabBeat[] = [];
  const beatToStepIdx: number[] = [];
  const stepToBeatIdx: Record<number, number> = {};

  steps.forEach((st, sIdx) => {
    if (st.type === 'bar') {
      if (beats.length > 0) {
        beats[beats.length - 1].barlineAfter = 'single';
      }
      return;
    }

    const stringsArr: (number | string | null)[] = Array(numStrings).fill(null);
    const tiesArr: boolean[] = Array(numStrings).fill(false);
    const morphsArr: (string | null)[] = Array(numStrings).fill(null);
    let fretHint: number | null = null;

    if (st.type === 'note' && st.notes) {
      Object.entries(st.notes).forEach(([k, nInfo]) => {
        const strIdx = parseInt(k, 10);
        if (strIdx >= 0 && strIdx < numStrings && nInfo && nInfo.fret !== undefined) {
          const cleanMechs = (nInfo.mechs || []).map((m: string) => m.replace(/_Full$/, ''));
          const mechStr = cleanMechs.join('+');
          stringsArr[strIdx] = `${nInfo.fret}${mechStr}`;
          tiesArr[strIdx] = Boolean(nInfo.tie);
          if (fretHint === null) fretHint = nInfo.fret;
        }
      });
    }

    const bIdx = beats.length;
    stepToBeatIdx[sIdx] = bIdx;
    beatToStepIdx.push(sIdx);

    beats.push({
      id: sIdx + 1,
      chordLabel: st.chordLabel || '',
      fretHint,
      strings: stringsArr,
      ties: tiesArr,
      morphs: morphsArr,
      duration: ((st.duration as NoteDuration) || defaultDuration || 'q'),
      dotted: Boolean(st.dotted),
      tuplet: st.triplet ? 3 : null,
      isRest: st.type === 'rest' || Boolean(st.isRest) || st.chordLabel === 'REST',
      barlineAfter: 'none'
    });
  });

  if (beats.length === 0) {
    beats.push({
      id: 1,
      chordLabel: '',
      fretHint: null,
      strings: Array(numStrings).fill(null),
      ties: Array(numStrings).fill(false),
      morphs: Array(numStrings).fill(null),
      duration: defaultDuration || 'q',
      isRest: false
    });
    beatToStepIdx.push(0);
    stepToBeatIdx[0] = 0;
  }

  return { beats, beatToStepIdx, stepToBeatIdx };
}

export type StaffClefMode = 'treble' | 'bass' | 'grand';

export type StaffAccidentalInputMode = 'key' | -1 | 0 | 1;

export interface EngravedStaffNote {
  stringIdx: number;
  fret: number;
  mechs: string[];
  mechSuffix: string;
  rawToken: string;
  midi: number;
  openNoteMidi: number;
  pitchName: string; // e.g. 'F#4'
  letter: string;    // 'C'..'B'
  accidental: '#' | 'b' | '' | 'n';
  displayAccidental: '#' | 'b' | '' | 'n'; // VexFlow measure-contextual accidental to render
  octave: number;
  diatonicStep: number; // C0 = 0, D0 = 1 ... C4 (Middle C) = 28, E4 (Treble bottom line) = 30, G2 (Bass bottom line) = 18
  clef: 'treble' | 'bass';
  staffLineOffset: number; // 0 = bottom line of its clef (E4=30 for treble, G2=18 for bass), +1 = first space, +2 = second line...
  ledgerLines: number[];   // staffLineOffsets that require ledger lines (e.g. -2 for C4 in treble, +10 for A5 in treble)
  accidentalXOffset: number;
  noteheadXOffset: number; // VexFlow second-interval notehead displacement
}

export interface EngravedBeatLayout {
  beatIdx: number;
  beat: TabBeat;
  measureIdx: number;
  beatStartQuarter: number;
  durationQuarters: number;
  notes: EngravedStaffNote[];
  trebleNotes: EngravedStaffNote[];
  bassNotes: EngravedStaffNote[];
  stemDirection: 'up' | 'down';
  beamCount: number; // 0 for w/h/q, 1 for 8, 2 for 16, 3 for 32
  beamGroupId: number | null;
  beamRole: 'single' | 'start' | 'continue' | 'end';
  secondaryBeamLeft: number;  // number of secondary beams connecting to previous beat
  secondaryBeamRight: number; // number of secondary beams connecting to next beat
  partialBeamStubDirection: 'left' | 'right' | null;
  beamGroupIndices?: number[];
}

export interface PedalSteelTabCandidate {
  stringIdx: number;
  fret: number;
  mechs: string[];
  mechSuffix: string;
  cellToken: string;
  midi: number;
  openNoteMidi: number;
  pitchName: string;
  score: number;
}

const LETTER_TO_STEP_IN_OCTAVE: Record<string, number> = {
  C: 0,
  D: 1,
  E: 2,
  F: 3,
  G: 4,
  A: 5,
  B: 6
};

const STEP_IN_OCTAVE_TO_LETTER = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const DIATONIC_SEMITONES = [0, 2, 4, 5, 7, 9, 11];

export interface KeySignatureOption {
  value: string;
  label: string;
  shortLabel: string;
  accidentalsLabel: string;
}

export const KEY_SIGNATURE_OPTIONS: KeySignatureOption[] = [
  { value: 'C', label: 'C Maj / A min (0)', shortLabel: 'C (0)', accidentalsLabel: '0#/b' },
  { value: 'G', label: 'G Maj / E min (1#: F#)', shortLabel: 'G (1#)', accidentalsLabel: '1#' },
  { value: 'D', label: 'D Maj / B min (2#: F#, C#)', shortLabel: 'D (2#)', accidentalsLabel: '2#' },
  { value: 'A', label: 'A Maj / F# min (3#: F#, C#, G#)', shortLabel: 'A (3#)', accidentalsLabel: '3#' },
  { value: 'E', label: 'E Maj / C# min (4#: F#..D#)', shortLabel: 'E (4#)', accidentalsLabel: '4#' },
  { value: 'B', label: 'B Maj / G# min (5#: F#..A#)', shortLabel: 'B (5#)', accidentalsLabel: '5#' },
  { value: 'F#', label: 'F# Maj / D# min (6#)', shortLabel: 'F# (6#)', accidentalsLabel: '6#' },
  { value: 'C#', label: 'C# Maj / A# min (7#)', shortLabel: 'C# (7#)', accidentalsLabel: '7#' },
  { value: 'F', label: 'F Maj / D min (1b: Bb)', shortLabel: 'F (1b)', accidentalsLabel: '1b' },
  { value: 'Bb', label: 'Bb Maj / G min (2b: Bb, Eb)', shortLabel: 'Bb (2b)', accidentalsLabel: '2b' },
  { value: 'Eb', label: 'Eb Maj / C min (3b: Bb, Eb, Ab)', shortLabel: 'Eb (3b)', accidentalsLabel: '3b' },
  { value: 'Ab', label: 'Ab Maj / F min (4b: Bb..Db)', shortLabel: 'Ab (4b)', accidentalsLabel: '4b' },
  { value: 'Db', label: 'Db Maj / Bb min (5b: Bb..Gb)', shortLabel: 'Db (5b)', accidentalsLabel: '5b' },
  { value: 'Gb', label: 'Gb Maj / Eb min (6b)', shortLabel: 'Gb (6b)', accidentalsLabel: '6b' }
];

export function normalizeKeySignatureRoot(rawKey: string = 'C'): string {
  const trimmed = (rawKey || 'C').trim();
  const enharmonicMap: Record<string, string> = {
    'A#': 'Bb',
    'D#': 'Eb',
    'G#': 'Ab'
  };
  return enharmonicMap[trimmed] || trimmed || 'C';
}

/**
 * VexFlow-adapted Key Signature specifications:
 * Maps key root to sharp/flat count, altered letters, and staffLineOffsets for Treble & Bass clefs.
 */
export interface KeySignatureSpec {
  root: string;
  type: '#' | 'b' | '';
  count: number;
  alteredLetters: Record<string, '#' | 'b'>;
  trebleOffsets: number[];
  bassOffsets: number[];
  preferFlats: boolean;
}

const SHARP_ORDER_LETTERS = ['F', 'C', 'G', 'D', 'A', 'E', 'B'];
const FLAT_ORDER_LETTERS = ['B', 'E', 'A', 'D', 'G', 'C', 'F'];
// Standard VexFlow staff line offsets (0 = bottom line E4 in Treble, G2 in Bass):
// Treble sharps: F5(8), C5(5), G5(9), D5(6), A4(3), E5(7), B4(4)
const TREBLE_SHARP_OFFSETS = [8, 5, 9, 6, 3, 7, 4];
// Bass sharps: F3(6), C3(3), G3(7), D3(4), A2(1), E3(5), B2(2)
const BASS_SHARP_OFFSETS = [6, 3, 7, 4, 1, 5, 2];
// Treble flats: B4(4), E5(7), A4(3), D5(6), G4(2), C5(5), F4(1)
const TREBLE_FLAT_OFFSETS = [4, 7, 3, 6, 2, 5, 1];
// Bass flats: B2(2), E3(5), A2(1), D3(4), G2(0), C3(3), F2(-1)
const BASS_FLAT_OFFSETS = [2, 5, 1, 4, 0, 3, -1];

export function getKeySignatureSpec(keyRoot: string = 'C'): KeySignatureSpec {
  const clean = (keyRoot || 'C').trim();
  const sharpCounts: Record<string, number> = {
    C: 0,
    G: 1,
    D: 2,
    A: 3,
    E: 4,
    B: 5,
    'F#': 6,
    'C#': 7
  };
  const flatCounts: Record<string, number> = {
    F: 1,
    Bb: 2,
    'A#': 2,
    Eb: 3,
    'D#': 3,
    Ab: 4,
    'G#': 4,
    Db: 5,
    Gb: 6
  };

  if (sharpCounts[clean] !== undefined) {
    const count = sharpCounts[clean];
    const alteredLetters: Record<string, '#' | 'b'> = {};
    for (let i = 0; i < count; i++) {
      alteredLetters[SHARP_ORDER_LETTERS[i]] = '#';
    }
    return {
      root: clean,
      type: count > 0 ? '#' : '',
      count,
      alteredLetters,
      trebleOffsets: TREBLE_SHARP_OFFSETS.slice(0, count),
      bassOffsets: BASS_SHARP_OFFSETS.slice(0, count),
      preferFlats: false
    };
  }

  if (flatCounts[clean] !== undefined) {
    const count = flatCounts[clean];
    const alteredLetters: Record<string, '#' | 'b'> = {};
    for (let i = 0; i < count; i++) {
      alteredLetters[FLAT_ORDER_LETTERS[i]] = 'b';
    }
    return {
      root: clean,
      type: 'b',
      count,
      alteredLetters,
      trebleOffsets: TREBLE_FLAT_OFFSETS.slice(0, count),
      bassOffsets: BASS_FLAT_OFFSETS.slice(0, count),
      preferFlats: true
    };
  }

  return {
    root: 'C',
    type: '',
    count: 0,
    alteredLetters: {},
    trebleOffsets: [],
    bassOffsets: [],
    preferFlats: false
  };
}

/**
 * Duration in quarter-note beats, accounting for dots and tuplets.
 */
export function getBeatDurationInQuarters(beat: TabBeat): number {
  const dur = beat.duration || 'q';
  const baseMap: Record<NoteDuration, number> = {
    w: 4,
    h: 2,
    q: 1,
    '8': 0.5,
    '16': 0.25,
    '32': 0.125
  };
  let q = baseMap[dur] ?? 1;
  if (beat.dotted) q *= 1.5;
  if (beat.tuplet === 3) q *= 2 / 3;
  return q;
}

export function getBeamCountForDuration(dur?: NoteDuration): number {
  if (dur === '8') return 1;
  if (dur === '16') return 2;
  if (dur === '32') return 3;
  return 0;
}

/**
 * Parses a pedal steel tab cell token like "8", "8A", "8A+B", "10LKL", "3~", etc.
 */
export function parseTabCellToken(
  token: string | number | null | undefined,
  defaultFretHint: number | null = 0
): { fret: number; mechSuffix: string; rawToken: string } | null {
  if (token === null || token === undefined || token === '') return null;
  const raw = String(token).trim();
  if (!raw) return null;

  // Strip leading/trailing articulation markers like '/', '(', ')'
  const stripped = raw.replace(/^[/\\()]+|[/\\()]+$/g, '').replace(/[↗↘]/g, '');
  const match = stripped.match(/^(\d+)(.*)$/);
  if (match) {
    const fret = parseInt(match[1], 10);
    const mechSuffix = match[2].trim();
    return { fret, mechSuffix, rawToken: raw };
  }

  // If token is only a mechanism suffix (e.g. "A" when fretHint is set)
  if (defaultFretHint !== null && /^[A-Za-z0-9+_]+$/.test(stripped)) {
    return { fret: defaultFretHint, mechSuffix: stripped, rawToken: raw };
  }
  return null;
}

/**
 * Extracts known mechanism names from a mechSuffix string (e.g. "A+B" -> ["A", "B"]).
 */
export function parseMechListFromSuffix(
  psg: PedalSteelGuitar,
  mechSuffix: string
): string[] {
  if (!mechSuffix) return [];
  const cleaned = mechSuffix.replace(/[~^/\\()↗↘]/g, '').trim();
  if (!cleaned) return [];

  const knownMechs = [...psg.allMechanisms].sort((a, b) => b.length - a.length);
  const matchedMechs: string[] = [];
  let rem = cleaned;

  while (rem.length > 0) {
    rem = rem.replace(/^[+\s,]+/, '');
    if (!rem) break;
    const found =
      knownMechs.find(m => rem.startsWith(m)) ||
      knownMechs.find(m => m.endsWith('_Full') && rem.startsWith(m.replace(/_Full$/, '')));
    if (found) {
      matchedMechs.push(found);
      const tokenLen = rem.startsWith(found)
        ? found.length
        : found.replace(/_Full$/, '').length;
      rem = rem.slice(tokenLen);
    } else {
      rem = rem.slice(1);
    }
  }
  return matchedMechs;
}

/**
 * Computes the semitone delta contributed by a mechanism suffix string (e.g. "A", "A+B", "LKL", "P1+LKR")
 * on a given string index of the PedalSteelGuitar.
 */
export function computeMechSuffixDelta(
  psg: PedalSteelGuitar,
  stringIdx: number,
  mechSuffix: string
): number {
  const matchedMechs = parseMechListFromSuffix(psg, mechSuffix);
  if (matchedMechs.length === 0) return 0;

  let maxRaise = 0;
  let maxLower = 0;
  for (const m of matchedMechs) {
    const delta = psg.pedals[m]?.[stringIdx] || 0;
    if (delta > maxRaise) maxRaise = delta;
    if (delta < maxLower) maxLower = delta;
  }
  return maxRaise + maxLower;
}

/**
 * Computes the exact sounding MIDI pitch for a (stringIdx, fret, mechs) entry on the active PedalSteelGuitar.
 * Note: Note.num in musicTheory.ts IS standard MIDI (C4 = 60, E4 = 64, A4 = 69).
 */
export function getTabNoteSoundingMidi(
  psg: PedalSteelGuitar,
  stringIdx: number,
  fret: number,
  mechs?: string[]
): number {
  const openStr = psg.notes[stringIdx];
  if (!openStr) return 60;
  const openMidi = new Note(openStr).num;
  const suffix = (mechs || []).join('+');
  const delta = computeMechSuffixDelta(psg, stringIdx, suffix);
  return openMidi + (Number.isFinite(fret) ? fret : 0) + delta;
}

/**
 * Converts a MIDI pitch number (e.g. 60 = C4) into VexFlow-aligned diatonic staff coordinates,
 * respecting the active Key Signature's sharp/flat spelling when provided.
 */
export function midiToStaffCoordinates(
  midi: number,
  clefMode: StaffClefMode = 'treble',
  preferFlats = false,
  keySignatureRoot?: string
): {
  pitchName: string;
  letter: string;
  accidental: '#' | 'b' | '';
  octave: number;
  diatonicStep: number;
  clef: 'treble' | 'bass';
  staffLineOffset: number;
  ledgerLines: number[];
} {
  const safeMidi = Math.max(24, Math.min(108, Math.round(midi)));
  const pc = ((safeMidi % 12) + 12) % 12;
  const octave = Math.floor(safeMidi / 12) - 1;

  const keySpec = keySignatureRoot ? getKeySignatureSpec(keySignatureRoot) : null;
  const effectivePreferFlats =
    keySpec && keySpec.count > 0 ? keySpec.preferFlats : preferFlats;

  const sharpSpellings: { letter: string; acc: '#' | 'b' | '' }[] = [
    { letter: 'C', acc: '' },
    { letter: 'C', acc: '#' },
    { letter: 'D', acc: '' },
    { letter: 'D', acc: '#' },
    { letter: 'E', acc: '' },
    { letter: 'F', acc: '' },
    { letter: 'F', acc: '#' },
    { letter: 'G', acc: '' },
    { letter: 'G', acc: '#' },
    { letter: 'A', acc: '' },
    { letter: 'A', acc: '#' },
    { letter: 'B', acc: '' }
  ];

  const flatSpellings: { letter: string; acc: '#' | 'b' | '' }[] = [
    { letter: 'C', acc: '' },
    { letter: 'D', acc: 'b' },
    { letter: 'D', acc: '' },
    { letter: 'E', acc: 'b' },
    { letter: 'E', acc: '' },
    { letter: 'F', acc: '' },
    { letter: 'G', acc: 'b' },
    { letter: 'G', acc: '' },
    { letter: 'A', acc: 'b' },
    { letter: 'A', acc: '' },
    { letter: 'B', acc: 'b' },
    { letter: 'B', acc: '' }
  ];

  const spelling = effectivePreferFlats ? flatSpellings[pc] : sharpSpellings[pc];
  const stepInOctave = LETTER_TO_STEP_IN_OCTAVE[spelling.letter] ?? 0;
  const diatonicStep = octave * 7 + stepInOctave; // C4 = 4*7 + 0 = 28

  let assignedClef: 'treble' | 'bass' = 'treble';
  if (clefMode === 'bass') {
    assignedClef = 'bass';
  } else if (clefMode === 'grand') {
    // Split around Middle C (MIDI 60 / diatonicStep 28): notes below C4 (MIDI 60) go to bass clef
    assignedClef = safeMidi < 60 ? 'bass' : 'treble';
  }

  // Bottom line of Treble Clef is E4 (octave 4, E=2 -> step 30)
  // Bottom line of Bass Clef is G2 (octave 2, G=4 -> step 18)
  const bottomLineStep = assignedClef === 'treble' ? 30 : 18;
  const staffLineOffset = diatonicStep - bottomLineStep;

  // Ledger lines: staff lines are at offsets 0, 2, 4, 6, 8.
  // Any note at <= -2 or >= 10 needs ledger lines at even offsets.
  const ledgerLines: number[] = [];
  if (staffLineOffset <= -2) {
    for (let l = -2; l >= staffLineOffset; l -= 2) {
      ledgerLines.push(l);
    }
  } else if (staffLineOffset >= 10) {
    for (let l = 10; l <= staffLineOffset; l += 2) {
      ledgerLines.push(l);
    }
  }

  return {
    pitchName: `${spelling.letter}${spelling.acc}${octave}`,
    letter: spelling.letter,
    accidental: spelling.acc,
    octave,
    diatonicStep,
    clef: assignedClef,
    staffLineOffset,
    ledgerLines
  };
}

/**
 * Converts a diatonic staff line offset (clicked on Treble or Bass staff) + accidental mode into a MIDI pitch.
 * When `accidentalInput === 'key'`, automatically applies the active Key Signature's sharp/flat for that staff line/space.
 * When `accidentalInput === 0`, forces Natural (♮) even if the letter is altered in the key signature.
 * When `accidentalInput === 1` or `-1`, forces Sharp (♯) or Flat (♭).
 */
export function staffLineOffsetToMidi(
  clef: 'treble' | 'bass',
  staffLineOffset: number,
  accidentalInput: StaffAccidentalInputMode = 0,
  keySignatureRoot: string = 'C'
): { midi: number; pitchName: string; letter: string; octave: number; appliedAccidental: '#' | 'b' | '' } {
  const bottomLineStep = clef === 'treble' ? 30 : 18;
  const diatonicStep = bottomLineStep + Math.round(staffLineOffset);
  const octave = Math.floor(diatonicStep / 7);
  const stepInOctave = ((diatonicStep % 7) + 7) % 7;
  const letter = STEP_IN_OCTAVE_TO_LETTER[stepInOctave] || 'C';
  const baseSemitone = DIATONIC_SEMITONES[stepInOctave] ?? 0;

  const keySpec = getKeySignatureSpec(keySignatureRoot);
  let accidentalSemitones = 0;
  let appliedAccidental: '#' | 'b' | '' = '';

  if (accidentalInput === 'key') {
    const keyAlt = keySpec.alteredLetters[letter];
    if (keyAlt === '#') {
      accidentalSemitones = 1;
      appliedAccidental = '#';
    } else if (keyAlt === 'b') {
      accidentalSemitones = -1;
      appliedAccidental = 'b';
    }
  } else if (accidentalInput === 1) {
    accidentalSemitones = 1;
    appliedAccidental = '#';
  } else if (accidentalInput === -1) {
    accidentalSemitones = -1;
    appliedAccidental = 'b';
  } else {
    accidentalSemitones = 0;
    appliedAccidental = '';
  }

  const midi = (octave + 1) * 12 + baseSemitone + accidentalSemitones;
  const pc = ((midi % 12) + 12) % 12;
  const pitchOct = Math.floor(midi / 12) - 1;
  const palette = appliedAccidental === 'b' || keySpec.preferFlats ? CHROMATIC_FLAT : CHROMATIC_SHARP;
  const pitchName = `${palette[pc]}${pitchOct}`;
  return { midi, pitchName, letter, octave, appliedAccidental };
}

/**
 * VexFlow StaveNote Stem Direction Rule:
 * The note farthest from the middle line (staffLineOffset === 4) determines stem direction.
 * Notes on or above the middle line default to 'down'.
 */
export function calculateVexFlowStemDirection(notes: EngravedStaffNote[]): 'up' | 'down' {
  if (notes.length === 0) return 'up';
  const minOffset = Math.min(...notes.map(n => n.staffLineOffset));
  const maxOffset = Math.max(...notes.map(n => n.staffLineOffset));
  const distAboveMiddle = maxOffset - 4;
  const distBelowMiddle = 4 - minOffset;
  if (distAboveMiddle >= distBelowMiddle) {
    return 'down';
  }
  return 'up';
}

/**
 * Helper to apply VexFlow Accidental.format column-packing on a beat's sorted notes
 * after `displayAccidental` has been resolved.
 */
function formatAccidentalColumnsForBeat(notes: EngravedStaffNote[]): void {
  const placedAccCols: { step: number; clef: string; col: number }[] = [];
  for (let i = notes.length - 1; i >= 0; i--) {
    const n = notes[i];
    if (n.displayAccidental) {
      let col = 0;
      while (
        placedAccCols.some(
          p =>
            p.clef === n.clef &&
            p.col === col &&
            Math.abs(p.step - n.diatonicStep) < 3
        )
      ) {
        col++;
      }
      placedAccCols.push({ step: n.diatonicStep, clef: n.clef, col });
      const leftShiftForDisplacedHead = n.noteheadXOffset < 0 ? n.noteheadXOffset : 0;
      n.accidentalXOffset = -12 + leftShiftForDisplacedHead - col * 8.0;
    } else {
      n.accidentalXOffset = 0;
    }
  }
}

/**
 * Extracts all sounding notes for a single TabBeat given the active PedalSteelGuitar.
 * Uses VexFlow StaveNote head displacement and Accidental column packing.
 */
export function extractSoundingNotesFromTabBeat(
  beat: TabBeat,
  psg: PedalSteelGuitar,
  clefMode: StaffClefMode = 'treble',
  preferFlats = false,
  keySignatureRoot?: string
): EngravedStaffNote[] {
  if (beat.isRest) return [];
  const rawNotes: EngravedStaffNote[] = [];

  for (let sIdx = 0; sIdx < psg.notes.length; sIdx++) {
    const cellVal = beat.strings[sIdx];
    const parsed = parseTabCellToken(cellVal, beat.fretHint);
    if (!parsed) continue;

    const openStr = psg.notes[sIdx];
    if (!openStr) continue;
    const openBaseNote = new Note(openStr);

    const mechs = parseMechListFromSuffix(psg, parsed.mechSuffix);
    const mechDelta = computeMechSuffixDelta(psg, sIdx, parsed.mechSuffix);
    const openNoteMidi = openBaseNote.num + parsed.fret;
    const midi = openNoteMidi + mechDelta;

    const coords = midiToStaffCoordinates(midi, clefMode, preferFlats, keySignatureRoot);
    rawNotes.push({
      stringIdx: sIdx,
      fret: parsed.fret,
      mechs: mechs.map(m => m.replace(/_Full$/, '')),
      mechSuffix: parsed.mechSuffix,
      rawToken: parsed.rawToken,
      midi,
      openNoteMidi,
      pitchName: coords.pitchName,
      letter: coords.letter,
      accidental: coords.accidental,
      displayAccidental: coords.accidental,
      octave: coords.octave,
      diatonicStep: coords.diatonicStep,
      clef: coords.clef,
      staffLineOffset: coords.staffLineOffset,
      ledgerLines: coords.ledgerLines,
      accidentalXOffset: 0,
      noteheadXOffset: 0
    });
  }

  // Sort low-to-high by diatonicStep, then midi, then stringIdx
  rawNotes.sort(
    (a, b) =>
      a.diatonicStep - b.diatonicStep ||
      a.midi - b.midi ||
      b.stringIdx - a.stringIdx
  );

  const stemDir = calculateVexFlowStemDirection(rawNotes);

  // VexFlow StaveNote.formatNoteHeads: displace colliding seconds (adjacent or unison diatonicStep in same clef)
  for (let i = 1; i < rawNotes.length; i++) {
    const prev = rawNotes[i - 1];
    const curr = rawNotes[i];
    if (
      prev.clef === curr.clef &&
      Math.abs(curr.diatonicStep - prev.diatonicStep) <= 1 &&
      prev.noteheadXOffset === 0
    ) {
      if (stemDir === 'up') {
        curr.noteheadXOffset = 8.2; // Displace upper notehead of a 2nd to the right of the stem
      } else {
        prev.noteheadXOffset = -8.2; // Displace lower notehead of a 2nd to the left of the stem
      }
    }
  }

  formatAccidentalColumnsForBeat(rawNotes);
  return rawNotes;
}

/**
 * Returns all valid playable (stringIdx, fret, mechs) candidates on the active PedalSteelGuitar
 * that produce `targetMidi`, sorted from highest ergonomic score to lowest.
 */
export function findAllPedalSteelTabCandidatesForPitch(
  targetMidi: number,
  psg: PedalSteelGuitar,
  preferredFret: number | null = null,
  occupiedStrings: Set<number> = new Set()
): PedalSteelTabCandidate[] {
  const candidates: PedalSteelTabCandidate[] = [];
  const singleMechs = psg.allMechanisms.filter(m => !m.endsWith('_Half'));
  const hasLatchedMechs = Object.values(psg.actuated || {}).some(Boolean);

  // Detect whether this is a 10-string E9 neck (re-entrant chromatic top strings S1=F#4, S2=D#4)
  const isE9Style =
    psg.notes.length >= 10 &&
    new Note(psg.notes[0]).num < new Note(psg.notes[2]).num;
  const e9PrimaryStrings = new Set([2, 3, 4, 5, 7, 9]);

  for (let sIdx = 0; sIdx < psg.notes.length; sIdx++) {
    const openStr = psg.notes[sIdx];
    if (!openStr) continue;
    const openNum = new Note(openStr).num;
    const isOccupied = occupiedStrings.has(sIdx);
    const occupiedPenalty = isOccupied ? 160 : 0;
    const primaryStringBonus = isE9Style
      ? e9PrimaryStrings.has(sIdx)
        ? 5
        : 0
      : 3;

    // 1. Open (no pedal/lever pull) on this string
    const openFret = targetMidi - openNum;
    if (openFret >= 0 && openFret <= 24) {
      let fretScore = 0;
      if (preferredFret !== null && preferredFret >= 0) {
        if (openFret === preferredFret) {
          fretScore += 45;
        } else {
          fretScore -= Math.abs(openFret - preferredFret) * 3.2;
        }
      } else {
        fretScore -= openFret <= 12 ? openFret * 0.85 : 10 + (openFret - 12) * 2.4;
      }

      const pitchObj = new Note(targetMidi);
      candidates.push({
        stringIdx: sIdx,
        fret: openFret,
        mechs: [],
        mechSuffix: '',
        cellToken: `${openFret}`,
        midi: targetMidi,
        openNoteMidi: openNum + openFret,
        pitchName: pitchObj.getNameWithOctave(),
        score: 100 + primaryStringBonus + fretScore - occupiedPenalty
      });
    }

    // 2. With a single pedal or knee lever engaged
    for (const mech of singleMechs) {
      const delta = psg.pedals[mech]?.[sIdx] || 0;
      if (delta === 0) continue;
      const pulledFret = targetMidi - (openNum + delta);
      if (pulledFret >= 0 && pulledFret <= 24) {
        const cleanMechName = mech.replace(/_Full$/, '');
        const isLatchedByUser = Boolean(
          psg.actuated?.[mech] || psg.actuated?.[cleanMechName]
        );
        const matchesPreferredFret =
          preferredFret !== null && preferredFret >= 0 && pulledFret === preferredFret;

        let mechScore = 0;
        if (isLatchedByUser) {
          mechScore += 32;
        } else if (matchesPreferredFret) {
          mechScore += 38;
        } else if (!hasLatchedMechs) {
          mechScore -= 38;
        } else {
          mechScore -= 20;
        }

        let fretPenalty = 0;
        if (preferredFret !== null && preferredFret >= 0) {
          fretPenalty = Math.abs(pulledFret - preferredFret) * 3.2;
        } else {
          fretPenalty = pulledFret <= 12 ? pulledFret * 0.9 : 11 + (pulledFret - 12) * 2.4;
        }

        const pitchObj = new Note(targetMidi);
        candidates.push({
          stringIdx: sIdx,
          fret: pulledFret,
          mechs: [cleanMechName],
          mechSuffix: cleanMechName,
          cellToken: `${pulledFret}${cleanMechName}`,
          midi: targetMidi,
          openNoteMidi: openNum + pulledFret,
          pitchName: pitchObj.getNameWithOctave(),
          score: 100 + primaryStringBonus + mechScore - fretPenalty - occupiedPenalty
        });
      }
    }
  }

  candidates.sort((a, b) => b.score - a.score || a.fret - b.fret || a.stringIdx - b.stringIdx);
  return candidates;
}

/**
 * Bi-Directional Staff-to-Tab Solver:
 * Given a target MIDI pitch (e.g. clicked on the standard staff), finds the most idiomatic
 * (stringIdx, fret, mechs, mechSuffix, cellToken, midi) on the active PedalSteelGuitar copedent.
 */
export function findOptimalPedalSteelTabForPitch(
  targetMidi: number,
  psg: PedalSteelGuitar,
  preferredFret: number | null = null,
  occupiedStrings: Set<number> = new Set()
): (PedalSteelTabCandidate & { alternatives: PedalSteelTabCandidate[] }) | null {
  const candidates = findAllPedalSteelTabCandidatesForPitch(
    targetMidi,
    psg,
    preferredFret,
    occupiedStrings
  );
  if (candidates.length === 0) return null;
  const best = candidates[0];
  return {
    ...best,
    alternatives: candidates.slice(1, 8)
  };
}

/**
 * Multi-Voice Pedal Steel Beat Voicing Solver:
 * When 2 or more notes are stacked on the same beat (e.g. a triad or dyad clicked onto the staff),
 * searches for a unified single-bar-fret Pedal Steel grip (open or with valid copedent pedal/lever
 * combinations) that realizes all target MIDI pitches simultaneously at one bar fret.
 */
export function solveOptimalPedalSteelBeatVoicing(
  targetMidis: number[],
  psg: PedalSteelGuitar,
  preferredFret: number | null = null
): Record<
  number,
  {
    fret: number;
    mechs: string[];
    midi: number;
    openNoteMidi: number;
  }
> {
  const uniqueMidis = Array.from(new Set(targetMidis)).sort((a, b) => a - b);
  if (uniqueMidis.length === 0) return {};

  if (uniqueMidis.length === 1) {
    const single = findOptimalPedalSteelTabForPitch(
      uniqueMidis[0],
      psg,
      preferredFret,
      new Set()
    );
    if (!single) return {};
    return {
      [single.stringIdx]: {
        fret: single.fret,
        mechs: single.mechs,
        midi: single.midi,
        openNoteMidi: single.openNoteMidi
      }
    };
  }

  const combos = getMechanismCombinations(psg, false);
  const openMidis = psg.notes.map(n => (n ? new Note(n).num : -999));
  const userLatchedSet = new Set(
    Object.keys(psg.actuated || {})
      .filter(k => psg.actuated[k])
      .map(k => k.replace(/_Full$/, ''))
  );

  let bestUnifiedGrip: {
    score: number;
    assignment: Record<
      number,
      { fret: number; mechs: string[]; midi: number; openNoteMidi: number }
    >;
  } | null = null;

  for (let fret = 0; fret <= 24; fret++) {
    for (const mechList of combos) {
      const stringPitchAtFret: {
        sIdx: number;
        midi: number;
        openNoteMidi: number;
        activeMechsOnString: string[];
      }[] = [];

      for (let sIdx = 0; sIdx < openMidis.length; sIdx++) {
        if (openMidis[sIdx] < 0) continue;
        let maxRaise = 0;
        let maxLower = 0;
        const activeMechsOnString: string[] = [];
        for (const m of mechList) {
          const d = psg.pedals[m]?.[sIdx] || 0;
          if (d !== 0) {
            activeMechsOnString.push(m.replace(/_Full$/, ''));
            if (d > maxRaise) maxRaise = d;
            if (d < maxLower) maxLower = d;
          }
        }
        const delta = maxRaise + maxLower;
        const openNoteMidi = openMidis[sIdx] + fret;
        stringPitchAtFret.push({
          sIdx,
          midi: openNoteMidi + delta,
          openNoteMidi,
          activeMechsOnString
        });
      }

      const usedStrings = new Set<number>();
      const assignment: Record<
        number,
        { fret: number; mechs: string[]; midi: number; openNoteMidi: number }
      > = {};
      let allMatched = true;

      for (const tMidi of uniqueMidis) {
        const match = stringPitchAtFret.find(
          sp => sp.midi === tMidi && !usedStrings.has(sp.sIdx)
        );
        if (!match) {
          allMatched = false;
          break;
        }
        usedStrings.add(match.sIdx);
        assignment[match.sIdx] = {
          fret,
          mechs: match.activeMechsOnString,
          midi: tMidi,
          openNoteMidi: match.openNoteMidi
        };
      }

      if (allMatched) {
        const usedMechs = new Set<string>();
        Object.values(assignment).forEach(a => a.mechs.forEach(m => usedMechs.add(m)));

        let score = 200;
        usedMechs.forEach(m => {
          if (userLatchedSet.has(m)) score += 18;
          else score -= 6;
        });
        if (usedMechs.size < mechList.length) {
          score -= (mechList.length - usedMechs.size) * 15;
        }
        if (preferredFret !== null && preferredFret >= 0) {
          if (fret === preferredFret) score += 35;
          else score -= Math.abs(fret - preferredFret) * 3.0;
        } else {
          score -= fret <= 12 ? fret * 1.1 : 13 + (fret - 12) * 2.5;
        }
        const sIndices = Object.keys(assignment)
          .map(Number)
          .sort((a, b) => a - b);
        const stringSpan = sIndices[sIndices.length - 1] - sIndices[0];
        score -= stringSpan * 1.8;

        if (!bestUnifiedGrip || score > bestUnifiedGrip.score) {
          bestUnifiedGrip = { score, assignment };
        }
      }
    }
  }

  if (bestUnifiedGrip) {
    return bestUnifiedGrip.assignment;
  }

  const occupied = new Set<number>();
  const fallbackAssignment: Record<
    number,
    { fret: number; mechs: string[]; midi: number; openNoteMidi: number }
  > = {};
  let runningAnchor = preferredFret;

  for (const tMidi of uniqueMidis) {
    const cand = findOptimalPedalSteelTabForPitch(
      tMidi,
      psg,
      runningAnchor,
      occupied
    );
    if (cand) {
      occupied.add(cand.stringIdx);
      if (runningAnchor === null) runningAnchor = cand.fret;
      fallbackAssignment[cand.stringIdx] = {
        fret: cand.fret,
        mechs: cand.mechs,
        midi: cand.midi,
        openNoteMidi: cand.openNoteMidi
      };
    }
  }

  return fallbackAssignment;
}

/**
 * VexFlow-grade Measure, Contextual Accidental & Beaming Layout Engine:
 * Divides a sequence of TabBeats into measures, applies measure-contextual accidentals
 * (adapted from Vex.Flow.Accidental.applyAccidentals so accidentals matching the Key Signature
 * or already active in the measure are suppressed, and natural 'n' signs appear when cancelling),
 * and computes primary/secondary beam groups, fractional partial-beam stubs, and unified stem directions.
 */
export function computeEngravedScoreLayout(
  beats: TabBeat[],
  psg: PedalSteelGuitar,
  timeSig: string = '4/4',
  clefMode: StaffClefMode = 'treble',
  preferFlats: boolean = false,
  keySignatureRoot: string = 'C'
): EngravedBeatLayout[] {
  const [numStr, denStr] = (timeSig || '4/4').split('/');
  const num = parseInt(numStr, 10) || 4;
  const den = parseInt(denStr, 10) || 4;
  const measureCapacityQuarters = num * (4 / den);
  const beatGroupingQuarters = den === 8 && num % 3 === 0 ? 1.5 : 1.0;

  const keySpec = getKeySignatureSpec(keySignatureRoot);
  const effectivePreferFlats = keySpec.count > 0 ? keySpec.preferFlats : preferFlats;

  const layouts: EngravedBeatLayout[] = [];
  let currentMeasureIdx = 0;
  let runningQuarterInMeasure = 0;

  // VexFlow contextual accidental state per measure: maps diatonicStep -> active accidental ('#' | 'b' | '')
  let measureAccidentalState: Record<number, '#' | 'b' | ''> = {};

  for (let i = 0; i < beats.length; i++) {
    const beat = beats[i];
    const durQ = getBeatDurationInQuarters(beat);
    const notes = extractSoundingNotesFromTabBeat(
      beat,
      psg,
      clefMode,
      effectivePreferFlats,
      keySignatureRoot
    );

    // Apply VexFlow measure-contextual accidental memory (including natural 'n' signs when reverting)
    for (const n of notes) {
      const defaultKeyAcc = keySpec.alteredLetters[n.letter] || '';
      const activeStepAcc =
        measureAccidentalState[n.diatonicStep] !== undefined
          ? measureAccidentalState[n.diatonicStep]
          : defaultKeyAcc;

      if (n.accidental !== activeStepAcc) {
        n.displayAccidental = n.accidental === '' ? 'n' : n.accidental;
        measureAccidentalState[n.diatonicStep] = n.accidental;
      } else {
        // Pitch accidental matches the active Key Signature (or prior note on this step in the same measure):
        // suppress redundant accidental symbol!
        n.displayAccidental = '';
      }
    }

    // Re-pack accidental X columns now that displayAccidental has been resolved against the key signature
    formatAccidentalColumnsForBeat(notes);

    const trebleNotes = notes.filter(n => n.clef === 'treble');
    const bassNotes = notes.filter(n => n.clef === 'bass');
    const stemDirection = calculateVexFlowStemDirection(notes);

    layouts.push({
      beatIdx: i,
      beat,
      measureIdx: currentMeasureIdx,
      beatStartQuarter: runningQuarterInMeasure,
      durationQuarters: durQ,
      notes,
      trebleNotes,
      bassNotes,
      stemDirection,
      beamCount: beat.isRest ? 0 : getBeamCountForDuration(beat.duration),
      beamGroupId: null,
      beamRole: 'single',
      secondaryBeamLeft: 0,
      secondaryBeamRight: 0,
      partialBeamStubDirection: null
    });

    runningQuarterInMeasure += durQ;
    const hasExplicitBarline = Boolean(beat.barlineAfter && beat.barlineAfter !== 'none');
    if (hasExplicitBarline || runningQuarterInMeasure >= measureCapacityQuarters - 0.001) {
      currentMeasureIdx++;
      runningQuarterInMeasure = 0;
      measureAccidentalState = {};
    }
  }

  // Group beamable contiguous notes within the same measure & beat-group window
  let nextGroupId = 1;
  let idx = 0;
  while (idx < layouts.length) {
    const curr = layouts[idx];
    if (curr.beamCount === 0 || curr.notes.length === 0) {
      idx++;
      continue;
    }

    const startBucket = Math.floor((curr.beatStartQuarter + 0.0001) / beatGroupingQuarters);
    const groupIndices: number[] = [idx];

    let look = idx + 1;
    while (look < layouts.length) {
      const next = layouts[look];
      const prevInGroup = layouts[look - 1];
      if (
        next.measureIdx !== curr.measureIdx ||
        next.beamCount === 0 ||
        next.notes.length === 0 ||
        (prevInGroup.beat.barlineAfter && prevInGroup.beat.barlineAfter !== 'none')
      ) {
        break;
      }
      const nextBucket = Math.floor((next.beatStartQuarter + 0.0001) / beatGroupingQuarters);
      const explicitSameGroup =
        curr.beat.beamGroup !== undefined &&
        curr.beat.beamGroup === next.beat.beamGroup;
      if (nextBucket !== startBucket && !explicitSameGroup) {
        break;
      }
      groupIndices.push(look);
      look++;
    }

    if (groupIndices.length >= 2) {
      const gId = nextGroupId++;
      const allGroupNotes = groupIndices.flatMap(gIdx => layouts[gIdx].notes);
      const groupStemDir = calculateVexFlowStemDirection(allGroupNotes);

      groupIndices.forEach((gIdx, pos) => {
        const item = layouts[gIdx];
        item.beamGroupId = gId;
        item.beamGroupIndices = groupIndices;
        item.stemDirection = groupStemDir;
        if (pos === 0) item.beamRole = 'start';
        else if (pos === groupIndices.length - 1) item.beamRole = 'end';
        else item.beamRole = 'continue';

        const prevItem = pos > 0 ? layouts[groupIndices[pos - 1]] : null;
        const nextItem = pos < groupIndices.length - 1 ? layouts[groupIndices[pos + 1]] : null;

        const sharedLeft = prevItem ? Math.min(item.beamCount, prevItem.beamCount) : 0;
        const sharedRight = nextItem ? Math.min(item.beamCount, nextItem.beamCount) : 0;

        item.secondaryBeamLeft = Math.max(0, sharedLeft - 1);
        item.secondaryBeamRight = Math.max(0, sharedRight - 1);

        if (item.beamCount >= 2 && sharedLeft < item.beamCount && sharedRight < item.beamCount) {
          item.partialBeamStubDirection = pos === 0 ? 'right' : 'left';
        }
      });
    }

    idx = look;
  }

  return layouts;
}
