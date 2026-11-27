import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampCameraPan,
  clampCameraScale,
  computeFocalPointZoom,
  computeFretboardTouchAction,
  computePinchZoomPan,
  computeStaticStickyColumnLayout,
  computeStaticStickyHeaderLayout,
  computeStickyColumnCounterOffset,
  computeWheelTargetScale,
  hasVerticalCameraOverflow,
  interpolateCameraState,
  MAX_FRETBOARD_ZOOM,
  MIN_FRETBOARD_ZOOM,
  resolveTouchPanGesture,
  shouldSuppressFretboardTouchContextMenu,
  ViewportDimensions
} from '../fretboardCameraEngine';

const sampleDims: ViewportDimensions = {
  viewportWidth: 1000,
  viewportHeight: 280,
  contentWidth: 1000,
  contentHeight: 280
};

test('clampCameraScale enforces [1.0, 3.2] bounds', () => {
  assert.equal(clampCameraScale(0.5), MIN_FRETBOARD_ZOOM);
  assert.equal(clampCameraScale(1.0), 1.0);
  assert.equal(clampCameraScale(2.25), 2.25);
  assert.equal(clampCameraScale(5.0), MAX_FRETBOARD_ZOOM);
});

test('clampCameraPan locks pan to (0, 0) at 1x when content fits viewport, and allows negative pan when zoomed', () => {
  const at1x = clampCameraPan(-120, -50, 1.0, sampleDims);
  assert.equal(at1x.panX, 0);
  assert.equal(at1x.panY, 0);

  const at2x = clampCameraPan(-400, -150, 2.0, sampleDims);
  assert.equal(at2x.minPanX, -1000);
  assert.equal(at2x.minPanY, -280);
  assert.equal(at2x.panX, -400);
  assert.equal(at2x.panY, -150);

  // Clamps past edges
  const pastRightBottom = clampCameraPan(-1500, -500, 2.0, sampleDims);
  assert.equal(pastRightBottom.panX, -1000);
  assert.equal(pastRightBottom.panY, -280);

  const pastLeftTop = clampCameraPan(80, 40, 2.0, sampleDims);
  assert.equal(pastLeftTop.panX, 0);
  assert.equal(pastLeftTop.panY, 0);

  // In 24-fret mode where contentWidth > viewportWidth at 1.0x, panning to frets 13-24 is permitted
  const dims24Fret: ViewportDimensions = {
    viewportWidth: 1000,
    viewportHeight: 280,
    contentWidth: 1450,
    contentHeight: 280
  };
  const pan24At1x = clampCameraPan(-450, 0, 1.0, dims24Fret);
  assert.equal(pan24At1x.minPanX, -450);
  assert.equal(pan24At1x.panX, -450);
});

test('computeStaticStickyHeaderLayout keeps visual fret-header row height constant across zoom levels', () => {
  const at1x = computeStaticStickyHeaderLayout(32, 1.0);
  assert.equal(at1x.unscaledHeaderHeightPx, 32);
  assert.equal(at1x.innerCounterScale, 1);

  const at2x = computeStaticStickyHeaderLayout(32, 2.0);
  assert.equal(at2x.unscaledHeaderHeightPx, 16);
  assert.equal(at2x.innerCounterScale, 0.5);
  assert.equal(at2x.unscaledHeaderHeightPx * 2.0, 32);
});

test('computeFocalPointZoom keeps the exact fretboard coordinate under the mouse cursor stationary', () => {
  const initial = { scale: 1.0, panX: 0, panY: 0 };
  const cursorX = 420;
  const cursorY = 130;

  // World coordinate under cursor at 1x
  const worldXBefore = (cursorX - initial.panX) / initial.scale;
  const worldYBefore = (cursorY - initial.panY) / initial.scale;

  const zoomed = computeFocalPointZoom(initial, 1.8, cursorX, cursorY, sampleDims);
  assert.equal(zoomed.scale, 1.8);

  // World coordinate under the exact same cursor after zooming to 1.8x
  const worldXAfter = (cursorX - zoomed.panX) / zoomed.scale;
  const worldYAfter = (cursorY - zoomed.panY) / zoomed.scale;

  assert.ok(Math.abs(worldXAfter - worldXBefore) < 1e-6);
  assert.ok(Math.abs(worldYAfter - worldYBefore) < 1e-6);

  // Zooming further to 2.5x around a new cursor location also preserves that new focal point
  const cursor2X = 610;
  const cursor2Y = 95;
  const world2XBefore = (cursor2X - zoomed.panX) / zoomed.scale;
  const world2YBefore = (cursor2Y - zoomed.panY) / zoomed.scale;

  const zoomedFurther = computeFocalPointZoom(zoomed, 2.5, cursor2X, cursor2Y, sampleDims);
  const world2XAfter = (cursor2X - zoomedFurther.panX) / zoomedFurther.scale;
  const world2YAfter = (cursor2Y - zoomedFurther.panY) / zoomedFurther.scale;

  assert.ok(Math.abs(world2XAfter - world2XBefore) < 1e-6);
  assert.ok(Math.abs(world2YAfter - world2YBefore) < 1e-6);
});

