import {
  AccompanimentSpec,
  ConceptMasteryNode,
  InputModality,
  MasteryStage,
  MechanicalState,
  NeckType,
  PerformanceMode,
  PillarId,
  ProceduralExercisePrompt,
  RootMotionCycle,
  TabStep,
  TuningSchemaId,
  WoodshedSessionState
} from '../types/pedalSteel';
import {
  CHROMATIC_FLAT,
  CHROMATIC_SHARP,
  Chord,
  Note,
  PedalSteelGuitar,
  findChordPositions
} from './musicTheory';

export interface PillarMetaV2 {
  id: PillarId;
  shortTitle: string;
  fullTitle: string;
  badge: string;
  pedagogicalBasis: string;
  description: string;
  defaultPerformanceMode: PerformanceMode;
}

export const PILLAR_CATALOG_V2: PillarMetaV2[] = [
  {
    id: 'p1_interminable_ear',
    shortTitle: 'P1 • The Interminable Ear',
    fullTitle: 'Pillar 1: "The Interminable" Aural Color & Scale-Degree Engine',
    badge: 'Drone & Tension Hierarchy',
    pedagogicalBasis: 'Coker "Interminable" & Levine Tension-Ordered Hierarchy',
    description:
      'Continuous modal/tonal drone introducing degrees in tension order (1 → 5 → 3 → 7 → 11 → 9 → 13 + chromatic side-slips) mapped to active neck pockets.',
    defaultPerformanceMode: 'monophonic'
  },
  {
    id: 'p2_schema_math',
    shortTitle: 'P2 • Schema & Fretboard Math',
    fullTitle: 'Pillar 2: Dual-Neck Schema & "Fretboard Math" Simulator',
    badge: 'E9 / C6 / U12 Schema Lock',
    pedagogicalBasis: 'Solstad Improvisation Schema Theory & Mechanical Mutation Math',
    description:
      'Multi-step Fretboard Math chains, stationary-bar pocket pivots, half-pedal/split compensations, and E9 ↔ C6 cross-neck pitch-class translation.',
    defaultPerformanceMode: 'chordal'
  },
  {
    id: 'p3_nns_chunks',
    shortTitle: 'P3 • Book-Closed NNS Chunks',
    fullTitle: 'Pillar 3: "Book-Closed" NNS & Functional Chunking Lab',
    badge: 'Aural Chunks + 3rd↔7th Guide Tones',
    pedagogicalBasis: 'Harmonic Chunking with the Chart Turned Over',
    description:
      'Identify 2-to-4-bar NNS progressions with chord symbols hidden (Step 1), then voice-lead the 3rd ↔ 7th guide-tone path inside a 3-fret pocket (Step 2).',
    defaultPerformanceMode: 'dyadic'
  },
  {
    id: 'p4_sight_reading',
    shortTitle: 'P4 • Read, Read, Read',
    fullTitle: 'Pillar 4: The "Read, Read, Read" Procedural Sight-Reading Engine',
    badge: 'Max 2 Takes • 10s Pre-Scan',
    pedagogicalBasis: 'Navy School 4-Step Sight-Reading Protocol & Strict 2-Take Recycling',
    description:
      'Brand-new 4-to-8-bar engraved etudes with a 10-second Pre-Read Checklist (Rhythm → Key → Cues → Execute) and a hard limit of 2 takes before recycling.',
    defaultPerformanceMode: 'monophonic'
  },
  {
    id: 'p5_reflexive_gears',
    shortTitle: 'P5 • Call/Response & Gears',
    fullTitle: 'Pillar 5: Reflexive Call-and-Response & "Switching Gears" Studio',
    badge: 'IRMS Continuator & Rhythmic Gears',
    pedagogicalBasis: 'Pachet IRMS Turn-Taking, Bergonzi Rhythmic Gears & Free Play Editing',
    description:
      '1-bar pedal steel call-and-response imitation/resolution and real-time rhythmic gear shifts (Quarters → 8ths → Triplets → Quintuplets → 3-over-4).',
    defaultPerformanceMode: 'textural_glissando'
  }
];

