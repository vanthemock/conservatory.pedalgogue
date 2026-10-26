import {
  CopedentData,
  ExclusivityRules,
  GripCandidate,
  HarmonizedPathway,
  HarmonizedPathwayStep,
  HarmonizedScaleTrack,
  NeckType,
  NoteCellData,
  NoteLike,
  ProgressionPathStep,
  RightHandExercise,
  ScalePocket,
  TabStep,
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

export function normalizeSmartKeyRoot(rawRoot: string): string {
  const clean = String(rawRoot || 'C').trim().replace(/♭/g, 'b').replace(/♯/g, '#');
  const map: Record<string, string> = {
    'C#': 'Db',
    'D#': 'Eb',
    'G#': 'Ab',
    'A#': 'Bb'
  };
  return map[clean] || clean || 'C';
}

export function isSmartFlatKey(root: string, qualityOrScale?: string): boolean {
  const clean = String(root || 'C').trim().replace(/♭/g, 'b').replace(/♯/g, '#');
  if (['F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb', 'A#', 'D#', 'G#', 'C#'].includes(clean)) {
    return true;
  }
  if (qualityOrScale) {
    const q = qualityOrScale.trim();
    const isMinorOrFlatMode =
      ['m', 'm7', 'm6', 'm9', 'm11', 'm13', 'm7b5', 'dim', 'dim7', 'm(maj7)', 'dorian', 'aeolian', 'minorPentatonic', 'blues', 'phrygian', 'locrian', 'harmonicMinor', 'melodicMinor'].includes(q);
    if (isMinorOrFlatMode && ['C', 'D', 'G'].includes(clean)) {
      return true;
    }
  }
  return false;
}

export function getSmartKeySignatureMeta(root: string, qualityOrScale?: string): SmartKeySignatureMeta {
  const norm = normalizeSmartKeyRoot(root);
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
  'A5': 'Augmented 5th', 'm6': 'Minor 6th', 'M6': 'Major 6th', 'M13': 'Major 13th',
  'd7': 'Diminished 7th', 'm7': 'Minor 7th', 'M7': 'Major 7th', 'BASS': 'Slash Bass'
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
  '7alt': { name: 'Altered Dominant (7alt)', symbol: '7alt' }
};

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
  '13sus4': { formula: '1 – 4 – 5 – ♭7 – 9 – 13', intervals: ['1', '4', '5', '♭7', '9', '13'] },
  maj7s11: { formula: '1 – 3 – 5 – 7 – ♯11', intervals: ['1', '3', '5', '7', '♯11'] },
  maj7s5: { formula: '1 – 3 – ♯5 – 7', intervals: ['1', '3', '♯5', '7'] },
  '7b5': { formula: '1 – 3 – ♭5 – ♭7', intervals: ['1', '3', '♭5', '♭7'] },
  '7s5': { formula: '1 – 3 – ♯5 – ♭7', intervals: ['1', '3', '♯5', '♭7'] },
  '7b9': { formula: '1 – 3 – 5 – ♭7 – ♭9', intervals: ['1', '3', '5', '♭7', '♭9'] },
  '7s9': { formula: '1 – 3 – 5 – ♭7 – ♯9', intervals: ['1', '3', '5', '♭7', '♯9'] },
  '7s11': { formula: '1 – 3 – 5 – ♭7 – ♯11', intervals: ['1', '3', '5', '♭7', '♯11'] },
  '7alt': { formula: '1 – 3 – ♭7 – ♭9/♯9 – ♭5/♯5', intervals: ['1', '3', '♭7', '♭9/♯9', '♭5/♯5'] }
};

