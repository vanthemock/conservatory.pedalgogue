// ============================================================================
// PEDALGOGUE CONSERVATORY — BARRY HARRIS 6TH-DIM, PARTIMENTO & COKER 4-CYCLE
//   THEO 201: Barry Harris Major/Minor/Dom7 6th-Diminished + Drop-2 + Borrowing
//   THEO 202: Galant Partimento Schemata (Prinner, Romanesca, Monte, Fonte,
//             Quiescenza & Ascending 5-6)
//   AURL 201: Coker / Bergonzi 4-Stage 12-Key Cycle Pattern Engine (♩=120 gate)
// ============================================================================

import { RootMotionCycle } from '../types/quizEngineV2';
import { ROOT_MOTION_SEQUENCES } from '../utils/ProceduralQuizEngine';
import { parseFiguredBassString } from './figuredBassEngine';
import {
  AnalyticalBeatAnnotation,
  createEmptySatbScore,
  SatbScore,
  TICKS_PER_QUARTER,
  VoiceEvent
} from './satbScoreModel';
import {
  formatSpelledPitch,
  getKeySignature,
  NATURAL_PC,
  SpelledPitch,
  spellMidiInKey
} from './spelledPitch';

export type BarryHarrisScaleType = 'major_6_dim' | 'minor_6_dim' | 'dom7_dim';
export type BarryHarrisVoicingStyle = 'close_4way' | 'drop_2';

export interface BarryHarrisScaleStep {
  stepIndex: number;
  scaleDegreeLabel: string;
  chordFunction: 'tonic_6th' | 'diminished_7th';
  chordSymbol: string;
  pitches: SpelledPitch[]; // [Bass, Tenor, Alto, Soprano] ascending
  midis: number[];
  pedalSteelNote: string;
}

export interface BarryHarrisBorrowingResult {
  keyCenter: string;
  scaleType: BarryHarrisScaleType;
  borrowCount: 1 | 2;
  chordLabel: string;
  pitches: SpelledPitch[];
  midis: number[];
  explanation: string;
  pedalSteelTip: string;
}

const BH_SCALE_DEFINITIONS: Record<
  BarryHarrisScaleType,
  {
    name: string;
    intervals: number[]; // 8 pitches ascending
    degrees: string[];
    primaryChordOffsets: number[];
    dimChordOffsets: number[];
    primarySuffix: string;
  }
> = {
  major_6_dim: {
    name: 'Major 6th-Diminished Scale (8-Tone)',
    intervals: [0, 2, 4, 5, 7, 8, 9, 11],
    degrees: ['1', '2', '3', '4', '5', '♯5/♭6', '6', '7'],
    primaryChordOffsets: [0, 4, 7, 9],
    dimChordOffsets: [2, 5, 8, 11],
    primarySuffix: '6'
  },
  minor_6_dim: {
    name: 'Minor 6th-Diminished Scale (8-Tone)',
    intervals: [0, 2, 3, 5, 7, 8, 9, 11],
    degrees: ['1', '2', '♭3', '4', '5', '♭6', '6', '7'],
    primaryChordOffsets: [0, 3, 7, 9],
    dimChordOffsets: [2, 5, 8, 11],
    primarySuffix: 'm6'
  },
  dom7_dim: {
    name: 'Dominant 7th-Diminished Scale (8-Tone)',
    intervals: [0, 2, 4, 5, 7, 8, 10, 11],
    degrees: ['1', '2', '3', '4', '5', '♭6', '♭7', '7'],
    primaryChordOffsets: [0, 4, 7, 10],
    dimChordOffsets: [2, 5, 8, 11],
    primarySuffix: '7'
  }
};

function getTonicBaseMidi(keyCenter: string, baseOctaveC = 60): {
  tonicMidi: number;
  ks: ReturnType<typeof getKeySignature>;
} {
  const ks = getKeySignature(keyCenter || 'C', 'major');
  const pc = ((NATURAL_PC[ks.tonic.letter] + ks.tonic.alter) % 12 + 12) % 12;
  return { tonicMidi: baseOctaveC + pc, ks };
}