export const ALL_12_KEYS = ['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'Db', 'Ab', 'Eb', 'Bb', 'F'] as const;

/**
 * Tension-ordered scale degree sequence from Pillar 1 specification:
 * 1 -> 5 -> 3 -> 7 -> 11 (4) -> 9 (2) -> 13 (6) + chromatic inflections (b3, #11, b7, b9, b6)
 */
export const INTERMINABLE_TENSION_HIERARCHY: Array<{
  orderIndex: number;
  degree: string;
  tensionLabel: string;
  semitonesFromTonic: number;
  minStage: MasteryStage;
  colorDescription: string;
}> = [
  { orderIndex: 1, degree: '1', tensionLabel: '1 (Tonic Root)', semitonesFromTonic: 0, minStage: 1, colorDescription: 'Absolute gravitational center against the drone' },
  { orderIndex: 2, degree: '5', tensionLabel: '5 (Fifth Pillar)', semitonesFromTonic: 7, minStage: 1, colorDescription: 'Acoustic twelfth reinforcement and open power anchor' },
  { orderIndex: 3, degree: '3', tensionLabel: '3 (Major Guide Tone)', semitonesFromTonic: 4, minStage: 1, colorDescription: 'Primary major modal brightness (Pedal B on E9th)' },
  { orderIndex: 4, degree: '7', tensionLabel: '7 (Major 7th Upper Leading)', semitonesFromTonic: 11, minStage: 1, colorDescription: 'Luminous half-step pull beneath the upper tonic (LKL/LKR)' },
  { orderIndex: 5, degree: 'b7', tensionLabel: 'b7 (Dominant / Mixolydian Guide Tone)', semitonesFromTonic: 10, minStage: 2, colorDescription: 'Blues/Western Swing dominant seventh tension' },
  { orderIndex: 6, degree: '11 (4)', tensionLabel: '11 / 4 (Subdominant Suspension)', semitonesFromTonic: 5, minStage: 2, colorDescription: 'Plagal suspension resolving down a half-step to 3' },
  { orderIndex: 7, degree: '9 (2)', tensionLabel: '9 / 2 (Ninth Color Tone)', semitonesFromTonic: 2, minStage: 2, colorDescription: 'Rich upper-structure ninth resonance (String 2 / 9 on E9th)' },
  { orderIndex: 8, degree: '13 (6)', tensionLabel: '13 / 6 (Western Swing Sixth)', semitonesFromTonic: 9, minStage: 2, colorDescription: 'Classic C6th and Pedal A pastoral sixth color' },
  { orderIndex: 9, degree: 'b3', tensionLabel: 'b3 (Minor / Blues Third)', semitonesFromTonic: 3, minStage: 3, colorDescription: 'Half-pedal A or RKR minor inflection' },
  { orderIndex: 10, degree: '#11', tensionLabel: '#11 (Lydian Dominant Tension)', semitonesFromTonic: 6, minStage: 3, colorDescription: 'Tritone / Lydian #4 upper-extension shimmer' },
  { orderIndex: 11, degree: 'b6', tensionLabel: 'b6 (Minor Plagal Heartbreak Tone)', semitonesFromTonic: 8, minStage: 4, colorDescription: 'Borrowed minor-iv voice-leading pull into 5' },
  { orderIndex: 12, degree: 'b9', tensionLabel: 'b9 (Altered Dominant Tension)', semitonesFromTonic: 1, minStage: 4, colorDescription: 'Diminished-axis dominant tension resolving to 5th of I' }
];

export const DIGITAL_PATTERN_CELLS: Array<{
  code: string;
  degrees: number[];
  semitones: number[];
  description: string;
}> = [
  { code: '1-2-3-5', degrees: [1, 2, 3, 5], semitones: [0, 2, 4, 7], description: 'Coltrane/Coker Major Triad Digital Cell (1–2–3–5)' },
  { code: '3-5-7-9', degrees: [3, 5, 7, 9], semitones: [4, 7, 11, 14], description: 'Rootless Upper-Structure Arpeggio Cell (3–5–7–9)' },
  { code: '2-1-5-3', degrees: [2, 1, 5, 3], semitones: [2, 0, 7, 4], description: 'Enclosure Pivot Digital Cell (2–1–5–3)' },
  { code: '5-6-7-9', degrees: [5, 6, 7, 9], semitones: [7, 9, 11, 14], description: 'Upper-Register C6/E9 Extension Cell (5–6–7–9)' }
];

export const BOOK_CLOSED_NNS_CHUNKS: Array<{
  id: string;
  chunkCode: string;
  label: string;
  rootMotion: RootMotionCycle;
  style: AccompanimentSpec['style'];
  guideToneSummary: string;
  steps: Array<{
    romanNns: string;
    relSemitones: number;
    quality: string;
    intervals: number[];
    guideTone3rdSemi: number;
    guideTone7thSemi: number;
  }>;
}> = [
  {
    id: 'turnaround_1_6m_2m_5',
    chunkCode: '1 - 6m - 2m - 57',
    label: '1 - 6m - 2m - 57 (Standard Circle Turnaround)',
    rootMotion: 'cycle_of_5ths',
    style: 'western_swing',
    guideToneSummary: '3rd of 1 (E) holds common into 6m (C/E), steps down to 7th of 2m7 (C), then drops a half-step to 3rd of 57 (B).',
    steps: [
      { romanNns: '1Maj7', relSemitones: 0, quality: 'M7', intervals: [0, 4, 7, 11], guideTone3rdSemi: 4, guideTone7thSemi: 11 },
      { romanNns: '6m7', relSemitones: 9, quality: 'm7', intervals: [0, 3, 7, 10], guideTone3rdSemi: 0, guideTone7thSemi: 7 },
      { romanNns: '2m7', relSemitones: 2, quality: 'm7', intervals: [0, 3, 7, 10], guideTone3rdSemi: 5, guideTone7thSemi: 0 },
      { romanNns: '57', relSemitones: 7, quality: 'dom7', intervals: [0, 4, 7, 10], guideTone3rdSemi: 11, guideTone7thSemi: 5 }
    ]
  },
  {
    id: 'tritone_sub_2m_b27_1',
    chunkCode: '2m7 - b27 - 1Maj7',
    label: '2m7 - b27 - 1Maj7 (Tritone Substitution ii–bII7–I)',
    rootMotion: 'chromatic',
    style: 'bebop_2_5_1',
    guideToneSummary: '7th of 2m7 (1) descends chromatically to 3rd of b27 (7), then resolves into 7th/6th of 1Maj7.',
    steps: [
      { romanNns: '2m7', relSemitones: 2, quality: 'm7', intervals: [0, 3, 7, 10], guideTone3rdSemi: 5, guideTone7thSemi: 0 },
      { romanNns: 'b27', relSemitones: 1, quality: 'dom7', intervals: [0, 4, 7, 10], guideTone3rdSemi: 5, guideTone7thSemi: 11 },
      { romanNns: '1Maj7', relSemitones: 0, quality: 'M7', intervals: [0, 4, 7, 11], guideTone3rdSemi: 4, guideTone7thSemi: 11 },
      { romanNns: '16', relSemitones: 0, quality: '6', intervals: [0, 4, 7, 9], guideTone3rdSemi: 4, guideTone7thSemi: 9 }
    ]
  },
  {
    id: 'minor_plagal_1_17_4_4m',
    chunkCode: '1 - 17 - 4 - 4m',
    label: '1 - 17 - 4 - 4m (Secondary Dom to Borrowed Minor Plagal)',
    rootMotion: 'diatonic_nns',
    style: 'ballad',
    guideToneSummary: 'Root (1) drops to b7 on 17 (LKL/RKR), resolves to 3rd of 4 (6 via A+B), then lowers to b3 of 4m (b6 via A+LKL) before landing on 5.',
    steps: [
      { romanNns: '1', relSemitones: 0, quality: 'M', intervals: [0, 4, 7, 12], guideTone3rdSemi: 4, guideTone7thSemi: 0 },
      { romanNns: '17 (V7/IV)', relSemitones: 0, quality: 'dom7', intervals: [0, 4, 7, 10], guideTone3rdSemi: 4, guideTone7thSemi: 10 },
      { romanNns: '4', relSemitones: 5, quality: 'M', intervals: [0, 4, 7, 12], guideTone3rdSemi: 9, guideTone7thSemi: 5 },
      { romanNns: '4m', relSemitones: 5, quality: 'm', intervals: [0, 3, 7, 12], guideTone3rdSemi: 8, guideTone7thSemi: 5 }
    ]
  },
  {
    id: 'sec_dom_chain_37_67_27_57',
    chunkCode: '37 - 67 - 27 - 57',
    label: '37 - 67 - 27 - 57 (Ragtime / Western Swing Cycle of Dominants)',
    rootMotion: 'cycle_of_5ths',
    style: 'western_swing',
    guideToneSummary: 'Every 3rd of the active dominant becomes the b7th of the next dominant down a half-step (3rd ↔ b7th voice-leading lock).',
    steps: [
      { romanNns: '37 (V7/vi)', relSemitones: 4, quality: 'dom7', intervals: [0, 4, 7, 10], guideTone3rdSemi: 8, guideTone7thSemi: 2 },
      { romanNns: '67 (V7/ii)', relSemitones: 9, quality: 'dom7', intervals: [0, 4, 7, 10], guideTone3rdSemi: 1, guideTone7thSemi: 7 },
      { romanNns: '27 (V7/V)', relSemitones: 2, quality: 'dom7', intervals: [0, 4, 7, 10], guideTone3rdSemi: 6, guideTone7thSemi: 0 },
      { romanNns: '57', relSemitones: 7, quality: 'dom7', intervals: [0, 4, 7, 10], guideTone3rdSemi: 11, guideTone7thSemi: 5 }
    ]
  },
  {
    id: 'diminished_axis_1_s1dim_2m_57',
    chunkCode: '1 - #1°7 - 2m7 - 57',
    label: '1 - #1°7 - 2m7 - 57 (Chromatic Diminished-Axis Passing Walk)',
    rootMotion: 'minor_3rds',
    style: 'country_shuffle',
    guideToneSummary: 'Symmetrical diminished-7th axis (#1°7 functions as rootless 67b9) climbs chromatically into 2m7.',
    steps: [
      { romanNns: '1', relSemitones: 0, quality: 'M', intervals: [0, 4, 7, 12], guideTone3rdSemi: 4, guideTone7thSemi: 7 },
      { romanNns: '#1°7', relSemitones: 1, quality: 'dim7', intervals: [0, 3, 6, 9], guideTone3rdSemi: 4, guideTone7thSemi: 10 },
      { romanNns: '2m7', relSemitones: 2, quality: 'm7', intervals: [0, 3, 7, 10], guideTone3rdSemi: 5, guideTone7thSemi: 0 },
      { romanNns: '57', relSemitones: 7, quality: 'dom7', intervals: [0, 4, 7, 10], guideTone3rdSemi: 11, guideTone7thSemi: 5 }
    ]
  },
  {
    id: 'whole_step_backdoor_4_b77_1',
    chunkCode: '2m7 - 4 - b77 - 1',
    label: '2m7 - 4 - b77 - 1 (Whole-Step Backdoor Cadence)',
    rootMotion: 'whole_step',
    style: 'country_shuffle',
    guideToneSummary: 'b77 (whole-step below tonic) shares the minor-plagal guide tones and resolves upward by whole step to 1.',
    steps: [
      { romanNns: '2m7', relSemitones: 2, quality: 'm7', intervals: [0, 3, 7, 10], guideTone3rdSemi: 5, guideTone7thSemi: 0 },
      { romanNns: '4', relSemitones: 5, quality: 'M', intervals: [0, 4, 7, 12], guideTone3rdSemi: 9, guideTone7thSemi: 5 },
      { romanNns: 'b77', relSemitones: 10, quality: 'dom7', intervals: [0, 4, 7, 10], guideTone3rdSemi: 2, guideTone7thSemi: 8 },
      { romanNns: '1', relSemitones: 0, quality: 'M', intervals: [0, 4, 7, 12], guideTone3rdSemi: 4, guideTone7thSemi: 0 }
    ]
  }
];

export function neckToTuningSchema(neck: NeckType): TuningSchemaId {
  if (neck === 'c6') return 'C6_standard';
  if (neck === 'u12') return 'U12_universal';
  return 'E9_standard';
}

/**
 * Generates a pure sine wave Float32Array for deterministic unit testing of the YIN pitch detector.
 */
export function synthesizeTestSineWave(
  freqHz: number,
  sampleRate = 44100,
  numSamples = 2048,
  amplitude = 0.85
): Float32Array {
  const buf = new Float32Array(numSamples);
  for (let i = 0; i < numSamples; i++) {
    buf[i] = amplitude * Math.sin((2 * Math.PI * freqHz * i) / sampleRate);
  }
  return buf;
}

export interface YinPitchResult {
  freqHz: number;
  midiFloat: number;
  nearestMidi: number;
  noteName: string;
  noteNameWithOctave: string;
  centsDeviation: number;
  confidence: number;
}

/**
 * Real-time YIN Autocorrelation Pitch Detection Algorithm (de Cheveigné & Kawahara).
 * Measures fundamental frequency f0(t), nearest MIDI note, and microtonal cent deviation (+/- cents)
 * for monophonic voice ("Sing First") and pedal steel bar intonation / half-pedal / glissando grading.
 */
export function detectPitchYin(
  buffer: Float32Array,
  sampleRate: number,
  threshold = 0.15
): YinPitchResult | null {
  const n = buffer.length;
  if (n < 256 || sampleRate <= 0) return null;

  // Check RMS signal energy gate so silence/noise floor is ignored
  let sumSq = 0;
  for (let i = 0; i < n; i++) {
    sumSq += buffer[i] * buffer[i];
  }
  const rms = Math.sqrt(sumSq / n);
  if (rms < 0.01) return null;

  const halfN = Math.floor(n / 2);
  const minTau = Math.max(2, Math.floor(sampleRate / 1400)); // ~1400 Hz max
  const maxTau = Math.min(halfN - 1, Math.floor(sampleRate / 55)); // ~55 Hz min (A1)
  if (maxTau <= minTau) return null;

  const yinBuffer = new Float32Array(maxTau + 1);
  yinBuffer[0] = 1;

  // Step 1 & 2: Difference function d(tau) and Cumulative Mean Normalized Difference d'(tau)
  let runningSum = 0;
  for (let tau = 1; tau <= maxTau; tau++) {
    let deltaSum = 0;
    for (let i = 0; i < halfN; i++) {
      const diff = buffer[i] - buffer[i + tau];
      deltaSum += diff * diff;
    }
    runningSum += deltaSum;
    yinBuffer[tau] = runningSum > 0 ? (deltaSum * tau) / runningSum : 1;
  }

  // Step 3: Absolute threshold dip search
  let tauEstimate = -1;
  for (let tau = minTau; tau <= maxTau; tau++) {
    if (yinBuffer[tau] < threshold) {
      while (tau + 1 <= maxTau && yinBuffer[tau + 1] < yinBuffer[tau]) {
        tau++;
      }
      tauEstimate = tau;
      break;
    }
  }

  // Fallback to global minimum if within reasonable periodicity bound
  if (tauEstimate === -1) {
    let minVal = Infinity;
    let minIdx = -1;
    for (let tau = minTau; tau <= maxTau; tau++) {
      if (yinBuffer[tau] < minVal) {
        minVal = yinBuffer[tau];
        minIdx = tau;
      }
    }
    if (minVal < 0.42) {
      tauEstimate = minIdx;
    } else {
      return null;
    }
  }

  // Step 4: Parabolic interpolation around tauEstimate for sub-sample precision
  let betterTau = tauEstimate;
  if (tauEstimate > 1 && tauEstimate < maxTau) {
    const s0 = yinBuffer[tauEstimate - 1];
    const s1 = yinBuffer[tauEstimate];
    const s2 = yinBuffer[tauEstimate + 1];
    const denom = 2 * (2 * s1 - s2 - s0);
    if (Math.abs(denom) > 1e-9) {
      betterTau = tauEstimate + (s2 - s0) / denom;
    }
  }

  const freqHz = sampleRate / betterTau;
  if (!Number.isFinite(freqHz) || freqHz < 50 || freqHz > 1600) return null;

  const midiFloat = 69 + 12 * Math.log2(freqHz / 440);
  const nearestMidi = Math.round(midiFloat);
  const centsDeviation = Math.round((midiFloat - nearestMidi) * 100 * 10) / 10;
  const noteObj = new Note(nearestMidi);
  const confidence = Math.max(0, Math.min(1, 1 - yinBuffer[tauEstimate]));

  return {
    freqHz: Math.round(freqHz * 100) / 100,
    midiFloat,
    nearestMidi,
    noteName: noteObj.getName(),
    noteNameWithOctave: noteObj.getNameWithOctave(),
    centsDeviation,
    confidence: Math.round(confidence * 100) / 100
  };
}

/**
 * Computes the sounding MIDI numbers and concert pitch names for any MechanicalState
 * (including half-pedal 0.5 depression and forward/reverse bar slants) on the active PedalSteelGuitar.
 */
export function computeMechanicalStatePitches(
  state: MechanicalState,
  psg: PedalSteelGuitar
): Array<{
  stringNumber: number;
  effectiveFret: number;
  midiFloat: number;
  nearestMidi: number;
  pitchClassName: string;
  pitchWithOctave: string;
}> {
  const sortedStrings = [...state.activeStrings].sort((a, b) => a - b);
  const results: Array<{
    stringNumber: number;
    effectiveFret: number;
    midiFloat: number;
    nearestMidi: number;
    pitchClassName: string;
    pitchWithOctave: string;
  }> = [];

  sortedStrings.forEach((strNum, idx) => {
    const sIdx = strNum - 1;
    if (sIdx < 0 || sIdx >= psg.notes.length) return;

    // Apply bar slant offset: on a pedal steel, string 1 is highest/closest to front, higher string numbers are toward player.
    // A forward slant pushes the tip (higher-pitched / lower-numbered strings) +1 or +2 frets above the base fret.
    // A reverse slant pulls the tip -1 or -2 frets relative to the base fret on the highest-pitched string in the grip.
    let slantOffset = 0;
    if (sortedStrings.length >= 2 && idx === 0) {
      if (state.barSlant === 'forward_1') slantOffset = 1;
      else if (state.barSlant === 'forward_2') slantOffset = 2;
      else if (state.barSlant === 'reverse_1') slantOffset = -1;
      else if (state.barSlant === 'reverse_2') slantOffset = -2;
    }

    const effectiveFret = Math.max(0, Math.min(24, state.fret + slantOffset));
    const openCell = psg.getNoteAt(sIdx, effectiveFret);
    const baseMidi = openCell.openFretNote ? openCell.openFretNote.num : 60;

    const PEDAL_ALIAS_MAP: Record<string, string> = {
      A: 'P1',
      P1: 'A',
      B: 'P2',
      P2: 'B',
      C: 'P3',
      P3: 'C',
      D: 'P4',
      P4: 'D'
    };

    // Sum semitone pulls from activePedals (supporting 0.5 half-pedal depression) and activeLevers
    let semitoneDelta = 0;
    for (const p of state.activePedals) {
      const pullArr = psg.pedals[p.id] || (PEDAL_ALIAS_MAP[p.id] ? psg.pedals[PEDAL_ALIAS_MAP[p.id]] : undefined);
      if (pullArr && pullArr[sIdx]) {
        semitoneDelta += pullArr[sIdx] * p.depression;
      }
    }
    for (const lev of state.activeLevers) {
      const pullArr = psg.pedals[lev] || (PEDAL_ALIAS_MAP[lev] ? psg.pedals[PEDAL_ALIAS_MAP[lev]] : undefined);
      if (pullArr && pullArr[sIdx]) {
        semitoneDelta += pullArr[sIdx];
      }
    }

    const midiFloat = baseMidi + semitoneDelta;
    const nearestMidi = Math.round(midiFloat);
    const nObj = new Note(nearestMidi);

    results.push({
      stringNumber: strNum,
      effectiveFret,
      midiFloat,
      nearestMidi,
      pitchClassName: nObj.getName(),
      pitchWithOctave: nObj.getNameWithOctave()
    });
  });

  return results;
}

/**
 * Evaluates a user's submitted MechanicalState against a ProceduralExercisePrompt's restrictions and targetSolutions.
 */
export function evaluateMechanicalStateSolution(
  userState: MechanicalState,
  prompt: ProceduralExercisePrompt,
  psg: PedalSteelGuitar,
  stepIndex = 0
): {
  passed: boolean;
  pitchClassesMatched: boolean;
  restrictionsSatisfied: boolean;
  restrictionViolationReason?: string;
  soundingPitches: string[];
} {
  const sol = prompt.targetSolutions[stepIndex] || prompt.targetSolutions[0];
  const computed = computeMechanicalStatePitches(userState, psg);
  const soundingPitches = computed.map(c => c.pitchWithOctave);
  const soundingPCs = new Set(computed.map(c => Note.pitchClassFromName(c.pitchClassName)));

  // 1. Check guiding restrictions
  const { restrictions } = prompt;
  if (restrictions.fretWindow) {
    const [minF, maxF] = restrictions.fretWindow;
    if (userState.fret < minF || userState.fret > maxF) {
      return {
        passed: false,
        pitchClassesMatched: false,
        restrictionsSatisfied: false,
        restrictionViolationReason: `Bar Fret ${userState.fret} is outside the Stationary Pocket Lock (Frets ${minF}–${maxF}).`,
        soundingPitches
      };
    }
  }

  if (restrictions.forbidPedals && (userState.activePedals.length > 0 || userState.activeLevers.length > 0)) {
    return {
      passed: false,
      pitchClassesMatched: false,
      restrictionsSatisfied: false,
      restrictionViolationReason: 'No-Pedal / Slant-Only restriction active: solve using Bar Position & Slant without pedals/levers.',
      soundingPitches
    };
  }

  if (restrictions.allowedStrings && restrictions.allowedStrings.length > 0) {
    const allowedSet = new Set(restrictions.allowedStrings);
    const invalidStr = userState.activeStrings.find(s => !allowedSet.has(s));
    if (invalidStr !== undefined) {
      return {
        passed: false,
        pitchClassesMatched: false,
        restrictionsSatisfied: false,
        restrictionViolationReason: `String ${invalidStr} is outside the allowed string set (${restrictions.allowedStrings.join(', ')}).`,
        soundingPitches
      };
    }
  }

  if (!sol) {
    return {
      passed: true,
      pitchClassesMatched: true,
      restrictionsSatisfied: true,
      soundingPitches
    };
  }

  // 2. Check if userState matches any precomputed validMechanicalStates OR produces all required target pitch classes
  const directStateMatch = sol.validMechanicalStates.some(valid => {
    if (valid.fret !== userState.fret) return false;
    if (valid.barSlant !== userState.barSlant) return false;
    const validPedalIds = valid.activePedals.map(p => `${p.id}:${p.depression}`).sort().join(',');
    const userPedalIds = userState.activePedals.map(p => `${p.id}:${p.depression}`).sort().join(',');
    const validLevers = [...valid.activeLevers].sort().join(',');
    const userLevers = [...userState.activeLevers].sort().join(',');
    return validPedalIds === userPedalIds && validLevers === userLevers;
  });

  const targetPCs = sol.targetPitchesConcert.map(p => {
    const clean = p.replace(/[0-9-]/g, '');
    return Note.pitchClassFromName(clean);
  });

  const allTargetPCsPresent =
    targetPCs.length > 0 &&
    userState.activeStrings.length >= targetPCs.length &&
    targetPCs.every(pc => soundingPCs.has(pc));

  const passed = directStateMatch || allTargetPCsPresent;

  return {
    passed,
    pitchClassesMatched: allTargetPCsPresent || directStateMatch,
    restrictionsSatisfied: true,
    soundingPitches
  };
}

/**
 * Generates a unique, non-repeating 4-to-8-bar sight-reading etude (TabStep[]) and content hash
 * for Pillar 4 ("Read, Read, Read"). Never repeats any hash in `excludedHashes`.
 */
export function generateSightReadingEtudeSteps(
  keyCenter: string,
  masteryStage: MasteryStage,
  psg: PedalSteelGuitar,
  excludedHashes: string[] = [],
  seedOffset = 0
): {
  hash: string;
  steps: TabStep[];
  barsCount: number;
  targetLandingState: MechanicalState;
  targetLandingNote: string;
  performanceCueSummary: string;
} {
  const keyPc = Note.pitchClassFromName(keyCenter);
  const barsCount = masteryStage >= 3 ? 8 : 4;
  const scaleOffsets = [0, 2, 4, 5, 7, 9, 11, 12];
  const excludedSet = new Set(excludedHashes);

  let attempt = 0;
  while (attempt < 64) {
    const salt = seedOffset + attempt * 17 + keyPc * 31 + masteryStage * 7;
    const steps: TabStep[] = [];
    const hashTokens: string[] = [`K:${keyCenter}`, `S:${masteryStage}`, `B:${barsCount}`];

    let lastState: MechanicalState = {
      fret: (keyPc + 3) % 12,
      barSlant: 'straight',
      activePedals: [],
      activeLevers: [],
      activeStrings: [5],
      blockingMethod: 'palm'
    };
    let lastNoteName = `${keyCenter}4`;

    for (let bar = 0; bar < barsCount; bar++) {
      const notesInBar = bar === barsCount - 1 ? 2 : 4;
      for (let beat = 0; beat < notesInBar; beat++) {
        const dur = notesInBar === 2 ? 'h' : 'q';
        const degIdx = (salt + bar * 3 + beat * 2) % scaleOffsets.length;
        const targetSemi = scaleOffsets[degIdx];
        const targetMidi = 60 + keyPc + targetSemi - (targetSemi > 7 ? 12 : 0);

        // Find a clean single-note or dyad placement on strings 3..8
        let chosenStrIdx = 4;
        let chosenFret = Math.max(0, Math.min(15, (keyPc + degIdx) % 12));
        let chosenMechs: string[] = [];

        for (const candStr of [3, 4, 5, 2, 7]) {
          if (candStr >= psg.notes.length) continue;
          const openMidi = psg.getNoteAt(candStr, 0).openFretNote?.num || 60;
          const diff = targetMidi - openMidi;
          if (diff >= 0 && diff <= 15) {
            chosenStrIdx = candStr;
            chosenFret = diff;
            chosenMechs = [];
            break;
          }
          // Check with Pedal A or B
          for (const mech of ['A', 'B']) {
            const pull = psg.pedals[mech]?.[candStr] || 0;
            if (pull !== 0 && diff - pull >= 0 && diff - pull <= 15) {
              chosenStrIdx = candStr;
              chosenFret = diff - pull;
              chosenMechs = [mech];
              break;
            }
          }
        }

        const soundingCell = psg.getNoteAt(chosenStrIdx, chosenFret);
        const soundingMidi =
          (soundingCell.openFretNote?.num || 60) +
          chosenMechs.reduce((acc, m) => acc + (psg.pedals[m]?.[chosenStrIdx] || 0), 0);
        const noteObj = new Note(soundingMidi);

        steps.push({
          type: 'note',
          duration: dur,
          chordLabel: beat === 0 ? `Bar ${bar + 1}` : '',
          notes: {
            [chosenStrIdx]: {
              fret: chosenFret,
              mechs: chosenMechs,
              art: 'pluck',
              tie: false,
              midi: soundingMidi
            }
          }
        });

        hashTokens.push(`S${chosenStrIdx + 1}F${chosenFret}${chosenMechs.join('')}:${dur}`);
        lastState = {
          fret: chosenFret,
          barSlant: 'straight',
          activePedals: chosenMechs.map(id => ({ id, depression: 1.0 as const })),
          activeLevers: [],
          activeStrings: [chosenStrIdx + 1],
          blockingMethod: 'palm'
        };
        lastNoteName = noteObj.getNameWithOctave();
      }
      if (bar < barsCount - 1) {
        steps.push({ type: 'bar' });
      }
    }

    const hash = `sr_${hashTokens.join('_')}`;
    if (!excludedSet.has(hash)) {
      const mechLabel =
        lastState.activePedals.length > 0
          ? lastState.activePedals.map(p => p.id).join('+')
          : 'Open';
      return {
        hash,
        steps,
        barsCount,
        targetLandingState: lastState,
        targetLandingNote: lastNoteName,
        performanceCueSummary: `${barsCount}-Bar Etude in ${keyCenter} Major • Final downbeat lands on String ${lastState.activeStrings[0]} at Fret ${lastState.fret} (${mechLabel})`
      };
    }
    attempt++;
  }

  // Fallback unique hash if 64 attempts exhausted
  const fallbackHash = `sr_${keyCenter}_${masteryStage}_${Date.now()}_${seedOffset}`;
  return {
    hash: fallbackHash,
    steps: [
      {
        type: 'note',
        duration: 'w',
        chordLabel: 'Bar 1',
        notes: { 4: { fret: 3, mechs: ['A'], art: 'pluck', tie: false, midi: 62 } }
      }
    ],
    barsCount: 4,
    targetLandingState: {
      fret: 3,
      barSlant: 'straight',
      activePedals: [{ id: 'A', depression: 1.0 }],
      activeLevers: [],
      activeStrings: [5],
      blockingMethod: 'palm'
    },
    targetLandingNote: 'D4',
    performanceCueSummary: `4-Bar Etude in ${keyCenter} • Lands at Fret 3 (+A)`
  };
}

/**
 * Constraint-Satisfaction Procedural Exercise Generator (Section 4 & Section 5 of v2.0 Spec).
 * Dynamically synthesizes a `ProceduralExercisePrompt` by combining:
 *  - Axis 1: AccompanimentContext (Modal Drone, Functional Chunks, Tritone/Sec-Dom Subs, Vehicular Archetypes)
 *  - Axis 2: MechanicalConstraint (Stationary Bar Pocket, String Pair, Slant-Only, Derivative Grip Mutation)
 *  - Axis 3: PerformanceMode (Monophonic, Dyadic, Chordal, Textural/Glissando)
 *  - Axis 4: MasteryStage (1..4)
 *  - Axis 5: Active Pillar (P1..P5) & InputModality (away_from_steel, monophonic_mic, unmonitored_steel)
 */
export function generateProceduralExercisePrompt(params: {
  pillarId: PillarId;
  neck: NeckType;
  psg: PedalSteelGuitar;
  keyCenter: string;
  masteryStage: MasteryStage;
  modality: InputModality;
  tempoBpm?: number;
  excludedSightReadingHashes?: string[];
  variantIndex?: number;
}): ProceduralExercisePrompt {
  const {
    pillarId,
    neck,
    psg,
    keyCenter,
    masteryStage,
    modality,
    tempoBpm = 108,
    excludedSightReadingHashes = [],
    variantIndex = 0
  } = params;

  const tuningSchema = neckToTuningSchema(neck);
  const keyPc = Note.pitchClassFromName(keyCenter);
  const rootMidi = 60 + keyPc;
  const bassRootMidi = 36 + keyPc;

  // Determine open Tonic fret on the active neck (on E9th, E=0 -> Fret = (keyPc - 4 + 12) % 12; on C6th, C=0 -> Fret = keyPc)
  const openTonicFret =
    neck === 'c6' ? keyPc % 12 : (((keyPc - 4) % 12) + 12) % 12;
  const abPivotFret = (((openTonicFret - 5) % 12) + 12) % 12;

  // =========================================================================
  // PILLAR 1: "THE INTERMINABLE" AURAL COLOR & SCALE-DEGREE ENGINE
  // =========================================================================
  if (pillarId === 'p1_interminable_ear') {
    const eligibleTensions = INTERMINABLE_TENSION_HIERARCHY.filter(
      t => t.minStage <= masteryStage
    );
    const chosenTension =
      eligibleTensions[variantIndex % eligibleTensions.length] ||
      INTERMINABLE_TENSION_HIERARCHY[0];

    const targetMidi = rootMidi + chosenTension.semitonesFromTonic;
    const targetNote = new Note(targetMidi);

    // Solve where this tension lives within a +/- 2 fret pocket around openTonicFret
    const pocketMin = Math.max(0, openTonicFret - 2);
    const pocketMax = Math.min(24, openTonicFret + 2);
    const validStates: MechanicalState[] = [];

    for (let sIdx = 0; sIdx < Math.min(10, psg.notes.length); sIdx++) {
      for (let f = pocketMin; f <= pocketMax; f++) {
        const openCell = psg.getNoteAt(sIdx, f);
        if (openCell.openFretNote && openCell.openFretNote.getPitchClass() === targetNote.getPitchClass()) {
          validStates.push({
            fret: f,
            barSlant: 'straight',
            activePedals: [],
            activeLevers: [],
            activeStrings: [sIdx + 1],
            blockingMethod: 'palm'
          });
        }
        for (const mech of ['A', 'B', 'C', 'LKL', 'LKR', 'RKL', 'RKR']) {
          const pull = psg.pedals[mech]?.[sIdx] || 0;
          if (pull !== 0 && openCell.openFretNote) {
            const bentNote = openCell.openFretNote.addHalfSteps(pull);
            if (bentNote.getPitchClass() === targetNote.getPitchClass()) {
              const isPedal = ['A', 'B', 'C', 'P4', 'P5', 'P6', 'P7', 'P8'].includes(mech);
              validStates.push({
                fret: f,
                barSlant: 'straight',
                activePedals: isPedal ? [{ id: mech, depression: 1.0 }] : [],
                activeLevers: isPedal ? [] : [mech],
                activeStrings: [sIdx + 1],
                blockingMethod: 'palm'
              });
            }
          }
        }
      }
    }

    if (validStates.length === 0) {
      validStates.push({
        fret: openTonicFret,
        barSlant: 'straight',
        activePedals: [],
        activeLevers: [],
        activeStrings: [4],
        blockingMethod: 'palm'
      });
    }

    const primaryValid = validStates[0];
    const mechSummary =
      primaryValid.activePedals.length > 0
        ? `Pedal ${primaryValid.activePedals.map(p => p.id).join('+')}`
        : primaryValid.activeLevers.length > 0
        ? `Lever ${primaryValid.activeLevers.join('+')}`
        : 'Open';

    return {
      id: `p1_${tuningSchema}_${keyCenter}_st${masteryStage}_v${variantIndex}`,
      pillarId: 'p1_interminable_ear',
      tuningSchema,
      keyCenter,
      masteryStage,
      performanceMode: masteryStage >= 3 ? 'dyadic' : 'monophonic',
      requiredModality: modality,
      title: `The Interminable Drone — Tension Order #${chosenTension.orderIndex} in ${keyCenter}`,
      directiveText:
        modality === 'monophonic_mic'
          ? `Over the continuous ${keyCenter} modal drone, SING the target scale-degree color first ("Ears → Mind → Hands"), then play it cleanly on your steel within ±15 cents:`
          : `Listen to the sustained tension tone sounding over the ${keyCenter} modal drone. Identify its Scale Degree on the Tension Board AND lock its Pocket Coordinate (Frets ${pocketMin}–${pocketMax}) on the ${neck.toUpperCase()} console:`,
      subDirectiveText: `Hierarchy Order: 1 → 5 → 3 → 7 → 11 → 9 → 13 • Pocket Window: Frets ${pocketMin}–${pocketMax}`,
      callPhraseNotes: [
        { midi: rootMidi - 12, delaySec: 0, durationSec: 1.45 },
        { midi: rootMidi - 5, delaySec: 0.02, durationSec: 1.45 },
        { midi: targetMidi, delaySec: 0.25, durationSec: 1.35 }
      ],
      accompaniment: {
        style: 'modal_drone',
        tempoBpm,
        timeSignature: '4/4',
        rootMotion: 'static_drone',
        chords: [
          {
            romanNns: '1 (Modal Drone)',
            concertSymbol: `${keyCenter} Drone`,
            durationBeats: 4,
            voicingMidi: [rootMidi - 12, rootMidi - 5, rootMidi, rootMidi + 4],
            bassLineMidi: [bassRootMidi, bassRootMidi + 7, bassRootMidi, bassRootMidi + 7]
          }
        ],
        bookClosedMode: true
      },
      requirePreSinging: modality === 'monophonic_mic',
      restrictions: {
        fretWindow: [pocketMin, pocketMax]
      },
      targetSolutions: [
        {
          stepIndex: 0,
          targetPitchesConcert: [targetNote.getNameWithOctave()],
          targetScaleDegrees: [chosenTension.degree],
          validMechanicalStates: validStates,
          centTolerance: 15
        }
      ],
      explanation: {
        title: `Scale Degree ${chosenTension.tensionLabel} in ${keyCenter} (${targetNote.getNameWithOctave()})`,
        fretboardMathBreakdown: `In ${keyCenter} on ${neck.toUpperCase()}, the Open Tonic pocket is Fret ${openTonicFret}. Degree ${chosenTension.degree} (${targetNote.getName()}) sits inside the pocket at Fret ${primaryValid.fret}, String ${primaryValid.activeStrings[0]} (${mechSummary}).`,
        voiceLeadingNotes: chosenTension.colorDescription,
        historicalContext:
          'Modeled on Jerry Coker\'s "Interminable" modal ear-training project: internalize each degree\'s gravitational tension against an unbroken tonic drone.'
      }
    };
  }

  // =========================================================================
  // PILLAR 2: DUAL-NECK SCHEMA & "FRETBOARD MATH" SIMULATOR
  // =========================================================================
  if (pillarId === 'p2_schema_math') {
    const subType = variantIndex % 3; // 0 = Multi-step Fretboard Math, 1 = Half-Pedal / Split Mutation, 2 = Slant-Only Dyad

    if (subType === 1 && neck !== 'c6') {
      // Half-Pedal / Split-Tuning Minor Inflection Drill
      const targetMinorRoot = keyCenter;
      const minorThirdNote = new Note(rootMidi + 3);
      const fifthNote = new Note(rootMidi + 7);
      const rootNoteObj = new Note(rootMidi);

      // At the A+B IV fret (abPivotFret), engaging Pedal B + Half-Pedal A (0.5 depression lowers the whole-step raise to a 1-semitone minor 3rd!)
      const halfPedalState: MechanicalState = {
        fret: abPivotFret,
        barSlant: 'straight',
        activePedals: [
          { id: 'A', depression: 0.5 },
          { id: 'B', depression: 1.0 }
        ],
        activeLevers: [],
        activeStrings: [4, 5, 6],
        blockingMethod: 'palm'
      };

      return {
        id: `p2_halfpedal_${tuningSchema}_${keyCenter}_st${masteryStage}_v${variantIndex}`,
        pillarId: 'p2_schema_math',
        tuningSchema,
        keyCenter,
        masteryStage,
        performanceMode: 'chordal',
        requiredModality: modality,
        title: `Half-Pedal & Split Compensation Math — ${targetMinorRoot} Minor Pocket`,
        directiveText: `Start at the A+B Subdominant Pivot Fret (Fret ${abPivotFret}) where A+B voices ${keyCenter} Major on Strings 4–5–6. Mutate Pedal A to HALF-PEDAL (0.5 depression) with Pedal B full to voice ${targetMinorRoot} Minor (${rootNoteObj.getName()}–${minorThirdNote.getName()}–${fifthNote.getName()}):`,
        subDirectiveText: `Stationary Bar Lock at Fret ${abPivotFret} • Engage A (0.5 Half-Pedal) + B (1.0 Full) on Strings 4, 5, 6`,
        mathChainSteps: [
          `1. Anchor Bar at Fret ${abPivotFret} on ${neck.toUpperCase()} Strings 4, 5, 6`,
          `2. Engage Pedal B (1.0 Full) → raises String 6 to Root (${rootNoteObj.getName()})`,
          `3. Engage Pedal A to 0.5 HALF-PEDAL → raises String 5 by +1 semitone to Minor 3rd (${minorThirdNote.getName()}) instead of Major 3rd`,
          `4. Verify Concert Voicing: ${targetMinorRoot} Minor Triad (${rootNoteObj.getName()}–${minorThirdNote.getName()}–${fifthNote.getName()})`
        ],
        callPhraseNotes: [
          { midi: rootMidi, delaySec: 0, durationSec: 1.1 },
          { midi: rootMidi + 3, startMidi: rootMidi + 4, delaySec: 0.03, durationSec: 1.1 },
          { midi: rootMidi + 7, delaySec: 0.06, durationSec: 1.1 }
        ],
        accompaniment: {
          style: 'ballad',
          tempoBpm,
          timeSignature: '4/4',
          rootMotion: 'diatonic_nns',
          chords: [
            {
              romanNns: '4',
              concertSymbol: `${keyCenter}`,
              durationBeats: 2,
              voicingMidi: [rootMidi, rootMidi + 4, rootMidi + 7],
              bassLineMidi: [bassRootMidi, bassRootMidi + 7]
            },
            {
              romanNns: '4m',
              concertSymbol: `${keyCenter}m`,
              durationBeats: 2,
              voicingMidi: [rootMidi, rootMidi + 3, rootMidi + 7],
              bassLineMidi: [bassRootMidi, bassRootMidi + 7]
            }
          ],
          bookClosedMode: false
        },
        requirePreSinging: false,
        restrictions: {
          fretWindow: [abPivotFret, abPivotFret],
          allowedStrings: [4, 5, 6]
        },
        targetSolutions: [
          {
            stepIndex: 0,
            targetPitchesConcert: [
              rootNoteObj.getNameWithOctave(),
              minorThirdNote.getNameWithOctave(),
              fifthNote.getNameWithOctave()
            ],
            targetScaleDegrees: ['1', 'b3', '5'],
            validMechanicalStates: [halfPedalState],
            centTolerance: 15
          }
        ],
        explanation: {
          title: `Half-Pedal A (0.5) Minor Plagal Inflection at Fret ${abPivotFret}`,
          fretboardMathBreakdown: `At Fret ${abPivotFret}, Strings 6–5–4 with Full A+B produce ${keyCenter} Major (1–3–5). Feathering Pedal A to 0.5 depression lowers String 5 by 100 cents from Major 3rd to Minor 3rd (${minorThirdNote.getName()}), creating ${keyCenter} Minor without moving the bar.`,
          voiceLeadingNotes: 'Classic country minor-plagal (IV → iv → I) feathering technique.',
          historicalContext: 'Lloyd Green & Buddy Emmons half-pedal minor-plagal articulation.'
        }
      };
    }

    if (subType === 2) {
      // Slant-Only (Forbid Pedals) Dyadic Constraint
      const slantFret = openTonicFret;
      const slantState: MechanicalState = {
        fret: slantFret,
        barSlant: 'forward_1',
        activePedals: [],
        activeLevers: [],
        activeStrings: [4, 5],
        blockingMethod: 'pick'
      };
      const computedSlant = computeMechanicalStatePitches(slantState, psg);

      return {
        id: `p2_slant_${tuningSchema}_${keyCenter}_st${masteryStage}_v${variantIndex}`,
        pillarId: 'p2_schema_math',
        tuningSchema,
        keyCenter,
        masteryStage,
        performanceMode: 'dyadic',
        requiredModality: modality,
        title: `No-Pedal Bar-Slant Dyad Lock (${neck.toUpperCase()})`,
        directiveText: `Pedals & Levers are FORBIDDEN. Set the bar at Fret ${slantFret} with a FORWARD SLANT (+1 Fret) across Strings 4 & 5 to voice the slanted dyad (${computedSlant.map(c => c.pitchClassName).join(' + ')}):`,
        subDirectiveText: 'Guiding Restriction: Forbid Pedals • Use Forward Slant (+1) on Strings 4 & 5',
        mathChainSteps: [
          `1. Base Bar Fret: ${slantFret} (Pedals & Levers Locked OFF)`,
          `2. Apply Forward Bar Slant (+1) so String 4 sits at Fret ${slantFret + 1} while String 5 sits at Fret ${slantFret}`,
          `3. Select Strings 4 & 5 with Pick Blocking`
        ],
        callPhraseNotes: computedSlant.map((c, idx) => ({
          midi: c.nearestMidi,
          delaySec: idx * 0.04,
          durationSec: 1.05
        })),
        accompaniment: {
          style: 'western_swing',
          tempoBpm,
          timeSignature: '4/4',
          rootMotion: 'cycle_of_5ths',
          chords: [
            {
              romanNns: '16',
              concertSymbol: `${keyCenter}6`,
              durationBeats: 4,
              voicingMidi: computedSlant.map(c => c.nearestMidi),
              bassLineMidi: [bassRootMidi, bassRootMidi + 4, bassRootMidi + 7, bassRootMidi + 9]
            }
          ],
          bookClosedMode: false
        },
        requirePreSinging: false,
        restrictions: {
          fretWindow: [Math.max(0, slantFret - 1), Math.min(24, slantFret + 2)],
          forbidPedals: true,
          allowedStrings: [4, 5]
        },
        targetSolutions: [
          {
            stepIndex: 0,
            targetPitchesConcert: computedSlant.map(c => c.pitchWithOctave),
            targetScaleDegrees: ['1', '3'],
            validMechanicalStates: [slantState],
            centTolerance: 15
          }
        ],
        explanation: {
          title: `Forward Bar Slant (+1) at Fret ${slantFret} on ${neck.toUpperCase()}`,
          fretboardMathBreakdown: `With String 5 at Fret ${slantFret} and String 4 slanted forward +1 to Fret ${slantFret + 1}, the bar physically simulates a half-step raise on the upper string without touching the pedals.`,
          voiceLeadingNotes: 'Prevents the "lazy left hand" mechanical trap by keeping forward/reverse bar slants fluent alongside pedal pulls.',
          historicalContext: 'Jerry Byrd & Speedy West non-pedal slant vocabulary.'
        }
      };
    }

    // Default subType === 0: Multi-step "Fretboard Math" Chain Prompt
    const startFret = 3;
    const slideDelta = 3; // minor 3rd up -> Fret 6
    const finalFret = startFret + slideDelta;
    const finalState: MechanicalState = {
      fret: finalFret,
      barSlant: 'straight',
      activePedals: [{ id: 'B', depression: 1.0 }],
      activeLevers: [],
      activeStrings: [4, 5, 6],
      blockingMethod: 'palm'
    };
    const finalPitches = computeMechanicalStatePitches(finalState, psg);

    return {
      id: `p2_chain_${tuningSchema}_${keyCenter}_st${masteryStage}_v${variantIndex}`,
      pillarId: 'p2_schema_math',
      tuningSchema,
      keyCenter,
      masteryStage,
      performanceMode: 'chordal',
      requiredModality: modality,
      title: `Multi-Step "Fretboard Math" Chain (${neck.toUpperCase()} Schema)`,
      directiveText: `Compute this 4-step mechanical chain in your head and configure the final state on the Virtual Steel Console:`,
      subDirectiveText: 'Ears → Mind → Hands: Do the fretboard math before touching the strings',
      mathChainSteps: [
        `Step 1: Start at Open ${neck.toUpperCase()} Fret ${startFret} on Strings 4, 5, 6`,
        `Step 2: Engage A + B Pedals (Subdominant IV pivot)`,
        `Step 3: Slide the bar UP a minor 3rd (+${slideDelta} frets → Fret ${finalFret})`,
        `Step 4: Release Pedal A (keeping ONLY Pedal B engaged on Strings 4, 5, 6)`
      ],
      callPhraseNotes: finalPitches.map((p, i) => ({
        midi: p.nearestMidi,
        delaySec: i * 0.03,
        durationSec: 1.1
      })),
      accompaniment: {
        style: 'country_shuffle',
        tempoBpm,
        timeSignature: '4/4',
        rootMotion: 'cycle_of_5ths',
        chords: [
          {
            romanNns: '1',
            concertSymbol: finalPitches.map(p => p.pitchClassName).join('/'),
            durationBeats: 4,
            voicingMidi: finalPitches.map(p => p.nearestMidi),
            bassLineMidi: [bassRootMidi, bassRootMidi + 7, bassRootMidi, bassRootMidi + 7]
          }
        ],
        bookClosedMode: true
      },
      requirePreSinging: false,
      restrictions: {
        fretWindow: [finalFret - 1, finalFret + 1],
        allowedStrings: [4, 5, 6]
      },
      targetSolutions: [
        {
          stepIndex: 0,
          targetPitchesConcert: finalPitches.map(p => p.pitchWithOctave),
          targetScaleDegrees: ['1', '3', '6'],
          validMechanicalStates: [finalState],
          centTolerance: 15
        }
      ],
      explanation: {
        title: `Fretboard Math Result: Fret ${finalFret} + Pedal B (${finalPitches.map(p => p.pitchClassName).join('–')})`,
        fretboardMathBreakdown: `Fret ${startFret} + minor 3rd (+3 frets) = Fret ${finalFret}. Releasing Pedal A while holding Pedal B on Strings 4–5–6 yields ${finalPitches.map(p => p.pitchWithOctave).join(', ')}.`,
        voiceLeadingNotes: 'Holding Pedal B alone on E9th Strings 4–5–6 creates a suspended/sixth pivot voicing.',
        historicalContext: 'Solstad Schema Theory: mental manipulation of open-position references across the neck.'
      }
    };
  }

  // =========================================================================
  // PILLAR 3: "BOOK-CLOSED" NNS & FUNCTIONAL CHUNKING LAB
  // =========================================================================
  if (pillarId === 'p3_nns_chunks') {
    const chunk = BOOK_CLOSED_NNS_CHUNKS[variantIndex % BOOK_CLOSED_NNS_CHUNKS.length];
    const pocketMin = Math.max(0, openTonicFret - 1);
    const pocketMax = Math.min(24, openTonicFret + 2);

    const chordsSpec: AccompanimentSpec['chords'] = chunk.steps.map(st => {
      const cRootPc = (keyPc + st.relSemitones) % 12;
      const cRootName = CHROMATIC_SHARP[cRootPc];
      const suffix =
        st.quality === 'm7'
          ? 'm7'
          : st.quality === 'dom7'
          ? '7'
          : st.quality === 'M7'
          ? 'Maj7'
          : st.quality === 'm'
          ? 'm'
          : st.quality === 'dim7'
          ? '°7'
          : '';
      const base = 48 + cRootPc;
      return {
        romanNns: st.romanNns,
        concertSymbol: `${cRootName}${suffix}`,
        durationBeats: 4,
        voicingMidi: st.intervals.map(semi => base + semi),
        bassLineMidi: [base - 12, base - 5, base - 12, base - 5]
      };
    });

    const callNotes: Array<{ midi: number; delaySec: number; durationSec: number }> = [];
    chordsSpec.forEach((ch, cIdx) => {
      const startSec = cIdx * 0.68;
      ch.voicingMidi.forEach((m, vIdx) => {
        callNotes.push({
          midi: m,
          delaySec: startSec + vIdx * 0.015,
          durationSec: 0.58
        });
      });
    });

    const landingState: MechanicalState = {
      fret: openTonicFret,
      barSlant: 'straight',
      activePedals: [],
      activeLevers: [],
      activeStrings: [4, 5, 6],
      blockingMethod: 'palm'
    };
    const landingPitches = computeMechanicalStatePitches(landingState, psg);

    return {
      id: `p3_chunk_${chunk.id}_${keyCenter}_st${masteryStage}_v${variantIndex}`,
      pillarId: 'p3_nns_chunks',
      tuningSchema,
      keyCenter,
      masteryStage,
      performanceMode: 'dyadic',
      requiredModality: modality,
      title: `"Book-Closed" NNS Chunking & Guide-Tone Path in ${keyCenter}`,
      directiveText: `With the chart turned over ("Book Closed"), listen to the 4-chord rhythm section progression in ${keyCenter}. Step 1: Identify the NNS functional chunk. Step 2: Lock the resolving Tonic Pocket grip at Fret ${openTonicFret}:`,
      subDirectiveText: `Root Motion: ${chunk.rootMotion.replace(/_/g, ' ')} • Pocket Lock: Frets ${pocketMin}–${pocketMax}`,
      nnsChunkOptions: BOOK_CLOSED_NNS_CHUNKS.map(c => c.label),
      targetNnsChunk: chunk.label,
      callPhraseNotes: callNotes,
      accompaniment: {
        style: chunk.style,
        tempoBpm,
        timeSignature: '4/4',
        rootMotion: chunk.rootMotion,
        chords: chordsSpec,
        bookClosedMode: true
      },
      requirePreSinging: false,
      restrictions: {
        fretWindow: [pocketMin, pocketMax]
      },
      targetSolutions: [
        {
          stepIndex: 0,
          targetPitchesConcert: landingPitches.map(p => p.pitchWithOctave),
          targetScaleDegrees: ['1', '3', '5'],
          validMechanicalStates: [landingState],
          centTolerance: 15
        }
      ],
      explanation: {
        title: `NNS Chunk: ${chunk.label} in Key of ${keyCenter}`,
        fretboardMathBreakdown: `In Key of ${keyCenter}, ${chunk.chunkCode} spells: ${chordsSpec.map(c => `${c.romanNns} (${c.concertSymbol})`).join(' → ')}.`,
        voiceLeadingNotes: chunk.guideToneSummary,
        historicalContext: 'Nashville studio "Book-Closed" ear charting: hear functional chunks as unified harmonic gestures.'
      }
    };
  }

  // =========================================================================
  // PILLAR 4: THE "READ, READ, READ" PROCEDURAL SIGHT-READING ENGINE
  // =========================================================================
  if (pillarId === 'p4_sight_reading') {
    const etude = generateSightReadingEtudeSteps(
      keyCenter,
      masteryStage,
      psg,
      excludedSightReadingHashes,
      variantIndex
    );

    const callNotes: Array<{ midi: number; delaySec: number; durationSec: number }> = [];
    let tCursor = 0;
    for (const st of etude.steps) {
      if (st.type === 'note' && st.notes) {
        const durSec = st.duration === 'h' ? 0.7 : 0.38;
        for (const n of Object.values(st.notes)) {
          callNotes.push({
            midi: n.midi ?? 60,
            delaySec: tCursor,
            durationSec: durSec * 0.9
          });
        }
        tCursor += durSec;
      }
    }

    return {
      id: `p4_sr_${etude.hash}`,
      pillarId: 'p4_sight_reading',
      tuningSchema,
      keyCenter,
      masteryStage,
      performanceMode: 'monophonic',
      requiredModality: modality,
      title: `Procedural Sight-Reading Etude (${etude.barsCount} Bars in ${keyCenter})`,
      directiveText: `Complete the 10-Second Navy School Pre-Read Scan (I. Rhythm → II. Pitch/Key → III. Performance Cues → IV. Execute). Then sight-read the score and lock the final downbeat landing coordinate on the ${neck.toUpperCase()} console:`,
      subDirectiveText: `Hard Constraint: MAX 2 TAKES before score is permanently recycled • Hash: ${etude.hash.slice(0, 18)}`,
      sightReadingHash: etude.hash,
      sightReadingSteps: etude.steps,
      callPhraseNotes: callNotes,
      accompaniment: {
        style: 'country_shuffle',
        tempoBpm,
        timeSignature: '4/4',
        rootMotion: 'diatonic_nns',
        chords: [
          {
            romanNns: '1',
            concertSymbol: keyCenter,
            durationBeats: 4,
            voicingMidi: [rootMidi - 12, rootMidi - 8, rootMidi - 5, rootMidi],
            bassLineMidi: [bassRootMidi, bassRootMidi + 7, bassRootMidi, bassRootMidi + 7]
          }
        ],
        bookClosedMode: false
      },
      requirePreSinging: false,
      restrictions: {
        maxSightReadingTakes: 2
      },
      targetSolutions: [
        {
          stepIndex: 0,
          targetPitchesConcert: [etude.targetLandingNote],
          targetScaleDegrees: ['1'],
          validMechanicalStates: [etude.targetLandingState],
          centTolerance: 15
        }
      ],
      explanation: {
        title: `Sight-Reading Etude Analysis (${etude.performanceCueSummary})`,
        fretboardMathBreakdown: etude.performanceCueSummary,
        voiceLeadingNotes:
          'Navy School 4-Step Protocol: Scan Time Signature & Rhythms first, Key Signature & accidentals second, Pedal/Bar shift cues third, then execute without stopping.',
        historicalContext:
          'Mandate: Play each sight-reading page NO MORE than twice through so memory never masquerades as reading.'
      }
    };
  }

  // =========================================================================
  // PILLAR 5: REFLEXIVE CALL-AND-RESPONSE & "SWITCHING GEARS" STUDIO
  // =========================================================================
  const cell = DIGITAL_PATTERN_CELLS[variantIndex % DIGITAL_PATTERN_CELLS.length];
  const gears: Array<NonNullable<ProceduralExercisePrompt['restrictions']['rhythmicGear']>> = [
    'quarters',
    'eighths',
    'triplets',
    'quintuplets',
    '3_over_4'
  ];
  const activeGear = gears[(masteryStage + variantIndex) % gears.length];
  const gearSpacingSec =
    activeGear === 'quarters'
      ? 0.48
      : activeGear === 'eighths'
      ? 0.26
      : activeGear === 'triplets'
      ? 0.19
      : activeGear === 'quintuplets'
      ? 0.14
      : 0.32;

  const callNotes = cell.semitones.map((semi, idx) => ({
    midi: rootMidi + semi,
    startMidi: idx === 2 ? rootMidi + semi - 2 : undefined,
    delaySec: idx * gearSpacingSec,
    durationSec: gearSpacingSec * 0.9
  }));

  const targetLandingMidi = rootMidi + cell.semitones[cell.semitones.length - 1];
  const targetLandingNote = new Note(targetLandingMidi);

  const responseState: MechanicalState = {
    fret: openTonicFret,
    barSlant: 'straight',
    activePedals: [],
    activeLevers: [],
    activeStrings: [5],
    blockingMethod: 'trailing_finger'
  };

  return {
    id: `p5_reflex_${tuningSchema}_${keyCenter}_st${masteryStage}_v${variantIndex}`,
    pillarId: 'p5_reflexive_gears',
    tuningSchema,
    keyCenter,
    masteryStage,
    performanceMode: 'textural_glissando',
    requiredModality: modality,
    title: `Reflexive Call-and-Response — Cell [${cell.code}] in Gear: ${activeGear.toUpperCase()}`,
    directiveText: `Listen to the 1-bar pedal steel Call statement (${cell.description}) played in "${activeGear.replace(/_/g, ' ')}" rhythmic gear in ${keyCenter}. Reconstruct/answer the phrase and lock the resolving ${keyCenter} pocket coordinate at Fret ${openTonicFret}:`,
    subDirectiveText: `Digital Cell: [${cell.code}] • Active Rhythmic Gear: ${activeGear.toUpperCase()} • Leave space ("Silence Swings")`,
    callPhraseNotes: callNotes,
    accompaniment: {
      style: 'western_swing',
      tempoBpm,
      timeSignature: '4/4',
      rootMotion: 'cycle_of_5ths',
      chords: [
        {
          romanNns: '2m7',
          concertSymbol: `${CHROMATIC_SHARP[(keyPc + 2) % 12]}m7`,
          durationBeats: 2,
          voicingMidi: [rootMidi + 2, rootMidi + 5, rootMidi + 9, rootMidi + 12],
          bassLineMidi: [bassRootMidi + 2, bassRootMidi + 9]
        },
        {
          romanNns: '57',
          concertSymbol: `${CHROMATIC_SHARP[(keyPc + 7) % 12]}7`,
          durationBeats: 2,
          voicingMidi: [rootMidi + 7, rootMidi + 11, rootMidi + 14, rootMidi + 17],
          bassLineMidi: [bassRootMidi + 7, bassRootMidi + 2]
        }
      ],
      bookClosedMode: false
    },
    requirePreSinging: modality === 'monophonic_mic',
    restrictions: {
      digitalPatternCell: cell.degrees,
      rhythmicGear: activeGear,
      fretWindow: [Math.max(0, openTonicFret - 2), Math.min(24, openTonicFret + 2)]
    },
    targetSolutions: [
      {
        stepIndex: 0,
        targetPitchesConcert: [targetLandingNote.getNameWithOctave(), new Note(rootMidi).getNameWithOctave()],
        targetScaleDegrees: [String(cell.degrees[cell.degrees.length - 1]), '1'],
        validMechanicalStates: [responseState],
        centTolerance: 15
      }
    ],
    explanation: {
      title: `Call & Response: Digital Cell [${cell.code}] in ${activeGear.toUpperCase()} Gear`,
      fretboardMathBreakdown: `Cell [${cell.code}] in ${keyCenter} targets ${cell.semitones.map(s => new Note(rootMidi + s).getName()).join(' – ')}, resolving into the ${keyCenter} pocket at Fret ${openTonicFret}.`,
      voiceLeadingNotes:
        'Bergonzi "Switching Gears" & Nachmanovitch "Rhythmic Editing": shift cleanly between rhythmic subdivisions while leaving breathing room between statements.',
      historicalContext: 'Pachet IRMS Continuator reflexive turn-taking protocol.'
    }
  };
}

/**
 * Updates a `ConceptMasteryNode` after an exercise attempt using Exponentially Weighted Moving Average (EWMA)
 * and evaluates Coker's **Turnover & Spaced Phasing Trigger** (Section 6.2 of v2.0 Spec):
 *  - Fluency Threshold: >= 92% accuracy across >= 3 consecutive clean attempts/sessions with latency equivalent to >= 120 BPM (<= 2000ms per 4-beat decision).
 *  - When triggered, locks/phases out the node into `phased_out_mastered` for 90 days so the user never wastes time on "ego practice", and signals promotion to the next MasteryStage or least-practiced key.
 */
export function updateConceptMasteryNode(
  existing: ConceptMasteryNode | undefined,
  nodeKey: string,
  attempt: {
    isCorrect: boolean;
    latencyMs: number;
    tempoBpm: number;
    nowTimestamp?: number;
  }
): {
  updatedNode: ConceptMasteryNode;
  turnoverTriggered: boolean;
  promotedToStage?: MasteryStage;
} {
  const now = attempt.nowTimestamp ?? Date.now();
  const prevAttempts = existing?.attempts ?? 0;
  const nextAttempts = prevAttempts + 1;
  const sampleAcc = attempt.isCorrect ? 100 : 0;

  const alpha = 0.38;
  const prevEwma = existing ? existing.accuracyEWMA : sampleAcc;
  const nextEwma =
    prevAttempts === 0
      ? sampleAcc
      : Math.round((alpha * sampleAcc + (1 - alpha) * prevEwma) * 10) / 10;

  const prevLatency = existing?.avgLatencyMs ?? attempt.latencyMs;
  const nextLatency = Math.round(
    prevAttempts === 0 ? attempt.latencyMs : alpha * attempt.latencyMs + (1 - alpha) * prevLatency
  );

  // Equivalent fluency tempo: 4-beat response at 120 BPM = 2000ms
  const latencyEquivalentBpm = Math.min(200, Math.round((240000 / Math.max(400, nextLatency))));
  const effectiveCleanBpm = attempt.isCorrect
    ? Math.max(existing?.maxCleanTempoBpm ?? 0, attempt.tempoBpm, latencyEquivalentBpm)
    : existing?.maxCleanTempoBpm ?? 0;

  const isCleanFluencyHit = attempt.isCorrect && effectiveCleanBpm >= 120 && nextLatency <= 2500;
  const nextConsecutiveClean = isCleanFluencyHit
    ? (existing?.consecutiveCleanSessions ?? 0) + 1
    : attempt.isCorrect
    ? existing?.consecutiveCleanSessions ?? 0
    : 0;

  const meetsTurnoverThreshold =
    nextAttempts >= 3 &&
    nextEwma >= 92 &&
    nextConsecutiveClean >= 3 &&
    effectiveCleanBpm >= 120;

  const alreadyPhasedOut = existing?.status === 'phased_out_mastered';
  const turnoverTriggered = meetsTurnoverThreshold && !alreadyPhasedOut;

  // 90-day dormant phase-out window (Coker's Turnover Rule)
  const ninetyDaysMs = 90 * 24 * 60 * 60 * 1000;
  const status: ConceptMasteryNode['status'] =
    meetsTurnoverThreshold || alreadyPhasedOut
      ? 'phased_out_mastered'
      : nextEwma >= 75
      ? 'consolidating'
      : 'active_learning';

  // Parse current stage from nodeKey if present (`...stage2...`)
  const stageMatch = nodeKey.match(/stage([1-4])/);
  const currStage = (stageMatch ? parseInt(stageMatch[1], 10) : 1) as MasteryStage;
  const promotedToStage =
    turnoverTriggered && currStage < 4 ? ((currStage + 1) as MasteryStage) : undefined;

  return {
    updatedNode: {
      nodeKey,
      attempts: nextAttempts,
      consecutiveCleanSessions: nextConsecutiveClean,
      accuracyEWMA: nextEwma,
      avgLatencyMs: nextLatency,
      maxCleanTempoBpm: effectiveCleanBpm,
      status,
      phasedOutUntilTimestamp:
        status === 'phased_out_mastered'
          ? existing?.phasedOutUntilTimestamp ?? now + ninetyDaysMs
          : undefined,
      lastPracticedTimestamp: now
    },
    turnoverTriggered,
    promotedToStage
  };
}

/**
 * Selects the optimal next `(keyCenter, masteryStage)` for a given `(pillarId, tuningSchema)`
 * by skipping `phased_out_mastered` nodes (whose `phasedOutUntilTimestamp > now`) and prioritizing
 * weakest / least-practiced keys (moving away from over-practiced C/G/D to F#/Db/Ab/Eb/etc.).
 */
export function selectNextTargetConceptNode(
  nodesMap: Record<string, ConceptMasteryNode>,
  pillarId: PillarId,
  tuningSchema: TuningSchemaId,
  nowTimestamp = Date.now()
): {
  keyCenter: string;
  masteryStage: MasteryStage;
  nodeKey: string;
  reason: string;
} {
  // Rank all 12 keys by lowest practice count or lowest accuracy on active non-phased-out stages
  const candidates: Array<{
    keyCenter: string;
    masteryStage: MasteryStage;
    nodeKey: string;
    priorityScore: number;
    reason: string;
  }> = [];

  for (const k of ALL_12_KEYS) {
    for (const st of [1, 2, 3, 4] as MasteryStage[]) {
      const pocketZone = (((Note.pitchClassFromName(k) - 4) % 12) + 12) % 12;
      const nodeKey = `${pillarId}:${tuningSchema}:${k}:stage${st}:pocket${pocketZone}`;
      const node = nodesMap[nodeKey];

      if (
        node &&
        node.status === 'phased_out_mastered' &&
        node.phasedOutUntilTimestamp &&
        node.phasedOutUntilTimestamp > nowTimestamp
      ) {
        // Phased out per Coker's Turnover Rule — skip this mastered node!
        continue;
      }

      if (!node) {
        // Unexplored node: prefer Stage 1 first, and give slight bonus to under-practiced flat/sharp keys
        const unfamiliarKeyBonus = ['F#', 'Db', 'Ab', 'Eb', 'Bb', 'B'].includes(k) ? 15 : 0;
        candidates.push({
          keyCenter: k,
          masteryStage: st,
          nodeKey,
          priorityScore: (5 - st) * 25 + unfamiliarKeyBonus,
          reason: `Unexplored ${k} schema node at Stage ${st}`
        });
        break; // Don't jump to Stage 2+ for key k if Stage 1 isn't mastered yet
      } else {
        // Active learning or consolidating node: prioritize lowest accuracyEWMA
        const weaknessBoost = Math.max(0, 100 - node.accuracyEWMA);
        candidates.push({
          keyCenter: k,
          masteryStage: st,
          nodeKey,
          priorityScore: 120 + weaknessBoost,
          reason: `Edge-of-competence target (${node.accuracyEWMA}% EWMA in ${k}, Stage ${st})`
        });
        break;
      }
    }
  }

  candidates.sort((a, b) => b.priorityScore - a.priorityScore);
  if (candidates.length > 0) {
    return candidates[0];
  }

  // Fallback if all 48 key*stage nodes for this pillar are phased out
  const fallbackKey = 'F#';
  return {
    keyCenter: fallbackKey,
    masteryStage: 4,
    nodeKey: `${pillarId}:${tuningSchema}:${fallbackKey}:stage4:pocket2`,
    reason: 'All stages mastered — High-level maintenance rotation'
  };
}

/**
 * Computes the active 3-Part Session Phase and Ericsson Fatigue status from elapsed active seconds
 * (Section 6.1 of v2.0 Spec):
 *  - First 15%: `invocation_warmup`
 *  - Middle 60% (15%..75%): `deliberate_work`
 *  - Final 25% (75%..100%): `creative_application`
 *  - >= 100%: `self_critique_summary`
 *  - Fatigue Warning: triggers at >= 45 minutes (2700 seconds) per Ericsson's deliberate practice constraint.
 */
export function computeWoodshedPhaseFromTime(
  elapsedActiveSeconds: number,
  targetDurationMinutes: 15 | 30 | 45 | 60
): {
  phase: WoodshedSessionState['sessionPhase'];
  phaseProgressPct: number;
  fatigueWarningTriggered: boolean;
  recommendedPillars: PillarId[];
} {
  const totalSec = targetDurationMinutes * 60;
  const ratio = Math.max(0, elapsedActiveSeconds / Math.max(1, totalSec));
  const fatigueWarningTriggered = elapsedActiveSeconds >= 45 * 60;

  if (ratio < 0.15) {
    return {
      phase: 'invocation_warmup',
      phaseProgressPct: Math.round((ratio / 0.15) * 100),
      fatigueWarningTriggered,
      recommendedPillars: ['p1_interminable_ear', 'p2_schema_math']
    };
  }
  if (ratio < 0.75) {
    return {
      phase: 'deliberate_work',
      phaseProgressPct: Math.round(((ratio - 0.15) / 0.6) * 100),
      fatigueWarningTriggered,
      recommendedPillars: ['p1_interminable_ear', 'p2_schema_math', 'p3_nns_chunks']
    };
  }
  if (ratio < 1.0) {
    return {
      phase: 'creative_application',
      phaseProgressPct: Math.round(((ratio - 0.75) / 0.25) * 100),
      fatigueWarningTriggered,
      recommendedPillars: ['p4_sight_reading', 'p5_reflexive_gears']
    };
  }
  return {
    phase: 'self_critique_summary',
    phaseProgressPct: 100,
    fatigueWarningTriggered,
    recommendedPillars: ['p4_sight_reading', 'p5_reflexive_gears']
  };
}

/**
 * Generates a one-click "Export Woodshed Diary Markdown" report formatted for the
 * Deacon Holloway (v9.1) Weekly Woodshed Check-in (Section 8.4 of v2.0 Spec).
 */
export function generateWoodshedDiaryMarkdown(params: {
  sessionState: WoodshedSessionState;
  masteryNodes: Record<string, ConceptMasteryNode>;
  sessionHistoryLogs: Array<{
    pillarId: PillarId;
    title: string;
    keyCenter: string;
    stage: MasteryStage;
    passed: boolean;
    latencyMs: number;
    turnoverTriggered?: boolean;
  }>;
}): string {
  const { sessionState, masteryNodes, sessionHistoryLogs } = params;
  const allNodes = Object.values(masteryNodes).filter(n =>
    n.nodeKey.includes(sessionState.activeTuning)
  );
  const phasedOutNodes = allNodes.filter(n => n.status === 'phased_out_mastered');
  const troubleNodes = allNodes
    .filter(n => n.status !== 'phased_out_mastered' && n.attempts > 0 && n.accuracyEWMA < 80)
    .sort((a, b) => a.accuracyEWMA - b.accuracyEWMA);

  const totalAttempts = sessionHistoryLogs.length;
  const passedCount = sessionHistoryLogs.filter(l => l.passed).length;
  const accuracyPct = totalAttempts > 0 ? Math.round((passedCount / totalAttempts) * 100) : 0;
  const elapsedMin = (sessionState.elapsedActiveSeconds / 60).toFixed(1);
  const critique = sessionState.selfCritiqueLog || {
    intonationRating: 4,
    blockingCleanlinessRating: 4,
    timeFeelAndSpaceRating: 4,
    workingNotes: 'Focused on stationary-bar pocket pivots and clean palm blocking.'
  };

  const lines: string[] = [
    `# 🤠 Deacon Holloway (v9.1) — Weekly Woodshed Check-In & Practice Diary`,
    ``,
    `- **Session ID:** \`${sessionState.sessionId}\``,
    `- **Date:** ${new Date().toISOString().slice(0, 10)}`,
    `- **Active Copedent Schema:** \`${sessionState.activeTuning}\` (Strict Schema Separation)`,
    `- **Input Modality:** \`${sessionState.inputModality}\``,
    `- **Deliberate Practice Duration:** ${elapsedMin} min / ${sessionState.targetDurationMinutes} min target${
      sessionState.fatigueWarningTriggered ? ' ⚠️ *(45m+ Ericsson Effort Cap Reached)*' : ''
    }`,
    `- **Session Accuracy:** **${accuracyPct}%** (${passedCount}/${totalAttempts} prompts verified)`,
    `- **Sight-Reading Etudes Read Today (Max 2 Takes Rule):** ${sessionState.sightReadingHashesUsedToday.length}`,
    ``,
    `## 1. "Listening From Afar" Self-Critique Rubric`,
    `- **Bar Intonation & Half-Pedal Accuracy:** [${'*'.repeat(critique.intonationRating)}${'-'.repeat(5 - critique.intonationRating)}] (${critique.intonationRating}/5)`,
    `- **Pick & Palm Blocking Cleanliness:** [${'*'.repeat(critique.blockingCleanlinessRating)}${'-'.repeat(5 - critique.blockingCleanlinessRating)}] (${critique.blockingCleanlinessRating}/5)`,
    `- **Time-Feel, Rhythmic Gears & Space ("Silence Swings"):** [${'*'.repeat(critique.timeFeelAndSpaceRating)}${'-'.repeat(5 - critique.timeFeelAndSpaceRating)}] (${critique.timeFeelAndSpaceRating}/5)`,
    `- **Player's Working Notes:** ${critique.workingNotes || 'No additional notes logged.'}`,
    ``,
    `## 2. Coker Turnover & Phased-Out Mastery Nodes (Dormant Archive ≥92% @ ≥120 BPM)`,
    phasedOutNodes.length > 0
      ? phasedOutNodes
          .map(
            n =>
              `- ✅ \`${n.nodeKey}\` — **${n.accuracyEWMA}% EWMA** @ **${n.maxCleanTempoBpm} BPM** (Phased out until ${
                n.phasedOutUntilTimestamp
                  ? new Date(n.phasedOutUntilTimestamp).toISOString().slice(0, 10)
                  : 'Dormant'
              })`
          )
          .join('\n')
      : `- *No nodes phased out yet in this schema — continue building >=92% fluency across 3 consecutive runs at >=120 BPM.*`,
    ``,
    `## 3. Edge-of-Competence Trouble Spots (Next Session Priority Queue)`,
    troubleNodes.length > 0
      ? troubleNodes
          .slice(0, 6)
          .map(
            n =>
              `- 🎯 \`${n.nodeKey}\` — **${n.accuracyEWMA}% EWMA** (${n.attempts} attempts, avg ${n.avgLatencyMs}ms)`
          )
          .join('\n')
      : `- *All tested nodes currently above 80% EWMA.*`,
    ``,
    `## 4. Prompt-by-Prompt Woodshed Log`,
    sessionHistoryLogs.length > 0
      ? sessionHistoryLogs
          .map(
            (l, i) =>
              `${i + 1}. **[${l.passed ? 'PASS' : 'WORK'}]** \`${l.pillarId}\` (${l.keyCenter} • Stage ${l.stage}) — ${l.title} *(${l.latencyMs}ms)*${
                l.turnoverTriggered ? ' 🏆 **[TURNOVER PROMOTED]**' : ''
              }`
          )
          .join('\n')
      : `- *No prompts logged in this session yet.*`
  ];

  return lines.join('\n');
}
