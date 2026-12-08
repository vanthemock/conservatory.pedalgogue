// ============================================================================
// PEDALGOGUE CONSERVATORY — TIERS 4–5 ENGINES
// Stage A–D Scaffolded SATB Writing, Salzer/Schenker Harmonic Reduction,
// and Caplin / Jazz / Country Phrase & Song Form Analysis
// ============================================================================

import {
  AnalyticalBeatAnnotation,
  CadenceType,
  createEmptySatbScore,
  SatbScore,
  TICKS_PER_QUARTER,
  VoiceEvent
} from './satbScoreModel';
import { parseFiguredBassString } from './figuredBassEngine';
import {
  formatSpelledPitch,
  getKeySignature,
  NATURAL_PC,
  parseSpelledPitch,
  SpelledPitch,
  spelledPitchToMidi,
  transposeSpelledPitch
} from './spelledPitch';

// ============================================================================
// TIER 4: 4-STAGE SCAFFOLDED SATB WRITING GENERATOR
// ============================================================================

export type SatbWorkshopStage =
  | 'stage_a_inner_voice'
  | 'stage_b_figured_bass'
  | 'stage_c_melody_harmonization'
  | 'stage_d_chromatic_jazz';

function buildTransposer(keyCenter: string) {
  const clean = keyCenter.trim() || 'C';
  const ks = getKeySignature(clean, 'major');
  const pc = ((NATURAL_PC[ks.tonic.letter] + ks.tonic.alter) % 12 + 12) % 12;
  // Keep bass anchor in F2..E3 so SATB vocal tessitura remains comfortable across all 12 keys
  const bassOctave = pc >= 5 ? 2 : 3;
  const rootBass = parseSpelledPitch(`${clean}${bassOctave}`);
  const t = (steps: number, semis: number, octShift = 0): SpelledPitch => {
    const p = transposeSpelledPitch(rootBass, steps, semis);
    return { ...p, octave: p.octave + octShift };
  };
  return { ks, t };
}

function mkEv(
  id: string,
  beat: number,
  dur: number,
  pitch: SpelledPitch,
  locked = false
): VoiceEvent {
  return {
    id,
    startTick: beat * TICKS_PER_QUARTER,
    durationTicks: dur * TICKS_PER_QUARTER,
    pitch,
    locked
  };
}

/**
 * Generates a 4-stage scaffolded SATB composition exercise in any key center,
 * complete with locked scaffold voices and a verified clean `modelSolution`.
 */
