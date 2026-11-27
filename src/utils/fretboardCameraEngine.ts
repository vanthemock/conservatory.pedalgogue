export interface FretboardCameraState {
  scale: number;
  panX: number;
  panY: number;
}

export interface ViewportDimensions {
  viewportWidth: number;
  viewportHeight: number;
  contentWidth: number;
  contentHeight: number;
}

export const MIN_FRETBOARD_ZOOM = 1.0;
export const MAX_FRETBOARD_ZOOM = 3.2;

export function clampValue(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function clampCameraScale(scale: number): number {
  if (!Number.isFinite(scale)) return MIN_FRETBOARD_ZOOM;
  return clampValue(scale, MIN_FRETBOARD_ZOOM, MAX_FRETBOARD_ZOOM);
}

/**
 * Clamps camera translation (panX, panY) so the scaled fretboard content
 * never pans past its edges inside the fixed viewport window pane.
 */
export function clampCameraPan(
  panX: number,
  panY: number,
  scale: number,
  dims: ViewportDimensions
): { panX: number; panY: number; minPanX: number; maxPanX: number; minPanY: number; maxPanY: number } {
  const s = clampCameraScale(scale);
  const vw = Math.max(1, dims.viewportWidth);
  const vh = Math.max(1, dims.viewportHeight);
  const cw = Math.max(vw, dims.contentWidth);
  const ch = Math.max(vh, dims.contentHeight);

  const scaledW = cw * s;
  const scaledH = ch * s;

  const minPanX = Math.min(0, vw - scaledW);
  const maxPanX = 0;
  const minPanY = Math.min(0, vh - scaledH);
  const maxPanY = 0;

  return {
    panX: clampValue(Number.isFinite(panX) ? panX : 0, minPanX, maxPanX),
    panY: clampValue(Number.isFinite(panY) ? panY : 0, minPanY, maxPanY),
    minPanX,
    maxPanX,
    minPanY,
    maxPanY
  };
}

/**
 * Computes the next camera state (scale, panX, panY) when zooming around a specific
 * viewport-local focal point (focalX, focalY) — e.g. mouse cursor position relative
 * to the viewport's top-left corner.
 *
 * Mathematical invariant (Google Maps zoom math):
 * The world coordinate under (focalX, focalY) before zoom:
 *   worldX = (focalX - current.panX) / current.scale
 *   worldY = (focalY - current.panY) / current.scale
 * remains directly under (focalX, focalY) after changing to nextScale:
 *   nextPanX = focalX - worldX * nextScale
 *   nextPanY = focalY - worldY * nextScale
 */
export function computeFocalPointZoom(
  current: FretboardCameraState,
  rawNextScale: number,
  focalX: number,
  focalY: number,
  dims: ViewportDimensions
): FretboardCameraState {
  const prevScale = clampCameraScale(current.scale);
  const nextScale = clampCameraScale(rawNextScale);

  const worldX = (focalX - current.panX) / prevScale;
  const worldY = (focalY - current.panY) / prevScale;

  const rawPanX = focalX - worldX * nextScale;
  const rawPanY = focalY - worldY * nextScale;

  const clamped = clampCameraPan(rawPanX, rawPanY, nextScale, dims);
  return {
    scale: nextScale,
    panX: clamped.panX,
    panY: clamped.panY
  };
}

/**
 * Computes simultaneous two-finger pinch zoom and pan around the live midpoint
 * directly between the two touch points, anchored to the initial pinch state.
 */
export function computePinchZoomPan(
  startCamera: FretboardCameraState,
  startDist: number,
  startMidX: number,
  startMidY: number,
  currentDist: number,
  currentMidX: number,
  currentMidY: number,
  dims: ViewportDimensions
): FretboardCameraState {
  const safeStartDist = Math.max(8, startDist);
  const safeCurrentDist = Math.max(8, currentDist);
  const scaleRatio = safeCurrentDist / safeStartDist;
  const nextScale = clampCameraScale(startCamera.scale * scaleRatio);

  // World point under the initial midpoint between the two fingers at gesture start
  const worldX0 = (startMidX - startCamera.panX) / startCamera.scale;
  const worldY0 = (startMidY - startCamera.panY) / startCamera.scale;

  // Place that exact world point under the current midpoint between the two fingers
  const rawPanX = currentMidX - worldX0 * nextScale;
  const rawPanY = currentMidY - worldY0 * nextScale;

  const clamped = clampCameraPan(rawPanX, rawPanY, nextScale, dims);
  return {
    scale: nextScale,
    panX: clamped.panX,
    panY: clamped.panY
  };
}

/**
 * Converts a mouse wheel event delta into a smooth continuous zoom multiplier.
 * Supports pixel (deltaMode 0), line (deltaMode 1), and page (deltaMode 2) wheel events
 * as well as trackpad pinch-zoom wheel events.
 */
export function computeWheelTargetScale(
  currentTargetScale: number,
  deltaY: number,
  deltaMode: number = 0
): number {
  const normalizedDeltaY =
    deltaMode === 1 ? deltaY * 24 : deltaMode === 2 ? deltaY * 240 : deltaY;
  // Exponential zoom curve for natural Google-Maps-like feel across trackpads and notched wheels
  const zoomSensitivity = 0.0018;
  const clampedDelta = clampValue(normalizedDeltaY, -160, 160);
  const factor = Math.exp(-clampedDelta * zoomSensitivity);
  return clampCameraScale(currentTargetScale * factor);
}

/**
 * Smoothly interpolates (lerps) the rendered camera state toward the target camera state.
 * When focalAnchor is provided during a zoom transition, pan is derived from the world
 * focal anchor so the point under the cursor never drifts during intermediate frames.
 */
export function interpolateCameraState(
  current: FretboardCameraState,
  target: FretboardCameraState,
  alpha: number,
  dims: ViewportDimensions,
  focalAnchor?: { focalX: number; focalY: number; worldX: number; worldY: number } | null
): { state: FretboardCameraState; settled: boolean } {
  const t = clampValue(alpha, 0.05, 1.0);
  const scaleDiff = target.scale - current.scale;
  const panXDiff = target.panX - current.panX;
  const panYDiff = target.panY - current.panY;

  const isScaleSettled = Math.abs(scaleDiff) < 0.0015;
  const isPanSettled = Math.abs(panXDiff) < 0.35 && Math.abs(panYDiff) < 0.35;

  if ((focalAnchor && isScaleSettled) || (isScaleSettled && isPanSettled)) {
    const finalScale = clampCameraScale(target.scale);
    const finalRawPanX = focalAnchor ? focalAnchor.focalX - focalAnchor.worldX * finalScale : target.panX;
    const finalRawPanY = focalAnchor ? focalAnchor.focalY - focalAnchor.worldY * finalScale : target.panY;
    const clampedTarget = clampCameraPan(finalRawPanX, finalRawPanY, finalScale, dims);
    return {
      state: {
        scale: finalScale,
        panX: clampedTarget.panX,
        panY: clampedTarget.panY
      },
      settled: true
    };
  }

  const nextScale = isScaleSettled
    ? clampCameraScale(target.scale)
    : clampCameraScale(current.scale + scaleDiff * t);

  let rawPanX: number;
  let rawPanY: number;

  if (focalAnchor) {
    rawPanX = focalAnchor.focalX - focalAnchor.worldX * nextScale;
    rawPanY = focalAnchor.focalY - focalAnchor.worldY * nextScale;
  } else {
    rawPanX = isPanSettled ? target.panX : current.panX + panXDiff * t;
    rawPanY = isPanSettled ? target.panY : current.panY + panYDiff * t;
  }

  const clamped = clampCameraPan(rawPanX, rawPanY, nextScale, dims);
  return {
    state: {
      scale: nextScale,
      panX: clamped.panX,
      panY: clamped.panY
    },
    settled: false
  };
}

/**
 * Computes the local horizontal counter-translation (in unscaled table pixels)
 * required to keep the left STR/TUNE column pinned to the left edge of the
 * viewport pane while panning horizontally inside a scaled container.
 */
export function computeStickyColumnCounterOffset(panX: number, scale: number): number {
  const s = Math.max(MIN_FRETBOARD_ZOOM, scale);
  if (panX >= 0) return 0;
  return -panX / s;
}

/**
 * Computes the counter-scaled table layout metrics for the leftmost sticky
 * string header column (STR / TUNE, S1..S12) so that its rendered visual width
 * on screen stays 100% static at `baseWidthPx` across all zoom levels while
 * row heights still scale naturally with `scale`.
 */
export function computeStaticStickyColumnLayout(
  baseWidthPx: number,
  scale: number,
  basePadPx: number = 6
): {
  unscaledColWidthPx: number;
  unscaledPadPx: number;
  innerContentWidthPx: number;
  innerCounterScale: number;
  renderedVisualWidthPx: number;
} {
  const s = clampCameraScale(scale);
  const safeBaseW = Math.max(36, baseWidthPx);
  const safePad = Math.max(2, basePadPx);
  const unscaledColWidthPx = safeBaseW / s;
  const unscaledPadPx = safePad / s;
  const innerContentWidthPx = Math.max(20, safeBaseW - safePad * 2);
  const innerCounterScale = 1 / s;
  const renderedVisualWidthPx = unscaledColWidthPx * s;

  return {
    unscaledColWidthPx,
    unscaledPadPx,
    innerContentWidthPx,
    innerCounterScale,
    renderedVisualWidthPx
  };
}

export interface StaticStickyHeaderLayout {
  /** Unscaled height (in pre-transform CSS px) so visual height = baseHeightPx. */
  unscaledHeaderHeightPx: number;
  /** Counter-scale factor (1 / scale) applied to inner header content so text stays constant size. */
  innerCounterScale: number;
}

/**
 * Computes unscaled height and inner counter-scale for the top fret-number header row
 * so that zooming in on the fretboard keeps the top row visually static in height,
 * maximizing vertical viewport space for the actual strings and frets.
 */
export function computeStaticStickyHeaderLayout(
  baseHeightPx: number,
  scale: number
): StaticStickyHeaderLayout {
  const s = clampCameraScale(scale);
  const safeBaseH = Math.max(20, baseHeightPx);
  return {
    unscaledHeaderHeightPx: safeBaseH / s,
    innerCounterScale: 1 / s
  };
}

/**
 * Determines whether a raw contextmenu or long-press touch trigger inside the
 * fretboard viewport should be suppressed so touchscreen zoom/pan gestures never
 * accidentally open the right-click context menu.
 */
export function shouldSuppressFretboardTouchContextMenu(params: {
  isInsideFretboardViewport: boolean;
  isTouchOrigin: boolean;
  timeSinceLastTouchMs?: number;
  isTouchInspectModeActive: boolean;
  isProgrammaticOpen?: boolean;
}): boolean {
  if (params.isProgrammaticOpen) return false;
  if (!params.isInsideFretboardViewport) return false;

  const isTouchTriggered =
    params.isTouchOrigin || (typeof params.timeSinceLastTouchMs === 'number' && params.timeSinceLastTouchMs < 650);
  if (!isTouchTriggered) return false;

  return !params.isTouchInspectModeActive;
}

/**
 * Computes the zoom tier (1, 2, or 3) used for progressive note-pill de-truncation.
 */
export function resolveFretboardZoomTier(scale: number): 1 | 2 | 3 {
  if (scale >= 1.8) return 3;
  if (scale >= 1.3) return 2;
  return 1;
}

export type TouchPanAxisLock = 'x' | 'y' | null;

/**
 * Determines whether the fretboard viewport has internal vertical camera overflow
 * at the given zoom scale (when not relying on native vertical scroll).
 */
export function hasVerticalCameraOverflow(
  scale: number,
  dims: ViewportDimensions,
  isVerticalMode: boolean = false
): boolean {
  if (isVerticalMode && scale <= 1.01) {
    return false;
  }
  const s = clampCameraScale(scale);
  const vh = Math.max(1, dims.viewportHeight);
  const ch = Math.max(vh, dims.contentHeight);
  return ch * s > vh + 2;
}

/**
 * Computes the CSS `touch-action` value for `#fretboardScrollContainer`.
 * Returns `'pan-y'` whenever vertical camera panning isn't needed so 1-finger
 * vertical page scrolling works smoothly even when a finger starts on the fretboard.
 * Returns `'none'` only when zoomed in with vertical overflow for 2D map panning.
 */
export function computeFretboardTouchAction(params: {
  scale: number;
  dims: ViewportDimensions;
  isVerticalMode?: boolean;
}): 'pan-y' | 'none' {
  const isVerticalMode = Boolean(params.isVerticalMode);
  if (params.scale <= 1.01) {
    return 'pan-y';
  }
  return hasVerticalCameraOverflow(params.scale, params.dims, isVerticalMode) ? 'none' : 'pan-y';
}

/**
 * Resolves single-finger touch pan vs native vertical scroll intent using
 * directional axis locking so vertical 1-finger drags scroll the page smoothly
 * instead of being hijacked by horizontal fretboard panning.
 */
export function resolveTouchPanGesture(params: {
  dx: number;
  dy: number;
  currentAxisLock: TouchPanAxisLock;
  scale: number;
  dims: ViewportDimensions;
  isVerticalMode?: boolean;
  slopPx?: number;
}): {
  axisLock: TouchPanAxisLock;
  shouldPreventDefault: boolean;
  allowPanX: boolean;
  allowPanY: boolean;
} {
  const slopPx = params.slopPx ?? 6;
  const dist = Math.hypot(params.dx, params.dy);
  if (dist <= slopPx && params.currentAxisLock === null) {
    return {
      axisLock: null,
      shouldPreventDefault: false,
      allowPanX: false,
      allowPanY: false
    };
  }

  const isVerticalMode = Boolean(params.isVerticalMode);
  const vw = Math.max(1, params.dims.viewportWidth);
  const cw = Math.max(vw, params.dims.contentWidth);
  const s = clampCameraScale(params.scale);

  const canPanVertically = hasVerticalCameraOverflow(s, params.dims, isVerticalMode);
  const canPanHorizontally = s > 1.01 || cw > vw + 2;

  // When zoomed in with vertical overflow, allow full 2D map panning inside viewport
  if (canPanVertically) {
    return {
      axisLock: 'x',
      shouldPreventDefault: true,
      allowPanX: canPanHorizontally,
      allowPanY: true
    };
  }

  // Otherwise (at 100% zoom or no vertical overflow), determine directional axis lock
  let nextLock = params.currentAxisLock;
  if (nextLock === null) {
    if (canPanHorizontally && Math.abs(params.dx) > Math.abs(params.dy) * 1.15) {
      nextLock = 'x';
    } else {
      nextLock = 'y';
    }
  }

  if (nextLock === 'y') {
    return {
      axisLock: 'y',
      shouldPreventDefault: false,
      allowPanX: false,
      allowPanY: false
    };
  }

  return {
    axisLock: 'x',
    shouldPreventDefault: canPanHorizontally,
    allowPanX: canPanHorizontally,
    allowPanY: false
  };
}
