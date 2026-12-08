// ============================================================================
// PEDALGOGUE CONSERVATORY — POLYPHONIC 4-PART (SATB) ENGRAVING LAYOUT & MIDI
// Pure layout geometry, voice-bound clefs, collision packing & Format 1 MIDI
// ============================================================================

import { analyzeVerticalHarmony } from './figuredBassEngine';
import {
  AnalyticalBeatAnnotation,
  CadenceType,
  FiguredBassRow,
  getMeasureTicks,
  getVerticalSlices,
  getVoiceClef,
  NonChordToneTag,
  SATB_VOICE_ORDER,
  SatbScore,
  SatbVoiceId,
  TICKS_PER_QUARTER,
  ticksToDurationSpec,
  VoiceEvent
} from './satbScoreModel';
import {
  Alter,
  KeySignature,
  LETTER_INDEX,
  PITCH_LETTERS,
  PitchLetter,
  SpelledPitch,
  spelledPitchToDiatonicStep,
  spelledPitchToMidi
} from './spelledPitch';

export type DisplayAccidental = '' | '#' | 'b' | 'n' | '##' | 'bb';

export interface SatbEngravedNote {
  eventId: string;
  voice: SatbVoiceId;
  startTick: number;
  durationTicks: number;
  duration: 'w' | 'h' | 'q' | '8' | '16';
  dotted: boolean;
  pitch: SpelledPitch | null;
  midi: number | null;
  clef: 'treble' | 'bass';
  staffLineOffset: number;
  ledgerLines: number[];
  displayAccidental: DisplayAccidental;
  stemDirection: 'up' | 'down';
  noteheadXOffset: number;
  accidentalXOffset: number;
  tieToNext: boolean;
  tieFromPrev: boolean;
  slurStart: boolean;
  slurEnd: boolean;
  x: number;
  y: number;
  measureIndex: number;
  locked: boolean;
  nctTag?: NonChordToneTag;
}

export interface SatbBeatColumn {
  tick: number;
  x: number;
  measureIndex: number;
  beatInMeasure: number;
  figuredBassRows: FiguredBassRow[];
  romanNumeral: string;
  modernSymbol: string;
  nnsSymbol: string;
  cadenceLabel?: CadenceType;
  structuralWeight?: 'structural' | 'prolongational' | 'embellishing';
  phraseLabel?: string;
}

export interface SatbEngravedBeamGroup {
  voice: SatbVoiceId;
  clef: 'treble' | 'bass';
  stemDirection: 'up' | 'down';
  beamCount: 1 | 2;
  noteIndices: number[];
}

export interface SatbVoiceThread {
  voice: SatbVoiceId;
  fromTick: number;
  toTick: number;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  kind: 'common_tone' | 'step_up' | 'step_down' | 'tendency_resolve' | 'leap';
}

export interface SatbEngravingLayout {
  totalWidth: number;
  totalHeight: number;
  trebleTopY: number;
  trebleBottomY: number;
  bassTopY: number;
  bassBottomY: number;
  staffHeight: number;
  stepSpacing: number;
  leftMarginX: number;
  measureBarXs: number[];
  columns: SatbBeatColumn[];
  notes: SatbEngravedNote[];
  beamGroups: SatbEngravedBeamGroup[];
  voiceThreads: SatbVoiceThread[];
  keySignatureGlyphs: Array<{
    clef: 'treble' | 'bass';
    alter: -1 | 1;
    staffLineOffset: number;
    x: number;
  }>;
}

const TREBLE_BOTTOM_STEP = 4 * 7 + LETTER_INDEX.E; // E4 = 30
const BASS_BOTTOM_STEP = 2 * 7 + LETTER_INDEX.G;   // G2 = 18

const TREBLE_SHARP_OFFSETS = [8, 5, 9, 6, 3, 7, 4]; // F5, C5, G5, D5, A4, E5, B4
const TREBLE_FLAT_OFFSETS = [4, 7, 3, 6, 2, 5, 1];  // B4, E5, A4, D5, G4, C5, F4
const BASS_SHARP_OFFSETS = [6, 3, 7, 4, 1, 5, 2];   // F3, C3, G3, D3, A2, E3, B2
const BASS_FLAT_OFFSETS = [2, 5, 1, 4, 0, 3, 6];    // B2, E3, A2, D3, G2, C3, F3