export function generateScaffoldedSatbExercise(
  keyCenter: string,
  stage: SatbWorkshopStage
): SatbScore {
  const { ks, t } = buildTransposer(keyCenter);

  if (stage === 'stage_a_inner_voice') {
    // I - IV6/4 - I - V6/5 - I: S, T, B locked; student writes Alto (seeded beat 0)
    const S = [mkEv('s0', 0, 1, t(2, 4, 2), true), mkEv('s1', 1, 1, t(3, 5, 2), true), mkEv('s2', 2, 1, t(2, 4, 2), true), mkEv('s3', 3, 1, t(1, 2, 2), true), mkEv('s4', 4, 2, t(0, 0, 2), true)];
    const A = [mkEv('a0', 0, 1, t(4, 7, 1)), mkEv('a1', 1, 1, t(5, 9, 1)), mkEv('a2', 2, 1, t(4, 7, 1)), mkEv('a3', 3, 1, t(4, 7, 1)), mkEv('a4', 4, 2, t(4, 7, 1))];
    const T = [mkEv('t0', 0, 1, t(0, 0, 1), true), mkEv('t1', 1, 1, t(0, 0, 1), true), mkEv('t2', 2, 1, t(0, 0, 1), true), mkEv('t3', 3, 1, t(3, 5, 1), true), mkEv('t4', 4, 2, t(2, 4, 1), true)];
    const B = [mkEv('b0', 0, 1, t(0, 0, 0), true), mkEv('b1', 1, 1, t(0, 0, 0), true), mkEv('b2', 2, 1, t(0, 0, 0), true), mkEv('b3', 3, 1, t(-1, -1, 0), true), mkEv('b4', 4, 2, t(0, 0, 0), true)];

    return createEmptySatbScore({
      id: `satb_stage_a_${keyCenter}`,
      title: `Stage A · Inner Voice Completion (Alto) in ${ks.label}`,
      keySignature: ks,
      ruleProfile: 'strict_chorale',
      voices: { S, A: [A[0]], T, B },
      modelSolution: { S, A, T, B }
    });
  }

  if (stage === 'stage_b_figured_bass') {
    // I - ii6/5 - V - I: Bass locked with Figured Bass; student writes S, A, T (0 errors across all 12 keys)
    const S = [mkEv('s0', 0, 1, t(2, 4, 2)), mkEv('s1', 1, 1, t(1, 2, 2)), mkEv('s2', 2, 1, t(1, 2, 2)), mkEv('s3', 3, 2, t(2, 4, 2))];
    const A = [mkEv('a0', 0, 1, t(4, 7, 1)), mkEv('a1', 1, 1, t(5, 9, 1)), mkEv('a2', 2, 1, t(4, 7, 1)), mkEv('a3', 3, 2, t(4, 7, 1))];
    const T = [mkEv('t0', 0, 1, t(0, 0, 1)), mkEv('t1', 1, 1, t(0, 0, 1)), mkEv('t2', 2, 1, t(-1, -1, 1)), mkEv('t3', 3, 2, t(0, 0, 1))];
    const B = [mkEv('b0', 0, 1, t(0, 0, 0), true), mkEv('b1', 1, 1, t(3, 5, 0), true), mkEv('b2', 2, 1, t(4, 7, 0), true), mkEv('b3', 3, 2, t(0, 0, 0), true)];
    const annotations: AnalyticalBeatAnnotation[] = [
      { tick: 0, figuredBass: parseFiguredBassString(''), romanNumeral: 'I' },
      { tick: TICKS_PER_QUARTER, figuredBass: parseFiguredBassString('6/5'), romanNumeral: 'ii6/5' },
      { tick: TICKS_PER_QUARTER * 2, figuredBass: parseFiguredBassString(''), romanNumeral: 'V' },
      { tick: TICKS_PER_QUARTER * 3, figuredBass: parseFiguredBassString(''), romanNumeral: 'I', cadenceLabel: 'PAC' }
    ];

    return createEmptySatbScore({
      id: `satb_stage_b_${keyCenter}`,
      title: `Stage B · Figured Bass Realization in ${ks.label}`,
      keySignature: ks,
      ruleProfile: 'strict_chorale',
      annotations,
      voices: { S: [S[0]], A: [A[0]], T: [T[0]], B },
      modelSolution: { S, A, T, B }
    });
  }

  if (stage === 'stage_c_melody_harmonization') {
    // Soprano locked (3 - 4 - 3 - 2 - 1); student harmonizes B, T, A
    const S = [mkEv('s0', 0, 1, t(2, 4, 2), true), mkEv('s1', 1, 1, t(3, 5, 2), true), mkEv('s2', 2, 1, t(2, 4, 2), true), mkEv('s3', 3, 1, t(1, 2, 2), true), mkEv('s4', 4, 2, t(0, 0, 2), true)];
    const A = [mkEv('a0', 0, 1, t(4, 7, 1)), mkEv('a1', 1, 1, t(5, 9, 1)), mkEv('a2', 2, 1, t(4, 7, 1)), mkEv('a3', 3, 1, t(4, 7, 1)), mkEv('a4', 4, 2, t(4, 7, 1))];
    const T = [mkEv('t0', 0, 1, t(0, 0, 1)), mkEv('t1', 1, 1, t(0, 0, 1)), mkEv('t2', 2, 1, t(0, 0, 1)), mkEv('t3', 3, 1, t(3, 5, 1)), mkEv('t4', 4, 2, t(2, 4, 1))];
    const B = [mkEv('b0', 0, 1, t(0, 0, 0)), mkEv('b1', 1, 1, t(0, 0, 0)), mkEv('b2', 2, 1, t(0, 0, 0)), mkEv('b3', 3, 1, t(-1, -1, 0)), mkEv('b4', 4, 2, t(0, 0, 0))];

    return createEmptySatbScore({
      id: `satb_stage_c_${keyCenter}`,
      title: `Stage C · Soprano Harmonization in ${ks.label}`,
      keySignature: ks,
      ruleProfile: 'strict_chorale',
      voices: { S, A: [], T: [], B: [B[0]] },
      modelSolution: { S, A, T, B }
    });
  }

  // Stage D: Chromatic / Jazz Drop-2 (ii7 -> bII7 -> IMaj7)
  const S = [mkEv('s0', 0, 1, t(5, 9, 1), true), mkEv('s1', 1, 1, t(5, 8, 1), true), mkEv('s2', 2, 2, t(4, 7, 1), true)];
  const A = [mkEv('a0', 0, 1, t(3, 5, 1)), mkEv('a1', 1, 1, t(3, 5, 1)), mkEv('a2', 2, 2, t(2, 4, 1))];
  const T = [mkEv('t0', 0, 1, t(0, 0, 1)), mkEv('t1', 1, 1, t(-1, -1, 1)), mkEv('t2', 2, 2, t(-1, -1, 1))];
  const B = [mkEv('b0', 0, 1, t(1, 2, 0), true), mkEv('b1', 1, 1, t(1, 1, 0), true), mkEv('b2', 2, 2, t(0, 0, 0), true)];

  return createEmptySatbScore({
    id: `satb_stage_d_${keyCenter}`,
    title: `Stage D · Chromatic / Jazz Drop-2 (ii7 – ♭II7 – IMaj7) in ${ks.label}`,
    keySignature: ks,
    ruleProfile: 'modern_jazz',
    voices: { S, A: [A[0]], T: [], B },
    modelSolution: { S, A, T, B }
  });
}

