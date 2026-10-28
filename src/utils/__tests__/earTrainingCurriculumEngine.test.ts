import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EAR_INTERVALS_24,
  EAR_CHORD_TYPES_36,
  EAR_SCALES_28,
  CLASSIC_EAR_CHAPTERS,
  EASY_EAR_CHAPTERS,
  ARCADE_BLITZ_DRILLS,
  spellIntervalTarget,
  spellChordTones,
  spellScaleDegrees,
  formatPitchByNotationSystem,
  evaluateDrillAttemptStars,
  computeStreakMultiplier,
  encodeCustomProgramHash,
  decodeCustomProgramHash,
  generateEarDrillQuestion,
  EarDrillEngineId
} from '../earTrainingCurriculumEngine';
import { PedalSteelGuitar } from '../musicTheory';
import { DEFAULT_E9_COPEDENT, E9_EXCLUSIVITY } from '../../constants/copedents';

test('Catalog completeness: 24 intervals, 36 chords, 28 scales, 28 Classic chapters, 12 Easy chapters, 21 Blitzes', () => {
  assert.ok(EAR_INTERVALS_24.length >= 24, `Expected >=24 intervals, got ${EAR_INTERVALS_24.length}`);
  assert.equal(EAR_CHORD_TYPES_36.length, 36, 'Expected exactly 36 chord types');
  assert.equal(EAR_SCALES_28.length, 28, 'Expected exactly 28 scale systems');
  assert.equal(CLASSIC_EAR_CHAPTERS.length, 28, 'Expected 28 Classic chapters');
  assert.equal(EASY_EAR_CHAPTERS.length, 12, 'Expected 12 Easy chapters');
  assert.equal(ARCADE_BLITZ_DRILLS.length, 21, 'Expected 21 Arcade Blitz drills');

  const totalClassicDrills = CLASSIC_EAR_CHAPTERS.reduce((sum, ch) => sum + ch.drills.length, 0);
  assert.ok(totalClassicDrills >= 140, `Expected >=140 Classic drills, got ${totalClassicDrills}`);
});

test('Enharmonic spelling: Interval, Chord, and Scale spelling with double flats/sharps', () => {
  // Eb up M6 = C
  const ebM6 = spellIntervalTarget('Eb', 'M6', 'asc');
  assert.equal(ebM6.display, 'C');

  // Ab m7b5 = Ab, Cb, Ebb, Gb
  const abHalfDim = spellChordTones('Ab', 'm7b5');
  assert.deepEqual(
    abHalfDim.map(t => t.display),
    ['A♭', 'C♭', 'E♭♭', 'G♭']
  );

  // Bb Mixolydian = Bb, C, D, Eb, F, G, Ab
  const bbMixo = spellScaleDegrees('Bb', 'mixolydian');
  assert.deepEqual(
    bbMixo.map(s => s.display),
    ['B♭', 'C', 'D', 'E♭', 'F', 'G', 'A♭']
  );
});

test('International notation formatting: English, Solfege, German, Nashville', () => {
  assert.equal(formatPitchByNotationSystem('Eb', 'english'), 'E♭');
  assert.equal(formatPitchByNotationSystem('Eb', 'solfege'), 'Mi♭');
  assert.equal(formatPitchByNotationSystem('Bb', 'german'), 'B');
  assert.equal(formatPitchByNotationSystem('B', 'german'), 'H');
  assert.equal(formatPitchByNotationSystem('G', 'nashville', 0), '5');
});

test('5-Star Mastery Gate & Deficit Coaching evaluation', () => {
  const fiveStar = evaluateDrillAttemptStars({
    correctCount: 15,
    totalQuestions: 15,
    avgLatencySec: 1.4,
    targetFastSec: 1.8,
    targetPassSec: 3.2,
    nextDrillLabel: 'Drill 4.3'
  });
  assert.equal(fiveStar.stars, 5);
  assert.equal(fiveStar.passedMasteryGate, true);
  assert.equal(fiveStar.deficitCoachingText, null);

  const twoStar = evaluateDrillAttemptStars({
    correctCount: 10,
    totalQuestions: 15,
    avgLatencySec: 1.8,
    targetFastSec: 1.2,
    targetPassSec: 1.5,
    nextDrillLabel: 'Drill 4.3'
  });
  assert.equal(twoStar.stars, 2);
  assert.equal(twoStar.passedMasteryGate, false);
  assert.ok(twoStar.deficitCoachingText?.includes('+2 more correct answers'));
  assert.ok(twoStar.deficitCoachingText?.includes('0.3s faster average response'));
  assert.ok(twoStar.deficitCoachingText?.includes('Drill 4.3'));
});

test('Arcade streak multiplier and Custom Program URL hash roundtrip', () => {
  assert.equal(computeStreakMultiplier(0), 1);
  assert.equal(computeStreakMultiplier(3), 2);
  assert.equal(computeStreakMultiplier(6), 4);
  assert.equal(computeStreakMultiplier(12), 8);

  const prog = {
    id: 'prog-test',
    title: 'Nashville Studio Ear Course',
    author: 'Instructor',
    createdAt: '2026-10-28',
    chapters: [
      {
        id: 'ch-1',
        title: 'Week 1: 3rds & 6ths',
        drills: CLASSIC_EAR_CHAPTERS[0].drills.slice(0, 2)
      }
    ]
  };
  const hash = encodeCustomProgramHash(prog);
  assert.ok(hash.startsWith('#program='));
  const decoded = decodeCustomProgramHash(hash);
  assert.ok(decoded);
  assert.equal(decoded?.title, 'Nashville Studio Ear Course');
  assert.equal(decoded?.chapters.length, 1);
});

test('All 11 Fretboard-Integrated Ear Drill Engines generate valid Slim Neck badges', () => {
  const psg = new PedalSteelGuitar(DEFAULT_E9_COPEDENT, E9_EXCLUSIVITY);
  const engines: EarDrillEngineId[] = [
    'interval_id',
    'interval_compare',
    'interval_spell',
    'chord_id',
    'chord_inversion',
    'chord_spell',
    'scale_id',
    'scale_spell',
    'melodic_dictation',
    'functional_harmony',
    'chord_progressions'
  ];

  for (const engine of engines) {
    const q = generateEarDrillQuestion({
      engine,
      poolIds: [],
      psg,
      neckType: 'e9',
      seedIndex: 3
    });
    assert.ok(q.promptBadge.length > 0, `Missing promptBadge for ${engine}`);
    assert.ok(q.playbackEvents.length > 0, `Missing playbackEvents for ${engine}`);
    assert.ok(
      Object.keys(q.promptFretboardConfig.cellBadges || {}).length > 0,
      `Expected promptFretboardConfig badges on Slim Neck for ${engine}`
    );
    assert.ok(
      Object.keys(q.revealFretboardConfig.cellBadges || {}).length > 0,
      `Expected revealFretboardConfig badges on Slim Neck for ${engine}`
    );
  }
});