export const SCALE_TYPES: Record<string, { name: string }> = {
  ionian: { name: 'Major (Ionian)' },
  mixolydian: { name: 'Mixolydian (Dominant 7)' },
  dorian: { name: 'Dorian Minor' },
  aeolian: { name: 'Natural Minor (Aeolian)' },
  majorPentatonic: { name: 'Major Pentatonic' },
  minorPentatonic: { name: 'Minor Pentatonic' },
  countryBlues: { name: 'Country / Hybrid Blues' },
  blues: { name: 'Blues Scale (Hexatonic)' },
  lydian: { name: 'Lydian (♯4)' },
  lydianDominant: { name: 'Lydian Dominant (♯4, ♭7)' },
  melodicMinor: { name: 'Jazz Melodic Minor' },
  harmonicMinor: { name: 'Harmonic Minor' },
  bebopDominant: { name: 'Bebop Dominant' },
  bebopMajor: { name: 'Bebop Major' },
  altered: { name: 'Altered Dominant (Super Locrian)' },
  halfWholeDim: { name: 'Half-Whole Diminished (Dom7♭9)' },
  wholeHalfDim: { name: 'Whole-Half Diminished (°7)' },
  wholeTone: { name: 'Whole Tone (Augmented)' },
  phrygian: { name: 'Phrygian' },
  phrygianDominant: { name: 'Phrygian Dominant' },
  locrian: { name: 'Locrian (m7♭5)' },
  locrianS2: { name: 'Locrian ♮2 (Half-Dim)' },
  dorianB2: { name: 'Dorian ♭2' },
  lydianAugmented: { name: 'Lydian Augmented' },
  mixolydianB6: { name: 'Mixolydian ♭6 (Hindu)' },
  harmonicMajor: { name: 'Harmonic Major' }
};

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
        note: new Note(openStr).addHalfSteps(totalDelta),
        delta: totalDelta,
        isOutOfTune: false
      };
    });
  }

  pedalToggle(mech: string) {
    if (!(mech in this.pedals)) return;
    const next = { ...this.actuated };
    if (!next[mech]) {
      (this.exclusivityRules[mech] || []).forEach(c => {
        next[c] = false;
      });
    }
    next[mech] = !next[mech];
    this.applyActuatedState(next);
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
  bassSpec: string;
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
    this.typeName = type;
    this.bassSpec = bassSpec || 'any';

    const R = this.rootNote;
    const b9 = R.addHalfSteps(1);
    const s9 = R.addHalfSteps(3);
    const m3 = R.addHalfSteps(3);
    const M3 = R.addHalfSteps(4);
    const P4 = R.addHalfSteps(5);
    const d5 = R.addHalfSteps(6);
    const P5 = R.addHalfSteps(7);
    const A5 = R.addHalfSteps(8);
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
      case '7alt':    add(M3,'M3'); add(m7,'m7'); add(b9,'b9'); add(s9,'s9'); add(d5,'d5'); add(A5,'A5'); this.essentialTones=['R','M3','m7']; break;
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
      '13sus4': '13sus4', '7b5': '7♭5', '7s5': '7♯5', '7b9': '7♭9', '7s9': '7♯9', '7s11': '7♯11', '7alt': '7alt'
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

  canBeMadeWith(notesArray: (NoteLike | null)[]): boolean {
    const present = new Set<string>();
    for (const n of notesArray) {
      const t = this.contains(n);
      if (t && typeof t === 'string') present.add(t);
    }
    return this.essentialTones.every(req => present.has(req));
  }

  evaluateVoicingAtFret(notesData: (NoteCellData | null)[], mutedSet = new Set<number>()): any {
    const rawMapping = notesData.map((d, idx) => {
      if (mutedSet.has(idx) || !d || !d.note) return 0;
      return this.contains(d);
    });

    if (!this.targetBassNote) {
      const activeNotes = notesData.filter((d, idx) => rawMapping[idx] && d?.note).map(d => d!.note);
      if (!this.canBeMadeWith(activeNotes)) return null;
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
      if (activeCount >= 3 && this.canBeMadeWith(upperNotes)) {
        return {
          strings: trimmed,
          bassStringIdx: bIdx,
          bassMidi,
          bassToneType: trimmed[bIdx],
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
      case 'minorPentatonic': add(m3,'m3'); add(P4,'P4'); add(P5,'P5'); add(b7,'m7'); break;
      case 'blues':           add(m3,'m3'); add(P4,'P4'); add(b5,'d5'); add(P5,'P5'); add(b7,'m7'); break;
      case 'countryBlues':    add(M2,'M2'); add(m3,'m3'); add(M3,'M3'); add(P5,'P5'); add(M6,'M6'); break;
      case 'harmonicMinor':   add(M2,'M2'); add(m3,'m3'); add(P4,'P4'); add(P5,'P5'); add(b6,'A5'); add(M7,'M7'); break;
      case 'phrygianDominant':add(b2,'b9'); add(M3,'M3'); add(P4,'P4'); add(P5,'P5'); add(b6,'A5'); add(b7,'m7'); break;
      case 'harmonicMajor':   add(M2,'M2'); add(M3,'M3'); add(P4,'P4'); add(P5,'P5'); add(b6,'A5'); add(M7,'M7'); break;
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

  getAllToneTypes(): string[] {
    return this.tones.map(t => t.type);
  }
}

export function getMechanismCombinations(psg: PedalSteelGuitar, forceCurrentActuated = false): string[][] {
  if (forceCurrentActuated) {
    return [Object.keys(psg.actuated).filter(m => psg.actuated[m])];
  }
  const allMechs = psg.allMechanisms;
  const pedals = allMechs.filter(m => m.startsWith('P') || ['A', 'B', 'C', 'D'].includes(m));
  const levers = allMechs.filter(m => !pedals.includes(m));
  const combos: string[][] = [[]];
  pedals.forEach(p => combos.push([p]));
  levers.forEach(l => combos.push([l]));
  for (let i = 0; i < pedals.length; i++) {
    for (let j = i + 1; j < pedals.length; j++) {
      const p1 = pedals[i], p2 = pedals[j];
      if ((p1 === 'A' && p2 === 'B') || (p1 === 'B' && p2 === 'C') || (p1.startsWith('P') && p2.startsWith('P'))) {
        combos.push([p1, p2]);
      }
    }
  }
  const b6Lock = allMechs.find(m => psg.pedals[m]?.[3] === -1 && psg.pedals[m]?.[7] === -1);
  if (b6Lock) {
    pedals.forEach(p => {
      if (p.startsWith('P') && !['P1', 'P2', 'P3'].includes(p)) {
        combos.push([b6Lock, p]);
      }
    });
  }
  return combos;
}

export function findChordPositions(
  chord: Chord,
  psg: PedalSteelGuitar,
  respectActiveMechs: boolean | null = null,
  grabFilter = 'all',
  includeSlants = false,
  maxSlantSpan = 2,
  mutedSet = new Set<number>()
): GripCandidate[] {
  const hasManual = respectActiveMechs !== null ? respectActiveMechs : Object.values(psg.actuated).some(Boolean);
  const combos = getMechanismCombinations(psg, hasManual);
  const tempPsg = psg.getCopy();
  const results: GripCandidate[] = [];
  const seen = new Set<string>();

  combos.forEach(mechList => {
    const act: Record<string, boolean> = {};
    mechList.forEach(m => { act[m] = true; });
    tempPsg.applyActuatedState(act);

    for (let fret = 0; fret < 12; fret++) {
      const notesData = tempPsg.getNotesAt(fret);
      const ev = chord.evaluateVoicingAtFret(notesData, mutedSet);
      if (!ev) continue;

      let strings = [...ev.strings];
      if (grabFilter === 'shell') {
        const shellSet = new Set(['R', 'BASS', 'M3', 'm3', 'P4', 'M7', 'm7', 'd7', 'M6']);
        strings = strings.map((t, i) => (i === ev.bassStringIdx || shellSet.has(t)) ? t : 0);
      } else if (grabFilter === '3' || grabFilter === '4') {
        const limit = parseInt(grabFilter, 10);
        let kept = 0;
        strings = strings.map((t, i) => {
          if (!t) return 0;
          if (i === ev.bassStringIdx || kept < limit) {
            kept++;
            return t;
          }
          return 0;
        });
      }

      const key = `${fret}|${strings.join(',')}|${ev.bassStringIdx}`;
      if (!seen.has(key)) {
        seen.add(key);
        results.push({
          fret,
          isSlant: false,
          mechList,
          mechLabel: mechList.length ? mechList.join(' + ') : 'Open',
          strings,
          stringFrets: strings.map(r => r ? fret : null),
          bassStringIdx: ev.bassStringIdx,
          bassMidi: ev.bassMidi,
          score: ev.score,
          notesData,
          chord
        });
      }
    }
  });

  if (includeSlants) {
    const slantPsg = hasManual ? psg : psg.getCopy();
    if (!hasManual) slantPsg.applyActuatedState({});
    const slants = generateAuthenticSlantGrips(chord, slantPsg, maxSlantSpan, mutedSet);
    results.push(...slants);
  }

  return results;
}

export function generateAuthenticSlantGrips(
  chord: Chord,
  psg: PedalSteelGuitar,
  maxSpan = 2,
  mutedSet = new Set<number>()
): GripCandidate[] {
  const clampedMaxSpan = Math.max(1, Math.min(2, maxSpan));
  const results: GripCandidate[] = [];
  const seenSlants = new Set<string>();
  const activeMechs = Object.keys(psg.actuated).filter(m => psg.actuated[m]);
  const mechLabelBase = activeMechs.length ? activeMechs.join('+') + ' ' : '';

  const pushSlantCandidate = (sIndices: number[], fValues: number[], slantTypeLabel: string, spanVal: number) => {
    if (fValues.some(f => f < 1 || f > 24)) return;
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
      if (!chord.canBeMadeWith(noteObjs)) return;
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
      score: (sIndices.length === 3 ? 76 : 68) - Math.abs(spanVal) * 2 - totalStringSpan,
      notesData,
      chord
    });
  };

  for (let baseFret = 1; baseFret <= 12; baseFret++) {
    for (let span = -clampedMaxSpan; span <= clampedMaxSpan; span++) {
      if (span === 0) continue;
      const endFret = baseFret + span;
      if (endFret < 1 || endFret > 24) continue;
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
  respectActiveMechs = false
): ScalePocket[] {
  const combos = getMechanismCombinations(psg, respectActiveMechs);
  const tempPsg = psg.getCopy();
  const requiredTypes = new Set(scale.getAllToneTypes());
  const pockets: ScalePocket[] = [];

  combos.forEach(mechList => {
    const act: Record<string, boolean> = {};
    mechList.forEach(m => { act[m] = true; });
    tempPsg.applyActuatedState(act);
    const mechLabel = mechList.length ? mechList.join(' + ') : 'Open';

    for (let centerFret = 0; centerFret <= 11; centerFret++) {
      const centerNotes = tempPsg.getNotesAt(centerFret);
      const hasRootAtCenter = centerNotes.some((d, idx) => !mutedSet.has(idx) && scale.contains(d) === 'R');
      if (!hasRootAtCenter) continue;

      const validFrets = [centerFret - 2, centerFret - 1, centerFret, centerFret + 1, centerFret + 2]
        .filter(f => f >= 0 && f <= 15);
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
        pockets.push({
          centerFret,
          validFrets,
          mechList,
          mechLabel,
          matrix,
          score: centerHits * 12 + tightHits * 3 - mechList.length * 4
        });
      }
    }
  });

  pockets.sort((a, b) => b.score - a.score || a.centerFret - b.centerFret);
  return pockets.slice(0, 24);
}

const NNS_DEGREE_SEMITONES: Record<string, number> = {
  '1': 0, '#1': 1, 'b2': 1, '2': 2, '#2': 3, 'b3': 3, '3': 4,
  '4': 5, '#4': 6, 'b5': 6, '5': 7, '#5': 8, 'b6': 8, '6': 9,
  '#6': 10, 'bb7': 9, 'b7': 10, '7': 11
};

export function parseChordSymbolToken(rawToken: string, activeRoot = 'C'): { root: string; type: string; bass: string } | null {
  // Strip NNS diamonds <...>, ♦...♦, brackets [...], push/cutoff prefixes ^, >, ▲, •
  const clean = String(rawToken || '')
    .trim()
    .replace(/^[<>♦▲•^[\]()]+|[<>♦[\]()↗↘]+$/g, '')
    .replace(/♭/g, 'b')
    .replace(/♯/g, '#')
    .trim();
  if (!clean || clean === '|' || clean === '•') return null;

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
      if (!rootMatch) return null;
      const explicitRoot = rootMatch[1];
      const explicitPreferFlat = explicitRoot.includes('b') || scaleArr === CHROMATIC_FLAT;
      rootName = (explicitPreferFlat ? CHROMATIC_FLAT : CHROMATIC_SMART)[Note.pitchClassFromName(explicitRoot)];
      qualRaw = (rootMatch[2] || '').trim().replace(/\s+/g, '');
    }
  }

  const qualMap: Record<string, string> = {
    '': 'M', 'M': 'M', 'maj': 'M', 'Maj': 'M',
    'm': 'm', 'min': 'm', '-': 'm',
    '6': '6', 'M6': '6', 'maj6': '6',
    'm6': 'm6', 'min6': 'm6', '-6': 'm6',
    '6/9': '6/9', '69': '6/9', 'add9': '6/9', '2': '6/9', 'm6/9': 'm6/9',
    'aug': 'aug', '+': 'aug',
    'dim': 'dim', '°': 'dim', 'o': 'dim', '0': 'dim',
    '7': 'dom7', 'dom7': 'dom7',
    'maj7': 'M7', 'Maj7': 'M7', 'M7': 'M7', 'Δ7': 'M7', 'Δ': 'M7', '^': 'M7', '^7': 'M7',
    'm7': 'm7', 'min7': 'm7', '-7': 'm7',
    'm7b5': 'm7b5', '-7b5': 'm7b5', 'ø': 'm7b5', 'ø7': 'm7b5',
    'dim7': 'dim7', '°7': 'dim7', 'o7': 'dim7', '07': 'dim7',
    'm(maj7)': 'm(maj7)', 'mMaj7': 'm(maj7)', 'mM7': 'm(maj7)', 'mΔ7': 'm(maj7)', '-Δ7': 'm(maj7)', '-Δ': 'm(maj7)',
    '7sus4': '7sus4', '7sus': '7sus4', 'sus4': '7sus4', 'sus': '7sus4',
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
    '7alt': '7alt', 'alt': '7alt'
  };

  return {
    root: rootName,
    type: qualMap[qualRaw] || qualMap[qualRaw.toLowerCase()] || 'M',
    bass: slashBassSpec
  };
}

export function chordSlotToNashvilleNumber(
  slot: { root: string; type: string; bass: string },
  activeRoot = 'C'
): string {
  const keyPC = Note.pitchClassFromName(activeRoot || 'C');
  const rootPC = Note.pitchClassFromName(slot.root || 'C');
  const diff = ((rootPC - keyPC) % 12 + 12) % 12;
  const semiToDeg: Record<number, string> = {
    0: '1', 1: 'b2', 2: '2', 3: 'b3', 4: '3', 5: '4',
    6: '#4', 7: '5', 8: 'b6', 9: '6', 10: 'b7', 11: '7'
  };
  const deg = semiToDeg[diff] || '1';
  const typeToNns: Record<string, string> = {
    M: '', m: '-', '6': '6', m6: '-6', '6/9': 'add9',
    aug: '+', dim: '°', dom7: '7', M7: 'Δ', m7: '-7',
    m7b5: '-7b5', dim7: '°7', 'm(maj7)': '-Δ7', '7sus4': '7sus',
    dom9: '9', maj9: 'Δ9', m9: '-9', dom13: '13', '7s5': '+7', '7b9': '7b9'
  };
  const q = typeToNns[slot.type] !== undefined ? typeToNns[slot.type] : slot.type;
  let bassPart = '';
  if (slot.bass && slot.bass !== 'any' && slot.bass !== 'R') {
    if (slot.bass.startsWith('note:')) {
      const bPC = Note.pitchClassFromName(slot.bass.slice(5));
      const bDiff = ((bPC - keyPC) % 12 + 12) % 12;
      bassPart = `/${semiToDeg[bDiff] || '1'}`;
    } else if (slot.bass === '3') {
      const bDiff = ((diff + (slot.type.startsWith('m') ? 3 : 4)) % 12 + 12) % 12;
      bassPart = `/${semiToDeg[bDiff] || '3'}`;
    } else if (slot.bass === '5') {
      const bDiff = ((diff + 7) % 12 + 12) % 12;
      bassPart = `/${semiToDeg[bDiff] || '5'}`;
    }
  }
  return `${deg}${q}${bassPart}`;
}

export function chordSlotToNnsItem(
  slot: { root: string; type: string; bass?: string },
  activeRoot = 'C'
): { degree: string; quality: string; bassDegree?: string } {
  const keyPC = Note.pitchClassFromName(activeRoot || 'C');
  const rootPC = Note.pitchClassFromName(slot.root || 'C');
  const diff = ((rootPC - keyPC) % 12 + 12) % 12;
  const semiToDeg: Record<number, string> = {
    0: '1', 1: 'b2', 2: '2', 3: 'b3', 4: '3', 5: '4',
    6: '#4', 7: '5', 8: 'b6', 9: '6', 10: 'b7', 11: '7'
  };
  const degree = semiToDeg[diff] || '1';
  const typeToNns: Record<string, string> = {
    M: '', m: '-', '6': '6', m6: '-6', '6/9': 'add9',
    aug: '+', dim: '°', dom7: '7', M7: 'Δ', m7: '-7',
    m7b5: 'ø', dim7: '°7', 'm(maj7)': '-Δ7', '7sus4': '7sus',
    dom9: '9', maj9: 'Δ9', m9: '-9', dom13: '13', '7s5': '+7', '7b9': '7b9'
  };
  const quality = typeToNns[slot.type] !== undefined ? typeToNns[slot.type] : slot.type;
  let bassDegree: string | undefined;
  if (slot.bass && slot.bass !== 'any' && slot.bass !== 'R') {
    if (slot.bass.startsWith('note:')) {
      const bPC = Note.pitchClassFromName(slot.bass.slice(5));
      const bDiff = ((bPC - keyPC) % 12 + 12) % 12;
      bassDegree = semiToDeg[bDiff] || '1';
    } else if (slot.bass === '3') {
      const bDiff = ((diff + (slot.type.startsWith('m') ? 3 : 4)) % 12 + 12) % 12;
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
  const token = `${item.degree || '1'}${item.quality || ''}${item.bassDegree ? `/${item.bassDegree}` : ''}`;
  return parseChordSymbolToken(token, activeRoot) || { root: activeRoot || 'C', type: 'M', bass: 'any' };
}

export function computeProgressionVoiceLeading(
  slots: { root: string; type: string; bass: string; lockedGrip?: GripCandidate }[],
  psg: PedalSteelGuitar,
  anchorZone = 'any',
  grabFilter = 'all',
  highlightedFret = 3,
  stepOverrides: Record<number, number> = {}
): ProgressionPathStep[] {
  let minFret = 0, maxFret = 11;
  if (anchorZone === '0-4') { minFret = 0; maxFret = 4; }
  else if (anchorZone === '3-7') { minFret = 3; maxFret = 7; }
  else if (anchorZone === '5-9') { minFret = 5; maxFret = 9; }
  else if (anchorZone === '7-11') { minFret = 7; maxFret = 11; }
  else if (anchorZone === 'locked') {
    const center = Math.max(0, Math.min(11, highlightedFret || 3));
    minFret = Math.max(0, center - 2);
    maxFret = Math.min(11, center + 2);
  }

  const stepCandidates = slots.map(slot => {
    const c = new Chord(slot.root, slot.type, slot.bass);
    if ((slot as any).customChordLabel) {
      c.name = (slot as any).customChordLabel;
    }
    let allGrips = findChordPositions(c, psg, false, grabFilter);
    if (!allGrips.length) {
      allGrips = findChordPositions(new Chord(slot.root, slot.type, 'any'), psg, false, grabFilter);
    }
    let filtered = allGrips.filter(g => g.fret >= minFret && g.fret <= maxFret);
    if (!filtered.length) filtered = allGrips;
    let candidates = filtered.slice(0, 18);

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
      let bassStringIdx = slot.lockedGrip.bassStringIdx ?? 0;
      let lowestMidi = Infinity;
      slot.lockedGrip.strings.forEach((role, sIdx) => {
        const nd = ensuredNotesData[sIdx];
        if (role && nd?.note && nd.note.num < lowestMidi) {
          lowestMidi = nd.note.num;
          bassStringIdx = sIdx;
        }
      });
      const bassMidi = ensuredNotesData[bassStringIdx]?.note?.num;
      const pinnedCandidate: GripCandidate = {
        ...slot.lockedGrip,
        notesData: ensuredNotesData,
        bassStringIdx,
        bassMidi,
        chord: c
      };
      // Deduplicate if an identical fret+mechList+strings candidate already exists
      const rest = candidates.filter(
        cand =>
          !(
            cand.fret === pinnedCandidate.fret &&
            cand.mechLabel === pinnedCandidate.mechLabel &&
            cand.strings.map(Boolean).join(',') === pinnedCandidate.strings.map(Boolean).join(',')
          )
      );
      candidates = [pinnedCandidate, ...rest].slice(0, 18);
    }

    return {
      chord: c,
      candidates,
      hasLockedGrip: Boolean(slot.lockedGrip && slot.lockedGrip.strings?.some(Boolean))
    };
  });

  const nSteps = stepCandidates.length;
  if (!nSteps) return [];

  const dp = stepCandidates.map(sc => sc.candidates.map(() => ({ cost: Infinity, prevIdx: -1, transition: null as VoiceLeadingTransition | null })));
  const preferredStartFret = anchorZone === 'locked' ? (highlightedFret || 3) : 3;

  stepCandidates[0].candidates.forEach((cand, cIdx) => {
    const overrideIdx =
      stepOverrides[0] !== undefined
        ? stepOverrides[0]
        : stepCandidates[0].hasLockedGrip
          ? 0
          : undefined;
    if (overrideIdx !== undefined && overrideIdx !== cIdx) {
      dp[0][cIdx].cost = 99999;
    } else {
      dp[0][cIdx].cost = Math.abs(cand.fret - preferredStartFret) * 1.5 + (cand.mechList?.length || 0) * 1.2 - (cand.score || 50) * 0.08;
    }
  });

  const analyzeTransition = (prevGrip: GripCandidate, currGrip: GripCandidate): VoiceLeadingTransition => {
    const fretDelta = currGrip.fret - prevGrip.fret;
    const absFretDelta = Math.abs(fretDelta);
    let commonTones = 0;
    let sameStringTones = 0;
    const prevMidis = new Set<number>();

    prevGrip.strings.forEach((r, sIdx) => {
      if (r && prevGrip.notesData?.[sIdx]?.note) {
        prevMidis.add(prevGrip.notesData[sIdx]!.note!.num);
      }
    });

    currGrip.strings.forEach((r, sIdx) => {
      if (r && currGrip.notesData?.[sIdx]?.note) {
        const m = currGrip.notesData[sIdx]!.note!.num;
        if (prevMidis.has(m)) commonTones++;
        if (prevGrip.strings[sIdx] && prevGrip.notesData?.[sIdx]?.note?.num === m) {
          sameStringTones++;
        }
      }
    });

    const bassDelta = (currGrip.bassMidi !== undefined && prevGrip.bassMidi !== undefined)
      ? Math.abs(currGrip.bassMidi - prevGrip.bassMidi)
      : 0;

    const cost = (absFretDelta * 5.0)
      - (sameStringTones * 3.2)
      - (commonTones * 1.5)
      + (bassDelta * 0.35)
      + ((currGrip.mechList?.length || 0) * 0.8);

    return {
      fretDelta,
      absFretDelta,
      commonTones,
      sameStringTones,
      bassDelta,
      cost
    };
  };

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
      prevList.forEach((prevGrip, pIdx) => {
        const trans = analyzeTransition(prevGrip, currGrip);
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

  const resultPath: ProgressionPathStep[] = new Array(nSteps);
  let bestLastIdx = 0;
  let bestLastCost = Infinity;
  const lastStepArr = dp[nSteps - 1] || [];
  lastStepArr.forEach((cell, idx) => {
    if (cell.cost < bestLastCost) {
      bestLastCost = cell.cost;
      bestLastIdx = idx;
    }
  });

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
        transition: dp[step][curIdx]?.transition || null
      };
    }
    curIdx = dp[step][curIdx]?.prevIdx ?? 0;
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
  const isBoxMode = targetStringSpec === 'box';
  const defaultIndices = isBoxMode ? [1, 2] : targetStringSpec.split(',').map(Number);
  const combos = getMechanismCombinations(psg, false);
  const tempPsg = psg.getCopy();
  const scalePitchClasses = new Set(scale.tones.map(t => t.note.getPitchClass()));
  const degreeNames = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°', 'viii'];
  const degreeTracks: HarmonizedScaleTrack[] = [];

  const candidateStringSets = isBoxMode
    ? [[5, 6], [4, 5], [2, 5], [2, 4], [2, 3], [1, 2]]
    : [defaultIndices];

  let anchorFret = 3;
  for (let f = 0; f <= 11; f++) {
    tempPsg.applyActuatedState({});
    const n0 = tempPsg.getNoteAt(candidateStringSets[0][0], f);
    if (n0?.note?.getPitchClass() === scale.rootNote.getPitchClass()) {
      anchorFret = f;
      break;
    }
  }

  scale.tones.forEach((degTone, degIdx) => {
    const targetPC = degTone.note.getPitchClass();
    const candidates: any[] = [];

    candidateStringSets.forEach(sIndices => {
      combos.forEach(mechList => {
        const act: Record<string, boolean> = {};
        mechList.forEach(m => { act[m] = true; });
        tempPsg.applyActuatedState(act);

        for (let fret = 0; fret <= 15; fret++) {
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

          const expectedFret = anchorFret + Math.round((degIdx / scale.tones.length) * 12);
          const fretDist = Math.abs(fret - expectedFret);
          const sweetIntervalBonus = [3, 4, 8, 9].includes(semitoneSpan % 12) ? 14 : 6;
          const score = (topHits ? 42 : 30) + sweetIntervalBonus - (fretDist * 2.2) - (mechList.length * 3.5);

          candidates.push({
            degreeNum: degIdx + 1,
            degreeRoman: degreeNames[degIdx] || `Deg ${degIdx + 1}`,
            degreeRole: degTone.type,
            degreeNoteName: degTone.note.getName(),
            fret,
            sIndices,
            mechList,
            mechLabel: mechList.length ? mechList.join(' + ') : 'Open',
            cellNotes,
            pcSig: cellNotes.map(c => c.data.note!.getPitchClass()).sort((a, b) => a - b).join(','),
            score
          });
        }
      });
    });

    candidates.sort((a, b) => b.score - a.score || a.fret - b.fret);

    if (candidates.length > 0) {
      const best = candidates[0];
      const exactPitchPivots = candidates.filter(c =>
        c.fret !== best.fret &&
        c.pcSig === best.pcSig &&
        Math.abs(c.fret - best.fret) <= 4
      );
      best.altPivotText = exactPitchPivots.length > 0
        ? `⇄ Same Notes @ F${exactPitchPivots[0].fret} (${exactPitchPivots[0].mechLabel})`
        : '';

      degreeTracks.push({
        degreeIdx: degIdx,
        degreeRoman: degreeNames[degIdx] || `Deg ${degIdx + 1}`,
        degreeNoteName: degTone.note.getName(),
        degreeRole: degTone.type,
        best,
        alternatives: candidates.filter(c => c !== best).slice(0, 4)
      });
    }
  });

  const pairTitle = isBoxMode
    ? 'Connected Multi-Pair Box'
    : `Strings ${defaultIndices.map(i => i + 1).join(' & ')}`;

  const pathways: HarmonizedPathway[] = [
    {
      id: 'dyn_primary',
      name: `Pathway 1: ${pairTitle} — Primary Harmonized Track`,
      subtitle: 'Balances open bar positions with active pedals and knee levers',
      steps: degreeTracks.map(t => t.best)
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
      events.push(...writeVarLen(dTicks), 0x90, Math.max(0, Math.min(127, n.midi)), 96);
    });
    pendingDeltaTicks = 0;
    noteList.forEach((n, idx) => {
      const dTicks = idx === 0 ? stepTicks : 0;
      events.push(...writeVarLen(dTicks), 0x80, Math.max(0, Math.min(127, n.midi)), 0);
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

