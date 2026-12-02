import test from 'node:test';
import assert from 'node:assert/strict';
import { PedalSteelGuitar } from './musicTheory';
import {
  DEFAULT_C6_COPEDENT,
  DEFAULT_E9_COPEDENT,
  DEFAULT_E9_4PEDAL_COPEDENT,
  C6_EXCLUSIVITY,
  E9_EXCLUSIVITY,
  COPEDENT_PRESETS
} from '../constants/copedents';
import {
  buildCopedentMechanicalRack,
  resolveRackMechanismToggleKey
} from './copedentRackEngine';

test('buildCopedentMechanicalRack returns only called-for pedals and levers on Default C6', () => {
  const psg = new PedalSteelGuitar(DEFAULT_C6_COPEDENT, C6_EXCLUSIVITY);
  const rack = buildCopedentMechanicalRack(psg);

  assert.deepEqual(
    rack.pedals.map(p => p.baseId),
    ['P5', 'P6', 'P7', 'P8']
  );
  // Default C6 has no left knee levers, only RKL and RKR
  assert.equal(rack.leftKneeLevers.length, 0);
  assert.deepEqual(
    rack.rightKneeLevers.map(l => l.baseId),
    ['RKL', 'RKR']
  );
  assert.equal(rack.kneeZones.rkl[0]?.swingDirection, 'left');
  assert.equal(rack.kneeZones.rkr[0]?.swingDirection, 'right');
});

test('buildCopedentMechanicalRack unifies RKR_Half and RKR_Full into a single animated Half-Stop RKR lever on E9', () => {
  const psg = new PedalSteelGuitar(DEFAULT_E9_COPEDENT, E9_EXCLUSIVITY);
  const rack0 = buildCopedentMechanicalRack(psg);

  assert.deepEqual(
    rack0.pedals.map(p => p.baseId),
    ['A', 'B', 'C']
  );
  const rack4p = buildCopedentMechanicalRack(
    new PedalSteelGuitar(DEFAULT_E9_4PEDAL_COPEDENT, E9_EXCLUSIVITY)
  );
  assert.deepEqual(
    rack4p.pedals.map(p => p.baseId),
    ['A', 'B', 'C', 'D']
  );
  assert.deepEqual(
    rack0.leftKneeLevers.map(l => l.baseId),
    ['LKL', 'LKV', 'LKR']
  );
  // RKR_Half and RKR_Full must be unified into 1 physical RKR lever
  assert.deepEqual(
    rack0.rightKneeLevers.map(l => l.baseId),
    ['RKL', 'RKR']
  );

  const rkr0 = rack0.kneeZones.rkr[0]!;
  assert.equal(rkr0.hasHalfStop, true);
  assert.equal(rkr0.actuationState, 'off');
  assert.equal(rkr0.actuationProgress, 0);
  assert.equal(rkr0.currentAngleDeg, 0);

  // Cycle click 1: Off -> Half-Stop (0.5 travel, stopping halfway at 21 deg)
  const key1 = resolveRackMechanismToggleKey(rkr0, 'cycle');
  assert.equal(key1, 'RKR_Half');
  psg.pedalToggle(key1);

  const rackHalf = buildCopedentMechanicalRack(psg);
  const rkrHalf = rackHalf.kneeZones.rkr[0]!;
  assert.equal(rkrHalf.actuationState, 'half');
  assert.equal(rkrHalf.actuationProgress, 0.5);
  assert.equal(rkrHalf.currentAngleDeg, 21);
  assert.equal(rackHalf.engagedSummaryLabel, 'RKR ½');

  // Cycle click 2: Half-Stop -> Full-Stop (1.0 travel, full 42 deg)
  const key2 = resolveRackMechanismToggleKey(rkrHalf, 'cycle');
  assert.equal(key2, 'RKR_Full');
  psg.pedalToggle(key2);

  const rackFull = buildCopedentMechanicalRack(psg);
  const rkrFull = rackFull.kneeZones.rkr[0]!;
  assert.equal(rkrFull.actuationState, 'full');
  assert.equal(rkrFull.actuationProgress, 1);
  assert.equal(rkrFull.currentAngleDeg, 42);
  assert.equal(psg.actuated['RKR_Half'], false);
  assert.equal(psg.actuated['RKR_Full'], true);
  assert.equal(rackFull.engagedSummaryLabel, 'RKR');

  // Cycle click 3: Full-Stop -> Off (0 travel, 0 deg)
  const key3 = resolveRackMechanismToggleKey(rkrFull, 'cycle');
  assert.equal(key3, 'RKR_Full');
  psg.pedalToggle(key3);

  const rackReset = buildCopedentMechanicalRack(psg);
  assert.equal(rackReset.kneeZones.rkr[0]?.actuationState, 'off');
  assert.equal(rackReset.kneeZones.rkr[0]?.actuationProgress, 0);
});

