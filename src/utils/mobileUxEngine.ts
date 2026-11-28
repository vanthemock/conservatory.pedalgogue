import { WorkstationMode } from '../types/pedalSteel';

export const SWEET_SPOT_FRETS = [0, 3, 5, 7, 8, 10, 12, 15] as const;

/**
 * Steps to the next or previous common pedal-steel landmark fret (`0, 3, 5, 7, 8, 10, 12, 15`).
 */
export function getAdjacentSweetSpotFret(
  currentFret: number,
  dir: -1 | 1,
  maxFret = 24
): number {
  const clamped = Math.max(0, Math.min(maxFret, currentFret));
  const spots = SWEET_SPOT_FRETS.filter(f => f <= maxFret);
  if (spots.length === 0) return clamped;

  if (dir > 0) {
    const next = spots.find(f => f > clamped);
    return next !== undefined ? next : Math.min(maxFret, spots[spots.length - 1]);
  }
  for (let i = spots.length - 1; i >= 0; i--) {
    if (spots[i] < clamped) return spots[i];
  }
  return spots[0];
}

/**
 * Computes rounded BPM from a chronologically ordered list of tap timestamps in ms.
 * Ignores intervals > 2500ms (fresh count-in), averages up to the last 5 intervals,
 * and returns null if fewer than 2 valid consecutive taps exist.
 */
export function computeTapTempoBpm(
  tapTimestampsMs: number[],
  minBpm = 40,
  maxBpm = 240
): number | null {
  if (!Array.isArray(tapTimestampsMs) || tapTimestampsMs.length < 2) return null;

  const intervals: number[] = [];
  for (let i = tapTimestampsMs.length - 1; i > 0 && intervals.length < 5; i--) {
    const dt = tapTimestampsMs[i] - tapTimestampsMs[i - 1];
    if (dt <= 0 || dt > 2500) break;
    intervals.push(dt);
  }

  if (intervals.length === 0) return null;
  const avgMs = intervals.reduce((acc, ms) => acc + ms, 0) / intervals.length;
  const rawBpm = Math.round(60000 / Math.max(1, avgMs));
  return Math.max(minBpm, Math.min(maxFretSafe(maxBpm, minBpm), rawBpm));
}

function maxFretSafe(val: number, floor: number): number {
  return Math.max(floor, val);
}

/**
 * Resolves whether a pedal or knee-lever touch event should toggle the actuator
 * in either 'latch' mode (toggle on pointer down) or 'momentary' hold mode
 * (engage on pointer down, release on pointer up/cancel).
 */
export function resolveMomentaryTreadleTransition(
  currentActuated: Record<string, boolean>,
  mechId: string,
  phase: 'down' | 'up',
  mode: 'latch' | 'momentary'
): { shouldToggle: boolean; nextActive: boolean } {
  const isCurrentlyActive = Boolean(currentActuated?.[mechId]);
  if (mode === 'latch') {
    if (phase === 'down') {
      return { shouldToggle: true, nextActive: !isCurrentlyActive };
    }
    return { shouldToggle: false, nextActive: isCurrentlyActive };
  }

  // Momentary ('Hold' while pressed)
  if (phase === 'down') {
    return { shouldToggle: !isCurrentlyActive, nextActive: true };
  }
  return { shouldToggle: isCurrentlyActive, nextActive: false };
}

/**
 * Selects the context-aware primary thumb action for the Mobile Thumb Dock:
 * transport Play/Stop in sequence/score/drill modes, or Strum in neck/atlas modes.
 */
export function resolveMobileDockContextAction(
  activeMode: WorkstationMode,
  isPlaying: boolean
): { id: 'strum' | 'play_toggle'; label: string } {
  if (
    activeMode === 'progression' ||
    activeMode === 'nnschart' ||
    activeMode === 'tabwriter' ||
    activeMode === 'righthand'
  ) {
    return { id: 'play_toggle', label: isPlaying ? 'Stop' : 'Play' };
  }
  return { id: 'strum', label: 'Strum' };
}

/**
 * Advances or rewinds the active Nashville Chart measure cursor across row boundaries.
 */
export function advanceMobileChartCursor(
  rows: { id: string; measures: { id: string; chords: { id: string }[] }[] }[],
  currentMeasureId: string | null,
  dir: -1 | 1
): { measureId: string; chordId: string | null } | null {
  const flat = rows.flatMap(r => r.measures || []);
  if (flat.length === 0) return null;

  const curIdx = currentMeasureId ? flat.findIndex(m => m.id === currentMeasureId) : -1;
  const baseIdx = curIdx >= 0 ? curIdx : 0;
  const nextIdx = Math.max(0, Math.min(flat.length - 1, baseIdx + dir));
  const target = flat[nextIdx];
  if (!target) return null;

  return {
    measureId: target.id,
    chordId: target.chords?.[0]?.id || null
  };
}
