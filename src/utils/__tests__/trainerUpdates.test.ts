import assert from 'node:assert/strict';
import test from 'node:test';
import {
  PedalSteelGuitar,
  isSmartFlatKey,
  normalizeCanonicalRoot,
  spellPitchClassForKey
} from '../musicTheory';
import {
  DEFAULT_E9_COPEDENT,
  DEFAULT_C6_COPEDENT,
  DEFAULT_U12_COPEDENT,
  E9_EXCLUSIVITY,
  C6_EXCLUSIVITY,
  U12_EXCLUSIVITY
} from '../../constants/copedents';
import {
  generateGripChordIdCandidates,
  resolveAcceptedGripIdentities,
  validateGripChordAnswer
} from '../trainerGripEngine';
import { ROOT_MOTION_SEQUENCES } from '../ProceduralQuizEngine';
import { buildSessionQuestionQueue } from '../trainerAppliedQuestionEngine';
import {
  CONSERVATORY_RANKS,
  DEFAULT_DAILY_XP_GOAL,
  createDefaultGamificationProfile,
  getRankForXp,
  getTrackProgress,
  normalizeDailyXpGoal,
  recordPracticeActivityForDate,
  setTrackDailyXpGoal
} from '../trainerGamificationEngine';

test('Minor triad Grip Chord ID bug fix: pure minor triads accept minor triad and never require m7', () => {
  // Pure A minor triad {A, C, E} = [9, 0, 4] (NO G / m7 present)
  const amIds = resolveAcceptedGripIdentities({
    primaryRoot: 'A',
    primaryQuality: 'm',
    soundingPitchClasses: [9, 0, 4],
    bassRootNote: null
  });
  assert.equal(validateGripChordAnswer('Am', amIds).isCorrect, true);
  assert.equal(validateGripChordAnswer('A m', amIds).isCorrect, true);
  assert.equal(
    validateGripChordAnswer('Am7', amIds).isCorrect,
    false,
    'Pure Am triad without G must NOT require or match Am7'
  );
  assert.equal(
    validateGripChordAnswer('C6', amIds).isCorrect,
    false,
    'Pure Am triad without G must NOT match C6'
  );

  // Even if somehow passed primaryQuality='6' with only [0, 4, 9] and no 5th, safety net accepts Am and blocks m7
  const threeNoteSafeguard = resolveAcceptedGripIdentities({
    primaryRoot: 'C',
    primaryQuality: '6',
    soundingPitchClasses: [0, 4, 9],
    bassRootNote: null
  });
  assert.equal(validateGripChordAnswer('Am', threeNoteSafeguard).isCorrect, true);
  assert.equal(validateGripChordAnswer('Am7', threeNoteSafeguard).isCorrect, false);

  // Full 4-note C6 {C, E, G, A} still accepts both C6 and Am7
  const fullC6Ids = resolveAcceptedGripIdentities({
    primaryRoot: 'C',
    primaryQuality: '6',
    soundingPitchClasses: [0, 4, 7, 9],
    bassRootNote: null
  });
  assert.equal(validateGripChordAnswer('C6', fullC6Ids).isCorrect, true);
  assert.equal(validateGripChordAnswer('Am7', fullC6Ids).isCorrect, true);

  // Pure diminished triad {A, C, Eb} accepts Adim and not Am7b5
  const aDimIds = resolveAcceptedGripIdentities({
    primaryRoot: 'A',
    primaryQuality: 'dim',
    soundingPitchClasses: [9, 0, 3],
    bassRootNote: null
  });
  assert.equal(validateGripChordAnswer('Adim', aDimIds).isCorrect, true);
  assert.equal(validateGripChordAnswer('Am7b5', aDimIds).isCorrect, false);

  // Scan actual Grip Chord ID candidate generation across E9, C6, and U12 (difficulties 1, 2, 3)
  const necks = [
    { name: 'e9' as const, psg: new PedalSteelGuitar(DEFAULT_E9_COPEDENT, E9_EXCLUSIVITY) },
    { name: 'c6' as const, psg: new PedalSteelGuitar(DEFAULT_C6_COPEDENT, C6_EXCLUSIVITY) },
    { name: 'u12' as const, psg: new PedalSteelGuitar(DEFAULT_U12_COPEDENT, U12_EXCLUSIVITY) }
  ];

  for (const neck of necks) {
    for (const diff of [1, 2, 3] as const) {
      const cands = generateGripChordIdCandidates({
        psg: neck.psg,
        currentNeck: neck.name,
        difficulty: diff,
        maxFret: 12
      });
      for (const c of cands) {
        if (c.bassRootNote) continue;
        const pcs = Array.from(
          new Set(
            c.stringIndices
              .map(sIdx => c.grip.notesData?.[sIdx]?.note?.getPitchClass())
              .filter((pc): pc is number => typeof pc === 'number')
          )
        );
        if (pcs.length !== 3) continue;
        // Check if pcs form an exact minor triad [0, 3, 7] from some root
        const minorRoot = pcs.find(r => {
          const rel = new Set(pcs.map(p => (((p - r) % 12) + 12) % 12));
          return rel.has(0) && rel.has(3) && rel.has(7);
        });
        if (minorRoot !== undefined) {
          const minorSymbol = `${spellPitchClassForKey(minorRoot, c.targetRoot, 'm')}m`;
          assert.equal(
            validateGripChordAnswer(minorSymbol, c.acceptedIdentities).isCorrect,
            true,
            `3-pc minor triad grip on ${neck.name} Lv${diff} (${c.signatureKey}) must accept ${minorSymbol} instead of only ${c.targetDisplaySymbol}`
          );
          assert.notEqual(
            c.targetQuality,
            '6',
            `3-pc minor triad grip (${c.signatureKey}) must not be labeled as 6th chord`
          );
          assert.notEqual(
            c.targetQuality,
            'm7',
            `3-pc minor triad grip (${c.signatureKey}) must not be labeled as m7 chord`
          );
        }
      }
    }
  }
});

