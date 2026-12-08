// ============================================================================
// PEDALGOGUE CONSERVATORY — UNIFIED COURSE CLASSROOM & SANDBOX WORKSPACE
// Deep multi-chapter lessons distilled from THEORY REFERENCE -> Guided Coach
// -> True Domain Sandbox -> Bi-Directional Live Pedal Steel Dock
// ============================================================================

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookMarked,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  HelpCircle,
  Play,
  Sliders,
  Sparkles,
  Volume2
} from 'lucide-react';
import { CopedentData, NeckType } from '../../types/pedalSteel';
import {
  ConservatoryMasteryState,
  CurriculumTierId,
  recordCourseModuleCompleted
} from '../masteryLedger';
import {
  MM_COURSES,
  MM_TIERS,
  MmCourseId,
  getCourseById
} from '../../theory/mmDegreeCurriculumGraph';
import {
  CourseSandboxRoute,
  getCourseDemoVoices,
  resolveCourseSandboxRoute,
  Tier0SandboxKind,
  Tier1SandboxKind,
  Tier2SandboxKind
} from '../classroomRouter';
import {
  CourseModuleSpec,
  getModulesForCourse
} from '../../theory/tier0CourseContent';
import { LivePedalSteelDock } from '../components/LivePedalSteelDock';
import { GuidedReadingShelf } from '../components/GuidedReadingShelf';
import { Tier0SandboxesPanel } from '../components/Tier0SandboxesPanel';
import { Tier1SandboxesPanel } from '../components/Tier1SandboxesPanel';
import { Tier2SandboxesPanel } from '../components/Tier2SandboxesPanel';
import { ConservatoryMusicalFigure } from '../components/ConservatoryMusicalFigure';
import { ConceptSendMenu } from '../components/ConceptSendMenu';
import { getExclusivityForNeck, midisToSatbVoices, useConservatoryStudioBus } from '../conservatoryConceptBus';
import type { ConservatoryConceptPayload } from '../../types/studioBridge';

const TIER_1_SANDBOX_KINDS = new Set<string>([
  'diatonic_phrase_cadence',
  'satb_suspension_partimento',
  'species_counterpoint_lab',
  'invertible_fugue_composer',
  'jazz_chord_scale_guide',
  'barry_harris_psg_c6',
  'coker_four_cycle_engine'
]);

const TIER_2_SANDBOX_KINDS = new Set<string>([
  'chromatic_regions_pivot',
  'caplin_belkin_form_studio',
  'modal_polychord_lab',
  'dobbins_horn_arranger',
  'symmetrical_ear_polymeter'
]);
import { soundEngine } from '../../services/soundEngine';
import { Note, PedalSteelGuitar } from '../../utils/musicTheory';
import { SatbScore, SatbVoiceId } from '../../theory/satbScoreModel';
import { NATURAL_PC, SpelledPitch, getKeySignature } from '../../theory/spelledPitch';

const Tier1PolyphonyAndHarrisLab = React.lazy(() =>
  import('../components/Tier1PolyphonyAndHarrisLab').then(m => ({
    default: m.Tier1PolyphonyAndHarrisLab
  }))
);

interface CourseClassroomViewProps {
  activeKey: string;
  activeCourseId: MmCourseId;
  onSelectCourse: (courseId: MmCourseId) => void;
  onLaunchCourseSandbox: (route: CourseSandboxRoute) => void;
  onOpenScoreInSatbStudio: (score: SatbScore) => void;
  onDemonstrateVoicesOnSteel: (voices: Partial<Record<SatbVoiceId, SpelledPitch | null>>) => void;
  masteryState: ConservatoryMasteryState;
  onUpdateMastery: (updater: (prev: ConservatoryMasteryState) => ConservatoryMasteryState) => void;
  onRecordAttempt: (params: {
    conceptId: string;
    tier: CurriculumTierId;
    keyCenter: string;
    isCorrect: boolean;
  }) => void;
  activeNeck: NeckType;
  onNeckChange: (neck: NeckType) => void;
  copedentMap: Record<NeckType, CopedentData>;
  activePresetKeys: Record<NeckType, string>;
  onSelectPresetKey: (neck: NeckType, key: string) => void;
  onOpenCopedentModal: () => void;
  onOpenSweetenedTuner: () => void;
  onOpenDriveLibrary?: () => void;
}

