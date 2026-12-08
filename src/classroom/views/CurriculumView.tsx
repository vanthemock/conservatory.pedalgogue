// ============================================================================
// PEDALGOGUE CONSERVATORY — 6-TIER CURRICULUM & INTERACTIVE LABS VIEW
// Grounded in THEORY REFERENCE with live audio, engraving & steel bridge
// ============================================================================

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Volume2,
  Sparkles,
  BookMarked,
  Music,
  Sliders,
  ArrowRight,
  Gauge,
  Play,
  Square
} from 'lucide-react';
import { CONSERVATORY_LESSONS, ConservatoryLessonSpec } from '../curriculumCatalog';
import {
  ClassroomTabId,
  ConservatoryMasteryState,
  CurriculumTierId,
  TIER_METADATA
} from '../masteryLedger';
import { SatbScore, SatbVoiceId } from '../../theory/satbScoreModel';
import {
  formatSpelledPitch,
  getHarmonicSeriesPartials,
  getKeySignature,
  getParallelKey,
  getRelativeKey,
  NATURAL_PC,
  spellChordStrict,
  SpelledPitch,
  spelledPitchToMidi
} from '../../theory/spelledPitch';
import {
  buildChromaticFunctionDemo,
  CHORD_SCALE_AB_SCENARIOS,
  computeIntervalInversionAndCompound,
  computeTriadPivotMatrix,
  generateCantusFirmusScore,
  generateEnharmonicSpellingChallenge,
  generateGuideTonePathScore
} from '../../theory/curriculumEnginesTiers1to3';
import { soundEngine } from '../../services/soundEngine';
import { Note } from '../../utils/musicTheory';
import {
  analyzeGestaltPulseGrouping,
  computeMetricModulationBpm,
  evaluateTapAccuracy,
  getSubdivisionIntervalMs,
  METER_SIGNATURES_CATALOG
} from '../../theory/rhythmMeterModulationEngine';
import { ConceptSendMenu } from '../components/ConceptSendMenu';
import { conceptToContextAttrs, useConservatoryStudioBus } from '../conservatoryConceptBus';

const Tier1PolyphonyAndHarrisLab = React.lazy(() =>
  import('../components/Tier1PolyphonyAndHarrisLab').then(m => ({
    default: m.Tier1PolyphonyAndHarrisLab
  }))
);

interface CurriculumViewProps {
  activeKey: string;
  masteryState: ConservatoryMasteryState;
  onToggleLessonComplete: (lessonId: string) => void;
  onRecordAttempt: (params: {
    conceptId: string;
    tier: CurriculumTierId;
    keyCenter: string;
    isCorrect: boolean;
  }) => void;
  onOpenScoreInSatbStudio: (score: SatbScore) => void;
  onDemonstrateVoicesOnSteel: (voices: Partial<Record<SatbVoiceId, SpelledPitch | null>>) => void;
  onNavigateTab: (tab: ClassroomTabId) => void;
  onOpenSweetenedTuner?: () => void;
}

const FUNDAMENTALS = [
  { label: 'C2 (65.4 Hz)', midi: 36 },
  { label: 'E2 (82.4 Hz)', midi: 40 },
  { label: 'G2 (98.0 Hz)', midi: 43 },
  { label: 'A2 (110.0 Hz)', midi: 45 }
];

