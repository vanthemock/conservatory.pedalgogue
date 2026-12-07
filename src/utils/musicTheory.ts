import {
  BarryHarrisPathwayStep,
  CopedentData,
  ExclusivityRules,
  GrabFilter,
  GripCandidate,
  HarmonizedPathway,
  HarmonizedPathwayStep,
  HarmonizedScaleTrack,
  NeckType,
  NoteCellData,
  NoteLike,
  ProgressionPathStep,
  ProgressionSolverOptions,
  RightHandExercise,
  ScalePocket,
  TabStep,
  VoicingTypeId,
  VoiceLeadingMotionEdge,
  VoiceLeadingProfileId,
  VoiceLeadingTransition
} from '../types/pedalSteel';

export const CHROMATIC_SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const CHROMATIC_FLAT  = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
/**
 * Smart Chromatic Root list reflecting standard musical key signatures:
 * Db (5b) over C# (7#), Eb (3b) over D# (9#), Ab (4b) over G# (8#), Bb (2b) over A# (10#).
 */
export const CHROMATIC_SMART = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

export interface SmartKeySignatureMeta {
  root: string;
  preferFlats: boolean;
  accidentalsCount: number;
  accidentalSymbol: 'b' | '#' | 'nat';
  signatureBadge: string;
  description: string;
}

export const SMART_KEY_SIGNATURES: Record<string, SmartKeySignatureMeta> = {
  C:  { root: 'C',  preferFlats: false, accidentalsCount: 0, accidentalSymbol: 'nat', signatureBadge: '0#/b', description: 'Key of C (No sharps or flats)' },
  Db: { root: 'Db', preferFlats: true,  accidentalsCount: 5, accidentalSymbol: 'b',   signatureBadge: '5b',   description: 'Key of Db (5 Flats: Bb, Eb, Ab, Db, Gb)' },
  'C#': { root: 'Db', preferFlats: true, accidentalsCount: 5, accidentalSymbol: 'b',  signatureBadge: '5b',   description: 'Key of Db / C# (Spelled with Flats)' },
  D:  { root: 'D',  preferFlats: false, accidentalsCount: 2, accidentalSymbol: '#',   signatureBadge: '2#',   description: 'Key of D (2 Sharps: F#, C#)' },
  Eb: { root: 'Eb', preferFlats: true,  accidentalsCount: 3, accidentalSymbol: 'b',   signatureBadge: '3b',   description: 'Key of Eb (3 Flats: Bb, Eb, Ab)' },
  'D#': { root: 'Eb', preferFlats: true, accidentalsCount: 3, accidentalSymbol: 'b',  signatureBadge: '3b',   description: 'Key of Eb / D# (Spelled with Flats)' },
  E:  { root: 'E',  preferFlats: false, accidentalsCount: 4, accidentalSymbol: '#',   signatureBadge: '4#',   description: 'Key of E (4 Sharps: F#, C#, G#, D#)' },
  F:  { root: 'F',  preferFlats: true,  accidentalsCount: 1, accidentalSymbol: 'b',   signatureBadge: '1b',   description: 'Key of F (1 Flat: Bb)' },
  'F#': { root: 'F#', preferFlats: false, accidentalsCount: 6, accidentalSymbol: '#', signatureBadge: '6#',   description: 'Key of F# (6 Sharps)' },
  Gb: { root: 'Gb', preferFlats: true,  accidentalsCount: 6, accidentalSymbol: 'b',   signatureBadge: '6b',   description: 'Key of Gb (6 Flats)' },
  G:  { root: 'G',  preferFlats: false, accidentalsCount: 1, accidentalSymbol: '#',   signatureBadge: '1#',   description: 'Key of G (1 Sharp: F#)' },
  Ab: { root: 'Ab', preferFlats: true,  accidentalsCount: 4, accidentalSymbol: 'b',   signatureBadge: '4b',   description: 'Key of Ab (4 Flats: Bb, Eb, Ab, Db)' },
  'G#': { root: 'Ab', preferFlats: true, accidentalsCount: 4, accidentalSymbol: 'b',  signatureBadge: '4b',   description: 'Key of Ab / G# (Spelled with Flats)' },
  A:  { root: 'A',  preferFlats: false, accidentalsCount: 3, accidentalSymbol: '#',   signatureBadge: '3#',   description: 'Key of A (3 Sharps: F#, C#, G#)' },
  Bb: { root: 'Bb', preferFlats: true,  accidentalsCount: 2, accidentalSymbol: 'b',   signatureBadge: '2b',   description: 'Key of Bb (2 Flats: Bb, Eb)' },
  'A#': { root: 'Bb', preferFlats: true, accidentalsCount: 2, accidentalSymbol: 'b',  signatureBadge: '2b',   description: 'Key of Bb / A# (Spelled with Flats)' },
  B:  { root: 'B',  preferFlats: false, accidentalsCount: 5, accidentalSymbol: '#',   signatureBadge: '5#',   description: 'Key of B (5 Sharps: F#, C#, G#, D#, A#)' }
};

export const CANONICAL_KEY_ROOTS = CHROMATIC_SMART;
export const CANONICAL_MINOR_ROOTS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];

const MINOR_QUALITIES_AND_MODES = new Set([
  'm', 'min', 'minor', 'm6', 'm7', 'm9', 'm11', 'm13', 'm6/9', 'm(maj7)', 'm(add9)',
  'dorian', 'aeolian', 'minorPentatonic', 'minor_pentatonic', 'blues', 'phrygian', 'locrian',
  'harmonicMinor', 'harmonic_minor', 'melodicMinor', 'melodic_minor', 'bhMinor6Dim',
  'natural_minor', 'dim', 'dim7', 'm7b5'
]);

const SHARP_MINOR_ROOTS = new Set(['E', 'B', 'F#', 'C#', 'G#', 'D#']);
const FLAT_BEARING_DEFAULT_QUALITIES = new Set([
  'dim', 'dim7', 'm7b5', '7b5', '7b9', '7b13', '7alt',
  'dom7', '7', 'dom9', '9', 'dom13', '13', '7sus4', '9sus4', '13sus4', 'mixolydian',
  'phrygian', 'locrian', 'blues'
]);

export function normalizeCanonicalRoot(rawRoot: string, qualityOrScale?: string): string {
  const clean = String(rawRoot || 'C').trim().replace(/♭/g, 'b').replace(/♯/g, '#');
  const q = (qualityOrScale || '').trim();
  const isMinorCtx = MINOR_QUALITIES_AND_MODES.has(q);

  if (isMinorCtx) {
    const minorMap: Record<string, string> = {
      'A#': 'Bb',
      'D#': 'Eb',
      Db: 'C#',
      Gb: 'F#'
    };
    return minorMap[clean] || clean || 'C';
  }

  const majorMap: Record<string, string> = {
    'C#': 'Db',
    'D#': 'Eb',
    'G#': 'Ab',
    'A#': 'Bb'
  };
  return majorMap[clean] || clean || 'C';
}

export function normalizeSmartKeyRoot(rawRoot: string): string {
  return normalizeCanonicalRoot(rawRoot);
}

