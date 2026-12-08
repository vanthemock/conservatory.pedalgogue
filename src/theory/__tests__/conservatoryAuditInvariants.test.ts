import test from 'node:test';
import assert from 'node:assert/strict';

import {
  addMeasureToSatbScore,
  createEmptySatbScore,
  deleteVoiceEvent,
  removeLastMeasureFromSatbScore,
  TICKS_PER_QUARTER,
  upsertVoiceEvent
} from '../satbScoreModel';
import { getKeySignature, parseSpelledPitch } from '../spelledPitch';
import { evaluateSatbScore } from '../voiceLeadingDiagnostics';
import { analyzeVerticalHarmony, parseFiguredBassString } from '../figuredBassEngine';
import {
  buildChromaticFunctionDemo,
  generateCantusFirmusScore
} from '../curriculumEnginesTiers1to3';
import {
  buildHarmonicReductionStudy,
  FORM_ANALYSIS_STUDIES,
  generateScaffoldedSatbExercise,
  SatbWorkshopStage
} from '../curriculumEnginesTiers4to5';
import { computeSatbEngravingLayout } from '../satbEngravingLayout';
import { generateEphemeralSightReadingPassage } from '../curriculumEngineTier6Ear';
import {
  ALL_12_CONSERVATORY_KEYS,
  createDefaultMasteryState,
  getCurrentFrontierTier,
  recordConceptKeyAttempt
} from '../../classroom/masteryLedger';
import { CONSERVATORY_LESSONS } from '../../classroom/curriculumCatalog';

const ev = (id: string, beat: number, dur: number, pitchStr: string | null, locked = false) => ({
  id,
  startTick: beat * TICKS_PER_QUARTER,
  durationTicks: dur * TICKS_PER_QUARTER,
  pitch: pitchStr ? parseSpelledPitch(pitchStr) : null,
  locked
});

test('Audit Invariant 1: All Stage A-D modelSolutions & chromatic demos pass cleanly across ALL 12 keys', () => {
  const stages: SatbWorkshopStage[] = [
    'stage_a_inner_voice',
    'stage_b_figured_bass',
    'stage_c_melody_harmonization',
    'stage_d_chromatic_jazz'
  ];

  for (const key of ALL_12_CONSERVATORY_KEYS) {
    for (const stage of stages) {
      const score = generateScaffoldedSatbExercise(key, stage);
      assert.ok(score.modelSolution, `Missing modelSolution for ${stage} in ${key}`);
      const report = evaluateSatbScore({ ...score, voices: score.modelSolution });
      assert.equal(
        report.errorCount,
        0,
        `${stage} in ${key} had errors: ${report.diagnostics.map(d => d.code).join(', ')}`
      );
      assert.equal(
        report.diagnostics.some(d => d.code === 'VOICE_CROSSING' || d.code === 'RANGE_VIOLATION'),
        false,
        `${stage} in ${key} crossed or exceeded vocal range`
      );
    }

    const secDom = buildChromaticFunctionDemo(key, 'secondary_dominant');
    const secRep = evaluateSatbScore(secDom);
    assert.equal(
      secRep.errorCount,
      0,
      `secondary_dominant in ${key} failed: ${secRep.diagnostics.map(d => d.code).join(', ')}`
    );
  }
});

