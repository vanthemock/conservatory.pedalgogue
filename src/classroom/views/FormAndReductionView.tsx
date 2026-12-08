// ============================================================================
// PEDALGOGUE CONSERVATORY — TIER 5: STRUCTURAL REDUCTION & FORM ANALYSIS
// Salzer/Schenker "Sheet Music Conversion" + Caplin & Jazz/Country Forms
// ============================================================================

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Layers, Play, Sparkles, Volume2, XCircle } from 'lucide-react';
import { CurriculumTierId } from '../masteryLedger';
import {
  buildHarmonicReductionStudy,
  evaluateHarmonicReduction,
  FORM_ANALYSIS_STUDIES,
  ReductionStudyId
} from '../../theory/curriculumEnginesTiers4to5';
import { SatbScore, SatbVoiceId } from '../../theory/satbScoreModel';
import { getKeySignature, SpelledPitch, spellMidiInKey } from '../../theory/spelledPitch';
import { FormLabSubMode } from '../classroomRouter';
import { soundEngine } from '../../services/soundEngine';
import { Note } from '../../utils/musicTheory';
import { ConservatoryMusicalFigure } from '../components/ConservatoryMusicalFigure';
import { ConceptSendMenu } from '../components/ConceptSendMenu';
import { conceptToContextAttrs, useConservatoryStudioBus } from '../conservatoryConceptBus';

const Tier2ChromaticFormAndJazzLab = React.lazy(() =>
  import('../components/Tier2ChromaticFormAndJazzLab').then(m => ({
    default: m.Tier2ChromaticFormAndJazzLab
  }))
);
const Tier3PostTonalSerialLab = React.lazy(() =>
  import('../components/Tier3PostTonalSerialLab').then(m => ({
    default: m.Tier3PostTonalSerialLab
  }))
);
const Tier3BSchenkerOrchestrationLab = React.lazy(() =>
  import('../components/Tier3BSchenkerOrchestrationLab').then(m => ({
    default: m.Tier3BSchenkerOrchestrationLab
  }))
);
const Tier4GraduateTonnetzGlobalLab = React.lazy(() =>
  import('../components/Tier4GraduateTonnetzGlobalLab').then(m => ({
    default: m.Tier4GraduateTonnetzGlobalLab
  }))
);

interface FormAndReductionViewProps {
  activeKey: string;
  initialSubMode?: FormLabSubMode;
  onOpenScoreInSatbStudio?: (score: SatbScore) => void;
  onRecordAttempt: (params: {
    conceptId: string;
    tier: CurriculumTierId;
    keyCenter: string;
    isCorrect: boolean;
  }) => void;
  onDemonstrateVoicesOnSteel: (voices: Partial<Record<SatbVoiceId, SpelledPitch | null>>) => void;
}