test('Intelligent key-aware sharp/flat enharmonic spelling across keys, roots, and generated questions', () => {
  // Key signatures: Flats vs Sharps
  assert.equal(isSmartFlatKey('Ab', 'Maj'), true);
  assert.equal(isSmartFlatKey('Bb', 'Maj'), true);
  assert.equal(isSmartFlatKey('Eb', 'Maj'), true);
  assert.equal(isSmartFlatKey('Db', 'Maj'), true);
  assert.equal(isSmartFlatKey('Gb', 'Maj'), true);
  assert.equal(isSmartFlatKey('F', 'Maj'), true);

  assert.equal(isSmartFlatKey('C', 'm'), true);
  assert.equal(isSmartFlatKey('G', 'm'), true);
  assert.equal(isSmartFlatKey('D', 'm'), true);
  assert.equal(isSmartFlatKey('F', 'm'), true);
  assert.equal(isSmartFlatKey('Bb', 'm'), true);
  assert.equal(isSmartFlatKey('Eb', 'm'), true);

  assert.equal(isSmartFlatKey('E', 'Maj'), false);
  assert.equal(isSmartFlatKey('A', 'Maj'), false);
  assert.equal(isSmartFlatKey('D', 'Maj'), false);
  assert.equal(isSmartFlatKey('G', 'Maj'), false);
  assert.equal(isSmartFlatKey('B', 'Maj'), false);
  assert.equal(isSmartFlatKey('F#', 'Maj'), false);
  assert.equal(isSmartFlatKey('C#', 'm'), false);
  assert.equal(isSmartFlatKey('F#', 'm'), false);
  assert.equal(isSmartFlatKey('G#', 'm'), false);

  // Unnatural keys normalized cleanly (never A#, D#, G# major)
  assert.equal(normalizeCanonicalRoot('A#', 'Maj'), 'Bb');
  assert.equal(normalizeCanonicalRoot('D#', 'Maj'), 'Eb');
  assert.equal(normalizeCanonicalRoot('G#', 'Maj'), 'Ab');
  assert.equal(normalizeCanonicalRoot('C#', 'Maj'), 'Db');
  assert.equal(normalizeCanonicalRoot('C#', 'm'), 'C#');
  assert.equal(normalizeCanonicalRoot('G#', 'm'), 'G#');
  assert.equal(normalizeCanonicalRoot('Ab', 'm'), 'Ab');

  // Cycle of 5ths sequence uses flats (Bb, Eb, Ab, Db, Gb), zero A#/D#/G#
  for (const k of ROOT_MOTION_SEQUENCES.cycle_of_5ths) {
    assert.ok(!['A#', 'D#', 'G#', 'C#'].includes(k), `cycle_of_5ths must not contain ${k}`);
  }

  // Ab key context produces zero '#' in cadences or scale-degree prompts/explanations
  const psg = new PedalSteelGuitar(DEFAULT_E9_COPEDENT, E9_EXCLUSIVITY);
  const abEarQs = buildSessionQuestionQueue(25, {
    psg,
    currentNeck: 'e9',
    allowedMods: ['ear-scale-degree', 'ear-cadence'],
    maxFret: 12,
    earTonicKey: 'Ab'
  });
  const abSpecific = abEarQs.filter(q => q.prompt.includes('Key of Ab'));
  assert.ok(abSpecific.length >= 2, 'Should generate >= 2 Key of Ab questions when earTonicKey is Ab');
  for (const q of abSpecific) {
    assert.equal(q.preferFlats, true);
    assert.ok(!/[A-G]#/.test(q.prompt), `Prompt in Ab must not contain sharp notes: ${q.prompt}`);
    assert.ok(
      !/[A-G]#/.test(q.explanation),
      `Explanation in Ab must not contain sharp notes: ${q.explanation}`
    );
  }
  // Across ALL generated ear questions, flat-key questions use flats and zero unnatural A#/D#/G# appear
  for (const q of abEarQs) {
    assert.ok(!q.prompt.includes('A#') && !q.prompt.includes('D#') && !q.prompt.includes('G#'));
    if (/\bKey of (F|Bb|Eb|Ab|Db|Gb)(?![#\w])/.test(q.prompt)) {
      assert.equal(q.preferFlats, true);
      assert.ok(
        !/[A-G]#/.test(q.explanation),
        `Flat-key question leaked sharp note: ${q.explanation}`
      );
    }
  }
});

test('Daily ~20m XP quota, 6-month level curve, legacy migration, and 5 independent tracks', () => {
  assert.equal(DEFAULT_DAILY_XP_GOAL, 1500);
  const maxRank = CONSERVATORY_RANKS[CONSERVATORY_RANKS.length - 1];
  assert.equal(maxRank.level, 12);
  assert.equal(maxRank.minXp, 270000); // 180 days * 1,500 XP/day = ~6 months
  assert.equal(getRankForXp(269999).level, 11);
  assert.equal(getRankForXp(270000).level, 12);

  assert.equal(normalizeDailyXpGoal(50), 750);
  assert.equal(normalizeDailyXpGoal(100), 1500);
  assert.equal(normalizeDailyXpGoal(150), 2250);

  let prof = createDefaultGamificationProfile();
  prof = recordPracticeActivityForDate(prof, 1500, '2026-12-01', 'c6');
  assert.equal(getTrackProgress(prof, 'c6').dailyXpEarned, 1500);
  assert.equal(getTrackProgress(prof, 'c6').totalXp, 1500);
  assert.equal(getTrackProgress(prof, 'e9').dailyXpEarned, 0);
  assert.equal(getTrackProgress(prof, 'u12').dailyXpEarned, 0);
  assert.equal(getTrackProgress(prof, 'lap').dailyXpEarned, 0);
  assert.equal(getTrackProgress(prof, 'ear').dailyXpEarned, 0);

  prof = setTrackDailyXpGoal(prof, 'u12', 2250);
  assert.equal(getTrackProgress(prof, 'u12').dailyXpGoal, 2250);
  assert.equal(getTrackProgress(prof, 'c6').dailyXpGoal, 1500);
});
