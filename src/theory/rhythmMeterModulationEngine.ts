// ============================================================================
// PEDALGOGUE CONSERVATORY — RHYTHM, METER, GESTALT & METRIC MODULATION ENGINE
// Powers THEO 101 Unit 2 (Simple, Compound & Asymmetric Meters, Gestalt
// Proximity Grouping, Pocket Tap Audit) and AURL 401 Metric Modulation
// ============================================================================

export type MeterCategory = 'simple' | 'compound' | 'asymmetric';

export interface MeterProfile {
  id: string;
  label: string;
  numerator: number;
  denominator: number;
  category: MeterCategory;
  beatGroupings: number[];
  accentPattern: Array<'strong' | 'medium' | 'weak'>;
  subdivisionUnit: 'quarter' | 'eighth';
  musicalContext: string;
  pedalSteelTip: string;
}

export interface GestaltGroupingAnalysis {
  groupSizes: number[];
  totalSubdivisions: number;
  isAsymmetric: boolean;
  syncopationIndex: number;
  summary: string;
}

export interface TapAccuracyReport {
  matchedTaps: number;
  expectedTaps: number;
  accuracyPct: number;
  meanErrorMs: number;
  tendency: 'in_pocket' | 'rushing' | 'dragging';
  rating: 'locked' | 'solid' | 'needs_metronome';
}

function buildAccentPattern(groupings: number[]): Array<'strong' | 'medium' | 'weak'> {
  const pattern: Array<'strong' | 'medium' | 'weak'> = [];
  groupings.forEach((groupSize, groupIdx) => {
    for (let i = 0; i < groupSize; i++) {
      if (i === 0) {
        pattern.push(groupIdx === 0 ? 'strong' : 'medium');
      } else {
        pattern.push('weak');
      }
    }
  });
  return pattern;
}

