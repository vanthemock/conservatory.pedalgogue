import {
  ErgonomicStatus,
  NoteDuration,
  PrunedMidiVoice,
  TabBeat,
  TabNote,
  TabStep
} from '../types/pedalSteel';
import {
  Note,
  PedalSteelGuitar,
  CHROMATIC_SHARP,
  CHROMATIC_FLAT,
  getMechanismCombinations
} from './musicTheory';

export type VoiceFilterOption = 'all' | 0 | 1 | 2 | 3;

export const VOICE_COLOR_PALETTE: {
  voiceIndex: number;
  voiceIdx: number;
  label: string;
  shortLabel: string;
  hex: string;
  darkHex: string;
  lightHex: string;
  badgeBg: string;
}[] = [
  {
    voiceIndex: 0,
    voiceIdx: 0,
    label: 'Voice 1 — Melody (Lead)',
    shortLabel: 'V1 Melody',
    hex: '#38bdf8',
    darkHex: '#38bdf8',
    lightHex: '#0284c7',
    badgeBg: 'bg-sky-600'
  },
  {
    voiceIndex: 1,
    voiceIdx: 1,
    label: 'Voice 2 — Upper Shell',
    shortLabel: 'V2 Upper',
    hex: '#34d399',
    darkHex: '#34d399',
    lightHex: '#059669',
    badgeBg: 'bg-emerald-600'
  },
  {
    voiceIndex: 2,
    voiceIdx: 2,
    label: 'Voice 3 — Inner Harmony',
    shortLabel: 'V3 Inner',
    hex: '#f59e0b',
    darkHex: '#f59e0b',
    lightHex: '#d97706',
    badgeBg: 'bg-amber-600'
  },
  {
    voiceIndex: 3,
    voiceIdx: 3,
    label: 'Voice 4 — Bass / Root',
    shortLabel: 'V4 Bass',
    hex: '#c084fc',
    darkHex: '#c084fc',
    lightHex: '#7c3aed',
    badgeBg: 'bg-purple-600'
  }
];