export function computeStaffLineOffsetForSpelledPitch(
  pitch: SpelledPitch,
  clef: 'treble' | 'bass'
): number {
  const step = spelledPitchToDiatonicStep(pitch);
  return step - (clef === 'treble' ? TREBLE_BOTTOM_STEP : BASS_BOTTOM_STEP);
}

export function computeLedgerLines(staffLineOffset: number): number[] {
  const lines: number[] = [];
  if (staffLineOffset <= -2) {
    for (let o = -2; o >= staffLineOffset; o -= 2) {
      lines.push(o);
    }
  } else if (staffLineOffset >= 10) {
    for (let o = 10; o <= staffLineOffset; o += 2) {
      lines.push(o);
    }
  }
  return lines;
}

/**
 * Converts a clicked/tapped staff line offset on Treble or Bass clef into an exact SpelledPitch
 * honoring the active KeySignature or an explicit accidental override (-2..+2).
 */
export function staffOffsetToSpelledPitch(
  clef: 'treble' | 'bass',
  staffLineOffset: number,
  ks: KeySignature,
  accidentalOverride: Alter | 'key' = 'key'
): SpelledPitch {
  const baseStep = clef === 'treble' ? TREBLE_BOTTOM_STEP : BASS_BOTTOM_STEP;
  const diatonicStep = baseStep + Math.round(staffLineOffset);
  const letterIdx = ((diatonicStep % 7) + 7) % 7;
  const octave = Math.floor(diatonicStep / 7);
  const letter: PitchLetter = PITCH_LETTERS[letterIdx];
  const alter: Alter =
    accidentalOverride === 'key' ? ks.accidentals[letter] : accidentalOverride;
  return { letter, alter, octave };
}

function alterToDisplayAccidental(alter: Alter): DisplayAccidental {
  if (alter === 2) return '##';
  if (alter === 1) return '#';
  if (alter === -1) return 'b';
  if (alter === -2) return 'bb';
  return 'n';
}