export const METER_SIGNATURES_CATALOG: MeterProfile[] = [
  {
    id: '2_4',
    label: '2/4 · Simple Duple',
    numerator: 2,
    denominator: 4,
    category: 'simple',
    beatGroupings: [2],
    accentPattern: ['strong', 'weak'],
    subdivisionUnit: 'quarter',
    musicalContext: 'Two-beat country train beat, polka, classical march.',
    pedalSteelTip: 'Alternating thumb bass (1–2) under crisp right-hand grip punches.'
  },
  {
    id: '3_4',
    label: '3/4 · Simple Triple',
    numerator: 3,
    denominator: 4,
    category: 'simple',
    beatGroupings: [3],
    accentPattern: ['strong', 'weak', 'weak'],
    subdivisionUnit: 'quarter',
    musicalContext: 'Traditional waltz, jazz waltz, Texas swing 3/4 ballad.',
    pedalSteelTip: 'Let pedal swells blossom across beat 2 and relax smoothly into beat 3.'
  },
  {
    id: '4_4',
    label: '4/4 · Simple Quadruple',
    numerator: 4,
    denominator: 4,
    category: 'simple',
    beatGroupings: [2, 2],
    accentPattern: ['strong', 'weak', 'medium', 'weak'],
    subdivisionUnit: 'quarter',
    musicalContext: 'Standard common time across jazz, classic country, rock & chorales.',
    pedalSteelTip: 'Primary bar slides arrive right ahead of beat 1/3 weight without rushing the backbeat.'
  },
  {
    id: '6_8',
    label: '6/8 · Compound Duple (3+3)',
    numerator: 6,
    denominator: 8,
    category: 'compound',
    beatGroupings: [3, 3],
    accentPattern: buildAccentPattern([3, 3]),
    subdivisionUnit: 'eighth',
    musicalContext: '2 dotted-quarter macro beats divided 3+3 (gospel/country shuffle ballads).',
    pedalSteelTip: 'Hear 2 broad dotted-quarter pulses rather than 6 choppy eighth-notes.'
  },
  {
    id: '9_8',
    label: '9/8 · Compound Triple (3+3+3)',
    numerator: 9,
    denominator: 8,
    category: 'compound',
    beatGroupings: [3, 3, 3],
    accentPattern: buildAccentPattern([3, 3, 3]),
    subdivisionUnit: 'eighth',
    musicalContext: '3 dotted-quarter macro beats per bar (classic compound waltz / Bach 9/8 preludes).',
    pedalSteelTip: 'Sustain right-hand string block across each 3-eighth roll while breathing at beat 7.'
  },
  {
    id: '12_8',
    label: '12/8 · Compound Quadruple (3+3+3+3)',
    numerator: 12,
    denominator: 8,
    category: 'compound',
    beatGroupings: [3, 3, 3, 3],
    accentPattern: buildAccentPattern([3, 3, 3, 3]),
    subdivisionUnit: 'eighth',
    musicalContext: 'Deep slow blues & classic 50s/60s R&B / country crooner ballads.',
    pedalSteelTip: 'Drop C6 harmonic fills into the 3rd eighth of beat 2 or 4 for authentic pocket.'
  },
  {
    id: '5_8_23',
    label: '5/8 · Asymmetric (2+3)',
    numerator: 5,
    denominator: 8,
    category: 'asymmetric',
    beatGroupings: [2, 3],
    accentPattern: buildAccentPattern([2, 3]),
    subdivisionUnit: 'eighth',
    musicalContext: 'Short-Long asymmetric groove (Dave Brubeck, Bartók, progressive fusion).',
    pedalSteelTip: 'Count "SHORT-long" (1-2 | 1-2-3) with pedal release timed to beat 3.'
  },
  {
    id: '5_8_32',
    label: '5/8 · Asymmetric (3+2)',
    numerator: 5,
    denominator: 8,
    category: 'asymmetric',
    beatGroupings: [3, 2],
    accentPattern: buildAccentPattern([3, 2]),
    subdivisionUnit: 'eighth',
    musicalContext: 'Long-Short additive pulse inverting 2+3 emphasis.',
    pedalSteelTip: 'Anchor thumb bass on eighth indices 0 and 3 so the bar lopes cleanly.'
  },
  {
    id: '7_8_223',
    label: '7/8 · Asymmetric (2+2+3)',
    numerator: 7,
    denominator: 8,
    category: 'asymmetric',
    beatGroupings: [2, 2, 3],
    accentPattern: buildAccentPattern([2, 2, 3]),
    subdivisionUnit: 'eighth',
    musicalContext: 'Classic Balkan / Fusion odd meter ("short-short-LONG").',
    pedalSteelTip: 'Think 1-2 | 1-2 | 1-2-3; treat the final 3-eighth tail as your volume-pedal swell.'
  },
  {
    id: '7_8_322',
    label: '7/8 · Asymmetric (3+2+2)',
    numerator: 7,
    denominator: 8,
    category: 'asymmetric',
    beatGroupings: [3, 2, 2],
    accentPattern: buildAccentPattern([3, 2, 2]),
    subdivisionUnit: 'eighth',
    musicalContext: 'Front-weighted additive seven ("LONG-short-short").',
    pedalSteelTip: 'Use A+B pedal sustain across the opening 3-eighth pulse then crisp muted picks on 2+2.'
  },
  {
    id: '11_8_3332',
    label: '11/8 · Additive Ensemble (3+3+3+2)',
    numerator: 11,
    denominator: 8,
    category: 'asymmetric',
    beatGroupings: [3, 3, 3, 2],
    accentPattern: buildAccentPattern([3, 3, 3, 2]),
    subdivisionUnit: 'eighth',
    musicalContext: 'Three dotted-quarter compound beats truncated by a snappy duple turnaround.',
    pedalSteelTip: 'Hear 12/8 missing the very last eighth-note—gives relentless forward momentum.'
  }
];

/**
 * Returns exact duration (ms) of one subdivision click for the selected MeterProfile at BPM.
 * Note: For compound meters (6/8, 9/8, 12/8), `bpm` represents dotted-quarter tempo (3 eighths/beat),
 * while for simple & asymmetric meters it scales quarter-beat eighth pulses cleanly.
 */
export function getSubdivisionIntervalMs(bpm: number, meter: MeterProfile): number {
  const safeBpm = Math.max(30, Math.min(240, bpm));
  const quarterMs = 60_000 / safeBpm;
  if (meter.subdivisionUnit === 'quarter') {
    return Math.round(quarterMs * 100) / 100;
  }
  if (meter.category === 'compound') {
    // 1 beat = dotted-quarter = 3 eighths
    return Math.round((quarterMs / 3) * 100) / 100;
  }
  // Asymmetric eighth-note subdivision at eighth-note = 2 * quarter-note BPM
  return Math.round((quarterMs / 2) * 100) / 100;
}

/**
 * Computes Gestalt proximity pulse groups & syncopation index from accented subdivision indices.
 */