test('computePinchZoomPan anchors zoom at the midpoint between two touch points and tracks midpoint pan', () => {
  const startCamera = { scale: 1.2, panX: -100, panY: -20 };
  const startMidX = 500;
  const startMidY = 140;
  const startDist = 120;

  // World coordinate under the pinch midpoint at start of gesture
  const worldMidX0 = (startMidX - startCamera.panX) / startCamera.scale;
  const worldMidY0 = (startMidY - startCamera.panY) / startCamera.scale;

  // Fingers spread to 180px (1.5x pinch ratio -> scale 1.8) and midpoint shifts slightly left/up
  const currentDist = 180;
  const currentMidX = 470;
  const currentMidY = 125;

  const nextCam = computePinchZoomPan(
    startCamera,
    startDist,
    startMidX,
    startMidY,
    currentDist,
    currentMidX,
    currentMidY,
    sampleDims
  );

  assert.ok(Math.abs(nextCam.scale - 1.8) < 1e-6);

  // Verify the initial world midpoint is now located directly under (currentMidX, currentMidY)
  const screenXOfWorldMid = nextCam.panX + worldMidX0 * nextCam.scale;
  const screenYOfWorldMid = nextCam.panY + worldMidY0 * nextCam.scale;
  assert.ok(Math.abs(screenXOfWorldMid - currentMidX) < 1e-6);
  assert.ok(Math.abs(screenYOfWorldMid - currentMidY) < 1e-6);
});

test('interpolateCameraState smoothly converges to target without focal point drift', () => {
  let current = { scale: 1.0, panX: 0, panY: 0 };
  const focalX = 350;
  const focalY = 110;
  const worldX = (focalX - current.panX) / current.scale;
  const worldY = (focalY - current.panY) / current.scale;
  const target = computeFocalPointZoom(current, 2.0, focalX, focalY, sampleDims);

  for (let i = 0; i < 60; i++) {
    const step = interpolateCameraState(current, target, 0.25, sampleDims, {
      focalX,
      focalY,
      worldX,
      worldY
    });
    current = step.state;
    // At every intermediate animation frame, the focal world point stays locked under (focalX, focalY)
    const frameWorldX = (focalX - current.panX) / current.scale;
    const frameWorldY = (focalY - current.panY) / current.scale;
    assert.ok(Math.abs(frameWorldX - worldX) < 1e-4);
    assert.ok(Math.abs(frameWorldY - worldY) < 1e-4);
    if (step.settled) break;
  }

  assert.ok(Math.abs(current.scale - target.scale) < 0.002);
  assert.ok(Math.abs(current.panX - target.panX) < 0.5);
  assert.ok(Math.abs(current.panY - target.panY) < 0.5);
});

test('computeWheelTargetScale zooms in on negative deltaY and zooms out on positive deltaY', () => {
  const zoomedIn = computeWheelTargetScale(1.0, -100, 0);
  assert.ok(zoomedIn > 1.15 && zoomedIn < 1.35);

  const zoomedOut = computeWheelTargetScale(zoomedIn, 100, 0);
  assert.ok(Math.abs(zoomedOut - 1.0) < 1e-4);
});

test('computeStickyColumnCounterOffset returns exact local offset so sticky column stays at viewport left=0', () => {
  const scale = 1.75;
  const panX = -210;
  const localOffset = computeStickyColumnCounterOffset(panX, scale);
  // Screen X of sticky column = panX + localOffset * scale === 0
  assert.ok(Math.abs(panX + localOffset * scale) < 1e-6);
});

test('computeStaticStickyColumnLayout keeps rendered visual width invariant across all zoom scales', () => {
  for (const baseW of [94, 48]) {
    for (const scale of [1.0, 1.35, 1.8, 2.4, 3.2]) {
      const layout = computeStaticStickyColumnLayout(baseW, scale, 6);
      assert.ok(Math.abs(layout.renderedVisualWidthPx - baseW) < 1e-6);
      assert.ok(Math.abs(layout.unscaledColWidthPx * scale - baseW) < 1e-6);
      assert.ok(Math.abs(layout.innerCounterScale * scale - 1.0) < 1e-6);
    }
  }
});

