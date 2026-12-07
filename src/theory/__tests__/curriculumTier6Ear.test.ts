import test from 'node:test';
import assert from 'node:assert/strict';

import {
  generateBookClosedDictationPrompt,
  generateDualVoiceHearingPrompt,
  generateEphemeralSightReadingPassage,
  generateTensionAccumulatorPrompt,
  MODAL_VAMP_PRESETS,
  TENSION_ORDER
} from '../curriculumEngineTier6Ear';
import {
  createDefaultMasteryState,
  generateConservatoryDiaryMarkdown,
  recordConceptKeyAttempt
} from '../../classroom/masteryLedger';

test('Tier 6: Tension-Tone Accumulator strictly follows 1->5->3->7->11->9->13 across all modal vamps', () => {
  assert.deepEqual(TENSION_ORDER, ['1', '5', '3', '7', '11', '9', '13']);

  for (const preset of MODAL_VAMP_PRESETS) {
    const p3 = generateTensionAccumulatorPrompt('F', preset.id, 3, 2);
    assert.deepEqual(p3.unlockedDegrees, ['1', '5', '3']);
    assert.ok(p3.unlockedDegrees.includes(p3.targetDegree));

    const p7 = generateTensionAccumulatorPrompt('G', preset.id, 7, 6);
    assert.equal(p7.unlockedDegrees.length, 7);
    assert.equal(p7.targetDegree, '13');
  }
});

test('Tier 6: Book-Closed Harmonic Dictation & Dual-Voice Ear prompts are transposed & complete', () => {
  for (let seed = 0; seed < 6; seed++) {
    const d = generateBookClosedDictationPrompt('Eb', seed);
    assert.ok(d.options.includes(d.expectedOption));
    assert.equal(d.chordMidis.length, 4);
  }

  for (let seed = 0; seed < 3; seed++) {
    const dv = generateDualVoiceHearingPrompt('A', seed);
    assert.equal(dv.sopranoMidis.length, dv.bassMidis.length);
    assert.ok(dv.options.includes(dv.motionType));
  }
});

test('Tier 6: Ephemeral 2-Take Sight-Reading generates unique passages & Markdown Diary exports cleanly', () => {
  const e1 = generateEphemeralSightReadingPassage('D', 0);
  const e2 = generateEphemeralSightReadingPassage('D', 1);
  assert.notEqual(e1.id, e2.id);
  assert.equal(e1.maxTakes, 2);
  assert.equal(e1.score.voices.S.length, 8);
  assert.equal(e1.score.voices.B.length, 4);

  let state = createDefaultMasteryState();
  state = recordConceptKeyAttempt(state, {
    conceptId: 'tier_6_tension_dorian',
    tier: 6,
    keyCenter: 'F',
    isCorrect: true
  });
  const md = generateConservatoryDiaryMarkdown(state);
  assert.ok(md.includes('Pedalgogue Conservatory — Daily Study Diary'));
  assert.ok(md.includes('tier_6_tension_dorian'));
});
