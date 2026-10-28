import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CIRCLE_OF_FIFTHS_ROOTS,
  getQualitiesForDifficulty,
  parseTrainerChordSymbol,
  resolveAcceptedGripIdentities,
  validateGripChordAnswer,
  generateGripChordIdCandidates,
  generateViableSameFretPivotCandidates
} from '../trainerGripEngine';
import { PedalSteelGuitar } from '../musicTheory';
import {
  DEFAULT_C6_COPEDENT,
  DEFAULT_E9_COPEDENT,
  C6_EXCLUSIVITY,
  E9_EXCLUSIVITY
} from '../../constants/copedents';

test('CIRCLE_OF_FIFTHS_ROOTS places C at 0 deg, clockwise 5ths, and counter-clockwise 4ths', () => {
  assert.equal(CIRCLE_OF_FIFTHS_ROOTS.length, 12);
  assert.equal(CIRCLE_OF_FIFTHS_ROOTS[0].root, 'C');
  assert.equal(CIRCLE_OF_FIFTHS_ROOTS[0].angleDeg, 0);
  assert.equal(CIRCLE_OF_FIFTHS_ROOTS[1].root, 'G');
  assert.equal(CIRCLE_OF_FIFTHS_ROOTS[1].angleDeg, 30);
  assert.equal(CIRCLE_OF_FIFTHS_ROOTS[11].root, 'F');
  assert.equal(CIRCLE_OF_FIFTHS_ROOTS[11].angleDeg, 330);
});

test('getQualitiesForDifficulty scales wheel wedges cleanly across Levels 1, 2, and 3', () => {
  const lv1 = getQualitiesForDifficulty(1, false);
  const lv1Ext = getQualitiesForDifficulty(1, true);
  const lv2 = getQualitiesForDifficulty(2);
  const lv3 = getQualitiesForDifficulty(3);

  assert.equal(lv1.length, 2);
  assert.equal(lv1Ext.length, 5);
  assert.equal(lv2.length, 10);
  assert.equal(lv3.length, 16);
});

test('parseTrainerChordSymbol parses standard, jazz, and shorthand chord symbols', () => {
  assert.deepEqual(
    {
      root: parseTrainerChordSymbol('Fmaj9')?.root,
      quality: parseTrainerChordSymbol('Fmaj9')?.quality
    },
    { root: 'F', quality: 'Maj9' }
  );
  assert.equal(parseTrainerChordSymbol('FM7')?.quality, 'Maj7');
  assert.equal(parseTrainerChordSymbol('FΔ7')?.quality, 'Maj7');
  assert.equal(parseTrainerChordSymbol('fm7')?.quality, 'm7');
  assert.equal(parseTrainerChordSymbol('F-7')?.quality, 'm7');
  assert.equal(parseTrainerChordSymbol('C#m7b5')?.root, 'Db');
  assert.equal(parseTrainerChordSymbol('C#m7b5')?.quality, 'm7b5');
  assert.equal(parseTrainerChordSymbol('Fø7')?.quality, 'm7b5');
  assert.equal(parseTrainerChordSymbol('B°7')?.quality, 'dim7');
  assert.equal(parseTrainerChordSymbol('G7#9')?.quality, '7alt');
  assert.equal(parseTrainerChordSymbol('C6/9')?.quality, '6/9');
});

test('resolveAcceptedGripIdentities & validateGripChordAnswer support C6 === Am7 dual identity and lock when Bass Root is present', () => {
  // Without external bass root: {C, E, G, A} accepts both C 6 and A m7
  const dualIds = resolveAcceptedGripIdentities({
    primaryRoot: 'C',
    primaryQuality: '6',
    soundingPitchClasses: [0, 4, 7, 9],
    bassRootNote: null
  });
  assert.equal(validateGripChordAnswer('C6', dualIds).isCorrect, true);
  assert.equal(validateGripChordAnswer('Am7', dualIds).isCorrect, true);
  assert.equal(validateGripChordAnswer('A-7', dualIds).isCorrect, true);

  // With external Bass Player Root = C: only C 6 is accepted, not Am7
  const lockedIds = resolveAcceptedGripIdentities({
    primaryRoot: 'C',
    primaryQuality: '6',
    soundingPitchClasses: [0, 4, 7, 9],
    bassRootNote: 'C'
  });
  assert.equal(validateGripChordAnswer('C6', lockedIds).isCorrect, true);
  assert.equal(validateGripChordAnswer('Am7', lockedIds).isCorrect, false);
});

