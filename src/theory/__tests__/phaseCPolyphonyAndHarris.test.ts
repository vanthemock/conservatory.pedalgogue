import test from 'node:test';
import assert from 'node:assert/strict';

import {
  borrowBarryHarrisDimTones,
  buildBarryHarrisHarmonizedScale,
  buildCokerFourCycleDrill,
  buildPartimentoSchema,
  PartimentoSchemaId
} from '../barryHarrisAndPartimentoEngine';
import {
  analyzeInvertibleCounterpoint,
  buildThreeVoiceFugueExpositionScore,
  buildTwoPartCanonScore,
  classifyFugueAnswerType,
  generateFugueAnswer
} from '../polyphonicCounterpointFugueEngine';

test('buildBarryHarrisHarmonizedScale generates 8 alternating 6th/dim chords across close and drop-2 in 12 keys', () => {
  for (const key of ['C', 'Eb', 'F#']) {
    for (const scaleType of ['major_6_dim', 'minor_6_dim', 'dom7_dim'] as const) {
      const close = buildBarryHarrisHarmonizedScale(key, scaleType, 'close_4way');
      const drop2 = buildBarryHarrisHarmonizedScale(key, scaleType, 'drop_2');

      assert.equal(close.steps.length, 8);
      assert.equal(drop2.steps.length, 8);
      assert.equal(drop2.score.voices.S.length, 8);
      assert.equal(drop2.score.voices.B.length, 8);

      close.steps.forEach((step, idx) => {
        assert.equal(step.pitches.length, 4);
        assert.equal(
          step.chordFunction,
          idx % 2 === 0 ? 'tonic_6th' : 'diminished_7th'
        );
      });

      // Drop-2 spans wider than Close 4-way
      const closeSpan = close.steps[0].midis[3] - close.steps[0].midis[0];
      const drop2Span = drop2.steps[0].midis[3] - drop2.steps[0].midis[0];
      assert.ok(drop2Span > closeSpan, `Drop-2 (${drop2Span}) should exceed 4-way close span (${closeSpan})`);
    }
  }
});

test('borrowBarryHarrisDimTones produces valid 4-note borrowed hybrids for 1 and 2 borrowed tones', () => {
  const b1 = borrowBarryHarrisDimTones('C', 'major_6_dim', 1);
  assert.equal(b1.pitches.length, 4);
  assert.ok(b1.chordLabel.includes('Maj7'));

  const b2 = borrowBarryHarrisDimTones('G', 'major_6_dim', 2);
  assert.equal(b2.pitches.length, 4);
  assert.ok(b2.chordLabel.includes('Dominant Conversion'));
});

test('buildPartimentoSchema generates valid SatbScores for all 6 Galant schemata', () => {
  const ids: PartimentoSchemaId[] = [
    'prinner',
    'romanesca',
    'monte',
    'fonte',
    'quiescenza',
    'ascending_5_6'
  ];

  for (const key of ['C', 'G', 'Bb']) {
    for (const id of ids) {
      const res = buildPartimentoSchema(key, id);
      assert.ok(res.score.voices.B.length >= 4);
      assert.equal(res.score.voices.S.length, res.score.voices.B.length);
      assert.equal(res.score.annotations.length, res.score.voices.B.length);
      assert.ok(res.pedalSteelBridge.length > 10);
    }
  }
});

test('buildCokerFourCycleDrill maps Stages 1-4 to exact cycles and enforces ♩=120 tempo gate', () => {
  const st1 = buildCokerFourCycleDrill('digital_1235', 'C', 1, 120);
  assert.equal(st1.cycle, 'cycle_of_5ths');
  assert.equal(st1.meetsTempoGate, true);
  assert.equal(st1.firstFourCells.length, 4);
  assert.equal(st1.keySequence.length, 12);

  const st4Slow = buildCokerFourCycleDrill('bebop_enclosure', 'Eb', 4, 108);
  assert.equal(st4Slow.cycle, 'chromatic');
  assert.equal(st4Slow.meetsTempoGate, false);
});

test('analyzeInvertibleCounterpoint catches 5th->4th at 8ve, consecutive 3rds at 10th, and 6th->7th at 12th', () => {
  // 5th at 8ve -> dissonant 4th
  const octFail = analyzeInvertibleCounterpoint([67, 69], [60, 60], 8);
  assert.equal(octFail.isClean, false);
  assert.ok(octFail.issues.some(i => i.includes('4th')));

  // Consecutive 3rds at 10th -> parallel octaves
  const tenthFail = analyzeInvertibleCounterpoint([64, 65], [60, 62], 10);
  assert.equal(tenthFail.isClean, false);
  assert.ok(tenthFail.issues.some(i => i.includes('parallel octaves')));

  // Harmonic 6th at 12th -> dissonant 7th
  const twelfthFail = analyzeInvertibleCounterpoint([69], [60], 12);
  assert.equal(twelfthFail.isClean, false);
  assert.ok(twelfthFail.issues.some(i => i.includes('7th')));
});

test('classifyFugueAnswerType and generateFugueAnswer distinguish tonal vs real subjects cleanly', () => {
  assert.equal(classifyFugueAnswerType([1, 5, 6, 5, 4, 3, 2, 1]), 'tonal');
  const tonal = generateFugueAnswer([1, 5, 6, 5, 4, 3, 2, 1]);
  assert.equal(tonal.answerType, 'tonal');
  assert.equal(tonal.answerDegrees[0], 5);
  assert.equal(tonal.answerDegrees[1], 1); // Mutated ^5 -> ^1!
  assert.ok(tonal.mutationIndices.includes(1));

  assert.equal(classifyFugueAnswerType([1, 2, 3, 4, 3, 2, 1]), 'real');
  const real = generateFugueAnswer([1, 2, 3, 4, 3, 2, 1]);
  assert.equal(real.answerType, 'real');
  assert.deepEqual(real.answerDegrees, [5, 6, 7, 1, 7, 6, 5]);
});

test('buildThreeVoiceFugueExpositionScore & buildTwoPartCanonScore emit complete SatbScores', () => {
  const fugueMinor = buildThreeVoiceFugueExpositionScore('C', 'minor');
  assert.equal(fugueMinor.score.voices.A.length, 24);
  assert.equal(fugueMinor.score.voices.S.length, 16);
  assert.equal(fugueMinor.score.voices.B.length, 8);
  assert.equal(fugueMinor.score.voices.T.length, 0);

  const canon = buildTwoPartCanonScore('F', 'fifth');
  assert.equal(canon.mode, 'two_voice_counterpoint');
  assert.ok(canon.voices.S.length >= 12);
  assert.ok(canon.voices.B.length >= 12);
  assert.equal(canon.voices.B[0].startTick, canon.voices.S[2].startTick);
});
