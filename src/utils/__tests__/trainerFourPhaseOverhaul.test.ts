import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CLASSIC_EAR_CHAPTERS,
  CONSERVATORY_EAR_CHAPTERS,
  EASY_EAR_CHAPTERS,
  ARCADE_BLITZ_DRILLS,
  romanToNnsToken,
  normalizeProgressionSlotToken,
  buildVoiceLedProgressionVoicings,
  resolveClickedFretPitchForQuestion,
  evaluateMultiSlotSubmission,
  buildComparativeAnswerEvents,
  spliceEarQuestionForRetry,
  generateEarDrillQuestion
} from '../earTrainingCurriculumEngine';
import {
  buildSessionQuestionQueue,
  auditQuizQuestionSanitization,
  spliceAppliedQuestionForRetry,
  buildAppliedComparativeAudioEvents
} from '../trainerAppliedQuestionEngine';
import {
  createDefaultGamificationProfile,
  computeConceptRetrievability,
  recordConceptAttempt,
  getTopConfusionPairs
} from '../trainerGamificationEngine';
import { parseRawMidiMessageBytes } from '../trainerMidiController';
import { PedalSteelGuitar } from '../musicTheory';
import { DEFAULT_E9_COPEDENT, E9_EXCLUSIVITY } from '../../constants/copedents';

const e9Psg = new PedalSteelGuitar(DEFAULT_E9_COPEDENT, E9_EXCLUSIVITY);

test('Phase 1: Roman/NNS normalization & stationary voice-led progression pocket voicings', () => {
  assert.equal(romanToNnsToken('I'), '1');
  assert.equal(romanToNnsToken('vi'), '6m');
  assert.equal(romanToNnsToken('iv'), '4m');
  assert.equal(romanToNnsToken('bVII'), '♭7');

  assert.equal(normalizeProgressionSlotToken('1'), 'I');
  assert.equal(normalizeProgressionSlotToken('6m'), 'vi');
  assert.equal(normalizeProgressionSlotToken('6-'), 'vi');
  assert.equal(normalizeProgressionSlotToken('4m'), 'iv');
  assert.equal(normalizeProgressionSlotToken('♭7'), 'bVII');

  const voicings = buildVoiceLedProgressionVoicings(60, ['I', 'vi', 'IV', 'V']);
  assert.equal(voicings.length, 4);

  // Bass roots move accurately across C (48), A (45), F (53), G (55)
  const bassPcs = voicings.map(v => ((v.bassMidi % 12) + 12) % 12);
  assert.deepEqual(bassPcs, [0, 9, 5, 7]);

  // Upper voices stay tightly inside a single stationary steel pocket rather than root-position planing
  const minUpper = Math.min(...voicings.flatMap(v => v.upperMidis));
  const maxUpper = Math.max(...voicings.flatMap(v => v.upperMidis));
  assert.ok(maxUpper - minUpper <= 11, `Upper voices span (${maxUpper - minUpper}) should stay within 11 semitones`);
});

test('Phase 1: Flat-key fret click spelling & enharmonic-aware multi-slot grading', () => {
  const ebQ = generateEarDrillQuestion({
    engine: 'chord_spell',
    poolIds: ['min7'],
    psg: e9Psg,
    neckType: 'e9',
    fixedRoot: 'Eb',
    seedIndex: 42
  });

  // MIDI 63 in key of Eb must spell Eb, never D#
  const resEb = resolveClickedFretPitchForQuestion({ midi: 63, question: ebQ, activeSlotIdx: 0 });
  assert.equal(resEb.spelledDisplay, 'E♭');

  // MIDI 70 in key of Eb / Bb context must spell Bb, never A#
  const resBb = resolveClickedFretPitchForQuestion({ midi: 70, question: ebQ, activeSlotIdx: 0 });
  assert.equal(resBb.spelledDisplay, 'B♭');

  // Spelling drill enforces enharmonic distinction as partial credit, whereas progression accepts NNS == Roman exact
  const spellGrade = evaluateMultiSlotSubmission({
    engine: 'chord_spell',
    expectedSlots: ['Eb', 'Gb', 'Bb', 'Db'],
    submittedSlots: ['Eb', 'F#', 'Bb', 'Db']
  });
  assert.equal(spellGrade.allExactMatch, false);
  assert.deepEqual(spellGrade.slotStatuses, ['exact', 'enharmonic', 'exact', 'exact']);
  assert.ok(spellGrade.partialScoreRatio > 0.8 && spellGrade.partialScoreRatio < 1);

  const progGrade = evaluateMultiSlotSubmission({
    engine: 'chord_progressions',
    expectedSlots: ['I', 'vi', 'IV', 'V'],
    submittedSlots: ['1', '6m', '4', 'V']
  });
  assert.equal(progGrade.allExactMatch, true);
  assert.equal(progGrade.partialScoreRatio, 1);
  assert.deepEqual(progGrade.slotStatuses, ['exact', 'exact', 'exact', 'exact']);
});

