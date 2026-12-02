// ============================================================================
// PEDALGOGUE CONSERVATORY GAMIFICATION & ADAPTIVE SRS WEAK-SPOT ENGINE
// ============================================================================

import { computeStreakMultiplier } from './earTrainingCurriculumEngine';
import { mirrorStudioStorageToIdb } from './studioBackupAndIdb';

export const STORAGE_KEY_GAMIFICATION = 'pedalgogue_trainer_gamification_v1';

export type WeakSpotCategory = 'applied' | 'ear';

export interface ConfusionPairRecord {
  pairKey: string;
  category: WeakSpotCategory;
  moduleOrEngine: string;
  targetKey: string;
  targetLabel: string;
  chosenLabel: string;
  count: number;
  lastSeenAt: number;
}

export interface WeakSpotRecord {
  key: string;
  category: WeakSpotCategory;
  moduleOrEngine: string;
  label: string;
  attempts: number;
  misses: number;
  recentMissStreak: number;
  avgLatencyMs: number;
  lastSeenAt: number;
  masteryScore: number; // 0..100
  stabilityHours?: number; // FSRS memory half-life stability in hours
  nextDueAtMs?: number;
  confusedWith?: Record<string, number>;
}

export interface TrainerGamificationProfile {
  totalXp: number;
  dailyXpEarned: number;
  dailyXpGoal: 50 | 100 | 150;
  lastPracticeDateISO: string | null;
  currentDayStreak: number;
  bestDayStreak: number;
  streakFreezes: number; // max 2
  totalQuestionsAnswered: number;
  totalCorrect: number;
  bestComboStreak: number;
  flawlessRoundsCount: number;
  weakSpots: Record<string, WeakSpotRecord>;
  confusionPairs?: Record<string, ConfusionPairRecord>;
}

export interface ConservatoryRankSpec {
  level: number;
  title: string;
  minXp: number;
}

export const CONSERVATORY_RANKS: ConservatoryRankSpec[] = [
  { level: 1, title: 'Bench Apprentice', minXp: 0 },
  { level: 2, title: 'Bar Initiate', minXp: 250 },
  { level: 3, title: 'Fretboard Scout', minXp: 600 },
  { level: 4, title: 'Pocket Navigator', minXp: 1200 },
  { level: 5, title: 'Copedent Mechanic', minXp: 2000 },
  { level: 6, title: 'Voice-Leading Artisan', minXp: 3200 },
  { level: 7, title: 'Harmonic Ear Adept', minXp: 4800 },
  { level: 8, title: 'Nashville Sideman', minXp: 7000 },
  { level: 9, title: 'A-Team First Call', minXp: 10000 },
  { level: 10, title: 'Universal Virtuoso', minXp: 14000 },
  { level: 11, title: 'Hall of Fame Steelman', minXp: 19000 },
  { level: 12, title: 'Grand Luthier Laureate', minXp: 25000 }
];

export interface ConservatoryRankStatus {
  level: number;
  title: string;
  currentFloorXp: number;
  nextCeilingXp: number;
  progressPct: number;
  isMaxRank: boolean;
}

export function createDefaultGamificationProfile(): TrainerGamificationProfile {
  return {
    totalXp: 0,
    dailyXpEarned: 0,
    dailyXpGoal: 100,
    lastPracticeDateISO: null,
    currentDayStreak: 0,
    bestDayStreak: 0,
    streakFreezes: 1,
    totalQuestionsAnswered: 0,
    totalCorrect: 0,
    bestComboStreak: 0,
    flawlessRoundsCount: 0,
    weakSpots: {},
    confusionPairs: {}
  };
}

/**
 * FSRS-style exponential memory retrievability curve (`0..1`) combining stability hours and elapsed time.
 */
export function computeConceptRetrievability(
  record: Pick<WeakSpotRecord, 'lastSeenAt' | 'stabilityHours'>,
  nowMs: number = Date.now()
): number {
  const stability = Math.max(1, record.stabilityHours ?? 6);
  const elapsedHours = Math.max(0, (nowMs - (record.lastSeenAt || nowMs)) / 3600000);
  const retrievability = Math.pow(0.9, elapsedHours / stability);
  return Math.max(0.05, Math.min(1, Number(retrievability.toFixed(3))));
}

