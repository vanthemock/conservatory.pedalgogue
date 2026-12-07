import React from 'react';
import { Repeat } from 'lucide-react';
import { ChordSlot, ProgressionPathStep } from '../types/pedalSteel';
import { PedalSteelGuitar } from '../utils/musicTheory';

interface VoiceLeadingThreadRibbonProps {
  psg: PedalSteelGuitar;
  slots: ChordSlot[];
  path: ProgressionPathStep[];
  focusedSlotIdx: number | null;
  activeStepIdx: number;
  loopPairIdx: number | null;
  onSelectStep: (idx: number) => void;
  onOpenTransitionBridge?: (idx: number) => void;
  onToggleLoopPair?: (idx: number) => void;
}

const COL_W = 104;
const GAP_W = 36;
const ROW_H = 26;
const HEADER_H = 44;

/**
 * Formats pedal/lever lists compactly (`RKR_Half -> RKR½`, `RKR_Full -> RKR`)
 * so Thread Ribbon step headers stay unclipped.
 */
function formatCompactMechLabel(mechList: string[] | undefined): string {
  if (!mechList || mechList.length === 0) return 'Open';
  return mechList
    .map(m => m.replace(/_Half$/i, '½').replace(/_Full$/i, ''))
    .join('+');
}

/**
 * Interactive horizontal SVG voice-leading thread ribbon plotting every picked string
 * across the chord sequence with common-tone ties, same-string pedal bends, and bar glides.
 */