/**
 * Generates an 8-step Barry Harris 6th-Diminished harmonized block scale in either
 * 4-Way Close or Drop-2 voicing across any of the 12 keys, plus a ready SatbScore.
 */
export function buildBarryHarrisHarmonizedScale(
  keyCenter: string,
  scaleType: BarryHarrisScaleType,
  voicingStyle: BarryHarrisVoicingStyle = 'drop_2'
): {
  scaleName: string;
  keyCenter: string;
  steps: BarryHarrisScaleStep[];
  score: SatbScore;
} {
  const def = BH_SCALE_DEFINITIONS[scaleType];
  const { tonicMidi, ks } = getTonicBaseMidi(keyCenter, 60);

  // Build ordered extended pool of primary & diminished chord tones spanning 3 octaves
  const poolPrimary: number[] = [];
  const poolDim: number[] = [];
  for (let oct = -2; oct <= 2; oct++) {
    for (const off of def.primaryChordOffsets) {
      poolPrimary.push(tonicMidi + oct * 12 + off);
    }
    for (const off of def.dimChordOffsets) {
      poolDim.push(tonicMidi + oct * 12 + off);
    }
  }
  poolPrimary.sort((a, b) => a - b);
  poolDim.sort((a, b) => a - b);

  const steps: BarryHarrisScaleStep[] = def.intervals.map((semis, stepIdx) => {
    const isPrimary = stepIdx % 2 === 0;
    const topMidi = tonicMidi + semis + 12; // Soprano on C5-B5 range
    const pool = isPrimary ? poolPrimary : poolDim;
    const topIdx = pool.indexOf(topMidi);
    const resolvedIdx =
      topIdx >= 3
        ? topIdx
        : pool.findIndex(m => m >= topMidi);

    const closeAscending = [
      pool[Math.max(0, resolvedIdx - 3)],
      pool[Math.max(0, resolvedIdx - 2)],
      pool[Math.max(0, resolvedIdx - 1)],
      pool[Math.max(0, resolvedIdx)]
    ];

    // Drop-2 takes the 2nd voice from the top (index 2) down an octave, becoming lowest voice
    const rawMidis =
      voicingStyle === 'drop_2'
        ? [
            closeAscending[2] - 12,
            closeAscending[0],
            closeAscending[1],
            closeAscending[3]
          ].sort((a, b) => a - b)
        : closeAscending;

    const pitches = rawMidis.map(m => spellMidiInKey(m, ks));
    const chordSymbol = isPrimary
      ? `${keyCenter}${def.primarySuffix}`
      : `${formatSpelledPitch(spellMidiInKey(topMidi - 12, ks), 'ascii', false)}°7`;

    return {
      stepIndex: stepIdx,
      scaleDegreeLabel: def.degrees[stepIdx],
      chordFunction: isPrimary ? 'tonic_6th' : 'diminished_7th',
      chordSymbol,
      pitches,
      midis: rawMidis,
      pedalSteelNote: isPrimary
        ? voicingStyle === 'drop_2'
          ? 'Open / A+B stationary grip (Tonic 6th family).'
          : '4-string block chord on strings 6–3.'
        : '1-fret slide or single knee-lever shift (Diminished passing pivot).'
    };
  });

  const voices: SatbScore['voices'] = { S: [], A: [], T: [], B: [] };
  const annotations: AnalyticalBeatAnnotation[] = [];

  steps.forEach((step, idx) => {
    const tick = idx * TICKS_PER_QUARTER;
    voices.B.push({
      id: `bh_b_${idx}`,
      startTick: tick,
      durationTicks: TICKS_PER_QUARTER,
      pitch: step.pitches[0]
    });
    voices.T.push({
      id: `bh_t_${idx}`,
      startTick: tick,
      durationTicks: TICKS_PER_QUARTER,
      pitch: step.pitches[1]
    });
    voices.A.push({
      id: `bh_a_${idx}`,
      startTick: tick,
      durationTicks: TICKS_PER_QUARTER,
      pitch: step.pitches[2]
    });
    voices.S.push({
      id: `bh_s_${idx}`,
      startTick: tick,
      durationTicks: TICKS_PER_QUARTER,
      pitch: step.pitches[3]
    });
    annotations.push({
      tick,
      modernSymbol: step.chordSymbol,
      romanNumeral: step.chordFunction === 'tonic_6th' ? 'I6' : 'vii°7'
    });
  });

  const score = createEmptySatbScore({
    id: `bh_${scaleType}_${voicingStyle}_${keyCenter}`,
    title: `Barry Harris ${def.name} (${voicingStyle === 'drop_2' ? 'Drop-2' : '4-Way Close'} in ${keyCenter})`,
    keySignature: ks,
    timeSignature: { numerator: 4, denominator: 4 },
    measureCount: 2,
    tempoBpm: 92,
    ruleProfile: 'modern_jazz',
    voices,
    annotations
  });

  return {
    scaleName: def.name,
    keyCenter,
    steps,
    score
  };
}

