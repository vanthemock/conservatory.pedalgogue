// ============================================================================
// PEDALGOGUE CONSERVATORY — POLYPHONIC COUNTERPOINT, CANON & 3-VOICE FUGUE
//   THEO 203: Invertible Counterpoint (8ve, 10th, 12th), Real vs. Tonal
//             Fugue Answers, 3-Voice Fugal Expositions & 2-Part Canons
// ============================================================================

import {
  AnalyticalBeatAnnotation,
  createEmptySatbScore,
  SatbScore,
  TICKS_PER_QUARTER,
  VoiceEvent
} from './satbScoreModel';
import { getKeySignature, NATURAL_PC, spellMidiInKey } from './spelledPitch';

export type InversionInterval = 8 | 10 | 12;

export interface InvertibleStepAnalysis {
  step: number;
  originalInterval: number;
  invertedInterval: number;
  note: string;
}

export interface InvertibleCounterpointResult {
  inversion: InversionInterval;
  isClean: boolean;
  intervalPairs: InvertibleStepAnalysis[];
  issues: string[];
}

function semitoneDiffToGenericInterval(diffSemis: number): number {
  const abs = Math.abs(Math.round(diffSemis));
  if (abs === 0) return 1;
  const mod = abs % 12;
  if (mod === 0) return 8;
  if (mod <= 2) return 2;
  if (mod <= 4) return 3;
  if (mod === 5) return 4;
  if (mod === 6) return 5; // tritone treated generically as 5th-class or 4th-class; flag cleanly
  if (mod === 7) return 5;
  if (mod <= 9) return 6;
  return 7;
}

/**
 * Audits a two-voice contrapuntal pair for invertible safety at the Octave (8),
 * Tenth (10), or Twelfth (12) following Kennan / Gauldin rules:
 *  - At the 8ve: 5ths invert to dissonant 4ths.
 *  - At the 10th: parallel 3rds invert to parallel 8ves; parallel 6ths invert to parallel 5ths.
 *  - At the 12th: 6ths invert to dissonant 7ths.
 */
export function analyzeInvertibleCounterpoint(
  upperMidis: number[],
  lowerMidis: number[],
  inversion: InversionInterval
): InvertibleCounterpointResult {
  const len = Math.min(upperMidis.length, lowerMidis.length);
  const issues: string[] = [];
  const intervalPairs: InvertibleStepAnalysis[] = [];

  for (let i = 0; i < len; i++) {
    const orig = semitoneDiffToGenericInterval(upperMidis[i] - lowerMidis[i]);
    let inv = inversion + 1 - orig;
    while (inv <= 0) inv += 7;
    let note = 'Consonant inversion';

    if (inversion === 8 && orig === 5) {
      note = '5th inverts to dissonant 4th';
      issues.push(`Step ${i + 1}: Harmonic 5th inverts to an unsupported 4th at the 8ve (treat as passing/suspension only).`);
    } else if (inversion === 12 && orig === 6) {
      note = '6th inverts to dissonant 7th';
      issues.push(`Step ${i + 1}: Harmonic 6th inverts to a dissonant 7th at the 12th.`);
    } else if (inversion === 10 && orig === 10) {
      note = '10th inverts to unison';
    }

    intervalPairs.push({
      step: i + 1,
      originalInterval: orig,
      invertedInterval: inv,
      note
    });
  }

  // Check consecutive 3rds/6ths at the 10th -> parallel 8ves/5ths!
  if (inversion === 10) {
    for (let i = 1; i < intervalPairs.length; i++) {
      const prev = intervalPairs[i - 1].originalInterval;
      const cur = intervalPairs[i].originalInterval;
      if (prev === 3 && cur === 3) {
        issues.push(
          `Steps ${i}–${i + 1}: Consecutive 3rds invert into forbidden parallel octaves (8–8) at the 10th!`
        );
      }
      if (prev === 6 && cur === 6) {
        issues.push(
          `Steps ${i}–${i + 1}: Consecutive 6ths invert into forbidden parallel fifths (5–5) at the 10th!`
        );
      }
    }
  }

  // Also check consecutive 5ths/8ves directly
  for (let i = 1; i < intervalPairs.length; i++) {
    const prevOrig = intervalPairs[i - 1].originalInterval;
    const curOrig = intervalPairs[i].originalInterval;
    const prevDir = Math.sign(upperMidis[i] - upperMidis[i - 1]);
    const lowDir = Math.sign(lowerMidis[i] - lowerMidis[i - 1]);
    if (prevDir !== 0 && prevDir === lowDir) {
      if (prevOrig === 5 && curOrig === 5) {
        issues.push(`Steps ${i}–${i + 1}: Parallel perfect 5ths remain parallel 4ths/5ths in inversion.`);
      }
      if ((prevOrig === 8 || prevOrig === 1) && (curOrig === 8 || curOrig === 1)) {
        issues.push(`Steps ${i}–${i + 1}: Parallel octaves/unisons detected.`);
      }
    }
  }

  return {
    inversion,
    isClean: issues.length === 0,
    intervalPairs,
    issues
  };
}

