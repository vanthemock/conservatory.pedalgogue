import test from 'node:test';
import assert from 'node:assert/strict';

import {
  computeSatbEngravingLayout,
  exportSatbScoreToMidiBytes,
  staffOffsetToSpelledPitch
} from '../satbEngravingLayout';
import {
  createEmptySatbScore,
  TICKS_PER_QUARTER,
  upsertVoiceEvent,
  VoiceEvent
} from '../satbScoreModel';
import { getKeySignature, parseSpelledPitch } from '../spelledPitch';
import { soundEngine } from '../../services/soundEngine';

function ev(
  id: string,
  startBeat: number,
  durBeats: number,
  pitchStr: string | null,
  extra: Partial<VoiceEvent> = {}
): VoiceEvent {
  return {
    id,
    startTick: startBeat * TICKS_PER_QUARTER,
    durationTicks: durBeats * TICKS_PER_QUARTER,
    pitch: pitchStr ? parseSpelledPitch(pitchStr) : null,
    ...extra
  };
}

test('satbEngravingLayout: Tenor F4 stays on Bass clef with upper ledger lines', () => {
  let score = createEmptySatbScore({
    keySignature: getKeySignature('C', 'major')
  });
  score = upsertVoiceEvent(score, 'T', ev('t0', 0, 1, 'F4'));

  const layout = computeSatbEngravingLayout(score);
  const tenorNote = layout.notes.find(n => n.voice === 'T');
  assert.ok(tenorNote);
  assert.equal(tenorNote.clef, 'bass');
  assert.equal(tenorNote.stemDirection, 'up');
  // G2=18, F4=31 -> offset = 13 -> ledger lines at 10 (C4) and 12 (E4)
  assert.equal(tenorNote.staffLineOffset, 13);
  assert.deepEqual(tenorNote.ledgerLines, [10, 12]);
});

test('satbEngravingLayout: emits ##, bb, and natural cancellations per measure and resets next bar', () => {
  const gMaj = getKeySignature('G', 'major'); // F# in key sig
  let score = createEmptySatbScore({
    keySignature: gMaj,
    timeSignature: { numerator: 4, denominator: 4 }
  });

  // Measure 0: F##4 -> F#4 (wait: F4 natural then F#4 natural? F4 natural emits 'n', F##4 emits '##', next measure F4 natural emits 'n' again)
  score = upsertVoiceEvent(score, 'S', ev('s0', 0, 1, 'F##4'));
  score = upsertVoiceEvent(score, 'S', ev('s1', 1, 1, 'F4'));
  score = upsertVoiceEvent(score, 'S', ev('s2', 2, 1, 'Bbb4'));
  // Measure 1 (beat 4): F#4 follows key sig -> '', F4 natural emits 'n'
  score = upsertVoiceEvent(score, 'S', ev('s3', 4, 1, 'F#4'));
  score = upsertVoiceEvent(score, 'S', ev('s4', 5, 1, 'F4'));

  const layout = computeSatbEngravingLayout(score);
  const sNotes = layout.notes.filter(n => n.voice === 'S');
  assert.equal(sNotes[0].displayAccidental, '##');
  assert.equal(sNotes[1].displayAccidental, 'n');
  assert.equal(sNotes[2].displayAccidental, 'bb');
  assert.equal(sNotes[3].displayAccidental, '');
  assert.equal(sNotes[4].displayAccidental, 'n');
});

test('satbEngravingLayout: resolves same-staff seconds, hollow/solid unisons, and packs accidentals', () => {
  let score = createEmptySatbScore({
    keySignature: getKeySignature('C', 'major')
  });
  // Soprano = G#4, Alto = F#4 (a 2nd apart on treble, both altered!)
  score = upsertVoiceEvent(score, 'S', ev('s0', 0, 1, 'G#4'));
  score = upsertVoiceEvent(score, 'A', ev('a0', 0, 1, 'F#4'));
  // Beat 1: Tenor = C3 (half note), Bass = C3 (quarter note) -> hollow/solid unison!
  score = upsertVoiceEvent(score, 'T', ev('t1', 1, 2, 'C3'));
  score = upsertVoiceEvent(score, 'B', ev('b1', 1, 1, 'C3'));

  const layout = computeSatbEngravingLayout(score);
  const s0 = layout.notes.find(n => n.eventId === 's0')!;
  const a0 = layout.notes.find(n => n.eventId === 'a0')!;
  assert.equal(a0.noteheadXOffset, 0);
  assert.equal(s0.noteheadXOffset, 10.5);
  assert.notEqual(s0.accidentalXOffset, a0.accidentalXOffset);

  const t1 = layout.notes.find(n => n.eventId === 't1')!;
  const b1 = layout.notes.find(n => n.eventId === 'b1')!;
  assert.notEqual(t1.noteheadXOffset, b1.noteheadXOffset);
});

test('satbEngravingLayout: staffOffsetToSpelledPitch honors key sig and double accidental overrides', () => {
  const ebMaj = getKeySignature('Eb', 'major'); // Bb, Eb, Ab
  // Treble offset 4 is B4 -> Bb4 in Eb major
  const pKey = staffOffsetToSpelledPitch('treble', 4, ebMaj, 'key');
  assert.deepEqual(pKey, { letter: 'B', alter: -1, octave: 4 });

  // Double sharp override on F4 (treble offset 1)
  const pDoubleSharp = staffOffsetToSpelledPitch('treble', 1, ebMaj, 2);
  assert.deepEqual(pDoubleSharp, { letter: 'F', alter: 2, octave: 4 });
});

test('exportSatbScoreToMidiBytes: emits valid Format 1 SMF with 5 tracks and minor key signature', () => {
  let score = createEmptySatbScore({
    title: 'Minor Chorale Test',
    keySignature: getKeySignature('C', 'minor'), // fifths = -3, mode = minor (1)
    tempoBpm: 80
  });
  score = upsertVoiceEvent(score, 'S', ev('s0', 0, 1, 'G4', { tieToNext: true }));
  score = upsertVoiceEvent(score, 'S', ev('s1', 1, 1, 'G4', { tieFromPrev: true }));
  score = upsertVoiceEvent(score, 'B', ev('b0', 0, 2, 'C3'));

  const bytes = exportSatbScoreToMidiBytes(score);
  const asciiHeader = String.fromCharCode(...bytes.slice(0, 4));
  assert.equal(asciiHeader, 'MThd');
  // Format = 1
  assert.equal((bytes[8] << 8) | bytes[9], 1);
  // Tracks = 5 (Meta + S, A, T, B)
  assert.equal((bytes[10] << 8) | bytes[11], 5);

  // Verify 5 MTrk chunks exist and Key Signature meta event (FF 59 02 FD 01) is present
  const hexStr = Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
  assert.ok(hexStr.includes('ff5902fd01')); // -3 (0xFD), minor (0x01)
  const trackCount = hexStr.split('4d54726b').length - 1;
  assert.equal(trackCount, 5);
});

test('soundEngine: SATB mixer state updates safely in headless environment', () => {
  soundEngine.setSatbVoiceMix({ solo: 'inner', muted: { S: false, A: false, T: true, B: false } });
  const mix = soundEngine.getSatbVoiceMix();
  assert.equal(mix.solo, 'inner');
  assert.equal(mix.muted.T, true);
  // Reset clean
  soundEngine.setSatbVoiceMix({ solo: null, muted: { S: false, A: false, T: false, B: false } });
});
