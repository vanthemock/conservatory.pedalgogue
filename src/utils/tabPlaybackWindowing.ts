import { PedalSteelGuitar } from './musicTheory';

export interface VirtualChunkWindow {
  start: number;
  end: number;
  isVirtualized: boolean;
}

export interface AutoScrollTargetParams {
  targetX: number;
  colWidth: number;
  scrollLeft: number;
  viewportWidth: number;
  leftHeaderWidth: number;
  isPlaying: boolean;
}

/**
 * Produces a deterministic signature for tuning/copedent geometry while ignoring
 * transient `psg.actuated` pedal presses so engraving and ergonomics memos
 * do not invalidate during real-time playback.
 */
export function getPsgTuningSignature(psg: PedalSteelGuitar): string {
  const notesKey = (psg.notes || []).join('|');
  const pedalKeys = Object.keys(psg.pedals || {}).sort();
  const pedalsKey = pedalKeys
    .map(k => `${k}:${(psg.pedals[k] || []).join(',')}`)
    .join(';');
  const exclKeys = Object.keys(psg.exclusivityRules || {}).sort();
  const exclKey = exclKeys
    .map(k => `${k}=${(psg.exclusivityRules[k] || []).slice().sort().join(',')}`)
    .join(';');
  const splitsKey = (psg.splits || []).length > 0 ? JSON.stringify(psg.splits) : '';
  return `${notesKey}#${pedalsKey}#${exclKey}#${splitsKey}`;
}

/**
 * Binary search over monotonically increasing column X offsets returning the
 * largest step index whose start X is <= scrollX (clamped to valid indices).
 */
export function findStepIndexAtScrollX(
  offsets: readonly number[],
  scrollX: number
): number {
  const n = offsets.length;
  if (n === 0) return 0;
  if (scrollX <= offsets[0]) return 0;
  if (scrollX >= offsets[n - 1]) return n - 1;

  let lo = 0;
  let hi = n - 1;
  let best = 0;
  while (lo <= hi) {
    const mid = (lo + hi) >>> 1;
    if (offsets[mid] <= scrollX) {
      best = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return best;
}

/**
 * Computes a quantized chunked virtualization window so advancing playback step-by-step
 * keeps DOM slices stable across `chunkSize` steps instead of shifting every beat.
 */
export function computeChunkedVirtualWindow(
  anchorIdx: number,
  totalSteps: number,
  opts?: {
    chunkSize?: number;
    behind?: number;
    ahead?: number;
    threshold?: number;
  }
): VirtualChunkWindow {
  if (totalSteps <= 0) {
    return { start: 0, end: 0, isVirtualized: false };
  }
  const threshold = opts?.threshold ?? 80;
  if (totalSteps <= threshold) {
    return { start: 0, end: totalSteps, isVirtualized: false };
  }
  const chunkSize = Math.max(1, opts?.chunkSize ?? 20);
  const behind = Math.max(0, opts?.behind ?? 35);
  const ahead = Math.max(chunkSize, opts?.ahead ?? 75);

  const safeAnchor = Number.isFinite(anchorIdx) ? Math.floor(anchorIdx) : 0;
  const clamped = Math.max(0, Math.min(totalSteps - 1, safeAnchor));
  const q = Math.floor(clamped / chunkSize) * chunkSize;
  const start = Math.max(0, q - behind);
  const end = Math.min(totalSteps, q + ahead);
  return { start, end, isVirtualized: true };
}

/**
 * Maps a step window `[startStep, endStepExclusive)` onto an inclusive engraved beat range
 * with small visual margins on both ends for beam groups and ties across boundaries.
 */
export function computeVisibleBeatRangeForSteps(
  stepToBeatIdx: Record<number, number>,
  startStep: number,
  endStepExclusive: number,
  totalBeats: number,
  marginBeats: number = 2
): { start: number; end: number } | undefined {
  if (totalBeats <= 0) return undefined;
  const sStart = Math.max(0, startStep);
  const sEnd = Math.max(sStart, endStepExclusive);

  let firstBeat: number | undefined;
  for (let s = sStart; s < sEnd; s++) {
    const mapped = stepToBeatIdx[s];
    if (mapped !== undefined) {
      firstBeat = mapped;
      break;
    }
  }

  let lastBeat: number | undefined;
  for (let s = sEnd - 1; s >= sStart; s--) {
    const mapped = stepToBeatIdx[s];
    if (mapped !== undefined) {
      lastBeat = mapped;
      break;
    }
  }

  if (firstBeat === undefined || lastBeat === undefined) {
    return {
      start: 0,
      end: Math.min(totalBeats - 1, Math.max(0, marginBeats))
    };
  }

  const minB = Math.min(firstBeat, lastBeat);
  const maxB = Math.max(firstBeat, lastBeat);
  return {
    start: Math.max(0, minB - marginBeats),
    end: Math.min(totalBeats - 1, maxB + marginBeats)
  };
}

/**
 * Computes exact target `scrollLeft` to keep the active step column visible inside
 * `#unifiedScoreScrollContainer`, using dead-zone page-turning during playback so
 * smooth scroll animations never lag behind real-time beats.
 */
export function computeAutoScrollTargetLeft(
  params: AutoScrollTargetParams
): number | null {
  const {
    targetX,
    colWidth,
    scrollLeft,
    viewportWidth,
    leftHeaderWidth,
    isPlaying
  } = params;

  if (viewportWidth <= 0) return null;

  if (isPlaying) {
    const visibleLeft = scrollLeft + leftHeaderWidth + 12;
    const rightMargin = Math.max(88, Math.min(180, Math.round(viewportWidth * 0.22)));
    const visibleRight =
      scrollLeft + Math.max(leftHeaderWidth + colWidth + 24, viewportWidth - rightMargin);
    if (targetX < visibleLeft || targetX + colWidth > visibleRight) {
      return Math.max(0, Math.round(targetX - leftHeaderWidth - 36));
    }
    return null;
  }

  const visibleLeft = scrollLeft + leftHeaderWidth;
  const visibleRight = scrollLeft + viewportWidth - 24;
  if (targetX < visibleLeft || targetX + colWidth > visibleRight) {
    return Math.max(
      0,
      Math.min(
        Math.round(targetX - leftHeaderWidth),
        Math.round(targetX - viewportWidth * 0.35)
      )
    );
  }
  return null;
}

/**
 * O(log N) playhead lookup over sorted sequence events (`timeOffsetSec` ascending).
 */
export function findActivePlayheadEventIndex(
  events: readonly { timeOffsetSec: number }[],
  elapsedSec: number,
  toleranceSec: number = 0.008
): number {
  const n = events.length;
  if (n === 0) return -1;
  if (elapsedSec < 0) return 0;

  const limit = elapsedSec + toleranceSec;
  if (events[0].timeOffsetSec > limit) return 0;

  let lo = 0;
  let hi = n - 1;
  let best = 0;
  while (lo <= hi) {
    const mid = (lo + hi) >>> 1;
    if (events[mid].timeOffsetSec <= limit) {
      best = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return best;
}

/**
 * O(log N) mapping from raw TabWriter step index (including bars) to playable
 * Fretboard ribbon index.
 */
export function findRibbonIndexForStep(
  entries: readonly { rawIdx: number }[],
  activeRawIdx: number
): number {
  const n = entries.length;
  if (n === 0) return 0;
  if (activeRawIdx <= entries[0].rawIdx) return 0;

  let lo = 0;
  let hi = n - 1;
  let best = 0;
  while (lo <= hi) {
    const mid = (lo + hi) >>> 1;
    if (entries[mid].rawIdx <= activeRawIdx) {
      best = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return best;
}
