import { GripCandidate } from '../types/pedalSteel';

export interface TouchStrumTrackerState {
  lastStringIdx: number | null;
  lastTriggeredAtByString: Record<number, number>;
}

/**
 * Pure touch-gesture helpers for iPad/tablet multi-touch chord playing
 * and real-time vertical/horizontal finger strumming across highlighted notes.
 */
export function isPinchSpreadExceeded(
  startDist: number,
  currentDist: number,
  thresholdPx: number = 18
): boolean {
  if (!Number.isFinite(startDist) || !Number.isFinite(currentDist)) return false;
  return Math.abs(currentDist - startDist) >= Math.max(4, thresholdPx);
}

export function shouldStartHighlightedStrum(params: {
  startedOnHighlightedCell: boolean;
  startedOnHighlightedCol: boolean;
  touchPlayMode: boolean;
  isQuizMode: boolean;
  isTouchInspectMode: boolean;
  scale: number;
}): boolean {
  if (params.isQuizMode || params.isTouchInspectMode) return false;
  if (params.touchPlayMode) return true;
  if (params.scale > 1.02) return false;
  return params.startedOnHighlightedCell || params.startedOnHighlightedCol;
}

export function resolveStrumTargetForString(params: {
  stringIdx: number;
  hoveredFret: number;
  highlightedFret: number;
  effectiveGripOverride: GripCandidate | null;
  selectedStrings: Record<number, number>;
  isGripAnalyzer: boolean;
  isCellHighlighted: (s: number, f: number) => boolean;
  allowUnmarkedFallback?: boolean;
}): number | null {
  const {
    stringIdx,
    hoveredFret,
    highlightedFret,
    effectiveGripOverride,
    selectedStrings,
    isGripAnalyzer,
    isCellHighlighted,
    allowUnmarkedFallback = false
  } = params;

  if (effectiveGripOverride?.strings?.[stringIdx]) {
    const gripFret = effectiveGripOverride.stringFrets
      ? effectiveGripOverride.stringFrets[stringIdx]
      : effectiveGripOverride.fret;
    return typeof gripFret === 'number' ? gripFret : null;
  }

  if (isGripAnalyzer) {
    return typeof selectedStrings[stringIdx] === 'number' ? selectedStrings[stringIdx] : null;
  }

  if (isCellHighlighted(stringIdx, hoveredFret)) {
    return hoveredFret;
  }

  if (isCellHighlighted(stringIdx, highlightedFret)) {
    return highlightedFret;
  }

  if (allowUnmarkedFallback) {
    return hoveredFret;
  }

  return null;
}

export function createTouchStrumTracker(): TouchStrumTrackerState {
  return {
    lastStringIdx: null,
    lastTriggeredAtByString: {}
  };
}

export function evaluateStrumCrossing(
  tracker: TouchStrumTrackerState,
  stringIdx: number,
  nowMs: number,
  cooldownMs: number = 110
): { shouldTrigger: boolean; nextState: TouchStrumTrackerState } {
  if (tracker.lastStringIdx === stringIdx) {
    return { shouldTrigger: false, nextState: tracker };
  }

  const prevAt = tracker.lastTriggeredAtByString[stringIdx];
  if (typeof prevAt === 'number' && nowMs - prevAt < cooldownMs) {
    return {
      shouldTrigger: false,
      nextState: {
        ...tracker,
        lastStringIdx: stringIdx
      }
    };
  }

  return {
    shouldTrigger: true,
    nextState: {
      lastStringIdx: stringIdx,
      lastTriggeredAtByString: {
        ...tracker.lastTriggeredAtByString,
        [stringIdx]: nowMs
      }
    }
  };
}
