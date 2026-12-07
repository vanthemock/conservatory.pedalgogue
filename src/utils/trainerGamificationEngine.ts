// ============================================================================
// PEDALGOGUE CONSERVATORY GAMIFICATION & ADAPTIVE SRS WEAK-SPOT ENGINE
// ============================================================================

import { computeStreakMultiplier } from './earTrainingCurriculumEngine';
import { mirrorStudioStorageToIdb } from './studioBackupAndIdb';

export const STORAGE_KEY_GAMIFICATION = 'pedalgogue_trainer_gamification_v1';

export type WeakSpotCategory = 'applied' | 'ear';

export type TrainerTrackId = 'e9' | 'c6' | 'u12' | 'lap' | 'ear';

export const TRAINER_TRACK_IDS: TrainerTrackId[] = ['e9', 'c6', 'u12', 'lap', 'ear'];

export const TRAINER_TRACK_META: Record<
  TrainerTrackId,
  { id: TrainerTrackId; label: string; shortLabel: string; description: string }
> = {
  e9: { id: 'e9', label: 'E9th Neck', shortLabel: 'E9', description: 'E9th Pedal Steel Mastery' },
  c6: { id: 'c6', label: 'C6th Neck', shortLabel: 'C6', description: 'C6th Pedal Steel Mastery' },
  u12: { id: 'u12', label: 'U12 Universal', shortLabel: 'U12', description: 'U12 Universal Neck Mastery' },
  lap: { id: 'lap', label: 'Lap Steel', shortLabel: 'LAP', description: 'Lap Steel Mastery' },
  ear: { id: 'ear', label: 'Ear Training', shortLabel: 'EAR', description: 'Ear Training Conservatory Track' }
};

export type DailyXpGoalPreset = 750 | 1500 | 2250;

export const DEFAULT_DAILY_XP_GOAL: DailyXpGoalPreset = 1500;

export const DAILY_XP_GOAL_PRESETS: Array<{
  xp: DailyXpGoalPreset;
  approxMinutes: number;
  label: string;
}> = [
  { xp: 750, approxMinutes: 10, label: '10m · Light' },
  { xp: 1500, approxMinutes: 20, label: '20m · Standard' },
  { xp: 2250, approxMinutes: 30, label: '30m · Intensive' }
];

export function normalizeDailyXpGoal(raw: unknown): DailyXpGoalPreset {
  if (raw === 750 || raw === 50) return 750;
  if (raw === 2250 || raw === 150) return 2250;
  if (raw === 1500 || raw === 100) return 1500;
  return DEFAULT_DAILY_XP_GOAL;
}

export function getApproxMinutesForDailyGoal(goal: DailyXpGoalPreset): number {
  const match = DAILY_XP_GOAL_PRESETS.find(p => p.xp === goal);
  return match ? match.approxMinutes : 20;
}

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

export interface TrainerTrackProgress {
  totalXp: number;
  dailyXpEarned: number;
  dailyXpGoal: DailyXpGoalPreset;
  lastPracticeDateISO: string | null;
  currentDayStreak: number;
  bestDayStreak: number;
  streakFreezes: number; // max 2
  totalQuestionsAnswered: number;
  totalCorrect: number;
  bestComboStreak: number;
  flawlessRoundsCount: number;
  weakSpots?: Record<string, WeakSpotRecord>;
  confusionPairs?: Record<string, ConfusionPairRecord>;
}

export interface TrainerGamificationProfile {
  schemaVersion?: number;
  totalXp: number;
  dailyXpEarned: number;
  dailyXpGoal: DailyXpGoalPreset;
  lastPracticeDateISO: string | null;
  currentDayStreak: number;
  bestDayStreak: number;
  streakFreezes: number; // max 2
  totalQuestionsAnswered: number;
  totalCorrect: number;
  bestComboStreak: number;
  flawlessRoundsCount: number;
  tracks: Record<TrainerTrackId, TrainerTrackProgress>;
  weakSpots: Record<string, WeakSpotRecord>;
  confusionPairs?: Record<string, ConfusionPairRecord>;
}

export interface ConservatoryRankSpec {
  level: number;
  title: string;
  minXp: number;
}

/**
 * Calibrated for a ~6-month (~180-day) progression path at the Standard ~20 min/day quota (1,500 XP/day = 270,000 XP).
 */
