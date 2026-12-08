// ============================================================================
// PEDALGOGUE CONSERVATORY — ON-DEMAND PEDAL STEEL COGNITIVE BRIDGE
// Translates any SATB chord, suspension, or guide-tone line onto E9, C6, U12,
// Lap Steel, or any custom CopedentData with visual neck & audio comparison
// ============================================================================

import React, { useEffect, useMemo, useState } from 'react';
import { Sliders, Volume2, X, Layers, ArrowRightLeft } from 'lucide-react';
import { CopedentData, NeckType } from '../../types/pedalSteel';
import {
  COPEDENT_PRESETS,
  C6_EXCLUSIVITY,
  E9_EXCLUSIVITY,
  LAP_EXCLUSIVITY,
  U12_EXCLUSIVITY
} from '../../constants/copedents';
import { Note, PedalSteelGuitar } from '../../utils/musicTheory';
import { SatbScore, SatbVoiceId, getVerticalSlices } from '../../theory/satbScoreModel';
import { formatSpelledPitch, SpelledPitch, spelledPitchToMidi } from '../../theory/spelledPitch';
import {
  projectSatbSliceAcrossNecks,
  projectSatbSliceToSteel,
  SteelProjectionMode,
  SteelProjectionResult
} from '../../theory/satbSteelProjector';
import { soundEngine } from '../../services/soundEngine';
import { ViewportClass } from '../../hooks/useViewportClass';

interface PedalSteelBridgeDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  voices: Partial<Record<SatbVoiceId, SpelledPitch | null>>;
  score?: SatbScore;
  activeNeck: NeckType;
  onNeckChange: (neck: NeckType) => void;
  copedentMap: Record<NeckType, CopedentData>;
  activePresetKeys: Record<NeckType, string>;
  onSelectPresetKey: (neck: NeckType, presetKey: string) => void;
  onOpenCopedentModal: () => void;
  viewportClass: ViewportClass;
}

const VOICE_BADGE_COLORS: Record<SatbVoiceId, string> = {
  S: '#38bdf8',
  A: '#34d399',
  T: '#f59e0b',
  B: '#c084fc'
};

const NECK_OPTIONS: Array<{ id: NeckType; label: string }> = [
  { id: 'e9', label: 'E9th' },
  { id: 'c6', label: 'C6th' },
  { id: 'u12', label: 'U12' },
  { id: 'lap', label: 'Lap Steel' }
];

function getExclusivity(neck: NeckType) {
  if (neck === 'c6') return C6_EXCLUSIVITY;
  if (neck === 'u12') return U12_EXCLUSIVITY;
  if (neck === 'lap') return LAP_EXCLUSIVITY;
  return E9_EXCLUSIVITY;
}

function buildPsgFromCopedent(neck: NeckType, data: CopedentData): PedalSteelGuitar {
  return new PedalSteelGuitar(data, getExclusivity(neck));
}

