import { GripCandidate, NeckType, NoteCellData } from '../types/pedalSteel';
import {
  CANONICAL_KEY_ROOTS,
  Chord,
  CHROMATIC_SHARP,
  CHROMATIC_SMART,
  Note,
  PedalSteelGuitar,
  isSmartFlatKey,
  normalizeCanonicalRoot,
  spellMidiForKey,
  spellPitchClassForKey
} from './musicTheory';

export type TrainerGripDifficultyLevel = 1 | 2 | 3 | 4;
export type TrainerIntervalDifficultyLevel = 1 | 2 | 3 | 4;

export type TrainerChordQualityId =
  | 'Maj'
  | 'm'
  | 'dim'
  | 'aug'
  | 'sus4'
  | '6'
  | 'm6'
  | '6/9'
  | '7'
  | 'Maj7'
  | 'm7'
  | 'm7b5'
  | 'dim7'
  | '9'
  | 'Maj9'
  | 'm9'
  | '13'
  | '7sus4'
  | '9sus4'
  | '7alt';

export interface TrainerQualityWheelItem {
  id: TrainerChordQualityId;
  wheelLabel: string;
  chordTypeKey: string;
  intervals: number[]; // pitch class offsets mod 12
  requiredTones: number[]; // essential pitch class offsets mod 12
  displaySuffix: string;
}

export const CIRCLE_OF_FIFTHS_ROOTS: {
  root: string;
  displayLabel: string;
  altLabel?: string;
  pitchClass: number;
  angleDeg: number;
}[] = [
  { root: 'C', displayLabel: 'C', pitchClass: 0, angleDeg: 0 },
  { root: 'G', displayLabel: 'G', pitchClass: 7, angleDeg: 30 },
  { root: 'D', displayLabel: 'D', pitchClass: 2, angleDeg: 60 },
  { root: 'A', displayLabel: 'A', pitchClass: 9, angleDeg: 90 },
  { root: 'E', displayLabel: 'E', pitchClass: 4, angleDeg: 120 },
  { root: 'B', displayLabel: 'B', pitchClass: 11, angleDeg: 150 },
  { root: 'F#', displayLabel: 'F♯/G♭', altLabel: 'Gb', pitchClass: 6, angleDeg: 180 },
  { root: 'Db', displayLabel: 'D♭/C♯', altLabel: 'C#', pitchClass: 1, angleDeg: 210 },
  { root: 'Ab', displayLabel: 'A♭', altLabel: 'G#', pitchClass: 8, angleDeg: 240 },
  { root: 'Eb', displayLabel: 'E♭', altLabel: 'D#', pitchClass: 3, angleDeg: 270 },
  { root: 'Bb', displayLabel: 'B♭', altLabel: 'A#', pitchClass: 10, angleDeg: 300 },
  { root: 'F', displayLabel: 'F', pitchClass: 5, angleDeg: 330 }
];

export const ALL_TRAINER_QUALITY_SPECS: Record<TrainerChordQualityId, TrainerQualityWheelItem> = {
  Maj: {
    id: 'Maj',
    wheelLabel: 'Maj',
    chordTypeKey: 'M',
    intervals: [0, 4, 7],
    requiredTones: [0, 4, 7],
    displaySuffix: 'Maj'
  },
  m: {
    id: 'm',
    wheelLabel: 'm',
    chordTypeKey: 'm',
    intervals: [0, 3, 7],
    requiredTones: [0, 3, 7],
    displaySuffix: 'm'
  },
  dim: {
    id: 'dim',
    wheelLabel: 'dim',
    chordTypeKey: 'dim',
    intervals: [0, 3, 6],
    requiredTones: [0, 3, 6],
    displaySuffix: 'dim'
  },
  aug: {
    id: 'aug',
    wheelLabel: 'aug',
    chordTypeKey: 'aug',
    intervals: [0, 4, 8],
    requiredTones: [0, 4, 8],
    displaySuffix: 'aug'
  },
  sus4: {
    id: 'sus4',
    wheelLabel: 'sus4',
    chordTypeKey: 'sus4',
    intervals: [0, 5, 7],
    requiredTones: [0, 5, 7],
    displaySuffix: 'sus4'
  },
  '6': {
    id: '6',
    wheelLabel: '6',
    chordTypeKey: '6',
    intervals: [0, 4, 7, 9],
    requiredTones: [0, 4, 7, 9],
    displaySuffix: '6'
  },
  m6: {
    id: 'm6',
    wheelLabel: 'm6',
    chordTypeKey: 'm6',
    intervals: [0, 3, 7, 9],
    requiredTones: [0, 3, 7, 9],
    displaySuffix: 'm6'
  },
  '6/9': {
    id: '6/9',
    wheelLabel: '6/9',
    chordTypeKey: '6/9',
    intervals: [0, 2, 4, 7, 9],
    requiredTones: [0, 2, 4, 9],
    displaySuffix: '6/9'
  },
  '7': {
    id: '7',
    wheelLabel: '7',
    chordTypeKey: 'dom7',
    intervals: [0, 4, 7, 10],
    requiredTones: [0, 4, 10],
    displaySuffix: '7'
  },
  Maj7: {
    id: 'Maj7',
    wheelLabel: 'Maj7',
    chordTypeKey: 'M7',
    intervals: [0, 4, 7, 11],
    requiredTones: [0, 4, 11],
    displaySuffix: 'Maj7'
  },
  m7: {
    id: 'm7',
    wheelLabel: 'm7',
    chordTypeKey: 'm7',
    intervals: [0, 3, 7, 10],
    requiredTones: [0, 3, 10],
    displaySuffix: 'm7'
  },
  m7b5: {
    id: 'm7b5',
    wheelLabel: 'm7♭5',
    chordTypeKey: 'm7b5',
    intervals: [0, 3, 6, 10],
    requiredTones: [0, 3, 6, 10],
    displaySuffix: 'm7b5'
  },
  dim7: {
    id: 'dim7',
    wheelLabel: 'dim7',
    chordTypeKey: 'dim7',
    intervals: [0, 3, 6, 9],
    requiredTones: [0, 3, 6, 9],
    displaySuffix: 'dim7'
  },
  '9': {
    id: '9',
    wheelLabel: '9',
    chordTypeKey: '9',
    intervals: [0, 2, 4, 7, 10],
    requiredTones: [0, 2, 4, 10],
    displaySuffix: '9'
  },
  Maj9: {
    id: 'Maj9',
    wheelLabel: 'Maj9',
    chordTypeKey: 'M9',
    intervals: [0, 2, 4, 7, 11],
    requiredTones: [0, 2, 4, 11],
    displaySuffix: 'Maj9'
  },
  m9: {
    id: 'm9',
    wheelLabel: 'm9',
    chordTypeKey: 'm9',
    intervals: [0, 2, 3, 7, 10],
    requiredTones: [0, 2, 3, 10],
    displaySuffix: 'm9'
  },
  '13': {
    id: '13',
    wheelLabel: '13',
    chordTypeKey: '13',
    intervals: [0, 2, 4, 7, 9, 10],
    requiredTones: [0, 4, 9, 10],
    displaySuffix: '13'
  },
  '7sus4': {
    id: '7sus4',
    wheelLabel: '7sus4',
    chordTypeKey: '7sus4',
    intervals: [0, 5, 7, 10],
    requiredTones: [0, 5, 10],
    displaySuffix: '7sus4'
  },
  '9sus4': {
    id: '9sus4',
    wheelLabel: '9sus4',
    chordTypeKey: '9sus4',
    intervals: [0, 2, 5, 7, 10],
    requiredTones: [0, 2, 5, 10],
    displaySuffix: '9sus4'
  },
  '7alt': {
    id: '7alt',
    wheelLabel: '7alt',
    chordTypeKey: '7#9',
    intervals: [0, 1, 3, 4, 6, 8, 10],
    requiredTones: [0, 4, 10],
    displaySuffix: '7alt'
  }
};

export function getQualitiesForDifficulty(
  difficulty: TrainerGripDifficultyLevel,
  includeExtendedTriadsInBasic = false
): TrainerQualityWheelItem[] {
  if (difficulty === 1) {
    const ids: TrainerChordQualityId[] = includeExtendedTriadsInBasic
      ? ['Maj', 'm', 'dim', 'aug', 'sus4']
      : ['Maj', 'm'];
    return ids.map(id => ALL_TRAINER_QUALITY_SPECS[id]);
  }
  if (difficulty === 2) {
    // Working Bandstand: triads + 6th + primary 7th chords
    const ids: TrainerChordQualityId[] = ['Maj', 'm', '6', '7', 'Maj7', 'm7'];
    return ids.map(id => ALL_TRAINER_QUALITY_SPECS[id]);
  }
  if (difficulty === 3) {
    // Intermediate Jazz & Steel: adds m6, m7b5, dim7, aug, sus4 (keeps 6/9, 9sus4, 9/13/7alt in Lv 4)
    const ids: TrainerChordQualityId[] = [
      'Maj',
      'm',
      '6',
      'm6',
      '7',
      'Maj7',
      'm7',
      'm7b5',
      'dim7',
      'aug',
      'sus4'
    ];
    return ids.map(id => ALL_TRAINER_QUALITY_SPECS[id]);
  }
  // Level 4: Conservatory & Modern Jazz (full palette incl. 6/9, 9, Maj9, m9, 13, 9sus4, 7sus4, 7alt)
  const ids: TrainerChordQualityId[] = [
    'Maj',
    'm',
    '6',
    'm6',
    '6/9',
    '7',
    'Maj7',
    'm7',
    'm7b5',
    'dim7',
    '9',
    'Maj9',
    'm9',
    '13',
    '7sus4',
    '9sus4',
    '7alt'
  ];
  return ids.map(id => ALL_TRAINER_QUALITY_SPECS[id]);
}

/**
 * Ergonomic Right-Hand String-Set Templates (3-string T·I·M and 4-string T·I·M·R grabs
 * with at most 1 adjacent string skip between picked voices).
 */
export const VIABLE_GRIP_STRING_SETS_3: number[][] = [
  [2, 3, 4], // S3·4·5
  [3, 4, 5], // S4·5·6
  [4, 5, 6], // S5·6·7
  [5, 6, 7], // S6·7·8
  [1, 2, 3], // S2·3·4
  [0, 1, 2], // S1·2·3
  [6, 7, 8], // S7·8·9
  [7, 8, 9], // S8·9·10
  [2, 3, 5], // S3·4·6
  [3, 4, 6], // S4·5·7
  [4, 5, 7], // S5·6·8
  [5, 7, 8]  // S6·8·9
];

export const VIABLE_GRIP_STRING_SETS_4: number[][] = [
  [2, 3, 4, 5], // S3·4·5·6
  [3, 4, 5, 6], // S4·5·6·7
  [4, 5, 6, 7], // S5·6·7·8
  [5, 6, 7, 8], // S6·7·8·9
  [1, 2, 3, 4], // S2·3·4·5
  [2, 4, 5, 7], // S3·5·6·8
  [3, 5, 6, 8], // S4·6·7·9
  [4, 5, 7, 9], // S5·6·8·10
  [1, 3, 4, 5]  // S2·4·5·6
];

export const VIABLE_GRIP_STRING_SETS: number[][] = [
  ...VIABLE_GRIP_STRING_SETS_3,
  ...VIABLE_GRIP_STRING_SETS_4
];

export function formatTrainerChordSymbol(root: string, quality: TrainerChordQualityId): string {
  const cleanRoot = root.trim();
  const spec = ALL_TRAINER_QUALITY_SPECS[quality];
  if (!spec) return `${cleanRoot} ${quality}`;
  return `${cleanRoot} ${spec.displaySuffix}`;
}

/**
 * Forgiving chord symbol parser for `#trainerChordTextInput`.
 * Accepts symbols like `Fmaj7`, `FM7`, `FΔ7`, `fm7`, `F-7`, `Fmin7`, `F7`, `Fdom7`,
 * `Fm7b5`, `Fø7`, `Fdim7`, `F°7`, `F6/9`, `F7alt`, `F7#9`, `F7b9`, `C`, `Cm`, etc.
 */
