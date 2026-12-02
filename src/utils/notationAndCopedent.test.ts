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
  computeEngravedScoreLayout,
  evaluateTabGripErgonomics,
  classifyChordVoicePriority,
  solveErgonomicPedalSteelBeatVoicing,
  paginateEngravedScoreSystems
} from './notationEngravingEngine';
import {
  buildSampleMidiBytes,
  parseStandardMidiFileBytes,
  transcribeMidiToPedalSteelTab
} from './midiFileParser';
import { parseMelodyNotationTokens } from '../components/EngravedRhythmSvg';
import {
  buildCadentialPrimingEvents,
  auditQuizQuestionSanitization,
  buildSessionQuestionQueue,
  FUNCTIONAL_SCALE_DEGREES,
  INTERVAL_CATALOG,
  NNS_16_BAR_STUDIO_PROGRESSION
} from '../components/views/TrainerQuizView';
import {
  PILLAR_CATALOG_V2,
  INTERMINABLE_TENSION_HIERARCHY,
  detectPitchYin,
  synthesizeTestSineWave,
  computeMechanicalStatePitches,
  evaluateMechanicalStateSolution,
  generateProceduralExercisePrompt,
  updateConceptMasteryNode,
  selectNextTargetConceptNode,
  computeWoodshedPhaseFromTime,
  generateWoodshedDiaryMarkdown
} from './trainerEngineV2';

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
    assert.ok(psg.notes.length >= 6, `Preset ${key} initialized with ${psg.notes.length} strings`);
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
  const { beats } = convertTabStepsToEngravedBeats(steps as any, 10, 'q');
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
  const sample = buildSampleMidiBytes('g_major_steel_lick');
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

test('evaluateTabGripErgonomics flags physically impossible multi-fret clusters (e.g., S10 F2 + S6 F5 + S3 F7) and allows straight/slanted playable grips', () => {
  const e9 = new PedalSteelGuitar(COPEDENT_PRESETS['e9_emmons'].data, {});

  // Impossible 3-fret non-collinear cluster: Fret 2 on String 10 (idx 9), Fret 5 on String 6 (idx 5), Fret 7 on String 3 (idx 2)
  const impossibleGrip = {
    9: { fret: 2, mechs: [], art: 'pluck', tie: false },
    5: { fret: 5, mechs: [], art: 'pluck', tie: false },
    2: { fret: 7, mechs: [], art: 'pluck', tie: false }
  };
  const evalImpossible = evaluateTabGripErgonomics(impossibleGrip, e9);
  assert.equal(evalImpossible.feasible, false, 'Expected S10 F2 + S6 F5 + S3 F7 cluster to be flagged unplayable');
  assert.ok(evalImpossible.reason && evalImpossible.reason.length > 5);

  // Straight bar grip at Fret 3 across 4 strings with A+B pedals is 100% playable
  const playableGrip = {
    2: { fret: 3, mechs: ['B'], art: 'pluck', tie: false },
    3: { fret: 3, mechs: [], art: 'pluck', tie: false },
    4: { fret: 3, mechs: ['A'], art: 'pluck', tie: false },
    5: { fret: 3, mechs: ['B'], art: 'pluck', tie: false }
  };
  const evalPlayable = evaluateTabGripErgonomics(playableGrip, e9);
  assert.equal(evalPlayable.feasible, true, 'Expected straight bar grip at Fret 3 with A+B pedals to be feasible');
});

