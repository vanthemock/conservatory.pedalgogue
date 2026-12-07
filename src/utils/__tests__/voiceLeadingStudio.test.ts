import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_C6_COPEDENT,
  DEFAULT_E9_COPEDENT,
  C6_EXCLUSIVITY,
  E9_EXCLUSIVITY
} from '../../constants/copedents';
import {
  PedalSteelGuitar,
  PROGRESSION_CHORD_QUALITIES,
  computeProgressionVoiceLeading,
  parseChordSymbolToken,
  parseChordSymbolTokenDetailed
} from '../musicTheory';
import {
  buildProgressionTabSteps,
  slotBeatsToDuration,
  suggestPassingBridges
} from '../voiceLeadingBridges';

test('parseChordSymbolTokenDetailed preserves add9, sus4, sus2, 9sus4, 7b13 without silent coercion', () => {
  const cAdd9 = parseChordSymbolTokenDetailed('Cadd9', 'C');
  assert.deepEqual(cAdd9.slot, { root: 'C', type: 'add9', bass: 'any' });
  assert.equal(cAdd9.warning, undefined);

  const aMinAdd9 = parseChordSymbolTokenDetailed('Am(add9)', 'C');
  assert.deepEqual(aMinAdd9.slot, { root: 'A', type: 'm(add9)', bass: 'any' });

  const fSus4 = parseChordSymbolTokenDetailed('Fsus4', 'C');
  assert.deepEqual(fSus4.slot, { root: 'F', type: 'sus4', bass: 'any' });

  const dSus2 = parseChordSymbolTokenDetailed('Dsus2', 'C');
  assert.deepEqual(dSus2.slot, { root: 'D', type: 'sus2', bass: 'any' });

  const g9Sus4 = parseChordSymbolTokenDetailed('G9sus4', 'C');
  assert.deepEqual(g9Sus4.slot, { root: 'G', type: '9sus4', bass: 'any' });

  const e7b13 = parseChordSymbolTokenDetailed('E7b13', 'C');
  assert.deepEqual(e7b13.slot, { root: 'E', type: '7b13', bass: 'any' });

  const unknown = parseChordSymbolTokenDetailed('Cxyz99', 'C');
  assert.equal(unknown.slot?.type, 'M');
  assert.ok(unknown.warning?.includes('Cxyz99'));

  assert.deepEqual(parseChordSymbolToken('Cmaj7/B', 'C'), {
    root: 'C',
    type: 'M7',
    bass: 'note:B'
  });
  assert.ok(PROGRESSION_CHORD_QUALITIES.includes('add9'));
  assert.ok(PROGRESSION_CHORD_QUALITIES.includes('9sus4'));
  assert.ok(PROGRESSION_CHORD_QUALITIES.includes('7b13'));
});

test('computeProgressionVoiceLeading defaults to playable <=4-string grips on E9 and C6 presets', () => {
  const e9 = new PedalSteelGuitar(DEFAULT_E9_COPEDENT, E9_EXCLUSIVITY);
  const c6 = new PedalSteelGuitar(DEFAULT_C6_COPEDENT, C6_EXCLUSIVITY);

  const lineCliche = [
    { root: 'C', type: 'M7', bass: 'R' },
    { root: 'C', type: 'M7', bass: 'note:B' },
    { root: 'A', type: 'm7', bass: 'R' },
    { root: 'A', type: 'm7', bass: 'note:G' },
    { root: 'D', type: 'm7', bass: 'note:F' },
    { root: 'G', type: 'dom7', bass: 'note:B' },
    { root: 'C', type: '6', bass: 'R' }
  ];

  const e9Path = computeProgressionVoiceLeading(lineCliche, e9, 'any', '4', 3);
  assert.equal(e9Path.length, lineCliche.length);
  e9Path.forEach(step => {
    const activeCount = (step.strings || []).filter(Boolean).length;
    assert.ok(activeCount >= 3 && activeCount <= 4, `Expected 3-4 voices, got ${activeCount}`);
  });

  const swingC6 = [
    { root: 'C', type: 'maj9', bass: 'R' },
    { root: 'C', type: 'dom13', bass: 'R' },
    { root: 'F', type: '6/9', bass: 'R' },
    { root: 'F', type: 'm6', bass: 'R' },
    { root: 'G', type: 'dom13', bass: 'R' },
    { root: 'C', type: '6/9', bass: 'R' }
  ];
  const c6Path = computeProgressionVoiceLeading(swingC6, c6, 'any', '4', 5, {}, { profile: 'guide_shells' });
  assert.equal(c6Path.length, swingC6.length);
  c6Path.forEach(step => {
    const activeCount = (step.strings || []).filter(Boolean).length;
    assert.ok(activeCount <= 4, `Expected <=4 voices, got ${activeCount}`);
  });
});