export function parseTrainerChordSymbol(rawInput: string): {
  root: string;
  rootPc: number;
  quality: TrainerChordQualityId;
  displaySymbol: string;
} | null {
  const trimmed = (rawInput || '').trim();
  if (!trimmed) return null;

  const match = trimmed.match(/^([A-Ga-g])([#♯b♭]?)\s*(.*)$/);
  if (!match) return null;

  const letter = match[1].toUpperCase();
  const accRaw = match[2] || '';
  const acc = accRaw === '♯' ? '#' : accRaw === '♭' ? 'b' : accRaw;
  const rawRoot = `${letter}${acc}`;
  const rootPc = Note.pitchClassFromName(rawRoot);
  if (rootPc < 0 || rootPc > 11) return null;

  // Match canonical Circle-of-Fifths root spelling where possible
  const wheelRoot =
    CIRCLE_OF_FIFTHS_ROOTS.find(
      r => r.root.toLowerCase() === rawRoot.toLowerCase() || r.altLabel?.toLowerCase() === rawRoot.toLowerCase()
    )?.root || rawRoot;

  const restRaw = (match[3] || '').trim();
  const restLower = restRaw.toLowerCase().replace(/\s+/g, '');

  // Check case-sensitive 'M7' / 'M9' / 'M' before lowercasing
  const isUpperM7 = /^M7$/.test(restRaw);
  const isUpperM9 = /^M9$/.test(restRaw);
  const isLowerM = /^m$/.test(restRaw);
  const isLowerM7 = /^m7$/.test(restRaw);
  const isLowerM9 = /^m9$/.test(restRaw);
  const isLowerM6 = /^m6$/.test(restRaw);

  let quality: TrainerChordQualityId = 'Maj';

  if (restLower === '' || restLower === 'maj' || restLower === 'major' || restRaw === 'M' || restRaw === 'Δ') {
    quality = 'Maj';
  } else if (isUpperM7 || restLower === 'maj7' || restLower === 'major7' || restLower === 'δ7' || restRaw === 'Δ7') {
    quality = 'Maj7';
  } else if (isUpperM9 || restLower === 'maj9' || restLower === 'major9' || restLower === 'δ9' || restRaw === 'Δ9') {
    quality = 'Maj9';
  } else if (
    restLower === 'm7b5' ||
    restLower === 'm7♭5' ||
    restLower === 'min7b5' ||
    restLower === '-7b5' ||
    restLower === 'ø' ||
    restLower === 'ø7' ||
    restLower === 'halfdim'
  ) {
    quality = 'm7b5';
  } else if (
    restLower === 'dim7' ||
    restLower === '°7' ||
    restLower === 'o7' ||
    restLower === 'diminished7'
  ) {
    quality = 'dim7';
  } else if (restLower === 'dim' || restLower === '°' || restLower === 'o') {
    quality = 'dim';
  } else if (restLower === 'aug' || restLower === '+' || restLower === '+5' || restLower === 'aug5') {
    quality = 'aug';
  } else if (
    restLower === '9sus4' ||
    restLower === '9sus' ||
    restLower === '11' ||
    restLower === 'g11'
  ) {
    quality = '9sus4';
  } else if (restLower === '7sus4' || restLower === '7sus') {
    quality = '7sus4';
  } else if (restLower === 'sus4' || restLower === 'sus') {
    quality = 'sus4';
  } else if (restLower === '6/9' || restLower === '69' || restLower === 'maj6/9') {
    quality = '6/9';
  } else if (isLowerM6 || restLower === 'min6' || restLower === '-6' || restLower === 'minor6') {
    quality = 'm6';
  } else if (restLower === '6' || restLower === 'maj6' || restLower === 'M6') {
    quality = '6';
  } else if (isLowerM9 || restLower === 'min9' || restLower === '-9' || restLower === 'minor9') {
    quality = 'm9';
  } else if (isLowerM7 || restLower === 'min7' || restLower === '-7' || restLower === 'minor7') {
    quality = 'm7';
  } else if (isLowerM || restLower === 'min' || restLower === '-' || restLower === 'minor') {
    quality = 'm';
  } else if (
    restLower === '7alt' ||
    restLower === 'alt' ||
    restLower === '7#9' ||
    restLower === '7♯9' ||
    restLower === '7b9' ||
    restLower === '7♭9' ||
    restLower === '7#5' ||
    restLower === '7b5'
  ) {
    quality = '7alt';
  } else if (restLower === '13' || restLower === 'dom13') {
    quality = '13';
  } else if (restLower === '9' || restLower === 'dom9') {
    quality = '9';
  } else if (restLower === '7' || restLower === 'dom7' || restLower === 'dom') {
    quality = '7';
  } else {
    return null;
  }

  return {
    root: wheelRoot,
    rootPc,
    quality,
    displaySymbol: formatTrainerChordSymbol(wheelRoot, quality)
  };
}

export interface GripChordIdentity {
  root: string;
  rootPc: number;
  quality: TrainerChordQualityId;
  displaySymbol: string;
}

/**
 * Computes all valid harmonic identities for a given pitch-class set (and optional external bass root).
 * Handles dual-identity chords like `C6 === Am7`, `Cm6 === Am7b5`, `dim7` (all 4 roots), and `aug` (all 3 roots)
 * when no external bass player root is locked.
 */
const EXACT_TRIAD_PATTERNS: Array<{ intervals: [number, number, number]; quality: TrainerChordQualityId }> = [
  { intervals: [0, 4, 7], quality: 'Maj' },
  { intervals: [0, 3, 7], quality: 'm' },
  { intervals: [0, 3, 6], quality: 'dim' },
  { intervals: [0, 4, 8], quality: 'aug' },
  { intervals: [0, 5, 7], quality: 'sus4' }
];

function findExactTriadMatches(pitchClasses: number[]): Array<{ rootPc: number; quality: TrainerChordQualityId }> {
  const unique = Array.from(new Set(pitchClasses.map(pc => ((pc % 12) + 12) % 12)));
  if (unique.length !== 3) return [];
  const matches: Array<{ rootPc: number; quality: TrainerChordQualityId }> = [];
  for (const candRoot of unique) {
    const relSet = new Set(unique.map(pc => (((pc - candRoot) % 12) + 12) % 12));
    for (const pat of EXACT_TRIAD_PATTERNS) {
      if (pat.intervals.every(iv => relSet.has(iv))) {
        matches.push({ rootPc: candRoot, quality: pat.quality });
      }
    }
  }
  return matches;
}

export function resolveAcceptedGripIdentities(params: {
  primaryRoot: string;
  primaryQuality: TrainerChordQualityId;
  soundingPitchClasses: number[];
  bassRootNote?: string | null;
}): GripChordIdentity[] {
  const { primaryRoot, primaryQuality, soundingPitchClasses, bassRootNote } = params;
  const primaryPc = Note.pitchClassFromName(primaryRoot);
  const primaryIdentity: GripChordIdentity = {
    root: primaryRoot,
    rootPc: primaryPc,
    quality: primaryQuality,
    displaySymbol: formatTrainerChordSymbol(primaryRoot, primaryQuality)
  };

  // When an external Bass Player Root is specified, the bass note locks the harmonic root
  if (bassRootNote) {
    return [primaryIdentity];
  }

  const identities: GripChordIdentity[] = [primaryIdentity];
  const pcSet = new Set(soundingPitchClasses.map(pc => ((pc % 12) + 12) % 12));

  const addIdentity = (pc: number, qual: TrainerChordQualityId) => {
    const normPc = ((pc % 12) + 12) % 12;
    if (identities.some(id => id.rootPc === normPc && id.quality === qual)) return;
    const rawRootName =
      CIRCLE_OF_FIFTHS_ROOTS.find(r => r.pitchClass === normPc)?.root ||
      CHROMATIC_SMART[normPc] ||
      CHROMATIC_SHARP[normPc];
    const rootName = normalizeCanonicalRoot(rawRootName, qual);
    identities.push({
      root: rootName,
      rootPc: normPc,
      quality: qual,
      displaySymbol: formatTrainerChordSymbol(rootName, qual)
    });
  };

  // 1. Maj6 <-> relative m7 equivalence (requires all 4 tones: e.g. C6 {C,E,G,A} === Am7 {A,C,E,G})
  if (
    primaryQuality === '6' &&
    pcSet.has((primaryPc + 4) % 12) &&
    pcSet.has((primaryPc + 7) % 12) &&
    pcSet.has((primaryPc + 9) % 12)
  ) {
    addIdentity(primaryPc + 9, 'm7');
  }
  if (
    primaryQuality === 'm7' &&
    pcSet.has((primaryPc + 3) % 12) &&
    pcSet.has((primaryPc + 7) % 12) &&
    pcSet.has((primaryPc + 10) % 12)
  ) {
    addIdentity(primaryPc + 3, '6');
  }

  // 2. m6 <-> m7b5 equivalence (requires all 4 tones: e.g. Cm6 {C,Eb,G,A} === Am7b5 {A,C,Eb,G})
  if (
    primaryQuality === 'm6' &&
    pcSet.has((primaryPc + 3) % 12) &&
    pcSet.has((primaryPc + 7) % 12) &&
    pcSet.has((primaryPc + 9) % 12)
  ) {
    addIdentity(primaryPc + 9, 'm7b5');
  }
  if (
    primaryQuality === 'm7b5' &&
    pcSet.has((primaryPc + 3) % 12) &&
    pcSet.has((primaryPc + 6) % 12) &&
    pcSet.has((primaryPc + 10) % 12)
  ) {
    addIdentity(primaryPc + 3, 'm6');
  }

  // 3. Exact 3-note triad safety net: a pure 3-tone triad (Maj, m, dim, aug, sus4) must always be accepted
  if (pcSet.size === 3) {
    for (const tri of findExactTriadMatches(Array.from(pcSet))) {
      addIdentity(tri.rootPc, tri.quality);
    }
  }

  // 4. Symmetrical dim7 (every minor 3rd is a valid root)
  if (primaryQuality === 'dim7') {
    addIdentity(primaryPc + 3, 'dim7');
    addIdentity(primaryPc + 6, 'dim7');
    addIdentity(primaryPc + 9, 'dim7');
  }

  // 5. Symmetrical aug triad (every major 3rd is a valid root)
  if (primaryQuality === 'aug') {
    addIdentity(primaryPc + 4, 'aug');
    addIdentity(primaryPc + 8, 'aug');
  }

  return identities;
}

/**
 * Validates a user's chord answer (either from the Root + Quality wheels or typed text)
 * against the prompt's accepted identities, supporting enharmonic roots (`C# === Db`) and dual identities (`C6 === Am7`).
 */
export function validateGripChordAnswer(
  userInput: string,
  acceptedIdentities: GripChordIdentity[]
): {
  isCorrect: boolean;
  parsed: ReturnType<typeof parseTrainerChordSymbol>;
  matchedIdentity?: GripChordIdentity;
} {
  const parsed = parseTrainerChordSymbol(userInput);
  if (!parsed) {
    return { isCorrect: false, parsed: null };
  }

  for (const id of acceptedIdentities) {
    if (id.rootPc === parsed.rootPc && id.quality === parsed.quality) {
      return {
        isCorrect: true,
        parsed,
        matchedIdentity: id
      };
    }
  }

  return {
    isCorrect: false,
    parsed
  };
}

function intervalLabelFromRoot(rootPc: number, notePc: number, quality: TrainerChordQualityId): string {
  const diff = (((notePc - rootPc) % 12) + 12) % 12;
  switch (diff) {
    case 0:
      return 'R';
    case 1:
      return 'b9';
    case 2:
      return quality === '9' || quality === 'Maj9' || quality === 'm9' || quality === '6/9' ? 'M9' : 'M2';
    case 3:
      return quality === '7alt' ? '#9' : 'm3';
    case 4:
      return 'M3';
    case 5:
      return 'P4';
    case 6:
      return 'd5';
    case 7:
      return 'P5';
    case 8:
      return 'A5';
    case 9:
      return quality === 'dim7' ? 'd7' : quality === '13' ? 'M13' : 'M6';
    case 10:
      return 'm7';
    case 11:
      return 'M7';
    default:
      return 'R';
  }
}

export interface GeneratedGripChordIdItem {
  signatureKey: string;
  fret: number;
  stringIndices: number[];
  mechList: string[];
  mechLabel: string;
  difficulty: TrainerGripDifficultyLevel;
  targetRoot: string;
  targetQuality: TrainerChordQualityId;
  targetDisplaySymbol: string;
  bassRootNote: string | null;
  bassMidi: number | null;
  upperStructureName: string | null;
  acceptedIdentities: GripChordIdentity[];
  grip: GripCandidate;
  prompt: string;
  explanation: string;
}

/**
 * Computes a deterministic fingerprint of the active neck, open string tuning, and copedent pulls
 * so all Applied Steel questions are strictly scoped to the selected neck and copedent.
 */
export function computeCopedentFingerprint(
  psg: PedalSteelGuitar,
  currentNeck: NeckType
): string {
  const openNums = psg.notes.map(n => new Note(n).num).join('.');
  const mechTokens = psg.allMechanisms
    .filter(m => psg.pedals[m]?.some(v => v !== 0))
    .map(m => `${m}:${(psg.pedals[m] || []).join(',')}`)
    .join('|');
  return `${currentNeck}:${openNums}:${mechTokens}`;
}

/**
 * Dynamically builds physically playable single-mechanism and two-mechanism combinations
 * directly from the active `psg` copedent and its exclusivity rules (works for E9, C6, U12, and custom copedents).
 */
export function buildValidCopedentMechCombos(
  psg: PedalSteelGuitar,
  options: {
    includeOpen?: boolean;
    includeSingle?: boolean;
    includePairs?: boolean;
    maxSingles?: number;
    maxPairs?: number;
  } = {}
): string[][] {
  const {
    includeOpen = true,
    includeSingle = true,
    includePairs = true,
    maxSingles = 10,
    maxPairs = 10
  } = options;

  const rawActiveMechs = psg.allMechanisms.filter(m => psg.pedals[m]?.some(v => v !== 0));
  const combos: string[][] = [];
  if (includeOpen) {
    combos.push([]);
  }
  if (includeSingle) {
    rawActiveMechs.slice(0, maxSingles).forEach(m => combos.push([m]));
  }
  if (includePairs && rawActiveMechs.length >= 2) {
    const seenPairKeys = new Set<string>();
    const addPairIfCompatible = (m1: string, m2: string) => {
      if (m1 === m2) return;
      if (!rawActiveMechs.includes(m1) || !rawActiveMechs.includes(m2)) return;
      // Respect exclusivity rules (e.g. LKL + LKR on same knee, or non-adjacent floor pedals)
      const excl1 = psg.exclusivityRules?.[m1] || [];
      const excl2 = psg.exclusivityRules?.[m2] || [];
      if (excl1.includes(m2) || excl2.includes(m1)) return;
      // Avoid pairing a half-stop and full-stop of the same mechanism
      const base1 = m1.replace(/_(Half|Full)$/, '');
      const base2 = m2.replace(/_(Half|Full)$/, '');
      if (base1 === base2) return;

      const sortedKey = [m1, m2].sort().join('+');
      if (seenPairKeys.has(sortedKey)) return;
      seenPairKeys.add(sortedKey);
      combos.push([m1, m2]);
    };

    // Priority ergonomic pairs first
    const priorityPairs = [
      ['A', 'B'],
      ['B', 'C'],
      ['A', 'LKL'],
      ['A', 'LKR'],
      ['B', 'LKL'],
      ['B', 'LKR'],
      ['B', 'RKL'],
      ['B', 'RKR'],
      ['P5', 'P6'],
      ['P6', 'P7'],
      ['P7', 'P8'],
      ['P5', 'LKL'],
      ['P6', 'RKL']
    ];
    for (const [p1, p2] of priorityPairs) {
      if (seenPairKeys.size >= maxPairs) break;
      addPairIfCompatible(p1, p2);
    }

    // Also discover any custom copedent compatible pairs dynamically
    for (let i = 0; i < rawActiveMechs.length && seenPairKeys.size < maxPairs; i++) {
      for (let j = i + 1; j < rawActiveMechs.length && seenPairKeys.size < maxPairs; j++) {
        addPairIfCompatible(rawActiveMechs[i], rawActiveMechs[j]);
      }
    }
  }

  return combos;
}

/**
 * Generates viable, physically playable 3- and 4-string chord grip prompts on the active neck
 * across Difficulty Levels 1 (Basic), 2 (Intermediate), and 3/4 (Advanced + Implied Bass Voicings).
 */
export function generateGripChordIdCandidates(params: {
  psg: PedalSteelGuitar;
  currentNeck: NeckType;
  difficulty: TrainerGripDifficultyLevel;
  maxFret: number;
}): GeneratedGripChordIdItem[] {
  const { psg, currentNeck, difficulty, maxFret } = params;
  const numStrings = psg.notes.length;

  // Build valid pedal/lever combinations for the active difficulty tier directly from `psg`
  const mechCombos = buildValidCopedentMechCombos(psg, {
    includeOpen: true,
    includeSingle: difficulty >= 2,
    includePairs: difficulty >= 2,
    maxSingles: 10,
    maxPairs: 8
  });

  const validStringSets = VIABLE_GRIP_STRING_SETS.filter(set =>
    set.every(s => s < numStrings)
  );

  const fretsToScan =
    maxFret > 12
      ? [0, 1, 2, 3, 5, 6, 7, 8, 10, 12, 14, 15, 17]
      : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

  const allowedQualities = getQualitiesForDifficulty(difficulty, false);
  const results: GeneratedGripChordIdItem[] = [];
  const seenSignatures = new Set<string>();

  for (const fret of fretsToScan) {
    for (const combo of mechCombos) {
      const tempPsg = psg.getCopy();
      const actMap: Record<string, boolean> = {};
      combo.forEach(m => {
        actMap[m] = true;
      });
      tempPsg.applyActuatedState(actMap);
      const notesAtFret = tempPsg.getNotesAt(fret);
      const mechLabel =
        combo.length > 0
          ? combo.map(m => m.replace('_Half', ' ½').replace('_Full', ' Full')).join(' + ')
          : 'Open';

      for (const strSet of validStringSets) {
        // Every engaged pedal/lever in `combo` must physically alter at least one string in `strSet`
        if (
          combo.length > 0 &&
          !combo.every(m => strSet.some(sIdx => (psg.pedals[m]?.[sIdx] || 0) !== 0))
        ) {
          continue;
        }

        const cellEntries = strSet
          .map(sIdx => ({ sIdx, cell: notesAtFret[sIdx] }))
          .filter(e => Boolean(e.cell?.note));
        if (cellEntries.length !== strSet.length) continue;

        const pitchClasses = Array.from(
          new Set(cellEntries.map(e => e.cell!.note!.getPitchClass()))
        );
        // Require at least 3 distinct pitch classes so the grip is harmonically unambiguous
        if (pitchClasses.length < 3) continue;

        const exactTriadsFor3NoteGrip =
          pitchClasses.length === 3 ? findExactTriadMatches(pitchClasses) : [];

        // 1. Direct On-Neck Grips (Levels 1, 2, 3, 4)
        for (const qualSpec of allowedQualities) {
          // A 3-note grip that forms an exact complete triad (e.g. A-C-E = Am) should never be
          // labeled as a 5th-less 4-note chord (e.g. C6 / Am7) when no external bass root is present.
          if (exactTriadsFor3NoteGrip.length > 0 && qualSpec.intervals.length >= 4) {
            continue;
          }
          for (const rootEntry of CIRCLE_OF_FIFTHS_ROOTS) {
            const canonicalRoot = normalizeCanonicalRoot(rootEntry.root, qualSpec.id);
            const rootPc = rootEntry.pitchClass;
            const relPcs = pitchClasses.map(pc => (((pc - rootPc) % 12) + 12) % 12);

            // Every sounding note must belong to the chord's interval formula
            if (!relPcs.every(r => qualSpec.intervals.includes(r))) continue;
            // All required tones of the quality must be present
            if (!qualSpec.requiredTones.every(req => relPcs.includes(req))) continue;

            // For 4-note qualities in Level 2/3, require 4 distinct pitch classes if the chord has 4 required tones
            if (qualSpec.intervals.length >= 4 && pitchClasses.length < 3) continue;

            const sigKey = `grip-chord-id:${currentNeck}:direct:F${fret}:${mechLabel}:S${strSet.join('-')}:${canonicalRoot}:${qualSpec.id}`;
            if (seenSignatures.has(sigKey)) continue;
            seenSignatures.add(sigKey);

            const stringsMask: (string | number)[] = Array(numStrings).fill(0);
            const stringFrets: (number | null)[] = Array(numStrings).fill(null);
            let lowestMidi = 999;
            let bassStringIdx = strSet[strSet.length - 1];

            cellEntries.forEach(({ sIdx, cell }) => {
              const pc = cell!.note!.getPitchClass();
              stringsMask[sIdx] = intervalLabelFromRoot(rootPc, pc, qualSpec.id);
              stringFrets[sIdx] = fret;
              if (cell!.note!.num < lowestMidi) {
                lowestMidi = cell!.note!.num;
                bassStringIdx = sIdx;
              }
            });

            const accepted = resolveAcceptedGripIdentities({
              primaryRoot: canonicalRoot,
              primaryQuality: qualSpec.id,
              soundingPitchClasses: pitchClasses,
              bassRootNote: null
            });

            const chordObj = new Chord(canonicalRoot, qualSpec.chordTypeKey, 'any');
            chordObj.name = formatTrainerChordSymbol(canonicalRoot, qualSpec.id);

            const grip: GripCandidate = {
              fret,
              isSlant: false,
              mechList: combo,
              mechLabel,
              strings: stringsMask,
              stringFrets,
              bassStringIdx,
              notesData: notesAtFret,
              chord: chordObj
            };

            const strLabel = strSet.map(s => s + 1).join('·');
            const noteNamesSummary = cellEntries
              .map(
                e =>
                  `${spellPitchClassForKey(
                    e.cell!.note!.getPitchClass(),
                    canonicalRoot,
                    qualSpec.id
                  )} (${stringsMask[e.sIdx]})`
              )
              .join(', ');
            const altNames =
              accepted.length > 1
                ? ` (Also valid enharmonic/dual identity: ${accepted
                    .slice(1)
                    .map(a => a.displaySymbol)
                    .join(' / ')})`
                : '';

            results.push({
              signatureKey: sigKey,
              fret,
              stringIndices: strSet,
              mechList: combo,
              mechLabel,
              difficulty,
              targetRoot: canonicalRoot,
              targetQuality: qualSpec.id,
              targetDisplaySymbol: formatTrainerChordSymbol(canonicalRoot, qualSpec.id),
              bassRootNote: null,
              bassMidi: null,
              upperStructureName: null,
              acceptedIdentities: accepted,
              grip,
              prompt: `Name Grip: Fret ${fret} (${mechLabel}) · S${strLabel}`,
              explanation: `Strings ${strLabel} at Fret ${fret} (${mechLabel}) on ${currentNeck.toUpperCase()} voice ${noteNamesSummary} → ${formatTrainerChordSymbol(
                canonicalRoot,
                qualSpec.id
              )}${altNames}.`
            });
          }
        }

        // 2. Level 3/4 Implied Rootless Upper-Structure Voicings Over External Bass Player Root
        if (difficulty >= 3) {
          const impliedTemplates: {
            minDifficulty: 3 | 4;
            bassIntervalBelowUpperRoot: number;
            upperRequiredPcs: number[];
            upperSuffix: string;
            impliedQuality: TrainerChordQualityId;
          }[] = [
            // Level 3: Clean 3-tone Triad-over-Bass upper structures (no 9ths/altered extensions yet)
            {
              minDifficulty: 3,
              bassIntervalBelowUpperRoot: 4, // Em over C = CMaj7 {E(3), G(5), B(7)}
              upperRequiredPcs: [0, 3, 7],
              upperSuffix: 'm',
              impliedQuality: 'Maj7'
            },
            {
              minDifficulty: 3,
              bassIntervalBelowUpperRoot: 3, // Eb Maj over C = Cm7 {Eb(b3), G(5), Bb(b7)}
              upperRequiredPcs: [0, 4, 7],
              upperSuffix: 'Maj',
              impliedQuality: 'm7'
            },
            // Level 4: Conservatory Extended/Altered 4-tone & 9th Upper Structures
            {
              minDifficulty: 4,
              bassIntervalBelowUpperRoot: 4, // Cm7 over Ab = AbMaj9 {C(3), Eb(5), G(7), Bb(9)}
              upperRequiredPcs: [0, 3, 7, 10],
              upperSuffix: 'm7',
              impliedQuality: 'Maj9'
            },
            {
              minDifficulty: 4,
              bassIntervalBelowUpperRoot: 4, // Bm7b5 over G = G9 {B(3), D(5), F(b7), A(9)}
              upperRequiredPcs: [0, 3, 6, 10],
              upperSuffix: 'm7b5',
              impliedQuality: '9'
            },
            {
              minDifficulty: 4,
              bassIntervalBelowUpperRoot: 10, // F Maj over G = G9sus4 {F(b7), A(9), C(11/sus4)}
              upperRequiredPcs: [0, 4, 7],
              upperSuffix: 'Maj',
              impliedQuality: '9sus4'
            },
            {
              minDifficulty: 4,
              bassIntervalBelowUpperRoot: 2, // Dm7 over C = Cm9 {D(9), F(11)? wait: D(2), F(4), A(6), C(R)} -> check Gm7/C or Dm7/C; Gm7{G,Bb,D,F} = bassInterval 7 for Cm9; Dm7 {D,F,A,C} over C has C,D,F,A (6/9sus). Let's keep Bb Maj / C = C9sus4? Or EbMaj7 over C = Cm9! Wait: EbMaj7 {Eb(b3), G(5), Bb(b7), D(9)} over C (bassInterval 3)!
              upperRequiredPcs: [0, 4, 7, 11],
              upperSuffix: 'Maj7',
              impliedQuality: 'm9'
            },
            {
              minDifficulty: 4,
              bassIntervalBelowUpperRoot: 4, // Edim7 over C = C7alt {E(3), G(5/b5), Bb(b7), Db(b9)}
              upperRequiredPcs: [0, 3, 6, 9],
              upperSuffix: 'dim7',
              impliedQuality: '7alt'
            }
          ];

          for (const upperRootEntry of CIRCLE_OF_FIFTHS_ROOTS) {
            const upperPc = upperRootEntry.pitchClass;
            const relToUpper = pitchClasses.map(pc => (((pc - upperPc) % 12) + 12) % 12);

            for (const tmpl of impliedTemplates) {
              if (difficulty < tmpl.minDifficulty) continue;
              if (relToUpper.length !== tmpl.upperRequiredPcs.length) continue;
              if (!tmpl.upperRequiredPcs.every(req => relToUpper.includes(req))) continue;

              const bassPc = (((upperPc - tmpl.bassIntervalBelowUpperRoot) % 12) + 12) % 12;
              if (bassPc === upperPc) continue;

              const bassEntry =
                CIRCLE_OF_FIFTHS_ROOTS.find(r => r.pitchClass === bassPc) ||
                CIRCLE_OF_FIFTHS_ROOTS[0];
              const bassRootNote = normalizeCanonicalRoot(bassEntry.root, tmpl.impliedQuality);
              const bassMidi = 36 + bassPc; // Low bass register (C2..B2)

              const sigKey = `grip-chord-id:${currentNeck}:bass:F${fret}:${mechLabel}:S${strSet.join('-')}:Bass${bassRootNote}:${tmpl.impliedQuality}`;
              if (seenSignatures.has(sigKey)) continue;
              seenSignatures.add(sigKey);

              const stringsMask: (string | number)[] = Array(numStrings).fill(0);
              const stringFrets: (number | null)[] = Array(numStrings).fill(null);
              cellEntries.forEach(({ sIdx, cell }) => {
                const pc = cell!.note!.getPitchClass();
                stringsMask[sIdx] = intervalLabelFromRoot(bassPc, pc, tmpl.impliedQuality);
                stringFrets[sIdx] = fret;
              });

              const targetSymbol = formatTrainerChordSymbol(bassRootNote, tmpl.impliedQuality);
              const upperRootClean = normalizeCanonicalRoot(upperRootEntry.root, tmpl.upperSuffix);
              const upperName = `${upperRootClean}${tmpl.upperSuffix}`;
              const chordObj = new Chord(
                bassRootNote,
                ALL_TRAINER_QUALITY_SPECS[tmpl.impliedQuality].chordTypeKey,
                'any'
              );
              chordObj.name = targetSymbol;

              const grip: GripCandidate = {
                fret,
                isSlant: false,
                mechList: combo,
                mechLabel,
                strings: stringsMask,
                stringFrets,
                bassStringIdx: strSet[strSet.length - 1],
                notesData: notesAtFret,
                chord: chordObj
              };

              const strLabel = strSet.map(s => s + 1).join('·');
              const noteNamesSummary = cellEntries
                .map(
                  e =>
                    `${spellPitchClassForKey(
                      e.cell!.note!.getPitchClass(),
                      bassRootNote,
                      tmpl.impliedQuality
                    )} (${stringsMask[e.sIdx]})`
                )
                .join(', ');

              results.push({
                signatureKey: sigKey,
                fret,
                stringIndices: strSet,
                mechList: combo,
                mechLabel,
                difficulty: tmpl.minDifficulty,
                targetRoot: bassRootNote,
                targetQuality: tmpl.impliedQuality,
                targetDisplaySymbol: targetSymbol,
                bassRootNote,
                bassMidi,
                upperStructureName: upperName,
                acceptedIdentities: [
                  {
                    root: bassRootNote,
                    rootPc: bassPc,
                    quality: tmpl.impliedQuality,
                    displaySymbol: targetSymbol
                  }
                ],
                grip,
                prompt: `Upper Structure Over [ ${bassRootNote} Bass ]: Fret ${fret} (${mechLabel}) · S${strLabel}`,
                explanation: `Playing a rootless ${upperName} grip on Strings ${strLabel} (${noteNamesSummary}) over a ${bassRootNote} Bass Player Root creates ${targetSymbol}.`
              });
            }
          }
        }
      }
    }
  }

  // If Level 3 or 4, balance ~50% direct grips and ~50% implied bass rootless voicings
  if (difficulty >= 3) {
    const directList = results.filter(r => !r.bassRootNote);
    const impliedList = results.filter(r => Boolean(r.bassRootNote));
    const balanced: GeneratedGripChordIdItem[] = [];
    const maxLen = Math.max(directList.length, impliedList.length);
    for (let i = 0; i < maxLen; i++) {
      if (i < impliedList.length) balanced.push(impliedList[i]);
      if (i < directList.length) balanced.push(directList[i]);
    }
    return balanced;
  }

  return results;
}

export interface GeneratedViablePivotItem {
  signatureKey: string;
  fret: number;
  stringIndices: number[];
  startingMechs: string[];
  startingMechLabel: string;
  startingChordName: string;
  targetMechs: string[];
  targetMechLabel: string;
  targetChordRoot: string;
  targetChordQuality: string;
  targetChordName: string;
  startingGrip: GripCandidate;
  targetGrip: GripCandidate;
  prompt: string;
  explanation: string;
  options: string[];
}

/**
 * Generates Same-Fret Voice-Leading Pivot prompts strictly from viable, playable
 * 3- or 4-note grips (`Grip A -> Grip B`) at the same anchor fret `F` on the active copedent.
 */
export function generateViableSameFretPivotCandidates(params: {
  psg: PedalSteelGuitar;
  maxFret: number;
}): GeneratedViablePivotItem[] {
  const { psg, maxFret } = params;
  const numStrings = psg.notes.length;
  const rawActiveMechs = psg.allMechanisms.filter(m => psg.pedals[m]?.some(v => v !== 0));
  if (rawActiveMechs.length === 0) return [];

  const activeMechsPool = rawActiveMechs.map(m =>
    m.replace('_Half', ' ½').replace('_Full', ' Full')
  );

  const mechCombos = buildValidCopedentMechCombos(psg, {
    includeOpen: false,
    includeSingle: true,
    includePairs: true,
    maxSingles: 10,
    maxPairs: 10
  });

  const pivotOptionPool = Array.from(
    new Set([
      ...activeMechsPool,
      ...mechCombos
        .filter(c => c.length > 1)
        .map(c => c.map(m => m.replace('_Half', ' ½').replace('_Full', ' Full')).join(' + '))
    ])
  );

  const validStringSets = VIABLE_GRIP_STRING_SETS.filter(set =>
    set.every(s => s < numStrings)
  );
  const pivotFrets = [0, 3, 5, 7, 8, 10, 12].filter(f => f <= maxFret);
  const candidateQualities: TrainerChordQualityId[] = ['Maj', 'm', '6', '7', 'Maj7', 'm7'];

  const findChordOnStringSubset = (
    notesAtFret: NoteCellData[],
    strSet: number[]
  ): { root: string; quality: TrainerChordQualityId; displayName: string; roles: (string | number)[] } | null => {
    const cells = strSet.map(sIdx => ({ sIdx, cell: notesAtFret[sIdx] }));
    if (cells.some(c => !c.cell?.note)) return null;
    const pcs = Array.from(new Set(cells.map(c => c.cell!.note!.getPitchClass())));
    if (pcs.length < 3) return null;

    for (const qId of candidateQualities) {
      const qSpec = ALL_TRAINER_QUALITY_SPECS[qId];
      for (const rootEntry of CIRCLE_OF_FIFTHS_ROOTS) {
        const rootPc = rootEntry.pitchClass;
        const rels = pcs.map(pc => (((pc - rootPc) % 12) + 12) % 12);
        if (!rels.every(r => qSpec.intervals.includes(r))) continue;
        if (!qSpec.requiredTones.every(req => rels.includes(req))) continue;

        const canonRoot = normalizeCanonicalRoot(rootEntry.root, qId);
        const roles: (string | number)[] = Array(numStrings).fill(0);
        cells.forEach(({ sIdx, cell }) => {
          roles[sIdx] = intervalLabelFromRoot(rootPc, cell!.note!.getPitchClass(), qId);
        });
        return {
          root: canonRoot,
          quality: qId,
          displayName: formatTrainerChordSymbol(canonRoot, qId),
          roles
        };
      }
    }
    return null;
  };

  const items: GeneratedViablePivotItem[] = [];
  const seenSigs = new Set<string>();

  for (const fret of pivotFrets) {
    const openPsg = psg.getCopy();
    openPsg.applyActuatedState({});
    const openNotes = openPsg.getNotesAt(fret);

    for (const strSet of validStringSets) {
      const startMatch = findChordOnStringSubset(openNotes, strSet);
      if (!startMatch) continue;

      for (const combo of mechCombos) {
        // Every mechanism in `combo` must pull at least one string in `strSet`
        const pullsPickedString = combo.every(m =>
          strSet.some(sIdx => (psg.pedals[m]?.[sIdx] || 0) !== 0)
        );
        if (!pullsPickedString) continue;

        const targetPsg = psg.getCopy();
        const actMap: Record<string, boolean> = {};
        combo.forEach(m => {
          actMap[m] = true;
        });
        targetPsg.applyActuatedState(actMap);
        const targetNotes = targetPsg.getNotesAt(fret);

        const targetMatch = findChordOnStringSubset(targetNotes, strSet);
        if (!targetMatch) continue;
        if (targetMatch.displayName === startMatch.displayName) continue;

        const cleanMech = combo
          .map(m => m.replace('_Half', ' ½').replace('_Full', ' Full'))
          .join(' + ');
        const strLabel = strSet.map(s => s + 1).join('·');
        const sigKey = `viable-pivot:F${fret}:S${strSet.join('-')}:${startMatch.displayName}->${targetMatch.displayName}:${cleanMech}`;
        if (seenSigs.has(sigKey)) continue;
        seenSigs.add(sigKey);

        const stringFrets: (number | null)[] = Array(numStrings).fill(null);
        strSet.forEach(s => {
          stringFrets[s] = fret;
        });

        const startChordObj = new Chord(
          startMatch.root,
          ALL_TRAINER_QUALITY_SPECS[startMatch.quality].chordTypeKey,
          'any'
        );
        startChordObj.name = startMatch.displayName;

        const targetChordObj = new Chord(
          targetMatch.root,
          ALL_TRAINER_QUALITY_SPECS[targetMatch.quality].chordTypeKey,
          'any'
        );
        targetChordObj.name = targetMatch.displayName;

        const startingGrip: GripCandidate = {
          fret,
          isSlant: false,
          mechList: [],
          mechLabel: 'Open',
          strings: startMatch.roles,
          stringFrets,
          bassStringIdx: strSet[strSet.length - 1],
          notesData: openNotes,
          chord: startChordObj
        };

        const targetGrip: GripCandidate = {
          fret,
          isSlant: false,
          mechList: combo,
          mechLabel: cleanMech,
          strings: targetMatch.roles,
          stringFrets,
          bassStringIdx: strSet[strSet.length - 1],
          notesData: targetNotes,
          chord: targetChordObj
        };

        items.push({
          signatureKey: sigKey,
          fret,
          stringIndices: strSet,
          startingMechs: [],
          startingMechLabel: 'Open',
          startingChordName: startMatch.displayName,
          targetMechs: combo,
          targetMechLabel: cleanMech,
          targetChordRoot: targetMatch.root,
          targetChordQuality: ALL_TRAINER_QUALITY_SPECS[targetMatch.quality].chordTypeKey,
          targetChordName: targetMatch.displayName,
          startingGrip,
          targetGrip,
          prompt: `Pivot ${startMatch.displayName} → ${targetMatch.displayName} · Fret ${fret} (S${strLabel})`,
          explanation: `At Fret ${fret} on Strings ${strLabel}, engaging ${cleanMech} pivots the ${strSet.length}-string ${startMatch.displayName} grip into ${targetMatch.displayName}.`,
          options: pivotOptionPool
        });
      }
    }
  }

  return items;
}

// ============================================================================
// APPLIED STEEL: "NAME THAT INTERVAL" (2-WHEEL DYAD & BAND CHORD CONTEXT ENGINE)
// ============================================================================

export type TrainerIntervalTypeId =
  | '1'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | '10'
  | '11'
  | '12'
  | '13'
  | '14'
  | '15';

export type TrainerIntervalQualityId = 'P' | 'M' | 'm' | 'd' | 'A';

export interface TrainerIntervalTypeWheelItem {
  id: TrainerIntervalTypeId;
  wheelLabel: string;
  compoundHintLabel?: string;
  fullLabel: string;
  isCompound?: boolean;
  simpleEquivalentId: TrainerIntervalTypeId;
  defaultQuality: TrainerIntervalQualityId;
}

export interface TrainerIntervalQualityWheelItem {
  id: TrainerIntervalQualityId;
  wheelLabel: string;
  shortPrefix: string;
  fullName: string;
}

export const INTERVAL_TYPE_WHEEL_ITEMS: TrainerIntervalTypeWheelItem[] = [
  { id: '1', wheelLabel: 'Unison', fullLabel: 'Unison', simpleEquivalentId: '1', defaultQuality: 'P' },
  { id: '2', wheelLabel: '2nd', compoundHintLabel: '2nd / 9th', fullLabel: '2nd', simpleEquivalentId: '2', defaultQuality: 'M' },
  { id: '3', wheelLabel: '3rd', compoundHintLabel: '3rd / 10th', fullLabel: '3rd', simpleEquivalentId: '3', defaultQuality: 'M' },
  { id: '4', wheelLabel: '4th', compoundHintLabel: '4th / 11th', fullLabel: '4th', simpleEquivalentId: '4', defaultQuality: 'P' },
  { id: '5', wheelLabel: '5th', compoundHintLabel: '5th / 12th', fullLabel: '5th', simpleEquivalentId: '5', defaultQuality: 'P' },
  { id: '6', wheelLabel: '6th', compoundHintLabel: '6th / 13th', fullLabel: '6th', simpleEquivalentId: '6', defaultQuality: 'M' },
  { id: '7', wheelLabel: '7th', compoundHintLabel: '7th / 14th', fullLabel: '7th', simpleEquivalentId: '7', defaultQuality: 'M' },
  { id: '8', wheelLabel: 'Octave', compoundHintLabel: 'Octave', fullLabel: 'Octave', simpleEquivalentId: '8', defaultQuality: 'P' }
];

export const COMPOUND_INTERVAL_TYPE_WHEEL_ITEMS: TrainerIntervalTypeWheelItem[] = [
  ...INTERVAL_TYPE_WHEEL_ITEMS,
  { id: '9', wheelLabel: '9th', fullLabel: '9th', isCompound: true, simpleEquivalentId: '2', defaultQuality: 'M' },
  { id: '10', wheelLabel: '10th', fullLabel: '10th', isCompound: true, simpleEquivalentId: '3', defaultQuality: 'M' },
  { id: '11', wheelLabel: '11th', fullLabel: '11th', isCompound: true, simpleEquivalentId: '4', defaultQuality: 'P' },
  { id: '12', wheelLabel: '12th', fullLabel: '12th', isCompound: true, simpleEquivalentId: '5', defaultQuality: 'P' },
  { id: '13', wheelLabel: '13th', fullLabel: '13th', isCompound: true, simpleEquivalentId: '6', defaultQuality: 'M' },
  { id: '14', wheelLabel: '14th', fullLabel: '14th', isCompound: true, simpleEquivalentId: '7', defaultQuality: 'M' },
  { id: '15', wheelLabel: '15th', fullLabel: '15th (2 Oct)', isCompound: true, simpleEquivalentId: '8', defaultQuality: 'P' }
];

export const INTERVAL_QUALITY_WHEEL_ITEMS: TrainerIntervalQualityWheelItem[] = [
  { id: 'P', wheelLabel: 'Perfect', shortPrefix: 'P', fullName: 'Perfect' },
  { id: 'M', wheelLabel: 'Major', shortPrefix: 'M', fullName: 'Major' },
  { id: 'm', wheelLabel: 'Minor', shortPrefix: 'm', fullName: 'Minor' },
  { id: 'd', wheelLabel: 'Diminished', shortPrefix: 'd', fullName: 'Diminished' },
  { id: 'A', wheelLabel: 'Augmented', shortPrefix: 'A', fullName: 'Augmented' }
];

export interface TrainerIntervalIdentity {
  typeId: TrainerIntervalTypeId;
  qualityId: TrainerIntervalQualityId;
  semitones: number;
  shortCode: string;
  displayName: string;
}

export function formatTrainerIntervalSymbol(
  typeId: TrainerIntervalTypeId,
  qualityId: TrainerIntervalQualityId
): string {
  const qualSpec =
    INTERVAL_QUALITY_WHEEL_ITEMS.find(q => q.id === qualityId) ||
    INTERVAL_QUALITY_WHEEL_ITEMS[0];
  const typeSpec =
    COMPOUND_INTERVAL_TYPE_WHEEL_ITEMS.find(t => t.id === typeId) ||
    INTERVAL_TYPE_WHEEL_ITEMS[0];
  const shortCode = `${qualSpec.shortPrefix}${typeSpec.id}`;
  return `${qualSpec.fullName} ${typeSpec.fullLabel} (${shortCode})`;
}

/**
 * Returns all valid (typeId, qualityId) identities for a given semitone span >= 0.
 * Primary identity is first in the returned array.
 * Includes enharmonic equivalents (e.g., Diminished 5th === Augmented 4th for 6 semitones)
 * AND when `semitones > 12`, accepts BOTH the simple interval (e.g., Major 3rd) and compound interval (e.g., Major 10th)
 * so the user can answer using the 8-wedge simple wheel or compound numbers seamlessly.
 */
export function resolveAcceptedIntervalIdentities(semitones: number): TrainerIntervalIdentity[] {
  const absSemi = Math.max(0, Math.round(Math.abs(semitones)));
  const mod12 = absSemi % 12;
  const isZero = absSemi === 0;
  const isExactOctaveMultiple = absSemi > 0 && mod12 === 0;

  const baseSimpleSpecs: Record<
    number,
    Array<{ typeId: TrainerIntervalTypeId; qualityId: TrainerIntervalQualityId }>
  > = {
    0: [{ typeId: '1', qualityId: 'P' }, { typeId: '2', qualityId: 'd' }],
    1: [{ typeId: '2', qualityId: 'm' }, { typeId: '1', qualityId: 'A' }],
    2: [{ typeId: '2', qualityId: 'M' }, { typeId: '3', qualityId: 'd' }],
    3: [{ typeId: '3', qualityId: 'm' }, { typeId: '2', qualityId: 'A' }],
    4: [{ typeId: '3', qualityId: 'M' }, { typeId: '4', qualityId: 'd' }],
    5: [{ typeId: '4', qualityId: 'P' }, { typeId: '3', qualityId: 'A' }],
    6: [
      { typeId: '5', qualityId: 'd' },
      { typeId: '4', qualityId: 'A' }
    ],
    7: [{ typeId: '5', qualityId: 'P' }, { typeId: '6', qualityId: 'd' }],
    8: [
      { typeId: '6', qualityId: 'm' },
      { typeId: '5', qualityId: 'A' }
    ],
    9: [
      { typeId: '6', qualityId: 'M' },
      { typeId: '7', qualityId: 'd' }
    ],
    10: [
      { typeId: '7', qualityId: 'm' },
      { typeId: '6', qualityId: 'A' }
    ],
    11: [
      { typeId: '7', qualityId: 'M' },
      { typeId: '8', qualityId: 'd' }
    ],
    12: [
      { typeId: '8', qualityId: 'P' },
      { typeId: '7', qualityId: 'A' }
    ]
  };

  const compoundMap: Record<TrainerIntervalTypeId, TrainerIntervalTypeId> = {
    '1': '8',
    '2': '9',
    '3': '10',
    '4': '11',
    '5': '12',
    '6': '13',
    '7': '14',
    '8': '15',
    '9': '9',
    '10': '10',
    '11': '11',
    '12': '12',
    '13': '13',
    '14': '14',
    '15': '15'
  };

  const results: TrainerIntervalIdentity[] = [];
  const addId = (typeId: TrainerIntervalTypeId, qualityId: TrainerIntervalQualityId) => {
    if (results.some(r => r.typeId === typeId && r.qualityId === qualityId)) return;
    results.push({
      typeId,
      qualityId,
      semitones: absSemi,
      shortCode: `${qualityId}${typeId}`,
      displayName: formatTrainerIntervalSymbol(typeId, qualityId)
    });
  };

  if (isZero) {
    baseSimpleSpecs[0].forEach(s => addId(s.typeId, s.qualityId));
    return results;
  }

  if (isExactOctaveMultiple) {
    // 12 semitones = Octave (P8); 24 semitones = Double Octave / 15th (P15) strictly
    if (absSemi >= 24) {
      addId('15', 'P');
      addId('14', 'A');
    } else {
      addId('8', 'P');
      addId('7', 'A');
    }
    return results;
  }

  const simpleList = baseSimpleSpecs[mod12] || [{ typeId: '1', qualityId: 'P' }];

  // When an interval spans > 12 semitones (13..23 st), strictly require the compound interval (9th..14th)
  if (absSemi > 12) {
    simpleList.forEach(s => {
      const compType = compoundMap[s.typeId];
      if (compType) {
        addId(compType, s.qualityId);
      }
    });
    return results;
  }

  // Within 1 octave (1..11 semitones), simple intervals (P1..P8) are required
  simpleList.forEach(s => addId(s.typeId, s.qualityId));

  return results;
}

/**
 * Forgiving parser for interval answers (from the Dual Interval Wheels or typed text).
 * Accepts:
 *  - Formatted wheel strings: "Major 3rd (M3)", "Perfect 5th (P5)", "Diminished 5th (d5)"
 *  - Short codes: "P1", "m2", "M2", "m3", "M3", "P4", "d5", "b5", "A4", "#4", "TT", "P5", "m6", "M6", "m7", "M7", "P8", "M9", "m10", "M10", "P11", "P12", "M13"
 *  - Natural phrases: "unison", "octave", "tritone", "minor 3rd", "major 6th", "perfect 4th", "dim 5th", "aug 4th"
 */
export function parseTrainerIntervalSymbol(rawInput: string): {
  typeId: TrainerIntervalTypeId;
  qualityId: TrainerIntervalQualityId;
  shortCode: string;
  displayName: string;
} | null {
  const trimmed = (rawInput || '').trim();
  if (!trimmed) return null;

  // 1. Check parenthesized shortCode at end, e.g., "Major 3rd (M3)"
  const parenMatch = trimmed.match(/\(([PMmdA])(1[0-5]|[1-9])\)\s*$/);
  if (parenMatch) {
    const qualityId = parenMatch[1] as TrainerIntervalQualityId;
    const typeId = parenMatch[2] as TrainerIntervalTypeId;
    return {
      typeId,
      qualityId,
      shortCode: `${qualityId}${typeId}`,
      displayName: formatTrainerIntervalSymbol(typeId, qualityId)
    };
  }

  const lower = trimmed.toLowerCase().replace(/\s+/g, ' ');

  // 2. Special single-word aliases
  if (
    lower === 'unison' ||
    lower === 'prime' ||
    lower === '1st' ||
    lower === 'p1' ||
    lower === 'root' ||
    lower === 'r'
  ) {
    return {
      typeId: '1',
      qualityId: 'P',
      shortCode: 'P1',
      displayName: formatTrainerIntervalSymbol('1', 'P')
    };
  }
  if (lower === 'octave' || lower === '8ve' || lower === '8th' || lower === 'p8') {
    return {
      typeId: '8',
      qualityId: 'P',
      shortCode: 'P8',
      displayName: formatTrainerIntervalSymbol('8', 'P')
    };
  }
  if (lower === 'tritone' || lower === 'tt' || lower === 'b5' || lower === '♭5') {
    return {
      typeId: '5',
      qualityId: 'd',
      shortCode: 'd5',
      displayName: formatTrainerIntervalSymbol('5', 'd')
    };
  }
  if (lower === '#4' || lower === '♯4') {
    return {
      typeId: '4',
      qualityId: 'A',
      shortCode: 'A4',
      displayName: formatTrainerIntervalSymbol('4', 'A')
    };
  }

  // 3. Direct short code like M3, m3, P5, d5, A4, b3, b7, b2, b6, #5, M9, P11
  const shortMatch = trimmed.match(/^([PMmdAb♭#♯])(1[0-5]|[1-9])(?:st|nd|rd|th|ve)?$/);
  if (shortMatch) {
    const rawQ = shortMatch[1];
    const typeId = shortMatch[2] as TrainerIntervalTypeId;
    let qualityId: TrainerIntervalQualityId = 'P';
    if (rawQ === 'P') qualityId = 'P';
    else if (rawQ === 'M') qualityId = 'M';
    else if (rawQ === 'm') qualityId = 'm';
    else if (rawQ === 'd' || rawQ === '°') qualityId = 'd';
    else if (rawQ === 'A' || rawQ === '+' || rawQ === '#' || rawQ === '♯') qualityId = 'A';
    else if (rawQ === 'b' || rawQ === '♭') {
      qualityId = ['1', '4', '5', '8', '11', '12', '15'].includes(typeId) ? 'd' : 'm';
    }
    return {
      typeId,
      qualityId,
      shortCode: `${qualityId}${typeId}`,
      displayName: formatTrainerIntervalSymbol(typeId, qualityId)
    };
  }

  // 4. Natural language "[Quality] [Type]" e.g. "Minor 7th", "Perfect Unison", "Diminished 5th", "Maj 3rd"
  const wordsMatch = lower.match(
    /^(perfect|perf|p|major|maj|minor|min|diminished|dim|augmented|aug)\s+(unison|octave|8ve|1[0-5]|[1-9])(?:st|nd|rd|th|ve)?$/
  );
  if (wordsMatch) {
    const qWord = wordsMatch[1];
    const tWord = wordsMatch[2];
    const isCaseSensitiveM = /^M\s/.test(trimmed);

    let qualityId: TrainerIntervalQualityId = 'M';
    if (qWord.startsWith('perf') || qWord === 'p') qualityId = 'P';
    else if (qWord.startsWith('dim')) qualityId = 'd';
    else if (qWord.startsWith('aug')) qualityId = 'A';
    else if (qWord.startsWith('min') || (qWord === 'm' && !isCaseSensitiveM)) qualityId = 'm';
    else qualityId = 'M';

    let typeId: TrainerIntervalTypeId = '1';
    if (tWord === 'unison') typeId = '1';
    else if (tWord === 'octave' || tWord === '8ve') typeId = '8';
    else typeId = tWord as TrainerIntervalTypeId;

    return {
      typeId,
      qualityId,
      shortCode: `${qualityId}${typeId}`,
      displayName: formatTrainerIntervalSymbol(typeId, qualityId)
    };
  }

  return null;
}

/**
 * Validates a user's interval submission against the accepted interval identities for the question.
 */
export function validateTrainerIntervalAnswer(
  userInput: string,
  acceptedIdentities: TrainerIntervalIdentity[]
): {
  isCorrect: boolean;
  parsed: ReturnType<typeof parseTrainerIntervalSymbol>;
  matchedIdentity?: TrainerIntervalIdentity;
} {
  const parsed = parseTrainerIntervalSymbol(userInput);
  if (!parsed) {
    return { isCorrect: false, parsed: null };
  }

  for (const id of acceptedIdentities) {
    if (id.typeId === parsed.typeId && id.qualityId === parsed.qualityId) {
      return {
        isCorrect: true,
        parsed,
        matchedIdentity: id
      };
    }
  }

  return {
    isCorrect: false,
    parsed
  };
}

/**
 * Maps any chord role code (e.g. 'R', 'm2', 'b9', 'M2', 'M9', 'm3', 'M3', 'P4', 'P11', 'd5', 'P5', 'A5', 'M6', 'M13', 'd7', 'm7', 'M7')
 * to all accepted 2-Wheel Interval Identities (accepting both Unison P1 and Octave P8 for 'R', and both simple and compound forms for 9th/11th/13th).
 */
export function resolveAcceptedIntervalIdentitiesForRoleCode(
  roleCode: string
): TrainerIntervalIdentity[] {
  const roleSemitoneMap: Record<string, number> = {
    R: 0,
    P1: 0,
    P8: 12,
    m2: 1,
    b9: 13,
    M2: 2,
    M9: 14,
    m3: 3,
    '#9': 15,
    s9: 15,
    M3: 4,
    P4: 5,
    P11: 17,
    d5: 6,
    b5: 6,
    '#11': 18,
    s11: 18,
    P5: 7,
    A5: 8,
    '#5': 8,
    m6: 8,
    b13: 20,
    M6: 9,
    M13: 21,
    d7: 9,
    m7: 10,
    M7: 11
  };
  const semi = roleSemitoneMap[roleCode] ?? 0;
  const baseIds = resolveAcceptedIntervalIdentities(semi);

  // If the chord role is 'R' (Root), accept both Perfect Unison (P1) and Perfect Octave (P8)
  if (roleCode === 'R' || semi === 0 || semi === 12) {
    const combined = [
      ...resolveAcceptedIntervalIdentities(0),
      ...resolveAcceptedIntervalIdentities(12)
    ];
    const dedup: TrainerIntervalIdentity[] = [];
    for (const item of combined) {
      if (!dedup.some(d => d.typeId === item.typeId && d.qualityId === item.qualityId)) {
        dedup.push(item);
      }
    }
    return dedup;
  }

  // Also include compound equivalents for M2/M9, P4/P11, M6/M13
  if (semi < 12 && [1, 2, 3, 5, 6, 8, 9].includes(semi)) {
    const compoundIds = resolveAcceptedIntervalIdentities(semi + 12);
    for (const cid of compoundIds) {
      if (!baseIds.some(d => d.typeId === cid.typeId && d.qualityId === cid.qualityId)) {
        baseIds.push(cid);
      }
    }
  }

  // If roleCode is 'd7', put Diminished 7th (d7) first before Major 6th (M6)
  if (roleCode === 'd7') {
    baseIds.sort((a, b) => (a.shortCode === 'd7' ? -1 : b.shortCode === 'd7' ? 1 : 0));
  }

  return baseIds;
}

/**
 * Maps a semitone offset (mod 12) to its canonical CSS role badge class for fretboard illumination.
 */
export function cssRoleFromSemitones(semitones: number): string {
  const mod = ((Math.round(semitones) % 12) + 12) % 12;
  switch (mod) {
    case 0:
      return 'R';
    case 1:
      return 'm2';
    case 2:
      return 'M2';
    case 3:
      return 'm3';
    case 4:
      return 'M3';
    case 5:
      return 'P4';
    case 6:
      return 'd5';
    case 7:
      return 'P5';
    case 8:
      return 'm6';
    case 9:
      return 'M6';
    case 10:
      return 'm7';
    case 11:
      return 'M7';
    default:
      return 'R';
  }
}

/**
 * Builds a contextual `revealMusicalObject` for Interval / Dyad questions so that when an answer is revealed,
 * the fretboard diagram illuminates all instances of the requested interval notes (or the band chord + interval tones)
 * across the entire neck.
 */
export function createIntervalRevealMusicalObject(params: {
  nodeAPitchClass: number;
  nodeBPitchClass: number;
  semitones: number;
  bandChordRoot?: string | null;
  bandChordQuality?: string | null;
  label?: string;
}): {
  contains: (cellData: NoteCellData) => string | number;
  name?: string;
} {
  const { nodeAPitchClass, nodeBPitchClass, semitones, bandChordRoot, bandChordQuality, label } = params;
  const pcA = ((nodeAPitchClass % 12) + 12) % 12;
  const pcB = ((nodeBPitchClass % 12) + 12) % 12;
  const roleB = pcB === pcA ? 'P8' : cssRoleFromSemitones(semitones);

  if (bandChordRoot && bandChordQuality) {
    const bandChord = new Chord(bandChordRoot, bandChordQuality, 'any');
    const rootPc = Note.pitchClassFromName(bandChordRoot);
    return {
      name: label || `${bandChordRoot} ${bandChordQuality}`,
      contains: (cellData: NoteCellData) => {
        if (!cellData?.note) return 0;
        const pc = cellData.note.getPitchClass();
        if (pc === pcA) return pc === rootPc ? 'R' : cssRoleFromSemitones(pc - rootPc);
        if (pc === pcB) return cssRoleFromSemitones(pc - rootPc);
        return bandChord.contains(cellData) || 0;
      }
    };
  }

  return {
    name: label || 'Interval Reveal',
    contains: (cellData: NoteCellData) => {
      if (!cellData?.note) return 0;
      const pc = cellData.note.getPitchClass();
      if (pc === pcA) return 'R';
      if (pc === pcB) return roleB;
      return 0;
    }
  };
}

/**
 * Builds a contextual `revealMusicalObject` for a Chord (either from a Chord instance, a chordTypeKey, or an array of semitone intervals from root).
 * Highlights all locations of the chord's tones (R, m3/M3, d5/P5/A5, M6/d7/m7/M7, 9, 11, 13) across the entire fretboard on reveal.
 */
export function createChordRevealMusicalObject(params: {
  rootName: string;
  chordTypeKey?: string;
  intervals?: number[];
  label?: string;
}): {
  contains: (cellData: NoteCellData) => string | number;
  name?: string;
} {
  const { rootName, chordTypeKey, intervals, label } = params;
  const rootPc = Note.pitchClassFromName(rootName);

  if (intervals && intervals.length > 0) {
    const roleByRelPc = new Map<number, string>();
    intervals.forEach(semi => {
      const mod = ((semi % 12) + 12) % 12;
      if (mod === 0) roleByRelPc.set(0, 'R');
      else if (semi === 13) roleByRelPc.set(mod, 'b9');
      else if (semi === 14) roleByRelPc.set(mod, 'M9');
      else if (semi === 15) roleByRelPc.set(mod, 's9');
      else if (semi === 17) roleByRelPc.set(mod, 'P11');
      else if (semi === 18) roleByRelPc.set(mod, 's11');
      else if (semi === 21) roleByRelPc.set(mod, 'M13');
      else if (!roleByRelPc.has(mod)) {
        roleByRelPc.set(mod, cssRoleFromSemitones(mod));
      }
    });
    return {
      name: label || rootName,
      contains: (cellData: NoteCellData) => {
        if (!cellData?.note) return 0;
        const pc = cellData.note.getPitchClass();
        const rel = (((pc - rootPc) % 12) + 12) % 12;
        return roleByRelPc.get(rel) || 0;
      }
    };
  }

  try {
    const chordObj = new Chord(rootName, chordTypeKey || 'M', 'any');
    if (label) chordObj.name = label;
    return chordObj;
  } catch (e) {
    return {
      name: label || rootName,
      contains: (cellData: NoteCellData) => {
        if (!cellData?.note) return 0;
        return cellData.note.getPitchClass() === rootPc ? 'R' : 0;
      }
    };
  }
}

/**
 * Builds a contextual `revealMusicalObject` for Single-Note / Copedent / Sight-Reading questions
 * so all unison/octave locations of the target pitch (and optional open-string reference pitch) illuminate across the neck.
 */
export function createPitchRevealMusicalObject(params: {
  targetPitchClass: number;
  secondaryPitchClass?: number | null;
  label?: string;
}): {
  contains: (cellData: NoteCellData) => string | number;
  name?: string;
} {
  const targetPc = ((params.targetPitchClass % 12) + 12) % 12;
  const secPc =
    params.secondaryPitchClass !== undefined && params.secondaryPitchClass !== null
      ? ((params.secondaryPitchClass % 12) + 12) % 12
      : null;
  const secRole =
    secPc !== null && secPc !== targetPc ? cssRoleFromSemitones(targetPc - secPc) : 'P5';

  return {
    name: params.label || 'Target Pitch Locations',
    contains: (cellData: NoteCellData) => {
      if (!cellData?.note) return 0;
      const pc = cellData.note.getPitchClass();
      if (pc === targetPc) return 'R';
      if (secPc !== null && pc === secPc) return secRole;
      return 0;
    }
  };
}

/**
 * Builds a contextual `revealMusicalObject` for Scale / Mode / Melodic Dictation / Functional Degree questions
 * so the key's scale degrees (with Tonic = 'R' and optional highlighted target degree) illuminate across the neck.
 */
export function createScaleRevealMusicalObject(params: {
  rootPitchClass: number;
  intervals: number[];
  targetPitchClass?: number | null;
  label?: string;
}): {
  contains: (cellData: NoteCellData) => string | number;
  name?: string;
} {
  const rootPc = ((params.rootPitchClass % 12) + 12) % 12;
  const targetPc =
    params.targetPitchClass !== undefined && params.targetPitchClass !== null
      ? ((params.targetPitchClass % 12) + 12) % 12
      : null;
  const allowedRels = new Set(params.intervals.map(s => ((s % 12) + 12) % 12));

  return {
    name: params.label || 'Key / Scale Context',
    contains: (cellData: NoteCellData) => {
      if (!cellData?.note) return 0;
      const pc = cellData.note.getPitchClass();
      const rel = (((pc - rootPc) % 12) + 12) % 12;
      if (pc === rootPc) return 'R';
      if (targetPc !== null && pc === targetPc) return cssRoleFromSemitones(rel);
      if (allowedRels.has(rel)) return cssRoleFromSemitones(rel);
      return 0;
    }
  };
}

export interface GeneratedNameThatIntervalItem {
  signatureKey: string;
  difficulty: TrainerIntervalDifficultyLevel;
  variant: 'dyad' | 'band_chord';
  mechList: string[];
  mechLabel: string;
  centerFret: number;
  nodeA: {
    stringIdx: number;
    fret: number;
    midi: number;
    noteName: string;
    noteNameWithOctave: string;
    roleLabel?: string;
  };
  nodeB: {
    stringIdx: number;
    fret: number;
    midi: number;
    noteName: string;
    noteNameWithOctave: string;
    roleLabel?: string;
  };
  semitones: number;
  targetDisplaySymbol: string;
  acceptedIdentities: TrainerIntervalIdentity[];
  bandChordSymbol: string | null;
  bandChordRoot: string | null;
  bandChordQuality: string | null;
  bandChordNotesData?: (NoteCellData | null)[];
  bandChordMask?: (string | number)[] | null;
  prompt: string;
  explanation: string;
}

/**
 * Generates "Name That Interval" questions specific to the selected neck (`currentNeck`) and `psg` copedent
 * across all 4 progressive difficulty levels and both the pure 2-Node Dyad mode and Band Chord Context variant:
 *
 *  - Difficulty 1: Adjacent strings (`|strA - strB| === 1`) on a single fret (`fretA === fretB`), with or without pedals/levers.
 *  - Difficulty 2: Strings further apart (`|strA - strB| >= 1`), frets within `+/- 3` frets (`|fretA - fretB| <= 3`), remaining within 1 octave (`0 <= semitones <= 12`).
 *  - Difficulty 3: Width of all strings (`1..N`) and `+/- 3` frets (`|fretA - fretB| <= 3`).
 *  - Difficulty 4: Width of all strings (`1..N`) and `+/- 12` frets (`|fretA - fretB| <= 12`).
 *  - Variant (`'band_chord'`): "If the band is playing [X chord], what interval is this?"
 */
export function generateNameThatIntervalCandidates(params: {
  psg: PedalSteelGuitar;
  currentNeck: NeckType;
  difficulty: TrainerIntervalDifficultyLevel;
  variantMode?: 'both' | 'dyad' | 'band_chord';
  maxFret: number;
}): GeneratedNameThatIntervalItem[] {
  const {
    psg,
    currentNeck,
    difficulty,
    variantMode = 'both',
    maxFret
  } = params;

  const numStrings = psg.notes.length;
  const copedentFp = computeCopedentFingerprint(psg, currentNeck);

  // All 4 difficulty levels use the active copedent's Open state AND active Pedals/Knee Levers
  const mechCombos = buildValidCopedentMechCombos(psg, {
    includeOpen: true,
    includeSingle: true,
    includePairs: difficulty >= 2,
    maxSingles: 8,
    maxPairs: 6
  });

  const anchorFrets =
    maxFret > 12
      ? [0, 2, 3, 5, 7, 8, 10, 12, 15]
      : [0, 1, 3, 5, 7, 8, 10, 12];

  // Candidate string pairs (sA < sB so String sA is higher string number / lower index)
  const stringPairs: Array<[number, number]> = [];
  if (difficulty === 1) {
    // Difficulty 1: Strictly adjacent strings (|sA - sB| === 1)
    for (let s = 0; s < numStrings - 1; s++) {
      stringPairs.push([s, s + 1]);
    }
  } else if (difficulty === 2) {
    // Difficulty 2: Strings further apart (|sA - sB| >= 2, plus adjacent when fret offset != 0)
    for (let sA = 0; sA < numStrings; sA++) {
      for (let sB = sA + 2; sB <= Math.min(numStrings - 1, sA + 5); sB++) {
        stringPairs.push([sA, sB]);
      }
    }
    for (let s = 0; s < numStrings - 1; s++) {
      stringPairs.push([s, s + 1]);
    }
  } else {
    // Difficulty 3 & 4: Width of ALL strings across the entire neck
    for (let sA = 0; sA < numStrings; sA++) {
      for (let sB = sA + 1; sB < numStrings; sB++) {
        stringPairs.push([sA, sB]);
      }
    }
  }

  // Fret offsets (fretB - fretA) allowed per difficulty level
  const fretDeltas: number[] =
    difficulty === 1
      ? [0]
      : difficulty === 2 || difficulty === 3
      ? [0, 1, -1, 2, -2, 3, -3]
      : [0, 2, -2, 4, -4, 5, -5, 7, -7, 9, -9, 12, -12];

  const bandQualities: Array<{
    minDifficulty: 1 | 2 | 3 | 4;
    suffix: string;
    chordTypeKey: string;
    rolesMap: Record<number, string>;
  }> = [
    {
      minDifficulty: 1,
      suffix: 'Maj',
      chordTypeKey: 'M',
      rolesMap: {
        0: 'Root',
        2: 'Major 9th (2nd)',
        4: 'Major 3rd',
        5: 'Perfect 11th (4th)',
        7: 'Perfect 5th',
        9: 'Major 6th',
        11: 'Major 7th'
      }
    },
    {
      minDifficulty: 1,
      suffix: 'm',
      chordTypeKey: 'm',
      rolesMap: {
        0: 'Root',
        2: 'Major 9th (2nd)',
        3: 'Minor 3rd (♭3)',
        5: 'Perfect 11th (4th)',
        7: 'Perfect 5th',
        8: 'Minor 6th (♭6)',
        10: 'Minor 7th (♭7)'
      }
    },
    {
      minDifficulty: 2,
      suffix: '7',
      chordTypeKey: 'dom7',
      rolesMap: {
        0: 'Root',
        2: 'Major 9th (2nd)',
        4: 'Major 3rd',
        6: '♭5 / ♯11',
        7: 'Perfect 5th',
        9: '13th (6th)',
        10: 'Minor 7th (♭7)'
      }
    },
    {
      minDifficulty: 3,
      suffix: 'm7',
      chordTypeKey: 'm7',
      rolesMap: {
        0: 'Root',
        2: 'Major 9th (2nd)',
        3: 'Minor 3rd (♭3)',
        5: 'Perfect 11th (4th)',
        7: 'Perfect 5th',
        9: '13th (6th)',
        10: 'Minor 7th (♭7)'
      }
    },
    {
      minDifficulty: 3,
      suffix: 'Maj7',
      chordTypeKey: 'M7',
      rolesMap: {
        0: 'Root',
        2: 'Major 9th (2nd)',
        4: 'Major 3rd',
        6: '♯11 (Lydian)',
        7: 'Perfect 5th',
        9: '13th (6th)',
        11: 'Major 7th'
      }
    }
  ];

  const dyadItems: GeneratedNameThatIntervalItem[] = [];
  const bandItems: GeneratedNameThatIntervalItem[] = [];
  const seenSignatures = new Set<string>();

  if (variantMode === 'both' || variantMode === 'dyad') {
    for (const fretA of anchorFrets) {
      for (const combo of mechCombos) {
        const tempPsg = psg.getCopy();
        const actMap: Record<string, boolean> = {};
        combo.forEach(m => {
          actMap[m] = true;
        });
        tempPsg.applyActuatedState(actMap);
        const mechLabel =
          combo.length > 0
            ? combo.map(m => m.replace('_Half', ' ½').replace('_Full', ' Full')).join(' + ')
            : 'Open';

        for (const [sA, sB] of stringPairs) {
          // If pedals/levers are engaged, require EVERY engaged pedal/lever to actually alter one of the 2 target strings
          if (
            combo.length > 0 &&
            !combo.every(
              m => (psg.pedals[m]?.[sA] || 0) !== 0 || (psg.pedals[m]?.[sB] || 0) !== 0
            )
          ) {
            continue;
          }

          for (const dFret of fretDeltas) {
            const fretB = fretA + dFret;
            if (fretB < 0 || fretB > Math.max(12, maxFret)) continue;

            // In Difficulty 2, if strings are adjacent, require a non-zero fret offset so it's distinct from Difficulty 1
            if (difficulty === 2 && Math.abs(sA - sB) === 1 && dFret === 0) {
              continue;
            }

            const cellA = tempPsg.getNoteAt(sA, fretA);
            const cellB = tempPsg.getNoteAt(sB, fretB);
            if (!cellA.note || !cellB.note) continue;

            const midiA = cellA.note.num;
            const midiB = cellB.note.num;
            const semitones = Math.abs(midiA - midiB);

            // Pedagogical interval span bounds per level:
            // Lv 1 & 2: <= 12 semitones; Lv 3: <= 21 semitones (m9..M13); Lv 4: <= 24 semitones (up to P15)
            const maxSpan = difficulty <= 2 ? 12 : difficulty === 3 ? 21 : 24;
            if (semitones > maxSpan) continue;

            const accepted = resolveAcceptedIntervalIdentities(semitones);
            const primaryIdentity = accepted[0];
            const centerFret = Math.round((fretA + fretB) / 2);

            const lowerCell = midiA <= midiB ? cellA : cellB;
            const keyRoot = normalizeCanonicalRoot(lowerCell.note!.getName(false), 'M');
            const nodeA = {
              stringIdx: sA,
              fret: fretA,
              midi: midiA,
              noteName: spellPitchClassForKey(midiA % 12, keyRoot, 'M'),
              noteNameWithOctave: spellMidiForKey(midiA, keyRoot, 'M', true)
            };
            const nodeB = {
              stringIdx: sB,
              fret: fretB,
              midi: midiB,
              noteName: spellPitchClassForKey(midiB % 12, keyRoot, 'M'),
              noteNameWithOctave: spellMidiForKey(midiB, keyRoot, 'M', true)
            };

            const lowerNode = midiA <= midiB ? nodeA : nodeB;
            const upperNode = midiA <= midiB ? nodeB : nodeA;

            const sigKey = `name-that-interval:${copedentFp}:dyad:lv${difficulty}:S${sA + 1}F${fretA}_S${sB + 1}F${fretB}:${mechLabel}`;
            if (!seenSignatures.has(sigKey)) {
              seenSignatures.add(sigKey);
              const altText =
                accepted.length > 1
                  ? ` (Also accepted: ${accepted
                      .slice(1)
                      .map(a => a.displayName)
                      .join(' / ')})`
                  : '';

              dyadItems.push({
                signatureKey: sigKey,
                difficulty,
                variant: 'dyad',
                mechList: combo,
                mechLabel,
                centerFret,
                nodeA,
                nodeB,
                semitones,
                targetDisplaySymbol: primaryIdentity.displayName,
                acceptedIdentities: accepted,
                bandChordSymbol: null,
                bandChordRoot: null,
                bandChordQuality: null,
                prompt: `Name Interval: ${
                  fretA === fretB
                    ? `S${sA + 1}·${sB + 1} @ Fret ${fretA}`
                    : `S${sA + 1}@Fr ${fretA} · S${sB + 1}@Fr ${fretB}`
                } (${mechLabel})`,
                explanation: `On ${currentNeck.toUpperCase()} (${mechLabel}), String ${lowerNode.stringIdx + 1}@Fret ${lowerNode.fret} (${lowerNode.noteNameWithOctave}) to String ${upperNode.stringIdx + 1}@Fret ${upperNode.fret} (${upperNode.noteNameWithOctave}) spans ${semitones} semitone${semitones === 1 ? '' : 's'} → ${primaryIdentity.displayName}${altText}.`
              });
            }
          }
        }
      }
    }
  }

  // 2. Clean Single-Target "Interval Over Band Chord" Generator
  // Only displays ONE steel note (`nodeB`) and ONLY engages pedals/levers affecting `nodeB.stringIdx`.
  // Band Chord Root uses canonical music spelling (never A#m7 / D# Maj / G# Maj).
  if (variantMode === 'both' || variantMode === 'band_chord') {
    const allowedBandQualities = bandQualities.filter(bq => bq.minDifficulty <= difficulty);
    const bandFrets = anchorFrets.slice(0, 6);
    const bandCombos = mechCombos.slice(0, difficulty === 1 ? 4 : 8);

    for (let fIdx = 0; fIdx < bandFrets.length; fIdx++) {
      const targetFret = bandFrets[fIdx];
      for (const combo of bandCombos) {
        const tempPsg = psg.getCopy();
        const actMap: Record<string, boolean> = {};
        combo.forEach(m => {
          actMap[m] = true;
        });
        tempPsg.applyActuatedState(actMap);
        const mechLabel =
          combo.length > 0
            ? combo.map(m => m.replace('_Half', ' ½').replace('_Full', ' Full')).join(' + ')
            : 'Open';

        for (let sTarget = 0; sTarget < numStrings; sTarget++) {
          // Strict Pedal Relevance Rule: EVERY engaged pedal/lever MUST pull this exact target string!
          if (combo.length > 0 && !combo.every(m => (psg.pedals[m]?.[sTarget] || 0) !== 0)) {
            continue;
          }

          const cell = tempPsg.getNoteAt(sTarget, targetFret);
          if (!cell.note) continue;
          const targetMidi = cell.note.num;
          const targetPc = cell.note.getPitchClass();

          const bq = allowedBandQualities[(fIdx + sTarget + combo.length) % allowedBandQualities.length];
          const rawRoot = CANONICAL_KEY_ROOTS[(fIdx * 5 + sTarget * 7 + combo.length * 3) % CANONICAL_KEY_ROOTS.length];
          const bandRootName = normalizeCanonicalRoot(rawRoot, bq.chordTypeKey);
          const bandRootPc = Note.pitchClassFromName(bandRootName);

          // Ensure interval spans naturally above the Band Bass: simple (0..12) on Lv 1-2, compound (13..21) on Lv 3-4 upper strings
          const baseMod = (((targetPc - bandRootPc) % 12) + 12) % 12;
          const useCompound = difficulty >= 3 && sTarget <= Math.floor(numStrings / 2) && baseMod > 0 && baseMod <= 9;
          const semitones = useCompound ? baseMod + 12 : baseMod;
          if (semitones > 21) continue;

          // Compute Band Root MIDI cleanly `semitones` below `targetMidi`
          const bandRootMidi = targetMidi - semitones;
          const targetNoteName = spellPitchClassForKey(targetPc, bandRootName, bq.chordTypeKey);
          const targetNoteWithOct = spellMidiForKey(targetMidi, bandRootName, bq.chordTypeKey, true);
          const bandRootWithOct = spellMidiForKey(bandRootMidi, bandRootName, bq.chordTypeKey, true);

          const accepted = resolveAcceptedIntervalIdentities(semitones);
          const primaryIdentity = accepted[0];
          const bandChordSymbol = `${bandRootName} ${bq.suffix}`;
          const roleInBand = bq.rolesMap[baseMod] || primaryIdentity.displayName;
          const sigKey = `name-that-interval:${copedentFp}:band:${bandChordSymbol}:lv${difficulty}:S${sTarget + 1}F${targetFret}:${mechLabel}`;
          if (seenSignatures.has(sigKey)) continue;
          seenSignatures.add(sigKey);

          const notesAtTarget = tempPsg.getNotesAt(targetFret);
          const mask: (string | number)[] = Array(numStrings).fill(0);
          mask[sTarget] = primaryIdentity.shortCode;

          bandItems.push({
            signatureKey: sigKey,
            difficulty,
            variant: 'band_chord',
            mechList: combo,
            mechLabel,
            centerFret: targetFret,
            nodeA: {
              stringIdx: -1,
              fret: -1,
              midi: bandRootMidi,
              noteName: bandRootName,
              noteNameWithOctave: bandRootWithOct,
              roleLabel: `Band Root (${bandRootName})`
            },
            nodeB: {
              stringIdx: sTarget,
              fret: targetFret,
              midi: targetMidi,
              noteName: targetNoteName,
              noteNameWithOctave: targetNoteWithOct,
              roleLabel: roleInBand
            },
            semitones,
            targetDisplaySymbol: primaryIdentity.displayName,
            acceptedIdentities: accepted,
            bandChordSymbol,
            bandChordRoot: bandRootName,
            bandChordQuality: bq.chordTypeKey,
            bandChordNotesData: notesAtTarget,
            bandChordMask: mask,
            prompt: `Band [${bandChordSymbol}]: Steel Note S${sTarget + 1} @ Fret ${targetFret} (${mechLabel})`,
            explanation: `Over the band's [ ${bandChordSymbol} ] chord (${bandRootName} root), your steel note on String ${sTarget + 1} @ Fret ${targetFret} (${mechLabel}) sounds ${targetNoteWithOct} (${semitones} semitones above ${bandRootWithOct}) → ${primaryIdentity.displayName}.`
          });
        }
      }
    }
  }

  if (variantMode === 'dyad') return dyadItems;
  if (variantMode === 'band_chord') return bandItems;

  // Interleave Dyad items and Band Chord Context items so both appear naturally when variantMode === 'both'
  const interleaved: GeneratedNameThatIntervalItem[] = [];
  const maxLen = Math.max(dyadItems.length, bandItems.length);
  for (let i = 0; i < maxLen; i++) {
    if (i < dyadItems.length) interleaved.push(dyadItems[i]);
    if (i < bandItems.length && i % 2 === 0) interleaved.push(bandItems[i]);
  }
  return interleaved;
}

// ============================================================================
// APPLIED STEEL: "CHORD INPUT" (CONSTRUCT CHORD ON NECK ENGINE)
// ============================================================================

export type TrainerChordInputDifficultyLevel = 1 | 2 | 3;

export interface GeneratedChordInputItem {
  signatureKey: string;
  difficulty: TrainerChordInputDifficultyLevel;
  targetRoot: string;
  targetQuality: TrainerChordQualityId;
  targetDisplaySymbol: string;
  targetStringIndices: number[] | null;
  canonicalGrip: GripCandidate;
  prompt: string;
  subPrompt: string;
  explanation: string;
}

/**
 * Generates verified playable "Chord Input (Construct Chord on Neck)" prompts for the active neck and copedent:
 *  - Level 1 (Easy): Major ('Maj') & Minor ('m') triads across all 12 roots; any valid 3- or 4-string grip at any fret.
 *  - Level 2 (Medium): 4-Note Chords ('Maj7', '7', 'm7', '6', 'm6', 'm7b5', 'dim7'); 50% any valid grip, 50% on a verified playable 3- or 4-string group.
 *  - Level 3 (Advanced): Extended & Altered Chords ('9', 'Maj9', 'm9', '13', '6/9', '7sus4', '7alt') on a verified playable 3- or 4-string group.
 */
export function generateChordInputCandidates(params: {
  psg: PedalSteelGuitar;
  currentNeck: NeckType;
  difficulty: TrainerChordInputDifficultyLevel;
  maxFret: number;
}): GeneratedChordInputItem[] {
  const { psg, currentNeck, difficulty, maxFret } = params;
  const numStrings = psg.notes.length;
  const copedentFp = computeCopedentFingerprint(psg, currentNeck);

  const mechCombos = buildValidCopedentMechCombos(psg, {
    includeOpen: true,
    includeSingle: true,
    includePairs: difficulty >= 2,
    maxSingles: 10,
    maxPairs: 8
  });

  const validStringSets = VIABLE_GRIP_STRING_SETS.filter(set =>
    set.every(s => s < numStrings)
  );

  const fretsToScan = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter(
    f => f <= Math.max(12, maxFret)
  );

  const qualityPool: TrainerChordQualityId[] =
    difficulty === 1
      ? ['Maj', 'm']
      : difficulty === 2
      ? ['Maj7', '7', 'm7', '6', 'm6', 'm7b5', 'dim7']
      : ['9', 'Maj9', 'm9', '13', '6/9', '7sus4', '7alt'];

  const results: GeneratedChordInputItem[] = [];
  const seenSignatures = new Set<string>();
  let itemCounter = 0;

  for (const qualId of qualityPool) {
    const qualSpec = ALL_TRAINER_QUALITY_SPECS[qualId];
    for (const rootEntry of CIRCLE_OF_FIFTHS_ROOTS) {
      const canonicalRoot = normalizeCanonicalRoot(rootEntry.root, qualId);
      const rootPc = rootEntry.pitchClass;
      const displaySymbol = formatTrainerChordSymbol(canonicalRoot, qualId);

      // Collect up to 6 playable grips across varied frets & pedal combos so Chord Input spans the neck
      const playableMatches: Array<{
        fret: number;
        combo: string[];
        mechLabel: string;
        strSet: number[];
        grip: GripCandidate;
        noteNamesSummary: string;
      }> = [];

      for (const fret of fretsToScan) {
        if (playableMatches.length >= 6) break;
        for (const combo of mechCombos) {
          if (playableMatches.length >= 6) break;
          const tempPsg = psg.getCopy();
          const actMap: Record<string, boolean> = {};
          combo.forEach(m => {
            actMap[m] = true;
          });
          tempPsg.applyActuatedState(actMap);
          const notesAtFret = tempPsg.getNotesAt(fret);
          const mechLabel =
            combo.length > 0
              ? combo.map(m => m.replace('_Half', ' ½').replace('_Full', ' Full')).join(' + ')
              : 'Open';

          for (const strSet of validStringSets) {
            if (difficulty >= 2 && strSet.length < 3) continue;
            if (
              combo.length > 0 &&
              !combo.every(m => strSet.some(sIdx => (psg.pedals[m]?.[sIdx] || 0) !== 0))
            ) {
              continue;
            }

            const cellEntries = strSet
              .map(sIdx => ({ sIdx, cell: notesAtFret[sIdx] }))
              .filter(e => Boolean(e.cell?.note));
            if (cellEntries.length !== strSet.length) continue;

            const pitchClasses = Array.from(
              new Set(cellEntries.map(e => e.cell!.note!.getPitchClass()))
            );
            if (pitchClasses.length < 3) continue;

            const relPcs = pitchClasses.map(pc => (((pc - rootPc) % 12) + 12) % 12);
            if (!relPcs.every(r => qualSpec.intervals.includes(r))) continue;

            // Check required tones (for 4-string grabs of extended chords, allow rootless if 3rd, 7th/6th, and extension are present, or require all requiredTones)
            const hitsAllRequired = qualSpec.requiredTones.every(req => relPcs.includes(req));
            const hitsRootlessExtended =
              difficulty === 3 &&
              qualSpec.requiredTones.filter(req => req !== 0).every(req => relPcs.includes(req));
            if (!hitsAllRequired && !hitsRootlessExtended) continue;

            const stringsMask: (string | number)[] = Array(numStrings).fill(0);
            const stringFrets: (number | null)[] = Array(numStrings).fill(null);
            let lowestMidi = 999;
            let bassStringIdx = strSet[strSet.length - 1];

            cellEntries.forEach(({ sIdx, cell }) => {
              const pc = cell!.note!.getPitchClass();
              stringsMask[sIdx] = intervalLabelFromRoot(rootPc, pc, qualId);
              stringFrets[sIdx] = fret;
              if (cell!.note!.num < lowestMidi) {
                lowestMidi = cell!.note!.num;
                bassStringIdx = sIdx;
              }
            });

            const chordObj = new Chord(canonicalRoot, qualSpec.chordTypeKey, 'any');
            chordObj.name = displaySymbol;

            const grip: GripCandidate = {
              fret,
              isSlant: false,
              mechList: combo,
              mechLabel,
              strings: stringsMask,
              stringFrets,
              bassStringIdx,
              notesData: notesAtFret,
              chord: chordObj
            };

            const noteNamesSummary = cellEntries
              .map(
                e =>
                  `S${e.sIdx + 1}:${spellPitchClassForKey(
                    e.cell!.note!.getPitchClass(),
                    canonicalRoot,
                    qualId
                  )}(${stringsMask[e.sIdx]})`
              )
              .join(' · ');

            playableMatches.push({
              fret,
              combo,
              mechLabel,
              strSet,
              grip,
              noteNamesSummary
            });
            break;
          }
        }
      }

      const foundGrip =
        playableMatches.length > 0
          ? playableMatches[itemCounter % playableMatches.length]
          : null;

      if (!foundGrip) continue;

      const enforceTargetStrings =
        difficulty === 1
          ? false
          : difficulty === 2
          ? itemCounter % 2 === 1
          : true;
      itemCounter++;

      const targetStringIndices = enforceTargetStrings ? foundGrip.strSet : null;
      const strGroupLabel = foundGrip.strSet.map(s => s + 1).join(' · ');
      const sigKey = `chord-input:${copedentFp}:lv${difficulty}:${canonicalRoot}:${qualId}:${
        targetStringIndices ? `S${foundGrip.strSet.join('-')}` : 'any'
      }`;
      if (seenSignatures.has(sigKey)) continue;
      seenSignatures.add(sigKey);

      const prompt = targetStringIndices
        ? `Build ${displaySymbol} on S${strGroupLabel.replace(/\s*·\s*/g, '·')}`
        : `Build ${displaySymbol} (${currentNeck.toUpperCase()} Grip)`;

      const subPrompt = targetStringIndices
        ? `Click cells on Strings ${strGroupLabel} (or click a Fret Header) and engage any needed Pedals/Levers to voice ${displaySymbol}.`
        : `Click 3 or more strings on the neck (or click a Fret Header) and engage any needed Pedals/Levers to voice ${displaySymbol} at any fret.`;

      const explanation = `Canonical ${currentNeck.toUpperCase()} Grip for ${displaySymbol}: Fret ${
        foundGrip.fret
      } (${foundGrip.mechLabel}) on Strings ${strGroupLabel} → ${foundGrip.noteNamesSummary}.`;

      results.push({
        signatureKey: sigKey,
        difficulty,
        targetRoot: canonicalRoot,
        targetQuality: qualId,
        targetDisplaySymbol: displaySymbol,
        targetStringIndices,
        canonicalGrip: foundGrip.grip,
        prompt,
        subPrompt,
        explanation
      });
    }
  }

  return results;
}

/**
 * Validates a user's interactive Chord Input submission (`selectedCells` mapping `stringIdx -> fret` + `engagedMechs`)
 * against the target chord root, quality, and optional target string group.
 */
export function validateChordInputSubmission(params: {
  psg: PedalSteelGuitar;
  selectedCells: Record<number, number>;
  engagedMechs: string[];
  targetRoot: string;
  targetQuality: TrainerChordQualityId;
  targetStringIndices?: number[] | null;
}): {
  isCorrect: boolean;
  userSummary: string;
  matchedRolesByString: Record<number, string>;
  failureReason?: string;
} {
  const {
    psg,
    selectedCells,
    engagedMechs,
    targetRoot,
    targetQuality,
    targetStringIndices
  } = params;

  const pickedStrings = Object.keys(selectedCells)
    .map(Number)
    .filter(s => selectedCells[s] !== undefined && selectedCells[s] !== null)
    .sort((a, b) => a - b);

  if (pickedStrings.length < 3) {
    return {
      isCorrect: false,
      userSummary: 'Incomplete grip (< 3 strings)',
      matchedRolesByString: {},
      failureReason: 'Select at least 3 strings on the fretboard before submitting.'
    };
  }

  if (targetStringIndices && targetStringIndices.length > 0) {
    const reqSorted = [...targetStringIndices].sort((a, b) => a - b);
    const matchesTargetSet =
      pickedStrings.length === reqSorted.length &&
      pickedStrings.every((s, idx) => s === reqSorted[idx]);
    if (!matchesTargetSet) {
      return {
        isCorrect: false,
        userSummary: `Strings ${pickedStrings.map(s => s + 1).join('·')}`,
        matchedRolesByString: {},
        failureReason: `This prompt requires Strings ${reqSorted.map(s => s + 1).join(' · ')}, but you selected Strings ${pickedStrings.map(s => s + 1).join(' · ')}.`
      };
    }
  }

  const tempPsg = psg.getCopy();
  const actMap: Record<string, boolean> = {};
  engagedMechs.forEach(m => {
    actMap[m] = true;
  });
  tempPsg.applyActuatedState(actMap);

  const rootPc = Note.pitchClassFromName(targetRoot);
  const qualSpec = ALL_TRAINER_QUALITY_SPECS[targetQuality] || ALL_TRAINER_QUALITY_SPECS.Maj;

  const matchedRolesByString: Record<number, string> = {};
  const soundingNotes: { sIdx: number; fret: number; noteName: string; pc: number; relPc: number }[] = [];

  for (const sIdx of pickedStrings) {
    const fret = selectedCells[sIdx];
    const cell = tempPsg.getNoteAt(sIdx, fret);
    if (!cell?.note) continue;
    const pc = cell.note.getPitchClass();
    const relPc = (((pc - rootPc) % 12) + 12) % 12;
    const role = intervalLabelFromRoot(rootPc, pc, targetQuality);
    matchedRolesByString[sIdx] = role;
    soundingNotes.push({
      sIdx,
      fret,
      noteName: cell.note.getName(),
      pc,
      relPc
    });
  }

  const mechSummary = engagedMechs.length > 0 ? engagedMechs.join('+') : 'Open';
  const userSummary = `${soundingNotes
    .map(n => `S${n.sIdx + 1}@Fret ${n.fret}(${n.noteName})`)
    .join(' · ')} [${mechSummary}]`;

  const nonChordTones = soundingNotes.filter(n => !qualSpec.intervals.includes(n.relPc));
  if (nonChordTones.length > 0) {
    return {
      isCorrect: false,
      userSummary,
      matchedRolesByString,
      failureReason: `Non-chord tone(s) sounding: ${nonChordTones
        .map(n => `S${n.sIdx + 1} (${n.noteName})`)
        .join(', ')} do not belong to ${formatTrainerChordSymbol(targetRoot, targetQuality)}.`
    };
  }

  const presentRelPcs = new Set(soundingNotes.map(n => n.relPc));
  if (presentRelPcs.size < 3) {
    return {
      isCorrect: false,
      userSummary,
      matchedRolesByString,
      failureReason: 'Your grip only voices 2 distinct pitch classes; at least 3 distinct chord tones are required.'
    };
  }

  const hitsAllRequired = qualSpec.requiredTones.every(req => presentRelPcs.has(req));
  const hitsRootlessExtended =
    ['9', 'Maj9', 'm9', '13', '6/9', '7alt'].includes(targetQuality) &&
    qualSpec.requiredTones.filter(req => req !== 0).every(req => presentRelPcs.has(req));

  if (!hitsAllRequired && !hitsRootlessExtended) {
    return {
      isCorrect: false,
      userSummary,
      matchedRolesByString,
      failureReason: `Missing essential chord tone(s) for ${formatTrainerChordSymbol(targetRoot, targetQuality)}.`
    };
  }

  return {
    isCorrect: true,
    userSummary,
    matchedRolesByString
  };
}

// ============================================================================
// SINGLE-NOTE TWO-WHEEL SELECTOR ENGINE (NOTE NAME + ACCIDENTAL WHEELS)
// ============================================================================

export type TrainerNoteLetterId = 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'B';
export type TrainerAccidentalId = 'nat' | '#' | 'b' | '##' | 'bb';

export interface TrainerNoteLetterWheelItem {
  id: TrainerNoteLetterId;
  wheelLabel: string;
  baseSemitone: number;
  angleDeg: number;
}

export interface TrainerAccidentalWheelItem {
  id: TrainerAccidentalId;
  wheelLabel: string;
  shortLabel: string;
  fullName: string;
  asciiSuffix: string;
  prettySuffix: string;
  semitoneOffset: number;
  angleDeg: number;
}

export const NOTE_LETTER_WHEEL_ITEMS: TrainerNoteLetterWheelItem[] = [
  { id: 'C', wheelLabel: 'C', baseSemitone: 0, angleDeg: 0 },
  { id: 'D', wheelLabel: 'D', baseSemitone: 2, angleDeg: 360 / 7 },
  { id: 'E', wheelLabel: 'E', baseSemitone: 4, angleDeg: (360 / 7) * 2 },
  { id: 'F', wheelLabel: 'F', baseSemitone: 5, angleDeg: (360 / 7) * 3 },
  { id: 'G', wheelLabel: 'G', baseSemitone: 7, angleDeg: (360 / 7) * 4 },
  { id: 'A', wheelLabel: 'A', baseSemitone: 9, angleDeg: (360 / 7) * 5 },
  { id: 'B', wheelLabel: 'B', baseSemitone: 11, angleDeg: (360 / 7) * 6 }
];

export const NOTE_ACCIDENTAL_WHEEL_ITEMS: TrainerAccidentalWheelItem[] = [
  {
    id: 'nat',
    wheelLabel: '♮',
    shortLabel: '♮ Nat',
    fullName: 'Natural',
    asciiSuffix: '',
    prettySuffix: '',
    semitoneOffset: 0,
    angleDeg: 0
  },
  {
    id: '#',
    wheelLabel: '♯',
    shortLabel: '♯ Sharp',
    fullName: 'Sharp',
    asciiSuffix: '#',
    prettySuffix: '♯',
    semitoneOffset: 1,
    angleDeg: 72
  },
  {
    id: '##',
    wheelLabel: '𝄪',
    shortLabel: '𝄪 Dbl ♯',
    fullName: 'Double Sharp',
    asciiSuffix: '##',
    prettySuffix: '♯♯',
    semitoneOffset: 2,
    angleDeg: 144
  },
  {
    id: 'bb',
    wheelLabel: '𝄫',
    shortLabel: '𝄫 Dbl ♭',
    fullName: 'Double Flat',
    asciiSuffix: 'bb',
    prettySuffix: '♭♭',
    semitoneOffset: -2,
    angleDeg: 216
  },
  {
    id: 'b',
    wheelLabel: '♭',
    shortLabel: '♭ Flat',
    fullName: 'Flat',
    asciiSuffix: 'b',
    prettySuffix: '♭',
    semitoneOffset: -1,
    angleDeg: 288
  }
];

export function formatTrainerNoteSymbol(
  letter: TrainerNoteLetterId,
  accidental: TrainerAccidentalId,
  pretty = false
): string {
  const accSpec =
    NOTE_ACCIDENTAL_WHEEL_ITEMS.find(a => a.id === accidental) ||
    NOTE_ACCIDENTAL_WHEEL_ITEMS[0];
  return `${letter}${pretty ? accSpec.prettySuffix : accSpec.asciiSuffix}`;
}

export function parseTrainerNoteSymbol(rawInput: string): {
  letter: TrainerNoteLetterId;
  accidental: TrainerAccidentalId;
  pitchClass: number;
  canonicalSymbol: string;
  prettySymbol: string;
} | null {
  const trimmed = (rawInput || '').trim().replace(/\d+$/, '').trim();
  if (!trimmed) return null;

  const match = trimmed.match(/^([A-Ga-g])\s*(.*)$/);
  if (!match) return null;

  const letter = match[1].toUpperCase() as TrainerNoteLetterId;
  const letterSpec = NOTE_LETTER_WHEEL_ITEMS.find(l => l.id === letter);
  if (!letterSpec) return null;

  const rest = (match[2] || '').trim();
  const restLower = rest.toLowerCase();

  let accidental: TrainerAccidentalId = 'nat';
  if (
    rest === '' ||
    rest === '♮' ||
    restLower === 'nat' ||
    restLower === 'natural'
  ) {
    accidental = 'nat';
  } else if (
    rest === '##' ||
    rest === '♯♯' ||
    rest === '𝄪' ||
    restLower === 'x' ||
    restLower === 'doublesharp' ||
    restLower === 'dblsharp'
  ) {
    accidental = '##';
  } else if (
    rest === 'bb' ||
    rest === '♭♭' ||
    rest === '𝄫' ||
    restLower === 'doubleflat' ||
    restLower === 'dblflat'
  ) {
    accidental = 'bb';
  } else if (rest === '#' || rest === '♯' || restLower === 'sharp' || restLower === 's') {
    accidental = '#';
  } else if (rest === 'b' || rest === '♭' || restLower === 'flat' || restLower === 'f') {
    accidental = 'b';
  } else {
    return null;
  }

  const accSpec =
    NOTE_ACCIDENTAL_WHEEL_ITEMS.find(a => a.id === accidental) ||
    NOTE_ACCIDENTAL_WHEEL_ITEMS[0];
  const pitchClass = (((letterSpec.baseSemitone + accSpec.semitoneOffset) % 12) + 12) % 12;

  return {
    letter,
    accidental,
    pitchClass,
    canonicalSymbol: `${letter}${accSpec.asciiSuffix}`,
    prettySymbol: `${letter}${accSpec.prettySuffix}`
  };
}

export function validateTrainerSingleNoteAnswer(
  userInput: string,
  expectedAnswer: string,
  options: { requireExactSpelling?: boolean } = {}
): {
  isCorrect: boolean;
  parsed: ReturnType<typeof parseTrainerNoteSymbol>;
  expectedParsed: ReturnType<typeof parseTrainerNoteSymbol>;
} {
  const { requireExactSpelling = false } = options;
  const parsed = parseTrainerNoteSymbol(userInput);
  const expectedParsed = parseTrainerNoteSymbol(expectedAnswer);

  if (!parsed || !expectedParsed) {
    return { isCorrect: false, parsed, expectedParsed };
  }

  if (requireExactSpelling) {
    return {
      isCorrect:
        parsed.letter === expectedParsed.letter &&
        parsed.accidental === expectedParsed.accidental,
      parsed,
      expectedParsed
    };
  }

  return {
    isCorrect: parsed.pitchClass === expectedParsed.pitchClass,
    parsed,
    expectedParsed
  };
}

// ============================================================================
// STAFF-TO-TAB SIGHT-READING MULTI-POSITION VALIDATION ENGINE
// ============================================================================

export interface StaffSightreadPositionMatch {
  stringIdx: number;
  fret: number;
  mech: string | null;
  label: string;
  midi: number;
}

/**
 * Finds all valid (stringIdx, fret, mech) positions on the active PedalSteelGuitar
 * that produce the exact `targetMidi` pitch.
 */
export function findAllFretboardPositionsForMidi(
  psg: PedalSteelGuitar,
  targetMidi: number,
  maxFret = 24,
  includeSingleMechs = false
): StaffSightreadPositionMatch[] {
  const matches: StaffSightreadPositionMatch[] = [];
  const numStrings = psg.notes.length;
  const openPsg = psg.getCopy();
  openPsg.applyActuatedState({});

  for (let sIdx = 0; sIdx < numStrings; sIdx++) {
    for (let f = 0; f <= maxFret; f++) {
      const cell = openPsg.getNoteAt(sIdx, f);
      if (cell.note && cell.note.num === targetMidi) {
        matches.push({
          stringIdx: sIdx,
          fret: f,
          mech: null,
          label: `String ${sIdx + 1} • Fret ${f} (Open)`,
          midi: targetMidi
        });
      }
    }
  }

  if (includeSingleMechs) {
    const activeMechs = psg.allMechanisms.filter(m => psg.pedals[m]?.some(v => v !== 0));
    for (const mech of activeMechs) {
      const mechPsg = psg.getCopy();
      mechPsg.applyActuatedState({ [mech]: true });
      const cleanMech = mech.replace('_Half', ' ½').replace('_Full', ' Full');
      for (let sIdx = 0; sIdx < numStrings; sIdx++) {
        if ((psg.pedals[mech]?.[sIdx] || 0) === 0) continue;
        for (let f = 0; f <= maxFret; f++) {
          const cell = mechPsg.getNoteAt(sIdx, f);
          if (cell.note && cell.note.num === targetMidi) {
            matches.push({
              stringIdx: sIdx,
              fret: f,
              mech,
              label: `String ${sIdx + 1} • Fret ${f} (+${cleanMech})`,
              midi: targetMidi
            });
          }
        }
      }
    }
  }

  return matches;
}

/**
 * Parses a Staff Sight-Read option label such as:
 * - "String 4 • Fret 0 (Open)"
 * - "String 5 • Fret 2 (Open)"
 * - "String 4 • Fret 0 (+P7)"
 * - "String 2 • Fret 0 (+RKR ½)"
 */
export function parseStaffSightreadPositionLabel(
  label: string,
  psg?: PedalSteelGuitar
): { stringIdx: number; fret: number; mechs: string[] } | null {
  const m = (label || '').trim().match(/^String\s+(\d+)\s*[•·-]\s*Fret\s+(\d+)\s*(?:\(([^)]+)\))?/i);
  if (!m) return null;
  const stringIdx = parseInt(m[1], 10) - 1;
  const fret = parseInt(m[2], 10);
  if (!Number.isFinite(stringIdx) || stringIdx < 0 || !Number.isFinite(fret) || fret < 0) {
    return null;
  }

  const paren = (m[3] || '').trim();
  if (!paren || /^open$/i.test(paren)) {
    return { stringIdx, fret, mechs: [] };
  }

  const rawTokens = paren
    .replace(/^\+/, '')
    .split('+')
    .map(t => t.trim())
    .filter(Boolean);

  const resolvedMechs = rawTokens.map(tok => {
    const normalized = tok.replace(/\s+½$/, '_Half').replace(/\s+Full$/, '_Full');
    if (psg && !psg.pedals[normalized]) {
      if (psg.pedals[`${normalized}_Full`]) return `${normalized}_Full`;
    }
    return normalized;
  });

  return { stringIdx, fret, mechs: resolvedMechs };
}

/**
 * Validates any user submission (either a Fretboard cell click `(clickedStringIdx, clickedFret)`
 * or a multiple-choice option label `selectedOptionLabel`) for Staff-to-Tab Sight-Reading.
 * Any fretboard position or option that produces the requested engraved staff note (`targetMidi`)
 * is validated as CORRECT.
 */
export function validateStaffSightreadSubmission(params: {
  psg: PedalSteelGuitar;
  targetMidi: number;
  clickedStringIdx?: number;
  clickedFret?: number;
  engagedMechs?: string[];
  selectedOptionLabel?: string;
  canonicalAnswerLabel?: string;
}): {
  isCorrect: boolean;
  userChoiceLabel: string;
  soundedMidi: number | null;
  openSoundedMidi: number | null;
} {
  const {
    psg,
    targetMidi,
    clickedStringIdx,
    clickedFret,
    engagedMechs = [],
    selectedOptionLabel,
    canonicalAnswerLabel
  } = params;

  // Case 1: Multiple-choice option button clicked
  if (selectedOptionLabel !== undefined) {
    if (canonicalAnswerLabel && selectedOptionLabel === canonicalAnswerLabel) {
      return {
        isCorrect: true,
        userChoiceLabel: selectedOptionLabel,
        soundedMidi: targetMidi,
        openSoundedMidi: targetMidi
      };
    }
    const parsedOpt = parseStaffSightreadPositionLabel(selectedOptionLabel, psg);
    if (!parsedOpt) {
      return {
        isCorrect: false,
        userChoiceLabel: selectedOptionLabel,
        soundedMidi: null,
        openSoundedMidi: null
      };
    }
    const optPsg = psg.getCopy();
    const actMap: Record<string, boolean> = {};
    parsedOpt.mechs.forEach(m => {
      actMap[m] = true;
    });
    optPsg.applyActuatedState(actMap);
    const cell = optPsg.getNoteAt(parsedOpt.stringIdx, parsedOpt.fret);
    const soundedMidi = cell.note?.num ?? null;
    const isCorrect = soundedMidi === targetMidi;
    return {
      isCorrect,
      userChoiceLabel: selectedOptionLabel,
      soundedMidi,
      openSoundedMidi: cell.openFretNote?.num ?? null
    };
  }

  // Case 2: Direct Fretboard cell click (clickedStringIdx, clickedFret)
  if (clickedStringIdx !== undefined && clickedFret !== undefined) {
    const activePsg = psg.getCopy();
    const actMap: Record<string, boolean> = {};
    engagedMechs.forEach(m => {
      actMap[m] = true;
    });
    activePsg.applyActuatedState(actMap);
    const activeCell = activePsg.getNoteAt(clickedStringIdx, clickedFret);
    const soundedMidi = activeCell.note?.num ?? null;

    const openPsg = psg.getCopy();
    openPsg.applyActuatedState({});
    const openCell = openPsg.getNoteAt(clickedStringIdx, clickedFret);
    const openSoundedMidi = openCell.note?.num ?? null;

    const matchesWithEngaged = soundedMidi === targetMidi;
    const matchesOpen = openSoundedMidi === targetMidi;
    const isCorrect = matchesWithEngaged || matchesOpen;

    // Build accurate user choice label reflecting how the note was achieved
    const effectiveMechs =
      matchesWithEngaged && engagedMechs.length > 0 && (!matchesOpen || engagedMechs.some(m => (psg.pedals[m]?.[clickedStringIdx] || 0) !== 0))
        ? engagedMechs
        : matchesOpen
        ? []
        : engagedMechs;

    const mechSuffix =
      effectiveMechs.length > 0
        ? ` (+${effectiveMechs.map(m => m.replace('_Half', ' ½').replace('_Full', ' Full')).join('+')})`
        : ' (Open)';
    const userChoiceLabel = `String ${clickedStringIdx + 1} • Fret ${clickedFret}${mechSuffix}`;

    return {
      isCorrect,
      userChoiceLabel,
      soundedMidi: matchesWithEngaged ? soundedMidi : openSoundedMidi,
      openSoundedMidi
    };
  }

  return {
    isCorrect: false,
    userChoiceLabel: '',
    soundedMidi: null,
    openSoundedMidi: null
  };
}

// ============================================================================
// STATEFUL ANTI-REPEAT COOLDOWN QUEUE & FISHER-YATES DECK (P1.4)
// ============================================================================

export interface QuestionHistoryState<T = any> {
  lastSignature: string | null;
  recentQueue: string[];
  recentSignatures?: string[];
  maxCooldown?: number;
  deck: T[];
}

export function getQuestionSignatureKey(q: any): string {
  if (!q) return '';
  return String(
    q.signatureKey ||
      q.promptSignature ||
      q.id ||
      `${q.moduleId || q.engine || ''}:${q.prompt || q.promptBadge || ''}:${q.answer || q.correctAnswer || ''}`
  );
}

/**
 * Stateful Fisher-Yates deck & sliding anti-repeat cooldown queue (`min(4, pool.length - 1)`).
 * Guarantees that two identical questions are NEVER presented back-to-back as long as `pool.length >= 2`.
 */
export function pickNonRepeatingQuestion<T>(
  pool: T[],
  historyState: QuestionHistoryState<T>
): T | null {
  if (!Array.isArray(pool) || pool.length === 0) return null;
  if (pool.length === 1) {
    const only = pool[0];
    historyState.lastSignature = getQuestionSignatureKey(only);
    return only;
  }

  const cooldownSize = Math.min(4, Math.max(1, pool.length - 1));

  if (!Array.isArray(historyState.deck) || historyState.deck.length === 0) {
    const copy = [...pool];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    // If the top of the new deck (popped from the end) matches `lastSignature`, swap it with another element
    if (
      historyState.lastSignature &&
      getQuestionSignatureKey(copy[copy.length - 1]) === historyState.lastSignature
    ) {
      const swapIdx = copy.findIndex(
        item => getQuestionSignatureKey(item) !== historyState.lastSignature
      );
      if (swapIdx >= 0) {
        const lastIdx = copy.length - 1;
        [copy[lastIdx], copy[swapIdx]] = [copy[swapIdx], copy[lastIdx]];
      }
    }
    historyState.deck = copy;
  }

  if (!Array.isArray(historyState.recentQueue)) {
    historyState.recentQueue = [];
  }

  let candidateIdx = -1;
  for (let i = historyState.deck.length - 1; i >= 0; i--) {
    const sig = getQuestionSignatureKey(historyState.deck[i]);
    if (
      sig !== historyState.lastSignature &&
      !historyState.recentQueue.includes(sig)
    ) {
      candidateIdx = i;
      break;
    }
  }

  // Fallback if all remaining deck items are in recentQueue: still strictly block immediate back-to-back repeat
  if (candidateIdx === -1) {
    for (let i = historyState.deck.length - 1; i >= 0; i--) {
      const sig = getQuestionSignatureKey(historyState.deck[i]);
      if (sig !== historyState.lastSignature) {
        candidateIdx = i;
        break;
      }
    }
  }

  // If the entire remaining deck has the same signature as lastSignature, pick from pool directly
  if (candidateIdx === -1) {
    const nonRepeatFromPool = pool.find(
      item => getQuestionSignatureKey(item) !== historyState.lastSignature
    );
    if (nonRepeatFromPool) {
      const sig = getQuestionSignatureKey(nonRepeatFromPool);
      historyState.lastSignature = sig;
      historyState.recentQueue.push(sig);
      while (historyState.recentQueue.length > cooldownSize) {
        historyState.recentQueue.shift();
      }
      return nonRepeatFromPool;
    }
    candidateIdx = historyState.deck.length - 1;
  }

  const [picked] = historyState.deck.splice(candidateIdx, 1);
  const pickedSig = getQuestionSignatureKey(picked);
  historyState.lastSignature = pickedSig;
  historyState.recentQueue.push(pickedSig);
  while (historyState.recentQueue.length > cooldownSize) {
    historyState.recentQueue.shift();
  }

  return picked;
}




