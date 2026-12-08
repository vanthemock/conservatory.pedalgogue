import test from 'node:test';
import assert from 'node:assert/strict';

import {
  analyzeGestaltPulseGrouping,
  computeMetricModulationBpm,
  evaluateTapAccuracy,
  getSubdivisionIntervalMs,
  METER_SIGNATURES_CATALOG
} from '../rhythmMeterModulationEngine';
import {
  computeListeningCompositeScore,
  createDefaultRubricScores,
  exportListeningPortfolioMarkdown,
  identifyRubricExtremes,
  LISTENING_FROM_AFAR_AXES,
  ListeningFromAfarEntry
} from '../listeningFromAfarStudio';
import {
  buildMeheganRuleDrill,
  generateBlindfoldedNeckPrompt,
  generateBookClosedRootPrompt
} from '../tier0FoundationsEngine';

test('METER_SIGNATURES_CATALOG spans simple, compound, and asymmetric meters accurately', () => {
  const categories = new Set(METER_SIGNATURES_CATALOG.map(m => m.category));
  assert.ok(categories.has('simple'));
  assert.ok(categories.has('compound'));
  assert.ok(categories.has('asymmetric'));

  for (const m of METER_SIGNATURES_CATALOG) {
    assert.equal(
      m.beatGroupings.reduce((a, b) => a + b, 0),
      m.numerator,
      `${m.id} beat groupings should sum to numerator ${m.numerator}`
    );
    assert.equal(m.accentPattern.length, m.numerator);
    assert.equal(m.accentPattern[0], 'strong');
  }

  const compound68 = METER_SIGNATURES_CATALOG.find(m => m.id === '6_8')!;
  assert.equal(getSubdivisionIntervalMs(60, compound68), 333.33);
});

test('analyzeGestaltPulseGrouping derives asymmetric 7/8 [2,2,3] grouping and syncopation', () => {
  const analysis = analyzeGestaltPulseGrouping([0, 2, 4], 7);
  assert.deepEqual(analysis.groupSizes, [2, 2, 3]);
  assert.equal(analysis.isAsymmetric, true);

  const sym = analyzeGestaltPulseGrouping([0, 2, 4, 6], 8);
  assert.deepEqual(sym.groupSizes, [2, 2, 2, 2]);
  assert.equal(sym.isAsymmetric, false);
  assert.equal(sym.syncopationIndex, 0);
});

test('evaluateTapAccuracy distinguishes in_pocket, rushing, and dragging taps', () => {
  const expected = [0, 500, 1000, 1500];

  const pocket = evaluateTapAccuracy(expected, [100, 602, 1098, 1605]);
  assert.equal(pocket.matchedTaps, 4);
  assert.equal(pocket.accuracyPct, 100);
  assert.equal(pocket.tendency, 'in_pocket');
  assert.equal(pocket.rating, 'locked');

  const rushing = evaluateTapAccuracy(expected, [1000, 1465, 1960, 2460]);
  assert.equal(rushing.tendency, 'rushing');
  assert.ok(rushing.meanErrorMs < -15);

  const dragging = evaluateTapAccuracy(expected, [1000, 1545, 2050, 2555]);
  assert.equal(dragging.tendency, 'dragging');
  assert.ok(dragging.meanErrorMs > 15);
});

test('computeMetricModulationBpm calculates exact Elliott Carter tempo ratios', () => {
  // Dotted-8th (or triplet 3 units) = new quarter (4 units): 120 * 4/3 = 160
  assert.equal(computeMetricModulationBpm(120, 3, 4), 160);
  // Half-note triplet / 2 -> 3 ratio: 120 * 3/2 = 180
  assert.equal(computeMetricModulationBpm(120, 2, 3), 180);
});

test('listeningFromAfarStudio validates 6-axis scoring, extremes, and markdown portfolio export', () => {
  assert.equal(LISTENING_FROM_AFAR_AXES.length, 6);

  const defaults = createDefaultRubricScores();
  assert.equal(computeListeningCompositeScore(defaults), 60);

  const custom = {
    sound_tone: 5 as const,
    time_feel: 4 as const,
    phrasing: 4 as const,
    articulation: 3 as const,
    dynamics: 4 as const,
    use_of_silence: 2 as const
  };
  const extremes = identifyRubricExtremes(custom);
  assert.equal(extremes.strongestAxis, 'sound_tone');
  assert.equal(extremes.weakestAxis, 'use_of_silence');

  const entry: ListeningFromAfarEntry = {
    id: 'lfa_test_1',
    createdAtISO: '2026-12-07T19:00:00.000Z',
    title: 'E9 Ballad Pocket Take',
    tierId: 0,
    keyCenter: 'Eb',
    neck: 'e9',
    durationSec: 42,
    scores: custom,
    compositeScore: computeListeningCompositeScore(custom),
    weakestAxis: extremes.weakestAxis,
    strongestAxis: extremes.strongestAxis,
    reflectionNotes: 'Strong sustained major 3rds, need more breath before bar 5.',
    actionGoal: 'Leave 2 beats silence entering turnaround.'
  };

  const md = exportListeningPortfolioMarkdown([entry]);
  assert.ok(md.includes('E9 Ballad Pocket Take'));
  assert.ok(md.includes('use_of_silence'));
  assert.ok(md.includes('Eb'));
});

test('tier0FoundationsEngine produces valid Mehegan Rules 1-3, Aebersold Root-Finder & Bergonzi cues', () => {
  const rule1C = buildMeheganRuleDrill(1, 'C', 0);
  assert.deepEqual(rule1C.expectedMidis, [60, 64, 67, 72]);

  const rule2Eb = buildMeheganRuleDrill(2, 'Eb', 1); // Eb7
  assert.equal(rule2Eb.expectedMidis.length, 4);
  assert.equal(rule2Eb.expectedMidis[1] - rule2Eb.expectedMidis[0], 4);
  assert.equal(rule2Eb.expectedMidis[3] - rule2Eb.expectedMidis[0], 10);

  const rule3FSharp = buildMeheganRuleDrill(3, 'F#', 0);
  assert.equal(rule3FSharp.expectedMidis.length, 4);

  const rootFinder = generateBookClosedRootPrompt('Db', 0);
  assert.equal(rootFinder.options.length, 4);
  assert.ok(rootFinder.options.includes(rootFinder.correctOption));
  assert.deepEqual(rootFinder.expectedRoots, ['Db', 'Bb', 'Eb', 'Ab']);

  for (const neck of ['e9', 'c6', 'u12', 'lap'] as const) {
    const prompt = generateBlindfoldedNeckPrompt('G', neck, 1);
    assert.ok(prompt.prompt.includes('G'));
    assert.ok(prompt.revealAnswer.length > 10);
  }
});