export function computeSatbEngravingLayout(
  score: SatbScore,
  opts: {
    beatSpacing?: number;
    leftMarginX?: number;
    stepSpacing?: number;
    useModelSolution?: boolean;
    gridTicks?: number;
  } = {}
): SatbEngravingLayout {
  const stepSpacing = opts.stepSpacing ?? 4.6;
  const staffHeight = 8 * stepSpacing;
  const trebleTopY = 42;
  const trebleBottomY = trebleTopY + staffHeight;
  const grandStaffGap = 56;
  const bassTopY = trebleBottomY + grandStaffGap;
  const bassBottomY = bassTopY + staffHeight;

  const ksCount = Math.abs(score.keySignature.fifths);
  const keySigWidth = ksCount * 9.5;
  const leftMarginX = opts.leftMarginX ?? 94 + keySigWidth;
  const beatSpacing = opts.beatSpacing ?? 54;

  // Build key signature glyphs for Treble and Bass staves
  const keySignatureGlyphs: SatbEngravingLayout['keySignatureGlyphs'] = [];
  if (score.keySignature.fifths !== 0) {
    const isSharp = score.keySignature.fifths > 0;
    const alter: -1 | 1 = isSharp ? 1 : -1;
    const tOffsets = isSharp ? TREBLE_SHARP_OFFSETS : TREBLE_FLAT_OFFSETS;
    const bOffsets = isSharp ? BASS_SHARP_OFFSETS : BASS_FLAT_OFFSETS;
    for (let i = 0; i < ksCount; i++) {
      const gx = 54 + i * 9.5;
      keySignatureGlyphs.push({
        clef: 'treble',
        alter,
        staffLineOffset: tOffsets[i],
        x: gx
      });
      keySignatureGlyphs.push({
        clef: 'bass',
        alter,
        staffLineOffset: bOffsets[i],
        x: gx
      });
    }
  }

  const effectiveScore: SatbScore =
    opts.useModelSolution && score.modelSolution
      ? { ...score, voices: score.modelSolution }
      : score;

  const slices = getVerticalSlices(effectiveScore);
  const measureTicks = getMeasureTicks(effectiveScore.timeSignature);
  const annByTick = new Map<number, AnalyticalBeatAnnotation>();
  for (const ann of effectiveScore.annotations || []) {
    annByTick.set(ann.tick, ann);
  }

  const totalEventCount = SATB_VOICE_ORDER.reduce(
    (sum, v) => sum + (effectiveScore.voices[v] || []).length,
    0
  );

  // Ensure at least 2 measures on blank scores, or explicit measureCount / maxEventTick
  const maxEventTick = Math.max(
    measureTicks * (totalEventCount === 0 ? 2 : 1),
    (effectiveScore.measureCount ?? 1) * measureTicks,
    ...SATB_VOICE_ORDER.flatMap(v =>
      (effectiveScore.voices[v] || []).map(ev => ev.startTick + ev.durationTicks)
    )
  );
  const numMeasures = Math.max(1, Math.ceil(maxEventTick / measureTicks));

  // Collect ticks including measure boundaries and rhythmic grid subdivisions
  const tickSet = new Set<number>(slices.map(s => s.tick));
  for (let m = 0; m < numMeasures; m++) {
    const mStart = m * measureTicks;
    if (!tickSet.has(mStart)) tickSet.add(mStart);
  }
  const autoGridStep =
    opts.gridTicks ??
    (effectiveScore.ruleProfile === 'species_2' || effectiveScore.ruleProfile === 'species_4'
      ? Math.max(120, Math.round(measureTicks / 2))
      : totalEventCount === 0 ||
        effectiveScore.ruleProfile === 'species_3' ||
        effectiveScore.ruleProfile === 'species_free'
      ? TICKS_PER_QUARTER
      : 0);
  if (autoGridStep > 0) {
    const totalScoreTicks = numMeasures * measureTicks;
    for (let t = 0; t < totalScoreTicks; t += autoGridStep) {
      tickSet.add(t);
    }
  }
  const allTicks = Array.from(tickSet).sort((a, b) => a - b);

  const sliceByTick = new Map(slices.map(s => [s.tick, s]));

  // Precompute column analytical metadata so X spacing adapts cleanly to prevent label collisions
  const preCols = allTicks.map(tick => {
    const measureIndex = Math.floor(tick / measureTicks);
    const beatTicks = (TICKS_PER_QUARTER * 4) / Math.max(1, effectiveScore.timeSignature.denominator);
    const beatInMeasure = (tick - measureIndex * measureTicks) / beatTicks + 1;
    const editorial = annByTick.get(tick);
    const sl = sliceByTick.get(tick);

    const liveAnalysis = sl
      ? analyzeVerticalHarmony(
          {
            S: sl.voices.S.pitch,
            A: sl.voices.A.pitch,
            T: sl.voices.T.pitch,
            B: sl.voices.B.pitch
          },
          effectiveScore.keySignature
        )
      : null;

    const figuredBassRows: FiguredBassRow[] =
      editorial?.figuredBass ||
      (liveAnalysis?.figuredBass
        ? liveAnalysis.figuredBass
            .split('/')
            .filter(Boolean)
            .map(n => ({ number: parseInt(n, 10) }))
        : []);

    const romanNumeral =
      editorial?.romanNumeral ||
      (liveAnalysis && liveAnalysis.romanNumeral !== '—' ? liveAnalysis.romanNumeral : '');
    const modernSymbol =
      editorial?.modernSymbol ||
      (liveAnalysis && liveAnalysis.modernSymbol !== '?' ? liveAnalysis.modernSymbol : '');
    const nnsSymbol =
      editorial?.nnsSymbol ||
      (liveAnalysis && liveAnalysis.nnsSymbol !== '—' ? liveAnalysis.nnsSymbol : '');

    const chordCombo = [modernSymbol, nnsSymbol].filter(Boolean).join(' · ');
    const maxChars = Math.max(romanNumeral.length, chordCombo.length);
    const neededWidth = Math.max(40, maxChars * 6.8 + 18);

    return {
      tick,
      measureIndex,
      beatInMeasure,
      figuredBassRows,
      romanNumeral,
      modernSymbol,
      nnsSymbol,
      cadenceLabel: editorial?.cadenceLabel,
      structuralWeight: editorial?.structuralWeight,
      phraseLabel: editorial?.phraseLabel,
      neededWidth
    };
  });

  // Assign X coordinates respecting both rhythmic proportion and analytical label widths
  const tickToX = new Map<number, number>();
  let curX = leftMarginX;
  for (let i = 0; i < preCols.length; i++) {
    const col = preCols[i];
    if (i > 0) {
      const prev = preCols[i - 1];
      const dtQuarters = (col.tick - prev.tick) / TICKS_PER_QUARTER;
      const isNewMeasure = col.measureIndex > prev.measureIndex;
      const labelMinDx = (prev.neededWidth + col.neededWidth) / 2;
      const dx =
        Math.max(38, dtQuarters * beatSpacing, labelMinDx) + (isNewMeasure ? 16 : 0);
      curX += dx;
    }
    tickToX.set(col.tick, curX);
  }

  const columns: SatbBeatColumn[] = preCols.map(c => ({
    tick: c.tick,
    x: tickToX.get(c.tick) ?? leftMarginX,
    measureIndex: c.measureIndex,
    beatInMeasure: c.beatInMeasure,
    figuredBassRows: c.figuredBassRows,
    romanNumeral: c.romanNumeral,
    modernSymbol: c.modernSymbol,
    nnsSymbol: c.nnsSymbol,
    cadenceLabel: c.cadenceLabel,
    structuralWeight: c.structuralWeight,
    phraseLabel: c.phraseLabel
  }));

  // Measure barlines placed just before each measure > 0 and at end of score
  const measureBarXs: number[] = [];
  for (let m = 1; m < numMeasures; m++) {
    const mStartTick = m * measureTicks;
    const mx = tickToX.get(mStartTick);
    if (mx !== undefined) {
      measureBarXs.push(mx - 22);
    }
  }
  const endBarX = (allTicks.length > 0 ? curX : leftMarginX) + 46;
  measureBarXs.push(endBarX);

  // Measure-contextual accidental state per (measureIndex, clef, diatonicStep)
  const activeMeasureAlters = new Map<string, Alter>();
  const notes: SatbEngravedNote[] = [];

  // Flatten all events sorted chronologically then SATB order
  const allEvents: Array<{ voice: SatbVoiceId; ev: VoiceEvent }> = [];
  for (const voice of SATB_VOICE_ORDER) {
    for (const ev of effectiveScore.voices[voice] || []) {
      allEvents.push({ voice, ev });
    }
  }
  allEvents.sort(
    (a, b) =>
      a.ev.startTick - b.ev.startTick ||
      SATB_VOICE_ORDER.indexOf(a.voice) - SATB_VOICE_ORDER.indexOf(b.voice)
  );

  for (const { voice, ev } of allEvents) {
    const clef = getVoiceClef(voice);
    const stemDirection: 'up' | 'down' = voice === 'S' || voice === 'T' ? 'up' : 'down';
    const measureIndex = Math.floor(ev.startTick / measureTicks);
    const x = tickToX.get(ev.startTick) ?? leftMarginX;
    const durSpec = ticksToDurationSpec(ev.durationTicks);

    if (!ev.pitch) {
      // Rest event
      const defaultRestOffset = voice === 'S' ? 6 : voice === 'A' ? 2 : voice === 'T' ? 6 : 2;
      const bottomY = clef === 'treble' ? trebleBottomY : bassBottomY;
      notes.push({
        eventId: ev.id,
        voice,
        startTick: ev.startTick,
        durationTicks: ev.durationTicks,
        duration: durSpec.duration,
        dotted: durSpec.dotted,
        pitch: null,
        midi: null,
        clef,
        staffLineOffset: defaultRestOffset,
        ledgerLines: [],
        displayAccidental: '',
        stemDirection,
        noteheadXOffset: 0,
        accidentalXOffset: 0,
        tieToNext: false,
        tieFromPrev: false,
        slurStart: false,
        slurEnd: false,
        x,
        y: bottomY - defaultRestOffset * stepSpacing,
        measureIndex,
        locked: Boolean(ev.locked),
        nctTag: ev.nctTag
      });
      continue;
    }

    const staffLineOffset = computeStaffLineOffsetForSpelledPitch(ev.pitch, clef);
    const ledgerLines = computeLedgerLines(staffLineOffset);
    const diatonicStep = spelledPitchToDiatonicStep(ev.pitch);
    const stateKey = `${measureIndex}:${clef}:${diatonicStep}`;
    const keyAlter = effectiveScore.keySignature.accidentals[ev.pitch.letter];
    const currentAlter = activeMeasureAlters.has(stateKey)
      ? activeMeasureAlters.get(stateKey)!
      : keyAlter;

    let displayAccidental: DisplayAccidental = '';
    if (ev.pitch.alter !== currentAlter && !ev.tieFromPrev) {
      displayAccidental = alterToDisplayAccidental(ev.pitch.alter);
      activeMeasureAlters.set(stateKey, ev.pitch.alter);
    }

    const bottomY = clef === 'treble' ? trebleBottomY : bassBottomY;
    const y = bottomY - staffLineOffset * stepSpacing;

    notes.push({
      eventId: ev.id,
      voice,
      startTick: ev.startTick,
      durationTicks: ev.durationTicks,
      duration: durSpec.duration,
      dotted: durSpec.dotted,
      pitch: ev.pitch,
      midi: spelledPitchToMidi(ev.pitch),
      clef,
      staffLineOffset,
      ledgerLines,
      displayAccidental,
      stemDirection,
      noteheadXOffset: 0,
      accidentalXOffset: -14,
      tieToNext: Boolean(ev.tieToNext),
      tieFromPrev: Boolean(ev.tieFromPrev),
      slurStart: Boolean(ev.slurStart),
      slurEnd: Boolean(ev.slurEnd),
      x,
      y,
      measureIndex,
      locked: Boolean(ev.locked),
      nctTag: ev.nctTag
    });
  }

  // Horizontal collision resolution per (startTick, clef)
  const byTickClef = new Map<string, SatbEngravedNote[]>();
  for (const n of notes) {
    if (!n.pitch) continue;
    const key = `${n.startTick}:${n.clef}`;
    const arr = byTickClef.get(key) || [];
    arr.push(n);
    byTickClef.set(key, arr);
  }

  for (const group of byTickClef.values()) {
    group.sort((a, b) => a.staffLineOffset - b.staffLineOffset);
    for (let i = 1; i < group.length; i++) {
      const prev = group[i - 1];
      const curr = group[i];
      const stepDiff = Math.abs(curr.staffLineOffset - prev.staffLineOffset);
      if (stepDiff === 1 && prev.noteheadXOffset === 0) {
        curr.noteheadXOffset = 10.5;
      } else if (stepDiff === 0) {
        const prevHollow = prev.duration === 'w' || prev.duration === 'h';
        const currHollow = curr.duration === 'w' || curr.duration === 'h';
        if (prevHollow !== currHollow && prev.noteheadXOffset === 0) {
          curr.noteheadXOffset = 11;
        }
      }
    }

    // Pack accidentals so glyphs within 4 staff steps never overlap
    const withAcc = group
      .filter(n => n.displayAccidental !== '')
      .sort((a, b) => b.staffLineOffset - a.staffLineOffset);
    const placedAccs: Array<{ offset: number; col: number }> = [];
    for (const n of withAcc) {
      let col = 0;
      while (placedAccs.some(p => p.col === col && Math.abs(p.offset - n.staffLineOffset) <= 4)) {
        col += 1;
      }
      placedAccs.push({ offset: n.staffLineOffset, col });
      const accSpan = n.displayAccidental.length > 1 ? 15 : 11;
      n.accidentalXOffset = -14 - col * accSpan;
    }
  }

  // Per-voice beam groups for consecutive 8th/16th notes within the same beat
  const beamGroups: SatbEngravedBeamGroup[] = [];
  for (const voice of SATB_VOICE_ORDER) {
    const vIndices = notes
      .map((n, idx) => ({ n, idx }))
      .filter(item => item.n.voice === voice && item.n.pitch !== null)
      .sort((a, b) => a.n.startTick - b.n.startTick);

    let run: number[] = [];
    let currentBeatIdx = -1;
    let maxBeamCount: 1 | 2 = 1;

    const flushRun = () => {
      if (run.length >= 2) {
        const firstNote = notes[run[0]];
        beamGroups.push({
          voice,
          clef: firstNote.clef,
          stemDirection: firstNote.stemDirection,
          beamCount: maxBeamCount,
          noteIndices: [...run]
        });
      }
      run = [];
      maxBeamCount = 1;
    };

    for (const { n, idx } of vIndices) {
      const isBeamable = n.duration === '8' || n.duration === '16';
      const beatIdx = Math.floor(n.startTick / TICKS_PER_QUARTER);
      if (!isBeamable) {
        flushRun();
        continue;
      }
      if (run.length > 0 && beatIdx === currentBeatIdx) {
        run.push(idx);
        if (n.duration === '16') maxBeamCount = 2;
      } else {
        flushRun();
        run = [idx];
        currentBeatIdx = beatIdx;
        maxBeamCount = n.duration === '16' ? 2 : 1;
      }
    }
    flushRun();
  }

  // Linear voice-leading threads connecting consecutive notes in each voice
  const voiceThreads: SatbVoiceThread[] = [];
  for (const voice of SATB_VOICE_ORDER) {
    const vNotes = notes
      .filter(n => n.voice === voice && n.pitch !== null && n.midi !== null)
      .sort((a, b) => a.startTick - b.startTick);
    for (let i = 0; i < vNotes.length - 1; i++) {
      const a = vNotes[i];
      const b = vNotes[i + 1];
      const diff = (b.midi ?? 0) - (a.midi ?? 0);
      let kind: SatbVoiceThread['kind'] = 'leap';
      if (diff === 0) kind = 'common_tone';
      else if (diff === 1) kind = 'step_up';
      else if (diff === -1 || diff === -2) kind = 'step_down';
      else if (diff === 2) kind = 'step_up';

      voiceThreads.push({
        voice,
        fromTick: a.startTick,
        toTick: b.startTick,
        fromX: a.x + a.noteheadXOffset,
        fromY: a.y,
        toX: b.x + b.noteheadXOffset,
        toY: b.y,
        kind
      });
    }
  }

  const totalWidth = Math.max(460, endBarX + 24);
  const totalHeight = bassBottomY + 106;

  return {
    totalWidth,
    totalHeight,
    trebleTopY,
    trebleBottomY,
    bassTopY,
    bassBottomY,
    staffHeight,
    stepSpacing,
    leftMarginX,
    measureBarXs,
    columns,
    notes,
    beamGroups,
    voiceThreads,
    keySignatureGlyphs
  };
}

