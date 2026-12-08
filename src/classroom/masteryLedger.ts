// ============================================================================
// PEDALGOGUE CONSERVATORY — UNIFIED 6-TIER MASTERY LEDGER & DAILY CONDUCTOR
// FSRS stability + Coker 90-day Turnover + 4 Root-Motion 12-Key Cycles +
// Ericsson 30/45/60-min 3-phase deliberate practice + IDB-first hydration
// ============================================================================

import { RootMotionCycle } from '../types/quizEngineV2';
import { getNextRootInCycle, ROOT_MOTION_SEQUENCES } from '../utils/ProceduralQuizEngine';
import { hydrateStudioStorageFromIdb, mirrorStudioStorageToIdb } from '../utils/studioBackupAndIdb';
import { CONSERVATORY_RANKS, ConservatoryRankStatus } from '../utils/trainerGamificationEngine';
import { shouldArchiveToCokerVault } from '../theory/pedagogicalOsKernel';

export const STORAGE_KEY_CONSERVATORY_MASTERY = 'pg_conservatory_mastery_v1';

export type CurriculumTierId = 1 | 2 | 3 | 4 | 5 | 6;
export type ClassroomTabId = 'today' | 'degree' | 'course_classroom' | 'satb_studio' | 'form_lab' | 'ear_lab';

export interface ConceptKeyMastery {
  conceptId: string;
  tier: CurriculumTierId;
  keyCenter: string;
  attempts: number;
  correct: number;
  ewmaAccuracy: number;
  ewmaLatencyMs: number;
  cleanSessions: number;
  stabilityHours: number;
  nextDueAtMs: number;
  status: 'learning' | 'consolidating' | 'phased_out_mastered';
  lastPracticedAt: number;
}

export interface ConservatorySessionLogEntry {
  dateISO: string;
  durationMinutes: number;
  tier: CurriculumTierId;
  summary: string;
}

export interface ConservatoryMasteryState {
  schemaVersion: 1;
  activeCycle: RootMotionCycle;
  activeKeyIndex: number;
  dailyDurationMinutes: 30 | 45 | 60;
  streakDays: number;
  lastStudyDateISO: string | null;
  totalMinutesStudied: number;
  nodes: Record<string, ConceptKeyMastery>;
  completedLessonIds: string[];
  sessionLog: ConservatorySessionLogEntry[];
  // Phase A Unified M.M. Degree & POS Kernel Extensions
  openSandboxMode: boolean;
  completedCourseIds: string[];
  completedModuleIds: string[];
  testedOutTiers: number[];
  totalXp: number;
  dailyXpEarned: number;
  dailyXpDateISO: string | null;
  streakFreezes: number;
  cokerVaultConceptIds: string[];
}

export interface DailySessionBlock {
  phase: 'early_ear_priming' | 'middle_deliberate_work' | 'latter_synthesis';
  title: string;
  minutes: number;
  targetTier: CurriculumTierId;
  targetKey: string;
  targetCycle: RootMotionCycle;
  description: string;
  destinationTab: ClassroomTabId;
  fatigueWarning?: string;
}

export const ALL_12_CONSERVATORY_KEYS = ROOT_MOTION_SEQUENCES.cycle_of_5ths;

export const TIER_METADATA: Record<
  CurriculumTierId,
  { id: CurriculumTierId; short: string; title: string; focus: string }
