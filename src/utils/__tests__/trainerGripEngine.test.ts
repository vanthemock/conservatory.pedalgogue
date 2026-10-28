import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CIRCLE_OF_FIFTHS_ROOTS,
  getQualitiesForDifficulty,
  parseTrainerChordSymbol,
  resolveAcceptedGripIdentities,
  validateGripChordAnswer,
  generateGripChordIdCandidates,
  generateViableSameFretPivotCandidates,
  generateNameThatIntervalCandidates,
  parseTrainerIntervalSymbol,
  resolveAcceptedIntervalIdentities,
  validateTrainerIntervalAnswer,
  computeCopedentFingerprint
} from '../trainerGripEngine';
import { PedalSteelGuitar } from '../musicTheory';
import {
  DEFAULT_C6_COPEDENT,
  DEFAULT_E9_COPEDENT,
  DEFAULT_U12_COPEDENT,
  C6_EXCLUSIVITY,
  E9_EXCLUSIVITY,
  U12_EXCLUSIVITY
} from '../../constants/copedents';

test('CIRCLE_OF_FIFTHS_ROOTS places C at 0 deg, clockwise 5ths, and counter-clockwise 4ths', () => {
  assert.equal(CIRCLE_OF_FIFTHS_ROOTS.length, 12);
  assert.equal(CIRCLE_OF_FIFTHS_ROOTS[0].root, 'C');
  assert.equal(CIRCLE_OF_FIFTHS_ROOTS[0].angleDeg, 0);
  assert.equal(CIRCLE_OF_FIFTHS_ROOTS[1].root, 'G');
  assert.equal(CIRCLE_OF_FIFTHS_ROOTS[1].angleDeg, 30);
  assert.equal(CIRCLE_OF_FIFTHS_ROOTS[11].root, 'F');
  assert.equal(CIRCLE_OF_FIFTHS_ROOTS[11].angleDeg, 330);
});

test('getQualitiesForDifficulty scales wheel wedges cleanly across Levels 1, 2, 3, and 4', () => {
  const lv1 = getQualitiesForDifficulty(1, false);
  const lv1Ext = getQualitiesForDifficulty(1, true);
  const lv2 = getQualitiesForDifficulty(2);
  const lv3 = getQualitiesForDifficulty(3);
  const lv4 = getQualitiesForDifficulty(4);

  assert.equal(lv1.length, 2);
  assert.equal(lv1Ext.length, 5);
  assert.equal(lv2.length, 10);
  assert.equal(lv3.length, 16);
  assert.equal(lv4.length, 16);
});

test('parseTrainerChordSymbol parses standard, jazz, and shorthand chord symbols', () => {
  assert.deepEqual(
    {
      root: parseTrainerChordSymbol('Fmaj9')?.root,
      quality: parseTrainerChordSymbol('Fmaj9')?.quality
    },
    { root: 'F', quality: 'Maj9' }
  );
  assert.equal(parseTrainerChordSymbol('FM7')?.quality, 'Maj7');
  assert.equal(parseTrainerChordSymbol('FΔ7')?.quality, 'Maj7');
  assert.equal(parseTrainerChordSymbol('fm7')?.quality, 'm7');
  assert.equal(parseTrainerChordSymbol('F-7')?.quality, 'm7');
  assert.equal(parseTrainerChordSymbol('C#m7b5')?.root, 'Db');
  assert.equal(parseTrainerChordSymbol('C#m7b5')?.quality, 'm7b5');
  assert.equal(parseTrainerChordSymbol('Fø7')?.quality, 'm7b5');
  assert.equal(parseTrainerChordSymbol('B°7')?.quality, 'dim7');
  assert.equal(parseTrainerChordSymbol('G7#9')?.quality, '7alt');
  assert.equal(parseTrainerChordSymbol('C6/9')?.quality, '6/9');
});

test('resolveAcceptedGripIdentities & validateGripChordAnswer support C6 === Am7 dual identity and lock when Bass Root is present', () => {
  const dualIds = resolveAcceptedGripIdentities({
    primaryRoot: 'C',
    primaryQuality: '6',
    soundingPitchClasses: [0, 4, 7, 9],
    bassRootNote: null
  });
  assert.equal(validateGripChordAnswer('C6', dualIds).isCorrect, true);
  assert.equal(validateGripChordAnswer('Am7', dualIds).isCorrect, true);
  assert.equal(validateGripChordAnswer('A-7', dualIds).isCorrect, true);

  const lockedIds = resolveAcceptedGripIdentities({
    primaryRoot: 'C',
    primaryQuality: '6',
    soundingPitchClasses: [0, 4, 7, 9],
    bassRootNote: 'C'
  });
  assert.equal(validateGripChordAnswer('C6', lockedIds).isCorrect, true);
  assert.equal(validateGripChordAnswer('Am7', lockedIds).isCorrect, false);
});

