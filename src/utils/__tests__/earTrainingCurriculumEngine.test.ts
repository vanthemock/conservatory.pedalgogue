import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EAR_INTERVALS_24,
  EAR_CHORD_TYPES_36,
  EAR_SCALES_28,
  CLASSIC_EAR_CHAPTERS,
  EASY_EAR_CHAPTERS,
  CONSERVATORY_EAR_CHAPTERS,
  ARCADE_BLITZ_DRILLS,
  spellIntervalTarget,
  spellChordTones,
  spellScaleDegrees,
  formatPitchByNotationSystem,
  evaluateDrillAttemptStars,
  computeEarPromptPlaybackSec,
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
    assert.ok(q.challengeSpecs && q.challengeSpecs.heroToken.length > 0, `Missing challengeSpecs for ${engine}`);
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

test('Uncorrelated procedural randomization across interval_id, interval_compare, and modal melodic_dictation', () => {
  const psg = new PedalSteelGuitar(DEFAULT_E9_COPEDENT, E9_EXCLUSIVITY);

  // 1. m3/M3 with asc/desc must NOT modulo-couple (m3 must appear descending as well as ascending)
  const combos = new Set<string>();
  for (let i = 0; i < 40; i++) {
    const q = generateEarDrillQuestion({
      engine: 'interval_id',
      poolIds: ['m3', 'M3'],
      directions: ['asc', 'desc'],
      psg,
      neckType: 'e9',
      seedIndex: i
    });
    combos.add(`${q.correctAnswer}:${q.promptBadge.includes('Desc') ? 'desc' : 'asc'}`);
  }
  assert.ok(combos.has('m3:asc'), 'Expected m3 ascending');
  assert.ok(combos.has('m3:desc'), 'Expected m3 descending (must not modulo-couple)');
  assert.ok(combos.has('M3:asc'), 'Expected M3 ascending');
  assert.ok(combos.has('M3:desc'), 'Expected M3 descending');

  // 2. interval_compare must generate A is Wider, B is Wider, AND Equal outcomes
  const outcomes = new Set<string>();
  for (let i = 0; i < 60; i++) {
    const q = generateEarDrillQuestion({
      engine: 'interval_compare',
      poolIds: ['m3', 'M3', 'P4', 'P5'],
      psg,
      neckType: 'e9',
      seedIndex: i
    });
    outcomes.add(q.correctAnswer);
  }
  assert.ok(outcomes.has('A is Wider'), 'Expected A is Wider');
  assert.ok(outcomes.has('B is Wider'), 'Expected B is Wider');
  assert.ok(outcomes.has('Equal'), 'Expected Equal comparison outcome');

  // 3. Modal melodic dictation (Ch 26) must produce 5-6 note contours with audioSteps
  const modalQ = generateEarDrillQuestion({
    engine: 'melodic_dictation',
    poolIds: ['dorian', 'blues'],
    psg,
    neckType: 'e9',
    seedIndex: 5
  });
  assert.ok((modalQ.expectedSlots?.length ?? 0) >= 5, 'Modal melodic dictation must generate >= 5 notes');
  assert.equal(modalQ.audioSteps?.length, modalQ.expectedSlots?.length, 'Expected 1 audioStep per melody note');
});

