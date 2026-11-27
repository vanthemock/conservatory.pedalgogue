import test from 'node:test';
import assert from 'node:assert/strict';
import { TabStep, ThemePalette, WorkstationMode } from '../../types/pedalSteel';
import {
  LUTHIER_FINISHES,
  NECK_CATALOG,
  STUDIO_AREAS,
  STUDIO_MODE_META,
  getStudioAreaForMode,
  getStudioModeMeta
} from '../../constants/studioNavigation';
import { PG_VERSION_MANIFEST } from '../../constants/versionManifest';
import { rebarTabStepsWithPickup } from '../midiFileParser';
import { parseMelodyNotationTokens } from '../../components/EngravedRhythmSvg';
import { DEFAULT_CHART, SWING_LOW_CHART } from '../../components/views/NnsChartWriterView';
import { PG_SYNTH_PATCHES } from '../../services/soundEngine';

const ALL_MODES: WorkstationMode[] = [
  'chord',
  'scale',
  'gripanalyzer',
  'progression',
  'nnschart',
  'tabwriter',
  'quiz',
  'righthand'
];

const HAS_EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u;

test('STUDIO_AREAS covers all 8 workstation modes uniquely across 4 studio areas with 2 modes each', () => {
  assert.deepEqual(
    STUDIO_AREAS.map(a => a.id),
    ['play', 'build', 'compose', 'practice']
  );
  assert.deepEqual(
    STUDIO_AREAS.map(a => a.label),
    ['Play', 'Build', 'Compose', 'Practice']
  );

  for (const area of STUDIO_AREAS) {
    assert.equal(area.modes.length, 2);
    assert.ok(area.summary.trim().length > 10);
    assert.equal(HAS_EMOJI_RE.test(area.label), false);
    assert.equal(HAS_EMOJI_RE.test(area.summary), false);
  }

  const covered = STUDIO_AREAS.flatMap(a => a.modes);
  assert.equal(covered.length, ALL_MODES.length);
  assert.equal(new Set(covered).size, ALL_MODES.length);
  for (const mode of ALL_MODES) {
    assert.ok(covered.includes(mode), `Missing mode ${mode} from STUDIO_AREAS`);
  }
});

test('STUDIO_MODE_META defines evocative emoji-free names, taglines, and whispers for all 8 modes', () => {
  assert.equal(STUDIO_MODE_META.chord.name, 'Chord Atlas');
  assert.equal(STUDIO_MODE_META.scale.name, 'Scale Maps');
  assert.equal(STUDIO_MODE_META.gripanalyzer.name, 'Chord Identifier');
  assert.equal(STUDIO_MODE_META.progression.name, 'Voice-Leading Studio');
  assert.equal(STUDIO_MODE_META.nnschart.name, 'Nashville Charts');
  assert.equal(STUDIO_MODE_META.tabwriter.name, 'Tab & Staff Studio');
  assert.equal(STUDIO_MODE_META.quiz.name, 'Ear & Neck Trainer');
  assert.equal(STUDIO_MODE_META.righthand.name, 'Picking Studio');

  for (const mode of ALL_MODES) {
    const meta = getStudioModeMeta(mode);
    assert.equal(meta.id, mode);
    assert.ok(meta.name.trim().length > 0);
    assert.ok(meta.tagline.trim().length > 15);
    assert.ok(meta.whisperDefault.trim().length > 15);
    assert.equal(HAS_EMOJI_RE.test(meta.name), false, `Emoji found in ${mode}.name`);
    assert.equal(HAS_EMOJI_RE.test(meta.tagline), false, `Emoji found in ${mode}.tagline`);
    assert.equal(
      HAS_EMOJI_RE.test(meta.whisperDefault),
      false,
      `Emoji found in ${mode}.whisperDefault`
    );

    const area = getStudioAreaForMode(mode);
    assert.equal(area.id, meta.areaId);
    assert.ok(area.modes.includes(mode));
  }
});