test('generateGripChordIdCandidates generates viable 3- and 4-string grips across Levels 1, 2, 3, 4 on C6, E9, and U12', () => {
  const c6Psg = new PedalSteelGuitar(DEFAULT_C6_COPEDENT, C6_EXCLUSIVITY);
  const e9Psg = new PedalSteelGuitar(DEFAULT_E9_COPEDENT, E9_EXCLUSIVITY);
  const u12Psg = new PedalSteelGuitar(DEFAULT_U12_COPEDENT, U12_EXCLUSIVITY);

  const lv1E9 = generateGripChordIdCandidates({
    psg: e9Psg,
    currentNeck: 'e9',
    difficulty: 1,
    maxFret: 12
  });
  assert.ok(lv1E9.length > 10, 'Should generate open Maj/m triad grips on E9');
  assert.ok(
    lv1E9.every(c => c.mechList.length === 0 && (c.stringIndices.length === 3 || c.stringIndices.length === 4)),
    'Level 1 grips must be Open (0 pedals) and 3 or 4 strings'
  );

  const lv2C6 = generateGripChordIdCandidates({
    psg: c6Psg,
    currentNeck: 'c6',
    difficulty: 2,
    maxFret: 12
  });
  assert.ok(lv2C6.length > 20, 'Should generate Level 2 6th/7th/pedal grips on C6');

  const lv3U12 = generateGripChordIdCandidates({
    psg: u12Psg,
    currentNeck: 'u12',
    difficulty: 3,
    maxFret: 12
  });
  assert.ok(lv3U12.length > 20, 'Should generate Level 3 grips on 12-string U12');
});

test('generateViableSameFretPivotCandidates generates authentic 3- and 4-note playable grip pivots at the same fret', () => {
  const e9Psg = new PedalSteelGuitar(DEFAULT_E9_COPEDENT, E9_EXCLUSIVITY);
  const pivots = generateViableSameFretPivotCandidates({
    psg: e9Psg,
    maxFret: 12
  });
  assert.ok(pivots.length > 5, 'Should generate viable 3- and 4-note grip pivots on E9');
  for (const p of pivots) {
    assert.ok(
      p.stringIndices.length === 3 || p.stringIndices.length === 4,
      'Each pivot must use a 3- or 4-string viable right-hand grab'
    );
    const activeStartVoices = p.startingGrip.strings.filter(Boolean).length;
    const activeTargetVoices = p.targetGrip.strings.filter(Boolean).length;
    assert.equal(activeStartVoices, p.stringIndices.length);
    assert.equal(activeTargetVoices, p.stringIndices.length);
    assert.notEqual(p.startingChordName, p.targetChordName);
  }
});

test('parseTrainerIntervalSymbol & validateTrainerIntervalAnswer parse full words, shorthands, enharmonics, and compound intervals', () => {
  assert.deepEqual(parseTrainerIntervalSymbol('Major 3rd'), {
    typeId: '3',
    qualityId: 'M',
    shortCode: 'M3',
    displayName: 'Major 3rd (M3)'
  });
  assert.deepEqual(parseTrainerIntervalSymbol('m3'), {
    typeId: '3',
    qualityId: 'm',
    shortCode: 'm3',
    displayName: 'Minor 3rd (m3)'
  });
  assert.deepEqual(parseTrainerIntervalSymbol('Perfect 5th'), {
    typeId: '5',
    qualityId: 'P',
    shortCode: 'P5',
    displayName: 'Perfect 5th (P5)'
  });
  assert.deepEqual(parseTrainerIntervalSymbol('Diminished 5th'), {
    typeId: '5',
    qualityId: 'd',
    shortCode: 'd5',
    displayName: 'Diminished 5th (d5)'
  });
  assert.deepEqual(parseTrainerIntervalSymbol('Augmented 4th'), {
    typeId: '4',
    qualityId: 'A',
    shortCode: 'A4',
    displayName: 'Augmented 4th (A4)'
  });

  // 6 semitones (Tritone) accepts both Diminished 5th (d5) and Augmented 4th (A4)
  const tritoneAccepted = resolveAcceptedIntervalIdentities(6);
  assert.equal(validateTrainerIntervalAnswer('Diminished 5th', tritoneAccepted).isCorrect, true);
  assert.equal(validateTrainerIntervalAnswer('Augmented 4th', tritoneAccepted).isCorrect, true);
  assert.equal(validateTrainerIntervalAnswer('d5', tritoneAccepted).isCorrect, true);
  assert.equal(validateTrainerIntervalAnswer('A4', tritoneAccepted).isCorrect, true);
  assert.equal(validateTrainerIntervalAnswer('Perfect 5th', tritoneAccepted).isCorrect, false);

  // Compound 16 semitones (Major 10th) accepts both Major 3rd (simple) and Major 10th (compound)
  const compoundTenAccepted = resolveAcceptedIntervalIdentities(16);
  assert.equal(validateTrainerIntervalAnswer('Major 3rd', compoundTenAccepted).isCorrect, true);
  assert.equal(validateTrainerIntervalAnswer('Major 10th', compoundTenAccepted).isCorrect, true);
});

