import test from 'node:test';
import assert from 'node:assert/strict';
import {
  Note,
  PedalSteelGuitar,
  SCALE_DISPLAY_NAMES,
  SCALE_FORMULAS,
  SCALE_TYPES,
  Scale,
  buildBarryHarris4NotePathway,
  buildDiatonic7th4NotePathway,
  buildScaleDiatonicChordFamily,
  buildScaleRunTopologies,
  findHarmonizedScaleTracks,
  findScalePockets
} from '../musicTheory';
import {
  computePocketGhostPullMap,
  findDynamicStationaryScalePockets,
  getRelativeMajorMinorToggle,
  getScaleWorksOverLabel,
  isStructuralScaleRole
} from '../scaleMapsEngine';
import {
  C6_EXCLUSIVITY,
  COPEDENT_PRESETS,
  DEFAULT_C6_COPEDENT,
  DEFAULT_E9_4PEDAL_COPEDENT,
  DEFAULT_E9_COPEDENT,
  E9_EXCLUSIVITY
} from '../../constants/copedents';

const e9Psg = new PedalSteelGuitar(DEFAULT_E9_COPEDENT, E9_EXCLUSIVITY);
const c6Psg = new PedalSteelGuitar(DEFAULT_C6_COPEDENT, C6_EXCLUSIVITY);

test('Step 1: DEFAULT_E9_COPEDENT has 3P (A,B,C) without D, while e9_4pedal_d provides optional D pedal', () => {
  assert.equal(DEFAULT_E9_COPEDENT.mechanisms['D'], undefined, 'Default E9 must not include D pedal');
  assert.ok(DEFAULT_E9_COPEDENT.mechanisms['A'] && DEFAULT_E9_COPEDENT.mechanisms['B'] && DEFAULT_E9_COPEDENT.mechanisms['C']);
  assert.ok(DEFAULT_E9_4PEDAL_COPEDENT.mechanisms['D'], 'Optional 4P E9 preset must include D pedal');
  assert.equal(COPEDENT_PRESETS.e9_4pedal_d?.data, DEFAULT_E9_4PEDAL_COPEDENT);
});

test('Step 2: New pedal-steel scales exist and Scale.spellNote gives accurate degree-relative spelling', () => {
  for (const id of ['dominantPentatonic', 'minor6Pentatonic', 'bhDom7Dim']) {
    assert.ok(SCALE_TYPES[id], `Expected SCALE_TYPES[${id}]`);
    assert.ok(SCALE_DISPLAY_NAMES[id], `Expected SCALE_DISPLAY_NAMES[${id}]`);
    assert.ok(SCALE_FORMULAS[id], `Expected SCALE_FORMULAS[${id}]`);
    assert.ok(getScaleWorksOverLabel(id).startsWith('Over:'), `Expected works-over label for ${id}`);
  }

  const gCountryBlues = new Scale('G', 'countryBlues');
  assert.equal(
    gCountryBlues.spellNote(new Note('A#3')),
    'Bb',
    'Expected m3 in G Country Blues to spell as Bb rather than A#'
  );
  assert.equal(
    gCountryBlues.spellNote(new Note('B3')),
    'B',
    'Expected M3 in G Country Blues to spell as B'
  );

  const fLydian = new Scale('F', 'lydian');
  assert.equal(fLydian.spellNote(new Note('B3')), 'B', 'Expected #4 in F Lydian to spell as B');

  const cBlues = new Scale('C', 'blues');
  assert.equal(cBlues.spellNote(new Note('D#3')), 'Eb');
  assert.equal(cBlues.spellNote(new Note('F#3')), 'Gb');
  assert.equal(cBlues.spellNote(new Note('A#3')), 'Bb');
});

test('Step 2: buildScaleDiatonicChordFamily handles 5-, 6-, 7-, and 8-note scales cleanly', () => {
  const gCountry = new Scale('G', 'countryBlues');
  const countryFamily = buildScaleDiatonicChordFamily(gCountry);
  assert.ok(countryFamily.length >= 2, 'Expected valid subset chords in G Country Blues');
  assert.ok(
    !countryFamily.some(c => c.roman === 'IImaj7' && c.chordSymbol === 'A6'),
    'Must not emit mismatched IImaj7·A6 labels in 6-note scales'
  );

  const cBebop = new Scale('C', 'bebopDominant');
  const bebopFamily = buildScaleDiatonicChordFamily(cBebop);
  assert.ok(bebopFamily.some(c => c.chordSymbol === 'C7'), 'Expected C7 in C Bebop Dominant family');

  const cMajor = new Scale('C', 'ionian');
  const majFamily = buildScaleDiatonicChordFamily(cMajor);
  assert.equal(majFamily.length, 7);
  assert.equal(majFamily[0].chordSymbol, 'CMaj7');
  assert.equal(majFamily[4].chordSymbol, 'G7');
});

