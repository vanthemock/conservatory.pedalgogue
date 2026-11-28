import test from 'node:test';
import assert from 'node:assert/strict';
import { Note, Chord, Scale, PedalSteelGuitar, CHROMATIC_SMART, isSmartFlatKey, normalizeSmartKeyRoot, parseChordSymbolToken, computeProgressionVoiceLeading, applyAutoBarlines, computeTabNoteSemitoneDelta, formatFranklinTabNoteCell, resolveTabConnectionKind } from './musicTheory.ts';
import { DEFAULT_C6_COPEDENT, DEFAULT_E9_COPEDENT, C6_EXCLUSIVITY, E9_EXCLUSIVITY } from '../constants/copedents.ts';

test('Note class correctly parses pitch names and octaves', () => {
  const c3 = new Note('C3');
  assert.equal(c3.num, 48);
  assert.equal(c3.name, 'C3');
  assert.equal(c3.getPitchClass(), 0);

  const e4 = new Note('E4');
  assert.equal(e4.num, 64);
  assert.equal(e4.getPitchClass(), 4);

  const gSharp3 = new Note('G#3');
  assert.equal(gSharp3.num, 56);
  assert.equal(gSharp3.getPitchClass(), 8);

  const dFlat = new Note('Db4');
  assert.equal(dFlat.num, 61);
  assert.equal(dFlat.getName(true), 'Db');
});

test('Chord correctly identifies essential tones and evaluations', () => {
  const cMaj = new Chord('C', 'M');
  assert.equal(cMaj.name, 'C');
  assert.deepEqual(cMaj.essentialTones, ['R', 'M3', 'P5']);
  assert.equal(cMaj.contains(new Note('C3')), 'R');
  assert.equal(cMaj.contains(new Note('E3')), 'M3');
  assert.equal(cMaj.contains(new Note('G3')), 'P5');
  assert.equal(cMaj.contains(new Note('A3')), 0);

  const aMin7 = new Chord('A', 'm7');
  assert.equal(aMin7.name, 'Am7');
  assert.equal(aMin7.contains(new Note('A2')), 'R');
  assert.equal(aMin7.contains(new Note('C3')), 'm3');
  assert.equal(aMin7.contains(new Note('E3')), 'P5');
  assert.equal(aMin7.contains(new Note('G3')), 'm7');
});

test('PedalSteelGuitar correctly applies copedent pulls and pedals', () => {
  const psg = new PedalSteelGuitar(DEFAULT_E9_COPEDENT, E9_EXCLUSIVITY);
  // Open String 5 is B3 (index 4)
  const openS5 = psg.getNoteAt(4, 0);
  assert.equal(openS5.note?.name, 'B3');

  // Engage Pedal A: raises B strings (indices 4 and 9) by +2 semitones to C#
  psg.pedalToggle('A');
  const pedaledS5 = psg.getNoteAt(4, 0);
  assert.equal(pedaledS5.note?.name, 'C#4');
  assert.equal(pedaledS5.delta, 2);

  // Release Pedal A
  psg.pedalToggle('A');
  const releasedS5 = psg.getNoteAt(4, 0);
  assert.equal(releasedS5.note?.name, 'B3');
  assert.equal(releasedS5.delta, 0);
});

test('parseChordSymbolToken correctly parses standard and Roman numeral chords', () => {
  const cMaj7 = parseChordSymbolToken('Cmaj7', 'C');
  assert.ok(cMaj7);
  assert.equal(cMaj7.root, 'C');
  assert.equal(cMaj7.type, 'M7');

  const slashChord = parseChordSymbolToken('Dm7/G', 'C');
  assert.ok(slashChord);
  assert.equal(slashChord.root, 'D');
  assert.equal(slashChord.type, 'm7');
  assert.equal(slashChord.bass, 'note:G');

  const romanTwo = parseChordSymbolToken('ii7', 'C');
  assert.ok(romanTwo);
  assert.equal(romanTwo.root, 'D');
  assert.equal(romanTwo.type, 'm7');
});