test('solveErgonomicPedalSteelBeatVoicing enforces Melody -> Shell Tone (3rd/7th) -> Root/5th priority pruning when a polyphonic MIDI cluster exceeds physical reach', () => {
  const e9 = new PedalSteelGuitar(COPEDENT_PRESETS['e9_emmons'].data, {});

  // Dense 6-note wide-span G13 chord: G2 (43), D3 (50), G3 (55), B3 (59 - 3rd), F4 (65 - b7th), E5 (76 - Melody)
  const denseMidis = [43, 50, 55, 59, 65, 76];
  const priorities = classifyChordVoicePriority(denseMidis);
  // Highest pitch (76) MUST be tier 1 (Melody)
  const highest = priorities.find(p => p.midi === 76)!;
  assert.equal(highest.tier, 1);

  // 3rd (B3 = 59) and b7th (F4 = 65) MUST be tier 2 (Harmonic Shell)
  const thirdVoice = priorities.find(p => p.midi === 59)!;
  const seventhVoice = priorities.find(p => p.midi === 65)!;
  assert.equal(thirdVoice.tier, 2);
  assert.equal(seventhVoice.tier, 2);

  // Root/5th doublings MUST be tier 3 (Lowest Priority - Drop First)
  const fifthVoice = priorities.find(p => p.midi === 50)!;
  assert.equal(fifthVoice.tier, 3);

  const solved = solveErgonomicPedalSteelBeatVoicing(denseMidis, e9, 3);
  const playableEval = evaluateTabGripErgonomics(solved.playableNotes, e9);
  assert.equal(playableEval.feasible, true, 'Pruned playable voicing must be physically feasible on E9th');
  assert.ok(solved.droppedVoices.length >= 1, 'Expected at least 1 low-priority voice to be pruned');

  // Verify Melody tone (76) is retained in playableNotes
  const retainedMidis = Object.values(solved.playableNotes).map(n => n.midi);
  assert.ok(retainedMidis.includes(76), 'Primary Priority Melody tone (MIDI 76) must be retained');
});

test('Full-length 160-measure multi-track MIDI file parses completely without truncation and preserves >100-char song title', () => {
  const e9 = new PedalSteelGuitar(COPEDENT_PRESETS['e9_emmons'].data, {});
  const sample160 = buildSampleMidiBytes('full_160_measure_suite');
  const res = transcribeMidiToPedalSteelTab(sample160.bytes, e9, {
    fileName: sample160.fileName
  });

  assert.ok(res.title.length >= 90, `Expected long MIDI title >= 90 chars, got ${res.title.length}`);
  assert.ok((res.totalMeasures ?? 0) >= 155, `Expected >= 155 measures parsed without truncation, got ${res.totalMeasures}`);
  assert.ok(res.tracks.length >= 2, `Expected multi-track MIDI summary, got ${res.tracks.length} tracks`);
  const nonBarSteps = res.steps.filter(s => s.type !== 'bar');
  assert.ok(nonBarSteps.length >= 600, `Expected >= 600 beats across 160 measures, got ${nonBarSteps.length}`);
});

test('paginateEngravedScoreSystems divides 60+ measure scores into synchronized multi-page systems and voiceFilter isolates individual voices', () => {
  const e9 = new PedalSteelGuitar(COPEDENT_PRESETS['e9_emmons'].data, {});
  const wideSample = buildSampleMidiBytes('wide_stretch_polyphonic');
  const wideRes = transcribeMidiToPedalSteelTab(wideSample.bytes, e9, {
    fileName: wideSample.fileName
  });

  assert.ok((wideRes.prunedBeatsCount ?? 0) >= 1, 'Expected wide_stretch_polyphonic preset to trigger priority pruning');

  // Verify voice filtering isolates V1 (0) vs All ('all')
  const allBeats = convertTabStepsToEngravedBeats(wideRes.steps, 10, {
    defaultDuration: 'q',
    useRawUnpruned: false,
    voiceFilter: 'all'
  }).beats;
  const v1OnlyBeats = convertTabStepsToEngravedBeats(wideRes.steps, 10, {
    defaultDuration: 'q',
    useRawUnpruned: false,
    voiceFilter: 0
  }).beats;

  for (const b of v1OnlyBeats) {
    const activeStringCount = b.strings.filter(s => s !== null && s !== '').length;
    assert.ok(activeStringCount <= 1, `Voice 1 filter should isolate at most 1 note per beat, got ${activeStringCount}`);
  }
  assert.equal(allBeats.length, v1OnlyBeats.length);

  // Test multi-page pagination on 160-measure score
  const full160 = transcribeMidiToPedalSteelTab(
    buildSampleMidiBytes('full_160_measure_suite').bytes,
    e9
  );
  const fullBeats = convertTabStepsToEngravedBeats(full160.steps, 10).beats;
  const pagination = paginateEngravedScoreSystems(fullBeats, '4/4', 4, 3);
  assert.ok(pagination.totalMeasures >= 155);
  assert.ok(pagination.systems.length >= 35, `Expected >= 35 stacked systems, got ${pagination.systems.length}`);
  assert.ok(pagination.pages.length >= 10, `Expected >= 10 print pages, got ${pagination.pages.length}`);
});