// ============================================================================
// STANDARD MIDI FORMAT 1 MULTI-TRACK SATB EXPORT
// ============================================================================

function writeVarLen(value: number): number[] {
  let v = Math.max(0, Math.round(value));
  const bytes = [v & 0x7f];
  v >>= 7;
  while (v > 0) {
    bytes.unshift((v & 0x7f) | 0x80);
    v >>= 7;
  }
  return bytes;
}

function writeU16BE(val: number): number[] {
  return [(val >> 8) & 0xff, val & 0xff];
}

function writeU32BE(val: number): number[] {
  return [(val >> 24) & 0xff, (val >> 16) & 0xff, (val >> 8) & 0xff, val & 0xff];
}

function encodeAscii(text: string): number[] {
  return Array.from(text).map(c => c.charCodeAt(0) & 0x7f);
}

function makeMTrkChunk(body: number[]): number[] {
  return [...encodeAscii('MTrk'), ...writeU32BE(body.length), ...body];
}

/**
 * Exports a SatbScore as a Standard MIDI Format 1 multi-track file:
 * Track 0: Tempo, Time Signature, Key Signature (including minor mode byte)
 * Tracks 1..4: Soprano (ch 0), Alto (ch 1), Tenor (ch 2), Bass (ch 3) with independent rhythms & merged ties
 */