type ModuleStage = 'aural' | 'lesson' | 'coach' | 'sandbox';

export const CourseClassroomView: React.FC<CourseClassroomViewProps> = ({
  activeKey,
  activeCourseId,
  onSelectCourse,
  onLaunchCourseSandbox,
  onOpenScoreInSatbStudio,
  onDemonstrateVoicesOnSteel,
  masteryState,
  onUpdateMastery,
  onRecordAttempt,
  activeNeck,
  onNeckChange,
  copedentMap,
  activePresetKeys,
  onSelectPresetKey,
  onOpenCopedentModal,
  onOpenSweetenedTuner,
  onOpenDriveLibrary
}) => {
  const courseSpec = getCourseById(activeCourseId) || MM_COURSES[0];
  const bus = useConservatoryStudioBus();
  const tierSpec = MM_TIERS.find(t => t.id === courseSpec.tier) || MM_TIERS[0];
  const route = useMemo(() => resolveCourseSandboxRoute(courseSpec.id), [courseSpec.id]);
  const modules = useMemo(() => getModulesForCourse(courseSpec.id), [courseSpec.id]);
  const courseDemoVoices = useMemo(
    () => getCourseDemoVoices(courseSpec.id, activeKey),
    [courseSpec.id, activeKey]
  );

  const activePsg = useMemo(
    () => new PedalSteelGuitar(copedentMap[activeNeck], getExclusivityForNeck(activeNeck)),
    [copedentMap, activeNeck]
  );

  const ks = useMemo(() => getKeySignature(activeKey || 'C', 'major'), [activeKey]);
  const tonicPc = useMemo(
    () => ((NATURAL_PC[ks.tonic.letter] + ks.tonic.alter) % 12 + 12) % 12,
    [ks]
  );

  const [selectedModuleId, setSelectedModuleId] = useState<string>(modules[0]?.id || '');
  const [stage, setStage] = useState<ModuleStage>('aural');
  const [showLiveSteelDock, setShowLiveSteelDock] = useState<boolean>(true);
  const [sandboxProjectedVoices, setSandboxProjectedVoices] = useState<
    Partial<Record<SatbVoiceId, SpelledPitch | null>> | null
  >(null);

  // Sync selected module whenever activeCourseId switches
  useEffect(() => {
    setSelectedModuleId(modules[0]?.id || '');
    setStage('aural');
    setSandboxProjectedVoices(null);
  }, [courseSpec.id, modules]);

  const activeModule: CourseModuleSpec | undefined =
    modules.find(m => m.id === selectedModuleId) || modules[0];

  // Coach state per module
  const [coachChoices, setCoachChoices] = useState<Record<string, number>>({});
  const [shownHints, setShownHints] = useState<Record<string, boolean>>({});
  const [moduleVerifiedNotice, setModuleVerifiedNotice] = useState<string | null>(null);

  useEffect(() => {
    setModuleVerifiedNotice(null);
    setSandboxProjectedVoices(null);
  }, [activeModule?.id]);

  const playMidis = (midis: number[], centsOffsets?: number[], arpeggiate = false) => {
    soundEngine.init();
    const start = soundEngine.getCurrentAudioTime() + 0.03;
    midis.forEach((m, idx) => {
      soundEngine.playNote(new Note(m), {
        audioTime: arpeggiate ? start + idx * 0.28 : start + idx * 0.015,
        duration: arpeggiate ? 0.45 : 1.7,
        centsOffset: centsOffsets?.[idx] ?? 0,
        timbreOverride: 'pedal_steel',
        ignoreSatbMixer: true
      });
    });
  };

  const handleSelectCoachAnswer = (stepId: string, optIdx: number, correctIdx: number) => {
    const nextChoices = { ...coachChoices, [stepId]: optIdx };
    setCoachChoices(nextChoices);

    onRecordAttempt({
      conceptId: `${activeModule?.id || courseSpec.id}_${stepId}`,
      tier: 1,
      keyCenter: activeKey,
      isCorrect: optIdx === correctIdx
    });

    if (activeModule) {
      const allCorrect = activeModule.coachSteps.every(
        st => (st.id === stepId ? optIdx : nextChoices[st.id]) === st.correctIndex
      );
      if (allCorrect) {
        const courseModIds = modules.map(m => m.id);
        onUpdateMastery(prev =>
          recordCourseModuleCompleted(prev, activeModule.id, courseSpec.id, courseModIds)
        );
        setModuleVerifiedNotice(
          `Verified "${activeModule.title}" (+120 XP)! Complete all ${modules.length} modules to earn full ${courseSpec.code} credit.`
        );
      }
    }
  };

  const completedModuleSet = useMemo(
    () => new Set(masteryState.completedModuleIds || []),
    [masteryState.completedModuleIds]
  );
  const verifiedInCourse = modules.filter(m => completedModuleSet.has(m.id)).length;
  const courseCompleted = (masteryState.completedCourseIds || []).includes(courseSpec.id);

  return (
    <div className="max-w-7xl mx-auto space-y-4">
      {/* 1. Unified Course Header & Switcher */}
      <header className="luthier-surface rounded-2xl border border-[var(--pg-border)] p-4 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono font-bold text-[var(--pg-accent-amber)]">
              <GraduationCap className="w-4 h-4" />
              <span>{tierSpec.shortLabel}</span>
              <span>·</span>
              <span>{courseSpec.code} ({courseSpec.credits} Credits)</span>
              {courseCompleted && (
                <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                  Credit Earned ✓
                </span>
              )}
            </div>
            <h1 className="text-lg sm:text-xl font-bold">{courseSpec.title}</h1>
            <div className="text-[11px] text-[var(--pg-text-muted)] flex items-center gap-1.5">
              <BookMarked className="w-3.5 h-3.5 shrink-0" />
              <span>Sources: {courseSpec.primaryTexts.join(' · ')}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Switch Active Conservatory Course"
              value={courseSpec.id}
              onChange={e => onSelectCourse(e.target.value as MmCourseId)}
              className="text-xs px-3 py-2 rounded-lg bg-[var(--pg-bg-recessed)] border border-[var(--pg-border)] font-semibold max-w-xs"
            >
              {MM_TIERS.map(t => (
                <optgroup key={t.id} label={`${t.shortLabel} — ${t.title}`}>
                  {MM_COURSES.filter(c => c.tier === t.id).map(c => (
                    <option key={c.id} value={c.id}>
                      {c.code}: {c.title}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setShowLiveSteelDock(s => !s)}
              className={`px-3 py-2 rounded-lg text-xs font-bold border inline-flex items-center gap-1.5 ${
                showLiveSteelDock
                  ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
                  : 'border-[var(--pg-border)] bg-[var(--pg-bg-recessed)]'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>{showLiveSteelDock ? 'Hide Steel Dock' : 'Show Steel Dock'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* 2. Deep Multi-Chapter Classroom (When Course Has Full Modules — e.g., THEO 101 & AURL 101) */}
      {modules.length > 0 && activeModule ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Module Sidebar Rail */}
          <aside className="lg:col-span-3 luthier-surface rounded-2xl border border-[var(--pg-border)] p-3 space-y-2 h-fit">
            <div className="flex items-center justify-between text-xs px-1 pb-1 border-b border-[var(--pg-border)]">
              <span className="font-bold uppercase tracking-wider text-[var(--pg-text-muted)]">
                Course Modules
              </span>
              <span className="font-mono font-bold text-[var(--pg-accent-amber)]">
                {verifiedInCourse}/{modules.length}
              </span>
            </div>

            {modules.map(mod => {
              const isSelected = mod.id === activeModule.id;
              const isDone = completedModuleSet.has(mod.id);
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => setSelectedModuleId(mod.id)}
                  className={`w-full text-left rounded-xl border p-3 transition space-y-1 ${
                    isSelected
                      ? 'border-[var(--pg-border-accent)] bg-[var(--pg-accent-wash)]'
                      : 'border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] hover:bg-[var(--pg-bg-elevated)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 text-[11px] font-mono">
                    <span className="font-bold text-[var(--pg-accent-amber)]">
                      Module {mod.number} · {mod.estimatedMinutes}m
                    </span>
                    {isDone && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                  </div>
                  <div className="text-xs font-bold leading-snug">{mod.title}</div>
                </button>
              );
            })}
          </aside>

          {/* Main 4-Stage Learning Stage */}
          <div className="lg:col-span-9 space-y-4">
            <div className="luthier-surface rounded-2xl border border-[var(--pg-border)] p-4 sm:p-5 space-y-4">
              {/* Stage Stepper */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--pg-border)] pb-3">
                <div>
                  <h2 className="text-base sm:text-lg font-bold">
                    Module {activeModule.number}: {activeModule.title}
                  </h2>
                  <p className="text-xs text-[var(--pg-text-muted)]">{activeModule.subtitle}</p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'aural', label: '1. Hear Contrast' },
                      { id: 'lesson', label: '2. Deep Lesson' },
                      { id: 'coach', label: '3. Guided Coach' },
                      { id: 'sandbox', label: '4. Live Sandbox' }
                    ] as const
                  ).map(st => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setStage(st.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                        stage === st.id
                          ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent'
                          : 'bg-[var(--pg-bg-recessed)] border-[var(--pg-border)] text-[var(--pg-text-main)]'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* STAGE 1: SOUND-BEFORE-SYMBOL A/B CONTRAST */}
              {stage === 'aural' && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-[var(--pg-border-accent)] bg-[var(--pg-accent-wash)] p-4 space-y-3">
                    <div className="text-xs font-mono font-bold text-[var(--pg-accent-amber)]">
                      SOUND-BEFORE-SYMBOL INTUITION
                    </div>
                    <h3 className="text-sm font-bold">{activeModule.auralContrast.title}</h3>
                    <p className="text-xs text-[var(--pg-text-muted)] leading-relaxed">
                      {activeModule.auralContrast.instruction}
                    </p>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-1">
                      <ConservatoryMusicalFigure
                        title={activeModule.auralContrast.optionA.label}
                        subtitle="Option A · Aural Contrast"
                        midis={activeModule.auralContrast.optionA.midis}
                        arpeggiate={activeModule.auralContrast.optionA.arpeggiate}
                        centsOffsets={activeModule.auralContrast.optionA.centsOffsets}
                        transposeFromC={activeModule.sandboxKind !== 'acoustics_tonebar'}
                        activeKey={activeKey}
                        psg={activePsg}
                        neckId={activeNeck}
                        defaultView="staff"
                        onProjectToDock={midis =>
                          setSandboxProjectedVoices(midisToSatbVoices(midis, activeKey))
                        }
                      />

                      <ConservatoryMusicalFigure
                        title={activeModule.auralContrast.optionB.label}
                        subtitle="Option B · Aural Contrast"
                        midis={activeModule.auralContrast.optionB.midis}
                        arpeggiate={activeModule.auralContrast.optionB.arpeggiate}
                        centsOffsets={activeModule.auralContrast.optionB.centsOffsets}
                        transposeFromC={activeModule.sandboxKind !== 'acoustics_tonebar'}
                        activeKey={activeKey}
                        psg={activePsg}
                        neckId={activeNeck}
                        defaultView="staff"
                        onProjectToDock={midis =>
                          setSandboxProjectedVoices(midisToSatbVoices(midis, activeKey))
                        }
                      />
                    </div>

                    <div className="rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3 text-xs leading-relaxed">
                      <strong>Why You Heard That Difference:</strong>{' '}
                      {activeModule.auralContrast.takeaway}
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setStage('lesson')}
                      className="luthier-btn-primary px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      Continue to Deep Lesson <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {/* STAGE 2: DEEP CONSERVATORY LESSON TEXT + WORKED EXAMPLE */}
              {stage === 'lesson' && (
                <div className="space-y-4">
                  {activeModule.lessonSections.map(sec => (
                    <article
                      key={sec.heading}
                      className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-4 space-y-2.5"
                    >
                      <h3 className="text-sm font-bold text-[var(--pg-accent-amber)]">
                        {sec.heading}
                      </h3>
                      {sec.paragraphs.map((p, idx) => (
                        <p key={idx} className="text-xs leading-relaxed text-[var(--pg-text-main)]">
                          {p}
                        </p>
                      ))}
                      {sec.exampleMidis && sec.exampleLabel && (
                        <ConservatoryMusicalFigure
                          title={sec.exampleLabel}
                          midis={sec.exampleMidis}
                          centsOffsets={sec.exampleCentsOffsets}
                          transposeFromC={activeModule.sandboxKind !== 'acoustics_tonebar'}
                          activeKey={activeKey}
                          psg={activePsg}
                          neckId={activeNeck}
                          arpeggiate={sec.exampleMidis.length > 4}
                          defaultView="both"
                          onProjectToDock={midis =>
                            setSandboxProjectedVoices(midisToSatbVoices(midis, activeKey))
                          }
                        />
                      )}
                      <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-[11px]">
                        <strong className="text-amber-300">Pedal Steel Physics &amp; Feel: </strong>
                        {sec.steelInsight}
                      </div>
                    </article>
                  ))}

                  {/* Worked Derivation */}
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 space-y-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-emerald-300">
                        Worked Conservatory Derivation: {activeModule.workedExample.title}
                      </span>
                      <ConceptSendMenu
                        payload={{
                          kind: activeModule.workedExample.midis.length > 4 ? 'progression' : 'chord',
                          title: activeModule.workedExample.title,
                          root: activeKey,
                          midis: activeModule.workedExample.midis.map(
                            m => m + (activeModule.sandboxKind === 'acoustics_tonebar' ? 0 : tonicPc)
                          ),
                          recommendedNeck: activeNeck
                        }}
                        label="Transfer Derivation ▾"
                        compact
                      />
                    </div>
                    <ol className="space-y-1 list-decimal pl-4">
                      {activeModule.workedExample.steps.map(st => (
                        <li key={st} className="leading-relaxed">{st}</li>
                      ))}
                    </ol>
                    <ConservatoryMusicalFigure
                      title={`Engraved Derivation · ${activeModule.workedExample.title}`}
                      midis={activeModule.workedExample.midis}
                      transposeFromC={activeModule.sandboxKind !== 'acoustics_tonebar'}
                      activeKey={activeKey}
                      psg={activePsg}
                      neckId={activeNeck}
                      arpeggiate={activeModule.workedExample.midis.length > 4}
                      defaultView="both"
                      onProjectToDock={midis =>
                        setSandboxProjectedVoices(midisToSatbVoices(midis, activeKey))
                      }
                    />
                  </div>

                  <GuidedReadingShelf
                    pointers={activeModule.guidedReadings}
                    onOpenLibraryDrawer={onOpenDriveLibrary}
                  />

                  <div className="flex justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setStage('aural')}
                      className="px-3 py-2 rounded-lg text-xs font-semibold border border-[var(--pg-border)]"
                    >
                      ← Back to Contrast
                    </button>
                    <button
                      type="button"
                      onClick={() => setStage('coach')}
                      className="luthier-btn-primary px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      Practice Guided Coach <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {/* STAGE 3: SOCRATIC GUIDED COACH (EARNED VERIFICATION) */}
              {stage === 'coach' && (
                <div className="space-y-4">
                  <div className="text-xs text-[var(--pg-text-muted)]">
                    Answer all comprehension checks cleanly to earn verification for{' '}
                    <strong>Module {activeModule.number}</strong> (+120 XP).
                  </div>

                  {activeModule.coachSteps.map((step, sIdx) => {
                    const picked = coachChoices[step.id];
                    const showHint = shownHints[step.id];
                    return (
                      <div
                        key={step.id}
                        className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3.5 space-y-2.5 text-xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="font-bold">
                            Check {sIdx + 1}: {step.prompt}
                          </div>
                          <button
                            type="button"
                            onClick={() => setShownHints(prev => ({ ...prev, [step.id]: !prev[step.id] }))}
                            className="px-2 py-1 rounded border border-[var(--pg-border)] text-[10px] font-semibold inline-flex items-center gap-1 shrink-0"
                          >
                            <HelpCircle className="w-3 h-3" /> Hint
                          </button>
                        </div>

                        {showHint && (
                          <div className="rounded bg-amber-500/10 border border-amber-500/30 p-2 text-[11px] text-amber-200">
                            {step.hint}
                          </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {step.options.map((opt, oIdx) => {
                            const isPicked = picked === oIdx;
                            const isRight = picked !== undefined && oIdx === step.correctIndex;
                            const isWrong = isPicked && oIdx !== step.correctIndex;
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() =>
                                  handleSelectCoachAnswer(step.id, oIdx, step.correctIndex)
                                }
                                className={`min-h-[44px] text-left px-3 py-2 rounded-lg border transition ${
                                  isRight
                                    ? 'border-emerald-500 bg-emerald-500/20 text-emerald-200 font-bold'
                                    : isWrong
                                    ? 'border-rose-500 bg-rose-500/20 text-rose-200'
                                    : 'border-[var(--pg-border)] bg-[var(--pg-bg-card)]'
                                }`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>

                        {picked !== undefined && (
                          <div className="rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] p-2.5 text-[11px]">
                            {step.explanation}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {moduleVerifiedNotice && (
                    <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 p-3 text-xs font-bold text-emerald-200">
                      {moduleVerifiedNotice}
                    </div>
                  )}

                  {/* Apply on Instrument / Verify in Pedalgogue Studio */}
                  <div className="rounded-xl border border-[var(--pg-border-accent)] bg-[var(--pg-accent-wash)] p-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="text-[11px]">
                      <strong className="text-[var(--pg-accent-amber)]">Apply on Instrument:</strong>{' '}
                      Explore this concept inside Pedalgogue&rsquo;s workstations (Slide-Over Split View) without leaving your course.
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setSandboxProjectedVoices(
                            midisToSatbVoices(
                              activeModule.workedExample.midis.map(
                                m => m + (activeModule.sandboxKind === 'acoustics_tonebar' ? 0 : tonicPc)
                              ),
                              activeKey
                            )
                          )
                        }
                        className="px-2.5 py-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 text-emerald-200 text-[11px] font-bold"
                      >
                        Project to OG Steel Dock
                      </button>
                      <ConceptSendMenu
                        payload={{
                          kind: activeModule.workedExample.midis.length > 4 ? 'scale' : 'chord',
                          title: `${courseSpec.code} · ${activeModule.title}`,
                          root: activeKey,
                          midis: activeModule.workedExample.midis.map(
                            m => m + (activeModule.sandboxKind === 'acoustics_tonebar' ? 0 : tonicPc)
                          ),
                          recommendedNeck: activeNeck
                        }}
                        label="Verify in Studio ▾"
                        compact
                      />
                    </div>
                  </div>

                  <div className="flex justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setStage('lesson')}
                      className="px-3 py-2 rounded-lg text-xs font-semibold border border-[var(--pg-border)]"
                    >
                      ← Back to Lesson
                    </button>
                    <button
                      type="button"
                      onClick={() => setStage('sandbox')}
                      className="luthier-btn-primary px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      Open Live Sandbox Experimentation <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {/* STAGE 4: MODULE-SPECIFIC TRUE INTERACTIVE SANDBOX */}
              {stage === 'sandbox' && (
                <div className="space-y-4 text-xs">
                  <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-[11px] text-amber-200">
                    <strong>Experimentation Prompt:</strong> {activeModule.pedalSteelDeepDive}
                  </div>

                  {TIER_2_SANDBOX_KINDS.has(activeModule.sandboxKind) ? (
                    <Tier2SandboxesPanel
                      sandboxKind={activeModule.sandboxKind as Tier2SandboxKind}
                      activeKey={activeKey}
                      activeNeck={activeNeck}
                      psg={activePsg}
                      onOpenScoreInSatbStudio={onOpenScoreInSatbStudio}
                      onProjectVoicesToDock={voices => setSandboxProjectedVoices(voices)}
                    />
                  ) : TIER_1_SANDBOX_KINDS.has(activeModule.sandboxKind) ? (
                    <Tier1SandboxesPanel
                      sandboxKind={activeModule.sandboxKind as Tier1SandboxKind}
                      activeKey={activeKey}
                      activeNeck={activeNeck}
                      psg={activePsg}
                      onOpenScoreInSatbStudio={onOpenScoreInSatbStudio}
                      onProjectVoicesToDock={voices => setSandboxProjectedVoices(voices)}
                    />
                  ) : (
                    <Tier0SandboxesPanel
                      sandboxKind={activeModule.sandboxKind as Tier0SandboxKind}
                      activeKey={activeKey}
                      activeNeck={activeNeck}
                      psg={activePsg}
                      onOpenSweetenedTuner={onOpenSweetenedTuner}
                      onProjectVoicesToDock={voices => setSandboxProjectedVoices(voices)}
                      onCompleteListeningFromAfar={() => {
                        onUpdateMastery(prev =>
                          recordCourseModuleCompleted(
                            prev,
                            activeModule.id,
                            courseSpec.id,
                            modules.map(m => m.id)
                          )
                        );
                      }}
                    />
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* 3. Tiers 1–4 Course Classroom Brief + Hyperlinked Drive Readings + Sandbox Deep-Link */
        <section className="luthier-surface rounded-2xl border border-[var(--pg-border)] p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2 max-w-3xl">
              <div className="text-xs font-mono font-bold text-[var(--pg-accent-amber)] flex items-center gap-1.5">
                <BookOpen className="w-4 h-4" />
                <span>CONSERVATORY COURSE SYLLABUS · {courseSpec.code}</span>
              </div>
              <ul className="space-y-1.5 text-xs list-disc pl-5">
                {courseSpec.keyConcepts.map(kc => (
                  <li key={kc}>{kc}</li>
                ))}
              </ul>
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs">
                <strong className="text-amber-300">{activeNeck.toUpperCase()} Realization: </strong>
                {courseSpec.pedalSteelBridge}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onLaunchCourseSandbox(route)}
              className="luthier-btn-primary min-h-[48px] px-5 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 shrink-0"
            >
              <Sparkles className="w-4 h-4" />
              <span>{route.launchLabel} →</span>
            </button>
          </div>

          <GuidedReadingShelf
            pointers={[]}
            fallbackSourceIds={courseSpec.guidedReadingSourceIds}
            heading={`${courseSpec.code} Primary Google Drive Readings & Pedagogy Texts`}
            compact
            onOpenLibraryDrawer={onOpenDriveLibrary}
          />

          {courseSpec.tier === 1 && (
            <Suspense
              fallback={
                <div className="rounded-xl border border-[var(--pg-border)] p-4 text-xs text-[var(--pg-text-muted)]">
                  Loading Barry Harris, Partimento &amp; Fugue workbench…
                </div>
              }
            >
              <Tier1PolyphonyAndHarrisLab
                activeKey={activeKey}
                onOpenScoreInSatbStudio={onOpenScoreInSatbStudio}
                onDemonstrateVoicesOnSteel={onDemonstrateVoicesOnSteel}
                onRecordAttempt={onRecordAttempt}
              />
            </Suspense>
          )}
        </section>
      )}

      {/* 4. Persistent Interactive Bi-Directional Pedal Steel Dock (defeated when Floating Fretboard is active) */}
      {showLiveSteelDock && !bus.isFloatingFretboardOpen && (
        <LivePedalSteelDock
          activeNeck={activeNeck}
          onNeckChange={onNeckChange}
          copedentMap={copedentMap}
          activePresetKeys={activePresetKeys}
          onSelectPresetKey={onSelectPresetKey}
          onOpenCopedentModal={onOpenCopedentModal}
          targetVoices={sandboxProjectedVoices || courseDemoVoices}
          contextLabel={`${courseSpec.code}: ${courseSpec.pedalSteelBridge}`}
          activeKey={activeKey}
          showMicrotonalBar={
            activeModule?.sandboxKind === 'acoustics_tonebar' ||
            courseSpec.id === 'THEO_101' ||
            courseSpec.id === 'THEO_602' ||
            courseSpec.id === 'THEO_603'
          }
        />
      )}
    </div>
  );
};