test('computeProgressionVoiceLeading solves voice-led path across chords', () => {
  const psg = new PedalSteelGuitar(DEFAULT_C6_COPEDENT, C6_EXCLUSIVITY);
  const slots = [
    { root: 'C', type: 'M', bass: 'any' },
    { root: 'F', type: 'M', bass: 'any' },
    { root: 'G', type: 'dom7', bass: 'any' },
    { root: 'C', type: 'M', bass: 'any' }
  ];
  const path = computeProgressionVoiceLeading(slots, psg, 'any', 'all', 0);
  assert.equal(path.length, 4);
  assert.ok(path[0].fret >= 0);
  assert.ok(path[1].fret >= 0);
});

test('parseChordSymbolToken correctly parses Nashville Number System (NNS) tokens', () => {
  // Key of G
  const oneG = parseChordSymbolToken('1', 'G');
  assert.ok(oneG);
  assert.equal(oneG.root, 'G');
  assert.equal(oneG.type, 'M');

  const fourG = parseChordSymbolToken('4', 'G');
  assert.ok(fourG);
  assert.equal(fourG.root, 'C');

  const fiveSeven = parseChordSymbolToken('57', 'G');
  assert.ok(fiveSeven);
  assert.equal(fiveSeven.root, 'D');
  assert.equal(fiveSeven.type, 'dom7');

  const sixMinus = parseChordSymbolToken('6-', 'G');
  assert.ok(sixMinus);
  assert.equal(sixMinus.root, 'E');
  assert.equal(sixMinus.type, 'm');

  const twoMinus = parseChordSymbolToken('2-', 'G');
  assert.ok(twoMinus);
  assert.equal(twoMinus.root, 'A');
  assert.equal(twoMinus.type, 'm');

  const slashNns = parseChordSymbolToken('1/3', 'G');
  assert.ok(slashNns);
  assert.equal(slashNns.root, 'G');
  assert.equal(slashNns.bass, 'note:B');
});

test('applyAutoBarlines organizes measures into 4-beat bars for 4/4 time', () => {
  const steps = [
    { type: 'note', duration: 'q', notes: { 0: { fret: 0, mechs: [], art: 'pluck', tie: false, midi: 60 } } },
    { type: 'note', duration: 'q', notes: { 0: { fret: 0, mechs: [], art: 'pluck', tie: false, midi: 60 } } },
    { type: 'note', duration: 'q', notes: { 0: { fret: 0, mechs: [], art: 'pluck', tie: false, midi: 60 } } },
    { type: 'note', duration: 'q', notes: { 0: { fret: 0, mechs: [], art: 'pluck', tie: false, midi: 60 } } },
    { type: 'note', duration: 'q', notes: { 0: { fret: 0, mechs: [], art: 'pluck', tie: false, midi: 60 } } }
  ];
  const res = applyAutoBarlines(steps as any, 4, '4/4', true, true);
  // After 4 quarter notes, there should be a barline inserted
  assert.equal(res.steps[4].type, 'bar');
  assert.equal(res.steps.length, 6);
});