test('Phase 2: Catalog invariants preserved + 3 Conservatory Ear engines & 4-ahead retry splice', () => {
  assert.equal(CLASSIC_EAR_CHAPTERS.length, 28);
  assert.equal(EASY_EAR_CHAPTERS.length, 12);
  assert.equal(ARCADE_BLITZ_DRILLS.length, 21);
  assert.equal(CONSERVATORY_EAR_CHAPTERS.length, 6);

  CONSERVATORY_EAR_CHAPTERS.forEach(ch => {
    assert.equal(ch.mode, 'ear_conservatory');
    const firstDrill = ch.drills[0];
    const q = generateEarDrillQuestion({
      engine: firstDrill.engine,
      poolIds: firstDrill.poolIds,
      directions: firstDrill.directions,
      psg: e9Psg,
      neckType: 'e9',
      seedIndex: ch.chapterNumber * 17
    });
    assert.equal(q.engine, firstDrill.engine);
    assert.ok(q.options.includes(q.correctAnswer), `Correct answer ${q.correctAnswer} missing from options`);
    assert.ok(q.playbackEvents.length > 0, `Playback events should be populated for ${q.engine}`);
    assert.ok(
      (q.revealFretboardConfig.cellBadges?.length || 0) > 0,
      `Reveal Slim Neck badges should be populated for ${q.engine}`
    );
  });

  // 4-ahead retry splice + 1-retry guard
  const queue = [0, 1, 2, 3, 4, 5].map(idx =>
    generateEarDrillQuestion({
      engine: 'drone_degree',
      poolIds: ['1', '3', '5', 'b7'],
      psg: e9Psg,
      neckType: 'e9',
      seedIndex: idx + 10
    })
  );
  const spliced = spliceEarQuestionForRetry(queue, 0, queue[0], 4);
  assert.equal(spliced.length, 7);
  assert.equal(spliced[4].isRetry, true);
  assert.equal(spliced[4].correctAnswer, queue[0].correctAnswer);

  // Splicing an already-retried question must be a no-op
  const notRespliced = spliceEarQuestionForRetry(spliced, 4, spliced[4], 4);
  assert.equal(notRespliced.length, 7);
});

test('Phase 2: Tier 5 Applied Steel modules generate sanitized prompts, enforce sight-read hashes, and splice retries', () => {
  const tier5Mods = ['fretboard-math', 'book-closed-nns', 'etude-sightread', 'rhythmic-gears'];
  const qs = buildSessionQuestionQueue(16, {
    allowedMods: tier5Mods,
    psg: e9Psg,
    currentNeck: 'e9',
    earTonicKey: 'C',
    maxFret: 12,
    gripDifficulty: 3
  });

  assert.ok(qs.length >= 4);
  qs.forEach(q => {
    const audit = auditQuizQuestionSanitization(q);
    assert.equal(audit.clean, true, `Sanitization failed for ${q.moduleId}: ${audit.reason}`);
  });

  // Verify etude-sightread exposes etudeHash + Pre-Scan cue
  const etudeQ = qs.find(q => q.moduleId === 'etude-sightread');
  assert.ok(etudeQ, 'Expected at least one etude-sightread question');
  assert.ok(etudeQ?.etudeHash, 'Expected etudeHash on etude-sightread question');
  assert.ok(etudeQ?.etudePreScanCue?.includes('Pre-Scan'), 'Expected Pre-Scan cue');

  // Applied 4-ahead retry splicing
  const spliced = spliceAppliedQuestionForRetry(qs, 0, qs[0], 4);
  assert.equal(spliced.length, qs.length + 1);
  assert.equal(spliced[Math.min(4, qs.length)].isRetry, true);
  assert.equal(spliceAppliedQuestionForRetry(spliced, 4, spliced[Math.min(4, qs.length)], 4).length, spliced.length);
});