test('shouldSuppressFretboardTouchContextMenu suppresses touch contextmenu inside fretboard viewport unless inspect mode or desktop right-click', () => {
  // Touch inside fretboard viewport without inspect mode -> suppress!
  assert.equal(
    shouldSuppressFretboardTouchContextMenu({
      isInsideFretboardViewport: true,
      isTouchOrigin: true,
      isTouchInspectModeActive: false
    }),
    true
  );

  // Touch inside fretboard viewport WITH inspect mode -> allow!
  assert.equal(
    shouldSuppressFretboardTouchContextMenu({
      isInsideFretboardViewport: true,
      isTouchOrigin: true,
      isTouchInspectModeActive: true
    }),
    false
  );

  // Desktop mouse right-click inside fretboard viewport -> allow!
  assert.equal(
    shouldSuppressFretboardTouchContextMenu({
      isInsideFretboardViewport: true,
      isTouchOrigin: false,
      isTouchInspectModeActive: false
    }),
    false
  );

  // Touch outside fretboard viewport (e.g., Chord Card long-press) -> allow!
  assert.equal(
    shouldSuppressFretboardTouchContextMenu({
      isInsideFretboardViewport: false,
      isTouchOrigin: true,
      isTouchInspectModeActive: false
    }),
    false
  );
});

test('computeFretboardTouchAction preserves pan-y at 1x so 1-finger vertical page scroll works everywhere', () => {
  const mobileHorizontalScrollDims: ViewportDimensions = {
    viewportWidth: 360,
    viewportHeight: 280,
    contentWidth: 980,
    contentHeight: 280
  };
  const mobileVerticalNeckDims: ViewportDimensions = {
    viewportWidth: 360,
    viewportHeight: 400,
    contentWidth: 360,
    contentHeight: 680
  };

  assert.equal(
    computeFretboardTouchAction({ scale: 1.0, dims: mobileHorizontalScrollDims, isVerticalMode: false }),
    'pan-y'
  );
  assert.equal(
    computeFretboardTouchAction({ scale: 1.0, dims: mobileVerticalNeckDims, isVerticalMode: true }),
    'pan-y'
  );
  assert.equal(hasVerticalCameraOverflow(1.0, mobileVerticalNeckDims, true), false);

  // When zoomed in with vertical overflow, allow 2D map pan via touch-action: none
  assert.equal(
    computeFretboardTouchAction({ scale: 1.6, dims: mobileHorizontalScrollDims, isVerticalMode: false }),
    'none'
  );
});

test('resolveTouchPanGesture yields vertical 1-finger swipes to native browser scroll at 1x zoom', () => {
  const mobileHorizontalScrollDims: ViewportDimensions = {
    viewportWidth: 360,
    viewportHeight: 280,
    contentWidth: 980,
    contentHeight: 280
  };

  // Vertical 1-finger swipe up/down on horizontally scrollable fretboard -> yield to native 1-finger scroll!
  const verticalSwipe = resolveTouchPanGesture({
    dx: 4,
    dy: -38,
    currentAxisLock: null,
    scale: 1.0,
    dims: mobileHorizontalScrollDims,
    isVerticalMode: false
  });
  assert.equal(verticalSwipe.axisLock, 'y');
  assert.equal(verticalSwipe.shouldPreventDefault, false);
  assert.equal(verticalSwipe.allowPanX, false);
  assert.equal(verticalSwipe.allowPanY, false);

  // Horizontal 1-finger swipe left/right on horizontally scrollable fretboard -> pan frets smoothly!
  const horizontalSwipe = resolveTouchPanGesture({
    dx: -42,
    dy: 6,
    currentAxisLock: null,
    scale: 1.0,
    dims: mobileHorizontalScrollDims,
    isVerticalMode: false
  });
  assert.equal(horizontalSwipe.axisLock, 'x');
  assert.equal(horizontalSwipe.shouldPreventDefault, true);
  assert.equal(horizontalSwipe.allowPanX, true);
  assert.equal(horizontalSwipe.allowPanY, false);

  // Once locked on vertical scroll ('y'), stay yielded even if finger drifts horizontally
  const continuedVertical = resolveTouchPanGesture({
    dx: -60,
    dy: -80,
    currentAxisLock: 'y',
    scale: 1.0,
    dims: mobileHorizontalScrollDims,
    isVerticalMode: false
  });
  assert.equal(continuedVertical.axisLock, 'y');
  assert.equal(continuedVertical.shouldPreventDefault, false);

  // When zoomed in (scale = 1.8), 1-finger drag pans both X and Y inside the fretboard
  const zoomedPan = resolveTouchPanGesture({
    dx: 12,
    dy: -36,
    currentAxisLock: null,
    scale: 1.8,
    dims: mobileHorizontalScrollDims,
    isVerticalMode: false
  });
  assert.equal(zoomedPan.shouldPreventDefault, true);
  assert.equal(zoomedPan.allowPanX, true);
  assert.equal(zoomedPan.allowPanY, true);
});