test('Step 2: findHarmonizedScaleTracks locks top-voice lead, avoids iii/V duplicate dyads, and matches 3-str triads', () => {
  const gMaj = new Scale('G', 'ionian');
  const track2 = findHarmonizedScaleTracks(gMaj, e9Psg, '2,4');
  assert.equal(track2.degreeTracks.length, 7);

  const sigs = track2.pathways[0].steps.map(st =>
    st.cellNotes
      .map(c => c.data.note!.getPitchClass())
      .sort((a, b) => a - b)
      .join(',')
  );
  assert.notEqual(sigs[2], sigs[4], 'Degree iii and V on S3&S5 must not duplicate the exact same B+D dyad');

  const track3 = findHarmonizedScaleTracks(gMaj, e9Psg, '2,3,4');
  const deg2Pcs = new Set(
    track3.degreeTracks[1].best.cellNotes.map(c => c.data.note!.getPitchClass())
  );
  // Am triad = A (9), C (0), E (4)
  assert.ok(deg2Pcs.has(9) && deg2Pcs.has(0) && deg2Pcs.has(4), 'Expected Degree ii on S3-4-5 to spell Am triad');

  assert.notEqual(
    track2.pathways[0].steps.map(s => `${s.fret}:${s.mechLabel}`).join('|'),
    track2.pathways[1].steps.map(s => `${s.fret}:${s.mechLabel}`).join('|'),
    'Smooth Slides and Stationary Pedal Pivots pathways should offer distinct options'
  );
});

test('Step 2: 4-Str Harmonized Pathways guarantee 4 distinct MIDI pitches (zero unison collisions)', () => {
  const gMaj = new Scale('G', 'ionian');
  const bhG = buildBarryHarris4NotePathway(gMaj, e9Psg, 'auto');
  assert.equal(bhG.steps.length, 8);
  bhG.steps.forEach(st => {
    const midis = new Set(st.cellNotes.map(c => c.data.note!.num));
    assert.equal(
      midis.size,
      st.cellNotes.length,
      `Step ${st.stepNum} (${st.chordSymbol} @ Fr ${st.fret} ${st.mechLabel}) had duplicate unison MIDI pitch`
    );
  });

  const cMaj = new Scale('C', 'ionian');
  const diaC = buildDiatonic7th4NotePathway(cMaj, c6Psg, 'auto');
  assert.equal(diaC.steps.length, 7);
  diaC.steps.forEach(st => {
    const midis = new Set(st.cellNotes.map(c => c.data.note!.num));
    assert.equal(midis.size, st.cellNotes.length, `C6 Step ${st.stepNum} had unison MIDI pitch`);
  });
});

test('Step 2: buildScaleRunTopologies prevents incompatible consecutive knee reversals and omits D on default E9', () => {
  const gMaj = new Scale('G', 'ionian');
  for (const topology of ['vertical', 'horizontal', 'diagonal', 'hybrid'] as const) {
    const run = buildScaleRunTopologies(gMaj, e9Psg, {
      topology,
      mechanics: 'pedalAssisted',
      startOctave: 'low'
    });
    assert.ok(run.steps.length >= 6, `Expected >=6 steps for ${topology}`);
    for (let i = 0; i < run.steps.length; i++) {
      assert.ok(!run.steps[i].mechList.includes('D'), 'Default E9 must not emit D pedal');
      if (i > 0) {
        const prev = run.steps[i - 1].mechList;
        const curr = run.steps[i].mechList;
        const hasFlip = prev.some(m1 =>
          curr.some(m2 => m1 !== m2 && E9_EXCLUSIVITY[m1]?.includes(m2))
        );
        assert.equal(hasFlip, false, `${topology}: incompatible knee flip from ${prev.join('+')} to ${curr.join('+')}`);
      }
    }
  }
});

test('Step 2 & 3: Stationary 5-Fret, Dynamic Pedals-In-Place Pockets, Ghost Pulls & Relative Toggle work seamlessly', () => {
  const gMaj = new Scale('G', 'ionian');
  const staticPockets = findScalePockets(gMaj, e9Psg, new Set(), false, 15);
  assert.ok(staticPockets.some(p => p.centerFret >= 12), 'Expected Fret 12+ stationary pockets');
  assert.ok(
    ['Open', 'A + B'].includes(staticPockets[0].mechLabel),
    `Expected Open or A+B ranked top for G Major on E9, got ${staticPockets[0].mechLabel}`
  );

  const dynPockets = findDynamicStationaryScalePockets({
    scale: gMaj,
    psg: e9Psg,
    maxFret: 15
  });
  assert.ok(dynPockets.length > 0, 'Expected Dynamic Pedals-In-Place pockets on E9 G Major');
  assert.ok(
    dynPockets.some(d => d.mechsUsed.length > 0),
    'Expected dynamic pockets to highlight pedal/lever pulls inside ±1 fret anchor box'
  );

  const ghostMap = computePocketGhostPullMap({
    scale: gMaj,
    psg: e9Psg,
    pocketFrets: [2, 3, 4]
  });
  assert.ok(ghostMap.size > 0, 'Expected Ghost Pull hints inside Fret 2-4 Open pocket for G Major');

  assert.equal(isStructuralScaleRole('M3'), true);
  assert.equal(isStructuralScaleRole('P4'), false);

  const rel = getRelativeMajorMinorToggle('G', 'ionian');
  assert.equal(rel?.targetRoot, 'E');
  assert.equal(rel?.targetScaleType, 'aeolian');
});