/**
 * Demonstrates Barry Harris Diminished Borrowing: replacing 1 or 2 chord tones of
 * the Tonic 6th with adjacent Diminished-7th tones to generate Maj7, 6/9, ii7 & V9 hybrids.
 */
export function borrowBarryHarrisDimTones(
  keyCenter: string,
  scaleType: BarryHarrisScaleType,
  borrowCount: 1 | 2
): BarryHarrisBorrowingResult {
  const { tonicMidi, ks } = getTonicBaseMidi(keyCenter, 60);
  const def = BH_SCALE_DEFINITIONS[scaleType];

  // Start with close primary 4-note chord and substitute 1 or 2 notes with dim tones (+half/+whole step)
  const base = [...def.primaryChordOffsets];
  let explanation = '';
  let chordLabel = '';
  let pedalSteelTip = '';

  if (borrowCount === 1) {
    // Raise the 6th/b7th by 2 semitones (or 1 semitone) -> classic Maj7 / Dom9 feel
    const modified =
      scaleType === 'major_6_dim'
        ? [0, 4, 7, 11] // Borrow ^7 (B into C6 -> CMaj7)
        : scaleType === 'minor_6_dim'
        ? [0, 3, 7, 11] // Borrow ^7 (B into Cm6 -> Cm(maj7))
        : [0, 4, 8, 10]; // Borrow #5/b13 from dim family -> Dominant 7(#5)
    const midis = [
      tonicMidi + modified[2] - 12,
      tonicMidi + modified[0],
      tonicMidi + modified[1],
      tonicMidi + modified[3]
    ].sort((a, b) => a - b);

    chordLabel =
      scaleType === 'major_6_dim'
        ? `${keyCenter}Maj7 (Borrowed ^7 from °7)`
        : scaleType === 'minor_6_dim'
        ? `${keyCenter}m(maj7) (Borrowed ♮^7 from °7)`
        : `${keyCenter}7(♭13) (Borrowed ♭^6 from °7)`;

    explanation = `Lowering/borrowing just 1 note from ${keyCenter}'s partner diminished-7th family turns the static ${keyCenter}${def.primarySuffix} into ${chordLabel}.`;
    pedalSteelTip = 'On E9/C6, move a single knee lever (or release one half-stop) while leaving the other 3 voices untouched.';

    return {
      keyCenter,
      scaleType,
      borrowCount,
      chordLabel,
      pitches: midis.map(m => spellMidiInKey(m, ks)),
      midis,
      explanation,
      pedalSteelTip
    };
  }

  // Borrow 2 tones -> creates ii7 / V7 dominant hybrid (D-F-G-B = G7sus / ii7/V)
  const borrowedTwo =
    scaleType === 'minor_6_dim'
      ? [2, 5, 7, 11] // G7 over ^2-^4-^5-^7
      : [2, 5, 7, 11];
  const midis = [
    tonicMidi + borrowedTwo[2] - 12,
    tonicMidi + borrowedTwo[0],
    tonicMidi + borrowedTwo[1],
    tonicMidi + borrowedTwo[3]
  ].sort((a, b) => a - b);

  const vRoot = formatSpelledPitch(spellMidiInKey(tonicMidi + 7, ks), 'ascii', false);
  chordLabel = `${vRoot}7 / Dominant Conversion (Borrowed ^2 & ^4)`;
  explanation = `Borrowing 2 adjacent tones (^2 and ^4) from the partner diminished chord transforms Tonic ${keyCenter}${def.primarySuffix} directly into active Dominant ${vRoot}7!`;
  pedalSteelTip = 'Depress A+B pedals or slide 2 frets with knee lever to pivot smoothly from Tonic 6th to Dominant 7th.';
  void base;

  return {
    keyCenter,
    scaleType,
    borrowCount,
    chordLabel,
    pitches: midis.map(m => spellMidiInKey(m, ks)),
    midis,
    explanation,
    pedalSteelTip
  };
}