test('generateNameThatIntervalCandidates enforces Difficulty 1, 2, 3, 4 rules and Band Chord [X] Context variant', () => {
  const e9Psg = new PedalSteelGuitar(DEFAULT_E9_COPEDENT, E9_EXCLUSIVITY);

  // Difficulty 1: Adjacent strings (|sA - sB| === 1) on a single fret (fretA === fretB), with or without pedals/levers
  const lv1 = generateNameThatIntervalCandidates({
    psg: e9Psg,
    currentNeck: 'e9',
    difficulty: 1,
    maxFret: 12,
    variantMode: 'dyad'
  });
  assert.ok(lv1.length > 10, 'Should generate Difficulty 1 interval candidates');
  for (const cand of lv1) {
    assert.notEqual(cand.nodeA.stringIdx, cand.nodeB.stringIdx, 'Nodes must be on 2 different strings');
    assert.equal(
      Math.abs(cand.nodeA.stringIdx - cand.nodeB.stringIdx),
      1,
      'Difficulty 1 requires adjacent strings'
    );
    assert.equal(cand.nodeA.fret, cand.nodeB.fret, 'Difficulty 1 requires a single fret');
  }

  // Difficulty 2: Strings further apart, frets +/- 3 away, remaining within 1 octave (<= 12 semitones)
  const lv2 = generateNameThatIntervalCandidates({
    psg: e9Psg,
    currentNeck: 'e9',
    difficulty: 2,
    maxFret: 12,
    variantMode: 'dyad'
  });
  assert.ok(lv2.length > 12, 'Should generate Difficulty 2 interval candidates');
  assert.ok(
    lv2.some(c => Math.abs(c.nodeA.stringIdx - c.nodeB.stringIdx) >= 2),
    'Difficulty 2 should include non-adjacent strings'
  );
  assert.ok(
    lv2.some(c => c.nodeA.fret !== c.nodeB.fret),
    'Difficulty 2 should include different frets (+/- 3)'
  );
  for (const cand of lv2) {
    assert.ok(Math.abs(cand.nodeA.fret - cand.nodeB.fret) <= 3, 'Difficulty 2 max fret span is +/- 3');
    assert.ok(cand.semitones <= 12, 'Difficulty 2 must remain within an octave (<= 12 semitones)');
  }

  // Difficulty 3: Width of all strings and +/- 3 frets
  const lv3 = generateNameThatIntervalCandidates({
    psg: e9Psg,
    currentNeck: 'e9',
    difficulty: 3,
    maxFret: 12,
    variantMode: 'dyad'
  });
  assert.ok(lv3.length > 15, 'Should generate Difficulty 3 interval candidates');
  assert.ok(
    lv3.some(c => Math.abs(c.nodeA.stringIdx - c.nodeB.stringIdx) >= 5),
    'Difficulty 3 should span wide strings'
  );
  for (const cand of lv3) {
    assert.ok(Math.abs(cand.nodeA.fret - cand.nodeB.fret) <= 3, 'Difficulty 3 max fret span is +/- 3');
  }

  // Difficulty 4: Width of all strings and +/- 12 frets
  const lv4 = generateNameThatIntervalCandidates({
    psg: e9Psg,
    currentNeck: 'e9',
    difficulty: 4,
    maxFret: 12,
    variantMode: 'dyad'
  });
  assert.ok(lv4.length > 15, 'Should generate Difficulty 4 interval candidates');
  assert.ok(
    lv4.some(c => Math.abs(c.nodeA.fret - c.nodeB.fret) > 3 && Math.abs(c.nodeA.fret - c.nodeB.fret) <= 12),
    'Difficulty 4 should include wide fret offsets (> 3 and <= 12)'
  );

  // Band Chord [X] Context Variant
  const bandContext = generateNameThatIntervalCandidates({
    psg: e9Psg,
    currentNeck: 'e9',
    difficulty: 2,
    maxFret: 12,
    variantMode: 'band_chord'
  });
  assert.ok(bandContext.length > 8, 'Should generate Band Chord [X] context interval candidates');
  for (const cand of bandContext) {
    assert.equal(cand.variant, 'band_chord');
    assert.ok(cand.bandChordSymbol && cand.bandChordRoot);
    assert.match(cand.prompt, /If the band is playing \[/i);
    assert.equal(
      validateTrainerIntervalAnswer(cand.targetDisplaySymbol, cand.acceptedIdentities).isCorrect,
      true
    );
  }
});

test('Applied Steel question generation is strictly specific to the selected neck (C6, E9, U12) and custom copedents', async () => {
  const { buildSessionQuestionQueue } = await import('../../components/views/TrainerQuizView');
  const c6Psg = new PedalSteelGuitar(DEFAULT_C6_COPEDENT, C6_EXCLUSIVITY);
  const e9Psg = new PedalSteelGuitar(DEFAULT_E9_COPEDENT, E9_EXCLUSIVITY);
  const u12Psg = new PedalSteelGuitar(DEFAULT_U12_COPEDENT, U12_EXCLUSIVITY);

  assert.notEqual(
    computeCopedentFingerprint(c6Psg, 'c6'),
    computeCopedentFingerprint(e9Psg, 'e9')
  );
  assert.notEqual(
    computeCopedentFingerprint(e9Psg, 'e9'),
    computeCopedentFingerprint(u12Psg, 'u12')
  );

  const c6Queue = buildSessionQuestionQueue(20, {
    allowedMods: ['name-that-interval', 'copedent-mech', 'staff-sightread'],
    psg: c6Psg,
    currentNeck: 'c6',
    earTonicKey: 'C',
    maxFret: 12,
    gripDifficulty: 2
  });
  assert.equal(c6Queue.length, 20);
  // C6 questions should never reference E9-only pedals like '+A' or '+B' when C6 uses P4..P8
  for (const q of c6Queue) {
    if (q.requiredMechs && q.requiredMechs.length > 0) {
      for (const m of q.requiredMechs) {
        assert.ok(
          c6Psg.allMechanisms.includes(m),
          `C6 question ${q.moduleId} referenced non-C6 mechanism: ${m}`
        );
      }
    }
  }
});

test('validateSameFretVoiceLeadingPivot strictly rejects incorrect Pedal Bay inputs in Same-Fret Voice-Leading Pivot', async () => {
  const { validateSameFretVoiceLeadingPivot } = await import('../ProceduralQuizEngine');
  const { Chord } = await import('../musicTheory');
  const e9Psg = new PedalSteelGuitar(DEFAULT_E9_COPEDENT, E9_EXCLUSIVITY);
  const pivots = generateViableSameFretPivotCandidates({
    psg: e9Psg,
    maxFret: 12
  });

  // Find a 2-mechanism pivot such as A + B (e.g., E Maj -> A Maj at Fret 0 on Strings 3, 4, 5)
  const abPivot =
    pivots.find(p => p.targetMechs.includes('A') && p.targetMechs.includes('B')) || pivots[0];
  assert.ok(abPivot, 'Expected a viable E9 pivot candidate');

  const targetChord = new Chord(abPivot.targetChordRoot, abPivot.targetChordQuality, 'any');

  // 1. Exact target mechanisms must validate as true
  const correctCheck = validateSameFretVoiceLeadingPivot({
    psg: e9Psg,
    fret: abPivot.fret,
    gripStrings: abPivot.targetGrip.strings,
    startingMechs: abPivot.startingMechs,
    requiredMechs: abPivot.targetMechs,
    targetChord
  });
  assert.equal(correctCheck.valid, true, 'True target mechanisms should validate as correct');

  // 2. Wrong partial/single mechanisms that pull an active string (e.g. only A, only B, or LKL) must validate as false!
  for (const wrongCombo of [['A'], ['B'], ['C'], ['LKL'], ['LKR'], ['B', 'C']]) {
    if (wrongCombo.sort().join(',') === [...abPivot.targetMechs].sort().join(',')) continue;
    const wrongCheck = validateSameFretVoiceLeadingPivot({
      psg: e9Psg,
      fret: abPivot.fret,
      gripStrings: abPivot.targetGrip.strings,
      startingMechs: abPivot.startingMechs,
      requiredMechs: wrongCombo,
      targetChord
    });
    assert.equal(
      wrongCheck.valid,
      false,
      `Wrong Pedal Bay input [${wrongCombo.join(' + ')}] should be graded as FALSE for target ${abPivot.targetChordName} (expected [${abPivot.targetMechs.join(' + ')}])`
    );
  }
});
