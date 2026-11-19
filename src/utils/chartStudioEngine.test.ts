import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getChromaticDegreeMeta,
  getChordDegreeMetaInKey,
  getFunctionalChordSuggestions,
  formatConcertChordSlot,
  computeMeasureBeatLayout,
  parseMelodyDegreeTokens,
  resolveMeasureRhythmEvents,
  computeTabRhythmBeams,
  RHYTHM_FIGURE_STAMPS,
  computeVoiceLeadingRuler,
  resolveOpenTuningHomePitchClass,
  pushHistoryState,
  undoHistoryState,
  redoHistoryState
} from './chartStudioEngine.ts';
import {
  COPEDENT_PRESETS,
  DEFAULT_C6_COPEDENT,
  DEFAULT_LAP_COPEDENT,
  DEFAULT_U12_COPEDENT
} from '../constants/copedents.ts';
import { PedalSteelGuitar } from './musicTheory.ts';

test('getChromaticDegreeMeta assigns chromatic colors and functional roles accurately', () => {
  const tonic = getChromaticDegreeMeta('1', '');
  assert.equal(tonic.baseDegreeNum, 1);
  assert.equal(tonic.functionalRole, 'Tonic');
  assert.equal(tonic.romanLabel, 'I');
  assert.equal(tonic.colorHex, '#ef4444');

  const subdom = getChromaticDegreeMeta('4', '');
  assert.equal(subdom.functionalRole, 'Subdominant');
  assert.equal(subdom.colorHex, '#10b981');

  const secDom = getChromaticDegreeMeta('2', '7');
  assert.equal(secDom.functionalRole, 'Secondary Dom');
  assert.equal(secDom.romanLabel, 'II7');

  const borrowedMinor4 = getChromaticDegreeMeta('4', '-');
  assert.equal(borrowedMinor4.functionalRole, 'Borrowed');
  assert.equal(borrowedMinor4.romanLabel, 'iv');
});

test('getChordDegreeMetaInKey computes scale degree and role in any concert key', () => {
  const d7InG = getChordDegreeMetaInKey('D', 'dom7', 'G');
  assert.equal(d7InG.degree, '5');
  assert.equal(d7InG.functionalRole, 'Dominant');
  assert.equal(d7InG.romanLabel, 'V7');

  const cmInG = getChordDegreeMetaInKey('C', 'm', 'G');
  assert.equal(cmInG.degree, '4');
  assert.equal(cmInG.functionalRole, 'Borrowed');
  assert.equal(cmInG.romanLabel, 'iv');
});

test('formatConcertChordSlot formats internal chord slot qualities into authentic concert symbols', () => {
  assert.equal(formatConcertChordSlot({ root: 'D', type: 'dom7' }), 'D7');
  assert.equal(formatConcertChordSlot({ root: 'C', type: 'M7' }), 'Cmaj7');
  assert.equal(formatConcertChordSlot({ root: 'B', type: 'm7b5' }), 'Bm7b5');
  assert.equal(formatConcertChordSlot({ root: 'G', type: 'M', bass: 'note:B' }), 'G/B');
});

test('getFunctionalChordSuggestions returns primary, secondary dominant, and borrowed suggestions', () => {
  const sugs = getFunctionalChordSuggestions('1', '');
  const primary = sugs.filter(s => s.category === 'primary');
  const secondary = sugs.filter(s => s.category === 'secondary');
  const borrowed = sugs.filter(s => s.category === 'borrowed');

  assert.ok(primary.length >= 3);
  assert.ok(secondary.some(s => s.degree === '2' && s.quality === '7'));
  assert.ok(borrowed.some(s => s.degree === '4' && s.quality === '-'));
});

test('computeMeasureBeatLayout calculates proportional beat blocks for single and split measures', () => {
  const single = computeMeasureBeatLayout([{ id: 'c1', degree: '1', quality: '' }], '4/4');
  assert.equal(single.length, 1);
  assert.equal(single[0].beatCount, 4);
  assert.equal(single[0].widthPercent, 100);

  const split3 = computeMeasureBeatLayout(
    [
      { id: 'c1', degree: '1', quality: '', hashMarks: 2 },
      { id: 'c2', degree: '5', quality: '7', hashMarks: 1 },
      { id: 'c3', degree: '1', quality: '', hashMarks: 1 }
    ],
    '4/4'
  );
  assert.equal(split3.length, 3);
  assert.equal(split3[0].beatCount, 2);
  assert.equal(split3[0].widthPercent, 50);
  assert.equal(split3[1].startBeat, 3);
  assert.equal(split3[2].startBeat, 4);
});

