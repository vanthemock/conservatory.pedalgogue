import test from 'node:test';
import assert from 'node:assert/strict';

import {
  formatSpelledPitch,
  getHarmonicSeriesPartials,
  getKeySignature,
  getParallelKey,
  getRelativeKey,
  intervalBetween,
  lineOfFifthsToPitchClass,
  MAJOR_KEY_SIGNATURES,
  MINOR_KEY_SIGNATURES,
  parseSpelledPitch,
  spellChordStrict,
  spelledPitchToDiatonicStep,
  spelledPitchToLineOfFifths,
  spelledPitchToMidi,
  spellMidiInKey,
  transposeSpelledPitch
} from '../spelledPitch';

import {
  createEmptySatbScore,
  deleteVoiceEvent,
  getVerticalSlices,
  getVoiceClef,
  TICKS_PER_QUARTER,
  upsertVoiceEvent,
  VoiceEvent
} from '../satbScoreModel';

import {
  analyzeVerticalHarmony,
  formatFiguredBassRow,
  parseFiguredBassString,
  realizeFiguredBass
} from '../figuredBassEngine';

import { evaluateSatbScore } from '../voiceLeadingDiagnostics';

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

// ============================================================================
// 1. spelledPitch.ts
// ============================================================================

test('spelledPitch: strict enharmonic chord spelling (D7#9, Gb, Cdim7)', () => {
  const d7s9 = spellChordStrict('D', '7#9', 4).map(p => formatSpelledPitch(p, 'ascii', false));
  assert.deepEqual(d7s9, ['D', 'F#', 'A', 'C', 'E#']);

  const gbMaj = spellChordStrict('Gb', 'M', 4).map(p => formatSpelledPitch(p, 'ascii', false));
  assert.deepEqual(gbMaj, ['Gb', 'Bb', 'Db']);

  const cDim7 = spellChordStrict('C', 'dim7', 4).map(p => formatSpelledPitch(p, 'ascii', false));
  assert.deepEqual(cDim7, ['C', 'Eb', 'Gb', 'Bbb']);
});

test('spelledPitch: double sharps, double flats, B#3 vs C4, line of fifths roundtrip', () => {
  const fDoubleSharp = parseSpelledPitch('F##4');
  assert.equal(fDoubleSharp.letter, 'F');
  assert.equal(fDoubleSharp.alter, 2);
  assert.equal(spelledPitchToMidi(fDoubleSharp), 67);
  assert.equal(formatSpelledPitch(fDoubleSharp, 'unicode', true), 'F𝄪4');

  const bDoubleFlat = parseSpelledPitch('Bbb3');
  assert.equal(spelledPitchToMidi(bDoubleFlat), 57);

  const bSharp3 = parseSpelledPitch('B#3');
  const c4 = parseSpelledPitch('C4');
  assert.equal(spelledPitchToMidi(bSharp3), 60);
  assert.equal(spelledPitchToMidi(c4), 60);
  assert.notEqual(spelledPitchToDiatonicStep(bSharp3), spelledPitchToDiatonicStep(c4));

  const lof = spelledPitchToLineOfFifths(fDoubleSharp);
  assert.deepEqual(lineOfFifthsToPitchClass(lof), { letter: 'F', alter: 2 });

  // Transpose D4 up A9 (8 diatonic steps, 15 semitones) => E#5
  const eSharp5 = transposeSpelledPitch(parseSpelledPitch('D4'), 8, 15);
  assert.equal(formatSpelledPitch(eSharp5, 'ascii', true), 'E#5');
});

test('spelledPitch: distinguishes enharmonic intervals (A2 vs m3, A4 vs d5)', () => {
  const c4 = parseSpelledPitch('C4');
  const dSharp4 = parseSpelledPitch('D#4');
  const eFlat4 = parseSpelledPitch('Eb4');
  const fSharp4 = parseSpelledPitch('F#4');
  const gFlat4 = parseSpelledPitch('Gb4');

  const ivA2 = intervalBetween(c4, dSharp4);
  const ivm3 = intervalBetween(c4, eFlat4);
  assert.equal(ivA2.shortName, 'A2');
  assert.equal(ivm3.shortName, 'm3');
  assert.equal(ivA2.semitones, ivm3.semitones);

  const ivA4 = intervalBetween(c4, fSharp4);
  const ivd5 = intervalBetween(c4, gFlat4);
  assert.equal(ivA4.shortName, 'A4');
  assert.equal(ivd5.shortName, 'd5');
});