test('Audit Invariant 2: Minor-key Roman numerals do not mislabel III/VI/VII/Picardy I as secondary dominants & figured bass parser handles 6/-5', () => {
  const cMin = getKeySignature('C', 'minor');

  // Eb Major = III in C minor (NOT V/VI)
  const iiiMaj = analyzeVerticalHarmony(
    {
      B: parseSpelledPitch('Eb3'),
      T: parseSpelledPitch('G3'),
      A: parseSpelledPitch('Bb4'),
      S: parseSpelledPitch('Eb5')
    },
    cMin
  );
  assert.equal(iiiMaj.romanNumeral, 'III');

  // Bb Major = VII in C minor (NOT V/III)
  const viiMaj = analyzeVerticalHarmony(
    {
      B: parseSpelledPitch('Bb2'),
      T: parseSpelledPitch('F3'),
      A: parseSpelledPitch('Bb4'),
      S: parseSpelledPitch('D5')
    },
    cMin
  );
  assert.equal(viiMaj.romanNumeral, 'VII');

  // Picardy I (C Major) in C minor (NOT V/iv)
  const picardy = analyzeVerticalHarmony(
    {
      B: parseSpelledPitch('C3'),
      T: parseSpelledPitch('G3'),
      A: parseSpelledPitch('E4'),
      S: parseSpelledPitch('C5')
    },
    cMin
  );
  assert.equal(picardy.romanNumeral, 'I');

  // 2-Voice dyad (E3 + C5 in C Major) resolves cleanly without '?'
  const dyad = analyzeVerticalHarmony(
    { B: parseSpelledPitch('E3'), S: parseSpelledPitch('C5') },
    getKeySignature('C', 'major')
  );
  assert.notEqual(dyad.romanNumeral, '?');

  // Figured bass parser handles 6/-5
  const fb6b5 = parseFiguredBassString('6/-5');
  assert.equal(fb6b5.length, 2);
  assert.equal(fb6b5[0].number, 6);
  assert.equal(fb6b5[1].number, 5);
  assert.equal(fb6b5[1].accidental, 'b');
});

test('Audit Invariant 3: Figured bass diagnostics catch mismatches & incomplete Stage B drafts', () => {
  const stageB = generateScaffoldedSatbExercise('C', 'stage_b_figured_bass');
  const draftReport = evaluateSatbScore(stageB);
  // Draft is missing S/A/T on beats 1..3 so it must NOT report 100% clean
  assert.ok(
    draftReport.diagnostics.some(d => d.code === 'INCOMPLETE_VOICING'),
    'Incomplete Stage B draft must report INCOMPLETE_VOICING'
  );
  assert.ok(draftReport.scorePct < 100);

  // Wrong chord realization against 6/5 figure (e.g. F-A-C instead of ii6/5 F-A-C-D)
  let wrongFb = { ...stageB };
  wrongFb = upsertVoiceEvent(wrongFb, 'S', ev('s1', 1, 1, 'C5')); // Missing D!
  wrongFb = upsertVoiceEvent(wrongFb, 'A', ev('a1', 1, 1, 'A4'));
  wrongFb = upsertVoiceEvent(wrongFb, 'T', ev('t1', 1, 1, 'F4'));
  const wrongRep = evaluateSatbScore(wrongFb);
  assert.ok(
    wrongRep.diagnostics.some(d => d.code === 'FIGURED_BASS_MISMATCH'),
    'Missing required 6th above bass (D) in ii6/5 must trigger FIGURED_BASS_MISMATCH'
  );
});

test('Audit Invariant 4: Species 1-4 & Free generators pass cleanly and contrary 5ths/8ves are distinguished from parallels', () => {
  for (const species of ['species_1', 'species_2', 'species_3', 'species_4', 'species_free'] as const) {
    const maj = generateCantusFirmusScore('G', 'major', species, 0);
    const rMaj = evaluateSatbScore({ ...maj, voices: maj.modelSolution! }, species);
    assert.equal(
      rMaj.errorCount,
      0,
      `${species} G major had errors: ${rMaj.diagnostics.map(d => d.code).join(', ')}`
    );

    const min = generateCantusFirmusScore('D', 'minor', species, 0);
    const rMin = evaluateSatbScore({ ...min, voices: min.modelSolution! }, species);
    assert.equal(
      rMin.errorCount,
      0,
      `${species} D minor had errors: ${rMin.diagnostics.map(d => d.code).join(', ')}`
    );
  }

  // Contrary octaves (B: C3->D3 +2, S: C5->D4 -10) should report CONTRARY_OCTAVE, not PARALLEL_OCTAVE
  const contrary = createEmptySatbScore({
    keySignature: getKeySignature('C', 'major'),
    ruleProfile: 'strict_chorale',
    voices: {
      S: [ev('s0', 0, 1, 'C5'), ev('s1', 1, 1, 'D4')],
      A: [ev('a0', 0, 1, 'G4'), ev('a1', 1, 1, 'A3')],
      T: [ev('t0', 0, 1, 'E4'), ev('t1', 1, 1, 'F3')],
      B: [ev('b0', 0, 1, 'C3'), ev('b1', 1, 1, 'D3')]
    }
  });
  const rCon = evaluateSatbScore(contrary);
  assert.ok(rCon.diagnostics.some(d => d.code === 'CONTRARY_OCTAVE'));
  assert.equal(rCon.diagnostics.some(d => d.code === 'PARALLEL_OCTAVE'), false);
});