test('Smart Key Signatures spell flat keys and system-wide notes with flats (Bb, Eb, Ab, Db, Gb)', () => {
  assert.deepEqual(CHROMATIC_SMART, ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']);
  assert.equal(normalizeSmartKeyRoot('A#'), 'Bb');
  assert.equal(normalizeSmartKeyRoot('D#'), 'Eb');
  assert.equal(normalizeSmartKeyRoot('G#'), 'Ab');
  assert.equal(normalizeSmartKeyRoot('C#'), 'Db');

  assert.equal(isSmartFlatKey('Bb'), true);
  assert.equal(isSmartFlatKey('Eb'), true);
  assert.equal(isSmartFlatKey('F'), true);
  assert.equal(isSmartFlatKey('Ab'), true);
  assert.equal(isSmartFlatKey('Db'), true);
  assert.equal(isSmartFlatKey('G'), false);
  assert.equal(isSmartFlatKey('D'), false);

  Note.setGlobalPreferFlats(true);
  const bFlatNote = new Note(58); // MIDI 58 = Bb3
  assert.equal(bFlatNote.getName(), 'Bb');
  assert.equal(bFlatNote.getNameWithOctave(), 'Bb3');

  const eFlatChord = new Chord('D#', 'M7');
  assert.equal(eFlatChord.rootName, 'Eb');
  assert.equal(eFlatChord.name, 'EbMaj7');

  // NNS degree 4 in Key of F is Bb
  const fourInF = parseChordSymbolToken('4', 'F');
  assert.ok(fourInF);
  assert.equal(fourInF.root, 'Bb');

  // NNS degree 4 in Key of Bb is Eb
  const fourInBb = parseChordSymbolToken('4', 'Bb');
  assert.ok(fourInBb);
  assert.equal(fourInBb.root, 'Eb');

  // Reset to sharp/default
  Note.setGlobalPreferFlats(false);
  assert.equal(bFlatNote.getName(), 'A#');
});

test('Paul Franklin semitone shorthand formatter computes +, ++, -, -- and supports pedal toggle', () => {
  const e9 = new PedalSteelGuitar(DEFAULT_E9_COPEDENT, E9_EXCLUSIVITY);
  // E9 String 5 (index 4) + Pedal A (+2 semitones) -> "13++"
  const aPedalNote = { fret: 13, mechs: ['A'] };
  assert.equal(computeTabNoteSemitoneDelta(aPedalNote, 4, e9), 2);
  assert.equal(formatFranklinTabNoteCell(aPedalNote, 4, e9, 'semitone'), '13++');
  assert.equal(formatFranklinTabNoteCell(aPedalNote, 4, e9, 'pedal'), '13A');

  // E9 String 3 (index 2) + Pedal B (+1 semitone) -> "8+"
  const bPedalNote = { fret: 8, mechs: ['B'] };
  assert.equal(computeTabNoteSemitoneDelta(bPedalNote, 2, e9), 1);
  assert.equal(formatFranklinTabNoteCell(bPedalNote, 2, e9, 'semitone'), '8+');
  assert.equal(formatFranklinTabNoteCell(bPedalNote, 2, e9, 'pedal'), '8B');

  // E9 String 4 (index 3) + RKL/E-lower (-1 semitone via midi fallback or copedent)
  const lowerFallback = { fret: 5, mechs: ['LKR'], midi: 68, openNoteMidi: 64 };
  assert.equal(computeTabNoteSemitoneDelta(lowerFallback, 3, e9), -1);
  assert.equal(formatFranklinTabNoteCell(lowerFallback, 3, e9, 'semitone'), '5-');

  // Open / no mechanisms -> plain fret number
  assert.equal(formatFranklinTabNoteCell({ fret: 10, mechs: [] }, 4, e9, 'semitone'), '10');

  // Musical tie vs slur modeling
  // Same pitch + tie flag -> true 'tie'
  assert.equal(
    resolveTabConnectionKind({ fret: 8, mechs: ['A'] }, { fret: 8, mechs: ['A'], tie: true }, 4, e9),
    'tie'
  );
  // Pedal squeeze (same fret, different pitch via Pedal A) -> 'slur'
  assert.equal(
    resolveTabConnectionKind({ fret: 13, mechs: [] }, { fret: 13, mechs: ['A'], art: 'bend' }, 4, e9),
    'slur'
  );
  // Bar slide (fret 8 -> 9) -> 'slur'
  assert.equal(
    resolveTabConnectionKind({ fret: 8, mechs: [] }, { fret: 9, mechs: [], art: 'slide' }, 4, e9),
    'slur'
  );
  // Two separate plucks -> null
  assert.equal(
    resolveTabConnectionKind({ fret: 8, mechs: [] }, { fret: 8, mechs: [] }, 4, e9),
    null
  );
});