> = {
  1: {
    id: 1,
    short: 'Tier 1',
    title: 'Tonal Grammar, Enharmonic Precision & Acoustics',
    focus: 'Relative vs. parallel keys, strict spelling, compound intervals & harmonic series'
  },
  2: {
    id: 2,
    short: 'Tier 2',
    title: 'Extended Harmony, Chord-Scale Color & Ambiguity',
    focus: '7th/9th/11th/13th/altered chords, modal color A/B, pivot chords, secondary dominants & tritone subs'
  },
  3: {
    id: 3,
    short: 'Tier 3',
    title: 'Two-Voice Species Counterpoint & Guide Tones',
    focus: '1st–4th species & free counterpoint, P4 dissonance, contrary motion & 3rd↔7th threads'
  },
  4: {
    id: 4,
    short: 'Tier 4',
    title: 'Figured Bass, Inversions & Advanced 4-Part Writing (SATB)',
    focus: 'Linear figured bass, suspensions (4–3, 7–6, 9–8), 4-stage SATB realization & jazz drop-2'
  },
  5: {
    id: 5,
    short: 'Tier 5',
    title: 'Structural Harmonic Reduction & Form Analysis',
    focus: 'Salzer/Schenker reductions, Caplin Periods vs. Sentences, cadences, AABA, Blues & Rhythm Changes'
  },
  6: {
    id: 6,
    short: 'Tier 6',
    title: 'Book-Closed Functional Ear, Tension Hierarchy & Dual-Voice',
    focus: '1→5→3→7→11→9→13 modal accumulator, book-closed dictation, dual-voice hearing & ephemeral sight-reading'
  }
};

export function createDefaultMasteryState(): ConservatoryMasteryState {
  return {
    schemaVersion: 1,
    activeCycle: 'cycle_of_5ths',
    activeKeyIndex: 0,
    dailyDurationMinutes: 45,
    streakDays: 0,
    lastStudyDateISO: null,
    totalMinutesStudied: 0,
    nodes: {},
    completedLessonIds: [],
    sessionLog: [],
    openSandboxMode: true,
    completedCourseIds: [],
    completedModuleIds: [],
    testedOutTiers: [],
    totalXp: 0,
    dailyXpEarned: 0,
    dailyXpDateISO: null,
    streakFreezes: 1,
    cokerVaultConceptIds: []
  };
}

export function loadMasteryState(): ConservatoryMasteryState {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(STORAGE_KEY_CONSERVATORY_MASTERY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.schemaVersion === 1) {
          return {
            ...createDefaultMasteryState(),
            ...parsed,
            nodes: parsed.nodes || {},
            completedLessonIds: Array.isArray(parsed.completedLessonIds) ? parsed.completedLessonIds : [],
            sessionLog: Array.isArray(parsed.sessionLog) ? parsed.sessionLog : [],
            openSandboxMode: typeof parsed.openSandboxMode === 'boolean' ? parsed.openSandboxMode : true,
            completedCourseIds: Array.isArray(parsed.completedCourseIds) ? parsed.completedCourseIds : [],
            completedModuleIds: Array.isArray(parsed.completedModuleIds) ? parsed.completedModuleIds : [],
            testedOutTiers: Array.isArray(parsed.testedOutTiers) ? parsed.testedOutTiers : [],
            totalXp: typeof parsed.totalXp === 'number' ? parsed.totalXp : 0,
            dailyXpEarned: typeof parsed.dailyXpEarned === 'number' ? parsed.dailyXpEarned : 0,
            dailyXpDateISO: typeof parsed.dailyXpDateISO === 'string' ? parsed.dailyXpDateISO : null,
            streakFreezes: typeof parsed.streakFreezes === 'number' ? parsed.streakFreezes : 1,
            cokerVaultConceptIds: Array.isArray(parsed.cokerVaultConceptIds)
              ? parsed.cokerVaultConceptIds
              : []
          };
        }
      }
    }
  } catch {
    // Fallback to clean default
  }
  return createDefaultMasteryState();
}