test('LUTHIER_FINISHES and NECK_CATALOG map all palettes and steel necks cleanly', () => {
  const expectedPalettes: ThemePalette[] = ['pool', 'vegas', 'speedway', 'tiki', 'studio'];
  assert.deepEqual(
    LUTHIER_FINISHES.map(f => f.id),
    expectedPalettes
  );
  for (const finish of LUTHIER_FINISHES) {
    assert.ok(finish.label.trim().length > 0);
    assert.match(finish.darkSwatch, /^#[0-9a-f]{6}$/i);
    assert.match(finish.lightSwatch, /^#[0-9a-f]{6}$/i);
    assert.equal(HAS_EMOJI_RE.test(finish.label), false);
  }

  assert.deepEqual(
    NECK_CATALOG.map(n => n.id),
    ['c6', 'e9', 'u12', 'lap']
  );
  for (const neck of NECK_CATALOG) {
    assert.ok(neck.name.trim().length > 0);
    assert.ok(neck.subtitle.trim().length > 5);
    assert.equal(HAS_EMOJI_RE.test(neck.name), false);
  }
});

test('PG_VERSION_MANIFEST 4.3.0 is current and free of colored UI emojis', () => {
  assert.equal(PG_VERSION_MANIFEST.version, '4.3.0');
  assert.equal(PG_VERSION_MANIFEST.releaseType, 'minor');
  const latest = PG_VERSION_MANIFEST.changelog[0];
  assert.equal(latest.version, '4.3.0');
  assert.equal(HAS_EMOJI_RE.test(latest.title), false);
  for (const item of latest.highlights) {
    assert.equal(HAS_EMOJI_RE.test(item), false);
  }
});

test('rebarTabStepsWithPickup honors defaultDuration on empty scores and pickup barlines on note steps', () => {
  const emptyEighth = rebarTabStepsWithPickup([], '4/4', 0, '8');
  assert.equal(emptyEighth.length, 1);
  assert.equal(emptyEighth[0]?.type, 'note');
  assert.equal(emptyEighth[0]?.duration, '8');

  const emptyQuarter = rebarTabStepsWithPickup([], '4/4', 0);
  assert.equal(emptyQuarter[0]?.duration, 'q');

  const fiveQuarterNotes: TabStep[] = Array.from({ length: 5 }, () => ({
    type: 'note',
    duration: 'q',
    notes: { 3: { fret: 3, mechs: [] } }
  }));
  const withOneBeatPickup = rebarTabStepsWithPickup(fiveQuarterNotes, '4/4', 1, 'q');
  const barIndices = withOneBeatPickup
    .map((s, idx) => (s.type === 'bar' ? idx : -1))
    .filter(idx => idx >= 0);
  // 1-beat pickup -> barline at index 1, then 4 beats -> barline at index 6
  assert.deepEqual(barIndices, [1, 6]);
});

test('SWING_LOW_CHART and DEFAULT_CHART intro melodies match 4/4 beat totals via parseMelodyNotationTokens', () => {
  const durToBeats = (dur: string, dotted: boolean, tuplet: boolean) => {
    const base = dur === 'w' ? 4 : dur === 'h' ? 2 : dur === 'q' ? 1 : dur === '8' ? 0.5 : dur === '16' ? 0.25 : 0.125;
    const withDot = dotted ? base * 1.5 : base;
    return tuplet ? withDot * (2 / 3) : withDot;
  };

  assert.equal(SWING_LOW_CHART.keyRoot, 'G');
  assert.equal(SWING_LOW_CHART.timeSig, '4/4');
  const swingMeasures = SWING_LOW_CHART.rows.flatMap(r => r.measures);
  assert.equal(swingMeasures.length, 8);
  for (const meas of swingMeasures) {
    assert.ok(meas.melodyNumbers, `Expected melodyNumbers in ${meas.id}`);
    const tokens = parseMelodyNotationTokens(meas.melodyNumbers!, 'G', 'treble');
    const sum = tokens.reduce((acc, t) => acc + durToBeats(t.duration, t.dotted, t.tuplet), 0);
    assert.equal(sum, 4, `Swing Low bar ${meas.id} expected 4.0 beats, got ${sum}`);
  }

  const defaultIntro = DEFAULT_CHART.rows[0]?.measures || [];
  for (const meas of defaultIntro) {
    if (!meas.melodyNumbers) continue;
    const tokens = parseMelodyNotationTokens(meas.melodyNumbers, DEFAULT_CHART.keyRoot, 'treble');
    const sum = tokens.reduce((acc, t) => acc + durToBeats(t.duration, t.dotted, t.tuplet), 0);
    assert.equal(sum, 4, `Default intro bar ${meas.id} expected 4.0 beats, got ${sum}`);
  }
});

test('PG_SYNTH_PATCHES preserves all 6 patch IDs with 24+ harmonic synthesis entries', () => {
  const expectedIds = [
    'pedal_steel',
    'grand_piano',
    'rhodes',
    'drawbar_organ',
    'acoustic_guitar',
    'warm_strings'
  ];
  assert.deepEqual(
    PG_SYNTH_PATCHES.map(p => p.id),
    expectedIds
  );
  for (const patch of PG_SYNTH_PATCHES) {
    assert.ok(
      patch.harmonics.length >= 25,
      `Expected >= 25 harmonic entries (DC + 24 harmonics) on ${patch.id}, got ${patch.harmonics.length}`
    );
  }
});