export const PedalSteelBridgeDrawer: React.FC<PedalSteelBridgeDrawerProps> = ({
  isOpen,
  onClose,
  voices,
  score,
  activeNeck,
  onNeckChange,
  copedentMap,
  activePresetKeys,
  onSelectPresetKey,
  onOpenCopedentModal,
  viewportClass
}) => {
  const [projMode, setProjMode] = useState<SteelProjectionMode | 'e9_vs_c6' | 'full_progression'>('exact_or_folded');
  const [selectedCandidateIdx, setSelectedCandidateIdx] = useState(0);
  const [progStepIdx, setProgStepIdx] = useState(0);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const presetsForNeck = useMemo(
    () => Object.entries(COPEDENT_PRESETS).filter(([, p]) => p.neck === activeNeck),
    [activeNeck]
  );

  const activeCopedent = copedentMap[activeNeck];
  const activePresetLabel =
    COPEDENT_PRESETS[activePresetKeys[activeNeck]]?.label || `${activeNeck.toUpperCase()} Custom`;

  const psgMap = useMemo(() => {
    return {
      e9: {
        psg: buildPsgFromCopedent('e9', copedentMap.e9),
        label: COPEDENT_PRESETS[activePresetKeys.e9]?.label || 'E9 Custom'
      },
      c6: {
        psg: buildPsgFromCopedent('c6', copedentMap.c6),
        label: COPEDENT_PRESETS[activePresetKeys.c6]?.label || 'C6 Custom'
      },
      u12: {
        psg: buildPsgFromCopedent('u12', copedentMap.u12),
        label: COPEDENT_PRESETS[activePresetKeys.u12]?.label || 'U12 Custom'
      },
      lap: {
        psg: buildPsgFromCopedent('lap', copedentMap.lap),
        label: COPEDENT_PRESETS[activePresetKeys.lap]?.label || 'Lap Steel'
      }
    } as Record<NeckType, { psg: PedalSteelGuitar; label: string }>;
  }, [copedentMap, activePresetKeys]);

  const candidates = useMemo(() => {
    if (!isOpen || projMode === 'e9_vs_c6' || projMode === 'full_progression') return [];
    const psg = psgMap[activeNeck]?.psg;
    if (!psg) return [];
    return projectSatbSliceToSteel(voices, psg, {
      neckId: activeNeck,
      copedentLabel: activePresetLabel,
      mode: projMode
    });
  }, [isOpen, projMode, psgMap, activeNeck, activePresetLabel, voices]);

  const progressionProjection = useMemo(() => {
    if (!isOpen || projMode !== 'full_progression' || !score) return [];
    const psg = psgMap[activeNeck]?.psg;
    if (!psg) return [];
    const slices = getVerticalSlices(score).slice(0, 16);
    let prevFret = 5;
    return slices.map((sl, idx) => {
      const sliceVoices: Partial<Record<SatbVoiceId, SpelledPitch | null>> = {
        S: sl.voices.S.pitch,
        A: sl.voices.A.pitch,
        T: sl.voices.T.pitch,
        B: sl.voices.B.pitch
      };
      const best =
        projectSatbSliceToSteel(sliceVoices, psg, {
          neckId: activeNeck,
          copedentLabel: activePresetLabel,
          mode: 'exact_or_folded',
          preferredFret: prevFret
        })[0] || null;
      const fretDelta = idx === 0 || !best ? 0 : best.fret - prevFret;
      if (best) prevFret = best.fret;
      return {
        tick: sl.tick,
        beatLabel: `m.${sl.measureIndex + 1}.${Math.floor(sl.beatInMeasure)}`,
        result: best,
        fretDelta
      };
    });
  }, [isOpen, projMode, score, psgMap, activeNeck, activePresetLabel]);

  const e9VsC6 = useMemo(() => {
    if (!isOpen || projMode !== 'e9_vs_c6') return null;
    return projectSatbSliceAcrossNecks(
      voices,
      { e9: psgMap.e9, c6: psgMap.c6 },
      'exact_or_folded'
    );
  }, [isOpen, projMode, psgMap, voices]);

  const pivotVsSlant = useMemo(() => {
    if (!isOpen || projMode !== 'slant_compare') return null;
    const psg = psgMap[activeNeck]?.psg;
    if (!psg) return null;
    const straight = projectSatbSliceToSteel(voices, psg, {
      neckId: activeNeck,
      copedentLabel: activePresetLabel,
      mode: 'exact_or_folded',
      allowSlants: false
    })[0] || null;
    const slanted = projectSatbSliceToSteel(voices, psg, {
      neckId: activeNeck,
      copedentLabel: activePresetLabel,
      mode: 'slant_compare',
      allowSlants: true
    }).find(r => r.isSlant) || null;
    return { straight, slanted };
  }, [isOpen, projMode, psgMap, activeNeck, activePresetLabel, voices]);

  const activeVoiceList = (['S', 'A', 'T', 'B'] as SatbVoiceId[]).filter(v => Boolean(voices[v]));
  const getVoiceCoverageInfo = (res: SteelProjectionResult) => {
    const covered = new Set(res.assignments.map(a => a.voice));
    const omitted = activeVoiceList.filter(v => !covered.has(v));
    const labels: Record<SatbVoiceId, string> = { S: 'Soprano', A: 'Alto', T: 'Tenor', B: 'Bass' };
    return {
      count: covered.size,
      total: activeVoiceList.length,
      omittedNames: omitted.map(v => labels[v])
    };
  };

  if (!isOpen) return null;

  const activeResult: SteelProjectionResult | null =
    candidates[Math.min(selectedCandidateIdx, Math.max(0, candidates.length - 1))] || null;

  const playSteelResult = (res: SteelProjectionResult | null) => {
    if (!res) return;
    const sorted = [...res.assignments].sort((a, b) => a.soundingMidi - b.soundingMidi);
    sorted.forEach((a, idx) => {
      soundEngine.playNote(new Note(a.soundingMidi), {
        delay: idx * 0.032,
        duration: 1.6,
        timbreOverride: 'pedal_steel',
        stringIdx: a.stringIdx,
        fret: a.fret
      });
    });
  };

  const playPianoComparison = () => {
    soundEngine.playSatbChordSlice(
      {
        S: voices.S ? spelledPitchToMidi(voices.S) : null,
        A: voices.A ? spelledPitchToMidi(voices.A) : null,
        T: voices.T ? spelledPitchToMidi(voices.T) : null,
        B: voices.B ? spelledPitchToMidi(voices.B) : null
      },
      1.4,
      undefined,
      'grand_piano',
      true
    );
  };

  const renderNeckDiagram = (res: SteelProjectionResult, openStrings: string[]) => {
    const numStrings = openStrings.length;
    const minFret = Math.max(0, res.fret - 2);
    const maxFret = Math.min(24, minFret + 6);
    const frets = Array.from({ length: maxFret - minFret + 1 }, (_, i) => minFret + i);
    const leftPad = 56;
    const fretW = 54;
    const strH = 22;
    const svgW = leftPad + frets.length * fretW + 18;
    const svgH = 28 + numStrings * strH + 14;

    const assignmentByStr = new Map(res.assignments.map(a => [a.stringIdx, a]));

    return (
      <div className="conservatory-scroll overflow-x-auto rounded-lg border border-[var(--pg-border)] bg-[var(--pg-well)] p-2">
        <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-auto min-w-[420px]">
          {/* Fret Headers */}
          {frets.map((f, fIdx) => {
            const x = leftPad + fIdx * fretW;
            const isTarget = f === res.fret;
            return (
              <g key={`fh-${f}`}>
                <line
                  x1={x}
                  y1={22}
                  x2={x}
                  y2={svgH - 12}
                  stroke={f === 0 ? 'var(--pg-accent-amber)' : 'var(--pg-fret-grid)'}
                  strokeWidth={f === 0 ? 3 : isTarget ? 2 : 1}
                />
                <text
                  x={x + fretW / 2}
                  y={15}
                  fontSize={10.5}
                  fontWeight={isTarget ? '800' : '600'}
                  fill={isTarget ? 'var(--pg-fret-target)' : 'var(--pg-fret-label)'}
                  textAnchor="middle"
                  fontFamily="monospace"
                >
                  F{f}
                </text>
              </g>
            );
          })}

          {/* Bar Slant Line if applicable */}
          {res.isSlant && res.assignments.length >= 2 && (
            <line
              x1={leftPad + (res.assignments[0].fret - minFret) * fretW + fretW / 2}
              y1={28 + res.assignments[0].stringIdx * strH}
              x2={
                leftPad +
                (res.assignments[res.assignments.length - 1].fret - minFret) * fretW +
                fretW / 2
              }
              y2={28 + res.assignments[res.assignments.length - 1].stringIdx * strH}
              stroke="#fbbf24"
              strokeWidth={4}
              strokeOpacity={0.35}
              strokeLinecap="round"
            />
          )}

          {/* Strings & Highlighted Voice Nodes */}
          {openStrings.map((openName, sIdx) => {
            const y = 28 + sIdx * strH;
            const assign = assignmentByStr.get(sIdx);
            return (
              <g key={`str-${sIdx}`}>
                <text
                  x={8}
                  y={y + 4}
                  fontSize={10}
                  fontWeight="600"
                  fontFamily="monospace"
                  fill="var(--pg-fret-label)"
                >
                  S{sIdx + 1} {openName}
                </text>
                <line
                  x1={leftPad}
                  y1={y}
                  x2={svgW - 14}
                  y2={y}
                  stroke={assign ? 'var(--pg-string-active)' : 'var(--pg-string-idle)'}
                  strokeWidth={assign ? 1.6 : 1}
                />
                {assign && (
                  <g>
                    <rect
                      x={leftPad + (assign.fret - minFret) * fretW + 7}
                      y={y - 9}
                      width={fretW - 14}
                      height={18}
                      rx={9}
                      fill={VOICE_BADGE_COLORS[assign.voice]}
                    />
                    <text
                      x={leftPad + (assign.fret - minFret) * fretW + fretW / 2}
                      y={y + 3.5}
                      fontSize={10.5}
                      fontWeight="800"
                      fontFamily="monospace"
                      fill="#020617"
                      textAnchor="middle"
                    >
                      {assign.voice}:{formatSpelledPitch(assign.spelledPitch, 'ascii', false)}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pedal Steel Cognitive Bridge"
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end md:items-center justify-center p-0 md:p-4"
      onClick={onClose}
    >
      <div
        className={`luthier-surface w-full ${
          viewportClass === 'mobile' ? 'h-[92dvh] rounded-t-2xl' : 'max-w-4xl max-h-[88vh] rounded-2xl'
        } border border-[var(--pg-border)] flex flex-col overflow-hidden shadow-2xl`}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 py-3 border-b border-[var(--pg-border)] flex flex-wrap items-center justify-between gap-2 bg-[var(--pg-surface-elevated)]">
          <div>
            <h3 className="text-sm font-bold text-[var(--pg-text)] flex items-center gap-2">
              <Layers className="w-4 h-4 text-amber-400" />
              Pedal Steel Cognitive Bridge
            </h3>
            <p className="text-[11px] text-[var(--pg-text-muted)]">
              Live SATB translation across E9, C6, U12, Lap Steel & custom copedents
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenCopedentModal}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[var(--pg-border)] bg-[var(--pg-well)] text-[var(--pg-text)] inline-flex items-center gap-1.5"
            >
              <Sliders className="w-3.5 h-3.5" />
              Customize Copedent
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Pedal Steel Bridge"
              className="p-1.5 rounded-lg hover:bg-[var(--pg-well)] text-[var(--pg-text-muted)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Controls */}
        <div className="px-4 py-2.5 border-b border-[var(--pg-border)] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {NECK_OPTIONS.map(n => (
              <button
                key={n.id}
                type="button"
                onClick={() => {
                  onNeckChange(n.id);
                  setSelectedCandidateIdx(0);
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                  activeNeck === n.id
                    ? 'bg-[var(--pg-accent)] text-[var(--pg-accent-amber-ink)] border-transparent'
                    : 'bg-[var(--pg-well)] text-[var(--pg-text)] border-[var(--pg-border)]'
                }`}
              >
                {n.label}
              </button>
            ))}

            <select
              aria-label="Copedent Preset"
              value={activePresetKeys[activeNeck]}
              onChange={e => onSelectPresetKey(activeNeck, e.target.value)}
              className="text-xs px-2 py-1 rounded-lg bg-[var(--pg-well)] border border-[var(--pg-border)] text-[var(--pg-text)] max-w-[230px]"
            >
              {presetsForNeck.map(([k, p]) => (
                <option key={k} value={k}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {(
              [
                { id: 'exact_or_folded', label: 'SATB Grip' },
                { id: 'rootless_upper', label: 'Rootless 3-Str' },
                { id: 'slant_compare', label: 'Pivot vs Slant' },
                { id: 'e9_vs_c6', label: 'E9 ↔ C6' },
                ...(score ? ([{ id: 'full_progression', label: 'Full Progression' }] as const) : [])
              ] as const
            ).map(m => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setProjMode(m.id);
                  setSelectedCandidateIdx(0);
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                  projMode === m.id
                    ? 'bg-amber-400 text-slate-950 border-transparent'
                    : 'bg-[var(--pg-well)] text-[var(--pg-text-muted)] border-[var(--pg-border)]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="conservatory-scroll p-4 overflow-y-auto space-y-4">
          {projMode === 'full_progression' && progressionProjection.length > 0 ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs text-[var(--pg-text-muted)]">
                  Stationary-bar pedal/lever pivots vs. bar shifts across {progressionProjection.length} progression slices on{' '}
                  <strong className="text-[var(--pg-text)]">{activeNeck.toUpperCase()}</strong>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.stopAllVoices();
                    const baseTime = soundEngine.getCurrentAudioTime() + 0.04;
                    progressionProjection.forEach((step, sIdx) => {
                      if (!step.result) return;
                      const sorted = [...step.result.assignments].sort((a, b) => a.soundingMidi - b.soundingMidi);
                      sorted.forEach((a, nIdx) => {
                        soundEngine.playNote(new Note(a.soundingMidi), {
                          audioTime: baseTime + sIdx * 0.72 + nIdx * 0.025,
                          duration: 0.68,
                          timbreOverride: 'pedal_steel',
                          stringIdx: a.stringIdx,
                          fret: a.fret
                        });
                      });
                    });
                  }}
                  className="luthier-btn-primary px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Volume2 className="w-3.5 h-3.5" /> Play Full Progression on Steel
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-2">
                {progressionProjection.map((step, idx) => {
                  const isSel = idx === Math.min(progStepIdx, progressionProjection.length - 1);
                  const isPivot = idx > 0 && step.fretDelta === 0 && step.result !== null;
                  return (
                    <button
                      key={step.tick}
                      type="button"
                      onClick={() => {
                        setProgStepIdx(idx);
                        if (step.result) playSteelResult(step.result);
                      }}
                      className={`rounded-xl border p-2.5 text-left transition ${
                        isSel
                          ? 'border-[var(--pg-border-accent)] bg-[var(--pg-accent-wash)]'
                          : 'border-[var(--pg-border)] bg-[var(--pg-well)] hover:bg-[var(--pg-surface-elevated)]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px] font-mono">
                        <span className="text-[var(--pg-text-muted)]">{step.beatLabel}</span>
                        {idx > 0 && step.result && (
                          <span
                            className={`px-1.5 py-0.5 rounded font-bold ${
                              isPivot
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-amber-500/20 text-amber-300'
                            }`}
                          >
                            {isPivot ? 'Pivot 0F' : `${step.fretDelta > 0 ? `+${step.fretDelta}` : step.fretDelta}F`}
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-bold text-[var(--pg-text)] mt-1">
                        {step.result ? `Fret ${step.result.fret}` : 'Unmapped'}
                      </div>
                      <div className="text-[11px] font-mono text-[var(--pg-accent-amber)]">
                        {step.result ? step.result.mechLabel : '—'}
                      </div>
                    </button>
                  );
                })}
              </div>
              {progressionProjection[Math.min(progStepIdx, progressionProjection.length - 1)]?.result &&
                renderNeckDiagram(
                  progressionProjection[Math.min(progStepIdx, progressionProjection.length - 1)].result!,
                  activeCopedent.openStrings
                )}
            </div>
          ) : projMode === 'slant_compare' && pivotVsSlant ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {([
                { title: 'Stationary-Bar Pedal / Lever Pivot', res: pivotVsSlant.straight },
                { title: 'Pedals-Up Bar Slant', res: pivotVsSlant.slanted }
              ]).map(card => (
                <div
                  key={card.title}
                  className="rounded-xl border border-[var(--pg-border)] p-3 space-y-2 bg-[var(--pg-surface-elevated)]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-[var(--pg-text)]">{card.title}</div>
                      <div className="text-[11px] text-[var(--pg-text-muted)]">
                        {card.res ? `Fret ${card.res.fret} · ${card.res.mechLabel}` : 'No matching grip on this neck'}
                      </div>
                    </div>
                    {card.res && (
                      <button
                        type="button"
                        onClick={() => playSteelResult(card.res)}
                        className="px-2.5 py-1.5 min-h-[40px] md:min-h-0 rounded-lg text-xs font-semibold bg-amber-500/20 text-amber-200 border border-amber-400/40 inline-flex items-center gap-1"
                      >
                        <Volume2 className="w-3.5 h-3.5" /> Strum
                      </button>
                    )}
                  </div>
                  {card.res && (() => {
                    const cov = getVoiceCoverageInfo(card.res);
                    return (
                      <div className="text-[10px] font-mono text-[var(--pg-text-muted)] flex flex-wrap items-center gap-2">
                        <span className="px-1.5 py-0.5 rounded bg-[var(--pg-well)] border border-[var(--pg-border)]">
                          Voices: {cov.count}/{cov.total} ({card.res.voiceCoveragePct}%)
                        </span>
                        {cov.omittedNames.length > 0 && (
                          <span className="text-amber-300">
                            Omitted: {cov.omittedNames.join(', ')}
                          </span>
                        )}
                      </div>
                    );
                  })()}
                  {card.res && renderNeckDiagram(card.res, activeCopedent.openStrings)}
                  {card.res && (
                    <p className="text-[11px] text-[var(--pg-text-muted)] font-mono">
                      {card.res.fretZeroMathHint}
                    </p>
                  )}
                </div>
              ))}
            </div>
          ) : projMode === 'e9_vs_c6' && e9VsC6 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(['e9', 'c6'] as const).map(nk => {
                const res = e9VsC6[nk];
                return (
                  <div key={nk} className="rounded-xl border border-[var(--pg-border)] p-3 space-y-2 bg-[var(--pg-surface-elevated)]">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-xs font-bold text-[var(--pg-text)]">
                          {nk === 'e9' ? 'E9th Schema (Top-Down)' : 'C6th Schema (Bottom-Up)'}
                        </div>
                        <div className="text-[11px] text-[var(--pg-text-muted)]">
                          {res ? `Fret ${res.fret} · ${res.mechLabel}` : 'No pocket match found'}
                        </div>
                      </div>
                      {res && (
                        <button
                          type="button"
                          onClick={() => playSteelResult(res)}
                          className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-500/20 text-amber-200 border border-amber-400/40 inline-flex items-center gap-1"
                        >
                          <Volume2 className="w-3.5 h-3.5" /> Strum
                        </button>
                      )}
                    </div>
                    {res && renderNeckDiagram(res, copedentMap[nk].openStrings)}
                    {res && (
                      <p className="text-[11px] text-[var(--pg-text-muted)] font-mono">
                        {res.fretZeroMathHint}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          ) : activeResult ? (
            <div className="space-y-3">
              {/* Candidate Switcher Pills */}
              {candidates.length > 1 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {candidates.map((cand, idx) => (
                    <button
                      key={`${cand.fret}-${cand.mechLabel}-${idx}`}
                      type="button"
                      onClick={() => setSelectedCandidateIdx(idx)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                        idx === selectedCandidateIdx
                          ? 'bg-[var(--pg-accent)] text-slate-950 border-transparent'
                          : 'bg-[var(--pg-well)] text-[var(--pg-text)] border-[var(--pg-border)]'
                      }`}
                    >
                      Option {idx + 1}: Fret {cand.fret} · {cand.mechLabel}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--pg-border)] p-3 bg-[var(--pg-surface-elevated)]">
                <div className="space-y-1">
                  <div className="text-xs font-bold text-[var(--pg-text)]">
                    {activeResult.schemaTag} · Fret {activeResult.fret} ({activeResult.mechLabel})
                  </div>
                  <div className="text-[11px] font-mono text-amber-300">
                    {activeResult.fretZeroMathHint}
                  </div>
                  {(() => {
                    const cov = getVoiceCoverageInfo(activeResult);
                    return (
                      <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono">
                        <span
                          className={`px-2 py-0.5 rounded border ${
                            cov.omittedNames.length === 0
                              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                              : 'bg-amber-500/15 border-amber-400/40 text-amber-300'
                          }`}
                        >
                          SATB Coverage: {cov.count}/{cov.total} ({activeResult.voiceCoveragePct}%)
                          {cov.omittedNames.length > 0 ? ` — Omitted: ${cov.omittedNames.join(', ')}` : ''}
                        </span>
                        <span className="px-2 py-0.5 rounded border border-[var(--pg-border)] bg-[var(--pg-well)] text-[var(--pg-text-muted)]">
                          Sweetened JI Ref: Pure M3 −13.7¢ · Pure m3 +15.6¢ · Pure P5 +2.0¢
                        </span>
                      </div>
                    );
                  })()}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={playPianoComparison}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--pg-border)] bg-[var(--pg-well)] text-[var(--pg-text)] inline-flex items-center gap-1.5"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5" />
                    Piano Ref
                  </button>
                  <button
                    type="button"
                    onClick={() => playSteelResult(activeResult)}
                    className="luthier-btn-primary px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    Strum on Steel
                  </button>
                </div>
              </div>

              {renderNeckDiagram(activeResult, activeCopedent.openStrings)}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {activeResult.assignments.map(a => (
                  <div
                    key={`${a.voice}-${a.stringIdx}`}
                    className="rounded-lg border border-[var(--pg-border)] p-2 bg-[var(--pg-well)] text-xs"
                  >
                    <div className="font-bold flex items-center justify-between">
                      <span style={{ color: VOICE_BADGE_COLORS[a.voice] }}>
                        Voice {a.voice}
                      </span>
                      <span className="font-mono text-[var(--pg-text-muted)]">
                        S{a.stringNumber} · F{a.fret}
                      </span>
                    </div>
                    <div className="text-[11px] text-[var(--pg-text)] mt-0.5">
                      {formatSpelledPitch(a.spelledPitch, 'unicode', true)}
                      {a.octaveShift !== 0 && (
                        <span className="text-[var(--pg-text-muted)] ml-1">
                          ({a.octaveShift > 0 ? `+${a.octaveShift}` : a.octaveShift} oct)
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-[var(--pg-border)] p-6 text-center text-sm text-[var(--pg-text-muted)]">
              Add at least one note on the staff (or switch to Rootless 3-Str / another neck) to project onto the steel.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