test('Phase 3: Comparative Audio Events (Ear + Applied) and FSRS Retrievability + Confusion Matrix', () => {
  // Ear comparative audio
  const intervalQ = generateEarDrillQuestion({
    engine: 'interval_id',
    poolIds: ['m3', 'M3', 'P5'],
    psg: e9Psg,
    neckType: 'e9',
    seedIndex: 5
  });
  const wrongOpt = intervalQ.options.find(o => o !== intervalQ.correctAnswer)!;
  const earComp = buildComparativeAnswerEvents(intervalQ, wrongOpt);
  assert.ok(earComp && earComp.length >= 2, 'Comparative events should synthesize user answer');

  const droneQ = generateEarDrillQuestion({
    engine: 'drone_degree',
    poolIds: ['1', '3', '5', 'b7'],
    psg: e9Psg,
    neckType: 'e9',
    seedIndex: 7
  });
  const droneWrong = droneQ.options.find(o => o !== droneQ.correctAnswer)!;
  const droneComp = buildComparativeAnswerEvents(droneQ, droneWrong);
  assert.ok(droneComp && droneComp.length >= 2, 'Drone degree comparative events should include anchor + chosen degree');

  // Applied comparative audio on grip-chord-id / pedal-pivot
  const appliedQs = buildSessionQuestionQueue(8, {
    allowedMods: ['grip-chord-id', 'pedal-pivot'],
    psg: e9Psg,
    currentNeck: 'e9',
    earTonicKey: 'G',
    maxFret: 12
  });
  const pivotOrGripQ = appliedQs.find(q => q.moduleId === 'grip-chord-id' || q.moduleId === 'pedal-pivot');
  assert.ok(pivotOrGripQ);
  if (pivotOrGripQ) {
    const wrongChoice =
      (pivotOrGripQ.options || []).find(o => o !== pivotOrGripQ.answer) ||
      (pivotOrGripQ.moduleId === 'pedal-pivot' ? 'A' : 'C Minor');
    const appliedComp = buildAppliedComparativeAudioEvents(pivotOrGripQ, e9Psg, wrongChoice);
    assert.ok(appliedComp, `Expected comparative audio for ${pivotOrGripQ.moduleId}`);
    assert.ok(appliedComp!.yoursEvents.length > 0 && appliedComp!.targetEvents.length > 0);
  }

  // FSRS retrievability & confusion pairs
  const now = 1_700_000_000_000;
  const freshR = computeConceptRetrievability({ lastSeenAt: now, stabilityHours: 24 }, now);
  const dayOldR = computeConceptRetrievability({ lastSeenAt: now - 24 * 3600 * 1000, stabilityHours: 24 }, now);
  const weekOldR = computeConceptRetrievability({ lastSeenAt: now - 7 * 24 * 3600 * 1000, stabilityHours: 24 }, now);
  assert.equal(freshR, 1);
  assert.ok(dayOldR > 0.85 && dayOldR < 0.95);
  assert.ok(weekOldR < dayOldR);

  let profile = createDefaultGamificationProfile();
  profile = recordConceptAttempt(profile, {
    key: 'ear:interval_id:m3',
    category: 'ear',
    moduleOrEngine: 'interval_id',
    label: 'm3',
    isCorrect: false,
    latencyMs: 2200,
    nowMs: now,
    chosenWrongAnswer: 'M3'
  });
  profile = recordConceptAttempt(profile, {
    key: 'ear:interval_id:m3',
    category: 'ear',
    moduleOrEngine: 'interval_id',
    label: 'm3',
    isCorrect: false,
    latencyMs: 2100,
    nowMs: now + 5000,
    chosenWrongAnswer: 'M3'
  });

  const pairs = getTopConfusionPairs(profile, 5);
  assert.equal(pairs.length, 1);
  assert.equal(pairs[0].count, 2);
  assert.equal(pairs[0].targetLabel, 'm3');
  assert.equal(pairs[0].chosenLabel, 'M3');
});

test('Phase 4: WebMIDI NoteOn, NoteOff, and CC#64/CC#66 foot-switch parser', () => {
  const noteOn = parseRawMidiMessageBytes(new Uint8Array([0x90, 60, 100]));
  assert.equal(noteOn.type, 'note_on');
  if (noteOn.type === 'note_on') {
    assert.equal(noteOn.midi, 60);
    assert.equal(noteOn.noteName, 'C');
    assert.equal(noteOn.noteNameWithOctave, 'C4');
  }

  const velZeroOff = parseRawMidiMessageBytes([0x90, 60, 0]);
  assert.equal(velZeroOff.type, 'note_off');

  const sustainDown = parseRawMidiMessageBytes([0xb0, 64, 127]);
  assert.equal(sustainDown.type, 'cc');
  if (sustainDown.type === 'cc') {
    assert.equal(sustainDown.controller, 64);
    assert.equal(sustainDown.isFootswitchPress, true);
  }

  const sustainUp = parseRawMidiMessageBytes([0xb0, 64, 0]);
  assert.equal(sustainUp.type, 'cc');
  if (sustainUp.type === 'cc') {
    assert.equal(sustainUp.isFootswitchPress, false);
  }
});
