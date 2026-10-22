import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WORKFLOW_PILLARS,
  MODE_UX_METADATA,
  getPillarForMode,
  getRecommendedLayoutForMode,
  searchStudioCommands,
  buildHighlightedFretboardGripCandidate,
  extractGripStringsMapFromCandidate,
  buildChordSlotFromGripCandidate,
  buildGripCandidateFromTabStep,
  formatHighlightedSelectionSummary,
  toggleProgressionStepVoiceAtCell,
  applyPedalChangeToProgressionGrip,
  slideProgressionGripToFret
} from './workspaceUxEngine';
import { Chord, PedalSteelGuitar, computeProgressionVoiceLeading } from './musicTheory';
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

test('getRecommendedLayoutForMode defaults Chords and Scales to three_bay console without hiding Bay 3', () => {
  const chordLayout = getRecommendedLayoutForMode('chord');
  assert.equal(chordLayout.consoleMode, 'three_bay');
  assert.equal(chordLayout.fretboardCollapsed, false);

  const scaleLayout = getRecommendedLayoutForMode('scale');
  assert.equal(scaleLayout.consoleMode, 'three_bay');
  assert.equal(scaleLayout.fretboardCollapsed, false);

  const chartLayout = getRecommendedLayoutForMode('nnschart');
  assert.equal(chartLayout.consoleMode, 'compact');
  assert.equal(chartLayout.fretboardCollapsed, true);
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

test('extractGripStringsMapFromCandidate extracts exact highlighted strings and frets for Grip Lab transport', () => {
  const psg = new PedalSteelGuitar(DEFAULT_C6_COPEDENT);
  const fMajor = new Chord('F', 'M', 'any');
  // At Fret 5 on C6 Open, F Major notes are on strings 2, 3, 5, 6, 7, 10 (indices 1, 2, 4, 5, 6, 9)
  const candidate = buildHighlightedFretboardGripCandidate({
    activeMode: 'chord',
    psg,
    highlightedFret: 5,
    activeGripOverride: null,
    selectedGripStrings: {},
    mutedStrings: new Set([9]), // Mute string 10
    musicalObject: fMajor,
    activeChord: fMajor
  });

  const gripMap = extractGripStringsMapFromCandidate(candidate);
  assert.deepEqual(gripMap, {
    1: 5,
    2: 5,
    4: 5,
    5: 5,
    6: 5
  });
});

test('buildChordSlotFromGripCandidate locks exact voicing and computeProgressionVoiceLeading preserves it', () => {
  const psg = new PedalSteelGuitar(DEFAULT_C6_COPEDENT);
  psg.pedalToggle('P5');
  const g7 = new Chord('G', 'dom7', 'any');

  const candidate = buildHighlightedFretboardGripCandidate({
    activeMode: 'chord',
    psg,
    highlightedFret: 7,
    activeGripOverride: null,
    selectedGripStrings: {},
    mutedStrings: new Set(),
    musicalObject: g7,
    activeChord: g7
  });

  const slot = buildChordSlotFromGripCandidate(candidate, 'G', 'dom7', 'R');
  assert.equal(slot.root, 'G');
  assert.equal(slot.type, 'dom7');
  assert.ok(slot.lockedGrip);
  assert.equal(slot.lockedGrip?.fret, 7);
  assert.deepEqual(slot.lockedGrip?.mechList, ['P5']);

  const path = computeProgressionVoiceLeading(
    [{ root: 'C', type: 'M', bass: 'R' }, slot],
    new PedalSteelGuitar(DEFAULT_C6_COPEDENT),
    'any',
    'all',
    0,
    {}
  );

  assert.equal(path.length, 2);
  assert.equal(path[1].fret, 7);
  assert.deepEqual(path[1].mechList, ['P5']);
  assert.deepEqual(
    path[1].strings.map(Boolean),
    candidate.strings.map(Boolean)
  );
});

test('buildGripCandidateFromTabStep and formatHighlightedSelectionSummary adapt across modes', () => {
  const psg = new PedalSteelGuitar(DEFAULT_C6_COPEDENT);
  const tabCand = buildGripCandidateFromTabStep({
    step: {
      type: 'note',
      chordLabel: 'F9 Lick',
      notes: {
        1: { fret: 3, mechs: ['P6'], art: 'pluck', tie: false, midi: 67 },
        3: { fret: 3, mechs: [], art: 'pluck', tie: false, midi: 60 },
        4: { fret: 3, mechs: [], art: 'pluck', tie: false, midi: 58 }
      }
    },
    psg,
    defaultFret: 0
  });

  assert.equal(tabCand.fret, 3);
  assert.deepEqual(tabCand.mechList, ['P6']);
  assert.deepEqual(extractGripStringsMapFromCandidate(tabCand), {
    1: 3,
    3: 3,
    4: 3
  });

  const summary = formatHighlightedSelectionSummary({
    activeMode: 'tabwriter',
    candidate: tabCand,
    activeContextLabel: 'C',
    activeTabStep: { type: 'note', chordLabel: 'F9 Lick', notes: {} },
    tabCursorIdx: 2
  });
  assert.equal(summary.sourceBadge, 'Tab Beat #3');
  assert.equal(summary.noteCount, 3);
  assert.ok(summary.stringBadges.includes('S2, S4, S5'));
});

test('frozen Progression Lab voicing editor activates/deactivates voices on fretboard and alters pedals', () => {
  const psg = new PedalSteelGuitar(DEFAULT_C6_COPEDENT);
  const slot = { root: 'C', type: 'M7', bass: 'R' };
  const cMaj7 = new Chord('C', 'M7', 'R');

  const initialGrip = buildHighlightedFretboardGripCandidate({
    activeMode: 'chord',
    psg,
    highlightedFret: 0,
    activeGripOverride: null,
    selectedGripStrings: {},
    mutedStrings: new Set(),
    musicalObject: cMaj7,
    activeChord: cMaj7
  });

  // S2 (index 1, E4) is active at Fret 0; clicking S2 @ Fret 0 deactivates it
  assert.ok(Boolean(initialGrip.strings[1]));
  const { nextGrip: afterDeactivate, action: act1 } = toggleProgressionStepVoiceAtCell({
    currentGrip: initialGrip,
    slot,
    stringIdx: 1,
    fret: 0,
    psg
  });
  assert.equal(act1, 'deactivated');
  assert.equal(afterDeactivate.strings[1], 0);

  // Clicking S1 (index 0, D4 = M9) at Fret 0 activates it
  const { nextGrip: afterActivate, action: act2 } = toggleProgressionStepVoiceAtCell({
    currentGrip: afterDeactivate,
    slot,
    stringIdx: 0,
    fret: 0,
    psg
  });
  assert.equal(act2, 'activated');
  assert.ok(Boolean(afterActivate.strings[0]));
  assert.equal(afterActivate.stringFrets[0], 0);

  // Toggling pedal P5 updates the frozen grip's mechList and notesData
  psg.pedalToggle('P5');
  const afterPedal = applyPedalChangeToProgressionGrip({
    currentGrip: afterActivate,
    slot,
    psg
  });
  assert.deepEqual(afterPedal.mechList, ['P5']);
  assert.equal(afterPedal.mechLabel, 'P5');

  // Sliding the frozen grip to Fret 3 shifts all active stringFrets to Fret 3
  const afterSlide = slideProgressionGripToFret({
    currentGrip: afterPedal,
    slot,
    targetFret: 3,
    psg
  });
  assert.equal(afterSlide.fret, 3);
  assert.equal(afterSlide.stringFrets[0], 3);
});