export function exportSatbScoreToMidiBytes(score: SatbScore): Uint8Array {
  const division = TICKS_PER_QUARTER;

  // Track 0: Conductor / Meta track
  const tempoMicros = Math.round(60000000 / Math.max(30, Math.min(240, score.tempoBpm || 76)));
  const denomPow = Math.round(Math.log2(Math.max(1, score.timeSignature.denominator)));
  const sfByte = score.keySignature.fifths < 0
    ? (256 + score.keySignature.fifths) & 0xff
    : score.keySignature.fifths & 0xff;
  const miByte = score.keySignature.mode === 'minor' ? 1 : 0;

  const titleBytes = encodeAscii(score.title || 'Pedalgogue Conservatory SATB');
  const metaBody: number[] = [
    0x00, 0xff, 0x03, ...writeVarLen(titleBytes.length), ...titleBytes,
    0x00, 0xff, 0x51, 0x03,
      (tempoMicros >> 16) & 0xff,
      (tempoMicros >> 8) & 0xff,
      tempoMicros & 0xff,
    0x00, 0xff, 0x58, 0x04,
      score.timeSignature.numerator & 0xff,
      denomPow & 0xff,
      24,
      8,
    0x00, 0xff, 0x59, 0x02, sfByte, miByte,
    0x00, 0xff, 0x2f, 0x00
  ];

  const chunks: number[] = [
    ...encodeAscii('MThd'),
    ...writeU32BE(6),
    ...writeU16BE(1), // Format 1
    ...writeU16BE(1 + SATB_VOICE_ORDER.length), // 5 tracks
    ...writeU16BE(division),
    ...makeMTrkChunk(metaBody)
  ];

  const voiceNames: Record<SatbVoiceId, string> = {
    S: 'Soprano',
    A: 'Alto',
    T: 'Tenor',
    B: 'Bass'
  };

  SATB_VOICE_ORDER.forEach((voice, channel) => {
    const events = [...(score.voices[voice] || [])].sort((a, b) => a.startTick - b.startTick);
    const midiEvents: Array<{ tick: number; status: number; data1: number; data2?: number }> = [];

    // Merge tied notes into continuous MIDI spans
    let idx = 0;
    while (idx < events.length) {
      const ev = events[idx];
      if (!ev.pitch) {
        idx += 1;
        continue;
      }
      const midi = Math.max(0, Math.min(127, spelledPitchToMidi(ev.pitch)));
      let endTick = ev.startTick + ev.durationTicks;
      let look = idx;
      while (
        events[look]?.tieToNext &&
        look + 1 < events.length &&
        events[look + 1].pitch &&
        spelledPitchToMidi(events[look + 1].pitch!) === midi
      ) {
        look += 1;
        endTick = events[look].startTick + events[look].durationTicks;
      }

      midiEvents.push({ tick: ev.startTick, status: 0x90 | channel, data1: midi, data2: 88 });
      midiEvents.push({ tick: endTick, status: 0x80 | channel, data1: midi, data2: 0 });
      idx = look + 1;
    }

    midiEvents.sort((a, b) => a.tick - b.tick || a.status - b.status);

    const trackNameBytes = encodeAscii(voiceNames[voice]);
    const body: number[] = [
      0x00, 0xff, 0x03, ...writeVarLen(trackNameBytes.length), ...trackNameBytes,
      0x00, 0xc0 | channel, 0x00 // Acoustic Grand Piano
    ];

    let lastTick = 0;
    for (const me of midiEvents) {
      const delta = Math.max(0, me.tick - lastTick);
      lastTick = me.tick;
      body.push(...writeVarLen(delta), me.status, me.data1);
      if (me.data2 !== undefined) body.push(me.data2);
    }

    body.push(0x00, 0xff, 0x2f, 0x00);
    chunks.push(...makeMTrkChunk(body));
  });

  return new Uint8Array(chunks);
}