test('Conservatory Gamification Engine: ranks, 6-month curve, per-track quotas, combo XP bonuses, daily streak + freeze shield, and weak-spot SRS', async () => {
  const {
    createDefaultGamificationProfile,
    getTrackProgress,
    setTrackDailyXpGoal,
    getRankForXp,
    computeQuestionXpGain,
    computeRoundCompletionBonusXp,
    recordPracticeActivityForDate,
    recordConceptAttempt,
    getActiveWeakSpots
  } = await import('../trainerGamificationEngine');

  assert.equal(getRankForXp(0).level, 1);
  assert.equal(getRankForXp(3000).level, 2);
  assert.equal(getRankForXp(270000).level, 12);
  assert.equal(getRankForXp(270000).isMaxRank, true);

  const fastComboXp = computeQuestionXpGain({
    isCorrect: true,
    streakAfterAnswer: 6, // 4x multiplier
    responseLatencySec: 1.4, // lightning speed (+6)
    targetFastSec: 2.0,
    isWeakSpotRemediation: true // 1.5x remediation bonus
  });
  assert.equal(fastComboXp.multiplier, 4);
  assert.equal(fastComboXp.speedBonusXp, 6);
  assert.equal(fastComboXp.totalXp, Math.round((10 * 4 + 6) * 1.5));
  assert.equal(computeRoundCompletionBonusXp(5, 10), 60);

  let prof = createDefaultGamificationProfile();
  assert.equal(getTrackProgress(prof, 'e9').dailyXpGoal, 1500);
  assert.equal(getTrackProgress(prof, 'ear').dailyXpGoal, 1500);

  // Meet 1,500 XP daily quota on E9 track -> earns +1 freeze shield (from 1 to 2) on E9 only
  prof = recordPracticeActivityForDate(prof, 1500, '2026-11-20', 'e9');
  assert.equal(getTrackProgress(prof, 'e9').currentDayStreak, 1);
  assert.equal(getTrackProgress(prof, 'e9').streakFreezes, 2);
  assert.equal(getTrackProgress(prof, 'e9').dailyXpEarned, 1500);
  // C6 and Ear tracks remain completely independent
  assert.equal(getTrackProgress(prof, 'c6').dailyXpEarned, 0);
  assert.equal(getTrackProgress(prof, 'c6').currentDayStreak, 0);
  assert.equal(getTrackProgress(prof, 'ear').dailyXpEarned, 0);
  assert.equal(getTrackProgress(prof, 'ear').currentDayStreak, 0);

  // Customize Ear quota independently
  prof = setTrackDailyXpGoal(prof, 'ear', 750);
  assert.equal(getTrackProgress(prof, 'ear').dailyXpGoal, 750);
  assert.equal(getTrackProgress(prof, 'e9').dailyXpGoal, 1500);

  // Practice on Ear track -> updates Ear independently
  prof = recordPracticeActivityForDate(prof, 800, '2026-11-20', 'ear');
  assert.equal(getTrackProgress(prof, 'ear').currentDayStreak, 1);
  assert.equal(getTrackProgress(prof, 'ear').streakFreezes, 2);
  assert.equal(getTrackProgress(prof, 'ear').totalXp, 800);

  // Miss 1 day on E9 (2026-11-21 skipped -> practice 2026-11-22): consumes 1 shield and preserves + increments E9 streak!
  prof = recordPracticeActivityForDate(prof, 400, '2026-11-22', 'e9');
  assert.equal(getTrackProgress(prof, 'e9').currentDayStreak, 2);
  assert.equal(getTrackProgress(prof, 'e9').streakFreezes, 1);
  // Ear track streak is unaffected until practiced on Ear
  assert.equal(getTrackProgress(prof, 'ear').currentDayStreak, 1);

  prof = recordConceptAttempt(prof, {
    key: 'ear:interval_id:m6',
    category: 'ear',
    moduleOrEngine: 'interval_id',
    label: 'Minor 6th',
    isCorrect: false,
    latencyMs: 3100,
    trackId: 'ear'
  });
  const weak = getActiveWeakSpots(prof, 'ear');
  assert.equal(weak.length, 1);
  assert.equal(weak[0].key, 'ear:interval_id:m6');
  assert.ok(weak[0].masteryScore < 70);
});

test('Voice Memo Ear Overhaul: Complete Ear Trainer 3-star thresholds, post-audio prompt playback duration, and gliss removal', () => {
  // 1. 75% accuracy earns 3★ within generous 5s response window (aligned with Complete Ear Trainer)
  const threeStarRes = evaluateDrillAttemptStars({
    correctCount: 9,
    totalQuestions: 12,
    avgLatencySec: 4.5,
    targetFastSec: 2.5,
    targetPassSec: 5.0
  });
  assert.equal(threeStarRes.accuracyPct, 75);
  assert.equal(threeStarRes.stars, 3);

  const fourStarRes = evaluateDrillAttemptStars({
    correctCount: 11,
    totalQuestions: 12,
    avgLatencySec: 2.8,
    targetFastSec: 2.5,
    targetPassSec: 5.0
  });
  assert.equal(fourStarRes.stars, 4);

  const fiveStarRes = evaluateDrillAttemptStars({
    correctCount: 12,
    totalQuestions: 12,
    avgLatencySec: 2.2,
    targetFastSec: 2.5,
    targetPassSec: 5.0
  });
  assert.equal(fiveStarRes.stars, 5);

  // 2. computeEarPromptPlaybackSec waits past audio steps + optional cadential priming
  const unprimedSec = computeEarPromptPlaybackSec(
    {
      engine: 'interval_id',
      playbackEvents: [
        { delaySec: 0, midi: 60, durationSec: 0.7 },
        { delaySec: 0.65, midi: 67, durationSec: 0.85 }
      ]
    },
    false
  );
  const primedSec = computeEarPromptPlaybackSec(
    {
      engine: 'interval_id',
      cadenceEvents: [{ delaySec: 0, midi: 60, durationSec: 0.5 }],
      playbackEvents: [
        { delaySec: 0, midi: 60, durationSec: 0.7 },
        { delaySec: 0.65, midi: 67, durationSec: 0.85 }
      ]
    },
    true
  );
  assert.ok(unprimedSec >= 1.5 && unprimedSec < 2.2, `Expected ~1.6s unprimed duration, got ${unprimedSec}`);
  assert.ok(primedSec > unprimedSec + 1.0, 'Cadential priming must add lead-in wait time before timer starts');

  // 3. Standard interval drills exclude pedal gliss while Drone & Steel keeps pedal_squeeze_id
  for (const ch of [...CLASSIC_EAR_CHAPTERS, ...EASY_EAR_CHAPTERS]) {
    for (const d of ch.drills) {
      if (d.directions) {
        assert.equal(
          d.directions.includes('gliss'),
          false,
          `Standard interval drill ${d.id} must not include gliss variant`
        );
      }
    }
  }
  const hasPedalSqueezeInConservatory = CONSERVATORY_EAR_CHAPTERS.some(ch =>
    ch.drills.some(d => d.engine === 'pedal_squeeze_id')
  );
  assert.equal(hasPedalSqueezeInConservatory, true, 'Conservatory Drone & Steel keeps pedal_squeeze_id');
});
