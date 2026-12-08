// ============================================================================
// PEDALGOGUE CONSERVATORY — M.M. DEGREE CONSTELLATION & TEST-OUT STUDIO
// Interactive 141-Credit 5-Tier Roadmap, Open Sandbox Switch, Coker Vault,
// Rank Progression & Competency Tier Test-Out Jury
// ============================================================================

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookMarked,
  CheckCircle2,
  Compass,
  Flame,
  GraduationCap,
  Lock,
  ShieldCheck,
  Sliders,
  Sparkles,
  Unlock,
  X
} from 'lucide-react';
import { NeckType } from '../../types/pedalSteel';
import {
  ConservatoryMasteryState,
  getConservatoryRankStatus,
  recordTierTestOutPass,
  toggleOpenSandboxMode
} from '../masteryLedger';
import {
  buildTierTestOutChallenge,
  computeDegreeProgress,
  getCourseAccessStatus,
  getCoursesForTier,
  gradeTierTestOutChallenge,
  MM_TIERS,
  MmCourseId,
  MmTierId,
  TierTestOutResult,
  TOTAL_MM_CREDITS
} from '../../theory/mmDegreeCurriculumGraph';
import { getModulesForCourse } from '../../theory/tier0CourseContent';

const MmCapstoneExamThesisPanel = React.lazy(() =>
  import('../components/MmCapstoneExamThesisPanel').then(m => ({
    default: m.MmCapstoneExamThesisPanel
  }))
);

interface DegreeConstellationViewProps {
  masteryState: ConservatoryMasteryState;
  onUpdateMastery: (updater: (prev: ConservatoryMasteryState) => ConservatoryMasteryState) => void;
  onOpenCourse: (courseId: MmCourseId) => void;
  onOpenCourseSandbox: (courseId: MmCourseId) => void;
  onOpenSteelForCourse: (courseId: MmCourseId) => void;
  focusCapstoneToken?: number;
  activeNeck: NeckType;
}

