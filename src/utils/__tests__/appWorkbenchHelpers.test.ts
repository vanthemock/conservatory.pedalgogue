import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_E9_COPEDENT } from '../../constants/copedents';
import { ChordSlot, GripCandidate } from '../../types/pedalSteel';
import { PedalSteelGuitar } from '../musicTheory';
import {
  computeUpdatedProgressionSlot,
  gripCandidateToTabNotes
} from '../appWorkbenchHelpers';

test('gripCandidateToTabNotes converts multi-string GripCandidate with pedals and custom metadata', () => {
  const psg = new PedalSteelGuitar(DEFAULT_E9_COPEDENT);
  psg.applyActuatedState({ A: true, B: true });

  const strings: (string | number)[] = Array(10).fill(0);
  strings[2] = 'M3';
  strings[3] = 'R';
  strings[4] = 'P5';

  const grip: GripCandidate = {
    fret: 3,
    mechList: ['A', 'B'],
    mechLabel: 'A+B',
    strings,
    stringFrets: Array(10)
      .fill(null)
      .map((_, i) => ([2, 3, 4].includes(i) ? 3 : null)),
    bassStringIdx: 4,
    customNoteMeta: {
      2: { art: 'bend', tie: true }
    }
  };

  const tabNotesDefault = gripCandidateToTabNotes(grip, psg);
  assert.deepEqual(Object.keys(tabNotesDefault), ['2', '3', '4']);
  assert.equal(tabNotesDefault[2].fret, 3);
  assert.deepEqual(tabNotesDefault[2].mechs, ['B']); // Only B pulls S3 on E9
  assert.deepEqual(tabNotesDefault[4].mechs, ['A']); // Only A pulls S5 on E9
  assert.equal(tabNotesDefault[2].art, 'pluck');
  assert.equal(tabNotesDefault[2].tie, false);
  assert.ok(typeof tabNotesDefault[2].midi === 'number');

  const tabNotesPreserved = gripCandidateToTabNotes(grip, psg, { preserveCustomMeta: true });
  assert.equal(tabNotesPreserved[2].art, 'bend');
  assert.equal(tabNotesPreserved[2].tie, true);
});

test('computeUpdatedProgressionSlot recalculates slot + grip after a slide to new fret', () => {
  const psg = new PedalSteelGuitar(DEFAULT_E9_COPEDENT);
  const strings: (string | number)[] = Array(10).fill(0);
  strings[3] = 'P5';
  strings[4] = 'R';
  strings[5] = 'M3';

  const slot: ChordSlot = {
    root: 'E',
    type: 'M',
    bass: 'any'
  };

  const grip: GripCandidate = {
    fret: 0,
    mechList: [],
    mechLabel: 'Open',
    strings,
    stringFrets: Array(10)
      .fill(null)
      .map((_, i) => ([3, 4, 5].includes(i) ? 0 : null)),
    bassStringIdx: 5
  };

  const updated = computeUpdatedProgressionSlot({
    kind: 'slide',
    targetFret: 5,
    currentGrip: grip,
    slot,
    psg,
    keyRoot: 'E'
  });

  assert.equal(updated.nextGrip.fret, 5);
  assert.ok(updated.nextSlot);
  assert.equal(updated.nextSlot.root, 'A');
});
