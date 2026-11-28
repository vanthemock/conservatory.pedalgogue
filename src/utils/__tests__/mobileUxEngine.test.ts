import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SWEET_SPOT_FRETS,
  getAdjacentSweetSpotFret,
  computeTapTempoBpm,
  resolveMomentaryTreadleTransition,
  resolveMobileDockContextAction,
  advanceMobileChartCursor
} from '../mobileUxEngine.ts';

test('getAdjacentSweetSpotFret steps cleanly up and down landmark frets', () => {
  assert.deepEqual([...SWEET_SPOT_FRETS], [0, 3, 5, 7, 8, 10, 12, 15]);
  assert.equal(getAdjacentSweetSpotFret(0, 1), 3);
  assert.equal(getAdjacentSweetSpotFret(4, 1), 5);
  assert.equal(getAdjacentSweetSpotFret(12, 1), 15);
  assert.equal(getAdjacentSweetSpotFret(15, 1), 15);
  assert.equal(getAdjacentSweetSpotFret(9, -1), 8);
  assert.equal(getAdjacentSweetSpotFret(0, -1), 0);
  assert.equal(getAdjacentSweetSpotFret(10, 1, 12), 12);
  assert.equal(getAdjacentSweetSpotFret(12, 1, 12), 12);
});

test('computeTapTempoBpm calculates clamped BPM and resets across pauses > 2500ms', () => {
  assert.equal(computeTapTempoBpm([]), null);
  assert.equal(computeTapTempoBpm([1000]), null);
  assert.equal(computeTapTempoBpm([1000, 4000]), null); // >2500ms gap ignored
  // 500ms intervals = 120 BPM
  assert.equal(computeTapTempoBpm([1000, 1500, 2000, 2500]), 120);
  // Ignores old pause before latest taps
  assert.equal(computeTapTempoBpm([100, 5000, 5500, 6000]), 120);
  // Clamps to [40, 240]
  assert.equal(computeTapTempoBpm([1000, 1100, 1200]), 240);
  assert.equal(computeTapTempoBpm([1000, 3000]), 40);
});

test('resolveMomentaryTreadleTransition supports both Latch and Momentary hold workflows', () => {
  assert.deepEqual(resolveMomentaryTreadleTransition({}, 'A', 'down', 'latch'), {
    shouldToggle: true,
    nextActive: true
  });
  assert.deepEqual(resolveMomentaryTreadleTransition({ A: true }, 'A', 'up', 'latch'), {
    shouldToggle: false,
    nextActive: true
  });
  assert.deepEqual(resolveMomentaryTreadleTransition({}, 'B', 'down', 'momentary'), {
    shouldToggle: true,
    nextActive: true
  });
  assert.deepEqual(resolveMomentaryTreadleTransition({ B: true }, 'B', 'down', 'momentary'), {
    shouldToggle: false,
    nextActive: true
  });
  assert.deepEqual(resolveMomentaryTreadleTransition({ B: true }, 'B', 'up', 'momentary'), {
    shouldToggle: true,
    nextActive: false
  });
});

test('resolveMobileDockContextAction adapts between Strum and Play/Stop across modes', () => {
  assert.deepEqual(resolveMobileDockContextAction('chord', false), { id: 'strum', label: 'Strum' });
  assert.deepEqual(resolveMobileDockContextAction('gripanalyzer', false), {
    id: 'strum',
    label: 'Strum'
  });
  assert.deepEqual(resolveMobileDockContextAction('nnschart', false), {
    id: 'play_toggle',
    label: 'Play'
  });
  assert.deepEqual(resolveMobileDockContextAction('tabwriter', true), {
    id: 'play_toggle',
    label: 'Stop'
  });
  assert.deepEqual(resolveMobileDockContextAction('progression', false), {
    id: 'play_toggle',
    label: 'Play'
  });
  assert.deepEqual(resolveMobileDockContextAction('righthand', true), {
    id: 'play_toggle',
    label: 'Stop'
  });
});

test('advanceMobileChartCursor navigates seamlessly across row boundaries and clamps ends', () => {
  const rows = [
    {
      id: 'r1',
      measures: [
        { id: 'm1', chords: [{ id: 'c1' }] },
        { id: 'm2', chords: [{ id: 'c2' }] }
      ]
    },
    {
      id: 'r2',
      measures: [{ id: 'm3', chords: [{ id: 'c3' }] }]
    }
  ];
  assert.deepEqual(advanceMobileChartCursor(rows, 'm1', 1), { measureId: 'm2', chordId: 'c2' });
  assert.deepEqual(advanceMobileChartCursor(rows, 'm2', 1), { measureId: 'm3', chordId: 'c3' });
  assert.deepEqual(advanceMobileChartCursor(rows, 'm3', 1), { measureId: 'm3', chordId: 'c3' });
  assert.deepEqual(advanceMobileChartCursor(rows, 'm3', -1), { measureId: 'm2', chordId: 'c2' });
  assert.deepEqual(advanceMobileChartCursor(rows, 'm1', -1), { measureId: 'm1', chordId: 'c1' });
});