test('resolveMeasureRhythmEvents, RHYTHM_FIGURE_STAMPS, and computeTabRhythmBeams include single/double flags and rests', () => {
  const events = resolveMeasureRhythmEvents('r_train_beat');
  assert.equal(events.length, 8);
  assert.equal(events[0].duration, '16');
  assert.equal(events[0].beamGroup, 1);

  const eighthFlag = RHYTHM_FIGURE_STAMPS.find(f => f.id === 'r_eighth_flag');
  assert.ok(eighthFlag);
  assert.equal(eighthFlag.events[0].duration, '8');

  const sixteenthFlag = RHYTHM_FIGURE_STAMPS.find(f => f.id === 'r_sixteenth_flag');
  assert.ok(sixteenthFlag);
  assert.equal(sixteenthFlag.events[0].duration, '16');

  const halfRest = RHYTHM_FIGURE_STAMPS.find(f => f.id === 'r_rest_half');
  assert.ok(halfRest);
  assert.equal(halfRest.events[0].kind, 'rest');
  assert.equal(halfRest.events[0].duration, 'h');

  const quarterRest = RHYTHM_FIGURE_STAMPS.find(f => f.id === 'r_rest_quarter');
  assert.ok(quarterRest);
  assert.equal(quarterRest.events[0].kind, 'rest');
  assert.equal(quarterRest.events[0].duration, 'q');

  const beams = computeTabRhythmBeams([
    { type: 'note', duration: '8' },
    { type: 'note', duration: '8' },
    { type: 'note', duration: '16' },
    { type: 'note', duration: '16' },
    { type: 'bar' }
  ]);
  assert.equal(beams[0].connectRight, 1);
  assert.equal(beams[1].connectLeft, 1);
  assert.equal(beams[2].connectRight, 2);
  assert.equal(beams[3].connectLeft, 2);
  assert.ok(RHYTHM_FIGURE_STAMPS.length >= 13);
});

test('COPEDENT_PRESETS restores artist names across E9th, C6th, and U12', () => {
  assert.ok(COPEDENT_PRESETS.e9_emmons.label.includes('Buddy Emmons'));
  assert.ok(COPEDENT_PRESETS.e9_day.label.includes('Jimmy Day'));
  assert.ok(COPEDENT_PRESETS.c6_hughey.label.includes('John Hughey'));
  assert.ok(COPEDENT_PRESETS.u12_newman_emmons.label.includes('Jeff Newman'));
});

test('computeVoiceLeadingRuler computes fret positions and 0-fret pedal pivots for both array and document inputs', () => {
  const steps = computeVoiceLeadingRuler(
    [
      { id: 'm1', chords: [{ id: 'c1', degree: '1', quality: '' }] },
      { id: 'm2', chords: [{ id: 'c2', degree: '4', quality: '' }] },
      { id: 'm3', chords: [{ id: 'c3', degree: '5', quality: '7' }] }
    ],
    'G'
  );
  assert.equal(steps.length, 3);
  assert.equal(steps[0].estimatedFret, 3);
  assert.equal(steps[0].suggestedFret, 3);
  assert.equal(steps[1].estimatedFret, 3);
  assert.equal(steps[1].fretDelta, 0);
  assert.equal(steps[1].mechSummary, 'A+B');
  assert.equal(steps[2].estimatedFret, 5);
  assert.equal(steps[2].fretDelta, 2);

  const docSteps = computeVoiceLeadingRuler({
    keyRoot: 'G',
    rows: [
      {
        measures: [
          { id: 'm1', chords: [{ id: 'c1', degree: '1', quality: '' }] },
          { id: 'm2', chords: [{ id: 'c2', degree: '4', quality: '' }] }
        ]
      }
    ]
  });
  assert.equal(docSteps.length, 2);
  assert.equal(docSteps[0].measureNumber, 1);
  assert.equal(docSteps[1].suggestedFret, 3);
  assert.equal(docSteps[1].fretDelta, 0);
});

