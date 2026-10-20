import test from 'node:test';
import assert from 'node:assert/strict';
import { COPEDENT_PRESETS } from '../constants/copedents';
import { Note, PedalSteelGuitar, applyAutoBarlines } from './musicTheory';
import {
  midiToStaffCoordinates,
  staffLineOffsetToMidi,
  convertTabStepsToEngravedBeats,
  findOptimalPedalSteelTabForPitch,
  solveOptimalPedalSteelBeatVoicing,
  getTabNoteSoundingMidi,
  getKeySignatureSpec,
  normalizeKeySignatureRoot,
  computeEngravedScoreLayout
} from './notationEngravingEngine';
import {
  buildSampleMidiBytes,
  parseStandardMidiFileBytes,
  transcribeMidiToPedalSteelTab
} from './midiFileParser';
import { parseMelodyNotationTokens } from '../components/EngravedRhythmSvg';

test('all artist copedents (including the 13 Universal copedents) exist and initialize PedalSteelGuitar cleanly', () => {
  const newUniversalKeys = [
    'u12_sierra',
    'u12_newman',
    'u12_baucum',
    'u12_naccarato',
    'u12_mcham',
    'u12_wright_bb6',
    'u12_cox_d13',
    'u12_perlowin',
    'u12_dixon',
    'u12_anderson',
    'u12_lee_d12x',
    'u12_murray_b6',
    'u12_kappen_u10'
  ];

  for (const key of newUniversalKeys) {
    const preset = COPEDENT_PRESETS[key];
    assert.ok(preset, `Expected preset ${key} to exist`);
    assert.ok(preset.data.openStrings.length >= 10, `Expected ${key} to have at least 10 strings`);
    const psg = new PedalSteelGuitar(preset.data, {});
    assert.equal(psg.notes.length, preset.data.openStrings.length);
  }

  for (const [key, preset] of Object.entries(COPEDENT_PRESETS)) {
    const psg = new PedalSteelGuitar(preset.data, {});
    assert.ok(psg.notes.length >= 8, `Preset ${key} initialized with ${psg.notes.length} strings`);
  }
});

test('midiToStaffCoordinates and staffLineOffsetToMidi round-trip diatonic pitches accurately with zero octave drift', () => {
  // Middle C (MIDI 60) is diatonicStep 28 (4 * 7 + 0), which is staffLineOffset -2 on Treble Clef
  const posC4 = midiToStaffCoordinates(60, 'treble', false);
  assert.equal(posC4.diatonicStep, 28);
  assert.equal(posC4.staffLineOffset, -2);
  assert.equal(posC4.accidental, '');
  assert.equal(staffLineOffsetToMidi('treble', -2, 0).midi, 60);
  assert.equal(new Note('C4').num, 60);

  // F#4 (MIDI 66) -> F4 is staffLineOffset 1 on Treble Clef + 1 semitone
  const posFs4 = midiToStaffCoordinates(66, 'treble', false);
  assert.equal(posFs4.accidental, '#');
  assert.equal(staffLineOffsetToMidi('treble', posFs4.staffLineOffset, 1).midi, 66);
  assert.equal(new Note('F#4').num, 66);
});

