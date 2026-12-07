import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildHarmonicReductionStudy,
  evaluateHarmonicReduction,
  FORM_ANALYSIS_STUDIES,
  generateScaffoldedSatbExercise
} from '../curriculumEnginesTiers4to5';
import { evaluateSatbScore } from '../voiceLeadingDiagnostics';

test('Tier 4: Stages A, B, and C scaffolded SATB exercises pass strict_chorale with 0 errors on modelSolution', () => {
  for (const key of ['C', 'G', 'Bb', 'F#']) {
    for (const stage of [
      'stage_a_inner_voice',
      'stage_b_figured_bass',
      'stage_c_melody_harmonization'
    ] as const) {
      const score = generateScaffoldedSatbExercise(key, stage);
      assert.ok(score.modelSolution, `Missing modelSolution for ${stage} in ${key}`);
      const report = evaluateSatbScore({ ...score, voices: score.modelSolution }, 'strict_chorale');
      assert.equal(
        report.errorCount,
        0,
        `${stage} in ${key} produced errors: ${report.diagnostics.map(d => d.code).join(', ')}`
      );
    }
  }

  const stageD = generateScaffoldedSatbExercise('Eb', 'stage_d_chromatic_jazz');
  assert.ok(stageD.modelSolution);
  const reportD = evaluateSatbScore({ ...stageD, voices: stageD.modelSolution }, 'modern_jazz');
  assert.equal(reportD.errorCount, 0);
});

test('Tier 5A: Harmonic Reduction transposes across keys and evaluates structural vs embellishing', () => {
  const study = buildHarmonicReductionStudy('country_passing_dim', 'G');
  assert.ok(study.slots.some(s => s.modernSymbol === 'G'));
  assert.ok(study.slots.some(s => s.modernSymbol.includes('C#°7')));

  const exactRoles: Record<string, 'structural' | 'embellishing'> = {};
  for (const s of study.slots) exactRoles[s.id] = s.trueRole;

  const evalRes = evaluateHarmonicReduction(study, exactRoles);
  assert.equal(evalRes.accuracyPct, 100);
  assert.deepEqual(evalRes.reducedNnsSkeleton, ['1', '4', '57', '1']);
});

test('Tier 5B: Form Analysis studies cover Period, Sentence, AABA Rhythm Changes, Blues & Modal Vamp', () => {
  const types = FORM_ANALYSIS_STUDIES.map(s => s.formType);
  assert.ok(types.includes('Parallel Period'));
  assert.ok(types.includes('Sentence'));
  assert.ok(types.includes('32-Bar AABA (Rhythm Changes)'));
  assert.ok(types.includes('12-Bar Blues'));
  assert.ok(types.includes('Modal Vamp (AABA)'));

  for (const study of FORM_ANALYSIS_STUDIES) {
    assert.ok(study.quizOptions.includes(study.expectedQuizAnswer));
    assert.ok(study.sections.every(sec => sec.chordMidis.length > 0));
  }
});
