import test from 'node:test';
import assert from 'node:assert/strict';

import {
  analyzeModalGravity,
  buildAugmentedSixthResolution,
  buildBergonziOddGrouping,
  buildDobbinsHornVoicing,
  buildDropInBlackoutSchedule,
  buildEnharmonicPivotDemo,
  buildTriadPairAndPolychord,
  CAPLIN_FORM_ARCHETYPES,
  computeSchoenbergRegionMap,
  evaluateBelkinCurveBalance
} from '../chromaticAndFormEngine';

test('buildAugmentedSixthResolution & buildEnharmonicPivotDemo produce complete SATB realizations', () => {
  for (const key of ['C', 'Eb', 'G']) {
    const it6 = buildAugmentedSixthResolution(key, 'It+6');
    const fr6 = buildAugmentedSixthResolution(key, 'Fr+6');
    const ger6 = buildAugmentedSixthResolution(key, 'Ger+6');
    const neap = buildAugmentedSixthResolution(key, 'Neapolitan_bII6');

    assert.equal(it6.score.voices.B.length, 3);
    assert.equal(fr6.score.voices.B.length, 3);
    assert.equal(ger6.score.voices.B.length, 4); // Ger+6 -> I6/4 -> V7 -> I
    assert.equal(neap.score.voices.B.length, 3);

    const pivGer = buildEnharmonicPivotDemo(key, 'ger6_to_v7');
    const pivDim = buildEnharmonicPivotDemo(key, 'dim7_4way');
    assert.equal(pivGer.score.voices.S.length, 4);
    assert.equal(pivDim.score.voices.S.length, 4);
  }
});

test('computeSchoenbergRegionMap maps all 14 harmonic regions from tonic with valid distances', () => {
  const cMap = computeSchoenbergRegionMap('C');
  assert.equal(cMap.length, 14);
  assert.equal(cMap.find(r => r.symbol === 'T')?.targetKey, 'C');
  assert.equal(cMap.find(r => r.symbol === 'D')?.targetKey, 'G');
  assert.equal(cMap.find(r => r.symbol === 'sm')?.targetKey, 'Am');
  assert.equal(cMap.find(r => r.symbol === 'Np')?.distanceClass, 'distant');

  const fSharpMap = computeSchoenbergRegionMap('F#');
  assert.equal(fSharpMap.length, 14);
  assert.equal(fSharpMap.find(r => r.symbol === 'T')?.targetKey, 'F#');
});

test('CAPLIN_FORM_ARCHETYPES and evaluateBelkinCurveBalance validate formal curves', () => {
  assert.equal(CAPLIN_FORM_ARCHETYPES.length, 5);
  for (const arch of CAPLIN_FORM_ARCHETYPES) {
    const res = evaluateBelkinCurveBalance(arch.tensionPoints);
    assert.ok(res.peakIntensity >= 80, `${arch.id} climax intensity should exceed 80%`);
    assert.equal(res.hasResolutionTaper, true);
  }
});

test('analyzeModalGravity verifies characteristic degrees and flags omitted color tones', () => {
  const dorianGood = analyzeModalGravity('dorian', [0, 3, 7, 9, 10], 0);
  assert.equal(dorianGood.hasCharacteristicColor, true);
  assert.equal(dorianGood.gravityRisk, 'stable');

  const dorianMissing6 = analyzeModalGravity('dorian', [0, 3, 7, 10], 0);
  assert.equal(dorianMissing6.hasCharacteristicColor, false);
  assert.equal(dorianMissing6.gravityRisk, 'caution');

  const lydianGood = analyzeModalGravity('lydian', [0, 4, 6, 7], 0);
  assert.equal(lydianGood.hasCharacteristicColor, true);
  assert.equal(lydianGood.gravityRisk, 'stable');
});

test('buildTriadPairAndPolychord & buildDobbinsHornVoicing respect horn counts and low-interval clarity', () => {
  const lydPair = buildTriadPairAndPolychord('C', 'lydian_I_II');
  assert.equal(lydPair.lowerMidis.length, 3);
  assert.equal(lydPair.upperMidis.length, 3);
  assert.equal(lydPair.combinedPitches.length, 6);

  for (const count of [2, 3, 4, 5] as const) {
    const horns = buildDobbinsHornVoicing('Bb', '13', count);
    assert.equal(horns.parts.length, count);
    assert.equal(horns.lowIntervalClean, true);
  }
});

test('buildDropInBlackoutSchedule mutes exact blackout window and computes reEntryBar', () => {
  const schedule = buildDropInBlackoutSchedule('12_bar_blues', 'Bb', 5, 4);
  assert.equal(schedule.totalBars, 12);
  assert.equal(schedule.reEntryBar, 9);
  assert.ok(schedule.reEntryChordSymbol.includes('Cm7'));

  const mutedBars = schedule.bars.filter(b => b.isMuted).map(b => b.bar);
  assert.deepEqual(mutedBars, [5, 6, 7, 8]);
});

test('buildBergonziOddGrouping computes exact cross-bar 3/5/7 accent indices', () => {
  const g5 = buildBergonziOddGrouping(5, 16);
  assert.deepEqual(g5.accentIndices, [0, 5, 10, 15]);
  assert.equal(g5.barlineCrossings, 3);
  assert.equal(g5.resolutionCycleSubdivisions, 40); // 5 bars of 4/4 eighths
});
