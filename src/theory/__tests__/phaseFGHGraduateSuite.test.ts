import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildGttmReductionTree,
  buildSchenkerStudy,
  validateStrongReductionHypothesis,
  validateUrsatzStructure
} from '../schenkerianAndGttmGraphEngine';
import {
  auditOrchestralStratification,
  cClefStaffStepToMidi,
  midiToCClefStaffStep,
  transposeSoundingToWritten,
  transposeWrittenToSounding
} from '../orchestrationAndScoreReadingEngine';
import {
  applyPlrTransform,
  buildComparativeLensReport,
  buildHexatonicCycle,
  classifyKrebsDissonance,
  computeLewinGisInterval,
  computeMicrotonalFrequencyHz,
  createCustomPedagogyAssignment,
  findShortestPlrPath,
  GLOBAL_AND_MICROTONAL_SYSTEMS
} from '../neoRiemannianAndMicrotonalEngine';
import {
  compileMmThesisMonographMarkdown,
  GRADUATE_COMP_EXAM_QUESTIONS,
  gradeGraduateComprehensiveExam
} from '../mmCapstoneThesisEngine';

test('Schenkerian Urlinie & GTTM Strong Reduction Hypothesis pass cleanly across studies', () => {
  for (const id of ['bach_prelude', 'mozart_sonata', 'jazz_turnaround'] as const) {
    const study = buildSchenkerStudy(id, 'Eb');
    const check = validateUrsatzStructure(study.nodes);
    assert.equal(check.valid, true, `${id} Ursatz should be valid: ${check.message}`);
    assert.equal(check.urlineDegrees[check.urlineDegrees.length - 1], 1);
  }

  const gttm = buildGttmReductionTree('G');
  const gttmCheck = validateStrongReductionHypothesis(gttm);
  assert.equal(gttmCheck.valid, true);
  assert.equal(gttmCheck.rootId, 'e1');
  assert.ok(gttmCheck.maxDepth >= 2);
});

test('Adler orchestral transpositions, low-interval audit & C-clef roundtrips are exact', () => {
  // Horn in F: written G4 (67) -> sounding C4 (60)
  const soundingHorn = transposeWrittenToSounding(67, 'horn_f');
  assert.equal(soundingHorn, 60);
  assert.equal(transposeSoundingToWritten(soundingHorn, 'horn_f'), 67);

  // Clarinet in Bb: written D4 (62) -> sounding C4 (60)
  assert.equal(transposeWrittenToSounding(62, 'clarinet_bb'), 60);

  // Muddy low-interval warning below E3
  const muddy = auditOrchestralStratification([
    { instrumentId: 'cello', soundingMidi: 48, role: 'background' },
    { instrumentId: 'bassoon', soundingMidi: 49, role: 'middleground' }
  ]);
  assert.equal(muddy.clean, false);

  // C1, C3, C4 Middle C4=60 positions
  assert.equal(cClefStaffStepToMidi('C1_soprano', 0), 60);
  assert.equal(cClefStaffStepToMidi('C3_alto', 4), 60);
  assert.equal(cClefStaffStepToMidi('C4_tenor', 6), 60);

  for (const clef of ['C1_soprano', 'C3_alto', 'C4_tenor'] as const) {
    for (let step = 0; step <= 8; step++) {
      const m = cClefStaffStepToMidi(clef, step);
      const back = midiToCClefStaffStep(clef, m);
      assert.equal(back.step, step);
    }
  }
});

test('Neo-Riemannian PLR group algebra involutions, shortest path & Hexatonic cycle hold', () => {
  const cMaj = { rootPc: 0, quality: 'major' as const };
  assert.deepEqual(applyPlrTransform(cMaj, 'P'), { rootPc: 0, quality: 'minor' });
  assert.deepEqual(applyPlrTransform(cMaj, 'L'), { rootPc: 4, quality: 'minor' });
  assert.deepEqual(applyPlrTransform(cMaj, 'R'), { rootPc: 9, quality: 'minor' });

  // Every PLR operator is an involution: op(op(x)) === x
  for (const op of ['P', 'L', 'R'] as const) {
    assert.deepEqual(applyPlrTransform(applyPlrTransform(cMaj, op), op), cMaj);
  }

  // C Maj -> Eb Maj via P (C min) then R (Eb Maj)
  const path = findShortestPlrPath(cMaj, { rootPc: 3, quality: 'major' });
  assert.deepEqual(path.ops, ['P', 'R']);

  // Hexatonic cycle produces 6 triads whose 6th step applies L back to start
  const hex = buildHexatonicCycle(0);
  assert.equal(hex.length, 6);
  assert.deepEqual(applyPlrTransform(hex[5], 'L'), cMaj);

  assert.equal(computeLewinGisInterval(9, 2, 12), 5);
});

test('Spectral frequency math, Global systems & Krebs Metric Dissonance validate cleanly', () => {
  assert.equal(computeMicrotonalFrequencyHz(69, 0, 440), 440);
  const flat7th = computeMicrotonalFrequencyHz(70, -31, 440);
  assert.ok(flat7th < 466.16);

  assert.equal(GLOBAL_AND_MICROTONAL_SYSTEMS.length, 5);

  const g = classifyKrebsDissonance(4, 3, 0);
  assert.equal(g.kind, 'grouping');
  assert.ok(g.label.includes('G4/3'));

  const comp = classifyKrebsDissonance(4, 3, 1);
  assert.equal(comp.kind, 'compound');
});

test('Comparative lenses, Custom Pedagogy JSON, Comprehensive Exam & M.M. Thesis compiler work cleanly', () => {
  const lenses = buildComparativeLensReport('D');
  assert.equal(lenses.lenses.length, 4);

  const custom = createCustomPedagogyAssignment({
    title: 'Pedal Steel PLR',
    keyCenter: 'E',
    targetTier: 4,
    focusRule: 'Keep bar fixed'
  });
  assert.equal(custom.targetTier, 4);
  assert.equal(custom.keyCenter, 'E');

  // Exam grading: 7/10 fails, 8/10 passes (>=80%)
  assert.equal(GRADUATE_COMP_EXAM_QUESTIONS.length, 10);
  const ans7: Record<string, number> = {};
  const ans8: Record<string, number> = {};
  GRADUATE_COMP_EXAM_QUESTIONS.forEach((q, idx) => {
    ans7[q.id] = idx < 7 ? q.correctIndex : (q.correctIndex + 1) % 4;
    ans8[q.id] = idx < 8 ? q.correctIndex : (q.correctIndex + 1) % 4;
  });
  assert.equal(gradeGraduateComprehensiveExam(ans7).passed, false);
  assert.equal(gradeGraduateComprehensiveExam(ans8).passed, true);

  const thesisMd = compileMmThesisMonographMarkdown({
    title: 'Test Monograph',
    author: 'Michael Holdsworth',
    abstract: 'Abstract text',
    analyticalFocus: 'Schenker & PLR',
    pedalSteelAppendix: 'E9 & U12',
    earnedCredits: 149,
    rankTitle: 'Grand Luthier Laureate',
    portfolioCount: 12
  });
  assert.ok(thesisMd.includes('149 / 149 Credits'));
  assert.ok(thesisMd.includes('Michael Holdsworth'));
});
