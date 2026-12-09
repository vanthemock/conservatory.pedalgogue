import test from 'node:test';
import assert from 'node:assert/strict';

import {
  getCourseDemoVoices,
  resolveCourseSandboxRoute
} from '../../classroom/classroomRouter';
import { MM_COURSES } from '../mmDegreeCurriculumGraph';
import { getModulesForCourse } from '../tier0CourseContent';
import {
  createDefaultMasteryState,
  recordCourseModuleCompleted
} from '../../classroom/masteryLedger';
import {
  getAllLibrarySources,
  getLibrarySource,
  getLibrarySourcesByDiscipline,
  GUIDED_READING_LIBRARY,
  searchLibrarySources
} from '../guidedReadingLibrary';
import { spelledPitchToMidi } from '../spelledPitch';

test('GUIDED_READING_LIBRARY indexes all v2 unique verified Google Drive, Archive & Notebook resources', () => {
  const all = getAllLibrarySources();
  assert.ok(all.length >= 90, `Expected >= 90 resources in v2 canon, got ${all.length}`);

  const uniqueUrls = new Set(all.map(s => s.driveUrl));
  assert.equal(uniqueUrls.size, all.length);

  for (const s of all) {
    assert.ok(
      s.driveUrl.startsWith('https://drive.google.com/') ||
        s.driveUrl.startsWith('https://notebook.google.com/'),
      `${s.id} must have valid Drive/Notebook URL`
    );
  }

  assert.ok(getLibrarySourcesByDiscipline('pedagogy_cognition').length >= 8);
  assert.ok(searchLibrarySources('Barry Harris').some(s => s.id === 'six_dim_4_psg'));
  assert.ok(searchLibrarySources('C6 Essay').some(s => s.id === 'c6_essay'));
});

test('resolveCourseSandboxRoute routes all 26 M.M. v2 courses accurately without dead or mismatched links', () => {
  assert.equal(MM_COURSES.length, 26);

  for (const c of MM_COURSES) {
    const r = resolveCourseSandboxRoute(c.id);
    assert.equal(r.courseId, c.id);
    assert.ok(r.launchLabel.length > 5);
  }

  // Verify previously broken deep-links now resolve cleanly:
  assert.equal(resolveCourseSandboxRoute('THEO_301').formSubMode, 'tier2_chromatic_jazz');
  assert.equal(resolveCourseSandboxRoute('THEO_303').sandboxView, 'form_lab');
  assert.equal(resolveCourseSandboxRoute('THEO_303').formSubMode, 'tier2_chromatic_jazz');
  assert.equal(resolveCourseSandboxRoute('THEO_401').formSubMode, 'tier3_post_tonal');
  assert.equal(resolveCourseSandboxRoute('THEO_402').formSubMode, 'tier3b_schenker_orch');
  assert.equal(resolveCourseSandboxRoute('THEO_403').sandboxView, 'form_lab');
  assert.equal(resolveCourseSandboxRoute('THEO_403').formSubMode, 'tier3b_schenker_orch');
  assert.equal(resolveCourseSandboxRoute('AURL_401').formSubMode, 'tier3b_schenker_orch');
  assert.equal(resolveCourseSandboxRoute('THEO_601').formSubMode, 'tier4_graduate');
  assert.equal(resolveCourseSandboxRoute('THEO_602').sandboxView, 'form_lab');
  assert.equal(resolveCourseSandboxRoute('THEO_602').formSubMode, 'tier4_graduate');
  assert.equal(resolveCourseSandboxRoute('THEO_603').sandboxView, 'form_lab');
  assert.equal(resolveCourseSandboxRoute('THEO_603').formSubMode, 'tier4_graduate');
  assert.equal(resolveCourseSandboxRoute('THEO_604').sandboxView, 'form_lab');
  assert.equal(resolveCourseSandboxRoute('THEO_604').formSubMode, 'tier4_graduate');
  assert.equal(resolveCourseSandboxRoute('THEO_610').formSubMode, 'tier4_graduate');
  assert.equal(resolveCourseSandboxRoute('THEO_690').scrollToCapstone, true);
  assert.equal(resolveCourseSandboxRoute('THEO_699').scrollToCapstone, true);
});

