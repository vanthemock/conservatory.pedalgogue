import test from 'node:test';
import assert from 'node:assert/strict';

import { getModulesForCourse } from '../tier0CourseContent';
import { GUIDED_READING_LIBRARY, getAllLibrarySources, getLibrarySource } from '../guidedReadingLibrary';
import { Tier2CourseId } from '../tier2CourseContent';
import {
  createDefaultMasteryState,
  recordCourseModuleCompleted
} from '../../classroom/masteryLedger';

const TIER_2_EXPECTED_COUNTS: Record<Tier2CourseId, number> = {
  THEO_301: 4,
  THEO_302: 5,
  THEO_303: 4,
  THEO_304: 3,
  AURL_301: 2,
  AURL_302: 2
};

test('Tier 2 contains all 20 digested units across THEO 301-304 & AURL 301-302 with valid Drive links', () => {
  let totalUnits = 0;

  for (const [cid, expectedCount] of Object.entries(TIER_2_EXPECTED_COUNTS)) {
    const mods = getModulesForCourse(cid as Tier2CourseId);
    assert.equal(mods.length, expectedCount, `${cid} should have ${expectedCount} units`);
    totalUnits += mods.length;

    for (const mod of mods) {
      assert.equal(mod.courseId, cid);
      assert.ok(mod.auralContrast.optionA.midis.length >= 2);
      assert.ok(mod.auralContrast.optionB.midis.length >= 2);
      assert.ok(mod.lessonSections.length >= 1);
      assert.ok(
        mod.lessonSections.map(s => s.paragraphs.join(' ')).join(' ').length > 220,
        `${mod.id} should contain rich multi-paragraph prose`
      );
      assert.ok(mod.workedExample.steps.length >= 3);
      assert.ok(mod.coachSteps.length >= 1);
      assert.ok(mod.guidedReadings.length >= 1, `${mod.id} needs Drive reading pointer(s)`);

      for (const ptr of mod.guidedReadings) {
        const src = getLibrarySource(ptr.sourceId);
        assert.ok(GUIDED_READING_LIBRARY[ptr.sourceId]);
        assert.ok(src.driveUrl.startsWith('https://'));
        assert.ok(ptr.sectionLabel.length > 0 && ptr.pageRange.length > 0);
      }
    }
  }

  assert.equal(totalUnits, 20);
});

test('v2 Canonical Expansion: 90+ offline-linked library texts & THEO_404 digested modules load cleanly', () => {
  const all = getAllLibrarySources();
  assert.ok(all.length >= 90, `Expected >= 90 library texts in v2, got ${all.length}`);
  assert.ok(all.some(s => Boolean(s.offlinePath) && Boolean(s.isV2Addition)));

  const theo404 = getModulesForCourse('THEO_404');
  assert.equal(theo404.length, 2);
  assert.ok(theo404[0].guidedReadings.some(r => r.sourceId === 'puckette_electronic_music'));
  assert.ok(theo404[1].guidedReadings.some(r => r.sourceId === 'marks_game_audio'));
});

test('THEO 301, 302, 303 bind Schoenberg Regions, Caplin/Belkin & Dobbins Horns cleanly', () => {
  const theo301 = getModulesForCourse('THEO_301');
  const theo302 = getModulesForCourse('THEO_302');
  const theo303 = getModulesForCourse('THEO_303');

  assert.equal(theo301[3].sandboxKind, 'chromatic_regions_pivot');
  assert.ok(theo301[3].guidedReadings.some(r => r.sourceId === 'schoenberg_structural_functions'));

  assert.equal(theo302[4].sandboxKind, 'caplin_belkin_form_studio');
  assert.ok(theo302[4].guidedReadings.some(r => r.sourceId === 'belkin_composition'));

  assert.equal(theo303[3].sandboxKind, 'dobbins_horn_arranger');
  assert.ok(theo303[3].guidedReadings.some(r => r.sourceId === 'dobbins_arranging'));
});

test('Completing all 4 units in THEO_301 awards module XP and unlocks THEO_301 credit', () => {
  let state = createDefaultMasteryState();
  const mods = getModulesForCourse('THEO_301').map(m => m.id);
  assert.equal(mods.length, 4);

  for (let i = 0; i < 4; i++) {
    state = recordCourseModuleCompleted(state, mods[i], 'THEO_301', mods, 1_700_000_000_000);
  }
  assert.equal(state.totalXp, 780);
  assert.equal(state.completedCourseIds.includes('THEO_301'), true);
});