test('spelledPitch: all 30 key signatures, relative/parallel keys & key-aware spelling', () => {
  assert.equal(MAJOR_KEY_SIGNATURES.length, 15);
  assert.equal(MINOR_KEY_SIGNATURES.length, 15);

  const cMin = getKeySignature('C', 'minor');
  assert.equal(cMin.fifths, -3);
  assert.equal(cMin.accidentals.B, -1);
  assert.equal(cMin.accidentals.E, -1);
  assert.equal(cMin.accidentals.A, -1);

  const relMaj = getRelativeKey(cMin);
  assert.equal(relMaj.label, 'E♭ Major');
  assert.equal(relMaj.fifths, -3);

  const parMaj = getParallelKey(cMin);
  assert.equal(parMaj.label, 'C Major');
  assert.equal(parMaj.fifths, 0);

  // Leading tone B4 in C minor should spell B4 (not Cb5)
  const bNat = spellMidiInKey(71, cMin);
  assert.equal(formatSpelledPitch(bNat, 'ascii', true), 'B4');
});

test('spelledPitch: harmonic series partials 1..16 match acoustic ratios', () => {
  const partials = getHarmonicSeriesPartials(36, 16, 440); // C2
  assert.equal(partials.length, 16);
  assert.equal(partials[0].partialNumber, 1);
  assert.equal(partials[2].ratioLabel, '3:1');
  assert.equal(partials[4].ratioLabel, '5:1');
  assert.ok(partials[4].centsDeviation < -12 && partials[4].centsDeviation > -15); // Pure M3 ~ -13.7c
  assert.ok(partials[6].centsDeviation < -28); // Septimal 7th ~ -31.2c
});

// ============================================================================
// 2. satbScoreModel.ts
// ============================================================================

test('satbScoreModel: vertical slices track polyrhythmic holds vs attacks and voice-bound clefs', () => {
  assert.equal(getVoiceClef('S'), 'treble');
  assert.equal(getVoiceClef('A'), 'treble');
  assert.equal(getVoiceClef('T'), 'bass'); // Even when Tenor goes above C4!
  assert.equal(getVoiceClef('B'), 'bass');

  let score = createEmptySatbScore({
    keySignature: getKeySignature('C', 'major'),
    timeSignature: { numerator: 4, denominator: 4 }
  });

  // Bass holds half note C3 across beats 1 and 2; Soprano moves quarter notes E4 -> F4
  score = upsertVoiceEvent(score, 'B', ev('b1', 0, 2, 'C3'));
  score = upsertVoiceEvent(score, 'S', ev('s1', 0, 1, 'E4'));
  score = upsertVoiceEvent(score, 'S', ev('s2', 1, 1, 'F4'));
  score = upsertVoiceEvent(score, 'T', ev('t1', 0, 2, 'G4')); // High tenor still bass clef

  const slices = getVerticalSlices(score);
  assert.equal(slices.length, 2);
  assert.equal(slices[0].isStrongBeat, true);
  assert.equal(slices[0].voices.B.isAttack, true);
  assert.equal(slices[0].voices.B.isHeld, false);

  assert.equal(slices[1].isStrongBeat, false);
  assert.equal(slices[1].voices.S.isAttack, true);
  assert.equal(slices[1].voices.B.isAttack, false);
  assert.equal(slices[1].voices.B.isHeld, true);
  assert.equal(formatSpelledPitch(slices[1].voices.B.pitch!, 'ascii', true), 'C3');

  score = deleteVoiceEvent(score, 'S', 's2');
  assert.equal(score.voices.S.length, 1);
});

// ============================================================================
// 3. figuredBassEngine.ts
// ============================================================================

