import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_E9_COPEDENT, E9_EXCLUSIVITY } from '../../constants/copedents';
import { PedalSteelGuitar } from '../musicTheory';
import { buildCopedentTuningTargets, matchPitchToTuningTarget } from '../sweetenedTunerEngine';

test('buildCopedentTuningTargets generates Sweetened JI offsets and copedent pull stops for E9', () => {
  const e9 = new PedalSteelGuitar(DEFAULT_E9_COPEDENT, E9_EXCLUSIVITY);
  const jiTargets = buildCopedentTuningTargets(e9, 'E', 440, 'sweetened_ji');
  const openTargets = jiTargets.filter(t => t.kind === 'open');
  const pullTargets = jiTargets.filter(t => t.kind === 'pull');

  assert.equal(openTargets.length, e9.notes.length);
  assert.ok(pullTargets.length > 0, 'Should include pedal and knee-lever pull targets');

  // E9 String 3 open is G#4 (M3 of E) -> Sweetened JI offset -13.7 cents
  const s3Open = openTargets.find(t => t.stringNumber === 3);
  assert.ok(s3Open);
  assert.equal(s3Open!.sweetenedCentsOffset, -13.7);
  assert.ok(s3Open!.targetHz < s3Open!.equalHz, 'Major 3rd target should be flatter than Equal 440');

  const eqTargets = buildCopedentTuningTargets(e9, 'E', 440, 'equal');
  const s3Eq = eqTargets.find(t => t.id === 'open_s3');
  assert.equal(s3Eq?.sweetenedCentsOffset, 0);
});

test('matchPitchToTuningTarget detects exact in-tune window and sharp/flat cents error', () => {
  const e9 = new PedalSteelGuitar(DEFAULT_E9_COPEDENT, E9_EXCLUSIVITY);
  const jiTargets = buildCopedentTuningTargets(e9, 'E', 440, 'sweetened_ji');
  const s3 = jiTargets.find(t => t.id === 'open_s3')!;

  const hitExact = matchPitchToTuningTarget(s3.targetHz, jiTargets, s3.id);
  assert.ok(hitExact);
  assert.equal(hitExact!.inTune, true);
  assert.ok(Math.abs(hitExact!.centsError) < 0.2);

  const hitSharp = matchPitchToTuningTarget(s3.targetHz * Math.pow(2, 12 / 1200), jiTargets, s3.id);
  assert.ok(hitSharp);
  assert.equal(hitSharp!.inTune, false);
  assert.ok(hitSharp!.centsError > 10);
});
