import { GripCandidate, NeckType, NoteCellData } from '../types/pedalSteel';
import {
  Chord,
  CHROMATIC_FLAT,
  CHROMATIC_SHARP,
  CHROMATIC_SMART,
  Note,
  PedalSteelGuitar
} from './musicTheory';

export type TrainerGripDifficultyLevel = 1 | 2 | 3;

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
    requiredTones: [0, 4, 9],
    displaySuffix: '6'
  },
  m6: {
    id: 'm6',
    wheelLabel: 'm6',
    chordTypeKey: 'm6',
    intervals: [0, 3, 7, 9],
    requiredTones: [0, 3, 9],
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
      'aug'
    ];
    return ids.map(id => ALL_TRAINER_QUALITY_SPECS[id]);
  }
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
    restLower === '7sus4' ||
    restLower === '7sus' ||
    restLower === '9sus4' ||
    restLower === '9sus' ||
    restLower === '11' ||
    restLower === 'g11'
  ) {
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
    const rootName =
      CIRCLE_OF_FIFTHS_ROOTS.find(r => r.pitchClass === normPc)?.root ||
      CHROMATIC_SMART[normPc] ||
      CHROMATIC_SHARP[normPc];
    identities.push({
      root: rootName,
      rootPc: normPc,
      quality: qual,
      displaySymbol: formatTrainerChordSymbol(rootName, qual)
    });
  };

  // 1. Maj6 <-> relative m7 equivalence (e.g. C6 {C,E,G,A} === Am7 {A,C,E,G})
  if (primaryQuality === '6' && pcSet.has((primaryPc + 9) % 12)) {
    addIdentity(primaryPc + 9, 'm7');
  }
  if (primaryQuality === 'm7' && pcSet.has((primaryPc + 3) % 12) && pcSet.has((primaryPc + 7) % 12)) {
    addIdentity(primaryPc + 3, '6');
  }

  // 2. m6 <-> m7b5 equivalence (e.g. Cm6 {C,Eb,G,A} === Am7b5 {A,C,Eb,G})
  if (primaryQuality === 'm6' && pcSet.has((primaryPc + 9) % 12)) {
    addIdentity(primaryPc + 9, 'm7b5');
  }
  if (primaryQuality === 'm7b5' && pcSet.has((primaryPc + 3) % 12) && pcSet.has((primaryPc + 6) % 12)) {
    addIdentity(primaryPc + 3, 'm6');
  }

  // 3. Symmetrical dim7 (every minor 3rd is a valid root)
  if (primaryQuality === 'dim7') {
    addIdentity(primaryPc + 3, 'dim7');
    addIdentity(primaryPc + 6, 'dim7');
    addIdentity(primaryPc + 9, 'dim7');
  }

  // 4. Symmetrical aug triad (every major 3rd is a valid root)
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
 * Generates viable, physically playable 3- and 4-string chord grip prompts on the active neck
 * across Difficulty Levels 1 (Basic), 2 (Intermediate), and 3 (Advanced + Implied Bass Voicings).
 */