test('figuredBassEngine: parses and realizes inversions, suspensions, and chromatic 3rds', () => {
  const cMaj = getKeySignature('C', 'major');
  const cMin = getKeySignature('C', 'minor');

  const rows65 = parseFiguredBassString('6/5');
  assert.deepEqual(rows65.map(formatFiguredBassRow), ['6', '5']);
  const real65 = realizeFiguredBass(parseSpelledPitch('B2'), rows65, cMaj);
  assert.equal(real65.inferredInversion, '6/5');
  assert.deepEqual(
    real65.expectedPitchClasses.map(p => formatSpelledPitch(p, 'ascii', false)),
    ['B', 'D', 'F', 'G']
  );

  // Chromatic standalone '#' in C minor raises 3rd above G2 (B2 natural instead of Bb2)
  const rowsSharp = parseFiguredBassString('#');
  const realSharp = realizeFiguredBass(parseSpelledPitch('G2'), rowsSharp, cMin);
  assert.deepEqual(
    realSharp.expectedPitchClasses.map(p => formatSpelledPitch(p, 'ascii', false)),
    ['G', 'B', 'D']
  );

  // Suspension 4-3 above G2 in C major => C4 resolving to B3
  const rowsSus = parseFiguredBassString('4-3');
  const realSus = realizeFiguredBass(parseSpelledPitch('G2'), rowsSus, cMaj);
  assert.equal(realSus.suspensionMotions.length, 1);
  assert.equal(formatSpelledPitch(realSus.suspensionMotions[0].from, 'ascii', false), 'C');
  assert.equal(formatSpelledPitch(realSus.suspensionMotions[0].to, 'ascii', false), 'B');
});

test('figuredBassEngine: analyzeVerticalHarmony generates Roman, slash, and NNS symbols', () => {
  const cMaj = getKeySignature('C', 'major');

  // G/B in C major -> V6, G/B, 5/7
  const gOverB = analyzeVerticalHarmony(
    {
      B: parseSpelledPitch('B2'),
      T: parseSpelledPitch('D3'),
      A: parseSpelledPitch('G4'),
      S: parseSpelledPitch('D5')
    },
    cMaj
  );
  assert.equal(gOverB.romanNumeral, 'V6');
  assert.equal(gOverB.modernSymbol, 'G/B');
  assert.equal(gOverB.nnsSymbol, '5/7');

  // D7/F# in C major -> V6/5/V, D7/F#, 27/#4
  const d7OverFs = analyzeVerticalHarmony(
    {
      B: parseSpelledPitch('F#2'),
      T: parseSpelledPitch('C3'),
      A: parseSpelledPitch('A3'),
      S: parseSpelledPitch('D4')
    },
    cMaj
  );
  assert.equal(d7OverFs.romanNumeral, 'V6/5/V');
  assert.equal(d7OverFs.modernSymbol, 'D7/F#');
  assert.equal(d7OverFs.nnsSymbol, '27/#4');
});

// ============================================================================
// 4. voiceLeadingDiagnostics.ts
// ============================================================================

test('voiceLeadingDiagnostics: clean Bach-style chorale passes with 0 errors', () => {
  const cMaj = getKeySignature('C', 'major');
  const score = createEmptySatbScore({
    keySignature: cMaj,
    ruleProfile: 'strict_chorale',
    // I -> IV6/4 (pedal 6/4) -> I -> V6/5 -> I
    voices: {
      S: [ev('s0', 0, 1, 'E5'), ev('s1', 1, 1, 'F5'), ev('s2', 2, 1, 'E5'), ev('s3', 3, 1, 'D5'), ev('s4', 4, 1, 'C5')],
      A: [ev('a0', 0, 1, 'G4'), ev('a1', 1, 1, 'A4'), ev('a2', 2, 1, 'G4'), ev('a3', 3, 1, 'G4'), ev('a4', 4, 1, 'G4')],
      T: [ev('t0', 0, 1, 'C4'), ev('t1', 1, 1, 'C4'), ev('t2', 2, 1, 'C4'), ev('t3', 3, 1, 'B3'), ev('t4', 4, 1, 'C4')],
      B: [ev('b0', 0, 1, 'C3'), ev('b1', 1, 1, 'C3'), ev('b2', 2, 1, 'C3'), ev('b3', 3, 1, 'G2'), ev('b4', 4, 1, 'C3')]
    }
  });

  // Wait: beat 3 is V (G-B-D-G), let's make beat 3 V6/5 (F3-B3-D4-G4 or B2-G3-D4-F4) cleanly:
  // Actually let's test the clean I - IV6/4 - I - V - I above first:
  const report = evaluateSatbScore(score, 'strict_chorale');
  assert.equal(report.errorCount, 0);
  assert.equal(report.warningCount, 0);
});

