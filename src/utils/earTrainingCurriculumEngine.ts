import {
  NeckType,
  QuizFretboardCellBadge,
  QuizFretboardConfig
} from '../types/pedalSteel';
import {
  Chord,
  Note,
  PedalSteelGuitar,
  findChordPositions,
  isSmartFlatKey,
  normalizeCanonicalRoot,
  spellPitchClassForKey
} from './musicTheory';
import {
  createChordRevealMusicalObject,
  createIntervalRevealMusicalObject,
  createScaleRevealMusicalObject
} from './trainerGripEngine';

export type TrainerOperatingModeId =
  | 'applied_steel'
  | 'ear_classic'
  | 'ear_easy'
  | 'ear_conservatory'
  | 'arcade_blitz'
  | 'custom_programs';

export type EarDrillEngineId =
  | 'interval_id'
  | 'interval_compare'
  | 'interval_spell'
  | 'chord_id'
  | 'chord_inversion'
  | 'chord_spell'
  | 'scale_id'
  | 'scale_spell'
  | 'melodic_dictation'
  | 'functional_harmony'
  | 'chord_progressions'
  | 'melody_over_chord'
  | 'drone_degree'
  | 'pedal_squeeze_id';

export type NotationSystemId = 'english' | 'solfege' | 'german' | 'nashville';
export type AccidentalModifier = 'bb' | 'b' | 'nat' | '#' | '##';

export interface EarIntervalDef {
  id: string;
  short: string;
  name: string;
  semitones: number;
  letterSteps: number; // 0 = unison, 1 = 2nd, 2 = 3rd, etc.
  degreeFormula: string;
}

export const EAR_INTERVALS_24: EarIntervalDef[] = [
  { id: 'P1', short: 'P1', name: 'Perfect Unison', semitones: 0, letterSteps: 0, degreeFormula: '1' },
  { id: 'm2', short: 'm2', name: 'Minor 2nd', semitones: 1, letterSteps: 1, degreeFormula: '♭2' },
  { id: 'M2', short: 'M2', name: 'Major 2nd', semitones: 2, letterSteps: 1, degreeFormula: '2' },
  { id: 'm3', short: 'm3', name: 'Minor 3rd', semitones: 3, letterSteps: 2, degreeFormula: '♭3' },
  { id: 'M3', short: 'M3', name: 'Major 3rd', semitones: 4, letterSteps: 2, degreeFormula: '3' },
  { id: 'P4', short: 'P4', name: 'Perfect 4th', semitones: 5, letterSteps: 3, degreeFormula: '4' },
  { id: 'TT', short: 'TT', name: 'Tritone (♯4/♭5)', semitones: 6, letterSteps: 3, degreeFormula: '♯4/♭5' },
  { id: 'P5', short: 'P5', name: 'Perfect 5th', semitones: 7, letterSteps: 4, degreeFormula: '5' },
  { id: 'm6', short: 'm6', name: 'Minor 6th', semitones: 8, letterSteps: 5, degreeFormula: '♭6' },
  { id: 'M6', short: 'M6', name: 'Major 6th', semitones: 9, letterSteps: 5, degreeFormula: '6' },
  { id: 'm7', short: 'm7', name: 'Minor 7th', semitones: 10, letterSteps: 6, degreeFormula: '♭7' },
  { id: 'M7', short: 'M7', name: 'Major 7th', semitones: 11, letterSteps: 6, degreeFormula: '7' },
  { id: 'P8', short: 'P8', name: 'Perfect Octave', semitones: 12, letterSteps: 7, degreeFormula: '8' },
  { id: 'm9', short: 'm9', name: 'Minor 9th', semitones: 13, letterSteps: 8, degreeFormula: '♭9' },
  { id: 'M9', short: 'M9', name: 'Major 9th', semitones: 14, letterSteps: 8, degreeFormula: '9' },
  { id: 'm10', short: 'm10', name: 'Minor 10th', semitones: 15, letterSteps: 9, degreeFormula: '♭10' },
  { id: 'M10', short: 'M10', name: 'Major 10th', semitones: 16, letterSteps: 9, degreeFormula: '10' },
  { id: 'P11', short: 'P11', name: 'Perfect 11th', semitones: 17, letterSteps: 10, degreeFormula: '11' },
  { id: 'A11', short: '♯11', name: 'Augmented 11th', semitones: 18, letterSteps: 10, degreeFormula: '♯11' },
  { id: 'P12', short: 'P12', name: 'Perfect 12th', semitones: 19, letterSteps: 11, degreeFormula: '12' },
  { id: 'm13', short: 'm13', name: 'Minor 13th', semitones: 20, letterSteps: 12, degreeFormula: '♭13' },
  { id: 'M13', short: 'M13', name: 'Major 13th', semitones: 21, letterSteps: 12, degreeFormula: '13' },
  { id: 'm14', short: 'm14', name: 'Minor 14th', semitones: 22, letterSteps: 13, degreeFormula: '♭14' },
  { id: 'M14', short: 'M14', name: 'Major 14th', semitones: 23, letterSteps: 13, degreeFormula: '14' },
  { id: 'M15', short: 'P15', name: 'Double Octave (15ma)', semitones: 24, letterSteps: 14, degreeFormula: '15' }
];

export interface EarChordTypeDef {
  id: string;
  short: string;
  altShort: string;
  name: string;
  category: 'triads' | 'sevenths' | 'extended_altered';
  intervals: number[];
  degreeSlots: string[];
  letterSteps: number[];
}

export const EAR_CHORD_TYPES_36: EarChordTypeDef[] = [
  // Triads (6)
  { id: 'Maj', short: 'Maj', altShort: 'Maj', name: 'Major Triad', category: 'triads', intervals: [0, 4, 7], degreeSlots: ['1', '3', '5'], letterSteps: [0, 2, 4] },
  { id: 'm', short: 'm', altShort: 'm', name: 'Minor Triad', category: 'triads', intervals: [0, 3, 7], degreeSlots: ['1', '♭3', '5'], letterSteps: [0, 2, 4] },
  { id: 'dim', short: 'dim', altShort: '°', name: 'Diminished Triad', category: 'triads', intervals: [0, 3, 6], degreeSlots: ['1', '♭3', '♭5'], letterSteps: [0, 2, 4] },
  { id: 'aug', short: 'aug', altShort: '+', name: 'Augmented Triad', category: 'triads', intervals: [0, 4, 8], degreeSlots: ['1', '3', '♯5'], letterSteps: [0, 2, 4] },
  { id: 'sus2', short: 'sus2', altShort: 'sus2', name: 'Suspended 2nd', category: 'triads', intervals: [0, 2, 7], degreeSlots: ['1', '2', '5'], letterSteps: [0, 1, 4] },
  { id: 'sus4', short: 'sus4', altShort: 'sus4', name: 'Suspended 4th', category: 'triads', intervals: [0, 5, 7], degreeSlots: ['1', '4', '5'], letterSteps: [0, 3, 4] },
  // 7ths & 6ths (11)
  { id: '7', short: '7', altShort: '7', name: 'Dominant 7th', category: 'sevenths', intervals: [0, 4, 7, 10], degreeSlots: ['1', '3', '5', '♭7'], letterSteps: [0, 2, 4, 6] },
  { id: 'Maj7', short: 'Maj7', altShort: 'Δ7', name: 'Major 7th', category: 'sevenths', intervals: [0, 4, 7, 11], degreeSlots: ['1', '3', '5', '7'], letterSteps: [0, 2, 4, 6] },
  { id: 'm7', short: 'm7', altShort: '-7', name: 'Minor 7th', category: 'sevenths', intervals: [0, 3, 7, 10], degreeSlots: ['1', '♭3', '5', '♭7'], letterSteps: [0, 2, 4, 6] },
  { id: 'dim7', short: 'dim7', altShort: '°7', name: 'Diminished 7th', category: 'sevenths', intervals: [0, 3, 6, 9], degreeSlots: ['1', '♭3', '♭5', '♭♭7'], letterSteps: [0, 2, 4, 6] },
  { id: 'm7b5', short: 'm7♭5', altShort: 'ø7', name: 'Half-Diminished 7th', category: 'sevenths', intervals: [0, 3, 6, 10], degreeSlots: ['1', '♭3', '♭5', '♭7'], letterSteps: [0, 2, 4, 6] },
  { id: 'mMaj7', short: 'm(Maj7)', altShort: '-Δ7', name: 'Minor-Major 7th', category: 'sevenths', intervals: [0, 3, 7, 11], degreeSlots: ['1', '♭3', '5', '7'], letterSteps: [0, 2, 4, 6] },
  { id: 'Maj7#5', short: 'Maj7♯5', altShort: 'Δ7♯5', name: 'Augmented Major 7th', category: 'sevenths', intervals: [0, 4, 8, 11], degreeSlots: ['1', '3', '♯5', '7'], letterSteps: [0, 2, 4, 6] },
  { id: '7#5', short: '7♯5', altShort: '+7', name: 'Augmented Dominant 7th', category: 'sevenths', intervals: [0, 4, 8, 10], degreeSlots: ['1', '3', '♯5', '♭7'], letterSteps: [0, 2, 4, 6] },
  { id: '6', short: '6', altShort: '6', name: 'Major 6th', category: 'sevenths', intervals: [0, 4, 7, 9], degreeSlots: ['1', '3', '5', '6'], letterSteps: [0, 2, 4, 5] },
  { id: 'm6', short: 'm6', altShort: '-6', name: 'Minor 6th', category: 'sevenths', intervals: [0, 3, 7, 9], degreeSlots: ['1', '♭3', '5', '6'], letterSteps: [0, 2, 4, 5] },
  { id: '7sus4', short: '7sus4', altShort: '7sus', name: 'Dominant 7th sus4', category: 'sevenths', intervals: [0, 5, 7, 10], degreeSlots: ['1', '4', '5', '♭7'], letterSteps: [0, 3, 4, 6] },
  // Extended & Altered (19)
  { id: '9', short: '9', altShort: '9', name: 'Dominant 9th', category: 'extended_altered', intervals: [0, 4, 7, 10, 14], degreeSlots: ['1', '3', '5', '♭7', '9'], letterSteps: [0, 2, 4, 6, 8] },
  { id: 'add9', short: 'add9', altShort: 'add9', name: 'Major add9', category: 'extended_altered', intervals: [0, 4, 7, 14], degreeSlots: ['1', '3', '5', '9'], letterSteps: [0, 2, 4, 8] },
  { id: 'madd9', short: 'm(add9)', altShort: '-add9', name: 'Minor add9', category: 'extended_altered', intervals: [0, 3, 7, 14], degreeSlots: ['1', '♭3', '5', '9'], letterSteps: [0, 2, 4, 8] },
  { id: 'm9', short: 'm9', altShort: '-9', name: 'Minor 9th', category: 'extended_altered', intervals: [0, 3, 7, 10, 14], degreeSlots: ['1', '♭3', '5', '♭7', '9'], letterSteps: [0, 2, 4, 6, 8] },
  { id: 'Maj9', short: 'Maj9', altShort: 'Δ9', name: 'Major 9th', category: 'extended_altered', intervals: [0, 4, 7, 11, 14], degreeSlots: ['1', '3', '5', '7', '9'], letterSteps: [0, 2, 4, 6, 8] },
  { id: '6/9', short: '6/9', altShort: '6/9', name: 'Major 6/9', category: 'extended_altered', intervals: [0, 4, 7, 9, 14], degreeSlots: ['1', '3', '5', '6', '9'], letterSteps: [0, 2, 4, 5, 8] },
  { id: '11', short: '11', altShort: '11', name: 'Dominant 11th', category: 'extended_altered', intervals: [0, 4, 7, 10, 14, 17], degreeSlots: ['1', '3', '5', '♭7', '9', '11'], letterSteps: [0, 2, 4, 6, 8, 10] },
  { id: 'm11', short: 'm11', altShort: '-11', name: 'Minor 11th', category: 'extended_altered', intervals: [0, 3, 7, 10, 14, 17], degreeSlots: ['1', '♭3', '5', '♭7', '9', '11'], letterSteps: [0, 2, 4, 6, 8, 10] },
  { id: 'Maj9#11', short: 'Maj9♯11', altShort: 'Δ9♯11', name: 'Major 9th ♯11', category: 'extended_altered', intervals: [0, 4, 7, 11, 14, 18], degreeSlots: ['1', '3', '5', '7', '9', '♯11'], letterSteps: [0, 2, 4, 6, 8, 10] },
  { id: '13', short: '13', altShort: '13', name: 'Dominant 13th', category: 'extended_altered', intervals: [0, 4, 7, 10, 14, 21], degreeSlots: ['1', '3', '5', '♭7', '9', '13'], letterSteps: [0, 2, 4, 6, 8, 12] },
  { id: 'm13', short: 'm13', altShort: '-13', name: 'Minor 13th', category: 'extended_altered', intervals: [0, 3, 7, 10, 14, 21], degreeSlots: ['1', '♭3', '5', '♭7', '9', '13'], letterSteps: [0, 2, 4, 6, 8, 12] },
  { id: 'Maj13', short: 'Maj13', altShort: 'Δ13', name: 'Major 13th', category: 'extended_altered', intervals: [0, 4, 7, 11, 14, 21], degreeSlots: ['1', '3', '5', '7', '9', '13'], letterSteps: [0, 2, 4, 6, 8, 12] },
  { id: '7b9', short: '7♭9', altShort: '7♭9', name: 'Dominant 7th ♭9', category: 'extended_altered', intervals: [0, 4, 7, 10, 13], degreeSlots: ['1', '3', '5', '♭7', '♭9'], letterSteps: [0, 2, 4, 6, 8] },
  { id: '7#9', short: '7♯9', altShort: '7♯9', name: 'Dominant 7th ♯9 (Hendrix)', category: 'extended_altered', intervals: [0, 4, 7, 10, 15], degreeSlots: ['1', '3', '5', '♭7', '♯9'], letterSteps: [0, 2, 4, 6, 8] },
  { id: '7#11', short: '7♯11', altShort: '7♯11', name: 'Lydian Dominant 7♯11', category: 'extended_altered', intervals: [0, 4, 7, 10, 18], degreeSlots: ['1', '3', '5', '♭7', '♯11'], letterSteps: [0, 2, 4, 6, 10] },
  { id: '7b13', short: '7♭13', altShort: '7♭13', name: 'Dominant 7th ♭13', category: 'extended_altered', intervals: [0, 4, 7, 10, 20], degreeSlots: ['1', '3', '5', '♭7', '♭13'], letterSteps: [0, 2, 4, 6, 12] },
  { id: 'm7b9b13', short: 'm7♭9♭13', altShort: '-7♭9♭13', name: 'Phrygian Minor 7♭9♭13', category: 'extended_altered', intervals: [0, 3, 7, 10, 13, 20], degreeSlots: ['1', '♭3', '5', '♭7', '♭9', '♭13'], letterSteps: [0, 2, 4, 6, 8, 12] },
  { id: '7b9b13', short: '7♭9♭13', altShort: '7♭9♭13', name: 'Altered Dominant 7♭9♭13', category: 'extended_altered', intervals: [0, 4, 7, 10, 13, 20], degreeSlots: ['1', '3', '5', '♭7', '♭9', '♭13'], letterSteps: [0, 2, 4, 6, 8, 12] },
  { id: '7alt', short: '7alt', altShort: '7alt', name: 'Fully Altered Dominant', category: 'extended_altered', intervals: [0, 4, 10, 13, 15, 20], degreeSlots: ['1', '3', '♭7', '♭9', '♯9', '♭13'], letterSteps: [0, 2, 6, 8, 8, 12] }
];

export interface EarScaleDef {
  id: string;
  short: string;
  name: string;
  family: 'diatonic' | 'melodic_minor' | 'harmonic_minor' | 'symmetrical_world';
  intervals: number[];
  degreeFormula: string[];
  letterSteps: number[];
}