// ----------------------------------------------------------------------------
// THEO 202 — GALANT PARTIMENTO SCHEMATA & DIATONIC SEQUENCES
// ----------------------------------------------------------------------------

export type PartimentoSchemaId =
  | 'prinner'
  | 'romanesca'
  | 'monte'
  | 'fonte'
  | 'quiescenza'
  | 'ascending_5_6';

export interface PartimentoSchemaSpec {
  id: PartimentoSchemaId;
  name: string;
  italianOrigin: string;
  bassDegrees: string[];
  sopranoDegrees: string[];
  figuredBass: string[];
  historicalNote: string;
  pedalSteelBridge: string;
  score: SatbScore;
}

interface SchemaTemplate {
  id: PartimentoSchemaId;
  name: string;
  italianOrigin: string;
  bassDegrees: string[];
  sopranoDegrees: string[];
  figuredBass: string[];
  historicalNote: string;
  pedalSteelBridge: string;
  // Offsets from tonic C4=60
  chords: Array<{ B: number; T: number; A: number; S: number; fig: string; rn: string }>;
}

const PARTIMENTO_TEMPLATES: Record<PartimentoSchemaId, SchemaTemplate> = {
  prinner: {
    id: 'prinner',
    name: 'The Prinner (Galant Riposte)',
    italianOrigin: 'Gjerdingen Archetype · ^4–^3–^2–^1 Bass / ^6–^5–^4–^3 Melody',
    bassDegrees: ['^4', '^3', '^2', '^1'],
    sopranoDegrees: ['^6', '^5', '^4', '^3'],
    figuredBass: ['', '6', '4/3', ''],
    historicalNote:
      'Universal 18th-century answering phrase descending in parallel 10ths between outer voices to stabilize back onto tonic.',
    pedalSteelBridge:
      'Hold upper strings steady as a stationary bar walks ^4→^3→^2→^1 underneath via E→Eb / A-pedal transitions.',
    chords: [
      { B: -7, T: 0, A: 5, S: 9, fig: '', rn: 'IV' },      // F3, C4, F4, A4
      { B: -8, T: 0, A: 4, S: 7, fig: '6', rn: 'I6' },     // E3, C4, E4, G4
      { B: -10, T: -1, A: 2, S: 5, fig: '4/3', rn: 'V4/3' },// D3, B3, D4, F4
      { B: -12, T: 0, A: 4, S: 4, fig: '', rn: 'I' }       // C3, C4, E4, E4
    ]
  },
  romanesca: {
    id: 'romanesca',
    name: 'The Romanesca (Leaping Sequence)',
    italianOrigin: '16th–18th c. Pachelbel Bass · ^1–^7–^6–^3–^4–^1',
    bassDegrees: ['^1', '^7', '^6', '^3', '^4', '^1'],
    sopranoDegrees: ['^3', '^2', '^1', '^5', '^6', '^5'],
    figuredBass: ['', '6', '', '6', '', ''],
    historicalNote:
      'Alternates descending thirds and fifths in the bass (I – V6 – vi – iii6 – IV – I), famously powering Baroque canons.',
    pedalSteelBridge:
      'Plays smoothly with E-lower lever into ^7 (V6) and A+B down for vi and IV.',
    chords: [
      { B: -12, T: -5, A: 0, S: 4, fig: '', rn: 'I' },
      { B: -13, T: -5, A: -1, S: 2, fig: '6', rn: 'V6' },
      { B: -15, T: -3, A: 0, S: 4, fig: '', rn: 'vi' },
      { B: -8, T: -5, A: -1, S: 7, fig: '6', rn: 'iii6' },
      { B: -7, T: -7, A: 0, S: 9, fig: '', rn: 'IV' },
      { B: -12, T: -5, A: 0, S: 7, fig: '', rn: 'I' }
    ]
  },
  monte: {
    id: 'monte',
    name: 'The Monte (Rising Sequence)',
    italianOrigin: 'Secundum Ascendens · V6/5/IV → IV → V6/5/V → V',
    bassDegrees: ['^3', '^4', '♯^4', '^5'],
    sopranoDegrees: ['♭^7', '^6', '^1', '^7'],
    figuredBass: ['6/5', '', '6/5', ''],
    historicalNote:
      'Classic climbing developmental schema stepping up a degree via secondary leading tones in the bass.',
    pedalSteelBridge:
      'Chromatic rising bass grips: press E-lowered/F-lever then slide up 2 frets for each secondary resolution.',
    chords: [
      { B: -8, T: 0, A: 7, S: 10, fig: '6/5', rn: 'V6/5/IV' },
      { B: -7, T: 0, A: 5, S: 9, fig: '', rn: 'IV' },
      { B: -6, T: 2, A: 9, S: 12, fig: '6/5', rn: 'V6/5/V' },
      { B: -5, T: 2, A: 7, S: 11, fig: '', rn: 'V' }
    ]
  },
  fonte: {
    id: 'fonte',
    name: 'The Fonte (Descending Wells)',
    italianOrigin: 'Modulating Descent · V6/5/ii → ii → V6/5 → I',
    bassDegrees: ['♯^1', '^2', '^7', '^1'],
    sopranoDegrees: ['^7', '^6', '^4', '^3'],
    figuredBass: ['6/5', '', '6/5', ''],
    historicalNote:
      'Immediately follows double bar in minor/binary movements, dropping down a step from supertonic ii back home to I.',
    pedalSteelBridge:
      'Pairs identical diminished-to-major bar geometry 2 frets apart moving downward toward tonic pocket.',
    chords: [
      { B: -11, T: -3, A: 7, S: 11, fig: '6/5', rn: 'V6/5/ii' },
      { B: -10, T: -3, A: 5, S: 9, fig: '', rn: 'ii' },
      { B: -13, T: -5, A: 2, S: 5, fig: '6/5', rn: 'V6/5' },
      { B: -12, T: -5, A: 0, S: 4, fig: '', rn: 'I' }
    ]
  },
  quiescenza: {
    id: 'quiescenza',
    name: 'The Quiescenza (Tonic Pedal Bloom)',
    italianOrigin: 'Post-Cadential Epilogue over Stationary Bass ^1',
    bassDegrees: ['^1', '^1', '^1', '^1'],
    sopranoDegrees: ['♭^7', '^6', '♮^7', '^8'],
    figuredBass: ['b7', '6/4', '7', ''],
    historicalNote:
      'Holds tonic pedal ^1 rock-solid after a PAC while inner voices touch ♭^7 (IV7 feel) → ^6 → ^7 → ^8.',
    pedalSteelBridge:
      'The quintessential pedal-steel tag: park bar at tonic fret and cycle A+B pedals & E→F knee lever over open tonic drone.',
    chords: [
      { B: -12, T: -8, A: 0, S: 10, fig: 'b7', rn: 'V7/IV' },
      { B: -12, T: -7, A: 0, S: 9, fig: '6/4', rn: 'IV6/4' },
      { B: -12, T: -5, A: 2, S: 11, fig: '7', rn: 'V7(ped)' },
      { B: -12, T: -8, A: 0, S: 12, fig: '', rn: 'I' }
    ]
  },
  ascending_5_6: {
    id: 'ascending_5_6',
    name: 'Ascending 5–6 Linear Sequence',
    italianOrigin: 'Partimento Anti-Parallel Engine · I – I6 – ii – ii6 – iii – IV',
    bassDegrees: ['^1', '^1', '^2', '^2', '^3', '^4'],
    sopranoDegrees: ['^5', '^6', '^6', '^7', '^7', '^8'],
    figuredBass: ['', '6', '', '6', '', ''],
    historicalNote:
      'Elevates triads stepwise by alternating root-position 5/3 with 6/3 chords, eliminating parallel 5ths cleanly.',
    pedalSteelBridge:
      'Alternate single A-pedal depression on beat 2 of each pocket step before sliding up 2 frets.',
    chords: [
      { B: -12, T: -8, A: 0, S: 7, fig: '', rn: 'I' },
      { B: -12, T: -8, A: 0, S: 9, fig: '6', rn: 'vi6/4(I5-6)' },
      { B: -10, T: -7, A: 2, S: 9, fig: '', rn: 'ii' },
      { B: -10, T: -7, A: 2, S: 11, fig: '6', rn: 'vii6/4(ii5-6)' },
      { B: -8, T: -5, A: 4, S: 11, fig: '', rn: 'iii' },
      { B: -7, T: -3, A: 5, S: 12, fig: '', rn: 'IV' }
    ]
  }
};

