import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHORD_TYPES,
  Chord,
  PedalSteelGuitar,
  chordSlotToNashvilleNumber,
  chordSlotToNnsItem,
  findChordPositions,
  getMechanismCombinations
} from '../musicTheory';
import {
  CHORD_QUALITY_CATEGORIES,
  STRING_SET_PRESETS,
  buildDiatonicRibbonSteps,
  computeSisterChordAliases,
  filterAndSortAtlasVoicings,
  scanStationaryFretPocketMap
} from '../chordAtlasEngine';
import {
  C6_EXCLUSIVITY,
  DEFAULT_C6_COPEDENT,
  DEFAULT_E9_COPEDENT,
  E9_EXCLUSIVITY
} from '../../constants/copedents';

const e9Psg = new PedalSteelGuitar(DEFAULT_E9_COPEDENT, E9_EXCLUSIVITY);
const c6Psg = new PedalSteelGuitar(DEFAULT_C6_COPEDENT, C6_EXCLUSIVITY);

test('Phase 1: getMechanismCombinations includes Pedal+Knee combos and preserves non-adjacent C6 pedal pairs while honoring exclusivity', () => {
  const e9Combos = getMechanismCombinations(e9Psg, false);
  const e9Keys = new Set(e9Combos.map(c => [...c].sort().join('|')));

  // Core missing Pedal + Knee combos on E9 must now exist
  assert.ok(e9Keys.has('A|LKL'), 'Expected E9 A+LKL combination');
  assert.ok(e9Keys.has('B|LKR'), 'Expected E9 B+LKR combination');
  assert.ok(e9Keys.has('B|RKL'), 'Expected E9 B+RKL combination');
  assert.ok(e9Keys.has('A|B|LKL'), 'Expected E9 A+B+LKL triple');

  // Exclusivity must still prevent impossible opposing knee levers simultaneously
  assert.ok(!e9Keys.has('LKL|LKR'), 'Mutually exclusive LKL+LKR must be excluded');
  assert.ok(!e9Keys.has('RKL|RKR_Full'), 'Mutually exclusive RKL+RKR_Full must be excluded');

  // Non-adjacent floor pedals on C6 (e.g. P5+P8, P5+P7) must remain preserved!
  const c6Combos = getMechanismCombinations(c6Psg, false);
  const c6Keys = new Set(c6Combos.map(c => [...c].sort().join('|')));
  assert.ok(c6Keys.has('P5|P8'), 'Non-adjacent C6 floor pedals P5+P8 must remain supported');
  assert.ok(c6Keys.has('P5|P7'), 'Non-adjacent C6 floor pedals P5+P7 must remain supported');
  assert.ok(c6Keys.has('P5|RKL'), 'C6 Pedal+Knee P5+RKL should be included');
});

test('Phase 1: New modern chord qualities (add9, m(add9), sus4, sus2, 9sus4, 7b13) build cleanly and produce playable grips', () => {
  const addedTypes = ['add9', 'm(add9)', 'sus4', 'sus2', '9sus4', '7b13'];
  addedTypes.forEach(typeId => {
    assert.ok(CHORD_TYPES[typeId], `Missing CHORD_TYPES entry for ${typeId}`);
    const chord = new Chord('E', typeId);
    const nnsStr = chordSlotToNashvilleNumber({ root: chord.rootName, type: typeId, bass: 'any' }, 'C');
    const nnsItem = chordSlotToNnsItem({ root: chord.rootName, type: typeId, bass: 'any' }, 'C');
    assert.ok(!nnsStr.includes('undefined'), `${typeId} NNS string leaked undefined: ${nnsStr}`);
    assert.ok(!nnsItem.quality.includes('undefined'), `${typeId} NNS item leaked undefined: ${nnsItem.quality}`);
  });

  // All 37 chord types appear in CHORD_QUALITY_CATEGORIES
  const categorizedIds = new Set(CHORD_QUALITY_CATEGORIES.flatMap(g => g.types));
  Object.keys(CHORD_TYPES).forEach(tId => {
    assert.ok(categorizedIds.has(tId), `Chord type ${tId} missing from CHORD_QUALITY_CATEGORIES`);
  });

  const eAdd9 = findChordPositions(new Chord('E', 'add9'), e9Psg, false, 'all');
  assert.ok(eAdd9.length > 0, 'Expected playable E add9 grips on E9');
});

