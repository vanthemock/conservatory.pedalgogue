// ============================================================================
// PEDALGOGUE CONSERVATORY — PEDAGOGICAL OPERATING SYSTEM KERNEL (POS)
// Pure, cross-module enforcement of the 7 Governing Learning Truths:
//   1. Sound-Before-Symbol (hear before seeing analytic answers)
//   2. Tonic-First Ear (ground active key center via cadential/drone priming)
//   3. Open Sandbox Exploration vs. Competency-Gated Official Degree Credits
//   4. Ericsson Cognitive-Load Guardrails (fatigue ceiling at ~45 min)
//   5. Coker 6-12 Month Turnover Archiving Vault
// ============================================================================

export interface PedagogicalOsState {
  openSandboxMode: boolean;
  heardConceptIds: string[];
  tonicGroundedKeys: string[];
  activeSessionElapsedMin: number;
  plannedSessionMin: 30 | 45 | 60;
  listeningFromAfarPending: boolean;
}

export interface SymbolicRevealGateResult {
  allowed: boolean;
  viaSandbox: boolean;
  reason: string;
}

export interface CognitiveLoadGuardrailResult {
  status: 'optimal' | 'approaching_limit' | 'rest_recommended';
  message: string;
  recommendedBreakMin: number;
}

/**
 * Creates the default Pedagogical OS state with Open Sandbox ON by default
 * so advanced instrumentalists can explore every tier immediately while
 * official credits, ranks, and capstones remain competency-gated.
 */
export function createDefaultPedagogicalOsState(): PedagogicalOsState {
  return {
    openSandboxMode: true,
    heardConceptIds: [],
    tonicGroundedKeys: [],
    activeSessionElapsedMin: 0,
    plannedSessionMin: 45,
    listeningFromAfarPending: false
  };
}

/**
 * Records that a student has auditioned a concept's audio example (and optionally
 * grounded their ear to a specific key center drone/cadence).
 */
export function recordAudioPriming(
  state: PedagogicalOsState,
  conceptId: string,
  keyCenter?: string
): PedagogicalOsState {
  const cleanConcept = conceptId.trim();
  const heardConceptIds =
    cleanConcept && !state.heardConceptIds.includes(cleanConcept)
      ? [...state.heardConceptIds, cleanConcept]
      : state.heardConceptIds;

  const cleanKey = keyCenter?.trim();
  const tonicGroundedKeys =
    cleanKey && !state.tonicGroundedKeys.includes(cleanKey)
      ? [...state.tonicGroundedKeys, cleanKey]
      : state.tonicGroundedKeys;

  return {
    ...state,
    heardConceptIds,
    tonicGroundedKeys
  };
}

/**
 * Enforces Sound-Before-Symbol pedagogy:
 * - If the student has already auditioned the concept, returns allowed=true cleanly.
 * - If not heard yet, strict mode locks the symbolic reveal until auditioned,
 *   while Open Sandbox allows previewing with an explicit Sound-Before-Symbol reminder.
 */
export function canRevealSymbolicAnswer(
  state: PedagogicalOsState,
  conceptId: string
): SymbolicRevealGateResult {
  if (state.heardConceptIds.includes(conceptId)) {
    return {
      allowed: true,
      viaSandbox: false,
      reason: 'Auditioned first: symbolic realization unlocked cleanly.'
    };
  }

  if (state.openSandboxMode) {
    return {
      allowed: true,
      viaSandbox: true,
      reason:
        'Sound-Before-Symbol recommended: audition the example before revealing notation.'
    };
  }

  return {
    allowed: false,
    viaSandbox: false,
    reason:
      'Sound-Before-Symbol lock: press Play / Audition first so the ear leads the eye.'
  };
}

/**
 * Checks whether the active session has established a tonic drone or cadential primer
 * for the requested key center.
 */
export function isTonicGroundedForKey(
  state: PedagogicalOsState,
  keyCenter: string
): boolean {
  return state.tonicGroundedKeys.includes(keyCenter.trim());
}

/**
 * Evaluates Ericsson deliberate-practice fatigue thresholds based on elapsed session minutes.
 */
export function evaluateCognitiveLoadGuardrail(
  elapsedMin: number,
  plannedMin: 30 | 45 | 60
): CognitiveLoadGuardrailResult {
  const safeElapsed = Math.max(0, elapsedMin);
  if (safeElapsed >= 45) {
    return {
      status: 'rest_recommended',
      message: `Cognitive ceiling reached (${Math.round(safeElapsed)}/${plannedMin} min). Pause for a 5-minute ear & bar reset before resuming high-density analysis.`,
      recommendedBreakMin: 5
    };
  }
  if (safeElapsed >= 35) {
    return {
      status: 'approaching_limit',
      message: `Approaching deliberate-practice ceiling (${Math.round(safeElapsed)}/${plannedMin} min): wrap up current 12-key cycle cleanly.`,
      recommendedBreakMin: 3
    };
  }
  return {
    status: 'optimal',
    message: `Optimal focus window (${Math.round(safeElapsed)}/${plannedMin} min planned).`,
    recommendedBreakMin: 0
  };
}

/**
 * Evaluates Coker's 6–12 month Turnover Archiving criterion:
 * concepts sustaining >=92% EWMA accuracy across >=4 clean sessions phase out into
 * the long-term maintenance vault so practice time stays on the frontier.
 */
export function shouldArchiveToCokerVault(node: {
  ewmaAccuracy: number;
  cleanSessions: number;
  attempts: number;
}): boolean {
  return (
    node.ewmaAccuracy >= 0.92 &&
    node.cleanSessions >= 4 &&
    node.attempts >= 4
  );
}