export function getRankForXp(totalXp: number): ConservatoryRankStatus {
  const safeXp = Math.max(0, Math.floor(totalXp || 0));
  let rankIdx = 0;
  for (let i = CONSERVATORY_RANKS.length - 1; i >= 0; i--) {
    if (safeXp >= CONSERVATORY_RANKS[i].minXp) {
      rankIdx = i;
      break;
    }
  }
  const current = CONSERVATORY_RANKS[rankIdx];
  const next = CONSERVATORY_RANKS[rankIdx + 1] || null;
  if (!next) {
    return {
      level: current.level,
      title: current.title,
      currentFloorXp: current.minXp,
      nextCeilingXp: current.minXp,
      progressPct: 100,
      isMaxRank: true
    };
  }
  const span = Math.max(1, next.minXp - current.minXp);
  const progressPct = Math.min(100, Math.max(0, Math.round(((safeXp - current.minXp) / span) * 100)));
  return {
    level: current.level,
    title: current.title,
    currentFloorXp: current.minXp,
    nextCeilingXp: next.minXp,
    progressPct,
    isMaxRank: false
  };
}

export interface QuestionXpBreakdown {
  totalXp: number;
  baseXp: number;
  comboBonusXp: number;
  speedBonusXp: number;
  multiplier: 1 | 2 | 4 | 8;
  speedTier: 'lightning' | 'fast' | 'steady' | 'miss';
}

export function computeQuestionXpGain(params: {
  isCorrect: boolean;
  streakAfterAnswer: number;
  responseLatencySec: number;
  targetFastSec?: number;
  isWeakSpotRemediation?: boolean;
}): QuestionXpBreakdown {
  const {
    isCorrect,
    streakAfterAnswer,
    responseLatencySec,
    targetFastSec = 2.0,
    isWeakSpotRemediation = false
  } = params;

  if (!isCorrect) {
    return {
      totalXp: 2,
      baseXp: 2,
      comboBonusXp: 0,
      speedBonusXp: 0,
      multiplier: 1,
      speedTier: 'miss'
    };
  }

  const baseXp = 10;
  const multiplier = computeStreakMultiplier(Math.max(0, streakAfterAnswer));
  const multiplied = baseXp * multiplier;
  const comboBonusXp = multiplied - baseXp;
  const safeLatency = Math.max(0.1, responseLatencySec || 0.1);
  let speedBonusXp = 0;
  let speedTier: QuestionXpBreakdown['speedTier'] = 'steady';
  if (safeLatency <= targetFastSec) {
    speedBonusXp = 6;
    speedTier = 'lightning';
  } else if (safeLatency <= targetFastSec * 1.6) {
    speedBonusXp = 3;
    speedTier = 'fast';
  }

  const rawTotal = multiplied + speedBonusXp;
  const totalXp = isWeakSpotRemediation ? Math.round(rawTotal * 1.5) : rawTotal;

  return {
    totalXp,
    baseXp,
    comboBonusXp,
    speedBonusXp,
    multiplier,
    speedTier
  };
}

export function computeRoundCompletionBonusXp(
  stars: 0 | 1 | 2 | 3 | 4 | 5,
  _totalQuestions?: number
): number {
  if (stars === 5) return 60;
  if (stars === 4) return 40;
  if (stars === 3) return 25;
  if (stars >= 1) return 10;
  return 0;
}

function toDayString(nowISO: string): string {
  const trimmed = (nowISO || '').trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
    return trimmed.slice(0, 10);
  }
  const d = new Date(trimmed || Date.now());
  if (Number.isNaN(d.getTime())) {
    return new Date().toISOString().slice(0, 10);
  }
  return d.toISOString().slice(0, 10);
}

function calendarDaysBetween(earlierDayISO: string, laterDayISO: string): number {
  const t1 = Date.parse(`${earlierDayISO}T00:00:00Z`);
  const t2 = Date.parse(`${laterDayISO}T00:00:00Z`);
  if (!Number.isFinite(t1) || !Number.isFinite(t2)) return 0;
  return Math.round((t2 - t1) / 86400000);
}

