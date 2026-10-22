import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WORKFLOW_PILLARS,
  MODE_UX_METADATA,
  getPillarForMode,
  getRecommendedLayoutForMode,
  searchStudioCommands,
  buildHighlightedFretboardGripCandidate
} from './workspaceUxEngine';
import { Chord, PedalSteelGuitar } from './musicTheory';
import { DEFAULT_C6_COPEDENT } from '../constants/copedents';

test('all 8 workstation modes belong to a workflow pillar and retain horizontal links', () => {
  const allModesInPillars = WORKFLOW_PILLARS.flatMap(p => p.modes);
  assert.equal(allModesInPillars.length, 8);
  for (const m of allModesInPillars) {
    assert.ok(MODE_UX_METADATA[m], `Missing metadata for mode ${m}`);
    const pillar = getPillarForMode(m);
    assert.ok(pillar.modes.includes(m));
    assert.ok(MODE_UX_METADATA[m].horizontalLinks.length >= 1);
  }
});

test('getRecommendedLayoutForMode differentiates focused vs studio density', () => {
  const focusedChord = getRecommendedLayoutForMode('chord', 'focused');
  assert.equal(focusedChord.consoleMode, 'two_bay');
  assert.equal(focusedChord.fretboardCollapsed, false);

  const studioChord = getRecommendedLayoutForMode('chord', 'studio');
  assert.equal(studioChord.consoleMode, 'three_bay');

  const focusedChart = getRecommendedLayoutForMode('nnschart', 'focused');
  assert.equal(focusedChart.consoleMode, 'compact');
  assert.equal(focusedChart.fretboardCollapsed, true);
});

test('searchStudioCommands parses chords, scales, fret jumps, and modes', () => {
  const chordRes = searchStudioCommands('G7');
  assert.ok(chordRes.some(r => r.category === 'chord' && r.payload.rootNote === 'G' && r.payload.chordType === 'dom7'));

  const flatChordRes = searchStudioCommands('Bb maj7');
  assert.ok(flatChordRes.some(r => r.category === 'chord' && r.payload.rootNote === 'A#' && r.payload.chordType === 'M7'));

  const scaleRes = searchStudioCommands('D dorian');
  assert.ok(scaleRes.some(r => r.category === 'scale' && r.payload.rootNote === 'D' && r.payload.scaleType === 'dorian'));

  const fretRes = searchStudioCommands('fret 7');
  assert.equal(fretRes[0]?.category, 'fret');
  assert.equal(fretRes[0]?.payload.fret, 7);
});

test('buildHighlightedFretboardGripCandidate stamps only highlighted notes, not the entire fret', () => {
  const psg = new PedalSteelGuitar(DEFAULT_C6_COPEDENT);
  const cMajor = new Chord('C', 'M', 'any');

  // At Fret 0 on C6 (D4, E4, C4, A3, G3, E3, C3, A2, F2, C2), only C, E, G (strings 2, 3, 5, 6, 7, 10 -> indices 1, 2, 4, 5, 6, 9) are highlighted
  const candidate = buildHighlightedFretboardGripCandidate({
    activeMode: 'chord',
    psg,
    highlightedFret: 0,
    activeGripOverride: null,
    selectedGripStrings: {},
    mutedStrings: new Set(),
    musicalObject: cMajor,
    activeChord: cMajor
  });

  const activeIndices = candidate.strings
    .map((role, idx) => (role ? idx : -1))
    .filter(idx => idx !== -1);

  assert.deepEqual(activeIndices, [1, 2, 4, 5, 6, 9]);
  assert.equal(candidate.strings[0], 0); // S1 (D4) must not be stamped
  assert.equal(candidate.strings[3], 0); // S4 (A3) must not be stamped
  assert.equal(candidate.strings[7], 0); // S8 (A2) must not be stamped
  assert.equal(candidate.strings[8], 0); // S9 (F2) must not be stamped
});