export function getConservatoryRankStatus(totalXp: number): ConservatoryRankStatus {
  const safeXp = Math.max(0, Math.round(totalXp));
  let idx = 0;
  for (let i = 0; i < CONSERVATORY_RANKS.length; i++) {
    if (safeXp >= CONSERVATORY_RANKS[i].minXp) {
      idx = i;
    }
  }
  const current = CONSERVATORY_RANKS[idx];
  const next = CONSERVATORY_RANKS[idx + 1];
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

export function awardConservatoryXp(
  state: ConservatoryMasteryState,
  xp: number,
  nowMs: number = Date.now()
): ConservatoryMasteryState {
  const gain = Math.max(0, Math.round(xp));
  const todayISO = new Date(nowMs).toISOString().slice(0, 10);
  const priorDaily = state.dailyXpDateISO === todayISO ? state.dailyXpEarned || 0 : 0;
  return {
    ...state,
    totalXp: (state.totalXp || 0) + gain,
    dailyXpEarned: priorDaily + gain,
    dailyXpDateISO: todayISO
  };
}

export function toggleOpenSandboxMode(state: ConservatoryMasteryState): ConservatoryMasteryState {
  return {
    ...state,
    openSandboxMode: !state.openSandboxMode
  };
}

export function markCourseCompleted(
  state: ConservatoryMasteryState,
  courseId: string,
  xpBonus: number = 300,
  nowMs: number = Date.now()
): ConservatoryMasteryState {
  const existing = state.completedCourseIds || [];
  if (existing.includes(courseId)) return state;
  const withCourse: ConservatoryMasteryState = {
    ...state,
    completedCourseIds: [...existing, courseId]
  };
  return awardConservatoryXp(withCourse, xpBonus, nowMs);
}

/**
 * Records earned verification of a course module (e.g. completing all Guided Coach checks).
 * Awards +120 XP once per module and automatically awards official Course Credit (+300 XP)
 * once all required modules in the course have been verified.
 */
export function recordCourseModuleCompleted(
  state: ConservatoryMasteryState,
  moduleId: string,
  courseId: string,
  courseModuleIds: string[],
  nowMs: number = Date.now()
): ConservatoryMasteryState {
  const prevModules = state.completedModuleIds || [];
  const alreadyVerified = prevModules.includes(moduleId);
  const completedModuleIds = alreadyVerified ? prevModules : [...prevModules, moduleId];
  let nextState: ConservatoryMasteryState = {
    ...state,
    completedModuleIds
  };
  if (!alreadyVerified) {
    nextState = awardConservatoryXp(nextState, 120, nowMs);
  }

  const modSet = new Set(completedModuleIds);
  const allModulesVerified =
    courseModuleIds.length > 0 && courseModuleIds.every(id => modSet.has(id));
  if (allModulesVerified) {
    nextState = markCourseCompleted(nextState, courseId, 300, nowMs);
  }
  return nextState;
}

export function recordTierTestOutPass(
  state: ConservatoryMasteryState,
  tierId: number,
  tierCourseIds: string[],
  nowMs: number = Date.now()
): ConservatoryMasteryState {
  const existingTiers = state.testedOutTiers || [];
  const alreadyTestedOut = existingTiers.includes(tierId);
  const testedOutTiers = alreadyTestedOut ? existingTiers : [...existingTiers, tierId];
  const mergedCourses = Array.from(new Set([...(state.completedCourseIds || []), ...tierCourseIds]));
  const updated: ConservatoryMasteryState = {
    ...state,
    testedOutTiers,
    completedCourseIds: mergedCourses
  };
  return alreadyTestedOut ? updated : awardConservatoryXp(updated, 1200, nowMs);
}

export function saveMasteryState(state: ConservatoryMasteryState): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY_CONSERVATORY_MASTERY, JSON.stringify(state));
      void mirrorStudioStorageToIdb();
    }
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Awaits IndexedDB backfill into localStorage before React mounts so Safari storage eviction recovers cleanly.
 */
export async function hydrateConservatoryStorage(): Promise<void> {
  await hydrateStudioStorageFromIdb();
}

export function getNextKeyForCycle(cycle: RootMotionCycle, stepIndex: number): string {
  return getNextRootInCycle('C', cycle, stepIndex);
}

export function getMasteryNodeKey(conceptId: string, keyCenter: string): string {
  return `${conceptId}::${keyCenter}`;
}

