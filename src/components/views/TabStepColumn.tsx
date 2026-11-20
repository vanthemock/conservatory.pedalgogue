import React from 'react';
import { TabStep } from '../../types/pedalSteel';
import {
  PedalSteelGuitar,
  parseChordSymbolToken,
  chordSlotToNnsItem,
  formatTabNoteCell,
  getStepRhythmCode
} from '../../utils/musicTheory';
import { getChromaticDegreeMeta, TabRhythmBeamInfo } from '../../utils/chartStudioEngine';
import {
  getTabNoteSoundingMidi,
  VOICE_COLOR_PALETTE,
  VoiceFilterOption
} from '../../utils/notationEngravingEngine';
import { EngravedRhythmSvg } from '../EngravedRhythmSvg';

export interface TabStepColumnActions {
  onColumnClick: (stepIdx: number, isShiftKey: boolean) => void;
  onCellClick: (stepIdx: number, stringIdx: number, toggleMicroPad: boolean) => void;
  onCellDoubleClick: (stepIdx: number, stringIdx: number) => void;
  onMicroPadSetFret: (stepIdx: number, stringIdx: number, nextFret: number) => void;
  onMicroPadCyclePull: (stepIdx: number, stringIdx: number) => void;
  onMicroPadToggleArt: (stepIdx: number, stringIdx: number, art: 'slide' | 'bend') => void;
  onMicroPadCycleVoicePos: (stringIdx: number) => void;
  onMicroPadClearCell: (stepIdx: number, stringIdx: number) => void;
}

export interface TabStepColumnProps {
  step: TabStep;
  idx: number;
  isPlayingStep: boolean;
  isCursor: boolean;
  isInSelectedRange: boolean;
  prevStepIsBar: boolean;
  measureNum: number;
  beatNum: number;
  hasMappedBeat: boolean;
  timeSig: string;
  tabKeyRoot: string;
  numStrings: number;
  rhythmEnabled: boolean;
  beamInfo: TabRhythmBeamInfo | undefined;
  voiceColorCoding: boolean;
  voiceFilter: VoiceFilterOption;
  useRawUnpruned: boolean;
  stepErgoEval: { feasible: boolean; reason?: string };
  focusedStringIdx: number | null;
  microPadStringIdx: number | null;
  availMechsByString: readonly string[];
  openStringNotes: readonly string[];
  tuningPsg: PedalSteelGuitar;
  rangeSelectMode: boolean;
  actionsRef: React.RefObject<TabStepColumnActions | null>;
}

const DEFAULT_FEASIBLE = { feasible: true };

