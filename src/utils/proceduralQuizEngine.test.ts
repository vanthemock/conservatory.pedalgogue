import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_C6_COPEDENT,
  DEFAULT_E9_COPEDENT,
  DEFAULT_U12_COPEDENT
} from '../constants/copedents';
import { Chord, PedalSteelGuitar } from './musicTheory';
import {
  calculateProportionalFretWidths,
  checkQuizAnswerMatchV2,
  evaluateMechanicalSolutionState,
  findErgonomicQuizChordPositions,
  generateProceduralQuizBatch,
  generateProceduralQuizQuestion,
  getNextRootInCycle,
  QUIZ_CATEGORIES_V2_META,
  spliceMissedQuestionForRetry
} from './ProceduralQuizEngine';
import {
  buildChordVoicingStaffAndMidi,
  buildMutationStaffAndMidi,
  buildSingleNoteStaffAndMidi,
  convertStaffPayloadToTabSteps,
  midiToVexKey,
  vexKeyToMidi
} from './StaffAndMidiBridge';

test('RootMotionCycle steps deterministically across all 4 harmonic cycles', () => {
  // Cycle of 5ths: C -> F -> A# -> D#
  assert.equal(getNextRootInCycle('C', 'cycle_of_5ths', 1), 'F');
  assert.equal(getNextRootInCycle('C', 'cycle_of_5ths', 2), 'A#');
  assert.equal(getNextRootInCycle('C', 'cycle_of_5ths', 3), 'D#');

  // Chromatic: C -> C# -> D
  assert.equal(getNextRootInCycle('C', 'chromatic', 1), 'C#');
  assert.equal(getNextRootInCycle('C', 'chromatic', 2), 'D');

  // Whole-step hexatonic tracks: C -> D -> E -> F# -> G# -> A# -> C#
  assert.equal(getNextRootInCycle('C', 'whole_step', 1), 'D');
  assert.equal(getNextRootInCycle('C', 'whole_step', 2), 'E');

  // Minor 3rds diminished axes: C -> D# -> F# -> A
  assert.equal(getNextRootInCycle('C', 'minor_3rds', 1), 'D#');
  assert.equal(getNextRootInCycle('C', 'minor_3rds', 2), 'F#');
  assert.equal(getNextRootInCycle('C', 'minor_3rds', 3), 'A');
});

test('calculateProportionalFretWidths uses 17.817 fret ratio and sums to ~100%', () => {
  const widths12 = calculateProportionalFretWidths(12);
  assert.equal(widths12.length, 12);
  const sum12 = widths12.reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(sum12 - 100) < 0.01, `Expected sum ~100, got ${sum12}`);
  for (let i = 1; i < widths12.length; i++) {
    assert.ok(widths12[i] < widths12[i - 1], `Fret ${i + 1} should be narrower than Fret ${i}`);
  }
});

test('findErgonomicQuizChordPositions filters and ranks playable grips on E9 and C6', () => {
  const e9 = new PedalSteelGuitar(DEFAULT_E9_COPEDENT);
  const c6 = new PedalSteelGuitar(DEFAULT_C6_COPEDENT);

  const e9Grips = findErgonomicQuizChordPositions(new Chord('C', 'M'), e9, 12);
  assert.ok(e9Grips.length > 0, 'Expected ergonomic Major Triad grips on E9');
  assert.ok(
    e9Grips[0].ergonomicScore >= e9Grips[e9Grips.length - 1].ergonomicScore,
    'Grips should be sorted by ergonomicScore descending'
  );

  const c6Grips = findErgonomicQuizChordPositions(new Chord('F', 'm7'), c6, 12);
  assert.ok(c6Grips.length > 0, 'Expected ergonomic Minor 7th grips on C6');
});

test('All 12 QuizCategoryV2 categories synthesize valid questions with staff and MIDI payloads', () => {
  const e9 = new PedalSteelGuitar(DEFAULT_E9_COPEDENT);
  const c6 = new PedalSteelGuitar(DEFAULT_C6_COPEDENT);
  const u12 = new PedalSteelGuitar(DEFAULT_U12_COPEDENT);

  assert.equal(QUIZ_CATEGORIES_V2_META.length, 12);

  for (const catMeta of QUIZ_CATEGORIES_V2_META) {
    const qE9 = generateProceduralQuizQuestion({
      psg: e9,
      neckId: 'e9',
      category: catMeta.id,
      difficultyTier: 4,
      maxFret: 12,
      keyCenter: 'C',
      stepSeed: 0
    });

    assert.ok(qE9, `Failed to generate E9 question for category ${catMeta.id}`);
    assert.equal(qE9!.category, catMeta.id);
    assert.ok(qE9!.questionText.length > 10);
    assert.ok((qE9!.staffPayload?.measures.length ?? 0) > 0, `Missing staff measures on ${catMeta.id}`);
    assert.ok((qE9!.midiPayload?.events.length ?? 0) > 0, `Missing MIDI events on ${catMeta.id}`);

    // Verify staff payload converts cleanly to TabSteps
    const steps = convertStaffPayloadToTabSteps(qE9!.staffPayload!);
    assert.ok(steps.length > 0, `Empty TabSteps for ${catMeta.id}`);

    // Also test on C6 and U12
    const qC6 = generateProceduralQuizQuestion({
      psg: c6,
      neckId: 'c6',
      category: catMeta.id,
      difficultyTier: 4,
      maxFret: 12,
      keyCenter: 'G',
      stepSeed: 1
    });
    assert.ok(qC6, `Failed to generate C6 question for category ${catMeta.id}`);

    const qU12 = generateProceduralQuizQuestion({
      psg: u12,
      neckId: 'u12',
      category: catMeta.id,
      difficultyTier: 4,
      maxFret: 12,
      keyCenter: 'F',
      stepSeed: 2
    });
    assert.ok(qU12, `Failed to generate U12 question for category ${catMeta.id}`);
  }
});