/**
 * Records a student attempt for a (conceptId, keyCenter) node using EWMA accuracy,
 * FSRS stability half-life, and Coker's 90-day Turnover phase-out rule.
 */
export function recordConceptKeyAttempt(
  state: ConservatoryMasteryState,
  params: {
    conceptId: string;
    tier: CurriculumTierId;
    keyCenter: string;
    isCorrect: boolean;
    latencyMs?: number;
    nowMs?: number;
  }
): ConservatoryMasteryState {
  const nowMs = params.nowMs ?? Date.now();
  const nodeKey = getMasteryNodeKey(params.conceptId, params.keyCenter);
  const existing = state.nodes[nodeKey];
  const latency = Math.max(400, params.latencyMs ?? 4500);

  const prevAttempts = existing?.attempts ?? 0;
  const prevCorrect = existing?.correct ?? 0;
  const prevEwmaAcc = existing?.ewmaAccuracy ?? (params.isCorrect ? 0.85 : 0.4);
  const prevEwmaLat = existing?.ewmaLatencyMs ?? latency;
  const alpha = 0.25;

  const ewmaAccuracy =
    prevAttempts === 0
      ? params.isCorrect
        ? 1.0
        : 0.0
      : (1 - alpha) * prevEwmaAcc + alpha * (params.isCorrect ? 1 : 0);
  const ewmaLatencyMs =
    prevAttempts === 0 ? latency : (1 - alpha) * prevEwmaLat + alpha * latency;

  const prevClean = existing?.cleanSessions ?? 0;
  const cleanSessions = params.isCorrect ? prevClean + 1 : 0;

  let stabilityHours = existing?.stabilityHours ?? 24;
  if (params.isCorrect) {
    stabilityHours = Math.min(24 * 90, Math.round(stabilityHours * 2.1));
  } else {
    stabilityHours = Math.max(6, Math.round(stabilityHours * 0.45));
  }

  let status: ConceptKeyMastery['status'] = 'learning';
  let nextDueAtMs = nowMs + stabilityHours * 3600 * 1000;

  // Coker Turnover Principle: fluent mastery across repeated clean attempts phases out into 90-day maintenance
  if (ewmaAccuracy >= 0.92 && cleanSessions >= 3 && prevAttempts + 1 >= 3) {
    status = 'phased_out_mastered';
    stabilityHours = 24 * 90;
    nextDueAtMs = nowMs + stabilityHours * 3600 * 1000;
  } else if (ewmaAccuracy >= 0.78 && prevAttempts + 1 >= 2) {
    status = 'consolidating';
  }

  const todayISO = new Date(nowMs).toISOString().slice(0, 10);
  let streakDays = 1;
  if (state.lastStudyDateISO) {
    if (state.lastStudyDateISO === todayISO) {
      streakDays = Math.max(1, state.streakDays);
    } else {
      const prevMs = Date.parse(`${state.lastStudyDateISO}T00:00:00Z`);
      const curMs = Date.parse(`${todayISO}T00:00:00Z`);
      const dayDiff = Math.round((curMs - prevMs) / 86_400_000);
      streakDays = dayDiff === 1 ? Math.max(1, state.streakDays) + 1 : 1;
    }
  }

  const nextNode: ConceptKeyMastery = {
    conceptId: params.conceptId,
    tier: params.tier,
    keyCenter: params.keyCenter,
    attempts: prevAttempts + 1,
    correct: prevCorrect + (params.isCorrect ? 1 : 0),
    ewmaAccuracy: Math.round(ewmaAccuracy * 1000) / 1000,
    ewmaLatencyMs: Math.round(ewmaLatencyMs),
    cleanSessions,
    stabilityHours,
    nextDueAtMs,
    status,
    lastPracticedAt: nowMs
  };

  const existingVault = state.cokerVaultConceptIds || [];
  const cokerVaultConceptIds =
    shouldArchiveToCokerVault(nextNode) && !existingVault.includes(nodeKey)
      ? [...existingVault, nodeKey]
      : existingVault;

  const updatedState: ConservatoryMasteryState = {
    ...state,
    streakDays,
    lastStudyDateISO: todayISO,
    cokerVaultConceptIds,
    nodes: {
      ...state.nodes,
      [nodeKey]: nextNode
    }
  };

  return awardConservatoryXp(updatedState, params.isCorrect ? 50 : 15, nowMs);
}

