// ============================================================================
// PEDALGOGUE × CONSERVATORY SYNTHESIS & REGRESSION TEST SUITE
// Verifies Horizontal Concept Bus normalization, Grip/Tab synthesis across
// E9 & C6 copedents, and Tiers 0–2 bug fixes (transposition, guide-tones,
// Bergonzi target chords, and full 16-bar Blackout drop-in schedules).
// ============================================================================

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  CHORD_FORMULAS,
  PedalSteelGuitar,
  SCALE_FORMULAS
} from '../../utils/musicTheory';
import {
  C6_EXCLUSIVITY,
  DEFAULT_C6_COPEDENT,
  DEFAULT_E9_COPEDENT,
  E9_EXCLUSIVITY
} from '../../constants/copedents';
import {
  buildGripCandidateFromMidis,
  buildTabStepsFromMidiChords,
  normalizeQualityForChordAtlas,
  normalizeScaleForScaleMaps
} from '../../classroom/conservatoryConceptBus';
import {
  buildDynamicJazzTurnaround,
  buildTransposedSuspensionSpecs
} from '../../classroom/components/Tier1SandboxesPanel';
import { generateBlindfoldedNeckPrompt } from '../tier0FoundationsEngine';
import { buildDropInBlackoutSchedule } from '../chromaticAndFormEngine';

test('Synthesis: Conservatory chord quality aliases map to valid CHORD_FORMULAS keys', () => {
  const aliases = [
    'Maj',
    'Maj7',
    '7',
    'Dom7',
    'm7',
    'ø7',
    '°7',
    'm7b5',
    'dim7',
    '13',
    '7alt',
    'm11',
    'maj9',
    '6',
    'm(maj7)',
    'maj7#11',
    'HalfDim',
    'FullDim'
  ];
  aliases.forEach(alias => {
    const mapped = normalizeQualityForChordAtlas(alias);
    assert.ok(CHORD_FORMULAS[mapped], `Missing CHORD_FORMULAS entry for ${alias} -> ${mapped}`);
  });
});

test('Synthesis: Modal, symmetrical & Barry Harris scales map to valid SCALE_FORMULAS keys', () => {
  const scales = [
    'ionian',
    'dorian',
    'phrygian',
    'lydian',
    'mixolydian',
    'aeolian',
    'locrian',
    'whole_tone',
    'octatonic_hw',
    'octatonic_wh',
    'altered',
    'lydian_aug',
    'major_6_dim',
    'minor_6_dim',
    'dom7_dim'
  ];
  scales.forEach(s => {
    const res = normalizeScaleForScaleMaps(s);
    assert.ok(SCALE_FORMULAS[res.scaleType], `Missing SCALE_FORMULAS for ${s} -> ${res.scaleType}`);
  });
  assert.equal(normalizeScaleForScaleMaps('major_6_dim').fourStrEngine, 'bh6dim');
  assert.equal(normalizeScaleForScaleMaps('major_6_dim').scaleView, 'bh4note');
});

test('Synthesis: builds genuine GripCandidates and TabSteps on both E9 and C6 necks', () => {
  const e9 = new PedalSteelGuitar(DEFAULT_E9_COPEDENT, E9_EXCLUSIVITY);
  const c6 = new PedalSteelGuitar(DEFAULT_C6_COPEDENT, C6_EXCLUSIVITY);

  const e9Grip = buildGripCandidateFromMidis([52, 56, 59, 64], e9, {
    preferredFret: 0,
    neckId: 'e9',
    chordRoot: 'E',
    chordQuality: 'M'
  });
  assert.ok(e9Grip.fret >= 0 && e9Grip.fret <= 24);
  assert.ok(e9Grip.strings.filter(Boolean).length >= 2);

  const c6Grip = buildGripCandidateFromMidis([50, 54, 57, 60], c6, {
    preferredFret: 0,
    explicitMechs: ['P5'],
    neckId: 'c6',
    chordRoot: 'D',
    chordQuality: 'dom9'
  });
  assert.ok(c6Grip.strings.filter(Boolean).length >= 2);

  const tabSteps = buildTabStepsFromMidiChords(
    [
      { label: 'Dm7', midis: [50, 53, 57, 60], duration: 'h' },
      { label: 'G7', midis: [55, 59, 62, 65], duration: 'h' },
      { label: 'Cmaj7', midis: [48, 52, 55, 59], duration: 'w' }
    ],
    e9,
    { neckId: 'e9', keyRoot: 'C' }
  );
  const noteSteps = tabSteps.filter(s => s.type === 'note');
  assert.equal(noteSteps.length, 3);
  noteSteps.forEach(s => {
    assert.ok(Object.keys(s.notes || {}).length >= 2);
  });
});

test('Regression: Dynamic jazz turnarounds in Eb and A spell roots & guide tones without C-major leaks', () => {
  const eb = buildDynamicJazzTurnaround('Eb', 'tritone_sub');
  assert.equal(eb.length, 3);
  assert.equal(eb[0].root, 'F');
  assert.equal(eb[1].root, 'F♭');
  assert.equal(eb[2].root, 'E♭');
  assert.ok(!eb[1].guide.includes('C♭=B'));
  assert.ok(!eb[1].guide.includes('(F)'));

  const a = buildDynamicJazzTurnaround('A', 'sec_dom');
  assert.equal(a.length, 4);
  assert.equal(a[0].root, 'F♯');
  assert.equal(a[1].root, 'B');
  assert.equal(a[2].root, 'E');
  assert.equal(a[3].root, 'A');
});

test('Regression: Vocal suspensions transpose across keys and Bergonzi returns structured target chords', () => {
  const cSusp = buildTransposedSuspensionSpecs('C');
  const ebSusp = buildTransposedSuspensionSpecs('Eb');
  assert.equal(ebSusp[0].prep[0] - cSusp[0].prep[0], 3);
  assert.equal(ebSusp[0].res[3] - cSusp[0].res[3], 3);

  const bergonziDom = generateBlindfoldedNeckPrompt('G', 'e9', 1);
  assert.equal(bergonziDom.chordQuality, 'dom7');
  assert.equal(bergonziDom.targetMidis.length, 4);
  assert.equal(bergonziDom.targetMidis[3] - bergonziDom.targetMidis[0], 10);
});

test('Regression: Tier 2 Drop-In Blackout keeps all 16 bars intact (no 12-bar truncation)', () => {
  const rhythm = buildDropInBlackoutSchedule('32_bar_aaba_rhythm', 'Bb', 9, 4);
  assert.equal(rhythm.totalBars, 16);
  assert.equal(rhythm.bars.length, 16);
  assert.equal(rhythm.bars[15].bar, 16);
  assert.equal(rhythm.reEntryBar, 13);
});