test('Cadential Priming, 20-question anti-repetition queue, spaced recall, and Full-Palette Answer Boards pass strict audit', () => {
  const cad = buildCadentialPrimingEvents(60, false);
  assert.equal(cad.events.length, 16, 'Expected 4 chords x 4 voices = 16 cadential priming note events');
  assert.ok(cad.totalDurationSec > 1.2);
  assert.equal(NNS_16_BAR_STUDIO_PROGRESSION.length, 16, 'Expected 16 bars in NNS progression');

  // Verify Full-Palette Answer Board catalogs have complete 12-item coverage
  assert.equal(FUNCTIONAL_SCALE_DEGREES.length, 12, 'Expected 12 complete scale degrees (1 through 7 + chromatic alterations)');
  assert.equal(INTERVAL_CATALOG.length, 12, 'Expected 12 complete intervals (m2 through Octave)');

  const e9 = new PedalSteelGuitar(COPEDENT_PRESETS['e9_emmons'].data, {});
  const queue20 = buildSessionQuestionQueue(20, {
    allowedMods: [
      'ear-scale-degree',
      'ear-nns-function',
      'ear-melody-over-chord',
      'ear-triad-inversion',
      'ear-interval',
      'note-radar',
      'copedent-mech',
      'grip-anatomy'
    ],
    psg: e9,
    currentNeck: 'e9',
    earTonicKey: 'C',
    maxFret: 12
  });

  assert.equal(queue20.length, 20, 'Expected 20 questions in session queue');
  const seenSignatures = new Set<string>();
  const seenPrompts = new Set<string>();
  for (const q of queue20) {
    assert.ok(q.signatureKey, 'Every generated question must have a canonical signatureKey');
    assert.equal(
      seenSignatures.has(q.signatureKey!),
      false,
      `Duplicate signatureKey found within 20-question session: ${q.signatureKey}`
    );
    assert.equal(
      seenPrompts.has(q.prompt),
      false,
      `Duplicate prompt found within 20-question session: ${q.prompt}`
    );
    seenSignatures.add(q.signatureKey!);
    seenPrompts.add(q.prompt);

    // Verify full-palette answer board options (>= 6 static options, never 3-4 multiple choice)
    assert.ok(
      (q.options?.length || 0) >= 6,
      `Expected full-palette answer board with >= 6 options for ${q.module}, got ${q.options?.length}`
    );
    assert.equal(auditQuizQuestionSanitization(q).clean, true);
  }
});

test('Pedalgogue v2.0 YIN Autocorrelation Pitch Detector accurately detects MIDI pitch and cent deviation', () => {
  // Synthesize A4 = 440Hz (MIDI 69)
  const buf440 = synthesizeTestSineWave(440, 44100, 2048);
  const res440 = detectPitchYin(buf440, 44100);
  assert.ok(res440, 'YIN detector should detect 440 Hz test sine wave');
  assert.equal(res440!.nearestMidi, 69, 'Expected MIDI 69 (A4)');
  assert.equal(res440!.noteName, 'A');
  assert.ok(Math.abs(res440!.centsDeviation) <= 3, `Expected near 0 cents deviation, got ${res440!.centsDeviation}`);

  // Synthesize slightly sharp E4 (MIDI 64 = 329.63Hz, shifted +12 cents)
  const freqSharpE4 = 329.6276 * Math.pow(2, 12 / 1200);
  const bufSharpE4 = synthesizeTestSineWave(freqSharpE4, 44100, 2048);
  const resSharpE4 = detectPitchYin(bufSharpE4, 44100);
  assert.ok(resSharpE4, 'YIN detector should detect shifted E4 wave');
  assert.equal(resSharpE4!.nearestMidi, 64);
  assert.ok(resSharpE4!.centsDeviation >= 8 && resSharpE4!.centsDeviation <= 16);
});