// ============================================================================
// TIER 5A: STRUCTURAL HARMONIC REDUCTION ("SHEET MUSIC CONVERSION")
// ============================================================================

export type ReductionStudyId =
  | 'classical_prolongation'
  | 'jazz_chromatic_turnaround'
  | 'country_passing_dim';

export interface ReductionChordSlot {
  id: string;
  bar: number;
  beat: number;
  romanNumeral: string;
  modernSymbol: string;
  nnsSymbol: string;
  midis: number[];
  trueRole: 'structural' | 'embellishing';
  rationale: string;
}

export interface HarmonicReductionStudy {
  id: ReductionStudyId;
  title: string;
  subtitle: string;
  keyCenter: string;
  sourceCitation: string;
  slots: ReductionChordSlot[];
  reducedSkeletonSummary: string;
}

function buildChordMidis(rootStr: string, bassStr: string, intervals: number[]): number[] {
  const r = parseSpelledPitch(`${rootStr}4`);
  const b = parseSpelledPitch(`${bassStr}3`);
  const bassMidi = spelledPitchToMidi(b);
  const upper = intervals.map(iv => spelledPitchToMidi(r) + iv);
  return [bassMidi, ...upper];
}

export function buildHarmonicReductionStudy(
  studyId: ReductionStudyId,
  keyCenter: string
): HarmonicReductionStudy {
  const { ks, t } = buildTransposer(keyCenter);
  const sym = (steps: number, semis: number) =>
    formatSpelledPitch(t(steps, semis, 0), 'ascii', false);

  const deg1 = sym(0, 0);
  const degSharp1 = sym(0, 1);
  const deg2 = sym(1, 2);
  const degFlat2 = sym(1, 1);
  const degSharp2 = sym(1, 3);
  const deg3 = sym(2, 4);
  const deg4 = sym(3, 5);
  const degSharp4 = sym(3, 6);
  const deg5 = sym(4, 7);
  const deg6 = sym(5, 9);
  const deg7 = sym(6, 11);

  if (studyId === 'jazz_chromatic_turnaround') {
    return {
      id: studyId,
      title: `Jazz Chromatic Passing Reduction in ${ks.label}`,
      subtitle: 'Separate the structural I – vi – ii – V – I skeleton from chromatic diminished connectors',
      keyCenter,
      sourceCitation: 'Salzer, Structural Hearing Vol. 1; Dobbins, Jazz Arranging',
      reducedSkeletonSummary: '1Maj7  |  2m7  |  67  |  2m7  |  ♭27  |  1Maj7',
      slots: [
        { id: 'r1', bar: 1, beat: 1, romanNumeral: 'IMaj7', modernSymbol: `${deg1}Maj7`, nnsSymbol: '1Maj7', midis: buildChordMidis(deg1, deg1, [4, 7, 11]), trueRole: 'structural', rationale: 'Opening Tonic structural pillar.' },
        { id: 'r2', bar: 1, beat: 3, romanNumeral: '♯i°7', modernSymbol: `${degSharp1}°7`, nnsSymbol: '♯1°7', midis: buildChordMidis(degSharp1, degSharp1, [3, 6, 9]), trueRole: 'embellishing', rationale: 'Chromatic passing diminished chord walking bass from 1 up to 2.' },
        { id: 'r3', bar: 2, beat: 1, romanNumeral: 'ii7', modernSymbol: `${deg2}m7`, nnsSymbol: '2m7', midis: buildChordMidis(deg2, deg2, [3, 7, 10]), trueRole: 'structural', rationale: 'Primary Predominant arrival (ii7).' },
        { id: 'r4', bar: 2, beat: 3, romanNumeral: '♯ii°7', modernSymbol: `${degSharp2}°7`, nnsSymbol: '♯2°7', midis: buildChordMidis(degSharp2, degSharp2, [3, 6, 9]), trueRole: 'embellishing', rationale: 'Passing chromatic diminished leading into iii7 / I6.' },
        { id: 'r5', bar: 3, beat: 1, romanNumeral: 'iii7', modernSymbol: `${deg3}m7`, nnsSymbol: '3m7', midis: buildChordMidis(deg3, deg3, [3, 7, 10]), trueRole: 'embellishing', rationale: 'Tonic substitute prolonging I before the turnaround dominant.' },
        { id: 'r6', bar: 3, beat: 3, romanNumeral: 'V7/ii', modernSymbol: `${deg6}7`, nnsSymbol: '67', midis: buildChordMidis(deg6, deg6, [4, 7, 10]), trueRole: 'structural', rationale: 'Applied dominant driving the structural cadence into ii7.' },
        { id: 'r7', bar: 4, beat: 1, romanNumeral: 'ii7', modernSymbol: `${deg2}m7`, nnsSymbol: '2m7', midis: buildChordMidis(deg2, deg2, [3, 7, 10]), trueRole: 'structural', rationale: 'Cadential Predominant (ii7).' },
        { id: 'r8', bar: 4, beat: 3, romanNumeral: '♭II7', modernSymbol: `${degFlat2}7`, nnsSymbol: '♭27', midis: buildChordMidis(degFlat2, degFlat2, [4, 7, 10]), trueRole: 'structural', rationale: 'Tritone-sub Dominant goal resolving chromatically to I.' },
        { id: 'r9', bar: 5, beat: 1, romanNumeral: 'IMaj7', modernSymbol: `${deg1}Maj7`, nnsSymbol: '1Maj7', midis: buildChordMidis(deg1, deg1, [4, 7, 11]), trueRole: 'structural', rationale: 'Final Tonic resolution.' }
      ]
    };
  }

  if (studyId === 'country_passing_dim') {
    return {
      id: studyId,
      title: `Country / Western Swing Passing Reduction in ${ks.label}`,
      subtitle: 'Distill a busy bandstand chart into clean Nashville structural anchors',
      keyCenter,
      sourceCitation: 'NNS Crash Course; Salzer, Structural Hearing',
      reducedSkeletonSummary: '1  |  4  |  57  |  1',
      slots: [
        { id: 'c1', bar: 1, beat: 1, romanNumeral: 'I', modernSymbol: deg1, nnsSymbol: '1', midis: buildChordMidis(deg1, deg1, [4, 7]), trueRole: 'structural', rationale: 'Home Tonic bar 1.' },
        { id: 'c2', bar: 1, beat: 3, romanNumeral: 'I6', modernSymbol: `${deg1}/${deg3}`, nnsSymbol: '1/3', midis: buildChordMidis(deg1, deg3, [0, 4, 7]), trueRole: 'embellishing', rationale: 'Tonic prolongation in 1st inversion walking bass toward IV.' },
        { id: 'c3', bar: 2, beat: 1, romanNumeral: 'IV', modernSymbol: deg4, nnsSymbol: '4', midis: buildChordMidis(deg4, deg4, [4, 7]), trueRole: 'structural', rationale: 'Structural Subdominant arrival.' },
        { id: 'c4', bar: 2, beat: 3, romanNumeral: '♯iv°7', modernSymbol: `${degSharp4}°7`, nnsSymbol: '♯4°7', midis: buildChordMidis(degSharp4, degSharp4, [3, 6, 9]), trueRole: 'embellishing', rationale: 'Classic pedal-steel/swing chromatic passing dim7 bridging IV to I6/4.' },
        { id: 'c5', bar: 3, beat: 1, romanNumeral: 'I6/4', modernSymbol: `${deg1}/${deg5}`, nnsSymbol: '1/5', midis: buildChordMidis(deg1, deg5, [0, 4, 7]), trueRole: 'embellishing', rationale: 'Cadential 6/4: 6–5 and 4–3 linear double suspension embellishing the structural Dominant (V7).' },
        { id: 'c6', bar: 3, beat: 3, romanNumeral: 'V7', modernSymbol: `${deg5}7`, nnsSymbol: '57', midis: buildChordMidis(deg5, deg5, [4, 7, 10]), trueRole: 'structural', rationale: 'Structural Dominant cadence.' },
        { id: 'c7', bar: 4, beat: 1, romanNumeral: 'I', modernSymbol: deg1, nnsSymbol: '1', midis: buildChordMidis(deg1, deg1, [4, 7]), trueRole: 'structural', rationale: 'Final Tonic arrival.' }
      ]
    };
  }

  // Classical prolongation
  return {
    id: 'classical_prolongation',
    title: `Classical Tonic Prolongation Reduction in ${ks.label}`,
    subtitle: 'Identify passing 6/4s, neighbor chords & cadential delays vs. structural pillars',
    keyCenter,
    sourceCitation: 'Salzer, Structural Hearing; Aldwell & Schachter, Ch. 19',
    reducedSkeletonSummary: 'I  |  ii6  |  V7  |  I',
    slots: [
      { id: 'k1', bar: 1, beat: 1, romanNumeral: 'I', modernSymbol: deg1, nnsSymbol: '1', midis: buildChordMidis(deg1, deg1, [4, 7]), trueRole: 'structural', rationale: 'Structural Tonic opening.' },
      { id: 'k2', bar: 1, beat: 3, romanNumeral: 'V6/4', modernSymbol: `${deg5}/${deg2}`, nnsSymbol: '5/2', midis: buildChordMidis(deg5, deg2, [0, 4, 7]), trueRole: 'embellishing', rationale: 'Passing 6/4 connecting I to I6 in stepwise bass.' },
      { id: 'k3', bar: 2, beat: 1, romanNumeral: 'I6', modernSymbol: `${deg1}/${deg3}`, nnsSymbol: '1/3', midis: buildChordMidis(deg1, deg3, [0, 4, 7]), trueRole: 'embellishing', rationale: 'Prolongation of opening Tonic via voice exchange.' },
      { id: 'k4', bar: 2, beat: 3, romanNumeral: 'ii6', modernSymbol: `${deg2}m/${deg4}`, nnsSymbol: '2m/4', midis: buildChordMidis(deg2, deg4, [0, 3, 7]), trueRole: 'structural', rationale: 'Structural Predominant preparing the cadence.' },
      { id: 'k5', bar: 3, beat: 1, romanNumeral: 'I6/4', modernSymbol: `${deg1}/${deg5}`, nnsSymbol: '1/5', midis: buildChordMidis(deg1, deg5, [0, 4, 7]), trueRole: 'embellishing', rationale: 'Cadential 6/4: 6–5 and 4–3 linear double suspension delaying V.' },
      { id: 'k6', bar: 3, beat: 3, romanNumeral: 'V7', modernSymbol: `${deg5}7`, nnsSymbol: '57', midis: buildChordMidis(deg5, deg5, [4, 7, 10]), trueRole: 'structural', rationale: 'Structural Dominant resolution target.' },
      { id: 'k7', bar: 4, beat: 1, romanNumeral: 'I', modernSymbol: deg1, nnsSymbol: '1', midis: buildChordMidis(deg1, deg1, [4, 7]), trueRole: 'structural', rationale: 'PAC Structural Tonic arrival.' }
    ]
  };
}