export function convertTabStepsToEngravedBeats(
  steps: TabStep[],
  numStrings: number = 10,
  defaultDurationOrOptions:
    | NoteDuration
    | {
        defaultDuration?: NoteDuration;
        useRawUnpruned?: boolean;
        voiceFilter?: VoiceFilterOption;
      } = 'q',
  extraOptions?: {
    useRawUnpruned?: boolean;
    voiceFilter?: VoiceFilterOption;
  }
): {
  beats: TabBeat[];
  beatToStepIdx: number[];
  stepToBeatIdx: Record<number, number>;
} {
  const beats: TabBeat[] = [];
  const beatToStepIdx: number[] = [];
  const stepToBeatIdx: Record<number, number> = {};
  const isObjArg =
    typeof defaultDurationOrOptions === 'object' && defaultDurationOrOptions !== null;
  const defaultDuration: NoteDuration = isObjArg
    ? defaultDurationOrOptions.defaultDuration || 'q'
    : defaultDurationOrOptions || 'q';
  const mergedOpts = isObjArg ? defaultDurationOrOptions : extraOptions;
  const useRaw = Boolean(mergedOpts?.useRawUnpruned);
  const voiceFilter = mergedOpts?.voiceFilter ?? 'all';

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
    const voiceIndicesArr: (number | null)[] = Array(numStrings).fill(null);
    let fretHint: number | null = null;

    const sourceNotes =
      useRaw && st.rawNotes && Object.keys(st.rawNotes).length > 0
        ? st.rawNotes
        : st.notes;

    if (st.type === 'note' && sourceNotes) {
      // Rank notes in this step high-to-low by MIDI pitch so Voice 0 = Melody (highest), Voice 1 = next, etc.
      const entries = Object.entries(sourceNotes)
        .map(([k, nInfo]) => ({
          strIdx: parseInt(k, 10),
          nInfo
        }))
        .filter(
          item =>
            item.strIdx >= 0 &&
            item.strIdx < numStrings &&
            item.nInfo &&
            item.nInfo.fret !== undefined
        )
        .sort((a, b) => (b.nInfo.midi || 0) - (a.nInfo.midi || 0) || a.strIdx - b.strIdx);

      entries.forEach((item, rankIdx) => {
        const assignedVoice =
          item.nInfo.voiceIndex !== undefined
            ? item.nInfo.voiceIndex
            : Math.min(3, rankIdx);
        if (voiceFilter !== 'all' && assignedVoice !== voiceFilter) {
          return;
        }
        const cleanMechs = (item.nInfo.mechs || []).map((m: string) =>
          m.replace(/_Full$/, '')
        );
        const mechStr = cleanMechs.join('+');
        stringsArr[item.strIdx] = `${item.nInfo.fret}${mechStr}`;
        tiesArr[item.strIdx] = Boolean(
          item.nInfo.tie ||
            item.nInfo.art === 'tie' ||
            item.nInfo.art === 'slide' ||
            item.nInfo.art === 'bend' ||
            item.nInfo.art === 'release'
        );
        voiceIndicesArr[item.strIdx] = assignedVoice;
        if (fretHint === null) fretHint = item.nInfo.fret;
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
      voiceIndices: voiceIndicesArr,
      duration: (st.duration as NoteDuration) || defaultDuration || 'q',
      dotted: Boolean(st.dotted),
      tuplet: st.triplet ? 3 : null,
      isRest: st.type === 'rest' || Boolean(st.isRest) || st.chordLabel === 'REST',
      barlineAfter: 'none',
      ergonomicStatus: st.ergonomicStatus,
      ergonomicReason: st.ergonomicReason,
      droppedVoices: st.droppedVoices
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
      voiceIndices: Array(numStrings).fill(null),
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
  voiceIndex: number;      // 0 = Melody (highest), 1 = Upper, 2 = Inner, 3 = Bass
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
      noteheadXOffset: 0,
      voiceIndex: beat.voiceIndices?.[sIdx] ?? -1
    });
  }

  // If voiceIndices were not explicitly tagged on the beat, assign them by pitch order (highest = 0 Melody, etc.)
  const byPitchDesc = [...rawNotes].sort((a, b) => b.midi - a.midi || a.stringIdx - b.stringIdx);
  byPitchDesc.forEach((n, idx) => {
    if (n.voiceIndex < 0) {
      n.voiceIndex = Math.min(3, idx);
    }
  });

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
        measureAccidentalState[n.diatonicStep] = (n.accidental === 'n' ? '' : n.accidental) as '#' | 'b' | '';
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

/**
 * Evaluates a pedal steel grip for physical bar geometry, fret span limits,
 * right-hand 4-finger (T-I-M-R) pick limits, and achievable bar slants.
 */
export function evaluateTabGripErgonomics(
  notes: Record<number, TabNote>,
  psg?: PedalSteelGuitar
): {
  feasible: boolean;
  status: ErgonomicStatus;
  reason?: string;
  fretSpan: number;
  distinctFrets: number[];
} {
  const entries = Object.entries(notes || {})
    .map(([sStr, n]) => ({ stringIdx: Number(sStr), note: n }))
    .filter(e => e.note && typeof e.note.fret === 'number' && !Number.isNaN(e.note.fret));

  if (entries.length <= 1) {
    return {
      feasible: true,
      status: 'playable',
      fretSpan: 0,
      distinctFrets: entries.map(e => e.note.fret)
    };
  }

  const distinctFrets = Array.from(new Set(entries.map(e => e.note.fret))).sort((a, b) => a - b);
  const fretSpan = distinctFrets[distinctFrets.length - 1] - distinctFrets[0];
  const allMechs = new Set<string>();
  entries.forEach(e => (e.note.mechs || []).forEach(m => allMechs.add(m.replace(/_Full$/, ''))));

  // Rule 1: Right-hand physical limit (Thumb + Index + Middle + Ring = max 4 simultaneous strings)
  if (entries.length > 4) {
    return {
      feasible: false,
      status: 'unplayable',
      reason: `${entries.length}-note cluster exceeds 4-finger right-hand pick capacity`,
      fretSpan,
      distinctFrets
    };
  }

  // Rule 2: 3 or more distinct frets simultaneously (e.g., S10:F2 + S6:F5 + S3:F7) is physically impossible with a straight steel bar
  if (distinctFrets.length >= 3) {
    const clusterDesc = entries
      .sort((a, b) => b.stringIdx - a.stringIdx)
      .map(e => `S${e.stringIdx + 1}:F${e.note.fret}`)
      .join(', ');
    return {
      feasible: false,
      status: 'unplayable',
      reason: `Impossible multi-fret bar cluster (${clusterDesc}) across ${distinctFrets.length} frets`,
      fretSpan,
      distinctFrets
    };
  }

  // Rule 3: 2 distinct frets — check if it is a physically achievable 2-note bar slant
  if (distinctFrets.length === 2) {
    if (entries.length > 2) {
      const clusterDesc = entries
        .sort((a, b) => b.stringIdx - a.stringIdx)
        .map(e => `S${e.stringIdx + 1}:F${e.note.fret}`)
        .join(', ');
      return {
        feasible: false,
        status: 'unplayable',
        reason: `3+ string split-fret slant (${clusterDesc}) cannot be intonated cleanly with a straight bar`,
        fretSpan,
        distinctFrets
      };
    }

    const stringSpan = Math.abs(entries[0].stringIdx - entries[1].stringIdx);
    // A 2-note bar slant is only feasible across 1–2 adjacent/skip strings and max 1–2 frets of angle
    if (fretSpan > 2 || stringSpan > 3 || (fretSpan === 2 && stringSpan > 2)) {
      const clusterDesc = entries
        .sort((a, b) => b.stringIdx - a.stringIdx)
        .map(e => `S${e.stringIdx + 1}:F${e.note.fret}`)
        .join(', ');
      return {
        feasible: false,
        status: 'unplayable',
        reason: `Extreme bar slant (${clusterDesc}, ${fretSpan}-fret span across ${stringSpan} strings) exceeds bar geometry`,
        fretSpan,
        distinctFrets
      };
    }

    return {
      feasible: true,
      status: 'slant',
      reason: `Playable ${fretSpan}-fret bar slant (${entries
        .map(e => `S${e.stringIdx + 1}:F${e.note.fret}`)
        .join(' / ')})`,
      fretSpan,
      distinctFrets
    };
  }

  // Rule 4: Single bar fret (fretSpan === 0) — verify pedal/knee combination is physically combinable
  if (allMechs.size > 3) {
    return {
      feasible: false,
      status: 'unplayable',
      reason: `Requires ${allMechs.size} simultaneous pedals/levers (${Array.from(allMechs).join('+')})`,
      fretSpan: 0,
      distinctFrets
    };
  }

  if (psg && allMechs.size >= 2) {
    const aliasMap: Record<string, string> = { A: 'P1', B: 'P2', C: 'P3' };
    const normalizedMechs = Array.from(allMechs).map(m =>
      !psg.pedals[m] && aliasMap[m] && psg.pedals[aliasMap[m]] ? aliasMap[m] : m
    );
    const validCombos = getMechanismCombinations(psg, false);
    const matchesValidCombo = validCombos.some(combo => {
      const cleanSet = new Set(combo.map(m => m.replace(/_Full$/, '')));
      return normalizedMechs.every(m => cleanSet.has(m));
    });
    if (!matchesValidCombo) {
      return {
        feasible: false,
        status: 'unplayable',
        reason: `Incompatible pedal/lever combination (${Array.from(allMechs).join('+')})`,
        fretSpan: 0,
        distinctFrets
      };
    }
  }

  return { feasible: true, status: 'playable', fretSpan: 0, distinctFrets };
}

/**
 * Classifies a set of simultaneous MIDI pitches according to the Pedal Steel Voice-Priority Hierarchy:
 * 1. Primary Priority (Retain): Melody tone (highest pitch) -> role: 'melody', tier: 1
 * 2. Secondary Priority (Retain): Harmonic shell tones (3rds and 7ths defining chord quality) -> role: 'shell', tier: 2
 * 3. Lowest Priority (Drop first): Roots, 5ths, and octave doublings -> role: 'root_fifth', tier: 3
 */
export function classifyChordVoicePriority(
  midis: number[]
): {
  midi: number;
  pitchName: string;
  role: 'melody' | 'shell' | 'root_fifth';
  roleLabel: string;
  tier: 1 | 2 | 3;
  priorityScore: number;
  voiceIndex: number;
}[] {
  const uniqueDesc = Array.from(new Set(midis)).sort((a, b) => b - a);
  if (uniqueDesc.length === 0) return [];

  const highestMidi = uniqueDesc[0];
  const lowestMidi = uniqueDesc[uniqueDesc.length - 1];

  const pitchClasses = Array.from(new Set(uniqueDesc.map(m => ((m % 12) + 12) % 12)));
  let inferredRootPc = ((lowestMidi % 12) + 12) % 12;
  let bestRootScore = -999;

  for (const candidatePc of pitchClasses) {
    const intervals = new Set(pitchClasses.map(pc => (pc - candidatePc + 12) % 12));
    let rScore = candidatePc === ((lowestMidi % 12) + 12) % 12 ? 12 : 0;
    if (intervals.has(3) || intervals.has(4)) rScore += 20; // Major or minor 3rd
    if (intervals.has(7)) rScore += 14; // Perfect 5th
    if (intervals.has(10) || intervals.has(11)) rScore += 16; // Minor or major 7th
    if (intervals.has(6) || intervals.has(8)) rScore += 6; // Dim/Aug 5th
    if (rScore > bestRootScore) {
      bestRootScore = rScore;
      inferredRootPc = candidatePc;
    }
  }

  const seenPitchClasses = new Set<number>();

  return uniqueDesc.map((midi, idx) => {
    const pc = ((midi % 12) + 12) % 12;
    const intervalFromRoot = (pc - inferredRootPc + 12) % 12;
    const isOctaveDoubling = seenPitchClasses.has(pc);
    seenPitchClasses.add(pc);
    const pitchName = new Note(midi).getNameWithOctave();

    // 1. Primary Priority: Melody tone (highest pitch)
    if (midi === highestMidi) {
      return {
        midi,
        pitchName,
        role: 'melody',
        roleLabel: '1. Melody Tone (Highest)',
        tier: 1,
        priorityScore: 1000,
        voiceIndex: 0
      };
    }

    // 2. Secondary Priority: Harmonic shell tones (3rds = 3,4; 7ths = 10,11; or 6th/9th color = 9,6 if not doubled)
    const isThird = intervalFromRoot === 3 || intervalFromRoot === 4;
    const isSeventh = intervalFromRoot === 10 || intervalFromRoot === 11;
    const isColorShell = intervalFromRoot === 9 || intervalFromRoot === 6;

    if (!isOctaveDoubling && (isThird || isSeventh || isColorShell)) {
      const shellBoost = isThird ? 720 : isSeventh ? 680 : 540;
      const shellLabel = isThird
        ? '2. Harmonic Shell (3rd)'
        : isSeventh
        ? '2. Harmonic Shell (7th)'
        : '2. Harmonic Color Shell';
      return {
        midi,
        pitchName,
        role: 'shell',
        roleLabel: shellLabel,
        tier: 2,
        priorityScore: shellBoost - idx * 5,
        voiceIndex: Math.min(3, idx)
      };
    }

    // 3. Lowest Priority: Roots (0), 5ths (7), and octave doublings
    let lowScore = 240 - idx * 8;
    if (intervalFromRoot === 7) lowScore = 180 - idx * 5;
    if (intervalFromRoot === 0) lowScore = 210 - idx * 5;
    if (isOctaveDoubling) lowScore = 90 - idx * 5;

    const lowLabel = isOctaveDoubling
      ? '3. Octave Doubling'
      : intervalFromRoot === 7
      ? '3. Fifth Reinforcement (5th)'
      : '3. Root Reinforcement';

    return {
      midi,
      pitchName,
      role: 'root_fifth',
      roleLabel: lowLabel,
      tier: 3,
      priorityScore: lowScore,
      voiceIndex: Math.min(3, idx)
    };
  });
}

/**
 * Ergonomic Auto-Tabbing Solver with Voice-Priority Pruning Hierarchy:
 * Computes both:
 * - `rawNotes`: The unpruned transcription of all input MIDI notes (flagged if physically unplayable).
 * - `prunedNotes` / `playableNotes`: An immediately playable single-bar-fret (or valid 2-note slant) grip achieved by
 *   retaining Melody (1st priority) -> Shell 3rds/7ths (2nd priority) -> Roots/5ths (3rd priority).
 */
export function solveErgonomicPedalSteelBeatVoicing(
  targetMidis: number[],
  psg: PedalSteelGuitar,
  preferredFret: number | null = null
): {
  prunedNotes: Record<number, TabNote>;
  playableNotes: Record<number, TabNote>;
  rawNotes: Record<number, TabNote>;
  droppedVoices: PrunedMidiVoice[];
  ergonomicStatus: ErgonomicStatus;
  ergonomicReason?: string;
} {
  const uniqueMidis = Array.from(new Set(targetMidis)).sort((a, b) => b - a);
  if (uniqueMidis.length === 0) {
    return {
      prunedNotes: {},
      playableNotes: {},
      rawNotes: {},
      droppedVoices: [],
      ergonomicStatus: 'playable'
    };
  }

  const classified = classifyChordVoicePriority(uniqueMidis);
  const roleByMidi = new Map(classified.map(c => [c.midi, c]));

  const toTabNotesMap = (
    assignment: Record<
      number,
      { fret: number; mechs: string[]; midi: number; openNoteMidi: number }
    >
  ): Record<number, TabNote> => {
    const out: Record<number, TabNote> = {};
    const sortedEntries = Object.entries(assignment)
      .map(([sStr, val]) => ({ sIdx: Number(sStr), val }))
      .sort((a, b) => b.val.midi - a.val.midi || a.sIdx - b.sIdx);

    sortedEntries.forEach(({ sIdx, val }, orderIdx) => {
      const info = roleByMidi.get(val.midi);
      out[sIdx] = {
        fret: val.fret,
        mechs: val.mechs,
        midi: val.midi,
        openNoteMidi: val.openNoteMidi,
        voiceIndex: info ? info.voiceIndex : Math.min(3, orderIdx),
        priorityRole: info ? info.role : orderIdx === 0 ? 'melody' : 'root_fifth'
      };
    });
    return out;
  };

  const rawAssignment = solveOptimalPedalSteelBeatVoicing(uniqueMidis, psg, preferredFret);
  const rawNotes = toTabNotesMap(rawAssignment);

  const assignedRawMidis = new Set(Object.values(rawNotes).map(n => n.midi));
  const rawErgo = evaluateTabGripErgonomics(rawNotes, psg);

  if (
    rawErgo.status !== 'unplayable' &&
    assignedRawMidis.size === uniqueMidis.length
  ) {
    return {
      prunedNotes: rawNotes,
      playableNotes: rawNotes,
      rawNotes,
      droppedVoices: [],
      ergonomicStatus: rawErgo.status,
      ergonomicReason: rawErgo.reason
    };
  }

  const orderedByPriority = [...classified].sort(
    (a, b) => b.priorityScore - a.priorityScore || b.midi - a.midi
  );

  const maxPlayableVoices = Math.min(4, orderedByPriority.length);

  for (let k = maxPlayableVoices; k >= 1; k--) {
    const melodyVoice = orderedByPriority[0];
    const remainingPool = orderedByPriority.slice(1);

    const candidateSubsets: (typeof orderedByPriority)[] = [];
    const combine = (startIdx: number, acc: typeof orderedByPriority) => {
      if (acc.length === k - 1) {
        candidateSubsets.push([melodyVoice, ...acc]);
        return;
      }
      for (let i = startIdx; i < remainingPool.length; i++) {
        combine(i + 1, [...acc, remainingPool[i]]);
      }
    };
    combine(0, []);

    candidateSubsets.sort((subA, subB) => {
      const sumA = subA.reduce((s, v) => s + v.priorityScore, 0);
      const sumB = subB.reduce((s, v) => s + v.priorityScore, 0);
      return sumB - sumA;
    });

    for (const subset of candidateSubsets) {
      const subsetMidis = subset.map(v => v.midi);
      const subAssignment = solveOptimalPedalSteelBeatVoicing(
        subsetMidis,
        psg,
        preferredFret
      );
      const subTabNotes = toTabNotesMap(subAssignment);
      const matchedMidis = new Set(Object.values(subTabNotes).map(n => n.midi));
      if (matchedMidis.size < subsetMidis.length) continue;

      const subErgo = evaluateTabGripErgonomics(subTabNotes, psg);
      if (subErgo.status === 'playable' || (k === 2 && subErgo.status === 'slant')) {
        const retainedSet = new Set(subsetMidis);
        const droppedVoices: PrunedMidiVoice[] = classified
          .filter(c => !retainedSet.has(c.midi))
          .map(c => ({
            midi: c.midi,
            pitchName: c.pitchName,
            role: c.role,
            roleLabel: c.roleLabel,
            priorityTier: c.tier,
            reason:
              c.role === 'root_fifth'
                ? 'Dropped root/5th reinforcement to fit bar reach'
                : 'Dropped inner voice to eliminate impossible fret stretch'
          }));

        return {
          prunedNotes: subTabNotes,
          playableNotes: subTabNotes,
          rawNotes,
          droppedVoices,
          ergonomicStatus: 'pruned',
          ergonomicReason:
            rawErgo.reason ||
            `Pruned ${droppedVoices.length} voice(s) (${droppedVoices
              .map(d => d.pitchName)
              .join(', ')}) to fit single-bar grip`
        };
      }
    }
  }

  const melodyOnly = solveOptimalPedalSteelBeatVoicing(
    [orderedByPriority[0].midi],
    psg,
    preferredFret
  );
  const prunedNotes = toTabNotesMap(melodyOnly);
  const droppedVoices: PrunedMidiVoice[] = classified.slice(1).map(c => ({
    midi: c.midi,
    pitchName: c.pitchName,
    role: c.role,
    roleLabel: c.roleLabel,
    priorityTier: c.tier,
    reason: 'Pruned to isolate playable melody line'
  }));

  return {
    prunedNotes,
    playableNotes: prunedNotes,
    rawNotes,
    droppedVoices,
    ergonomicStatus: 'pruned',
    ergonomicReason: rawErgo.reason || 'Pruned unplayable multi-fret stretch to melody'
  };
}

export function getDurationInQuarters(
  duration?: string,
  dotted?: boolean,
  tupletOrTriplet?: string | boolean
): number {
  let base = 1;
  switch (duration) {
    case 'w':
    case 'whole':
      base = 4;
      break;
    case 'h':
    case 'half':
      base = 2;
      break;
    case 'q':
    case 'quarter':
      base = 1;
      break;
    case '8':
    case 'eighth':
      base = 0.5;
      break;
    case '16':
    case 'sixteenth':
      base = 0.25;
      break;
    case '32':
    case 'thirty-second':
      base = 0.125;
      break;
    default:
      base = 1;
      break;
  }
  if (dotted) base *= 1.5;
  if (tupletOrTriplet === 'triplet' || tupletOrTriplet === true) {
    base *= 2 / 3;
  }
  return base;
}

export interface PaginatedScoreSystem {
  systemIndex: number;
  pageIndex: number;
  startMeasureIdx: number;
  endMeasureIdx: number;
  measureCount: number;
  startStepIdx: number;
  endStepIdx: number;
  steps: TabStep[];
}

export interface PaginatedScorePage {
  pageNumber: number;
  systems: PaginatedScoreSystem[];
}

/**
 * Multi-Page Printing & Row-by-Row System Wrapping Engine:
 * Divides an arbitrary-length sequence of TabSteps (or TabBeats) into measure-aware stacked rows (systems)
 * and distributes those rows across multi-page print sheets so notation and tablature stack
 * in locked vertical alignment with zero horizontal overflow.
 */
export function paginateEngravedScoreSystems(
  steps: any[],
  timeSig: string = '4/4',
  measuresPerSystem: number = 4,
  systemsPerPage: number = 3
): {
  systems: PaginatedScoreSystem[];
  pages: PaginatedScorePage[];
  totalMeasures: number;
} {
  if (!steps || steps.length === 0) {
    return { systems: [], pages: [], totalMeasures: 0 };
  }

  const [numStr, denStr] = (timeSig || '4/4').split('/');
  const num = parseInt(numStr, 10) || 4;
  const den = parseInt(denStr, 10) || 4;
  const measureCapacityQuarters = num * (4 / den);

  // Group step indices into discrete measures
  const measures: { measureIdx: number; stepIndices: number[] }[] = [];
  let currentStepIndices: number[] = [];
  let runningQ = 0;

  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];
    if (step.type === 'bar') {
      currentStepIndices.push(i);
      if (currentStepIndices.length > 0) {
        measures.push({
          measureIdx: measures.length,
          stepIndices: currentStepIndices
        });
        currentStepIndices = [];
        runningQ = 0;
      }
      continue;
    }

    const durQ = getDurationInQuarters(
      step.duration || 'q',
      Boolean(step.dotted),
      step.triplet ?? step.tuplet
    );
    currentStepIndices.push(i);
    runningQ += durQ;

    const hasExplicitBarline =
      Boolean(step.barlineAfter && step.barlineAfter !== 'none') ||
      Boolean(steps[i + 1] && steps[i + 1].type === 'bar');

    if (
      (!steps[i + 1] || steps[i + 1].type !== 'bar') &&
      (hasExplicitBarline ||
        runningQ >= measureCapacityQuarters - 0.001 ||
        i === steps.length - 1)
    ) {
      measures.push({
        measureIdx: measures.length,
        stepIndices: currentStepIndices
      });
      currentStepIndices = [];
      runningQ = 0;
    }
  }

  if (currentStepIndices.length > 0) {
    measures.push({
      measureIdx: measures.length,
      stepIndices: currentStepIndices
    });
  }

  const safeMeasuresPerSystem = Math.max(1, measuresPerSystem);
  const safeSystemsPerPage = Math.max(1, systemsPerPage);

  const systems: PaginatedScoreSystem[] = [];
  for (let m = 0; m < measures.length; m += safeMeasuresPerSystem) {
    const chunk = measures.slice(m, m + safeMeasuresPerSystem);
    const allStepIndices = chunk.flatMap(c => c.stepIndices);
    if (allStepIndices.length === 0) continue;

    const startStepIdx = allStepIndices[0];
    const endStepIdx = allStepIndices[allStepIndices.length - 1];
    const systemIndex = systems.length;
    const pageIndex = Math.floor(systemIndex / safeSystemsPerPage);

    systems.push({
      systemIndex,
      pageIndex,
      startMeasureIdx: chunk[0].measureIdx,
      endMeasureIdx: chunk[chunk.length - 1].measureIdx,
      measureCount: chunk.length,
      startStepIdx,
      endStepIdx,
      steps: steps.slice(startStepIdx, endStepIdx + 1)
    });
  }

  const pagesMap = new Map<number, PaginatedScoreSystem[]>();
  for (const sys of systems) {
    if (!pagesMap.has(sys.pageIndex)) {
      pagesMap.set(sys.pageIndex, []);
    }
    pagesMap.get(sys.pageIndex)!.push(sys);
  }

  const pages: PaginatedScorePage[] = Array.from(pagesMap.entries()).map(
    ([pIdx, sysList]) => ({
      pageNumber: pIdx + 1,
      systems: sysList
    })
  );

  return {
    systems,
    pages,
    totalMeasures: measures.length
  };
}