export const VoiceLeadingThreadRibbon: React.FC<VoiceLeadingThreadRibbonProps> = ({
  psg,
  slots,
  path,
  focusedSlotIdx,
  activeStepIdx,
  loopPairIdx,
  onSelectStep,
  onOpenTransitionBridge,
  onToggleLoopPair
}) => {
  const numStrings = psg.notes.length;
  const nSteps = path.length;

  if (nSteps === 0) return null;

  const colPitchExtremes = path.map(step => {
    let maxMidi = -Infinity;
    let topStr = -1;
    (step.strings || []).forEach((role, sIdx) => {
      if (!role) return;
      const m = step.notesData?.[sIdx]?.note?.num;
      if (m !== undefined && m > maxMidi) {
        maxMidi = m;
        topStr = sIdx;
      }
    });
    return { topStr };
  });

  const totalWidth = nSteps * COL_W + Math.max(0, nSteps - 1) * GAP_W;
  const svgHeight = numStrings * ROW_H;

  const getStepCenterX = (stepIdx: number) => stepIdx * (COL_W + GAP_W) + COL_W / 2;
  const getStringCenterY = (sIdx: number) => sIdx * ROW_H + ROW_H / 2;

  return (
    <div
      data-testid="voice-leading-thread-ribbon"
      className="w-full rounded-xl border p-2.5 overflow-x-auto select-none"
      style={{
        backgroundColor: 'var(--pg-bg-recessed)',
        borderColor: 'var(--pg-border)'
      }}
    >
      {/* Legend & Summary Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2 px-1 text-[10px] font-mono">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1 text-emerald-300 font-semibold">
            <span className="inline-block w-4 h-0.5 bg-emerald-400 rounded-full" /> Tie (Common Tone)
          </span>
          <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
            <span className="inline-block w-4 h-0.5 bg-amber-400 rounded-full" /> Pedal / Lever Bend
          </span>
          <span className="inline-flex items-center gap-1 text-sky-300 font-semibold">
            <span className="inline-block w-4 h-0.5 bg-sky-400 rounded-full" /> Bar Slide
          </span>
          <span className="inline-flex items-center gap-1 text-yellow-300 font-semibold">
            <span className="inline-block w-2.5 h-2.5 rounded-full border-2 border-yellow-400" /> Soprano Lead
          </span>
        </div>
        <span className="text-slate-400">
          Tap any step to audition · Tap a transition gap to insert a passing chord or loop pair
        </span>
      </div>

      <div className="flex items-start min-w-max">
        {/* Sticky String Rail */}
        <div className="sticky left-0 z-20 shrink-0 w-10 border-r mr-1" style={{ backgroundColor: 'var(--pg-bg-recessed)', borderColor: 'var(--pg-border)' }}>
          <div style={{ height: `${HEADER_H}px` }} className="flex items-center justify-center text-[9px] font-mono font-bold text-slate-400">
            STR
          </div>
          {Array.from({ length: numStrings }, (_, sIdx) => (
            <div
              key={`rail-s-${sIdx}`}
              style={{ height: `${ROW_H}px` }}
              className="flex items-center justify-center text-[10px] font-mono font-bold text-slate-400 border-t border-slate-800/50"
            >
              S{sIdx + 1}
            </div>
          ))}
        </div>

        {/* Relative Canvas for Headers, Matrix & SVG Splines */}
        <div className="relative" style={{ width: `${totalWidth}px` }}>
          {/* Step Column Headers */}
          <div className="flex items-stretch" style={{ height: `${HEADER_H}px` }}>
            {path.map((step, idx) => {
              const isPlayingStep = idx === activeStepIdx;
              const isFocused = idx === focusedSlotIdx;
              const inLoopPair = loopPairIdx !== null && (idx === loopPairIdx || idx === loopPairIdx + 1);
              const chordName = step.chord?.name || `${slots[idx]?.root || ''}`;
              const beats = slots[idx]?.beats ?? 2;
              return (
                <React.Fragment key={`th-hdr-${idx}`}>
                  <button
                    type="button"
                    data-testid={`thread-step-col-${idx}`}
                    onClick={() => onSelectStep(idx)}
                    style={{ width: `${COL_W}px` }}
                    className={`shrink-0 rounded-lg border px-1.5 py-1 text-left transition-all cursor-pointer flex flex-col justify-between ${
                      isPlayingStep
                        ? 'bg-emerald-950/70 border-emerald-400 ring-1 ring-emerald-400/50'
                        : isFocused
                        ? 'bg-amber-950/50 border-amber-400'
                        : inLoopPair
                        ? 'bg-sky-950/40 border-sky-400/70'
                        : 'bg-slate-900/80 border-slate-700/80 hover:border-slate-500'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 w-full">
                      <span className="text-[11px] font-extrabold text-white truncate">{chordName}</span>
                      <span className="text-[9px] font-mono px-1 rounded bg-slate-800 text-slate-300 shrink-0">
                        {beats}B
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[9px] font-mono text-amber-300 truncate">
                      <span>Fr {step.fret} · {formatCompactMechLabel(step.mechList)}</span>
                    </div>
                  </button>
                  {idx < nSteps - 1 && (
                    <div
                      style={{ width: `${GAP_W}px` }}
                      className="shrink-0 flex flex-col items-center justify-center gap-0.5"
                    >
                      {onOpenTransitionBridge && (
                        <button
                          type="button"
                          data-testid={`thread-bridge-btn-${idx}`}
                          onClick={() => onOpenTransitionBridge(idx)}
                          className="px-1 py-0.5 rounded bg-slate-800 hover:bg-amber-500/20 border border-slate-700 hover:border-amber-400 text-[9px] font-mono text-slate-300 hover:text-amber-200 cursor-pointer"
                          title={`Transition #${idx + 1} → #${idx + 2}: click for Passing Chord Bridge or Pair Loop`}
                        >
                          {path[idx + 1]?.transition?.fretDelta === 0
                            ? '0fr'
                            : `${(path[idx + 1]?.transition?.fretDelta || 0) > 0 ? '+' : ''}${path[idx + 1]?.transition?.fretDelta || 0}f`}
                        </button>
                      )}
                      {onToggleLoopPair && (
                        <button
                          type="button"
                          data-testid={`thread-loop-pair-${idx}`}
                          onClick={() => onToggleLoopPair(idx)}
                          title={loopPairIdx === idx ? 'Stop 2-chord pair loop' : `Loop Step #${idx + 1} ↔ #${idx + 2}`}
                          className={`p-0.5 rounded border cursor-pointer transition-colors ${
                            loopPairIdx === idx
                              ? 'bg-sky-600 border-sky-400 text-white'
                              : 'bg-slate-900/70 border-slate-700/70 text-slate-400 hover:text-sky-300'
                          }`}
                        >
                          <Repeat className="w-2.5 h-2.5" />
                        </button>
                      )}
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>

          {/* Grid Rows + Connected SVG Thread Splines + Note Nodes */}
          <div className="relative" style={{ width: `${totalWidth}px`, height: `${svgHeight}px` }}>
            {/* String horizontal guidelines */}
            {Array.from({ length: numStrings }, (_, sIdx) => (
              <div
                key={`row-line-${sIdx}`}
                style={{ top: `${sIdx * ROW_H}px`, height: `${ROW_H}px`, width: `${totalWidth}px` }}
                className="absolute left-0 border-t border-slate-800/50 pointer-events-none"
              />
            ))}

            {/* SVG Voice-Leading Spline Layer */}
            <svg
              width={totalWidth}
              height={svgHeight}
              className="absolute inset-0 pointer-events-none z-10 overflow-visible"
            >
              {path.map((step, idx) => {
                if (idx === 0 || !step.transition?.voiceMotions) return null;
                const x1 = getStepCenterX(idx - 1) + 18;
                const x2 = getStepCenterX(idx) - 18;
                const midX = (x1 + x2) / 2;

                return step.transition.voiceMotions.map((edge, eIdx) => {
                  const y1 = getStringCenterY(edge.prevStringIdx);
                  const y2 = getStringCenterY(edge.currStringIdx);
                  const strokeColor =
                    edge.kind === 'tie'
                      ? '#10b981'
                      : edge.kind === 'pedal_bend'
                      ? '#f59e0b'
                      : edge.kind === 'slide'
                      ? '#38bdf8'
                      : '#94a3b8';
                  const dashArr = edge.kind === 'voice_step' ? '3 3' : undefined;
                  const ctrlYOffset = edge.kind === 'pedal_bend' ? (edge.semitoneDelta > 0 ? -9 : 9) : 0;
                  const dPath = `M ${x1} ${y1} C ${midX} ${y1 + ctrlYOffset}, ${midX} ${y2 + ctrlYOffset}, ${x2} ${y2}`;

                  return (
                    <g key={`edge-${idx}-${eIdx}`}>
                      <path
                        d={dPath}
                        fill="none"
                        stroke={strokeColor}
                        strokeWidth={edge.kind === 'tie' ? 2.6 : 2.1}
                        strokeDasharray={dashArr}
                        strokeOpacity={0.9}
                      />
                      {(edge.isGuideToneResolution || (edge.kind === 'pedal_bend' && edge.mechDeltaLabel)) && (
                        <g transform={`translate(${midX}, ${(y1 + y2) / 2 + ctrlYOffset - 7})`}>
                          <rect
                            x={-17}
                            y={-7}
                            width={34}
                            height={12}
                            rx={3}
                            fill="#0f172a"
                            stroke={edge.isGuideToneResolution ? '#fbbf24' : '#f59e0b'}
                            strokeWidth={0.8}
                          />
                          <text
                            textAnchor="middle"
                            y={2}
                            fontSize={7.5}
                            fontWeight="bold"
                            fill={edge.isGuideToneResolution ? '#fde047' : '#fcd34d'}
                            fontFamily="ui-monospace, SFMono-Regular, monospace"
                          >
                            {edge.isGuideToneResolution ? '7→3' : edge.mechDeltaLabel}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                });
              })}
            </svg>

            {/* Note Pill Nodes */}
            {path.map((step, idx) => {
              const cx = getStepCenterX(idx);
              const { topStr } = colPitchExtremes[idx];
              return (step.strings || []).map((role, sIdx) => {
                if (!role) return null;
                const nd = step.notesData?.[sIdx];
                const noteName = nd?.note?.getName() || '';
                const fretVal = step.stringFrets?.[sIdx] ?? step.fret;
                const cy = getStringCenterY(sIdx);
                const isTopLead = sIdx === topStr;

                return (
                  <button
                    key={`node-${idx}-${sIdx}`}
                    type="button"
                    onClick={() => onSelectStep(idx)}
                    style={{
                      left: `${cx - 22}px`,
                      top: `${cy - 10}px`,
                      width: '44px',
                      height: '20px'
                    }}
                    title={`Step #${idx + 1} · S${sIdx + 1} @ Fret ${fretVal} · ${noteName} (${role})${isTopLead ? ' — Soprano Lead' : ''}`}
                    className={`absolute z-20 rounded-full text-[9.5px] font-mono font-bold flex items-center justify-center gap-0.5 cursor-pointer transition-transform hover:scale-105 ${
                      isTopLead
                        ? 'bg-amber-500/25 border-2 border-yellow-400 text-yellow-200 shadow-xs'
                        : 'bg-slate-800/95 border border-sky-400/70 text-sky-100'
                    }`}
                  >
                    <span>{noteName}</span>
                    <span className="text-[8px] opacity-75">·{fretVal}</span>
                  </button>
                );
              });
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