export function evaluateHarmonicReduction(
  study: HarmonicReductionStudy,
  userRoles: Record<string, 'structural' | 'embellishing'>
): {
  accuracyPct: number;
  correctCount: number;
  totalCount: number;
  reducedNnsSkeleton: string[];
  feedback: Array<{
    slotId: string;
    isCorrect: boolean;
    expected: 'structural' | 'embellishing';
    rationale: string;
  }>;
} {
  let correctCount = 0;
  const feedback = study.slots.map(slot => {
    const picked = userRoles[slot.id] || 'structural';
    const isCorrect = picked === slot.trueRole;
    if (isCorrect) correctCount += 1;
    return {
      slotId: slot.id,
      isCorrect,
      expected: slot.trueRole,
      rationale: slot.rationale
    };
  });

  const reducedNnsSkeleton = study.slots
    .filter(s => (userRoles[s.id] || 'structural') === 'structural')
    .map(s => s.nnsSymbol);

  return {
    accuracyPct: Math.round((correctCount / Math.max(1, study.slots.length)) * 100),
    correctCount,
    totalCount: study.slots.length,
    reducedNnsSkeleton,
    feedback
  };
}

// ============================================================================
// TIER 5B: PHRASE & SONG FORM ARCHITECTURE (CAPLIN + JAZZ/COUNTRY)
// ============================================================================