test('key-signature-aware staff clicking and accidental suppression prevent redundant accidentals', () => {
  assert.equal(normalizeKeySignatureRoot('A#'), 'Bb');
  assert.equal(normalizeKeySignatureRoot('D#'), 'Eb');
  assert.equal(normalizeKeySignatureRoot('G'), 'G');

  // In Key of G (1 sharp: F#), clicking F4 (offset 1 on treble) in 'key' mode produces F#4 (MIDI 66)
  const fInKeyOfG = staffLineOffsetToMidi('treble', 1, 'key', 'G');
  assert.equal(fInKeyOfG.midi, 66);
  assert.equal(fInKeyOfG.pitchName, 'F#4');

  // In Key of F (1 flat: Bb), clicking B4 (offset 4 on treble) in 'key' mode produces Bb4 (MIDI 70)
  const bInKeyOfF = staffLineOffsetToMidi('treble', 4, 'key', 'F');
  assert.equal(bInKeyOfF.midi, 70);
  assert.equal(bInKeyOfF.pitchName, 'Bb4');

  // Verify computeEngravedScoreLayout suppresses redundant '#' on F#4 in Key of G,
  // and emits 'n' (natural) when F4 natural appears in Key of G!
  const e9 = new PedalSteelGuitar(COPEDENT_PRESETS['e9_emmons'].data, {});
  const steps = [
    {
      type: 'note' as const,
      duration: 'q' as const,
      notes: {
        0: { fret: 0, mechs: [], art: 'pluck', tie: false, midi: 66 } // F#4
      }
    },
    {
      type: 'note' as const,
      duration: 'q' as const,
      notes: {
        3: { fret: 1, mechs: [], art: 'pluck', tie: false, midi: 65 } // F4 natural
      }
    }
  ];
  const { beats } = convertTabStepsToEngravedBeats(steps, 10, 'q');
  const layoutsInG = computeEngravedScoreLayout(beats, e9, '4/4', 'treble', false, 'G');
  assert.equal(layoutsInG[0].notes[0].displayAccidental, '', 'F#4 in Key of G should suppress sharp accidental');
  assert.equal(layoutsInG[1].notes[0].displayAccidental, 'n', 'F4 natural in Key of G should show natural accidental');
});

test('bi-directional staff-to-tab round-trip: clicking any staff line/space solves exact tab fret/string and re-engraves at the identical staff position and MIDI pitch', () => {
  const e9 = new PedalSteelGuitar(COPEDENT_PRESETS['e9_emmons'].data, {});
  const c6 = new PedalSteelGuitar(COPEDENT_PRESETS['c6_default'].data, {});

  for (const psg of [e9, c6]) {
    const seenTokens = new Set<string>();
    for (let offset = -2; offset <= 10; offset++) {
      const { midi } = staffLineOffsetToMidi('treble', offset, 0, 'C');
      const solved = findOptimalPedalSteelTabForPitch(midi, psg, null, new Set());
      assert.ok(solved, `Expected solution for treble offset ${offset} (MIDI ${midi})`);

      assert.equal(solved.midi, midi, `Expected solved.midi (${solved.midi}) === clicked midi (${midi})`);
      assert.ok(Array.isArray(solved.mechs), 'Expected solved.mechs to be an array');

      const soundingMidi = getTabNoteSoundingMidi(psg, solved.stringIdx, solved.fret, solved.mechs);
      assert.equal(
        soundingMidi,
        midi,
        `Tab cell S${solved.stringIdx + 1} F${solved.fret} (${solved.mechSuffix}) sounded MIDI ${soundingMidi} instead of ${midi}`
      );

      seenTokens.add(`S${solved.stringIdx}:${solved.cellToken}`);

      const steps = [
        {
          type: 'note' as const,
          duration: 'q' as const,
          notes: {
            [solved.stringIdx]: {
              fret: solved.fret,
              mechs: solved.mechs,
              midi: solved.midi,
              art: 'pluck',
              tie: false
            }
          }
        }
      ];
      const { beats } = convertTabStepsToEngravedBeats(steps, psg.notes.length);
      const layouts = computeEngravedScoreLayout(beats, psg, '4/4', 'treble', false, 'C');
      assert.equal(layouts[0].notes.length, 1);
      assert.equal(layouts[0].notes[0].midi, midi);
      assert.equal(layouts[0].notes[0].staffLineOffset, offset);
    }
    assert.equal(seenTokens.size, 13, 'Expected 13 distinct staff steps to map to 13 distinct tab positions');
  }
});

test('solveOptimalPedalSteelBeatVoicing voices multi-note chords at a unified single bar fret on distinct strings', () => {
  const e9 = new PedalSteelGuitar(COPEDENT_PRESETS['e9_emmons'].data, {});
  const cMajorVoicing = solveOptimalPedalSteelBeatVoicing([60, 64, 67], e9, null);
  const entries = Object.entries(cMajorVoicing);
  assert.equal(entries.length, 3, 'Expected 3 distinct strings for C Major triad');

  const frets = new Set(entries.map(([, v]) => v.fret));
  assert.equal(frets.size, 1, `Expected unified single bar fret for C Major triad, got frets: ${[...frets].join(',')}`);

  const soundedMidis = entries
    .map(([sKey, v]) => getTabNoteSoundingMidi(e9, parseInt(sKey, 10), v.fret, v.mechs))
    .sort((a, b) => a - b);
  assert.deepEqual(soundedMidis, [60, 64, 67]);
});

