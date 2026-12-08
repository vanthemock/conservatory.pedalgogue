import test from 'node:test';
import assert from 'node:assert/strict';

import { getModulesForCourse } from '../tier0CourseContent';
import { GUIDED_READING_LIBRARY, getLibrarySource } from '../guidedReadingLibrary';
import { Tier1CourseId } from '../tier1CourseContent';
import {
  createDefaultMasteryState,
  recordCourseModuleCompleted
} from '../../classroom/masteryLedger';

const TIER_1_EXPECTED_COUNTS: Record<Tier1CourseId, number> = {
  THEO_201: 5,
  THEO_202: 4,
  THEO_203: 4,
  AURL_201: 2,
  AURL_202: 2
};

test('Tier 1 contains all 17 digested units across THEO 201-203 & AURL 201-202 with valid Drive links', () => {
  let totalUnits = 0;

  for (const [cid, expectedCount] of Object.entries(TIER_1_EXPECTED_COUNTS)) {
    const mods = getModulesForCourse(cid as Tier1CourseId);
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
      assert.ok(mod.guidedReadings.length >= 2, `${mod.id} needs >= 2 Drive reading pointers`);

      for (const ptr of mod.guidedReadings) {
        const src = getLibrarySource(ptr.sourceId);
        assert.ok(GUIDED_READING_LIBRARY[ptr.sourceId]);
        assert.ok(src.driveUrl.startsWith('https://'));
        assert.ok(ptr.sectionLabel.length > 0 && ptr.pageRange.length > 0);
      }
    }
  }

  assert.equal(totalUnits, 17);
});

test('THEO 203 Unit 4 embeds both pedal-steel primary treatises (6 Diminished 4 PSG & C6 Essay)', () => {
  const theo203Mods = getModulesForCourse('THEO_203');
  const unit4 = theo203Mods[3];
  assert.equal(unit4.id, 'theo203_u4_barry_harris_psg');
  assert.equal(unit4.sandboxKind, 'barry_harris_psg_c6');

  const sourceIds = unit4.guidedReadings.map(r => r.sourceId);
  assert.ok(sourceIds.includes('six_dim_4_psg'));
  assert.ok(sourceIds.includes('c6_essay'));
  assert.ok(sourceIds.includes('solo_jazz_piano_part1'));
});

test('Completing all 4 units in THEO_203 awards module XP once and earns THEO_203 course credit', () => {
  let state = createDefaultMasteryState();
  const mods = getModulesForCourse('THEO_203').map(m => m.id);
  assert.equal(mods.length, 4);

  for (let i = 0; i < 3; i++) {
    state = recordCourseModuleCompleted(state, mods[i], 'THEO_203', mods, 1_700_000_000_000);
  }
  assert.equal(state.totalXp, 360);
  assert.equal(state.completedCourseIds.includes('THEO_203'), false);

  state = recordCourseModuleCompleted(state, mods[3], 'THEO_203', mods, 1_700_000_000_000);
  assert.equal(state.totalXp, 780);
  assert.equal(state.completedCourseIds.includes('THEO_203'), true);
});
