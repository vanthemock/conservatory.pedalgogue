// ============================================================================
// PEDALGOGUE CONSERVATORY — ON-DEMAND PEDAL STEEL COGNITIVE BRIDGE
// Translates any SATB chord, suspension, or guide-tone line onto E9, C6, U12,
// Lap Steel, or any custom CopedentData with visual neck & audio comparison
// ============================================================================

import React, { useMemo, useState } from 'react';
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
import { SatbVoiceId } from '../../theory/satbScoreModel';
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
  activeNeck,
  onNeckChange,
  copedentMap,
  activePresetKeys,
  onSelectPresetKey,
  onOpenCopedentModal,
  viewportClass
}) => {
  const [projMode, setProjMode] = useState<SteelProjectionMode | 'e9_vs_c6'>('exact_or_folded');
  const [selectedCandidateIdx, setSelectedCandidateIdx] = useState(0);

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
    if (!isOpen || projMode === 'e9_vs_c6') return [];
    const psg = psgMap[activeNeck]?.psg;
    if (!psg) return [];
    return projectSatbSliceToSteel(voices, psg, {
      neckId: activeNeck,
      copedentLabel: activePresetLabel,
      mode: projMode
    });
  }, [isOpen, projMode, psgMap, activeNeck, activePresetLabel, voices]);

  const e9VsC6 = useMemo(() => {
    if (!isOpen || projMode !== 'e9_vs_c6') return null;
    return projectSatbSliceAcrossNecks(
      voices,
      { e9: psgMap.e9, c6: psgMap.c6 },
      'exact_or_folded'
    );
  }, [isOpen, projMode, psgMap, voices]);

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
      'grand_piano'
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
      <div className="overflow-x-auto rounded-lg border border-[var(--pg-border)] bg-[var(--pg-well)] p-2">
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
                  stroke={f === 0 ? '#f59e0b' : '#475569'}
                  strokeWidth={f === 0 ? 3 : isTarget ? 2 : 1}
                />
                <text
                  x={x + fretW / 2}
                  y={15}
                  fontSize={10.5}
                  fontWeight={isTarget ? '800' : '600'}
                  fill={isTarget ? '#fbbf24' : '#94a3b8'}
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
                  fontFamily="monospace"
                  fill="#94a3b8"
                >
                  S{sIdx + 1} {openName}
                </text>
                <line
                  x1={leftPad}
                  y1={y}
                  x2={svgW - 14}
                  y2={y}
                  stroke={assign ? '#cbd5e1' : '#334155'}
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
                    ? 'bg-[var(--pg-accent)] text-slate-950 border-transparent'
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
                { id: 'e9_vs_c6', label: 'E9 ↔ C6' }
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
        <div className="p-4 overflow-y-auto space-y-4">
          {projMode === 'e9_vs_c6' && e9VsC6 ? (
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
                <div>
                  <div className="text-xs font-bold text-[var(--pg-text)]">
                    {activeResult.schemaTag} · Fret {activeResult.fret} ({activeResult.mechLabel})
                  </div>
                  <div className="text-[11px] font-mono text-amber-300 mt-0.5">
                    {activeResult.fretZeroMathHint}
                  </div>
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