export function buildPartimentoSchema(
  keyCenter: string,
  schemaId: PartimentoSchemaId
): PartimentoSchemaSpec {
  const tpl = PARTIMENTO_TEMPLATES[schemaId];
  const { tonicMidi, ks } = getTonicBaseMidi(keyCenter, 60);

  const voices: SatbScore['voices'] = { S: [], A: [], T: [], B: [] };
  const annotations: AnalyticalBeatAnnotation[] = [];

  tpl.chords.forEach((c, idx) => {
    const tick = idx * TICKS_PER_QUARTER;
    const mk = (v: string, off: number): VoiceEvent => ({
      id: `part_${schemaId}_${v}_${idx}`,
      startTick: tick,
      durationTicks: TICKS_PER_QUARTER,
      pitch: spellMidiInKey(tonicMidi + off, ks)
    });
    voices.B.push(mk('B', c.B));
    voices.T.push(mk('T', c.T));
    voices.A.push(mk('A', c.A));
    voices.S.push(mk('S', c.S));

    annotations.push({
      tick,
      romanNumeral: c.rn,
      figuredBass: c.fig ? parseFiguredBassString(c.fig) : undefined
    });
  });

  const measureCount = Math.max(1, Math.ceil(tpl.chords.length / 4));
  const score = createEmptySatbScore({
    id: `part_${schemaId}_${keyCenter}`,
    title: `${tpl.name} (${keyCenter})`,
    keySignature: ks,
    timeSignature: { numerator: 4, denominator: 4 },
    measureCount,
    tempoBpm: 80,
    ruleProfile: 'strict_chorale',
    voices,
    annotations
  });

  return {
    id: tpl.id,
    name: tpl.name,
    italianOrigin: tpl.italianOrigin,
    bassDegrees: tpl.bassDegrees,
    sopranoDegrees: tpl.sopranoDegrees,
    figuredBass: tpl.figuredBass,
    historicalNote: tpl.historicalNote,
    pedalSteelBridge: tpl.pedalSteelBridge,
    score
  };
}

