import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_C6_COPEDENT, DEFAULT_E9_COPEDENT } from '../../constants/copedents';
import { PedalSteelGuitar } from '../musicTheory';
import {
  computeAutoScrollTargetLeft,
  computeChunkedVirtualWindow,
  computeVisibleBeatRangeForSteps,
  findActivePlayheadEventIndex,
  findRibbonIndexForStep,
  findStepIndexAtScrollX,
  getPsgTuningSignature
} from '../tabPlaybackWindowing';
import { soundEngine } from '../../services/soundEngine';

test('getPsgTuningSignature ignores psg.actuated changes and reacts to tuning/copedent changes', () => {
  const e9Open = new PedalSteelGuitar(DEFAULT_E9_COPEDENT);
  const e9Pulled = e9Open.withActuatedState({ A: true, B: true });
  const e9Knee = e9Open.withActuatedState({ LKL: true });

  const sigOpen = getPsgTuningSignature(e9Open);
  const sigPulled = getPsgTuningSignature(e9Pulled);
  const sigKnee = getPsgTuningSignature(e9Knee);

  assert.equal(sigOpen, sigPulled);
  assert.equal(sigOpen, sigKnee);

  const c6 = new PedalSteelGuitar(DEFAULT_C6_COPEDENT);
  assert.notEqual(sigOpen, getPsgTuningSignature(c6));

  const customE9Data = JSON.parse(JSON.stringify(DEFAULT_E9_COPEDENT));
  customE9Data.mechanisms.A[4] = 1; // Alter pedal A interval on string 5
  const customE9 = new PedalSteelGuitar(customE9Data);
  assert.notEqual(sigOpen, getPsgTuningSignature(customE9));
});

test('findStepIndexAtScrollX resolves exact step index across 160-measure mixed bar/note layout', () => {
  assert.equal(findStepIndexAtScrollX([], 500), 0);

  // Build 160 measures * 5 steps/bar (4 x 64px note cols + 1 x 24px bar col = 800 steps)
  const offsets: number[] = [];
  let accX = 146;
  for (let i = 0; i < 800; i++) {
    offsets.push(accX);
    const isBar = i % 5 === 4;
    accX += isBar ? 24 : 64;
  }

  assert.equal(findStepIndexAtScrollX(offsets, 0), 0);
  assert.equal(findStepIndexAtScrollX(offsets, 146), 0);
  assert.equal(findStepIndexAtScrollX(offsets, 146 + 64), 1);

  // Measure 101 starts at step 500 (100 * 280px = 28,000 + 146 = 28,146)
  assert.equal(findStepIndexAtScrollX(offsets, offsets[500]), 500);
  assert.equal(findStepIndexAtScrollX(offsets, offsets[500] + 30), 500);

  // Barline column (24px wide) at index 504
  assert.equal(findStepIndexAtScrollX(offsets, offsets[504]), 504);
  assert.equal(findStepIndexAtScrollX(offsets, offsets[504] + 23), 504);
  assert.equal(findStepIndexAtScrollX(offsets, offsets[504] + 24), 505);

  // Past end clamps to last index
  assert.equal(findStepIndexAtScrollX(offsets, 999999), 799);
});

test('computeChunkedVirtualWindow keeps window stable across 20-step chunks on long MIDI scores', () => {
  const shortWin = computeChunkedVirtualWindow(25, 80);
  assert.deepEqual(shortWin, { start: 0, end: 80, isVirtualized: false });

  // Long 1,200-step score: anchors 40..59 share exact quantized start=5, end=115
  const baseline = computeChunkedVirtualWindow(40, 1200);
  assert.deepEqual(baseline, { start: 5, end: 115, isVirtualized: true });
  for (let anchor = 41; anchor <= 59; anchor++) {
    assert.deepEqual(computeChunkedVirtualWindow(anchor, 1200), baseline);
  }

  // Advancing into next chunk (anchor=60) shifts cleanly
  const nextChunk = computeChunkedVirtualWindow(60, 1200);
  assert.deepEqual(nextChunk, { start: 25, end: 135, isVirtualized: true });

  // End clamp
  const tail = computeChunkedVirtualWindow(1195, 1200);
  assert.deepEqual(tail, { start: 1145, end: 1200, isVirtualized: true });
});

test('computeVisibleBeatRangeForSteps maps mixed bar/note step windows to clamped beat ranges', () => {
  assert.equal(computeVisibleBeatRangeForSteps({}, 0, 50, 0), undefined);

  // Build stepToBeatIdx across 100 measures (every 5th step is a barline without a beat)
  const stepToBeatIdx: Record<number, number> = {};
  let beatCounter = 0;
  for (let s = 0; s < 500; s++) {
    if (s % 5 !== 4) {
      stepToBeatIdx[s] = beatCounter++;
    }
  }
  const totalBeats = beatCounter; // 400 beats

  // Window [100, 190) -> 18 measures (steps 100..189) cover beats 80..151, plus margin 2 => 78..153
  assert.deepEqual(
    computeVisibleBeatRangeForSteps(stepToBeatIdx, 100, 190, totalBeats, 2),
    { start: 78, end: 153 }
  );

  // Start edge clamps at 0
  assert.deepEqual(
    computeVisibleBeatRangeForSteps(stepToBeatIdx, 0, 12, totalBeats, 2),
    { start: 0, end: 11 }
  );

  // Tail edge clamps at totalBeats - 1
  assert.deepEqual(
    computeVisibleBeatRangeForSteps(stepToBeatIdx, 480, 500, totalBeats, 5),
    { start: 379, end: 399 }
  );

  // Window containing only bar step falls back safely
  assert.deepEqual(
    computeVisibleBeatRangeForSteps(stepToBeatIdx, 4, 5, totalBeats, 2),
    { start: 0, end: 2 }
  );
});