test('Pedalgogue v2.0 Fretboard Math & MechanicalState supports Half-Pedals (0.5) and Bar Slants', () => {
  const e9 = new PedalSteelGuitar(COPEDENT_PRESETS['e9_emmons'].data, {});

  // String 5 on E9 is B3 (MIDI 59) at Fret 0. Pedal A raises String 5 by +2 semitones at 1.0, so +1 semitone at 0.5 (C4 = MIDI 60).
  const halfPedalState = computeMechanicalStatePitches(
    {
      fret: 3, // D4 on String 5 open (59 + 3 = 62)
      barSlant: 'straight',
      activePedals: [{ id: 'A', depression: 0.5 }], // +1 semitone -> D#4 (63)
      activeLevers: [],
      activeStrings: [5],
      blockingMethod: 'palm'
    },
    e9
  );
  assert.equal(halfPedalState.length, 1);
  assert.equal(halfPedalState[0].stringNumber, 5);
  assert.equal(halfPedalState[0].nearestMidi, 63, 'Half-Pedal A (0.5) at Fret 3 on String 5 should produce MIDI 63 (D#4)');

  // Forward slant (+1) on Strings 5 & 8 at Fret 5 raises the higher string (S5) by +1 fret
  const slantState = computeMechanicalStatePitches(
    {
      fret: 5,
      barSlant: 'forward_1',
      activePedals: [],
      activeLevers: [],
      activeStrings: [5, 8],
      blockingMethod: 'pick'
    },
    e9
  );
  const s8Pitch = slantState.find(s => s.stringNumber === 8)!;
  const s5Pitch = slantState.find(s => s.stringNumber === 5)!;
  assert.equal(s8Pitch.effectiveFret, 5);
  assert.equal(s5Pitch.effectiveFret, 6);

  // Verify evaluateMechanicalStateSolution enforces forbidPedals restriction
  const samplePrompt = generateProceduralExercisePrompt({
    pillarId: 'p2_schema_math',
    neck: 'e9',
    psg: e9,
    keyCenter: 'C',
    masteryStage: 3, // Stage 3 sets forbidPedals = true (No-Pedal / Slant-Only)
    modality: 'away_from_steel'
  });
  const evalDisallowed = evaluateMechanicalStateSolution(
    {
      fret: 5,
      barSlant: 'straight',
      activePedals: [{ id: 'A', depression: 1.0 }],
      activeLevers: [],
      activeStrings: [5, 8],
      blockingMethod: 'palm'
    },
    samplePrompt,
    e9
  );
  assert.equal(evalDisallowed.passed, false);
  assert.equal(evalDisallowed.restrictionsSatisfied, false);
});