export function recordPracticeActivityForDate(
  profile: TrainerGamificationProfile,
  xpGained: number,
  nowISO: string = new Date().toISOString()
): TrainerGamificationProfile {
  const todayISO = toDayString(nowISO);
  const prevDayISO = profile.lastPracticeDateISO ? toDayString(profile.lastPracticeDateISO) : null;
  const safeXp = Math.max(0, Math.round(xpGained || 0));

  let nextDailyXp = profile.dailyXpEarned;
  let nextStreak = profile.currentDayStreak;
  let nextFreezes = profile.streakFreezes;
  const prevDailyXp = prevDayISO === todayISO ? profile.dailyXpEarned : 0;

  if (!prevDayISO) {
    nextDailyXp = safeXp;
    nextStreak = safeXp > 0 ? 1 : profile.currentDayStreak;
  } else if (prevDayISO === todayISO) {
    nextDailyXp = profile.dailyXpEarned + safeXp;
    if (nextStreak === 0 && safeXp > 0) nextStreak = 1;
  } else {
    const gapDays = calendarDaysBetween(prevDayISO, todayISO);
    nextDailyXp = safeXp;
    if (gapDays === 1) {
      nextStreak = Math.max(1, profile.currentDayStreak + 1);
    } else if (gapDays === 2 && profile.currentDayStreak > 0 && nextFreezes >= 1) {
      // Automatically spend 1 streak freeze to protect a 1-day gap
      nextFreezes = nextFreezes - 1;
      nextStreak = profile.currentDayStreak + 1;
    } else if (gapDays > 0) {
      nextStreak = safeXp > 0 ? 1 : 0;
    }
  }

  // Award +1 streak freeze (up to max 2) when crossing the Daily XP Goal today
  if (prevDailyXp < profile.dailyXpGoal && nextDailyXp >= profile.dailyXpGoal) {
    nextFreezes = Math.min(2, nextFreezes + 1);
  }

  return {
    ...profile,
    totalXp: profile.totalXp + safeXp,
    dailyXpEarned: nextDailyXp,
    lastPracticeDateISO: todayISO,
    currentDayStreak: nextStreak,
    bestDayStreak: Math.max(profile.bestDayStreak, nextStreak),
    streakFreezes: nextFreezes
  };
}

export function recordConceptAttempt(
  profile: TrainerGamificationProfile,
  params: {
    key: string;
    category: WeakSpotCategory;
    moduleOrEngine: string;
    label: string;
    isCorrect: boolean;
    latencyMs: number;
    nowMs?: number;
    chosenWrongAnswer?: string;
  }
): TrainerGamificationProfile {
  const {
    key,
    category,
    moduleOrEngine,
    label,
    isCorrect,
    latencyMs,
    nowMs = Date.now(),
    chosenWrongAnswer
  } = params;

  const cleanKey = (key || '').trim();
  if (!cleanKey) return profile;

  const existing = profile.weakSpots[cleanKey];
  const prevAttempts = existing?.attempts ?? 0;
  const prevMisses = existing?.misses ?? 0;
  const prevMastery = existing?.masteryScore ?? 65;
  const prevAvgLatency = existing?.avgLatencyMs ?? latencyMs;
  const prevStability = existing?.stabilityHours ?? 6;

  const nextAttempts = prevAttempts + 1;
  const nextMisses = isCorrect ? prevMisses : prevMisses + 1;
  const nextMissStreak = isCorrect ? 0 : (existing?.recentMissStreak ?? 0) + 1;
  const nextAvgLatency =
    prevAttempts === 0
      ? Math.max(100, Math.round(latencyMs))
      : Math.round((prevAvgLatency * prevAttempts + Math.max(100, latencyMs)) / nextAttempts);

  const delta = isCorrect ? (latencyMs <= 2200 ? 14 : latencyMs <= 4800 ? 10 : 7) : -22;
  const nextMastery = Math.min(100, Math.max(0, prevMastery + delta));

  // FSRS stability adaptation: fast automatic hits expand half-life sharply; slow or wrong answers reset stability
  const nextStability = !isCorrect
    ? 3
    : latencyMs <= 2200
    ? Math.min(720, Number((prevStability * 2.4).toFixed(1)))
    : latencyMs <= 4800
    ? Math.min(720, Number((prevStability * 1.65).toFixed(1)))
    : Math.min(720, Number((prevStability * 1.25).toFixed(1)));
  const nextDueAtMs = nowMs + nextStability * 3600000;

  const nextConfusedWith = { ...(existing?.confusedWith || {}) };
  const nextConfusionPairs: Record<string, ConfusionPairRecord> = { ...(profile.confusionPairs || {}) };
  const cleanWrong = (chosenWrongAnswer || '').trim();
  const cleanTargetLabel = label || existing?.label || cleanKey;

  if (!isCorrect && cleanWrong && cleanWrong !== cleanTargetLabel) {
    nextConfusedWith[cleanWrong] = (nextConfusedWith[cleanWrong] || 0) + 1;
    const pairKey = `${moduleOrEngine}::${cleanKey}::vs::${cleanWrong}`;
    const prevPair = nextConfusionPairs[pairKey];
    nextConfusionPairs[pairKey] = {
      pairKey,
      category,
      moduleOrEngine,
      targetKey: cleanKey,
      targetLabel: cleanTargetLabel,
      chosenLabel: cleanWrong,
      count: (prevPair?.count || 0) + 1,
      lastSeenAt: nowMs
    };
  }

  return {
    ...profile,
    totalQuestionsAnswered: profile.totalQuestionsAnswered + 1,
    totalCorrect: profile.totalCorrect + (isCorrect ? 1 : 0),
    weakSpots: {
      ...profile.weakSpots,
      [cleanKey]: {
        key: cleanKey,
        category,
        moduleOrEngine,
        label: cleanTargetLabel,
        attempts: nextAttempts,
        misses: nextMisses,
        recentMissStreak: nextMissStreak,
        avgLatencyMs: nextAvgLatency,
        lastSeenAt: nowMs,
        masteryScore: nextMastery,
        stabilityHours: nextStability,
        nextDueAtMs,
        confusedWith: nextConfusedWith
      }
    },
    confusionPairs: nextConfusionPairs
  };
}