test('computeAutoScrollTargetLeft uses exact non-drifting coordinates through measure 120+', () => {
  const viewportWidth = 1000;
  const leftHeaderWidth = 146;

  // Inside playback dead-zone -> null (no scroll jump)
  assert.equal(
    computeAutoScrollTargetLeft({
      targetX: 28400,
      colWidth: 64,
      scrollLeft: 28000,
      viewportWidth,
      leftHeaderWidth,
      isPlaying: true
    }),
    null
  );

  // Approaching right edge at measure 120+ -> clean forward page turn aligned after sticky header
  const pageTurnTarget = computeAutoScrollTargetLeft({
    targetX: 33920,
    colWidth: 64,
    scrollLeft: 33100,
    viewportWidth,
    leftHeaderWidth,
    isPlaying: true
  });
  assert.equal(pageTurnTarget, 33920 - leftHeaderWidth - 36);

  // Playhead behind sticky header -> snaps cleanly back to active measure
  assert.equal(
    computeAutoScrollTargetLeft({
      targetX: 146,
      colWidth: 64,
      scrollLeft: 5000,
      viewportWidth,
      leftHeaderWidth,
      isPlaying: true
    }),
    0
  );

  // Paused manual click off-screen -> centers near 35% of viewport
  assert.equal(
    computeAutoScrollTargetLeft({
      targetX: 12000,
      colWidth: 64,
      scrollLeft: 0,
      viewportWidth,
      leftHeaderWidth,
      isPlaying: false
    }),
    12000 - 350
  );
});

test('findActivePlayheadEventIndex matches linear reference across 2,000 events and boundaries', () => {
  const events: { timeOffsetSec: number }[] = [];
  for (let i = 0; i < 2000; i++) {
    // Include occasional simultaneous event timestamps like multi-voice triggers
    const t = Math.floor(i / 2) * 0.2;
    events.push({ timeOffsetSec: t });
  }

  const linearRef = (elapsed: number, tol = 0.008) => {
    if (elapsed < 0) return 0;
    let active = 0;
    for (let i = 0; i < events.length; i++) {
      if (events[i].timeOffsetSec <= elapsed + tol) active = i;
      else break;
    }
    return active;
  };

  assert.equal(findActivePlayheadEventIndex([], 1.0), -1);
  assert.equal(findActivePlayheadEventIndex(events, -0.05), 0);
  assert.equal(findActivePlayheadEventIndex(events, 0), linearRef(0));

  for (const probe of [0.1, 0.195, 0.2, 12.399, 55.0, 149.795, 250.0]) {
    assert.equal(
      findActivePlayheadEventIndex(events, probe),
      linearRef(probe),
      `Mismatch at elapsed=${probe}`
    );
  }
});

test('findRibbonIndexForStep resolves note steps and preceding barlines in O(log N)', () => {
  const entries: { rawIdx: number }[] = [];
  for (let s = 0; s < 1000; s++) {
    if (s % 5 !== 4) {
      entries.push({ rawIdx: s });
    }
  }

  assert.equal(findRibbonIndexForStep([], 10), 0);
  assert.equal(findRibbonIndexForStep(entries, -5), 0);
  assert.equal(findRibbonIndexForStep(entries, 0), 0);
  assert.equal(findRibbonIndexForStep(entries, 3), 3);
  // Step 4 is a barline -> resolves to preceding note entry (rawIdx=3 -> index 3)
  assert.equal(findRibbonIndexForStep(entries, 4), 3);
  assert.equal(findRibbonIndexForStep(entries, 5), 4);
  // Step 504 is a barline -> preceding note entry is rawIdx=503 (403rd note step, 0-based index 403)
  assert.equal(findRibbonIndexForStep(entries, 504), 403);
  assert.equal(findRibbonIndexForStep(entries, 9999), entries.length - 1);
});

test('soundEngine scheduler tracks 1,000-event playhead accurately without O(N) drift and stops cleanly', () => {
  const originalGetCurrentAudioTime = soundEngine.getCurrentAudioTime.bind(soundEngine);
  let mockAudioTime = 100.0;
  soundEngine.getCurrentAudioTime = () => mockAudioTime;

  const triggeredIndices: number[] = [];
  try {
    const events = Array.from({ length: 1000 }, (_, idx) => ({
      stepIndex: idx,
      durationSec: 0.1,
      triggerAudio: () => {
        triggeredIndices.push(idx);
      }
    }));

    soundEngine.startSequenceScheduler({
      events,
      loop: false
    });

    assert.equal(soundEngine.isSequenceRunning(), true);
    // Initial 240ms lookahead triggers only the initial ~3 events (0, 1, 2), not the whole 1,000-event score
    assert.ok(triggeredIndices.length >= 2 && triggeredIndices.length <= 4);

    // seqStartTime is baseNow + 0.015 = 100.015
    assert.equal(soundEngine.getSequencePlayheadStep(), 0);

    mockAudioTime = 100.015 + 25.05;
    assert.equal(soundEngine.getSequencePlayheadStep(), 250);

    mockAudioTime = 100.015 + 75.05;
    assert.equal(soundEngine.getSequencePlayheadStep(), 750);

    mockAudioTime = 100.015 + 99.95;
    assert.equal(soundEngine.getSequencePlayheadStep(), 999);
  } finally {
    soundEngine.stopSequenceScheduler();
    soundEngine.getCurrentAudioTime = originalGetCurrentAudioTime;
  }

  assert.equal(soundEngine.isSequenceRunning(), false);
  assert.equal(soundEngine.getSequencePlayheadStep(), -1);
});