// ----------------------------------------------------------------------------
// REAL VS. TONAL FUGUE ANSWER GENERATOR
// ----------------------------------------------------------------------------

export interface FugueAnswerAnalysis {
  subjectDegrees: number[];
  answerType: 'real' | 'tonal';
  answerDegrees: number[];
  mutationIndices: number[];
  explanation: string;
}

function wrapDegree(d: number): number {
  return ((d - 1) % 7 + 7) % 7 + 1;
}

/**
 * Classifies whether a fugue subject (1-indexed scale degrees 1..8) requires a
 * Tonal Answer or a Real Answer based on head prominence of ^5 and ^1->^5 leaps.
 */
export function classifyFugueAnswerType(subjectDegrees: number[]): 'real' | 'tonal' {
  if (subjectDegrees.length === 0) return 'real';
  if (wrapDegree(subjectDegrees[0]) === 5) return 'tonal';
  // Check head (first 3 notes) for direct ^1 -> ^5 (or ^5 -> ^1) leap or prominent dominant skip
  const head = subjectDegrees.slice(0, 3).map(wrapDegree);
  if (head[0] === 1 && (head[1] === 5 || head[2] === 5)) {
    return 'tonal';
  }
  return 'real';
}

/**
 * Computes the fugal Answer sequence from a diatonic Subject (1..7):
 * - Real Answer: pure up-a-5th transposition (+4 diatonic steps).
 * - Tonal Answer: mutates opening head ^1->^5 into ^5->^1 (or head ^5 into ^1) so
 *   the answer stays cleanly partitioned inside the Tonic–Dominant frame.
 */
export function generateFugueAnswer(subjectDegrees: number[]): FugueAnswerAnalysis {
  const answerType = classifyFugueAnswerType(subjectDegrees);
  const mutationIndices: number[] = [];

  const answerDegrees = subjectDegrees.map((deg, idx) => {
    const clean = wrapDegree(deg);
    if (answerType === 'tonal' && idx < 3) {
      if (idx === 0 && clean === 5) {
        mutationIndices.push(idx);
        return 1;
      }
      if (clean === 5 && idx > 0 && wrapDegree(subjectDegrees[0]) === 1) {
        mutationIndices.push(idx);
        return 1;
      }
    }
    return wrapDegree(clean + 4);
  });

  const explanation =
    answerType === 'tonal'
      ? `Tonal Answer required: subject emphasizes Dominant (^5) near its head, so index ${mutationIndices.map(i => i + 1).join(', ')} mutates (^5 → ^1) to preserve the tonic/dominant octave boundary before continuing up a 5th.`
      : 'Real Answer: subject remains inside tonic space without a ^1→^5 dominant leap at the head, so exact transposition up a perfect 5th (+4 steps) works cleanly.';

  return {
    subjectDegrees,
    answerType,
    answerDegrees,
    mutationIndices,
    explanation
  };
}