export const CONSERVATORY_RANKS: ConservatoryRankSpec[] = [
  { level: 1, title: 'Bench Apprentice', minXp: 0 },
  { level: 2, title: 'Bar Initiate', minXp: 3000 },
  { level: 3, title: 'Fretboard Scout', minXp: 9000 },
  { level: 4, title: 'Pocket Navigator', minXp: 20000 },
  { level: 5, title: 'Copedent Mechanic', minXp: 36000 },
  { level: 6, title: 'Voice-Leading Artisan', minXp: 57000 },
  { level: 7, title: 'Harmonic Ear Adept', minXp: 84000 },
  { level: 8, title: 'Nashville Sideman', minXp: 115000 },
  { level: 9, title: 'A-Team First Call', minXp: 150000 },
  { level: 10, title: 'Universal Virtuoso', minXp: 188000 },
  { level: 11, title: 'Hall of Fame Steelman', minXp: 228000 },
  { level: 12, title: 'Grand Luthier Laureate', minXp: 270000 }
];

export interface ConservatoryRankStatus {
  level: number;
  title: string;
  currentFloorXp: number;
  nextCeilingXp: number;
  progressPct: number;
  isMaxRank: boolean;
}

export function createDefaultTrackProgress(
  dailyXpGoal: DailyXpGoalPreset = DEFAULT_DAILY_XP_GOAL
): TrainerTrackProgress {
  return {
    totalXp: 0,
    dailyXpEarned: 0,
    dailyXpGoal,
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

export function createDefaultTracksRecord(): Record<TrainerTrackId, TrainerTrackProgress> {
  return {
    e9: createDefaultTrackProgress(),
    c6: createDefaultTrackProgress(),
    u12: createDefaultTrackProgress(),
    lap: createDefaultTrackProgress(),
    ear: createDefaultTrackProgress()
  };
}

export function createDefaultGamificationProfile(): TrainerGamificationProfile {
  return {
    schemaVersion: 3,
    totalXp: 0,
    dailyXpEarned: 0,
    dailyXpGoal: DEFAULT_DAILY_XP_GOAL,
    lastPracticeDateISO: null,
    currentDayStreak: 0,
    bestDayStreak: 0,
    streakFreezes: 1,
    totalQuestionsAnswered: 0,
    totalCorrect: 0,
    bestComboStreak: 0,
    flawlessRoundsCount: 0,
    tracks: createDefaultTracksRecord(),
    weakSpots: {},
    confusionPairs: {}
  };
}

export function getTrackProgress(
  profile: TrainerGamificationProfile,
  trackId: TrainerTrackId
): TrainerTrackProgress {
  const existing = profile.tracks?.[trackId];
  if (!existing) return createDefaultTrackProgress(normalizeDailyXpGoal(profile.dailyXpGoal));
  return {
    ...createDefaultTrackProgress(),
    ...existing,
    dailyXpGoal: normalizeDailyXpGoal(existing.dailyXpGoal),
    weakSpots: existing.weakSpots && typeof existing.weakSpots === 'object' ? existing.weakSpots : {},
    confusionPairs:
      existing.confusionPairs && typeof existing.confusionPairs === 'object' ? existing.confusionPairs : {}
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

export interface DrillXpCalibration {
  baseXp: number;
  missXp: number;
  targetFastSec: number;
  maxComboMultiplier: 1 | 2 | 4 | 8;
}

const FAST_FOUNDATION_DRILLS = new Set([
  'interval_id',
  'interval_compare',
  'chord_id',
  'drone_degree',
  'ear-scale-degree',
  'ear-interval',
  'note-radar',
  'string-target'
]);

const MEDIUM_BANDSTAND_DRILLS = new Set([
  'copedent-mech',
  'grip-anatomy',
  'chord_inversion',
  'scale_id',
  'melody_over_chord',
  'pedal_squeeze_id',
  'ear-triad-inversion',
  'ear-dictation',
  'ear-nns-function',
  'ear-melody-over-chord',
  'ear-scale-melody'
]);

const DEEP_CONSERVATORY_DRILLS = new Set([
  'chord-input',
  'pedal-pivot',
  'fretboard-math',
  'book-closed-nns',
  'etude-sightread',
  'rhythmic-gears',
  'staff-sightread',
  'interval_spell',
  'chord_spell',
  'scale_spell',
  'melodic_dictation',
  'functional_harmony',
  'chord_progressions',
  'ear-cadence'
]);

/**
 * Calibrates per-question XP so ~20 minutes of focused practice averages ~1,500 XP
 * whether doing rapid Foundation Ear Training (~5-8s/Q) or deep Lv 3-4 C6 Applied Steel (~18-25s/Q).
 */
export function getXpCalibrationForDrill(params: {
  moduleOrEngine?: string;
  difficulty?: number;
  category?: WeakSpotCategory;
}): DrillXpCalibration {
  const { moduleOrEngine = '', difficulty = 1 } = params;
  const mod = moduleOrEngine.trim();

  if (mod === 'grip-chord-id' || mod === 'name-that-interval') {
    if (difficulty >= 4) {
      return { baseXp: 44, missXp: 14, targetFastSec: 11.0, maxComboMultiplier: 4 };
    }
    if (difficulty === 3) {
      return { baseXp: 38, missXp: 12, targetFastSec: 9.5, maxComboMultiplier: 4 };
    }
    return { baseXp: 22, missXp: 6, targetFastSec: 5.5, maxComboMultiplier: 4 };
  }

  if (DEEP_CONSERVATORY_DRILLS.has(mod)) {
    const diffBoost = difficulty >= 4 ? 10 : difficulty === 3 ? 6 : 0;
    return {
      baseXp: 32 + diffBoost,
      missXp: 10,
      targetFastSec: 10.0,
      maxComboMultiplier: 4
    };
  }

  if (MEDIUM_BANDSTAND_DRILLS.has(mod)) {
    const diffBoost = difficulty >= 3 ? 6 : 0;
    return {
      baseXp: 20 + diffBoost,
      missXp: 6,
      targetFastSec: 5.5,
      maxComboMultiplier: 4
    };
  }

  if (FAST_FOUNDATION_DRILLS.has(mod)) {
    const diffBoost = difficulty >= 3 ? 6 : 0;
    return {
      baseXp: 10 + diffBoost,
      missXp: 3,
      targetFastSec: 2.5,
      maxComboMultiplier: 4
    };
  }

  return { baseXp: 10, missXp: 2, targetFastSec: 2.0, maxComboMultiplier: 8 };
}

export function computeQuestionXpGain(params: {
  isCorrect: boolean;
  streakAfterAnswer: number;
  responseLatencySec: number;
  targetFastSec?: number;
  isWeakSpotRemediation?: boolean;
  moduleOrEngine?: string;
  difficulty?: number;
  category?: WeakSpotCategory;
}): QuestionXpBreakdown {
  const {
    isCorrect,
    streakAfterAnswer,
    responseLatencySec,
    targetFastSec,
    isWeakSpotRemediation = false,
    moduleOrEngine,
    difficulty,
    category
  } = params;

  const hasDrillCalib = Boolean(moduleOrEngine || difficulty !== undefined);
  const calib = hasDrillCalib
    ? getXpCalibrationForDrill({ moduleOrEngine, difficulty, category })
    : { baseXp: 10, missXp: 2, targetFastSec: 2.0, maxComboMultiplier: 8 as const };

  const effectiveTargetFast = targetFastSec ?? calib.targetFastSec;

  if (!isCorrect) {
    return {
      totalXp: calib.missXp,
      baseXp: calib.missXp,
      comboBonusXp: 0,
      speedBonusXp: 0,
      multiplier: 1,
      speedTier: 'miss'
    };
  }

  const baseXp = calib.baseXp;
  const rawMult = computeStreakMultiplier(Math.max(0, streakAfterAnswer));
  const multiplier = Math.min(calib.maxComboMultiplier, rawMult) as 1 | 2 | 4 | 8;
  const multiplied = baseXp * multiplier;
  const comboBonusXp = multiplied - baseXp;
  const safeLatency = Math.max(0.1, responseLatencySec || 0.1);
  let speedBonusXp = 0;
  let speedTier: QuestionXpBreakdown['speedTier'] = 'steady';
  if (safeLatency <= effectiveTargetFast) {
    speedBonusXp = baseXp >= 30 ? 10 : baseXp >= 18 ? 8 : 6;
    speedTier = 'lightning';
  } else if (safeLatency <= effectiveTargetFast * 1.6) {
    speedBonusXp = baseXp >= 30 ? 5 : baseXp >= 18 ? 4 : 3;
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

function computeSingleTrackActivityUpdate(
  track: TrainerTrackProgress,
  xpGained: number,
  todayISO: string
): TrainerTrackProgress {
  const prevDayISO = track.lastPracticeDateISO ? toDayString(track.lastPracticeDateISO) : null;
  const safeXp = Math.max(0, Math.round(xpGained || 0));

  let nextDailyXp = track.dailyXpEarned;
  let nextStreak = track.currentDayStreak;
  let nextFreezes = track.streakFreezes;
  const prevDailyXp = prevDayISO === todayISO ? track.dailyXpEarned : 0;

  if (!prevDayISO) {
    nextDailyXp = safeXp;
    nextStreak = safeXp > 0 ? 1 : track.currentDayStreak;
  } else if (prevDayISO === todayISO) {
    nextDailyXp = track.dailyXpEarned + safeXp;
    if (nextStreak === 0 && safeXp > 0) nextStreak = 1;
  } else {
    const gapDays = calendarDaysBetween(prevDayISO, todayISO);
    nextDailyXp = safeXp;
    if (gapDays === 1) {
      nextStreak = Math.max(1, track.currentDayStreak + 1);
    } else if (gapDays === 2 && track.currentDayStreak > 0 && nextFreezes >= 1) {
      // Automatically spend 1 streak freeze to protect a 1-day gap
      nextFreezes = nextFreezes - 1;
      nextStreak = track.currentDayStreak + 1;
    } else if (gapDays > 0) {
      nextStreak = safeXp > 0 ? 1 : 0;
    }
  }

  // Award +1 streak freeze (up to max 2) when crossing this track's Daily XP Goal today
  if (prevDailyXp < track.dailyXpGoal && nextDailyXp >= track.dailyXpGoal) {
    nextFreezes = Math.min(2, nextFreezes + 1);
  }

  return {
    ...track,
    totalXp: track.totalXp + safeXp,
    dailyXpEarned: nextDailyXp,
    lastPracticeDateISO: todayISO,
    currentDayStreak: nextStreak,
    bestDayStreak: Math.max(track.bestDayStreak, nextStreak),
    streakFreezes: nextFreezes
  };
}

function summarizeTracksIntoProfile(
  profile: TrainerGamificationProfile,
  tracks: Record<TrainerTrackId, TrainerTrackProgress>,
  primaryTrack?: TrainerTrackProgress
): TrainerGamificationProfile {
  const totalXpSum = TRAINER_TRACK_IDS.reduce((sum, id) => sum + (tracks[id]?.totalXp || 0), 0);
  const totalAnsweredSum = TRAINER_TRACK_IDS.reduce(
    (sum, id) => sum + (tracks[id]?.totalQuestionsAnswered || 0),
    0
  );
  const totalCorrectSum = TRAINER_TRACK_IDS.reduce(
    (sum, id) => sum + (tracks[id]?.totalCorrect || 0),
    0
  );
  const flawlessSum = TRAINER_TRACK_IDS.reduce(
    (sum, id) => sum + (tracks[id]?.flawlessRoundsCount || 0),
    0
  );
  const bestComboMax = TRAINER_TRACK_IDS.reduce(
    (mx, id) => Math.max(mx, tracks[id]?.bestComboStreak || 0),
    profile.bestComboStreak || 0
  );

  return {
    ...profile,
    schemaVersion: 2,
    totalXp: totalXpSum,
    dailyXpEarned: primaryTrack ? primaryTrack.dailyXpEarned : profile.dailyXpEarned,
    dailyXpGoal: primaryTrack ? primaryTrack.dailyXpGoal : profile.dailyXpGoal,
    lastPracticeDateISO: primaryTrack ? primaryTrack.lastPracticeDateISO : profile.lastPracticeDateISO,
    currentDayStreak: primaryTrack ? primaryTrack.currentDayStreak : profile.currentDayStreak,
    bestDayStreak: primaryTrack ? primaryTrack.bestDayStreak : profile.bestDayStreak,
    streakFreezes: primaryTrack ? primaryTrack.streakFreezes : profile.streakFreezes,
    totalQuestionsAnswered: Math.max(profile.totalQuestionsAnswered || 0, totalAnsweredSum),
    totalCorrect: Math.max(profile.totalCorrect || 0, totalCorrectSum),
    bestComboStreak: bestComboMax,
    flawlessRoundsCount: Math.max(profile.flawlessRoundsCount || 0, flawlessSum),
    tracks
  };
}

export function recordPracticeActivityForDate(
  profile: TrainerGamificationProfile,
  xpGained: number,
  nowISO: string = new Date().toISOString(),
  trackId: TrainerTrackId = 'e9'
): TrainerGamificationProfile {
  const todayISO = toDayString(nowISO);
  const baseTracks = profile.tracks || createDefaultTracksRecord();
  const prevTrack = getTrackProgress(profile, trackId);
  const nextTrack = computeSingleTrackActivityUpdate(prevTrack, xpGained, todayISO);
  const nextTracks: Record<TrainerTrackId, TrainerTrackProgress> = {
    ...baseTracks,
    [trackId]: nextTrack
  };

  return summarizeTracksIntoProfile(profile, nextTracks, nextTrack);
}

export function setTrackDailyXpGoal(
  profile: TrainerGamificationProfile,
  trackId: TrainerTrackId,
  goal: DailyXpGoalPreset
): TrainerGamificationProfile {
  const normalizedGoal = normalizeDailyXpGoal(goal);
  const baseTracks = profile.tracks || createDefaultTracksRecord();
  const prevTrack = getTrackProgress(profile, trackId);
  const nextTrack: TrainerTrackProgress = {
    ...prevTrack,
    dailyXpGoal: normalizedGoal
  };
  return summarizeTracksIntoProfile(
    profile,
    { ...baseTracks, [trackId]: nextTrack },
    nextTrack
  );
}

export function recordTrackStats(
  profile: TrainerGamificationProfile,
  trackId: TrainerTrackId,
  delta: {
    answered?: number;
    correct?: number;
    comboStreak?: number;
    flawlessRound?: boolean;
  }
): TrainerGamificationProfile {
  const baseTracks = profile.tracks || createDefaultTracksRecord();
  const prevTrack = getTrackProgress(profile, trackId);
  const nextTrack: TrainerTrackProgress = {
    ...prevTrack,
    totalQuestionsAnswered: prevTrack.totalQuestionsAnswered + Math.max(0, delta.answered || 0),
    totalCorrect: prevTrack.totalCorrect + Math.max(0, delta.correct || 0),
    bestComboStreak: Math.max(prevTrack.bestComboStreak, delta.comboStreak || 0),
    flawlessRoundsCount: prevTrack.flawlessRoundsCount + (delta.flawlessRound ? 1 : 0)
  };
  return summarizeTracksIntoProfile(
    profile,
    { ...baseTracks, [trackId]: nextTrack },
    nextTrack
  );
}

export function syncDailyProgressForToday(
  profile: TrainerGamificationProfile,
  todayISO: string = new Date().toISOString().slice(0, 10)
): TrainerGamificationProfile {
  const baseTracks = profile.tracks || createDefaultTracksRecord();
  const nextTracks: Record<TrainerTrackId, TrainerTrackProgress> = { ...baseTracks };
  let changed = false;

  for (const id of TRAINER_TRACK_IDS) {
    const tr = getTrackProgress(profile, id);
    if (tr.lastPracticeDateISO && tr.lastPracticeDateISO !== todayISO && tr.dailyXpEarned !== 0) {
      nextTracks[id] = { ...tr, dailyXpEarned: 0 };
      changed = true;
    } else {
      nextTracks[id] = tr;
    }
  }

  const nextDaily =
    profile.lastPracticeDateISO && profile.lastPracticeDateISO !== todayISO ? 0 : profile.dailyXpEarned;
  if (!changed && nextDaily === profile.dailyXpEarned) return profile;
  return {
    ...profile,
    dailyXpEarned: nextDaily,
    tracks: nextTracks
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
    trackId?: TrainerTrackId;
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
    chosenWrongAnswer,
    trackId
  } = params;

  const cleanKey = (key || '').trim();
  if (!cleanKey) return profile;

  const resolvedTrackId: TrainerTrackId = trackId ?? (category === 'ear' ? 'ear' : 'e9');
  const prevTrack = getTrackProgress(profile, resolvedTrackId);
  const trackWeakSpots = { ...(prevTrack.weakSpots || {}) };
  const trackConfusionPairs: Record<string, ConfusionPairRecord> = {
    ...(prevTrack.confusionPairs || {})
  };

  const existing = trackWeakSpots[cleanKey];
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
    const prevPair = trackConfusionPairs[pairKey] || nextConfusionPairs[pairKey];
    const updatedPair: ConfusionPairRecord = {
      pairKey,
      category,
      moduleOrEngine,
      targetKey: cleanKey,
      targetLabel: cleanTargetLabel,
      chosenLabel: cleanWrong,
      count: (prevPair?.count || 0) + 1,
      lastSeenAt: nowMs
    };
    trackConfusionPairs[pairKey] = updatedPair;
    nextConfusionPairs[pairKey] = updatedPair;
  }

  const updatedRecord: WeakSpotRecord = {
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
  };

  trackWeakSpots[cleanKey] = updatedRecord;

  const baseTracks = profile.tracks || createDefaultTracksRecord();
  const nextTracks: Record<TrainerTrackId, TrainerTrackProgress> = {
    ...baseTracks,
    [resolvedTrackId]: {
      ...prevTrack,
      totalQuestionsAnswered: prevTrack.totalQuestionsAnswered + 1,
      totalCorrect: prevTrack.totalCorrect + (isCorrect ? 1 : 0),
      weakSpots: trackWeakSpots,
      confusionPairs: trackConfusionPairs
    }
  };

  return {
    ...profile,
    schemaVersion: 3,
    totalQuestionsAnswered: profile.totalQuestionsAnswered + 1,
    totalCorrect: profile.totalCorrect + (isCorrect ? 1 : 0),
    tracks: nextTracks,
    weakSpots: {
      ...profile.weakSpots,
      [`${resolvedTrackId}::${cleanKey}`]: updatedRecord
    },
    confusionPairs: nextConfusionPairs
  };
}

export function clearTrackWeakSpots(
  profile: TrainerGamificationProfile,
  trackId: TrainerTrackId
): TrainerGamificationProfile {
  const baseTracks = profile.tracks || createDefaultTracksRecord();
  const prevTrack = getTrackProgress(profile, trackId);
  const nextTracks: Record<TrainerTrackId, TrainerTrackProgress> = {
    ...baseTracks,
    [trackId]: {
      ...prevTrack,
      weakSpots: {},
      confusionPairs: {}
    }
  };
  const nextLegacyWeakSpots: Record<string, WeakSpotRecord> = {};
  Object.entries(profile.weakSpots || {}).forEach(([k, v]) => {
    const matchesTrack =
      k.startsWith(`${trackId}::`) ||
      (trackId === 'ear' ? v.category === 'ear' && !k.includes('::') : v.category === 'applied' && trackId === 'e9' && !k.includes('::'));
    if (!matchesTrack) {
      nextLegacyWeakSpots[k] = v;
    }
  });
  return {
    ...profile,
    tracks: nextTracks,
    weakSpots: nextLegacyWeakSpots
  };
}

export function getTopConfusionPairs(
  profile: TrainerGamificationProfile,
  limit = 5,
  trackId?: TrainerTrackId
): ConfusionPairRecord[] {
  const sourcePairs = trackId
    ? Object.values(getTrackProgress(profile, trackId).confusionPairs || {})
    : Object.values(profile.confusionPairs || {});
  return sourcePairs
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
  nowMs: number = Date.now(),
  trackId?: TrainerTrackId
): WeakSpotRecord[] {
  let pool: WeakSpotRecord[];
  if (trackId) {
    pool = Object.values(getTrackProgress(profile, trackId).weakSpots || {});
  } else if (filterCategory === 'ear') {
    const trackEar = Object.values(getTrackProgress(profile, 'ear').weakSpots || {});
    pool =
      trackEar.length > 0
        ? trackEar
        : Object.values(profile.weakSpots || {}).filter(item => item.category === 'ear');
  } else {
    const unionMap = new Map<string, WeakSpotRecord>();
    for (const tid of TRAINER_TRACK_IDS) {
      Object.entries(profile.tracks?.[tid]?.weakSpots || {}).forEach(([k, v]) => {
        unionMap.set(`${tid}::${k}`, v);
      });
    }
    if (unionMap.size === 0) {
      Object.entries(profile.weakSpots || {}).forEach(([k, v]) => unionMap.set(k, v));
    }
    pool = Array.from(unionMap.values());
  }

  return pool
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
    const normalizedGoal = normalizeDailyXpGoal(parsed?.dailyXpGoal);
    const legacyWeakSpots: Record<string, WeakSpotRecord> =
      parsed?.weakSpots && typeof parsed.weakSpots === 'object' ? parsed.weakSpots : {};
    const legacyConfusions: Record<string, ConfusionPairRecord> =
      parsed?.confusionPairs && typeof parsed.confusionPairs === 'object' ? parsed.confusionPairs : {};

    let tracks: Record<TrainerTrackId, TrainerTrackProgress>;
    if (parsed?.tracks && typeof parsed.tracks === 'object') {
      tracks = createDefaultTracksRecord();
      for (const id of TRAINER_TRACK_IDS) {
        const rawTr = parsed.tracks[id];
        if (rawTr && typeof rawTr === 'object') {
          tracks[id] = {
            ...createDefaultTrackProgress(normalizedGoal),
            ...rawTr,
            dailyXpGoal: normalizeDailyXpGoal(rawTr.dailyXpGoal ?? normalizedGoal),
            weakSpots: rawTr.weakSpots && typeof rawTr.weakSpots === 'object' ? rawTr.weakSpots : {},
            confusionPairs:
              rawTr.confusionPairs && typeof rawTr.confusionPairs === 'object' ? rawTr.confusionPairs : {}
          };
        } else {
          tracks[id] = createDefaultTrackProgress(normalizedGoal);
        }
      }
      // Migrate v2 root weakSpots / confusionPairs into tracks.e9 and tracks.ear if tracks don't have any yet
      const hasAnyTrackWeak = TRAINER_TRACK_IDS.some(
        id => Object.keys(tracks[id].weakSpots || {}).length > 0
      );
      if (!hasAnyTrackWeak && Object.keys(legacyWeakSpots).length > 0) {
        Object.entries(legacyWeakSpots).forEach(([k, rec]) => {
          const targetTid: TrainerTrackId = rec.category === 'ear' ? 'ear' : 'e9';
          tracks[targetTid].weakSpots![k] = rec;
        });
      }
      const hasAnyTrackConf = TRAINER_TRACK_IDS.some(
        id => Object.keys(tracks[id].confusionPairs || {}).length > 0
      );
      if (!hasAnyTrackConf && Object.keys(legacyConfusions).length > 0) {
        Object.entries(legacyConfusions).forEach(([k, rec]) => {
          const targetTid: TrainerTrackId = rec.category === 'ear' ? 'ear' : 'e9';
          tracks[targetTid].confusionPairs![k] = rec;
        });
      }
    } else {
      // Migrate legacy v1 global profile safely into tracks.e9 + ear weak spots into tracks.ear
      tracks = createDefaultTracksRecord();
      for (const id of TRAINER_TRACK_IDS) {
        tracks[id].dailyXpGoal = normalizedGoal;
      }
      if ((parsed?.totalXp || 0) > 0 || (parsed?.currentDayStreak || 0) > 0) {
        tracks.e9 = {
          totalXp: Math.max(0, Number(parsed.totalXp || 0)),
          dailyXpEarned: Math.max(0, Number(parsed.dailyXpEarned || 0)),
          dailyXpGoal: normalizedGoal,
          lastPracticeDateISO: parsed.lastPracticeDateISO || null,
          currentDayStreak: Math.max(0, Number(parsed.currentDayStreak || 0)),
          bestDayStreak: Math.max(0, Number(parsed.bestDayStreak || 0)),
          streakFreezes: Math.min(2, Math.max(0, Number(parsed.streakFreezes ?? 1))),
          totalQuestionsAnswered: Math.max(0, Number(parsed.totalQuestionsAnswered || 0)),
          totalCorrect: Math.max(0, Number(parsed.totalCorrect || 0)),
          bestComboStreak: Math.max(0, Number(parsed.bestComboStreak || 0)),
          flawlessRoundsCount: Math.max(0, Number(parsed.flawlessRoundsCount || 0)),
          weakSpots: {},
          confusionPairs: {}
        };
      }
      Object.entries(legacyWeakSpots).forEach(([k, rec]) => {
        const targetTid: TrainerTrackId = rec.category === 'ear' ? 'ear' : 'e9';
        tracks[targetTid].weakSpots![k] = rec;
      });
      Object.entries(legacyConfusions).forEach(([k, rec]) => {
        const targetTid: TrainerTrackId = rec.category === 'ear' ? 'ear' : 'e9';
        tracks[targetTid].confusionPairs![k] = rec;
      });
    }

    const merged: TrainerGamificationProfile = {
      ...base,
      ...parsed,
      schemaVersion: 3,
      dailyXpGoal: normalizedGoal,
      tracks,
      weakSpots: legacyWeakSpots,
      confusionPairs: legacyConfusions
    };

    const todayISO = new Date().toISOString().slice(0, 10);
    return syncDailyProgressForToday(merged, todayISO);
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