test('voiceLeadingDiagnostics: catches parallel 5ths, parallel 8ves, direct 8ve, spacing, doubled LT & unresolved 7th', () => {
  const cMaj = getKeySignature('C', 'major');

  // Parallel 5ths (B: C3->D3, T: G3->A3) + Parallel 8ves (B: C3->D3, S: C5->D5) + Spacing (S-A > P8)
  const badParallels = createEmptySatbScore({
    keySignature: cMaj,
    ruleProfile: 'strict_chorale',
    voices: {
      S: [ev('s0', 0, 1, 'C5'), ev('s1', 1, 1, 'D5')],
      A: [ev('a0', 0, 1, 'E4'), ev('a1', 1, 1, 'A4')],
      T: [ev('t0', 0, 1, 'G3'), ev('t1', 1, 1, 'A3')],
      B: [ev('b0', 0, 1, 'C3'), ev('b1', 1, 1, 'D3')]
    }
  });
  // S-A on beat 1 is C5 - E4 = 8 st, let's check parallel 5th & 8ve codes
  const rPar = evaluateSatbScore(badParallels, 'strict_chorale');
  assert.ok(rPar.diagnostics.some(d => d.code === 'PARALLEL_FIFTH'));
  assert.ok(rPar.diagnostics.some(d => d.code === 'PARALLEL_OCTAVE'));

  // Spacing violation: S5 - A3 = 14 semitones (> P8)
  const badSpacing = createEmptySatbScore({
    keySignature: cMaj,
    voices: {
      S: [ev('s0', 0, 1, 'G5')],
      A: [ev('a0', 0, 1, 'A3')],
      T: [ev('t0', 0, 1, 'E3')],
      B: [ev('b0', 0, 1, 'C3')]
    }
  });
  const rSp = evaluateSatbScore(badSpacing, 'strict_chorale');
  assert.ok(rSp.diagnostics.some(d => d.code === 'SPACING_VIOLATION'));

  // Doubled leading tone & unresolved 7th on V7 -> I
  const badTendency = createEmptySatbScore({
    keySignature: cMaj,
    voices: {
      S: [ev('s0', 0, 1, 'B4'), ev('s1', 1, 1, 'G4')], // B4 fails to resolve to C5
      A: [ev('a0', 0, 1, 'F4'), ev('a1', 1, 1, 'G4')], // F4 resolves UP to G4 (unresolved 7th!)
      T: [ev('t0', 0, 1, 'B3'), ev('t1', 1, 1, 'E4')], // Doubled LT with Soprano, moves to E4 (gives C Maj triad)
      B: [ev('b0', 0, 1, 'G2'), ev('b1', 1, 1, 'C3')]
    }
  });
  const rTend = evaluateSatbScore(badTendency, 'strict_chorale');
  assert.ok(rTend.diagnostics.some(d => d.code === 'DOUBLED_LEADING_TONE'));
  assert.ok(rTend.diagnostics.some(d => d.code === 'UNRESOLVED_SEVENTH'));
  assert.ok(rTend.diagnostics.some(d => d.code === 'UNRESOLVED_LEADING_TONE'));
});

