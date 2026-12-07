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
  resolveAcceptedIntervalIdentitiesForRoleCode,
  validateTrainerIntervalAnswer,
  computeCopedentFingerprint,
  createIntervalRevealMusicalObject,
  createChordRevealMusicalObject,
  createPitchRevealMusicalObject,
  createScaleRevealMusicalObject
} from '../trainerGripEngine';
import { Note, PedalSteelGuitar } from '../musicTheory';
import {
  DEFAULT_C6_COPEDENT,
  DEFAULT_E9_COPEDENT,
  DEFAULT_U12_COPEDENT,
  DEFAULT_LAP_COPEDENT,
  COPEDENT_PRESETS,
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

  const lv2Ids = new Set(lv2.map(q => q.id));
  const lv3Ids = new Set(lv3.map(q => q.id));
  const lv4Ids = new Set(lv4.map(q => q.id));

  assert.equal(lv1.length, 2);
  assert.equal(lv1Ext.length, 5);
  assert.equal(lv2.length, 6);
  for (const id of ['Maj', 'm', '6', '7', 'Maj7', 'm7'] as const) {
    assert.ok(lv2Ids.has(id), `Lv2 must include ${id}`);
  }
  assert.ok(lv3.length > lv2.length, 'Lv3 must expand beyond Lv2');
  for (const id of ['m6', 'm7b5', 'dim7', 'aug', 'sus4'] as const) {
    assert.ok(lv3Ids.has(id), `Lv3 must include ${id}`);
  }
  for (const lv4Only of ['6/9', '9sus4', '9', 'Maj9', 'm9', '13', '7alt'] as const) {
    assert.equal(lv3Ids.has(lv4Only), false, `Lv3 must reserve ${lv4Only} for Lv4`);
    assert.ok(lv4Ids.has(lv4Only), `Lv4 must include ${lv4Only}`);
  }
  assert.ok(lv4.length > lv3.length, 'Lv4 must expand beyond Lv3');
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

  // Compound 16 semitones (Major 10th) strictly requires compound input (Major 10th, NOT Major 3rd)
  const compoundTenAccepted = resolveAcceptedIntervalIdentities(16);
  assert.equal(validateTrainerIntervalAnswer('Major 3rd', compoundTenAccepted).isCorrect, false);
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
    assert.match(cand.prompt, /(?:If the band is playing|Band) \[/i);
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

test('Universal 2-Wheel Selector adoption: interval and chord ID questions across modules use interval-wheels and grip-chord-wheels', async () => {
  const { buildSessionQuestionQueue } = await import('../../components/views/TrainerQuizView');
  const e9Psg = new PedalSteelGuitar(DEFAULT_E9_COPEDENT, E9_EXCLUSIVITY);

  const queue = buildSessionQuestionQueue(40, {
    allowedMods: ['grip-anatomy', 'ear-interval', 'ear-melody-over-chord', 'ear-dictation'],
    psg: e9Psg,
    currentNeck: 'e9',
    earTonicKey: 'C',
    maxFret: 12,
    gripDifficulty: 3
  });

  for (const q of queue) {
    if (
      q.moduleId === 'grip-anatomy' ||
      q.moduleId === 'ear-interval' ||
      q.moduleId === 'ear-melody-over-chord'
    ) {
      assert.equal(
        q.boardType,
        'interval-wheels',
        `${q.moduleId} must use 2-wheel interval selector ('interval-wheels')`
      );
      assert.ok(
        Array.isArray(q.acceptedIntervalIdentities) && q.acceptedIntervalIdentities.length > 0,
        `${q.moduleId} must populate acceptedIntervalIdentities`
      );
    } else if (q.moduleId === 'ear-dictation') {
      assert.equal(
        q.boardType,
        'grip-chord-wheels',
        `ear-dictation must use 2-wheel chord selector ('grip-chord-wheels')`
      );
      assert.ok(
        Array.isArray(q.acceptedIdentities) && q.acceptedIdentities.length > 0,
        `ear-dictation must populate acceptedIdentities`
      );
    }
  }

  // Verify Root role ('R') accepts both Perfect Unison (P1) and Perfect Octave (P8) on the 2-wheel selector
  const rootIdentities = resolveAcceptedIntervalIdentitiesForRoleCode('R');
  assert.equal(validateTrainerIntervalAnswer('Perfect Unison', rootIdentities).isCorrect, true);
  assert.equal(validateTrainerIntervalAnswer('Perfect Octave', rootIdentities).isCorrect, true);
});

test('Contextual Fretboard Reveal Objects illuminate matching interval, chord (e.g. Abm7b5), pitch, and scale tones across the neck', () => {
  const makeCell = (midi: number) => ({
    note: new Note(midi),
    openFretNote: null,
    delta: 0,
    isOutOfTune: false,
    isOpen: true,
    activeMechs: []
  });

  // 1. Abm7b5 contextual chord reveal (Ab = pc 8, Cb/B = pc 11, Ebb/D = pc 2, Gb/F# = pc 6)
  const abm7b5Reveal = createChordRevealMusicalObject({
    rootName: 'Ab',
    chordTypeKey: 'm7b5',
    label: 'Abm7b5'
  });
  assert.equal(abm7b5Reveal.contains(makeCell(68)), 'R');   // Ab4 -> Root
  assert.equal(abm7b5Reveal.contains(makeCell(71)), 'm3');  // B4/Cb5 -> Minor 3rd
  assert.equal(abm7b5Reveal.contains(makeCell(62)), 'd5');  // D4/Ebb4 -> Diminished 5th
  assert.equal(abm7b5Reveal.contains(makeCell(66)), 'm7');  // F#4/Gb4 -> Minor 7th
  assert.equal(abm7b5Reveal.contains(makeCell(60)), 0);     // C4 -> Not in Abm7b5

  // 2. Dyad Interval contextual reveal (C -> E = Major 3rd, 4 semitones)
  const m3Reveal = createIntervalRevealMusicalObject({
    nodeAPitchClass: 0, // C
    nodeBPitchClass: 4, // E
    semitones: 4,
    label: 'C ↔ E (Major 3rd)'
  });
  assert.equal(m3Reveal.contains(makeCell(48)), 'R');   // C3
  assert.equal(m3Reveal.contains(makeCell(72)), 'R');   // C5 (other octave)
  assert.equal(m3Reveal.contains(makeCell(52)), 'M3');  // E3
  assert.equal(m3Reveal.contains(makeCell(76)), 'M3');  // E5 (other octave)
  assert.equal(m3Reveal.contains(makeCell(55)), 0);     // G3 -> unhighlighted in pure dyad reveal

  // 3. Band Chord [X] + Interval contextual reveal (Band playing G Major, interval B + D)
  const bandReveal = createIntervalRevealMusicalObject({
    nodeAPitchClass: 7, // G
    nodeBPitchClass: 11, // B
    semitones: 4,
    bandChordRoot: 'G',
    bandChordQuality: 'M',
    label: 'G (G ↔ B)'
  });
  assert.equal(bandReveal.contains(makeCell(55)), 'R');   // G
  assert.equal(bandReveal.contains(makeCell(59)), 'M3');  // B
  assert.equal(bandReveal.contains(makeCell(62)), 'P5');  // D (also illuminated from band chord G)

  // 4. Pitch & Scale contextual reveals
  const pitchReveal = createPitchRevealMusicalObject({
    targetPitchClass: 9, // A
    secondaryPitchClass: 7 // G
  });
  assert.equal(pitchReveal.contains(makeCell(57)), 'R');
  assert.equal(pitchReveal.contains(makeCell(55)), 'M2');
  assert.equal(pitchReveal.contains(makeCell(60)), 0);

  const scaleReveal = createScaleRevealMusicalObject({
    rootPitchClass: 0, // C
    intervals: [0, 2, 4, 5, 7, 9, 11],
    targetPitchClass: 9 // A (M6)
  });
  assert.equal(scaleReveal.contains(makeCell(60)), 'R');
  assert.equal(scaleReveal.contains(makeCell(69)), 'M6');
  assert.equal(scaleReveal.contains(makeCell(61)), 0);
});

test('Barry Harris 6th-Diminished Scales & 8-Step 4-Note Harmonized Pathway Engine', async () => {
  const {
    Scale,
    BARRY_HARRIS_SCALES,
    buildBarryHarris4NotePathway
  } = await import('../musicTheory');

  // 1. Verify 8-note scale semitones and passing degree roles
  assert.deepEqual(BARRY_HARRIS_SCALES.bhMajor6Dim.semitones, [0, 2, 4, 5, 7, 8, 9, 11]);
  assert.deepEqual(BARRY_HARRIS_SCALES.bhMinor6Dim.semitones, [0, 2, 3, 5, 7, 8, 9, 11]);

  const cMajor6Dim = new Scale('C', 'bhMajor6Dim');
  const makeCell = (midi: number) => ({
    note: new Note(midi),
    openFretNote: null,
    delta: 0,
    isOutOfTune: false,
    isOpen: true,
    activeMechs: []
  });
  // C (R), D (2° passing), E (M3), F (4° passing), G (P5), G#/Ab (b6° passing), A (M6), B (7° passing)
  assert.equal(cMajor6Dim.contains(makeCell(60)), 'R');
  assert.equal(cMajor6Dim.contains(makeCell(62)), '2°');
  assert.equal(cMajor6Dim.contains(makeCell(64)), 'M3');
  assert.equal(cMajor6Dim.contains(makeCell(65)), '4°');
  assert.equal(cMajor6Dim.contains(makeCell(67)), 'P5');
  assert.equal(cMajor6Dim.contains(makeCell(68)), 'b6°');
  assert.equal(cMajor6Dim.contains(makeCell(69)), 'M6');
  assert.equal(cMajor6Dim.contains(makeCell(71)), '7°');

  // 2. Verify 8-step harmonized pathway alternates Tonic 6th (steps 0, 2, 4, 6) and vii°7 Dim7 (steps 1, 3, 5, 7)
  const c6Psg = new PedalSteelGuitar(DEFAULT_C6_COPEDENT, C6_EXCLUSIVITY);
  const pathway = buildBarryHarris4NotePathway(cMajor6Dim, c6Psg, '2,3,4,5');
  assert.equal(pathway.steps.length, 8, 'Should produce 8 harmonized scale degree steps');
  pathway.steps.forEach((step, idx) => {
    if (idx % 2 === 0) {
      assert.equal(step.harmonyFamily, 'tonic6', `Step ${idx + 1} should be Tonic 6th`);
    } else {
      assert.equal(step.harmonyFamily, 'dim7', `Step ${idx + 1} should be Diminished 7th passing`);
    }
    assert.ok(step.gripCandidate, `Step ${idx + 1} (${step.scaleDegreeLabel}) should resolve a playable 4-note grip on C6`);
  });
});

test('14-Type Voicing Classifier & Smart Harmonic Superset Expansion in findChordPositions', async () => {
  const {
    Chord,
    VOICING_CATEGORY_GROUPS,
    findChordPositions
  } = await import('../musicTheory');

  // 5 categories containing all categorized voicing architectures
  assert.equal(VOICING_CATEGORY_GROUPS.length, 5, 'Should organize voicing types into 5 categories');
  const totalCategorizedItems = VOICING_CATEGORY_GROUPS.reduce((sum, g) => sum + g.items.length, 0);
  assert.ok(totalCategorizedItems >= 14, 'VOICING_CATEGORY_GROUPS must list at least 14 voicing types');

  const e9Psg = new PedalSteelGuitar(DEFAULT_E9_COPEDENT, E9_EXCLUSIVITY);
  const c6Psg = new PedalSteelGuitar(DEFAULT_C6_COPEDENT, C6_EXCLUSIVITY);

  // Drop 2 on C6
  const cMaj7Drop2 = findChordPositions(new Chord('C', 'M7', 'any'), c6Psg, false, 'drop_2');
  assert.ok(cMaj7Drop2.length > 0, 'Should find Drop 2 4-note grips for Cmaj7 on C6');
  for (const g of cMaj7Drop2) {
    assert.ok(g.voicingTags?.includes('drop_2'));
  }

  // Three-Note Shell on E9
  const c7Shells = findChordPositions(new Chord('C', 'dom7', 'any'), e9Psg, false, 'three_note_shell');
  assert.ok(c7Shells.length > 0, 'Should find Three-Note Shell grips for C7 on E9');

  // Smart Harmonic Superset Expansion: selecting 'rootless_ab' or 'upper_structures' on a basic chord
  // automatically expands the chord pool so valid rootless or upper-structure voicings are returned
  const cSmartRootless = findChordPositions(new Chord('C', 'M', 'any'), c6Psg, false, 'rootless_ab');
  assert.ok(cSmartRootless.length > 0, 'Smart superset expansion should return Rootless A/B grips even when base chord is C Major');

  const cSmartUpper = findChordPositions(new Chord('C', 'dom7', 'any'), e9Psg, false, 'upper_structures');
  assert.ok(cSmartUpper.length > 0, 'Smart superset expansion should return Upper-Structure Triad grips for C7');
});

test('Chord Input (Construct Chord on Neck) generator & validator across Levels 1, 2, and 3', async () => {
  const {
    generateChordInputCandidates,
    validateChordInputSubmission
  } = await import('../trainerGripEngine');

  const e9Psg = new PedalSteelGuitar(DEFAULT_E9_COPEDENT, E9_EXCLUSIVITY);

  for (const diff of [1, 2, 3] as const) {
    const cands = generateChordInputCandidates({
      psg: e9Psg,
      currentNeck: 'e9',
      difficulty: diff,
      maxFret: 12
    });
    assert.ok(cands.length > 5, `Level ${diff} should generate Chord Input candidates`);

    const sample = cands[0];
    // Canonical grip strings & mechs must validate as true
    const canonicalSelectedCells: Record<number, number> = {};
    sample.canonicalGrip.strings.forEach((role, sIdx) => {
      if (role) {
        canonicalSelectedCells[sIdx] =
          sample.canonicalGrip.stringFrets?.[sIdx] ?? sample.canonicalGrip.fret;
      }
    });

    const validRes = validateChordInputSubmission({
      psg: e9Psg,
      selectedCells: canonicalSelectedCells,
      engagedMechs: sample.canonicalGrip.mechList || [],
      targetRoot: sample.targetRoot,
      targetQuality: sample.targetQuality,
      targetStringIndices: sample.targetStringIndices
    });
    assert.equal(
      validRes.isCorrect,
      true,
      `Canonical grip for ${sample.targetDisplaySymbol} must grade as correct`
    );

    // Wrong fret (+1 semitone on all strings) must grade as false
    const wrongSelectedCells: Record<number, number> = {};
    Object.entries(canonicalSelectedCells).forEach(([sIdx, fret]) => {
      wrongSelectedCells[Number(sIdx)] = (fret + 1) % 12;
    });
    const wrongRes = validateChordInputSubmission({
      psg: e9Psg,
      selectedCells: wrongSelectedCells,
      engagedMechs: sample.canonicalGrip.mechList || [],
      targetRoot: sample.targetRoot,
      targetQuality: sample.targetQuality,
      targetStringIndices: sample.targetStringIndices
    });
    assert.equal(wrongRes.isCorrect, false, 'Shifted wrong fret grip must grade as false');
  }
});

test('Staff-to-Tab (staff-sightread) validates ANY fretboard position or option producing the engraved staff MIDI note (including C6 A3 on String 5 Fret 2 and String 4 Fret 0)', async () => {
  const {
    findAllFretboardPositionsForMidi,
    validateStaffSightreadSubmission
  } = await import('../trainerGripEngine');

  const c6Psg = new PedalSteelGuitar(DEFAULT_C6_COPEDENT, C6_EXCLUSIVITY);
  // Engraved staff note: A3 (top line of bass clef) = MIDI 57
  const targetMidiA3 = 57;

  // 1. Both String 4 Fret 0 (A3 open) and String 5 Fret 2 (G3 + 2 = A3) must appear in valid open positions
  const openPositions = findAllFretboardPositionsForMidi(c6Psg, targetMidiA3, 15, false);
  assert.ok(
    openPositions.some(p => p.stringIdx === 3 && p.fret === 0),
    'C6 String 4 (idx 3) Fret 0 should produce A3 (MIDI 57)'
  );
  assert.ok(
    openPositions.some(p => p.stringIdx === 4 && p.fret === 2),
    'C6 String 5 (idx 4) Fret 2 should produce A3 (MIDI 57)'
  );

  // 2. Clicking String 4 Fret 0 is marked correct
  const s4f0 = validateStaffSightreadSubmission({
    psg: c6Psg,
    targetMidi: targetMidiA3,
    clickedStringIdx: 3,
    clickedFret: 0,
    engagedMechs: []
  });
  assert.equal(s4f0.isCorrect, true, 'C6 String 4 Fret 0 must validate as correct for A3');

  // 3. Clicking String 5 Fret 2 is marked correct
  const s5f2 = validateStaffSightreadSubmission({
    psg: c6Psg,
    targetMidi: targetMidiA3,
    clickedStringIdx: 4,
    clickedFret: 2,
    engagedMechs: []
  });
  assert.equal(s5f2.isCorrect, true, 'C6 String 5 Fret 2 must validate as correct for A3');

  // 4. Even if P5 was left latched from a previous question (which lowers String 5 G3 -> F#3),
  // clicking String 5 Fret 2 for an Open staff-sightread question still validates as correct!
  c6Psg.actuated = { P5: true };
  const s5f2WithLatchedP5 = validateStaffSightreadSubmission({
    psg: c6Psg,
    targetMidi: targetMidiA3,
    clickedStringIdx: 4,
    clickedFret: 2,
    engagedMechs: ['P5']
  });
  assert.equal(
    s5f2WithLatchedP5.isCorrect,
    true,
    'C6 String 5 Fret 2 must still validate as correct for A3 even when P5 was left latched'
  );
  c6Psg.actuated = {};

  // 5. Option label validation also accepts any label producing MIDI 57
  const labelS5F2 = validateStaffSightreadSubmission({
    psg: c6Psg,
    targetMidi: targetMidiA3,
    selectedOptionLabel: 'String 5 • Fret 2 (Open)'
  });
  assert.equal(labelS5F2.isCorrect, true, 'Option label String 5 • Fret 2 (Open) must validate as correct for A3');

  // 6. Wrong fret (String 5 Fret 3 = Bb3, MIDI 58) must validate as false
  const wrongPos = validateStaffSightreadSubmission({
    psg: c6Psg,
    targetMidi: targetMidiA3,
    clickedStringIdx: 4,
    clickedFret: 3,
    engagedMechs: []
  });
  assert.equal(wrongPos.isCorrect, false, 'C6 String 5 Fret 3 (Bb3) must validate as false for A3');
});

test('Two-Wheel Single-Note Selector (7 Note Letters + 5 Accidentals) parses and validates all note names and accidentals', async () => {
  const {
    NOTE_LETTER_WHEEL_ITEMS,
    NOTE_ACCIDENTAL_WHEEL_ITEMS,
    formatTrainerNoteSymbol,
    parseTrainerNoteSymbol,
    validateTrainerSingleNoteAnswer
  } = await import('../trainerGripEngine');

  // 1. Verify wheel item counts and order
  assert.deepEqual(
    NOTE_LETTER_WHEEL_ITEMS.map(i => i.id),
    ['C', 'D', 'E', 'F', 'G', 'A', 'B']
  );
  assert.deepEqual(
    NOTE_ACCIDENTAL_WHEEL_ITEMS.map(i => i.id),
    ['nat', '#', '##', 'bb', 'b']
  );

  // 2. Verify formatting and parsing across all 5 accidental types
  assert.equal(formatTrainerNoteSymbol('E', 'nat'), 'E');
  assert.equal(formatTrainerNoteSymbol('F', '#'), 'F#');
  assert.equal(formatTrainerNoteSymbol('D', 'b'), 'Db');
  assert.equal(formatTrainerNoteSymbol('C', '##'), 'C##');
  assert.equal(formatTrainerNoteSymbol('B', 'bb'), 'Bbb');

  assert.deepEqual(parseTrainerNoteSymbol('F♯'), {
    letter: 'F',
    accidental: '#',
    pitchClass: 6,
    canonicalSymbol: 'F#',
    prettySymbol: 'F♯'
  });
  assert.deepEqual(parseTrainerNoteSymbol('D♭'), {
    letter: 'D',
    accidental: 'b',
    pitchClass: 1,
    canonicalSymbol: 'Db',
    prettySymbol: 'D♭'
  });
  assert.deepEqual(parseTrainerNoteSymbol('C𝄪'), {
    letter: 'C',
    accidental: '##',
    pitchClass: 2,
    canonicalSymbol: 'C##',
    prettySymbol: 'C♯♯'
  });
  assert.deepEqual(parseTrainerNoteSymbol('E𝄫'), {
    letter: 'E',
    accidental: 'bb',
    pitchClass: 2,
    canonicalSymbol: 'Ebb',
    prettySymbol: 'E♭♭'
  });

  // 3. Enharmonic validation (default for sounding single-note identification)
  assert.equal(validateTrainerSingleNoteAnswer('Gb', 'F#').isCorrect, true);
  assert.equal(validateTrainerSingleNoteAnswer('C##', 'D').isCorrect, true);
  assert.equal(validateTrainerSingleNoteAnswer('Ebb', 'D').isCorrect, true);
  assert.equal(validateTrainerSingleNoteAnswer('G', 'F#').isCorrect, false);

  // 4. Strict spelling validation when requireExactSpelling is true
  assert.equal(
    validateTrainerSingleNoteAnswer('F#', 'F#', { requireExactSpelling: true }).isCorrect,
    true
  );
  assert.equal(
    validateTrainerSingleNoteAnswer('Gb', 'F#', { requireExactSpelling: true }).isCorrect,
    false
  );
});

test('Scale Explorer Overhaul (Pass 1 & Pass 2): Canonical Quick Scale Pills, SCALE_GROUPS, Clean String-Set Labels, Barry Harris Dom7-Dim, 7-Step Diatonic 7th Pathway & Full-Neck Diagonal Pathways', async () => {
  const {
    Scale,
    QUICK_SCALE_PILLS,
    SCALE_GROUPS,
    SCALE_FORMULAS,
    FULL_NECK_SKELETON_PRESETS,
    BARRY_HARRIS_STRING_GROUPS,
    HARMONIZED_TRACK_STRING_SETS,
    resolveBarryHarrisScaleVariant,
    buildBarryHarris4NotePathway,
    buildDiatonic7th4NotePathway,
    buildScaleDiatonicChordFamily,
    buildFullNeckDiagonalPathways,
    getScaleDiagonalOctaveOptions,
    findHarmonizedScaleTracks
  } = await import('../musicTheory');

  // 1. Verify Quick Scale Pills exact Pass 2 canonical order (Rule #4.1)
  assert.deepEqual(
    QUICK_SCALE_PILLS.map(p => p.label),
    ['Major', 'Maj Pent', 'Min Pent', 'Mixolydian', 'Blues', 'Dorian']
  );
  assert.deepEqual(
    QUICK_SCALE_PILLS.map(p => p.id),
    ['ionian', 'majorPentatonic', 'minorPentatonic', 'mixolydian', 'blues', 'dorian']
  );

  // 2. Verify SCALE_GROUPS exact Pass 2 canonical group order (Common First -> Exotic Last, Rule #4.2)
  assert.deepEqual(
    SCALE_GROUPS.map(g => g.group),
    [
      'Foundational & Pentatonic',
      'Core Diatonic Modes',
      'Bebop & Barry Harris 6th-Dim',
      'Melodic & Harmonic Minor',
      'Symmetrical & Exotic'
    ]
  );

  // 3. Verify Clean String-Set Labels without interval descriptors (Rule #5)
  assert.deepEqual(
    BARRY_HARRIS_STRING_GROUPS.map(g => g.label),
    [
      'Auto Best',
      'S3 · S4 · S5 · S6',
      'S4 · S5 · S6 · S7',
      'S5 · S6 · S7 · S8',
      'S3 · S5 · S6 · S8',
      'S4 · S6 · S7 · S9',
      'S5 · S6 · S8 · S10'
    ]
  );
  for (const grp of HARMONIZED_TRACK_STRING_SETS) {
    for (const opt of grp.items) {
      assert.equal(
        opt.label.includes('('),
        false,
        `Track string set label "${opt.label}" must not contain parenthetical interval descriptors`
      );
    }
  }

  assert.equal(SCALE_FORMULAS.ionian, '1 – 2 – 3 – 4 – 5 – 6 – 7');
  assert.equal(SCALE_FORMULAS.mixolydian, '1 – 2 – 3 – 4 – 5 – 6 – ♭7');
  assert.equal(FULL_NECK_SKELETON_PRESETS.length, 6, 'Should expose 6 Full-Neck Skeleton Presets');

  // 4. Verify Barry Harris Major / Minor / Dominant variant resolution
  assert.equal(resolveBarryHarrisScaleVariant('ionian'), 'bhMajor6Dim');
  assert.equal(resolveBarryHarrisScaleVariant('dorian'), 'bhMinor6Dim');
  assert.equal(resolveBarryHarrisScaleVariant('mixolydian'), 'bhDom7Dim');

  const c6Psg = new PedalSteelGuitar(DEFAULT_C6_COPEDENT, C6_EXCLUSIVITY);
  const cDom7Dim = new Scale('C', resolveBarryHarrisScaleVariant('mixolydian'));
  const domPathway = buildBarryHarris4NotePathway(cDom7Dim, c6Psg, '2,3,4,5');
  assert.equal(domPathway.isDominant7Dim, true);
  assert.equal(domPathway.tonicChordSymbol, 'C7');
  assert.equal(domPathway.steps.length, 8);
  assert.equal(domPathway.stringGroupLabel, 'S3 · S4 · S5 · S6');

  // 5. Verify 7-Step Diatonic 7th Chords 4-Note Pathway
  const cMajor = new Scale('C', 'ionian');
  const diatonic7thPath = buildDiatonic7th4NotePathway(cMajor, c6Psg, '2,3,4,5');
  assert.equal(diatonic7thPath.steps.length, 7, 'Diatonic 7th pathway must have 7 steps (I..vii)');
  assert.equal(diatonic7thPath.steps[0].chordSymbol, 'CMaj7');
  assert.equal(diatonic7thPath.steps[1].chordSymbol, 'Dm7');
  assert.equal(diatonic7thPath.steps[4].chordSymbol, 'G7');
  assert.equal(diatonic7thPath.steps[6].chordSymbol, 'Bm7♭5');

  // 6. Verify Native Diatonic Chord Family
  const family = buildScaleDiatonicChordFamily(cMajor);
  assert.equal(family.length, 7);
  assert.deepEqual(
    family.map(f => f.chordSymbol),
    ['CMaj7', 'Dm7', 'Em7', 'FMaj7', 'G7', 'Am7', 'Bm7♭5']
  );

  // 7. Verify Diagonal Run Starting Octave Options & Low/Mid/High/2-Octave Pathways
  const octOpts = getScaleDiagonalOctaveOptions(cMajor, c6Psg);
  assert.equal(octOpts.length, 4, 'Should expose 4 starting octave options (low, mid, high, two_octave)');
  assert.deepEqual(
    octOpts.map(o => o.id),
    ['low', 'mid', 'high', 'two_octave']
  );

  const diagLow = buildFullNeckDiagonalPathways(cMajor, c6Psg, 'low');
  const diagMid = buildFullNeckDiagonalPathways(cMajor, c6Psg, 'mid');
  const diagHigh = buildFullNeckDiagonalPathways(cMajor, c6Psg, 'high');
  const diagTwoOct = buildFullNeckDiagonalPathways(cMajor, c6Psg, 'two_octave');

  assert.equal(diagLow.length, 3);
  assert.equal(diagMid.length, 3);
  assert.equal(diagHigh.length, 3);
  assert.equal(diagTwoOct.length, 3);

  assert.ok(
    diagMid[0].steps[0].midi > diagLow[0].steps[0].midi,
    'Mid Octave starting pitch should be higher than Low Octave starting pitch'
  );
  assert.ok(
    diagHigh[0].steps[0].midi > diagMid[0].steps[0].midi,
    'High Octave starting pitch should be higher than Mid Octave starting pitch'
  );
  assert.ok(
    diagTwoOct[0].steps.length > diagLow[0].steps.length,
    '2-Octave Full diagonal run should contain more steps than a 1-octave run'
  );

  // 8. Verify 2 & 3-Str Tracks attach stationary pivot alternatives
  const harm = findHarmonizedScaleTracks(cMajor, c6Psg, '3,4');
  assert.ok(harm.pathways.length >= 2, 'Should build harmonized dyad pathways');
});

test('Three-Way Onboarding & Documentation Synchronization: 8 Mode Splash Tutorials, Universal Tooltip Registry, Dynamic Pull Readouts & 10-Chapter Manual', async () => {
  const {
    PG_SPLASH_TUTORIALS,
    PG_TOOLTIP_REGISTRY,
    PG_USER_MANUAL_CHAPTERS,
    PG_PLAIN_ENGLISH_GLOSSARY,
    normalizeOnboardingModeKey,
    getDynamicCopedentPullSummary
  } = await import('../onboardingAndTooltips');

  // 1. All 8 canonical modes must exist in PG_SPLASH_TUTORIALS with 3-step strips and valid manualChapterId
  const expectedModes = [
    'chords',
    'scales',
    'grips',
    'progression',
    'drills',
    'trainer',
    'chart-writer',
    'tab-writer'
  ] as const;

  for (const modeKey of expectedModes) {
    const splash = PG_SPLASH_TUTORIALS[modeKey];
    assert.ok(splash, `Missing splash tutorial for ${modeKey}`);
    assert.equal(splash.steps.length, 3, `Splash for ${modeKey} must have a 3-step action strip`);
    assert.ok(splash.tagline.length > 10, `Splash for ${modeKey} must have a tagline`);
    assert.ok(splash.proTip.length > 10, `Splash for ${modeKey} must have a proTip`);
    const linkedChap = PG_USER_MANUAL_CHAPTERS.find(c => c.id === splash.manualChapterId);
    assert.ok(linkedChap, `Splash for ${modeKey} must link to a valid manual chapter (${splash.manualChapterId})`);
  }

  // Verify internal WorkstationMode normalization
  assert.equal(normalizeOnboardingModeKey('chord'), 'chords');
  assert.equal(normalizeOnboardingModeKey('scale'), 'scales');
  assert.equal(normalizeOnboardingModeKey('gripanalyzer'), 'grips');
  assert.equal(normalizeOnboardingModeKey('progression'), 'progression');
  assert.equal(normalizeOnboardingModeKey('righthand'), 'drills');
  assert.equal(normalizeOnboardingModeKey('quiz'), 'trainer');
  assert.equal(normalizeOnboardingModeKey('nnschart'), 'chart-writer');
  assert.equal(normalizeOnboardingModeKey('tabwriter'), 'tab-writer');

  // 2. All 10 Player's Guide chapters must exist with non-empty "What the Buttons Mean" decoder tables
  assert.equal(PG_USER_MANUAL_CHAPTERS.length, 10, 'Player’s Guide must contain 10 chapters');
  for (const chap of PG_USER_MANUAL_CHAPTERS) {
    assert.ok(chap.sections.length > 0, `Chapter ${chap.id} must have narrative sections`);
    assert.ok(chap.decoderTable.length >= 3, `Chapter ${chap.id} must include a Button Decoder table`);
  }
  assert.ok(PG_PLAIN_ENGLISH_GLOSSARY.length >= 10, 'Plain-English Glossary must define core terms');

  // 3. Universal Tooltip Registry must have entries across global, fretboard, and mode controls
  assert.ok(Object.keys(PG_TOOLTIP_REGISTRY).length >= 55, 'PG_TOOLTIP_REGISTRY must cover studio controls');

  // 4. Dynamic Copedent Pull Summary must format live string raises/lowers on E9 and C6
  const e9Psg = new PedalSteelGuitar(DEFAULT_E9_COPEDENT, E9_EXCLUSIVITY);
  const c6Psg = new PedalSteelGuitar(DEFAULT_C6_COPEDENT, C6_EXCLUSIVITY);

  const e9P1Pulls = getDynamicCopedentPullSummary('P1', e9Psg);
  assert.ok(e9P1Pulls && e9P1Pulls.startsWith('Pulls:'), `Expected E9 P1 pull summary, got: ${e9P1Pulls}`);
  assert.ok(e9P1Pulls!.includes('S5') && e9P1Pulls!.includes('S10'), `E9 P1 should pull S5 and S10: ${e9P1Pulls}`);

  const c6P6Pulls = getDynamicCopedentPullSummary('P6', c6Psg);
  assert.ok(c6P6Pulls && c6P6Pulls.includes('S6'), `C6 P6 should pull S6: ${c6P6Pulls}`);
});

test('15-Point Directive Verification: 27 Lap Steel Tunings, True Sounding-Pitch Inversion Naming, E+C# over A Implied Bass -> A Major, and 6 Distinct Synth Patches', async () => {
  const {
    PG_LAP_STEEL_TUNINGS,
    PG_LAP_STEEL_TUNING_LIST,
    buildCopedentFromLapTuning,
    SAFE_UI_LABELS
  } = await import('../../constants/lapSteelTunings');
  const { Scale, getTrueVoicingInversion, buildBarryHarris4NotePathway } = await import('../musicTheory');
  const { analyzeGripChordCandidates } = await import('../workspaceUxEngine');
  const { PG_SYNTH_PATCHES } = await import('../../services/soundEngine');

  // 1. Safe BMP UI labels (zero Astral Plane symbols)
  assert.equal(SAFE_UI_LABELS.staffPlusTab, '♩+⌗ Staff + Tab');
  assert.equal(SAFE_UI_LABELS.tabOnly, '⌗ Tab Only');
  assert.equal(SAFE_UI_LABELS.staffOnly, '♩ Staff Only');
  assert.equal(SAFE_UI_LABELS.standModeEnter, '⛶ Stand Mode');

  // 2. 27+ Historical Lap Steel & Dobro Tunings across 6, 7, 8, 9, and 10 strings
  assert.ok(PG_LAP_STEEL_TUNING_LIST.length >= 27, 'Must include all 27+ historical Lap Steel & Dobro tunings');
  for (const sc of [6, 7, 8, 9, 10] as const) {
    const countForStr = PG_LAP_STEEL_TUNING_LIST.filter(t => t.stringCount === sc).length;
    assert.ok(countForStr > 0, `Must have Lap Steel tunings for ${sc} strings`);
  }
  const lapC6 = PG_LAP_STEEL_TUNINGS.lap_6_c6_std;
  assert.equal(lapC6.stringCount, 6);
  const lapC6Psg = new PedalSteelGuitar(buildCopedentFromLapTuning(lapC6), {});
  assert.equal(lapC6Psg.getNotesAt(0).length, 6);
  assert.equal(lapC6Psg.getNotesAt(0)[0].note?.name, 'E4');

  // 3. True Voicing Inversion by Lowest Sounding MIDI Pitch (fixes C6 S1=D4 re-entrant bug)
  // On 10-String C6 Open at Fret 0: S2=E4(64), S3=C4(60), S4=A3(57), S5=G3(55) -> lowest sounding pitch is G3 (5th of C)
  const c6OpenVoicing = [
    { stringIndex: 2, midiPitch: 64, pitchClass: 4, noteName: 'E4' },
    { stringIndex: 3, midiPitch: 60, pitchClass: 0, noteName: 'C4' },
    { stringIndex: 4, midiPitch: 57, pitchClass: 9, noteName: 'A3' },
    { stringIndex: 5, midiPitch: 55, pitchClass: 7, noteName: 'G3' }
  ];
  const invRes = getTrueVoicingInversion(c6OpenVoicing, 0);
  assert.ok(invRes);
  assert.equal(invRes!.invCode, '2ND');
  assert.equal(invRes!.invLabel, '2nd Inv (5th in Bass)');
  assert.equal(invRes!.bassNote.noteName, 'G3');

  const c6Psg = new PedalSteelGuitar(DEFAULT_C6_COPEDENT, C6_EXCLUSIVITY);
  const bhPath = buildBarryHarris4NotePathway(new Scale('C', 'bhMajor6Dim'), c6Psg, '1,2,3,4').steps;
  const openStep = bhPath.find(s => s.fret === 0 && s.mechLabel === 'Open');
  assert.ok(openStep, 'Should find C6 Open step at Fret 0 on strings 2,3,4,5 (0-indexed 1,2,3,4)');
  assert.equal(openStep!.inversionLabel, '2nd Inv (5th in Bass)');

  // 4. E + C# on neck over A Implied Bass -> Complete A Major Triad (#1 match)
  // On C6: S2 (index 1) at Fret 0 = E4, S3 (index 2) at Fret 1 = C#4
  const eAndCsCandidates = analyzeGripChordCandidates({
    grip: {
      fret: 0,
      isSlant: true,
      mechList: [],
      mechLabel: 'Open',
      strings: [0, 'P5', 'M3', 0, 0, 0, 0, 0, 0, 0],
      stringFrets: [null, 0, 1, null, null, null, null, null, null, null],
      bassStringIdx: 2,
      bassMidi: 61
    } as any,
    psg: c6Psg,
    bassContextRoot: 'A'
  });
  assert.ok(eAndCsCandidates.length > 0, 'Should return chord candidates for E + C# over A bass');
  assert.equal(eAndCsCandidates[0].chordSymbol, 'A', 'Top candidate for C# + E over A bass must be A Major');
  assert.ok(
    eAndCsCandidates[0].invLabel.includes('Implied A Bass'),
    `Expected Implied A Bass label, got: ${eAndCsCandidates[0].invLabel}`
  );

  // 5. 6 Distinct Synth Patches in PG_SYNTH_PATCHES
  assert.equal(PG_SYNTH_PATCHES.length, 6, 'PG_SYNTH_PATCHES must provide 6 distinct instrument voices');
  const patchIds = PG_SYNTH_PATCHES.map(p => p.id);
  assert.deepEqual(patchIds, [
    'pedal_steel',
    'grand_piano',
    'rhodes',
    'drawbar_organ',
    'acoustic_guitar',
    'warm_strings'
  ]);

  // 6. Lap Steel Tunings integrated directly into COPEDENT_PRESETS under neck: 'lap'
  assert.equal(DEFAULT_LAP_COPEDENT.openStrings.length, 6, 'DEFAULT_LAP_COPEDENT defaults to 6-string Standard C6');
  const lapPresets = Object.entries(COPEDENT_PRESETS).filter(([, p]) => p.neck === 'lap');
  assert.ok(lapPresets.length >= 27, `Expected at least 27 Lap Steel presets in COPEDENT_PRESETS, got ${lapPresets.length}`);
  assert.ok(COPEDENT_PRESETS.lap_6_c6_std, 'COPEDENT_PRESETS must include lap_6_c6_std');
  assert.ok(lapPresets.every(([, p]) => p.data.openStrings.length >= 6), 'All Lap Steel presets must have >= 6 openStrings');
});

test('v2.7.1 Live Update Audit: Version Manifest, Grip Lab NNS Function Badges, Anti-Repeat Queue, Infinite Harmonized Scale Map, and 4-Mode Scale Run Topologies', async () => {
  const { PG_VERSION_MANIFEST, bumpPedalgogueVersion } = await import('../../constants/versionManifest');
  const { pickNonRepeatingQuestion } = await import('../trainerGripEngine');
  const {
    Chord,
    Scale,
    CHORD_TYPES,
    chordSlotToNnsItem,
    chordSlotToNashvilleNumber,
    buildBarryHarris4NotePathway,
    buildInfiniteHarmonizedScaleMap,
    buildScaleRunTopologies
  } = await import('../musicTheory');

  // 1. Semantic Versioning Engine (bumpPedalgogueVersion)
  assert.match(PG_VERSION_MANIFEST.version, /^\d+\.\d+\.\d+$/);
  assert.equal(PG_VERSION_MANIFEST.version, PG_VERSION_MANIFEST.changelog[0].version);
  assert.ok(['major', 'minor', 'patch'].includes(PG_VERSION_MANIFEST.releaseType));
  assert.equal(PG_VERSION_MANIFEST.releaseType, PG_VERSION_MANIFEST.changelog[0].type);
  const patchBump = bumpPedalgogueVersion('2.7.0', {
    tags: ['bugfix', 'ui-polish'],
    title: 'Hotfix',
    highlights: ['Fixed minor layout']
  });
  assert.equal(patchBump.version, '2.7.1');
  assert.equal(patchBump.releaseType, 'patch');

  // 1b. Verify Chord.type and chordSlotToNnsItem never emit "undefined" for any chord quality
  for (const typeId of Object.keys(CHORD_TYPES)) {
    const chord = new Chord('F', typeId);
    assert.equal(chord.type, typeId, `Chord.type should match ${typeId}`);
    assert.equal(chord.typeName, typeId, `Chord.typeName should match ${typeId}`);
    const nns = chordSlotToNnsItem({ root: chord.rootName, type: chord.type, bass: 'any' }, 'C');
    const badge = `${nns.degree}${nns.quality}`;
    assert.ok(!badge.includes('undefined'), `NNS badge for F ${typeId} should not contain undefined, got "${badge}"`);
    const fullNns = chordSlotToNashvilleNumber({ root: chord.rootName, type: chord.type, bass: 'any' }, 'C');
    assert.ok(!fullNns.includes('undefined'), `Nashville string for F ${typeId} should not contain undefined, got "${fullNns}"`);
  }

  const minorBump = bumpPedalgogueVersion('2.7.1', {
    hasNewFeatureOrModule: true,
    title: 'New Feature',
    highlights: ['Added new scale topology']
  });
  assert.equal(minorBump.version, '2.8.0');
  assert.equal(minorBump.releaseType, 'minor');

  const majorBump = bumpPedalgogueVersion('2.7.1', {
    hasBreakingSchemaOrNewInstrument: true,
    title: 'Major Overhaul',
    highlights: ['Added new instrument family']
  });
  assert.equal(majorBump.version, '3.0.0');
  assert.equal(majorBump.releaseType, 'major');

  // 2. Anti-Repeat Question Selector (pickNonRepeatingQuestion)
  const samplePool = [
    { signatureKey: 'q1', prompt: 'P1', answer: 'A1' },
    { signatureKey: 'q2', prompt: 'P2', answer: 'A2' },
    { signatureKey: 'q3', prompt: 'P3', answer: 'A3' },
    { signatureKey: 'q4', prompt: 'P4', answer: 'A4' },
    { signatureKey: 'q5', prompt: 'P5', answer: 'A5' }
  ];
  const historyState = {
    lastSignature: null,
    recentQueue: [] as string[],
    recentSignatures: [] as string[],
    maxCooldown: 3,
    deck: []
  };
  let prevSig: string | null = null;
  for (let i = 0; i < 60; i++) {
    const picked = pickNonRepeatingQuestion(samplePool, historyState);
    assert.ok(picked, 'Should always pick a question');
    assert.notEqual(picked!.signatureKey, prevSig, `Draw #${i} repeated back-to-back signature ${prevSig}`);
    prevSig = picked!.signatureKey;
  }

  // 3. Infinite Harmonized Scale Map & 4-Tier Opacity Hierarchy
  const e9Psg = new PedalSteelGuitar(DEFAULT_E9_COPEDENT, E9_EXCLUSIVITY);
  const cMajScale = new Scale('C', 'bhMajor6Dim');
  const pathway = buildBarryHarris4NotePathway(cMajScale, e9Psg, '3,4,5,7');
  assert.ok(pathway.steps.length > 0, 'Should generate harmonized steps');
  const infMap = buildInfiniteHarmonizedScaleMap({
    primaryOctaveSteps: pathway.steps,
    activeStepIdx: 0,
    maxFret: 24
  });
  assert.equal(infMap.tierOpacities.activeStep, 1.0);
  assert.equal(infMap.tierOpacities.primaryTrack, 0.82);
  assert.equal(infMap.tierOpacities.infiniteExtension, 0.52);
  assert.equal(infMap.tierOpacities.backgroundScale, 0.16);
  assert.ok(infMap.trackNodes.some(n => n.tier === 'tier-1-active' && n.opacity === 1.0), 'Must include Tier 1 active step (opacity 1.0)');
  assert.ok(infMap.trackNodes.some(n => n.tier === 'tier-2-primary' && n.opacity === 0.82), 'Must include Tier 2 primary track (opacity 0.82)');
  assert.ok(infMap.trackNodes.some(n => n.tier === 'tier-3-extension' && n.opacity === 0.52 && n.isExtension), 'Must include Tier 3 extended track (opacity 0.52)');

  // 4. 4-Mode Scale Run Topologies (vertical, horizontal, diagonal, hybrid)
  for (const mode of ['vertical', 'horizontal', 'diagonal', 'hybrid'] as const) {
    const run = buildScaleRunTopologies(cMajScale, e9Psg, {
      topology: mode,
      mechanics: 'pedalAssisted',
      anchorFret: 8,
      startOctave: 'low',
      hybridSeed: 2
    });
    assert.ok(run.steps.length >= 6, `Topology ${mode} should produce a playable multi-note scale run (got ${run.steps.length})`);
  }
});

test('v2.8.2 Right-Click Studio OS Context Menu Pass 2: Sanitization, Payload Resolution, Spoiler-Protection & 100% Element Coverage', async () => {
  const {
    buildContextSchemaForTarget,
    setMusicalClipboard,
    getMusicalClipboard,
    sanitizeContextLabel
  } = await import('../../components/StudioContextMenu');

  // 1. Verify sanitizeContextLabel strips raw DOM prefixes and object replacement chars
  assert.equal(sanitizeContextLabel('btn-RKL'), 'RKL');
  assert.equal(sanitizeContextLabel('btn-P5'), 'P5');
  assert.equal(sanitizeContextLabel('pedal-P1'), 'P1');
  assert.equal(sanitizeContextLabel('IV4bM24C\uFFFC'), 'IV4bM24C');

  // 2. Verify all 21 element codes across the 10 regions generate valid 4-Zone schemas
  const allElementTargets = [
    { region: 'R1_FRETBOARD' as const, elementCode: '1A' as const, title: 'S1 · Fret 2 · G#4', stringIdx: 0, fret: 2, noteName: 'G#4', roleLabel: 'M3' },
    { region: 'R1_FRETBOARD' as const, elementCode: '1B' as const, title: 'Fret #3 Column · Eb Major', fret: 3 },
    { region: 'R2_PEDAL_BAY' as const, elementCode: '2A' as const, title: 'KNEE LEVER · RKL · S4 F#→G', mechId: 'btn-RKL' },
    { region: 'R3_CHORD_EXPLORER' as const, elementCode: '3A' as const, title: 'FMaj7 · Fret 1 · Open', chordName: 'FMaj7', fret: 1, mechLabel: 'Open' },
    { region: 'R4_SCALE_EXPLORER' as const, elementCode: '4B' as const, title: 'SCALE PILL · Major (Ionian)', scaleType: 'major', scaleName: 'C Major' },
    { region: 'R4_SCALE_EXPLORER' as const, elementCode: '4C' as const, title: 'DEGREE II · Dm7', degreeRoman: 'II', chordName: 'Dm7', rootNote: 'D', chordQuality: 'm7' },
    { region: 'R5_GRIP_LAB' as const, elementCode: '5A' as const, title: 'ACTIVE GRIP LENS · S3·4·5·8 · Fret 3', fret: 3, mechLabel: 'P1+P2' },
    { region: 'R5_GRIP_LAB' as const, elementCode: '5B' as const, title: 'FMaj7 · 1st Inv · 96% Match', chordName: 'FMaj7', fret: 1, matchScore: 96 },
    { region: 'R5_GRIP_LAB' as const, elementCode: '5C' as const, title: 'IMPLIED BASS · Root C', bassNote: 'C' },
    { region: 'R6_PROGRESSION_LAB' as const, elementCode: '6A' as const, title: 'STEP #1 · CMaj7 · Fret 3', stepIndex: 0, chordName: 'CMaj7', fret: 3 },
    { region: 'R7_PICKING_DRILLS' as const, elementCode: '7A' as const, title: 'DRILL · Alternating Rolls · T-I-M-I', patternId: 'alt-rolls', fingering: 'T-I-M-I' },
    { region: 'R7_PICKING_DRILLS' as const, elementCode: '7B' as const, title: 'DRILL TEMPO · 92 BPM', bpm: 92 },
    { region: 'R7_PICKING_DRILLS' as const, elementCode: '7C' as const, title: 'PRACTICE TIMER · 3:00', timerSeconds: 180 },
    { region: 'R7_PICKING_DRILLS' as const, elementCode: '7D' as const, title: 'PLUCK STEP #1 · S8 · Thumb (T)', pluckStepIndex: 0, stringIdx: 7, fingerCode: 'T' },
    { region: 'R8_TRAINER' as const, elementCode: '8A' as const, title: 'TRAINER MODULE · Note Radar · 94%', moduleId: 'note_radar', moduleAccuracy: '94%' },
    { region: 'R8_TRAINER' as const, elementCode: '8B' as const, title: 'ACTIVE QUIZ TARGET · [Hidden Until Answered]', isQuestionGraded: false, chordName: 'FMaj7' },
    { region: 'R9_CHART_WRITER' as const, elementCode: '9A' as const, title: 'BAR #2 · NNS: 4 · Key of C -> F Major', barIndex: 1, nnsNumber: '4', chordName: 'F', rootNote: 'F', chordQuality: 'M' },
    { region: 'R9_CHART_WRITER' as const, elementCode: '9B' as const, title: 'SECTION · VERSE 1 · 8 Bars', sectionIndex: 0, sectionLabel: 'VERSE 1', barCount: 8 },
    { region: 'R10_TAB_WRITER' as const, elementCode: '10A' as const, title: 'TAB CELL · Beat 1 · S5 · Fret 3', beatIndex: 0, stringIdx: 4, fret: 3, noteName: 'C#4' },
    { region: 'R10_TAB_WRITER' as const, elementCode: '10B' as const, title: 'TAB BEAT #1 · 3 Notes', beatIndex: 0 },
    { region: 'R10_TAB_WRITER' as const, elementCode: '10C' as const, title: 'MEASURE #1 · 4/4', measureIndex: 0 },
    { region: 'R10_TAB_WRITER' as const, elementCode: '10D' as const, title: 'STAFF NOTEHEAD · C#4 · S5 @ Fret 3', beatIndex: 0, stringIdx: 4, fret: 3, noteName: 'C#4' }
  ];

  const dispatched: string[] = [];
  for (const target of allElementTargets) {
    const schema = buildContextSchemaForTarget(
      { ...target, element: null },
      actionId => dispatched.push(actionId)
    );
    assert.ok(schema.title.length > 0, `Element ${target.elementCode} must produce a non-empty Zone 1 title`);
    assert.ok(!schema.title.includes('btn-'), `Element ${target.elementCode} title must not contain raw btn- prefix: ${schema.title}`);
    assert.ok(
      Array.isArray(schema.verticalActions) && schema.verticalActions.length > 0,
      `Element ${target.elementCode} must produce Zone 3 verticalActions`
    );
    assert.ok(
      Array.isArray(schema.horizontalActions) && schema.horizontalActions.length > 0,
      `Element ${target.elementCode} must produce Zone 4 horizontalActions`
    );
  }

  // 3. Verify Trainer 8B Spoiler-Protection Guard masks ungraded questions and reveals graded questions
  const ungradedQuizSchema = buildContextSchemaForTarget(
    {
      region: 'R8_TRAINER',
      elementCode: '8B',
      element: null,
      title: 'FMaj7',
      chordName: 'FMaj7',
      isQuestionGraded: false
    },
    () => {}
  );
  assert.ok(
    ungradedQuizSchema.title.includes('[Hidden Until Answered]'),
    `Ungraded 8B quiz target must mask title, got: ${ungradedQuizSchema.title}`
  );
  assert.ok(
    ungradedQuizSchema.horizontalActions.every(a => a.disabled),
    'Ungraded 8B quiz target must disable horizontal inspection routes until answered'
  );

  const gradedQuizSchema = buildContextSchemaForTarget(
    {
      region: 'R8_TRAINER',
      elementCode: '8B',
      element: null,
      title: 'FMaj7',
      chordName: 'FMaj7',
      isQuestionGraded: true
    },
    () => {}
  );
  assert.ok(
    gradedQuizSchema.title.includes('FMaj7') && !gradedQuizSchema.title.includes('[Hidden Until Answered]'),
    `Graded 8B quiz target must reveal answer in title, got: ${gradedQuizSchema.title}`
  );
  assert.ok(
    gradedQuizSchema.horizontalActions.some(a => !a.disabled),
    'Graded 8B quiz target must unlock horizontal inspection routes'
  );

  // 4. Verify Universal Musical Clipboard copy & paste item injection
  setMusicalClipboard({
    kind: 'chord',
    label: 'CMaj7 · Fret 3',
    rootNote: 'C',
    chordQuality: 'M7',
    chordName: 'CMaj7',
    fret: 3,
    copiedAt: Date.now()
  });
  assert.equal(getMusicalClipboard()?.chordName, 'CMaj7');

  const schemaWithPaste = buildContextSchemaForTarget(
    {
      region: 'R3_CHORD_EXPLORER',
      elementCode: '3A',
      element: null,
      title: 'FMaj7 · Fret 8',
      chordName: 'FMaj7',
      fret: 8
    },
    actionId => dispatched.push(actionId)
  );
  assert.ok(
    schemaWithPaste.verticalActions?.some(a => a.label?.includes('Paste & Adapt')),
    'When musical clipboard is populated, context menu must expose Paste & Adapt action'
  );
});

test('v4.3.0 Trainer Overhaul: zero (#N) prompt leaks, full-neck staff sight-reading frets, and Challenge Specs across modules', async () => {
  const { buildSessionQuestionQueue } = await import('../../components/views/TrainerQuizView');
  const e9Psg = new PedalSteelGuitar(DEFAULT_E9_COPEDENT, E9_EXCLUSIVITY);

  const queue = buildSessionQuestionQueue(60, {
    allowedMods: [
      'note-radar',
      'string-target',
      'copedent-mech',
      'name-that-interval',
      'grip-anatomy',
      'grip-chord-id',
      'chord-input',
      'pedal-pivot',
      'staff-sightread',
      'ear-interval',
      'ear-scale-degree'
    ],
    psg: e9Psg,
    currentNeck: 'e9',
    earTonicKey: 'random',
    maxFret: 12,
    gripDifficulty: 2
  });

  assert.equal(queue.length, 60);
  for (const q of queue) {
    assert.equal(/\(#\d+\)/.test(q.prompt), false, `Prompt leaked (#N) suffix: "${q.prompt}"`);
    assert.ok(q.challengeSpecs && q.challengeSpecs.heroToken.length > 0, `Missing challengeSpecs on ${q.moduleId}`);
  }

  // Staff-sightread must sample frets beyond 0 and 3
  const staffQueue = buildSessionQuestionQueue(20, {
    allowedMods: ['staff-sightread'],
    psg: e9Psg,
    currentNeck: 'e9',
    earTonicKey: 'random',
    maxFret: 12,
    gripDifficulty: 2
  });
  assert.ok(
    staffQueue.some(q => (q.targetFret ?? 0) >= 5),
    'Staff sight-reading should cover mid/upper frets >= 5, not just frets 0 & 3'
  );
});