// ----------------------------------------------------------------------------
// AURL 201 — COKER / BERGONZI 4-STAGE PATTERN ENGINE (♩=120 GATE)
// ----------------------------------------------------------------------------

export type CokerPatternId =
  | 'digital_1235'
  | 'bh_dim_pivot'
  | 'ii_v_guide_thread'
  | 'bebop_enclosure';

export interface CokerFourCycleDrill {
  patternId: CokerPatternId;
  patternTitle: string;
  stage: 1 | 2 | 3 | 4;
  cycle: RootMotionCycle;
  cycleLabel: string;
  targetBpm: number;
  meetsTempoGate: boolean;
  keySequence: string[];
  firstFourCells: Array<{
    keyCenter: string;
    noteNames: string[];
    midis: number[];
  }>;
  pedalSteelContinuityCue: string;
}

const COKER_PATTERNS: Record<
  CokerPatternId,
  { title: string; offsets: number[]; steelCue: string }
> = {
  digital_1235: {
    title: 'Coltrane / Coker Digital 1–2–3–5 Cell',
    offsets: [0, 2, 4, 7],
    steelCue: 'Execute as single-position grip rolls (strings 6-5-4-3) sliding smoothly across cycle pockets.'
  },
  bh_dim_pivot: {
    title: 'Barry Harris Diminished Pivot 3–5–♭7–♭9–1',
    offsets: [4, 7, 10, 13, 12],
    steelCue: 'Engages F-lever / E-lowered tension passing smoothly into the next tonic pocket.'
  },
  ii_v_guide_thread: {
    title: 'Guide-Tone Anchor 3–5–7–9 Ascending Arpeggio',
    offsets: [4, 7, 11, 14],
    steelCue: 'Rootless upper-structure color grip playable over strings 5–4–3–1.'
  },
  bebop_enclosure: {
    title: 'Chromatic Enclosure Targetting the 3rd (♯4–4–3–5)',
    offsets: [6, 5, 4, 7],
    steelCue: 'Half-fret slide from below or half-pedal pull landing flush on the pure 3rd.'
  }
};