export function generateGripChordIdCandidates(params: {
  psg: PedalSteelGuitar;
  currentNeck: NeckType;
  difficulty: TrainerGripDifficultyLevel;
  maxFret: number;
}): GeneratedGripChordIdItem[] {
  const { psg, difficulty, maxFret } = params;
  const numStrings = psg.notes.length;
  const rawActiveMechs = psg.allMechanisms.filter(m => psg.pedals[m]?.some(v => v !== 0));

  // Build valid pedal/lever combinations for the active difficulty tier
  const mechCombos: string[][] = [[]]; // Always include Open
  if (difficulty >= 2) {
    rawActiveMechs.slice(0, 8).forEach(m => mechCombos.push([m]));
    const pairs = [
      ['A', 'B'],
      ['B', 'C'],
      ['A', 'LKL'],
      ['A', 'LKR'],
      ['B', 'LKR'],
      ['B', 'RKL'],
      ['P5', 'P6'],
      ['P6', 'P7']
    ];
    pairs.forEach(pair => {
      if (pair.every(m => rawActiveMechs.includes(m))) {
        mechCombos.push(pair);
      }
    });
  }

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

        // 1. Direct On-Neck Grips (Levels 1, 2, 3)
        for (const qualSpec of allowedQualities) {
          for (const rootEntry of CIRCLE_OF_FIFTHS_ROOTS) {
            const rootPc = rootEntry.pitchClass;
            const relPcs = pitchClasses.map(pc => (((pc - rootPc) % 12) + 12) % 12);

            // Every sounding note must belong to the chord's interval formula
            if (!relPcs.every(r => qualSpec.intervals.includes(r))) continue;
            // All required tones of the quality must be present
            if (!qualSpec.requiredTones.every(req => relPcs.includes(req))) continue;

            // For 4-note qualities in Level 2/3, require 4 distinct pitch classes if the chord has 4 required tones
            if (qualSpec.intervals.length >= 4 && pitchClasses.length < 3) continue;

            const sigKey = `grip-chord-id:direct:F${fret}:${mechLabel}:S${strSet.join('-')}:${rootEntry.root}:${qualSpec.id}`;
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
              primaryRoot: rootEntry.root,
              primaryQuality: qualSpec.id,
              soundingPitchClasses: pitchClasses,
              bassRootNote: null
            });

            const chordObj = new Chord(rootEntry.root, qualSpec.chordTypeKey, 'any');
            chordObj.name = formatTrainerChordSymbol(rootEntry.root, qualSpec.id);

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
              .map(e => `${e.cell!.note!.getName()} (${stringsMask[e.sIdx]})`)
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
              targetRoot: rootEntry.root,
              targetQuality: qualSpec.id,
              targetDisplaySymbol: formatTrainerChordSymbol(rootEntry.root, qualSpec.id),
              bassRootNote: null,
              bassMidi: null,
              upperStructureName: null,
              acceptedIdentities: accepted,
              grip,
              prompt: `Name the ${strSet.length}-String Grip at Fret ${fret} (${mechLabel} · S${strLabel})`,
              explanation: `Strings ${strLabel} at Fret ${fret} (${mechLabel}) voice ${noteNamesSummary} → ${formatTrainerChordSymbol(
                rootEntry.root,
                qualSpec.id
              )}${altNames}.`
            });
          }
        }

        // 2. Level 3 Implied Rootless Upper-Structure Voicings Over External Bass Player Root
        if (difficulty === 3) {
          // Check classic pedal steel upper-structure pockets over a Bass Player root:
          // - Minor triad (1, b3, 5) a Major 3rd above Bass -> Maj7 (e.g., Em over C = CMaj7)
          // - Minor 7th (1, b3, 5, b7) a Major 3rd above Bass -> Maj9 (e.g., Am7 over F = FMaj9)
          // - Half-diminished m7b5 a Major 3rd above Bass -> Dom9 (e.g., Bm7b5 over G = G9)
          // - Major 6th a Perfect 5th above Bass -> Maj9 (e.g., G6 over C = CMaj9)
          // - Minor 7th a Perfect 5th above Bass -> 7sus4 / 9sus4 (e.g., Dm7 over G = G7sus4)
          // - Dominant 7th a Major 2nd above Bass -> 13 / 9 (e.g., A7/G over F -> F7alt or G9)
          // - Major triad a Whole Step below Bass -> 7sus4 (e.g., F Maj over G = G7sus4)
          const impliedTemplates: {
            bassIntervalBelowUpperRoot: number;
            upperRequiredPcs: number[];
            upperSuffix: string;
            impliedQuality: TrainerChordQualityId;
          }[] = [
            {
              bassIntervalBelowUpperRoot: 4, // Upper root is M3 above bass (e.g. Em over C = CMaj7)
              upperRequiredPcs: [0, 3, 7],
              upperSuffix: 'm',
              impliedQuality: 'Maj7'
            },
            {
              bassIntervalBelowUpperRoot: 4, // Upper root is M3 above bass (e.g. Am7 over F = FMaj9)
              upperRequiredPcs: [0, 3, 7, 10],
              upperSuffix: 'm7',
              impliedQuality: 'Maj9'
            },
            {
              bassIntervalBelowUpperRoot: 4, // Upper root is M3 above bass (e.g. Bm7b5 over G = G9)
              upperRequiredPcs: [0, 3, 6, 10],
              upperSuffix: 'm7b5',
              impliedQuality: '9'
            },
            {
              bassIntervalBelowUpperRoot: 10, // Upper root is b7 above bass (e.g. F Maj over G = G7sus4)
              upperRequiredPcs: [0, 4, 7],
              upperSuffix: 'Maj',
              impliedQuality: '7sus4'
            },
            {
              bassIntervalBelowUpperRoot: 2, // Upper root is M2 above bass (e.g. Dm6 over C = C6/9 or G9)
              upperRequiredPcs: [0, 3, 7, 10],
              upperSuffix: 'm7',
              impliedQuality: 'm9'
            },
            {
              bassIntervalBelowUpperRoot: 4, // Upper root is M3 above bass (e.g. E7b5/G#dim over C = C7alt)
              upperRequiredPcs: [0, 3, 6, 9],
              upperSuffix: 'dim7',
              impliedQuality: '7alt'
            }
          ];

          for (const upperRootEntry of CIRCLE_OF_FIFTHS_ROOTS) {
            const upperPc = upperRootEntry.pitchClass;
            const relToUpper = pitchClasses.map(pc => (((pc - upperPc) % 12) + 12) % 12);

            for (const tmpl of impliedTemplates) {
              if (relToUpper.length !== tmpl.upperRequiredPcs.length) continue;
              if (!tmpl.upperRequiredPcs.every(req => relToUpper.includes(req))) continue;

              const bassPc = (((upperPc - tmpl.bassIntervalBelowUpperRoot) % 12) + 12) % 12;
              // Skip if bassPc is already the root of the upper grip
              if (bassPc === upperPc) continue;

              const bassEntry =
                CIRCLE_OF_FIFTHS_ROOTS.find(r => r.pitchClass === bassPc) ||
                CIRCLE_OF_FIFTHS_ROOTS[0];
              const bassRootNote = bassEntry.root;
              const bassMidi = 36 + bassPc; // Low bass register (C2..B2)

              const sigKey = `grip-chord-id:bass:F${fret}:${mechLabel}:S${strSet.join('-')}:Bass${bassRootNote}:${tmpl.impliedQuality}`;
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
              const upperName = `${upperRootEntry.root}${tmpl.upperSuffix}`;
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
                .map(e => `${e.cell!.note!.getName()} (${stringsMask[e.sIdx]})`)
                .join(', ');

              results.push({
                signatureKey: sigKey,
                fret,
                stringIndices: strSet,
                mechList: combo,
                mechLabel,
                difficulty: 3,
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
                prompt: `Name the Implied Chord at Fret ${fret} (${mechLabel} · S${strLabel}) over 🎸 Bass: ${bassRootNote}`,
                explanation: `Playing a rootless ${upperName} grip on Strings ${strLabel} (${noteNamesSummary}) over a ${bassRootNote} Bass Player Root creates ${targetSymbol}.`
              });
            }
          }
        }
      }
    }
  }

  // If Level 3, balance ~50% direct grips and ~50% implied bass rootless voicings
  if (difficulty === 3) {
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
 * 3- or 4-note grips (`Grip A -> Grip B`) at the same anchor fret `F`.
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

  const mechCombos: string[][] = rawActiveMechs.slice(0, 8).map(m => [m]);
  const multiPairs = [
    ['A', 'B'],
    ['B', 'C'],
    ['A', 'LKL'],
    ['A', 'LKR'],
    ['B', 'LKR'],
    ['P5', 'P6'],
    ['P6', 'P7']
  ];
  multiPairs.forEach(pair => {
    if (pair.every(m => rawActiveMechs.includes(m))) {
      mechCombos.push(pair);
    }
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

        const roles: (string | number)[] = Array(numStrings).fill(0);
        cells.forEach(({ sIdx, cell }) => {
          roles[sIdx] = intervalLabelFromRoot(rootPc, cell!.note!.getPitchClass(), qId);
        });
        return {
          root: rootEntry.root,
          quality: qId,
          displayName: formatTrainerChordSymbol(rootEntry.root, qId),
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
          prompt: `Pivot ${strSet.length}-Note Grip ${startMatch.displayName} → ${targetMatch.displayName} at Fret ${fret} (S${strLabel}): Select Pedals`,
          explanation: `At Fret ${fret} on Strings ${strLabel}, engaging ${cleanMech} pivots the ${strSet.length}-string ${startMatch.displayName} grip into ${targetMatch.displayName}.`,
          options: pivotOptionPool
        });
      }
    }
  }

  return items;
}
