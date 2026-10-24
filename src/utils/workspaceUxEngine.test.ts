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
  slideProgressionGripToFret,
  analyzeGripChordCandidates,
  applyGripChordOptionToSlotAndGrip,
  syncSlotChordFromAlteredGrip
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

test('getRecommendedLayoutForMode defaults Chords, Scales, and Chart Writer to visible fretboard', () => {
  const chordLayout = getRecommendedLayoutForMode('chord');
  assert.equal(chordLayout.consoleMode, 'three_bay');
  assert.equal(chordLayout.fretboardCollapsed, false);

  const scaleLayout = getRecommendedLayoutForMode('scale');
  assert.equal(scaleLayout.consoleMode, 'three_bay');
  assert.equal(scaleLayout.fretboardCollapsed, false);

  const chartLayout = getRecommendedLayoutForMode('nnschart');
  assert.equal(chartLayout.consoleMode, 'compact');
  assert.equal(chartLayout.fretboardCollapsed, false);

  const quizLayout = getRecommendedLayoutForMode('quiz');
  assert.equal(quizLayout.fretboardCollapsed, false);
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

test('frozen Progression Lab voicing editor activates/deactivates voices, alters pedals, and dynamically updates slot chord name + Grip Lab candidates', () => {
  const psg = new PedalSteelGuitar(DEFAULT_C6_COPEDENT);
  const slot = { root: 'C', type: 'M', bass: 'R' };
  const cMaj = new Chord('C', 'M', 'R');

  // Start with a 3-note C Major triad on C6 Fret 0: S3 (C4, idx 2), S5 (G3, idx 4), S6 (E3, idx 5)
  const initialGrip = {
    fret: 0,
    isSlant: false,
    mechList: [] as string[],
    mechLabel: 'Open',
    strings: [0, 0, 'R', 0, 'P5', 'M3', 0, 0, 0, 0] as (string | number)[],
    stringFrets: [null, null, 0, null, 0, 0, null, null, null, null] as (number | null)[],
    notesData: psg.getNotesAt(0),
    bassStringIdx: 5,
    chord: cMaj
  };

  // Clicking S4 (idx 3, A3) at Fret 0 adds A to C-E-G -> C6 or Am7!
  const { nextGrip: afterAddA, nextSlot: slotWithA, action: actAdd } = toggleProgressionStepVoiceAtCell({
    currentGrip: initialGrip,
    slot,
    stringIdx: 3,
    fret: 0,
    psg,
    keyRoot: 'C',
    prevSlot: { root: 'F', type: 'M', bass: 'R' },
    nextSlot: { root: 'D', type: 'm7', bass: 'R' }
  });
  assert.equal(actAdd, 'activated');
  assert.ok(Boolean(afterAddA.strings[3]));
  // Slot chord should automatically update from C Major triad ('M') to a 4-note chord containing C, E, G, A ('6' or 'm7')
  assert.ok(
    (slotWithA.root === 'C' && slotWithA.type === '6') ||
      (slotWithA.root === 'A' && slotWithA.type === 'm7'),
    `Expected C6 or Am7/E, got ${slotWithA.root} ${slotWithA.type}`
  );

  // Check analyzeGripChordCandidates returns both Direct and Implied/Rootless matches from Grip Lab logic
  const candidates = analyzeGripChordCandidates({
    grip: afterAddA,
    psg,
    keyRoot: 'C',
    currentSlot: slotWithA
  });
  assert.ok(candidates.some(c => c.kind === 'direct' && c.root === 'C' && c.type === '6'));
  assert.ok(candidates.some(c => c.kind === 'direct' && c.root === 'A' && c.type === 'm7'));
  assert.ok(candidates.some(c => c.kind === 'implied'));

  // Selecting an alternative candidate (e.g. Am7 or an implied rootless chord) from the dropdown updates slot and re-labels intervals
  const am7Opt = candidates.find(c => c.root === 'A' && c.type === 'm7')!;
  const applied = applyGripChordOptionToSlotAndGrip({
    option: am7Opt,
    slot: slotWithA,
    grip: afterAddA,
    psg
  });
  assert.equal(applied.nextSlot.root, 'A');
  assert.equal(applied.nextSlot.type, 'm7');
  // S4 (A3) is now labeled 'R' under Am7
  assert.equal(applied.nextGrip.strings[3], 'R');

  // Toggling pedal P6 (lowers S6 E->Eb on C6!) while frozen automatically updates the chord name to minor/altered
  psg.pedalToggle('P6');
  const rawPedalGrip = applyPedalChangeToProgressionGrip({
    currentGrip: initialGrip,
    slot,
    psg,
    keyRoot: 'C'
  });
  const syncedPedal = syncSlotChordFromAlteredGrip({
    grip: rawPedalGrip,
    slot,
    psg,
    keyRoot: 'C'
  });
  assert.equal(syncedPedal.nextSlot.root, 'C');
  assert.equal(syncedPedal.nextSlot.type, 'm');
});

test('analyzeGripChordCandidates computes functional upper-structure chord and interval roles over external Bass / Rhythm Section Context', () => {
  const psg = new PedalSteelGuitar(DEFAULT_C6_COPEDENT);
  // On C6 Fret 0, S2 (E4, idx 1), S4 (A3, idx 3), S5 (G3, idx 4), S6 (E3, idx 5):
  // Let's pick an E minor triad on C6 Fret 7: or on Fret 0 let's pick C-E-G-A (Am7 / C6) over F bass -> FMaj9!
  const grip = {
    fret: 0,
    isSlant: false,
    mechList: [] as string[],
    mechLabel: 'Open',
    strings: [0, 0, 'R', 'M6', 'P5', 'M3', 0, 0, 0, 0] as (string | number)[],
    stringFrets: [null, null, 0, 0, 0, 0, null, null, null, null] as (number | null)[],
    notesData: psg.getNotesAt(0),
    bassStringIdx: 5
  };

  // C4, A3, G3, E3 over an F Bass Root -> F Major 9 (F - A - C - E - G -> M3, P5, M7, M9)
  const overFBass = analyzeGripChordCandidates({
    grip,
    psg,
    keyRoot: 'F',
    bassContextRoot: 'F',
    rhythmChordType: 'maj9'
  });

  assert.ok(overFBass.length > 0);
  const topMatch = overFBass[0];
  assert.equal(topMatch.kind, 'bass_context');
  assert.equal(topMatch.root, 'F');
  assert.equal(topMatch.type, 'maj9');
  assert.ok(topMatch.stringRolesMap);
  assert.equal(topMatch.stringRolesMap?.[2], 'P5'); // C4 is P5 of F
  assert.equal(topMatch.stringRolesMap?.[3], 'M3'); // A3 is M3 of F
  assert.equal(topMatch.stringRolesMap?.[4], 'M9'); // G3 is M9 of F
  assert.equal(topMatch.stringRolesMap?.[5], 'M7'); // E3 is M7 of F
});