export function buildCokerFourCycleDrill(
  patternId: CokerPatternId,
  startKey: string,
  stage: 1 | 2 | 3 | 4,
  targetBpm = 120
): CokerFourCycleDrill {
  const stageMap: Record<1 | 2 | 3 | 4, { cycle: RootMotionCycle; label: string }> = {
    1: { cycle: 'cycle_of_5ths', label: 'Stage 1 · Cycle of 5ths (Functional Familiarity)' },
    2: { cycle: 'whole_step', label: 'Stage 2 · Whole-Step Cycle (Symmetrical Shifts)' },
    3: { cycle: 'minor_3rds', label: 'Stage 3 · Minor-3rd Cycle (Diminished Axis)' },
    4: { cycle: 'chromatic', label: 'Stage 4 · Chromatic Cycle (Total Fretboard Freedom)' }
  };

  const meta = stageMap[stage];
  const baseSeq =
    meta.cycle === 'random'
      ? ROOT_MOTION_SEQUENCES.cycle_of_5ths
      : ROOT_MOTION_SEQUENCES[meta.cycle] || ROOT_MOTION_SEQUENCES.cycle_of_5ths;
  const startIdx = Math.max(0, baseSeq.indexOf(startKey));
  const rotatedSeq = [...baseSeq.slice(startIdx), ...baseSeq.slice(0, startIdx)];
  const pattern = COKER_PATTERNS[patternId];

  const firstFourCells = rotatedSeq.slice(0, 4).map(k => {
    const { tonicMidi, ks } = getTonicBaseMidi(k, 60);
    const midis = pattern.offsets.map(o => tonicMidi + o);
    const noteNames = midis.map(m => formatSpelledPitch(spellMidiInKey(m, ks), 'unicode', false));
    return { keyCenter: k, noteNames, midis };
  });

  return {
    patternId,
    patternTitle: pattern.title,
    stage,
    cycle: meta.cycle,
    cycleLabel: meta.label,
    targetBpm,
    meetsTempoGate: targetBpm >= 120,
    keySequence: rotatedSeq,
    firstFourCells,
    pedalSteelContinuityCue: pattern.steelCue
  };
}