export const FormAndReductionView: React.FC<FormAndReductionViewProps> = ({
  activeKey,
  initialSubMode,
  onOpenScoreInSatbStudio,
  onRecordAttempt,
  onDemonstrateVoicesOnSteel
}) => {
  const bus = useConservatoryStudioBus();
  const [subMode, setSubMode] = useState<FormLabSubMode>(initialSubMode || 'reduction');

  useEffect(() => {
    if (initialSubMode) {
      setSubMode(initialSubMode);
    }
  }, [initialSubMode]);

  // Harmonic Reduction State
  const [studyId, setStudyId] = useState<ReductionStudyId>('classical_prolongation');
  const reductionStudy = useMemo(
    () => buildHarmonicReductionStudy(studyId, activeKey),
    [studyId, activeKey]
  );
  const [userRoles, setUserRoles] = useState<Record<string, 'structural' | 'embellishing'>>({});
  const [reductionChecked, setReductionChecked] = useState(false);

  useEffect(() => {
    setUserRoles({});
    setReductionChecked(false);
  }, [studyId, activeKey]);

  const reductionEval = useMemo(
    () => evaluateHarmonicReduction(reductionStudy, userRoles),
    [reductionStudy, userRoles]
  );

  // Form Analysis State
  const [formIdx, setFormIdx] = useState(0);
  const activeForm = FORM_ANALYSIS_STUDIES[formIdx] || FORM_ANALYSIS_STUDIES[0];
  const [pickedQuiz, setPickedQuiz] = useState<string | null>(null);
  const [recordedPromptIds, setRecordedPromptIds] = useState<Record<string, boolean>>({});

  const shuffledQuizOptions = useMemo(() => {
    const opts = [...activeForm.quizOptions];
    // Deterministic non-first permutation based on form id & activeKey
    const seed =
      activeForm.id.split('').reduce((acc, ch, i) => acc + ch.charCodeAt(0) * (i + 1), 0) +
      activeKey.charCodeAt(0);
    for (let i = opts.length - 1; i > 0; i--) {
      const j = (seed + i * 7) % (i + 1);
      [opts[i], opts[j]] = [opts[j], opts[i]];
    }
    if (opts[0] === activeForm.expectedQuizAnswer && opts.length > 1) {
      [opts[0], opts[1]] = [opts[1], opts[0]];
    }
    return opts;
  }, [activeForm, activeKey]);

  const playChordSequence = (chordMidiArrays: number[][], stepSec = 0.72) => {
    soundEngine.stopAllVoices();
    const start = soundEngine.getCurrentAudioTime() + 0.03;
    chordMidiArrays.forEach((arr, idx) => {
      arr.forEach(m => {
        soundEngine.playNote(new Note(m), {
          audioTime: start + idx * stepSec,
          duration: stepSec * 0.9,
          timbreOverride: 'grand_piano'
        });
      });
    });
  };

  const toggleSlotRole = (slotId: string) => {
    setUserRoles(prev => {
      const cur = prev[slotId] || 'structural';
      return { ...prev, [slotId]: cur === 'structural' ? 'embellishing' : 'structural' };
    });
  };

  return (
    <div className="max-w-6xl mx-auto space-y-4">
      {/* Header Switcher */}
      <div className="luthier-surface rounded-xl border border-[var(--pg-border)] p-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-[var(--pg-accent-amber)]" />
          <h1 className="text-sm font-bold">Tier 5 · Structural Harmonic Reduction & Form Architecture</h1>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSubMode('reduction')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
              subMode === 'reduction'
                ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent'
                : 'bg-[var(--pg-bg-recessed)] border-[var(--pg-border)] text-[var(--pg-text-main)]'
            }`}
          >
            Harmonic Reduction
          </button>
          <button
            type="button"
            onClick={() => setSubMode('form')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
              subMode === 'form'
                ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent'
                : 'bg-[var(--pg-bg-recessed)] border-[var(--pg-border)] text-[var(--pg-text-main)]'
            }`}
          >
            Phrase & Song Form
          </button>
          <button
            type="button"
            onClick={() => setSubMode('tier2_chromatic_jazz')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
              subMode === 'tier2_chromatic_jazz'
                ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent'
                : 'bg-[var(--pg-bg-recessed)] border-[var(--pg-border)] text-[var(--pg-text-main)]'
            }`}
          >
            Chromatic, Regions &amp; Dobbins
          </button>
          <button
            type="button"
            onClick={() => setSubMode('tier3_post_tonal')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
              subMode === 'tier3_post_tonal'
                ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent'
                : 'bg-[var(--pg-bg-recessed)] border-[var(--pg-border)] text-[var(--pg-text-main)]'
            }`}
          >
            Post-Tonal &amp; Serial
          </button>
          <button
            type="button"
            onClick={() => setSubMode('tier3b_schenker_orch')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
              subMode === 'tier3b_schenker_orch'
                ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent'
                : 'bg-[var(--pg-bg-recessed)] border-[var(--pg-border)] text-[var(--pg-text-main)]'
            }`}
          >
            Schenker &amp; Orch.
          </button>
          <button
            type="button"
            onClick={() => setSubMode('tier4_graduate')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
              subMode === 'tier4_graduate'
                ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent'
                : 'bg-[var(--pg-bg-recessed)] border-[var(--pg-border)] text-[var(--pg-text-main)]'
            }`}
          >
            M.M. Tonnetz &amp; Global
          </button>
        </div>
      </div>

      {subMode === 'tier4_graduate' && (
        <Suspense
          fallback={
            <div className="luthier-surface rounded-xl border border-[var(--pg-border)] p-4 text-xs text-[var(--pg-text-muted)]">
              Loading M.M. Tonnetz, Spectral &amp; Global Systems studio…
            </div>
          }
        >
          <Tier4GraduateTonnetzGlobalLab
            activeKey={activeKey}
            onDemonstrateVoicesOnSteel={onDemonstrateVoicesOnSteel}
          />
        </Suspense>
      )}

      {subMode === 'tier3b_schenker_orch' && (
        <Suspense
          fallback={
            <div className="luthier-surface rounded-xl border border-[var(--pg-border)] p-4 text-xs text-[var(--pg-text-muted)]">
              Loading Schenkerian Graph, Adler Orchestration &amp; C-Clef studio…
            </div>
          }
        >
          <Tier3BSchenkerOrchestrationLab
            activeKey={activeKey}
            onRecordAttempt={onRecordAttempt}
          />
        </Suspense>
      )}

      {subMode === 'tier3_post_tonal' && (
        <Suspense
          fallback={
            <div className="luthier-surface rounded-xl border border-[var(--pg-border)] p-4 text-xs text-[var(--pg-text-muted)]">
              Loading Post-Tonal Clock, 12×12 Matrix &amp; Messiaen Lab…
            </div>
          }
        >
          <Tier3PostTonalSerialLab
            activeKey={activeKey}
            onDemonstrateVoicesOnSteel={onDemonstrateVoicesOnSteel}
            onRecordAttempt={onRecordAttempt}
          />
        </Suspense>
      )}

      {subMode === 'tier2_chromatic_jazz' && (
        <Suspense
          fallback={
            <div className="luthier-surface rounded-xl border border-[var(--pg-border)] p-4 text-xs text-[var(--pg-text-muted)]">
              Loading Chromatic, Regions, Dobbins &amp; Drop-In studio…
            </div>
          }
        >
          <Tier2ChromaticFormAndJazzLab
            activeKey={activeKey}
            onOpenScoreInSatbStudio={onOpenScoreInSatbStudio}
            onDemonstrateVoicesOnSteel={onDemonstrateVoicesOnSteel}
            onRecordAttempt={onRecordAttempt}
          />
        </Suspense>
      )}

      {subMode === 'reduction' && (
        <div className="luthier-surface rounded-xl border border-[var(--pg-border)] p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold">{reductionStudy.title}</h2>
              <p className="text-xs text-[var(--pg-text-muted)]">{reductionStudy.subtitle}</p>
            </div>
            <select
              aria-label="Harmonic Reduction Passage"
              value={studyId}
              onChange={e => setStudyId(e.target.value as ReductionStudyId)}
              className="text-xs px-2.5 py-1.5 rounded-lg bg-[var(--pg-bg-recessed)] border border-[var(--pg-border)]"
            >
              <option value="classical_prolongation">Classical Tonic Prolongation</option>
              <option value="jazz_chromatic_turnaround">Jazz Chromatic Turnaround</option>
              <option value="country_passing_dim">Country / Western Swing Passing Dim</option>
            </select>
          </div>

          <div className="text-[11px] text-[var(--pg-text-muted)]">
            Tap any chord card to tag it as a <strong>Structural Anchor</strong> or strip it as a{' '}
            <strong>Surface Embellishment</strong> (passing 6/4, chromatic diminished, cadential delay).
          </div>

          {/* Interactive Reduction Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
            {reductionStudy.slots.map(slot => {
              const role = userRoles[slot.id] || 'structural';
              const fb = reductionEval.feedback.find(f => f.slotId === slot.id);
              const isStr = role === 'structural';

              return (
                <button
                  key={slot.id}
                  type="button"
                  {...conceptToContextAttrs({
                    kind: 'chord',
                    title: `${slot.modernSymbol} (${slot.romanNumeral})`,
                    root: activeKey,
                    keyCenter: activeKey,
                    chordSymbol: slot.modernSymbol,
                    midis: slot.midis,
                    sourceLabel: 'Harmonic Reduction Slot'
                  })}
                  onClick={() => toggleSlotRole(slot.id)}
                  className={`rounded-xl border p-2.5 text-left transition flex flex-col justify-between gap-1.5 ${
                    isStr
                      ? 'border-[var(--pg-border-accent)] bg-[var(--pg-accent-wash)]'
                      : 'border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] opacity-60'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono text-[var(--pg-text-muted)]">
                    <span>m.{slot.bar}.{slot.beat}</span>
                    {reductionChecked && fb && (
                      fb.isCorrect ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 text-rose-400" />
                      )
                    )}
                  </div>
                  <div>
                    <div className={`text-sm font-extrabold font-serif ${!isStr ? 'line-through' : ''}`}>
                      {slot.romanNumeral}
                    </div>
                    <div className="text-[11px] font-mono text-[var(--pg-text-muted)]">
                      {slot.modernSymbol} · NNS {slot.nnsSymbol}
                    </div>
                  </div>
                  <div
                    className={`text-[10px] font-bold uppercase tracking-wider ${
                      isStr ? 'text-[var(--pg-accent-amber)]' : 'text-[var(--pg-text-muted)]'
                    }`}
                  >
                    {isStr ? 'Structural' : 'Embellish'}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Audio Comparison & Action Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--pg-border)]">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => playChordSequence(reductionStudy.slots.map(s => s.midis), 0.65)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] inline-flex items-center gap-1.5"
              >
                <Volume2 className="w-3.5 h-3.5" /> Hear Full Surface
              </button>
              <button
                type="button"
                onClick={() => {
                  const stripped = reductionStudy.slots
                    .filter(s => (userRoles[s.id] || 'structural') === 'structural')
                    .map(s => s.midis);
                  playChordSequence(stripped, 0.9);
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-emerald-500/40 bg-emerald-500/15 text-emerald-200 inline-flex items-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5" /> Hear Stripped Skeleton
              </button>
              <button
                type="button"
                onClick={() => {
                  const first = reductionStudy.slots.find(
                    s => (userRoles[s.id] || 'structural') === 'structural'
                  ) || reductionStudy.slots[0];
                  const ks = getKeySignature(activeKey, 'major');
                  const sorted = [...first.midis].sort((a, b) => a - b);
                  onDemonstrateVoicesOnSteel({
                    B: sorted[0] ? spellMidiInKey(sorted[0], ks) : null,
                    T: sorted[1] ? spellMidiInKey(sorted[1], ks) : null,
                    A: sorted[2] ? spellMidiInKey(sorted[2], ks) : null,
                    S: sorted[sorted.length - 1] ? spellMidiInKey(sorted[sorted.length - 1], ks) : null
                  });
                  bus.projectConceptToDock({
                    kind: 'chord',
                    title: `${first.modernSymbol} (${first.romanNumeral})`,
                    root: activeKey,
                    keyCenter: activeKey,
                    chordSymbol: first.modernSymbol,
                    midis: first.midis
                  });
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500/15 border border-amber-400/40 text-amber-200"
              >
                Demonstrate Skeleton on Steel
              </button>
              <ConceptSendMenu
                compact
                payload={{
                  kind: 'progression',
                  title: `${reductionStudy.title} (${activeKey})`,
                  root: activeKey,
                  keyCenter: activeKey,
                  progressionSlots: reductionStudy.slots.map(s => ({
                    chordSymbol: s.modernSymbol,
                    midis: s.midis,
                    beats: 2
                  })),
                  sourceLabel: 'Harmonic Reduction Lab'
                }}
              />
            </div>

            <button
              type="button"
              onClick={() => {
                setReductionChecked(true);
                const attemptKey = `red_${studyId}_${activeKey}`;
                if (!recordedPromptIds[attemptKey]) {
                  setRecordedPromptIds(prev => ({ ...prev, [attemptKey]: true }));
                  onRecordAttempt({
                    conceptId: `tier_5_reduction_${studyId}`,
                    tier: 5,
                    keyCenter: activeKey,
                    isCorrect: reductionEval.accuracyPct >= 80
                  });
                }
              }}
              className="luthier-btn-primary px-4 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" /> Check Reduction
            </button>
          </div>

          {reductionChecked && (
            <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold">
                  Reduction Score: {reductionEval.correctCount}/{reductionEval.totalCount} ({reductionEval.accuracyPct}%)
                </span>
                <span className="font-mono text-emerald-300">
                  Target NNS Skeleton: {reductionStudy.reducedSkeletonSummary}
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 text-[11px]">
                {reductionStudy.slots.map(s => (
                  <div key={s.id} className="text-[var(--pg-text-muted)]">
                    <strong className="text-[var(--pg-text-main)]">{s.romanNumeral} ({s.trueRole}):</strong>{' '}
                    {s.rationale}
                  </div>
                ))}
              </div>
            </div>
          )}

          <ConservatoryMusicalFigure
            title={`${reductionStudy.title} — Staff & 10-String Steel Tab (${activeKey})`}
            subtitle="Structural anchors and surface embellishments engraved for pedal steel"
            activeKey={activeKey}
            transposeFromC={false}
            chordSteps={reductionStudy.slots.map(s => ({
              label: s.modernSymbol,
              midis: s.midis
            }))}
            conceptPayload={{
              kind: 'progression',
              title: `${reductionStudy.title} (${activeKey})`,
              root: activeKey,
              keyCenter: activeKey,
              progressionSlots: reductionStudy.slots.map(s => ({
                chordSymbol: s.modernSymbol,
                midis: s.midis,
                beats: 2
              })),
              sourceLabel: 'Harmonic Reduction Lab'
            }}
          />
        </div>
      )}

      {subMode === 'form' && (
        <div className="luthier-surface rounded-xl border border-[var(--pg-border)] p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold">{activeForm.title}</h2>
              <p className="text-xs text-[var(--pg-text-muted)]">
                Form Type: {activeForm.formType} · {activeForm.sourceCitation}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Form Study"
                value={formIdx}
                onChange={e => {
                  setFormIdx(Number(e.target.value));
                  setPickedQuiz(null);
                }}
                className="text-xs px-2.5 py-1.5 rounded-lg bg-[var(--pg-bg-recessed)] border border-[var(--pg-border)]"
              >
                {FORM_ANALYSIS_STUDIES.map((st, idx) => (
                  <option key={st.id} value={idx}>
                    {st.formType} — {st.title}
                  </option>
                ))}
              </select>
              <ConceptSendMenu
                compact
                payload={{
                  kind: 'progression',
                  title: `${activeForm.title} (${activeForm.formType})`,
                  root: activeForm.keyCenter,
                  keyCenter: activeForm.keyCenter,
                  progressionSlots: activeForm.sections.flatMap(sec =>
                    sec.chordMidis.map((m, idx) => ({
                      chordSymbol: `${sec.label} ${idx + 1}`,
                      midis: m,
                      beats: 4
                    }))
                  ),
                  sourceLabel: 'Form Analysis Lab'
                }}
              />
            </div>
          </div>

          {/* Proportional Phrase & Section Timeline */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {activeForm.sections.map(sec => (
              <div
                key={sec.id}
                {...conceptToContextAttrs({
                  kind: 'progression',
                  title: `${activeForm.title}: ${sec.label}`,
                  root: activeForm.keyCenter,
                  keyCenter: activeForm.keyCenter,
                  progressionSlots: sec.chordMidis.map((m, idx) => ({
                    chordSymbol: `${sec.label} #${idx + 1}`,
                    midis: m,
                    beats: 4
                  })),
                  sourceLabel: 'Form Analysis Section'
                })}
                className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3 flex flex-col justify-between gap-2"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-[var(--pg-accent-amber)]">{sec.label}</span>
                    {sec.cadence && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono font-bold text-[10px]">
                        {sec.cadence}
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-mono font-bold">{sec.romanProgression}</div>
                  <p className="text-[11px] text-[var(--pg-text-muted)] leading-relaxed">
                    {sec.roleNote}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => playChordSequence(sec.chordMidis, 0.72)}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-[var(--pg-border)] bg-[var(--pg-bg-card)] inline-flex items-center justify-center gap-1"
                >
                  <Volume2 className="w-3 h-3" /> Hear Section
                </button>
              </div>
            ))}
          </div>

          {/* Form Diagnostic Question */}
          <div className="border-t border-[var(--pg-border)] pt-3 space-y-2">
            <div className="text-xs font-bold">{activeForm.quizQuestion}</div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {shuffledQuizOptions.map(opt => {
                const isExpected = opt === activeForm.expectedQuizAnswer;
                const isPicked = pickedQuiz === opt;
                let cls = 'border-[var(--pg-border)] bg-[var(--pg-bg-recessed)]';
                if (pickedQuiz) {
                  if (isExpected) cls = 'border-emerald-500 bg-emerald-500/20 text-emerald-200';
                  else if (isPicked) cls = 'border-rose-500 bg-rose-500/20 text-rose-200';
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      setPickedQuiz(opt);
                      const attemptKey = `form_${activeForm.id}`;
                      if (!recordedPromptIds[attemptKey]) {
                        setRecordedPromptIds(prev => ({ ...prev, [attemptKey]: true }));
                        onRecordAttempt({
                          conceptId: `tier_5_form_${activeForm.id}`,
                          tier: 5,
                          keyCenter: activeForm.keyCenter,
                          isCorrect: isExpected
                        });
                      }
                    }}
                    className={`rounded-lg border p-2.5 text-xs text-left transition ${cls}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
            {pickedQuiz && (
              <div className="rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-elevated)] p-2.5 text-[11px] leading-relaxed">
                {activeForm.quizExplanation}
              </div>
            )}
          </div>

          <ConservatoryMusicalFigure
            title={`${activeForm.title} — Harmonic Skeleton on Staff & Steel`}
            activeKey={activeForm.keyCenter}
            transposeFromC={false}
            chordSteps={activeForm.sections.slice(0, 4).map(sec => ({
              label: sec.label,
              midis: sec.chordMidis[0] || [60, 64, 67]
            }))}
            conceptPayload={{
              kind: 'progression',
              title: `${activeForm.title} (${activeForm.formType})`,
              root: activeForm.keyCenter,
              keyCenter: activeForm.keyCenter,
              sourceLabel: 'Form Analysis Lab'
            }}
          />
        </div>
      )}
    </div>
  );
};
