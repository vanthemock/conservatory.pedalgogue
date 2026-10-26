import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectMidiAnacrusisAndMeter,
  MidiParsedNoteEvent
} from './midiFileParser';
import {
  getBeatsPerMeasure,
  applyAutoBarlines
} from './musicTheory';
import { TabStep } from '../types/pedalSteel';

test('getBeatsPerMeasure supports all 10 studio time signatures', () => {
  assert.equal(getBeatsPerMeasure('4/4'), 4);
  assert.equal(getBeatsPerMeasure('2/4'), 2);
  assert.equal(getBeatsPerMeasure('2/2'), 4);
  assert.equal(getBeatsPerMeasure('3/4'), 3);
  assert.equal(getBeatsPerMeasure('3/8'), 1.5);
  assert.equal(getBeatsPerMeasure('6/8'), 3);
  assert.equal(getBeatsPerMeasure('9/8'), 4.5);
  assert.equal(getBeatsPerMeasure('12/8'), 6);
  assert.equal(getBeatsPerMeasure('5/4'), 5);
  assert.equal(getBeatsPerMeasure('7/8'), 3.5);
});

test('detectMidiAnacrusisAndMeter identifies pre-bar silence pickup in 4/4', () => {
  const ppq = 480;
  // First note starts on Beat 4 (tick = 3 * 480 = 1440) of a 4/4 count-in bar -> 1 beat pickup
  const notes: MidiParsedNoteEvent[] = [
    { trackIdx: 0, channel: 0, midi: 64, velocity: 90, startTick: 3 * ppq, endTick: 4 * ppq, durationTicks: ppq },
    { trackIdx: 0, channel: 0, midi: 60, velocity: 110, startTick: 4 * ppq, endTick: 6 * ppq, durationTicks: 2 * ppq },
    { trackIdx: 0, channel: 0, midi: 48, velocity: 110, startTick: 4 * ppq, endTick: 8 * ppq, durationTicks: 4 * ppq }
  ];

  const analysis = detectMidiAnacrusisAndMeter(notes, ppq, '4/4');
  assert.equal(analysis.pickupBeats, 1);
  assert.equal(analysis.measureCapacityBeats, 4);
});

test('detectMidiAnacrusisAndMeter scores harmonic & agogic weight to detect 1-beat pickup starting at tick 0', () => {
  const ppq = 480;
  // Two eighth-note pickup run-up notes (1 beat total) at tick 0 and 240, followed by heavy polyphonic downbeats at beat 1, 5, 9, 13
  const notes: MidiParsedNoteEvent[] = [
    // Pickup (Bar 0: 1 beat = two eighth notes)
    { trackIdx: 0, channel: 0, midi: 62, velocity: 72, startTick: 0, endTick: 240, durationTicks: 240 },
    { trackIdx: 0, channel: 0, midi: 64, velocity: 76, startTick: 240, endTick: 480, durationTicks: 240 }
  ];

  for (let bar = 0; bar < 4; bar++) {
    const downbeatTick = (1 + bar * 4) * ppq;
    // Bass root + triad on each downbeat with long duration and strong velocity
    notes.push(
      { trackIdx: 0, channel: 0, midi: 48, velocity: 115, startTick: downbeatTick, endTick: downbeatTick + 2 * ppq, durationTicks: 2 * ppq },
      { trackIdx: 0, channel: 0, midi: 60, velocity: 110, startTick: downbeatTick, endTick: downbeatTick + 2 * ppq, durationTicks: 2 * ppq },
      { trackIdx: 0, channel: 0, midi: 64, velocity: 108, startTick: downbeatTick, endTick: downbeatTick + 2 * ppq, durationTicks: 2 * ppq },
      { trackIdx: 0, channel: 0, midi: 67, velocity: 108, startTick: downbeatTick, endTick: downbeatTick + 2 * ppq, durationTicks: 2 * ppq }
    );
    // Light melody notes on beats 3 & 4 of the bar
    notes.push(
      { trackIdx: 0, channel: 0, midi: 69, velocity: 78, startTick: downbeatTick + 2 * ppq, endTick: downbeatTick + 3 * ppq, durationTicks: ppq },
      { trackIdx: 0, channel: 0, midi: 67, velocity: 75, startTick: downbeatTick + 3 * ppq, endTick: downbeatTick + 4 * ppq, durationTicks: ppq }
    );
  }

  const analysis = detectMidiAnacrusisAndMeter(notes, ppq, '4/4');
  assert.equal(analysis.pickupBeats, 1);
  assert.ok(analysis.candidateScores[1] > analysis.candidateScores[0]);
});

test('applyAutoBarlines places first barline after pickupBeats and subsequent barlines at full measure capacity', () => {
  // 1-beat pickup (quarter note) + 4 quarter notes (Bar 1) + 4 quarter notes (Bar 2)
  const rawSteps: TabStep[] = Array.from({ length: 9 }, (_, i) => ({
    type: 'note',
    duration: 'q',
    chordLabel: `N${i + 1}`,
    notes: { 0: { fret: i, mechs: [] } }
  }));

  const { steps } = applyAutoBarlines(rawSteps, 0, '4/4', true, true, 'q', 1);
  const barIndices = steps
    .map((s, idx) => (s.type === 'bar' ? idx : -1))
    .filter(idx => idx !== -1);

  // First barline immediately after step 0 (at index 1), second barline after 4 more quarter notes (at index 6), third barline after 4 more quarter notes (at index 11)
  assert.deepEqual(barIndices, [1, 6, 11]);
});