test('buildCopedentMechanicalRack places extra knee levers left of LKL/RKL and right of LKR/RKR and supports up to 10 pedals', () => {
  // John Hughey E9th has LKL2 alongside LKL, LKV, LKR
  const hugheyPsg = new PedalSteelGuitar(COPEDENT_PRESETS.e9_hughey.data, E9_EXCLUSIVITY);
  const hugheyRack = buildCopedentMechanicalRack(hugheyPsg);
  assert.deepEqual(
    hugheyRack.kneeZones.leftOfLkl.map(l => l.baseId),
    ['LKL2']
  );
  assert.deepEqual(
    hugheyRack.leftKneeLevers.map(l => l.baseId),
    ['LKL2', 'LKL', 'LKV', 'LKR']
  );

  // Sierra U12 has 8 pedals (P1..P8) and 'lock' lever to the right of LKR
  const sierraPsg = new PedalSteelGuitar(COPEDENT_PRESETS.u12_sierra.data);
  const sierraRack = buildCopedentMechanicalRack(sierraPsg);
  assert.equal(sierraRack.pedals.length, 8);
  assert.deepEqual(
    sierraRack.kneeZones.rightOfLkr.map(l => l.baseId),
    ['lock']
  );
  assert.deepEqual(
    sierraRack.leftKneeLevers.map(l => l.baseId),
    ['LKL', 'LKV', 'LKR', 'lock']
  );

  // Custom 10-pedal copedent with extra right/left knee levers and pedal half-stop
  const custom10PedalPsg = new PedalSteelGuitar({
    openStrings: DEFAULT_E9_COPEDENT.openStrings,
    mechanisms: {
      P1: [0, 0, 0, 0, 2, 0, 0, 0, 0, 2],
      P2: [0, 0, 1, 0, 0, 1, 0, 0, 0, 0],
      P3: [0, 0, 0, 2, 2, 0, 0, 0, 0, 0],
      P4: [0, 0, 0, 0, -2, -2, 0, 0, 0, -2],
      P5: [0, 0, 0, 0, -1, 0, 0, 0, 1, 2],
      P6: [0, 1, 0, 0, 0, -1, 0, 0, 0, 0],
      P7: [0, 0, 2, 2, 0, 0, 0, 0, 0, 0],
      P8: [0, 0, 0, 0, 0, 0, 1, 0, -1, -3],
      P9: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0],
      P10: [2, 0, 0, 0, 0, 0, 0, 0, 1, 0],
      LKL2: [0, -2, 0, 0, 0, 0, 0, 0, 0, 0],
      LKL: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0],
      LKV: [0, 0, 0, 0, -1, 0, 0, 0, 0, -1],
      LKR: [0, 0, 0, -1, 0, 0, 0, -1, 0, 0],
      LKR2: [1, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      RKL2: [0, 0, -1, 0, 0, 0, 0, 0, 0, 0],
      RKL: [1, 0, 0, 0, 0, -2, 0, 0, 0, 0],
      RKV: [0, 0, 0, 0, 0, -1, 0, 0, 0, 0],
      RKR: [0, -2, 0, 0, 0, 0, 0, 0, -1, 0],
      RKR2: [0, 0, 0, 0, 0, 0, 0, -2, 0, 0]
    },
    splits: [
      { string: 5, mechanism: 'P1', type: 'halfStop', semitones: 1 },
      { string: 2, mechanism: 'RKR', type: 'halfStop', semitones: -1 }
    ]
  });

  const rack10 = buildCopedentMechanicalRack(custom10PedalPsg);
  assert.equal(rack10.pedals.length, 10);
  assert.equal(rack10.pedals[0]?.baseId, 'P1');
  assert.equal(rack10.pedals[0]?.hasHalfStop, true);
  assert.equal(rack10.pedals[9]?.baseId, 'P10');
  assert.deepEqual(
    rack10.leftKneeLevers.map(l => l.baseId),
    ['LKL2', 'LKL', 'LKV', 'LKR', 'LKR2']
  );
  assert.deepEqual(
    rack10.rightKneeLevers.map(l => l.baseId),
    ['RKL2', 'RKL', 'RKV', 'RKR', 'RKR2']
  );
});

test('buildCopedentMechanicalRack filters out all-zero dummy mechanisms and handles open tuning baselines', () => {
  // u12_mcham has RKL: [0, 0, ..., 0] which should not be rendered
  const mchamPsg = new PedalSteelGuitar(COPEDENT_PRESETS.u12_mcham.data);
  const mchamRack = buildCopedentMechanicalRack(mchamPsg);
  assert.ok(!mchamRack.levers.some(l => l.baseId === 'RKL'));

  // e9_fried is an Open E9th baseline with 0 pedals and 0 levers
  const friedPsg = new PedalSteelGuitar(COPEDENT_PRESETS.e9_fried.data);
  const friedRack = buildCopedentMechanicalRack(friedPsg);
  assert.equal(friedRack.pedals.length, 0);
  assert.equal(friedRack.levers.length, 0);
});
