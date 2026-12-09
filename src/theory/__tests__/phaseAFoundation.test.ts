import test from 'node:test';
import assert from 'node:assert/strict';

import {
  canRevealSymbolicAnswer,
  createDefaultPedagogicalOsState,
  evaluateCognitiveLoadGuardrail,
  isTonicGroundedForKey,
  recordAudioPriming,
  shouldArchiveToCokerVault
} from '../pedagogicalOsKernel';
import {
  buildTierTestOutChallenge,
  computeDegreeProgress,
  getCourseAccessStatus,
  getCoursesForTier,
  gradeTierTestOutChallenge,
  MM_COURSES,
  MM_TIERS,
  MmCourseId,
  MmTierId,
  TOTAL_MM_CREDITS
} from '../mmDegreeCurriculumGraph';
import {
  createDefaultMasteryState,
  getConservatoryRankStatus,
  markCourseCompleted,
  recordConceptKeyAttempt,
  recordTierTestOutPass,
  toggleOpenSandboxMode
} from '../../classroom/masteryLedger';
import { CONSERVATORY_RANKS } from '../../utils/trainerGamificationEngine';

test('MM degree totals exactly 149 credits across all 5 tiers and 26 courses (v2 canon)', () => {
  assert.equal(TOTAL_MM_CREDITS, 149);
  assert.equal(MM_TIERS.length, 5);
  assert.equal(MM_COURSES.length, 26);

  const sumTiers = MM_TIERS.reduce((acc, t) => acc + t.totalCredits, 0);
  const sumCourses = MM_COURSES.reduce((acc, c) => acc + c.credits, 0);

  assert.equal(sumTiers, 149);
  assert.equal(sumCourses, 149);

  for (const tier of MM_TIERS) {
    const tierCourseSum = getCoursesForTier(tier.id).reduce((acc, c) => acc + c.credits, 0);
    assert.equal(tierCourseSum, tier.totalCredits);
  }
});

test('MM course prerequisite graph is a valid cycle-free DAG across ascending tiers', () => {
  const byId = new Map(MM_COURSES.map(c => [c.id, c]));

  for (const course of MM_COURSES) {
    for (const preId of course.prerequisites) {
      const pre = byId.get(preId);
      assert.ok(pre, `Prerequisite ${preId} of ${course.id} must exist`);
      assert.ok(
        pre.tier <= course.tier,
        `Prerequisite ${pre.id} (Tier ${pre.tier}) cannot sit in higher tier than ${course.id} (Tier ${course.tier})`
      );
      assert.notEqual(pre.id, course.id);
    }
  }

  // DFS cycle detection
  const visiting = new Set<MmCourseId>();
  const visited = new Set<MmCourseId>();
  const visit = (id: MmCourseId) => {
    if (visited.has(id)) return;
    assert.ok(!visiting.has(id), `Cycle detected at course ${id}`);
    visiting.add(id);
    const node = byId.get(id)!;
    for (const pre of node.prerequisites) visit(pre);
    visiting.delete(id);
    visited.add(id);
  };
  for (const c of MM_COURSES) visit(c.id);
  assert.equal(visited.size, MM_COURSES.length);
});

test('Open Sandbox allows immediate Tier 4 exploration while keeping prerequisites & strict gating accurate', () => {
  const sandboxAccess = getCourseAccessStatus('THEO_601', [], true);
  assert.equal(sandboxAccess.explorable, true);
  assert.equal(sandboxAccess.prerequisitesMet, false);
  assert.equal(sandboxAccess.completed, false);
  assert.deepEqual(sandboxAccess.missingPrerequisites, ['THEO_402', 'THEO_302']);

  const strictLocked = getCourseAccessStatus('THEO_601', [], false);
  assert.equal(strictLocked.explorable, false);
  assert.equal(strictLocked.prerequisitesMet, false);

  const strictUnlocked = getCourseAccessStatus('THEO_601', ['THEO_402', 'THEO_302'], false);
  assert.equal(strictUnlocked.explorable, true);
  assert.equal(strictUnlocked.prerequisitesMet, true);
  assert.equal(strictUnlocked.missingPrerequisites.length, 0);
});

test('Tier Test-Out Challenges have 5 questions per tier and enforce >= 80% threshold', () => {
  const tierIds: MmTierId[] = [0, 1, 2, 3, 4];
  for (const tierId of tierIds) {
    const qs = buildTierTestOutChallenge(tierId);
    assert.equal(qs.length, 5, `Tier ${tierId} should have 5 test-out questions`);

    // 3/5 (60%) must fail
    const failingAnswers: Record<string, number> = {};
    qs.forEach((q, idx) => {
      failingAnswers[q.id] = idx < 3 ? q.correctIndex : (q.correctIndex + 1) % 4;
    });
    const failRes = gradeTierTestOutChallenge(tierId, failingAnswers);
    assert.equal(failRes.score, 3);
    assert.equal(failRes.pct, 60);
    assert.equal(failRes.passed, false);

    // 4/5 (80%) must pass
    const passingAnswers: Record<string, number> = {};
    qs.forEach((q, idx) => {
      passingAnswers[q.id] = idx < 4 ? q.correctIndex : (q.correctIndex + 1) % 4;
    });
    const passRes = gradeTierTestOutChallenge(tierId, passingAnswers);
    assert.equal(passRes.score, 4);
    assert.equal(passRes.pct, 80);
    assert.equal(passRes.passed, true);
  }
});