export const EAR_SCALES_28: EarScaleDef[] = [
  // Diatonic (7)
  { id: 'ionian', short: 'Ionian (Maj)', name: 'Ionian (Major Scale)', family: 'diatonic', intervals: [0, 2, 4, 5, 7, 9, 11], degreeFormula: ['1', '2', '3', '4', '5', '6', '7'], letterSteps: [0, 1, 2, 3, 4, 5, 6] },
  { id: 'dorian', short: 'Dorian', name: 'Dorian Mode', family: 'diatonic', intervals: [0, 2, 3, 5, 7, 9, 10], degreeFormula: ['1', '2', '♭3', '4', '5', '6', '♭7'], letterSteps: [0, 1, 2, 3, 4, 5, 6] },
  { id: 'phrygian', short: 'Phrygian', name: 'Phrygian Mode', family: 'diatonic', intervals: [0, 1, 3, 5, 7, 8, 10], degreeFormula: ['1', '♭2', '♭3', '4', '5', '♭6', '♭7'], letterSteps: [0, 1, 2, 3, 4, 5, 6] },
  { id: 'lydian', short: 'Lydian', name: 'Lydian Mode', family: 'diatonic', intervals: [0, 2, 4, 6, 7, 9, 11], degreeFormula: ['1', '2', '3', '♯4', '5', '6', '7'], letterSteps: [0, 1, 2, 3, 4, 5, 6] },
  { id: 'mixolydian', short: 'Mixolydian', name: 'Mixolydian Mode', family: 'diatonic', intervals: [0, 2, 4, 5, 7, 9, 10], degreeFormula: ['1', '2', '3', '4', '5', '6', '♭7'], letterSteps: [0, 1, 2, 3, 4, 5, 6] },
  { id: 'aeolian', short: 'Aeolian (Min)', name: 'Aeolian (Natural Minor)', family: 'diatonic', intervals: [0, 2, 3, 5, 7, 8, 10], degreeFormula: ['1', '2', '♭3', '4', '5', '♭6', '♭7'], letterSteps: [0, 1, 2, 3, 4, 5, 6] },
  { id: 'locrian', short: 'Locrian', name: 'Locrian Mode', family: 'diatonic', intervals: [0, 1, 3, 5, 6, 8, 10], degreeFormula: ['1', '♭2', '♭3', '4', '♭5', '♭6', '♭7'], letterSteps: [0, 1, 2, 3, 4, 5, 6] },
  // Melodic Minor (7)
  { id: 'melodic_minor', short: 'Melodic Min', name: 'Melodic Minor (Jazz Minor)', family: 'melodic_minor', intervals: [0, 2, 3, 5, 7, 9, 11], degreeFormula: ['1', '2', '♭3', '4', '5', '6', '7'], letterSteps: [0, 1, 2, 3, 4, 5, 6] },
  { id: 'dorian_b2', short: 'Dorian ♭2', name: 'Dorian ♭2 (Phrygian ♮6)', family: 'melodic_minor', intervals: [0, 1, 3, 5, 7, 9, 10], degreeFormula: ['1', '♭2', '♭3', '4', '5', '6', '♭7'], letterSteps: [0, 1, 2, 3, 4, 5, 6] },
  { id: 'lydian_aug', short: 'Lydian Aug', name: 'Lydian Augmented', family: 'melodic_minor', intervals: [0, 2, 4, 6, 8, 9, 11], degreeFormula: ['1', '2', '3', '♯4', '♯5', '6', '7'], letterSteps: [0, 1, 2, 3, 4, 5, 6] },
  { id: 'lydian_dom', short: 'Lydian Dom', name: 'Lydian Dominant (Overtone)', family: 'melodic_minor', intervals: [0, 2, 4, 6, 7, 9, 10], degreeFormula: ['1', '2', '3', '♯4', '5', '6', '♭7'], letterSteps: [0, 1, 2, 3, 4, 5, 6] },
  { id: 'mixolydian_b6', short: 'Mixo ♭6', name: 'Mixolydian ♭6 (Hindu)', family: 'melodic_minor', intervals: [0, 2, 4, 5, 7, 8, 10], degreeFormula: ['1', '2', '3', '4', '5', '♭6', '♭7'], letterSteps: [0, 1, 2, 3, 4, 5, 6] },
  { id: 'locrian_nat2', short: 'Locrian ♮2', name: 'Locrian ♮2 (Half-Diminished)', family: 'melodic_minor', intervals: [0, 2, 3, 5, 6, 8, 10], degreeFormula: ['1', '2', '♭3', '4', '♭5', '♭6', '♭7'], letterSteps: [0, 1, 2, 3, 4, 5, 6] },
  { id: 'altered', short: 'Altered', name: 'Altered Scale (Super Locrian)', family: 'melodic_minor', intervals: [0, 1, 3, 4, 6, 8, 10], degreeFormula: ['1', '♭2', '♭3', '♭4', '♭5', '♭6', '♭7'], letterSteps: [0, 1, 2, 3, 4, 5, 6] },
  // Harmonic Minor (7)
  { id: 'harmonic_minor', short: 'Harmonic Min', name: 'Harmonic Minor', family: 'harmonic_minor', intervals: [0, 2, 3, 5, 7, 8, 11], degreeFormula: ['1', '2', '♭3', '4', '5', '♭6', '7'], letterSteps: [0, 1, 2, 3, 4, 5, 6] },
  { id: 'locrian_nat6', short: 'Locrian ♮6', name: 'Locrian ♮6', family: 'harmonic_minor', intervals: [0, 1, 3, 5, 6, 9, 10], degreeFormula: ['1', '♭2', '♭3', '4', '♭5', '6', '♭7'], letterSteps: [0, 1, 2, 3, 4, 5, 6] },
  { id: 'ionian_sharp5', short: 'Ionian ♯5', name: 'Ionian ♯5 (Augmented Major)', family: 'harmonic_minor', intervals: [0, 2, 4, 5, 8, 9, 11], degreeFormula: ['1', '2', '3', '4', '♯5', '6', '7'], letterSteps: [0, 1, 2, 3, 4, 5, 6] },
  { id: 'dorian_sharp4', short: 'Dorian ♯4', name: 'Dorian ♯4 (Ukrainian Dorian)', family: 'harmonic_minor', intervals: [0, 2, 3, 6, 7, 9, 10], degreeFormula: ['1', '2', '♭3', '♯4', '5', '6', '♭7'], letterSteps: [0, 1, 2, 3, 4, 5, 6] },
  { id: 'phrygian_dom', short: 'Phrygian Dom', name: 'Phrygian Dominant (Spanish)', family: 'harmonic_minor', intervals: [0, 1, 4, 5, 7, 8, 10], degreeFormula: ['1', '♭2', '3', '4', '5', '♭6', '♭7'], letterSteps: [0, 1, 2, 3, 4, 5, 6] },
  { id: 'lydian_sharp2', short: 'Lydian ♯2', name: 'Lydian ♯2', family: 'harmonic_minor', intervals: [0, 3, 4, 6, 7, 9, 11], degreeFormula: ['1', '♯2', '3', '♯4', '5', '6', '7'], letterSteps: [0, 1, 2, 3, 4, 5, 6] },
  { id: 'ultralocrian', short: 'Ultralocrian', name: 'Ultralocrian (Super Locrian ♭♭7)', family: 'harmonic_minor', intervals: [0, 1, 3, 4, 6, 8, 9], degreeFormula: ['1', '♭2', '♭3', '♭4', '♭5', '♭6', '♭♭7'], letterSteps: [0, 1, 2, 3, 4, 5, 6] },
  // Symmetrical & World (7)
  { id: 'maj_pentatonic', short: 'Maj Pent', name: 'Major Pentatonic', family: 'symmetrical_world', intervals: [0, 2, 4, 7, 9], degreeFormula: ['1', '2', '3', '5', '6'], letterSteps: [0, 1, 2, 4, 5] },
  { id: 'min_pentatonic', short: 'Min Pent', name: 'Minor Pentatonic', family: 'symmetrical_world', intervals: [0, 3, 5, 7, 10], degreeFormula: ['1', '♭3', '4', '5', '♭7'], letterSteps: [0, 2, 3, 4, 6] },
  { id: 'blues', short: 'Blues Scale', name: 'Hexatonic Blues Scale', family: 'symmetrical_world', intervals: [0, 3, 5, 6, 7, 10], degreeFormula: ['1', '♭3', '4', '♭5', '5', '♭7'], letterSteps: [0, 2, 3, 4, 4, 6] },
  { id: 'whole_tone', short: 'Whole Tone', name: 'Whole Tone (6-Note Symmetrical)', family: 'symmetrical_world', intervals: [0, 2, 4, 6, 8, 10], degreeFormula: ['1', '2', '3', '♯4', '♯5', '♭7'], letterSteps: [0, 1, 2, 3, 4, 6] },
  { id: 'hw_dim', short: 'H-W Dim', name: 'Half-Whole Diminished (Octatonic)', family: 'symmetrical_world', intervals: [0, 1, 3, 4, 6, 7, 9, 10], degreeFormula: ['1', '♭2', '♯2', '3', '♯4', '5', '6', '♭7'], letterSteps: [0, 1, 1, 2, 3, 4, 5, 6] },
  { id: 'wh_dim', short: 'W-H Dim', name: 'Whole-Half Diminished (Octatonic)', family: 'symmetrical_world', intervals: [0, 2, 3, 5, 6, 8, 9, 11], degreeFormula: ['1', '2', '♭3', '4', '♭5', '♭6', '6', '7'], letterSteps: [0, 1, 2, 3, 4, 5, 5, 6] },
  { id: 'double_harmonic', short: 'Double Harm', name: 'Double Harmonic (Byzantine)', family: 'symmetrical_world', intervals: [0, 1, 4, 5, 7, 8, 11], degreeFormula: ['1', '♭2', '3', '4', '5', '♭6', '7'], letterSteps: [0, 1, 2, 3, 4, 5, 6] }
];

const NATURAL_LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const;
const NATURAL_PITCH_CLASS: Record<string, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11
};