test('getCourseDemoVoices produces distinct course-authentic harmonies across active keys', () => {
  for (const c of MM_COURSES) {
    const voices = getCourseDemoVoices(c.id, 'Eb');
    assert.ok(voices.B && voices.T && voices.A && voices.S, `${c.id} should return 4 SATB voices`);
  }

  // THEO_101 (Major triad) vs THEO_301 (Ger+6) vs THEO_401 (4-19 AugMaj) must produce distinct chords
  const theo101S = spelledPitchToMidi(getCourseDemoVoices('THEO_101', 'C').S!);
  const theo301S = spelledPitchToMidi(getCourseDemoVoices('THEO_301', 'C').S!);
  const theo401S = spelledPitchToMidi(getCourseDemoVoices('THEO_401', 'C').S!);
  assert.notEqual(theo101S, theo301S);
  assert.notEqual(theo301S, theo401S);
});

test('Tier 0 THEO_101 (5 units) and AURL_101 (4 units) contain deep prose, hyperlinked readings, examples & new sandboxes', () => {
  const theo101Mods = getModulesForCourse('THEO_101');
  const aurl101Mods = getModulesForCourse('AURL_101');

  assert.equal(theo101Mods.length, 5);
  assert.equal(aurl101Mods.length, 4);

  assert.equal(theo101Mods[3].sandboxKind, 'coker_color_drone');
  assert.equal(theo101Mods[4].sandboxKind, 'triad_seventh_morphology');
  assert.equal(aurl101Mods[0].sandboxKind, 'mehegan_sixty_chords');
  assert.equal(aurl101Mods[2].sandboxKind, 'bergonzi_visualization');

  for (const mod of [...theo101Mods, ...aurl101Mods]) {
    assert.ok(mod.auralContrast.optionA.midis.length >= 1);
    assert.ok(mod.auralContrast.optionB.midis.length >= 1);
    assert.ok(mod.lessonSections.length >= 1);
    assert.ok(mod.lessonSections[0].paragraphs.join(' ').length > 150, `${mod.id} needs rich prose`);
    assert.ok(mod.workedExample.steps.length >= 3);
    assert.ok(mod.coachSteps.length >= 1);
    assert.ok(mod.guidedReadings.length >= 2, `${mod.id} needs hyperlinked Drive readings`);
    for (const ptr of mod.guidedReadings) {
      const rec = getLibrarySource(ptr.sourceId);
      assert.ok(GUIDED_READING_LIBRARY[ptr.sourceId]);
      assert.ok(rec.driveUrl.startsWith('https://'));
      assert.ok(ptr.sectionLabel.length > 0 && ptr.pageRange.length > 0);
    }
  }
});

test('recordCourseModuleCompleted grants +120 XP per module once and auto-unlocks Course Credit when complete', () => {
  let state = createDefaultMasteryState();
  const mods = getModulesForCourse('AURL_101').map(m => m.id);
  assert.equal(mods.length, 4);

  // Verify first 3 modules -> 360 XP, course credit not yet earned
  for (let i = 0; i < 3; i++) {
    state = recordCourseModuleCompleted(state, mods[i], 'AURL_101', mods, 1_700_000_000_000);
  }
  assert.equal(state.totalXp, 360);
  assert.equal(state.completedCourseIds.includes('AURL_101'), false);

  // Repeat module 0 -> idempotent, no extra XP
  state = recordCourseModuleCompleted(state, mods[0], 'AURL_101', mods, 1_700_000_000_000);
  assert.equal(state.totalXp, 360);

  // Complete 4th module -> +120 XP + +300 Course Credit Bonus = 780 XP & AURL_101 credit unlocked!
  state = recordCourseModuleCompleted(state, mods[3], 'AURL_101', mods, 1_700_000_000_000);
  assert.equal(state.totalXp, 780);
  assert.equal(state.completedCourseIds.includes('AURL_101'), true);
});