export const DegreeConstellationView: React.FC<DegreeConstellationViewProps> = ({
  masteryState,
  onUpdateMastery,
  onOpenCourse,
  onOpenCourseSandbox,
  onOpenSteelForCourse,
  focusCapstoneToken = 0,
  activeNeck
}) => {
  const [selectedTierId, setSelectedTierId] = useState<MmTierId>(0);
  const [activeTestOutTier, setActiveTestOutTier] = useState<MmTierId | null>(null);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [testOutResult, setTestOutResult] = useState<TierTestOutResult | null>(null);
  const capstoneRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (focusCapstoneToken > 0) {
      setSelectedTierId(4);
      window.setTimeout(() => {
        capstoneRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
  }, [focusCapstoneToken]);

  const openSandboxMode = masteryState.openSandboxMode ?? true;
  const completedCourseIds = masteryState.completedCourseIds || [];
  const completedModuleSet = useMemo(
    () => new Set(masteryState.completedModuleIds || []),
    [masteryState.completedModuleIds]
  );
  const testedOutTiers = masteryState.testedOutTiers || [];

  const degreeProgress = useMemo(
    () => computeDegreeProgress(completedCourseIds, testedOutTiers),
    [completedCourseIds, testedOutTiers]
  );

  const rankStatus = useMemo(
    () => getConservatoryRankStatus(masteryState.totalXp || 0),
    [masteryState.totalXp]
  );

  const activeTierSpec = useMemo(
    () => MM_TIERS.find(t => t.id === selectedTierId) || MM_TIERS[0],
    [selectedTierId]
  );

  const activeTierCourses = useMemo(
    () => getCoursesForTier(selectedTierId),
    [selectedTierId]
  );

  const testOutQuestions = useMemo(
    () => (activeTestOutTier !== null ? buildTierTestOutChallenge(activeTestOutTier) : []),
    [activeTestOutTier]
  );

  useEffect(() => {
    if (activeTestOutTier === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveTestOutTier(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTestOutTier]);

  const openTestOutModal = (tierId: MmTierId) => {
    setSelectedAnswers({});
    setTestOutResult(null);
    setActiveTestOutTier(tierId);
  };

  const handleSubmitTestOut = () => {
    if (activeTestOutTier === null) return;
    const result = gradeTierTestOutChallenge(activeTestOutTier, selectedAnswers);
    setTestOutResult(result);
    if (result.passed) {
      const courseIds = getCoursesForTier(activeTestOutTier).map(c => c.id);
      onUpdateMastery(prev => recordTierTestOutPass(prev, activeTestOutTier, courseIds));
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      {/* 1. Conservatory Degree HUD Banner */}
      <section className="luthier-surface rounded-2xl border border-[var(--pg-border)] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--pg-accent-amber)]">
              <GraduationCap className="w-4 h-4" />
              <span>Pedalgogue Conservatory · Master of Music Degree Path</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold">
              5-Tier Theory &amp; Aural Constellation ({TOTAL_MM_CREDITS} Credits)
            </h1>
            <p className="text-xs text-[var(--pg-text-muted)] max-w-2xl">
              Master acoustics, Barry Harris 6th-Diminished harmony, Galant partimento, fugue,
              Schenkerian graphing, Forte set theory, and Neo-Riemannian Tonnetz—projected live onto{' '}
              <span className="font-semibold text-[var(--pg-text-main)]">
                {activeNeck.toUpperCase()}
              </span>
              .
            </p>
          </div>

          {/* Open Sandbox Toggle */}
          <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3 flex items-center gap-3">
            <div className="space-y-0.5">
              <div className="text-xs font-bold flex items-center gap-1.5">
                {openSandboxMode ? (
                  <Unlock className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Lock className="w-3.5 h-3.5 text-amber-400" />
                )}
                <span>Open Sandbox Mode: {openSandboxMode ? 'ON' : 'OFF'}</span>
              </div>
              <div className="text-[11px] text-[var(--pg-text-muted)] max-w-[240px]">
                {openSandboxMode
                  ? 'All 5 Tiers explorable immediately · Credits & Ranks remain competency-gated'
                  : 'Guided prerequisite DAG enforced — pass courses or Test-Out Juries to unlock'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onUpdateMastery(prev => toggleOpenSandboxMode(prev))}
              aria-pressed={openSandboxMode}
              className={`min-h-[44px] px-3.5 py-2 rounded-lg text-xs font-bold border transition ${
                openSandboxMode
                  ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-200 hover:bg-emerald-500/30'
                  : 'bg-[var(--pg-bg-elevated)] border-[var(--pg-border)] text-[var(--pg-text-main)]'
              }`}
            >
              {openSandboxMode ? 'Sandbox ON' : 'Strict Gate'}
            </button>
          </div>
        </div>

        {/* Metrics Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--pg-text-muted)] font-semibold">Degree Credits</span>
              <span className="font-mono font-bold text-[var(--pg-accent-amber)]">
                {degreeProgress.earnedCredits} / {TOTAL_MM_CREDITS} cr
              </span>
            </div>
            <div className="h-2 rounded-full bg-[var(--pg-bg-elevated)] overflow-hidden">
              <div
                className="h-full bg-[var(--pg-accent-amber)] transition-all"
                style={{ width: `${degreeProgress.progressPct}%` }}
              />
            </div>
            <div className="text-[11px] text-[var(--pg-text-muted)]">
              {degreeProgress.completedCoursesCount} of {degreeProgress.totalCoursesCount} courses
              ({degreeProgress.progressPct}%)
            </div>
          </div>

          <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--pg-text-muted)] font-semibold flex items-center gap-1">
                <Award className="w-3.5 h-3.5 text-[var(--pg-accent-amber)]" />
                Rank {rankStatus.level}
              </span>
              <span className="font-mono font-bold">{(masteryState.totalXp || 0).toLocaleString()} XP</span>
            </div>
            <div className="text-xs font-bold text-[var(--pg-text-main)] truncate">
              {rankStatus.title}
            </div>
            <div className="h-1.5 rounded-full bg-[var(--pg-bg-elevated)] overflow-hidden">
              <div
                className="h-full bg-emerald-400 transition-all"
                style={{ width: `${rankStatus.progressPct}%` }}
              />
            </div>
          </div>

          <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3 space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--pg-text-muted)] font-semibold flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 text-amber-400" />
                Study Streak
              </span>
              <span className="font-mono font-bold">
                {masteryState.streakDays}d · {masteryState.streakFreezes ?? 1} freeze
              </span>
            </div>
            <div className="text-xs font-semibold">
              Daily XP: {(masteryState.dailyXpEarned || 0).toLocaleString()} XP
            </div>
            <div className="text-[11px] text-[var(--pg-text-muted)]">
              Goal: {masteryState.dailyDurationMinutes} min / session
            </div>
          </div>

          <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3 space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--pg-text-muted)] font-semibold flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                Coker Vault
              </span>
              <span className="font-mono font-bold text-emerald-300">
                {(masteryState.cokerVaultConceptIds || []).length} archived
              </span>
            </div>
            <div className="text-[11px] text-[var(--pg-text-muted)] leading-snug">
              Concepts reaching ≥92% across ≥4 clean sessions phase into 90-day maintenance.
            </div>
          </div>
        </div>
      </section>

      {/* 2. 5-Tier Constellation Grid */}
      <section aria-label="5-Tier Degree Constellation" className="grid grid-cols-1 md:grid-cols-5 gap-3">
        {MM_TIERS.map(tier => {
          const summary = degreeProgress.tierSummaries.find(s => s.tierId === tier.id);
          const isSelected = selectedTierId === tier.id;
          const isComplete = summary?.isComplete ?? false;
          const isTestedOut = summary?.isTestedOut ?? false;

          return (
            <div
              key={tier.id}
              className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 transition ${
                isSelected
                  ? 'border-[var(--pg-border-accent)] bg-[var(--pg-accent-wash)] shadow'
                  : 'border-[var(--pg-border)] bg-[var(--pg-bg-card)] hover:border-[var(--pg-border-accent)]'
              }`}
            >
              <button
                type="button"
                onClick={() => setSelectedTierId(tier.id)}
                className="text-left space-y-1.5 w-full"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-mono font-bold text-[var(--pg-accent-amber)]">
                    {tier.shortLabel}
                  </span>
                  {isTestedOut ? (
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                      Tested Out ✓
                    </span>
                  ) : isComplete ? (
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                      Complete ✓
                    </span>
                  ) : null}
                </div>
                <div className="text-xs font-bold text-[var(--pg-text-main)] leading-snug">
                  {tier.title}
                </div>
                <div className="text-[11px] font-mono text-[var(--pg-text-muted)]">
                  {summary?.earnedCredits ?? 0} / {tier.totalCredits} cr
                </div>
              </button>

              <button
                type="button"
                onClick={() => openTestOutModal(tier.id)}
                className="min-h-[40px] w-full px-2.5 py-1.5 rounded-lg text-[11px] font-bold border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] hover:border-[var(--pg-border-accent)] flex items-center justify-center gap-1"
              >
                <Compass className="w-3.5 h-3.5 text-[var(--pg-accent-amber)]" />
                <span>{isTestedOut ? 'Review Test-Out' : `Test Out of Tier ${tier.id}`}</span>
              </button>
            </div>
          );
        })}
      </section>

      {/* 3. Selected Tier Capstone Gate & Course Matrix */}
      <section className="luthier-surface rounded-2xl border border-[var(--pg-border)] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--pg-border)] pb-3">
          <div>
            <div className="text-xs font-mono font-bold text-[var(--pg-accent-amber)]">
              {activeTierSpec.shortLabel} · {activeTierSpec.totalCredits} Credits
            </div>
            <h2 className="text-lg font-bold">{activeTierSpec.title}</h2>
            <p className="text-xs text-[var(--pg-text-muted)]">{activeTierSpec.subtitle}</p>
          </div>
          <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3 max-w-md space-y-1">
            <div className="text-[11px] font-bold flex items-center gap-1.5 text-[var(--pg-accent-amber)]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Capstone Gate: {activeTierSpec.capstoneGateTitle}</span>
            </div>
            <ul className="text-[11px] text-[var(--pg-text-muted)] space-y-0.5 list-disc pl-4">
              {activeTierSpec.capstoneRequirements.map(req => (
                <li key={req}>{req}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {activeTierCourses.map(course => {
            const access = getCourseAccessStatus(
              course.id,
              completedCourseIds,
              openSandboxMode
            );
            const isLocked = !access.explorable;

            return (
              <article
                key={course.id}
                className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${
                  access.completed
                    ? 'border-emerald-500/40 bg-emerald-500/5'
                    : isLocked
                    ? 'border-rose-500/30 bg-[var(--pg-bg-recessed)] opacity-85'
                    : 'border-[var(--pg-border)] bg-[var(--pg-bg-recessed)]'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-[var(--pg-bg-elevated)] border border-[var(--pg-border)] font-mono text-xs font-bold text-[var(--pg-accent-amber)]">
                        {course.code}
                      </span>
                      <span className="text-[11px] font-mono text-[var(--pg-text-muted)]">
                        {course.credits} cr · {course.track.toUpperCase()} · Phase {course.implementationPhase}
                      </span>
                    </div>

                    {access.completed ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-300">
                        <CheckCircle2 className="w-4 h-4" /> Completed
                      </span>
                    ) : !access.prerequisitesMet ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300">
                        {openSandboxMode ? (
                          <>
                            <Unlock className="w-3.5 h-3.5" /> Sandbox Preview
                          </>
                        ) : (
                          <>
                            <Lock className="w-3.5 h-3.5" /> Needs {access.missingPrerequisites.join(', ')}
                          </>
                        )}
                      </span>
                    ) : (
                      <span className="text-[11px] font-semibold text-emerald-300">Ready</span>
                    )}
                  </div>

                  <h3 className="text-sm font-bold text-[var(--pg-text-main)]">{course.title}</h3>

                  <ul className="text-xs text-[var(--pg-text-muted)] space-y-1 list-disc pl-4">
                    {course.keyConcepts.map(kc => (
                      <li key={kc}>{kc}</li>
                    ))}
                  </ul>

                  <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-[11px]">
                    <span className="font-bold text-amber-300">
                      {activeNeck.toUpperCase()} Bridge:{' '}
                    </span>
                    <span className="text-[var(--pg-text-main)]">{course.pedalSteelBridge}</span>
                  </div>

                  <div className="text-[11px] text-[var(--pg-text-muted)] flex items-start gap-1.5">
                    <BookMarked className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{course.primaryTexts.join(' · ')}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--pg-border)]">
                  <button
                    type="button"
                    disabled={isLocked}
                    onClick={() => onOpenCourse(course.id)}
                    className="luthier-btn-primary min-h-[44px] px-3 py-2 rounded-lg text-xs font-bold disabled:opacity-40"
                  >
                    {isLocked ? 'Locked (Strict Gate)' : 'Enter Course Classroom →'}
                  </button>

                  <button
                    type="button"
                    disabled={isLocked}
                    onClick={() => onOpenCourseSandbox(course.id)}
                    className="min-h-[44px] px-3 py-2 rounded-lg text-xs font-semibold border border-[var(--pg-border)] bg-[var(--pg-bg-card)] hover:border-[var(--pg-border-accent)] disabled:opacity-40"
                  >
                    Sandbox →
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenSteelForCourse(course.id)}
                    className="min-h-[44px] px-3 py-2 rounded-lg text-xs font-semibold border border-amber-400/40 bg-amber-500/10 text-amber-200 inline-flex items-center gap-1"
                  >
                    <Sliders className="w-3.5 h-3.5" />
                    <span>Steel</span>
                  </button>

                  <div className="ml-auto text-[11px] font-mono text-[var(--pg-text-muted)]">
                    {(() => {
                      const mods = getModulesForCourse(course.id);
                      if (access.completed) {
                        return <span className="text-emerald-300 font-bold">Credit Earned ✓</span>;
                      }
                      if (mods.length > 0) {
                        const verified = mods.filter(m => completedModuleSet.has(m.id)).length;
                        return `${verified}/${mods.length} Modules Verified`;
                      }
                      return 'Earn via Jury / Test-Out';
                    })()}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 3.5 M.M. Capstone Comprehensive Exam & Thesis Studio (THEO 690-699) */}
      {selectedTierId === 4 && (
        <div ref={capstoneRef}>
          <Suspense
            fallback={
              <div className="luthier-surface rounded-xl border border-[var(--pg-border)] p-4 text-xs text-[var(--pg-text-muted)]">
                Loading Graduate Comprehensive Exam &amp; Thesis Monograph studio…
              </div>
            }
          >
            <MmCapstoneExamThesisPanel
              masteryState={masteryState}
              earnedCredits={degreeProgress.earnedCredits}
              rankTitle={rankStatus.title}
              onUpdateMastery={onUpdateMastery}
            />
          </Suspense>
        </div>
      )}

      {/* 4. Interactive Tier Test-Out Jury Modal */}
      {activeTestOutTier !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Tier ${activeTestOutTier} Test-Out Placement Jury`}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
          onClick={() => setActiveTestOutTier(null)}
        >
          <div
            className="luthier-surface w-full max-w-3xl max-h-[90vh] overflow-y-auto conservatory-scroll rounded-2xl border border-[var(--pg-border)] p-4 sm:p-6 space-y-4 shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[var(--pg-border)] pb-3">
              <div>
                <div className="text-xs font-mono font-bold text-[var(--pg-accent-amber)]">
                  Competency Test-Out Jury · Pass Threshold ≥ 80% (4 / 5)
                </div>
                <h2 className="text-lg font-bold">
                  Tier {activeTestOutTier} Placement Exam —{' '}
                  {MM_TIERS.find(t => t.id === activeTestOutTier)?.title}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close Test-Out Jury"
                onClick={() => setActiveTestOutTier(null)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-[var(--pg-border)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              {testOutQuestions.map((q, idx) => {
                const chosen = selectedAnswers[q.id];
                const fb = testOutResult?.feedback.find(f => f.questionId === q.id);
                return (
                  <div
                    key={q.id}
                    className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3.5 space-y-2.5"
                  >
                    <div className="text-xs font-bold">
                      <span className="font-mono text-[var(--pg-accent-amber)] mr-1.5">
                        Q{idx + 1}.
                      </span>
                      {q.prompt}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {q.options.map((opt, optIdx) => {
                        const isPicked = chosen === optIdx;
                        const isRight = testOutResult && optIdx === q.correctIndex;
                        const isWrongPicked = testOutResult && isPicked && optIdx !== q.correctIndex;

                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => {
                              setSelectedAnswers(prev => ({ ...prev, [q.id]: optIdx }));
                            }}
                            className={`min-h-[44px] text-left px-3 py-2 rounded-lg text-xs border transition ${
                              isRight
                                ? 'border-emerald-500 bg-emerald-500/20 text-emerald-200 font-bold'
                                : isWrongPicked
                                ? 'border-rose-500 bg-rose-500/20 text-rose-200'
                                : isPicked
                                ? 'border-[var(--pg-border-accent)] bg-[var(--pg-accent-wash)] font-bold'
                                : 'border-[var(--pg-border)] bg-[var(--pg-bg-card)] hover:border-[var(--pg-border-accent)]'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>

                    {fb && (
                      <div
                        className={`rounded-lg border p-2.5 text-[11px] space-y-1 ${
                          fb.correct
                            ? 'border-emerald-500/40 bg-emerald-500/10'
                            : 'border-amber-500/40 bg-amber-500/10'
                        }`}
                      >
                        <div className="font-bold">
                          {fb.correct ? '✓ Verified:' : '• Diagnostic Note:'} {fb.explanation}
                        </div>
                        <div className="text-[var(--pg-text-muted)]">
                          <span className="font-semibold text-amber-300">Pedal Steel Link: </span>
                          {fb.pedalSteelNote}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {testOutResult && (
              <div
                className={`rounded-xl border p-4 text-xs space-y-1 ${
                  testOutResult.passed
                    ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-200'
                    : 'border-rose-500/50 bg-rose-500/15 text-rose-200'
                }`}
              >
                <div className="font-bold text-sm">
                  {testOutResult.passed
                    ? `Passed Tier ${testOutResult.tierId} Test-Out Jury (${testOutResult.score}/${testOutResult.total} · ${testOutResult.pct}%)!`
                    : `Score: ${testOutResult.score}/${testOutResult.total} (${testOutResult.pct}%) — 80% Required`}
                </div>
                <p>
                  {testOutResult.passed
                    ? 'All credits in this Tier and downstream course prerequisites have been unlocked, plus +1,200 XP awarded.'
                    : 'Review the diagnostic and pedal steel notes above and adjust your selections to re-submit.'}
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--pg-border)]">
              <div className="text-xs text-[var(--pg-text-muted)]">
                Answered {Object.keys(selectedAnswers).length} / {testOutQuestions.length}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTestOutTier(null)}
                  className="min-h-[44px] px-4 py-2 rounded-lg text-xs font-semibold border border-[var(--pg-border)]"
                >
                  Close
                </button>
                <button
                  type="button"
                  disabled={Object.keys(selectedAnswers).length < testOutQuestions.length}
                  onClick={handleSubmitTestOut}
                  className="luthier-btn-primary min-h-[44px] px-4 py-2 rounded-lg text-xs font-bold disabled:opacity-40"
                >
                  Submit Test-Out Jury
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