export interface FormSectionBlock {
  id: string;
  label: string;
  bars: string;
  romanProgression: string;
  cadence?: CadenceType;
  roleNote: string;
  chordMidis: number[][];
}

export interface FormAnalysisStudy {
  id: string;
  title: string;
  category: 'classical_phrase' | 'song_form';
  formType:
    | 'Parallel Period'
    | 'Sentence'
    | '32-Bar AABA (Rhythm Changes)'
    | '12-Bar Blues'
    | 'Modal Vamp (AABA)';
  keyCenter: string;
  sourceCitation: string;
  sections: FormSectionBlock[];
  quizQuestion: string;
  quizOptions: string[];
  expectedQuizAnswer: string;
  quizExplanation: string;
}

export const FORM_ANALYSIS_STUDIES: FormAnalysisStudy[] = [
  {
    id: 'caplin_period',
    title: 'Classical 8-Bar Parallel Period (C Major)',
    category: 'classical_phrase',
    formType: 'Parallel Period',
    keyCenter: 'C',
    sourceCitation: 'William Caplin, Classical Form, Ch. 4',
    sections: [
      {
        id: 'ant',
        label: 'Antecedent (mm. 1–4)',
        bars: '1–4',
        romanProgression: 'I – V6 – I – ii6 – V',
        cadence: 'HC',
        roleNote: 'Presents basic idea + contrasting idea ending on a weak Half Cadence (V).',
        chordMidis: [[48, 64, 67], [47, 62, 67], [48, 64, 67], [41, 62, 65, 69], [43, 59, 62]]
      },
      {
        id: 'cons',
        label: 'Consequent (mm. 5–8)',
        bars: '5–8',
        romanProgression: 'I – V6 – IV6 – V7 – I',
        cadence: 'PAC',
        roleNote: 'Restates the opening basic idea, then drives to a conclusive Perfect Authentic Cadence (1̂ in soprano over root V–I).',
        chordMidis: [[48, 64, 67], [45, 60, 65], [43, 59, 65], [48, 60, 64]]
      }
    ],
    quizQuestion: 'What defines this 8-bar unit as a Parallel Period rather than a Sentence?',
    quizOptions: [
      'A weak Antecedent cadence (HC) answered by a restatement of the opening idea closing with a stronger Consequent cadence (PAC)',
      'Immediate 2+2+4 fragmentation and liquidation with no weak mid-point cadence',
      'A 12-bar subdominant turnaround in bar 9',
      'Continuous modulation through the cycle of fifths'
    ],
    expectedQuizAnswer:
      'A weak Antecedent cadence (HC) answered by a restatement of the opening idea closing with a stronger Consequent cadence (PAC)',
    quizExplanation:
      'Per Caplin, a Period hinges on cadential differentiation: an Antecedent ends on HC or IAC, while the Consequent begins with the same basic idea and achieves closure with a PAC.'
  },
  {
    id: 'caplin_sentence',
    title: 'Classical 8-Bar Sentence (Beethovenian Drive)',
    category: 'classical_phrase',
    formType: 'Sentence',
    keyCenter: 'C',
    sourceCitation: 'Caplin, Classical Form, Ch. 3; Schoenberg, Fundamentals',
    sections: [
      {
        id: 'pres',
        label: 'Presentation: b.i. + b.i. (mm. 1–4)',
        bars: '1–4',
        romanProgression: 'I (basic idea) → V6/5 – I (varied repetition)',
        roleNote: '2-bar basic idea followed immediately by its tonic-dominant statement/response repetition (no cadence at bar 4).',
        chordMidis: [[48, 64, 67], [47, 62, 65, 67], [48, 64, 67]]
      },
      {
        id: 'cont',
        label: 'Continuation & Cadential Liquidation (mm. 5–8)',
        bars: '5–8',
        romanProgression: 'IV – V/V – V7 – I',
        cadence: 'PAC',
        roleNote: 'Fragmentation (1-bar units), harmonic acceleration, and liquidation of the motive into a PAC.',
        chordMidis: [[53, 65, 69], [50, 66, 69, 72], [43, 59, 65], [48, 60, 64]]
      }
    ],
    quizQuestion: 'What happens in bars 5–8 of a Classical Sentence?',
    quizOptions: [
      'Continuation: motivic fragmentation, faster harmonic rhythm, and cadential liquidation',
      'A literal repeat of bars 1–4 ending on a Half Cadence',
      'A 16-bar bridge modulating to the relative minor',
      'An open pedal drone with no cadential arrival'
    ],
    expectedQuizAnswer:
      'Continuation: motivic fragmentation, faster harmonic rhythm, and cadential liquidation',
    quizExplanation:
      'Sentences balance a 4-bar Presentation (2+2 stability) with a 4-bar Continuation that fragments into 1-bar units and accelerates into the cadence.'
  },
  {
    id: 'rhythm_changes_aaba',
    title: '32-Bar AABA Form ("Rhythm Changes" in B♭)',
    category: 'song_form',
    formType: '32-Bar AABA (Rhythm Changes)',
    keyCenter: 'Bb',
    sourceCitation: 'Aebersold Jazz Handbook; Haerle, The Jazz Language',
    sections: [
      {
        id: 'a1',
        label: 'A1 (mm. 1–8)',
        bars: '1–8',
        romanProgression: 'I – vi – ii – V7  |  I – I7 – IV – iv',
        cadence: 'HC',
        roleNote: 'Turnaround foundation closing on Half Cadence or turnaround.',
        chordMidis: [[46, 62, 65, 69], [43, 62, 65, 69], [48, 63, 67, 70], [41, 63, 69, 72]]
      },
      {
        id: 'a2',
        label: 'A2 (mm. 9–16)',
        bars: '9–16',
        romanProgression: 'I – vi – ii – V7  |  ii – V7 – I',
        cadence: 'PAC',
        roleNote: 'Repeats A and resolves home to B♭Maj7.',
        chordMidis: [[46, 62, 65, 69], [48, 63, 67, 70], [41, 63, 69, 72], [46, 62, 65, 69]]
      },
      {
        id: 'b_bridge',
        label: 'B Bridge (mm. 17–24)',
        bars: '17–24',
        romanProgression: 'D7 (III7) → G7 (VI7) → C7 (II7) → F7 (V7)',
        cadence: 'HC',
        roleNote: '2 bars each of secondary dominants cycling down by 5ths back to tonic B♭.',
        chordMidis: [[50, 66, 69, 72], [43, 59, 65, 69], [48, 64, 67, 70], [41, 63, 69, 72]]
      },
      {
        id: 'a3',
        label: 'A3 Recap (mm. 25–32)',
        bars: '25–32',
        romanProgression: 'I – vi – ii – V7  |  ii – V7 – I',
        cadence: 'PAC',
        roleNote: 'Returns to A section material for final 8-bar closure.',
        chordMidis: [[46, 62, 65, 69], [41, 63, 69, 72], [46, 62, 65, 69]]
      }
    ],
    quizQuestion: 'What harmonic engine drives the 8-bar B Bridge of Rhythm Changes?',
    quizOptions: [
      'A Cycle-of-5ths chain of dominant 7th chords (III7 → VI7 → II7 → V7)',
      'A static single-chord Dorian vamp',
      'A deceptive cadence to ♭VI every two bars',
      'A 12-bar IV–I–V turnaround'
    ],
    expectedQuizAnswer:
      'A Cycle-of-5ths chain of dominant 7th chords (III7 → VI7 → II7 → V7)',
    quizExplanation:
      'The classic Gershwin Rhythm Changes bridge chains applied dominants down the Cycle of 5ths (D7→G7→C7→F7 in B♭), mapping cleanly onto E9/C6 guide-tone pivots.'
  },
  {
    id: 'blues_12_bar',
    title: '12-Bar Blues Architecture (F)',
    category: 'song_form',
    formType: '12-Bar Blues',
    keyCenter: 'F',
    sourceCitation: 'Aebersold Vol. 2; Berklee Blues Progression',
    sections: [
      {
        id: 'stmt',
        label: 'Bars 1–4 (Tonic Statement)',
        bars: '1–4',
        romanProgression: 'I7  |  (IV7)  |  I7  |  I7 (V7/IV)',
        roleNote: 'Establishes I7 and uses I7 as a secondary dominant preparing bar 5 IV7.',
        chordMidis: [[41, 57, 63, 67], [46, 60, 64, 68], [41, 57, 63, 67]]
      },
      {
        id: 'dep',
        label: 'Bars 5–8 (Subdominant Departure)',
        bars: '5–8',
        romanProgression: 'IV7  |  ♯iv°7  |  I7  |  VI7 (V7/ii)',
        roleNote: 'Moves to IV7, walks chromatically through ♯iv°7, and sets up the turnaround.',
        chordMidis: [[46, 60, 64, 68], [47, 62, 65, 68], [41, 57, 63, 67], [50, 66, 72]]
      },
      {
        id: 'turn',
        label: 'Bars 9–12 (Cadence & Turnaround)',
        bars: '9–12',
        romanProgression: 'ii7  |  V7  |  I7 – VI7  |  ii7 – V7',
        cadence: 'HC',
        roleNote: 'Functional ii–V cadence into bar 11 I7 followed by turnaround back to top.',
        chordMidis: [[43, 58, 65, 69], [48, 64, 70, 74], [41, 57, 63, 67]]
      }
    ],
    quizQuestion: 'In bar 4 of a 12-bar blues, why does I7 create urgent forward pull into bar 5?',
    quizOptions: [
      'I7 functions as V7/IV, tonicizing the bar 5 subdominant (IV7)',
      'I7 eliminates the 7th to act as a Half Cadence',
      'Bar 4 modulates permanently to the parallel minor',
      'Bar 4 introduces a Neapolitan ♭II6'
    ],
    expectedQuizAnswer:
      'I7 functions as V7/IV, tonicizing the bar 5 subdominant (IV7)',
    quizExplanation:
      'Adding the flat 7th (E♭ in F7) transforms Tonic I into V7/IV, pulling its tritone directly into B♭7 at bar 5.'
  },
  {
    id: 'modal_vamp_aaba',
    title: 'Modal Jazz AABA ("So What" / Dorian Architecture)',
    category: 'song_form',
    formType: 'Modal Vamp (AABA)',
    keyCenter: 'D',
    sourceCitation: 'Modal Jazz Composition & Harmony Vols. 1–2',
    sections: [
      {
        id: 'ma1',
        label: 'A1 & A2 (mm. 1–16)',
        bars: '1–16',
        romanProgression: 'i7 (D Dorian static 16 bars)',
        roleNote: 'Harmonic rhythm slows to 16 bars of single-mode color—melody and quartal voicings drive momentum.',
        chordMidis: [[50, 57, 62, 67, 71]]
      },
      {
        id: 'mb',
        label: 'B Bridge (mm. 17–24)',
        bars: '17–24',
        romanProgression: '♭ii7 (E♭ Dorian +1 semitone planing!)',
        roleNote: 'Contrast comes from a pure half-step modal shift (D Dorian → E♭ Dorian) rather than V–I functional tension.',
        chordMidis: [[51, 58, 63, 68, 72]]
      },
      {
        id: 'ma3',
        label: 'A3 Return (mm. 25–32)',
        bars: '25–32',
        romanProgression: 'i7 (D Dorian)',
        roleNote: 'Slides back down 1 semitone to home D Dorian.',
        chordMidis: [[50, 57, 62, 67, 71]]
      }
    ],
    quizQuestion: 'How does a Modal AABA form generate contrast in the B section without functional V–I cadences?',
    quizOptions: [
      'By shifting the entire modal center (e.g., up a half step from D Dorian to E♭ Dorian)',
      'By inserting a Baroque cadential 6/4 every two beats',
      'By doubling the leading tone in all four voices',
      'By converting into a 12-bar blues bridge'
    ],
    expectedQuizAnswer:
      'By shifting the entire modal center (e.g., up a half step from D Dorian to E♭ Dorian)',
    quizExplanation:
      'In modal harmony, harmonic contrast relies on shifting pitch-center color (like sliding the pedal steel bar up 1 fret!) rather than dominant-tonic functional gravity.'
  }
];