test('spliceMissedQuestionForRetry inserts a missed question 4 positions ahead in the queue', () => {
  const e9 = new PedalSteelGuitar(DEFAULT_E9_COPEDENT);
  const batch = generateProceduralQuizBatch({
    count: 8,
    psg: e9,
    neckId: 'e9',
    runMode: 'mixed',
    difficultyTier: 2,
    fretRange: 12,
    categories: QUIZ_CATEGORIES_V2_META.map(c => c.id),
    rootMotionCycle: 'cycle_of_5ths',
    startingKey: 'C'
  });

  assert.equal(batch.length, 8);
  const missed = batch[1];
  const updated = spliceMissedQuestionForRetry(batch, 1, missed);
  assert.equal(updated.length, 9);
  assert.equal(updated[5].isRetry, true);
  assert.equal(updated[5].questionText, missed.questionText);
});

test('checkQuizAnswerMatchV2 and evaluateMechanicalSolutionState validate enharmonic and mechanical answers', () => {
  const e9 = new PedalSteelGuitar(DEFAULT_E9_COPEDENT);
  const q = generateProceduralQuizQuestion({
    psg: e9,
    neckId: 'e9',
    category: 'fret-zero-math',
    difficultyTier: 2,
    maxFret: 12,
    keyCenter: 'C',
    stepSeed: 0
  });
  assert.ok(q);
  const expected = String(q!.expectedAnswer);
  assert.equal(checkQuizAnswerMatchV2(expected, q!), true);
  assert.equal(checkQuizAnswerMatchV2('Wrong Answer XYZ', q!), false);

  if (q!.allValidMechanicalSolutions && q!.allValidMechanicalSolutions.length > 0) {
    const validSol = q!.allValidMechanicalSolutions[0];
    assert.equal(evaluateMechanicalSolutionState(validSol, q!), true);
  }
});

test('StaffAndMidiBridge round-trips VexFlow keys and builds multi-modal payloads', () => {
  const key = midiToVexKey(60, 'C');
  assert.equal(key, 'c/4');
  assert.equal(vexKeyToMidi(key), 60);

  const single = buildSingleNoteStaffAndMidi({
    midi: 64,
    strIdx: 3,
    fret: 0,
    keySignature: 'C'
  });
  assert.equal(single.staffPayload.measures.length, 1);
  assert.equal(single.midiPayload.events[0].midiNotes[0], 64);

  const mut = buildMutationStaffAndMidi({
    openMidi: 64,
    mutatedMidi: 66,
    strIdx: 4,
    fret: 0,
    actuators: ['A'],
    keySignature: 'E'
  });
  assert.equal(mut.staffPayload.measures[0].notes.length, 2);
  assert.equal(mut.midiPayload.events[1].playbackStyle, 'pedal_glissando');

  const chord = buildChordVoicingStaffAndMidi({
    chordName: 'C Major',
    keySignature: 'C',
    voices: [
      { strIdx: 4, fret: 3, midi: 60 },
      { strIdx: 3, fret: 3, midi: 64 },
      { strIdx: 2, fret: 3, midi: 67 }
    ],
    actuators: []
  });
  assert.equal(chord.midiPayload.events[0].midiNotes.length, 3);
});

test('validateSameFretVoiceLeadingPivot enforces distinct pitches and rejects irrelevant mechanisms on inactive strings', async () => {
  const { validateSameFretVoiceLeadingPivot } = await import('./ProceduralQuizEngine');
  const e9 = new PedalSteelGuitar(DEFAULT_E9_COPEDENT);

  // On E9 Fret 0: S3 (G#4, idx 2), S4 (E4, idx 3), S5 (B3, idx 4) -> E Major triad
  // Engaging A+B raises S5 (B->C#) and S3 (G#->A) -> A Major triad (Fret 0, strings 2, 3, 4)
  const validPivot = validateSameFretVoiceLeadingPivot({
    psg: e9,
    fret: 0,
    gripStrings: [0, 0, 'M3', 'R', 'P5', 0, 0, 0, 0, 0],
    startingMechs: [],
    requiredMechs: ['A', 'B'],
    targetChord: new Chord('A', 'M')
  });
  assert.equal(validPivot.valid, true);
  assert.ok(validPivot.mutatedActiveStringIndices.length >= 2);
  assert.equal(validPivot.irrelevantMechs.length, 0);

  // If starting state equals required state, must be invalid
  const sameState = validateSameFretVoiceLeadingPivot({
    psg: e9,
    fret: 0,
    gripStrings: [0, 0, 'M3', 'R', 'P5', 0, 0, 0, 0, 0],
    startingMechs: ['A', 'B'],
    requiredMechs: ['A', 'B'],
    targetChord: new Chord('A', 'M')
  });
  assert.equal(sameState.valid, false);

  // If a required mechanism only mutates strings that are NOT highlighted in gripStrings, must be rejected
  // On C6, P8 alters S9/S10 (indices 8, 9), so if only S3, S4, S5 (indices 2, 3, 4) are highlighted, P8 is irrelevant
  const c6 = new PedalSteelGuitar(DEFAULT_C6_COPEDENT);
  const irrelevantMech = validateSameFretVoiceLeadingPivot({
    psg: c6,
    fret: 0,
    gripStrings: [0, 0, 'R', 'M6', 'P5', 0, 0, 0, 0, 0],
    startingMechs: [],
    requiredMechs: ['P5', 'P8']
  });
  assert.equal(irrelevantMech.valid, false);
  assert.ok(irrelevantMech.irrelevantMechs.includes('P8'));
});