test('masteryLedger recordTierTestOutPass unlocks courses, credits, downstream prereqs & awards 1200 XP once', () => {
  let state = createDefaultMasteryState();
  assert.equal(state.openSandboxMode, true);

  state = toggleOpenSandboxMode(state);
  assert.equal(state.openSandboxMode, false);

  const tier0Courses = getCoursesForTier(0).map(c => c.id);
  state = recordTierTestOutPass(state, 0, tier0Courses, 1_700_000_000_000);

  assert.deepEqual(state.testedOutTiers, [0]);
  assert.equal(state.totalXp, 1200);
  const progress = computeDegreeProgress(state.completedCourseIds, state.testedOutTiers);
  assert.equal(progress.earnedCredits, 15);
  assert.equal(progress.tierSummaries[0].isTestedOut, true);
  assert.equal(progress.tierSummaries[0].isComplete, true);

  // Downstream Tier 1 course (THEO_201 requires THEO_101) is now unlocked even in strict mode!
  const tier1Access = getCourseAccessStatus('THEO_201', state.completedCourseIds, state.openSandboxMode);
  assert.equal(tier1Access.prerequisitesMet, true);
  assert.equal(tier1Access.explorable, true);

  // Idempotent on repeat pass (no XP farming)
  state = recordTierTestOutPass(state, 0, tier0Courses, 1_700_000_000_000);
  assert.equal(state.totalXp, 1200);

  // Manual course completion grants credit + XP once
  state = markCourseCompleted(state, 'THEO_201', 300, 1_700_000_000_000);
  assert.equal(state.totalXp, 1500);
  state = markCourseCompleted(state, 'THEO_201', 300, 1_700_000_000_000);
  assert.equal(state.totalXp, 1500);
});

test('pedagogicalOsKernel enforces Sound-Before-Symbol, Tonic-First, Ericsson ceiling & Coker Vault', () => {
  let os = createDefaultPedagogicalOsState();
  assert.equal(os.openSandboxMode, true);

  // Open Sandbox allows preview with reminder before audition
  const sandboxReveal = canRevealSymbolicAnswer(os, 'barry_harris_maj6dim');
  assert.equal(sandboxReveal.allowed, true);
  assert.equal(sandboxReveal.viaSandbox, true);

  // Strict mode locks until auditioned
  os = { ...os, openSandboxMode: false };
  const lockedReveal = canRevealSymbolicAnswer(os, 'barry_harris_maj6dim');
  assert.equal(lockedReveal.allowed, false);

  // Auditioning with key grounds ear & unlocks cleanly
  os = recordAudioPriming(os, 'barry_harris_maj6dim', 'Eb');
  assert.equal(isTonicGroundedForKey(os, 'Eb'), true);
  assert.equal(isTonicGroundedForKey(os, 'F#'), false);
  const unlockedReveal = canRevealSymbolicAnswer(os, 'barry_harris_maj6dim');
  assert.equal(unlockedReveal.allowed, true);
  assert.equal(unlockedReveal.viaSandbox, false);

  // Ericsson Cognitive Load Guardrail
  assert.equal(evaluateCognitiveLoadGuardrail(20, 45).status, 'optimal');
  assert.equal(evaluateCognitiveLoadGuardrail(38, 45).status, 'approaching_limit');
  const restCheck = evaluateCognitiveLoadGuardrail(46, 60);
  assert.equal(restCheck.status, 'rest_recommended');
  assert.equal(restCheck.recommendedBreakMin, 5);

  // Coker Vault criteria + masteryLedger integration
  assert.equal(shouldArchiveToCokerVault({ ewmaAccuracy: 0.92, cleanSessions: 3, attempts: 3 }), false);
  assert.equal(shouldArchiveToCokerVault({ ewmaAccuracy: 0.95, cleanSessions: 4, attempts: 4 }), true);

  let state = createDefaultMasteryState();
  for (let i = 0; i < 4; i++) {
    state = recordConceptKeyAttempt(state, {
      conceptId: 'satb_cadence',
      tier: 4,
      keyCenter: 'C',
      isCorrect: true,
      nowMs: 1_700_000_000_000 + i * 60_000
    });
  }
  assert.ok(state.cokerVaultConceptIds.includes('satb_cadence::C'));
  assert.equal(state.totalXp, 200);
});

test('getConservatoryRankStatus accurately maps XP thresholds across CONSERVATORY_RANKS', () => {
  const start = getConservatoryRankStatus(0);
  assert.equal(start.level, 1);
  assert.equal(start.title, CONSERVATORY_RANKS[0].title);
  assert.equal(start.isMaxRank, false);

  const mid = getConservatoryRankStatus(36000);
  assert.equal(mid.level, 5);
  assert.equal(mid.title, 'Copedent Mechanic');
  assert.equal(mid.progressPct, 0);

  const maxRank = getConservatoryRankStatus(300000);
  assert.equal(maxRank.level, 12);
  assert.equal(maxRank.title, 'Grand Luthier Laureate');
  assert.equal(maxRank.progressPct, 100);
  assert.equal(maxRank.isMaxRank, true);
});