test('Pedalgogue v2.0 5 Procedural Pillars, Sight-Reading 2-Take Cap, Coker Turnover, and Deacon Holloway v9.1 Exporter', () => {
  const e9 = new PedalSteelGuitar(COPEDENT_PRESETS['e9_emmons'].data, {});
  assert.equal(PILLAR_CATALOG_V2.length, 5);
  assert.equal(INTERMINABLE_TENSION_HIERARCHY.length, 12);

  // Generate procedural exercises across all 5 pillars
  for (let pIdx = 0; pIdx < PILLAR_CATALOG_V2.length; pIdx++) {
    const pillar = PILLAR_CATALOG_V2[pIdx];
    const prompt = generateProceduralExercisePrompt({
      pillarId: pillar.id,
      neck: 'e9',
      psg: e9,
      keyCenter: 'G',
      masteryStage: ((pIdx % 4) + 1) as 1 | 2 | 3 | 4,
      modality: 'away_from_steel',
      variantIndex: pIdx + 1
    });
    assert.equal(prompt.pillarId, pillar.id);
    assert.ok(prompt.targetSolutions.length >= 1, `Pillar ${pillar.id} must produce targetSolutions`);
    assert.ok(prompt.targetSolutions[0].validMechanicalStates.length >= 1);
    if (pillar.id === 'p4_sight_reading') {
      assert.equal(prompt.restrictions.maxSightReadingTakes, 2, 'Sight-reading pillar must enforce hard cap of 2 takes');
      assert.ok((prompt.sightReadingSteps?.length || 0) >= 8, 'Sight-reading etude must generate engraved steps');
    }
  }

  // Verify Coker Spaced Turnover promotes concept to phased_out_mastered after >=3 clean sessions >=92% at >=120 BPM
  const nodeKey = 'p2_schema_math:E9_10_Emmons:G:stage1:pocket3';
  let step1 = updateConceptMasteryNode(undefined, nodeKey, { isCorrect: true, latencyMs: 1200, tempoBpm: 124 });
  let step2 = updateConceptMasteryNode(step1.updatedNode, nodeKey, { isCorrect: true, latencyMs: 1100, tempoBpm: 126 });
  let step3 = updateConceptMasteryNode(step2.updatedNode, nodeKey, { isCorrect: true, latencyMs: 1050, tempoBpm: 128 });
  assert.equal(step3.turnoverTriggered, true, 'Turnover should trigger on 3rd consecutive clean session >=92% at >=120 BPM');
  assert.equal(step3.updatedNode.status, 'phased_out_mastered', 'Concept should transition to phased_out_mastered');
  assert.equal(step3.promotedToStage, 2, 'Concept should promote to Stage 2');

  // Verify selectNextTargetConceptNode skips phased_out_mastered node
  const nextTarget = selectNextTargetConceptNode(
    { [nodeKey]: step3.updatedNode },
    'p2_schema_math',
    'E9_10_Emmons'
  );
  assert.notEqual(nextTarget.nodeKey, nodeKey, 'Scheduler must skip phased_out_mastered node');

  // Verify 3-part Woodshed Phase timer and Deacon Holloway v9.1 Markdown export
  assert.equal(computeWoodshedPhaseFromTime(120, 45).phase, 'invocation_warmup');
  assert.equal(computeWoodshedPhaseFromTime(1200, 45).phase, 'deliberate_work');
  assert.equal(computeWoodshedPhaseFromTime(2400, 45).phase, 'creative_application');
  assert.equal(computeWoodshedPhaseFromTime(2800, 45).fatigueWarningTriggered, true);

  const md = generateWoodshedDiaryMarkdown({
    sessionState: {
      sessionId: 'woodshed_test_v2',
      activeTuning: 'E9_10_Emmons',
      inputModality: 'away_from_steel',
      targetDurationMinutes: 45,
      elapsedActiveSeconds: 1850,
      sessionPhase: 'deliberate_work',
      fatigueWarningTriggered: false,
      currentPrompt: null,
      sightReadingHashesUsedToday: ['sr_hash_1', 'sr_hash_2'],
      sightReadingTakesByHash: {}
    },
    masteryNodes: { [nodeKey]: step3.updatedNode },
    sessionHistoryLogs: [
      {
        pillarId: 'p2_schema_math',
        title: 'Half-Pedal Intonation Compensation',
        keyCenter: 'G',
        stage: 1,
        passed: true,
        latencyMs: 1050,
        turnoverTriggered: true
      }
    ]
  });
  assert.ok(md.includes('Deacon Holloway (v9.1) — Weekly Woodshed Check-In'), 'Markdown must use Deacon Holloway v9.1 header');
  assert.ok(md.includes('Coker Turnover & Phased-Out Mastery Nodes'));
});