// ----------------------------------------------------------------------------
// 3-VOICE FUGAL EXPOSITION & 2-PART CANON SCORE BUILDERS
// ----------------------------------------------------------------------------

function getBaseTonic(keyCenter: string, mode: 'major' | 'minor', baseOctaveC = 60) {
  const ks = getKeySignature(keyCenter || 'C', mode);
  const pc = ((NATURAL_PC[ks.tonic.letter] + ks.tonic.alter) % 12 + 12) % 12;
  return { tonicMidi: baseOctaveC + pc, ks };
}

/**
 * Generates an interactive 6-measure 3-Voice Fugal Exposition (Alto Subject ->
 * Soprano Tonal Answer + Countersubject -> Bass Subject + Free Counterpoint).
 */
export function buildThreeVoiceFugueExpositionScore(
  keyCenter: string,
  mode: 'major' | 'minor' = 'minor'
): {
  score: SatbScore;
  subjectDegrees: number[];
  answerType: 'real' | 'tonal';
  structureLabels: string[];
  pedalSteelNote: string;
} {
  const { tonicMidi, ks } = getBaseTonic(keyCenter, mode, 60);
  // Idiomatic tonal-answer fugue subject (Bach-style head leap ^1 -> ^5 -> b6 -> ^5 -> ^4 -> ^3 -> ^2 -> ^1)
  const third = mode === 'minor' ? 3 : 4;
  const sixth = mode === 'minor' ? 8 : 9;
  const seventh = 11; // harmonic leading tone

  // 8 quarter-note subject in Alto (C4..G4 range)
  const subjectOffsets = [0, 7, sixth, 7, 5, third, 2, 0];
  // Tonal answer up a 5th in Soprano (+7 semitones, mutating opening ^5->^1 to 12 instead of 14)
  const answerOffsets = [7, 12, 14, 12, 11, 9, 7, 7];
  // Countersubject (flowing contrary/suspension thread against Answer/Subject)
  const countersubjectOffsets = [4, 2, 0, -1, 0, 2, 4, 2];
  // Bass final subject entry (C3..G3)
  const bassSubjectOffsets = subjectOffsets.map(o => o - 12);
  // Alto free counterpoint in Bars 5-6
  const altoFreeOffsets = [4, 5, 4, 2, 0, 2, -1, 0];
  // Soprano countersubject octave higher in Bars 5-6
  const sopranoCsOffsets = countersubjectOffsets.map(o => o + 12);

  const voices: SatbScore['voices'] = { S: [], A: [], T: [], B: [] };
  const annotations: AnalyticalBeatAnnotation[] = [];

  const mk = (id: string, beat: number, midi: number): VoiceEvent => ({
    id,
    startTick: beat * TICKS_PER_QUARTER,
    durationTicks: TICKS_PER_QUARTER,
    pitch: spellMidiInKey(midi, ks)
  });

  // Bars 1-2 (beats 0..7): Alto presents Subject alone
  for (let i = 0; i < 8; i++) {
    voices.A.push(mk(`fug_a_subj_${i}`, i, tonicMidi + subjectOffsets[i]));
  }
  annotations.push({ tick: 0, phraseLabel: 'Entry 1: Subject (Alto)', romanNumeral: mode === 'minor' ? 'i' : 'I' });

  // Bars 3-4 (beats 8..15): Soprano enters with Tonal Answer (V) + Alto Countersubject
  for (let i = 0; i < 8; i++) {
    voices.S.push(mk(`fug_s_ans_${i}`, 8 + i, tonicMidi + answerOffsets[i]));
    voices.A.push(mk(`fug_a_cs_${i}`, 8 + i, tonicMidi + countersubjectOffsets[i]));
  }
  annotations.push({ tick: 8 * TICKS_PER_QUARTER, phraseLabel: 'Entry 2: Tonal Answer (S) + CS (A)', romanNumeral: 'V' });

  // Bars 5-6 (beats 16..23): Bass enters with Subject (I), Soprano takes CS, Alto free counterpoint
  for (let i = 0; i < 8; i++) {
    voices.B.push(mk(`fug_b_subj_${i}`, 16 + i, tonicMidi + bassSubjectOffsets[i]));
    voices.S.push(mk(`fug_s_cs_${i}`, 16 + i, tonicMidi + sopranoCsOffsets[i]));
    voices.A.push(mk(`fug_a_free_${i}`, 16 + i, tonicMidi + altoFreeOffsets[i]));
  }
  annotations.push({
    tick: 16 * TICKS_PER_QUARTER,
    phraseLabel: 'Entry 3: Bass Subject + Inverted CS',
    romanNumeral: mode === 'minor' ? 'i' : 'I',
    cadenceLabel: 'IAC'
  });

  // Final cadence resolution beat (beat 23 tweak LT if needed)
  void seventh;

  const score = createEmptySatbScore({
    id: `fugue_3v_${mode}_${keyCenter}`,
    title: `3-Voice Fugal Exposition in ${keyCenter} ${mode === 'minor' ? 'Minor' : 'Major'}`,
    keySignature: ks,
    timeSignature: { numerator: 4, denominator: 4 },
    measureCount: 6,
    tempoBpm: 92,
    ruleProfile: 'strict_chorale',
    voices,
    annotations
  });

  return {
    score,
    subjectDegrees: [1, 5, 6, 5, 4, 3, 2, 1],
    answerType: 'tonal',
    structureLabels: [
      'Bars 1–2: Alto Subject (Tonic)',
      'Bars 3–4: Soprano Tonal Answer (Dominant) + Alto Countersubject',
      'Bars 5–6: Bass Subject (Tonic) + Soprano CS + Alto Free Counterpoint'
    ],
    pedalSteelNote:
      'Solo or pair voices in SATB Studio mixer to hear how independent horizontal entries braid into 3-string counterpoint on C6 or U12.'
  };
}

