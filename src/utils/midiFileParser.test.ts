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

import {
  convertBuilderEventsToRhythmEvents,
  parseMelodyNotationTokens,
  staffOffsetToKeyDegreeEvent
} from '../components/EngravedRhythmSvg';

test('convertBuilderEventsToRhythmEvents preserves durations, dots, triplets, ties, rests, articulations, and beat-bucket beams', () => {
  const converted = convertBuilderEventsToRhythmEvents([
    { degree: '1', duration: 'q', dotted: true, tieNext: true, articulation: 'accent' },
    { degree: '1', duration: '8', articulation: 'staccato' },
    { degree: 'R', isRest: true, duration: 'q' },
    { degree: '1', duration: '8', tuplet: true },
    { degree: '1', duration: '8', tuplet: true },
    { degree: '1', duration: '8', tuplet: true }
  ]);

  assert.equal(converted.length, 6);
  assert.equal(converted[0].kind, 'note');
  assert.equal(converted[0].duration, 'q');
  assert.equal(converted[0].dotted, true);
  assert.equal(converted[0].tieNext, true);
  assert.equal(converted[0].accent, 'caret');

  assert.equal(converted[1].duration, '8');
  assert.equal(converted[1].accent, 'staccato');

  assert.equal(converted[2].kind, 'rest');
  assert.equal(converted[2].duration, 'q');

  // Triplet eighth notes should have triplet=true and share a beamGroup
  assert.equal(converted[3].triplet, true);
  assert.equal(converted[4].triplet, true);
  assert.equal(converted[5].triplet, true);
  assert.ok(converted[3].beamGroup !== undefined);
  assert.equal(converted[3].beamGroup, converted[4].beamGroup);
  assert.equal(converted[4].beamGroup, converted[5].beamGroup);
});

test('parseMelodyNotationTokens places notes on true diatonic staff positions for selected keyRoot and computes contextual accidentals', () => {
  // In Key of G (1 sharp: F#):
  // Degree 1 = G4 (treble staffLineOffset = 2, bottom line E4 is 0, F4 is 1, G4 is 2)
  // Degree 7 = F#5 (treble staffLineOffset = 8, top line F5; since F# is in G major key signature, displayAccidental should be ''!)
  // Degree b7 = F5 natural (cancels F# in G major key signature -> displayAccidental should be 'n'!)
  const gMajorTokens = parseMelodyNotationTokens('', 'G', 'treble', [
    { degree: '1', duration: 'q', octaveShift: 0 },
    { degree: '7', duration: 'q', octaveShift: 0 },
    { degree: 'b7', duration: 'q', octaveShift: 0 },
    { degree: '#4', duration: 'q', octaveShift: 0 }
  ]);

  assert.equal(gMajorTokens.length, 4);
  // Degree 1 in G -> G4 -> staffLineOffset 2
  assert.equal(gMajorTokens[0].letter, 'G');
  assert.equal(gMajorTokens[0].staffLineOffset, 2);
  assert.equal(gMajorTokens[0].displayAccidental, '');

  // Degree 7 in G -> F#5 -> staffLineOffset 8, F# is in key signature so no redundant accidental
  assert.equal(gMajorTokens[1].letter, 'F');
  assert.equal(gMajorTokens[1].staffLineOffset, 8);
  assert.equal(gMajorTokens[1].displayAccidental, '');

  // Degree b7 in G -> F5 natural -> staffLineOffset 8, displays natural ('n') to cancel key signature F#
  assert.equal(gMajorTokens[2].letter, 'F');
  assert.equal(gMajorTokens[2].staffLineOffset, 8);
  assert.equal(gMajorTokens[2].displayAccidental, 'n');

  // Degree #4 in G -> C#5 -> staffLineOffset 5, displays sharp ('#')
  assert.equal(gMajorTokens[3].letter, 'C');
  assert.equal(gMajorTokens[3].staffLineOffset, 5);
  assert.equal(gMajorTokens[3].displayAccidental, '#');

  // In Key of F (1 flat: Bb):
  // Degree 4 = Bb4 (staffLineOffset 4 -> B4 line, Bb is in key signature so displayAccidental === '')
  // Degree #4 = B4 natural (staffLineOffset 4 -> B4 line, cancels key signature Bb so displayAccidental === 'n')
  const fMajorTokens = parseMelodyNotationTokens('', 'F', 'treble', [
    { degree: '1', duration: 'q', octaveShift: 0 },
    { degree: '4', duration: 'q', octaveShift: 0 },
    { degree: '#4', duration: 'q', octaveShift: 0 }
  ]);
  assert.equal(fMajorTokens[0].letter, 'F');
  assert.equal(fMajorTokens[0].staffLineOffset, 1); // F4 space = step 1
  assert.equal(fMajorTokens[1].letter, 'B');
  assert.equal(fMajorTokens[1].staffLineOffset, 4); // B4 line = step 4
  assert.equal(fMajorTokens[1].displayAccidental, '');
  assert.equal(fMajorTokens[2].displayAccidental, 'n');
});

test('staffOffsetToKeyDegreeEvent converts clicked staff positions into scale degrees relative to keyRoot', () => {
  // Clicking B4 middle line (staffLineOffset = 4) in Key of F with 'key' accidental mode -> Bb4 -> degree '4'
  const clickedInF = staffOffsetToKeyDegreeEvent('treble', 4, 'key', 'F');
  assert.equal(clickedInF.degree, '4');
  assert.equal(clickedInF.midi, 70); // Bb4

  // Clicking B4 middle line (staffLineOffset = 4) in Key of F with 'natural' accidental mode -> B4 natural -> degree '#4'
  const clickedNatInF = staffOffsetToKeyDegreeEvent('treble', 4, 'natural' as any, 'F');
  assert.equal(clickedNatInF.degree, '#4');
  assert.equal(clickedNatInF.midi, 71); // B4

  // Clicking F5 top line (staffLineOffset = 8) in Key of G with 'key' accidental mode -> F#5 -> degree '7'
  const clickedInG = staffOffsetToKeyDegreeEvent('treble', 8, 'key', 'G');
  assert.equal(clickedInG.degree, '7');
  assert.equal(clickedInG.midi, 78); // F#5
});