/**
 * Selects the highest-leverage next key center for a concept across all 12 keys,
 * prioritizing unpracticed keys first, then weakest EWMA accuracy, skipping phased-out keys.
 */
export function selectWeakestKeyForConcept(
  state: ConservatoryMasteryState,
  conceptId: string
): string {
  const seq =
    state.activeCycle === 'random'
      ? ALL_12_CONSERVATORY_KEYS
      : ROOT_MOTION_SEQUENCES[state.activeCycle] || ALL_12_CONSERVATORY_KEYS;

  // 1. First unpracticed key along the active Root-Motion Cycle
  for (let offset = 0; offset < seq.length; offset++) {
    const key = seq[(state.activeKeyIndex + offset) % seq.length];
    const node = state.nodes[getMasteryNodeKey(conceptId, key)];
    if (!node) return key;
  }

  // 2. Weakest non-phased-out key
  let weakestKey = seq[0];
  let lowestAcc = Infinity;
  for (const key of seq) {
    const node = state.nodes[getMasteryNodeKey(conceptId, key)];
    if (!node || node.status === 'phased_out_mastered') continue;
    if (node.ewmaAccuracy < lowestAcc) {
      lowestAcc = node.ewmaAccuracy;
      weakestKey = key;
    }
  }

  return weakestKey;
}

/**
 * Determines the student's current frontier tier (1..6) based on completed lessons and mastery.
 */
export function getCurrentFrontierTier(state: ConservatoryMasteryState): CurriculumTierId {
  const completedCount = state.completedLessonIds.length;
  if (completedCount >= 12) return 6;
  if (completedCount >= 10) return 5;
  if (completedCount >= 7) return 4;
  if (completedCount >= 5) return 3;
  if (completedCount >= 2) return 2;
  return 1;
}

function articleForKey(keyCenter: string): 'a' | 'an' {
  const first = (keyCenter || '').trim().charAt(0).toUpperCase();
  return first === 'A' || first === 'E' || first === 'F' ? 'an' : 'a';
}

/**
 * Generates a structured 30-, 45-, or 60-minute daily classroom study session
 * grounded in Ericsson's deliberate practice structure (Early / Middle / Latter).
 */
