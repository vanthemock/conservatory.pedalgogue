import { NeckType } from '../types/pedalSteel';
import { Note, PedalSteelGuitar, getStepBeatLength, getBeatsPerMeasure } from './musicTheory';

export interface ChromaticDegreeMeta {
  degree: string;
  baseDegreeNum: number; // 1..7
  accidental: '' | 'b' | '#';
  colorHex: string;
  bgSoftHex: string;
  borderHex: string;
  textHex: string;
  romanLabel: string;
  functionalRole: 'Tonic' | 'Subdominant' | 'Dominant' | 'Predominant' | 'Mediant' | 'Secondary Dom' | 'Borrowed';
  steelPivotHint: string;
}

export interface FunctionalChordSuggestion {
  id: string;
  degree: string;
  quality: string;
  bassDegree?: string;
  nnsDisplay: string;
  roman: string;
  romanLabel: string;
  category: 'primary' | 'secondary' | 'borrowed';
  weight: number; // 1..100 likelihood
  probabilityPct: number;
  reason: string;
  steelExecution: string;
  steelPivotTip: string;
}

export interface CadenceMacroPreset {
  id: string;
  name: string;
  subtitle: string;
  category: 'Nashville Studio' | 'Modern Pop/Rock' | 'Western Swing' | 'Modal Tearjerker';
  measures: {
    chords: {
      degree: string;
      quality: string;
      bassDegree?: string;
      diamond?: boolean;
      push?: boolean;
      tieNext?: boolean;
      hashMarks?: number;
      cutOff?: 'none' | 'caret' | 'dot' | 'fermata' | 'tenuto';
    }[];
    boxed?: boolean;
    rhythmPresetId?: string;
    dynamicMark?: 'pp' | 'p' | 'mp' | 'mf' | 'f' | 'ff';
    hairpin?: 'none' | 'cresc' | 'dim';
  }[];
}

export interface BeatBlockSlot {
  chordId: string;
  degree: string;
  quality: string;
  bassDegree?: string;
  startBeat: number; // 1-indexed
  beatCount: number; // e.g. 4, 2, 1
  widthPercent: number;
}

export interface MelodyNoteStep {
  token: string;
  degree: string;
  octaveOffset: -1 | 0 | 1;
  semitonesFromKey: number;
  colorHex: string;
}

export interface EngravedRhythmEvent {
  kind: 'note' | 'rest';
  duration: 'w' | 'h' | 'q' | '8' | '16';
  dotted?: boolean;
  triplet?: boolean;
  beamGroup?: number;
  accent?: 'none' | 'caret' | 'staccato' | 'tenuto' | 'fermata';
  tieNext?: boolean;
}

export interface EngravedRhythmFigurePreset {
  id: string;
  name: string;
  category: 'Straight' | 'Syncopated' | 'Shuffle & Triplet' | 'Stops & Hits' | 'Waltz & Compound';
  timeSig: string;
  boxedDefault: boolean;
  textSummary: string;
  events: EngravedRhythmEvent[];
}

export interface TabRhythmBeamInfo {
  stepIdx: number;
  beamCount: 0 | 1 | 2;
  connectLeft: 0 | 1 | 2;
  connectRight: 0 | 1 | 2;
  tripletPos?: 'start' | 'mid' | 'end' | 'single';
}

export const CHROMATIC_DEGREE_COLORS: Record<number, {
  colorHex: string;
  bgSoftHex: string;
  borderHex: string;
  textHex: string;
}> = {
  1: {
    colorHex: '#ef4444', // Degree 1: Tonic Red
    bgSoftHex: 'rgba(239, 68, 68, 0.18)',
    borderHex: '#f87171',
    textHex: '#fca5a5'
  },
  2: {
    colorHex: '#f97316', // Degree 2: Supertonic Orange
    bgSoftHex: 'rgba(249, 115, 22, 0.18)',
    borderHex: '#fb923c',
    textHex: '#fdba74'
  },
  3: {
    colorHex: '#eab308', // Degree 3: Mediant Gold
    bgSoftHex: 'rgba(234, 179, 8, 0.18)',
    borderHex: '#facc15',
    textHex: '#fef08a'
  },
  4: {
    colorHex: '#10b981', // Degree 4: Subdominant Emerald Green
    bgSoftHex: 'rgba(16, 185, 129, 0.18)',
    borderHex: '#34d399',
    textHex: '#6ee7b7'
  },
  5: {
    colorHex: '#3b82f6', // Degree 5: Dominant Royal Blue
    bgSoftHex: 'rgba(59, 130, 246, 0.20)',
    borderHex: '#60a5fa',
    textHex: '#93c5fd'
  },
  6: {
    colorHex: '#a855f7', // Degree 6: Submediant Purple
    bgSoftHex: 'rgba(168, 85, 247, 0.18)',
    borderHex: '#c084fc',
    textHex: '#d8b4fe'
  },
  7: {
    colorHex: '#ec4899', // Degree 7: Leading Tone Rose/Magenta
    bgSoftHex: 'rgba(236, 72, 153, 0.18)',
    borderHex: '#f472b6',
    textHex: '#f9a8d4'
  }
};

