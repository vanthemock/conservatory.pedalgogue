// ============================================================================
// PEDALGOGUE CONSERVATORY — TIER 2 CHROMATIC, FORM, JAZZ & DROP-IN WORKBENCH
//   1. Augmented 6ths, Enharmonic Pivots & Schoenberg Chart of Regions
//   2. Caplin Syntax Timeline, Belkin SVG Intensity Curve, Modal Gravity,
//      Triad Pairs / Slonimsky & Dobbins 2–5 Horn Linear Arranger
//   3. Drop-In Form Recovery Mute-Blackouts & Bergonzi Vol. 4 Odd Groupings
// ============================================================================

import React, { useEffect, useMemo, useState } from 'react';
import { Eye, EyeOff, Music, Play, Sliders, Square, Volume2 } from 'lucide-react';
import { CurriculumTierId } from '../masteryLedger';
import { SatbScore, SatbVoiceId } from '../../theory/satbScoreModel';
import {
  formatSpelledPitch,
  getKeySignature,
  NATURAL_PC,
  SpelledPitch,
  spelledPitchToMidi,
  spellChordStrict
} from '../../theory/spelledPitch';
import {
  analyzeModalGravity,
  buildAugmentedSixthResolution,
  buildBergonziOddGrouping,
  buildDobbinsHornVoicing,
  buildDropInBlackoutSchedule,
  buildEnharmonicPivotDemo,
  buildTriadPairAndPolychord,
  CAPLIN_FORM_ARCHETYPES,
  CaplinArchetypeId,
  ChromaticResolutionKind,
  computeSchoenbergRegionMap,
  DropInFormId,
  evaluateBelkinCurveBalance,
  ModalGravityMode,
  SchoenbergDistanceClass,
  TriadPairKind
} from '../../theory/chromaticAndFormEngine';
import { soundEngine } from '../../services/soundEngine';
import { Note } from '../../utils/musicTheory';
import { ConservatoryMusicalFigure } from './ConservatoryMusicalFigure';
import { ConceptSendMenu } from './ConceptSendMenu';
import { conceptToContextAttrs, useConservatoryStudioBus } from '../conservatoryConceptBus';

interface Tier2ChromaticFormAndJazzLabProps {
  activeKey: string;
  onOpenScoreInSatbStudio?: (score: SatbScore) => void;
  onDemonstrateVoicesOnSteel: (voices: Partial<Record<SatbVoiceId, SpelledPitch | null>>) => void;
  onRecordAttempt: (params: {
    conceptId: string;
    tier: CurriculumTierId;
    keyCenter: string;
    isCorrect: boolean;
  }) => void;
}

type Tier2SubTab = 'chromatic_regions' | 'form_dobbins' | 'dropin_vol4';

const DISTANCE_COLORS: Record<SchoenbergDistanceClass, string> = {
  direct_close: 'border-emerald-500/50 bg-emerald-500/15 text-emerald-200',
  indirect_close: 'border-sky-500/40 bg-sky-500/15 text-sky-200',
  indirect: 'border-amber-500/40 bg-amber-500/15 text-amber-200',
  indirect_remote: 'border-orange-500/40 bg-orange-500/15 text-orange-200',
  distant: 'border-rose-500/40 bg-rose-500/15 text-rose-200'
};