test('Audit Invariant 5: Mastery Tier 6 unlocks within catalog size, streak resets after missed days, locked notes & blank grid work', () => {
  // Tier 6 unlock reachable with actual lesson count
  let state = createDefaultMasteryState();
  state.completedLessonIds = CONSERVATORY_LESSONS.slice(0, 12).map(l => l.id);
  assert.equal(getCurrentFrontierTier(state), 6);

  // Streak resets if gap > 1 day
  const day1 = Date.parse('2026-12-01T12:00:00Z');
  const day2 = Date.parse('2026-12-02T12:00:00Z');
  const day5 = Date.parse('2026-12-05T12:00:00Z');
  state = recordConceptKeyAttempt(state, {
    conceptId: 'tier_1_enharmonics',
    tier: 1,
    keyCenter: 'C',
    isCorrect: true,
    nowMs: day1
  });
  assert.equal(state.streakDays, 1);
  state = recordConceptKeyAttempt(state, {
    conceptId: 'tier_1_enharmonics',
    tier: 1,
    keyCenter: 'C',
    isCorrect: true,
    nowMs: day2
  });
  assert.equal(state.streakDays, 2);
  state = recordConceptKeyAttempt(state, {
    conceptId: 'tier_1_enharmonics',
    tier: 1,
    keyCenter: 'C',
    isCorrect: true,
    nowMs: day5
  });
  assert.equal(state.streakDays, 1);

  // Locked scaffold protection & blank score beat grid
  let blank = createEmptySatbScore({ measureCount: 2 });
  const blankLayout = computeSatbEngravingLayout(blank);
  assert.equal(blankLayout.columns.length, 8); // 2 measures * 4 quarter beats

  blank = addMeasureToSatbScore(blank);
  assert.equal(computeSatbEngravingLayout(blank).columns.length, 12);
  blank = removeLastMeasureFromSatbScore(blank);
  assert.equal(computeSatbEngravingLayout(blank).columns.length, 8);

  const lockedScore = createEmptySatbScore({
    voices: {
      S: [ev('s_lock', 0, 1, 'E5', true)],
      A: [],
      T: [],
      B: []
    }
  });
  const afterAttemptOverwrite = upsertVoiceEvent(lockedScore, 'S', ev('s_lock', 0, 1, 'F5'));
  assert.equal(afterAttemptOverwrite.voices.S[0].pitch?.letter, 'E');
  const afterAttemptDelete = deleteVoiceEvent(lockedScore, 'S', 's_lock');
  assert.equal(afterAttemptDelete.voices.S.length, 1);

  // Reduction spoilers removed & Sight-Reading supports 3/4 minor
  const red = buildHarmonicReductionStudy('classical_prolongation', 'C');
  assert.equal(red.slots.some(s => s.romanNumeral.includes('Pass') || s.romanNumeral.includes('Cad')), false);
  assert.equal(FORM_ANALYSIS_STUDIES[0].sections[0].chordMidis.length, 5);

  const esr34 = generateEphemeralSightReadingPassage('G', 0, { meter: '3/4', mode: 'minor' });
  assert.equal(esr34.score.timeSignature.numerator, 3);
  assert.equal(esr34.score.keySignature.mode, 'minor');
});