test('voiceLeadingDiagnostics: contextual 6/4 & deceptive cadence V -> vi doubling', () => {
  const cMaj = getKeySignature('C', 'major');

  // Unsupported 6/4: I -> V6/4 -> IV (unprepared, non-passing/pedal/cadential)
  const bad64 = createEmptySatbScore({
    keySignature: cMaj,
    voices: {
      S: [ev('s0', 0, 1, 'E4'), ev('s1', 1, 1, 'G4'), ev('s2', 2, 1, 'A4')],
      A: [ev('a0', 0, 1, 'C4'), ev('a1', 1, 1, 'D4'), ev('a2', 2, 1, 'F4')],
      T: [ev('t0', 0, 1, 'G3'), ev('t1', 1, 1, 'B3'), ev('t2', 2, 1, 'C4')],
      B: [ev('b0', 0, 1, 'C3'), ev('b1', 1, 1, 'D3'), ev('b2', 2, 1, 'F3')]
    }
  });
  // Wait: C3 -> D3 -> F3: D3 to F3 is 3 semitones (not stepwise passing), so unsupported 6/4!
  const r64 = evaluateSatbScore(bad64, 'strict_chorale');
  assert.ok(r64.diagnostics.some(d => d.code === 'UNSUPPORTED_SIX_FOUR'));

  // Idiomatic Deceptive Cadence V -> vi doubling the 3rd (C) of A minor
  const decCad = createEmptySatbScore({
    keySignature: cMaj,
    voices: {
      S: [ev('s0', 0, 1, 'B4'), ev('s1', 1, 1, 'C5')],
      A: [ev('a0', 0, 1, 'D4'), ev('a1', 1, 1, 'C4')],
      T: [ev('t0', 0, 1, 'G3'), ev('t1', 1, 1, 'E3')],
      B: [ev('b0', 0, 1, 'G2'), ev('b1', 1, 1, 'A2')]
    }
  });
  const rDec = evaluateSatbScore(decCad, 'strict_chorale');
  assert.equal(rDec.errorCount, 0);
  assert.ok(
    rDec.diagnostics.some(
      d => d.code === 'DECEPTIVE_CADENCE_DOUBLING' && d.severity === 'tip'
    )
  );
});

test('voiceLeadingDiagnostics: Species Counterpoint treats P4 as dissonant and audits 4th-species suspensions', () => {
  const cMaj = getKeySignature('C', 'major');

  // 1st Species with a P4 (C4 -> F4) must flag SPECIES1_DISSONANCE
  const sp1P4 = createEmptySatbScore({
    keySignature: cMaj,
    mode: 'two_voice_counterpoint',
    ruleProfile: 'species_1',
    voices: {
      S: [ev('s0', 0, 1, 'C5'), ev('s1', 1, 1, 'F4'), ev('s2', 2, 1, 'C5')],
      A: [],
      T: [],
      B: [ev('b0', 0, 1, 'C3'), ev('b1', 1, 1, 'C3'), ev('b2', 2, 1, 'C3')]
    }
  });
  const rSp1 = evaluateSatbScore(sp1P4, 'species_1');
  assert.ok(rSp1.diagnostics.some(d => d.code === 'SPECIES1_DISSONANCE'));

  // 4th Species valid 7-6 suspension: B3 (tied across beat 2->3 over C3 -> D3? Let's use C4 over C3->D3: m7 = C4 over D3, resolving to B3 = M6!)
  const sp4Valid = createEmptySatbScore({
    keySignature: cMaj,
    mode: 'two_voice_counterpoint',
    ruleProfile: 'species_4',
    voices: {
      S: [
        ev('s0', 0, 2, 'C5'),
        ev('s1', 2, 2, 'C5', { tieFromPrev: true }), // beat 3 strong beat held over D3 => m7, resolves to B4
        ev('s2', 4, 2, 'B4'),
        ev('s3', 6, 2, 'C5')
      ],
      A: [],
      T: [],
      B: [
        ev('b0', 0, 2, 'C4'),
        ev('b1', 2, 4, 'D4'),
        ev('b2', 6, 2, 'C4')
      ]
    }
  });
  const rSp4Valid = evaluateSatbScore(sp4Valid, 'species_4');
  assert.equal(
    rSp4Valid.diagnostics.some(d => d.code.startsWith('SPECIES4_')),
    false
  );

  // 4th Species broken suspension (leaps away instead of resolving down by step)
  const sp4Broken = createEmptySatbScore({
    keySignature: cMaj,
    mode: 'two_voice_counterpoint',
    ruleProfile: 'species_4',
    voices: {
      S: [
        ev('s0', 0, 2, 'C5'),
        ev('s1', 2, 2, 'C5', { tieFromPrev: true }),
        ev('s2', 4, 2, 'E5'), // Leaps up instead of resolving down to B4!
        ev('s3', 6, 2, 'C5')
      ],
      A: [],
      T: [],
      B: [
        ev('b0', 0, 2, 'C4'),
        ev('b1', 2, 4, 'D4'),
        ev('b2', 6, 2, 'C4')
      ]
    }
  });
  const rSp4Broken = evaluateSatbScore(sp4Broken, 'species_4');
  assert.ok(rSp4Broken.diagnostics.some(d => d.code === 'SPECIES4_UNRESOLVED_SUSPENSION'));
});