export const CurriculumView: React.FC<CurriculumViewProps> = ({
  activeKey,
  masteryState,
  onToggleLessonComplete,
  onRecordAttempt,
  onOpenScoreInSatbStudio,
  onDemonstrateVoicesOnSteel,
  onNavigateTab,
  onOpenSweetenedTuner
}) => {
  const bus = useConservatoryStudioBus();
  const [selectedTier, setSelectedTier] = useState<CurriculumTierId>(1);
  const tierLessons = useMemo(
    () => CONSERVATORY_LESSONS.filter(l => l.tier === selectedTier),
    [selectedTier]
  );
  const [selectedLessonId, setSelectedLessonId] = useState<string>(tierLessons[0]?.id || 't1_relative_parallel');
  const activeLesson: ConservatoryLessonSpec =
    tierLessons.find(l => l.id === selectedLessonId) || tierLessons[0];

  // Tier 1 Lab State
  const [fundMidi, setFundMidi] = useState(36);
  const [temperament, setTemperament] = useState<'pure' | 'equal'>('pure');
  const [enhVariantIdx, setEnhVariantIdx] = useState(0);
  const [enhSelectedAnswer, setEnhSelectedAnswer] = useState<string | null>(null);
  const [ivRoot, setIvRoot] = useState('C4');
  const [ivTarget, setIvTarget] = useState('E4');

  // Tier 0/1 Rhythm, Meter & Gestalt Lab State
  const [meterId, setMeterId] = useState<string>('7_8_223');
  const [meterBpm, setMeterBpm] = useState<number>(100);
  const [meterPlaying, setMeterPlaying] = useState<boolean>(false);
  const [activeBeatIdx, setActiveBeatIdx] = useState<number>(0);
  const [tapTimestamps, setTapTimestamps] = useState<number[]>([]);
  const [modOldUnits, setModOldUnits] = useState<number>(3);
  const [modNewUnits, setModNewUnits] = useState<number>(4);

  const selectedMeter = useMemo(
    () => METER_SIGNATURES_CATALOG.find(m => m.id === meterId) || METER_SIGNATURES_CATALOG[0],
    [meterId]
  );

  const subdivisionMs = useMemo(
    () => getSubdivisionIntervalMs(meterBpm, selectedMeter),
    [meterBpm, selectedMeter]
  );

  const gestaltAnalysis = useMemo(() => {
    const accentedIndices: number[] = [];
    let cursor = 0;
    selectedMeter.beatGroupings.forEach(g => {
      accentedIndices.push(cursor);
      cursor += g;
    });
    return analyzeGestaltPulseGrouping(accentedIndices, selectedMeter.numerator);
  }, [selectedMeter]);

  const tapReport = useMemo(() => {
    if (tapTimestamps.length < 3) return null;
    const expected = Array.from({ length: tapTimestamps.length }, (_, i) => i * subdivisionMs);
    return evaluateTapAccuracy(expected, tapTimestamps);
  }, [tapTimestamps, subdivisionMs]);

  useEffect(() => {
    if (!meterPlaying) return;
    let step = 0;
    soundEngine.init();
    setActiveBeatIdx(0);
    soundEngine.playMetronomeClick(true);
    const id = window.setInterval(() => {
      step = (step + 1) % selectedMeter.numerator;
      setActiveBeatIdx(step);
      const isAccent = selectedMeter.accentPattern[step] === 'strong';
      soundEngine.playMetronomeClick(isAccent);
    }, subdivisionMs);
    return () => window.clearInterval(id);
  }, [meterPlaying, selectedMeter, subdivisionMs]);

  // Tier 2 Lab State
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [pivotRoot, setPivotRoot] = useState('E');
  const [pivotQuality, setPivotQuality] = useState<'M' | 'm' | 'dim'>('m');

  // Tier 3 Lab State
  const [cfMode, setCfMode] = useState<'major' | 'minor'>('major');
  const [cfSpecies, setCfSpecies] = useState<'species_1' | 'species_2' | 'species_3' | 'species_4' | 'species_free'>('species_1');
  const [cfSeed, setCfSeed] = useState(0);
  const labsAnchorRef = useRef<HTMLDivElement | null>(null);

  const partials = useMemo(() => getHarmonicSeriesPartials(fundMidi, 16, 440), [fundMidi]);

  const enhChallenge = useMemo(
    () => generateEnharmonicSpellingChallenge(activeKey, enhVariantIdx),
    [activeKey, enhVariantIdx]
  );

  const enhAllOptions = useMemo(() => {
    const raw = [enhChallenge.expectedNotes, ...enhChallenge.distractorOptions];
    // Deterministic shuffle based on activeKey + variant
    const shift = (activeKey.charCodeAt(0) + enhVariantIdx) % raw.length;
    return [...raw.slice(shift), ...raw.slice(0, shift)];
  }, [enhChallenge, activeKey, enhVariantIdx]);

  const ivSummary = useMemo(
    () => computeIntervalInversionAndCompound(ivRoot, ivTarget),
    [ivRoot, ivTarget]
  );

  const baseScenario = CHORD_SCALE_AB_SCENARIOS[scenarioIdx] || CHORD_SCALE_AB_SCENARIOS[0];
  const transposedScenario = useMemo(() => {
    const ks = getKeySignature(activeKey, 'major');
    const tonicPc = ((NATURAL_PC[ks.tonic.letter] + ks.tonic.alter) % 12 + 12) % 12;
    const baseRootPc = baseScenario.id === 'dom7_color' ? 7 : baseScenario.id === 'min7_color' ? 2 : 0;
    let delta = tonicPc - baseRootPc;
    if (delta > 6) delta -= 12;
    if (delta < -6) delta += 12;
    const spelled = spellChordStrict(activeKey, baseScenario.chordQuality === '7' ? '7' : baseScenario.chordQuality === 'm7' ? 'm7' : 'Maj7', 3);
    const rootLabel = formatSpelledPitch(spelled[0], 'unicode', false);
    return {
      ...baseScenario,
      title: `${baseScenario.title.replace(/\s*\([^)]+\)/, '')} (${rootLabel}${baseScenario.chordQuality})`,
      chordRoot: rootLabel,
      chordMidis: baseScenario.chordMidis.map(m => m + delta)
    };
  }, [baseScenario, activeKey]);

  const relParKeys = useMemo(() => {
    const maj = getKeySignature(activeKey, 'major');
    const rel = getRelativeKey(maj);
    const par = getParallelKey(maj);
    return { maj, rel, par };
  }, [activeKey]);
  const pivotRows = useMemo(
    () => computeTriadPivotMatrix(pivotRoot, pivotQuality),
    [pivotRoot, pivotQuality]
  );

  const handleSelectTier = (t: CurriculumTierId) => {
    setSelectedTier(t);
    const first = CONSERVATORY_LESSONS.find(l => l.tier === t);
    if (first) setSelectedLessonId(first.id);
  };

  const auditionPartial = (p: ReturnType<typeof getHarmonicSeriesPartials>[number]) => {
    // Play fundamental + partial together to demonstrate pure beating-free JI vs 12-TET
    const cents = temperament === 'pure' ? p.centsDeviation : 0;
    soundEngine.playNote(new Note(fundMidi), { duration: 1.4, timbreOverride: 'grand_piano' });
    soundEngine.playNote(new Note(p.nearestMidi), {
      duration: 1.4,
      delay: 0.08,
      centsOffset: cents,
      timbreOverride: 'grand_piano'
    });
  };

  const auditionScaleOverChord = (intervals: number[], chordMidis: number[]) => {
    const rootMidi = chordMidis[0] + 12;
    chordMidis.forEach(m => {
      soundEngine.playNote(new Note(m), { duration: 2.3, timbreOverride: 'warm_strings' });
    });
    intervals.forEach((semi, idx) => {
      soundEngine.playNote(new Note(rootMidi + semi), {
        delay: 0.25 + idx * 0.22,
        duration: 0.38,
        timbreOverride: 'grand_piano'
      });
    });
  };

  const isCompleted = masteryState.completedLessonIds.includes(activeLesson.id);

  return (
    <div className="max-w-7xl mx-auto space-y-4">
      {/* 6-Tier Progression Strip (3x2 grid on tablet/desktop so titles never truncate) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {([1, 2, 3, 4, 5, 6] as const).map(t => {
          const meta = TIER_METADATA[t];
          const isAct = selectedTier === t;
          const tierDone = CONSERVATORY_LESSONS.filter(
            l => l.tier === t && masteryState.completedLessonIds.includes(l.id)
          ).length;
          const tierTotal = CONSERVATORY_LESSONS.filter(l => l.tier === t).length;
          return (
            <button
              key={t}
              type="button"
              onClick={() => handleSelectTier(t)}
              className={`rounded-xl border p-2.5 text-left transition ${
                isAct
                  ? 'border-[var(--pg-border-accent)] bg-[var(--pg-accent-wash)]'
                  : 'border-[var(--pg-border)] bg-[var(--pg-bg-card)] hover:bg-[var(--pg-bg-elevated)]'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-mono font-bold">
                <span className={isAct ? 'text-[var(--pg-accent-amber)]' : 'text-[var(--pg-text-muted)]'}>
                  {meta.short.toUpperCase()}
                </span>
                <span className="text-[var(--pg-text-muted)]">
                  {tierDone}/{tierTotal}
                </span>
              </div>
              <div className="text-xs font-bold mt-1 leading-snug text-[var(--pg-text-main)]">
                {meta.title}
              </div>
            </button>
          );
        })}
      </div>

      {/* Lesson Selector + Interactive Lesson Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Lesson List for Active Tier */}
        <div className="lg:col-span-4 luthier-surface rounded-xl border border-[var(--pg-border)] p-3 space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-[var(--pg-text-muted)] px-1">
            {TIER_METADATA[selectedTier].short} Lessons
          </div>
          {tierLessons.map(lesson => {
            const done = masteryState.completedLessonIds.includes(lesson.id);
            const active = lesson.id === activeLesson.id;
            return (
              <button
                key={lesson.id}
                type="button"
                onClick={() => setSelectedLessonId(lesson.id)}
                className={`w-full text-left rounded-xl border p-3 transition flex items-start gap-2.5 ${
                  active
                    ? 'border-[var(--pg-border-accent)] bg-[var(--pg-accent-wash)]'
                    : 'border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] hover:bg-[var(--pg-bg-elevated)]'
                }`}
              >
                {done ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <Circle className="w-4 h-4 text-[var(--pg-text-muted)] shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="text-xs font-bold text-[var(--pg-text-main)]">{lesson.title}</div>
                  <div className="text-[11px] text-[var(--pg-text-muted)] mt-0.5">{lesson.subtitle}</div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right: Mini-Lecture + Source Citations + Steel Bridge Note */}
        <div className="lg:col-span-8 luthier-surface rounded-xl border border-[var(--pg-border)] p-4 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--pg-border)] pb-3">
            <div>
              <div className="text-[11px] font-mono font-bold text-[var(--pg-accent-amber)]">
                {TIER_METADATA[selectedTier].short.toUpperCase()} · LECTURE & WORKSHOP
              </div>
              <h2 className="text-base font-bold mt-0.5">{activeLesson.title}</h2>
              <p className="text-xs text-[var(--pg-text-muted)]">{activeLesson.subtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => onToggleLessonComplete(activeLesson.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border inline-flex items-center gap-1.5 ${
                isCompleted
                  ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                  : 'bg-[var(--pg-bg-recessed)] border-[var(--pg-border)] text-[var(--pg-text-main)]'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {isCompleted ? 'Completed' : 'Mark Complete'}
            </button>
          </div>

          <ul className="space-y-2">
            {activeLesson.keyTakeaways.map((pt, idx) => (
              <li key={idx} className="text-xs leading-relaxed flex items-start gap-2">
                <span className="font-mono font-bold text-[var(--pg-accent-amber)] mt-0.5">
                  0{idx + 1}
                </span>
                <span>{pt}</span>
              </li>
            ))}
          </ul>

          <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-xs">
            <div className="font-bold text-amber-300 flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5" /> On Your Pedal Steel (E9 / C6 / U12)
            </div>
            <p className="text-[11px] text-[var(--pg-text-main)] mt-1 leading-relaxed">
              {activeLesson.steelBridgeNote}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-[var(--pg-text-muted)]">
              <BookMarked className="w-3.5 h-3.5" />
              <span className="font-semibold">Theory Reference Sources:</span>
              {activeLesson.sourceCitations.map(cite => (
                <span
                  key={cite}
                  className="px-2 py-0.5 rounded bg-[var(--pg-bg-recessed)] border border-[var(--pg-border)]"
                >
                  {cite}
                </span>
              ))}
            </div>
            <button
              type="button"
              onClick={() => labsAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
              className="px-2.5 py-1.5 rounded-lg text-xs font-bold border border-[var(--pg-border-accent)] bg-[var(--pg-accent-wash)] text-[var(--pg-accent-amber)] hover:brightness-110 shrink-0"
            >
              Jump to Interactive Lab ↓
            </button>
          </div>
        </div>
      </div>

      {/* Tier-Specific Interactive Laboratories */}
      <div ref={labsAnchorRef} className="scroll-mt-20">
      {selectedTier === 1 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Tier 1A: Harmonic Series & Sweetened Acoustics */}
          <div className={`luthier-surface rounded-xl border p-4 space-y-3 ${
            activeLesson.interactiveLabId === 'tier1_acoustics'
              ? 'border-[var(--pg-border-accent)] ring-1 ring-[var(--pg-accent-amber)]'
              : 'border-[var(--pg-border)]'
          }`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold">Harmonic Series & Sweetened Acoustics Lab</h3>
                <p className="text-[11px] text-[var(--pg-text-muted)]">
                  Click any partial (1–16) to compare Pure Ratio Hz vs. 12-TET Equal Temperament
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <select
                  aria-label="Fundamental Pitch"
                  value={fundMidi}
                  onChange={e => setFundMidi(Number(e.target.value))}
                  className="text-xs px-2 py-1 rounded bg-[var(--pg-bg-recessed)] border border-[var(--pg-border)]"
                >
                  {FUNDAMENTALS.map(f => (
                    <option key={f.midi} value={f.midi}>
                      {f.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setTemperament(t => (t === 'pure' ? 'equal' : 'pure'))}
                  className={`px-2.5 py-1 rounded text-xs font-bold border ${
                    temperament === 'pure'
                      ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                      : 'bg-sky-500/20 border-sky-500/40 text-sky-300'
                  }`}
                >
                  {temperament === 'pure' ? 'Pure JI Ratios' : '12-TET Equal'}
                </button>
                {onOpenSweetenedTuner && (
                  <button
                    type="button"
                    onClick={onOpenSweetenedTuner}
                    className="px-2.5 py-1 rounded text-xs font-bold border border-amber-400/50 bg-amber-500/15 text-amber-200 inline-flex items-center gap-1"
                  >
                    <Gauge className="w-3.5 h-3.5" /> Live JI Tuner
                  </button>
                )}
              </div>
            </div>

            <div className="conservatory-scroll grid grid-cols-2 sm:grid-cols-4 gap-1.5 max-h-[270px] overflow-y-auto pr-1">
              {partials.map(p => (
                <button
                  key={p.partialNumber}
                  type="button"
                  onClick={() => auditionPartial(p)}
                  className="rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] hover:bg-[var(--pg-bg-elevated)] p-2 text-left text-[11px] transition"
                >
                  <div className="flex items-center justify-between font-mono font-bold">
                    <span className="text-[var(--pg-accent-amber)]">#{p.partialNumber} ({p.ratioLabel})</span>
                    <span>{formatSpelledPitch(p.spelledPitch, 'unicode', true)}</span>
                  </div>
                  <div className="text-[10px] text-[var(--pg-text-muted)] mt-0.5 truncate">
                    {p.intervalLabel}
                  </div>
                  <div className="text-[10px] font-mono text-emerald-300 mt-0.5">
                    {p.centsDeviation >= 0 ? `+${p.centsDeviation}` : p.centsDeviation}¢ · {p.frequencyHz}Hz
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Tier 1B: Strict Enharmonic Spelling, Relative/Parallel & Interval Inversion */}
          <div className={`luthier-surface rounded-xl border p-4 space-y-4 ${
            activeLesson.interactiveLabId === 'tier1_enharmonics'
              ? 'border-[var(--pg-border-accent)] ring-1 ring-[var(--pg-accent-amber)]'
              : 'border-[var(--pg-border)]'
          }`}>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold">Strict Enharmonic Spelling Drill ({activeKey})</h3>
                <button
                  type="button"
                  onClick={() => {
                    setEnhVariantIdx(v => v + 1);
                    setEnhSelectedAnswer(null);
                  }}
                  className="text-xs font-semibold text-[var(--pg-accent-amber)] hover:underline"
                >
                  Next Example →
                </button>
              </div>
              <p className="text-xs text-[var(--pg-text-muted)]">{enhChallenge.prompt}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {enhAllOptions.map((opt, idx) => {
                  const joined = opt.join(' – ');
                  const isExpected = joined === enhChallenge.expectedNotes.join(' – ');
                  const isPicked = enhSelectedAnswer === joined;
                  let cls = 'border-[var(--pg-border)] bg-[var(--pg-bg-recessed)]';
                  if (enhSelectedAnswer) {
                    if (isExpected) cls = 'border-emerald-500 bg-emerald-500/20 text-emerald-200';
                    else if (isPicked) cls = 'border-rose-500 bg-rose-500/20 text-rose-200';
                  }
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        const alreadyPicked = enhSelectedAnswer !== null;
                        setEnhSelectedAnswer(joined);
                        if (!alreadyPicked) {
                          onRecordAttempt({
                            conceptId: 'tier_1_enharmonics',
                            tier: 1,
                            keyCenter: activeKey,
                            isCorrect: isExpected
                          });
                        }
                      }}
                      className={`rounded-lg border p-2.5 text-xs font-mono font-bold text-left transition ${cls}`}
                    >
                      {joined}
                    </button>
                  );
                })}
              </div>
              {enhSelectedAnswer && (
                <div className="rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-elevated)] p-2.5 text-[11px] leading-relaxed">
                  {enhChallenge.explanation}
                </div>
              )}
            </div>

            <div className="border-t border-[var(--pg-border)] pt-3 space-y-2">
              <div className="text-xs font-bold">Interval Inversion & Compound Extension Explorer</div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <input
                  aria-label="Root Pitch"
                  value={ivRoot}
                  onChange={e => setIvRoot(e.target.value)}
                  className="w-16 px-2 py-1 rounded bg-[var(--pg-bg-recessed)] border border-[var(--pg-border)] font-mono"
                />
                <span>→</span>
                <input
                  aria-label="Target Pitch"
                  value={ivTarget}
                  onChange={e => setIvTarget(e.target.value)}
                  className="w-16 px-2 py-1 rounded bg-[var(--pg-bg-recessed)] border border-[var(--pg-border)] font-mono"
                />
                <span className="font-mono text-[var(--pg-accent-amber)]">
                  Simple: {ivSummary.simple.shortName} · Inv: {ivSummary.inversion.shortName} · Comp: {ivSummary.compound.shortName}
                </span>
              </div>
            </div>

            <div className="border-t border-[var(--pg-border)] pt-3 space-y-2">
              <div className="text-xs font-bold">Relative vs. Parallel Keys Comparator ({activeKey})</div>
              <div className="grid grid-cols-3 gap-2 text-[11px]">
                {[
                  { tag: 'Tonic Major', label: relParKeys.maj.label, fifths: relParKeys.maj.fifths, root: relParKeys.maj.tonic, qual: 'M' },
                  { tag: 'Relative Minor', label: relParKeys.rel.label, fifths: relParKeys.rel.fifths, root: relParKeys.rel.tonic, qual: 'm' },
                  { tag: 'Parallel Minor', label: relParKeys.par.label, fifths: relParKeys.par.fifths, root: relParKeys.par.tonic, qual: 'm' }
                ].map(item => (
                  <button
                    key={item.tag}
                    type="button"
                    onClick={() => {
                      const chord = spellChordStrict(
                        formatSpelledPitch({ ...item.root, octave: 4 }, 'ascii', false),
                        item.qual,
                        4
                      );
                      chord.forEach((p, idx) =>
                        soundEngine.playNote(new Note(spelledPitchToMidi(p)), {
                          delay: idx * 0.04,
                          duration: 0.95,
                          timbreOverride: 'grand_piano'
                        })
                      );
                    }}
                    className="rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] hover:bg-[var(--pg-bg-elevated)] p-2 text-left"
                  >
                    <div className="text-[10px] text-[var(--pg-text-muted)]">{item.tag}</div>
                    <div className="font-bold text-[var(--pg-accent-amber)]">{item.label}</div>
                    <div className="text-[10px] font-mono text-[var(--pg-text-muted)]">
                      {Math.abs(item.fifths)} {item.fifths >= 0 ? '♯' : '♭'} · Click to hear
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Tier 1C: Rhythm, Meter & Gestalt Pulse Lab (THEO 101 Unit 2) */}
          <div className="lg:col-span-2 luthier-surface rounded-xl border border-[var(--pg-border)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold">Rhythm, Meter &amp; Gestalt Grouping Lab (THEO 101 · Unit 2)</h3>
                <p className="text-[11px] text-[var(--pg-text-muted)]">
                  Explore simple, compound &amp; asymmetric additive meters, tap-test your rhythmic pocket, and compute metric modulations.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Meter Profile"
                  value={meterId}
                  onChange={e => {
                    setMeterId(e.target.value);
                    setTapTimestamps([]);
                    setActiveBeatIdx(0);
                  }}
                  className="text-xs px-2.5 py-1.5 rounded-lg bg-[var(--pg-bg-recessed)] border border-[var(--pg-border)]"
                >
                  {METER_SIGNATURES_CATALOG.map(m => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
                <label className="text-xs flex items-center gap-1.5 font-mono">
                  <span>{meterBpm} BPM</span>
                  <input
                    type="range"
                    min={60}
                    max={160}
                    value={meterBpm}
                    onChange={e => setMeterBpm(Number(e.target.value))}
                    className="w-24 accent-[var(--pg-accent-amber)]"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => setMeterPlaying(p => !p)}
                  className="luthier-btn-primary px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1"
                >
                  {meterPlaying ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {meterPlaying ? 'Stop Pulse' : 'Play Meter'}
                </button>
              </div>
            </div>

            {/* Visual Beat LED Strip */}
            <div className="flex flex-wrap items-center gap-1.5">
              {selectedMeter.accentPattern.map((accent, idx) => {
                const isNow = meterPlaying && activeBeatIdx === idx;
                return (
                  <div
                    key={idx}
                    className={`min-w-[34px] px-2 py-2 rounded-lg border text-center font-mono text-xs font-bold transition ${
                      isNow
                        ? 'border-[var(--pg-border-accent)] bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] scale-105'
                        : accent === 'strong'
                        ? 'border-amber-500/40 bg-amber-500/15 text-amber-200'
                        : accent === 'medium'
                        ? 'border-sky-500/30 bg-sky-500/10 text-sky-200'
                        : 'border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] text-[var(--pg-text-muted)]'
                    }`}
                  >
                    {idx + 1}
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3 space-y-1">
                <div className="font-bold text-[var(--pg-accent-amber)]">Gestalt Grouping Analysis</div>
                <div>{gestaltAnalysis.summary}</div>
                <div className="text-[11px] text-[var(--pg-text-muted)]">{selectedMeter.pedalSteelTip}</div>
              </div>

              <div className="rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold">Pocket Tap Check</span>
                  {tapTimestamps.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setTapTimestamps([])}
                      className="text-[11px] text-[var(--pg-accent-amber)] hover:underline"
                    >
                      Reset
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setTapTimestamps(prev => [...prev.slice(-15), performance.now()])}
                  className="w-full min-h-[40px] rounded-lg border border-[var(--pg-border-accent)] bg-[var(--pg-accent-wash)] font-bold text-xs"
                >
                  Tap on Every Subdivision ({tapTimestamps.length} taps)
                </button>
                {tapReport && (
                  <div className="text-[11px] font-mono">
                    Pocket: <strong>{tapReport.accuracyPct}%</strong> ({tapReport.tendency.replace('_', ' ')},{' '}
                    {tapReport.meanErrorMs >= 0 ? `+${tapReport.meanErrorMs}` : tapReport.meanErrorMs}ms)
                  </div>
                )}
              </div>

              <div className="rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3 space-y-1.5">
                <div className="font-bold">Carter Metric Modulation Bridge</div>
                <div className="flex items-center gap-1.5 text-[11px]">
                  <select
                    aria-label="Old Beat Subdivisions"
                    value={modOldUnits}
                    onChange={e => setModOldUnits(Number(e.target.value))}
                    className="px-2 py-1 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)]"
                  >
                    <option value={2}>Duplet (2)</option>
                    <option value={3}>Triplet / Dotted (3)</option>
                    <option value={4}>Sixteenth (4)</option>
                  </select>
                  <span>→</span>
                  <select
                    aria-label="New Beat Subdivisions"
                    value={modNewUnits}
                    onChange={e => setModNewUnits(Number(e.target.value))}
                    className="px-2 py-1 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)]"
                  >
                    <option value={2}>New Half (2)</option>
                    <option value={3}>New Triplet (3)</option>
                    <option value={4}>New Quarter (4)</option>
                  </select>
                </div>
                <div className="font-mono text-xs text-emerald-300 font-bold">
                  {meterBpm} BPM → {computeMetricModulationBpm(meterBpm, modOldUnits, modNewUnits)} BPM
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {selectedTier === 2 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Tier 2A: A/B Chord-Scale Color Lab */}
          <div className={`luthier-surface rounded-xl border p-4 space-y-3 ${
            activeLesson.interactiveLabId === 'tier2_chord_scale'
              ? 'border-[var(--pg-border-accent)] ring-1 ring-[var(--pg-accent-amber)]'
              : 'border-[var(--pg-border)]'
          }`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold">A/B Chord-Scale Color Lab ({transposedScenario.chordRoot}{transposedScenario.chordQuality})</h3>
              <select
                aria-label="Chord Scale Scenario"
                value={scenarioIdx}
                onChange={e => setScenarioIdx(Number(e.target.value))}
                className="text-xs px-2 py-1 rounded bg-[var(--pg-bg-recessed)] border border-[var(--pg-border)]"
              >
                {CHORD_SCALE_AB_SCENARIOS.map((sc, idx) => (
                  <option key={sc.id} value={idx}>
                    {sc.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              {transposedScenario.options.map(opt => (
                <div
                  key={opt.id}
                  className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[var(--pg-accent-amber)]">
                      {transposedScenario.chordRoot} {opt.name.replace(/^[A-G][#b♯♭]?\s+/, '')}
                    </span>
                    <button
                      type="button"
                      onClick={() => auditionScaleOverChord(opt.intervals, transposedScenario.chordMidis)}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] inline-flex items-center gap-1"
                    >
                      <Volume2 className="w-3 h-3" /> Hear A/B
                    </button>
                  </div>
                  <div className="text-[11px] font-mono">
                    Degrees: {opt.scaleDegrees.join(' · ')}
                  </div>
                  <div className="text-[11px] text-emerald-300">
                    Color Tones: {opt.colorTones.join(', ')}
                  </div>
                  <div className="text-[11px] text-amber-300">
                    Avoid: {opt.avoidNotes.join(', ')}
                  </div>
                  <p className="text-[11px] text-[var(--pg-text-muted)]">{opt.characterNote}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Tier 2B: Modulatory Pivot Matrix & Chromatic Demos */}
          <div className={`luthier-surface rounded-xl border p-4 space-y-3 ${
            activeLesson.interactiveLabId === 'tier2_pivots'
              ? 'border-[var(--pg-border-accent)] ring-1 ring-[var(--pg-accent-amber)]'
              : 'border-[var(--pg-border)]'
          }`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold">Modulatory Pivot Ambiguity Matrix</h3>
                <p className="text-[11px] text-[var(--pg-text-muted)]">
                  See every parent key where a single triad functions natively as a pivot
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <select
                  aria-label="Pivot Root"
                  value={pivotRoot}
                  onChange={e => setPivotRoot(e.target.value)}
                  className="text-xs px-2 py-1 rounded bg-[var(--pg-bg-recessed)] border border-[var(--pg-border)]"
                >
                  {['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'].map(r => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Pivot Quality"
                  value={pivotQuality}
                  onChange={e => setPivotQuality(e.target.value as 'M' | 'm' | 'dim')}
                  className="text-xs px-2 py-1 rounded bg-[var(--pg-bg-recessed)] border border-[var(--pg-border)]"
                >
                  <option value="M">Major</option>
                  <option value="m">Minor</option>
                  <option value="dim">Diminished</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-[190px] overflow-y-auto">
              {pivotRows.map((row, idx) => (
                <div
                  key={`${row.parentKeyLabel}-${row.romanNumeral}-${idx}`}
                  className="rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-2 text-[11px]"
                >
                  <div className="font-bold text-[var(--pg-accent-amber)] font-mono">
                    {row.romanNumeral} in {row.parentKeyLabel}
                  </div>
                  <div className="text-[10px] text-[var(--pg-text-muted)]">{row.functionGroup}</div>
                </div>
              ))}
            </div>

            <div className="border-t border-[var(--pg-border)] pt-3 space-y-2">
              <div className="text-xs font-bold">Launch Chromatic Function Study in {activeKey}</div>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { kind: 'secondary_dominant', label: 'Secondary V6/5/V' },
                    { kind: 'modal_mixture', label: 'Modal Mixture (iv)' },
                    { kind: 'tritone_sub', label: 'Tritone Sub (♭II7)' }
                  ] as const
                ).map(item => {
                  const demoScore = buildChromaticFunctionDemo(activeKey, item.kind);
                  return (
                  <button
                    key={item.kind}
                    type="button"
                    {...conceptToContextAttrs({
                      kind: 'progression',
                      title: `${item.label} (${activeKey})`,
                      root: activeKey,
                      keyCenter: activeKey,
                      satbScore: demoScore,
                      sourceLabel: 'Curriculum Chromatic Study'
                    })}
                    onClick={() => onOpenScoreInSatbStudio(demoScore)}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] hover:bg-[var(--pg-bg-elevated)] inline-flex items-center gap-1"
                  >
                    <Music className="w-3.5 h-3.5 text-sky-400" />
                    {item.label}
                  </button>
                  );
                })}
                <ConceptSendMenu
                  compact
                  payload={{
                    kind: 'progression',
                    title: `Chromatic Function Study (${activeKey})`,
                    root: activeKey,
                    keyCenter: activeKey,
                    satbScore: buildChromaticFunctionDemo(activeKey, 'secondary_dominant'),
                    sourceLabel: 'Curriculum Chromatic Study'
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {selectedTier === 3 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Tier 3A: Procedural Species Counterpoint Studio Launcher */}
          <div className={`luthier-surface rounded-xl border p-4 space-y-3 ${
            activeLesson.interactiveLabId === 'tier3_species'
              ? 'border-[var(--pg-border-accent)] ring-1 ring-[var(--pg-accent-amber)]'
              : 'border-[var(--pg-border)]'
          }`}>
            <h3 className="text-sm font-bold flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-400" />
              GTTM Species Counterpoint Workshop ({activeKey})
            </h3>
            <p className="text-xs text-[var(--pg-text-muted)] leading-relaxed">
              Generate a fresh cantus firmus in {activeKey} with locked Bass voice and a verified clean model realization, then compose your upper counterpoint on the engraved Grand Staff.
            </p>
            <div className="flex flex-wrap gap-2">
              <select
                aria-label="Counterpoint Mode"
                value={cfMode}
                onChange={e => setCfMode(e.target.value as 'major' | 'minor')}
                className="text-xs px-2.5 py-1.5 rounded-lg bg-[var(--pg-bg-recessed)] border border-[var(--pg-border)]"
              >
                <option value="major">Major</option>
                <option value="minor">Minor</option>
              </select>
              <select
                aria-label="Counterpoint Species"
                value={cfSpecies}
                onChange={e => setCfSpecies(e.target.value as typeof cfSpecies)}
                className="text-xs px-2.5 py-1.5 rounded-lg bg-[var(--pg-bg-recessed)] border border-[var(--pg-border)]"
              >
                <option value="species_1">1st Species (Note vs Note)</option>
                <option value="species_2">2nd Species (2:1 Passing)</option>
                <option value="species_3">3rd Species (4:1 Diminutions)</option>
                <option value="species_4">4th Species (Syncopated Suspensions)</option>
                <option value="species_free">Free Two-Voice Counterpoint</option>
              </select>
              <button
                type="button"
                onClick={() => {
                  const score = generateCantusFirmusScore(activeKey, cfMode, cfSpecies, cfSeed);
                  setCfSeed(s => s + 1);
                  onOpenScoreInSatbStudio(score);
                }}
                className="luthier-btn-primary px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1"
              >
                Generate & Open in Studio <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Tier 3B: Guide-Tone Pathfinding & Pedal Steel Pivot */}
          <div className={`luthier-surface rounded-xl border p-4 space-y-3 ${
            activeLesson.interactiveLabId === 'tier3_guide_tones'
              ? 'border-[var(--pg-border-accent)] ring-1 ring-[var(--pg-accent-amber)]'
              : 'border-[var(--pg-border)]'
          }`}>
            <h3 className="text-sm font-bold">Guide-Tone (3rd ↔ 7th) Pathfinding ({activeKey})</h3>
            <p className="text-xs text-[var(--pg-text-muted)] leading-relaxed">
              Trace smooth 3rd↔7th linear threads through harmonic cycles on the engraved staff or map them directly to stationary-bar E9/C6 pedal pivots.
            </p>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { kind: 'ii_V_I', label: 'ii7 – V7 – IMaj7' },
                  { kind: 'turnaround_I_vi_ii_V', label: 'I – vi – ii – V' },
                  { kind: 'tritone_sub_ii_bII_I', label: 'ii7 – ♭II7 – IMaj7' }
                ] as const
              ).map(item => (
                <button
                  key={item.kind}
                  type="button"
                  onClick={() => onOpenScoreInSatbStudio(generateGuideTonePathScore(activeKey, item.kind))}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] hover:bg-[var(--pg-bg-elevated)]"
                >
                  Open {item.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  const gt = generateGuideTonePathScore(activeKey, 'ii_V_I');
                  onDemonstrateVoicesOnSteel({
                    S: gt.voices.S[0]?.pitch || null,
                    T: gt.voices.T[0]?.pitch || null,
                    B: gt.voices.B[0]?.pitch || null
                  });
                  const midis = [gt.voices.B[0]?.pitch, gt.voices.T[0]?.pitch, gt.voices.S[0]?.pitch]
                    .filter((p): p is SpelledPitch => Boolean(p))
                    .map(spelledPitchToMidi);
                  if (midis.length) {
                    bus.projectConceptToDock({
                      kind: 'chord',
                      title: `ii7 Guide Tones (${activeKey})`,
                      root: activeKey,
                      keyCenter: activeKey,
                      midis
                    });
                  }
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500/20 border border-amber-400/40 text-amber-200"
              >
                View ii7 Guide Tones on Pedal Steel
              </button>
              <ConceptSendMenu
                compact
                payload={{
                  kind: 'progression',
                  title: `ii7 – V7 – IMaj7 Guide Tones (${activeKey})`,
                  root: activeKey,
                  keyCenter: activeKey,
                  satbScore: generateGuideTonePathScore(activeKey, 'ii_V_I'),
                  sourceLabel: 'Curriculum Guide-Tone Lab'
                }}
              />
            </div>
          </div>
        </div>
      )}

      {(selectedTier === 3 || selectedTier === 4) && (
        <Suspense
          fallback={
            <div className="luthier-surface rounded-xl border border-[var(--pg-border)] p-4 text-xs text-[var(--pg-text-muted)]">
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

      {selectedTier >= 4 && (
        <div className="luthier-surface rounded-xl border border-[var(--pg-border)] p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold">
              Launch {TIER_METADATA[selectedTier].short} Interactive Workbench
            </h3>
            <p className="text-xs text-[var(--pg-text-muted)]">
              {TIER_METADATA[selectedTier].focus}
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onNavigateTab(selectedTier === 4 ? 'satb_studio' : selectedTier === 5 ? 'form_lab' : 'ear_lab')
            }
            className="luthier-btn-primary px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5"
          >
            Open {selectedTier === 4 ? '4-Part SATB Studio' : selectedTier === 5 ? 'Reduction & Form Lab' : 'Book-Closed Ear Lab'}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
      </div>
    </div>
  );
};