test('generateGripChordIdCandidates generates viable 3- and 4-string grips across Levels 1, 2, 3 on C6 and E9', () => {
  const c6Psg = new PedalSteelGuitar(DEFAULT_C6_COPEDENT, C6_EXCLUSIVITY);
  const e9Psg = new PedalSteelGuitar(DEFAULT_E9_COPEDENT, E9_EXCLUSIVITY);

  const lv1E9 = generateGripChordIdCandidates({
    psg: e9Psg,
    currentNeck: 'e9',
    difficulty: 1,
    maxFret: 12
  });
  assert.ok(lv1E9.length > 10, 'Should generate open Maj/m triad grips on E9');
  assert.ok(
    lv1E9.every(c => c.mechList.length === 0 && (c.stringIndices.length === 3 || c.stringIndices.length === 4)),
    'Level 1 grips must be Open (0 pedals) and 3 or 4 strings'
  );

  const lv2C6 = generateGripChordIdCandidates({
    psg: c6Psg,
    currentNeck: 'c6',
    difficulty: 2,
    maxFret: 12
  });
  assert.ok(lv2C6.length > 20, 'Should generate Level 2 6th/7th/pedal grips on C6');

  const lv3E9 = generateGripChordIdCandidates({
    psg: e9Psg,
    currentNeck: 'e9',
    difficulty: 3,
    maxFret: 12
  });
  assert.ok(lv3E9.length > 25, 'Should generate Level 3 grips on E9');
  const impliedBassItems = lv3E9.filter(c => Boolean(c.bassRootNote));
  assert.ok(impliedBassItems.length > 5, 'Level 3 must include implied rootless voicings over Bass Player Root');
});

test('generateViableSameFretPivotCandidates generates authentic 3- and 4-note playable grip pivots at the same fret', () => {
  const e9Psg = new PedalSteelGuitar(DEFAULT_E9_COPEDENT, E9_EXCLUSIVITY);
  const pivots = generateViableSameFretPivotCandidates({
    psg: e9Psg,
    maxFret: 12
  });
  assert.ok(pivots.length > 5, 'Should generate viable 3- and 4-note grip pivots on E9');
  for (const p of pivots) {
    assert.ok(
      p.stringIndices.length === 3 || p.stringIndices.length === 4,
      'Each pivot must use a 3- or 4-string viable right-hand grab'
    );
    const activeStartVoices = p.startingGrip.strings.filter(Boolean).length;
    const activeTargetVoices = p.targetGrip.strings.filter(Boolean).length;
    assert.equal(activeStartVoices, p.stringIndices.length);
    assert.equal(activeTargetVoices, p.stringIndices.length);
    assert.notEqual(p.startingChordName, p.targetChordName);
  }
});

test('buildSessionQuestionQueue populates grip-chord-id and pedal-pivot questions with valid answers', async () => {
  const { buildSessionQuestionQueue } = await import('../../components/views/TrainerQuizView');
  const c6Psg = new PedalSteelGuitar(DEFAULT_C6_COPEDENT, C6_EXCLUSIVITY);
  const queue = buildSessionQuestionQueue(12, {
    allowedMods: ['grip-chord-id', 'pedal-pivot'],
    psg: c6Psg,
    currentNeck: 'c6',
    earTonicKey: 'C',
    maxFret: 12,
    gripDifficulty: 2
  });
  assert.equal(queue.length, 12);
  for (const q of queue) {
    assert.ok(typeof q.answer === 'string' && q.answer.length > 0, `Expected non-empty answer on ${q.moduleId}`);
    if (q.moduleId === 'grip-chord-id') {
      assert.ok(q.acceptedIdentities && q.acceptedIdentities.length >= 1);
      assert.equal(validateGripChordAnswer(q.answer, q.acceptedIdentities!).isCorrect, true);
    }
  }
});