test('Phase 1 & 2: findChordPositions scans Fret 12+, retains slants when enabled, decomposes 3/4-string grips, and unlocks rootless band voicings', () => {
  const eMaj = findChordPositions(new Chord('E', 'M'), e9Psg, false, 'all', false, 2, new Set(), {
    maxFret: 15
  });
  assert.ok(eMaj.some(g => g.fret === 12), 'Expected Fret 12 octave voicing for E Major on E9');

  const withSlants = findChordPositions(new Chord('C', 'M'), e9Psg, false, 'all', true, 2, new Set(), {
    maxFret: 15,
    maxResults: 60
  });
  assert.ok(withSlants.some(g => g.isSlant), 'Expected slant grips to be preserved even alongside full straight-bar results');

  const threeStr = findChordPositions(new Chord('G', 'M'), e9Psg, false, '3', false, 2, new Set());
  assert.ok(threeStr.length > 0);
  threeStr.forEach(g => {
    assert.equal(g.strings.filter(Boolean).length, 3, '3-string grip mode should produce exact 3-voice grips');
  });

  const c9Rootless = findChordPositions(new Chord('C', 'dom9'), e9Psg, false, 'all', false, 2, new Set(), {
    allowRootless: true
  });
  assert.ok(c9Rootless.some(g => g.isRootless), 'Expected rootless C9 voicings when allowRootless is enabled');
});

test('Phase 2 & 3: filterAndSortAtlasVoicings projects string sets, filters top melody note, sorts by proximity, and computes sister chord aliases', () => {
  const gMaj = findChordPositions(new Chord('G', 'M'), e9Psg, false, 'all', false, 2, new Set());
  const projected = filterAndSortAtlasVoicings(gMaj, {
    stringSetId: '3-4-5',
    topToneFilter: 'any',
    sortBy: 'proximity',
    barFret: 10
  });
  assert.ok(projected.length > 0, 'Expected G Major voicings projected onto Strings 3·4·5');
  projected.forEach(g => {
    const active = g.strings.map((r, i) => (r ? i : -1)).filter(i => i >= 0);
    assert.deepEqual(active, [2, 3, 4], 'Projected grip must strictly isolate Strings 3, 4, and 5');
  });
  if (projected.length >= 2) {
    assert.ok(
      Math.abs(projected[0].fret - 10) <= Math.abs(projected[1].fret - 10),
      'Proximity sort must order nearest bar fret first'
    );
  }

  // Sister chord alias detection: C6 (C-E-G-A) <-> Am7
  const c6Open = findChordPositions(new Chord('C', '6'), c6Psg, false, 'all')[0];
  assert.ok(c6Open);
  const aliases = computeSisterChordAliases(c6Open, c6Psg, 4);
  assert.ok(aliases.some(a => a.includes('Am7')), `Expected Am7 sister alias for C6, got: ${aliases.join(', ')}`);

  assert.ok(STRING_SET_PRESETS.some(p => p.id === '5-6-8'));
});

test('Phase 4: Stationary Fret Pocket Songbook & Diatonic Ribbon Steps work accurately across keys', () => {
  const pocketFret3E9 = scanStationaryFretPocketMap({
    fret: 3,
    psg: e9Psg,
    keyCenter: 'G',
    includeAllCombinations: true
  });
  assert.ok(pocketFret3E9.length > 0, 'Expected multiple chords reachable at Fret 3 on E9');
  assert.ok(
    pocketFret3E9.some(e => e.isDiatonic),
    'Expected diatonic chords in Key of G at Fret 3 (e.g., G I Open, C IV A+B, Em vi A)'
  );
  assert.ok(
    pocketFret3E9.some(e => e.grip.mechList.includes('A') && e.grip.mechList.includes('LKL') && e.chordSymbol.startsWith('E')),
    'Expected Fret 3 A+LKL chord (E / E7, VI in Key of G) in Stationary Pocket Songbook'
  );

  const borrowedC = buildDiatonicRibbonSteps('C', 'borrowed', 'smart');
  assert.equal(borrowedC.length, 7);
  assert.ok(borrowedC.some(s => s.degRoot === 'F' && s.chordType === 'm'));
  assert.ok(borrowedC.some(s => s.degRoot === 'Bb' && s.chordType === 'M'));
});