export function buildConservatoryDailySession(state: ConservatoryMasteryState): {
  durationMinutes: 30 | 45 | 60;
  fatigueGuardrailNote: string;
  blocks: [DailySessionBlock, DailySessionBlock, DailySessionBlock];
} {
  const total = state.dailyDurationMinutes || 45;
  const earlyMin = Math.round(total * 0.2);
  const middleMin = Math.round(total * 0.55);
  const latterMin = Math.max(5, total - earlyMin - middleMin);

  const frontierTier = getCurrentFrontierTier(state);
  const targetKey = getNextKeyForCycle(state.activeCycle, state.activeKeyIndex);
  const weakestKey = selectWeakestKeyForConcept(state, `tier_${frontierTier}_core`);

  const fatigueGuardrailNote =
    total >= 45
      ? 'Ericsson Deliberate Practice Guardrail: Take a 3–5 minute ear/mental reset after the Middle Block (~40–45 min) to prevent cognitive fatigue.'
      : 'Focused 30-minute conservatory sprint: high attention density with zero passive scrolling.';

  const blocks: [DailySessionBlock, DailySessionBlock, DailySessionBlock] = [
    {
      phase: 'early_ear_priming',
      title: 'Early · Ear Priming & Tension Attunement',
      minutes: earlyMin,
      targetTier: 6,
      targetKey,
      targetCycle: state.activeCycle,
      description: `Pre-hear against ${articleForKey(targetKey)} ${targetKey} modal drone using the Tension-Tone Accumulator (1→5→3→7→11→9→13) and strict voice-led cadential priming.`,
      destinationTab: 'ear_lab'
    },
    {
      phase: 'middle_deliberate_work',
      title: `Middle · ${TIER_METADATA[frontierTier].short} Edge-of-Competence Studio`,
      minutes: middleMin,
      targetTier: frontierTier,
      targetKey: weakestKey,
      targetCycle: state.activeCycle,
      description: `Deliberate composition & diagnostic work in ${weakestKey} (${state.activeCycle.replace(/_/g, ' ')}): ${TIER_METADATA[frontierTier].focus}.`,
      destinationTab: frontierTier === 5 ? 'form_lab' : frontierTier >= 3 ? 'satb_studio' : 'course_classroom',
      fatigueWarning: total >= 45 ? 'Stop & rest briefly if accuracy drops after ~40 min.' : undefined
    },
    {
      phase: 'latter_synthesis',
      title: 'Latter · Book-Closed Synthesis & Pedal Steel Transfer',
      minutes: latterMin,
      targetTier: Math.min(6, frontierTier + 1) as CurriculumTierId,
      targetKey,
      targetCycle: state.activeCycle,
      description: `Harmonic reduction / form scan or "Book-Closed" dictation in ${targetKey}, then translate the voice-leading onto E9/C6/U12.`,
      destinationTab: frontierTier >= 4 ? 'form_lab' : 'ear_lab'
    }
  ];

  return {
    durationMinutes: total,
    fatigueGuardrailNote,
    blocks
  };
}

/**
 * Generates a structured Markdown Study Diary summarizing 12-key fluency,
 * Coker Turnover phase-outs, and priority keys for the next session.
 */
export function generateConservatoryDiaryMarkdown(state: ConservatoryMasteryState): string {
  const dateStr = state.lastStudyDateISO || new Date().toISOString().slice(0, 10);
  const frontier = getCurrentFrontierTier(state);
  const nodes = Object.values(state.nodes);
  const phasedOut = nodes.filter(n => n.status === 'phased_out_mastered');
  const weakest = nodes
    .filter(n => n.status !== 'phased_out_mastered')
    .sort((a, b) => a.ewmaAccuracy - b.ewmaAccuracy)
    .slice(0, 5);

  const lines: string[] = [
    `# Pedalgogue Conservatory — Daily Study Diary (${dateStr})`,
    '',
    `- **Current Frontier:** ${TIER_METADATA[frontier].short} — ${TIER_METADATA[frontier].title}`,
    `- **Daily Session Goal:** ${state.dailyDurationMinutes} min`,
    `- **12-Key Cycle:** ${state.activeCycle.replace(/_/g, ' ')}`,
    `- **Study Streak:** ${state.streakDays} day${state.streakDays === 1 ? '' : 's'}`,
    `- **Completed Lessons:** ${state.completedLessonIds.length}`,
    '',
    `## Coker Turnover — Mastered & Phased-Out Concepts (${phasedOut.length})`,
    ...(phasedOut.length > 0
      ? phasedOut.map(
          n => `- **${n.conceptId}** in **${n.keyCenter}** (EWMA ${Math.round(n.ewmaAccuracy * 100)}% · 90-day maintenance)`
        )
      : ['- No concepts phased out yet — keep rotating across all 12 keys!']),
    '',
    '## Priority Weakest Keys / Concepts for Next Session',
    ...(weakest.length > 0
      ? weakest.map(
          n => `- **${n.conceptId}** in **${n.keyCenter}** (${Math.round(n.ewmaAccuracy * 100)}% accuracy · ${n.attempts} attempts)`
        )
      : ['- Fresh slate — begin with Cycle of 5ths Tier 1–3 warmup.']),
    ''
  ];

  return lines.join('\n');
}
