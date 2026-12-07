import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildChromaticFunctionDemo,
  computeIntervalInversionAndCompound,
  computeTriadPivotMatrix,
  generateCantusFirmusScore,
  generateEnharmonicSpellingChallenge,
  generateGuideTonePathScore
} from '../curriculumEnginesTiers1to3';
import { evaluateSatbScore } from '../voiceLeadingDiagnostics';
import { spelledPitchToMidi } from '../spelledPitch';

test('Tier 1: enharmonic spelling challenge & interval inversion/compound math', () => {
  const d7s9 = generateEnharmonicSpellingChallenge('D', 0);
  assert.deepEqual(d7s9.expectedNotes, ['D', 'F#', 'A', 'C', 'E#']);

  const cdim7 = generateEnharmonicSpellingChallenge('C', 1);
  assert.deepEqual(cdim7.expectedNotes, ['C', 'Eb', 'Gb', 'Bbb']);

  const gbMaj = generateEnharmonicSpellingChallenge('Gb', 2);
  assert.deepEqual(gbMaj.expectedNotes, ['Gb', 'Bb', 'Db']);

  const iv = computeIntervalInversionAndCompound('C4', 'E4');
  assert.equal(iv.simple.shortName, 'M3');
  assert.equal(iv.inversion.shortName, 'm6');
  assert.equal(iv.compound.shortName, 'M10');
});

test('Tier 2: triad pivot ambiguity matrix & chromatic function demos', () => {
  const eMinPivots = computeTriadPivotMatrix('E', 'm');
  assert.ok(eMinPivots.some(p => p.parentTonic === 'C' && p.parentMode === 'major' && p.romanNumeral === 'iii'));
  assert.ok(eMinPivots.some(p => p.parentTonic === 'D' && p.parentMode === 'major' && p.romanNumeral === 'ii'));
  assert.ok(eMinPivots.some(p => p.parentTonic === 'G' && p.parentMode === 'major' && p.romanNumeral === 'vi'));

  const secDom = buildChromaticFunctionDemo('C', 'secondary_dominant');
  assert.equal(secDom.voices.B.length, 4);

  const mixture = buildChromaticFunctionDemo('G', 'modal_mixture');
  assert.equal(mixture.voices.S.length, 4);

  const tritone = buildChromaticFunctionDemo('F', 'tritone_sub');
  assert.equal(tritone.voices.B.length, 3);
});

test('Tier 3: GTTM cantus firmus modelSolution passes species_1 with 0 errors & guide-tone smoothness', () => {
  const sp1 = generateCantusFirmusScore('C', 'major', 'species_1', 0);
  assert.ok(sp1.modelSolution);
  const report = evaluateSatbScore(
    { ...sp1, voices: sp1.modelSolution },
    'species_1'
  );
  assert.equal(report.errorCount, 0);

  const sp4 = generateCantusFirmusScore('D', 'minor', 'species_4', 0);
  assert.ok(sp4.modelSolution);
  const r4 = evaluateSatbScore({ ...sp4, voices: sp4.modelSolution }, 'species_4');
  assert.equal(r4.errorCount, 0);

  // Guide tone ii7 -> V7 -> IMaj7 in C: T moves F3 -> F3 -> E3 (0, -1 st); S moves C4 -> B3 -> B3 (-1, 0 st)
  const gt = generateGuideTonePathScore('C', 'ii_V_I');
  const tDeltas = [
    Math.abs(spelledPitchToMidi(gt.voices.T[1].pitch!) - spelledPitchToMidi(gt.voices.T[0].pitch!)),
    Math.abs(spelledPitchToMidi(gt.voices.T[2].pitch!) - spelledPitchToMidi(gt.voices.T[1].pitch!))
  ];
  assert.ok(tDeltas.every(d => d <= 2));
});