export function getChromaticDegreeMeta(degree: string, quality: string = ''): ChromaticDegreeMeta {
  const clean = (degree || '1').trim();
  if (clean.toUpperCase() === 'NC') {
    return {
      degree: 'NC',
      baseDegreeNum: 1,
      accidental: '',
      colorHex: '#64748b',
      bgSoftHex: 'rgba(100, 116, 139, 0.22)',
      borderHex: '#94a3b8',
      textHex: '#e2e8f0',
      romanLabel: 'N.C.',
      functionalRole: 'Tonic',
      steelPivotHint: 'No Chord — Mute strings / Drum or Vocal break'
    };
  }
  const match = clean.match(/^([b#]?)([1-7])$/);
  const accidental = (match ? match[1] : '') as '' | 'b' | '#';
  const baseDegreeNum = match ? parseInt(match[2], 10) : 1;

  const baseColor = CHROMATIC_DEGREE_COLORS[baseDegreeNum] || CHROMATIC_DEGREE_COLORS[1];
  const isMinor = quality.startsWith('-') || quality.startsWith('m');
  const isDim = quality.includes('°') || quality.includes('ø') || quality.includes('dim') || quality === 'm7b5';
  const isDom = quality === '7' || quality === '9' || quality === '13' || quality === '7b9' || quality === '7sus' || quality === 'dom7' || quality === 'dom9' || quality === 'dom13';

  const romansUpper = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
  const baseRoman = romansUpper[baseDegreeNum - 1] || 'I';
  const casedRoman = isMinor || isDim ? baseRoman.toLowerCase() : baseRoman;
  const qualSuffix =
    quality === '-' || quality === 'm' || quality === 'M'
      ? ''
      : quality === 'dom7'
      ? '7'
      : quality === 'M7'
      ? 'Δ7'
      : quality === 'm7'
      ? '7'
      : quality;
  const romanLabel = `${accidental}${casedRoman}${qualSuffix}`;

  let functionalRole: ChromaticDegreeMeta['functionalRole'] = 'Tonic';
  let steelPivotHint = 'Open Home Fret or Pedals A+B';

  if (accidental !== '' || (baseDegreeNum === 4 && isMinor)) {
    functionalRole = 'Borrowed';
    if (clean === 'b7') {
      steelPivotHint = 'E9: -2 frets Open or +3 frets A+B (Backdoor bVII)';
    } else if (clean === 'b6') {
      steelPivotHint = 'E9: +3 frets A+B or -4 frets Open (Aeolian bVI)';
    } else if (clean === 'b3') {
      steelPivotHint = 'E9: +3 frets Open or Home Fret LKR+B (Chromatic bIII)';
    } else if (baseDegreeNum === 4 && isMinor) {
      steelPivotHint = 'E9: Release A pedal from A+B & engage E-lower (LKR) for minor iv';
    } else {
      steelPivotHint = 'Chromatic modal mixture / passing harmony';
    }
  } else if (
    isDom &&
    (baseDegreeNum === 2 || baseDegreeNum === 3 || baseDegreeNum === 6 || baseDegreeNum === 7 || baseDegreeNum === 1)
  ) {
    functionalRole = 'Secondary Dom';
    if (baseDegreeNum === 2) {
      steelPivotHint = 'V7/V (27): E9 +2 frets Open or Home Fret B+F-lever';
    } else if (baseDegreeNum === 6) {
      steelPivotHint = 'V7/ii (67): E9 Home Fret B + LKR (E-lower)';
    } else if (baseDegreeNum === 3) {
      steelPivotHint = 'V7/vi (37): E9 +4 frets Open or Home Fret A + F-lever';
    } else if (baseDegreeNum === 1) {
      steelPivotHint = 'V7/IV (17): E9 Home Fret LKR (E-lower) or S9 dom7 grab';
    } else {
      steelPivotHint = 'Applied secondary dominant tension';
    }
  } else if (baseDegreeNum === 1) {
    functionalRole = 'Tonic';
    steelPivotHint = 'E9: Open Home Fret or +7 Frets (A + F-lever)';
  } else if (baseDegreeNum === 6) {
    functionalRole = 'Tonic';
    steelPivotHint = 'E9: Engage A Pedal at Home Fret (Relative vi-)';
  } else if (baseDegreeNum === 4) {
    functionalRole = 'Subdominant';
    steelPivotHint = 'E9: Engage A+B Pedals at Home Fret (0-fret bar travel)';
  } else if (baseDegreeNum === 2) {
    functionalRole = 'Predominant';
    steelPivotHint = 'E9: +2 Frets (A+B) or Home Fret A-pedal + E-lower';
  } else if (baseDegreeNum === 5) {
    functionalRole = 'Dominant';
    steelPivotHint = 'E9: +2 Frets (A+B) or Home Fret B + RKR (D-lower)';
  } else if (baseDegreeNum === 3) {
    functionalRole = 'Mediant';
    steelPivotHint = 'E9: +2 Frets A-pedal or Home Fret B+C Pedals';
  } else if (baseDegreeNum === 7) {
    functionalRole = 'Dominant';
    steelPivotHint = 'E9: Home Fret B + LKR rootless V7';
  }

  return {
    degree: clean,
    baseDegreeNum,
    accidental,
    ...baseColor,
    romanLabel,
    functionalRole,
    steelPivotHint
  };
}

const SEMITONE_TO_DEGREE: Record<number, string> = {
  0: '1',
  1: 'b2',
  2: '2',
  3: 'b3',
  4: '3',
  5: '4',
  6: '#4',
  7: '5',
  8: 'b6',
  9: '6',
  10: 'b7',
  11: '7'
};

/**
 * Given any concert chord root (e.g. 'D'), chord type ('m7', 'dom7', 'M'), and song key ('G'),
 * computes the relative Nashville scale degree ('5', '2-7', '4', etc.) and full ChromaticDegreeMeta.
 */
export function getChordDegreeMetaInKey(
  chordRoot: string,
  chordType: string,
  keyRoot: string = 'C'
): ChromaticDegreeMeta {
  const keyPC = Note.pitchClassFromName(keyRoot || 'C');
  const rootPC = Note.pitchClassFromName(chordRoot || 'C');
  const relSemis = ((rootPC - keyPC) % 12 + 12) % 12;
  const deg = SEMITONE_TO_DEGREE[relSemis] || '1';
  const normalizedQual =
    chordType === 'M'
      ? ''
      : chordType === 'm'
      ? '-'
      : chordType === 'dom7'
      ? '7'
      : chordType === 'M7'
      ? 'Δ'
      : chordType === 'm7'
      ? '-7'
      : chordType === 'm6'
      ? '-6'
      : chordType === 'm7b5'
      ? 'ø'
      : chordType === 'dim7'
      ? '°7'
      : chordType;
  return getChromaticDegreeMeta(deg, normalizedQual);
}

export function getFunctionalChordSuggestions(
  currentDegree: string,
  currentQuality: string = ''
): FunctionalChordSuggestion[] {
  const clean = (currentDegree || '1').trim();
  const isMinor = currentQuality.startsWith('-') || currentQuality.startsWith('m');

  const primaryList: Omit<
    FunctionalChordSuggestion,
    'id' | 'category' | 'nnsDisplay' | 'romanLabel' | 'probabilityPct' | 'steelPivotTip'
  >[] = [];

  if (clean === '1' && !isMinor) {
    primaryList.push(
      {
        degree: '4',
        quality: '',
        roman: 'IV',
        weight: 34,
        reason: 'Classic Subdominant Lift (0-fret bar travel with A+B pedals)',
        steelExecution: 'Press A+B at same fret'
      },
      {
        degree: '5',
        quality: '7',
        roman: 'V7',
        weight: 28,
        reason: 'Primary Dominant Tension',
        steelExecution: 'Slide +2 frets w/ A+B or engage B+LKV'
      },
      {
        degree: '6',
        quality: '-',
        roman: 'vi',
        weight: 21,
        reason: 'Relative Minor Prolongation (2 common tones)',
        steelExecution: 'Press A Pedal (or B+C) at same fret'
      },
      {
        degree: '1',
        quality: '',
        bassDegree: '3',
        roman: 'I6',
        weight: 17,
        reason: 'Stepwise Bass Walk-Up to 4',
        steelExecution: 'Pick S7/S10 bass or +4 frets w/ E-lower'
      }
    );
  } else if (clean === '4') {
    primaryList.push(
      {
        degree: '5',
        quality: '7',
        roman: 'V7',
        weight: 38,
        reason: 'Predominant → Dominant Drive (IV → V7)',
        steelExecution: 'Slide +2 frets keeping A+B down'
      },
      {
        degree: '1',
        quality: '',
        roman: 'I',
        weight: 32,
        reason: 'Plagal Resolution (Amen / Country Home Cadence)',
        steelExecution: 'Release A+B pedals smoothly back to Open'
      },
      {
        degree: '1',
        quality: '',
        bassDegree: '5',
        roman: 'I6/4',
        weight: 16,
        reason: 'Cadential 6/4 Suspension before V7',
        steelExecution: 'Release A+B over 5th in bass'
      },
      {
        degree: '2',
        quality: '-7',
        roman: 'ii7',
        weight: 14,
        reason: 'Subdominant Prolongation (IV → ii7 shares 3 notes)',
        steelExecution: 'Release B pedal, keep A pedal down'
      }
    );
  } else if (clean === '5') {
    primaryList.push(
      {
        degree: '1',
        quality: '',
        roman: 'I',
        weight: 56,
        reason: 'Authentic Cadence Resolution (V7 → I)',
        steelExecution: 'Return to Home Fret Open or release B+RKR'
      },
      {
        degree: '6',
        quality: '-',
        roman: 'vi',
        weight: 20,
        reason: 'Deceptive Cadence (V7 → vi emotional turn)',
        steelExecution: 'Resolve to Home Fret with A pedal down'
      },
      {
        degree: '4',
        quality: '',
        roman: 'IV',
        weight: 15,
        reason: 'Blues / Country Retrogression (V7 → IV → I)',
        steelExecution: 'Slide -2 frets keeping A+B engaged'
      },
      {
        degree: '1',
        quality: 'Δ',
        roman: 'Imaj7',
        weight: 9,
        reason: 'Lush Countrypolitan Tonic Maj7 Resolution',
        steelExecution: 'Home Fret + LKL (F-lever) or S4/S5/S7/S9'
      }
    );
  } else if (clean === '6') {
    primaryList.push(
      {
        degree: '4',
        quality: '',
        roman: 'IV',
        weight: 36,
        reason: 'Modern Anthem Axis (vi → IV)',
        steelExecution: 'Add B pedal to existing A pedal at Home Fret'
      },
      {
        degree: '2',
        quality: '-7',
        roman: 'ii7',
        weight: 30,
        reason: 'Circle-of-Fifths Predominant Approach (vi → ii7 → V7)',
        steelExecution: 'Keep A pedal & engage E-lower (LKR)'
      },
      {
        degree: '5',
        quality: '7',
        roman: 'V7',
        weight: 22,
        reason: 'Direct Stepwise Lift to Dominant (vi → V7)',
        steelExecution: 'Switch from A pedal to B+RKR or slide +2f A+B'
      },
      {
        degree: '3',
        quality: '-',
        roman: 'iii',
        weight: 12,
        reason: 'Descending Diatonic Mediant Chain (vi → iii → IV)',
        steelExecution: 'Engage B+C pedals at Home Fret'
      }
    );
  } else if (clean === '2') {
    primaryList.push(
      {
        degree: '5',
        quality: '7',
        roman: 'V7',
        weight: 62,
        reason: 'Classic ii – V Turnaround Engine',
        steelExecution: 'Release A pedal, engage B + RKR or slide to V'
      },
      {
        degree: '1',
        quality: '',
        bassDegree: '3',
        roman: 'I6',
        weight: 21,
        reason: 'Passing Inverted Tonic between ii and IV',
        steelExecution: 'Home Fret Open with S7/S10 bass'
      },
      {
        degree: '4',
        quality: '',
        roman: 'IV',
        weight: 17,
        reason: 'Rising Predominant Lift (ii → IV)',
        steelExecution: 'Engage A+B at Home Fret'
      }
    );
  } else {
    primaryList.push(
      {
        degree: '1',
        quality: '',
        roman: 'I',
        weight: 38,
        reason: 'Return to Tonic Home Center',
        steelExecution: 'Home Fret Open'
      },
      {
        degree: '4',
        quality: '',
        roman: 'IV',
        weight: 32,
        reason: 'Step to Subdominant IV',
        steelExecution: 'Home Fret A+B Pedals'
      },
      {
        degree: '5',
        quality: '7',
        roman: 'V7',
        weight: 30,
        reason: 'Drive to Dominant V7',
        steelExecution: '+2 Frets A+B or Home Fret B+RKR'
      }
    );
  }

  const secondaryList: Omit<
    FunctionalChordSuggestion,
    'id' | 'category' | 'nnsDisplay' | 'romanLabel' | 'probabilityPct' | 'steelPivotTip'
  >[] = [
    {
      degree: '2',
      quality: '7',
      roman: 'V7/V',
      weight: 88,
      reason: 'Secondary Dominant of 5 (Classic Nashville & Swing Turnaround)',
      steelExecution: 'Open +2 frets or F-lever → resolves to 57'
    },
    {
      degree: '1',
      quality: '7',
      roman: 'V7/IV',
      weight: 84,
      reason: 'Secondary Dominant of 4 (Pulls strongly into Chorus IV chord)',
      steelExecution: 'Add E-lower (LKR) or S9 at home fret → resolves to 4 (A+B)'
    },
    {
      degree: '3',
      quality: '7',
      roman: 'V7/vi',
      weight: 76,
      reason: 'Secondary Dominant of 6- (Deceptive/Emotional Lift)',
      steelExecution: '+4 frets Open/LKR → resolves to 6- (A pedal)'
    },
    {
      degree: '6',
      quality: '7',
      roman: 'V7/ii',
      weight: 79,
      reason: 'Secondary Dominant of 2- (Ragtime & Honky-Tonk Turnaround)',
      steelExecution: 'B pedal + LKR (E-lower) at home fret → resolves to 27 or 2-'
    },
    {
      degree: '7',
      quality: '7',
      roman: 'V7/iii',
      weight: 62,
      reason: 'Bright Mediant Turnaround (Bakersfield & Western Swing)',
      steelExecution: '-1 fret Open/LKR → resolves to 3- or 4'
    }
  ];

  const borrowedList: Omit<
    FunctionalChordSuggestion,
    'id' | 'category' | 'nnsDisplay' | 'romanLabel' | 'probabilityPct' | 'steelPivotTip'
  >[] = [
    {
      degree: '4',
      quality: '-',
      roman: 'iv',
      weight: 92,
      reason: 'Minor Plagal Borrowed iv (Classic Pedal Steel Tearjerker Cadence)',
      steelExecution: 'From 4 (A+B), release A and engage LKR (E-lower) → resolves to 1'
    },
    {
      degree: 'b7',
      quality: '',
      roman: 'bVII',
      weight: 85,
      reason: 'Mixolydian / Backdoor bVII Cadence',
      steelExecution: '-2 frets Open or +3 frets A+B → slides up 2 frets to 1'
    },
    {
      degree: 'b6',
      quality: 'Δ',
      roman: 'bVImaj7',
      weight: 78,
      reason: 'Aeolian Borrowed bVI (Epic Cinematic / Country Bridge Lift)',
      steelExecution: '+3 frets A+B or -4 frets Open'
    },
    {
      degree: 'b3',
      quality: '',
      roman: 'bIII',
      weight: 70,
      reason: 'Chromatic Mediant bIII (Southern Rock / Blues Inflection)',
      steelExecution: '+3 frets Open'
    },
    {
      degree: '#4',
      quality: '°7',
      roman: '#iv°7',
      weight: 74,
      reason: 'Passing Diminished 7th Walk-Up from 4 to 1/5',
      steelExecution: 'Slide +1 fret from 4 with LKR → resolves to 1/5'
    }
  ];

  const enrich = (
    item: Omit<
      FunctionalChordSuggestion,
      'id' | 'category' | 'nnsDisplay' | 'romanLabel' | 'probabilityPct' | 'steelPivotTip'
    >,
    id: string,
    category: 'primary' | 'secondary' | 'borrowed'
  ): FunctionalChordSuggestion => ({
    ...item,
    id,
    category,
    nnsDisplay: `${item.degree}${item.quality}${item.bassDegree ? `/${item.bassDegree}` : ''}`,
    romanLabel: item.roman,
    probabilityPct: item.weight,
    steelPivotTip: item.steelExecution
  });

  return [
    ...primaryList.map((item, i) => enrich(item as any, `pri_${i}`, 'primary')),
    ...secondaryList.map((item, i) => enrich(item as any, `sec_${i}`, 'secondary')),
    ...borrowedList.map((item, i) => enrich(item as any, `bor_${i}`, 'borrowed'))
  ];
}

export const CADENCE_MACROS: CadenceMacroPreset[] = [
  {
    id: 'macro_nashville_turn',
    name: '1 – 4 – 1/3 – 57 (Nashville Studio Turnaround)',
    subtitle: 'Classic 4-bar country intro/verse phrase with split-bar push',
    category: 'Nashville Studio',
    measures: [
      { chords: [{ degree: '1', quality: '' }], dynamicMark: 'mp' },
      { chords: [{ degree: '4', quality: '' }] },
      {
        chords: [
          { degree: '1', quality: '', bassDegree: '3', hashMarks: 2 },
          { degree: '5', quality: '7', hashMarks: 2, push: true, tieNext: true }
        ]
      },
      { chords: [{ degree: '1', quality: '', diamond: true }], dynamicMark: 'mf' }
    ]
  },
  {
    id: 'macro_minor_plagal',
    name: '1 – 17 – 4 – 4- (Pedal Steel Tearjerker)',
    subtitle: 'V7/IV lead-in to IV followed by the signature minor iv tearjerker',
    category: 'Modal Tearjerker',
    measures: [
      { chords: [{ degree: '1', quality: '' }], dynamicMark: 'mp' },
      { chords: [{ degree: '1', quality: '7' }], hairpin: 'cresc' },
      { chords: [{ degree: '4', quality: '' }], dynamicMark: 'mf' },
      { chords: [{ degree: '4', quality: '-', diamond: true }], hairpin: 'dim' }
    ]
  },
  {
    id: 'macro_western_swing',
    name: '1 – 67 – 27 – 57 (Western Swing Cycle of 5ths)',
    subtitle: 'Secondary dominant ragtime chain with walking split bars',
    category: 'Western Swing',
    measures: [
      { chords: [{ degree: '1', quality: '6' }] },
      { chords: [{ degree: '6', quality: '7' }] },
      { chords: [{ degree: '2', quality: '7' }] },
      { chords: [{ degree: '5', quality: '7', cutOff: 'caret' }], boxed: true }
    ]
  },
  {
    id: 'macro_modern_axis',
    name: '6- – 4 – 1 – 5 (Modern Crossover Anthem Axis)',
    subtitle: 'Contemporary country/pop chorus cycle starting on relative minor',
    category: 'Modern Pop/Rock',
    measures: [
      { chords: [{ degree: '6', quality: '-' }], dynamicMark: 'mf' },
      { chords: [{ degree: '4', quality: 'add9' }] },
      { chords: [{ degree: '1', quality: '' }] },
      { chords: [{ degree: '5', quality: 'sus', hashMarks: 2 }, { degree: '5', quality: '', hashMarks: 2 }] }
    ]
  }
];

const SHARED_RHYTHM_EVENTS = {
  dottedQuarterEighth: [
    { kind: 'note', duration: 'q', dotted: true },
    { kind: 'note', duration: '8' }
  ] as EngravedRhythmEvent[],
  tripletGroup: (beamGroup: number): EngravedRhythmEvent[] => [
    { kind: 'note', duration: '8', triplet: true, beamGroup },
    { kind: 'note', duration: '8', triplet: true, beamGroup },
    { kind: 'note', duration: '8', triplet: true, beamGroup }
  ]
};

export const ENGRAVED_RHYTHM_PRESETS: EngravedRhythmFigurePreset[] = [
  {
    id: 'r_four_floor',
    name: 'Quarter Pulse (4/4)',
    category: 'Straight',
    timeSig: '4/4',
    boxedDefault: false,
    textSummary: '♩ ♩ ♩ ♩',
    events: [
      { kind: 'note', duration: 'q' },
      { kind: 'note', duration: 'q' },
      { kind: 'note', duration: 'q' },
      { kind: 'note', duration: 'q' }
    ]
  },
  {
    id: 'r_half_pulse',
    name: 'Two-Beat Half Notes',
    category: 'Straight',
    timeSig: '4/4',
    boxedDefault: false,
    textSummary: '𝅗𝅥   𝅗𝅥',
    events: [
      { kind: 'note', duration: 'h' },
      { kind: 'note', duration: 'h' }
    ]
  },
  {
    id: 'r_dotted_q_8',
    name: 'Dotted Quarter + Eighth',
    category: 'Syncopated',
    timeSig: '4/4',
    boxedDefault: true,
    textSummary: '♩.  ♪ ♩  ♩',
    events: [
      ...SHARED_RHYTHM_EVENTS.dottedQuarterEighth,
      { kind: 'note', duration: 'q' },
      { kind: 'note', duration: 'q' }
    ]
  },
  {
    id: 'r_syncopated_push',
    name: 'Syncopated Anticipation (♪ ♩ ♪)',
    category: 'Syncopated',
    timeSig: '4/4',
    boxedDefault: true,
    textSummary: '♩  ♪‿♪  ♩',
    events: [
      { kind: 'note', duration: 'q' },
      { kind: 'note', duration: '8', tieNext: true },
      { kind: 'note', duration: '8' },
      { kind: 'note', duration: 'q' }
    ]
  },
  {
    id: 'r_charleston',
    name: 'Nashville Push & Hold',
    category: 'Syncopated',
    timeSig: '4/4',
    boxedDefault: true,
    textSummary: '♩.  ♪‿𝅗𝅥',
    events: [
      { kind: 'note', duration: 'q', dotted: true },
      { kind: 'note', duration: '8', tieNext: true },
      { kind: 'note', duration: 'h' }
    ]
  },
  {
    id: 'r_eighths_drive',
    name: 'Driving Eighth Beams (♫ ♫)',
    category: 'Straight',
    timeSig: '4/4',
    boxedDefault: false,
    textSummary: '♫ ♫ ♫ ♫',
    events: [
      { kind: 'note', duration: '8', beamGroup: 1 },
      { kind: 'note', duration: '8', beamGroup: 1 },
      { kind: 'note', duration: '8', beamGroup: 1 },
      { kind: 'note', duration: '8', beamGroup: 1 },
      { kind: 'note', duration: '8', beamGroup: 2 },
      { kind: 'note', duration: '8', beamGroup: 2 },
      { kind: 'note', duration: '8', beamGroup: 2 },
      { kind: 'note', duration: '8', beamGroup: 2 }
    ]
  },
  {
    id: 'r_train_beat',
    name: 'Country Train Beat (♬♪ ♬♪)',
    category: 'Straight',
    timeSig: '4/4',
    boxedDefault: true,
    textSummary: '♬♪ ♬♪ ♩ ♩',
    events: [
      { kind: 'note', duration: '16', beamGroup: 1 },
      { kind: 'note', duration: '16', beamGroup: 1 },
      { kind: 'note', duration: '8', beamGroup: 1 },
      { kind: 'note', duration: '16', beamGroup: 2 },
      { kind: 'note', duration: '16', beamGroup: 2 },
      { kind: 'note', duration: '8', beamGroup: 2 },
      { kind: 'note', duration: 'q', accent: 'caret' },
      { kind: 'note', duration: 'q' }
    ]
  },
  {
    id: 'r_dotted8_16',
    name: 'Dotted 8th + 16th Bounce',
    category: 'Shuffle & Triplet',
    timeSig: '4/4',
    boxedDefault: true,
    textSummary: '♪.𝅘𝅥𝅯 ♪.𝅘𝅥𝅯 ♩ ♩',
    events: [
      { kind: 'note', duration: '8', dotted: true, beamGroup: 1 },
      { kind: 'note', duration: '16', beamGroup: 1 },
      { kind: 'note', duration: '8', dotted: true, beamGroup: 2 },
      { kind: 'note', duration: '16', beamGroup: 2 },
      { kind: 'note', duration: 'q' },
      { kind: 'note', duration: 'q' }
    ]
  },
  {
    id: 'r_shuffle_triplet',
    name: 'Swing Triplet Shuffle (3)',
    category: 'Shuffle & Triplet',
    timeSig: '4/4',
    boxedDefault: true,
    textSummary: '[3:♪♪♪] [3:♪♪♪] ♩ ♩',
    events: [
      ...SHARED_RHYTHM_EVENTS.tripletGroup(1),
      ...SHARED_RHYTHM_EVENTS.tripletGroup(2),
      { kind: 'note', duration: 'q' },
      { kind: 'note', duration: 'q' }
    ]
  },
  {
    id: 'r_two_beat_choke',
    name: 'Staccato Hits & Rests (♩▲ 𝄽)',
    category: 'Stops & Hits',
    timeSig: '4/4',
    boxedDefault: true,
    textSummary: '♩▲ 𝄽 ♩▲ 𝄽',
    events: [
      { kind: 'note', duration: 'q', accent: 'caret' },
      { kind: 'rest', duration: 'q' },
      { kind: 'note', duration: 'q', accent: 'caret' },
      { kind: 'rest', duration: 'q' }
    ]
  },
  {
    id: 'r_waltz_34',
    name: '3/4 Waltz Boom-Chick-Chick',
    category: 'Waltz & Compound',
    timeSig: '3/4',
    boxedDefault: false,
    textSummary: '♩ ♫ ♩',
    events: [
      { kind: 'note', duration: 'q', accent: 'tenuto' },
      { kind: 'note', duration: '8', beamGroup: 1 },
      { kind: 'note', duration: '8', beamGroup: 1 },
      { kind: 'note', duration: 'q', accent: 'staccato' }
    ]
  },
  {
    id: 'r_compound_68',
    name: '6/8 Slow Ballad Roll',
    category: 'Waltz & Compound',
    timeSig: '6/8',
    boxedDefault: false,
    textSummary: '♪♪♪ ♪♪♪',
    events: [
      { kind: 'note', duration: '8', beamGroup: 1 },
      { kind: 'note', duration: '8', beamGroup: 1 },
      { kind: 'note', duration: '8', beamGroup: 1 },
      { kind: 'note', duration: '8', beamGroup: 2 },
      { kind: 'note', duration: '8', beamGroup: 2 },
      { kind: 'note', duration: '8', beamGroup: 2 }
    ]
  }
];

export function resolveMeasureRhythmEvents(
  rhythmPresetId?: string,
  rhythmBelow?: string
): EngravedRhythmEvent[] {
  if (rhythmPresetId) {
    const found = ENGRAVED_RHYTHM_PRESETS.find(p => p.id === rhythmPresetId);
    if (found) return found.events;
  }
  if (!rhythmBelow || !rhythmBelow.trim()) return [];
  const trimmed = rhythmBelow.trim();
  const byText = ENGRAVED_RHYTHM_PRESETS.find(
    p => p.textSummary.replace(/\s+/g, ' ') === trimmed.replace(/\s+/g, ' ')
  );
  if (byText) return byText.events;

  if (trimmed.includes('♩.') && trimmed.includes('♪')) {
    return ENGRAVED_RHYTHM_PRESETS.find(p => p.id === 'r_dotted_q_8')!.events;
  }
  if (trimmed.includes('♪‿♪')) {
    return ENGRAVED_RHYTHM_PRESETS.find(p => p.id === 'r_syncopated_push')!.events;
  }
  if (trimmed.includes('𝅗𝅥')) {
    return ENGRAVED_RHYTHM_PRESETS.find(p => p.id === 'r_half_pulse')!.events;
  }
  if (trimmed === '♩   ♩' || trimmed === '♩ ♩') {
    return [
      { kind: 'note', duration: 'q', accent: 'caret' },
      { kind: 'note', duration: 'q', accent: 'caret' }
    ];
  }

  // Fallback parser for custom tokens
  const tokens = trimmed.split(/\s+/).filter(Boolean);
  const events: EngravedRhythmEvent[] = [];
  tokens.forEach((tok, idx) => {
    if (tok.includes('𝄽') || tok.toLowerCase() === 'rest') {
      events.push({ kind: 'rest', duration: 'q' });
    } else if (tok.includes('𝅗𝅥')) {
      events.push({ kind: 'note', duration: 'h', dotted: tok.includes('.') });
    } else if (tok.includes('♫')) {
      events.push(
        { kind: 'note', duration: '8', beamGroup: idx + 1 },
        { kind: 'note', duration: '8', beamGroup: idx + 1 }
      );
    } else if (tok.includes('♬')) {
      events.push(
        { kind: 'note', duration: '16', beamGroup: idx + 1 },
        { kind: 'note', duration: '16', beamGroup: idx + 1 }
      );
    } else if (tok.includes('♪')) {
      events.push({
        kind: 'note',
        duration: '8',
        dotted: tok.includes('.'),
        tieNext: tok.includes('‿')
      });
    } else {
      events.push({
        kind: 'note',
        duration: 'q',
        dotted: tok.includes('.'),
        accent: tok.includes('▲') ? 'caret' : undefined
      });
    }
  });
  return events;
}

export function computeTabRhythmBeams(
  steps: { type: 'note' | 'rest' | 'bar'; duration?: 'w' | 'h' | 'q' | '8' | '16' | string; triplet?: boolean }[]
): TabRhythmBeamInfo[] {
  const result: TabRhythmBeamInfo[] = steps.map((st, idx) => {
    const beamCount: 0 | 1 | 2 =
      st.type === 'note'
        ? st.duration === '16'
          ? 2
          : st.duration === '8'
          ? 1
          : 0
        : 0;
    return {
      stepIdx: idx,
      beamCount,
      connectLeft: 0,
      connectRight: 0
    };
  });

  // Connect adjacent beamable notes (up to groups of 4 within a measure)
  let runLen = 0;
  for (let i = 0; i < steps.length; i++) {
    const cur = result[i];
    if (cur.beamCount === 0) {
      runLen = 0;
      continue;
    }
    runLen++;
    const next = i + 1 < steps.length ? result[i + 1] : null;
    if (next && next.beamCount > 0 && runLen < 4) {
      const shared = Math.min(cur.beamCount, next.beamCount) as 1 | 2;
      cur.connectRight = shared;
      next.connectLeft = shared;
    } else {
      runLen = 0;
    }
  }

  // Compute triplet bracket positions
  let i = 0;
  while (i < steps.length) {
    if (steps[i].type !== 'bar' && steps[i].triplet) {
      let j = i;
      while (j + 1 < steps.length && steps[j + 1].type !== 'bar' && steps[j + 1].triplet && j - i < 2) {
        j++;
      }
      if (j === i) {
        result[i].tripletPos = 'single';
      } else {
        for (let k = i; k <= j; k++) {
          result[k].tripletPos = k === i ? 'start' : k === j ? 'end' : 'mid';
        }
      }
      i = j + 1;
    } else {
      i++;
    }
  }

  return result;
}

export function computeMeasureBeatLayout(
  chords: {
    id: string;
    degree: string;
    quality: string;
    bassDegree?: string;
    hashMarks?: number;
    beatDots?: number;
  }[],
  timeSig: string = '4/4'
): BeatBlockSlot[] {
  const totalBeats = timeSig.includes('3/4') ? 3 : timeSig.includes('2/4') ? 2 : timeSig.includes('6/8') ? 6 : 4;
  if (!chords || chords.length === 0) {
    return [
      {
        chordId: 'empty',
        degree: '1',
        quality: '',
        startBeat: 1,
        beatCount: totalBeats,
        widthPercent: 100
      }
    ];
  }

  if (chords.length === 1) {
    return [
      {
        chordId: chords[0].id,
        degree: chords[0].degree,
        quality: chords[0].quality,
        bassDegree: chords[0].bassDegree,
        startBeat: 1,
        beatCount: totalBeats,
        widthPercent: 100
      }
    ];
  }

  const explicitBeats = chords.map(c => c.hashMarks || c.beatDots || 0);
  const sumExplicit = explicitBeats.reduce((a, b) => a + b, 0);

  let beatsPerChord: number[];
  if (sumExplicit > 0) {
    const remaining = Math.max(0, totalBeats - sumExplicit);
    const unspecifiedCount = explicitBeats.filter(b => b === 0).length;
    const fallbackEach = unspecifiedCount > 0 ? Math.max(1, remaining / unspecifiedCount) : 1;
    beatsPerChord = explicitBeats.map(b => (b > 0 ? b : fallbackEach));
  } else if (chords.length === 2) {
    const half = totalBeats / 2;
    beatsPerChord = [half, totalBeats - half];
  } else if (chords.length === 3) {
    beatsPerChord = totalBeats === 4 ? [2, 1, 1] : [1, 1, 1];
  } else {
    beatsPerChord = chords.map(() => totalBeats / chords.length);
  }

  const totalAssigned = beatsPerChord.reduce((a, b) => a + b, 0) || totalBeats;
  let runningBeat = 1;

  return chords.map((c, idx) => {
    const bc = beatsPerChord[idx];
    const slot: BeatBlockSlot = {
      chordId: c.id,
      degree: c.degree,
      quality: c.quality,
      bassDegree: c.bassDegree,
      startBeat: Number(runningBeat.toFixed(1)),
      beatCount: Number(bc.toFixed(1)),
      widthPercent: Number(((bc / totalAssigned) * 100).toFixed(2))
    };
    runningBeat += bc;
    return slot;
  });
}

const SCALE_DEGREE_SEMITONES: Record<string, number> = {
  '1': 0,
  'b2': 1,
  '2': 2,
  '#2': 3,
  'b3': 3,
  '3': 4,
  '4': 5,
  '#4': 6,
  'b5': 6,
  '5': 7,
  '#5': 8,
  'b6': 8,
  '6': 9,
  'b7': 10,
  '7': 11
};

export function parseMelodyDegreeTokens(melodyString: string): {
  raw: string;
  degree: string;
  octaveOffset: -1 | 0 | 1;
  semitonesFromKey: number;
  colorHex: string;
}[] {
  if (!melodyString || !melodyString.trim()) return [];
  const tokens = melodyString.trim().split(/\s+/).filter(Boolean);
  return tokens.map(raw => {
    const octaveOffset: -1 | 0 | 1 = raw.includes('↓') ? -1 : raw.includes('↑') ? 1 : 0;
    const cleanDeg = raw.replace(/[↓↑]/g, '') || '1';
    const baseSemi = SCALE_DEGREE_SEMITONES[cleanDeg] ?? 0;
    const meta = getChromaticDegreeMeta(cleanDeg, '');
    return {
      raw,
      degree: cleanDeg,
      octaveOffset,
      semitonesFromKey: baseSemi + octaveOffset * 12,
      colorHex: meta.colorHex
    };
  });
}

export interface HistoryStackState<T> {
  past: T[];
  present: T;
  future: T[];
}

export function pushHistoryState<T>(
  stack: HistoryStackState<T>,
  nextPresent: T,
  maxDepth: number = 40
): HistoryStackState<T> {
  const nextPast = [...stack.past, stack.present].slice(-maxDepth);
  return {
    past: nextPast,
    present: nextPresent,
    future: []
  };
}

export function undoHistoryState<T>(stack: HistoryStackState<T>): HistoryStackState<T> {
  if (stack.past.length === 0) return stack;
  const previous = stack.past[stack.past.length - 1];
  const newPast = stack.past.slice(0, stack.past.length - 1);
  return {
    past: newPast,
    present: previous,
    future: [stack.present, ...stack.future]
  };
}

export function redoHistoryState<T>(stack: HistoryStackState<T>): HistoryStackState<T> {
  if (stack.future.length === 0) return stack;
  const next = stack.future[0];
  const newFuture = stack.future.slice(1);
  return {
    past: [...stack.past, stack.present],
    present: next,
    future: newFuture
  };
}

export function formatConcertChordSlot(slot: { root: string; type: string; bass?: string }): string {
  if (String(slot.root || '').toUpperCase() === 'NC') {
    return 'N.C.';
  }
  const qualMap: Record<string, string> = {
    M: '',
    m: 'm',
    dom7: '7',
    M7: 'maj7',
    m7: 'm7',
    '6': '6',
    m6: 'm6',
    m7b5: 'm7b5',
    dim7: 'dim7',
    dom9: '9',
    maj9: 'maj9',
    m9: 'm9',
    dom13: '13',
    maj13: 'maj13',
    '7alt': '7alt',
    sus: 'sus4',
    sus4: 'sus4',
    sus2: 'sus2',
    aug: '+',
    '+': '+'
  };
  const qStr = qualMap[slot.type] !== undefined ? qualMap[slot.type] : slot.type;
  const bassClean =
    slot.bass && slot.bass !== 'any' && slot.bass !== 'R'
      ? `/${slot.bass.replace('note:', '')}`
      : '';
  return `${slot.root}${qStr}${bassClean}`;
}

export interface RhythmFigureStamp {
  id: string;
  label: string;
  category: 'Straight' | 'Syncopated' | 'Subdivision' | 'Articulated' | 'Rests';
  glyphText: string;
  description: string;
  events: EngravedRhythmEvent[];
}

export const RHYTHM_FIGURE_STAMPS: RhythmFigureStamp[] = [
  {
    id: 'r_eighth_flag',
    label: '8th Note (1 Flag)',
    category: 'Subdivision',
    glyphText: '♪',
    description: 'Single eighth note with 1 engraved flag (1/2 beat)',
    events: [{ kind: 'note', duration: '8' }]
  },
  {
    id: 'r_sixteenth_flag',
    label: '16th Note (2 Flags)',
    category: 'Subdivision',
    glyphText: '𝅘𝅥𝅯',
    description: 'Single sixteenth note with 2 engraved flags (1/4 beat)',
    events: [{ kind: 'note', duration: '16' }]
  },
  {
    id: 'r_dotted_q_8th',
    label: 'Dotted Q + 8th Flag',
    category: 'Syncopated',
    glyphText: '♩. ♪',
    description: 'Dotted quarter followed by a single-flagged eighth note',
    events: [...SHARED_RHYTHM_EVENTS.dottedQuarterEighth]
  },
  {
    id: 'r_eighth_pair',
    label: 'Beamed Eighths',
    category: 'Subdivision',
    glyphText: '♫',
    description: 'Connected eighth-note single-beam pair',
    events: [
      { kind: 'note', duration: '8', beamGroup: 1 },
      { kind: 'note', duration: '8', beamGroup: 1 }
    ]
  },
  {
    id: 'r_sixteenth_quad',
    label: '16th Double Beam',
    category: 'Subdivision',
    glyphText: '♬',
    description: 'Four double-beamed sixteenth notes (Train Beat cell)',
    events: [
      { kind: 'note', duration: '16', beamGroup: 1 },
      { kind: 'note', duration: '16', beamGroup: 1 },
      { kind: 'note', duration: '16', beamGroup: 1 },
      { kind: 'note', duration: '16', beamGroup: 1 }
    ]
  },
  {
    id: 'r_gallop_8_16_16',
    label: '8th + Two 16ths',
    category: 'Subdivision',
    glyphText: '♪♬',
    description: 'Country gallop / train-beat subdivision (8th + two 16ths)',
    events: [
      { kind: 'note', duration: '8', beamGroup: 1 },
      { kind: 'note', duration: '16', beamGroup: 1 },
      { kind: 'note', duration: '16', beamGroup: 1 }
    ]
  },
  {
    id: 'r_syncopated_push',
    label: 'Syncopated Push',
    category: 'Syncopated',
    glyphText: '♪ ⁀ ♩ ♪',
    description: 'Eighth-note anticipation tied across the beat',
    events: [
      { kind: 'note', duration: '8' },
      { kind: 'note', duration: 'q', tieNext: true },
      { kind: 'note', duration: '8' }
    ]
  },
  {
    id: 'r_triplet_3',
    label: 'Triplet Bracket (3)',
    category: 'Subdivision',
    glyphText: '[3:♪♪♪]',
    description: 'Three beamed eighth-note triplets with numeral 3',
    events: SHARED_RHYTHM_EVENTS.tripletGroup(1)
  },
  {
    id: 'r_rest_half',
    label: 'Half Rest (2 Beats)',
    category: 'Rests',
    glyphText: '𝄼',
    description: 'Engraved half rest sitting on top of the middle staff line',
    events: [{ kind: 'rest', duration: 'h' }]
  },
  {
    id: 'r_rest_quarter',
    label: 'Quarter Rest (1 Beat)',
    category: 'Rests',
    glyphText: '𝄽',
    description: 'Engraved calligraphic quarter-note rest',
    events: [{ kind: 'rest', duration: 'q' }]
  },
  {
    id: 'r_rest_eighth',
    label: '8th Rest (1 Hook)',
    category: 'Rests',
    glyphText: '𝄾',
    description: 'Engraved eighth-note rest with single hook & bulb',
    events: [{ kind: 'rest', duration: '8' }]
  },
  {
    id: 'r_rest_sixteenth',
    label: '16th Rest (2 Hooks)',
    category: 'Rests',
    glyphText: '𝄿',
    description: 'Engraved sixteenth-note rest with double hooks & bulbs',
    events: [{ kind: 'rest', duration: '16' }]
  },
  {
    id: 'r_two_hits_rest',
    label: 'Hit + Quarter Rest',
    category: 'Articulated',
    glyphText: '♩▲ 𝄽',
    description: 'Accented quarter hit followed by an engraved quarter rest',
    events: [
      { kind: 'note', duration: 'q', accent: 'caret' },
      { kind: 'rest', duration: 'q' }
    ]
  },
  {
    id: 'r_half_hits',
    label: 'Two Half Notes',
    category: 'Straight',
    glyphText: '𝅗𝅥  𝅗𝅥',
    description: 'Two 2-beat half-note pulses (Beats 1 & 3)',
    events: [
      { kind: 'note', duration: 'h' },
      { kind: 'note', duration: 'h' }
    ]
  },
  {
    id: 'r_quarter',
    label: 'Quarter Pulse',
    category: 'Straight',
    glyphText: '♩ ♩ ♩ ♩',
    description: 'Four steady quarter-note beats',
    events: [
      { kind: 'note', duration: 'q' },
      { kind: 'note', duration: 'q' },
      { kind: 'note', duration: 'q' },
      { kind: 'note', duration: 'q' }
    ]
  },
  {
    id: 'r_whole',
    label: 'Whole Note',
    category: 'Straight',
    glyphText: '𝅝',
    description: '4-beat sustained whole note',
    events: [{ kind: 'note', duration: 'w' }]
  }
];

export interface VoiceLeadingRulerStep {
  chordId: string;
  measureId: string;
  measureNum: number;
  measureNumber: number;
  degreeLabel: string;
  degreeDisplay: string;
  romanLabel: string;
  functionalRole: ChromaticDegreeMeta['functionalRole'];
  colorHex: string;
  estimatedFret: number;
  suggestedFret: number;
  fretDelta: number;
  mechSummary: string;
  pivotType: string;
}

export interface VoiceLeadingRulerOptions {
  neck?: NeckType;
  psg?: PedalSteelGuitar | null;
}

/**
 * Derives the open tuning's tonic pitch class (0..11, where C = 0, E = 4)
 * dynamically from the active `PedalSteelGuitar` open strings or neck type.
 */
export function resolveOpenTuningHomePitchClass(
  psg?: PedalSteelGuitar | null,
  neck?: NeckType
): number {
  const stringPcs = (psg?.notes || [])
    .filter((n): n is string => Boolean(n && n.trim().length > 0))
    .map(n => Note.pitchClassFromName(n));

  if (stringPcs.length > 0) {
    const pcCounts = new Array<number>(12).fill(0);
    stringPcs.forEach(pc => {
      pcCounts[pc] += 1;
    });
    const lowestStringPc = stringPcs[stringPcs.length - 1];

    let bestRoot = neck === 'c6' || neck === 'lap' ? 0 : 4;
    let bestScore = -1;

    for (let r = 0; r < 12; r++) {
      const rootCount = pcCounts[r];
      if (rootCount === 0) continue;
      const thirdCount = pcCounts[(r + 4) % 12];
      const fifthCount = pcCounts[(r + 7) % 12];
      const sixthCount = pcCounts[(r + 9) % 12];
      const triadStrings = rootCount + thirdCount + fifthCount;
      const fullTriadBonus = thirdCount > 0 && fifthCount > 0 ? 100 : 0;
      const lowestBonus = lowestStringPc === r ? 4 : 0;
      const score =
        fullTriadBonus +
        triadStrings * 10 +
        rootCount * 5 +
        (sixthCount > 0 ? 2 : 0) +
        lowestBonus;

      if (score > bestScore) {
        bestScore = score;
        bestRoot = r;
      }
    }

    if (bestScore >= 0) return bestRoot;
  }

  return neck === 'c6' || neck === 'lap' ? 0 : 4;
}

function resolveRulerNeckFamily(
  psg?: PedalSteelGuitar | null,
  neck?: NeckType
): 'e9_u12' | 'c6' | 'lap' {
  if (neck === 'lap') return 'lap';
  if (neck === 'c6') return 'c6';
  if (neck === 'e9' || neck === 'u12') return 'e9_u12';

  const mechs = psg?.allMechanisms || [];
  if (psg && mechs.length === 0) return 'lap';
  const hasC6Pedals =
    mechs.includes('P5') || mechs.includes('P6') || mechs.includes('P7');
  const hasE9Pedals =
    mechs.includes('A') || mechs.includes('B') || mechs.includes('P1') || mechs.includes('P2');
  if (hasC6Pedals && !hasE9Pedals) return 'c6';
  return 'e9_u12';
}

export function computeVoiceLeadingRuler(
  input:
    | {
        id: string;
        stampedGrip?: { fret: number; mechLabel?: string } | null;
        chords: { id: string; degree: string; quality: string; bassDegree?: string }[];
      }[]
    | {
        keyRoot?: string;
        rows?: {
          measures?: {
            id: string;
            stampedGrip?: { fret: number; mechLabel?: string } | null;
            chords: { id: string; degree: string; quality: string; bassDegree?: string }[];
          }[];
        }[];
      }
    | null
    | undefined,
  keyRoot?: string,
  options?: VoiceLeadingRulerOptions
): VoiceLeadingRulerStep[] {
  if (!input) return [];

  const resolvedKeyRoot =
    keyRoot || (!Array.isArray(input) && typeof input.keyRoot === 'string' ? input.keyRoot : 'C');

  const measures: {
    id: string;
    stampedGrip?: { fret: number; mechLabel?: string } | null;
    chords: { id: string; degree: string; quality: string; bassDegree?: string }[];
  }[] = Array.isArray(input)
    ? input
    : Array.isArray(input.rows)
    ? input.rows.flatMap(r => (Array.isArray(r?.measures) ? r.measures : []))
    : [];

  const psg = options?.psg;
  const neck = options?.neck;
  const keySemi = Note.pitchClassFromName(resolvedKeyRoot || 'C');
  const openHomeRoot = resolveOpenTuningHomePitchClass(psg, neck);
  const homeFret = ((keySemi - openHomeRoot) % 12 + 12) % 12;
  const neckFamily = resolveRulerNeckFamily(psg, neck);
  const mechList = psg?.allMechanisms || [];
  const hasMech = (id: string) => mechList.includes(id);

  // Resolve standard pedal naming on E9/U12 presets (A/B/C vs P1/P2/P3)
  const pA = hasMech('A') || !hasMech('P1') ? 'A' : 'P1';
  const pB = hasMech('B') || !hasMech('P2') ? 'B' : 'P2';
  const pC = hasMech('C') || !hasMech('P3') ? 'C' : 'P3';

  const openStringPcs = new Set(
    (psg?.notes || [])
      .filter((n): n is string => Boolean(n && n.trim().length > 0))
      .map(n => Note.pitchClassFromName(n))
  );
  const hasMajor6InOpen = openStringPcs.has((openHomeRoot + 9) % 12);

  const steps: VoiceLeadingRulerStep[] = [];
  let prevFret = homeFret;

  measures.forEach((m, mIdx) => {
    (m.chords || []).forEach(ch => {
      const meta = getChromaticDegreeMeta(ch.degree, ch.quality);
      let estFret = homeFret;
      let mechSummary = 'Open';

      if (m.stampedGrip) {
        estFret = m.stampedGrip.fret;
        mechSummary = m.stampedGrip.mechLabel || 'Open';
      } else {
        const cleanDeg = (ch.degree || '1').trim();
        const isMinor = ch.quality.startsWith('-') || ch.quality.startsWith('m');
        const degSemis = SCALE_DEGREE_SEMITONES[cleanDeg] ?? 0;

        if (neckFamily === 'lap') {
          const openLabel = homeFret === 0 ? 'Open' : 'Straight Bar';
          if (cleanDeg === '1' && !isMinor) {
            estFret = homeFret;
            mechSummary = openLabel;
          } else if (cleanDeg === '6' && isMinor) {
            estFret = hasMajor6InOpen ? homeFret : (homeFret + 9) % 12;
            mechSummary = hasMajor6InOpen ? 'Straight Bar (Rel. 6th)' : 'Bar Slant';
          } else if (isMinor) {
            estFret = hasMajor6InOpen ? (homeFret + degSemis + 3) % 12 : (homeFret + degSemis) % 12;
            mechSummary = hasMajor6InOpen ? 'Straight Bar (Rel. 6th)' : 'Bar Slant';
          } else {
            estFret = (homeFret + degSemis) % 12;
            mechSummary = estFret === 0 ? 'Open' : 'Straight Bar';
          }
        } else if (neckFamily === 'c6') {
          if (cleanDeg === '1' && !isMinor) {
            estFret = homeFret;
            mechSummary = ch.quality === '7' ? 'RKL' : 'Open';
          } else if (cleanDeg === '4' && !isMinor) {
            estFret = homeFret;
            mechSummary = 'P6';
          } else if (cleanDeg === '4' && isMinor) {
            estFret = (homeFret + 8) % 12;
            mechSummary = 'Open (Rel 6th)';
          } else if (cleanDeg === '5') {
            estFret = homeFret;
            mechSummary = 'P7';
          } else if (cleanDeg === '6' && isMinor) {
            estFret = homeFret;
            mechSummary = 'Open';
          } else if (cleanDeg === '2' && isMinor) {
            estFret = (homeFret + 5) % 12;
            mechSummary = 'Open (Rel 6th)';
          } else if (cleanDeg === '2' && !isMinor) {
            estFret = homeFret;
            mechSummary = 'P5';
          } else if (cleanDeg === '3' && isMinor) {
            estFret = (homeFret + 7) % 12;
            mechSummary = 'Open (Rel 6th)';
          } else if (cleanDeg === 'b7') {
            estFret = (homeFret + 10) % 12;
            mechSummary = 'Open';
          } else {
            estFret = isMinor ? (homeFret + degSemis + 3) % 12 : (homeFret + degSemis) % 12;
            mechSummary = isMinor ? 'Open (Rel 6th)' : 'Open';
          }
        } else {
          // E9 / Universal U12 neck family
          if (cleanDeg === '1' && !isMinor) {
            estFret = homeFret;
            mechSummary = ch.quality === '7' ? 'LKR' : 'Open';
          } else if (cleanDeg === '4' && !isMinor) {
            estFret = homeFret;
            mechSummary = `${pA}+${pB}`;
          } else if (cleanDeg === '4' && isMinor) {
            estFret = homeFret;
            mechSummary = `${pB}+LKR`;
          } else if (cleanDeg === '5') {
            estFret = (homeFret + 2) % 12;
            mechSummary = `${pA}+${pB}`;
          } else if (cleanDeg === '6' && isMinor) {
            estFret = homeFret;
            mechSummary = pA;
          } else if (cleanDeg === '2' && isMinor) {
            estFret = homeFret;
            mechSummary = `${pA}+LKR`;
          } else if (cleanDeg === '2' && !isMinor) {
            estFret = (homeFret + 2) % 12;
            mechSummary = 'Open';
          } else if (cleanDeg === '3' && isMinor) {
            estFret = homeFret;
            mechSummary = `${pB}+${pC}`;
          } else if (cleanDeg === 'b7') {
            estFret = (homeFret + 10) % 12;
            mechSummary = 'Open';
          } else {
            estFret = (homeFret + degSemis) % 12;
            mechSummary = isMinor ? pA : 'Open';
          }
        }
      }

      const fretDelta = steps.length === 0 ? 0 : Math.abs(estFret - prevFret);
      prevFret = estFret;
      const degLabel = `${ch.degree}${ch.quality}${ch.bassDegree ? `/${ch.bassDegree}` : ''}`;
      const mNum = mIdx + 1;

      steps.push({
        chordId: ch.id,
        measureId: m.id,
        measureNum: mNum,
        measureNumber: mNum,
        degreeLabel: degLabel,
        degreeDisplay: degLabel,
        romanLabel: meta.romanLabel,
        functionalRole: meta.functionalRole,
        colorHex: meta.colorHex,
        estimatedFret: estFret,
        suggestedFret: estFret,
        fretDelta,
        mechSummary,
        pivotType: `F${estFret} (${mechSummary}) · ${meta.steelPivotHint}`
      });
    });
  });

  return steps;
}

export interface LedgerTabStepRhythmStem {
  colIdx: number;
  duration: 'w' | 'h' | 'q' | '8' | '16';
  dotted: boolean;
  triplet: boolean;
  isRest: boolean;
  beamLeft: 0 | 1 | 2;
  beamRight: 0 | 1 | 2;
  tripletPos?: 'start' | 'mid' | 'end' | 'single';
}

/**
 * Returns the contiguous active string-index band for an embedded Bandstand mini-tab
 * (e.g., strings 4–8 -> indices [3,4,5,6,7]) so unused outer strings are cropped cleanly
 * while any interior strings remain unbroken for true pedal steel geometry.
 */
export function computeContiguousActiveStringBand(
  steps: { type?: string; notes?: Record<number, unknown> }[],
  totalStrings: number,
  minBandSize = 4
): number[] {
  const safeTotal = Math.max(1, totalStrings);
  let minIdx = Infinity;
  let maxIdx = -Infinity;

  steps.forEach(st => {
    if (st.type === 'bar' || !st.notes) return;
    Object.keys(st.notes).forEach(k => {
      const idx = parseInt(k, 10);
      if (!Number.isNaN(idx) && idx >= 0 && idx < safeTotal && (st.notes as any)[idx] !== undefined) {
        if (idx < minIdx) minIdx = idx;
        if (idx > maxIdx) maxIdx = idx;
      }
    });
  });

  if (minIdx === Infinity || maxIdx < minIdx) {
    const defaultEnd = Math.min(safeTotal - 1, Math.max(minBandSize - 1, 5));
    return Array.from({ length: defaultEnd + 1 }, (_, i) => i);
  }

  let lo = minIdx;
  let hi = maxIdx;
  const targetMin = Math.min(safeTotal, Math.max(1, minBandSize));
  while (hi - lo + 1 < targetMin) {
    if (hi < safeTotal - 1) hi++;
    else if (lo > 0) lo--;
    else break;
  }

  const band: number[] = [];
  for (let i = lo; i <= hi; i++) band.push(i);
  return band;
}

/**
 * Computes integrated stem/beam/rest geometry for beat columns rendered inside a mini-tab,
 * delegating beaming and triplet grouping to `computeTabRhythmBeams` with barlines folded
 * onto the preceding beat column so beat indices align 1:1.
 */
export function computeTabStepRhythmStems(
  steps: { type: 'note' | 'rest' | 'bar'; duration?: string; dotted?: boolean; triplet?: boolean; isRest?: boolean }[]
): LedgerTabStepRhythmStem[] {
  const normalizedCols: {
    duration: 'w' | 'h' | 'q' | '8' | '16';
    dotted: boolean;
    triplet: boolean;
    isRest: boolean;
    barAfter: boolean;
  }[] = [];

  steps.forEach(st => {
    if (st.type === 'bar') {
      if (normalizedCols.length > 0) {
        normalizedCols[normalizedCols.length - 1].barAfter = true;
      }
      return;
    }
    const rawDur = String(st.duration || 'q');
    const dur: 'w' | 'h' | 'q' | '8' | '16' =
      rawDur === 'w' || rawDur === 'h' || rawDur === 'q' || rawDur === '8' || rawDur === '16'
        ? rawDur
        : 'q';
    normalizedCols.push({
      duration: dur,
      dotted: Boolean(st.dotted),
      triplet: Boolean(st.triplet),
      isRest: st.type === 'rest' || Boolean(st.isRest),
      barAfter: false
    });
  });

  // Re-insert bar markers between measures so beams never cross barlines
  const streamForBeamer: { type: 'note' | 'rest' | 'bar'; duration?: 'w' | 'h' | 'q' | '8' | '16'; triplet?: boolean }[] = [];
  const colToStreamIdx: number[] = [];
  normalizedCols.forEach(col => {
    colToStreamIdx.push(streamForBeamer.length);
    streamForBeamer.push({
      type: col.isRest ? 'rest' : 'note',
      duration: col.duration,
      triplet: col.triplet
    });
    if (col.barAfter) {
      streamForBeamer.push({ type: 'bar' });
    }
  });

  const beams = computeTabRhythmBeams(streamForBeamer);

  return normalizedCols.map((col, colIdx) => {
    const bInfo = beams[colToStreamIdx[colIdx]];
    return {
      colIdx,
      duration: col.duration,
      dotted: col.dotted,
      triplet: col.triplet,
      isRest: col.isRest,
      beamLeft: bInfo?.connectLeft ?? 0,
      beamRight: bInfo?.connectRight ?? 0,
      tripletPos: bInfo?.tripletPos
    };
  });
}

/**
 * Resolves the split row index for 2-column 1-page overflow charts.
 * Respects any explicit `columnBreakBefore: true` flag (row index >= 1);
 * otherwise returns the height-balanced fallback index.
 */
export function resolveTwoColumnSplitIndex(
  rows: { columnBreakBefore?: boolean }[],
  fallbackBalancedIdx: number
): number {
  if (!Array.isArray(rows) || rows.length <= 1) return 1;
  const explicitIdx = rows.findIndex((r, idx) => idx >= 1 && Boolean(r.columnBreakBefore));
  if (explicitIdx >= 1) return explicitIdx;
  return Math.max(1, Math.min(rows.length - 1, fallbackBalancedIdx));
}

/**
 * Splits a multi-measure tab step sequence into individual measure slices (each fitting `timeSig`
 * or delimited by explicit `{ type: 'bar' }` steps), stripping internal barlines so each chart
 * measure frame renders at most one bar of tablature.
 */
export function partitionTabStepsByMeasure<
  T extends { type?: string; duration?: string; dotted?: boolean; triplet?: boolean }
>(steps: T[], timeSig = '4/4'): T[][] {
  if (!Array.isArray(steps) || steps.length === 0) return [];
  const maxBeats = getBeatsPerMeasure(timeSig);
  const bars: T[][] = [];
  let current: T[] = [];
  let currentBeats = 0;

  for (const step of steps) {
    if (!step) continue;
    if (step.type === 'bar') {
      if (current.length > 0) {
        bars.push(current);
        current = [];
        currentBeats = 0;
      }
      continue;
    }
    const stepBeats = getStepBeatLength(step as any, true);
    if (current.length > 0 && currentBeats + stepBeats > maxBeats + 0.01) {
      bars.push(current);
      current = [];
      currentBeats = 0;
    }
    current.push(step);
    currentBeats += stepBeats;
  }

  if (current.length > 0) {
    bars.push(current);
  }
  return bars;
}

/**
 * Parses a P/U rhythm string (e.g. `rest:q rest:8 8 16 16`, `q 8 8`, or legacy unicode `𝄽 𝄾 ♪ ♫`)
 * into EngravedRhythmEvent items so pickup figures always render as crisp vector SVG notation
 * rather than missing-glyph font fallback characters.
 */
export function parsePickupTextToRhythmEvents(rawText?: string): EngravedRhythmEvent[] {
  const cleaned = String(rawText || '')
    .replace(/\|/g, ' ')
    .trim();
  if (!cleaned) return [];

  const tokens = cleaned.split(/\s+/).filter(Boolean);
  const events: EngravedRhythmEvent[] = [];
  let nextBeamGroup = 1;
  let activeBeamGroup: number | undefined;

  const REST_MAP: Record<string, EngravedRhythmEvent['duration']> = {
    'rest:w': 'w',
    'rest:h': 'h',
    'rest:q': 'q',
    'rest:8': '8',
    'rest:16': '16',
    rw: 'w',
    wr: 'w',
    '1r': 'w',
    rh: 'h',
    hr: 'h',
    '1/2r': 'h',
    rq: 'q',
    qr: 'q',
    '1/4r': 'q',
    r8: '8',
    '8r': '8',
    '1/8r': '8',
    r16: '16',
    '16r': '16',
    '1/16r': '16',
    '𝄼': 'h',
    '𝄽': 'q',
    '𝄾': '8',
    '𝄿': '16'
  };

  const NOTE_MAP: Record<string, EngravedRhythmEvent['duration']> = {
    w: 'w',
    '1': 'w',
    '𝅝': 'w',
    h: 'h',
    '2': 'h',
    '1/2': 'h',
    '𝅗𝅥': 'h',
    q: 'q',
    '4': 'q',
    '1/4': 'q',
    '♩': 'q',
    '8': '8',
    '1/8': '8',
    '♪': '8',
    '16': '16',
    '1/16': '16'
  };

  for (const rawTok of tokens) {
    const dotted = rawTok.endsWith('.') && rawTok.length > 1;
    const norm = (dotted ? rawTok.slice(0, -1) : rawTok).toLowerCase();

    if (norm === '♫') {
      const grp = activeBeamGroup ?? nextBeamGroup++;
      activeBeamGroup = grp;
      events.push({ kind: 'note', duration: '8', beamGroup: grp });
      events.push({ kind: 'note', duration: '8', beamGroup: grp, dotted });
      continue;
    }
    if (norm === '♬') {
      const grp = activeBeamGroup ?? nextBeamGroup++;
      activeBeamGroup = grp;
      events.push({ kind: 'note', duration: '16', beamGroup: grp });
      events.push({ kind: 'note', duration: '16', beamGroup: grp, dotted });
      continue;
    }

    const restDur = REST_MAP[norm];
    if (restDur) {
      activeBeamGroup = undefined;
      events.push({ kind: 'rest', duration: restDur, dotted });
      continue;
    }

    const noteDur = NOTE_MAP[norm];
    if (noteDur) {
      if (noteDur === '8' || noteDur === '16') {
        if (activeBeamGroup === undefined) {
          activeBeamGroup = nextBeamGroup++;
        }
        events.push({ kind: 'note', duration: noteDur, dotted, beamGroup: activeBeamGroup });
      } else {
        activeBeamGroup = undefined;
        events.push({ kind: 'note', duration: noteDur, dotted });
      }
    }
  }

  // Only keep beamGroup on events that actually have at least one adjacent peer in the same group
  return events.map((ev, idx) => {
    if (ev.beamGroup === undefined) return ev;
    const prevSame = idx > 0 && events[idx - 1].beamGroup === ev.beamGroup;
    const nextSame = idx < events.length - 1 && events[idx + 1].beamGroup === ev.beamGroup;
    if (!prevSame && !nextSame) {
      const { beamGroup: _drop, ...rest } = ev;
      return rest;
    }
    return ev;
  });
}

/**
 * Converts a stamped fretboard grip into a single-column TabStep so it renders as a compact,
 * space-saving vertical Studio Ledger ("Franklin-style") tab strip on Nashville charts.
 */
export function stampedGripToLedgerStep(
  grip: {
    fret: number;
    mechList?: string[];
    strings?: (string | number)[];
    stringFrets?: (number | null)[];
    customLabel?: string;
  },
  psg: PedalSteelGuitar
): {
  type: 'note';
  duration: 'q';
  chordLabel?: string;
  notes: Record<number, { fret: number; mechs: string[]; art: 'pluck'; tie: boolean }>;
} {
  const notes: Record<number, { fret: number; mechs: string[]; art: 'pluck'; tie: boolean }> = {};
  const totalStrings = psg.notes.length;
  const activeMechs = grip.mechList || [];
  const gripStrings = grip.strings || [];

  for (let sIdx = 0; sIdx < totalStrings; sIdx++) {
    if (!gripStrings[sIdx]) continue;
    const fretVal =
      grip.stringFrets && grip.stringFrets[sIdx] !== null && grip.stringFrets[sIdx] !== undefined
        ? grip.stringFrets[sIdx]!
        : grip.fret;
    const stringMechs = activeMechs.filter(m => Boolean(psg.pedals[m]?.[sIdx]));
    notes[sIdx] = {
      fret: fretVal,
      mechs: stringMechs,
      art: 'pluck',
      tie: false
    };
  }

  return {
    type: 'note',
    duration: 'q',
    chordLabel: grip.customLabel || undefined,
    notes
  };
}