export const Tier2ChromaticFormAndJazzLab: React.FC<Tier2ChromaticFormAndJazzLabProps> = ({
  activeKey,
  onOpenScoreInSatbStudio,
  onDemonstrateVoicesOnSteel,
  onRecordAttempt
}) => {
  const bus = useConservatoryStudioBus();
  const [subTab, setSubTab] = useState<Tier2SubTab>('chromatic_regions');

  // Sub-tab 1: Augmented 6th, Pivots, Regions
  const [augKind, setAugKind] = useState<ChromaticResolutionKind>('Ger+6');
  const [pivotKind, setPivotKind] = useState<'ger6_to_v7' | 'dim7_4way'>('ger6_to_v7');
  const [selectedRegionSym, setSelectedRegionSym] = useState<string>('T');

  // Sub-tab 2: Caplin / Belkin / Dobbins / Triad Pairs / Modal Gravity
  const [caplinId, setCaplinId] = useState<CaplinArchetypeId>('sentence');
  const [hornQuality, setHornQuality] = useState<'maj9' | 'm11' | '13' | '7alt'>('13');
  const [hornCount, setHornCount] = useState<2 | 3 | 4 | 5>(5);
  const [triadPairKind, setTriadPairKind] = useState<TriadPairKind>('lydian_I_II');
  const [gravityMode, setGravityMode] = useState<ModalGravityMode>('dorian');
  const [includeColorTone, setIncludeColorTone] = useState(true);

  // Sub-tab 3: Drop-In Blackout + Bergonzi Vol. 4
  const [dropInFormId, setDropInFormId] = useState<DropInFormId>('12_bar_blues');
  const [blackoutStartBar, setBlackoutStartBar] = useState(5);
  const [blackoutLen, setBlackoutLen] = useState(4);
  const [blackoutRunning, setBlackoutRunning] = useState(false);
  const [currentBar, setCurrentBar] = useState<number>(1);
  const [blindBars, setBlindBars] = useState(false);
  const [oddGrouping, setOddGrouping] = useState<3 | 5 | 7>(5);

  const augResult = useMemo(
    () => buildAugmentedSixthResolution(activeKey, augKind),
    [activeKey, augKind]
  );

  const pivotDemo = useMemo(
    () => buildEnharmonicPivotDemo(activeKey, pivotKind),
    [activeKey, pivotKind]
  );

  const regionMap = useMemo(() => computeSchoenbergRegionMap(activeKey), [activeKey]);
  const selectedRegion = regionMap.find(r => r.symbol === selectedRegionSym) || regionMap[0];

  const caplinSpec = useMemo(
    () => CAPLIN_FORM_ARCHETYPES.find(c => c.id === caplinId) || CAPLIN_FORM_ARCHETYPES[0],
    [caplinId]
  );
  const belkinEval = useMemo(
    () => evaluateBelkinCurveBalance(caplinSpec.tensionPoints),
    [caplinSpec]
  );

  const dobbins = useMemo(
    () => buildDobbinsHornVoicing(activeKey, hornQuality, hornCount),
    [activeKey, hornQuality, hornCount]
  );

  const triadPair = useMemo(
    () => buildTriadPairAndPolychord(activeKey, triadPairKind),
    [activeKey, triadPairKind]
  );

  const gravityAudit = useMemo(() => {
    const ks = getKeySignature(activeKey, 'major');
    const tonicPc = ((NATURAL_PC[ks.tonic.letter] + ks.tonic.alter) % 12 + 12) % 12;
    const baseOffsets: Record<ModalGravityMode, number[]> = {
      dorian: [0, 3, 7, 10],
      phrygian: [0, 3, 7, 10],
      lydian: [0, 4, 7, 11],
      mixolydian: [0, 4, 7],
      aeolian: [0, 3, 7, 10]
    };
    const charOffsets: Record<ModalGravityMode, number> = {
      dorian: 9,
      phrygian: 1,
      lydian: 6,
      mixolydian: 10,
      aeolian: 8
    };
    const pcs = baseOffsets[gravityMode].map(o => (tonicPc + o) % 12);
    if (includeColorTone) pcs.push((tonicPc + charOffsets[gravityMode]) % 12);
    return analyzeModalGravity(gravityMode, pcs, tonicPc);
  }, [activeKey, gravityMode, includeColorTone]);

  const dropInSchedule = useMemo(
    () => buildDropInBlackoutSchedule(dropInFormId, activeKey, blackoutStartBar, blackoutLen),
    [dropInFormId, activeKey, blackoutStartBar, blackoutLen]
  );

  const bergonziOdd = useMemo(() => buildBergonziOddGrouping(oddGrouping, 16), [oddGrouping]);

  // Real-time Drop-In Form Blackout Scheduler (1200ms per bar for crisp practice pacing)
  useEffect(() => {
    if (!blackoutRunning) return;
    let barIdx = 0;
    soundEngine.init();

    const triggerBar = (idx: number) => {
      const barObj = dropInSchedule.bars[idx];
      setCurrentBar(barObj.bar);
      if (!barObj.isMuted) {
        barObj.midis.forEach((m, vIdx) => {
          soundEngine.playNote(new Note(m), {
            duration: 1.05,
            timbreOverride: vIdx === 0 ? 'acoustic_guitar' : 'rhodes',
            ignoreSatbMixer: true
          });
        });
      }
    };

    triggerBar(0);
    const id = window.setInterval(() => {
      barIdx = (barIdx + 1) % dropInSchedule.bars.length;
      triggerBar(barIdx);
    }, 1200);

    return () => window.clearInterval(id);
  }, [blackoutRunning, dropInSchedule]);

  const playScorePreview = (score: SatbScore) => {
    soundEngine.init();
    const start = soundEngine.getCurrentAudioTime() + 0.04;
    const len = Math.max(score.voices.B.length, score.voices.S.length);
    for (let i = 0; i < len; i++) {
      (['B', 'T', 'A', 'S'] as const).forEach(v => {
        const ev = score.voices[v][i];
        if (ev?.pitch) {
          soundEngine.playNote(new Note(spelledPitchToMidi(ev.pitch)), {
            audioTime: start + i * 0.78,
            duration: 0.72,
            timbreOverride: 'grand_piano',
            ignoreSatbMixer: true
          });
        }
      });
    }
  };

  return (
    <div className="luthier-surface rounded-2xl border border-[var(--pg-border)] p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--pg-border)] pb-3">
        <div>
          <div className="text-[11px] font-mono font-bold text-[var(--pg-accent-amber)]">
            THEO 301–303 &amp; AURL 301–302 · CHROMATIC, FORM &amp; LINEAR JAZZ WORKBENCH
          </div>
          <h2 className="text-base font-bold">
            Augmented 6ths, Regions, Caplin/Belkin, Dobbins Horns &amp; Drop-In ({activeKey})
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'chromatic_regions', label: 'Chromatic & Regions' },
              { id: 'form_dobbins', label: 'Caplin, Belkin & Dobbins' },
              { id: 'dropin_vol4', label: 'Drop-In & Vol. 4 Rhythm' }
            ] as const
          ).map(t => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                subTab === t.id
                  ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent'
                  : 'bg-[var(--pg-bg-recessed)] border-[var(--pg-border)] text-[var(--pg-text-main)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* 1. AUGMENTED 6THS, ENHARMONIC PIVOTS & SCHOENBERG REGIONS */}
      {subTab === 'chromatic_regions' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Augmented 6ths + Neapolitan */}
            <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3.5 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-bold text-sm">Augmented 6th &amp; Neapolitan Studio</div>
                <select
                  aria-label="Chromatic Pre-Dominant Kind"
                  value={augKind}
                  onChange={e => setAugKind(e.target.value as ChromaticResolutionKind)}
                  className="text-xs px-2.5 py-1.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] font-semibold"
                >
                  <option value="It+6">Italian +6 (It+6 → V → I)</option>
                  <option value="Fr+6">French +6 (Fr+6 → V → I)</option>
                  <option value="Ger+6">German +6 (Ger+6 → I6/4 → V7 → I)</option>
                  <option value="Neapolitan_bII6">Neapolitan ♭II6 → V7 → I</option>
                </select>
              </div>
              <div className="font-semibold text-[var(--pg-accent-amber)]">{augResult.title}</div>
              <p className="text-[11px] text-[var(--pg-text-muted)] leading-relaxed">
                {augResult.explanation}
              </p>
              <div className="text-[11px] text-amber-300">
                <strong>Steel Bridge:</strong> {augResult.pedalSteelBridge}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => playScorePreview(augResult.score)}
                  className="luthier-btn-primary px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1"
                >
                  <Volume2 className="w-3.5 h-3.5" /> Audition Resolution
                </button>
                {onOpenScoreInSatbStudio && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenScoreInSatbStudio(augResult.score);
                      onRecordAttempt({
                        conceptId: `theo_301_${augKind}`,
                        tier: 5,
                        keyCenter: activeKey,
                        isCorrect: true
                      });
                    }}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--pg-border)] bg-[var(--pg-bg-card)] inline-flex items-center gap-1"
                  >
                    <Music className="w-3.5 h-3.5 text-sky-400" /> Edit in SATB Studio
                  </button>
                )}
                <ConceptSendMenu
                  compact
                  payload={{
                    kind: 'progression',
                    title: `${augResult.title} (${activeKey})`,
                    root: activeKey,
                    keyCenter: activeKey,
                    satbScore: augResult.score,
                    sourceLabel: 'Tier 2 Augmented 6th Lab'
                  }}
                />
              </div>
              <ConservatoryMusicalFigure
                title={augResult.title}
                activeKey={activeKey}
                transposeFromC={false}
                chordSteps={augResult.score.voices.B.map((_, i) => ({
                  label: `Ch ${i + 1}`,
                  midis: (['B', 'T', 'A', 'S'] as const)
                    .map(v => augResult.score.voices[v][i]?.pitch)
                    .filter((p): p is SpelledPitch => Boolean(p))
                    .map(spelledPitchToMidi)
                }))}
                conceptPayload={{
                  kind: 'progression',
                  title: `${augResult.title} (${activeKey})`,
                  root: activeKey,
                  keyCenter: activeKey,
                  satbScore: augResult.score,
                  sourceLabel: 'Tier 2 Augmented 6th Lab'
                }}
              />
            </div>

            {/* Enharmonic Pivots */}
            <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3.5 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-bold text-sm">Enharmonic Pivot Modulator</div>
                <select
                  aria-label="Enharmonic Pivot Type"
                  value={pivotKind}
                  onChange={e => setPivotKind(e.target.value as 'ger6_to_v7' | 'dim7_4way')}
                  className="text-xs px-2.5 py-1.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] font-semibold"
                >
                  <option value="ger6_to_v7">Ger+6 ≡ V7/♭II Pivot</option>
                  <option value="dim7_4way">°7 4-Way Symmetrical Pivot</option>
                </select>
              </div>
              <div className="font-semibold text-[var(--pg-accent-amber)]">{pivotDemo.title}</div>
              <p className="text-[11px] text-[var(--pg-text-muted)] leading-relaxed">
                {pivotDemo.explanation}
              </p>
              <div className="text-[11px] text-amber-300">
                <strong>Steel Bridge:</strong> {pivotDemo.pedalSteelBridge}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => playScorePreview(pivotDemo.score)}
                  className="luthier-btn-primary px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1"
                >
                  <Volume2 className="w-3.5 h-3.5" /> Audition Modulation
                </button>
                {onOpenScoreInSatbStudio && (
                  <button
                    type="button"
                    onClick={() => onOpenScoreInSatbStudio(pivotDemo.score)}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--pg-border)] bg-[var(--pg-bg-card)] inline-flex items-center gap-1"
                  >
                    <Music className="w-3.5 h-3.5 text-sky-400" /> Open Pivot Score
                  </button>
                )}
                <ConceptSendMenu
                  compact
                  payload={{
                    kind: 'progression',
                    title: `${pivotDemo.title} (${activeKey})`,
                    root: activeKey,
                    keyCenter: activeKey,
                    satbScore: pivotDemo.score,
                    sourceLabel: 'Tier 2 Enharmonic Pivot Lab'
                  }}
                />
              </div>
              <ConservatoryMusicalFigure
                title={pivotDemo.title}
                activeKey={activeKey}
                transposeFromC={false}
                chordSteps={pivotDemo.score.voices.B.map((_, i) => ({
                  label: `Step ${i + 1}`,
                  midis: (['B', 'T', 'A', 'S'] as const)
                    .map(v => pivotDemo.score.voices[v][i]?.pitch)
                    .filter((p): p is SpelledPitch => Boolean(p))
                    .map(spelledPitchToMidi)
                }))}
                conceptPayload={{
                  kind: 'progression',
                  title: `${pivotDemo.title} (${activeKey})`,
                  root: activeKey,
                  keyCenter: activeKey,
                  satbScore: pivotDemo.score,
                  sourceLabel: 'Tier 2 Enharmonic Pivot Lab'
                }}
              />
            </div>
          </div>

          {/* Schoenberg Chart of Regions */}
          <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold">
                  Schoenberg Chart of the Regions (Monotonicity from {activeKey})
                </h3>
                <p className="text-[11px] text-[var(--pg-text-muted)]">
                  Click any region to hear its triad and inspect harmonic distance + steel pocket cue.
                </p>
              </div>
              <span className="text-[11px] font-mono text-[var(--pg-accent-amber)]">
                Selected: {selectedRegion.symbol} ({selectedRegion.targetKey}) · {selectedRegion.commonTonesWithTonic} common tones
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
              {regionMap.map(reg => {
                const cleanRoot = reg.targetKey.replace(/m$/, '');
                const regionPitches = spellChordStrict(cleanRoot, reg.mode === 'minor' ? 'm' : 'M', 4);
                const regionMidis = regionPitches.map(spelledPitchToMidi);
                const regionPayload = {
                  kind: 'chord' as const,
                  title: `Region ${reg.symbol}: ${reg.label} (${reg.targetKey})`,
                  subtitle: reg.pedalSteelCue,
                  root: cleanRoot,
                  keyCenter: cleanRoot,
                  chordQuality: reg.mode === 'minor' ? 'm' : 'M',
                  chordSymbol: reg.targetKey,
                  midis: regionMidis,
                  sourceLabel: 'Tier 2 Schoenberg Regions'
                };
                return (
                <button
                  key={reg.symbol}
                  type="button"
                  {...conceptToContextAttrs(regionPayload)}
                  onClick={() => {
                    setSelectedRegionSym(reg.symbol);
                    soundEngine.init();
                    regionMidis.forEach((m, idx) => {
                      soundEngine.playNote(new Note(m), {
                        delay: idx * 0.04,
                        duration: 0.9,
                        timbreOverride: 'pedal_steel',
                        ignoreSatbMixer: true
                      });
                    });
                    bus.projectConceptToDock(regionPayload);
                  }}
                  className={`rounded-xl border p-2 text-left transition ${
                    DISTANCE_COLORS[reg.distanceClass]
                  } ${
                    selectedRegionSym === reg.symbol
                      ? 'ring-2 ring-[var(--pg-accent-amber)]'
                      : 'opacity-90 hover:opacity-100'
                  }`}
                >
                  <div className="flex items-center justify-between font-mono text-xs font-bold">
                    <span>{reg.symbol}</span>
                    <span>{reg.targetKey}</span>
                  </div>
                  <div className="text-[10px] truncate opacity-85 mt-0.5">{reg.label}</div>
                </button>
                );
              })}
            </div>

            <div className="rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-card)] p-2.5 text-xs flex flex-wrap items-center justify-between gap-2">
              <span>
                <strong>{selectedRegion.label} ({selectedRegion.targetKey}):</strong>{' '}
                {selectedRegion.pedalSteelCue}
              </span>
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] opacity-80">
                  {selectedRegion.distanceClass.replace('_', ' ')}
                </span>
                <ConceptSendMenu
                  compact
                  payload={{
                    kind: 'chord',
                    title: `Region ${selectedRegion.symbol} (${selectedRegion.targetKey})`,
                    root: selectedRegion.targetKey.replace(/m$/, ''),
                    keyCenter: selectedRegion.targetKey.replace(/m$/, ''),
                    chordQuality: selectedRegion.mode === 'minor' ? 'm' : 'M',
                    chordSymbol: selectedRegion.targetKey,
                    midis: spellChordStrict(
                      selectedRegion.targetKey.replace(/m$/, ''),
                      selectedRegion.mode === 'minor' ? 'm' : 'M',
                      4
                    ).map(spelledPitchToMidi),
                    sourceLabel: 'Tier 2 Schoenberg Regions'
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. CAPLIN, BELKIN CURVE, DOBBINS 2–5 HORNS & MODAL GRAVITY */}
      {subTab === 'form_dobbins' && (
        <div className="space-y-4">
          {/* Caplin Timeline + Belkin Curve */}
          <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-bold text-sm">
                Caplin Formal Syntax &amp; Belkin Psychological Curve
              </div>
              <select
                aria-label="Caplin Archetype"
                value={caplinId}
                onChange={e => setCaplinId(e.target.value as CaplinArchetypeId)}
                className="text-xs px-2.5 py-1.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)]"
              >
                {CAPLIN_FORM_ARCHETYPES.map(a => (
                  <option key={a.id} value={a.id}>
                    {a.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {caplinSpec.sections.map(sec => (
                <div
                  key={sec.label}
                  className="rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-card)] p-2.5 text-[11px]"
                >
                  <div className="font-mono font-bold text-[var(--pg-accent-amber)]">
                    m. {sec.startBar}–{sec.endBar} {sec.cadence ? `· ${sec.cadence}` : ''}
                  </div>
                  <div className="font-bold text-xs">{sec.label}</div>
                  <div className="text-[var(--pg-text-muted)]">{sec.formalFunction}</div>
                </div>
              ))}
            </div>

            {/* Belkin SVG Tension Curve */}
            <div className="rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-card)] p-3 space-y-1.5">
              <svg
                viewBox="0 0 600 110"
                className="w-full h-24 overflow-visible"
                role="img"
                aria-label="Belkin Psychological Intensity Curve"
              >
                <line x1="20" y1="90" x2="580" y2="90" stroke="currentColor" strokeOpacity={0.2} />
                <polyline
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth="3"
                  points={caplinSpec.tensionPoints
                    .map(pt => {
                      const x = 20 + ((pt.bar - 1) / Math.max(1, caplinSpec.totalBars - 1)) * 560;
                      const y = 92 - (pt.intensity / 100) * 76;
                      return `${x},${y}`;
                    })
                    .join(' ')}
                />
                {caplinSpec.tensionPoints.map(pt => {
                  const x = 20 + ((pt.bar - 1) / Math.max(1, caplinSpec.totalBars - 1)) * 560;
                  const y = 92 - (pt.intensity / 100) * 76;
                  return (
                    <g key={`${pt.bar}_${pt.label}`}>
                      <circle cx={x} cy={y} r={4.5} fill="#fbbf24" />
                      <text x={x} y={y - 8} textAnchor="middle" fill="currentColor" fontSize="9">
                        m.{pt.bar} ({pt.intensity}%)
                      </text>
                    </g>
                  );
                })}
              </svg>
              <div className="text-[11px] text-emerald-300">{belkinEval.verdict}</div>
              <div className="text-[11px] text-[var(--pg-text-muted)]">
                <strong>Steel Arranging Cue:</strong> {caplinSpec.pedalSteelArrangingTip}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
            {/* Dobbins 2-5 Horn Voicing Lab */}
            <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-bold text-sm">Bill Dobbins 2–5 Horn Linear Voicings</div>
                <div className="flex items-center gap-1.5">
                  <select
                    aria-label="Horn Chord Quality"
                    value={hornQuality}
                    onChange={e => setHornQuality(e.target.value as 'maj9' | 'm11' | '13' | '7alt')}
                    className="px-2 py-1 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)]"
                  >
                    <option value="maj9">Maj9</option>
                    <option value="m11">m11</option>
                    <option value="13">Dom 13</option>
                    <option value="7alt">7alt</option>
                  </select>
                  <select
                    aria-label="Horn Count"
                    value={hornCount}
                    onChange={e => setHornCount(Number(e.target.value) as 2 | 3 | 4 | 5)}
                    className="px-2 py-1 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)]"
                  >
                    <option value={2}>2 Horns</option>
                    <option value={3}>3 Horns</option>
                    <option value={4}>4 Horns</option>
                    <option value={5}>5 Horns</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                {dobbins.parts.map(pt => (
                  <div
                    key={pt.instrument}
                    className="flex items-center justify-between rounded bg-[var(--pg-bg-card)] px-2.5 py-1.5 border border-[var(--pg-border)] font-mono text-[11px]"
                  >
                    <span>{pt.instrument}</span>
                    <span>
                      <strong>{formatSpelledPitch(pt.pitch, 'unicode', true)}</strong> (deg {pt.chordDegree})
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.init();
                    dobbins.parts.forEach((pt, idx) => {
                      soundEngine.playNote(new Note(pt.midi), {
                        delay: idx * 0.02,
                        duration: 1.3,
                        timbreOverride: 'warm_strings',
                        ignoreSatbMixer: true
                      });
                    });
                  }}
                  className="luthier-btn-primary px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1"
                >
                  <Volume2 className="w-3.5 h-3.5" /> Audition Horn Section
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDemonstrateVoicesOnSteel({
                      S: dobbins.parts[0]?.pitch || null,
                      A: dobbins.parts[1]?.pitch || null,
                      T: dobbins.parts[2]?.pitch || null,
                      B: dobbins.parts[3]?.pitch || dobbins.parts[1]?.pitch || null
                    });
                    bus.projectConceptToDock({
                      kind: 'chord',
                      title: `Dobbins ${hornCount}-Horn ${activeKey}${hornQuality}`,
                      root: activeKey,
                      keyCenter: activeKey,
                      chordQuality: hornQuality,
                      chordSymbol: `${activeKey}${hornQuality}`,
                      midis: dobbins.parts.map(pt => pt.midi),
                      recommendedNeck: 'c6'
                    });
                  }}
                  className="px-3 py-1.5 rounded-lg font-semibold border border-amber-400/40 bg-amber-500/15 text-amber-200 inline-flex items-center gap-1"
                >
                  <Sliders className="w-3.5 h-3.5" /> C6 / U12 Grip
                </button>
                <ConceptSendMenu
                  compact
                  payload={{
                    kind: 'chord',
                    title: `Dobbins ${hornCount}-Horn ${activeKey}${hornQuality}`,
                    root: activeKey,
                    keyCenter: activeKey,
                    chordQuality: hornQuality,
                    chordSymbol: `${activeKey}${hornQuality}`,
                    midis: dobbins.parts.map(pt => pt.midi),
                    recommendedNeck: 'c6',
                    sourceLabel: 'Tier 2 Dobbins Horn Lab'
                  }}
                />
              </div>
              <ConservatoryMusicalFigure
                title={`Dobbins ${hornCount}-Horn ${activeKey}${hornQuality}`}
                activeKey={activeKey}
                transposeFromC={false}
                midis={dobbins.parts.map(pt => pt.midi)}
                conceptPayload={{
                  kind: 'chord',
                  title: `Dobbins ${hornCount}-Horn ${activeKey}${hornQuality}`,
                  root: activeKey,
                  keyCenter: activeKey,
                  chordQuality: hornQuality,
                  chordSymbol: `${activeKey}${hornQuality}`,
                  midis: dobbins.parts.map(pt => pt.midi),
                  recommendedNeck: 'c6',
                  sourceLabel: 'Tier 2 Dobbins Horn Lab'
                }}
              />
              <div className="text-[11px] text-[var(--pg-text-muted)]">{dobbins.c6SteelMapping}</div>
            </div>

            {/* Triad Pairs / Slonimsky + Modal Gravity */}
            <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-bold text-sm">Polychords, Triad Pairs &amp; Slonimsky</div>
                <select
                  aria-label="Triad Pair Kind"
                  value={triadPairKind}
                  onChange={e => setTriadPairKind(e.target.value as TriadPairKind)}
                  className="px-2 py-1 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)]"
                >
                  <option value="lydian_I_II">Lydian Pair (I | II)</option>
                  <option value="dorian_i_II">Dorian Pair (i | II)</option>
                  <option value="mixolydian_I_bVII">Mixolydian Pair (I | ♭VII)</option>
                  <option value="altered_bII_bVI">Altered Pair (♭II | ♭VI)</option>
                  <option value="slonimsky_tritone">Slonimsky #1 Tritone Axis</option>
                </select>
              </div>
              <div className="text-xs font-mono text-[var(--pg-accent-amber)]">
                Lower: {triadPair.lowerTriadLabel} · Upper: {triadPair.upperTriadLabel}
              </div>
              <p className="text-[11px] text-[var(--pg-text-muted)]">{triadPair.slonimskyNote}</p>
              <p className="text-[11px] text-amber-300">{triadPair.pedalSteelGripMap}</p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.init();
                    const start = soundEngine.getCurrentAudioTime() + 0.03;
                    const allMidis = [...triadPair.lowerMidis, ...triadPair.upperMidis];
                    allMidis.forEach((m, i) => {
                      soundEngine.playNote(new Note(m), {
                        audioTime: start + i * 0.14,
                        duration: 0.9,
                        timbreOverride: 'pedal_steel',
                        ignoreSatbMixer: true
                      });
                    });
                    bus.projectConceptToDock({
                      kind: 'scale',
                      title: `${triadPair.lowerTriadLabel} | ${triadPair.upperTriadLabel}`,
                      root: activeKey,
                      keyCenter: activeKey,
                      midis: allMidis
                    });
                  }}
                  className="luthier-btn-primary px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1"
                >
                  <Play className="w-3.5 h-3.5" /> Arpeggiate Polychord
                </button>
                <ConceptSendMenu
                  compact
                  payload={{
                    kind: 'scale',
                    title: `Triad Pair ${triadPair.lowerTriadLabel} | ${triadPair.upperTriadLabel}`,
                    root: activeKey,
                    keyCenter: activeKey,
                    midis: [...triadPair.lowerMidis, ...triadPair.upperMidis],
                    sourceLabel: 'Tier 2 Triad Pairs & Slonimsky'
                  }}
                />
              </div>
              <ConservatoryMusicalFigure
                title={`Polychord: ${triadPair.lowerTriadLabel} | ${triadPair.upperTriadLabel}`}
                activeKey={activeKey}
                transposeFromC={false}
                chordSteps={[
                  { label: triadPair.lowerTriadLabel, midis: triadPair.lowerMidis },
                  { label: triadPair.upperTriadLabel, midis: triadPair.upperMidis }
                ]}
                conceptPayload={{
                  kind: 'scale',
                  title: `Triad Pair ${triadPair.lowerTriadLabel} | ${triadPair.upperTriadLabel}`,
                  root: activeKey,
                  keyCenter: activeKey,
                  midis: [...triadPair.lowerMidis, ...triadPair.upperMidis],
                  sourceLabel: 'Tier 2 Triad Pairs & Slonimsky'
                }}
              />

              <div className="border-t border-[var(--pg-border)] pt-2.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold">Modal Gravity Stability Checker</span>
                  <div className="flex items-center gap-1.5">
                    <select
                      aria-label="Modal Mode"
                      value={gravityMode}
                      onChange={e => setGravityMode(e.target.value as ModalGravityMode)}
                      className="px-2 py-1 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)]"
                    >
                      <option value="dorian">Dorian (^6)</option>
                      <option value="phrygian">Phrygian (♭^2)</option>
                      <option value="lydian">Lydian (♯^4)</option>
                      <option value="mixolydian">Mixolydian (♭^7)</option>
                      <option value="aeolian">Aeolian (♭^6)</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => setIncludeColorTone(v => !v)}
                      className={`px-2 py-1 rounded border text-[11px] font-bold ${
                        includeColorTone
                          ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-200'
                          : 'bg-amber-500/20 border-amber-500/40 text-amber-200'
                      }`}
                    >
                      Color Tone: {includeColorTone ? 'Present' : 'Omitted'}
                    </button>
                  </div>
                </div>
                <div
                  className={`rounded-lg border p-2 text-[11px] flex flex-wrap items-center justify-between gap-2 ${
                    gravityAudit.gravityRisk === 'stable'
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                      : 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                  }`}
                >
                  <span>{gravityAudit.feedback}</span>
                  <ConceptSendMenu
                    compact
                    payload={{
                      kind: 'scale',
                      title: `${activeKey} ${gravityMode}`,
                      root: activeKey,
                      keyCenter: activeKey,
                      scaleType: gravityMode,
                      sourceLabel: 'Tier 2 Modal Gravity'
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. DROP-IN FORM RECOVERY MUTE-BLACKOUT & BERGONZI VOL. 4 */}
      {subTab === 'dropin_vol4' && (
        <div className="space-y-4 text-xs">
          <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold">
                  Drop-In Form Recovery (WebAudio Mute-Blackout Simulator)
                </h3>
                <p className="text-[11px] text-[var(--pg-text-muted)]">
                  Hold the form internally while the ensemble drops silent across your chosen blackout window, then land squarely on the re-entry bar.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Drop-In Form"
                  value={dropInFormId}
                  onChange={e => {
                    setBlackoutRunning(false);
                    setDropInFormId(e.target.value as DropInFormId);
                  }}
                  className="px-2 py-1.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)]"
                >
                  <option value="12_bar_blues">12-Bar Blues</option>
                  <option value="32_bar_aaba_rhythm">16-Bar Rhythm Bridge Form</option>
                  <option value="16_bar_minor_vamp">16-Bar Dorian Minor</option>
                </select>
                <label className="flex items-center gap-1 font-mono">
                  <span>Mute @ m.</span>
                  <input
                    type="number"
                    min={2}
                    max={10}
                    value={blackoutStartBar}
                    onChange={e => setBlackoutStartBar(Number(e.target.value))}
                    className="w-12 px-1.5 py-1 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)]"
                  />
                </label>
                <label className="flex items-center gap-1 font-mono">
                  <span>Bars</span>
                  <input
                    type="number"
                    min={1}
                    max={6}
                    value={blackoutLen}
                    onChange={e => setBlackoutLen(Number(e.target.value))}
                    className="w-12 px-1.5 py-1 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)]"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => setBlindBars(b => !b)}
                  className="px-2.5 py-1.5 rounded border border-[var(--pg-border)] bg-[var(--pg-bg-card)] inline-flex items-center gap-1"
                >
                  {blindBars ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  {blindBars ? 'Show Bars' : 'Hide Bar Audio Cue'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!blackoutRunning) {
                      onRecordAttempt({
                        conceptId: 'aurl_302_drop_in_recovery',
                        tier: 6,
                        keyCenter: activeKey,
                        isCorrect: true
                      });
                    }
                    setBlackoutRunning(r => !r);
                  }}
                  className="luthier-btn-primary px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1"
                >
                  {blackoutRunning ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {blackoutRunning ? `Stop (Bar ${currentBar})` : 'Run Blackout Test'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-1.5">
              {dropInSchedule.bars.map(b => {
                const isNow = blackoutRunning && currentBar === b.bar;
                return (
                  <div
                    key={b.bar}
                    className={`rounded-lg border p-2 text-center font-mono text-[11px] ${
                      isNow
                        ? 'border-[var(--pg-border-accent)] bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] font-bold'
                        : b.isMuted
                        ? 'border-rose-500/40 bg-rose-500/10 text-rose-200'
                        : 'border-[var(--pg-border)] bg-[var(--pg-bg-card)]'
                    }`}
                  >
                    <div>m.{b.bar}</div>
                    <div className="text-[10px]">
                      {b.isMuted && blindBars ? 'SILENT' : b.isMuted ? `MUTE (${b.roman})` : b.chordSymbol}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-2.5 flex flex-wrap items-center justify-between gap-2">
              <span>
                <strong>Re-Entry Target (Bar {dropInSchedule.reEntryBar}):</strong>{' '}
                {dropInSchedule.reEntryChordSymbol} · Guide Tones (3rd/7th):{' '}
                <span className="font-mono font-bold">
                  {dropInSchedule.reEntryGuideTones.join(' & ')}
                </span>
              </span>
              <ConceptSendMenu
                compact
                payload={{
                  kind: 'progression',
                  title: `Drop-In Form (${dropInFormId.replace(/_/g, ' ')}) in ${activeKey}`,
                  root: activeKey,
                  keyCenter: activeKey,
                  progressionSlots: dropInSchedule.bars.map(b => ({
                    chordSymbol: b.chordSymbol,
                    beats: 4
                  })),
                  sourceLabel: 'Tier 2 Drop-In Form Recovery'
                }}
              />
            </div>
          </div>

          {/* Bergonzi Vol. 4 Odd Groupings */}
          <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-bold text-sm">
                Bergonzi Vol. 4 · Odd-Note Cross-Bar Groupings (16 Eighth-Note Grid)
              </div>
              <div className="flex items-center gap-1.5">
                {([3, 5, 7] as const).map(g => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setOddGrouping(g)}
                    className={`px-3 py-1 rounded font-bold border ${
                      oddGrouping === g
                        ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent'
                        : 'bg-[var(--pg-bg-card)] border-[var(--pg-border)]'
                    }`}
                  >
                    Group {g}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-8 gap-1.5">
              {Array.from({ length: 16 }, (_, idx) => {
                const isAccent = bergonziOdd.accentIndices.includes(idx);
                return (
                  <div
                    key={idx}
                    className={`py-2 rounded border text-center font-mono text-[10px] font-bold ${
                      isAccent
                        ? 'border-[var(--pg-border-accent)] bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)]'
                        : 'border-[var(--pg-border)] bg-[var(--pg-bg-card)] opacity-60'
                    }`}
                  >
                    {idx + 1}
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--pg-text-muted)]">
              <span>
                Cross-bar displacements: <strong>{bergonziOdd.barlineCrossings}</strong> ·{' '}
                {bergonziOdd.pedalSteelCue}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.init();
                    const start = soundEngine.getCurrentAudioTime() + 0.04;
                    for (let i = 0; i < 16; i++) {
                      soundEngine.playMetronomeClick(
                        bergonziOdd.accentIndices.includes(i),
                        start + i * 0.24
                      );
                    }
                  }}
                  className="luthier-btn-primary px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1"
                >
                  <Play className="w-3.5 h-3.5" /> Hear {oddGrouping}-Grouping Over 4/4
                </button>
                <ConceptSendMenu
                  compact
                  payload={{
                    kind: 'pattern',
                    title: `Bergonzi Vol. 4 · ${oddGrouping}-Note Cross-Bar Grouping`,
                    root: activeKey,
                    keyCenter: activeKey,
                    sourceLabel: 'Tier 2 Bergonzi Vol. 4 Rhythm'
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