test('rest durations and dotted rests convert and layout properly on the staff', () => {
  const e9 = new PedalSteelGuitar(COPEDENT_PRESETS['e9_emmons'].data, {});
  const restSteps = [
    { type: 'note' as const, duration: 'w' as const, isRest: true, chordLabel: 'REST', notes: {} },
    { type: 'note' as const, duration: 'h' as const, isRest: true, dotted: true, chordLabel: 'REST', notes: {} },
    { type: 'note' as const, duration: 'q' as const, isRest: true, chordLabel: 'REST', notes: {} },
    { type: 'note' as const, duration: '8' as const, isRest: true, chordLabel: 'REST', notes: {} },
    { type: 'note' as const, duration: '16' as const, isRest: true, chordLabel: 'REST', notes: {} }
  ];
  const { beats } = convertTabStepsToEngravedBeats(restSteps, 10, 'q');
  const layouts = computeEngravedScoreLayout(beats, e9, '4/4', 'grand', false, 'C');
  assert.equal(layouts.length, 5);
  assert.deepEqual(
    layouts.map(l => ({ isRest: l.beat.isRest, duration: l.beat.duration, dotted: Boolean(l.beat.dotted) })),
    [
      { isRest: true, duration: 'w', dotted: false },
      { isRest: true, duration: 'h', dotted: true },
      { isRest: true, duration: 'q', dotted: false },
      { isRest: true, duration: '8', dotted: false },
      { isRest: true, duration: '16', dotted: false }
    ]
  );
});

test('Standard MIDI (.mid) parser and Pedal Steel auto-transcriber parse notes, chords, rests, tempo, and key signature accurately', () => {
  const e9 = new PedalSteelGuitar(COPEDENT_PRESETS['e9_emmons'].data, {});
  const sample = buildSampleMidiBytes();
  const parsed = parseStandardMidiFileBytes(sample.bytes);

  assert.equal(parsed.bpm, 108);
  assert.equal(parsed.timeSig, '4/4');
  assert.equal(parsed.keySignature, 'G');
  assert.ok(parsed.tracks.length >= 1);
  assert.ok(parsed.notes.length >= 6);

  const result = transcribeMidiToPedalSteelTab(sample.bytes, e9, {
    fileName: sample.fileName
  });

  assert.equal(result.bpm, 108);
  assert.equal(result.timeSig, '4/4');
  assert.equal(result.keySignature, 'G');
  assert.ok(result.totalNotesParsed >= 6);

  const noteSteps = result.steps.filter(s => s.type === 'note' && !s.isRest);
  assert.ok(noteSteps.length >= 3, 'Expected at least 3 non-rest note/chord steps');

  // Verify every solved tab note sounds its exact recorded MIDI pitch
  for (const step of noteSteps) {
    for (const [sKey, noteCell] of Object.entries(step.notes || {})) {
      const sIdx = parseInt(sKey, 10);
      const sounded = getTabNoteSoundingMidi(e9, sIdx, noteCell.fret, noteCell.mechs);
      assert.equal(sounded, noteCell.midi, `Transcribed MIDI note on S${sIdx + 1} should match cell.midi`);
    }
  }
});

test('sticky note duration persists through convertTabStepsToEngravedBeats and applyAutoBarlines', () => {
  const formatted = applyAutoBarlines([], 0, '4/4', true, true, '8');
  assert.equal(formatted.steps[0].duration, '8');

  const { beats } = convertTabStepsToEngravedBeats(
    [{ type: 'note', notes: {} }],
    10,
    '16'
  );
  assert.equal(beats[0].duration, '16');
});

test('parseMelodyNotationTokens parses scale degrees, durations, dots, and rests', () => {
  const tokens = parseMelodyNotationTokens('1:8 2:8 3:q. R:q 5↑:h');
  assert.equal(tokens.length, 5);
  assert.equal(tokens[0].degreeLabel, '1');
  assert.equal(tokens[0].duration, '8');
  assert.equal(tokens[2].dotted, true);
  assert.equal(tokens[3].isRest, true);
});