test('unlocks Fret 12-15 octave register under anchorZone="locked"', () => {
  const e9 = new PedalSteelGuitar(DEFAULT_E9_COPEDENT, E9_EXCLUSIVITY);
  const slots = [
    { root: 'E', type: 'M', bass: 'R' },
    { root: 'A', type: 'M', bass: 'R' },
    { root: 'B', type: 'dom7', bass: 'R' },
    { root: 'E', type: 'M', bass: 'R' }
  ];
  const path = computeProgressionVoiceLeading(slots, e9, 'locked', '4', 12, {}, { maxFret: 15 });
  assert.equal(path.length, 4);
  assert.ok(path.some(s => s.fret >= 12 && s.fret <= 14));
});

test('credits same-string pedal bends and tracks voiceMotions & guide-tone resolutions', () => {
  const e9 = new PedalSteelGuitar(DEFAULT_E9_COPEDENT, E9_EXCLUSIVITY);
  const slots = [
    { root: 'G', type: 'M', bass: 'R' },
    { root: 'C', type: 'M', bass: 'R' },
    { root: 'D', type: 'dom7', bass: 'R' },
    { root: 'G', type: 'M', bass: 'R' }
  ];
  const path = computeProgressionVoiceLeading(slots, e9, '0-4', '3', 3, {}, {
    profile: 'pedal_pocket',
    loopTurnaround: true
  });
  assert.equal(path.length, 4);
  assert.equal(path[0].fret, 3);
  assert.equal(path[1].fret, 3);
  assert.equal(path[1].transition?.absFretDelta, 0);
  assert.ok((path[1].transition?.pedalBendTones || 0) >= 1);
  assert.ok(path[1].transition?.voiceMotions?.some(m => m.kind === 'pedal_bend'));
});

test('suggestPassingBridges generates valid pedal-steel bridges', () => {
  const e9 = new PedalSteelGuitar(DEFAULT_E9_COPEDENT, E9_EXCLUSIVITY);
  const slots = [
    { root: 'C', type: 'M', bass: 'R' },
    { root: 'D', type: 'm7', bass: 'R' }
  ];
  const path = computeProgressionVoiceLeading(slots, e9, 'any', '4', 8);
  const bridges = suggestPassingBridges(slots[0], slots[1], path[0], path[1], 'C', e9);
  assert.ok(bridges.length >= 2 && bridges.length <= 3);
  assert.ok(bridges.some(b => b.kind === 'diminished_passing'));
});

test('buildProgressionTabSteps honors Auto-Tie Common Tones and per-slot beat durations', () => {
  const e9 = new PedalSteelGuitar(DEFAULT_E9_COPEDENT, E9_EXCLUSIVITY);
  const slots = [
    { root: 'G', type: 'M', bass: 'R', beats: 2 as const },
    { root: 'C', type: 'M', bass: 'R', beats: 4 as const }
  ];
  const path = computeProgressionVoiceLeading(slots, e9, '0-4', '4', 3);
  const tiedSteps = buildProgressionTabSteps(path, slots, e9, true);
  assert.equal(tiedSteps.length, 2);
  assert.equal(tiedSteps[0].duration, 'h');
  assert.equal(tiedSteps[1].duration, 'w');

  const untiedSteps = buildProgressionTabSteps(path, slots, e9, false);
  const hasUntied = Object.values(untiedSteps[1].notes || {}).some(n => n.tie);
  assert.equal(hasUntied, false);

  const sameMidiShared = Object.entries(tiedSteps[1].notes || {}).filter(([sKey, n]) => {
    const prevN = tiedSteps[0].notes?.[Number(sKey)];
    return prevN && prevN.midi === n.midi;
  });
  sameMidiShared.forEach(([, n]) => {
    assert.equal(n.tie, true);
    assert.equal(n.art, 'tie');
  });

  assert.deepEqual(slotBeatsToDuration(1), { duration: 'q' });
  assert.deepEqual(slotBeatsToDuration(3), { duration: 'h', dotted: true });
  assert.deepEqual(slotBeatsToDuration(4), { duration: 'w' });
});
