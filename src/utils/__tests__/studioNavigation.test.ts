import test from 'node:test';
import assert from 'node:assert/strict';
import { ThemePalette, WorkstationMode } from '../../types/pedalSteel';
import {
  LUTHIER_FINISHES,
  NECK_CATALOG,
  STUDIO_AREAS,
  STUDIO_MODE_META,
  getStudioAreaForMode,
  getStudioModeMeta
} from '../../constants/studioNavigation';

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