export function analyzeGestaltPulseGrouping(
  accentedIndices: number[],
  totalSubdivisions: number
): GestaltGroupingAnalysis {
  const safeTotal = Math.max(1, Math.round(totalSubdivisions));
  const sorted = Array.from(
    new Set(
      accentedIndices
        .map(i => Math.round(i))
        .filter(i => i >= 0 && i < safeTotal)
    )
  ).sort((a, b) => a - b);

  if (sorted.length === 0) {
    return {
      groupSizes: [safeTotal],
      totalSubdivisions: safeTotal,
      isAsymmetric: false,
      syncopationIndex: 0,
      summary: `Unaccented single span of ${safeTotal} subdivisions.`
    };
  }

  const effectiveStarts = sorted[0] === 0 ? sorted : [0, ...sorted];
  const groupSizes: number[] = [];
  for (let i = 0; i < effectiveStarts.length; i++) {
    const start = effectiveStarts[i];
    const next = i + 1 < effectiveStarts.length ? effectiveStarts[i + 1] : safeTotal;
    groupSizes.push(Math.max(1, next - start));
  }

  const uniqueSizes = new Set(groupSizes);
  const isAsymmetric = uniqueSizes.size > 1;
  // Syncopation increases when accents fall off Beat 0 or break even binary/ternary symmetry
  const offZeroCount = sorted.filter(i => i !== 0 && i % 2 === 1).length;
  const syncopationIndex = Math.min(
    1,
    Math.round(((offZeroCount + (sorted[0] !== 0 ? 1 : 0)) / Math.max(1, sorted.length)) * 100) / 100
  );

  const summary = `${groupSizes.join('+')} (${isAsymmetric ? 'Asymmetric Additive Gestalt' : 'Symmetric Pulse'}) · Syncopation ${Math.round(syncopationIndex * 100)}%`;
  return {
    groupSizes,
    totalSubdivisions: safeTotal,
    isAsymmetric,
    syncopationIndex,
    summary
  };
}

/**
 * Compares user tap timestamps against expected subdivision offsets (relative to Beat 0),
 * reporting accuracy %, mean signed error (rushing vs. dragging), and pocket rating.
 */
export function evaluateTapAccuracy(
  expectedOffsetsMs: number[],
  tapTimestampsMs: number[]
): TapAccuracyReport {
  if (expectedOffsetsMs.length === 0 || tapTimestampsMs.length === 0) {
    return {
      matchedTaps: 0,
      expectedTaps: expectedOffsetsMs.length,
      accuracyPct: 0,
      meanErrorMs: 0,
      tendency: 'in_pocket',
      rating: 'needs_metronome'
    };
  }

  const normalizedTaps = tapTimestampsMs.map(t => t - tapTimestampsMs[0]);
  const normalizedExpected = expectedOffsetsMs.map(e => e - expectedOffsetsMs[0]);

  let matchedTaps = 0;
  let signedErrSum = 0;
  let measuredCount = 0;

  for (const exp of normalizedExpected) {
    let bestErr = Infinity;
    let bestSigned = 0;
    for (const tap of normalizedTaps) {
      const signed = tap - exp;
      const abs = Math.abs(signed);
      if (abs < bestErr) {
        bestErr = abs;
        bestSigned = signed;
      }
    }
    if (bestErr <= 180) {
      signedErrSum += bestSigned;
      measuredCount += 1;
    }
    if (bestErr <= 85) {
      matchedTaps += 1;
    }
  }

  const meanErrorMs = measuredCount > 0 ? Math.round(signedErrSum / measuredCount) : 0;
  const accuracyPct = Math.round((matchedTaps / normalizedExpected.length) * 100);
  const tendency: TapAccuracyReport['tendency'] =
    meanErrorMs < -15 ? 'rushing' : meanErrorMs > 15 ? 'dragging' : 'in_pocket';
  const rating: TapAccuracyReport['rating'] =
    accuracyPct >= 85 && Math.abs(meanErrorMs) <= 22
      ? 'locked'
      : accuracyPct >= 65
      ? 'solid'
      : 'needs_metronome';

  return {
    matchedTaps,
    expectedTaps: normalizedExpected.length,
    accuracyPct,
    meanErrorMs,
    tendency,
    rating
  };
}

/**
 * Computes Elliott Carter style metric modulation BPM:
 * e.g., when a dotted-8th (3/4 of a beat) or triplet (3 units) equals the new quarter (4 units):
 * computeMetricModulationBpm(120, 3, 4) -> 160 BPM.
 */
export function computeMetricModulationBpm(
  oldBpm: number,
  oldUnitsPerBeat: number,
  newUnitsPerBeat: number
): number {
  const safeOld = Math.max(20, oldBpm);
  const safeDenom = Math.max(0.25, oldUnitsPerBeat);
  const safeNum = Math.max(0.25, newUnitsPerBeat);
  return Math.round((safeOld * (safeNum / safeDenom)) * 10) / 10;
}