test('computeVoiceLeadingRuler adapts home fret and mechanisms dynamically for C6, U12, and Lap Steel', () => {
  const c6Psg = new PedalSteelGuitar(DEFAULT_C6_COPEDENT);
  assert.equal(resolveOpenTuningHomePitchClass(c6Psg, 'c6'), 0); // Open C6 = C (0)

  const c6Steps = computeVoiceLeadingRuler(
    [
      { id: 'm1', chords: [{ id: 'c1', degree: '1', quality: '' }] },
      { id: 'm2', chords: [{ id: 'c2', degree: '4', quality: '' }] },
      { id: 'm3', chords: [{ id: 'c3', degree: '5', quality: '7' }] },
      { id: 'm4', chords: [{ id: 'c4', degree: '6', quality: '-' }] }
    ],
    'C',
    { neck: 'c6', psg: c6Psg }
  );
  assert.equal(c6Steps[0].suggestedFret, 0);
  assert.equal(c6Steps[0].mechSummary, 'Open');
  assert.equal(c6Steps[1].suggestedFret, 0);
  assert.equal(c6Steps[1].fretDelta, 0);
  assert.equal(c6Steps[1].mechSummary, 'P6');
  assert.equal(c6Steps[2].suggestedFret, 0);
  assert.equal(c6Steps[2].mechSummary, 'P7');
  assert.equal(c6Steps[3].suggestedFret, 0);
  assert.equal(c6Steps[3].mechSummary, 'Open');

  const u12Psg = new PedalSteelGuitar(DEFAULT_U12_COPEDENT);
  assert.equal(resolveOpenTuningHomePitchClass(u12Psg, 'u12'), 4); // Open U12 = E (4)
  const u12Steps = computeVoiceLeadingRuler(
    [
      { id: 'm1', chords: [{ id: 'c1', degree: '1', quality: '' }] },
      { id: 'm2', chords: [{ id: 'c2', degree: '4', quality: '' }] }
    ],
    'E',
    { neck: 'u12', psg: u12Psg }
  );
  assert.equal(u12Steps[0].suggestedFret, 0);
  assert.equal(u12Steps[1].mechSummary, 'A+B');

  const lapPsg = new PedalSteelGuitar(DEFAULT_LAP_COPEDENT);
  assert.equal(resolveOpenTuningHomePitchClass(lapPsg, 'lap'), 0); // Open C6 Lap = C (0)
  const lapSteps = computeVoiceLeadingRuler(
    [
      { id: 'm1', chords: [{ id: 'c1', degree: '1', quality: '' }] },
      { id: 'm2', chords: [{ id: 'c2', degree: '6', quality: '-' }] },
      { id: 'm3', chords: [{ id: 'c3', degree: '5', quality: '7' }] }
    ],
    'C',
    { neck: 'lap', psg: lapPsg }
  );
  assert.equal(lapSteps[0].suggestedFret, 0);
  assert.equal(lapSteps[0].mechSummary, 'Open');
  assert.equal(lapSteps[1].suggestedFret, 0);
  assert.match(lapSteps[1].mechSummary, /Straight Bar/);
  assert.equal(lapSteps.some(s => /\b(A|B|C|P\d|LKR)\b/.test(s.mechSummary)), false);
});

test('parseMelodyDegreeTokens and Undo/Redo stack work deterministically', () => {
  const parsed = parseMelodyDegreeTokens('3 1↓ 6↓ 5↓ 1↑');
  assert.equal(parsed.length, 5);
  assert.equal(parsed[1].octaveOffset, -1);

  let stack = { past: [] as number[], present: 1, future: [] as number[] };
  stack = pushHistoryState(stack, 2);
  stack = pushHistoryState(stack, 3);
  stack = undoHistoryState(stack);
  assert.equal(stack.present, 2);
  stack = redoHistoryState(stack);
  assert.equal(stack.present, 3);
});
