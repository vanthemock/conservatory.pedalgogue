import test from 'node:test';
import assert from 'node:assert/strict';

import {
  C6_EXCLUSIVITY,
  DEFAULT_C6_COPEDENT,
  DEFAULT_E9_COPEDENT,
  DEFAULT_LAP_COPEDENT,
  DEFAULT_U12_COPEDENT,
  E9_EXCLUSIVITY,
  LAP_EXCLUSIVITY,
  U12_EXCLUSIVITY
} from '../../constants/copedents';
import { PedalSteelGuitar } from '../../utils/musicTheory';
import { parseSpelledPitch } from '../spelledPitch';
import { projectSatbSliceAcrossNecks, projectSatbSliceToSteel } from '../satbSteelProjector';
import {
  buildConservatoryDailySession,
  createDefaultMasteryState,
  DailySessionBlock,
  getMasteryNodeKey,
  getNextKeyForCycle,
  recordConceptKeyAttempt,
  selectWeakestKeyForConcept
} from '../../classroom/masteryLedger';

test('satbSteelProjector: projects SATB chord across E9, C6, U12, Lap Steel, and custom copedent', () => {
  const e9Psg = new PedalSteelGuitar(DEFAULT_E9_COPEDENT, E9_EXCLUSIVITY);
  const c6Psg = new PedalSteelGuitar(DEFAULT_C6_COPEDENT, C6_EXCLUSIVITY);
  const u12Psg = new PedalSteelGuitar(DEFAULT_U12_COPEDENT, U12_EXCLUSIVITY);
  const lapPsg = new PedalSteelGuitar(DEFAULT_LAP_COPEDENT, LAP_EXCLUSIVITY);

  const cMajSatb = {
    S: parseSpelledPitch('E5'),
    A: parseSpelledPitch('G4'),
    T: parseSpelledPitch('C4'),
    B: parseSpelledPitch('C3')
  };

  const cross = projectSatbSliceAcrossNecks(cMajSatb, {
    e9: { psg: e9Psg, label: 'E9 Default' },
    c6: { psg: c6Psg, label: 'C6 Default' },
    u12: { psg: u12Psg, label: 'U12 Default' },
    lap: { psg: lapPsg, label: 'Lap C6' }
  });

  assert.ok(cross.e9 && cross.e9.assignments.length === 4);
  assert.ok(cross.c6 && cross.c6.assignments.length === 4);
  assert.ok(cross.u12 && cross.u12.assignments.length === 4);
  assert.ok(cross.lap && cross.lap.assignments.length === 4);

  // Rootless upper structure drops Bass to 3 upper voices
  const rootlessE9 = projectSatbSliceToSteel(cMajSatb, e9Psg, {
    neckId: 'e9',
    mode: 'rootless_upper'
  });
  assert.ok(rootlessE9.length > 0);
  assert.equal(rootlessE9[0].assignments.length, 3);
  assert.equal(rootlessE9[0].assignments.some(a => a.voice === 'B'), false);

  // Slant compare produces at least one slanted option on Lap Steel
  const lapSlants = projectSatbSliceToSteel(
    { S: parseSpelledPitch('A4'), A: parseSpelledPitch('F#4'), T: parseSpelledPitch('D4'), B: null },
    lapPsg,
    { neckId: 'lap', mode: 'slant_compare', allowSlants: true }
  );
  assert.ok(lapSlants.length > 0);

  // Custom copedent (6-string custom pull)
  const customPsg = new PedalSteelGuitar(
    {
      openStrings: ['E4', 'C4', 'A3', 'G3', 'E3', 'C3'],
      mechanisms: { P1: [0, 1, 2, 0, 0, 0] },
      splits: []
    },
    {}
  );
  const customRes = projectSatbSliceToSteel(
    { S: parseSpelledPitch('F4'), A: parseSpelledPitch('C#4'), T: parseSpelledPitch('B3'), B: null },
    customPsg,
    { neckId: 'lap', copedentLabel: 'Custom 6-String' }
  );
  assert.ok(customRes.length > 0);
  assert.equal(customRes[0].copedentLabel, 'Custom 6-String');
});

test('masteryLedger: Coker Turnover phase-out, 4 Root-Motion 12-key cycles & 30/45/60m Daily Session', () => {
  let state = createDefaultMasteryState();

  // Verify 4 root-motion cycles rotate cleanly
  assert.equal(getNextKeyForCycle('cycle_of_5ths', 1), 'F');
  assert.equal(getNextKeyForCycle('chromatic', 1), 'Db');
  assert.equal(getNextKeyForCycle('whole_step', 1), 'D');
  assert.equal(getNextKeyForCycle('minor_3rds', 1), 'Eb');

  // 3 clean high-accuracy attempts in C trigger Coker Turnover phase-out
  for (let i = 0; i < 3; i++) {
    state = recordConceptKeyAttempt(state, {
      conceptId: 'tier_1_core',
      tier: 1,
      keyCenter: 'C',
      isCorrect: true,
      latencyMs: 2200,
      nowMs: 1_700_000_000_000 + i * 10000
    });
  }
  const cNode = state.nodes[getMasteryNodeKey('tier_1_core', 'C')];
  assert.equal(cNode.status, 'phased_out_mastered');
  assert.equal(cNode.stabilityHours, 24 * 90);

  // Weakest key selection skips mastered C and picks next unpracticed key ('F' in Cycle of 5ths)
  const nextWeakest = selectWeakestKeyForConcept(state, 'tier_1_core');
  assert.equal(nextWeakest, 'F');

  // Daily session duration presets & Ericsson 45-min fatigue guardrail
  state = { ...state, dailyDurationMinutes: 60 };
  const s60 = buildConservatoryDailySession(state);
  assert.equal(s60.blocks.reduce((sum: number, b: DailySessionBlock) => sum + b.minutes, 0), 60);
  assert.ok(s60.fatigueGuardrailNote.includes('Ericsson'));

  state = { ...state, dailyDurationMinutes: 30 };
  const s30 = buildConservatoryDailySession(state);
  assert.equal(s30.blocks.reduce((sum: number, b: DailySessionBlock) => sum + b.minutes, 0), 30);
});
