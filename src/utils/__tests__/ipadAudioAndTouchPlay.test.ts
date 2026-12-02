import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateAudioContextHealth } from '../../services/soundEngine';
import {
  createTouchStrumTracker,
  evaluateStrumCrossing,
  isPinchSpreadExceeded,
  resolveStrumTargetForString,
  shouldStartHighlightedStrum
} from '../fretboardTouchPlayEngine';
import { GripCandidate } from '../../types/pedalSteel';

test('evaluateAudioContextHealth detects closed, stalled interrupted/suspended, and frozen iOS audio clocks', () => {
  assert.equal(
    evaluateAudioContextHealth({
      state: 'closed',
      currentTime: 0,
      prevCurrentTime: 0,
      elapsedWallMs: 0
    }),
    'needs_rebuild'
  );

  assert.equal(
    evaluateAudioContextHealth({
      state: 'interrupted',
      currentTime: 4.2,
      prevCurrentTime: 4.2,
      elapsedWallMs: 200,
      resumePendingMs: 120
    }),
    'needs_resume'
  );

  assert.equal(
    evaluateAudioContextHealth({
      state: 'interrupted',
      currentTime: 4.2,
      prevCurrentTime: 4.2,
      elapsedWallMs: 500,
      resumePendingMs: 460
    }),
    'needs_rebuild'
  );

  assert.equal(
    evaluateAudioContextHealth({
      state: 'suspended',
      currentTime: 1.0,
      prevCurrentTime: 1.0,
      elapsedWallMs: 100,
      resumePendingMs: 750
    }),
    'needs_rebuild'
  );

  // Healthy running clock advancing normally
  assert.equal(
    evaluateAudioContextHealth({
      state: 'running',
      currentTime: 5.75,
      prevCurrentTime: 5.1,
      elapsedWallMs: 650
    }),
    'healthy'
  );

  // Silent iPadOS running state where currentTime stopped advancing for >= 600ms
  assert.equal(
    evaluateAudioContextHealth({
      state: 'running',
      currentTime: 5.1,
      prevCurrentTime: 5.1,
      elapsedWallMs: 650
    }),
    'needs_rebuild'
  );
});

test('isPinchSpreadExceeded distinguishes stationary multi-touch chords from deliberate pinch zoom', () => {
  assert.equal(isPinchSpreadExceeded(120, 126, 18), false);
  assert.equal(isPinchSpreadExceeded(120, 108, 18), false);
  assert.equal(isPinchSpreadExceeded(120, 140, 18), true);
  assert.equal(isPinchSpreadExceeded(120, 95, 18), true);
});

test('shouldStartHighlightedStrum activates cleanly on highlighted cells/columns or Touch Play lock', () => {
  assert.equal(
    shouldStartHighlightedStrum({
      startedOnHighlightedCell: true,
      startedOnHighlightedCol: false,
      touchPlayMode: false,
      isQuizMode: false,
      isTouchInspectMode: false,
      scale: 1
    }),
    true
  );

  assert.equal(
    shouldStartHighlightedStrum({
      startedOnHighlightedCell: false,
      startedOnHighlightedCol: false,
      touchPlayMode: false,
      isQuizMode: false,
      isTouchInspectMode: false,
      scale: 1
    }),
    false
  );

  assert.equal(
    shouldStartHighlightedStrum({
      startedOnHighlightedCell: false,
      startedOnHighlightedCol: false,
      touchPlayMode: true,
      isQuizMode: false,
      isTouchInspectMode: false,
      scale: 1.8
    }),
    true
  );

  // Never hijack Blind Quiz taps or Touch-to-Menu inspect taps
  assert.equal(
    shouldStartHighlightedStrum({
      startedOnHighlightedCell: true,
      startedOnHighlightedCol: true,
      touchPlayMode: true,
      isQuizMode: true,
      isTouchInspectMode: false,
      scale: 1
    }),
    false
  );
});

test('resolveStrumTargetForString targets straight/slant grips, Grip Lab strings, and highlighted tones while skipping blank strings', () => {
  const slantGrip = {
    fret: 5,
    isSlant: true,
    strings: [null, null, '5', '3', 'R', null, null, null, null, null],
    stringFrets: [null, null, 6, 5, 5, null, null, null, null, null]
  } as unknown as GripCandidate;

  assert.equal(
    resolveStrumTargetForString({
      stringIdx: 2,
      hoveredFret: 5,
      highlightedFret: 5,
      effectiveGripOverride: slantGrip,
      selectedStrings: {},
      isGripAnalyzer: false,
      isCellHighlighted: () => false
    }),
    6
  );

  // Skip string outside the grip cleanly
  assert.equal(
    resolveStrumTargetForString({
      stringIdx: 6,
      hoveredFret: 5,
      highlightedFret: 5,
      effectiveGripOverride: slantGrip,
      selectedStrings: {},
      isGripAnalyzer: false,
      isCellHighlighted: () => false
    }),
    null
  );

  // Grip Lab custom selected strings
  assert.equal(
    resolveStrumTargetForString({
      stringIdx: 4,
      hoveredFret: 8,
      highlightedFret: 3,
      effectiveGripOverride: null,
      selectedStrings: { 3: 3, 4: 4, 7: 3 },
      isGripAnalyzer: true,
      isCellHighlighted: () => false
    }),
    4
  );

  // Chord / Scale highlight at hovered or bar fret
  assert.equal(
    resolveStrumTargetForString({
      stringIdx: 5,
      hoveredFret: 4,
      highlightedFret: 3,
      effectiveGripOverride: null,
      selectedStrings: {},
      isGripAnalyzer: false,
      isCellHighlighted: (s, f) => s === 5 && f === 3
    }),
    3
  );
});

test('evaluateStrumCrossing supports smooth downward and upward real-time strums with anti-jitter cooldown', () => {
  let tracker = createTouchStrumTracker();

  // Downward strum across S1 -> S2 -> S2 (jitter) -> S3
  let r = evaluateStrumCrossing(tracker, 0, 1000, 110);
  assert.equal(r.shouldTrigger, true);
  tracker = r.nextState;

  // Same string stays silent
  r = evaluateStrumCrossing(tracker, 0, 1020, 110);
  assert.equal(r.shouldTrigger, false);

  // Cross onto S2
  r = evaluateStrumCrossing(tracker, 1, 1040, 110);
  assert.equal(r.shouldTrigger, true);
  tracker = r.nextState;

  // Immediate reverse back onto S1 within 110ms cooldown is debounced
  r = evaluateStrumCrossing(tracker, 0, 1070, 110);
  assert.equal(r.shouldTrigger, false);
  tracker = r.nextState;

  // Upward re-pluck of S2 after cooldown elapsed succeeds
  r = evaluateStrumCrossing(tracker, 1, 1200, 110);
  assert.equal(r.shouldTrigger, true);
});