export const TabStepColumn: React.FC<TabStepColumnProps> = React.memo(
  ({
    step,
    idx,
    isPlayingStep,
    isCursor,
    isInSelectedRange,
    prevStepIsBar,
    measureNum,
    beatNum,
    hasMappedBeat,
    timeSig,
    tabKeyRoot,
    numStrings,
    rhythmEnabled,
    beamInfo,
    voiceColorCoding,
    voiceFilter,
    useRawUnpruned,
    stepErgoEval,
    focusedStringIdx,
    microPadStringIdx,
    availMechsByString,
    openStringNotes,
    tuningPsg,
    rangeSelectMode,
    actionsRef
  }) => {
    const cursorClass = isPlayingStep
      ? 'playing-cursor'
      : isInSelectedRange
      ? 'bg-emerald-950/35 border-emerald-500/50'
      : isCursor
      ? 'active-cursor'
      : 'hover:bg-slate-900/60';

    const sourceStepNotes =
      useRawUnpruned && step.rawNotes ? step.rawNotes : step.notes || {};

    const degMeta = React.useMemo(() => {
      if (!step.chordLabel) return null;
      const parsedSlot = parseChordSymbolToken(step.chordLabel.split('(')[0].trim());
      const nnsItem = parsedSlot ? chordSlotToNnsItem(parsedSlot, tabKeyRoot) : null;
      const meta = nnsItem ? getChromaticDegreeMeta(nnsItem.degree, nnsItem.quality) : null;
      return nnsItem && meta ? { nnsItem, meta } : null;
    }, [step.chordLabel, tabKeyRoot]);

    const computedVoiceMap = React.useMemo(() => {
      const map: Record<number, number> = {};
      if (step.type === 'note' && sourceStepNotes) {
        const entries = Object.entries(sourceStepNotes)
          .map(([sKey, nObj]) => {
            const sNum = parseInt(sKey, 10);
            const midiVal =
              typeof nObj.midi === 'number'
                ? nObj.midi
                : getTabNoteSoundingMidi(tuningPsg, sNum, nObj.fret, nObj.mechs);
            return { sNum, nObj, midiVal };
          })
          .sort((a, b) => b.midiVal - a.midiVal || a.sNum - b.sNum);
        entries.forEach((item, rankIdx) => {
          map[item.sNum] =
            item.nObj.voiceIndex !== undefined ? item.nObj.voiceIndex : rankIdx;
        });
      }
      return map;
    }, [step.type, sourceStepNotes, tuningPsg]);

    const effectiveErgo = stepErgoEval || DEFAULT_FEASIBLE;
    const isStepUnplayable =
      step.type === 'note' &&
      (!effectiveErgo.feasible ||
        (useRawUnpruned && step.ergonomicStatus === 'unplayable'));
    const isStepPruned =
      step.type === 'note' &&
      !useRawUnpruned &&
      ((step.droppedVoices && step.droppedVoices.length > 0) ||
        step.ergonomicStatus === 'pruned');

    const colWidthClass =
      step.type === 'bar'
        ? 'w-[24px] min-w-[24px] max-w-[24px] px-0 barline-col tab-measure-header'
        : 'w-[64px] min-w-[64px] max-w-[64px] px-1';

    const contextPayloadJson = React.useMemo(
      () =>
        JSON.stringify({
          stepIndex: idx,
          measureNum,
          beatNum,
          chordName: step.chordLabel || '',
          fret: (Object.values(sourceStepNotes || {})[0] as any)?.fret ?? 0
        }),
      [idx, measureNum, beatNum, step.chordLabel, sourceStepNotes]
    );

    return (
      <div
        data-testid={`tab-step-col-${idx}`}
        data-step-idx={idx}
        data-measure-num={measureNum}
        data-measure-idx={measureNum - 1}
        data-beat-num={beatNum}
        data-time-sig={timeSig}
        data-pg-context-type={step.type === 'bar' ? 'tab-measure' : 'tab-beat'}
        data-pg-context-payload={contextPayloadJson}
        onClick={e => actionsRef.current?.onColumnClick(idx, Boolean(e.shiftKey))}
        title={`Step ${idx + 1}${
          step.chordLabel ? ` (${step.chordLabel})` : ''
        }${
          isStepUnplayable
            ? ` — ⚠ UNPLAYABLE VOICING: ${effectiveErgo.reason || step.ergonomicReason || 'Exceeds physical bar slant/fret span'}`
            : isStepPruned
            ? ` — ✂ PRIORITY PRUNED: ${step.ergonomicReason || 'Dropped low-priority voices to fit bar geometry'}`
            : ''
        } — Click cell & type 0–24 for direct fret entry, Shift+Click to select section range`}
        className={`tab-col relative shrink-0 flex flex-col cursor-pointer border-r border-slate-900 transition-colors ${colWidthClass} ${cursorClass} ${
          isStepUnplayable ? 'bg-rose-950/30 border-rose-500/40' : ''
        }`}
      >
        {/* High-Contrast Synchronized Vertical Playhead Rule */}
        {(isPlayingStep || isCursor) && (
          <div
            data-testid="tab-playhead-line"
            className={`pointer-events-none absolute inset-y-0 left-0 w-[3px] z-20 ${
              isPlayingStep
                ? 'bg-emerald-400 shadow-[0_0_8px_#10b981]'
                : 'bg-amber-400 shadow-[0_0_6px_#f59e0b]'
            }`}
          />
        )}
        {/* Functional Scale-Degree, Chord Label & Ergonomic Warning Header */}
        <div
          data-step-idx={idx}
          data-measure-num={measureNum}
          data-beat-num={beatNum}
          className="tab-beat-header h-6 flex items-center justify-center gap-0.5 truncate"
        >
          {prevStepIsBar && step.type !== 'bar' && (
            <span
              data-testid={`tab-measure-badge-${measureNum}`}
              data-measure-num={measureNum}
              data-measure-idx={measureNum - 1}
              data-step-idx={idx}
              data-time-sig={timeSig}
              data-pg-context-type="tab-measure"
              className="tab-measure-header px-1 py-0.2 rounded bg-slate-800/90 border border-slate-700 text-[8px] font-mono font-bold text-sky-300 leading-tight mr-0.5"
              title={`Measure #${measureNum} (${timeSig}) — Right-click for Measure Actions`}
            >
              M{measureNum}
            </span>
          )}
          {isInSelectedRange && step.type !== 'bar' && (
            <span className="text-[8px] font-extrabold text-emerald-400">●</span>
          )}
          {isStepUnplayable && (
            <span
              data-testid={`tab-ergo-flag-${idx}`}
              className="px-1 py-0.2 rounded bg-rose-600 text-white text-[8px] font-extrabold leading-tight"
              title={
                effectiveErgo.reason ||
                step.ergonomicReason ||
                'Physically unplayable fret stretch'
              }
            >
              ⚠ STRETCH
            </span>
          )}
          {!isStepUnplayable && isStepPruned && (
            <span
              data-testid={`tab-ergo-flag-${idx}`}
              className="px-1 py-0.2 rounded bg-amber-500 text-slate-950 text-[8px] font-extrabold leading-tight"
              title={
                step.ergonomicReason ||
                `Pruned ${step.droppedVoices?.length || 1} low-priority voice(s)`
              }
            >
              ✂ -{step.droppedVoices?.length || 1}V
            </span>
          )}
          {degMeta ? (
            <span
              style={{ backgroundColor: degMeta.meta.colorHex }}
              className="px-1 py-0.2 rounded text-[9.5px] font-console font-black text-white leading-tight"
              title={`${degMeta.nnsItem.degree}${degMeta.nnsItem.quality} (${degMeta.meta.romanLabel} — ${degMeta.meta.functionalRole}) in Key of ${tabKeyRoot}`}
            >
              {degMeta.nnsItem.degree}
              {degMeta.nnsItem.quality}
            </span>
          ) : null}
          <span className="text-amber-300 font-bold text-center truncate text-[10.5px]">
            {step.chordLabel || ''}
          </span>
        </div>

        {/* Engraved Rhythmic Stem, Flag/Beam, Dot, Triplet & Rest Staff Row */}
        {rhythmEnabled && (
          <div className="h-9 flex flex-col items-center justify-center border-b border-slate-800/70 mb-0.5 text-sky-300">
            {step.type === 'bar' ? (
              <span className="text-sky-400 font-black">||</span>
            ) : (
              <div className="flex flex-col items-center leading-none">
                <EngravedRhythmSvg
                  duration={(step.duration || 'q') as any}
                  dotted={Boolean(step.dotted)}
                  triplet={Boolean(step.triplet)}
                  isRest={step.type === 'rest'}
                  beamLeft={beamInfo?.connectLeft}
                  beamRight={beamInfo?.connectRight}
                  width={32}
                  height={24}
                />
                <span className="text-[9px] text-slate-400 font-bold">
                  {getStepRhythmCode(step)}
                </span>
              </div>
            )}
          </div>
        )}
        {Array.from({ length: numStrings }, (_, s) => {
          const rawNote = sourceStepNotes?.[s];
          const vIdx = computedVoiceMap[s] ?? rawNote?.voiceIndex ?? 0;
          const clampedVIdx = Math.min(VOICE_COLOR_PALETTE.length - 1, Math.max(0, vIdx));
          const voiceVisible =
            voiceFilter === 'all' || clampedVIdx === voiceFilter;
          const n = voiceVisible ? rawNote : undefined;
          const voiceColorMeta = VOICE_COLOR_PALETTE[clampedVIdx];
          const isCellFocused = focusedStringIdx === s;
          const isMicroPadOpen = microPadStringIdx === s;

          const cellTokenLabel = n ? formatTabNoteCell(n) : 'Empty';
          return (
            <div
              key={s}
              data-testid={`tab-cell-s${s + 1}-step-${idx}`}
              data-step-idx={idx}
              data-measure-num={measureNum}
              data-beat-num={beatNum}
              data-string-idx={s}
              data-string-num={s + 1}
              data-cell-token={cellTokenLabel}
              data-fret={n?.fret ?? ''}
              data-art={n?.tie ? 'tie' : n?.art || 'pluck'}
              data-mechs={(n?.mechs || []).join(',')}
              data-available-mechs={availMechsByString[s] || ''}
              onClick={e => {
                if (step.type === 'bar') return;
                if ((e.shiftKey || rangeSelectMode) && hasMappedBeat) {
                  return;
                }
                e.stopPropagation();
                actionsRef.current?.onCellClick(idx, s, Boolean(isCellFocused && n));
              }}
              onDoubleClick={e => {
                if (step.type === 'bar') return;
                e.stopPropagation();
                actionsRef.current?.onCellDoubleClick(idx, s);
              }}
              className={`tab-string-line relative h-6 flex items-center justify-center rounded-xs transition-all ${
                isCellFocused
                  ? 'ring-2 ring-cyan-400 bg-cyan-500/20 shadow-[0_0_8px_rgba(34,211,238,0.45)] z-10'
                  : 'hover:bg-slate-800/50'
              }`}
              title={
                step.type === 'bar'
                  ? 'Barline'
                  : `S${s + 1} (${openStringNotes[s]}) · Step ${idx + 1}: Click & type 0–24 to set fret, P/A/B/C/L/R for pull, / slide, ^ bend, t tie, Backspace to clear`
              }
            >
              {step.type === 'bar' ? (
                <span className="text-sky-400 font-black">|</span>
              ) : step.type === 'rest' ? (
                s === 4 ? (
                  <span className="px-1 rounded bg-amber-950 text-amber-300 text-[10px]">
                    Rest
                  </span>
                ) : (
                  <span className="text-transparent">·</span>
                )
              ) : n ? (
                <span
                  data-voice-idx={clampedVIdx}
                  style={
                    voiceColorCoding
                      ? {
                          borderColor: voiceColorMeta.hex,
                          color: voiceColorMeta.hex
                        }
                      : undefined
                  }
                  className={`px-1 rounded bg-slate-900 font-bold text-[11px] leading-tight ${
                    voiceColorCoding ? 'border' : 'text-white'
                  }`}
                >
                  {cellTokenLabel}
                </span>
              ) : isCellFocused ? (
                <span className="text-[10px] font-extrabold text-cyan-300 animate-pulse">
                  _
                </span>
              ) : (
                <span className="text-transparent">·</span>
              )}

              {/* Floating Direct In-Cell Micro-Pad Popover */}
              {isMicroPadOpen && step.type !== 'bar' && (
                <div
                  data-testid={`tab-cell-micropad-s${s + 1}-step-${idx}`}
                  onClick={e => e.stopPropagation()}
                  className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 z-40 p-1.5 rounded-lg bg-slate-950 border border-amber-400/80 shadow-2xl flex items-center gap-1 whitespace-nowrap font-mono text-[10px]"
                >
                  <button
                    type="button"
                    onClick={() =>
                      actionsRef.current?.onMicroPadSetFret(
                        idx,
                        s,
                        Math.max(0, (n?.fret ?? 0) - 1)
                      )
                    }
                    className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold cursor-pointer"
                    title="Decrement Fret (-1)"
                  >
                    -1f
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      actionsRef.current?.onMicroPadSetFret(
                        idx,
                        s,
                        Math.min(24, (n?.fret ?? 0) + 1)
                      )
                    }
                    className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold cursor-pointer"
                    title="Increment Fret (+1)"
                  >
                    +1f
                  </button>
                  <button
                    type="button"
                    onClick={() => actionsRef.current?.onMicroPadCyclePull(idx, s)}
                    className="px-1.5 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-300 font-bold cursor-pointer"
                    title="Cycle Copedent Pedal/Lever Pull on this String"
                  >
                    Pull
                  </button>
                  <button
                    type="button"
                    onClick={() => actionsRef.current?.onMicroPadToggleArt(idx, s, 'slide')}
                    className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-sky-300 font-bold cursor-pointer"
                    title="Toggle Slide (/)"
                  >
                    /
                  </button>
                  <button
                    type="button"
                    onClick={() => actionsRef.current?.onMicroPadToggleArt(idx, s, 'bend')}
                    className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-emerald-300 font-bold cursor-pointer"
                    title="Toggle Pedal Bend (^)"
                  >
                    ^
                  </button>
                  <button
                    type="button"
                    onClick={() => actionsRef.current?.onMicroPadCycleVoicePos(s)}
                    className="px-1.5 py-0.5 rounded bg-sky-900/60 hover:bg-sky-800 text-sky-200 font-bold cursor-pointer"
                    title="Cycle alternative String/Fret position for this pitch"
                  >
                    ⇄ Pos
                  </button>
                  <button
                    type="button"
                    onClick={() => actionsRef.current?.onMicroPadClearCell(idx, s)}
                    className="px-1.5 py-0.5 rounded bg-rose-950 hover:bg-rose-900 text-rose-300 font-bold cursor-pointer"
                    title="Clear note on this string"
                  >
                    ✕
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  }
);

TabStepColumn.displayName = 'TabStepColumn';