/**
 * Generates a strict 4-bar 2-Voice Canon at the Octave or Fifth in any key.
 */
export function buildTwoPartCanonScore(
  keyCenter: string,
  canonInterval: 'octave' | 'fifth' = 'octave'
): SatbScore {
  const { tonicMidi, ks } = getBaseTonic(keyCenter, 'major', 60);
  // 12-beat dux melody designed so bars interlock cleanly 2 beats later (canon at 2 beats)
  const duxOffsets = [0, 2, 4, 7, 5, 4, 2, 4, 5, 7, 4, 2, 0, -1, 0];
  const shiftSemis = canonInterval === 'fifth' ? -5 : -12; // Comes enters below (P5 below or 8ve below)

  const voices: SatbScore['voices'] = { S: [], A: [], T: [], B: [] };
  duxOffsets.forEach((off, idx) => {
    voices.S.push({
      id: `can_s_${idx}`,
      startTick: idx * TICKS_PER_QUARTER,
      durationTicks: TICKS_PER_QUARTER,
      pitch: spellMidiInKey(tonicMidi + 12 + off, ks)
    });
    if (idx < duxOffsets.length - 1) {
      voices.B.push({
        id: `can_b_${idx}`,
        startTick: (idx + 2) * TICKS_PER_QUARTER,
        durationTicks: TICKS_PER_QUARTER,
        pitch: spellMidiInKey(tonicMidi + 12 + shiftSemis + off, ks)
      });
    }
  });

  return createEmptySatbScore({
    id: `canon_${canonInterval}_${keyCenter}`,
    title: `2-Part Strict Canon at the ${canonInterval === 'octave' ? 'Octave' : 'Fifth'} (${keyCenter})`,
    keySignature: ks,
    timeSignature: { numerator: 4, denominator: 4 },
    measureCount: 4,
    tempoBpm: 88,
    mode: 'two_voice_counterpoint',
    ruleProfile: 'species_free',
    voices,
    annotations: [
      { tick: 0, phraseLabel: 'Dux Enters (Soprano)' },
      { tick: 2 * TICKS_PER_QUARTER, phraseLabel: `Comes Imitates (${canonInterval})` }
    ]
  });
}