export function getTopConfusionPairs(
  profile: TrainerGamificationProfile,
  limit = 5
): ConfusionPairRecord[] {
  return Object.values(profile.confusionPairs || {})
    .filter(p => p.count > 0)
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return b.lastSeenAt - a.lastSeenAt;
    })
    .slice(0, limit);
}

export function getActiveWeakSpots(
  profile: TrainerGamificationProfile,
  filterCategory?: WeakSpotCategory,
  nowMs: number = Date.now()
): WeakSpotRecord[] {
  return Object.values(profile.weakSpots || {})
    .filter(item => {
      if (filterCategory && item.category !== filterCategory) return false;
      const retrievability = computeConceptRetrievability(item, nowMs);
      return (item.misses > 0 && item.masteryScore < 72) || (item.attempts >= 2 && retrievability < 0.78);
    })
    .sort((a, b) => {
      if (a.masteryScore !== b.masteryScore) return a.masteryScore - b.masteryScore;
      const retA = computeConceptRetrievability(a, nowMs);
      const retB = computeConceptRetrievability(b, nowMs);
      if (retA !== retB) return retA - retB;
      if (b.recentMissStreak !== a.recentMissStreak) return b.recentMissStreak - a.recentMissStreak;
      return b.misses - a.misses;
    });
}

export function loadGamificationProfile(): TrainerGamificationProfile {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createDefaultGamificationProfile();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_GAMIFICATION);
    if (!raw) return createDefaultGamificationProfile();
    const parsed = JSON.parse(raw);
    const base = createDefaultGamificationProfile();
    const merged: TrainerGamificationProfile = {
      ...base,
      ...parsed,
      dailyXpGoal: parsed?.dailyXpGoal === 50 || parsed?.dailyXpGoal === 150 ? parsed.dailyXpGoal : 100,
      weakSpots: parsed?.weakSpots && typeof parsed.weakSpots === 'object' ? parsed.weakSpots : {},
      confusionPairs:
        parsed?.confusionPairs && typeof parsed.confusionPairs === 'object' ? parsed.confusionPairs : {}
    };
    // Reset daily counter visually if lastPracticeDateISO is not today
    const todayISO = new Date().toISOString().slice(0, 10);
    if (merged.lastPracticeDateISO && merged.lastPracticeDateISO !== todayISO) {
      merged.dailyXpEarned = 0;
    }
    return merged;
  } catch {
    return createDefaultGamificationProfile();
  }
}

export function saveGamificationProfile(profile: TrainerGamificationProfile): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY_GAMIFICATION, JSON.stringify(profile));
    void mirrorStudioStorageToIdb();
  } catch {
    // Ignore storage quota errors
  }
}

export function resetGamificationProfile(): TrainerGamificationProfile {
  const fresh = createDefaultGamificationProfile();
  saveGamificationProfile(fresh);
  return fresh;
}