export function isSmartFlatKey(root: string, qualityOrScale?: string): boolean {
  const clean = String(root || 'C').trim().replace(/♭/g, 'b').replace(/♯/g, '#');
  const q = (qualityOrScale || '').trim();
  const rootHasMinorSuffix = /^[A-G][#b]?m$/.test(clean);
  const baseRoot = rootHasMinorSuffix ? clean.slice(0, -1) : clean;
  const isMinor = rootHasMinorSuffix || MINOR_QUALITIES_AND_MODES.has(q);

  if (isMinor) {
    if (SHARP_MINOR_ROOTS.has(baseRoot)) {
      return false;
    }
    if (['F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb', 'Cb', 'C', 'D', 'G', 'A#'].includes(baseRoot)) {
      return true;
    }
    if (baseRoot === 'A') {
      return FLAT_BEARING_DEFAULT_QUALITIES.has(q);
    }
    return false;
  }

  // Always prefer flats for standard flat major keys and unnatural sharp major keys (A#, D#, G#, C#)
  if (['F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb', 'Cb', 'A#', 'D#', 'G#', 'C#'].includes(baseRoot)) {
    return true;
  }

  // On natural C, dominant/mixolydian/diminished/flat-mode contexts spell with flats (Bb, Eb, Ab)
  if (baseRoot === 'C' && FLAT_BEARING_DEFAULT_QUALITIES.has(q)) {
    return true;
  }

  // On G, D, A, E, B, F#, phrygian/locrian/dim contexts carry flats except standard major/dom
  if (['dim', 'dim7', 'm7b5', 'phrygian', 'locrian', '7alt', '7b5', '7b9', '7b13'].includes(q) && baseRoot === 'G') {
    return true;
  }

  return false;
}

export function getSmartKeySignatureMeta(root: string, qualityOrScale?: string): SmartKeySignatureMeta {
  const norm = normalizeCanonicalRoot(root, qualityOrScale);
  const base = SMART_KEY_SIGNATURES[root] || SMART_KEY_SIGNATURES[norm] || SMART_KEY_SIGNATURES.C;
  const preferFlats = isSmartFlatKey(root, qualityOrScale);
  if (preferFlats && !base.preferFlats) {
    return {
      ...base,
      preferFlats: true,
      accidentalSymbol: 'b',
      signatureBadge: 'Flat Mode',
      description: `${norm} (${qualityOrScale || 'Flat Mode'} — Spelled with Flats)`
    };
  }
  return base;
}

export function getNoteSpellingArrayForKey(keyRoot: string, qualityOrScale?: string): string[] {
  return isSmartFlatKey(keyRoot, qualityOrScale) ? CHROMATIC_FLAT : CHROMATIC_SHARP;
}

export function spellPitchClassForKey(pc: number, keyRoot: string, qualityOrScale?: string): string {
  const normPc = ((pc % 12) + 12) % 12;
  return getNoteSpellingArrayForKey(keyRoot, qualityOrScale)[normPc];
}

export function spellMidiForKey(
  midi: number,
  keyRoot: string,
  qualityOrScale?: string,
  includeOctave = false
): string {
  const name = spellPitchClassForKey(midi, keyRoot, qualityOrScale);
  if (!includeOctave) return name;
  return `${name}${Math.floor(midi / 12) - 1}`;
}

export function getChromaticScaleForKey(keyRoot?: string, qualityOrScale?: string): string[] {
  if (keyRoot !== undefined) {
    return isSmartFlatKey(keyRoot, qualityOrScale) ? CHROMATIC_FLAT : CHROMATIC_SMART;
  }
  return Note.globalPreferFlats ? CHROMATIC_FLAT : CHROMATIC_SMART;
}

export const FRET_MARKERS = [3, 5, 7, 9, 12, 15, 17, 19, 21, 24];

export const SUIT_INLAY_MAP: Record<number, { symbol: string; dotSymbol: string; color: string; name: string }> = {
  3:  { symbol: '♦', dotSymbol: '●', color: 'text-rose-500', name: 'Diamond' },
  5:  { symbol: '♠', dotSymbol: '●', color: 'text-amber-200/90', name: 'Spade' },
  7:  { symbol: '♣', dotSymbol: '●', color: 'text-emerald-400', name: 'Club' },
  9:  { symbol: '♥', dotSymbol: '●', color: 'text-rose-500', name: 'Heart' },
  12: { symbol: '♠♠', dotSymbol: '●●', color: 'text-amber-300', name: 'Double Octave Spades' },
  15: { symbol: '♦', dotSymbol: '●', color: 'text-rose-500', name: 'Upper Diamond' },
  17: { symbol: '♠', dotSymbol: '●', color: 'text-amber-200/90', name: 'Upper Spade' },
  19: { symbol: '♣', dotSymbol: '●', color: 'text-emerald-400', name: 'Upper Club' },
  21: { symbol: '♥', dotSymbol: '●', color: 'text-rose-500', name: 'Upper Heart' },
  24: { symbol: '♠♠', dotSymbol: '●●', color: 'text-amber-300', name: 'Double Octave Spades' }
};

export const INTERVAL_MAP: Record<number, string> = {
  0: 'R', 1: 'b9', 2: 'M2', 3: 'm3', 4: 'M3', 5: 'P4',
  6: 'd5', 7: 'P5', 8: 'A5', 9: 'M6', 10: 'm7', 11: 'M7'
};

export const FUNCTION_NAMES: Record<string, string> = {
  'R': 'Root', 'b9': 'Flat 9th', 'm2': 'Minor 2nd', 'M2': 'Major 2nd', 'M9': 'Major 9th',
  's9': 'Sharp 9th', 'm3': 'Minor 3rd', 'M3': 'Major 3rd', 'P4': 'Perfect 4th',
  'P11': 'Perfect 11th', 's11': 'Sharp 11th', 'd5': 'Flat 5th', 'P5': 'Perfect 5th',
  'A5': 'Augmented 5th', 'm6': 'Minor 6th', 'b13': 'Flat 13th', 'M6': 'Major 6th', 'M13': 'Major 13th',
  'd7': 'Diminished 7th', 'm7': 'Minor 7th', 'M7': 'Major 7th', 'BASS': 'Slash Bass',
  '2°': 'Dim Passing 2nd', '4°': 'Dim Passing 4th', 'b6°': 'Dim Passing ♭6th', '7°': 'Dim Passing 7th'
};

export const DURATION_DEFS: Record<string, { beats: number; code: string; symbol: string; restSymbol: string; label: string }> = {
  'w':  { beats: 4.0,  code: 'W', symbol: '𝅝', restSymbol: '𝄻', label: 'Whole' },
  'h':  { beats: 2.0,  code: 'H', symbol: '𝅗𝅥', restSymbol: '𝄼', label: 'Half' },
  'q':  { beats: 1.0,  code: 'Q', symbol: '♩', restSymbol: '𝄽', label: 'Quarter' },
  '8':  { beats: 0.5,  code: 'E', symbol: '♪', restSymbol: '𝄾', label: 'Eighth' },
  '16': { beats: 0.25, code: 'S', symbol: '♬', restSymbol: '𝄿', label: 'Sixteenth' }
};

export const CHORD_TYPES: Record<string, { name: string; symbol: string }> = {
  M: { name: 'Major Triad', symbol: '' },
  m: { name: 'Minor Triad', symbol: 'm' },
  dom7: { name: 'Dominant 7th', symbol: '7' },
  M7: { name: 'Major 7th', symbol: 'Maj7' },
  m7: { name: 'Minor 7th', symbol: 'm7' },
  '6': { name: 'Major 6th', symbol: '6' },
  m6: { name: 'Minor 6th', symbol: 'm6' },
  '6/9': { name: 'Major 6/9', symbol: '6/9' },
  'm6/9': { name: 'Minor 6/9', symbol: 'm6/9' },
  dom9: { name: 'Dominant 9th', symbol: '9' },
  maj9: { name: 'Major 9th', symbol: 'Maj9' },
  m9: { name: 'Minor 9th', symbol: 'm9' },
  m11: { name: 'Minor 11th', symbol: 'm11' },
  dom13: { name: 'Dominant 13th', symbol: '13' },
  maj13: { name: 'Major 13th', symbol: 'Maj13' },
  m13: { name: 'Minor 13th', symbol: 'm13' },
  m7b5: { name: 'Half-Diminished (m7♭5)', symbol: 'm7♭5' },
  dim7: { name: 'Diminished 7th (°7)', symbol: '°7' },
  dim: { name: 'Diminished Triad', symbol: '°' },
  aug: { name: 'Augmented Triad (+)', symbol: '+' },
  'm(maj7)': { name: 'Minor-Major 7th', symbol: 'm(Maj7)' },
  '7sus4': { name: 'Dominant 7sus4', symbol: '7sus4' },
  '13sus4': { name: 'Dominant 13sus4', symbol: '13sus4' },
  maj7s11: { name: 'Major 7th ♯11 (Lydian)', symbol: 'Maj7♯11' },
  maj7s5: { name: 'Major 7th ♯5', symbol: 'Maj7♯5' },
  '7b5': { name: 'Dominant 7♭5', symbol: '7♭5' },
  '7s5': { name: 'Dominant 7♯5', symbol: '7♯5' },
  '7b9': { name: 'Dominant 7♭9', symbol: '7♭9' },
  '7s9': { name: 'Dominant 7♯9', symbol: '7♯9' },
  '7s11': { name: 'Dominant 7♯11 (Lydian Dom)', symbol: '7♯11' },
  '7b13': { name: 'Dominant 7♭13', symbol: '7♭13' },
  '7alt': { name: 'Altered Dominant (7alt)', symbol: '7alt' },
  add9: { name: 'Major Add9', symbol: 'add9' },
  'm(add9)': { name: 'Minor Add9', symbol: 'm(add9)' },
  sus4: { name: 'Suspended 4th', symbol: 'sus4' },
  sus2: { name: 'Suspended 2nd', symbol: 'sus2' },
  '9sus4': { name: 'Dominant 9sus4', symbol: '9sus4' }
};

export const PROGRESSION_CHORD_QUALITIES: string[] = Object.keys(CHORD_TYPES);

export const CHORD_FORMULAS: Record<string, { formula: string; intervals: string[] }> = {
  M: { formula: '1 – 3 – 5', intervals: ['1', '3', '5'] },
  m: { formula: '1 – ♭3 – 5', intervals: ['1', '♭3', '5'] },
  dom7: { formula: '1 – 3 – 5 – ♭7', intervals: ['1', '3', '5', '♭7'] },
  M7: { formula: '1 – 3 – 5 – 7', intervals: ['1', '3', '5', '7'] },
  m7: { formula: '1 – ♭3 – 5 – ♭7', intervals: ['1', '♭3', '5', '♭7'] },
  '6': { formula: '1 – 3 – 5 – 6', intervals: ['1', '3', '5', '6'] },
  m6: { formula: '1 – ♭3 – 5 – 6', intervals: ['1', '♭3', '5', '6'] },
  '6/9': { formula: '1 – 3 – 5 – 6 – 9', intervals: ['1', '3', '5', '6', '9'] },
  'm6/9': { formula: '1 – ♭3 – 5 – 6 – 9', intervals: ['1', '♭3', '5', '6', '9'] },
  dom9: { formula: '1 – 3 – 5 – ♭7 – 9', intervals: ['1', '3', '5', '♭7', '9'] },
  maj9: { formula: '1 – 3 – 5 – 7 – 9', intervals: ['1', '3', '5', '7', '9'] },
  m9: { formula: '1 – ♭3 – 5 – ♭7 – 9', intervals: ['1', '♭3', '5', '♭7', '9'] },
  m11: { formula: '1 – ♭3 – 5 – ♭7 – 9 – 11', intervals: ['1', '♭3', '5', '♭7', '9', '11'] },
  dom13: { formula: '1 – 3 – 5 – ♭7 – 9 – 13', intervals: ['1', '3', '5', '♭7', '9', '13'] },
  maj13: { formula: '1 – 3 – 5 – 7 – 9 – 13', intervals: ['1', '3', '5', '7', '9', '13'] },
  m13: { formula: '1 – ♭3 – 5 – ♭7 – 9 – 13', intervals: ['1', '♭3', '5', '♭7', '9', '13'] },
  m7b5: { formula: '1 – ♭3 – ♭5 – ♭7', intervals: ['1', '♭3', '♭5', '♭7'] },
  dim7: { formula: '1 – ♭3 – ♭5 – °7', intervals: ['1', '♭3', '♭5', '°7'] },
  dim: { formula: '1 – ♭3 – ♭5', intervals: ['1', '♭3', '♭5'] },
  aug: { formula: '1 – 3 – ♯5', intervals: ['1', '3', '♯5'] },
  'm(maj7)': { formula: '1 – ♭3 – 5 – 7', intervals: ['1', '♭3', '5', '7'] },
  '7sus4': { formula: '1 – 4 – 5 – ♭7', intervals: ['1', '4', '5', '♭7'] },
  '9sus4': { formula: '1 – 4 – 5 – ♭7 – 9', intervals: ['1', '4', '5', '♭7', '9'] },
  '13sus4': { formula: '1 – 4 – 5 – ♭7 – 9 – 13', intervals: ['1', '4', '5', '♭7', '9', '13'] },
  maj7s11: { formula: '1 – 3 – 5 – 7 – ♯11', intervals: ['1', '3', '5', '7', '♯11'] },
  maj7s5: { formula: '1 – 3 – ♯5 – 7', intervals: ['1', '3', '♯5', '7'] },
  '7b5': { formula: '1 – 3 – ♭5 – ♭7', intervals: ['1', '3', '♭5', '♭7'] },
  '7s5': { formula: '1 – 3 – ♯5 – ♭7', intervals: ['1', '3', '♯5', '♭7'] },
  '7b9': { formula: '1 – 3 – 5 – ♭7 – ♭9', intervals: ['1', '3', '5', '♭7', '♭9'] },
  '7s9': { formula: '1 – 3 – 5 – ♭7 – ♯9', intervals: ['1', '3', '5', '♭7', '♯9'] },
  '7s11': { formula: '1 – 3 – 5 – ♭7 – ♯11', intervals: ['1', '3', '5', '♭7', '♯11'] },
  '7b13': { formula: '1 – 3 – 5 – ♭7 – ♭13', intervals: ['1', '3', '5', '♭7', '♭13'] },
  '7alt': { formula: '1 – 3 – ♭7 – ♭9/♯9 – ♭5/♯5', intervals: ['1', '3', '♭7', '♭9/♯9', '♭5/♯5'] },
  add9: { formula: '1 – 3 – 5 – 9', intervals: ['1', '3', '5', '9'] },
  'm(add9)': { formula: '1 – ♭3 – 5 – 9', intervals: ['1', '♭3', '5', '9'] },
  sus4: { formula: '1 – 4 – 5', intervals: ['1', '4', '5'] },
  sus2: { formula: '1 – 2 – 5', intervals: ['1', '2', '5'] }
};

export const BARRY_HARRIS_SCALES = {
  bhMajor6Dim: {
    name: 'Barry Harris Major 6th Diminished',
    group: 'Bebop & Barry Harris 6th-Dim',
    semitones: [0, 2, 4, 5, 7, 8, 9, 11],
    degrees: ['1', '2', '3', '4', '5', 'b6', '6', '7'],
    roles: ['R', '2°', 'M3', '4°', 'P5', 'b6°', 'M6', '7°'],
    description: 'Interlocks I6 (1-3-5-6) and vii°7 (2-4-b6-7) into an 8-note continuous chord-scale'
  },
  bhMinor6Dim: {
    name: 'Barry Harris Minor 6th Diminished',
    group: 'Bebop & Barry Harris 6th-Dim',
    semitones: [0, 2, 3, 5, 7, 8, 9, 11],
    degrees: ['1', '2', 'b3', '4', '5', 'b6', '6', '7'],
    roles: ['R', '2°', 'm3', '4°', 'P5', 'b6°', 'M6', '7°'],
    description: 'Interlocks Im6 (1-b3-5-6) and vii°7 (2-4-b6-7) into an 8-note minor chord-scale'
  },
  bhDom7Dim: {
    name: 'Barry Harris Dominant 7th Diminished',
    group: 'Bebop & Barry Harris 6th-Dim',
    semitones: [0, 2, 4, 5, 7, 8, 10, 11],
    degrees: ['1', '2', '3', '4', '5', 'b6', 'b7', '7'],
    roles: ['R', '2°', 'M3', '4°', 'P5', 'b6°', 'm7', '7°'],
    description: 'Interlocks I7 (1-3-5-b7) and vii°7 (2-4-b6-7) into an 8-note dominant chord-scale'
  }
} as const;

export const SCALE_FORMULAS: Record<string, string> = {
  ionian: '1 – 2 – 3 – 4 – 5 – 6 – 7',
  mixolydian: '1 – 2 – 3 – 4 – 5 – 6 – ♭7',
  dorian: '1 – 2 – ♭3 – 4 – 5 – 6 – ♭7',
  aeolian: '1 – 2 – ♭3 – 4 – 5 – ♭6 – ♭7',
  bhMajor6Dim: '1 – 2 – 3 – 4 – 5 – ♭6 – 6 – 7',
  bhMinor6Dim: '1 – 2 – ♭3 – 4 – 5 – ♭6 – 6 – 7',
  bhDom7Dim: '1 – 2 – 3 – 4 – 5 – ♭6 – ♭7 – 7',
  bebopDominant: '1 – 2 – 3 – 4 – 5 – 6 – ♭7 – 7',
  bebopMajor: '1 – 2 – 3 – 4 – 5 – ♭6 – 6 – 7',
  majorPentatonic: '1 – 2 – 3 – 5 – 6',
  dominantPentatonic: '1 – 2 – 3 – 5 – ♭7',
  minorPentatonic: '1 – ♭3 – 4 – 5 – ♭7',
  minor6Pentatonic: '1 – ♭3 – 4 – 5 – 6',
  countryBlues: '1 – 2 – ♭3 – 3 – 5 – 6',
  blues: '1 – ♭3 – 4 – ♭5 – 5 – ♭7',
  lydian: '1 – 2 – 3 – ♯4 – 5 – 6 – 7',
  lydianDominant: '1 – 2 – 3 – ♯4 – 5 – 6 – ♭7',
  melodicMinor: '1 – 2 – ♭3 – 4 – 5 – 6 – 7',
  harmonicMinor: '1 – 2 – ♭3 – 4 – 5 – ♭6 – 7',
  altered: '1 – ♭2 – ♯2 – 3 – ♭5 – ♯5 – ♭7',
  halfWholeDim: '1 – ♭2 – ♯2 – 3 – ♯4 – 5 – 6 – ♭7',
  wholeHalfDim: '1 – 2 – ♭3 – 4 – ♭5 – ♭6 – 6 – 7',
  wholeTone: '1 – 2 – 3 – ♯4 – ♯5 – ♭7',
  phrygian: '1 – ♭2 – ♭3 – 4 – 5 – ♭6 – ♭7',
  phrygianDominant: '1 – ♭2 – 3 – 4 – 5 – ♭6 – ♭7',
  locrian: '1 – ♭2 – ♭3 – 4 – ♭5 – ♭6 – ♭7',
  locrianS2: '1 – 2 – ♭3 – 4 – ♭5 – ♭6 – ♭7',
  dorianB2: '1 – ♭2 – ♭3 – 4 – 5 – 6 – ♭7',
  lydianAugmented: '1 – 2 – 3 – ♯4 – ♯5 – 6 – 7',
  mixolydianB6: '1 – 2 – 3 – 4 – 5 – ♭6 – ♭7',
  harmonicMajor: '1 – 2 – 3 – 4 – 5 – ♭6 – 7'
};

export const QUICK_SCALE_PILLS: { id: string; label: string; formula: string; tip: string }[] = [
  { id: 'ionian', label: 'Major', formula: '1 – 2 – 3 – 4 – 5 – 6 – 7', tip: 'Major (Ionian) Scale (1 – 2 – 3 – 4 – 5 – 6 – 7)' },
  { id: 'majorPentatonic', label: 'Maj Pent', formula: '1 – 2 – 3 – 5 – 6', tip: 'Major Pentatonic Scale (1 – 2 – 3 – 5 – 6 — Country & Swing staple)' },
  { id: 'minorPentatonic', label: 'Min Pent', formula: '1 – ♭3 – 4 – 5 – ♭7', tip: 'Minor Pentatonic Scale (1 – ♭3 – 4 – 5 – ♭7)' },
  { id: 'mixolydian', label: 'Mixolydian', formula: '1 – 2 – 3 – 4 – 5 – 6 – ♭7', tip: 'Mixolydian Dominant 7th Scale (1 – 2 – 3 – 4 – 5 – 6 – ♭7)' },
  { id: 'blues', label: 'Blues', formula: '1 – ♭3 – 4 – ♭5 – 5 – ♭7', tip: 'Blues Hexatonic Scale (1 – ♭3 – 4 – ♭5 – 5 – ♭7)' },
  { id: 'dorian', label: 'Dorian', formula: '1 – 2 – ♭3 – 4 – 5 – 6 – ♭7', tip: 'Dorian Minor Scale (1 – 2 – ♭3 – 4 – 5 – 6 – ♭7)' }
];

export function isDominantFamilyScale(activeScaleKey: string): boolean {
  const dominantKeys = new Set([
    'bhDom7Dim',
    'mixolydian',
    'bebopDominant',
    'lydianDominant',
    'blues',
    'countryBlues',
    'phrygianDominant',
    'mixolydianB6',
    'altered',
    'halfWholeDim'
  ]);
  return dominantKeys.has(activeScaleKey);
}

export function resolveBarryHarrisScaleVariant(activeScaleKey: string): 'bhMinor6Dim' | 'bhDom7Dim' | 'bhMajor6Dim' {
  const minorKeys = new Set([
    'bhMinor6Dim',
    'dorian',
    'aeolian',
    'melodicMinor',
    'harmonicMinor',
    'minorPentatonic',
    'dorianB2',
    'locrian',
    'locrianS2',
    'phrygian'
  ]);
  if (minorKeys.has(activeScaleKey)) return 'bhMinor6Dim';
  if (isDominantFamilyScale(activeScaleKey)) return 'bhDom7Dim';
  return 'bhMajor6Dim';
}

export type FullNeckSkeletonPresetId = 'all' | 'triad' | 'seventh' | 'pentatonic' | 'guideTones' | 'colorTones';

export interface FullNeckSkeletonPreset {
  id: FullNeckSkeletonPresetId;
  label: string;
  shortLabel: string;
  roles: string[] | null;
  description: string;
  match: (role: string) => boolean;
}

export const FULL_NECK_SKELETON_PRESETS: FullNeckSkeletonPreset[] = [
  {
    id: 'all',
    label: 'All Scale Notes',
    shortLabel: 'All Notes',
    roles: null,
    description: 'Show all scale degrees across the 24-fret neck at full brightness',
    match: role => Boolean(role)
  },
  {
    id: 'triad',
    label: 'Triad Skeleton (1–3–5)',
    shortLabel: '1–3–5 Triad',
    roles: ['R', 'M3', 'm3', 'P5', 'd5', 'b5', 'A5', '#5'],
    description: 'Spotlight core Triad Arpeggio tones (Root, 3rd, 5th) across the neck',
    match: role => ['R', 'M3', 'm3', 'P5', 'd5', 'b5', 'A5', '#5'].includes(role)
  },
  {
    id: 'seventh',
    label: '7th Arpeggio (1–3–5–7)',
    shortLabel: '1–3–5–7 Arp',
    roles: ['R', 'M3', 'm3', 'P5', 'd5', 'b5', 'A5', 'M7', 'm7', 'M6', 'd7', 'dim7', '7°'],
    description: 'Spotlight 4-part 7th/6th chord skeleton (1–3–5–7) across the neck',
    match: role => ['R', 'M3', 'm3', 'P5', 'd5', 'b5', 'A5', 'M7', 'm7', 'M6', 'd7', 'dim7', '7°'].includes(role)
  },
  {
    id: 'pentatonic',
    label: 'Pentatonic Core (1–2–3–5–6)',
    shortLabel: 'Pentatonic',
    roles: ['R', 'M2', '2°', 'M3', 'm3', 'P4', '4°', 'P5', 'M6', 'm7'],
    description: 'Spotlight consonant 5-note Pentatonic skeleton inside the active scale',
    match: role => ['R', 'M2', '2°', 'M3', 'm3', 'P4', '4°', 'P5', 'M6', 'm7'].includes(role)
  },
  {
    id: 'guideTones',
    label: 'Guide Tones (3 & 7)',
    shortLabel: 'Guide (3 & 7)',
    roles: ['M3', 'm3', 'M7', 'm7', 'M6', 'd7', 'dim7', '7°'],
    description: 'Isolate harmonic Guide Tones (3rd & 7th/6th) that define chord quality',
    match: role => ['M3', 'm3', 'M7', 'm7', 'M6', 'd7', 'dim7', '7°'].includes(role)
  },
  {
    id: 'colorTones',
    label: 'Color Tones (2/9, 4/11, 6/13)',
    shortLabel: 'Color (9/11/13)',
    roles: ['b9', 'm2', 'M2', '2°', 's9', 'P4', '4°', 's11', 'b6°', 'M6', 'A5'],
    description: 'Isolate upper extension & color tones (9th, 11th, 13th)',
    match: role => ['b9', 'm2', 'M2', '2°', 's9', 'P4', '4°', 's11', 'b6°', 'M6', 'A5'].includes(role)
  }
];

export const SCALE_TYPES: Record<string, { name: string; group?: string }> = {
  ionian: { name: 'Major (Ionian)', group: 'Diatonic & Modes' },
  mixolydian: { name: 'Mixolydian (Dominant 7)', group: 'Diatonic & Modes' },
  dorian: { name: 'Dorian Minor', group: 'Diatonic & Modes' },
  aeolian: { name: 'Natural Minor (Aeolian)', group: 'Diatonic & Modes' },
  bhMajor6Dim: { name: 'Barry Harris Major 6th Diminished', group: 'Bebop & Barry Harris 6th-Dim' },
  bhMinor6Dim: { name: 'Barry Harris Minor 6th Diminished', group: 'Bebop & Barry Harris 6th-Dim' },
  bhDom7Dim: { name: 'Barry Harris Dom7 Diminished', group: 'Bebop & Barry Harris 6th-Dim' },
  bebopDominant: { name: 'Bebop Dominant', group: 'Bebop & Barry Harris 6th-Dim' },
  bebopMajor: { name: 'Bebop Major', group: 'Bebop & Barry Harris 6th-Dim' },
  majorPentatonic: { name: 'Major Pentatonic', group: 'Pentatonic & Blues' },
  dominantPentatonic: { name: 'Dominant Pentatonic (1-2-3-5-b7)', group: 'Pentatonic & Blues' },
  minorPentatonic: { name: 'Minor Pentatonic', group: 'Pentatonic & Blues' },
  minor6Pentatonic: { name: 'Minor 6th Pentatonic (Swing)', group: 'Pentatonic & Blues' },
  countryBlues: { name: 'Country / Hybrid Blues', group: 'Pentatonic & Blues' },
  blues: { name: 'Blues Scale (Hexatonic)', group: 'Pentatonic & Blues' },
  lydian: { name: 'Lydian (♯4)', group: 'Diatonic & Modes' },
  lydianDominant: { name: 'Lydian Dominant (♯4, ♭7)', group: 'Melodic & Harmonic Minor' },
  melodicMinor: { name: 'Jazz Melodic Minor', group: 'Melodic & Harmonic Minor' },
  harmonicMinor: { name: 'Harmonic Minor', group: 'Melodic & Harmonic Minor' },
  altered: { name: 'Altered Dominant (Super Locrian)', group: 'Symmetrical & Altered' },
  halfWholeDim: { name: 'Half-Whole Diminished (Dom7♭9)', group: 'Symmetrical & Altered' },
  wholeHalfDim: { name: 'Whole-Half Diminished (°7)', group: 'Symmetrical & Altered' },
  wholeTone: { name: 'Whole Tone (Augmented)', group: 'Symmetrical & Altered' },
  phrygian: { name: 'Phrygian', group: 'Diatonic & Modes' },
  phrygianDominant: { name: 'Phrygian Dominant', group: 'Melodic & Harmonic Minor' },
  locrian: { name: 'Locrian (m7♭5)', group: 'Diatonic & Modes' },
  locrianS2: { name: 'Locrian ♮2 (Half-Dim)', group: 'Melodic & Harmonic Minor' },
  dorianB2: { name: 'Dorian ♭2', group: 'Melodic & Harmonic Minor' },
  lydianAugmented: { name: 'Lydian Augmented', group: 'Melodic & Harmonic Minor' },
  mixolydianB6: { name: 'Mixolydian ♭6 (Hindu)', group: 'Melodic & Harmonic Minor' },
  harmonicMajor: { name: 'Harmonic Major', group: 'Melodic & Harmonic Minor' }
};

export const SCALE_DISPLAY_NAMES: Record<string, string> = {
  bhMajor6Dim: 'Barry Harris Major 6th Diminished',
  bhMinor6Dim: 'Barry Harris Minor 6th Diminished',
  bhDom7Dim: 'Barry Harris Dom7 Diminished',
  bebopDominant: 'Bebop Dominant',
  bebopMajor: 'Bebop Major',
  ionian: 'Major (Ionian)',
  mixolydian: 'Mixolydian (Dominant 7)',
  dorian: 'Dorian Minor',
  aeolian: 'Natural Minor (Aeolian)',
  lydian: 'Lydian (♯4)',
  phrygian: 'Phrygian',
  locrian: 'Locrian (m7♭5)',
  majorPentatonic: 'Major Pentatonic',
  dominantPentatonic: 'Dominant Pentatonic (1–2–3–5–♭7)',
  minorPentatonic: 'Minor Pentatonic',
  minor6Pentatonic: 'Minor 6th Pentatonic (Western Swing)',
  countryBlues: 'Country / Hybrid Blues',
  blues: 'Blues Scale (Hexatonic)',
  melodicMinor: 'Jazz Melodic Minor',
  harmonicMinor: 'Harmonic Minor',
  harmonicMajor: 'Harmonic Major',
  lydianDominant: 'Lydian Dominant (♯4, ♭7)',
  lydianAugmented: 'Lydian Augmented',
  phrygianDominant: 'Phrygian Dominant',
  dorianB2: 'Dorian ♭2',
  mixolydianB6: 'Mixolydian ♭6 (Hindu)',
  locrianS2: 'Locrian ♮2 (Half-Dim)',
  altered: 'Altered Dominant (Super Locrian)',
  halfWholeDim: 'Half-Whole Diminished (Dom7♭9)',
  wholeHalfDim: 'Whole-Half Diminished (°7)',
  wholeTone: 'Whole Tone (Augmented)'
};

export function getScaleDisplayName(scaleKey: string): string {
  return SCALE_DISPLAY_NAMES[scaleKey] || SCALE_TYPES[scaleKey]?.name || scaleKey;
}


export const SCALE_GROUPS: { group: string; items: { id: string; name: string }[] }[] = [
  {
    group: 'Foundational & Pentatonic',
    items: [
      { id: 'ionian', name: 'Major (Ionian)' },
      { id: 'majorPentatonic', name: 'Major Pentatonic' },
      { id: 'dominantPentatonic', name: 'Dominant Pentatonic (1–2–3–5–♭7)' },
      { id: 'aeolian', name: 'Natural Minor (Aeolian)' },
      { id: 'minorPentatonic', name: 'Minor Pentatonic' },
      { id: 'minor6Pentatonic', name: 'Minor 6th Pentatonic (Western Swing)' },
      { id: 'countryBlues', name: 'Country / Hybrid Blues' },
      { id: 'blues', name: 'Blues Scale (Hexatonic)' }
    ]
  },
  {
    group: 'Core Diatonic Modes',
    items: [
      { id: 'mixolydian', name: 'Mixolydian (Dominant 7)' },
      { id: 'dorian', name: 'Dorian Minor' },
      { id: 'lydian', name: 'Lydian (♯4)' },
      { id: 'phrygian', name: 'Phrygian' },
      { id: 'locrian', name: 'Locrian (m7♭5)' }
    ]
  },
  {
    group: 'Bebop & Barry Harris 6th-Dim',
    items: [
      { id: 'bebopDominant', name: 'Bebop Dominant' },
      { id: 'bebopMajor', name: 'Bebop Major' },
      { id: 'bhMajor6Dim', name: 'Barry Harris Major 6th Diminished' },
      { id: 'bhMinor6Dim', name: 'Barry Harris Minor 6th Diminished' },
      { id: 'bhDom7Dim', name: 'Barry Harris Dom7 Diminished' }
    ]
  },
  {
    group: 'Melodic & Harmonic Minor',
    items: [
      { id: 'melodicMinor', name: 'Jazz Melodic Minor' },
      { id: 'harmonicMinor', name: 'Harmonic Minor' },
      { id: 'lydianDominant', name: 'Lydian Dominant (♯4, ♭7)' },
      { id: 'phrygianDominant', name: 'Phrygian Dominant' },
      { id: 'altered', name: 'Altered Dominant (Super Locrian)' },
      { id: 'locrianS2', name: 'Locrian ♮2 (Half-Dim)' },
      { id: 'dorianB2', name: 'Dorian ♭2' },
      { id: 'lydianAugmented', name: 'Lydian Augmented (♯5)' },
      { id: 'mixolydianB6', name: 'Mixolydian ♭6' },
      { id: 'harmonicMajor', name: 'Harmonic Major' }
    ]
  },
  {
    group: 'Symmetrical & Exotic',
    items: [
      { id: 'halfWholeDim', name: 'Half-Whole Diminished (Dom7♭9)' },
      { id: 'wholeHalfDim', name: 'Whole-Half Diminished (°7)' },
      { id: 'wholeTone', name: 'Whole Tone (Augmented)' }
    ]
  }
];

export interface VoicingTypeSpec {
  id: VoicingTypeId;
  label: string;
  shortBadge: string;
  category: string;
  formula: string;
  description: string;
  environment: string;
}

export const VOICING_TYPE_CATALOG: Record<VoicingTypeId, VoicingTypeSpec> = {
  four_way_close: {
    id: 'four_way_close',
    label: 'Four-Way Close',
    shortBadge: '4-Way Close',
    category: '1. Mechanical (Drop & Close)',
    formula: '1 – 3 – 5 – 7 within 1 Octave',
    description: '4 voices stacked as tightly as possible inside a single octave (Span ≤ 11 semitones).',
    environment: 'Saxophone Soli · C6th Horn Section'
  },
  drop_2: {
    id: 'drop_2',
    label: 'Drop 2',
    shortBadge: 'Drop 2',
    category: '1. Mechanical (Drop & Close)',
    formula: 'Drop 2nd Highest Voice ↓ 1 Oct',
    description: '2nd highest note of a close 4-note voicing dropped 1 octave to the bass; fits 4-string C6/E9 grips.',
    environment: 'Workhorse Pedal Steel & Jazz Guitar'
  },
  drop_3: {
    id: 'drop_3',
    label: 'Drop 3',
    shortBadge: 'Drop 3',
    category: '1. Mechanical (Drop & Close)',
    formula: 'Drop 3rd Highest Voice ↓ 1 Oct',
    description: '3rd highest note dropped 1 octave, separating bass from upper 3-note cluster.',
    environment: 'Skip-String Comping & Walking Bass'
  },
  drop_2_4: {
    id: 'drop_2_4',
    label: 'Drop 2 & 4',
    shortBadge: 'Drop 2&4',
    category: '1. Mechanical (Drop & Close)',
    formula: 'Drop 2nd & 4th Voices ↓ 1 Oct',
    description: 'Both 2nd and 4th voices dropped an octave for wide, lush orchestral spread.',
    environment: 'C6th / U12 Wide Orchestral Pads'
  },
  two_note_shell: {
    id: 'two_note_shell',
    label: 'Two-Note Shell',
    shortBadge: '2-Note Shell',
    category: '2. Functional (Shells & Rootless)',
    formula: 'Guide Tones (3 + 7) or (R + 3/7)',
    description: '2-string essential guide-tone dyad (3rd & 7th/6th or Root & Guide Tone).',
    environment: 'Bebop Comping & Fast Swing Changes'
  },
  three_note_shell: {
    id: 'three_note_shell',
    label: 'Three-Note Shell',
    shortBadge: '3-Note Shell',
    category: '2. Functional (Shells & Rootless)',
    formula: 'Root + 3rd + 7th/6th (No 5th)',
    description: '3-note functional skeleton (Root, 3rd, and 7th/6th) omitting the 5th.',
    environment: 'Freddie Green Swing & Pocket Comping'
  },
  rootless_ab: {
    id: 'rootless_ab',
    label: 'Rootless (A & B)',
    shortBadge: 'Rootless A/B',
    category: '2. Functional (Shells & Rootless)',
    formula: 'Type A: 3–5–7–9 · Type B: 7–9–3–5/13',
    description: 'Bill Evans rootless 3- or 4-note voicings anchored on the 3rd (Type A) or 7th/6th (Type B).',
    environment: 'Combo Playing with Bassist'
  },
  tenth_voicing: {
    id: 'tenth_voicing',
    label: '10th Voicings',
    shortBadge: '10th Spread',
    category: '2. Functional (Shells & Rootless)',
    formula: 'Root + 3rd Displaced ↑ 1 Oct (15–16 st)',
    description: 'Bass note paired with the 3rd placed a compound 10th (15–16 semitones) above.',
    environment: 'Solo Ballad Steel & Stride Foundations'
  },
  quartal: {
    id: 'quartal',
    label: 'Quartal',
    shortBadge: 'Quartal (4ths)',
    category: '3. Interval Stacking (4ths, 5ths & Clusters)',
    formula: 'Stacked 4ths (5–6 st between voices)',
    description: 'Voices stacked primarily in Perfect and Augmented 4ths (McCoy Tyner modal sound).',
    environment: 'Modal Jazz, Sus4 & Modern C6th'
  },
  quintal: {
    id: 'quintal',
    label: 'Quintal',
    shortBadge: 'Quintal (5ths)',
    category: '3. Interval Stacking (4ths, 5ths & Clusters)',
    formula: 'Stacked Perfect 5ths (7 st)',
    description: 'Wide open voicings built in stacked 5ths across wide string skips.',
    environment: 'Cinematic Ambient & Open Americana'
  },
  clusters: {
    id: 'clusters',
    label: 'Clusters ("Mu" Chords)',
    shortBadge: 'Cluster / Mu',
    category: '3. Interval Stacking (4ths, 5ths & Clusters)',
    formula: 'Adjacent 2nds (1–2 st Rub)',
    description: 'Contains at least one major or minor 2nd (1–2 semitone) harmonic rub between adjacent voices.',
    environment: 'Steely Dan "Mu" Major & E9 Open Chimes'
  },
  so_what: {
    id: 'so_what',
    label: '"So What" Voicing',
    shortBadge: '"So What"',
    category: '3. Interval Stacking (4ths, 5ths & Clusters)',
    formula: '4th + 4th + 4th + Maj 3rd on Top',
    description: 'Bill Evans / Miles Davis 5-note modal voicing (or 4-note C6th sub-grab of three 4ths + Major 3rd).',
    environment: 'Dorian Minor & C6th Modal Vamps'
  },
  upper_structures: {
    id: 'upper_structures',
    label: 'Upper Structures (UST)',
    shortBadge: 'Upper Struct',
    category: '4. Polyphonic (Upper Structures & Polychords)',
    formula: 'Upper Extension Triad over Guide Tones',
    description: 'Major or Minor triad built on upper tensions (9, ♯11, 13, ♭9, ♯9) over the 3rd/7th tritone.',
    environment: 'Altered Dominants & Lush Big-Band Hits'
  },
  true_polychord: {
    id: 'true_polychord',
    label: 'True Polychord',
    shortBadge: 'Polychord',
    category: '4. Polyphonic (Upper Structures & Polychords)',
    formula: '[Upper Triad] / [Lower Triad]',
    description: 'Two distinct triad planes (e.g. D/C or Bm/C) sounding simultaneously across lower and upper strings.',
    environment: '10-String C6th & 12-String Universal'
  },
  overtone_pyramid: {
    id: 'overtone_pyramid',
    label: 'Overtone / Pyramid',
    shortBadge: 'Pyramid',
    category: '5. Acoustic (Overtone / Pyramid)',
    formula: 'Wide Low Interval → Tight Upper Intervals',
    description: 'Mirrors the natural harmonic series: widest interval at the bottom, progressively tighter toward the top.',
    environment: 'Final Ballad Chords & Cathedral Pads'
  }
};

export const VOICING_CATEGORY_GROUPS: { category: string; items: VoicingTypeSpec[] }[] = [
  {
    category: '1. Mechanical (Drop & Close)',
    items: [
      VOICING_TYPE_CATALOG.four_way_close,
      VOICING_TYPE_CATALOG.drop_2,
      VOICING_TYPE_CATALOG.drop_3,
      VOICING_TYPE_CATALOG.drop_2_4
    ]
  },
  {
    category: '2. Functional (Shells & Rootless)',
    items: [
      VOICING_TYPE_CATALOG.two_note_shell,
      VOICING_TYPE_CATALOG.three_note_shell,
      VOICING_TYPE_CATALOG.rootless_ab,
      VOICING_TYPE_CATALOG.tenth_voicing
    ]
  },
  {
    category: '3. Interval Stacking (4ths, 5ths & Clusters)',
    items: [
      VOICING_TYPE_CATALOG.quartal,
      VOICING_TYPE_CATALOG.quintal,
      VOICING_TYPE_CATALOG.clusters,
      VOICING_TYPE_CATALOG.so_what
    ]
  },
  {
    category: '4. Polyphonic (Upper Structures & Polychords)',
    items: [
      VOICING_TYPE_CATALOG.upper_structures,
      VOICING_TYPE_CATALOG.true_polychord
    ]
  },
  {
    category: '5. Acoustic (Overtone / Pyramid)',
    items: [VOICING_TYPE_CATALOG.overtone_pyramid]
  }
];

export const QUICK_VOICING_PILLS: { id: GrabFilter; label: string; title: string }[] = [
  { id: 'all', label: 'All', title: 'Show all playable grips across the neck' },
  { id: 'drop_2', label: 'Drop 2', title: 'Drop 2 workhorse 4-note voicings' },
  { id: 'three_note_shell', label: '3-Note Shell', title: 'Root + 3rd + 7th/6th functional shells' },
  { id: 'rootless_ab', label: 'Rootless A/B', title: 'Bill Evans Type A (3rd in bass) & Type B (7th/6th in bass) rootless voicings' },
  { id: 'four_way_close', label: '4-Way Close', title: '4 voices stacked tightly within 1 octave' },
  { id: 'quartal', label: 'Quartal', title: 'McCoy Tyner stacked 4ths voicings' },
  { id: '3', label: 'Triads (3v)', title: 'Compact 3-string triad & shell grabs' }
];

export function getRealisticFretWidths(maxFret = 24): number[] {
  const widths = [54]; // Fret 0 (Nut)
  for (let f = 1; f <= maxFret; f++) {
    const w = Math.max(38, Math.round(64 * Math.pow(0.974, f - 1)));
    widths.push(w);
  }
  return widths;
}

export class Note implements NoteLike {
  static globalPreferFlats = false;

  static setGlobalPreferFlats(preferFlats: boolean): void {
    Note.globalPreferFlats = Boolean(preferFlats);
  }

  num: number;
  name: string;

  constructor(nameOrMidi: string | number) {
    if (typeof nameOrMidi === 'string') {
      this.num = Note.parseToMidi(nameOrMidi);
      this.name = Note.midiToName(this.num);
    } else if (typeof nameOrMidi === 'number' && !isNaN(nameOrMidi)) {
      this.num = Math.round(nameOrMidi);
      this.name = Note.midiToName(this.num);
    } else {
      this.num = 48;
      this.name = 'C3';
    }
  }

  static parseToMidi(str: string): number {
    const match = String(str).trim().match(/^([A-Ga-g])([#b♯♭]*)(-?\d+)?$/);
    if (!match) return 48;
    const baseMap: Record<string, number> = { C: 12, D: 14, E: 16, F: 17, G: 19, A: 21, B: 23 };
    const letter = match[1].toUpperCase();
    const acc = match[2] || '';
    const oct = match[3] !== undefined ? parseInt(match[3], 10) : 3;
    let offset = 0;
    for (const ch of acc) {
      if (ch === '#' || ch === '♯') offset++;
      else if (ch === 'b' || ch === '♭') offset--;
    }
    return baseMap[letter] + oct * 12 + offset;
  }

  static midiToSharpName(midi: number): string {
    return CHROMATIC_SHARP[((midi % 12) + 12) % 12] + (Math.floor(midi / 12) - 1);
  }

  static midiToName(midi: number, preferFlats = Note.globalPreferFlats): string {
    const scale = preferFlats ? CHROMATIC_FLAT : CHROMATIC_SHARP;
    return scale[((midi % 12) + 12) % 12] + (Math.floor(midi / 12) - 1);
  }

  static formatNoteString(rawNoteStr: string, preferFlats = Note.globalPreferFlats): string {
    const n = new Note(rawNoteStr);
    const hasOctave = /-?\d+$/.test(String(rawNoteStr).trim());
    return hasOctave ? n.getNameWithOctave(preferFlats) : n.getName(preferFlats);
  }

  static pitchClassFromName(name: string): number {
    return ((Note.parseToMidi(name + '3') % 12) + 12) % 12;
  }

  getPitchClass(): number {
    return ((this.num % 12) + 12) % 12;
  }

  addHalfSteps(steps: number): Note {
    return new Note(this.num + steps);
  }

  equalIgnoreOctave(other: NoteLike | null | undefined): boolean {
    return other ? this.getPitchClass() === other.getPitchClass() : false;
  }

  getName(preferFlats = Note.globalPreferFlats): string {
    const pc = this.getPitchClass();
    return preferFlats ? CHROMATIC_FLAT[pc] : CHROMATIC_SHARP[pc];
  }

  getNameWithOctave(preferFlats = Note.globalPreferFlats): string {
    return this.getName(preferFlats) + (Math.floor(this.num / 12) - 1);
  }

  getFrequency(centOffset = 0): number {
    return 440 * Math.pow(2, (this.num - 69 + centOffset / 100) / 12);
  }

  getInterval(rootNote: NoteLike): string {
    const diff = (((this.num - rootNote.num) % 12) + 12) % 12;
    return INTERVAL_MAP[diff] || 'R';
  }
}

export class PedalSteelGuitar {
  copedentData: CopedentData;
  exclusivityRules: ExclusivityRules;
  notes: string[];
  stringNames: string[];
  pedals: Record<string, number[]> = {};
  allMechanisms: string[] = [];
  splits: any[] = [];
  actuated: Record<string, boolean> = {};
  actuatedStringData: NoteCellData[] = [];

  constructor(copedentData: CopedentData, exclusivityRules?: ExclusivityRules) {
    this.copedentData = JSON.parse(JSON.stringify(copedentData));
    this.exclusivityRules = JSON.parse(JSON.stringify(exclusivityRules || {}));
    this.notes = this.copedentData.openStrings;
    this.stringNames = this.notes.map((_, idx) => String(idx + 1));
    const rawMechs = this.copedentData.mechanisms || {};
    const rawSplits = this.copedentData.splits || [];

    const halfStopMap: Record<string, any[]> = {};
    rawSplits.forEach(sp => {
      if (sp.type === 'halfStop' && sp.mechanism) {
        if (!halfStopMap[sp.mechanism]) halfStopMap[sp.mechanism] = [];
        halfStopMap[sp.mechanism].push(sp);
      }
    });

    Object.keys(rawMechs).forEach(mKey => {
      if (halfStopMap[mKey]) {
        const fullArr = [...rawMechs[mKey]];
        const halfArr = fullArr.map((_, idx) => {
          const hs = halfStopMap[mKey].find(s => (s.string !== undefined ? s.string - 1 : s.stringIndex) === idx);
          if (hs) return hs.semitones || 0;
          return 0;
        });
        const halfK = `${mKey}_Half`;
        const fullK = `${mKey}_Full`;
        this.pedals[halfK] = halfArr;
        this.pedals[fullK] = fullArr;
        const baseExcl = this.exclusivityRules[mKey] || [];
        this.exclusivityRules[halfK] = Array.from(
          new Set([...(this.exclusivityRules[halfK] || []), ...baseExcl, fullK])
        );
        this.exclusivityRules[fullK] = Array.from(
          new Set([...(this.exclusivityRules[fullK] || []), ...baseExcl, halfK])
        );
      } else {
        this.pedals[mKey] = [...rawMechs[mKey]];
      }
    });

    // Ensure any explicit <Base>_Half and <Base>_Full pairs are mutually exclusive
    Object.keys(this.pedals).forEach(k => {
      const m = k.match(/^(.*)_Half$/i);
      if (m) {
        const base = m[1];
        const fk = `${base}_Full`;
        if (this.pedals[fk]) {
          this.exclusivityRules[k] = Array.from(new Set([...(this.exclusivityRules[k] || []), fk]));
          this.exclusivityRules[fk] = Array.from(new Set([...(this.exclusivityRules[fk] || []), k]));
        }
      }
    });

    this.allMechanisms = Object.keys(this.pedals);
    this.splits = rawSplits;
    this.actuated = {};
    this.resetStrings();
  }

  resetStrings() {
    this.actuated = {};
    this.rebuildStrings();
  }

  applyActuatedState(actuatedMap: Record<string, boolean>) {
    this.actuated = { ...actuatedMap };
    this.rebuildStrings();
  }

  rebuildStrings() {
    this.actuatedStringData = this.notes.map((openStr, i) => {
      if (!openStr) return { note: null, openFretNote: null, delta: 0, isOutOfTune: false };
      let maxRaise = 0;
      let maxLower = 0;
      let raiseMech: string | null = null;
      let lowerMech: string | null = null;

      for (const mech in this.actuated) {
        if (this.actuated[mech] && this.pedals[mech]) {
          let delta = this.pedals[mech][i] || 0;
          if (delta > 0 && i === 3) {
            const neutralSplit = this.splits.find(s => {
              const sIdx = s.stringIndex !== undefined ? s.stringIndex : (s.string !== undefined ? s.string - 1 : -1);
              if (sIdx !== i) return false;
              const pair = s.mechanisms || [s.mech1, s.mech2];
              return pair.includes(mech) && (s.returnToNeutral || s.semitones === 0);
            });
            if (neutralSplit) {
              const pair = neutralSplit.mechanisms || [neutralSplit.mech1, neutralSplit.mech2];
              const partnerMech = pair.find((m: string) => m !== mech);
              if (partnerMech && !this.actuated[partnerMech]) {
                delta = 0;
              }
            }
          }
          if (delta > maxRaise) {
            maxRaise = delta;
            raiseMech = mech;
          } else if (delta < maxLower) {
            maxLower = delta;
            lowerMech = mech;
          }
        }
      }

      let totalDelta = maxRaise + maxLower;
      if (maxRaise > 0 && maxLower < 0 && raiseMech && lowerMech) {
        const baseRaise = raiseMech.replace(/_(Half|Full)$/, '');
        const baseLower = lowerMech.replace(/_(Half|Full)$/, '');
        const customSplit = this.splits.find(s => {
          if (s.type === 'halfStop' || s.type === 'delayedEngagement') return false;
          const sIdx = s.stringIndex !== undefined ? s.stringIndex : (s.string !== undefined ? s.string - 1 : -1);
          if (sIdx !== i) return false;
          const pair = (s.mechanisms || [s.mech1, s.mech2]).filter(Boolean);
          return (
            (pair.includes(raiseMech) || pair.includes(baseRaise)) &&
            (pair.includes(lowerMech) || pair.includes(baseLower))
          );
        });
        if (customSplit && customSplit.semitones !== undefined) {
          totalDelta = customSplit.semitones;
        }
      }

      return {
        openNote: new Note(openStr),
        openFretNote: new Note(openStr),
        note: new Note(openStr).addHalfSteps(totalDelta),
        delta: totalDelta,
        isOutOfTune: false
      };
    });
  }

  computeToggledActuatedState(mech: string): Record<string, boolean> {
    if (!(mech in this.pedals)) return { ...this.actuated };
    const next = { ...this.actuated };
    if (!next[mech]) {
      (this.exclusivityRules[mech] || []).forEach(c => {
        next[c] = false;
      });
    }
    next[mech] = !next[mech];
    return next;
  }

  withActuatedState(actuatedMap: Record<string, boolean>): PedalSteelGuitar {
    const copy = new PedalSteelGuitar(this.copedentData, this.exclusivityRules);
    copy.applyActuatedState(actuatedMap);
    return copy;
  }

  pedalToggle(mech: string) {
    if (!(mech in this.pedals)) return;
    this.applyActuatedState(this.computeToggledActuatedState(mech));
  }

  getNoteAt(stringIdx: number, fret: number): NoteCellData {
    const d = this.actuatedStringData[stringIdx];
    if (!d || !d.note) return { note: null, openFretNote: null, delta: 0, isOutOfTune: false };
    return {
      note: d.note.addHalfSteps(fret),
      openFretNote: (d.openNote as Note).addHalfSteps(fret),
      delta: d.delta,
      isOutOfTune: d.isOutOfTune
    };
  }

  getNotesAt(fret: number): NoteCellData[] {
    return this.actuatedStringData.map((_, i) => this.getNoteAt(i, fret));
  }

  getCopy(): PedalSteelGuitar {
    const c = new PedalSteelGuitar(this.copedentData, this.exclusivityRules);
    c.applyActuatedState(this.actuated);
    return c;
  }
}

export class Chord {
  rootName: string;
  typeName: string;
  type: string;
  bassSpec: string;
  bassFilter: string;
  rootNote: Note;
  tones: { note: Note; type: string }[] = [];
  toneMap: Record<string, Note> = {};
  essentialTones: string[] = [];
  targetBassNote: Note | null = null;
  name: string;

  constructor(root: string, type: string, bassSpec = 'any') {
    this.rootNote = new Note(root + '3');
    const pc = this.rootNote.getPitchClass();
    this.rootName = Note.globalPreferFlats
      ? CHROMATIC_FLAT[pc]
      : normalizeSmartKeyRoot(root);
    this.typeName = type || 'M';
    this.type = this.typeName;
    this.bassSpec = bassSpec || 'any';
    this.bassFilter = this.bassSpec;

    const R = this.rootNote;
    const b9 = R.addHalfSteps(1);
    const M2 = R.addHalfSteps(2);
    const s9 = R.addHalfSteps(3);
    const m3 = R.addHalfSteps(3);
    const M3 = R.addHalfSteps(4);
    const P4 = R.addHalfSteps(5);
    const d5 = R.addHalfSteps(6);
    const P5 = R.addHalfSteps(7);
    const A5 = R.addHalfSteps(8);
    const b13 = R.addHalfSteps(8);
    const M6 = R.addHalfSteps(9);
    const d7 = R.addHalfSteps(9);
    const m7 = R.addHalfSteps(10);
    const M7 = R.addHalfSteps(11);
    const M9 = R.addHalfSteps(14);
    const P11 = R.addHalfSteps(17);
    const s11 = R.addHalfSteps(18);
    const M13 = R.addHalfSteps(21);

    const add = (n: Note, t: string) => {
      this.tones.push({ note: n, type: t });
      this.toneMap[t] = n;
    };

    add(R, 'R');

    switch (type) {
      case 'M':       add(M3,'M3'); add(P5,'P5'); this.essentialTones=['R','M3','P5']; break;
      case 'm':       add(m3,'m3'); add(P5,'P5'); this.essentialTones=['R','m3','P5']; break;
      case 'aug':     add(M3,'M3'); add(A5,'A5'); this.essentialTones=['R','M3','A5']; break;
      case 'dim':     add(m3,'m3'); add(d5,'d5'); this.essentialTones=['R','m3','d5']; break;
      case '6':       add(M3,'M3'); add(P5,'P5'); add(M6,'M6'); this.essentialTones=['R','M3','M6']; break;
      case 'm6':      add(m3,'m3'); add(P5,'P5'); add(M6,'M6'); this.essentialTones=['R','m3','M6']; break;
      case '6/9':     add(M3,'M3'); add(P5,'P5'); add(M6,'M6'); add(M9,'M9'); this.essentialTones=['R','M3','M6','M9']; break;
      case 'm6/9':    add(m3,'m3'); add(P5,'P5'); add(M6,'M6'); add(M9,'M9'); this.essentialTones=['R','m3','M6','M9']; break;
      case 'M7':      add(M3,'M3'); add(P5,'P5'); add(M7,'M7'); this.essentialTones=['R','M3','M7']; break;
      case 'dom7':    add(M3,'M3'); add(P5,'P5'); add(m7,'m7'); this.essentialTones=['R','M3','m7']; break;
      case 'm7':      add(m3,'m3'); add(P5,'P5'); add(m7,'m7'); this.essentialTones=['R','m3','m7']; break;
      case 'm7b5':    add(m3,'m3'); add(d5,'d5'); add(m7,'m7'); this.essentialTones=['R','m3','d5','m7']; break;
      case 'dim7':    add(m3,'m3'); add(d5,'d5'); add(d7,'d7'); this.essentialTones=['R','m3','d5','d7']; break;
      case 'm(maj7)': add(m3,'m3'); add(P5,'P5'); add(M7,'M7'); this.essentialTones=['R','m3','M7']; break;
      case '7sus4':   add(P4,'P4'); add(P5,'P5'); add(m7,'m7'); this.essentialTones=['R','P4','m7']; break;
      case '9sus4':   add(P4,'P4'); add(P5,'P5'); add(m7,'m7'); add(M9,'M9'); this.essentialTones=['R','P4','m7','M9']; break;
      case 'dom9':    add(M3,'M3'); add(P5,'P5'); add(m7,'m7'); add(M9,'M9'); this.essentialTones=['R','M3','m7','M9']; break;
      case 'maj9':    add(M3,'M3'); add(P5,'P5'); add(M7,'M7'); add(M9,'M9'); this.essentialTones=['R','M3','M7','M9']; break;
      case 'm9':      add(m3,'m3'); add(P5,'P5'); add(m7,'m7'); add(M9,'M9'); this.essentialTones=['R','m3','m7','M9']; break;
      case 'm11':     add(m3,'m3'); add(P5,'P5'); add(m7,'m7'); add(M9,'M9'); add(P11,'P11'); this.essentialTones=['R','m3','m7','P11']; break;
      case 'dom13':   add(M3,'M3'); add(P5,'P5'); add(m7,'m7'); add(M9,'M9'); add(M13,'M13'); this.essentialTones=['R','M3','m7','M13']; break;
      case 'maj13':   add(M3,'M3'); add(P5,'P5'); add(M7,'M7'); add(M9,'M9'); add(M13,'M13'); this.essentialTones=['R','M3','M7','M13']; break;
      case 'm13':     add(m3,'m3'); add(P5,'P5'); add(m7,'m7'); add(M9,'M9'); add(M13,'M13'); this.essentialTones=['R','m3','m7','M13']; break;
      case '13sus4':  add(P4,'P4'); add(P5,'P5'); add(m7,'m7'); add(M9,'M9'); add(M13,'M13'); this.essentialTones=['R','P4','m7','M13']; break;
      case 'maj7s11': add(M3,'M3'); add(P5,'P5'); add(M7,'M7'); add(s11,'s11'); this.essentialTones=['R','M3','M7','s11']; break;
      case 'maj7s5':  add(M3,'M3'); add(A5,'A5'); add(M7,'M7'); this.essentialTones=['R','M3','A5','M7']; break;
      case '7b5':     add(M3,'M3'); add(d5,'d5'); add(m7,'m7'); this.essentialTones=['R','M3','d5','m7']; break;
      case '7s5':     add(M3,'M3'); add(A5,'A5'); add(m7,'m7'); this.essentialTones=['R','M3','A5','m7']; break;
      case '7b9':     add(M3,'M3'); add(P5,'P5'); add(m7,'m7'); add(b9,'b9'); this.essentialTones=['R','M3','m7','b9']; break;
      case '7s9':     add(M3,'M3'); add(P5,'P5'); add(m7,'m7'); add(s9,'s9'); this.essentialTones=['R','M3','m7','s9']; break;
      case '7s11':    add(M3,'M3'); add(P5,'P5'); add(m7,'m7'); add(s11,'s11'); this.essentialTones=['R','M3','m7','s11']; break;
      case '7b13':    add(M3,'M3'); add(P5,'P5'); add(m7,'m7'); add(b13,'b13'); this.essentialTones=['R','M3','m7','b13']; break;
      case '7alt':    add(M3,'M3'); add(m7,'m7'); add(b9,'b9'); add(s9,'s9'); add(d5,'d5'); add(A5,'A5'); this.essentialTones=['R','M3','m7']; break;
      case 'add9':    add(M3,'M3'); add(P5,'P5'); add(M9,'M9'); this.essentialTones=['R','M3','M9']; break;
      case 'm(add9)': add(m3,'m3'); add(P5,'P5'); add(M9,'M9'); this.essentialTones=['R','m3','M9']; break;
      case 'sus4':    add(P4,'P4'); add(P5,'P5'); this.essentialTones=['R','P4','P5']; break;
      case 'sus2':    add(M2,'M2'); add(P5,'P5'); this.essentialTones=['R','M2','P5']; break;
      default:        add(M3,'M3'); add(P5,'P5'); this.essentialTones=['R','M3','P5'];
    }

    this.targetBassNote = this.resolveTargetBassNote(this.bassSpec);
    if (this.targetBassNote) {
      const existing = this.tones.find(t => t.note.equalIgnoreOctave(this.targetBassNote));
      if (!existing) {
        add(this.targetBassNote, 'BASS');
        if (!this.essentialTones.includes('BASS')) this.essentialTones.push('BASS');
      } else if (!this.essentialTones.includes(existing.type)) {
        this.essentialTones.push(existing.type);
      }
    }
    this.name = this.buildChordSymbol();
  }

  resolveTargetBassNote(bassSpec: string): Note | null {
    if (!bassSpec || bassSpec === 'any') return null;
    if (bassSpec === 'R') return this.rootNote;
    if (bassSpec === '3') return this.toneMap['M3'] || this.toneMap['m3'] || this.toneMap['P4'] || null;
    if (bassSpec === '5') return this.toneMap['P5'] || this.toneMap['d5'] || this.toneMap['A5'] || null;
    if (bassSpec === '7') return this.toneMap['m7'] || this.toneMap['M7'] || this.toneMap['d7'] || this.toneMap['M6'] || null;
    if (bassSpec.startsWith('note:')) return new Note(bassSpec.slice(5) + '3');
    return null;
  }

  buildChordSymbol(): string {
    const map: Record<string, string> = {
      'M': '', 'm': 'm', 'aug': '+', 'dim': '°', '6': '6', 'M7': 'Maj7', 'dom7': '7', 'm7': 'm7',
      'm7b5': 'm7♭5', 'dim7': '°7', 'm(maj7)': 'm(Maj7)', 'maj9': 'Maj9', 'maj13': 'Maj13',
      'maj7s11': 'Maj7♯11', '6/9': '6/9', 'maj7s5': 'Maj7♯5', 'm9': 'm9', 'm11': 'm11',
      'm13': 'm13', 'm6': 'm6', 'm6/9': 'm6/9', 'dom9': '9', 'dom13': '13', '7sus4': '7sus4',
      '9sus4': '9sus4', '13sus4': '13sus4', '7b5': '7♭5', '7s5': '7♯5', '7b9': '7♭9',
      '7s9': '7♯9', '7s11': '7♯11', '7b13': '7♭13', '7alt': '7alt',
      add9: 'add9', 'm(add9)': 'm(add9)', sus4: 'sus4', sus2: 'sus2'
    };
    let base = this.rootName + (map[this.typeName] !== undefined ? map[this.typeName] : this.typeName);
    if (this.targetBassNote && this.bassSpec !== 'R') {
      base += `/${this.targetBassNote.getName()}`;
    }
    return base;
  }

  contains(noteOrData: any): string | number {
    const n = noteOrData?.note !== undefined ? noteOrData.note : noteOrData;
    if (!n) return 0;
    for (const t of this.tones) {
      if (t.note.equalIgnoreOctave(n)) return t.type;
    }
    return 0;
  }

  getStringMapping(notesData: (NoteCellData | null)[]): (string | number)[] {
    return notesData.map(d => (d && d.note ? this.contains(d) : 0));
  }

  canBeMadeWith(notesArray: (NoteLike | null)[], allowRootless = false): boolean {
    const present = new Set<string>();
    for (const n of notesArray) {
      const t = this.contains(n);
      if (t && typeof t === 'string') present.add(t);
    }
    if (allowRootless && this.tones.length >= 4 && !this.targetBassNote) {
      const nonRootEssentials = this.essentialTones.filter(req => req !== 'R');
      return nonRootEssentials.every(req => present.has(req)) && present.size >= 3;
    }
    return this.essentialTones.every(req => present.has(req));
  }

  evaluateVoicingAtFret(
    notesData: (NoteCellData | null)[],
    mutedSet = new Set<number>(),
    allowRootless = false
  ): any {
    const rawMapping = notesData.map((d, idx) => {
      if (mutedSet.has(idx) || !d || !d.note) return 0;
      return this.contains(d);
    });

    if (!this.targetBassNote) {
      const activeNotes = notesData.filter((d, idx) => rawMapping[idx] && d?.note).map(d => d!.note);
      if (!this.canBeMadeWith(activeNotes, allowRootless)) return null;
      let lowestIdx = -1;
      let lowestMidi = Infinity;
      rawMapping.forEach((t, idx) => {
        if (t && notesData[idx]?.note && notesData[idx]!.note!.num < lowestMidi) {
          lowestMidi = notesData[idx]!.note!.num;
          lowestIdx = idx;
        }
      });
      return {
        strings: rawMapping,
        bassStringIdx: lowestIdx,
        bassMidi: lowestMidi,
        bassToneType: lowestIdx >= 0 ? rawMapping[lowestIdx] : null,
        hasRoot: rawMapping.includes('R'),
        score: 50 + rawMapping.filter(Boolean).length * 10
      };
    }

    const candidates: number[] = [];
    rawMapping.forEach((t, idx) => {
      if (t && notesData[idx]?.note && notesData[idx]!.note!.equalIgnoreOctave(this.targetBassNote)) {
        candidates.push(idx);
      }
    });
    if (!candidates.length) return null;
    candidates.sort((a, b) => notesData[a]!.note!.num - notesData[b]!.note!.num);

    for (const bIdx of candidates) {
      const bassMidi = notesData[bIdx]!.note!.num;
      const trimmed = rawMapping.map((t, idx) => (!t || notesData[idx]!.note!.num < bassMidi) ? 0 : t);
      const upperNotes = notesData.filter((d, idx) => trimmed[idx] && d?.note).map(d => d!.note);
      const activeCount = trimmed.filter(Boolean).length;
      if (activeCount >= 3 && this.canBeMadeWith(upperNotes, allowRootless)) {
        return {
          strings: trimmed,
          bassStringIdx: bIdx,
          bassMidi,
          bassToneType: trimmed[bIdx],
          hasRoot: trimmed.includes('R'),
          score: 50 + activeCount * 10
        };
      }
    }
    return null;
  }

  getAllToneTypes(): string[] {
    return this.tones.map(t => t.type);
  }
}

export class Scale {
  rootName: string;
  type: string;
  typeName: string;
  rootNote: Note;
  tones: { note: Note; type: string }[] = [];

  constructor(root: string, scaleType: string) {
    this.rootNote = new Note(root + '3');
    const pc = this.rootNote.getPitchClass();
    this.rootName =
      Note.globalPreferFlats || isSmartFlatKey(root, scaleType)
        ? CHROMATIC_FLAT[pc]
        : normalizeSmartKeyRoot(root);
    this.type = scaleType;
    this.typeName = getScaleDisplayName(scaleType);
    const R = this.rootNote;
    const b2 = R.addHalfSteps(1);
    const M2 = R.addHalfSteps(2);
    const s2 = R.addHalfSteps(3);
    const m3 = R.addHalfSteps(3);
    const M3 = R.addHalfSteps(4);
    const P4 = R.addHalfSteps(5);
    const s4 = R.addHalfSteps(6);
    const b5 = R.addHalfSteps(6);
    const P5 = R.addHalfSteps(7);
    const s5 = R.addHalfSteps(8);
    const b6 = R.addHalfSteps(8);
    const M6 = R.addHalfSteps(9);
    const d7 = R.addHalfSteps(9);
    const b7 = R.addHalfSteps(10);
    const M7 = R.addHalfSteps(11);

    const add = (n: Note, t: string) => this.tones.push({ note: n, type: t });
    add(R, 'R');

    switch (scaleType) {
      case 'ionian':          add(M2,'M2'); add(M3,'M3'); add(P4,'P4'); add(P5,'P5'); add(M6,'M6'); add(M7,'M7'); break;
      case 'dorian':          add(M2,'M2'); add(m3,'m3'); add(P4,'P4'); add(P5,'P5'); add(M6,'M6'); add(b7,'m7'); break;
      case 'phrygian':        add(b2,'b9'); add(m3,'m3'); add(P4,'P4'); add(P5,'P5'); add(b6,'A5'); add(b7,'m7'); break;
      case 'lydian':          add(M2,'M2'); add(M3,'M3'); add(s4,'s11'); add(P5,'P5'); add(M6,'M6'); add(M7,'M7'); break;
      case 'mixolydian':      add(M2,'M2'); add(M3,'M3'); add(P4,'P4'); add(P5,'P5'); add(M6,'M6'); add(b7,'m7'); break;
      case 'aeolian':         add(M2,'M2'); add(m3,'m3'); add(P4,'P4'); add(P5,'P5'); add(b6,'A5'); add(b7,'m7'); break;
      case 'locrian':         add(b2,'b9'); add(m3,'m3'); add(P4,'P4'); add(b5,'d5'); add(b6,'A5'); add(b7,'m7'); break;
      case 'melodicMinor':    add(M2,'M2'); add(m3,'m3'); add(P4,'P4'); add(P5,'P5'); add(M6,'M6'); add(M7,'M7'); break;
      case 'dorianB2':        add(b2,'b9'); add(m3,'m3'); add(P4,'P4'); add(P5,'P5'); add(M6,'M6'); add(b7,'m7'); break;
      case 'lydianAugmented': add(M2,'M2'); add(M3,'M3'); add(s4,'s11'); add(s5,'A5'); add(M6,'M6'); add(M7,'M7'); break;
      case 'lydianDominant':  add(M2,'M2'); add(M3,'M3'); add(s4,'s11'); add(P5,'P5'); add(M6,'M6'); add(b7,'m7'); break;
      case 'mixolydianB6':    add(M2,'M2'); add(M3,'M3'); add(P4,'P4'); add(P5,'P5'); add(b6,'A5'); add(b7,'m7'); break;
      case 'locrianS2':       add(M2,'M2'); add(m3,'m3'); add(P4,'P4'); add(b5,'d5'); add(b6,'A5'); add(b7,'m7'); break;
      case 'altered':         add(b2,'b9'); add(s2,'s9'); add(M3,'M3'); add(b5,'d5'); add(s5,'A5'); add(b7,'m7'); break;
      case 'majorPentatonic': add(M2,'M2'); add(M3,'M3'); add(P5,'P5'); add(M6,'M6'); break;
      case 'dominantPentatonic': add(M2,'M2'); add(M3,'M3'); add(P5,'P5'); add(b7,'m7'); break;
      case 'minorPentatonic': add(m3,'m3'); add(P4,'P4'); add(P5,'P5'); add(b7,'m7'); break;
      case 'minor6Pentatonic': add(m3,'m3'); add(P4,'P4'); add(P5,'P5'); add(M6,'M6'); break;
      case 'blues':           add(m3,'m3'); add(P4,'P4'); add(b5,'d5'); add(P5,'P5'); add(b7,'m7'); break;
      case 'countryBlues':    add(M2,'M2'); add(m3,'m3'); add(M3,'M3'); add(P5,'P5'); add(M6,'M6'); break;
      case 'harmonicMinor':   add(M2,'M2'); add(m3,'m3'); add(P4,'P4'); add(P5,'P5'); add(b6,'A5'); add(M7,'M7'); break;
      case 'phrygianDominant':add(b2,'b9'); add(M3,'M3'); add(P4,'P4'); add(P5,'P5'); add(b6,'A5'); add(b7,'m7'); break;
      case 'harmonicMajor':   add(M2,'M2'); add(M3,'M3'); add(P4,'P4'); add(P5,'P5'); add(b6,'A5'); add(M7,'M7'); break;
      case 'bhMajor6Dim':     add(M2,'2°'); add(M3,'M3'); add(P4,'4°'); add(P5,'P5'); add(b6,'b6°'); add(M6,'M6'); add(M7,'7°'); break;
      case 'bhMinor6Dim':     add(M2,'2°'); add(m3,'m3'); add(P4,'4°'); add(P5,'P5'); add(b6,'b6°'); add(M6,'M6'); add(M7,'7°'); break;
      case 'bhDom7Dim':       add(M2,'2°'); add(M3,'M3'); add(P4,'4°'); add(P5,'P5'); add(b6,'b6°'); add(b7,'m7'); add(M7,'7°'); break;
      case 'bebopDominant':   add(M2,'M2'); add(M3,'M3'); add(P4,'P4'); add(P5,'P5'); add(M6,'M6'); add(b7,'m7'); add(M7,'M7'); break;
      case 'bebopMajor':      add(M2,'M2'); add(M3,'M3'); add(P4,'P4'); add(P5,'P5'); add(b6,'A5'); add(M6,'M6'); add(M7,'M7'); break;
      case 'wholeTone':       add(M2,'M2'); add(M3,'M3'); add(s4,'s11'); add(s5,'A5'); add(b7,'m7'); break;
      case 'halfWholeDim':    add(b2,'b9'); add(s2,'m3'); add(M3,'M3'); add(s4,'d5'); add(P5,'P5'); add(M6,'M6'); add(b7,'m7'); break;
      case 'wholeHalfDim':    add(M2,'M2'); add(m3,'m3'); add(P4,'P4'); add(b5,'d5'); add(b6,'A5'); add(d7,'M6'); add(M7,'M7'); break;
      default:                add(M2,'M2'); add(M3,'M3'); add(P4,'P4'); add(P5,'P5'); add(M6,'M6'); add(M7,'M7');
    }
  }

  contains(noteOrData: any): string | number {
    const n = noteOrData?.note !== undefined ? noteOrData.note : noteOrData;
    if (!n) return 0;
    for (const t of this.tones) {
      if (t.note.equalIgnoreOctave(n)) return t.type;
    }
    return 0;
  }

  /**
   * Degree-relative enharmonic note spelling so minor 3rds (e.g. Bb in G Country Blues),
   * diminished 5ths (Gb in C Blues), and #4s (B in F Lydian) never misspell as A#/F#/Cb.
   */
  spellNote(noteOrData: any): string {
    const n = noteOrData?.note !== undefined ? noteOrData.note : noteOrData;
    if (!n || typeof n.getPitchClass !== 'function') return '';
    const pc = n.getPitchClass();
    const matched = this.tones.find(t => t.note.getPitchClass() === pc);
    if (!matched) {
      return n.getName(Note.globalPreferFlats || isSmartFlatKey(this.rootName, this.type));
    }

    const letters = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
    const naturalPc: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
    const cleanRootLetter = (this.rootName || 'C').charAt(0).toUpperCase();
    const rootLetterIdx = Math.max(0, letters.indexOf(cleanRootLetter));

    const role = matched.type;
    const isAugFifthScale = ['lydianAugmented', 'altered', 'wholeTone'].includes(this.type);
    const hasPerfectFifth = this.tones.some(t => t.type === 'P5');

    const letterStepByRole: Record<string, number> = {
      R: 0,
      b9: 1,
      m2: 1,
      M2: 1,
      '2°': 1,
      s9: 1,
      m3: 2,
      M3: 2,
      P4: 3,
      '4°': 3,
      s11: 3,
      d5: 4,
      P5: 4,
      A5: isAugFifthScale || !hasPerfectFifth ? 4 : 5,
      'b6°': 5,
      m6: 5,
      M6: 5,
      d7: 6,
      m7: 6,
      M7: 6,
      '7°': 6
    };

    const step = letterStepByRole[role];
    if (step === undefined) {
      return n.getName(Note.globalPreferFlats || isSmartFlatKey(this.rootName, this.type));
    }

    const targetLetter = letters[(rootLetterIdx + step) % 7];
    let diff = ((pc - naturalPc[targetLetter] + 12) % 12);
    if (diff > 6) diff -= 12;

    if (Math.abs(diff) > 2) {
      return n.getName(Note.globalPreferFlats || isSmartFlatKey(this.rootName, this.type));
    }
    const acc = diff === 1 ? '#' : diff === 2 ? '##' : diff === -1 ? 'b' : diff === -2 ? 'bb' : '';
    return `${targetLetter}${acc}`;
  }

  getAllToneTypes(): string[] {
    return this.tones.map(t => t.type);
  }
}

/**
 * Classifies a sorted ascending MIDI voicing (`p_0 < p_1 < ... < p_{k-1}`) and its harmonic interval roles
 * into all applicable Voicing Type IDs across the 5 categories (14 types).
 */
export function classifyVoicingTypes(
  sortedMidiPitches: number[],
  intervalRoles: string[],
  rootPitchClass: number
): VoicingTypeId[] {
  const tags: VoicingTypeId[] = [];
  const k = sortedMidiPitches.length;
  if (k < 2) return tags;

  const span = sortedMidiPitches[k - 1] - sortedMidiPitches[0];
  const adjDiffs: number[] = [];
  for (let i = 0; i < k - 1; i++) {
    adjDiffs.push(sortedMidiPitches[i + 1] - sortedMidiPitches[i]);
  }

  const hasRoot = sortedMidiPitches.some(m => ((m % 12) + 12) % 12 === ((rootPitchClass % 12) + 12) % 12);
  const hasThird = intervalRoles.some(r => r === 'M3' || r === 'm3' || r === 'P4');
  const hasSeventhOrSixth = intervalRoles.some(r => r === 'M7' || r === 'm7' || r === 'd7' || r === 'M6');
  const hasFifth = intervalRoles.some(r => r === 'P5' || r === 'd5' || r === 'A5');

  // 1. Mechanical Voicings (4-Note Drop & Close)
  if (k === 4) {
    const uniquePcs = new Set(sortedMidiPitches.map(m => ((m % 12) + 12) % 12));
    if (uniquePcs.size >= 3) {
      if (span <= 11 && adjDiffs.every(d => d >= 1 && d <= 5)) {
        tags.push('four_way_close');
      } else {
        // Re-Testing Drop Transformations: raise dropped bass voices by +12 semitones to see if they reconstruct a close 4-way stack (span <= 11)
        const drop2Reconstructed = [
          sortedMidiPitches[1],
          sortedMidiPitches[2],
          sortedMidiPitches[0] + 12,
          sortedMidiPitches[3]
        ].sort((a, b) => a - b);
        const drop2Span = drop2Reconstructed[3] - drop2Reconstructed[0];
        if (
          span >= 12 &&
          span <= 18 &&
          (drop2Span <= 11 || (adjDiffs[0] >= 4 && adjDiffs[0] <= 9 && adjDiffs[1] <= 5 && adjDiffs[2] <= 5))
        ) {
          tags.push('drop_2');
        }

        const drop3Reconstructed = [
          sortedMidiPitches[0] + 12,
          sortedMidiPitches[1],
          sortedMidiPitches[2],
          sortedMidiPitches[3]
        ].sort((a, b) => a - b);
        const drop3Span = drop3Reconstructed[3] - drop3Reconstructed[0];
        if (span >= 13 && span <= 21 && adjDiffs[0] >= 6 && (drop3Span <= 11 || (adjDiffs[1] <= 5 && adjDiffs[2] <= 5))) {
          tags.push('drop_3');
        }

        const drop24Reconstructed = [
          sortedMidiPitches[0] + 12,
          sortedMidiPitches[1] + 12,
          sortedMidiPitches[2],
          sortedMidiPitches[3]
        ].sort((a, b) => a - b);
        const drop24Span = drop24Reconstructed[3] - drop24Reconstructed[0];
        if (span >= 15 && span <= 25 && (drop24Span <= 11 || (adjDiffs[0] >= 4 && adjDiffs[1] >= 4 && adjDiffs[2] >= 3))) {
          tags.push('drop_2_4');
        }
      }
    }
  }

  // 2. Functional Voicings (Shells, Rootless A/B, 10ths)
  if (k === 2) {
    if ((hasThird && hasSeventhOrSixth) || (hasRoot && (hasThird || hasSeventhOrSixth))) {
      tags.push('two_note_shell');
    }
  }
  if (k === 3 && hasRoot && hasThird && hasSeventhOrSixth && !hasFifth) {
    tags.push('three_note_shell');
  }
  if ((k === 3 || k === 4) && !hasRoot && hasThird && hasSeventhOrSixth) {
    tags.push('rootless_ab');
  }
  // 10th Voicings: interval of 15 or 16 semitones (compound minor/major 3rd) above the bass voice
  if (sortedMidiPitches.slice(1).some(m => m - sortedMidiPitches[0] === 15 || m - sortedMidiPitches[0] === 16)) {
    tags.push('tenth_voicing');
  }

  // 3. Interval Stacking (Quartal, Quintal, Clusters, "So What")
  if (k >= 3 && adjDiffs.every(d => d === 5 || d === 6)) {
    tags.push('quartal');
  }
  if (k >= 3 && adjDiffs.every(d => d === 7 || d === 6) && adjDiffs.some(d => d === 7)) {
    tags.push('quintal');
  }
  if (adjDiffs.some(d => d === 1 || d === 2)) {
    tags.push('clusters');
  }
  // "So What" Voicing: 5-note [5, 5, 5, 4] or 4-note pedal steel sub-voicing [5, 5, 4]
  if (
    (k === 5 && adjDiffs[0] === 5 && adjDiffs[1] === 5 && adjDiffs[2] === 5 && adjDiffs[3] === 4) ||
    (k === 4 && adjDiffs[0] === 5 && adjDiffs[1] === 5 && adjDiffs[2] === 4)
  ) {
    tags.push('so_what');
  }

  // Helper to check if 3 pitch classes form a Major or Minor triad
  const findTriadFromPcs = (pcs: number[]): { rootPc: number; quality: 'Maj' | 'm'; label: string } | null => {
    const uniq = Array.from(new Set(pcs.map(p => ((p % 12) + 12) % 12)));
    if (uniq.length < 3) return null;
    for (const rPc of uniq) {
      const hasM3 = uniq.includes((rPc + 4) % 12);
      const hasm3 = uniq.includes((rPc + 3) % 12);
      const hasP5 = uniq.includes((rPc + 7) % 12);
      if (hasP5 && (hasM3 || hasm3)) {
        const rName = Note.globalPreferFlats ? CHROMATIC_FLAT[rPc] : CHROMATIC_SMART[rPc];
        return {
          rootPc: rPc,
          quality: hasM3 ? 'Maj' : 'm',
          label: `${rName}${hasM3 ? '' : 'm'}`
        };
      }
    }
    return null;
  };

  // 4. Polyphonic Voicings (Upper Structures & True Polychords)
  if (k >= 4) {
    const top3Pcs = sortedMidiPitches.slice(k - 3).map(m => ((m % 12) + 12) % 12);
    const upperTriad = findTriadFromPcs(top3Pcs);
    const normRootPc = ((rootPitchClass % 12) + 12) % 12;
    const hasExtension = intervalRoles.some(r =>
      ['b9', 'M9', 's9', 'P11', 's11', 'M13', 'A5', 'd5'].includes(r)
    );
    if (upperTriad && upperTriad.rootPc !== normRootPc && (hasThird || hasSeventhOrSixth || hasExtension)) {
      tags.push('upper_structures');
    }
  }
  if (k >= 5) {
    const lowerPcs = sortedMidiPitches.slice(0, 3).map(m => ((m % 12) + 12) % 12);
    const upperPcs = sortedMidiPitches.slice(k - 3).map(m => ((m % 12) + 12) % 12);
    const lowTriad = findTriadFromPcs(lowerPcs);
    const highTriad = findTriadFromPcs(upperPcs);
    if (lowTriad && highTriad && lowTriad.rootPc !== highTriad.rootPc) {
      tags.push('true_polychord');
    }
  } else if (k === 4) {
    // On 4-string grabs, if the upper 3 voices form a non-root triad over a distinct bass root/guide tone, also allow polychord matching when filtered
    const top3Pcs = sortedMidiPitches.slice(1).map(m => ((m % 12) + 12) % 12);
    const highTriad = findTriadFromPcs(top3Pcs);
    const bassPc = ((sortedMidiPitches[0] % 12) + 12) % 12;
    if (highTriad && highTriad.rootPc !== bassPc && !top3Pcs.includes(bassPc)) {
      tags.push('true_polychord');
    }
  }

  // 5. Acoustic Voicings (Overtone / Pyramid)
  if (k >= 4 && adjDiffs[0] >= 7 && adjDiffs[0] > adjDiffs[k - 2]) {
    let nonIncreasing = true;
    for (let i = 0; i < adjDiffs.length - 1; i++) {
      if (adjDiffs[i] < adjDiffs[i + 1] - 1) {
        nonIncreasing = false;
        break;
      }
    }
    if (nonIncreasing) {
      tags.push('overtone_pyramid');
    }
  }

  return tags;
}

export function resolveVoicingBadgeLabel(
  tags: VoicingTypeId[],
  sortedMidiPitches: number[],
  intervalRoles: string[],
  rootPitchClass: number,
  preferredFilter?: string
): { primaryTag: string; badgeLabel: string; polychordLabel?: string } {
  const k = sortedMidiPitches.length;
  // Determine if there's an upper triad for polychord / UST notation
  let polychordLabel: string | undefined;
  if (k >= 4) {
    const top3Pcs = sortedMidiPitches.slice(k - 3).map(m => ((m % 12) + 12) % 12);
    const uniq = Array.from(new Set(top3Pcs));
    for (const rPc of uniq) {
      const hasM3 = uniq.includes((rPc + 4) % 12);
      const hasm3 = uniq.includes((rPc + 3) % 12);
      const hasP5 = uniq.includes((rPc + 7) % 12);
      if (hasP5 && (hasM3 || hasm3) && rPc !== ((rootPitchClass % 12) + 12) % 12) {
        const upName = (Note.globalPreferFlats ? CHROMATIC_FLAT[rPc] : CHROMATIC_SMART[rPc]) + (hasM3 ? '' : 'm');
        const bassPc = ((sortedMidiPitches[0] % 12) + 12) % 12;
        const lowName = Note.globalPreferFlats ? CHROMATIC_FLAT[bassPc] : CHROMATIC_SMART[bassPc];
        polychordLabel = `${upName}/${lowName}`;
        break;
      }
    }
  }

  const chosenTag: VoicingTypeId | undefined =
    preferredFilter && tags.includes(preferredFilter as VoicingTypeId)
      ? (preferredFilter as VoicingTypeId)
      : tags[0];

  if (chosenTag === 'rootless_ab') {
    const bassRole = intervalRoles[0];
    const isTypeA = bassRole === 'M3' || bassRole === 'm3' || bassRole === 'P4';
    const isTypeB = bassRole === 'M7' || bassRole === 'm7' || bassRole === 'd7' || bassRole === 'M6';
    return {
      primaryTag: 'rootless_ab',
      badgeLabel: isTypeA ? 'Rootless A' : isTypeB ? 'Rootless B' : 'Rootless A/B',
      polychordLabel
    };
  }

  if (chosenTag && VOICING_TYPE_CATALOG[chosenTag]) {
    const baseBadge = VOICING_TYPE_CATALOG[chosenTag].shortBadge;
    return {
      primaryTag: chosenTag,
      badgeLabel:
        (chosenTag === 'upper_structures' || chosenTag === 'true_polychord') && polychordLabel
          ? `${baseBadge} (${polychordLabel})`
          : baseBadge,
      polychordLabel
    };
  }

  if (k === 2) return { primaryTag: 'two_note_shell', badgeLabel: '2-Voice Dyad' };
  if (k === 3) return { primaryTag: '3', badgeLabel: '3-Note Triad' };
  if (k === 4) return { primaryTag: '4', badgeLabel: '4-Voice Grip' };
  return { primaryTag: 'all', badgeLabel: `${k}-Voice Full` };
}

/**
 * Builds an expanded harmonic role map for Smart Harmonic Superset Expansion when a specialized
 * voicing type is selected on a basic chord.
 */
function buildExpandedRoleMapForVoicing(
  chord: Chord,
  voicingFilter: string
): Map<number, string> {
  const map = new Map<number, string>();
  const rootPc = chord.rootNote.getPitchClass();
  chord.tones.forEach(t => {
    map.set(t.note.getPitchClass(), t.type);
  });

  const isMinor = ['m', 'm7', 'm6', 'm9', 'm11', 'm13', 'm(maj7)', 'm6/9'].includes(chord.typeName);
  const isHalfDimOrDim = ['m7b5', 'dim', 'dim7'].includes(chord.typeName);
  const isDom = ['dom7', 'dom9', 'dom13', '7sus4', '13sus4', '7b5', '7s5', '7b9', '7s9', '7s11', '7alt'].includes(chord.typeName);

  const addIfAbsent = (semitones: number, role: string) => {
    const pc = (rootPc + semitones) % 12;
    if (!map.has(pc)) map.set(pc, role);
  };

  if (
    [
      'rootless_ab',
      'three_note_shell',
      'two_note_shell',
      'four_way_close',
      'drop_2',
      'drop_3',
      'drop_2_4',
      'tenth_voicing',
      'quartal',
      'quintal',
      'clusters',
      'so_what',
      'upper_structures',
      'true_polychord',
      'overtone_pyramid'
    ].includes(voicingFilter)
  ) {
    if (isHalfDimOrDim) {
      addIfAbsent(10, 'm7');
      addIfAbsent(2, 'M9');
      addIfAbsent(5, 'P11');
    } else if (isMinor) {
      addIfAbsent(10, 'm7');
      addIfAbsent(9, 'M6');
      addIfAbsent(2, 'M9');
      addIfAbsent(5, 'P11');
    } else if (isDom) {
      addIfAbsent(10, 'm7');
      addIfAbsent(2, 'M9');
      addIfAbsent(9, 'M13');
      addIfAbsent(6, 's11');
      if (voicingFilter === 'upper_structures' || voicingFilter === 'true_polychord') {
        addIfAbsent(1, 'b9');
        addIfAbsent(3, 's9');
        addIfAbsent(8, 'A5');
      }
    } else {
      // Major family
      addIfAbsent(11, 'M7');
      addIfAbsent(9, 'M6');
      addIfAbsent(2, 'M9');
      addIfAbsent(6, 's11');
      if (voicingFilter === 'quartal' || voicingFilter === 'so_what') {
        addIfAbsent(5, 'P11');
        addIfAbsent(10, 'm7');
      }
    }
  }

  return map;
}

/**
 * Item 3: True Pitch-Sorted Voicing Inversion Classifier
 * Sorts voicing notes strictly by actual sounding MIDI pitch (`midiPitch` ascending)
 * rather than string index (`S1..S12`), since E9/C6/U12 have re-entrant strings.
 */
export function getTrueVoicingInversion(
  voicingNotes: { stringIndex?: number; sIdx?: number; midiPitch: number; noteName?: string; role?: string }[],
  chordRootPc: number
): {
  invCode: 'ROOT' | '1ST' | '2ND' | '3RD' | 'EXT';
  invLabel: string;
  shortInvLabel: string;
  bassNote: { stringIndex?: number; sIdx?: number; midiPitch: number; noteName?: string; role?: string };
  topNote: { stringIndex?: number; sIdx?: number; midiPitch: number; noteName?: string; role?: string };
} | null {
  if (!voicingNotes || voicingNotes.length === 0) return null;

  // 1. Sort strictly by ACTUAL SOUNDING MIDI PITCH (Lowest pitch = index 0 = True Bass Voice)
  const pitchSorted = [...voicingNotes].sort((a, b) => a.midiPitch - b.midiPitch);
  const bassNote = pitchSorted[0];
  const topNote = pitchSorted[pitchSorted.length - 1];

  // 2. Compute interval of the lowest sounding pitch relative to the chord root
  const bassInterval = ((bassNote.midiPitch - chordRootPc) % 12 + 12) % 12;

  if (bassInterval === 0) {
    return { invCode: 'ROOT', invLabel: 'Root Pos (R in Bass)', shortInvLabel: 'Root Pos', bassNote, topNote };
  }
  if (bassInterval === 3 || bassInterval === 4) {
    return { invCode: '1ST', invLabel: '1st Inv (3rd in Bass)', shortInvLabel: '1st Inv', bassNote, topNote };
  }
  if (bassInterval === 6 || bassInterval === 7 || bassInterval === 8) {
    return { invCode: '2ND', invLabel: '2nd Inv (5th in Bass)', shortInvLabel: '2nd Inv', bassNote, topNote };
  }
  if (bassInterval === 9 || bassInterval === 10 || bassInterval === 11) {
    const degLabel = bassInterval === 9 ? '6th/°7' : '7th';
    return { invCode: '3RD', invLabel: `3rd Inv (${degLabel} in Bass)`, shortInvLabel: '3rd Inv', bassNote, topNote };
  }
  return { invCode: 'EXT', invLabel: 'Upper-Ext Bass', shortInvLabel: 'Ext Inv', bassNote, topNote };
}

function annotateGripVoicingMetadata(
  grip: GripCandidate,
  rootPc: number,
  preferredFilter?: string
): GripCandidate {
  const activeEntries: { sIdx: number; midi: number; role: string }[] = [];
  grip.strings.forEach((r, sIdx) => {
    const nd = grip.notesData?.[sIdx];
    if (r && nd?.note) {
      activeEntries.push({ sIdx, midi: nd.note.num, role: String(r) });
    }
  });
  activeEntries.sort((a, b) => a.midi - b.midi);
  const sortedMidis = activeEntries.map(e => e.midi);
  const sortedRoles = activeEntries.map(e => e.role);

  let tags = classifyVoicingTypes(sortedMidis, sortedRoles, rootPc);

  // If the full grip has >4 strings, also check its primary 4-voice subset so 5-6 string chords still show their core Drop 2 / 4-Way Close identity
  if (tags.length === 0 && activeEntries.length > 4) {
    const sub4 = activeEntries.slice(0, 4);
    tags = classifyVoicingTypes(
      sub4.map(e => e.midi),
      sub4.map(e => e.role),
      rootPc
    );
  }

  const badgeInfo = resolveVoicingBadgeLabel(tags, sortedMidis, sortedRoles, rootPc, preferredFilter);
  grip.voicingTags = tags;
  grip.primaryVoicingTag = badgeInfo.primaryTag;
  grip.voicingBadgeLabel = badgeInfo.badgeLabel;
  if (badgeInfo.polychordLabel) {
    grip.polychordLabel = badgeInfo.polychordLabel;
  }
  const topEntry = activeEntries[activeEntries.length - 1];
  grip.topMidi = topEntry?.midi;
  grip.topStringIdx = topEntry?.sIdx;
  grip.topToneType = topEntry?.role ?? null;
  grip.isRootless = !activeEntries.some(e => e.role === 'R');
  return grip;
}

export function getMechanismCombinations(psg: PedalSteelGuitar, forceCurrentActuated = false): string[][] {
  if (forceCurrentActuated) {
    return [Object.keys(psg.actuated).filter(m => psg.actuated[m])];
  }

  const areCompatible = (list: string[]): boolean => {
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i];
        const b = list[j];
        if (psg.exclusivityRules?.[a]?.includes(b) || psg.exclusivityRules?.[b]?.includes(a)) {
          return false;
        }
      }
    }
    return true;
  };

  const validMechs = psg.allMechanisms.filter(m => psg.pedals[m]?.some(v => v !== 0));
  const pedals = validMechs.filter(m => m.startsWith('P') || ['A', 'B', 'C', 'D'].includes(m));
  const levers = validMechs.filter(m => !pedals.includes(m));

  const combos: string[][] = [];
  const seen = new Set<string>();
  const pushCombo = (list: string[]) => {
    if (list.length > 0 && !areCompatible(list)) return;
    const key = [...list].sort().join('|');
    if (!seen.has(key)) {
      seen.add(key);
      combos.push(list);
    }
  };

  // 1. Open, Single Pedals & Single Levers
  pushCombo([]);
  pedals.forEach(p => pushCombo([p]));
  levers.forEach(l => pushCombo([l]));

  // 2. All compatible 2-pedal combinations (preserves A+B, B+C, P5+P6, and valid non-adjacent pairs like P5+P8, P5+P7, A+C)
  const twoPedalCombos: string[][] = [];
  for (let i = 0; i < pedals.length; i++) {
    for (let j = i + 1; j < pedals.length; j++) {
      const pair = [pedals[i], pedals[j]];
      if (areCompatible(pair)) {
        twoPedalCombos.push(pair);
        pushCombo(pair);
      }
    }
  }

  // 3. All compatible 1-Pedal + 1-Knee Lever combinations (e.g., A+LKL, B+LKR, B+RKL, P5+RKL, P6+LKR)
  pedals.forEach(p => {
    levers.forEach(l => {
      pushCombo([p, l]);
    });
  });

  // 4. All compatible 2-Knee Lever combinations (respecting LKL/LKR, RKL/RKR exclusivity)
  for (let i = 0; i < levers.length; i++) {
    for (let j = i + 1; j < levers.length; j++) {
      pushCombo([levers[i], levers[j]]);
    }
  }

  // 5. All compatible 2-Pedal + 1-Knee Lever triples (e.g., A+B+LKL, A+B+LKR, P5+P6+RKL)
  twoPedalCombos.forEach(pair => {
    levers.forEach(l => {
      pushCombo([...pair, l]);
    });
  });

  return combos;
}

export interface FindChordPositionsOptions {
  maxFret?: number;
  allowRootless?: boolean;
  pedalFilter?: 'all' | 'open' | 'pedals' | 'latched';
  fretZoneFilter?: 'all' | 'low' | 'mid' | 'high';
  maxResults?: number;
}

const CLASSIC_POCKET_MECH_KEYS = new Set([
  '',
  'A',
  'B',
  'C',
  'LKL',
  'LKR',
  'A|B',
  'B|C',
  'A|LKL',
  'B|LKR',
  'A|B|LKL',
  'P5',
  'P6',
  'P7',
  'P8',
  'RKL',
  'P5|P6',
  'P5|RKL',
  'P6|RKR'
]);

function scoreGripErgonomics(params: {
  fret: number;
  mechList: string[];
  activeVoiceCount: number;
  hasRoot: boolean;
  isSlant: boolean;
  slantSpan?: number;
}): number {
  const mechKey = [...params.mechList].sort().join('|');
  const pocketBonus = CLASSIC_POCKET_MECH_KEYS.has(mechKey) ? 10 : 0;
  const openVibratoAdjust = params.fret === 12 ? 5 : params.fret === 0 ? 3 : params.fret <= 10 ? 4 : 0;
  return (
    70 +
    params.activeVoiceCount * 3 -
    params.mechList.length * 4 -
    (params.isSlant ? 4 + Math.abs(params.slantSpan || 1) * 2 : 0) +
    (params.hasRoot ? 4 : 0) +
    pocketBonus +
    openVibratoAdjust
  );
}

export function findChordPositions(
  chord: Chord,
  psg: PedalSteelGuitar,
  respectActiveMechs: boolean | null = null,
  grabFilter = 'all',
  includeSlants = false,
  maxSlantSpan = 2,
  mutedSet = new Set<number>(),
  options?: FindChordPositionsOptions
): GripCandidate[] {
  const hasManual = respectActiveMechs !== null ? respectActiveMechs : Object.values(psg.actuated).some(Boolean);
  const scanMaxFret = Math.min(24, Math.max(11, options?.maxFret ?? 15));
  const allowRootless = Boolean(options?.allowRootless);
  const pedalFilterOpt = options?.pedalFilter ?? 'all';
  const fretZoneOpt = options?.fretZoneFilter ?? 'all';
  const maxResults = Math.max(12, options?.maxResults ?? 80);

  let combos = getMechanismCombinations(psg, hasManual);
  if (!hasManual && pedalFilterOpt === 'open') {
    combos = combos.filter(c => c.length === 0);
  } else if (!hasManual && pedalFilterOpt === 'pedals') {
    combos = combos.filter(c => c.length > 0);
  }

  const fretInZone = (fret: number): boolean => {
    if (fretZoneOpt === 'low') return fret <= 4;
    if (fretZoneOpt === 'mid') return fret >= 5 && fret <= 11;
    if (fretZoneOpt === 'high') return fret >= 10;
    return true;
  };

  const tempPsg = psg.getCopy();
  const results: GripCandidate[] = [];
  const seen = new Set<string>();
  const rootPc = chord.rootNote.getPitchClass();
  const isSpecializedVoicingFilter = Boolean(
    grabFilter &&
      grabFilter !== 'all' &&
      grabFilter !== '3' &&
      grabFilter !== '4' &&
      grabFilter !== 'shell' &&
      VOICING_TYPE_CATALOG[grabFilter as VoicingTypeId]
  );

  const chooseSubsets = (arr: number[], k: number): number[][] => {
    const out: number[][] = [];
    const helper = (start: number, cur: number[]) => {
      if (cur.length === k) {
        out.push([...cur]);
        return;
      }
      for (let i = start; i <= arr.length - (k - cur.length); i++) {
        cur.push(arr[i]);
        helper(i + 1, cur);
        cur.pop();
      }
    };
    helper(0, []);
    return out;
  };

  // 1. Standard, 3/4-String Sub-Grip & Shell Evaluation
  if (!isSpecializedVoicingFilter) {
    combos.forEach(mechList => {
      const act: Record<string, boolean> = {};
      mechList.forEach(m => { act[m] = true; });
      tempPsg.applyActuatedState(act);
      const mechLabel = mechList.length ? mechList.join(' + ') : 'Open';

      for (let fret = 0; fret <= scanMaxFret; fret++) {
        if (!fretInZone(fret)) continue;
        const notesData = tempPsg.getNotesAt(fret);

        if (grabFilter === '3' || grabFilter === '4') {
          const k = parseInt(grabFilter, 10);
          const matchingStrings: number[] = [];
          const stringRoles: Record<number, string> = {};
          notesData.forEach((d, sIdx) => {
            if (mutedSet.has(sIdx) || !d?.note) return;
            const role = chord.contains(d);
            if (role) {
              matchingStrings.push(sIdx);
              stringRoles[sIdx] = String(role);
            }
          });
          if (matchingStrings.length < k) continue;

          const subsets = chooseSubsets(matchingStrings, k);
          const fretSubsetCands: GripCandidate[] = [];

          for (const sub of subsets) {
            if (
              !hasManual &&
              mechList.length > 0 &&
              !mechList.every(m => sub.some(sIdx => (psg.pedals[m]?.[sIdx] || 0) !== 0))
            ) {
              continue;
            }
            const maxAdjSkip = sub.reduce((mx, s, idx) => (idx === 0 ? 0 : Math.max(mx, s - sub[idx - 1])), 0);
            if (maxAdjSkip > 3) continue;

            const uniquePcs = new Set(sub.map(sIdx => notesData[sIdx]!.note!.getPitchClass()));
            if (uniquePcs.size < Math.min(k, chord.tones.length)) continue;

            const subNotes = sub.map(sIdx => notesData[sIdx]!.note!);
            let validGrip = chord.canBeMadeWith(subNotes, allowRootless);
            if (!validGrip && k === 3 && chord.essentialTones.length >= 4) {
              // Allow authentic 3-string guide-tone shells (3rd/4th + 7th/6th + Root or Extension)
              const rolesInSub = new Set(sub.map(sIdx => stringRoles[sIdx]));
              const hasThird = rolesInSub.has('M3') || rolesInSub.has('m3') || rolesInSub.has('P4');
              const hasSeventhOrSixth =
                rolesInSub.has('m7') || rolesInSub.has('M7') || rolesInSub.has('d7') || rolesInSub.has('M6');
              validGrip = hasThird && hasSeventhOrSixth && (rolesInSub.has('R') || allowRootless);
            }
            if (!validGrip) continue;

            let bassIdx = sub[0];
            let lowestMidi = Infinity;
            sub.forEach(sIdx => {
              const m = notesData[sIdx]!.note!.num;
              if (m < lowestMidi) {
                lowestMidi = m;
                bassIdx = sIdx;
              }
            });
            if (chord.targetBassNote && !notesData[bassIdx]!.note!.equalIgnoreOctave(chord.targetBassNote)) {
              continue;
            }

            const strings: (string | number)[] = Array(psg.notes.length).fill(0);
            sub.forEach(sIdx => {
              strings[sIdx] = stringRoles[sIdx];
            });
            const hasRoot = sub.some(sIdx => stringRoles[sIdx] === 'R');
            const totalSpan = sub[sub.length - 1] - sub[0];
            const subsetScore =
              scoreGripErgonomics({
                fret,
                mechList,
                activeVoiceCount: k,
                hasRoot,
                isSlant: false
              }) +
              Math.max(0, 6 - totalSpan) * 2 -
              maxAdjSkip * 3;

            const key = `${fret}|${strings.join(',')}|${bassIdx}`;
            if (seen.has(key)) continue;
            seen.add(key);

            fretSubsetCands.push(
              annotateGripVoicingMetadata(
                {
                  fret,
                  isSlant: false,
                  mechList,
                  mechLabel,
                  strings,
                  stringFrets: strings.map(r => (r ? fret : null)),
                  bassStringIdx: bassIdx,
                  bassMidi: lowestMidi,
                  bassToneType: stringRoles[bassIdx],
                  score: subsetScore,
                  notesData,
                  chord
                },
                rootPc,
                grabFilter
              )
            );
          }

          fretSubsetCands.sort((a, b) => (b.score || 0) - (a.score || 0));
          results.push(...fretSubsetCands.slice(0, 3));
          continue;
        }

        const ev = chord.evaluateVoicingAtFret(notesData, mutedSet, allowRootless);
        if (!ev) continue;

        let strings = [...ev.strings];
        if (grabFilter === 'shell') {
          const shellSet = new Set(['R', 'BASS', 'M3', 'm3', 'P4', 'M7', 'm7', 'd7', 'M6']);
          strings = strings.map((t, i) => (i === ev.bassStringIdx || shellSet.has(t)) ? t : 0);
        }

        if (
          !hasManual &&
          mechList.length > 0 &&
          !mechList.every(m => strings.some((r, sIdx) => r && (psg.pedals[m]?.[sIdx] || 0) !== 0))
        ) {
          continue;
        }

        const activeVoiceCount = strings.filter(Boolean).length;
        const key = `${fret}|${strings.join(',')}|${ev.bassStringIdx}`;
        if (!seen.has(key)) {
          seen.add(key);
          const candidate: GripCandidate = annotateGripVoicingMetadata(
            {
              fret,
              isSlant: false,
              mechList,
              mechLabel,
              strings,
              stringFrets: strings.map(r => (r ? fret : null)),
              bassStringIdx: ev.bassStringIdx,
              bassMidi: ev.bassMidi,
              bassToneType: ev.bassToneType,
              score: scoreGripErgonomics({
                fret,
                mechList,
                activeVoiceCount,
                hasRoot: Boolean(ev.hasRoot),
                isSlant: false
              }),
              notesData,
              chord
            },
            rootPc,
            grabFilter
          );
          results.push(candidate);
        }
      }
    });
  } else {
    // 2. Specialized 14-Type Voicing Sub-Grab & Smart Harmonic Superset Engine
    const targetVoicing = grabFilter as VoicingTypeId;
    const expandedRoleMap = buildExpandedRoleMapForVoicing(chord, targetVoicing);
    const targetVoiceCounts: number[] =
      targetVoicing === 'two_note_shell'
        ? [2]
        : targetVoicing === 'three_note_shell'
        ? [3]
        : ['four_way_close', 'drop_2', 'drop_3', 'drop_2_4'].includes(targetVoicing)
        ? [4]
        : targetVoicing === 'rootless_ab'
        ? [4, 3]
        : targetVoicing === 'so_what'
        ? [5, 4]
        : ['quartal', 'quintal', 'clusters', 'tenth_voicing'].includes(targetVoicing)
        ? [4, 3]
        : [4, 5];

    combos.forEach(mechList => {
      const act: Record<string, boolean> = {};
      mechList.forEach(m => { act[m] = true; });
      tempPsg.applyActuatedState(act);
      const mechLabel = mechList.length ? mechList.join(' + ') : 'Open';

      for (let fret = 0; fret <= scanMaxFret; fret++) {
        if (!fretInZone(fret)) continue;
        const notesData = tempPsg.getNotesAt(fret);
        const matchingStrings: number[] = [];
        notesData.forEach((d, sIdx) => {
          if (mutedSet.has(sIdx) || !d?.note) return;
          const pc = d.note.getPitchClass();
          if (expandedRoleMap.has(pc)) {
            matchingStrings.push(sIdx);
          }
        });

        for (const k of targetVoiceCounts) {
          if (matchingStrings.length < k) continue;
          const subsets = chooseSubsets(matchingStrings, k);
          for (const sub of subsets) {
            // Every engaged pedal/lever must pull at least one string in the sub-voicing
            if (
              mechList.length > 0 &&
              !mechList.every(m => sub.some(sIdx => (psg.pedals[m]?.[sIdx] || 0) !== 0))
            ) {
              continue;
            }
            // Ergonomic right-hand guard: avoid excessive string skips unless Drop 3 / Drop 2&4 / 10th / Polychord / Pyramid
            const maxAdjSkip = sub.reduce((mx, s, idx) => (idx === 0 ? 0 : Math.max(mx, s - sub[idx - 1])), 0);
            if (
              !['drop_3', 'drop_2_4', 'tenth_voicing', 'true_polychord', 'overtone_pyramid', 'quintal'].includes(targetVoicing) &&
              maxAdjSkip > 3
            ) {
              continue;
            }

            const entries = sub.map(sIdx => {
              const nd = notesData[sIdx]!;
              const pc = nd.note!.getPitchClass();
              const role = (chord.contains(nd) as string) || expandedRoleMap.get(pc) || 'R';
              return { sIdx, midi: nd.note!.num, pc, role };
            });

            // Require distinct pitch classes for 2-, 3-, and 4-note voicings so we don't stack redundant unisons/octaves
            const uniquePcs = new Set(entries.map(e => e.pc));
            if (uniquePcs.size < Math.min(k, 4)) continue;

            const sortedEntries = [...entries].sort((a, b) => a.midi - b.midi);
            const bassEntry = sortedEntries[0];
            if (chord.targetBassNote && !new Note(bassEntry.midi).equalIgnoreOctave(chord.targetBassNote)) {
              continue;
            }

            const classified = classifyVoicingTypes(
              sortedEntries.map(e => e.midi),
              sortedEntries.map(e => e.role),
              rootPc
            );
            if (!classified.includes(targetVoicing)) continue;

            const strings: (string | number)[] = Array(psg.notes.length).fill(0);
            sub.forEach((sIdx, i) => {
              strings[sIdx] = entries[i].role;
            });

            const key = `${fret}|${mechLabel}|${strings.join(',')}`;
            if (seen.has(key)) continue;
            seen.add(key);

            const strictHits = entries.filter(e => Boolean(chord.contains({ note: new Note(e.midi) }))).length;
            const candidate: GripCandidate = annotateGripVoicingMetadata(
              {
                fret,
                isSlant: false,
                mechList,
                mechLabel,
                strings,
                stringFrets: strings.map(r => (r ? fret : null)),
                bassStringIdx: bassEntry.sIdx,
                bassMidi: bassEntry.midi,
                bassToneType: bassEntry.role,
                score: 65 + strictHits * 8 - mechList.length * 3 - maxAdjSkip * 2 + (fret === 12 ? 4 : 0),
                notesData,
                chord
              },
              rootPc,
              targetVoicing
            );
            results.push(candidate);
          }
        }
      }
    });
  }

  let slantResults: GripCandidate[] = [];
  if (includeSlants) {
    const slantStates: string[][] = hasManual
      ? [Object.keys(psg.actuated).filter(m => psg.actuated[m])]
      : pedalFilterOpt === 'open'
      ? [[]]
      : [
          ...(pedalFilterOpt === 'pedals' ? [] : [[]]),
          ...psg.allMechanisms
            .filter(m => psg.pedals[m]?.some(v => v !== 0))
            .slice(0, 8)
            .map(m => [m])
        ];

    const slantPsg = psg.getCopy();
    slantStates.forEach(sMechs => {
      const act: Record<string, boolean> = {};
      sMechs.forEach(m => { act[m] = true; });
      slantPsg.applyActuatedState(act);
      const batch = generateAuthenticSlantGrips(
        chord,
        slantPsg,
        maxSlantSpan,
        mutedSet,
        scanMaxFret,
        allowRootless
      )
        .filter(sg => fretInZone(sg.fret))
        .filter(sg => {
          if (hasManual || sMechs.length === 0) return true;
          return sMechs.every(m => sg.strings.some((r, sIdx) => r && (psg.pedals[m]?.[sIdx] || 0) !== 0));
        })
        .map(s => annotateGripVoicingMetadata(s, rootPc, grabFilter));
      slantResults.push(...batch);
    });
    slantResults.sort((a, b) => (b.score || 0) - (a.score || 0) || a.fret - b.fret);
    slantResults = slantResults.slice(0, 20);
  }

  results.sort((a, b) => (b.score || 0) - (a.score || 0) || a.fret - b.fret);

  if (slantResults.length > 0) {
    const straightQuota = Math.max(12, maxResults - slantResults.length);
    const merged = [...results.slice(0, straightQuota), ...slantResults];
    merged.sort((a, b) => (b.score || 0) - (a.score || 0) || a.fret - b.fret);
    return merged.slice(0, maxResults);
  }

  return results.slice(0, maxResults);
}

export function generateAuthenticSlantGrips(
  chord: Chord,
  psg: PedalSteelGuitar,
  maxSpan = 2,
  mutedSet = new Set<number>(),
  scanMaxFret = 15,
  allowRootless = false
): GripCandidate[] {
  const clampedMaxSpan = Math.max(1, Math.min(2, maxSpan));
  const clampedScanMax = Math.max(12, Math.min(24, scanMaxFret));
  const results: GripCandidate[] = [];
  const seenSlants = new Set<string>();
  const activeMechs = Object.keys(psg.actuated).filter(m => psg.actuated[m]);
  const mechLabelBase = activeMechs.length ? activeMechs.join('+') + ' ' : '';

  const pushSlantCandidate = (sIndices: number[], fValues: number[], slantTypeLabel: string, spanVal: number) => {
    if (fValues.some(f => f < 1 || f > clampedScanMax)) return;
    const minFret = Math.min(...fValues);
    const maxFret = Math.max(...fValues);
    const totalStringSpan = sIndices[sIndices.length - 1] - sIndices[0];
    if (maxFret - minFret === 2 && minFret < 2 && totalStringSpan < 2) return;

    const cellDataList = sIndices.map((sIdx, i) => psg.getNoteAt(sIdx, fValues[i]));
    if (cellDataList.some(d => !d || !d.note)) return;

    const roles = cellDataList.map(d => chord.contains(d));
    if (roles.some(r => !r)) return;

    const uniqueRoles = new Set(roles);
    if (uniqueRoles.size < sIndices.length) return;

    const noteObjs = cellDataList.map(d => d.note);
    if (sIndices.length === 3) {
      if (!chord.canBeMadeWith(noteObjs, allowRootless)) return;
    } else {
      const hitEssentials = chord.essentialTones.filter(req => uniqueRoles.has(req));
      if (hitEssentials.length < Math.min(2, chord.essentialTones.length)) return;
    }

    let lowestIdx = 0;
    for (let i = 1; i < cellDataList.length; i++) {
      if (cellDataList[i].note!.num < cellDataList[lowestIdx].note!.num) lowestIdx = i;
    }
    const bassNote = cellDataList[lowestIdx].note!;
    if (chord.targetBassNote && !bassNote.equalIgnoreOctave(chord.targetBassNote)) return;

    const sig = sIndices.map((s, i) => `${s}:${fValues[i]}`).join('|');
    if (seenSlants.has(sig)) return;
    seenSlants.add(sig);

    const strings = Array(psg.notes.length).fill(0);
    const stringFrets = Array(psg.notes.length).fill(null);
    const notesData = Array(psg.notes.length).fill(null);

    sIndices.forEach((sIdx, i) => {
      strings[sIdx] = roles[i];
      stringFrets[sIdx] = fValues[i];
      notesData[sIdx] = cellDataList[i];
    });

    results.push({
      fret: minFret,
      maxFret,
      isSlant: true,
      slantSpan: spanVal,
      mechList: activeMechs,
      mechLabel: `${mechLabelBase}${slantTypeLabel}`,
      strings,
      stringFrets,
      bassStringIdx: sIndices[lowestIdx],
      bassMidi: bassNote.num,
      score: (sIndices.length === 3 ? 76 : 68) - Math.abs(spanVal) * 2 - totalStringSpan - activeMechs.length * 3,
      notesData,
      chord
    });
  };

  for (let baseFret = 1; baseFret <= clampedScanMax; baseFret++) {
    for (let span = -clampedMaxSpan; span <= clampedMaxSpan; span++) {
      if (span === 0) continue;
      const endFret = baseFret + span;
      if (endFret < 1 || endFret > clampedScanMax) continue;
      const absSpan = Math.abs(span);
      const dirArrow = span > 0 ? '╱ Fwd' : '╲ Rev';

      if (absSpan === 2) {
        const midFret = baseFret + (span / 2);
        for (let sTop = 0; sTop < psg.notes.length - 2; sTop++) {
          const sMid = sTop + 1;
          const sBot = sTop + 2;
          if (mutedSet.has(sTop) || mutedSet.has(sMid) || mutedSet.has(sBot)) continue;
          pushSlantCandidate(
            [sTop, sMid, sBot],
            [endFret, midFret, baseFret],
            `${dirArrow} 3-Str Slant (${span > 0 ? '+' : ''}${span}f)`,
            span
          );
        }
      }

      if (absSpan === 1) {
        for (let sTop = 0; sTop < psg.notes.length - 2; sTop++) {
          if (mutedSet.has(sTop)) continue;
          for (let sMid = sTop + 1; sMid <= Math.min(psg.notes.length - 2, sTop + 2); sMid++) {
            if (mutedSet.has(sMid)) continue;
            for (let sBot = sMid + 1; sBot <= Math.min(psg.notes.length - 1, sTop + 3); sBot++) {
              if (mutedSet.has(sBot)) continue;
              if (sBot - sMid === 1) {
                pushSlantCandidate(
                  [sTop, sMid, sBot],
                  [endFret, baseFret, baseFret],
                  `${dirArrow} Split-Bar (${span > 0 ? '+' : ''}${span}f)`,
                  span
                );
              }
              if (sMid - sTop === 1) {
                pushSlantCandidate(
                  [sTop, sMid, sBot],
                  [endFret, endFret, baseFret],
                  `${dirArrow} Split-Bar (${span > 0 ? '+' : ''}${span}f)`,
                  span
                );
              }
            }
          }
        }
      }

      for (let sTop = 0; sTop < psg.notes.length - 1; sTop++) {
        if (mutedSet.has(sTop)) continue;
        for (let sBot = sTop + 1; sBot <= Math.min(psg.notes.length - 1, sTop + 3); sBot++) {
          if (mutedSet.has(sBot)) continue;
          pushSlantCandidate(
            [sTop, sBot],
            [endFret, baseFret],
            `${dirArrow} Dyad Slant (${span > 0 ? '+' : ''}${span}f)`,
            span
          );
        }
      }
    }
  }

  results.sort((a, b) => (b.score || 0) - (a.score || 0) || a.fret - b.fret);
  return results.slice(0, 28);
}

export function findScalePockets(
  scale: Scale,
  psg: PedalSteelGuitar,
  mutedSet = new Set<number>(),
  respectActiveMechs = false,
  maxFret = 15
): ScalePocket[] {
  const safeMaxFret = Math.max(11, Math.min(24, maxFret));
  const combos = getMechanismCombinations(psg, respectActiveMechs);
  const tempPsg = psg.getCopy();
  const requiredTypes = new Set(scale.getAllToneTypes());
  const pockets: ScalePocket[] = [];

  combos.forEach(mechList => {
    const act: Record<string, boolean> = {};
    mechList.forEach(m => { act[m] = true; });
    tempPsg.applyActuatedState(act);
    const mechLabel = mechList.length ? mechList.join(' + ') : 'Open';
    const homeBonus =
      mechLabel === 'Open'
        ? 20
        : mechLabel === 'A + B' || mechLabel === 'P5 + P6'
        ? 18
        : mechLabel === 'A' || mechLabel === 'B' || mechLabel === 'LKL' || mechLabel === 'P5' || mechLabel === 'P6'
        ? 10
        : 0;
    const halfStopPenalty = mechLabel.includes('_Half') || mechLabel.includes('_Full') ? 8 : 0;

    for (let centerFret = 0; centerFret <= safeMaxFret; centerFret++) {
      const centerNotes = tempPsg.getNotesAt(centerFret);
      const hasRootAtCenter = centerNotes.some((d, idx) => !mutedSet.has(idx) && scale.contains(d) === 'R');
      if (!hasRootAtCenter) continue;

      const pocketStart = Math.max(0, Math.min(Math.max(11, safeMaxFret - 4), centerFret - 2));
      const validFrets = [pocketStart, pocketStart + 1, pocketStart + 2, pocketStart + 3, pocketStart + 4];
      const tightFrets = [centerFret - 1, centerFret, centerFret + 1];

      const foundTypes = new Set<string>();
      let tightHits = 0;
      let centerHits = 0;
      const matrix: Record<number, (string | number)[]> = {};

      validFrets.forEach(f => {
        matrix[f] = [];
        const notesAtF = tempPsg.getNotesAt(f);
        notesAtF.forEach((d, sIdx) => {
          if (mutedSet.has(sIdx) || !d?.note) {
            matrix[f][sIdx] = 0;
            return;
          }
          const role = scale.contains(d);
          matrix[f][sIdx] = role;
          if (role && typeof role === 'string') {
            foundTypes.add(role);
            if (tightFrets.includes(f)) tightHits++;
            if (f === centerFret) centerHits++;
          }
        });
      });

      const isComplete = [...requiredTypes].every(t => foundTypes.has(t));
      if (isComplete) {
        const registerBonus = centerFret >= 1 && centerFret <= 12 ? 6 : 0;
        pockets.push({
          centerFret,
          validFrets,
          mechList,
          mechLabel,
          matrix,
          coverage: foundTypes.size,
          score: centerHits * 12 + tightHits * 3 + homeBonus + registerBonus - mechList.length * 6 - halfStopPenalty
        });
      }
    }
  });

  pockets.sort((a, b) => b.score - a.score || a.centerFret - b.centerFret);
  return pockets.slice(0, 32);
}

const NNS_DEGREE_SEMITONES: Record<string, number> = {
  '1': 0, '#1': 1, 'b2': 1, '2': 2, '#2': 3, 'b3': 3, '3': 4,
  '4': 5, '#4': 6, 'b5': 6, '5': 7, '#5': 8, 'b6': 8, '6': 9,
  '#6': 10, 'bb7': 9, 'b7': 10, '7': 11
};

const CHORD_TOKEN_QUAL_MAP: Record<string, string> = {
  '': 'M', 'M': 'M', 'maj': 'M', 'Maj': 'M',
  'm': 'm', 'min': 'm', '-': 'm',
  '6': '6', 'M6': '6', 'maj6': '6',
  'm6': 'm6', 'min6': 'm6', '-6': 'm6',
  '6/9': '6/9', '69': '6/9', 'm6/9': 'm6/9', '-6/9': 'm6/9',
  'add9': 'add9', 'add2': 'add9', '2': 'add9',
  'm(add9)': 'm(add9)', 'madd9': 'm(add9)', 'min(add9)': 'm(add9)', '-add9': 'm(add9)',
  'aug': 'aug', '+': 'aug',
  'dim': 'dim', '°': 'dim', 'o': 'dim', '0': 'dim',
  '7': 'dom7', 'dom7': 'dom7',
  'maj7': 'M7', 'Maj7': 'M7', 'M7': 'M7', 'Δ7': 'M7', 'Δ': 'M7', '^': 'M7', '^7': 'M7',
  'm7': 'm7', 'min7': 'm7', '-7': 'm7',
  'm7b5': 'm7b5', '-7b5': 'm7b5', 'ø': 'm7b5', 'ø7': 'm7b5',
  'dim7': 'dim7', '°7': 'dim7', 'o7': 'dim7', '07': 'dim7',
  'm(maj7)': 'm(maj7)', 'mMaj7': 'm(maj7)', 'mM7': 'm(maj7)', 'mΔ7': 'm(maj7)', '-Δ7': 'm(maj7)', '-Δ': 'm(maj7)',
  'sus4': 'sus4', 'sus': 'sus4',
  'sus2': 'sus2',
  '7sus4': '7sus4', '7sus': '7sus4',
  '9sus4': '9sus4', '9sus': '9sus4',
  '9': 'dom9', 'dom9': 'dom9',
  'maj9': 'maj9', 'Maj9': 'maj9', 'M9': 'maj9', 'Δ9': 'maj9', '^9': 'maj9',
  'm9': 'm9', 'min9': 'm9', '-9': 'm9',
  'm11': 'm11', 'min11': 'm11', '-11': 'm11',
  '13': 'dom13', 'dom13': 'dom13',
  'maj13': 'maj13', 'Maj13': 'maj13', 'M13': 'maj13', 'Δ13': 'maj13',
  'm13': 'm13', 'min13': 'm13',
  '13sus4': '13sus4', '13sus': '13sus4',
  'maj7#11': 'maj7s11', 'Maj7#11': 'maj7s11', 'maj7s11': 'maj7s11', 'Δ7#11': 'maj7s11',
  'maj7#5': 'maj7s5', 'Maj7#5': 'maj7s5', 'maj7s5': 'maj7s5',
  '7b5': '7b5', '7#5': '7s5', '7s5': '7s5', '+7': '7s5', 'aug7': '7s5',
  '7b9': '7b9', '7#9': '7s9', '7s9': '7s9',
  '7#11': '7s11', '7s11': '7s11',
  '7b13': '7b13', '7♭13': '7b13',
  '7alt': '7alt', 'alt': '7alt'
};

export function parseChordSymbolTokenDetailed(
  rawToken: string,
  activeRoot = 'C'
): { slot: { root: string; type: string; bass: string } | null; warning?: string } {
  // Strip NNS diamonds <...>, ♦...♦, brackets [...], push/cutoff prefixes ^, >, ▲, • (preserve internal parens like m(add9) & m(maj7))
  let clean = String(rawToken || '')
    .trim()
    .replace(/^[<>♦▲•^[\](]+|[<>♦[\]↗↘]+$/g, '')
    .replace(/♭/g, 'b')
    .replace(/♯/g, '#')
    .trim();
  if (clean.endsWith(')') && !clean.includes('(')) {
    clean = clean.slice(0, -1).trim();
  }
  if (!clean || clean === '|' || clean === '•') return { slot: null };

  // Handle 6/9 before splitting on slash
  const has69 = clean.includes('6/9');
  const tokenForSplit = has69 ? clean.replace('6/9', '69') : clean;
  const [mainPartRaw, slashPart] = tokenForSplit.split('/');
  const mainPart = mainPartRaw.trim();

  const keyPC = Note.pitchClassFromName(activeRoot || 'C');
  const scaleArr = isSmartFlatKey(activeRoot) || Note.globalPreferFlats ? CHROMATIC_FLAT : CHROMATIC_SMART;
  let slashBassSpec = 'any';
  if (slashPart) {
    const sTrim = slashPart.trim().replace(/^[<>♦[\]()]+|[<>♦[\]()]+$/g, '');
    if (NNS_DEGREE_SEMITONES[sTrim] !== undefined) {
      slashBassSpec = `note:${scaleArr[((keyPC + NNS_DEGREE_SEMITONES[sTrim]) % 12 + 12) % 12]}`;
    } else if (sTrim === 'R') {
      slashBassSpec = 'R';
    } else {
      const sm = sTrim.match(/^([A-Ga-g][#b]?)/);
      if (sm) slashBassSpec = `note:${scaleArr[Note.pitchClassFromName(sm[1])]}`;
    }
  }

  let rootName: string | null = null;
  let qualRaw = '';

  // 1. Check Nashville Number System token: e.g. 1, 2-, 3-, 4, 5, 6-, 7°, b3, b6, b7, #4°, 1Δ, 57sus, 7-7b5
  const nnsMatch = mainPart.match(/^([b#]?[1-7])(.*)$/);
  if (nnsMatch && NNS_DEGREE_SEMITONES[nnsMatch[1]] !== undefined) {
    const degSemis = NNS_DEGREE_SEMITONES[nnsMatch[1]];
    rootName = scaleArr[((keyPC + degSemis) % 12 + 12) % 12];
    qualRaw = (nnsMatch[2] || '').trim().replace(/\s+/g, '');
  } else {
    // 2. Check Roman Numeral token: e.g. I, ii, iii, IV, V7, vi, vii°
    const romanMatch = mainPart.match(/^(b|#)?(VII|VI|IV|V|III|II|I|vii|vi|iv|v|iii|ii|i)(.*)$/);
    if (romanMatch && !/^[A-G][#b]?/.test(mainPart)) {
      const acc = romanMatch[1] === 'b' ? -1 : (romanMatch[1] === '#' ? 1 : 0);
      const rom = romanMatch[2];
      const isLower = rom === rom.toLowerCase();
      const romSteps: Record<string, number> = { i: 0, ii: 2, iii: 4, iv: 5, v: 7, vi: 9, vii: 11 };
      rootName = scaleArr[((keyPC + (romSteps[rom.toLowerCase()] || 0) + acc) % 12 + 12) % 12];
      qualRaw = (romanMatch[3] || '').trim().replace(/\s+/g, '');
      if (isLower && qualRaw === '7') qualRaw = 'm7';
      else if (!qualRaw && isLower) qualRaw = 'm';
    } else {
      // 3. Standard Letter Chord token: e.g. C, F#m7, Bbmaj7, G7sus4
      const rootMatch = mainPart.match(/^([A-Ga-g][#b]?)(.*)$/);
      if (!rootMatch) return { slot: null };
      const explicitRoot = rootMatch[1];
      const explicitPreferFlat = explicitRoot.includes('b') || scaleArr === CHROMATIC_FLAT;
      rootName = (explicitPreferFlat ? CHROMATIC_FLAT : CHROMATIC_SMART)[Note.pitchClassFromName(explicitRoot)];
      qualRaw = (rootMatch[2] || '').trim().replace(/\s+/g, '');
    }
  }

  const matchedType = CHORD_TOKEN_QUAL_MAP[qualRaw] || CHORD_TOKEN_QUAL_MAP[qualRaw.toLowerCase()];
  if (!matchedType) {
    return {
      slot: {
        root: rootName,
        type: 'M',
        bass: slashBassSpec
      },
      warning: qualRaw ? `Unsupported suffix "${qualRaw}" on ${rawToken} → defaulted to Major triad` : undefined
    };
  }

  return {
    slot: {
      root: rootName,
      type: matchedType,
      bass: slashBassSpec
    }
  };
}

export function parseChordSymbolToken(rawToken: string, activeRoot = 'C'): { root: string; type: string; bass: string } | null {
  return parseChordSymbolTokenDetailed(rawToken, activeRoot).slot;
}

export function chordSlotToNashvilleNumber(
  slot: { root: string; type?: string; typeName?: string; bass?: string },
  activeRoot = 'C'
): string {
  const keyPC = Note.pitchClassFromName(activeRoot || 'C');
  const rootPC = Note.pitchClassFromName(slot?.root || 'C');
  const diff = ((rootPC - keyPC) % 12 + 12) % 12;
  const semiToDeg: Record<number, string> = {
    0: '1', 1: 'b2', 2: '2', 3: 'b3', 4: '3', 5: '4',
    6: '#4', 7: '5', 8: 'b6', 9: '6', 10: 'b7', 11: '7'
  };
  const deg = semiToDeg[diff] || '1';
  const rawType = slot?.type || slot?.typeName || 'M';
  const typeToNns: Record<string, string> = {
    M: '', m: '-', '6': '6', m6: '-6', '6/9': '6/9', 'm6/9': '-6/9',
    aug: '+', dim: '°', dom7: '7', M7: 'Δ', m7: '-7',
    m7b5: '-7b5', dim7: '°7', 'm(maj7)': '-Δ7', '7sus4': '7sus',
    '9sus4': '9sus', dom9: '9', maj9: 'Δ9', m9: '-9', m11: '-11',
    dom13: '13', maj13: 'Δ13', m13: '-13', '13sus4': '13sus',
    maj7s11: 'Δ#11', maj7s5: 'Δ+',
    '7b5': '7b5', '7s5': '+7', '7b9': '7b9', '7s9': '7#9', '7s11': '7#11', '7b13': '7b13', '7alt': '7alt',
    add9: 'add9', 'm(add9)': '-add9', sus4: 'sus4', sus2: 'sus2'
  };
  const q = typeToNns[rawType] !== undefined ? typeToNns[rawType] : String(rawType || '');
  let bassPart = '';
  if (slot?.bass && slot.bass !== 'any' && slot.bass !== 'R') {
    if (slot.bass.startsWith('note:')) {
      const bPC = Note.pitchClassFromName(slot.bass.slice(5));
      const bDiff = ((bPC - keyPC) % 12 + 12) % 12;
      bassPart = `/${semiToDeg[bDiff] || '1'}`;
    } else if (slot.bass === '3') {
      const bDiff = ((diff + (rawType.startsWith('m') && !rawType.startsWith('maj') ? 3 : 4)) % 12 + 12) % 12;
      bassPart = `/${semiToDeg[bDiff] || '3'}`;
    } else if (slot.bass === '5') {
      const bDiff = ((diff + 7) % 12 + 12) % 12;
      bassPart = `/${semiToDeg[bDiff] || '5'}`;
    }
  }
  return `${deg}${q}${bassPart}`;
}

export function chordSlotToNnsItem(
  slot: { root: string; type?: string; typeName?: string; bass?: string },
  activeRoot = 'C'
): { degree: string; quality: string; bassDegree?: string } {
  const keyPC = Note.pitchClassFromName(activeRoot || 'C');
  const rootPC = Note.pitchClassFromName(slot?.root || 'C');
  const diff = ((rootPC - keyPC) % 12 + 12) % 12;
  const semiToDeg: Record<number, string> = {
    0: '1', 1: 'b2', 2: '2', 3: 'b3', 4: '3', 5: '4',
    6: '#4', 7: '5', 8: 'b6', 9: '6', 10: 'b7', 11: '7'
  };
  const degree = semiToDeg[diff] || '1';
  const rawType = slot?.type || slot?.typeName || 'M';
  const typeToNns: Record<string, string> = {
    M: '', m: '-', '6': '6', m6: '-6', '6/9': '6/9', 'm6/9': '-6/9',
    aug: '+', dim: '°', dom7: '7', M7: 'Δ', m7: '-7',
    m7b5: 'ø', dim7: '°7', 'm(maj7)': '-Δ7', '7sus4': '7sus',
    '9sus4': '9sus', dom9: '9', maj9: 'Δ9', m9: '-9', m11: '-11',
    dom13: '13', maj13: 'Δ13', m13: '-13', '13sus4': '13sus',
    maj7s11: 'Δ#11', maj7s5: 'Δ+',
    '7b5': '7b5', '7s5': '+7', '7b9': '7b9', '7s9': '7#9', '7s11': '7#11', '7b13': '7b13', '7alt': '7alt',
    add9: 'add9', 'm(add9)': '-add9', sus4: 'sus4', sus2: 'sus2'
  };
  const quality = typeToNns[rawType] !== undefined ? typeToNns[rawType] : String(rawType || '');
  let bassDegree: string | undefined;
  if (slot?.bass && slot.bass !== 'any' && slot.bass !== 'R') {
    if (slot.bass.startsWith('note:')) {
      const bPC = Note.pitchClassFromName(slot.bass.slice(5));
      const bDiff = ((bPC - keyPC) % 12 + 12) % 12;
      bassDegree = semiToDeg[bDiff] || '1';
    } else if (slot.bass === '3') {
      const bDiff = ((diff + (rawType.startsWith('m') && !rawType.startsWith('maj') ? 3 : 4)) % 12 + 12) % 12;
      bassDegree = semiToDeg[bDiff] || '3';
    } else if (slot.bass === '5') {
      const bDiff = ((diff + 7) % 12 + 12) % 12;
      bassDegree = semiToDeg[bDiff] || '5';
    }
  }
  return { degree, quality, bassDegree };
}

export function nnsChordItemToChordSlot(
  item: { degree: string; quality: string; bassDegree?: string },
  activeRoot = 'C'
): { root: string; type: string; bass: string } {
  if (String(item.degree || '').trim().toUpperCase() === 'NC') {
    return { root: 'NC', type: 'M', bass: 'any' };
  }
  const token = `${item.degree || '1'}${item.quality || ''}${item.bassDegree ? `/${item.bassDegree}` : ''}`;
  return parseChordSymbolToken(token, activeRoot) || { root: activeRoot || 'C', type: 'M', bass: 'any' };
}

interface ExtractedGripVoice {
  sIdx: number;
  midi: number;
  pc: number;
  role: string;
  fret: number;
}

function extractGripActiveVoices(grip: GripCandidate): ExtractedGripVoice[] {
  const active: ExtractedGripVoice[] = [];
  (grip.strings || []).forEach((role, sIdx) => {
    const nd = grip.notesData?.[sIdx];
    if (!role || !nd?.note) return;
    const f = grip.stringFrets?.[sIdx] ?? grip.fret;
    active.push({
      sIdx,
      midi: nd.note.num,
      pc: nd.note.getPitchClass(),
      role: String(role),
      fret: f
    });
  });
  active.sort((a, b) => a.midi - b.midi || b.sIdx - a.sIdx);
  return active;
}

function isGuideSeventhRole(role: string): boolean {
  return role === 'm7' || role === 'M7' || role === 'd7' || role === 'M6' || role === 'P4';
}

function isGuideThirdRole(role: string): boolean {
  return role === 'M3' || role === 'm3';
}

function computeMechTransitionStats(
  prevMechs: string[],
  currMechs: string[],
  psg: PedalSteelGuitar
): { sharedMechs: number; exclusiveConflicts: number; mechChanges: number; mechDeltaLabel: string; penalty: number } {
  const prevSet = new Set(prevMechs);
  const currSet = new Set(currMechs);
  let sharedMechs = 0;
  let added: string[] = [];
  let removed: string[] = [];

  currMechs.forEach(m => {
    if (prevSet.has(m)) sharedMechs++;
    else added.push(m);
  });
  prevMechs.forEach(m => {
    if (!currSet.has(m)) removed.push(m);
  });

  // Only penalize rapid same-knee/mutually-exclusive lever reversals declared in copedent exclusivityRules
  // (never penalize valid non-adjacent floor pedals like C6 P5+P7 / P5+P8).
  let exclusiveConflicts = 0;
  for (const pm of removed) {
    for (const cm of added) {
      if (psg.exclusivityRules?.[pm]?.includes(cm) || psg.exclusivityRules?.[cm]?.includes(pm)) {
        exclusiveConflicts++;
      }
    }
  }

  const mechChanges = added.length + removed.length;
  const labelParts = [
    ...added.map(m => `+${m.replace('_Full', '').replace('_Half', '½')}`),
    ...removed.map(m => `-${m.replace('_Full', '').replace('_Half', '½')}`)
  ];
  const mechDeltaLabel = labelParts.slice(0, 2).join(' ');
  const penalty = exclusiveConflicts * 4.5 + mechChanges * 0.45 - sharedMechs * 0.65;
  return { sharedMechs, exclusiveConflicts, mechChanges, mechDeltaLabel, penalty };
}

export function analyzeVoiceLeadingTransition(
  prevGrip: GripCandidate,
  currGrip: GripCandidate,
  psg: PedalSteelGuitar,
  profile: VoiceLeadingProfileId = 'pedal_pocket',
  currFitScoreAdjustment = 0
): VoiceLeadingTransition {
  const fretDelta = currGrip.fret - prevGrip.fret;
  const absFretDelta = Math.abs(fretDelta);

  const prevVoices = extractGripActiveVoices(prevGrip);
  const currVoices = extractGripActiveVoices(currGrip);
  const prevByStr = new Map<number, ExtractedGripVoice>();
  const prevMidis = new Set<number>();
  prevVoices.forEach(v => {
    prevByStr.set(v.sIdx, v);
    prevMidis.add(v.midi);
  });

  let commonTones = 0;
  let sameStringTones = 0;
  let pedalBendTones = 0;
  let sharedPickedStrings = 0;
  let guideToneResolutions = 0;
  const voiceMotions: VoiceLeadingMotionEdge[] = [];
  const matchedPrevStrings = new Set<number>();
  const unmatchedCurr: ExtractedGripVoice[] = [];

  const mechStats = computeMechTransitionStats(prevGrip.mechList || [], currGrip.mechList || [], psg);

  currVoices.forEach(cv => {
    if (prevMidis.has(cv.midi)) commonTones++;
    const pv = prevByStr.get(cv.sIdx);
    if (pv) {
      sharedPickedStrings++;
      matchedPrevStrings.add(pv.sIdx);
      const semi = cv.midi - pv.midi;
      const absSemi = Math.abs(semi);
      const isGuideRes =
        absSemi >= 1 &&
        absSemi <= 2 &&
        ((isGuideSeventhRole(pv.role) && isGuideThirdRole(cv.role)) ||
          (isGuideThirdRole(pv.role) && isGuideSeventhRole(cv.role)));
      if (isGuideRes) guideToneResolutions++;

      if (semi === 0) {
        sameStringTones++;
        voiceMotions.push({
          prevStringIdx: pv.sIdx,
          currStringIdx: cv.sIdx,
          prevMidi: pv.midi,
          currMidi: cv.midi,
          semitoneDelta: 0,
          kind: 'tie',
          isGuideToneResolution: isGuideRes
        });
      } else if (absFretDelta === 0 && absSemi >= 1 && absSemi <= 3) {
        pedalBendTones++;
        voiceMotions.push({
          prevStringIdx: pv.sIdx,
          currStringIdx: cv.sIdx,
          prevMidi: pv.midi,
          currMidi: cv.midi,
          semitoneDelta: semi,
          kind: 'pedal_bend',
          mechDeltaLabel: mechStats.mechDeltaLabel || (semi > 0 ? `+${semi}st` : `${semi}st`),
          isGuideToneResolution: isGuideRes
        });
      } else {
        voiceMotions.push({
          prevStringIdx: pv.sIdx,
          currStringIdx: cv.sIdx,
          prevMidi: pv.midi,
          currMidi: cv.midi,
          semitoneDelta: semi,
          kind: absFretDelta > 0 ? 'slide' : 'voice_step',
          mechDeltaLabel: mechStats.mechDeltaLabel || undefined,
          isGuideToneResolution: isGuideRes
        });
      }
    } else {
      unmatchedCurr.push(cv);
    }
  });

  // Pair remaining unmatched voices smoothly so Thread Ribbon can depict voice crossing / string handoffs
  const unmatchedPrev = prevVoices.filter(pv => !matchedPrevStrings.has(pv.sIdx));
  const usedPrevIdx = new Set<number>();
  unmatchedCurr.forEach(cv => {
    let bestIdx = -1;
    let bestDist = Infinity;
    unmatchedPrev.forEach((pv, pIdx) => {
      if (usedPrevIdx.has(pIdx)) return;
      const d = Math.abs(cv.midi - pv.midi);
      if (d <= 5 && d < bestDist) {
        bestDist = d;
        bestIdx = pIdx;
      }
    });
    if (bestIdx >= 0) {
      usedPrevIdx.add(bestIdx);
      const pv = unmatchedPrev[bestIdx];
      const semi = cv.midi - pv.midi;
      const absSemi = Math.abs(semi);
      const isGuideRes =
        absSemi >= 1 &&
        absSemi <= 2 &&
        ((isGuideSeventhRole(pv.role) && isGuideThirdRole(cv.role)) ||
          (isGuideThirdRole(pv.role) && isGuideSeventhRole(cv.role)));
      if (isGuideRes) guideToneResolutions++;
      voiceMotions.push({
        prevStringIdx: pv.sIdx,
        currStringIdx: cv.sIdx,
        prevMidi: pv.midi,
        currMidi: cv.midi,
        semitoneDelta: semi,
        kind: 'voice_step',
        isGuideToneResolution: isGuideRes
      });
    }
  });

  const prevBassMidi = prevVoices[0]?.midi ?? prevGrip.bassMidi;
  const currBassMidi = currVoices[0]?.midi ?? currGrip.bassMidi;
  const bassDelta =
    currBassMidi !== undefined && prevBassMidi !== undefined ? Math.abs(currBassMidi - prevBassMidi) : 0;

  const prevTopMidi = prevVoices[prevVoices.length - 1]?.midi ?? prevGrip.topMidi;
  const currTopMidi = currVoices[currVoices.length - 1]?.midi ?? currGrip.topMidi;
  const topMidiDelta =
    currTopMidi !== undefined && prevTopMidi !== undefined ? Math.abs(currTopMidi - prevTopMidi) : 0;

  const voiceCountDelta = Math.abs(currVoices.length - prevVoices.length);
  const currMechCount = currGrip.mechList?.length || 0;

  let cost = 0;
  if (profile === 'singing_top') {
    const leapPenalty = topMidiDelta > 4 ? (topMidiDelta - 4) * 2.2 : 0;
    cost =
      topMidiDelta * 2.4 +
      leapPenalty +
      absFretDelta * 2.6 -
      sameStringTones * 2.1 -
      pedalBendTones * 1.9 -
      sharedPickedStrings * 0.8 -
      commonTones * 1.1 -
      guideToneResolutions * 1.4 +
      bassDelta * 0.25 +
      voiceCountDelta * 1.1 +
      mechStats.penalty * 0.75 +
      currMechCount * 0.4 -
      currFitScoreAdjustment;
  } else if (profile === 'bar_glides') {
    const largeJumpPenalty = absFretDelta > 4 ? (absFretDelta - 4) * 2.5 : 0;
    cost =
      absFretDelta * 1.9 +
      largeJumpPenalty -
      sharedPickedStrings * 1.6 -
      sameStringTones * 2.2 -
      commonTones * 1.1 +
      topMidiDelta * 0.9 +
      bassDelta * 0.35 +
      voiceCountDelta * 1.1 +
      currMechCount * 1.8 +
      mechStats.penalty -
      (currGrip.isSlant ? 1.6 : 0) -
      currFitScoreAdjustment;
  } else if (profile === 'guide_shells') {
    cost =
      absFretDelta * 3.8 -
      guideToneResolutions * 3.6 -
      pedalBendTones * 2.6 -
      sameStringTones * 2.8 -
      sharedPickedStrings * 1.0 -
      commonTones * 1.2 +
      topMidiDelta * 0.75 +
      bassDelta * 0.25 +
      voiceCountDelta * 1.0 +
      mechStats.penalty +
      currMechCount * 0.45 -
      currFitScoreAdjustment;
  } else {
    // 'pedal_pocket' (Default)
    cost =
      absFretDelta * 4.8 -
      sameStringTones * 3.4 -
      pedalBendTones * 2.8 -
      sharedPickedStrings * 1.1 -
      commonTones * 1.3 -
      guideToneResolutions * 1.8 +
      topMidiDelta * 0.55 +
      bassDelta * 0.3 +
      voiceCountDelta * 1.4 +
      mechStats.penalty +
      currMechCount * 0.55 -
      currFitScoreAdjustment;
  }

  return {
    fretDelta,
    absFretDelta,
    commonTones,
    sameStringTones,
    pedalBendTones,
    sharedPickedStrings,
    topMidiDelta,
    guideToneResolutions,
    mechTransitionPenalty: mechStats.penalty,
    bassDelta,
    cost,
    voiceMotions
  };
}

export function computeProgressionVoiceLeading(
  slots: { root: string; type: string; bass: string; lockedGrip?: GripCandidate; beats?: number }[],
  psg: PedalSteelGuitar,
  anchorZone = 'any',
  grabFilter = '4',
  highlightedFret = 3,
  stepOverrides: Record<number, number> = {},
  options: ProgressionSolverOptions = {}
): ProgressionPathStep[] {
  const profile: VoiceLeadingProfileId = options?.profile ?? 'pedal_pocket';
  const solverMaxFret = Math.min(24, Math.max(11, options?.maxFret ?? 15));
  const allowRootlessOpt = Boolean(options?.allowRootless || profile === 'guide_shells');
  const includeSlantsOpt = Boolean(options?.includeSlants || profile === 'bar_glides');
  const loopTurnaround = Boolean(options?.loopTurnaround);

  let minFret = 0;
  let maxFret = solverMaxFret;
  if (anchorZone === '0-4') { minFret = 0; maxFret = 4; }
  else if (anchorZone === '3-7') { minFret = 3; maxFret = 7; }
  else if (anchorZone === '5-9') { minFret = 5; maxFret = 9; }
  else if (anchorZone === '7-11') { minFret = 7; maxFret = 11; }
  else if (anchorZone === 'locked') {
    const safeHighlight = highlightedFret !== undefined && highlightedFret !== null ? highlightedFret : 3;
    const center = Math.max(0, Math.min(solverMaxFret, safeHighlight));
    minFret = Math.max(0, center - 2);
    maxFret = Math.min(solverMaxFret, center + 2);
  }

  const candidateFitBonus = (cand: GripCandidate, targetChord: Chord): number => {
    const active = extractGripActiveVoices(cand);
    const presentRoles = new Set(active.map(v => v.role));
    const hasThird =
      presentRoles.has('M3') || presentRoles.has('m3') || presentRoles.has('P4') || presentRoles.has('M2');
    const hasSeventhOrExt =
      presentRoles.has('m7') ||
      presentRoles.has('M7') ||
      presentRoles.has('d7') ||
      presentRoles.has('M6') ||
      presentRoles.has('M9') ||
      presentRoles.has('s11');
    const needsSeventh = targetChord.tones.some(t =>
      ['m7', 'M7', 'd7'].includes(t.type)
    );
    const bassMidi = active[0]?.midi;
    const exactBassMatch =
      !targetChord.targetBassNote ||
      (bassMidi !== undefined && new Note(bassMidi).equalIgnoreOctave(targetChord.targetBassNote));

    let bonus = 0;
    if (needsSeventh && hasThird && hasSeventhOrExt) bonus += 2.5;
    else if (needsSeventh && (!hasThird || !hasSeventhOrExt)) bonus -= 4.5;
    if (targetChord.targetBassNote && !exactBassMatch) bonus -= 5.0;
    if (!allowRootlessOpt && !cand.isRootless && presentRoles.has('R')) bonus += 0.8;
    if (cand.fret >= minFret && cand.fret <= maxFret) bonus += 1.5;
    return bonus;
  };

  const stepCandidates = slots.map(slot => {
    const c = new Chord(slot.root, slot.type, slot.bass);
    if ((slot as any).customChordLabel) {
      c.name = (slot as any).customChordLabel;
    }
    const posOpts = { allowRootless: allowRootlessOpt, maxFret: solverMaxFret, maxResults: 240 };

    // Graceful ladder: requested grabFilter -> rootless fallback -> bass='any' fallback -> 3-str / 'all' fallback
    let allGrips = findChordPositions(c, psg, false, grabFilter, includeSlantsOpt, 2, new Set(), posOpts);
    if (!allGrips.length && !allowRootlessOpt) {
      allGrips = findChordPositions(c, psg, false, grabFilter, includeSlantsOpt, 2, new Set(), {
        ...posOpts,
        allowRootless: true
      });
    }
    if (!allGrips.length && slot.bass !== 'any') {
      const noBassChord = new Chord(slot.root, slot.type, 'any');
      allGrips = findChordPositions(noBassChord, psg, false, grabFilter, includeSlantsOpt, 2, new Set(), posOpts);
      if (!allGrips.length) {
        allGrips = findChordPositions(noBassChord, psg, false, grabFilter, includeSlantsOpt, 2, new Set(), {
          ...posOpts,
          allowRootless: true
        });
      }
    }
    if (!allGrips.length && grabFilter !== '3' && grabFilter !== 'all') {
      if (grabFilter !== '4') {
        allGrips = findChordPositions(c, psg, false, '4', includeSlantsOpt, 2, new Set(), {
          ...posOpts,
          allowRootless: true
        });
      }
      if (!allGrips.length) {
        allGrips = findChordPositions(c, psg, false, '3', includeSlantsOpt, 2, new Set(), {
          ...posOpts,
          allowRootless: true
        });
      }
    }
    if (!allGrips.length && grabFilter !== 'all') {
      allGrips = findChordPositions(new Chord(slot.root, slot.type, 'any'), psg, false, 'all', includeSlantsOpt, 2, new Set(), {
        ...posOpts,
        allowRootless: true
      });
    }

    // Ensure every candidate carries topMidi & bassMidi consistently
    allGrips = allGrips.map(g => {
      const voices = extractGripActiveVoices(g);
      const bass = voices[0];
      const top = voices[voices.length - 1];
      return {
        ...g,
        bassStringIdx: bass?.sIdx ?? g.bassStringIdx,
        bassMidi: bass?.midi ?? g.bassMidi,
        bassToneType: bass?.role ?? g.bassToneType,
        topStringIdx: top?.sIdx ?? g.topStringIdx,
        topMidi: top?.midi ?? g.topMidi,
        topToneType: top?.role ?? g.topToneType
      };
    });

    let filtered = allGrips.filter(g => g.fret >= minFret && g.fret <= maxFret);
    if (!filtered.length) filtered = allGrips;
    let candidates = filtered.slice(0, 24);

    if (slot.lockedGrip && Array.isArray(slot.lockedGrip.strings) && slot.lockedGrip.strings.some(Boolean)) {
      const tempPsg = psg.getCopy();
      const act: Record<string, boolean> = {};
      (slot.lockedGrip.mechList || []).forEach(m => { act[m] = true; });
      tempPsg.applyActuatedState(act);
      const ensuredNotesData = slot.lockedGrip.strings.map((role, sIdx) => {
        if (!role) return null;
        const f = slot.lockedGrip!.stringFrets?.[sIdx] ?? slot.lockedGrip!.fret;
        return tempPsg.getNoteAt(sIdx, f);
      });
      const pinnedRaw: GripCandidate = {
        ...slot.lockedGrip,
        notesData: ensuredNotesData,
        chord: c
      };
      const pinnedVoices = extractGripActiveVoices(pinnedRaw);
      const pinnedCandidate: GripCandidate = {
        ...pinnedRaw,
        bassStringIdx: pinnedVoices[0]?.sIdx ?? slot.lockedGrip.bassStringIdx ?? 0,
        bassMidi: pinnedVoices[0]?.midi,
        topStringIdx: pinnedVoices[pinnedVoices.length - 1]?.sIdx,
        topMidi: pinnedVoices[pinnedVoices.length - 1]?.midi
      };
      const rest = candidates.filter(
        cand =>
          !(
            cand.fret === pinnedCandidate.fret &&
            cand.mechLabel === pinnedCandidate.mechLabel &&
            cand.strings.map(Boolean).join(',') === pinnedCandidate.strings.map(Boolean).join(',')
          )
      );
      candidates = [pinnedCandidate, ...rest].slice(0, 24);
    }

    const fitBonuses = candidates.map(cand => candidateFitBonus(cand, c));

    return {
      chord: c,
      candidates,
      fitBonuses,
      hasLockedGrip: Boolean(slot.lockedGrip && slot.lockedGrip.strings?.some(Boolean))
    };
  });

  const nSteps = stepCandidates.length;
  if (!nSteps) return [];

  const preferredStartFret = anchorZone === 'locked' ? (highlightedFret ?? 3) : 3;
  const step0ForcedIdx =
    stepOverrides[0] !== undefined
      ? stepOverrides[0]
      : stepCandidates[0].hasLockedGrip
        ? 0
        : undefined;

  const solveFromStartIndices = (forcedStartIdx?: number) => {
    const dp = stepCandidates.map(sc =>
      sc.candidates.map(() => ({
        cost: Infinity,
        prevIdx: -1,
        transition: null as VoiceLeadingTransition | null
      }))
    );

    stepCandidates[0].candidates.forEach((cand, cIdx) => {
      const effectiveForced = forcedStartIdx !== undefined ? forcedStartIdx : step0ForcedIdx;
      if (effectiveForced !== undefined && effectiveForced !== cIdx) {
        dp[0][cIdx].cost = 99999;
      } else {
        dp[0][cIdx].cost =
          Math.abs(cand.fret - preferredStartFret) * 1.4 +
          (cand.mechList?.length || 0) * 1.0 -
          (cand.score || 50) * 0.08 -
          stepCandidates[0].fitBonuses[cIdx];
      }
    });

    for (let step = 1; step < nSteps; step++) {
      const currList = stepCandidates[step].candidates;
      const prevList = stepCandidates[step - 1].candidates;
      const forcedIdx =
        stepOverrides[step] !== undefined
          ? stepOverrides[step]
          : stepCandidates[step].hasLockedGrip
            ? 0
            : undefined;

      currList.forEach((currGrip, cIdx) => {
        if (forcedIdx !== undefined && forcedIdx !== cIdx) {
          dp[step][cIdx].cost = 999999;
          return;
        }
        const fitBonus = stepCandidates[step].fitBonuses[cIdx] || 0;
        prevList.forEach((prevGrip, pIdx) => {
          const trans = analyzeVoiceLeadingTransition(prevGrip, currGrip, psg, profile, fitBonus);
          const totalCost = dp[step - 1][pIdx].cost + trans.cost;
          if (totalCost < dp[step][cIdx].cost) {
            dp[step][cIdx] = {
              cost: totalCost,
              prevIdx: pIdx,
              transition: trans
            };
          }
        });
      });
    }

    return dp;
  };

  let bestDp = solveFromStartIndices();
  let bestLastIdx = 0;
  let bestLastCost = Infinity;

  if (loopTurnaround && nSteps >= 2 && stepCandidates[0].candidates.length > 0) {
    const startCandidates =
      step0ForcedIdx !== undefined
        ? [step0ForcedIdx]
        : stepCandidates[0].candidates.map((_, idx) => idx);

    for (const s0 of startCandidates) {
      if (s0 < 0 || s0 >= stepCandidates[0].candidates.length) continue;
      const candidateDp = solveFromStartIndices(s0);
      const startGrip = stepCandidates[0].candidates[s0];
      const startFit = stepCandidates[0].fitBonuses[s0] || 0;
      const lastArr = candidateDp[nSteps - 1] || [];
      lastArr.forEach((cell, lastIdx) => {
        const endGrip = stepCandidates[nSteps - 1].candidates[lastIdx];
        if (!endGrip || cell.cost >= 900000) return;
        const wrapTrans = analyzeVoiceLeadingTransition(endGrip, startGrip, psg, profile, startFit);
        const cyclicCost = cell.cost + wrapTrans.cost;
        if (cyclicCost < bestLastCost) {
          bestLastCost = cyclicCost;
          bestLastIdx = lastIdx;
          bestDp = candidateDp;
        }
      });
    }
  } else {
    const lastStepArr = bestDp[nSteps - 1] || [];
    lastStepArr.forEach((cell, idx) => {
      if (cell.cost < bestLastCost) {
        bestLastCost = cell.cost;
        bestLastIdx = idx;
      }
    });
  }

  const resultPath: ProgressionPathStep[] = new Array(nSteps);
  let curIdx = bestLastIdx;
  for (let step = nSteps - 1; step >= 0; step--) {
    const sc = stepCandidates[step];
    const cand = sc.candidates[curIdx];
    if (cand) {
      resultPath[step] = {
        ...cand,
        chord: sc.chord,
        candidateIdx: curIdx,
        allCandidates: sc.candidates,
        transition: bestDp[step][curIdx]?.transition || null
      };
    }
    curIdx = bestDp[step][curIdx]?.prevIdx ?? 0;
    if (curIdx < 0) curIdx = 0;
  }

  return resultPath.filter(Boolean);
}

export function generateHeapPermutations(arr: number[]): number[][] {
  const res: number[][] = [];
  const n = arr.length;
  const c = new Array(n).fill(0);
  const a = [...arr];
  res.push([...a]);
  let i = 0;
  while (i < n) {
    if (c[i] < i) {
      if (i % 2 === 0) [a[0], a[i]] = [a[i], a[0]];
      else [a[c[i]], a[i]] = [a[i], a[c[i]]];
      res.push([...a]);
      c[i]++;
      i = 0;
    } else {
      c[i] = 0;
      i++;
    }
  }
  return res;
}

export const RH_PRESET_4STR: RightHandExercise[] = [
  { exerciseNumber: 1,  permutation: [8, 7, 6, 5], fingering: ['T', 'T', 'I', 'M'] },
  { exerciseNumber: 2,  permutation: [7, 6, 5, 8], fingering: ['T', 'I', 'M', 'T'] },
  { exerciseNumber: 3,  permutation: [6, 5, 8, 7], fingering: ['I', 'M', 'T', 'T'] },
  { exerciseNumber: 4,  permutation: [5, 8, 7, 6], fingering: ['M', 'T', 'I', 'M'] },
  { exerciseNumber: 5,  permutation: [5, 6, 7, 8], fingering: ['M', 'M', 'I', 'T'] },
  { exerciseNumber: 6,  permutation: [6, 7, 8, 5], fingering: ['M', 'I', 'T', 'M'] },
  { exerciseNumber: 7,  permutation: [7, 8, 5, 6], fingering: ['I', 'T', 'M', 'I'] },
  { exerciseNumber: 8,  permutation: [8, 5, 6, 7], fingering: ['T', 'M', 'I', 'T'] },
  { exerciseNumber: 9,  permutation: [5, 7, 6, 8], fingering: ['M', 'T', 'I', 'T'] },
  { exerciseNumber: 10, permutation: [7, 6, 8, 5], fingering: ['I', 'M', 'T', 'M'] },
  { exerciseNumber: 11, permutation: [6, 8, 5, 7], fingering: ['M', 'T', 'M', 'T'] },
  { exerciseNumber: 12, permutation: [8, 5, 7, 6], fingering: ['T', 'M', 'T', 'I'] },
  { exerciseNumber: 13, permutation: [7, 5, 8, 6], fingering: ['T', 'M', 'T', 'M'] },
  { exerciseNumber: 14, permutation: [5, 8, 6, 7], fingering: ['M', 'T', 'M', 'I'] },
  { exerciseNumber: 15, permutation: [8, 6, 7, 5], fingering: ['T', 'M', 'I', 'M'] },
  { exerciseNumber: 16, permutation: [6, 7, 5, 8], fingering: ['I', 'T', 'M', 'T'] },
  { exerciseNumber: 17, permutation: [5, 6, 8, 7], fingering: ['M', 'I', 'T', 'I'] },
  { exerciseNumber: 18, permutation: [6, 8, 7, 5], fingering: ['M', 'T', 'I', 'M'] },
  { exerciseNumber: 19, permutation: [8, 7, 5, 6], fingering: ['T', 'I', 'M', 'M'] },
  { exerciseNumber: 20, permutation: [7, 5, 6, 8], fingering: ['T', 'M', 'I', 'T'] },
  { exerciseNumber: 21, permutation: [8, 6, 5, 7], fingering: ['T', 'I', 'M', 'T'] },
  { exerciseNumber: 22, permutation: [6, 5, 7, 8], fingering: ['I', 'M', 'I', 'T'] },
  { exerciseNumber: 23, permutation: [5, 7, 8, 6], fingering: ['M', 'I', 'T', 'M'] },
  { exerciseNumber: 24, permutation: [7, 8, 6, 5], fingering: ['I', 'T', 'T', 'M'] }
];

export const RH_BASE_5_PERMS = generateHeapPermutations([9, 8, 7, 6, 5]);

export const RH_PRESET_5STR_4F: RightHandExercise[] = RH_BASE_5_PERMS.map((perm, idx) => {
  const fmap: Record<number, string> = { 9: 'T', 8: 'I', 7: 'M', 6: 'R', 5: 'R' };
  return { exerciseNumber: idx + 1, permutation: perm, fingering: perm.map(s => fmap[s]) };
});

export const RH_PRESET_5STR_3F: RightHandExercise[] = RH_BASE_5_PERMS.map((perm, idx) => {
  const fmap: Record<number, string> = { 9: 'T', 8: 'T', 7: 'I', 6: 'M', 5: 'M' };
  return { exerciseNumber: idx + 1, permutation: perm, fingering: perm.map(s => fmap[s]) };
});

export function transposeRhExerciseToGroup(
  ex: RightHandExercise,
  groupStr: string,
  wantCount: number | null = null
): RightHandExercise {
  const len = wantCount || ex.permutation.length;
  const default4 = [8, 7, 6, 5];
  const default5 = [9, 8, 7, 6, 5];
  let targetGroup = len === 5 ? default5 : default4;

  if (groupStr === 'random') {
    const pools4 = [[8,7,6,5], [7,6,5,4], [6,5,4,3], [5,4,3,2], [4,3,2,1], [10,8,6,5]];
    const pools5 = [[9,8,7,6,5], [8,7,6,5,4], [7,6,5,4,3], [6,5,4,3,2], [5,4,3,2,1]];
    const pool = len === 5 ? pools5 : pools4;
    targetGroup = pool[Math.floor(Math.random() * pool.length)];
  } else if (groupStr) {
    const parsed = groupStr.split(',').map(Number).filter(Boolean);
    if (parsed.length === len) targetGroup = parsed;
  }

  const sortedOrig = [...ex.permutation].sort((a, b) => b - a);
  const sortedTarget = [...targetGroup].sort((a, b) => b - a);
  const rankMap: Record<number, number> = {};
  sortedOrig.forEach((sNum, rIdx) => { rankMap[sNum] = sortedTarget[rIdx] || sNum; });

  return {
    ...ex,
    permutation: ex.permutation.map(sNum => rankMap[sNum] || sNum)
  };
}

export function formatTabNoteCell(n: any): string {
  if (!n || n.fret === undefined) return '';
  const mechs = (n.mechs || []).join('');
  if (n.art === 'slide') return `/${n.fret}${mechs}`;
  if (n.art === 'bend') return `${n.fret}↗${mechs}`;
  if (n.art === 'release') return `${n.fret}↘${mechs}`;
  if (n.tie || n.art === 'tie') return `(${n.fret}${mechs})`;
  return `${n.fret}${mechs}`;
}

export type FranklinTabNotationMode = 'semitone' | 'pedal';
export type LedgerTabNotationMode = FranklinTabNotationMode;

export type TabConnectionKind = 'tie' | 'slur' | null;

const SLUR_ARTICULATIONS = new Set(['slide', 'bend', 'release', 'slur', 'hammer', 'pull']);

/**
 * Musically classifies the connection between two consecutive notes on the same string:
 * - `'tie'`: same sounding pitch (same fret + same net semitone delta) with tie flag/art -> sustains without re-attack.
 * - `'slur'`: different fret or pedal/lever pull with slide/bend/release/slur/tie articulation -> smooth legato/squeeze arc.
 * - `null`: separate articulated attacks (no tie/slur arc).
 */
export function resolveTabConnectionKind(
  prevNote: any,
  currNote: any,
  stringIdx: number,
  psg?: PedalSteelGuitar | null,
  currStepArticulation?: string
): TabConnectionKind {
  if (!prevNote || !currNote || prevNote.fret === undefined || currNote.fret === undefined) {
    return null;
  }
  const hasTieFlag = Boolean(currNote.tie || currNote.art === 'tie' || prevNote.tie);
  const currArt = String(currNote.art || currStepArticulation || '').toLowerCase();
  const hasSlurArt = SLUR_ARTICULATIONS.has(currArt);
  if (!hasTieFlag && !hasSlurArt) return null;

  const prevDelta = computeTabNoteSemitoneDelta(prevNote, stringIdx, psg);
  const currDelta = computeTabNoteSemitoneDelta(currNote, stringIdx, psg);
  const samePitch = prevNote.fret + prevDelta === currNote.fret + currDelta;

  if (samePitch && hasTieFlag) return 'tie';
  return 'slur';
}

/**
 * Computes the net semitone pitch-shift delta applied to a TabNote on a given string
 * by summing its active copedent mechanisms (with MIDI fallback when available).
 */
export function computeTabNoteSemitoneDelta(
  n: any,
  stringIdx: number,
  psg?: PedalSteelGuitar | null
): number {
  if (!n || n.fret === undefined) return 0;
  const mechs: string[] = Array.isArray(n.mechs) ? n.mechs : [];
  if (mechs.length === 0) return 0;

  if (psg) {
    let delta = 0;
    let matchedAny = false;
    for (const m of mechs) {
      const arr =
        psg.pedals?.[m] ||
        psg.pedals?.[`${m}_Full`] ||
        psg.copedentData?.mechanisms?.[m];
      if (arr && typeof arr[stringIdx] === 'number') {
        delta += arr[stringIdx];
        matchedAny = true;
      }
    }
    if (matchedAny) return delta;
  }

  if (typeof n.midi === 'number' && typeof n.openNoteMidi === 'number') {
    return n.midi - (n.openNoteMidi + n.fret);
  }
  return 0;
}

/**
 * Formats a TabNote in Paul Franklin's clean tablature style:
 * - `'semitone'` mode (default): copedent-agnostic pitch-shift shorthand (`12+`, `13++`, `3-`, `5--`).
 * - `'pedal'` mode: explicit pedal/lever mechanism letters (`12A`, `3LKR`).
 * Articulations (slides/bends/releases/ties) are rendered as overhead SVG slur arcs rather than inline ASCII.
 */
export function formatFranklinTabNoteCell(
  n: any,
  stringIdx: number,
  psg?: PedalSteelGuitar | null,
  mode: FranklinTabNotationMode = 'semitone'
): string {
  if (!n || n.fret === undefined) return '';
  if (mode === 'pedal') {
    const mechs = Array.isArray(n.mechs) ? n.mechs.join('') : '';
    return `${n.fret}${mechs}`;
  }
  const delta = computeTabNoteSemitoneDelta(n, stringIdx, psg);
  if (delta > 0) {
    return `${n.fret}${'+'.repeat(Math.min(delta, 4))}`;
  }
  if (delta < 0) {
    return `${n.fret}${'-'.repeat(Math.min(Math.abs(delta), 4))}`;
  }
  return `${n.fret}`;
}

export function getStepBeatLength(step: TabStep, rhythmEnabled = true): number {
  if (!step || step.type === 'bar') return 0;
  if (!rhythmEnabled) return 1.0;
  const def = DURATION_DEFS[step.duration || 'q'] || DURATION_DEFS['q'];
  return (def?.beats || 1.0) * (step.dotted ? 1.5 : 1.0) * (step.triplet ? (2/3) : 1.0);
}

export const SUPPORTED_TIME_SIGNATURES: { value: string; label: string }[] = [
  { value: '4/4', label: '4/4 (Common)' },
  { value: '2/4', label: '2/4 (Country Cut)' },
  { value: '2/2', label: '2/2 (Cut Time)' },
  { value: '3/4', label: '3/4 (Waltz)' },
  { value: '3/8', label: '3/8 (Simple Triple)' },
  { value: '6/8', label: '6/8 (Compound Duple)' },
  { value: '9/8', label: '9/8 (Compound Triple)' },
  { value: '12/8', label: '12/8 (Slow Blues / Shuffle)' },
  { value: '5/4', label: '5/4 (Odd 3+2)' },
  { value: '7/8', label: '7/8 (Odd 2+2+3)' }
];

export function getBeatsPerMeasure(timeSig = '4/4'): number {
  switch (timeSig) {
    case '2/4':
      return 2.0;
    case '2/2':
      return 4.0;
    case '3/4':
      return 3.0;
    case '3/8':
      return 1.5;
    case '6/8':
      return 3.0; // 6 eighth notes = 3 quarter-note beats
    case '9/8':
      return 4.5; // 9 eighth notes = 4.5 quarter-note beats
    case '12/8':
      return 6.0; // 12 eighth notes = 6 quarter-note beats
    case '5/4':
      return 5.0;
    case '7/8':
      return 3.5; // 7 eighth notes = 3.5 quarter-note beats
    case '4/4':
    default:
      return 4.0;
  }
}

export const getMeasureCapacityBeats = getBeatsPerMeasure;
export const getStepBeatValue = getStepBeatLength;

export function applyAutoBarlines(
  steps: TabStep[],
  cursorIdx: number,
  timeSig = '4/4',
  autoBar = true,
  rhythmEnabled = true,
  defaultDuration: 'w' | 'h' | 'q' | '8' | '16' = 'q',
  pickupBeats = 0
): { steps: TabStep[]; cursorIdx: number } {
  if (!autoBar) return { steps, cursorIdx };
  const maxBeats = getBeatsPerMeasure(timeSig);
  const validPickup =
    pickupBeats > 0.05 && pickupBeats < maxBeats - 0.05
      ? Math.round(pickupBeats * 8) / 8
      : 0;
  const nonBarSteps = steps.filter(s => s.type !== 'bar');
  if (nonBarSteps.length === 0) {
    return { steps: [{ type: 'note', duration: defaultDuration, notes: {} }], cursorIdx: 0 };
  }

  // Track which non-bar step the cursor was pointing at
  let targetNonBarIdx = 0;
  let seenNonBar = 0;
  for (let i = 0; i < steps.length; i++) {
    if (steps[i].type !== 'bar') {
      if (i <= cursorIdx) targetNonBarIdx = seenNonBar;
      seenNonBar++;
    }
  }

  const rebuilt: TabStep[] = [];
  let accumBeats = 0;
  let isInPickupMeasure = validPickup > 0;
  let currentTargetCapacity = isInPickupMeasure ? validPickup : maxBeats;
  let newCursorIdx = 0;

  nonBarSteps.forEach((st, nbIdx) => {
    const stepBeats = getStepBeatLength(st, rhythmEnabled);
    // If adding this step exceeds the measure capacity and we already have beats in the current bar, insert a barline before it
    if (accumBeats > 0 && accumBeats + stepBeats > currentTargetCapacity + 0.01) {
      rebuilt.push({ type: 'bar' });
      accumBeats = 0;
      if (isInPickupMeasure) {
        isInPickupMeasure = false;
        currentTargetCapacity = maxBeats;
      }
    }
    const placedIdx = rebuilt.length;
    rebuilt.push(st);
    if (nbIdx === targetNonBarIdx) {
      newCursorIdx = placedIdx;
    }
    accumBeats += stepBeats;
    // If this step completes a full measure and there are more steps after it (or it's not an empty trailing cursor step), insert a barline
    const isHasContent = st.type === 'rest' || Object.keys(st.notes || {}).length > 0;
    if (
      accumBeats >= currentTargetCapacity - 0.01 &&
      (nbIdx < nonBarSteps.length - 1 || isHasContent)
    ) {
      rebuilt.push({ type: 'bar' });
      accumBeats = 0;
      if (isInPickupMeasure) {
        isInPickupMeasure = false;
        currentTargetCapacity = maxBeats;
      }
    }
  });

  return {
    steps: rebuilt,
    cursorIdx: Math.max(0, Math.min(newCursorIdx, rebuilt.length - 1))
  };
}

export function getStepRhythmCode(step: TabStep): string {
  if (!step || step.type === 'bar') return '|';
  const def = DURATION_DEFS[step.duration || 'q'] || DURATION_DEFS['q'];
  return `${step.type === 'rest' ? 'R:' : ''}${def.code}${step.dotted ? '.' : ''}${step.triplet ? '3' : ''}`;
}

export function formatAsciiTabString(steps: TabStep[], psg: PedalSteelGuitar, includeRhythm = true): string {
  const filteredSteps = includeRhythm ? steps : steps.filter(st => st.type !== 'rest');
  const cols = filteredSteps.map(st => {
    if (st.type === 'bar') {
      return {
        width: 3,
        chord: ' | ',
        rhythm: ' | ',
        strings: Array.from({ length: psg.notes.length }, () => '─|─')
      };
    }
    const w = 7;
    if (st.type === 'rest') {
      return {
        width: w,
        chord: (st.chordLabel || '').padEnd(w, ' '),
        rhythm: getStepRhythmCode(st).padEnd(w, ' '),
        strings: Array.from({ length: psg.notes.length }, (_, s) => (s === 4 ? '[Rest]─' : '───────'))
      };
    }
    const strings = Array.from({ length: psg.notes.length }, (_, s) => {
      const n = st.notes?.[s];
      if (!n) return '───────';
      return formatTabNoteCell(n).padEnd(w, '─');
    });
    return {
      width: w,
      chord: (st.chordLabel || '').padEnd(w, ' '),
      rhythm: getStepRhythmCode(st).padEnd(w, ' '),
      strings
    };
  });

  let chordLine = 'Chord  | ';
  let rhythmLine = 'Rhythm | ';
  cols.forEach(c => { chordLine += c.chord; rhythmLine += c.rhythm; });

  const lines = includeRhythm ? [chordLine, rhythmLine] : [chordLine];
  for (let s = 0; s < psg.notes.length; s++) {
    let l = `S${String(s + 1).padStart(2, ' ')} ${psg.notes[s].padEnd(3, ' ')}|─`;
    cols.forEach(c => { l += (c.strings[s] || '───────'); });
    lines.push(l + '|');
  }
  return lines.join('\n');
}

export const HARMONIZED_PAIR_OPTIONS: Record<string, { group: string; items: { value: string; label: string }[] }[]> = {
  e9: [
    {
      group: '2-Note E9th Dyad Pairs (3rds, 6ths & Pedal Pivots)',
      items: [
        { value: '2,4', label: 'Strings 3 & 5 (G#4 & B3 • A&B Pedal Track • Sister to 5&6, 6&10)' },
        { value: '4,5', label: 'Strings 5 & 6 (B3 & G#3 • Inverted Sister of 3&5 • A&B Track)' },
        { value: '5,9', label: 'Strings 6 & 10 (G#3 & B2 • Lower Octave Sister of 3&5 • A&B Track)' },
        { value: '3,5', label: 'Strings 4 & 6 (E4 & G#3 • Dual Track: F-Lever/LKL vs. B&C Pedals)' },
        { value: '2,3', label: 'Strings 3 & 4 (G#4 & E4 • Inverted Sister of 4&6 • B&C / A&B Tracks)' },
        { value: '4,7', label: 'Strings 5 & 8 (B3 & E3 • Dual Track: A + F-Lever vs. E-Lower/LKR)' },
        { value: '3,4', label: 'Strings 4 & 5 (E4 & B3 • Adjacent Core Dyads • A / LKL Track)' },
        { value: '5,7', label: 'Strings 6 & 8 (G#3 & E3 • Lower Core Dyads • B / LKL / LKR)' },
        { value: '1,3', label: 'Strings 2 & 4 (D#4 & E4 • Upper Register Dyads • RKR / LKL)' }
      ]
    },
    {
      group: 'E9th Position-Box & 3-String Triad Tracks',
      items: [
        { value: 'box',   label: '🔗 Connected Multi-Pair Pocket (Hook 5&8, 4&6, 5&6, 3&5 in 4-Fret Zone)' },
        { value: '2,3,4', label: 'Strings 3 · 4 · 5 (Close Triad Track • A&B / B&C)' },
        { value: '3,4,5', label: 'Strings 4 · 5 · 6 (Core Triad Track • A&B / LKL)' },
        { value: '4,5,7', label: 'Strings 5 · 6 · 8 (Open Triad Track • A&B / LKL / LKR)' }
      ]
    }
  ],
  c6: [
    {
      group: '2-Note C6th Dyad Pairs (3rds, 6ths & Pedal Pivots)',
      items: [
        { value: '1,2', label: 'Strings 2 & 3 (E4 & C4 • P6+P7 Same-Fret Pivot 3rds • Sister to 6&7, 3&6)' },
        { value: '5,6', label: 'Strings 6 & 7 (E3 & C3 • Lower Octave of 2&3 • Dual P6 vs. P8 Track)' },
        { value: '2,5', label: 'Strings 3 & 6 (C4 & E3 • Inverted 6ths Sister of 2&3 & 6&7 • P6 / P7 Track)' },
        { value: '4,5', label: 'Strings 5 & 6 (G3 & E3 • Core Swing 3rds • P6 Major / Open Minor Track)' },
        { value: '1,4', label: 'Strings 2 & 5 (E4 & G3 • Inverted 6ths Sister of 5&6 • P5 / P6 Track)' },
        { value: '2,3', label: 'Strings 3 & 4 (C4 & A3 • Upper 3rds/6ths • P7 Same-Pitch Pivot Track)' },
        { value: '6,7', label: 'Strings 7 & 8 (C3 & A2 • Lower Octave Sister of 3&4 • P4 / P8 Track)' },
        { value: '2,4', label: 'Strings 3 & 5 (C4 & G3 • Swing 3rds, 4ths & Tritones • RKR / P5 / P7)' },
        { value: '3,5', label: 'Strings 4 & 6 (A3 & E3 • Core 4ths/6ths • Sister to 2&4 & 6&8 • P6 / P7)' },
        { value: '6,8', label: 'Strings 7 & 9 (C3 & F2 • Low Swing Dyads • P5 / P8 Track)' }
      ]
    },
    {
      group: 'C6th Position-Box & 3-String Triad Tracks',
      items: [
        { value: 'box',   label: '🔗 Connected Multi-Pair Pocket (Hook 6&7, 5&6, 3&4, 2&3 in 3-Fret Zone)' },
        { value: '1,2,3', label: 'Strings 2 · 3 · 4 (E4 · C4 · A3 • Upper C6 Close Triad Track • P6+P7)' },
        { value: '2,3,4', label: 'Strings 3 · 4 · 5 (C4 · A3 · G3 • Core C6 Close Voicing Track • P5/P7)' },
        { value: '3,4,5', label: 'Strings 4 · 5 · 6 (A3 · G3 · E3 • Middle C6 Triad Track • P5/P6/P7)' },
        { value: '5,6,7', label: 'Strings 6 · 7 · 8 (E3 · C3 · A2 • Lower Octave Sister of 2·3·4 • P6/P8)' }
      ]
    }
  ],
  u12: [
    {
      group: 'U12 E9-Side Dyad Pairs (Strings 1–10 • A, B, C & Knee Levers)',
      items: [
        { value: '2,4', label: 'Strings 3 & 5 (G#4 & B3 • E9 A&B Pedal Track • Sister to 5&6, 6&9)' },
        { value: '4,5', label: 'Strings 5 & 6 (B3 & G#3 • Inverted Sister of 3&5 • E9 A&B / B6 P7 Track)' },
        { value: '5,8', label: 'Strings 6 & 9 (G#3 & B2 • U12 Lower Octave Sister of 3&5 • A&B Track)' },
        { value: '8,9', label: 'Strings 9 & 10 (B2 & G#2 • Deep Bass Octave Sister of 5&6 • A&B Track)' },
        { value: '3,5', label: 'Strings 4 & 6 (E4 & G#3 • Dual Track: F-Lever/LKL vs. B&C Pedals)' },
        { value: '4,7', label: 'Strings 5 & 8 (B3 & E3 • Dual Track: A + F-Lever vs. B6 Lever/LKR)' }
      ]
    },
    {
      group: 'U12 B6-Side & Deep Bass Pairs (Strings 4–12 • B6 Lock + P4–P8)',
      items: [
        { value: '6,7',   label: 'Strings 7 & 8 (F#3 & E3/D#3 • B6 Swing 3rds • P5 / P6 / B6 Lock)' },
        { value: '7,8',   label: 'Strings 8 & 9 (E3/D#3 & B2 • B6 Core Major/Minor 3rds • B6 Lock + P6)' },
        { value: '9,10',  label: 'Strings 10 & 11 (G#2 & E2 • Low Baritone 3rds/6ths • B / P4 / P5)' },
        { value: '10,11', label: 'Strings 11 & 12 (E2 & B1 • Sub-Bass 4ths & Boo-Wah Track • P4 / P5)' },
        { value: 'box',   label: '🔗 Connected U12 Multi-Pair Pocket (Hook 9&10, 5&8, 4&6, 5&6, 3&5)' }
      ]
    }
  ]
};

export function findDynamicMechByRole(psg: PedalSteelGuitar, roleType: string): string | null {
  const mechs = psg.allMechanisms || [];
  if (roleType === 'A') {
    return mechs.find(m => m === 'A' || m === 'P1') || mechs.find(m => (psg.pedals[m]?.[4] === 2 && (psg.pedals[m]?.[9] === 2 || psg.pedals[m]?.[8] === 2))) || null;
  }
  if (roleType === 'B') {
    return mechs.find(m => m === 'B' || m === 'P2') || mechs.find(m => (psg.pedals[m]?.[2] === 1 && psg.pedals[m]?.[5] === 1)) || null;
  }
  if (roleType === 'C') {
    return mechs.find(m => m === 'C' || m === 'P3') || mechs.find(m => (psg.pedals[m]?.[3] === 2 && psg.pedals[m]?.[4] === 2)) || null;
  }
  if (roleType === 'E_RAISE') {
    return mechs.find(m => psg.pedals[m]?.[3] === 1 && psg.pedals[m]?.[7] === 1) || mechs.find(m => psg.pedals[m]?.[3] === 1 || psg.pedals[m]?.[7] === 1) || null;
  }
  if (roleType === 'E_LOWER') {
    return mechs.find(m => psg.pedals[m]?.[3] === -1 && psg.pedals[m]?.[7] === -1) || mechs.find(m => psg.pedals[m]?.[3] === -1 || psg.pedals[m]?.[7] === -1) || null;
  }
  if (roleType === 'C6_P5') {
    return mechs.find(m => m === 'P5') || mechs.find(m => psg.pedals[m]?.[4] === -1) || null;
  }
  if (roleType === 'C6_P6') {
    return mechs.find(m => m === 'P6') || mechs.find(m => psg.pedals[m]?.[5] === -1 && psg.pedals[m]?.[1] === 1) || mechs.find(m => psg.pedals[m]?.[5] === -1) || null;
  }
  if (roleType === 'C6_P7') {
    return mechs.find(m => m === 'P7') || mechs.find(m => psg.pedals[m]?.[2] === 2 && psg.pedals[m]?.[3] === 2) || null;
  }
  if (roleType === 'C6_P8') {
    return mechs.find(m => psg.pedals[m]?.[6] === 1 && psg.pedals[m]?.[9] === -3) || mechs.find(m => m === 'P8') || null;
  }
  if (roleType === 'C6_C_LOWER') {
    return mechs.find(m => psg.pedals[m]?.[2] === -1) || null;
  }
  return null;
}

export function getSisterPairInfo(neck: string, pairKey: string): { title: string; sisters: string; tip: string } {
  if (neck === 'e9') {
    const map: Record<string, { title: string; sisters: string; tip: string }> = {
      '2,4': {
        title: 'Strings 3 & 5 — "A & B Pedals" Family (6ths / 3rds)',
        sisters: 'Strings 5 & 6 (Inversion) and Strings 6 & 10 (Exact Lower Octave)',
        tip: 'Once you know Strings 3 & 5, you automatically know 5 & 6 and 6 & 10 at the exact same frets and A & B pedal positions!'
      },
      '4,5': {
        title: 'Strings 5 & 6 — Inverted Sister of Strings 3 & 5',
        sisters: 'Strings 3 & 5 (Upper Inversion) and Strings 6 & 10 (Lower Octave)',
        tip: 'Strings 5 & 6 use the exact same frets and A & B pedals as Strings 3 & 5—only the 3rd of the chord is moved down to String 6.'
      },
      '3,5': {
        title: 'Strings 4 & 6 — Dual-Pathway Pair (E-Raise Lever vs. B & C Pedals)',
        sisters: 'Strings 3 & 4 (Upper Inversion sharing the B & C Pedal track)',
        tip: 'Master both Pathway 1 (F-Lever / Raise E’s) and Pathway 2 (B & C Pedals). Floating between both positions provides expressive country bends.'
      },
      'box': {
        title: 'Connected Multi-Pair Position Box (Stay Inside a 3–4 Fret Zone)',
        sisters: 'Hooks Strings 3&5 → 4&6 → 5&8 → 5&6 together without long bar jumps',
        tip: 'Instead of sliding 12 frets up and down on a single string pair, connect adjacent pairs to play the entire scale inside a compact 3-to-4 fret pocket!'
      }
    };
    return map[pairKey] || {
      title: 'E9th Linear Harmonized Scale Track',
      sisters: 'Explore adjacent dyad and triad pairs across your active copedent',
      tip: 'Compare the Open/Minimal-Pedal pathway with the Pedal/Lever Pivot pathway.'
    };
  }

  const c6Map: Record<string, { title: string; sisters: string; tip: string }> = {
    '1,2': {
      title: 'C6th Strings 2 & 3 (E4 & C4) — "P6 + P7" Same-Fret Pivot Track',
      sisters: 'Strings 6 & 7 (E3 & C3 — Lower Octave) and Strings 3 & 6 (Inverted 6ths)',
      tip: 'Pressing P6 + P7 together raises String 3 a whole step (C→D) and String 2 a half step (E→F)—shifting I Major to ii Minor at the exact same fret!'
    },
    '5,6': {
      title: 'C6th Strings 6 & 7 (E3 & C3) — Lower Octave Sister of Strings 2 & 3',
      sisters: 'Strings 2 & 3 (One Octave Higher) and Strings 3 & 6 (Upper Inverted 6ths)',
      tip: 'Lower octave of Strings 2 & 3. Pathway 1 lowers String 6 with P6, while Pathway 2 raises String 7 with P8.'
    },
    '4,5': {
      title: 'C6th Strings 5 & 6 (G3 & E3) — Core Swing 3rds Track (P6 Major / Open Minor)',
      sisters: 'Strings 2 & 5 (E4 & G3 — Inverted 6ths Sister)',
      tip: 'Open S5&6 is a minor 3rd; pressing P6 lowers String 6 to form a Major 3rd on I, IV, and V!'
    },
    'box': {
      title: 'C6th Connected Multi-Pair Pocket (Climb 2 Octaves Inside a 3-Fret Zone!)',
      sisters: 'Hooks Strings 6&7 → 5&6 → 3&5 → 3&4 → 2&3 together',
      tip: 'Play a complete 2-octave harmonized scale without ever leaving a 3-fret zone by stepping across string pairs.'
    }
  };

  return c6Map[pairKey] || {
    title: 'C6th Linear Harmonized Scale Track',
    sisters: 'Connects with octave and inversion sister pairs across the C6th copedent',
    tip: 'Use P5, P6, P7, P8, and knee levers to minimize bar movement.'
  };
}

export function findHarmonizedScaleTracks(
  scale: Scale,
  psg: PedalSteelGuitar,
  targetStringSpec: string
): { sisterInfo: any; pathways: HarmonizedPathway[]; degreeTracks: HarmonizedScaleTrack[] } {
  const numStrings = psg.notes.length;
  const isBoxMode = targetStringSpec === 'box';
  const rawIndices = isBoxMode
    ? [1, 2]
    : targetStringSpec
        .split(',')
        .map(Number)
        .filter(n => !isNaN(n));
  // Normalize if 1-based string numbers (e.g. '8,10' or '6,8,10') were passed on a 10-string neck
  const hasOneBasedIndex = rawIndices.some(idx => idx >= numStrings);
  const defaultIndices = (hasOneBasedIndex ? rawIndices.map(i => Math.max(0, i - 1)) : rawIndices).filter(
    i => i >= 0 && i < numStrings
  );
  const safeIndices = defaultIndices.length >= 2 ? defaultIndices : [1, 2];

  const combos = getMechanismCombinations(psg, false);
  const tempPsg = psg.getCopy();
  const scalePitchClasses = new Set(scale.tones.map(t => t.note.getPitchClass()));
  const degreeNames = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°', 'viii'];
  const degreeTracks: HarmonizedScaleTrack[] = [];

  const candidateStringSets = isBoxMode
    ? [[5, 6], [4, 5], [2, 5], [2, 4], [2, 3], [1, 2]].filter(arr => arr.every(i => i < numStrings))
    : [safeIndices];

  let anchorFret = 3;
  for (let f = 0; f <= 11; f++) {
    tempPsg.applyActuatedState({});
    const n0 = tempPsg.getNoteAt(candidateStringSets[0][0], f);
    if (n0?.note?.getPitchClass() === scale.rootNote.getPitchClass()) {
      anchorFret = f;
      break;
    }
  }

  const candidatePoolsByDeg: any[][] = [];

  scale.tones.forEach((degTone, degIdx) => {
    const targetPC = degTone.note.getPitchClass();
    const triadPcs =
      scale.tones.length >= 5
        ? new Set([
            degTone.note.getPitchClass(),
            scale.tones[(degIdx + 2) % scale.tones.length].note.getPitchClass(),
            scale.tones[(degIdx + 4) % scale.tones.length].note.getPitchClass()
          ])
        : null;
    const rawPool: any[] = [];

    candidateStringSets.forEach(sIndices => {
      combos.forEach(mechList => {
        if (
          mechList.length > 0 &&
          !mechList.every(m => sIndices.some(sIdx => (psg.pedals[m]?.[sIdx] || 0) !== 0))
        ) {
          return;
        }
        const act: Record<string, boolean> = {};
        mechList.forEach(m => { act[m] = true; });
        tempPsg.applyActuatedState(act);

        for (let fret = 0; fret <= 17; fret++) {
          const cellNotes = sIndices.map(sIdx => ({
            sIdx,
            data: tempPsg.getNoteAt(sIdx, fret)
          }));
          if (cellNotes.some(c => !c.data?.note)) continue;

          const allInScale = cellNotes.every(c => scalePitchClasses.has(c.data.note!.getPitchClass()));
          if (!allInScale) continue;

          const topHits = cellNotes[0].data.note!.getPitchClass() === targetPC;
          const botHits = cellNotes[cellNotes.length - 1].data.note!.getPitchClass() === targetPC;
          if (!topHits && !botHits) continue;

          const uniquePCs = new Set(cellNotes.map(c => c.data.note!.getPitchClass()));
          if (uniquePCs.size < cellNotes.length) continue;

          const midiTop = cellNotes[0].data.note!.num;
          const midiBot = cellNotes[cellNotes.length - 1].data.note!.num;
          const semitoneSpan = Math.abs(midiTop - midiBot);
          if (semitoneSpan < 2 || semitoneSpan > 16) continue;

          const isExactDiatonicTriad =
            sIndices.length === 3 &&
            triadPcs !== null &&
            triadPcs.size === 3 &&
            cellNotes.every(c => triadPcs.has(c.data.note!.getPitchClass()));

          const expectedFret = anchorFret + Math.round((degIdx / scale.tones.length) * 12);
          const fretDist = Math.abs(fret - expectedFret);
          const sweetIntervalBonus =
            sIndices.length === 3
              ? isExactDiatonicTriad
                ? 42
                : 8
              : [3, 4, 8, 9].includes(semitoneSpan % 12)
              ? 16
              : 4;
          const score =
            (topHits ? 48 : 24) +
            sweetIntervalBonus -
            fretDist * 2.0 -
            mechList.length * 4.2;

          rawPool.push({
            degreeNum: degIdx + 1,
            degreeRoman: degreeNames[degIdx] || `Deg ${degIdx + 1}`,
            degreeRole: degTone.type,
            degreeNoteName: scale.spellNote(degTone.note),
            fret,
            sIndices,
            mechList,
            mechLabel: mechList.length ? mechList.join(' + ') : 'Open',
            cellNotes,
            topHits,
            leadMidi: topHits ? midiTop : midiBot,
            pcSig: cellNotes.map(c => c.data.note!.getPitchClass()).sort((a, b) => a - b).join(','),
            score
          });
        }
      });
    });

    // Lock consistently to top-string melody lead whenever top-string matches exist
    const topLeadOnly = rawPool.filter(c => c.topHits);
    const pool = topLeadOnly.length > 0 ? topLeadOnly : rawPool;
    pool.sort((a, b) => b.score - a.score || a.fret - b.fret);
    candidatePoolsByDeg.push(pool);
  });

  // Optimize coherent ascending sequence (Prevent duplicate pcSig on adjacent/other steps!)
  const solveTrackSequence = (mode: 'smooth' | 'pivot'): any[] => {
    const usedPcSigs = new Set<string>();
    const chosenSteps: any[] = [];
    let prevFret: number | null = null;
    let prevLeadMidi: number | null = null;

    candidatePoolsByDeg.forEach((pool, degIdx) => {
      if (!pool.length) return;
      const distinctPool = pool.filter(c => !usedPcSigs.has(c.pcSig));
      const activePool = distinctPool.length > 0 ? distinctPool : pool;

      const rescored = activePool.map(cand => {
        let s = cand.score;
        if (prevFret !== null) {
          const df = Math.abs(cand.fret - prevFret);
          if (mode === 'pivot') {
            s += df === 0 ? 34 : df <= 1 ? 18 : -df * 5.2;
            s += cand.mechList.length > 0 ? 12 : 0;
          } else {
            s += cand.mechList.length === 0 ? 12 : -cand.mechList.length * 3.5;
            s += df <= 3 ? 10 : -df * 3.2;
          }
        }
        if (prevLeadMidi !== null) {
          const dm = cand.leadMidi - prevLeadMidi;
          if (dm >= 1 && dm <= 4) s += 26;
          else if (dm < 0) s -= 24 + Math.abs(dm) * 2;
        } else if (degIdx === 0) {
          s -= Math.abs(cand.fret - anchorFret) * 1.5;
        }
        return { cand, totalScore: s };
      });

      rescored.sort((a, b) => b.totalScore - a.totalScore || a.cand.fret - b.cand.fret);
      const chosen = rescored[0].cand;
      usedPcSigs.add(chosen.pcSig);
      prevFret = chosen.fret;
      prevLeadMidi = chosen.leadMidi;
      chosenSteps.push(chosen);
    });

    return chosenSteps;
  };

  const primarySteps = solveTrackSequence('smooth');
  const pivotSteps = solveTrackSequence('pivot');

  primarySteps.forEach((best, idx) => {
    const degTone = scale.tones[idx];
    const pool = candidatePoolsByDeg[idx] || [best];
    const pivotCandidate = pivotSteps[idx];
    const exactPitchPivots = pool.filter(c =>
      (c.fret !== best.fret || c.mechLabel !== best.mechLabel) &&
      c.pcSig === best.pcSig &&
      Math.abs(c.fret - best.fret) <= 4
    );
    const pivotAlt =
      (pivotCandidate &&
      (pivotCandidate.fret !== best.fret || pivotCandidate.mechLabel !== best.mechLabel)
        ? pivotCandidate
        : exactPitchPivots[0]) ||
      pool.find(
        c =>
          c !== best &&
          (c.fret !== best.fret || c.mechLabel !== best.mechLabel) &&
          Math.abs(c.fret - best.fret) <= 3
      );

    best.altPivotText = pivotAlt
      ? `⇄ Pivot F${pivotAlt.fret}(${pivotAlt.mechLabel})`
      : '';
    if (pivotAlt) {
      best.altPivotStep = pivotAlt;
    }

    degreeTracks.push({
      degreeIdx: idx,
      degreeRoman: best.degreeRoman,
      degreeNoteName: scale.spellNote(degTone.note),
      degreeRole: degTone.type,
      best,
      alternatives: pool.filter(c => c !== best).slice(0, 4)
    });
  });

  const pairTitle = isBoxMode
    ? 'Connected Multi-Pair Box'
    : `Strings ${safeIndices.map(i => i + 1).join(safeIndices.length === 3 ? '·' : ' & ')}`;

  const pathways: HarmonizedPathway[] = [
    {
      id: 'dyn_primary',
      name: `Pathway 1: ${pairTitle} — Smooth Slides Track`,
      subtitle: 'Keeps top-voice melody ascending with minimal pedal pulls & smooth bar slides',
      steps: degreeTracks.map(t => t.best)
    },
    {
      id: 'dyn_pivot',
      name: `Pathway 2: ${pairTitle} — Stationary Pedal-Pivot Track`,
      subtitle: 'Prioritizes same-fret pedal/lever pivots and minimized horizontal bar movement',
      steps: degreeTracks.map((t, idx) => pivotSteps[idx] || (t.best as any).altPivotStep || t.best)
    }
  ];

  return {
    sisterInfo: getSisterPairInfo(psg.notes.length === 12 ? 'u12' : psg.notes[0] === 'D4' ? 'c6' : 'e9', targetStringSpec),
    pathways,
    degreeTracks
  };
}

export function exportTabToMidiFile(steps: TabStep[], bpm = 100, title = 'pedal-steel-tab'): void {
  const safeBpm = Math.max(40, Math.min(240, bpm));
  const ticksPerQuarter = 480;
  const mpqn = Math.round(60000000 / safeBpm);

  const writeVarLen = (val: number): number[] => {
    let buffer = val & 0x7f;
    const bytes: number[] = [];
    while ((val >>= 7)) {
      buffer <<= 8;
      buffer |= ((val & 0x7f) | 0x80);
    }
    while (true) {
      bytes.push(buffer & 0xff);
      if (buffer & 0x80) buffer >>= 8;
      else break;
    }
    return bytes;
  };

  const events: number[] = [];
  events.push(...writeVarLen(0), 0xff, 0x51, 0x03, (mpqn >> 16) & 0xff, (mpqn >> 8) & 0xff, mpqn & 0xff);

  let pendingDeltaTicks = 0;
  steps.forEach(st => {
    if (st.type === 'bar') return;
    const stepTicks = Math.max(60, Math.round(getStepBeatLength(st) * ticksPerQuarter));
    if (st.type === 'rest') {
      pendingDeltaTicks += stepTicks;
      return;
    }
    const noteList = Object.values(st.notes || {}).filter(n => n && typeof n.midi === 'number');
    if (!noteList.length) {
      pendingDeltaTicks += stepTicks;
      return;
    }
    noteList.forEach((n, idx) => {
      const dTicks = idx === 0 ? pendingDeltaTicks : 0;
      events.push(...writeVarLen(dTicks), 0x90, Math.max(0, Math.min(127, n.midi ?? 60)), 96);
    });
    pendingDeltaTicks = 0;
    noteList.forEach((n, idx) => {
      const dTicks = idx === 0 ? stepTicks : 0;
      events.push(...writeVarLen(dTicks), 0x80, Math.max(0, Math.min(127, n.midi ?? 60)), 0);
    });
  });

  events.push(...writeVarLen(0), 0xff, 0x2f, 0x00);

  const trackLen = events.length;
  const header = [
    0x4d, 0x54, 0x68, 0x64, 0x00, 0x00, 0x00, 0x06,
    0x00, 0x00, 0x00, 0x01, (ticksPerQuarter >> 8) & 0xff, ticksPerQuarter & 0xff,
    0x4d, 0x54, 0x72, 0x6b,
    (trackLen >> 24) & 0xff, (trackLen >> 16) & 0xff, (trackLen >> 8) & 0xff, trackLen & 0xff
  ];

  const midiBytes = new Uint8Array([...header, ...events]);
  const blob = new Blob([midiBytes], { type: 'audio/midi' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.mid`;
  a.click();
  URL.revokeObjectURL(url);
}

export const BARRY_HARRIS_STRING_GROUPS: { value: string; label: string }[] = [
  { value: 'auto', label: 'Auto Best' },
  { value: '2,3,4,5', label: 'S3 · S4 · S5 · S6' },
  { value: '3,4,5,6', label: 'S4 · S5 · S6 · S7' },
  { value: '4,5,6,7', label: 'S5 · S6 · S7 · S8' },
  { value: '2,4,5,7', label: 'S3 · S5 · S6 · S8' },
  { value: '3,5,6,8', label: 'S4 · S6 · S7 · S9' },
  { value: '4,5,7,9', label: 'S5 · S6 · S8 · S10' }
];

export const HARMONIZED_TRACK_STRING_SETS: {
  group: string;
  items: { value: string; label: string; quickLabel?: string }[];
}[] = [
  {
    group: '2-String Pairs',
    items: [
      { value: '0,1', label: 'S1 & S2' },
      { value: '1,2', label: 'S2 & S3' },
      { value: '1,3', label: 'S2 & S4' },
      { value: '2,3', label: 'S3 & S4' },
      { value: '2,4', label: 'S3 & S5', quickLabel: 'S3 & S5' },
      { value: '3,4', label: 'S4 & S5', quickLabel: 'S4 & S5' },
      { value: '4,5', label: 'S5 & S6', quickLabel: 'S5 & S6' },
      { value: '4,7', label: 'S5 & S8', quickLabel: 'S5 & S8' },
      { value: '5,7', label: 'S6 & S8' },
      { value: '7,9', label: 'S8 & S10' }
    ]
  },
  {
    group: '3-String Triads & Box',
    items: [
      { value: '2,3,4', label: 'S3 · S4 · S5', quickLabel: 'S3·4·5' },
      { value: '3,4,5', label: 'S4 · S5 · S6', quickLabel: 'S4·5·6' },
      { value: '4,5,7', label: 'S5 · S6 · S8' },
      { value: '5,7,9', label: 'S6 · S8 · S10' },
      { value: 'cross', label: 'Connected Pocket' }
    ]
  }
];

/**
 * Generates the 8-step Barry Harris 6th-Diminished 4-Note Harmonized Scale Pathway:
 *  - Odd steps (Steps 1, 3, 5, 7 -> Scale Degrees 1, 3/b3, 5, 6): Tonic 6th (I6 or Im6) inversions
 *  - Even steps (Steps 2, 4, 6, 8 -> Scale Degrees 2°, 4°, b6°, 7°): Diminished 7th (vii°7 / V7b9) inversions
 */
export function buildBarryHarris4NotePathway(
  scale: Scale,
  psg: PedalSteelGuitar,
  targetStringSpec = 'auto'
): {
  steps: BarryHarrisPathwayStep[];
  tonicChordSymbol: string;
  dimChordSymbol: string;
  dom7b9Symbol: string;
  isMinor6Dim: boolean;
  isDominant7Dim: boolean;
  stringGroupLabel: string;
} {
  const numStrings = psg.notes.length;
  const rootPc = scale.rootNote.getPitchClass();
  const rootName = scale.rootName;
  const bhVariant = resolveBarryHarrisScaleVariant(scale.type);
  const isMinor6Dim = bhVariant === 'bhMinor6Dim';
  const isDom7Dim = bhVariant === 'bhDom7Dim' || (!isMinor6Dim && isDominantFamilyScale(scale.type));

  const bhSpec = isMinor6Dim
    ? BARRY_HARRIS_SCALES.bhMinor6Dim
    : isDom7Dim
    ? BARRY_HARRIS_SCALES.bhDom7Dim
    : BARRY_HARRIS_SCALES.bhMajor6Dim;
  const tonicChordType = isMinor6Dim ? 'm6' : isDom7Dim ? 'dom7' : '6';
  const tonicChordSymbol = `${rootName}${isMinor6Dim ? 'm6' : isDom7Dim ? '7' : '6'}`;
  const leadingToneName = new Note(scale.rootNote.num + 11).getName(isSmartFlatKey(rootName, scale.type));
  const domRootName = new Note(scale.rootNote.num + 7).getName(isSmartFlatKey(rootName, scale.type));
  const dimChordSymbol = `${leadingToneName}°7`;
  const dom7b9Symbol = `${domRootName}7♭9`;

  const tonicSemitones = isMinor6Dim ? [0, 3, 7, 9] : isDom7Dim ? [0, 4, 7, 10] : [0, 4, 7, 9];
  const dimSemitones = [2, 5, 8, 11];

  const tonicPcs = new Set(tonicSemitones.map(s => (rootPc + s) % 12));
  const dimPcs = new Set(dimSemitones.map(s => (rootPc + s) % 12));

  const roleMap = new Map<number, string>();
  bhSpec.semitones.forEach((semi, idx) => {
    roleMap.set((rootPc + semi) % 12, bhSpec.roles[idx]);
  });

  const candidateGroups: number[][] =
    targetStringSpec && targetStringSpec !== 'auto'
      ? [
          targetStringSpec
            .split(',')
            .map(Number)
            .filter(s => s >= 0 && s < numStrings)
        ]
      : [
          [2, 3, 4, 5],
          [3, 4, 5, 6],
          [4, 5, 6, 7],
          [2, 4, 5, 7],
          [3, 5, 6, 8],
          [4, 5, 7, 9],
          [1, 2, 3, 4]
        ].filter(g => g.every(s => s < numStrings));

  const combos = getMechanismCombinations(psg, false);
  const tempPsg = psg.getCopy();

  // Pre-collect all 4-string voicings for tonic6 and dim7 across frets 0..15
  interface RawVoicingCandidate {
    fret: number;
    sIndices: number[];
    mechList: string[];
    mechLabel: string;
    cellNotes: { sIdx: number; data: NoteCellData; role: string }[];
    topPc: number;
    topMidi: number;
    bassMidi: number;
    bassPc: number;
    uniqueCount: number;
    voicingBadgeLabel: string;
    notesData: NoteCellData[];
  }

  const collectFamilyCandidates = (familyPcs: Set<number>): RawVoicingCandidate[] => {
    const list: RawVoicingCandidate[] = [];
    for (const sIndices of candidateGroups) {
      if (sIndices.length < 4) continue;
      for (const mechList of combos) {
        if (
          mechList.length > 0 &&
          !mechList.every(m => sIndices.some(sIdx => (psg.pedals[m]?.[sIdx] || 0) !== 0))
        ) {
          continue;
        }
        const act: Record<string, boolean> = {};
        mechList.forEach(m => {
          act[m] = true;
        });
        tempPsg.applyActuatedState(act);
        const mechLabel = mechList.length ? mechList.join(' + ') : 'Open';

        for (let fret = 0; fret <= 15; fret++) {
          const notesData = tempPsg.getNotesAt(fret);
          const cellNotes = sIndices.map(sIdx => {
            const data = notesData[sIdx];
            const pc = data?.note ? data.note.getPitchClass() : -1;
            return {
              sIdx,
              data,
              pc,
              role: roleMap.get(pc) || 'R'
            };
          });
          if (cellNotes.some(c => !c.data?.note || !familyPcs.has(c.pc))) continue;

          const uniquePcs = new Set(cellNotes.map(c => c.pc));
          if (uniquePcs.size < 3) continue;
          const uniqueMidis = new Set(cellNotes.map(c => c.data.note!.num));
          if (uniqueMidis.size < sIndices.length) continue;

          const sortedByPitch = [...cellNotes].sort((a, b) => a.data.note!.num - b.data.note!.num);
          const topEntry = sortedByPitch[sortedByPitch.length - 1];
          const bassEntry = sortedByPitch[0];

          const tags = classifyVoicingTypes(
            sortedByPitch.map(c => c.data.note!.num),
            sortedByPitch.map(c => c.role),
            rootPc
          );
          const badge = resolveVoicingBadgeLabel(
            tags,
            sortedByPitch.map(c => c.data.note!.num),
            sortedByPitch.map(c => c.role),
            rootPc
          );

          list.push({
            fret,
            sIndices,
            mechList,
            mechLabel,
            cellNotes: cellNotes.map(({ sIdx, data, role }) => ({ sIdx, data, role })),
            topPc: topEntry.pc,
            topMidi: topEntry.data.note!.num,
            bassMidi: bassEntry.data.note!.num,
            bassPc: bassEntry.pc,
            uniqueCount: uniquePcs.size,
            voicingBadgeLabel: badge.badgeLabel,
            notesData
          });
        }
      }
    }
    return list;
  };

  const tonicCandidates = collectFamilyCandidates(tonicPcs);
  const dimCandidates = collectFamilyCandidates(dimPcs);

  const steps: BarryHarrisPathwayStep[] = [];
  let prevFret = 2;
  let prevTopMidi = 58;
  let prevGroupSig = '';

  const inversionFromTopOrBassRole = (role: string, family: 'tonic6' | 'dim7'): string => {
    if (family === 'tonic6') {
      const suffix = isDom7Dim ? '7th' : '6th';
      if (role === 'R') return `Root Pos (${suffix})`;
      if (role === 'M3' || role === 'm3') return `1st Inv (${suffix})`;
      if (role === 'P5') return `2nd Inv (${suffix})`;
      return `3rd Inv (${suffix})`;
    }
    if (role === '2°') return 'ii°7 Inv (V7♭9/5th)';
    if (role === '4°') return 'iv°7 Inv (V7♭9/♭7th)';
    if (role === 'b6°') return '♭vi°7 Inv (V7♭9/♭9th)';
    return 'vii°7 Root (V7♭9/3rd)';
  };

  for (let idx = 0; idx < 8; idx++) {
    const semi = bhSpec.semitones[idx];
    const degLabel = bhSpec.degrees[idx];
    const roleCode = bhSpec.roles[idx];
    const targetPc = (rootPc + semi) % 12;
    const degreeNoteName = scale.spellNote(new Note(scale.rootNote.num + semi));
    const harmonyFamily: 'tonic6' | 'dim7' = idx % 2 === 0 ? 'tonic6' : 'dim7';
    const pool = harmonyFamily === 'tonic6' ? tonicCandidates : dimCandidates;

    const scored = pool.map(cand => {
      const topMatchesDegree = cand.topPc === targetPc;
      const anyMatchesDegree = cand.cellNotes.some(c => c.data.note?.getPitchClass() === targetPc);
      const fourUniqueBonus = cand.uniqueCount === 4 ? 35 : 0;
      const topMatchBonus = topMatchesDegree ? 50 : anyMatchesDegree ? 20 : -30;
      const groupSig = cand.sIndices.join(',');
      const groupContinuityBonus = prevGroupSig ? (groupSig === prevGroupSig ? 28 : -16) : 0;
      const ascendingBonus =
        idx === 0
          ? -Math.abs(cand.fret - 3) * 3
          : cand.topMidi >= prevTopMidi && cand.topMidi - prevTopMidi <= 5
          ? 28
          : -Math.abs(cand.topMidi - (prevTopMidi + 2)) * 2.5;
      const fretProximity = idx === 0 ? 0 : -Math.abs(cand.fret - prevFret) * 2.4;
      const mechPenalty = -cand.mechList.length * 3.5;

      return {
        cand,
        totalScore: fourUniqueBonus + topMatchBonus + groupContinuityBonus + ascendingBonus + fretProximity + mechPenalty
      };
    });

    scored.sort((a, b) => b.totalScore - a.totalScore || a.cand.fret - b.cand.fret);
    const chosen = scored[0]?.cand;

    if (chosen) {
      prevFret = chosen.fret;
      prevTopMidi = chosen.topMidi;
      prevGroupSig = chosen.sIndices.join(',');

      // Check if there is a same-fret or ±1-fret pedal/lever pivot into the opposite family
      const oppositePool = harmonyFamily === 'tonic6' ? dimCandidates : tonicCandidates;
      const sameFretOpposite = oppositePool.find(
        op =>
          Math.abs(op.fret - chosen.fret) <= 1 &&
          op.sIndices.join(',') === chosen.sIndices.join(',') &&
          op.mechLabel !== chosen.mechLabel
      );
      const borrowPivotHint = sameFretOpposite
        ? `⇄ Borrow @ F${sameFretOpposite.fret} (${sameFretOpposite.mechLabel}) → ${
            harmonyFamily === 'tonic6' ? dimChordSymbol : tonicChordSymbol
          }`
        : harmonyFamily === 'tonic6'
        ? `Borrow 1 note from ${dimChordSymbol} (${dom7b9Symbol}) for tension`
        : `Resolves by half-step into ${tonicChordSymbol}`;

      const stringsMask: (string | number)[] = Array(numStrings).fill(0);
      const stringFrets: (number | null)[] = Array(numStrings).fill(null);
      let bassStringIdx = chosen.sIndices[chosen.sIndices.length - 1];
      let lowestMidi = 999;

      chosen.cellNotes.forEach(cn => {
        stringsMask[cn.sIdx] = cn.role;
        stringFrets[cn.sIdx] = chosen.fret;
        if (cn.data.note && cn.data.note.num < lowestMidi) {
          lowestMidi = cn.data.note.num;
          bassStringIdx = cn.sIdx;
        }
      });

      const chordObj = new Chord(
        harmonyFamily === 'tonic6' ? rootName : leadingToneName,
        harmonyFamily === 'tonic6' ? tonicChordType : 'dim7',
        'any'
      );
      chordObj.name = harmonyFamily === 'tonic6' ? tonicChordSymbol : `${dimChordSymbol} (${dom7b9Symbol})`;

      const gripCandidate: GripCandidate = {
        fret: chosen.fret,
        isSlant: false,
        mechList: chosen.mechList,
        mechLabel: chosen.mechLabel,
        strings: stringsMask,
        stringFrets,
        bassStringIdx,
        bassMidi: lowestMidi,
        notesData: chosen.notesData,
        chord: chordObj,
        voicingBadgeLabel: chosen.voicingBadgeLabel
      };

      const chordRootPcForStep = harmonyFamily === 'tonic6' ? rootPc : (rootPc + 11) % 12;
      const trueInv = getTrueVoicingInversion(
        chosen.cellNotes
          .filter(cn => cn.data?.note)
          .map(cn => ({
            sIdx: cn.sIdx,
            midiPitch: cn.data.note!.num,
            noteName: cn.data.note!.getName(),
            role: cn.role
          })),
        chordRootPcForStep
      );

      steps.push({
        stepNum: idx + 1,
        scaleDegreeLabel: degLabel === 'b3' ? '♭3' : degLabel === 'b6' ? '♭6°' : idx % 2 === 1 ? `${degLabel}°` : degLabel,
        roleCode,
        degreeNoteName,
        harmonyFamily,
        chordSymbol: harmonyFamily === 'tonic6' ? tonicChordSymbol : `${dimChordSymbol} (${dom7b9Symbol})`,
        inversionLabel: trueInv ? trueInv.invLabel : inversionFromTopOrBassRole(roleCode, harmonyFamily),
        fret: chosen.fret,
        mechList: chosen.mechList,
        mechLabel: chosen.mechLabel,
        sIndices: chosen.sIndices,
        cellNotes: chosen.cellNotes,
        voicingBadgeLabel: chosen.voicingBadgeLabel,
        borrowPivotHint,
        gripCandidate
      });
    }
  }

  const groupEntry = BARRY_HARRIS_STRING_GROUPS.find(g => g.value === targetStringSpec);
  return {
    steps,
    tonicChordSymbol,
    dimChordSymbol,
    dom7b9Symbol,
    isMinor6Dim,
    isDominant7Dim: isDom7Dim,
    stringGroupLabel: groupEntry ? groupEntry.label : 'Auto Best Drop-2 / Close Path'
  };
}

/**
 * Generates the 7-Step Diatonic 7th Chords (Imaj7..viiø7 or mode-native 7th chords) 4-Note Harmonized Scale Pathway
 * across the selected 4-string group (Drop 2 / 4-Way Close).
 */
export function buildDiatonic7th4NotePathway(
  scale: Scale,
  psg: PedalSteelGuitar,
  targetStringSpec = 'auto'
): {
  steps: BarryHarrisPathwayStep[];
  tonicChordSymbol: string;
  stringGroupLabel: string;
} {
  const numStrings = psg.notes.length;
  const preferFlats = isSmartFlatKey(scale.rootName, scale.type);
  const diatonicFamily = buildScaleDiatonicChordFamily(scale);

  const allFallbackGroups = [
    [2, 3, 4, 5],
    [3, 4, 5, 6],
    [4, 5, 6, 7],
    [2, 4, 5, 7],
    [3, 5, 6, 8],
    [4, 5, 7, 9],
    [1, 2, 3, 4],
    [0, 2, 3, 4],
    [1, 3, 4, 5]
  ].filter(g => g.every(s => s < numStrings));

  const candidateGroups: number[][] =
    targetStringSpec && targetStringSpec !== 'auto'
      ? [
          targetStringSpec
            .split(',')
            .map(Number)
            .filter(s => s >= 0 && s < numStrings)
        ]
      : allFallbackGroups;

  const combos = getMechanismCombinations(psg, false);
  const tempPsg = psg.getCopy();
  const steps: BarryHarrisPathwayStep[] = [];
  let prevFret = 2;
  let prevGroupSig = '';

  diatonicFamily.forEach((degSpec, idx) => {
    const degChord = new Chord(degSpec.rootName, degSpec.chordType, 'any');
    const chordPitchMap = new Map<number, string>();
    degChord.tones.forEach(t => {
      chordPitchMap.set(t.note.getPitchClass(), t.type);
    });
    const degRootPc = degChord.rootNote.getPitchClass();

    const pool: {
      fret: number;
      sIndices: number[];
      mechList: string[];
      mechLabel: string;
      cellNotes: { sIdx: number; data: NoteCellData; role: string }[];
      voicingBadgeLabel: string;
      notesData: NoteCellData[];
      score: number;
    }[] = [];

    const scanGroups = (groupsToScan: number[][]) => {
      for (const sIndices of groupsToScan) {
        if (sIndices.length < 4) continue;
        for (const mechList of combos) {
          if (
            mechList.length > 0 &&
            !mechList.every(m => sIndices.some(sIdx => (psg.pedals[m]?.[sIdx] || 0) !== 0))
          ) {
            continue;
          }
          const act: Record<string, boolean> = {};
          mechList.forEach(m => {
            act[m] = true;
          });
          tempPsg.applyActuatedState(act);
          const mechLabel = mechList.length ? mechList.join(' + ') : 'Open';

          for (let fret = 0; fret <= 15; fret++) {
            const notesData = tempPsg.getNotesAt(fret);
            const cellNotes = sIndices.map(sIdx => {
              const data = notesData[sIdx];
              const pc = data?.note ? data.note.getPitchClass() : -1;
              return {
                sIdx,
                data,
                pc,
                role: chordPitchMap.get(pc) || ''
              };
            });
            if (cellNotes.some(c => !c.data?.note || !c.role)) continue;

            const uniquePcs = new Set(cellNotes.map(c => c.pc));
            if (uniquePcs.size < 3) continue;
            const uniqueMidis = new Set(cellNotes.map(c => c.data.note!.num));
            if (uniqueMidis.size < sIndices.length) continue;

            const sortedByPitch = [...cellNotes].sort((a, b) => a.data.note!.num - b.data.note!.num);
            const tags = classifyVoicingTypes(
              sortedByPitch.map(c => c.data.note!.num),
              sortedByPitch.map(c => c.role),
              degRootPc
            );
            const badge = resolveVoicingBadgeLabel(
              tags,
              sortedByPitch.map(c => c.data.note!.num),
              sortedByPitch.map(c => c.role),
              degRootPc
            );

            const targetFret = Math.min(13, 2 + Math.round((idx / Math.max(1, diatonicFamily.length - 1)) * 9));
            const groupContinuity = prevGroupSig ? (sIndices.join(',') === prevGroupSig ? 26 : -14) : 0;
            const score =
              (uniquePcs.size === 4 ? 40 : 18) +
              (cellNotes[0].pc === degRootPc ? 16 : 0) +
              groupContinuity -
              Math.abs(fret - targetFret) * 2.2 -
              Math.abs(fret - prevFret) * 1.6 -
              mechList.length * 3.2;

            pool.push({
              fret,
              sIndices,
              mechList,
              mechLabel,
              cellNotes: cellNotes.map(({ sIdx, data, role }) => ({ sIdx, data, role })),
              voicingBadgeLabel: badge.badgeLabel,
              notesData,
              score
            });
          }
        }
      }
    };

    scanGroups(candidateGroups);
    if (pool.length === 0 && candidateGroups !== allFallbackGroups) {
      scanGroups(allFallbackGroups);
    }

    pool.sort((a, b) => b.score - a.score || a.fret - b.fret);
    const chosen = pool[0];
    if (chosen) {
      prevFret = chosen.fret;
      prevGroupSig = chosen.sIndices.join(',');
      const stringsMask: (string | number)[] = Array(numStrings).fill(0);
      const stringFrets: (number | null)[] = Array(numStrings).fill(null);
      let bassStringIdx = chosen.sIndices[chosen.sIndices.length - 1];
      let lowestMidi = 999;

      chosen.cellNotes.forEach(cn => {
        stringsMask[cn.sIdx] = cn.role;
        stringFrets[cn.sIdx] = chosen.fret;
        if (cn.data.note && cn.data.note.num < lowestMidi) {
          lowestMidi = cn.data.note.num;
          bassStringIdx = cn.sIdx;
        }
      });

      const gripCandidate: GripCandidate = {
        fret: chosen.fret,
        isSlant: false,
        mechList: chosen.mechList,
        mechLabel: chosen.mechLabel,
        strings: stringsMask,
        stringFrets,
        bassStringIdx,
        bassMidi: lowestMidi,
        notesData: chosen.notesData,
        chord: degChord,
        voicingBadgeLabel: chosen.voicingBadgeLabel
      };

      const trueInv = getTrueVoicingInversion(
        chosen.cellNotes
          .filter(cn => cn.data?.note)
          .map(cn => ({
            sIdx: cn.sIdx,
            midiPitch: cn.data.note!.num,
            noteName: cn.data.note!.getName(),
            role: cn.role
          })),
        degRootPc
      );

      steps.push({
        stepNum: idx + 1,
        scaleDegreeLabel: degSpec.roman,
        roleCode: degSpec.scaleRole,
        degreeNoteName: new Note(degChord.rootNote.num).getName(preferFlats),
        harmonyFamily: idx % 2 === 0 ? 'tonic6' : 'dim7',
        chordSymbol: degChord.name,
        inversionLabel: trueInv ? `${trueInv.invLabel} · ${degSpec.functionLabel}` : `${degSpec.roman} · ${degSpec.functionLabel}`,
        fret: chosen.fret,
        mechList: chosen.mechList,
        mechLabel: chosen.mechLabel,
        sIndices: chosen.sIndices,
        cellNotes: chosen.cellNotes,
        voicingBadgeLabel: chosen.voicingBadgeLabel,
        borrowPivotHint: `Diatonic ${degSpec.roman} (${degChord.name}) in ${scale.rootName} ${scale.typeName}`,
        gripCandidate
      });
    }
  });

  const groupEntry = BARRY_HARRIS_STRING_GROUPS.find(g => g.value === targetStringSpec);
  return {
    steps,
    tonicChordSymbol: diatonicFamily[0]?.chordSymbol || `${scale.rootName}Maj7`,
    stringGroupLabel: groupEntry ? groupEntry.label : 'Auto Best Drop-2 / Close Path'
  };
}

export interface DiatonicScaleChordCard {
  degreeIdx: number;
  degreeNumber: number;
  nns: string;
  roman: string;
  romanLabel: string;
  rootName: string;
  chordType: string;
  chordSymbol: string;
  seventhSymbol: string;
  scaleRole: string;
  functionLabel: string;
}

/**
 * Computes the diatonic 7th/triad chord family native to any active Scale for Module C of Full-Neck Map
 * and the 7-Step Diatonic 7th Harmonizer.
 */
export function buildScaleDiatonicChordFamily(scale: Scale): DiatonicScaleChordCard[] {
  const preferFlats = isSmartFlatKey(scale.rootName, scale.type);
  const tones = scale.tones;
  const n = tones.length;
  if (n === 0) return [];

  const functionLabels = [
    'Tonic',
    'Supertonic',
    'Mediant',
    'Subdominant',
    'Dominant',
    'Submediant',
    'Leading / Subtonic',
    'Passing Dim'
  ];

  // For standard 7-note scales, stack 1-3-5-7 tertian degrees inside the scale
  if (n === 7) {
    return tones.map((degTone, idx) => {
      const rPc = degTone.note.getPitchClass();
      const spelledDeg = scale.spellNote(degTone.note);
      const rootName = spelledDeg || (preferFlats ? CHROMATIC_FLAT[rPc] : CHROMATIC_SMART[rPc]);
      const thirdTone = tones[(idx + 2) % 7];
      const fifthTone = tones[(idx + 4) % 7];
      const seventhTone = tones[(idx + 6) % 7];

      const thirdSemi = ((thirdTone.note.getPitchClass() - rPc) + 12) % 12;
      const fifthSemi = ((fifthTone.note.getPitchClass() - rPc) + 12) % 12;
      const seventhSemi = ((seventhTone.note.getPitchClass() - rPc) + 12) % 12;

      const isMinor3 = thirdSemi === 3;
      const isDim5 = fifthSemi === 6;
      const isAug5 = fifthSemi === 8;
      const isMaj7 = seventhSemi === 11;
      const isMin7 = seventhSemi === 10;
      const isDim7 = seventhSemi === 9;

      let chordType = 'M7';
      if (isMinor3 && isDim5 && isDim7) chordType = 'dim7';
      else if (isMinor3 && isDim5) chordType = 'm7b5';
      else if (isMinor3 && isMaj7) chordType = 'm(maj7)';
      else if (isMinor3 && isMin7) chordType = 'm7';
      else if (isMinor3) chordType = 'm6';
      else if (!isMinor3 && isAug5 && isMaj7) chordType = 'maj7s5';
      else if (!isMinor3 && isMin7) chordType = 'dom7';
      else if (!isMinor3 && isMaj7) chordType = 'M7';
      else chordType = '6';

      const ch = new Chord(rootName, chordType, 'any');
      const romanBase = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][idx] || `${idx + 1}`;
      const roman =
        chordType === 'dim7'
          ? `${romanBase.toLowerCase()}°7`
          : chordType === 'm7b5'
          ? `${romanBase.toLowerCase()}ø7`
          : chordType === 'm6'
          ? `${romanBase.toLowerCase()}6`
          : chordType.startsWith('m')
          ? `${romanBase.toLowerCase()}7`
          : chordType === 'dom7'
          ? `${romanBase}7`
          : chordType === '6'
          ? `${romanBase}6`
          : `${romanBase}maj7`;

      return {
        degreeIdx: idx,
        degreeNumber: idx + 1,
        nns: `${idx + 1}`,
        roman,
        romanLabel: roman,
        rootName,
        chordType,
        chordSymbol: ch.name,
        seventhSymbol: functionLabels[idx] || 'Scale Degree',
        scaleRole: degTone.type,
        functionLabel: functionLabels[idx] || 'Scale Degree'
      };
    });
  }

  // For 5-, 6-, and 8-note scales (Pentatonic, Country Blues, Blues, Bebop, Barry Harris 6th-Dim),
  // match true subset chords contained strictly inside the scale's pitch-class set.
  const scalePcs = new Set(tones.map(t => t.note.getPitchClass()));
  const rootPc = scale.rootNote.getPitchClass();
  const romanBySemi: Record<number, string> = {
    0: 'I', 1: 'bII', 2: 'II', 3: 'bIII', 4: 'III', 5: 'IV',
    6: 'bV', 7: 'V', 8: 'bVI', 9: 'VI', 10: 'bVII', 11: 'VII'
  };
  const preferDomAtRoot = isDominantFamilyScale(scale.type);
  const preferSixthAtRoot = scale.type === 'bhMajor6Dim' || scale.type === 'bhMinor6Dim';
  const candidateQualities: { type: string; semis: number[]; romanSuffix: string; minor?: boolean }[] = [
    ...(preferSixthAtRoot
      ? [
          { type: '6', semis: [0, 4, 7, 9], romanSuffix: '6' },
          { type: 'm6', semis: [0, 3, 7, 9], romanSuffix: '6', minor: true }
        ]
      : []),
    ...(preferDomAtRoot
      ? [
          { type: 'dom7', semis: [0, 4, 7, 10], romanSuffix: '7' },
          { type: 'M7', semis: [0, 4, 7, 11], romanSuffix: 'maj7' }
        ]
      : [
          { type: 'M7', semis: [0, 4, 7, 11], romanSuffix: 'maj7' },
          { type: 'dom7', semis: [0, 4, 7, 10], romanSuffix: '7' }
        ]),
    { type: 'm7', semis: [0, 3, 7, 10], romanSuffix: '7', minor: true },
    { type: 'm7b5', semis: [0, 3, 6, 10], romanSuffix: 'ø7', minor: true },
    { type: 'dim7', semis: [0, 3, 6, 9], romanSuffix: '°7', minor: true },
    { type: '6', semis: [0, 4, 7, 9], romanSuffix: '6' },
    { type: 'm6', semis: [0, 3, 7, 9], romanSuffix: '6', minor: true },
    { type: 'M', semis: [0, 4, 7], romanSuffix: '' },
    { type: 'm', semis: [0, 3, 7], romanSuffix: '', minor: true },
    { type: 'aug', semis: [0, 4, 8], romanSuffix: '+' }
  ];

  const seenPcs = new Set<number>();
  const cards: DiatonicScaleChordCard[] = [];
  tones.forEach((degTone, idx) => {
    const rPc = degTone.note.getPitchClass();
    if (seenPcs.has(rPc)) return;
    seenPcs.add(rPc);

    const matched = candidateQualities.find(q =>
      q.semis.every(semi => scalePcs.has((rPc + semi) % 12))
    );
    if (!matched) return;

    const spelled = scale.spellNote(degTone.note);
    const rootName = spelled || (preferFlats ? CHROMATIC_FLAT[rPc] : CHROMATIC_SMART[rPc]);
    const ch = new Chord(rootName, matched.type, 'any');
    const relSemi = ((rPc - rootPc) + 12) % 12;
    const baseRoman = romanBySemi[relSemi] || `${idx + 1}`;
    const roman = `${matched.minor ? baseRoman.toLowerCase() : baseRoman}${matched.romanSuffix}`;

    cards.push({
      degreeIdx: cards.length,
      degreeNumber: idx + 1,
      nns: baseRoman.replace(/[a-z]+/g, m => m),
      roman,
      romanLabel: roman,
      rootName,
      chordType: matched.type,
      chordSymbol: ch.name,
      seventhSymbol: functionLabels[Math.min(idx, functionLabels.length - 1)] || 'Scale Chord',
      scaleRole: degTone.type,
      functionLabel: functionLabels[Math.min(idx, functionLabels.length - 1)] || 'Scale Chord'
    });
  });

  return cards;
}

export type DiagonalOctaveId = 'low' | 'mid' | 'high' | 'two_octave';

export interface DiagonalOctaveOption {
  id: DiagonalOctaveId;
  label: string;
  shortLabel: string;
  rootPitch: string;
  startMidi: number;
  octaveCount: 1 | 2;
}

export interface FullNeckDiagonalPathway {
  id: string;
  name: string;
  title: string;
  subtitle: string;
  startOctave: DiagonalOctaveId;
  startPitchLabel: string;
  steps: {
    stepIdx: number;
    sIdx: number;
    stringIdx: number;
    fret: number;
    mechList: string[];
    mechLabel: string;
    noteName: string;
    pitchWithOctave: string;
    role: string;
    midi: number;
  }[];
}

/**
 * Discovers the available starting root octaves across the active copedent neck (Fret 0..22)
 * so the player can launch Diagonal Runs from Low, Mid, High, or Full 2-Octave registers.
 */
export function getScaleDiagonalOctaveOptions(
  scale: Scale,
  psg: PedalSteelGuitar
): DiagonalOctaveOption[] {
  const numStrings = psg.notes.length;
  const preferFlats = isSmartFlatKey(scale.rootName, scale.type);
  const rootPc = scale.rootNote.getPitchClass();
  const scalePcs = new Set(scale.tones.map(t => t.note.getPitchClass()));
  const tempPsg = psg.getCopy();
  tempPsg.applyActuatedState({});

  const foundMidis = new Set<number>();
  for (let fret = 0; fret <= 22; fret++) {
    for (let sIdx = 0; sIdx < numStrings; sIdx++) {
      const cellD = tempPsg.getNoteAt(sIdx, fret);
      if (!cellD?.note) continue;
      if (scalePcs.has(cellD.note.getPitchClass())) {
        foundMidis.add(cellD.note.num);
      }
    }
  }

  const uniqueMidis = Array.from(foundMidis).sort((a, b) => a - b);
  const rootMidis = uniqueMidis.filter(m => ((m % 12) + 12) % 12 === rootPc);

  const lowMidi = rootMidis[0] ?? uniqueMidis[0] ?? 48;
  const midMidi = rootMidis[1] ?? lowMidi + 12;
  const highMidi = rootMidis[2] ?? rootMidis[rootMidis.length - 1] ?? midMidi + 12;

  const fmt = (m: number) => new Note(m).getNameWithOctave(preferFlats);
  const lowPitch = fmt(lowMidi);
  const midPitch = fmt(midMidi);
  const highPitch = fmt(highMidi);

  return [
    {
      id: 'low',
      label: `Low Oct (${lowPitch})`,
      shortLabel: `Low (${lowPitch})`,
      rootPitch: lowPitch,
      startMidi: lowMidi,
      octaveCount: 1
    },
    {
      id: 'mid',
      label: `Mid Oct (${midPitch})`,
      shortLabel: `Mid (${midPitch})`,
      rootPitch: midPitch,
      startMidi: midMidi,
      octaveCount: 1
    },
    {
      id: 'high',
      label: `High Oct (${highPitch})`,
      shortLabel: `High (${highPitch})`,
      rootPitch: highPitch,
      startMidi: highMidi,
      octaveCount: 1
    },
    {
      id: 'two_octave',
      label: `2-Octave (${lowPitch}→)`,
      shortLabel: `2-Oct (${lowPitch}→)`,
      rootPitch: lowPitch,
      startMidi: lowMidi,
      octaveCount: 2
    }
  ];
}

/**
 * Generates 3 playable Diagonal Scale Pathways across the neck for the selected starting octave
 * ('low' | 'mid' | 'high' | 'two_octave').
 */
interface ScaleRunCandidateStep {
  sIdx: number;
  stringIdx: number;
  fret: number;
  mechList: string[];
  mechLabel: string;
  noteName: string;
  pitchWithOctave: string;
  role: string;
  midi: number;
}

function solveSmoothScalePath(
  layers: ScaleRunCandidateStep[][],
  exclusivity: ExclusivityRules,
  nodeScoreFn: (cand: ScaleRunCandidateStep, layerIdx: number) => number,
  transitionScoreFn: (prev: ScaleRunCandidateStep, curr: ScaleRunCandidateStep, layerIdx: number) => number
): FullNeckDiagonalPathway['steps'] {
  const nonEmpty = layers.filter(l => l.length > 0);
  if (nonEmpty.length === 0) return [];

  // Limit per-layer candidates cleanly to top N by nodeScore for O(N * K^2) DP speed
  const pruned = nonEmpty.map((layer, idx) =>
    [...layer]
      .sort((a, b) => nodeScoreFn(b, idx) - nodeScoreFn(a, idx) || a.fret - b.fret)
      .slice(0, 18)
  );

  const dpScores: number[][] = pruned.map((layer, idx) =>
    layer.map(c => (idx === 0 ? nodeScoreFn(c, 0) : -Infinity))
  );
  const backPtr: number[][] = pruned.map(layer => layer.map(() => -1));

  for (let lIdx = 1; lIdx < pruned.length; lIdx++) {
    const prevLayer = pruned[lIdx - 1];
    const currLayer = pruned[lIdx];
    for (let cIdx = 0; cIdx < currLayer.length; cIdx++) {
      const curr = currLayer[cIdx];
      const baseScore = nodeScoreFn(curr, lIdx);
      let bestScore = -Infinity;
      let bestPrev = 0;
      for (let pIdx = 0; pIdx < prevLayer.length; pIdx++) {
        const prev = prevLayer[pIdx];
        const hasExclusiveKneeFlip = prev.mechList.some(m1 =>
          curr.mechList.some(m2 => m1 !== m2 && exclusivity[m1]?.includes(m2))
        );
        const mechTransition = hasExclusiveKneeFlip
          ? -120
          : prev.mechLabel === curr.mechLabel
          ? curr.mechList.length > 0
            ? 10
            : 4
          : prev.mechList.length === 0 || curr.mechList.length === 0
          ? -2
          : prev.mechList.some(m => curr.mechList.includes(m))
          ? 2
          : -24;
        const candScore =
          dpScores[lIdx - 1][pIdx] +
          baseScore +
          mechTransition +
          transitionScoreFn(prev, curr, lIdx);
        if (candScore > bestScore) {
          bestScore = candScore;
          bestPrev = pIdx;
        }
      }
      dpScores[lIdx][cIdx] = bestScore;
      backPtr[lIdx][cIdx] = bestPrev;
    }
  }

  let bestEndIdx = 0;
  const lastScores = dpScores[dpScores.length - 1];
  for (let i = 1; i < lastScores.length; i++) {
    if (lastScores[i] > lastScores[bestEndIdx]) bestEndIdx = i;
  }

  const chosen: ScaleRunCandidateStep[] = new Array(pruned.length);
  let curPtr = bestEndIdx;
  for (let lIdx = pruned.length - 1; lIdx >= 0; lIdx--) {
    chosen[lIdx] = pruned[lIdx][curPtr];
    curPtr = backPtr[lIdx][curPtr] >= 0 ? backPtr[lIdx][curPtr] : 0;
  }

  return chosen.map((c, idx) => ({
    stepIdx: idx + 1,
    ...c
  }));
}

export function buildFullNeckDiagonalPathways(
  scale: Scale,
  psg: PedalSteelGuitar,
  startOctave: DiagonalOctaveId = 'two_octave'
): FullNeckDiagonalPathway[] {
  const numStrings = psg.notes.length;
  const preferFlats = isSmartFlatKey(scale.rootName, scale.type);
  const scaleRoleByPc = new Map<number, string>();
  scale.tones.forEach(t => {
    scaleRoleByPc.set(t.note.getPitchClass(), t.type);
  });

  const octaveOptions = getScaleDiagonalOctaveOptions(scale, psg);
  const activeOctaveSpec =
    octaveOptions.find(o => o.id === startOctave) || octaveOptions[octaveOptions.length - 1];

  const combos = getMechanismCombinations(psg, false);
  const tempPsg = psg.getCopy();

  const buildRun = (
    id: string,
    title: string,
    subtitle: string,
    mode: 'open' | 'pedal' | 'linear'
  ): FullNeckDiagonalPathway => {
    const allowedCombos =
      mode === 'open'
        ? [[]]
        : mode === 'linear'
        ? combos.filter(c => c.length <= 1)
        : combos.filter(c => c.length <= 2);

    const candidates: {
      sIdx: number;
      stringIdx: number;
      fret: number;
      mechList: string[];
      mechLabel: string;
      noteName: string;
      pitchWithOctave: string;
      role: string;
      midi: number;
    }[] = [];

    const validStrings =
      mode === 'linear'
        ? startOctave === 'low'
          ? [
              Math.min(numStrings - 1, 8),
              Math.min(numStrings - 1, 7),
              Math.min(numStrings - 1, 6),
              Math.min(numStrings - 1, 5),
              Math.min(numStrings - 1, 4)
            ]
          : startOctave === 'high'
          ? [0, 1, 2, 3, Math.min(numStrings - 1, 4)]
          : [Math.min(numStrings - 1, 5), Math.min(numStrings - 1, 4), Math.min(numStrings - 1, 3), 2, 1]
        : Array.from({ length: numStrings }, (_, s) => s);

    const maxFretScan = startOctave === 'high' ? 22 : 18;

    for (const mechList of allowedCombos) {
      const act: Record<string, boolean> = {};
      mechList.forEach(m => {
        act[m] = true;
      });
      tempPsg.applyActuatedState(act);
      const mechLabel = mechList.length ? mechList.join('+') : 'Open';

      for (let fret = 0; fret <= maxFretScan; fret++) {
        for (const sIdx of validStrings) {
          if (
            mechList.length > 0 &&
            !mechList.every(m => (psg.pedals[m]?.[sIdx] || 0) !== 0)
          ) {
            continue;
          }
          const cellD = tempPsg.getNoteAt(sIdx, fret);
          if (!cellD?.note) continue;
          const pc = cellD.note.getPitchClass();
          const role = scaleRoleByPc.get(pc);
          if (!role) continue;
          candidates.push({
            sIdx,
            stringIdx: sIdx,
            fret,
            mechList,
            mechLabel,
            noteName: scale.spellNote(cellD.note) || cellD.note.getName(preferFlats),
            pitchWithOctave: cellD.note.getNameWithOctave(preferFlats),
            role,
            midi: cellD.note.num
          });
        }
      }
    }

    const uniqueMidis = Array.from(new Set(candidates.map(c => c.midi))).sort((a, b) => a - b);
    const rootPc = scale.rootNote.getPitchClass();

    // Find the starting index closest to activeOctaveSpec.startMidi (matching rootPc when possible)
    let startIdx = uniqueMidis.findIndex(m => m >= activeOctaveSpec.startMidi && ((m % 12) + 12) % 12 === rootPc);
    if (startIdx < 0) {
      const allRootIndices = uniqueMidis
        .map((m, idx) => (((m % 12) + 12) % 12 === rootPc ? idx : -1))
        .filter(idx => idx >= 0);
      if (allRootIndices.length > 0) {
        startIdx =
          startOctave === 'high'
            ? allRootIndices[Math.max(0, allRootIndices.length - 1)]
            : startOctave === 'mid'
            ? allRootIndices[Math.min(1, allRootIndices.length - 1)]
            : allRootIndices[0];
      } else {
        startIdx = 0;
      }
    }

    const noteCount =
      activeOctaveSpec.octaveCount === 2
        ? Math.min(15, scale.tones.length * 2 + 1)
        : Math.min(9, scale.tones.length + 1);
    const targetMidis = uniqueMidis.slice(startIdx, startIdx + noteCount);

    const minIdealFret = startOctave === 'high' ? 6 : startOctave === 'mid' ? 2 : 0;
    const maxIdealFret = startOctave === 'high' ? 17 : startOctave === 'mid' ? 12 : activeOctaveSpec.octaveCount === 2 ? 15 : 8;

    const layers = targetMidis.map(m => candidates.filter(c => c.midi === m));
    const steps = solveSmoothScalePath(
      layers,
      psg.exclusivityRules,
      (cand, idx) => {
        const progress = idx / Math.max(1, targetMidis.length - 1);
        const idealFret = Math.round(minIdealFret + progress * (maxIdealFret - minIdealFret));
        return (
          -Math.abs(cand.fret - idealFret) * 2.2 +
          (mode === 'pedal' && cand.mechList.length > 0 ? 7 : 0) -
          (mode === 'open' ? cand.mechList.length * 25 : cand.mechList.length * 2.5)
        );
      },
      (prev, curr) => {
        const df = curr.fret - prev.fret;
        const backwardPenalty = mode !== 'linear' && df < -1 ? -Math.abs(df) * 6 : 0;
        const skipStringPenalty = Math.abs(curr.stringIdx - prev.stringIdx) > 2 ? -12 : 0;
        return -Math.abs(df) * 2.0 - Math.abs(curr.stringIdx - prev.stringIdx) * 1.6 + backwardPenalty + skipStringPenalty;
      }
    );

    const minStepFret = steps.length > 0 ? Math.min(...steps.map(s => s.fret)) : 0;
    const maxStepFret = steps.length > 0 ? Math.max(...steps.map(s => s.fret)) : 12;
    const startPitchLabel = steps[0]?.pitchWithOctave || activeOctaveSpec.rootPitch;

    return {
      id,
      name: `${title} [${startPitchLabel} · Fret ${minStepFret}→Fret ${maxStepFret}]`,
      title,
      subtitle,
      startOctave,
      startPitchLabel,
      steps
    };
  };

  return [
    buildRun(
      'diag_open',
      '1. Open Diagonal Express Run',
      'Climbs across strings from the selected starting octave with zero pedal pulls',
      'open'
    ),
    buildRun(
      'diag_pedal',
      '2. Pedal-Assisted Express Pathway',
      'Connects position pockets from the selected starting octave using active pedal & knee lever bends',
      'pedal'
    ),
    buildRun(
      'diag_linear',
      '3. Sister-String Linear Slide Run',
      'Horizontal melodic phrasing along adjacent melody strings with expressive slides & pulls',
      'linear'
    )
  ];
}

export type HarmonizedOpacityTier =
  | 'tier-1-active'
  | 'tier-2-primary'
  | 'tier-3-extension'
  | 'tier-4-background-scale';

export interface InfiniteHarmonizedStepNode {
  fret: number;
  degreeIndex: number;
  isExtension: boolean;
  octaveShift: number;
  tier: HarmonizedOpacityTier;
  opacity: number;
  sourceStep: any;
}

/**
 * Generates an infinite bi-directional harmonized scale track across all frets (0..24)
 * with a 4-tier opacity hierarchy:
 *  - Tier 1 (1.00): Active/selected step in primary octave
 *  - Tier 2 (0.82): Unselected primary-octave track steps
 *  - Tier 3 (0.52): Infinite pre-root (down to Fret 0) & post-octave (up to Fret 24) track extensions
 *  - Tier 4 (0.16): Remaining background scale notes on the neck ("visible, but only just")
 */
export function buildInfiniteHarmonizedScaleMap({
  primaryOctaveSteps = [],
  activeStepIdx = null,
  maxFret = 24
}: {
  primaryOctaveSteps: any[];
  activeStepIdx?: number | null;
  maxFret?: number;
}): {
  trackNodes: InfiniteHarmonizedStepNode[];
  tierOpacities: {
    activeStep: number;
    primaryTrack: number;
    infiniteExtension: number;
    backgroundScale: number;
  };
} {
  const trackNodes: InfiniteHarmonizedStepNode[] = [];
  const seenStepFret = new Set<string>();
  const octaveShifts = [-12, 0, 12, 24];

  primaryOctaveSteps.forEach((step, idx) => {
    const baseFret = typeof step?.fret === 'number' ? step.fret : 0;
    const degIdx = typeof step?.degreeIdx === 'number' ? step.degreeIdx : idx;
    for (const shift of octaveShifts) {
      const projectedFret = baseFret + shift;
      if (projectedFret < 0 || projectedFret > maxFret) continue;
      const dedupKey = `${idx}:${projectedFret}`;
      if (seenStepFret.has(dedupKey)) continue;
      seenStepFret.add(dedupKey);

      const isExtension = shift !== 0;
      const isSelected = !isExtension && activeStepIdx !== null && activeStepIdx === idx;
      const tier: HarmonizedOpacityTier = isSelected
        ? 'tier-1-active'
        : !isExtension
        ? 'tier-2-primary'
        : 'tier-3-extension';
      const opacity = isSelected ? 1.0 : !isExtension ? 0.82 : 0.52;

      trackNodes.push({
        fret: projectedFret,
        degreeIndex: degIdx,
        isExtension,
        octaveShift: shift,
        tier,
        opacity,
        sourceStep: step
      });
    }
  });

  trackNodes.sort((a, b) => a.fret - b.fret || a.degreeIndex - b.degreeIndex);

  return {
    trackNodes,
    tierOpacities: {
      activeStep: 1.0,
      primaryTrack: 0.82,
      infiniteExtension: 0.52,
      backgroundScale: 0.16
    }
  };
}

export type ScaleRunTopologyMode = 'off' | 'vertical' | 'horizontal' | 'diagonal' | 'hybrid';
export type ScaleRunMechanicsMode = 'openOnly' | 'pedalAssisted';

/**
 * 4-Mode Scale Run Topology & Permutation Engine:
 *  - 'vertical':   ↕ Single-Fret Box (±2 frets around root anchor, climbing vertically across strings)
 *  - 'horizontal': ↔ Single-String Linear (climbs all scale degrees along 1 melody string across Frets 0..24)
 *  - 'diagonal':   ⟋ Cross-String Diagonal (climbs across strings and frets simultaneously)
 *  - 'hybrid':     🔀 Hybrid Permutations (seeded procedural combinations of vertical pedal boxes + horizontal/diagonal slides)
 */
export function buildScaleRunTopologies(
  scale: Scale,
  psg: PedalSteelGuitar,
  options: {
    topology: Exclude<ScaleRunTopologyMode, 'off'>;
    mechanics: ScaleRunMechanicsMode;
    startOctave?: DiagonalOctaveId;
    anchorFret?: number;
    anchorStringIdx?: number;
    hybridSeed?: number;
  }
): FullNeckDiagonalPathway {
  const {
    topology,
    mechanics,
    startOctave = 'low',
    anchorFret,
    anchorStringIdx,
    hybridSeed = 0
  } = options;

  const numStrings = psg.notes.length;
  const preferFlats = isSmartFlatKey(scale.rootName, scale.type);
  const rootPc = scale.rootNote.getPitchClass();
  const scaleRoleByPc = new Map<number, string>();
  scale.tones.forEach(t => {
    scaleRoleByPc.set(t.note.getPitchClass(), t.type);
  });

  const octaveOptions = getScaleDiagonalOctaveOptions(scale, psg);
  const activeOctaveSpec =
    octaveOptions.find(o => o.id === startOctave) || octaveOptions[0];

  const allCombos = getMechanismCombinations(psg, false);
  const allowedCombos =
    mechanics === 'openOnly'
      ? [[]]
      : allCombos.filter(c => c.length <= 2);

  const tempPsg = psg.getCopy();

  interface RunCandidate {
    sIdx: number;
    stringIdx: number;
    fret: number;
    mechList: string[];
    mechLabel: string;
    noteName: string;
    pitchWithOctave: string;
    role: string;
    midi: number;
  }

  const allCandidates: RunCandidate[] = [];
  for (const mechList of allowedCombos) {
    const act: Record<string, boolean> = {};
    mechList.forEach(m => {
      act[m] = true;
    });
    tempPsg.applyActuatedState(act);
    const mechLabel = mechList.length ? mechList.join('+') : 'Open';

    for (let fret = 0; fret <= 24; fret++) {
      for (let sIdx = 0; sIdx < numStrings; sIdx++) {
        if (
          mechList.length > 0 &&
          !mechList.every(m => (psg.pedals[m]?.[sIdx] || 0) !== 0)
        ) {
          continue;
        }
        const cellD = tempPsg.getNoteAt(sIdx, fret);
        if (!cellD?.note) continue;
        const pc = cellD.note.getPitchClass();
        const role = scaleRoleByPc.get(pc);
        if (!role) continue;
        allCandidates.push({
          sIdx,
          stringIdx: sIdx,
          fret,
          mechList,
          mechLabel,
          noteName: scale.spellNote(cellD.note) || cellD.note.getName(preferFlats),
          pitchWithOctave: cellD.note.getNameWithOctave(preferFlats),
          role,
          midi: cellD.note.num
        });
      }
    }
  }

  const uniqueMidis = Array.from(new Set(allCandidates.map(c => c.midi))).sort((a, b) => a - b);
  let startIdx = uniqueMidis.findIndex(
    m => m >= activeOctaveSpec.startMidi && ((m % 12) + 12) % 12 === rootPc
  );
  if (startIdx < 0) {
    const allRootIndices = uniqueMidis
      .map((m, idx) => (((m % 12) + 12) % 12 === rootPc ? idx : -1))
      .filter(idx => idx >= 0);
    startIdx = allRootIndices[0] ?? 0;
  }

  const noteCount =
    activeOctaveSpec.octaveCount === 2
      ? Math.min(15, scale.tones.length * 2 + 1)
      : Math.min(9, scale.tones.length + 1);
  const targetMidis = uniqueMidis.slice(startIdx, startIdx + noteCount);

  let boxCenterFret = typeof anchorFret === 'number' ? anchorFret : 3;
  if (typeof anchorFret !== 'number') {
    const firstMidi = targetMidis[0];
    const rootHits = allCandidates.filter(c => c.midi === firstMidi && c.mechList.length === 0);
    if (rootHits.length > 0) {
      const midTarget = startOctave === 'high' ? 10 : startOctave === 'mid' ? 6 : 3;
      rootHits.sort((a, b) => Math.abs(a.fret - midTarget) - Math.abs(b.fret - midTarget));
      boxCenterFret = rootHits[0].fret;
    }
  }

  let steps: FullNeckDiagonalPathway['steps'] = [];

  if (topology === 'horizontal') {
    const targetString =
      typeof anchorStringIdx === 'number' && anchorStringIdx >= 0 && anchorStringIdx < numStrings
        ? anchorStringIdx
        : startOctave === 'high'
        ? Math.min(numStrings - 1, 2)
        : startOctave === 'mid'
        ? Math.min(numStrings - 1, 4)
        : Math.min(numStrings - 1, 5);

    const strCandidates = allCandidates.filter(c => c.sIdx === targetString);
    const strMidis = Array.from(new Set(strCandidates.map(c => c.midi))).sort((a, b) => a - b);
    let strStartIdx = strMidis.findIndex(m => ((m % 12) + 12) % 12 === rootPc);
    if (strStartIdx < 0) strStartIdx = 0;
    const horizTargets = strMidis.slice(strStartIdx, strStartIdx + Math.min(9, scale.tones.length + 1));
    const layers = horizTargets.map(m => strCandidates.filter(c => c.midi === m));

    steps = solveSmoothScalePath(
      layers,
      psg.exclusivityRules,
      cand =>
        mechanics === 'pedalAssisted' && cand.mechList.length > 0
          ? 5
          : -cand.mechList.length * 10,
      (prev, curr) => -Math.abs(curr.fret - prev.fret) * 2.0 + (curr.fret < prev.fret ? -14 : 0)
    );
  } else if (topology === 'vertical') {
    const layers = targetMidis.map(m => allCandidates.filter(c => c.midi === m));
    steps = solveSmoothScalePath(
      layers,
      psg.exclusivityRules,
      cand => {
        const dist = Math.abs(cand.fret - boxCenterFret);
        const boxBonus = dist === 0 ? 22 : dist <= 1 ? 12 : dist <= 2 ? 4 : -dist * 7;
        const mechBonus =
          mechanics === 'pedalAssisted' && cand.mechList.length > 0 && dist === 0
            ? 8
            : -cand.mechList.length * 5;
        return boxBonus + mechBonus;
      },
      (prev, curr) => -Math.abs(curr.fret - prev.fret) * 2.8 - Math.abs(curr.sIdx - prev.sIdx) * 1.1
    );
  } else if (topology === 'diagonal') {
    const minIdealFret = startOctave === 'high' ? 6 : startOctave === 'mid' ? 2 : 0;
    const maxIdealFret = startOctave === 'high' ? 17 : startOctave === 'mid' ? 12 : activeOctaveSpec.octaveCount === 2 ? 15 : 8;
    const layers = targetMidis.map(m => allCandidates.filter(c => c.midi === m));
    steps = solveSmoothScalePath(
      layers,
      psg.exclusivityRules,
      (cand, idx) => {
        const progress = idx / Math.max(1, targetMidis.length - 1);
        const idealFret = Math.round(minIdealFret + progress * (maxIdealFret - minIdealFret));
        return (
          -Math.abs(cand.fret - idealFret) * 2.4 +
          (mechanics === 'pedalAssisted' && cand.mechList.length > 0 ? 6 : -cand.mechList.length * 12)
        );
      },
      (prev, curr) => {
        const df = curr.fret - prev.fret;
        const backwardPenalty = df < 0 ? -Math.abs(df) * 7 : 0;
        const skipStringPenalty = Math.abs(curr.sIdx - prev.sIdx) > 2 ? -12 : 0;
        return -Math.abs(df) * 1.8 - Math.abs(curr.sIdx - prev.sIdx) * 1.6 + backwardPenalty + skipStringPenalty;
      }
    );
  } else {
    const seed = Math.max(0, Math.floor(hybridSeed));
    const seedBoxFret = Math.max(0, Math.min(20, boxCenterFret + ((seed * 2) % 5) - 1));
    const layers = targetMidis.map(m => allCandidates.filter(c => c.midi === m));
    steps = solveSmoothScalePath(
      layers,
      psg.exclusivityRules,
      (cand, idx) => {
        const preferPocket = (idx + seed) % 3 !== 0;
        const dist = Math.abs(cand.fret - seedBoxFret);
        const zoneBonus = preferPocket ? (dist <= 2 ? 12 : -dist * 2.5) : -dist * 1.2;
        const mechBonus =
          mechanics === 'pedalAssisted' && cand.mechList.length > 0 ? 6 : -cand.mechList.length * 10;
        return zoneBonus + mechBonus + (((cand.fret * 7 + cand.sIdx * 3 + seed) % 5) - 2);
      },
      (prev, curr, idx) => {
        const preferSameFret = (idx + seed) % 3 !== 0;
        const df = Math.abs(curr.fret - prev.fret);
        const stepBonus = preferSameFret
          ? df === 0
            ? 14
            : -df * 3
          : df >= 1 && df <= 3
          ? 12
          : -df * 2;
        return stepBonus - Math.abs(curr.sIdx - prev.sIdx) * 1.5;
      }
    );
  }

  const minStepFret = steps.length > 0 ? Math.min(...steps.map(s => s.fret)) : 0;
  const maxStepFret = steps.length > 0 ? Math.max(...steps.map(s => s.fret)) : 12;
  const startPitchLabel = steps[0]?.pitchWithOctave || activeOctaveSpec.rootPitch;
  const mechBadge = mechanics === 'openOnly' ? 'Open Only' : '+ Pedals & Levers';
  const titleMap: Record<Exclude<ScaleRunTopologyMode, 'off'>, string> = {
    vertical: `↕ Vertical Box Run (${mechBadge})`,
    horizontal: `↔ Horizontal Single-String Run (${mechBadge})`,
    diagonal: `⟋ Diagonal Cross-String Run (${mechBadge})`,
    hybrid: `🔀 Hybrid Run #${(hybridSeed % 12) + 1} (${mechBadge})`
  };
  const subtitleMap: Record<Exclude<ScaleRunTopologyMode, 'off'>, string> = {
    vertical: 'Stays inside a compact single-position fret box while climbing vertically across strings',
    horizontal: 'Climbs horizontally along a single melody string with expressive slides and pulls',
    diagonal: 'Connects lower-fret bass registers to upper-fret melody strings diagonally across the neck',
    hybrid: 'Combines stationary vertical pedal pockets with horizontal 2-fret bar slides'
  };

  return {
    id: `run_${topology}_${mechanics}_${hybridSeed}`,
    name: `${titleMap[topology]} [${startPitchLabel} · Fret ${minStepFret}→Fret ${maxStepFret}]`,
    title: titleMap[topology],
    subtitle: subtitleMap[topology],
    startOctave,
    startPitchLabel,
    steps
  };
}




