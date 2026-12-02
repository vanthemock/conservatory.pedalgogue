import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addChartToSetlist,
  applySetlistGigOverrides,
  createSetlist,
  moveSetlistItem,
  removeSetlistItem,
  resolveBandstandPedalAction,
  stepSetlistIndex
} from '../setlistBinderEngine';
import { NnsChartDocument } from '../../types/pedalSteel';

function makeTestChart(id: string, title: string, keyRoot: string, bpm: number): NnsChartDocument {
  return {
    id,
    title,
    subtitle: '',
    keyRoot,
    timeSig: '4/4',
    bpm,
    feelText: 'Medium',
    rows: []
  };
}

test('setlistBinderEngine manages ordering, gig key overrides, and stepping without mutating master chart', () => {
  let setlist = createSetlist('Friday Honky Tonk Set 1');
  const chartA = makeTestChart('chart_a', 'Together Again', 'G', 92);
  const chartB = makeTestChart('chart_b', 'Look at Us', 'C', 78);

  setlist = addChartToSetlist(setlist, chartA, 'Ab');
  setlist = addChartToSetlist(setlist, chartB);
  assert.equal(setlist.items.length, 2);
  assert.equal(setlist.items[0].gigKeyOverride, 'Ab');

  // Reorder moves chartB before chartA
  setlist = moveSetlistItem(setlist, setlist.items[1].id, -1);
  assert.equal(setlist.items[0].chartId, 'chart_b');
  assert.equal(setlist.items[1].chartId, 'chart_a');

  // Gig override applies non-destructively
  const viewDoc = applySetlistGigOverrides(chartA, setlist.items[1]);
  assert.equal(viewDoc.keyRoot, 'Ab');
  assert.equal(chartA.keyRoot, 'G');

  // Step clamping
  assert.equal(stepSetlistIndex(setlist, 0, -1), 0);
  assert.equal(stepSetlistIndex(setlist, 0, 1), 1);
  assert.equal(stepSetlistIndex(setlist, 1, 1), 1);

  setlist = removeSetlistItem(setlist, setlist.items[0].id);
  assert.equal(setlist.items.length, 1);
});

test('resolveBandstandPedalAction maps foot-pedal keys only outside editable controls', () => {
  assert.equal(resolveBandstandPedalAction('PageDown', false), 'next');
  assert.equal(resolveBandstandPedalAction('ArrowRight', false), 'next');
  assert.equal(resolveBandstandPedalAction('PageUp', false), 'prev');
  assert.equal(resolveBandstandPedalAction('ArrowLeft', false), 'prev');
  assert.equal(resolveBandstandPedalAction('PageDown', true), null);
  assert.equal(resolveBandstandPedalAction('Enter', false), null);
});