export function formatPitchByNotationSystem(
  noteSpell: string,
  system: NotationSystemId = 'english',
  keyCenterPc = 0
): string {
  const cleaned = noteSpell
    .trim()
    .replace(/♭/g, 'b')
    .replace(/♯/g, '#')
    .replace(/♮/g, '');
  const match = cleaned.match(/^([A-Ga-g])(bb|b|##|#)?$/);
  if (!match) return noteSpell;
  const letter = match[1].toUpperCase();
  const acc = match[2] || '';
  const prettyAcc = acc
    .replace('bb', '♭♭')
    .replace('##', '♯♯')
    .replace('b', '♭')
    .replace('#', '♯');

  if (system === 'english') {
    return `${letter}${prettyAcc}`;
  }
  if (system === 'solfege') {
    const solMap: Record<string, string> = {
      C: 'Do',
      D: 'Re',
      E: 'Mi',
      F: 'Fa',
      G: 'Sol',
      A: 'La',
      B: 'Si'
    };
    return `${solMap[letter] || letter}${prettyAcc}`;
  }
  if (system === 'german') {
    if (letter === 'B' && acc === 'b') return 'B';
    if (letter === 'B' && acc === '') return 'H';
    return `${letter}${prettyAcc}`;
  }
  // Nashville (1-7 relative to keyCenterPc)
  const basePc = NATURAL_PITCH_CLASS[letter] ?? 0;
  const accOffset = acc === 'bb' ? -2 : acc === 'b' ? -1 : acc === '#' ? 1 : acc === '##' ? 2 : 0;
  const relSemis = (((basePc + accOffset - keyCenterPc) % 12) + 12) % 12;
  const nashMap: Record<number, string> = {
    0: '1',
    1: '♭2',
    2: '2',
    3: '♭3',
    4: '3',
    5: '4',
    6: '♯4/♭5',
    7: '5',
    8: '♭6',
    9: '6',
    10: '♭7',
    11: '7'
  };
  return nashMap[relSemis] || '1';
}

export function normalizeNoteSpellingToken(raw: string): string {
  return raw
    .trim()
    .replace(/♭/g, 'b')
    .replace(/♯/g, '#')
    .replace(/♮/g, '')
    .replace(/\s+/g, '');
}

export function formatPrettyNoteSpelling(raw: string): string {
  const norm = normalizeNoteSpellingToken(raw);
  const m = norm.match(/^([A-Ga-g])(bb|b|##|#)?$/);
  if (!m) return raw;
  const letter = m[1].toUpperCase();
  const acc = m[2] || '';
  const prettyAcc = acc
    .replace('bb', '♭♭')
    .replace('##', '♯♯')
    .replace('b', '♭')
    .replace('#', '♯');
  return `${letter}${prettyAcc}`;
}

export function spellNoteFromLetterStepAndSemitones(
  startSpelling: string,
  letterStepDelta: number,
  semitoneDelta: number
): string {
  const norm = normalizeNoteSpellingToken(startSpelling);
  const m = norm.match(/^([A-Ga-g])(bb|b|##|#)?$/);
  const startLetter = m ? m[1].toUpperCase() : 'C';
  const startAcc = m ? m[2] || '' : '';
  const startAccVal =
    startAcc === 'bb' ? -2 : startAcc === 'b' ? -1 : startAcc === '#' ? 1 : startAcc === '##' ? 2 : 0;

  const startLetterIdx = Math.max(0, NATURAL_LETTERS.indexOf(startLetter as any));
  const startPc = (((NATURAL_PITCH_CLASS[startLetter] + startAccVal) % 12) + 12) % 12;

  const targetLetterIdx = (((startLetterIdx + letterStepDelta) % 7) + 7) % 7;
  const targetLetter = NATURAL_LETTERS[targetLetterIdx];
  const targetNaturalPc = NATURAL_PITCH_CLASS[targetLetter];
  const targetPc = (((startPc + semitoneDelta) % 12) + 12) % 12;

  let diff = targetPc - targetNaturalPc;
  if (diff > 6) diff -= 12;
  if (diff < -6) diff += 12;

  if (diff === -2) return `${targetLetter}bb`;
  if (diff === -1) return `${targetLetter}b`;
  if (diff === 0) return targetLetter;
  if (diff === 1) return `${targetLetter}#`;
  if (diff === 2) return `${targetLetter}##`;
  // Fallback for triple accidentals
  const fallbackNames = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  return fallbackNames[targetPc] || 'C';
}

export function spellIntervalTarget(
  startSpelling: string,
  intervalId: string,
  direction: 'asc' | 'desc' = 'asc'
): { raw: string; display: string } {
  const def = EAR_INTERVALS_24.find(i => i.id === intervalId) || EAR_INTERVALS_24[4];
  const stepSign = direction === 'desc' ? -1 : 1;
  const raw = spellNoteFromLetterStepAndSemitones(
    startSpelling,
    def.letterSteps * stepSign,
    def.semitones * stepSign
  );
  return { raw, display: formatPrettyNoteSpelling(raw) };
}

export function spellChordTones(
  rootSpelling: string,
  chordTypeId: string
): Array<{ degree: string; raw: string; display: string; semitones: number }> {
  const def = EAR_CHORD_TYPES_36.find(c => c.id === chordTypeId) || EAR_CHORD_TYPES_36[0];
  return def.intervals.map((semi, idx) => {
    const letterStep = def.letterSteps[idx] ?? idx * 2;
    const raw = spellNoteFromLetterStepAndSemitones(rootSpelling, letterStep, semi);
    return {
      degree: def.degreeSlots[idx] || `${idx + 1}`,
      raw,
      display: formatPrettyNoteSpelling(raw),
      semitones: semi
    };
  });
}

export function spellScaleDegrees(
  rootSpelling: string,
  scaleId: string
): Array<{ degree: string; raw: string; display: string; semitones: number }> {
  const def = EAR_SCALES_28.find(s => s.id === scaleId) || EAR_SCALES_28[0];
  return def.intervals.map((semi, idx) => {
    const letterStep = def.letterSteps[idx] ?? idx;
    const raw = spellNoteFromLetterStepAndSemitones(rootSpelling, letterStep, semi);
    return {
      degree: def.degreeFormula[idx] || `${idx + 1}`,
      raw,
      display: formatPrettyNoteSpelling(raw),
      semitones: semi
    };
  });
}

export interface TheoryAuditionItem {
  id: string;
  badge: string;
  title: string;
  formulaText: string;
  auditionKind: 'interval' | 'chord' | 'scale' | 'progression';
  payloadId: string;
  semitones?: number[];
}

export interface EarCurriculumDrill {
  id: string;
  chapterId: string;
  code: string; // e.g., "4.2"
  title: string;
  engine: EarDrillEngineId;
  poolIds: string[];
  directions?: Array<'asc' | 'desc' | 'harm' | 'gliss'>;
  questionCount: number;
  targetFastSec: number; // 5-star latency threshold
  targetPassSec: number; // 3-star latency threshold
}

export interface EarCurriculumChapter {
  id: string;
  mode: 'ear_classic' | 'ear_easy' | 'ear_conservatory';
  level: 1 | 2 | 3 | 4;
  chapterNumber: number;
  title: string;
  subtitleBadge: string;
  drills: EarCurriculumDrill[];
  theoryPrimerTitle: string;
  theoryAuditionItems: TheoryAuditionItem[];
}

export interface ArcadeBlitzDrill {
  id: string;
  title: string;
  badge: string;
  track: 'ear' | 'applied_steel';
  engine: EarDrillEngineId | string;
  poolIds: string[];
  questionTimeLimitSec: number;
  defaultBlitzDurationSec: number;
}

function makeIntervalAuditionItems(ids: string[]): TheoryAuditionItem[] {
  return ids.map(id => {
    const def = EAR_INTERVALS_24.find(i => i.id === id) || EAR_INTERVALS_24[2];
    return {
      id: `aud-int-${def.id}`,
      badge: def.short,
      title: def.name,
      formulaText: `${def.semitones} st · Deg ${def.degreeFormula}`,
      auditionKind: 'interval',
      payloadId: def.id,
      semitones: [0, def.semitones]
    };
  });
}

function makeChordAuditionItems(ids: string[]): TheoryAuditionItem[] {
  return ids.map(id => {
    const def = EAR_CHORD_TYPES_36.find(c => c.id === id) || EAR_CHORD_TYPES_36[0];
    return {
      id: `aud-chd-${def.id}`,
      badge: def.short,
      title: def.name,
      formulaText: def.degreeSlots.join(' – '),
      auditionKind: 'chord',
      payloadId: def.id,
      semitones: def.intervals
    };
  });
}

function makeScaleAuditionItems(ids: string[]): TheoryAuditionItem[] {
  return ids.map(id => {
    const def = EAR_SCALES_28.find(s => s.id === id) || EAR_SCALES_28[0];
    return {
      id: `aud-scl-${def.id}`,
      badge: def.short,
      title: def.name,
      formulaText: def.degreeFormula.join(' '),
      auditionKind: 'scale',
      payloadId: def.id,
      semitones: def.intervals
    };
  });
}

const CLASSIC_CHAPTER_SPECS: Array<{
  ch: number;
  level: 1 | 2 | 3 | 4;
  title: string;
  badge: string;
  engine: EarDrillEngineId;
  pool: string[];
  auditionKind: 'interval' | 'chord' | 'scale';
}> = [
  // Level 1: Diatonic & Chromatic Intervals (Chapters 1 - 7)
  { ch: 1, level: 1, title: 'Open Consonances: P4, P5 & P8', badge: 'Lv 1 · Consonance', engine: 'interval_id', pool: ['P4', 'P5', 'P8'], auditionKind: 'interval' },
  { ch: 2, level: 1, title: 'Major vs. Minor 2nds (m2, M2)', badge: 'Lv 1 · Stepwise', engine: 'interval_id', pool: ['m2', 'M2', 'P4', 'P5'], auditionKind: 'interval' },
  { ch: 3, level: 1, title: 'Relative Interval Width Comparison', badge: 'Lv 1 · Width', engine: 'interval_compare', pool: ['m2', 'M2', 'm3', 'M3', 'P4', 'P5'], auditionKind: 'interval' },
  { ch: 4, level: 1, title: 'Minor vs. Major 3rds & Pedal Bends', badge: 'Lv 1 · 3rds & Bends', engine: 'interval_id', pool: ['m3', 'M3', 'P4', 'P5'], auditionKind: 'interval' },
  { ch: 5, level: 1, title: 'Tritone & 6ths (TT, m6, M6)', badge: 'Lv 1 · 6ths & TT', engine: 'interval_id', pool: ['TT', 'P5', 'm6', 'M6'], auditionKind: 'interval' },
  { ch: 6, level: 1, title: 'Minor & Major 7ths (m7, M7, P8)', badge: 'Lv 1 · 7ths', engine: 'interval_id', pool: ['m6', 'M6', 'm7', 'M7', 'P8'], auditionKind: 'interval' },
  { ch: 7, level: 1, title: 'Full Chromatic Octave & Interval Spelling', badge: 'Lv 1 · 12-Tone', engine: 'interval_spell', pool: ['m2', 'M2', 'm3', 'M3', 'P4', 'TT', 'P5', 'm6', 'M6', 'm7', 'M7', 'P8'], auditionKind: 'interval' },

  // Level 2: Compound Intervals, Triads & Inversions (Chapters 8 - 14)
  { ch: 8, level: 2, title: 'Compound 9ths & 10ths (m9, M9, m10, M10)', badge: 'Lv 2 · Compound', engine: 'interval_id', pool: ['P8', 'm9', 'M9', 'm10', 'M10'], auditionKind: 'interval' },
  { ch: 9, level: 2, title: 'Wide Compound 11ths to 15ma', badge: 'Lv 2 · Wide Spans', engine: 'interval_id', pool: ['P11', 'A11', 'P12', 'm13', 'M13', 'M15'], auditionKind: 'interval' },
  { ch: 10, level: 2, title: 'Core Triads: Major, Minor, Dim & Aug', badge: 'Lv 2 · 4 Triads', engine: 'chord_id', pool: ['Maj', 'm', 'dim', 'aug'], auditionKind: 'chord' },
  { ch: 11, level: 2, title: 'Suspended & Open Triads (sus2, sus4)', badge: 'Lv 2 · 6 Triads', engine: 'chord_id', pool: ['Maj', 'm', 'dim', 'aug', 'sus2', 'sus4'], auditionKind: 'chord' },
  { ch: 12, level: 2, title: 'Triad Inversions (Root, 1st & 2nd Inv)', badge: 'Lv 2 · Inversions', engine: 'chord_inversion', pool: ['Maj', 'm', 'dim', 'aug'], auditionKind: 'chord' },
  { ch: 13, level: 2, title: 'Triad Harmonic Spelling & Construction', badge: 'Lv 2 · Spelling', engine: 'chord_spell', pool: ['Maj', 'm', 'dim', 'aug', 'sus2', 'sus4'], auditionKind: 'chord' },
  { ch: 14, level: 2, title: '6th & Core 7th Chords (6, m6, 7, Maj7, m7)', badge: 'Lv 2 · Core 7ths', engine: 'chord_id', pool: ['6', 'm6', '7', 'Maj7', 'm7'], auditionKind: 'chord' },

  // Level 3: 36 Chords, Spellings & 28 Scales/Modes (Chapters 15 - 21)
  { ch: 15, level: 3, title: 'Diminished & Altered 7ths (m7♭5, dim7, mMaj7)', badge: 'Lv 3 · All 7ths', engine: 'chord_id', pool: ['7', 'Maj7', 'm7', 'm7b5', 'dim7', 'mMaj7', 'Maj7#5', '7#5'], auditionKind: 'chord' },
  { ch: 16, level: 3, title: '7th Chord Inversions (Root to 3rd Inv)', badge: 'Lv 3 · 7th Inv', engine: 'chord_inversion', pool: ['7', 'Maj7', 'm7', 'm7b5'], auditionKind: 'chord' },
  { ch: 17, level: 3, title: 'Extended Studio Lush Chords (9, m9, Maj9, 13)', badge: 'Lv 3 · Extensions', engine: 'chord_id', pool: ['9', 'add9', 'm9', 'Maj9', '6/9', '11', 'm11', '13', 'Maj13'], auditionKind: 'chord' },
  { ch: 18, level: 3, title: 'Altered Dominants (7♭9, 7♯9, 7♯11, 7♭13, 7alt)', badge: 'Lv 3 · Altered', engine: 'chord_id', pool: ['7b9', '7#9', '7#11', '7b13', '7b9b13', '7alt'], auditionKind: 'chord' },
  { ch: 19, level: 3, title: '7th & Extended Chord Spelling Lab', badge: 'Lv 3 · Chord Spell', engine: 'chord_spell', pool: ['7', 'Maj7', 'm7', 'm7b5', 'dim7', '9', 'Maj9'], auditionKind: 'chord' },
  { ch: 20, level: 3, title: '7 Diatonic Modes Recognition & Scale Pocket', badge: 'Lv 3 · 7 Modes', engine: 'scale_id', pool: ['ionian', 'dorian', 'phrygian', 'lydian', 'mixolydian', 'aeolian', 'locrian'], auditionKind: 'scale' },
  { ch: 21, level: 3, title: 'Melodic Minor, Harmonic Minor & World Scales', badge: 'Lv 3 · 28 Scales', engine: 'scale_id', pool: ['melodic_minor', 'lydian_dom', 'altered', 'harmonic_minor', 'phrygian_dom', 'maj_pentatonic', 'min_pentatonic', 'blues', 'whole_tone', 'hw_dim'], auditionKind: 'scale' },

  // Level 4: Scale Spelling, Functional Harmony, Progressions & Melodic Dictation (Chapters 22 - 28)
  { ch: 22, level: 4, title: 'Modal & Exotic Scale Spelling Lab', badge: 'Lv 4 · Scale Spell', engine: 'scale_spell', pool: ['ionian', 'dorian', 'lydian', 'mixolydian', 'aeolian', 'melodic_minor', 'harmonic_minor'], auditionKind: 'scale' },
  { ch: 23, level: 4, title: 'Cadence-Primed Diatonic Scale Degrees (1–7)', badge: 'Lv 4 · Degrees', engine: 'functional_harmony', pool: ['1', '2', '3', '4', '5', '6', '7'], auditionKind: 'scale' },
  { ch: 24, level: 4, title: 'Chromatic Functional Degrees & Inflections', badge: 'Lv 4 · 12 Degrees', engine: 'functional_harmony', pool: ['1', 'b2', '2', 'b3', '3', '4', '#4', '5', 'b6', '6', 'b7', '7'], auditionKind: 'scale' },
  { ch: 25, level: 4, title: 'Diatonic 3- & 4-Note Melodic Dictation', badge: 'Lv 4 · Dictation I', engine: 'melodic_dictation', pool: ['ionian', 'maj_pentatonic', 'min_pentatonic'], auditionKind: 'scale' },
  { ch: 26, level: 4, title: 'Modal & Blues 5- to 8-Note Melodic Dictation', badge: 'Lv 4 · Dictation II', engine: 'melodic_dictation', pool: ['dorian', 'mixolydian', 'blues', 'harmonic_minor'], auditionKind: 'scale' },
  { ch: 27, level: 4, title: 'Nashville Number Progressions (I–IV–V–vi)', badge: 'Lv 4 · Progressions I', engine: 'chord_progressions', pool: ['I-IV-V-I', 'I-V-vi-IV', 'ii-V-I-vi', 'I-vi-IV-V'], auditionKind: 'chord' },
  { ch: 28, level: 4, title: 'Secondary Dominants, Borrowed iv & Turnarounds', badge: 'Lv 4 · Progressions II', engine: 'chord_progressions', pool: ['I-IV-iv-I', 'I-VI7-ii-V', 'iii-VI7-ii-V', 'I-bVII-IV-I'], auditionKind: 'chord' }
];

function getClassicDrillTiming(engine: EarDrillEngineId): { fast: number; pass: number } {
  if (
    engine === 'melodic_dictation' ||
    engine === 'chord_progressions' ||
    engine === 'chord_spell' ||
    engine === 'scale_spell'
  ) {
    return { fast: 6.5, pass: 12.0 };
  }
  if (engine === 'scale_id' || engine === 'chord_inversion' || engine === 'interval_spell') {
    return { fast: 3.8, pass: 7.5 };
  }
  return { fast: 2.6, pass: 5.2 };
}

export const CLASSIC_EAR_CHAPTERS: EarCurriculumChapter[] = CLASSIC_CHAPTER_SPECS.map(spec => {
  const chNum = spec.ch;
  const subPool1 = spec.pool.slice(0, Math.max(2, Math.ceil(spec.pool.length * 0.5)));
  const subPool2 = spec.pool.slice(Math.max(0, Math.floor(spec.pool.length * 0.35)));
  const timing = getClassicDrillTiming(spec.engine);
  const harmDirections: Array<'asc' | 'desc' | 'harm'> = ['harm'];
  const fullDirections: Array<'asc' | 'desc' | 'harm'> = ['asc', 'desc', 'harm'];
  const drills: EarCurriculumDrill[] = [
    {
      id: `classic-${chNum}-1`,
      chapterId: `classic-ch-${chNum}`,
      code: `${chNum}.1`,
      title: `${spec.title.split(':')[0]} — Ascending Foundations`,
      engine: spec.engine,
      poolIds: subPool1,
      directions: ['asc'],
      questionCount: 10,
      targetFastSec: Number((timing.fast * 1.1).toFixed(1)),
      targetPassSec: Number((timing.pass * 1.1).toFixed(1))
    },
    {
      id: `classic-${chNum}-2`,
      chapterId: `classic-ch-${chNum}`,
      code: `${chNum}.2`,
      title: `${spec.title.split(':')[0]} — Descending & Expanded`,
      engine: spec.engine,
      poolIds: subPool2.length >= 2 ? subPool2 : spec.pool,
      directions: ['desc'],
      questionCount: 10,
      targetFastSec: timing.fast,
      targetPassSec: timing.pass
    },
    {
      id: `classic-${chNum}-3`,
      chapterId: `classic-ch-${chNum}`,
      code: `${chNum}.3`,
      title: `${spec.title.split(':')[0]} — Melodic Asc & Desc Mix`,
      engine: spec.engine,
      poolIds: spec.pool,
      directions: ['asc', 'desc'],
      questionCount: 12,
      targetFastSec: timing.fast,
      targetPassSec: timing.pass
    },
    {
      id: `classic-${chNum}-4`,
      chapterId: `classic-ch-${chNum}`,
      code: `${chNum}.4`,
      title: `${spec.title.split(':')[0]} — Harmonic Voicings`,
      engine: spec.engine,
      poolIds: spec.pool,
      directions: harmDirections,
      questionCount: 12,
      targetFastSec: timing.fast,
      targetPassSec: timing.pass
    },
    {
      id: `classic-${chNum}-5`,
      chapterId: `classic-ch-${chNum}`,
      code: `${chNum}.5`,
      title: `Chapter ${chNum} Mastery Gate Challenge`,
      engine: spec.engine,
      poolIds: spec.pool,
      directions: fullDirections,
      questionCount: 15,
      targetFastSec: Number(Math.max(2.4, timing.fast * 0.95).toFixed(1)),
      targetPassSec: Number(Math.max(4.8, timing.pass * 0.95).toFixed(1))
    }
  ];

  const auditionItems =
    spec.auditionKind === 'interval'
      ? makeIntervalAuditionItems(spec.pool)
      : spec.auditionKind === 'chord'
      ? makeChordAuditionItems(
          spec.pool.filter(id => EAR_CHORD_TYPES_36.some(c => c.id === id)).length > 0
            ? spec.pool.filter(id => EAR_CHORD_TYPES_36.some(c => c.id === id))
            : ['Maj', 'm', '7', 'Maj7']
        )
      : makeScaleAuditionItems(
          spec.pool.filter(id => EAR_SCALES_28.some(s => s.id === id)).length > 0
            ? spec.pool.filter(id => EAR_SCALES_28.some(s => s.id === id))
            : ['ionian', 'dorian', 'mixolydian', 'aeolian']
        );

  return {
    id: `classic-ch-${chNum}`,
    mode: 'ear_classic',
    level: spec.level,
    chapterNumber: chNum,
    title: spec.title,
    subtitleBadge: spec.badge,
    drills,
    theoryPrimerTitle: `Ch ${chNum} Theory Primer & Fretboard Audition`,
    theoryAuditionItems: auditionItems
  };
});

const EASY_CHAPTER_SPECS: Array<{
  ch: number;
  title: string;
  badge: string;
  engine: EarDrillEngineId;
  pool: string[];
  auditionKind: 'interval' | 'chord' | 'scale';
}> = [
  { ch: 1, title: 'Pitch Direction: Higher vs. Lower', badge: 'Easy 1 · Direction', engine: 'interval_compare', pool: ['M2', 'M3', 'P5'], auditionKind: 'interval' },
  { ch: 2, title: 'Step vs. Leap (M2 vs. P5)', badge: 'Easy 2 · Step/Leap', engine: 'interval_id', pool: ['M2', 'P5', 'P8'], auditionKind: 'interval' },
  { ch: 3, title: 'Wider vs. Narrower Interval Spans', badge: 'Easy 3 · Width', engine: 'interval_compare', pool: ['m2', 'M3', 'P5', 'P8'], auditionKind: 'interval' },
  { ch: 4, title: 'Sweet 3rds: Minor 3rd vs. Major 3rd', badge: 'Easy 4 · m3 vs M3', engine: 'interval_id', pool: ['m3', 'M3'], auditionKind: 'interval' },
  { ch: 5, title: 'Pedal Steel Core: P4 vs. P5 (A/B Pedals)', badge: 'Easy 5 · P4 vs P5', engine: 'interval_id', pool: ['M3', 'P4', 'P5'], auditionKind: 'interval' },
  { ch: 6, title: 'Bright vs. Warm Triads (Major vs. Minor)', badge: 'Easy 6 · Maj vs Min', engine: 'chord_id', pool: ['Maj', 'm'], auditionKind: 'chord' },
  { ch: 7, title: 'Suspense & Resolution (Maj, m, sus4)', badge: 'Easy 7 · Sus4', engine: 'chord_id', pool: ['Maj', 'm', 'sus4'], auditionKind: 'chord' },
  { ch: 8, title: 'Beginner Note & Interval Spelling', badge: 'Easy 8 · Spelling', engine: 'interval_spell', pool: ['M2', 'M3', 'P4', 'P5', 'P8'], auditionKind: 'interval' },
  { ch: 9, title: 'Home vs. Away Degrees (1, 3, 5)', badge: 'Easy 9 · Triad Degrees', engine: 'functional_harmony', pool: ['1', '3', '5'], auditionKind: 'scale' },
  { ch: 10, title: 'Pentatonic Degrees (1, 2, 3, 5, 6)', badge: 'Easy 10 · Pentatonic', engine: 'functional_harmony', pool: ['1', '2', '3', '5', '6'], auditionKind: 'scale' },
  { ch: 11, title: '3-Note Country & Folk Melodies', badge: 'Easy 11 · 3-Note Melody', engine: 'melodic_dictation', pool: ['maj_pentatonic'], auditionKind: 'scale' },
  { ch: 12, title: 'Country I – IV – V Chord Changes', badge: 'Easy 12 · I-IV-V', engine: 'chord_progressions', pool: ['I-IV-V-I', 'I-V-IV-I'], auditionKind: 'chord' }
];

export const EASY_EAR_CHAPTERS: EarCurriculumChapter[] = EASY_CHAPTER_SPECS.map(spec => {
  const chNum = spec.ch;
  const easyTiming = getClassicDrillTiming(spec.engine);
  const drills: EarCurriculumDrill[] = [
    {
      id: `easy-${chNum}-1`,
      chapterId: `easy-ch-${chNum}`,
      code: `E${chNum}.1`,
      title: `${spec.title} — Guided Warmup`,
      engine: spec.engine,
      poolIds: spec.pool,
      directions: ['asc'],
      questionCount: 8,
      targetFastSec: Number((easyTiming.fast * 1.2).toFixed(1)),
      targetPassSec: Number((easyTiming.pass * 1.25).toFixed(1))
    },
    {
      id: `easy-${chNum}-2`,
      chapterId: `easy-ch-${chNum}`,
      code: `E${chNum}.2`,
      title: `${spec.title} — Melodic Practice`,
      engine: spec.engine,
      poolIds: spec.pool,
      directions: ['asc', 'desc'],
      questionCount: 10,
      targetFastSec: Number((easyTiming.fast * 1.1).toFixed(1)),
      targetPassSec: Number((easyTiming.pass * 1.15).toFixed(1))
    },
    {
      id: `easy-${chNum}-3`,
      chapterId: `easy-ch-${chNum}`,
      code: `E${chNum}.3`,
      title: `${spec.title} — Harmonic & Melodic`,
      engine: spec.engine,
      poolIds: spec.pool,
      directions: ['asc', 'harm'],
      questionCount: 10,
      targetFastSec: easyTiming.fast,
      targetPassSec: easyTiming.pass
    },
    {
      id: `easy-${chNum}-4`,
      chapterId: `easy-ch-${chNum}`,
      code: `E${chNum}.4`,
      title: `Chapter ${chNum} Checkpoint`,
      engine: spec.engine,
      poolIds: spec.pool,
      directions: ['asc', 'desc', 'harm'],
      questionCount: 12,
      targetFastSec: easyTiming.fast,
      targetPassSec: easyTiming.pass
    }
  ];

  const auditionItems =
    spec.auditionKind === 'interval'
      ? makeIntervalAuditionItems(spec.pool)
      : spec.auditionKind === 'chord'
      ? makeChordAuditionItems(
          spec.pool.filter(id => EAR_CHORD_TYPES_36.some(c => c.id === id)).length > 0
            ? spec.pool.filter(id => EAR_CHORD_TYPES_36.some(c => c.id === id))
            : ['Maj', 'm']
        )
      : makeScaleAuditionItems(['maj_pentatonic', 'ionian']);

  return {
    id: `easy-ch-${chNum}`,
    mode: 'ear_easy',
    level: (Math.ceil(chNum / 3) as 1 | 2 | 3 | 4) || 1,
    chapterNumber: chNum,
    title: spec.title,
    subtitleBadge: spec.badge,
    drills,
    theoryPrimerTitle: `Easy Ch ${chNum} Primer & Fretboard Audition`,
    theoryAuditionItems: auditionItems
  };
});

const CONSERVATORY_CHAPTER_SPECS: Array<{
  ch: number;
  level: 1 | 2 | 3 | 4;
  title: string;
  badge: string;
  engine: EarDrillEngineId;
  pool: string[];
  auditionKind: 'interval' | 'chord' | 'scale';
}> = [
  {
    ch: 1,
    level: 1,
    title: '"The Interminable" Modal Drone Core (1 · 5 · 3 · 7 · ♭7)',
    badge: 'Conservatory · Drone I',
    engine: 'drone_degree',
    pool: ['1', '5', '3', '7', 'b7'],
    auditionKind: 'scale'
  },
  {
    ch: 2,
    level: 2,
    title: '"The Interminable" Upper Extensions & Color Tones (11 · 9 · 13 · ♯11 · ♭6 · ♭9)',
    badge: 'Conservatory · Drone II',
    engine: 'drone_degree',
    pool: ['11', '9', '13', 'b3', '#11', 'b6', 'b9'],
    auditionKind: 'scale'
  },
  {
    ch: 3,
    level: 2,
    title: 'Lead Tone Over Major & Dominant Band Harmony (3 · 5 · 6/13 · ♭7 · 7 · 9)',
    badge: 'Conservatory · Lead Separation I',
    engine: 'melody_over_chord',
    pool: ['3', '5', '6', 'b7', '7', '9'],
    auditionKind: 'chord'
  },
  {
    ch: 4,
    level: 3,
    title: 'Lead Color Extensions & Upper Tensions Over Comping (11 · ♯11 · ♭9 · 13)',
    badge: 'Conservatory · Lead Separation II',
    engine: 'melody_over_chord',
    pool: ['b3', '3', '4', '#11', '6', 'b7', '7', 'b9', '9'],
    auditionKind: 'chord'
  },
  {
    ch: 5,
    level: 3,
    title: 'Pedal-Squeeze Gliss Moves I (Open → A+B · B+C · 5sus4 → 5)',
    badge: 'Conservatory · Pedal Squeezes I',
    engine: 'pedal_squeeze_id',
    pool: ['ab_1_4', 'bc_1_6m', 'sus_release_4_3', 'iv_minor_plagal'],
    auditionKind: 'chord'
  },
  {
    ch: 6,
    level: 4,
    title: 'Pedal & Knee-Lever Voice-Leading ID (A+F · B+E-Lower · C+A)',
    badge: 'Conservatory · Pedal Squeezes II',
    engine: 'pedal_squeeze_id',
    pool: ['ab_1_4', 'bc_1_6m', 'a_elower_2m', 'b_elower_57', 'iv_minor_plagal', 'sus_release_4_3'],
    auditionKind: 'chord'
  }
];

export const CONSERVATORY_EAR_CHAPTERS: EarCurriculumChapter[] = CONSERVATORY_CHAPTER_SPECS.map(spec => {
  const chNum = spec.ch;
  const subPool1 = spec.pool.slice(0, Math.max(2, Math.ceil(spec.pool.length * 0.6)));
  const drills: EarCurriculumDrill[] = [
    {
      id: `cons-${chNum}-1`,
      chapterId: `cons-ch-${chNum}`,
      code: `D${chNum}.1`,
      title: `${spec.title.split('(')[0].trim()} — Guided Contrast`,
      engine: spec.engine,
      poolIds: subPool1,
      directions: spec.engine === 'pedal_squeeze_id' ? ['gliss'] : ['asc', 'harm'],
      questionCount: 10,
      targetFastSec: 2.8,
      targetPassSec: 5.5
    },
    {
      id: `cons-${chNum}-2`,
      chapterId: `cons-ch-${chNum}`,
      code: `D${chNum}.2`,
      title: `${spec.title.split('(')[0].trim()} — Full Palette`,
      engine: spec.engine,
      poolIds: spec.pool,
      directions: spec.engine === 'pedal_squeeze_id' ? ['gliss', 'harm'] : ['asc', 'desc', 'harm'],
      questionCount: 12,
      targetFastSec: 2.6,
      targetPassSec: 5.2
    },
    {
      id: `cons-${chNum}-3`,
      chapterId: `cons-ch-${chNum}`,
      code: `D${chNum}.3`,
      title: `Conservatory D${chNum} Mastery Check`,
      engine: spec.engine,
      poolIds: spec.pool,
      directions: spec.engine === 'pedal_squeeze_id' ? ['gliss', 'harm'] : ['asc', 'desc', 'harm'],
      questionCount: 15,
      targetFastSec: 2.5,
      targetPassSec: 5.0
    }
  ];

  const auditionItems =
    spec.auditionKind === 'chord'
      ? makeChordAuditionItems(['Maj', 'm', '7', 'Maj7', 'm7', '6'])
      : makeScaleAuditionItems(['ionian', 'dorian', 'mixolydian', 'lydian']);

  return {
    id: `cons-ch-${chNum}`,
    mode: 'ear_conservatory',
    level: spec.level,
    chapterNumber: chNum,
    title: spec.title,
    subtitleBadge: spec.badge,
    drills,
    theoryPrimerTitle: `Conservatory Module D${chNum} Primer`,
    theoryAuditionItems: auditionItems
  };
});

export const ARCADE_BLITZ_DRILLS: ArcadeBlitzDrill[] = [
  { id: 'blitz-1', title: '3rds & 6ths Double-Stop Reflex', badge: 'Ear Blitz 1', track: 'ear', engine: 'interval_id', poolIds: ['m3', 'M3', 'm6', 'M6'], questionTimeLimitSec: 6, defaultBlitzDurationSec: 60 },
  { id: 'blitz-2', title: 'Chromatic 12-Interval Shootout', badge: 'Ear Blitz 2', track: 'ear', engine: 'interval_id', poolIds: ['m2', 'M2', 'm3', 'M3', 'P4', 'TT', 'P5', 'm6', 'M6', 'm7', 'M7', 'P8'], questionTimeLimitSec: 7, defaultBlitzDurationSec: 120 },
  { id: 'blitz-3', title: 'Pedal Bend Glissando Interval Sprint', badge: 'Ear Blitz 3', track: 'ear', engine: 'interval_id', poolIds: ['m2', 'M2', 'm3', 'M3', 'P4'], questionTimeLimitSec: 5, defaultBlitzDurationSec: 60 },
  { id: 'blitz-4', title: 'Interval Width Flash Compare', badge: 'Ear Blitz 4', track: 'ear', engine: 'interval_compare', poolIds: ['m2', 'M2', 'm3', 'M3', 'P4', 'P5', 'M6', 'P8'], questionTimeLimitSec: 5, defaultBlitzDurationSec: 60 },
  { id: 'blitz-5', title: 'Speed Interval Spelling Bee', badge: 'Ear Blitz 5', track: 'ear', engine: 'interval_spell', poolIds: ['m3', 'M3', 'P4', 'P5', 'm6', 'M6', 'm7', 'M7'], questionTimeLimitSec: 8, defaultBlitzDurationSec: 120 },
  { id: 'blitz-6', title: '6 Core Triads Instant ID', badge: 'Ear Blitz 6', track: 'ear', engine: 'chord_id', poolIds: ['Maj', 'm', 'dim', 'aug', 'sus2', 'sus4'], questionTimeLimitSec: 6, defaultBlitzDurationSec: 60 },
  { id: 'blitz-7', title: 'Studio 7th Chords Showdown', badge: 'Ear Blitz 7', track: 'ear', engine: 'chord_id', poolIds: ['7', 'Maj7', 'm7', 'm7b5', 'dim7', '6', 'm6'], questionTimeLimitSec: 7, defaultBlitzDurationSec: 120 },
  { id: 'blitz-8', title: 'Extended & Altered Lush Chords', badge: 'Ear Blitz 8', track: 'ear', engine: 'chord_id', poolIds: ['9', 'Maj9', 'm9', '13', '7b9', '7#9', '7#11', '7alt'], questionTimeLimitSec: 8, defaultBlitzDurationSec: 120 },
  { id: 'blitz-9', title: 'Triad & 7th Inversion Radar', badge: 'Ear Blitz 9', track: 'ear', engine: 'chord_inversion', poolIds: ['Maj', 'm', '7', 'Maj7'], questionTimeLimitSec: 7, defaultBlitzDurationSec: 60 },
  { id: 'blitz-10', title: 'Rapid Chord Tone Spelling', badge: 'Ear Blitz 10', track: 'ear', engine: 'chord_spell', poolIds: ['Maj', 'm', '7', 'Maj7', 'm7', 'm7b5'], questionTimeLimitSec: 10, defaultBlitzDurationSec: 120 },
  { id: 'blitz-11', title: '7 Diatonic Modes Speed Run', badge: 'Ear Blitz 11', track: 'ear', engine: 'scale_id', poolIds: ['ionian', 'dorian', 'phrygian', 'lydian', 'mixolydian', 'aeolian', 'locrian'], questionTimeLimitSec: 8, defaultBlitzDurationSec: 120 },
  { id: 'blitz-12', title: 'Jazz & Exotic Scale Detective', badge: 'Ear Blitz 12', track: 'ear', engine: 'scale_id', poolIds: ['melodic_minor', 'lydian_dom', 'altered', 'harmonic_minor', 'phrygian_dom', 'whole_tone', 'hw_dim'], questionTimeLimitSec: 9, defaultBlitzDurationSec: 120 },
  { id: 'blitz-13', title: 'Cadence-Primed Scale Degrees', badge: 'Ear Blitz 13', track: 'ear', engine: 'functional_harmony', poolIds: ['1', '2', '3', '4', '5', '6', '7'], questionTimeLimitSec: 6, defaultBlitzDurationSec: 60 },
  { id: 'blitz-14', title: 'Nashville Turnaround Blitz', badge: 'Ear Blitz 14', track: 'ear', engine: 'chord_progressions', poolIds: ['I-IV-V-I', 'I-V-vi-IV', 'ii-V-I-vi', 'I-IV-iv-I'], questionTimeLimitSec: 10, defaultBlitzDurationSec: 120 },
  // Applied Steel Blitzes (15 - 21)
  { id: 'blitz-15', title: 'Fretboard Note Radar Blitz', badge: 'Steel Blitz 15', track: 'applied_steel', engine: 'note-radar', poolIds: [], questionTimeLimitSec: 6, defaultBlitzDurationSec: 60 },
  { id: 'blitz-16', title: 'String Target Finder Blitz', badge: 'Steel Blitz 16', track: 'applied_steel', engine: 'string-target', poolIds: [], questionTimeLimitSec: 6, defaultBlitzDurationSec: 60 },
  { id: 'blitz-17', title: 'Copedent Pulls Reflex Blitz', badge: 'Steel Blitz 17', track: 'applied_steel', engine: 'copedent-mech', poolIds: [], questionTimeLimitSec: 7, defaultBlitzDurationSec: 60 },
  { id: 'blitz-18', title: 'Grip Voicing Anatomy Blitz', badge: 'Steel Blitz 18', track: 'applied_steel', engine: 'grip-anatomy', poolIds: [], questionTimeLimitSec: 7, defaultBlitzDurationSec: 60 },
  { id: 'blitz-19', title: 'Grip Chord ID (Name That Grip) Blitz', badge: 'Steel Blitz 19', track: 'applied_steel', engine: 'grip-chord-id', poolIds: [], questionTimeLimitSec: 9, defaultBlitzDurationSec: 120 },
  { id: 'blitz-20', title: 'Staff-to-Tab Sightread Blitz', badge: 'Steel Blitz 20', track: 'applied_steel', engine: 'staff-sightread', poolIds: [], questionTimeLimitSec: 8, defaultBlitzDurationSec: 120 },
  { id: 'blitz-21', title: 'Same-Fret Stationary Pivot Blitz', badge: 'Steel Blitz 21', track: 'applied_steel', engine: 'pedal-pivot', poolIds: [], questionTimeLimitSec: 9, defaultBlitzDurationSec: 120 }
];

export interface DrillStarEvaluation {
  stars: 0 | 1 | 2 | 3 | 4 | 5;
  accuracyPct: number;
  avgLatencySec: number;
  passedMasteryGate: boolean;
  deficitCoachingText: string | null;
}

export function computeStreakMultiplier(streak: number): 1 | 2 | 4 | 8 {
  if (streak >= 12) return 8;
  if (streak >= 6) return 4;
  if (streak >= 3) return 2;
  return 1;
}

export function computeEarPromptPlaybackSec(
  question: Pick<EarGeneratedQuestion, 'cadenceEvents' | 'playbackEvents' | 'engine'>,
  cadentialPrimingEnabled: boolean,
  slowPlayback = false
): number {
  const speedScale = slowPlayback ? 1.54 : 1.0;
  const hasCadence =
    cadentialPrimingEnabled &&
    Boolean(question.cadenceEvents && question.cadenceEvents.length > 0) &&
    question.engine !== 'functional_harmony';
  const leadOffset = hasCadence ? 1.65 * speedScale : 0;
  const stimEnd = (question.playbackEvents || []).reduce(
    (mx, ev) => Math.max(mx, ((ev.delaySec || 0) + (ev.durationSec || 0.5)) * speedScale),
    0.7
  );
  return Number((leadOffset + stimEnd).toFixed(2));
}

export function evaluateDrillAttemptStars(params: {
  correctCount: number;
  totalQuestions: number;
  avgLatencySec: number;
  targetFastSec?: number;
  targetPassSec?: number;
  nextDrillLabel?: string;
}): DrillStarEvaluation {
  const {
    correctCount,
    totalQuestions,
    avgLatencySec,
    targetFastSec = 2.5,
    targetPassSec = 5.0,
    nextDrillLabel = 'the next drill'
  } = params;

  const total = Math.max(1, totalQuestions);
  const accuracyPct = Math.round((correctCount / total) * 100);
  const cleanLatency = Math.max(0.2, Number(avgLatencySec.toFixed(2)));
  const targetMedSec = Number(((targetFastSec + targetPassSec) / 2).toFixed(1));

  let stars: 0 | 1 | 2 | 3 | 4 | 5 = 0;
  if (accuracyPct >= 95 && cleanLatency <= targetFastSec) {
    stars = 5;
  } else if (accuracyPct >= 85 && cleanLatency <= targetMedSec) {
    stars = 4;
  } else if (accuracyPct >= 75 && cleanLatency <= targetPassSec) {
    stars = 3;
  } else if (accuracyPct >= 60) {
    stars = 2;
  } else if (correctCount > 0) {
    stars = 1;
  }

  const passedMasteryGate = stars >= 3;
  let deficitCoachingText: string | null = null;

  if (!passedMasteryGate) {
    const minCorrectFor3Stars = Math.ceil(total * 0.75);
    const missingCorrect = Math.max(0, minCorrectFor3Stars - correctCount);
    const latencyExcess = Math.max(0, Number((cleanLatency - targetPassSec).toFixed(1)));

    const parts: string[] = [];
    if (missingCorrect > 0) {
      parts.push(`+${missingCorrect} more correct ${missingCorrect === 1 ? 'answer' : 'answers'}`);
    }
    if (latencyExcess > 0) {
      parts.push(`${latencyExcess.toFixed(1)}s faster average response (${targetPassSec.toFixed(1)}s target)`);
    }
    if (parts.length === 0) {
      parts.push(`75%+ accuracy under ${targetPassSec.toFixed(1)}s average`);
    }
    deficitCoachingText = `Need ${parts.join(' and ')} to earn ★★★ and unlock ${nextDrillLabel}.`;
  }

  return {
    stars,
    accuracyPct,
    avgLatencySec: cleanLatency,
    passedMasteryGate,
    deficitCoachingText
  };
}

export interface CustomProgramDefinition {
  id: string;
  title: string;
  author: string;
  createdAt: string;
  chapters: Array<{
    id: string;
    title: string;
    drills: EarCurriculumDrill[];
  }>;
}

export function encodeCustomProgramHash(program: CustomProgramDefinition): string {
  try {
    const json = JSON.stringify(program);
    const encoded =
      typeof window !== 'undefined' && typeof window.btoa === 'function'
        ? window.btoa(encodeURIComponent(json))
        : Buffer.from(json, 'utf-8').toString('base64');
    return `#program=${encoded}`;
  } catch (e) {
    return '';
  }
}

export function decodeCustomProgramHash(hashOrString: string): CustomProgramDefinition | null {
  try {
    const cleaned = hashOrString.trim().replace(/^#?program=/, '');
    if (!cleaned) return null;
    const json =
      typeof window !== 'undefined' && typeof window.atob === 'function'
        ? decodeURIComponent(window.atob(cleaned))
        : Buffer.from(cleaned, 'base64').toString('utf-8');
    const parsed = JSON.parse(json);
    if (!parsed || typeof parsed.title !== 'string' || !Array.isArray(parsed.chapters)) {
      return null;
    }
    return parsed as CustomProgramDefinition;
  } catch (e) {
    return null;
  }
}

export interface EarQuestionChallengeContextPill {
  label: string;
  value: string;
  tone?: 'brass' | 'emerald' | 'sky' | 'neutral';
}

export interface EarQuestionChallengeSpecs {
  actionLabel: string;
  heroToken: string;
  contextPills: EarQuestionChallengeContextPill[];
  givenFirstSlot?: boolean;
  rawPoolCount?: number;
}

export interface EarAudioStepDescriptor {
  id: string;
  label: string;
  startSec: number;
  durationSec: number;
  events: Array<{
    midi: number;
    delaySec: number;
    durationSec: number;
    startMidi?: number;
  }>;
}

export interface EarGeneratedQuestion {
  id: string;
  engine: EarDrillEngineId;
  promptBadge: string; // Concise <= 8 words badge
  subBadge?: string;
  correctAnswer: string;
  options: string[];
  slotLabels?: string[];
  expectedSlots?: string[];
  stepNnsLabels?: string[];
  rootSpelling: string;
  anchorMidi: number;
  isRetry?: boolean;
  playbackEvents: Array<{
    midi: number;
    delaySec: number;
    durationSec: number;
    startMidi?: number;
  }>;
  brokenEvents?: Array<{
    midi: number;
    delaySec: number;
    durationSec: number;
  }>;
  cadenceEvents?: Array<{
    midi: number;
    delaySec: number;
    durationSec: number;
  }>;
  audioSteps?: EarAudioStepDescriptor[];
  challengeSpecs?: EarQuestionChallengeSpecs;
  promptFretboardConfig: QuizFretboardConfig;
  revealFretboardConfig: QuizFretboardConfig;
  revealActuated?: Record<string, boolean>;
  stepFretboardConfigs?: QuizFretboardConfig[];
  explanationShort: string;
}

const FLAT_SIGNATURE_ROOTS = new Set([
  'F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb', 'Cb',
  'Dm', 'Gm', 'Cm', 'Fm', 'Bbm', 'Ebm', 'Abm'
]);

const SHARP_PC_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT_PC_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

const ROMAN_PROGRESSION_INTERVALS: Record<string, { relRoot: number; offsets: number[]; nns: string }> = {
  I: { relRoot: 0, offsets: [0, 4, 7], nns: '1' },
  ii: { relRoot: 2, offsets: [2, 5, 9], nns: '2m' },
  iii: { relRoot: 4, offsets: [4, 7, 11], nns: '3m' },
  IV: { relRoot: 5, offsets: [5, 9, 12], nns: '4' },
  iv: { relRoot: 5, offsets: [5, 8, 12], nns: '4m' },
  V: { relRoot: 7, offsets: [7, 11, 14], nns: '5' },
  vi: { relRoot: 9, offsets: [9, 12, 16], nns: '6m' },
  VI7: { relRoot: 9, offsets: [9, 13, 16, 19], nns: '67' },
  bVII: { relRoot: 10, offsets: [10, 14, 17], nns: '♭7' }
};

export function romanToNnsToken(roman: string): string {
  const clean = roman.trim();
  return ROMAN_PROGRESSION_INTERVALS[clean]?.nns || clean;
}

export function normalizeProgressionSlotToken(token: string): string {
  const cleaned = token
    .trim()
    .replace(/♭/g, 'b')
    .replace(/♯/g, '#')
    .replace(/\s+/g, '');
  const map: Record<string, string> = {
    I: 'I', '1': 'I',
    ii: 'ii', '2m': 'ii', '2-': 'ii',
    iii: 'iii', '3m': 'iii', '3-': 'iii',
    IV: 'IV', '4': 'IV',
    iv: 'iv', '4m': 'iv', '4-': 'iv',
    V: 'V', '5': 'V',
    vi: 'vi', '6m': 'vi', '6-': 'vi',
    VI7: 'VI7', '67': 'VI7',
    bVII: 'bVII', b7: 'bVII'
  };
  return map[cleaned] || cleaned;
}

/**
 * Generates smooth stationary-pocket upper-voice chord inversions coupled with a true bass root,
 * eliminating parallel root-position pitch-height planing in NNS progression drills.
 */
export function buildVoiceLedProgressionVoicings(
  anchorMidi: number,
  bars: string[]
): Array<{ barRoman: string; bassMidi: number; upperMidis: number[]; allMidis: number[] }> {
  const result: Array<{ barRoman: string; bassMidi: number; upperMidis: number[]; allMidis: number[] }> = [];
  let prevUpper: number[] | null = null;

  const generateInversionsInBand = (baseOffsets: number[]): number[][] => {
    const absLow = anchorMidi - 2;
    const absHigh = anchorMidi + 11;
    const pcs = baseOffsets.map(o => ((anchorMidi + o) % 12 + 12) % 12);
    const candidates: number[][] = [];

    for (let inv = 0; inv < pcs.length; inv++) {
      const voicing: number[] = [];
      for (let v = 0; v < pcs.length; v++) {
        const pc = pcs[(inv + v) % pcs.length];
        let midi = Math.floor(absLow / 12) * 12 + pc;
        while (midi < absLow) midi += 12;
        if (v > 0) {
          while (midi <= voicing[v - 1]) midi += 12;
        }
        voicing.push(midi);
      }
      if (voicing[voicing.length - 1] > absHigh + 4) {
        voicing.forEach((_, idx) => {
          voicing[idx] -= 12;
        });
      }
      candidates.push(voicing);
    }
    return candidates;
  };

  for (const barRoman of bars) {
    const spec = ROMAN_PROGRESSION_INTERVALS[barRoman] || ROMAN_PROGRESSION_INTERVALS.I;
    const bassMidi = Math.max(36, anchorMidi - 12 + (spec.relRoot > 7 ? spec.relRoot - 12 : spec.relRoot));
    const candidates = generateInversionsInBand(spec.offsets);

    let chosenUpper = candidates[0] || spec.offsets.map(o => anchorMidi + o);
    if (prevUpper && candidates.length > 1) {
      let bestCost = Infinity;
      for (const cand of candidates) {
        const len = Math.min(prevUpper.length, cand.length);
        let cost = 0;
        for (let i = 0; i < len; i++) {
          cost += Math.abs(cand[i] - prevUpper[i]);
        }
        // Mild bias for staying comfortably inside the anchor pocket center
        const avg = cand.reduce((s, m) => s + m, 0) / cand.length;
        cost += Math.abs(avg - (anchorMidi + 4)) * 0.25;
        if (cost < bestCost) {
          bestCost = cost;
          chosenUpper = cand;
        }
      }
    }

    prevUpper = chosenUpper;
    result.push({
      barRoman,
      bassMidi,
      upperMidis: chosenUpper,
      allMidis: [bassMidi, ...chosenUpper]
    });
  }

  return result;
}

/**
 * Resolves a Slim Neck fretboard click using the question's tonal center so flat keys (Eb, Ab, Bb, Fm)
 * spell notes as flats rather than sharp defaults.
 */
export function resolveClickedFretPitchForQuestion(params: {
  midi: number;
  question: EarGeneratedQuestion;
  activeSlotIdx?: number;
}): {
  spelledDisplay: string;
  midi: number;
  pitchClassMatchedExpected: boolean;
  octaveMatchedExpected: boolean;
} {
  const { midi, question, activeSlotIdx = 0 } = params;
  const pc = ((midi % 12) + 12) % 12;

  const expectedToken = question.expectedSlots?.[activeSlotIdx];
  let pitchClassMatchedExpected = false;
  if (expectedToken && question.engine !== 'chord_progressions') {
    const cleanedExp = normalizeNoteSpellingToken(expectedToken).replace('bb', 'b').replace('##', '#');
    try {
      const expPc = Note.pitchClassFromName(expectedToken);
      pitchClassMatchedExpected = expPc === pc;
      if (pitchClassMatchedExpected && cleanedExp) {
        // Keep key-aware enharmonic display ONLY for non-spelling drills; for strict spelling
        // use the key signature preference so we don't auto-give double-flats/double-sharps!
        const strictSpelling =
          question.engine === 'interval_spell' ||
          question.engine === 'chord_spell' ||
          question.engine === 'scale_spell';
        if (!strictSpelling) {
          const octaveMatchedExpected =
            Math.abs(midi - (question.playbackEvents?.[activeSlotIdx]?.midi ?? midi)) <= 5;
          return {
            spelledDisplay: formatPrettyNoteSpelling(expectedToken),
            midi,
            pitchClassMatchedExpected: true,
            octaveMatchedExpected
          };
        }
      }
    } catch {
      // Fall back to signature spelling below
    }
  }

  const normalizedRoot = normalizeNoteSpellingToken(question.rootSpelling || 'C');
  const rawName = spellPitchClassForKey(pc, normalizedRoot, question.correctAnswer) || 'C';
  const expectedMidi = question.playbackEvents?.[activeSlotIdx]?.midi ?? midi;

  return {
    spelledDisplay: formatPrettyNoteSpelling(rawName),
    midi,
    pitchClassMatchedExpected,
    octaveMatchedExpected: Math.abs(midi - expectedMidi) <= 5
  };
}

/**
 * Evaluates multi-slot answers per-slot so students see exact vs. enharmonic vs. wrong slots
 * plus a fractional score ratio (0..1) rather than opaque all-or-nothing pass/fail.
 */
export function evaluateMultiSlotSubmission(params: {
  engine: EarDrillEngineId;
  expectedSlots: string[];
  submittedSlots: string[];
}): {
  allExactMatch: boolean;
  partialScoreRatio: number;
  slotStatuses: Array<'exact' | 'enharmonic' | 'wrong'>;
} {
  const { engine, expectedSlots, submittedSlots } = params;
  if (!expectedSlots.length) {
    return { allExactMatch: false, partialScoreRatio: 0, slotStatuses: [] };
  }

  const strictEnharmonic =
    engine === 'interval_spell' || engine === 'chord_spell' || engine === 'scale_spell';

  let creditSum = 0;
  const slotStatuses: Array<'exact' | 'enharmonic' | 'wrong'> = expectedSlots.map((exp, idx) => {
    const sub = submittedSlots[idx] || '';
    if (engine === 'chord_progressions') {
      const ok = normalizeProgressionSlotToken(sub) === normalizeProgressionSlotToken(exp);
      if (ok) creditSum += 1;
      return ok ? 'exact' : 'wrong';
    }

    const normSub = normalizeNoteSpellingToken(sub);
    const normExp = normalizeNoteSpellingToken(exp);
    if (!normSub || normSub === '?') return 'wrong';
    if (normSub === normExp) {
      creditSum += 1;
      return 'exact';
    }

    try {
      const subPc = Note.pitchClassFromName(normSub);
      const expPc = Note.pitchClassFromName(normExp);
      if (subPc === expPc) {
        if (!strictEnharmonic) {
          creditSum += 1;
          return 'exact';
        }
        creditSum += 0.5;
        return 'enharmonic';
      }
    } catch {
      // Fallback on bb / ## edge tokens
    }
    return 'wrong';
  });

  const allExactMatch = slotStatuses.every(s => s === 'exact');
  const partialScoreRatio = Number((creditSum / expectedSlots.length).toFixed(2));
  return { allExactMatch, partialScoreRatio, slotStatuses };
}

/**
 * Synthesizes the user's wrong choice anchored at the exact same root/tonic MIDI
 * for instant "Hear Yours vs. Hear Target" acoustic comparison.
 */
export function buildComparativeAnswerEvents(
  question: EarGeneratedQuestion,
  userAnswer: string
): Array<{ midi: number; delaySec: number; durationSec: number; startMidi?: number }> | null {
  const clean = userAnswer.trim();
  if (!clean) return null;

  if (question.engine === 'interval_id') {
    const def = EAR_INTERVALS_24.find(i => i.short === clean || i.id === clean || i.name === clean);
    if (!def) return null;
    const isDesc = question.promptBadge.includes('Desc') || question.promptBadge.includes('↓');
    const isHarm = question.promptBadge.includes('Harmonic') || question.promptBadge.includes('‖');
    const isGliss = question.promptBadge.includes('Gliss') || question.promptBadge.includes('↗');
    const secondMidi = isDesc ? question.anchorMidi - def.semitones : question.anchorMidi + def.semitones;
    if (isHarm) {
      return [
        { midi: question.anchorMidi, delaySec: 0, durationSec: 1.35 },
        { midi: secondMidi, delaySec: 0, durationSec: 1.35 }
      ];
    }
    return [
      { midi: question.anchorMidi, delaySec: 0, durationSec: 0.55 },
      { midi: secondMidi, delaySec: 0.58, durationSec: 1.15, startMidi: isGliss ? question.anchorMidi : undefined }
    ];
  }

  if (question.engine === 'chord_id') {
    const def = EAR_CHORD_TYPES_36.find(c => c.short === clean || c.id === clean || c.altShort === clean);
    if (!def) return null;
    return def.intervals.map((semi, idx) => ({
      midi: question.anchorMidi + semi,
      delaySec: idx * 0.03,
      durationSec: 1.45
    }));
  }

  if (question.engine === 'chord_inversion') {
    const invOrder = ['Root Pos', '1st Inv', '2nd Inv', '3rd Inv'];
    const invIdx = invOrder.indexOf(clean);
    if (invIdx < 0) return null;
    const firstChordDef =
      EAR_CHORD_TYPES_36.find(c => question.explanationShort.includes(c.short)) || EAR_CHORD_TYPES_36[0];
    const rotated = firstChordDef.intervals
      .map((s, idx) => (idx < invIdx ? s + 12 : s))
      .sort((a, b) => a - b);
    return rotated.map((s, idx) => ({
      midi: question.anchorMidi + s,
      delaySec: idx * 0.04,
      durationSec: 1.4
    }));
  }

  if (question.engine === 'scale_id') {
    const def = EAR_SCALES_28.find(s => s.short === clean || s.id === clean || s.name === clean);
    if (!def) return null;
    const isDesc = question.promptBadge.includes('Desc');
    const seq = [...def.intervals, 12];
    const ordered = isDesc ? [...seq].reverse() : seq;
    return ordered.map((s, idx) => ({
      midi: question.anchorMidi + s,
      delaySec: idx * 0.22,
      durationSec: 0.42
    }));
  }

  if (question.engine === 'functional_harmony' || question.engine === 'drone_degree') {
    const semiLookup: Record<string, number> = {
      '1 / I': 0, '1 (Tonic)': 0,
      '♭2 / ♭II': 1, '♭9 / ♭2': 1,
      '2 / ii': 2, '9 / 2': 2,
      '♭3 / ♭III': 3, '♭3 (Blue)': 3,
      '3 / iii': 4, '3 (Maj3)': 4,
      '4 / IV': 5, '11 / 4': 5,
      '♯4 / ♭V': 6, '♯11 / ♯4': 6,
      '5 / V': 7, '5 (Fifth)': 7,
      '♭6 / ♭VI': 8, '♭6 (Min6)': 8,
      '6 / vi': 9, '13 / 6': 9,
      '♭7 / ♭VII': 10, '♭7 (Mix)': 10,
      '7 / vii°': 11, '7 (Maj7)': 11
    };
    const semi = semiLookup[clean];
    if (semi === undefined) return null;
    return [
      { midi: question.anchorMidi, delaySec: 0, durationSec: 0.6 },
      { midi: question.anchorMidi + semi, delaySec: 0.45, durationSec: 1.2 }
    ];
  }

  if (question.engine === 'melody_over_chord') {
    const leadSemiMap: Record<string, number> = {
      '1 (Root)': 12,
      '♭9 / ♭2': 13,
      '9 (2)': 14,
      '♭3': 15,
      '3 (Maj3)': 16,
      '11 (4)': 17,
      '♯11': 18,
      '5 (Fifth)': 19,
      '6 / 13': 21,
      '♭7': 22,
      '7 (Maj7)': 23
    };
    const topSemi = leadSemiMap[clean];
    if (topSemi === undefined) return null;
    const basePad = question.playbackEvents.slice(0, -1).map(ev => ({
      midi: ev.midi,
      delaySec: 0.02,
      durationSec: 1.2
    }));
    return [
      ...basePad,
      { midi: question.anchorMidi - 12 + topSemi, delaySec: 0.08, durationSec: 1.35 }
    ];
  }

  return null;
}

/**
 * Splices a missed Ear Training question 4 cards ahead for immediate reinforcement,
 * capped at a single retry per item so sessions remain finite.
 */
export function spliceEarQuestionForRetry(
  queue: EarGeneratedQuestion[],
  currentIdx: number,
  missedQuestion: EarGeneratedQuestion,
  aheadOffset = 4
): EarGeneratedQuestion[] {
  if (missedQuestion.isRetry) return queue;
  const retryClone: EarGeneratedQuestion = {
    ...missedQuestion,
    id: `${missedQuestion.id}-retry`,
    isRetry: true
  };
  const insertAt = Math.min(queue.length, Math.max(currentIdx + 1, currentIdx + aheadOffset));
  const next = [...queue];
  next.splice(insertAt, 0, retryClone);
  return next;
}

/**
 * Finds the best string/fret cells on the active PedalSteelGuitar neck for a list of MIDI notes
 * around a preferred anchor fret so every Ear Training question maps cleanly onto the Slim Neck.
 */
export function mapMidiNotesToSlimNeckBadges(
  psg: PedalSteelGuitar,
  notes: Array<{
    midi: number;
    label: string;
    variant: QuizFretboardCellBadge['variant'];
    pulse?: boolean;
  }>,
  preferredFret = 5,
  _actuated: Record<string, boolean> = {}
): {
  badges: QuizFretboardCellBadge[];
  activeStrings: number[];
  centerFret: number;
} {
  const badges: QuizFretboardCellBadge[] = [];
  const usedStrings = new Set<number>();
  const activeStrings: number[] = [];

  for (const item of notes) {
    let bestStr = -1;
    let bestFret = -1;
    let bestDist = 999;

    for (let f = 0; f <= 15; f++) {
      const fretData = psg.getNotesAt(f);
      for (let s = 0; s < fretData.length; s++) {
        if (usedStrings.has(s) && notes.length > 1) continue;
        const cell = fretData[s];
        if (!cell || !cell.note) continue;
        if (
          cell.note.num === item.midi ||
          ((cell.note.num - item.midi) % 12 === 0 && Math.abs(cell.note.num - item.midi) <= 12)
        ) {
          const exactMidiPenalty = cell.note.num === item.midi ? 0 : 8;
          const dist = Math.abs(f - preferredFret) + exactMidiPenalty;
          if (dist < bestDist) {
            bestDist = dist;
            bestStr = s;
            bestFret = f;
          }
        }
      }
    }

    if (bestStr >= 0 && bestFret >= 0) {
      usedStrings.add(bestStr);
      activeStrings.push(bestStr);
      badges.push({
        stringIdx: bestStr,
        fret: bestFret,
        label: item.label,
        variant: item.variant
      });
    }
  }

  return {
    badges,
    activeStrings,
    centerFret: preferredFret
  };
}

const SPELLING_ROOTS_POOL = ['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'F', 'Bb', 'Eb', 'Ab', 'Db'];

/**
 * Uncorrelated multiplicative hash per dimension so a single seedIndex
 * NEVER modulo-couples root, fret, target pool item, direction, or contour.
 */
function deriveUncorrelatedHash(seedIndex: number, prime: number, entropySalt = 0): number {
  let h = (Math.imul((seedIndex | 0) + 17, prime) ^ Math.imul((entropySalt | 0) + 31, 0x9e3779b1)) >>> 0;
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

function buildKeyCadenceEvents(anchorMidi: number, isMinor = false): Array<{ midi: number; delaySec: number; durationSec: number }> {
  const baseRoot = anchorMidi >= 60 ? anchorMidi - 12 : anchorMidi;
  const chords = isMinor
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
  const events: Array<{ midi: number; delaySec: number; durationSec: number }> = [];
  chords.forEach((intervals, idx) => {
    const startSec = idx * 0.34;
    const durSec = idx === chords.length - 1 ? 0.5 : 0.3;
    intervals.forEach((semi, vIdx) => {
      events.push({
        midi: baseRoot + semi,
        delaySec: startSec + vIdx * 0.012,
        durationSec: durSec
      });
    });
  });
  return events;
}

export function generateEarDrillQuestion(params: {
  engine: EarDrillEngineId;
  poolIds: string[];
  directions?: Array<'asc' | 'desc' | 'harm' | 'gliss'>;
  psg: PedalSteelGuitar;
  neckType: NeckType;
  seedIndex?: number;
  entropySalt?: number;
  easyMode?: boolean;
  fixedRoot?: string | null;
  cadentialPriming?: boolean;
  notationSystem?: NotationSystemId;
  noteCountOverride?: number;
  voicingStyle?: 'close' | 'steel_pocket';
}): EarGeneratedQuestion {
  const {
    engine,
    poolIds,
    directions = ['asc', 'desc', 'harm'],
    psg,
    seedIndex = Math.floor(Math.random() * 10000),
    entropySalt = 0,
    easyMode = false,
    fixedRoot = null,
    cadentialPriming = false,
    notationSystem = 'english',
    noteCountOverride,
    voicingStyle = 'steel_pocket'
  } = params;

  const rootHash = deriveUncorrelatedHash(seedIndex, 0x27d4eb2d, entropySalt);
  const fretHash = deriveUncorrelatedHash(seedIndex, 0x165667b1, entropySalt);
  const targetHash = deriveUncorrelatedHash(seedIndex, 0x9e3779b9, entropySalt);
  const dirHash = deriveUncorrelatedHash(seedIndex, 0x85ebca77, entropySalt);
  const auxHash = deriveUncorrelatedHash(seedIndex, 0xc2b2ae3d, entropySalt);
  const registerHash = deriveUncorrelatedHash(seedIndex, 0x2c1b3c6d, entropySalt);

  const normalizedFixedRoot =
    fixedRoot && fixedRoot !== 'random'
      ? normalizeCanonicalRoot(normalizeNoteSpellingToken(fixedRoot))
      : null;
  const rootSpelling =
    normalizedFixedRoot && SPELLING_ROOTS_POOL.some(r => normalizeNoteSpellingToken(r) === normalizedFixedRoot)
      ? normalizedFixedRoot
      : SPELLING_ROOTS_POOL[rootHash % SPELLING_ROOTS_POOL.length];

  const octaveBase = 48 + (registerHash % 10); // C3..A3 base spread so not locked to 1 register
  const rootNoteObj = new Note(`${rootSpelling}3`);
  const rawRootPc = rootNoteObj.num % 12;
  const anchorMidi = Math.max(48, Math.min(67, octaveBase - (octaveBase % 12) + rawRootPc + (octaveBase % 12 > rawRootPc ? 12 : 0)));
  const anchorFret = [0, 2, 3, 5, 7, 8, 10, 12][fretHash % 8];
  const prettyRoot = formatPrettyNoteSpelling(rootSpelling);
  const displayRoot = formatPitchByNotationSystem(rootSpelling, notationSystem, rawRootPc);
  const cadenceEvents = cadentialPriming ? buildKeyCadenceEvents(anchorMidi, false) : undefined;

  const promptAnchorMap = mapMidiNotesToSlimNeckBadges(
    psg,
    [{ midi: anchorMidi, label: prettyRoot, variant: 'quiz-grip' }],
    anchorFret
  );

  const promptFretboardConfig: QuizFretboardConfig = {
    blindMode: true,
    isAnswered: false,
    instructionBanner: `Anchor: ${prettyRoot}`,
    cellBadges: promptAnchorMap.badges
  };

  if (engine === 'interval_id') {
    const validPool = poolIds.length > 0 ? poolIds : ['m2', 'M2', 'm3', 'M3', 'P4', 'P5', 'P8'];
    const targetId = validPool[targetHash % validPool.length];
    const def = EAR_INTERVALS_24.find(i => i.id === targetId) || EAR_INTERVALS_24[4];
    const dir = directions[dirHash % Math.max(1, directions.length)] || 'asc';
    const secondMidi = dir === 'desc' ? anchorMidi - def.semitones : anchorMidi + def.semitones;
    const targetSpell = spellIntervalTarget(rootSpelling, def.id, dir === 'desc' ? 'desc' : 'asc');

    const playbackEvents =
      dir === 'harm'
        ? [
            { midi: anchorMidi, delaySec: 0, durationSec: 1.5 },
            { midi: secondMidi, delaySec: 0, durationSec: 1.5 }
          ]
        : dir === 'gliss'
        ? [
            { midi: anchorMidi, delaySec: 0, durationSec: 0.55 },
            { midi: secondMidi, delaySec: 0.58, durationSec: 1.35, startMidi: anchorMidi }
          ]
        : [
            { midi: anchorMidi, delaySec: 0, durationSec: 0.65 },
            { midi: secondMidi, delaySec: 0.68, durationSec: 1.25 }
          ];

    const brokenEvents = [
      { midi: anchorMidi, delaySec: 0, durationSec: 0.6 },
      { midi: secondMidi, delaySec: 0.65, durationSec: 1.2 }
    ];

    const audioSteps: EarAudioStepDescriptor[] =
      dir === 'harm'
        ? [
            {
              id: 'harm-dyad',
              label: `Harmonic Dyad (${displayRoot} + ?)`,
              startSec: 0,
              durationSec: 1.5,
              events: playbackEvents
            }
          ]
        : [
            {
              id: 'anchor-tone',
              label: `1 · Anchor (${displayRoot})`,
              startSec: 0,
              durationSec: 0.58,
              events: [{ midi: anchorMidi, delaySec: 0, durationSec: 0.65 }]
            },
            {
              id: 'target-tone',
              label: `2 · Target (?)`,
              startSec: 0.62,
              durationSec: 1.25,
              events: [{ midi: secondMidi, delaySec: 0, durationSec: 1.15, startMidi: dir === 'gliss' ? anchorMidi : undefined }]
            }
          ];

    const revealMap = mapMidiNotesToSlimNeckBadges(
      psg,
      [
        { midi: anchorMidi, label: `1:${prettyRoot}`, variant: 'quiz-grip' },
        { midi: secondMidi, label: `${def.short}:${targetSpell.display}`, variant: 'quiz-correct' }
      ],
      anchorFret
    );

    const dirLabel =
      dir === 'harm' ? 'Harmonic Dyad' : dir === 'gliss' ? 'Pedal Gliss' : dir === 'desc' ? 'Descending' : 'Ascending';
    const dirArrow = dir === 'harm' ? '‖' : dir === 'gliss' ? '↗' : dir === 'desc' ? '↓' : '↑';

    const revealContextLabel = `${prettyRoot} → ${targetSpell.display} (${def.short})`;
    const revealMusicalObject = createIntervalRevealMusicalObject({
      nodeAPitchClass: anchorMidi % 12,
      nodeBPitchClass: ((secondMidi % 12) + 12) % 12,
      semitones: def.semitones,
      label: revealContextLabel
    });

    return {
      id: `ear-int-${seedIndex}-${targetHash}-${Date.now()}`,
      engine,
      promptBadge: `Identify ${dirLabel} Interval ${dirArrow}`,
      subBadge: `Anchor: ${displayRoot}`,
      correctAnswer: def.short,
      options: validPool.map(id => EAR_INTERVALS_24.find(i => i.id === id)?.short || id),
      rootSpelling,
      anchorMidi,
      playbackEvents,
      brokenEvents,
      cadenceEvents,
      audioSteps,
      challengeSpecs: {
        actionLabel: 'IDENTIFY INTERVAL BY EAR',
        heroToken: `${dirLabel.toUpperCase()} ${dirArrow}`,
        contextPills: [
          { label: 'ANCHOR', value: displayRoot, tone: 'brass' },
          { label: 'POOL', value: `${validPool.length} Intervals`, tone: 'neutral' }
        ],
        rawPoolCount: validPool.length
      },
      promptFretboardConfig,
      revealFretboardConfig: {
        blindMode: true,
        isAnswered: true,
        instructionBanner: `✓ ${def.name} (${prettyRoot} → ${targetSpell.display})`,
        cellBadges: revealMap.badges,
        revealMusicalObject,
        revealContextLabel
      },
      explanationShort: `${prettyRoot} → ${targetSpell.display} (${def.name} · ${def.semitones} st)`
    };
  }

  if (engine === 'interval_compare') {
    const validPool = poolIds.length >= 2 ? poolIds : ['m2', 'M2', 'm3', 'M3', 'P4', 'P5'];
    const idxA = targetHash % validPool.length;
    // Pick desired comparison outcome independently so A_wider (~41%), B_wider (~41%), Equal (~18%)
    const outcomeRoll = auxHash % 11; // 0..10
    let defA = EAR_INTERVALS_24.find(i => i.id === validPool[idxA]) || EAR_INTERVALS_24[2];
    let defB = defA;

    if (outcomeRoll <= 1 || validPool.length < 2) {
      // Equal span! Transpose Interval B's start pitch by +2 or -2 semitones so it tests relative width, not identical pitch
      defB = defA;
    } else {
      const otherCandidates = validPool.filter(id => id !== defA.id);
      const pickedOtherId = otherCandidates[dirHash % Math.max(1, otherCandidates.length)];
      const otherDef = EAR_INTERVALS_24.find(i => i.id === pickedOtherId) || EAR_INTERVALS_24[4];
      const wantAWider = outcomeRoll <= 5;
      if (wantAWider && defA.semitones < otherDef.semitones) {
        const tmp = defA;
        defA = otherDef;
        defB = tmp;
      } else if (!wantAWider && defB.semitones >= defA.semitones) {
        defB = otherDef;
        if (defB.semitones < defA.semitones) {
          const tmp = defA;
          defA = defB;
          defB = tmp;
        }
      } else {
        defB = otherDef;
      }
    }

    const startShiftB = defA.semitones === defB.semitones ? ((fretHash % 2 === 0 ? 2 : -2)) : ((auxHash % 3) - 1) * 2;
    const midiA1 = anchorMidi;
    const midiA2 = anchorMidi + defA.semitones;
    const midiB1 = anchorMidi + startShiftB;
    const midiB2 = midiB1 + defB.semitones;

    const correctAnswer =
      easyMode
        ? defB.semitones > defA.semitones
          ? 'B is Higher / Wider'
          : defA.semitones > defB.semitones
          ? 'A is Higher / Wider'
          : 'Equal'
        : defA.semitones > defB.semitones
        ? 'A is Wider'
        : defB.semitones > defA.semitones
        ? 'B is Wider'
        : 'Equal';

    const options = easyMode
      ? ['A is Higher / Wider', 'Equal', 'B is Higher / Wider']
      : ['A is Wider', 'Equal', 'B is Wider'];

    const revealMap = mapMidiNotesToSlimNeckBadges(
      psg,
      [
        { midi: midiA1, label: 'A1', variant: 'quiz-grip' },
        { midi: midiA2, label: `A:${defA.short}`, variant: 'quiz-target' },
        { midi: midiB2, label: `B:${defB.short}`, variant: 'quiz-correct' }
      ],
      anchorFret
    );

    const revealContextLabel = `${prettyRoot} Span A (${defA.short}) vs B (${defB.short})`;
    const revealMusicalObject = createScaleRevealMusicalObject({
      rootPitchClass: anchorMidi % 12,
      intervals: [0, defA.semitones, defB.semitones],
      label: revealContextLabel
    });

    const eventsA = [
      { midi: midiA1, delaySec: 0, durationSec: 0.45 },
      { midi: midiA2, delaySec: 0.48, durationSec: 0.65 }
    ];
    const eventsB = [
      { midi: midiB1, delaySec: 0, durationSec: 0.45 },
      { midi: midiB2, delaySec: 0.48, durationSec: 0.7 }
    ];

    return {
      id: `ear-cmp-${seedIndex}-${targetHash}-${Date.now()}`,
      engine,
      promptBadge: easyMode ? 'Compare Interval A vs. Interval B' : 'Which Interval Span Is Wider?',
      subBadge: 'Listen to A, then B — tap [Play A] or [Play B] to isolate',
      correctAnswer,
      options,
      rootSpelling,
      anchorMidi,
      playbackEvents: [
        ...eventsA,
        { midi: midiB1, delaySec: 1.5, durationSec: 0.45 },
        { midi: midiB2, delaySec: 1.98, durationSec: 0.72 }
      ],
      cadenceEvents,
      audioSteps: [
        { id: 'cmp-a', label: 'Interval A', startSec: 0, durationSec: 1.1, events: eventsA },
        { id: 'cmp-b', label: 'Interval B', startSec: 1.5, durationSec: 1.2, events: eventsB }
      ],
      challengeSpecs: {
        actionLabel: 'COMPARE INTERVAL WIDTH',
        heroToken: 'A   vs   B',
        contextPills: [
          { label: 'ANCHOR A', value: displayRoot, tone: 'brass' },
          { label: 'GOAL', value: 'Wider Semitone Span', tone: 'sky' }
        ],
        rawPoolCount: 3
      },
      promptFretboardConfig,
      revealFretboardConfig: {
        blindMode: true,
        isAnswered: true,
        instructionBanner: `✓ A=${defA.short} (${defA.semitones}st) vs B=${defB.short} (${defB.semitones}st)`,
        cellBadges: revealMap.badges,
        revealMusicalObject,
        revealContextLabel
      },
      explanationShort: `Span A = ${defA.short} (${defA.semitones} st) vs. Span B = ${defB.short} (${defB.semitones} st)`
    };
  }

  if (engine === 'interval_spell') {
    const validPool = poolIds.length > 0 ? poolIds : ['m3', 'M3', 'P4', 'P5', 'm6', 'M6', 'm7', 'M7'];
    const targetId = validPool[targetHash % validPool.length];
    const def = EAR_INTERVALS_24.find(i => i.id === targetId) || EAR_INTERVALS_24[4];
    const dir = directions[dirHash % Math.max(1, directions.length)] === 'desc' ? 'desc' : 'asc';
    const targetSpell = spellIntervalTarget(rootSpelling, def.id, dir);
    const secondMidi = dir === 'desc' ? anchorMidi - def.semitones : anchorMidi + def.semitones;
    const arrow = dir === 'desc' ? '↓' : '↑';

    const revealMap = mapMidiNotesToSlimNeckBadges(
      psg,
      [
        { midi: anchorMidi, label: prettyRoot, variant: 'quiz-grip' },
        { midi: secondMidi, label: targetSpell.display, variant: 'quiz-correct' }
      ],
      anchorFret
    );

    const revealContextLabel = `${prettyRoot} ${arrow} ${def.short} = ${targetSpell.display}`;
    const revealMusicalObject = createIntervalRevealMusicalObject({
      nodeAPitchClass: anchorMidi % 12,
      nodeBPitchClass: ((secondMidi % 12) + 12) % 12,
      semitones: def.semitones,
      label: revealContextLabel
    });

    const playbackEvents = [
      { midi: anchorMidi, delaySec: 0, durationSec: 0.65 },
      { midi: secondMidi, delaySec: 0.68, durationSec: 1.2 }
    ];

    return {
      id: `ear-ispell-${seedIndex}-${targetHash}-${Date.now()}`,
      engine,
      promptBadge: `Spell Target Pitch: ${prettyRoot} ${arrow} ${def.short}`,
      subBadge: `${def.name} · Exact Enharmonic Spelling`,
      correctAnswer: targetSpell.display,
      options: [],
      slotLabels: [`${arrow} ${def.short}`],
      expectedSlots: [targetSpell.display],
      rootSpelling,
      anchorMidi,
      playbackEvents,
      cadenceEvents,
      audioSteps: [
        { id: 'spell-root', label: `Root (${prettyRoot})`, startSec: 0, durationSec: 0.65, events: [playbackEvents[0]] },
        { id: 'spell-target', label: `Target (${arrow} ${def.short})`, startSec: 0.68, durationSec: 1.2, events: [{ ...playbackEvents[1], delaySec: 0 }] }
      ],
      challengeSpecs: {
        actionLabel: 'SPELL EXACT ENHARMONIC NOTE',
        heroToken: `${prettyRoot}   ${arrow} ${def.short}   =   ?`,
        contextPills: [
          { label: 'INTERVAL', value: def.name, tone: 'brass' },
          { label: 'SEMITONES', value: `${def.semitones} st ${dir === 'desc' ? 'Down' : 'Up'}`, tone: 'sky' }
        ]
      },
      promptFretboardConfig,
      revealFretboardConfig: {
        blindMode: true,
        isAnswered: true,
        instructionBanner: `✓ ${prettyRoot} ${arrow} ${def.short} = ${targetSpell.display}`,
        cellBadges: revealMap.badges,
        revealMusicalObject,
        revealContextLabel
      },
      explanationShort: `${prettyRoot} ${arrow} ${def.short} = ${targetSpell.display}`
    };
  }

  if (engine === 'chord_id') {
    const validPool = poolIds.length > 0 ? poolIds : ['Maj', 'm', 'dim', 'aug', '7', 'Maj7', 'm7'];
    const targetId = validPool[targetHash % validPool.length];
    const def = EAR_CHORD_TYPES_36.find(c => c.id === targetId) || EAR_CHORD_TYPES_36[0];
    const dir = directions[dirHash % Math.max(1, directions.length)] || 'harm';

    let chordMidis = def.intervals.map(semi => anchorMidi + semi);
    let pocketGripUsed = false;
    let pocketActuated: Record<string, boolean> | undefined;
    if (voicingStyle === 'steel_pocket') {
      const qualLookup: Record<string, string> = {
        Maj: 'M',
        m: 'm',
        dim: 'dim',
        aug: 'aug',
        sus4: 'sus4',
        sus2: 'sus2',
        '7': 'dom7',
        Maj7: 'M7',
        m7: 'm7',
        m7b5: 'm7b5',
        dim7: 'dim7',
        '6': '6',
        m6: 'm6',
        '9': '9',
        Maj9: 'M9',
        m9: 'm9'
      };
      const chordKey = qualLookup[def.id];
      if (chordKey) {
        try {
          const chordObj = new Chord(rootSpelling, chordKey, 'any');
          const grips = findChordPositions(chordObj, psg, false);
          if (grips.length > 0) {
            const g = grips[fretHash % Math.min(4, grips.length)];
            const gripMidis = (g.notesData || [])
              .filter((nd, idx) => Boolean(g.strings[idx] && nd?.note))
              .map(nd => nd!.note!.num)
              .sort((a, b) => a - b);
            if (gripMidis.length >= 3) {
              chordMidis = gripMidis;
              pocketGripUsed = true;
              if (g.mechList && g.mechList.length > 0) {
                pocketActuated = Object.fromEntries(g.mechList.map(m => [m, true]));
              }
            }
          }
        } catch {
          // Keep clean theoretical voicing fallback
        }
      }
    }

    const playbackEvents =
      dir === 'asc'
        ? chordMidis.map((m, idx) => ({ midi: m, delaySec: idx * 0.28, durationSec: 1.1 }))
        : dir === 'desc'
        ? [...chordMidis].reverse().map((m, idx) => ({ midi: m, delaySec: idx * 0.28, durationSec: 1.1 }))
        : chordMidis.map((m, idx) => ({ midi: m, delaySec: idx * 0.03, durationSec: 1.65 }));

    const brokenEvents = chordMidis.map((m, idx) => ({
      midi: m,
      delaySec: idx * 0.26,
      durationSec: 1.15
    }));

    const blockEvents = chordMidis.map((m, idx) => ({
      midi: m,
      delaySec: idx * 0.025,
      durationSec: 1.5
    }));

    const spelled = spellChordTones(rootSpelling, def.id);
    const revealMap = mapMidiNotesToSlimNeckBadges(
      psg,
      spelled.slice(0, 4).map((t, idx) => ({
        midi: anchorMidi + t.semitones,
        label: `${t.degree}:${t.display}`,
        variant: idx === 0 ? 'quiz-grip' : 'quiz-correct'
      })),
      anchorFret
    );

    const revealContextLabel = `${prettyRoot}${def.short} Chord Tones`;
    const revealMusicalObject = createChordRevealMusicalObject({
      rootName: rootSpelling,
      intervals: def.intervals,
      label: revealContextLabel
    });

    return {
      id: `ear-chd-${seedIndex}-${targetHash}-${Date.now()}`,
      engine,
      promptBadge: `Identify Chord Quality`,
      subBadge: `Given Root: ${displayRoot} · ${
        pocketGripUsed ? 'Steel Pocket Grip' : 'Close Voicing'
      } · ${dir === 'harm' ? 'Block Strum' : 'Arpeggiated'}`,
      correctAnswer: def.short,
      options: validPool.map(id => EAR_CHORD_TYPES_36.find(c => c.id === id)?.short || id),
      rootSpelling,
      anchorMidi,
      playbackEvents,
      brokenEvents,
      cadenceEvents,
      audioSteps: [
        { id: 'chord-strum', label: 'Block Voicing', startSec: 0, durationSec: 1.5, events: blockEvents },
        { id: 'chord-arp', label: 'Arpeggiate Voices', startSec: 0, durationSec: chordMidis.length * 0.26 + 0.5, events: brokenEvents }
      ],
      challengeSpecs: {
        actionLabel: 'IDENTIFY CHORD QUALITY',
        heroToken: `${displayRoot}  [ ? ]`,
        contextPills: [
          { label: 'GIVEN ROOT', value: displayRoot, tone: 'brass' },
          { label: 'VOICES', value: `${chordMidis.length} Tones`, tone: 'neutral' },
          { label: 'POOL', value: `${validPool.length} Qualities`, tone: 'sky' }
        ],
        rawPoolCount: validPool.length
      },
      promptFretboardConfig,
      revealFretboardConfig: {
        blindMode: true,
        isAnswered: true,
        instructionBanner: `✓ ${prettyRoot}${def.short}`,
        cellBadges: revealMap.badges,
        activeGripStringIndices: revealMap.activeStrings,
        revealMusicalObject,
        revealContextLabel
      },
      revealActuated: pocketActuated,
      explanationShort: `${prettyRoot}${def.short} (${spelled.map(s => s.display).join(' – ')})`
    };
  }

  if (engine === 'chord_inversion') {
    const validPool = poolIds.length > 0 ? poolIds : ['Maj', 'm', '7', 'Maj7'];
    const targetChordId = validPool[targetHash % validPool.length];
    const def = EAR_CHORD_TYPES_36.find(c => c.id === targetChordId) || EAR_CHORD_TYPES_36[0];
    const isSeventh = def.intervals.length >= 4;
    const invOptions = isSeventh
      ? ['Root Pos', '1st Inv', '2nd Inv', '3rd Inv']
      : ['Root Pos', '1st Inv', '2nd Inv'];
    const invIdx = auxHash % invOptions.length;
    const correctAnswer = invOptions[invIdx];

    const rotatedIntervals = def.intervals.map((semi, idx) =>
      idx < invIdx ? semi + 12 : semi
    );
    rotatedIntervals.sort((a, b) => a - b);

    const chordMidis = rotatedIntervals.map(s => anchorMidi + s);
    const playbackEvents = chordMidis.map((m, idx) => ({
      midi: m,
      delaySec: idx * 0.04,
      durationSec: 1.6
    }));
    const brokenEvents = chordMidis.map((m, idx) => ({
      midi: m,
      delaySec: idx * 0.28,
      durationSec: 1.15
    }));

    const revealMap = mapMidiNotesToSlimNeckBadges(
      psg,
      chordMidis.map((m, idx) => ({
        midi: m,
        label: idx === 0 ? `[B] Bass` : `Voice ${idx + 1}`,
        variant: idx === 0 ? 'quiz-target' : 'quiz-correct'
      })),
      anchorFret
    );

    const revealContextLabel = `${prettyRoot}${def.short} (${correctAnswer})`;
    const revealMusicalObject = createChordRevealMusicalObject({
      rootName: rootSpelling,
      intervals: def.intervals,
      label: revealContextLabel
    });

    return {
      id: `ear-inv-${seedIndex}-${targetHash}-${Date.now()}`,
      engine,
      promptBadge: `Identify Chord Inversion`,
      subBadge: `Voicing: ${prettyRoot}${def.short} · Listen for Lowest Bass Voice`,
      correctAnswer,
      options: invOptions,
      rootSpelling,
      anchorMidi,
      playbackEvents,
      brokenEvents,
      cadenceEvents,
      audioSteps: [
        { id: 'inv-bass', label: 'Isolate Bass Voice', startSec: 0, durationSec: 0.9, events: [{ midi: chordMidis[0], delaySec: 0, durationSec: 1.0 }] },
        { id: 'inv-arp', label: 'Arpeggiate Low → High', startSec: 0, durationSec: chordMidis.length * 0.28 + 0.4, events: brokenEvents }
      ],
      challengeSpecs: {
        actionLabel: 'HEAR BASS VOICE & INVERSION',
        heroToken: `${prettyRoot}${def.short}  ·  [ ? INV ]`,
        contextPills: [
          { label: 'CHORD', value: `${prettyRoot}${def.short}`, tone: 'brass' },
          { label: 'VOICES', value: `${chordMidis.length}-Note Grip`, tone: 'sky' }
        ],
        rawPoolCount: invOptions.length
      },
      promptFretboardConfig,
      revealFretboardConfig: {
        blindMode: true,
        isAnswered: true,
        instructionBanner: `✓ ${prettyRoot}${def.short} (${correctAnswer})`,
        cellBadges: revealMap.badges,
        activeGripStringIndices: revealMap.activeStrings,
        revealMusicalObject,
        revealContextLabel
      },
      explanationShort: `${prettyRoot}${def.short} in ${correctAnswer}`
    };
  }

  if (engine === 'chord_spell') {
    const validPool = poolIds.length > 0 ? poolIds : ['Maj', 'm', 'dim', 'aug', '7', 'Maj7', 'm7', 'm7b5'];
    const targetId = validPool[targetHash % validPool.length];
    const def = EAR_CHORD_TYPES_36.find(c => c.id === targetId) || EAR_CHORD_TYPES_36[0];
    const spelled = spellChordTones(rootSpelling, def.id);

    const revealMap = mapMidiNotesToSlimNeckBadges(
      psg,
      spelled.slice(0, 4).map((t, idx) => ({
        midi: anchorMidi + t.semitones,
        label: `${t.degree}:${t.display}`,
        variant: idx === 0 ? 'quiz-grip' : 'quiz-correct'
      })),
      anchorFret
    );

    const revealContextLabel = `${prettyRoot}${def.short} Chord Tones`;
    const revealMusicalObject = createChordRevealMusicalObject({
      rootName: rootSpelling,
      intervals: def.intervals,
      label: revealContextLabel
    });

    const playbackEvents = spelled.map((s, idx) => ({
      midi: anchorMidi + s.semitones,
      delaySec: idx * 0.22,
      durationSec: 1.35
    }));

    return {
      id: `ear-cspell-${seedIndex}-${targetHash}-${Date.now()}`,
      engine,
      promptBadge: `Spell Chord: [ ${prettyRoot} ${def.short} ]`,
      subBadge: `Formula: ${def.degreeSlots.join(' – ')} · Root Given in Slot 1`,
      correctAnswer: spelled.map(s => s.display).join(' '),
      options: [],
      slotLabels: spelled.map((s, idx) => (idx === 0 ? `${s.degree} (Root)` : s.degree)),
      expectedSlots: spelled.map(s => s.display),
      rootSpelling,
      anchorMidi,
      playbackEvents,
      cadenceEvents,
      audioSteps: spelled.map((s, idx) => ({
        id: `cspell-${idx}`,
        label: `Deg ${s.degree}`,
        startSec: idx * 0.22,
        durationSec: 0.45,
        events: [{ midi: anchorMidi + s.semitones, delaySec: 0, durationSec: 0.9 }]
      })),
      challengeSpecs: {
        actionLabel: 'SPELL ALL CHORD TONES',
        heroToken: `${prettyRoot} ${def.short}`,
        contextPills: [
          { label: 'FORMULA', value: def.degreeSlots.join(' · '), tone: 'brass' },
          { label: 'ROOT (GIVEN)', value: spelled[0]?.display || prettyRoot, tone: 'emerald' }
        ],
        givenFirstSlot: true
      },
      promptFretboardConfig,
      revealFretboardConfig: {
        blindMode: true,
        isAnswered: true,
        instructionBanner: `✓ ${prettyRoot}${def.short} = ${spelled.map(s => s.display).join(' – ')}`,
        cellBadges: revealMap.badges,
        revealMusicalObject,
        revealContextLabel
      },
      explanationShort: `${prettyRoot}${def.short} = ${spelled.map(s => s.display).join(' – ')}`
    };
  }

  if (engine === 'scale_id') {
    const validPool = poolIds.length > 0 ? poolIds : ['ionian', 'dorian', 'phrygian', 'lydian', 'mixolydian', 'aeolian'];
    const targetId = validPool[targetHash % validPool.length];
    const def = EAR_SCALES_28.find(s => s.id === targetId) || EAR_SCALES_28[0];
    const dir = directions[dirHash % Math.max(1, directions.length)] === 'desc' ? 'desc' : 'asc';

    const scaleMidis = [...def.intervals, 12].map(semi => anchorMidi + semi);
    const orderedMidis = dir === 'desc' ? [...scaleMidis].reverse() : scaleMidis;
    const playbackEvents = orderedMidis.map((m, idx) => ({
      midi: m,
      delaySec: idx * 0.24,
      durationSec: 0.45
    }));

    const spelled = spellScaleDegrees(rootSpelling, def.id);
    const revealMap = mapMidiNotesToSlimNeckBadges(
      psg,
      spelled.map((s, idx) => ({
        midi: anchorMidi + s.semitones,
        label: `${s.degree}:${s.display}`,
        variant: idx === 0 ? 'quiz-grip' : 'quiz-correct'
      })),
      anchorFret
    );

    const revealContextLabel = `${prettyRoot} ${def.short}`;
    const revealMusicalObject = createScaleRevealMusicalObject({
      rootPitchClass: anchorMidi % 12,
      intervals: def.intervals,
      label: revealContextLabel
    });

    return {
      id: `ear-scl-${seedIndex}-${targetHash}-${Date.now()}`,
      engine,
      promptBadge: `Identify Scale / Mode (${dir === 'desc' ? 'Desc ↓' : 'Asc ↑'})`,
      subBadge: `Tonic: ${displayRoot} · ${def.intervals.length} Notes`,
      correctAnswer: def.short,
      options: validPool.map(id => EAR_SCALES_28.find(s => s.id === id)?.short || id),
      rootSpelling,
      anchorMidi,
      playbackEvents,
      cadenceEvents,
      audioSteps: orderedMidis.map((m, idx) => ({
        id: `scl-step-${idx}`,
        label: idx === 0 ? (dir === 'desc' ? '8va' : '1') : `${idx + 1}`,
        startSec: idx * 0.24,
        durationSec: 0.24,
        events: [{ midi: m, delaySec: 0, durationSec: 0.45 }]
      })),
      challengeSpecs: {
        actionLabel: 'IDENTIFY SCALE OR MODE',
        heroToken: `${displayRoot}  [ ? MODE ]`,
        contextPills: [
          { label: 'TONIC', value: displayRoot, tone: 'brass' },
          { label: 'CONTOUR', value: dir === 'desc' ? 'Descending ↓' : 'Ascending ↑', tone: 'sky' },
          { label: 'POOL', value: `${validPool.length} Scales`, tone: 'neutral' }
        ],
        rawPoolCount: validPool.length
      },
      promptFretboardConfig,
      revealFretboardConfig: {
        blindMode: true,
        isAnswered: true,
        instructionBanner: `✓ ${prettyRoot} ${def.name}`,
        cellBadges: revealMap.badges,
        revealMusicalObject,
        revealContextLabel
      },
      explanationShort: `${prettyRoot} ${def.name} (${def.degreeFormula.join(' ')})`
    };
  }

  if (engine === 'scale_spell') {
    const validPool = poolIds.length > 0 ? poolIds : ['ionian', 'dorian', 'lydian', 'mixolydian', 'aeolian'];
    const targetId = validPool[targetHash % validPool.length];
    const def = EAR_SCALES_28.find(s => s.id === targetId) || EAR_SCALES_28[0];
    const spelled = spellScaleDegrees(rootSpelling, def.id);

    const revealMap = mapMidiNotesToSlimNeckBadges(
      psg,
      spelled.map((s, idx) => ({
        midi: anchorMidi + s.semitones,
        label: `${s.degree}:${s.display}`,
        variant: idx === 0 ? 'quiz-grip' : 'quiz-correct'
      })),
      anchorFret
    );

    const revealContextLabel = `${prettyRoot} ${def.short}`;
    const revealMusicalObject = createScaleRevealMusicalObject({
      rootPitchClass: anchorMidi % 12,
      intervals: def.intervals,
      label: revealContextLabel
    });

    const playbackEvents = spelled.map((s, idx) => ({
      midi: anchorMidi + s.semitones,
      delaySec: idx * 0.22,
      durationSec: 0.45
    }));

    return {
      id: `ear-sspell-${seedIndex}-${targetHash}-${Date.now()}`,
      engine,
      promptBadge: `Spell Scale: [ ${prettyRoot} ${def.short} ]`,
      subBadge: `Degrees: ${def.degreeFormula.join(' – ')} · Tonic Given in Slot 1`,
      correctAnswer: spelled.map(s => s.display).join(' '),
      options: [],
      slotLabels: spelled.map((s, idx) => (idx === 0 ? `${s.degree} (Tonic)` : s.degree)),
      expectedSlots: spelled.map(s => s.display),
      rootSpelling,
      anchorMidi,
      playbackEvents,
      cadenceEvents,
      audioSteps: spelled.map((s, idx) => ({
        id: `sspell-${idx}`,
        label: `Deg ${s.degree}`,
        startSec: idx * 0.22,
        durationSec: 0.22,
        events: [{ midi: anchorMidi + s.semitones, delaySec: 0, durationSec: 0.55 }]
      })),
      challengeSpecs: {
        actionLabel: 'SPELL SCALE DEGREES',
        heroToken: `${prettyRoot} ${def.name}`,
        contextPills: [
          { label: 'FORMULA', value: def.degreeFormula.join(' · '), tone: 'brass' },
          { label: 'TONIC (GIVEN)', value: spelled[0]?.display || prettyRoot, tone: 'emerald' }
        ],
        givenFirstSlot: true
      },
      promptFretboardConfig,
      revealFretboardConfig: {
        blindMode: true,
        isAnswered: true,
        instructionBanner: `✓ ${prettyRoot} ${def.short}`,
        cellBadges: revealMap.badges,
        revealMusicalObject,
        revealContextLabel
      },
      explanationShort: `${prettyRoot} ${def.name}: ${spelled.map(s => s.display).join(' – ')}`
    };
  }

  if (engine === 'melodic_dictation') {
    const validScaleIds = poolIds.length > 0 ? poolIds : ['ionian'];
    const scaleId = validScaleIds[targetHash % validScaleIds.length] || 'ionian';
    const scaleDef = EAR_SCALES_28.find(s => s.id === scaleId) || EAR_SCALES_28[0];
    const spelled = spellScaleDegrees(rootSpelling, scaleDef.id);
    const hasModalOrBlues = validScaleIds.some(id =>
      ['dorian', 'mixolydian', 'blues', 'harmonic_minor', 'melodic_minor'].includes(id)
    );
    const phraseLen = noteCountOverride
      ? Math.max(3, Math.min(8, noteCountOverride))
      : easyMode
      ? 3
      : hasModalOrBlues
      ? 5 + (auxHash % 2) // 5 or 6 notes for Ch 26
      : 4;

    // Non-easy phrases can start on degree 1, 3, or 5 for true intervallic listening rather than static root anchoring
    const startDegreePool = easyMode ? [0] : [0, Math.min(2, spelled.length - 1), Math.min(4, spelled.length - 1)];
    const startIdx = seedIndex % 2 === 1 ? startDegreePool[auxHash % startDegreePool.length] : 0;
    const pat: number[] = [startIdx];
    const stepChoices = [-2, -1, 1, 2, 1, -1, 3];
    for (let s = 1; s < phraseLen; s++) {
      const h = deriveUncorrelatedHash(seedIndex + s * 13, 0x45d9f3b, entropySalt + s);
      const prev = pat[s - 1];
      const delta = stepChoices[h % stepChoices.length];
      let next = prev + delta;
      if (next < 0) next = Math.min(spelled.length - 1, Math.abs(delta));
      if (next >= spelled.length) next = Math.max(0, spelled.length - 1 - ((next - spelled.length) + 1));
      if (next === prev) next = (prev + 1) % spelled.length;
      pat.push(next);
    }
    const phraseNotes = pat.map(idx => spelled[idx % spelled.length]);

    const revealContextLabel = `Key of ${prettyRoot} (${scaleDef.short})`;
    const revealMusicalObject = createScaleRevealMusicalObject({
      rootPitchClass: anchorMidi % 12,
      intervals: scaleDef.intervals,
      label: revealContextLabel
    });

    const stepConfigs = phraseNotes.map((n, stepIdx) => {
      const m = mapMidiNotesToSlimNeckBadges(
        psg,
        [{ midi: anchorMidi + n.semitones, label: `${stepIdx + 1}:${n.display}`, variant: 'quiz-correct' }],
        anchorFret
      );
      return {
        blindMode: true,
        isAnswered: true,
        instructionBanner: `Note ${stepIdx + 1}: ${n.display}`,
        cellBadges: m.badges,
        revealMusicalObject,
        revealContextLabel
      };
    });

    const revealMap = mapMidiNotesToSlimNeckBadges(
      psg,
      phraseNotes.map((n, idx) => ({
        midi: anchorMidi + n.semitones,
        label: `${idx + 1}:${n.display}`,
        variant: idx === 0 ? 'quiz-grip' : 'quiz-correct'
      })),
      anchorFret
    );

    // Musical rhythmic timing: eighth-pickup feel on middle notes and resolving hold on final tone
    let curDelay = 0;
    const playbackEvents = phraseNotes.map((n, idx) => {
      const isLast = idx === phraseNotes.length - 1;
      const stepSpacing = isLast ? 0.65 : idx % 3 === 1 ? 0.38 : 0.48;
      const dur = isLast ? 0.78 : stepSpacing * 0.92;
      const ev = {
        midi: anchorMidi + n.semitones,
        delaySec: Number(curDelay.toFixed(2)),
        durationSec: Number(dur.toFixed(2))
      };
      curDelay += stepSpacing;
      return ev;
    });

    return {
      id: `ear-dict-${seedIndex}-${targetHash}-${Date.now()}`,
      engine,
      promptBadge: `Transcribe ${phraseLen}-Note Melody`,
      subBadge: `${displayRoot} ${scaleDef.name} · Note 1 = ${formatPitchByNotationSystem(phraseNotes[0].display, notationSystem, rawRootPc)} (Deg ${phraseNotes[0].degree})`,
      correctAnswer: phraseNotes.map(n => n.display).join(' '),
      options: spelled.map(s => s.display),
      slotLabels: phraseNotes.map((_, idx) => (idx === 0 ? 'Note 1 (Given)' : `Note ${idx + 1}`)),
      expectedSlots: phraseNotes.map(n => n.display),
      rootSpelling,
      anchorMidi,
      playbackEvents,
      cadenceEvents,
      audioSteps: phraseNotes.map((n, idx) => ({
        id: `mel-note-${idx}`,
        label: idx === 0 ? `N1 (${formatPitchByNotationSystem(n.display, notationSystem, rawRootPc)})` : `N${idx + 1}`,
        startSec: playbackEvents[idx].delaySec,
        durationSec: playbackEvents[idx].durationSec,
        events: [{ midi: anchorMidi + n.semitones, delaySec: 0, durationSec: 0.6 }]
      })),
      challengeSpecs: {
        actionLabel: 'MELODIC DICTATION',
        heroToken: `${phraseLen}-NOTE PHRASE`,
        contextPills: [
          { label: 'SCALE', value: `${displayRoot} ${scaleDef.short}`, tone: 'brass' },
          { label: 'NOTE 1 (GIVEN)', value: formatPitchByNotationSystem(phraseNotes[0].display, notationSystem, rawRootPc), tone: 'emerald' }
        ],
        givenFirstSlot: true
      },
      promptFretboardConfig,
      revealFretboardConfig: {
        blindMode: true,
        isAnswered: true,
        instructionBanner: `✓ Melody: ${phraseNotes.map(n => n.display).join(' → ')}`,
        cellBadges: revealMap.badges,
        revealMusicalObject,
        revealContextLabel
      },
      stepFretboardConfigs: stepConfigs,
      explanationShort: `Melody: ${phraseNotes.map(n => `${n.display} (${n.degree})`).join(' → ')}`
    };
  }

  if (engine === 'functional_harmony') {
    const degreeMap: Record<string, { semi: number; display: string; roman: string }> = {
      '1': { semi: 0, display: '1 / I', roman: 'I' },
      b2: { semi: 1, display: '♭2 / ♭II', roman: '♭II' },
      '2': { semi: 2, display: '2 / ii', roman: 'ii' },
      b3: { semi: 3, display: '♭3 / ♭III', roman: '♭III' },
      '3': { semi: 4, display: '3 / iii', roman: 'iii' },
      '4': { semi: 5, display: '4 / IV', roman: 'IV' },
      '#4': { semi: 6, display: '♯4 / ♭V', roman: '♯IV°' },
      '5': { semi: 7, display: '5 / V', roman: 'V' },
      b6: { semi: 8, display: '♭6 / ♭VI', roman: '♭VI' },
      '6': { semi: 9, display: '6 / vi', roman: 'vi' },
      b7: { semi: 10, display: '♭7 / ♭VII', roman: '♭VII' },
      '7': { semi: 11, display: '7 / vii°', roman: 'vii°' }
    };
    const validPool = poolIds.length > 0 ? poolIds : ['1', '2', '3', '4', '5', '6', '7'];
    const targetKey = validPool[targetHash % validPool.length];
    const targetMeta = degreeMap[targetKey] || degreeMap['1'];
    const targetMidi = anchorMidi + targetMeta.semi;

    const voiceLedCadence = buildVoiceLedProgressionVoicings(anchorMidi, ['I', 'IV', 'V', 'I']);
    const playbackEvents: Array<{ midi: number; delaySec: number; durationSec: number }> = [];
    const cadenceStepEvents: EarAudioStepDescriptor[] = [];

    voiceLedCadence.forEach((step, idx) => {
      const startSec = idx * 0.4;
      const dur = idx === 3 ? 0.48 : 0.35;
      const barEvs = step.allMidis.map(m => ({ midi: m, delaySec: 0, durationSec: dur }));
      step.allMidis.forEach(m => {
        playbackEvents.push({ midi: m, delaySec: startSec, durationSec: dur });
      });
      cadenceStepEvents.push({
        id: `fh-${idx}-${step.barRoman}`,
        label: step.barRoman,
        startSec,
        durationSec: dur + 0.04,
        events: barEvs
      });
    });
    playbackEvents.push({ midi: targetMidi, delaySec: 2.0, durationSec: 1.25 });
    cadenceStepEvents.push({
      id: 'fh-target',
      label: 'Target (?)',
      startSec: 2.0,
      durationSec: 1.25,
      events: [{ midi: targetMidi, delaySec: 0, durationSec: 1.25 }]
    });

    const revealMap = mapMidiNotesToSlimNeckBadges(
      psg,
      [
        { midi: anchorMidi, label: `1:${prettyRoot}`, variant: 'quiz-grip' },
        { midi: targetMidi, label: targetMeta.display, variant: 'quiz-correct' }
      ],
      anchorFret
    );

    const revealContextLabel = `Key of ${prettyRoot} · Degree ${targetMeta.display}`;
    const revealMusicalObject = createScaleRevealMusicalObject({
      rootPitchClass: anchorMidi % 12,
      intervals: [0, 2, 4, 5, 7, 9, 11, targetMeta.semi],
      targetPitchClass: targetMidi % 12,
      label: revealContextLabel
    });

    return {
      id: `ear-func-${seedIndex}-${targetHash}-${Date.now()}`,
      engine,
      promptBadge: `Identify Scale Degree / Function`,
      subBadge: `Key of ${displayRoot} (Voice-Led I–IV–V–I)`,
      correctAnswer: targetMeta.display,
      options: validPool.map(k => degreeMap[k]?.display || k),
      rootSpelling,
      anchorMidi,
      playbackEvents,
      brokenEvents: [{ midi: anchorMidi, delaySec: 0, durationSec: 0.5 }, { midi: targetMidi, delaySec: 0.55, durationSec: 1.1 }],
      cadenceEvents,
      audioSteps: cadenceStepEvents,
      challengeSpecs: {
        actionLabel: 'IDENTIFY DEGREE IN TONAL CENTER',
        heroToken: `KEY OF ${displayRoot}  ·  [ ? ]`,
        contextPills: [
          { label: 'CADENCE', value: 'Voice-Led I–IV–V–I', tone: 'sky' },
          { label: 'TARGET', value: 'Mystery Tone', tone: 'brass' }
        ],
        rawPoolCount: validPool.length
      },
      promptFretboardConfig,
      revealFretboardConfig: {
        blindMode: true,
        isAnswered: true,
        instructionBanner: `✓ Degree ${targetMeta.display}`,
        cellBadges: revealMap.badges,
        revealMusicalObject,
        revealContextLabel
      },
      explanationShort: `Degree ${targetMeta.display} in Key of ${prettyRoot}`
    };
  }

  // Conservatory Engine #12: Simultaneous Upper Lead Tone Over Band Harmony
  if (engine === 'melody_over_chord') {
    const leadSpecs: Record<string, { semi: number; label: string }> = {
      '3': { semi: 16, label: '3 (Maj3)' },
      b3: { semi: 15, label: '♭3' },
      '4': { semi: 17, label: '11 (4)' },
      '#11': { semi: 18, label: '♯11' },
      '5': { semi: 19, label: '5 (Fifth)' },
      '6': { semi: 21, label: '6 / 13' },
      b7: { semi: 22, label: '♭7' },
      '7': { semi: 23, label: '7 (Maj7)' },
      b9: { semi: 13, label: '♭9 / ♭2' },
      '9': { semi: 14, label: '9 (2)' }
    };
    const validPool = poolIds.length > 0 ? poolIds : ['3', '5', '6', 'b7', '7', '9'];
    const targetId = validPool[targetHash % validPool.length];
    const targetSpec = leadSpecs[targetId] || leadSpecs['6'];
    const baseRoot = anchorMidi - 12;
    const isMinorContext = targetId === 'b3';
    const padMidis = isMinorContext
      ? [baseRoot, baseRoot + 3, baseRoot + 7, baseRoot + 10]
      : [baseRoot, baseRoot + 4, baseRoot + 7, baseRoot + 12];
    const leadMidi = baseRoot + targetSpec.semi;

    const playbackEvents = [
      ...padMidis.map((m, idx) => ({ midi: m, delaySec: idx * 0.018, durationSec: 1.25 })),
      { midi: leadMidi, delaySec: 0.08, durationSec: 1.4 }
    ];
    const brokenEvents = [
      ...padMidis.map((m, idx) => ({ midi: m, delaySec: idx * 0.018, durationSec: 0.9 })),
      { midi: leadMidi, delaySec: 0.45, durationSec: 1.1 }
    ];

    const revealMap = mapMidiNotesToSlimNeckBadges(
      psg,
      [
        { midi: baseRoot + 12, label: `R:${prettyRoot}`, variant: 'quiz-grip' },
        { midi: leadMidi, label: `★ ${targetSpec.label}`, variant: 'quiz-target' }
      ],
      anchorFret
    );

    const chordQualDisplay = isMinorContext ? `${displayRoot}m7` : displayRoot;
    return {
      id: `ear-moc-${seedIndex}-${targetHash}-${Date.now()}`,
      engine,
      promptBadge: `Separate Upper Lead Over [ ${chordQualDisplay} ]`,
      subBadge: `Hear the top steel voice sounding over ${chordQualDisplay}`,
      correctAnswer: targetSpec.label,
      options: validPool.map(id => leadSpecs[id]?.label || id),
      rootSpelling,
      anchorMidi,
      playbackEvents,
      brokenEvents,
      cadenceEvents,
      audioSteps: [
        { id: 'moc-band', label: `Band (${chordQualDisplay})`, startSec: 0, durationSec: 1.0, events: padMidis.map(m => ({ midi: m, delaySec: 0, durationSec: 1.0 })) },
        { id: 'moc-lead', label: 'Lead Voice (?)', startSec: 0.08, durationSec: 1.35, events: [{ midi: leadMidi, delaySec: 0, durationSec: 1.2 }] }
      ],
      challengeSpecs: {
        actionLabel: 'SEPARATE UPPER LEAD OVER CHORD',
        heroToken: `[ ${chordQualDisplay} ] + LEAD ?`,
        contextPills: [
          { label: 'BAND PAD', value: chordQualDisplay, tone: 'brass' },
          { label: 'FOCUS', value: 'Top Melody Role', tone: 'sky' }
        ],
        rawPoolCount: validPool.length
      },
      promptFretboardConfig,
      revealFretboardConfig: {
        blindMode: true,
        isAnswered: true,
        instructionBanner: `✓ Top Voice Over ${chordQualDisplay} = ${targetSpec.label}`,
        cellBadges: revealMap.badges,
        revealContextLabel: `${chordQualDisplay} + ${targetSpec.label}`
      },
      explanationShort: `Over ${chordQualDisplay}, the prominent top voice was ${targetSpec.label}.`
    };
  }

  // Conservatory Engine #13: "The Interminable" Continuous Tonic Drone Tension Hierarchy
  if (engine === 'drone_degree') {
    const droneTensions: Record<string, { semi: number; label: string; colorDesc: string }> = {
      '1': { semi: 0, label: '1 (Tonic)', colorDesc: 'Unconditional center of tonal gravity.' },
      '5': { semi: 7, label: '5 (Fifth)', colorDesc: 'Open fifth stability framing the drone.' },
      '3': { semi: 4, label: '3 (Maj3)', colorDesc: 'Sweet warm Major 3rd defining triad brightness.' },
      '7': { semi: 11, label: '7 (Maj7)', colorDesc: 'Half-step leading-tone pull straight up to 1.' },
      b7: { semi: 10, label: '♭7 (Mix)', colorDesc: 'Bluesy Mixolydian / Dominant 7th inflection.' },
      '11': { semi: 5, label: '11 / 4', colorDesc: 'Plagal Pedal-B suspension pulling gently down to 3.' },
      '9': { semi: 2, label: '9 / 2', colorDesc: 'Pedal-A whole-step open bloom above tonic.' },
      '13': { semi: 9, label: '13 / 6', colorDesc: 'Luminous Country 6th sheen (Pedal A raise).' },
      b3: { semi: 3, label: '♭3 (Blue)', colorDesc: 'Bittersweet blues / E-lower minor third color.' },
      '#11': { semi: 6, label: '♯11 / ♯4', colorDesc: 'Lydian floating tritone over stationary tonic bass.' },
      b6: { semi: 8, label: '♭6 (Min6)', colorDesc: 'Yearning minor-plagal / iv nostalgia tension.' },
      b9: { semi: 1, label: '♭9 / ♭2', colorDesc: 'Altered half-step upper rub resolving down to 1.' }
    };

    const validPool = poolIds.length > 0 ? poolIds : ['1', '5', '3', '7', 'b7', '11', '9', '13'];
    const targetId = validPool[targetHash % validPool.length];
    const meta = droneTensions[targetId] || droneTensions['1'];
    const targetMidi = anchorMidi + meta.semi;

    const playbackEvents = [
      { midi: anchorMidi - 12, delaySec: 0, durationSec: 1.8 },
      { midi: anchorMidi - 5, delaySec: 0.02, durationSec: 1.8 },
      { midi: targetMidi, delaySec: 0.28, durationSec: 1.55 }
    ];

    const revealMap = mapMidiNotesToSlimNeckBadges(
      psg,
      [
        { midi: anchorMidi, label: `Drone:${prettyRoot}`, variant: 'quiz-grip' },
        { midi: targetMidi, label: meta.label, variant: 'quiz-correct' }
      ],
      anchorFret
    );

    return {
      id: `ear-drone-${seedIndex}-${targetHash}-${Date.now()}`,
      engine,
      promptBadge: `Interminable Drone Tension ID`,
      subBadge: `Tonic Drone: ${displayRoot} · Internalize color against drone`,
      correctAnswer: meta.label,
      options: validPool.map(id => droneTensions[id]?.label || id),
      rootSpelling,
      anchorMidi,
      playbackEvents,
      brokenEvents: [
        { midi: anchorMidi, delaySec: 0, durationSec: 0.5 },
        { midi: targetMidi, delaySec: 0.55, durationSec: 1.2 }
      ],
      audioSteps: [
        {
          id: 'drone-bed',
          label: `Drone (${displayRoot})`,
          startSec: 0,
          durationSec: 0.65,
          events: [playbackEvents[0], playbackEvents[1]]
        },
        {
          id: 'drone-target',
          label: 'Tension Tone (?)',
          startSec: 0.28,
          durationSec: 1.45,
          events: [{ midi: targetMidi, delaySec: 0, durationSec: 1.35 }]
        }
      ],
      challengeSpecs: {
        actionLabel: 'HEAR DEGREE OVER CONTINUOUS DRONE',
        heroToken: `DRONE [ ${displayRoot} ] · ?`,
        contextPills: [
          { label: 'PEDAL DRONE', value: displayRoot, tone: 'emerald' },
          { label: 'POOL', value: `${validPool.length} Colors`, tone: 'sky' }
        ],
        rawPoolCount: validPool.length
      },
      promptFretboardConfig,
      revealFretboardConfig: {
        blindMode: true,
        isAnswered: true,
        instructionBanner: `✓ ${meta.label} over ${prettyRoot} Drone`,
        cellBadges: revealMap.badges,
        revealMusicalObject: createScaleRevealMusicalObject({
          rootPitchClass: anchorMidi % 12,
          intervals: [0, 2, 4, 5, 7, 9, 11, meta.semi],
          targetPitchClass: targetMidi % 12,
          label: `${prettyRoot} Drone · ${meta.label}`
        }),
        revealContextLabel: `${meta.label}`
      },
      explanationShort: `${meta.label} over ${prettyRoot} Drone: ${meta.colorDesc}`
    };
  }

  // Conservatory Engine #14: Pedal-Squeeze & Knee-Lever Harmonic Voice-Leading Moves
  if (engine === 'pedal_squeeze_id') {
    const squeezeCatalog: Record<
      string,
      {
        label: string;
        desc: string;
        mechs: string[];
        voices: Array<{ startSemi: number; endSemi: number }>;
      }
    > = {
      ab_1_4: {
        label: 'A+B Pedals (1 → 4)',
        desc: 'Stationary grip blooms from Tonic I into Subdominant IV as 3→4 (+1) and 5→6 (+2) bend upward while Root sustains.',
        mechs: ['A', 'B'],
        voices: [
          { startSemi: 0, endSemi: 0 },
          { startSemi: 4, endSemi: 5 },
          { startSemi: 7, endSemi: 9 }
        ]
      },
      bc_1_6m: {
        label: 'B+C Pedals (1 → 6m)',
        desc: 'B raises 3→4 while C raises 4→5 (+2) and 1→2 (+2), sculpting the soulful 1 → vi minor pedal-steel cry.',
        mechs: ['B', 'C'],
        voices: [
          { startSemi: 0, endSemi: 0 },
          { startSemi: 4, endSemi: 4 },
          { startSemi: 7, endSemi: 9 }
        ]
      },
      sus_release_4_3: {
        label: 'B Pedal Release (4sus → 1)',
        desc: 'Suspended 4th on String 6/3 relaxes smoothly down a half-step into the bright Major 3rd.',
        mechs: ['B'],
        voices: [
          { startSemi: 0, endSemi: 0 },
          { startSemi: 5, endSemi: 4 },
          { startSemi: 7, endSemi: 7 }
        ]
      },
      iv_minor_plagal: {
        label: 'A + LKL Release (4 → 4m)',
        desc: 'Classical country-gospel tears: Subdominant Major IV lowers its 3rd into borrowed Minor iv while roots sustain.',
        mechs: ['LKL'],
        voices: [
          { startSemi: 5, endSemi: 5 },
          { startSemi: 9, endSemi: 8 },
          { startSemi: 12, endSemi: 12 }
        ]
      },
      a_elower_2m: {
        label: 'A + E-Lower (1 → 2m/6m)',
        desc: 'Combining Pedal A raise with Knee E-lower yields modern country Minor-7th color over the stationary tonic.',
        mechs: ['A', 'RKL'],
        voices: [
          { startSemi: 0, endSemi: -1 },
          { startSemi: 4, endSemi: 4 },
          { startSemi: 7, endSemi: 9 }
        ]
      },
      b_elower_57: {
        label: 'E-Lower + B (1 → 57)',
        desc: 'Lowering the E string to D♯/E♭ while lifting B-pedal leans smoothly into a Dominant V7 cadence.',
        mechs: ['B', 'RKL'],
        voices: [
          { startSemi: 0, endSemi: -1 },
          { startSemi: 4, endSemi: 5 },
          { startSemi: 7, endSemi: 7 }
        ]
      }
    };

    const validPool =
      poolIds.length > 0 ? poolIds : ['ab_1_4', 'bc_1_6m', 'sus_release_4_3', 'iv_minor_plagal'];
    const targetId = validPool[targetHash % validPool.length];
    const spec = squeezeCatalog[targetId] || squeezeCatalog.ab_1_4;

    const playbackEvents: Array<{ midi: number; delaySec: number; durationSec: number; startMidi?: number }> = [];
    spec.voices.forEach((v, idx) => {
      playbackEvents.push({
        midi: anchorMidi + v.startSemi,
        delaySec: idx * 0.02,
        durationSec: 0.68
      });
      playbackEvents.push({
        midi: anchorMidi + v.endSemi,
        startMidi: v.startSemi !== v.endSemi ? anchorMidi + v.startSemi : undefined,
        delaySec: 0.72 + idx * 0.015,
        durationSec: 1.25
      });
    });

    const revealMap = mapMidiNotesToSlimNeckBadges(
      psg,
      spec.voices.map((v, idx) => ({
        midi: anchorMidi + v.endSemi,
        label: v.startSemi === v.endSemi ? `Common` : `${v.endSemi > v.startSemi ? '↑' : '↓'}${idx + 1}`,
        variant: v.startSemi === v.endSemi ? 'quiz-grip' : 'quiz-correct'
      })),
      anchorFret
    );

    const revealActuated = Object.fromEntries(spec.mechs.map(m => [m, true]));

    return {
      id: `ear-squeeze-${seedIndex}-${targetHash}-${Date.now()}`,
      engine,
      promptBadge: `Identify Pedal / Lever Squeeze`,
      subBadge: `Pocket: ${displayRoot} · Listen to which voices glide vs sustain`,
      correctAnswer: spec.label,
      options: validPool.map(id => squeezeCatalog[id]?.label || id),
      rootSpelling,
      anchorMidi,
      playbackEvents,
      brokenEvents: playbackEvents.map(ev => ({ midi: ev.midi, delaySec: ev.delaySec, durationSec: ev.durationSec })),
      cadenceEvents,
      audioSteps: [
        {
          id: 'sq-start',
          label: '1 · Open Grip',
          startSec: 0,
          durationSec: 0.68,
          events: spec.voices.map(v => ({ midi: anchorMidi + v.startSemi, delaySec: 0, durationSec: 0.65 }))
        },
        {
          id: 'sq-end',
          label: '2 · Engaged Gliss',
          startSec: 0.72,
          durationSec: 1.2,
          events: spec.voices.map(v => ({
            midi: anchorMidi + v.endSemi,
            startMidi: v.startSemi !== v.endSemi ? anchorMidi + v.startSemi : undefined,
            delaySec: 0,
            durationSec: 1.15
          }))
        }
      ],
      challengeSpecs: {
        actionLabel: 'IDENTIFY PEDAL / LEVER SQUEEZE',
        heroToken: `${displayRoot}  OPEN ──▶ [ ? PULL ]`,
        contextPills: [
          { label: 'KEY POCKET', value: displayRoot, tone: 'brass' },
          { label: 'MOTION', value: 'Common + Gliss', tone: 'sky' }
        ],
        rawPoolCount: validPool.length
      },
      promptFretboardConfig,
      revealFretboardConfig: {
        blindMode: true,
        isAnswered: true,
        instructionBanner: `✓ ${spec.label}`,
        cellBadges: revealMap.badges,
        activeGripStringIndices: revealMap.activeStrings,
        revealContextLabel: spec.label
      },
      revealActuated,
      explanationShort: `${spec.label}: ${spec.desc}`
    };
  }

  // Default: chord_progressions (3.11) — Smooth Voice-Led Pocket Voicings + True Bass Roots + NNS & Roman Support
  const progPool = poolIds.length > 0 ? poolIds : ['I-IV-V-I', 'I-V-vi-IV', 'ii-V-I-vi', 'I-IV-iv-I'];
  const targetProg = progPool[targetHash % progPool.length];
  const bars = targetProg.split('-');
  const voiceLedBars = buildVoiceLedProgressionVoicings(anchorMidi, bars);

  const playbackEvents: Array<{ midi: number; delaySec: number; durationSec: number }> = [];
  const audioSteps: EarAudioStepDescriptor[] = [];
  const stepConfigs: QuizFretboardConfig[] = [];

  voiceLedBars.forEach((barData, barIdx) => {
    const barRoman = barData.barRoman;
    const nnsLbl = romanToNnsToken(barRoman);
    const barEvents: Array<{ midi: number; delaySec: number; durationSec: number }> = [];
    barData.allMidis.forEach((midi, vIdx) => {
      playbackEvents.push({
        midi,
        delaySec: barIdx * 0.72 + vIdx * 0.02,
        durationSec: 0.65
      });
      barEvents.push({
        midi,
        delaySec: vIdx * 0.02,
        durationSec: 0.65
      });
    });

    audioSteps.push({
      id: `prog-bar-${barIdx}`,
      label: barIdx === 0 ? `Bar 1 (${barRoman}/${nnsLbl})` : `Bar ${barIdx + 1}`,
      startSec: barIdx * 0.72,
      durationSec: 0.68,
      events: barEvents
    });

    const stepMap = mapMidiNotesToSlimNeckBadges(
      psg,
      barData.upperMidis.map((midi, vIdx) => ({
        midi,
        label: vIdx === 0 ? `${barRoman}/${nnsLbl}` : `v${vIdx + 1}`,
        variant: vIdx === 0 ? 'quiz-grip' : 'quiz-correct'
      })),
      anchorFret
    );
    const barContextLabel = `Key of ${prettyRoot} · Bar ${barIdx + 1}: ${barRoman} (NNS ${nnsLbl})`;
    const rootMidiBar = barData.upperMidis[0] || anchorMidi;
    const barRevealMusicalObj = createScaleRevealMusicalObject({
      rootPitchClass: rootMidiBar % 12,
      intervals: barData.upperMidis.map(m => m - rootMidiBar),
      label: barContextLabel
    });

    stepConfigs.push({
      blindMode: true,
      isAnswered: true,
      instructionBanner: `✓ Bar ${barIdx + 1}: ${barRoman} (NNS ${nnsLbl})`,
      cellBadges: stepMap.badges,
      activeGripStringIndices: stepMap.activeStrings,
      revealMusicalObject: barRevealMusicalObj,
      revealContextLabel: barContextLabel
    });
  });

  const bar1SummaryConfig = stepConfigs[0]
    ? {
        ...stepConfigs[0],
        instructionBanner: `✓ Progression: ${bars.join(' → ')} (${bars.map(romanToNnsToken).join('–')})`
      }
    : promptFretboardConfig;

  return {
    id: `ear-prog-${seedIndex}-${targetHash}-${Date.now()}`,
    engine: 'chord_progressions',
    promptBadge: `Transcribe ${bars.length}-Bar Chord Progression`,
    subBadge: `Key of ${displayRoot} · Voice-Led Pocket · Bar 1 = ${bars[0]} (${romanToNnsToken(bars[0])})`,
    correctAnswer: bars.join(' – '),
    options: ['I', 'ii', 'iii', 'IV', 'iv', 'V', 'vi', 'VI7', 'bVII'],
    slotLabels: bars.map((_, i) => (i === 0 ? 'Bar 1 (Given)' : `Bar ${i + 1}`)),
    expectedSlots: bars,
    stepNnsLabels: bars.map(romanToNnsToken),
    rootSpelling,
    anchorMidi,
    playbackEvents,
    cadenceEvents,
    audioSteps,
    challengeSpecs: {
      actionLabel: 'TRANSCRIBE HARMONIC PROGRESSION',
      heroToken: `${bars.length}-BAR PROGRESSION`,
      contextPills: [
        { label: 'KEY', value: displayRoot, tone: 'brass' },
        { label: 'BAR 1 (GIVEN)', value: `${bars[0]} / ${romanToNnsToken(bars[0])}`, tone: 'emerald' }
      ],
      givenFirstSlot: true
    },
    promptFretboardConfig,
    revealFretboardConfig: bar1SummaryConfig,
    stepFretboardConfigs: stepConfigs,
    explanationShort: `Voice-Led Progression in ${prettyRoot}: ${bars.join(' → ')} (NNS: ${bars.map(romanToNnsToken).join(' – ')})`
  };
}
