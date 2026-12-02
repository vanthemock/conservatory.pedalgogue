import React from 'react';
import { TabStep } from '../types/pedalSteel';
import {
  LedgerTabNotationMode,
  Note,
  PedalSteelGuitar,
  computeTabNoteSemitoneDelta,
  formatFranklinTabNoteCell,
  resolveTabConnectionKind
} from '../utils/musicTheory';
import {
  computeContiguousActiveStringBand,
  computeTabStepRhythmStems
} from '../utils/chartStudioEngine';
import { renderEngravedRestGlyph } from './EngravedRhythmSvg';
import { soundEngine } from '../services/soundEngine';
import { useIsLightTheme } from '../contexts/StudioContexts';

export interface StudioLedgerTabEngraverProps {
  steps: TabStep[];
  psg: PedalSteelGuitar;
  notationMode?: LedgerTabNotationMode;
  onNotationModeChange?: (mode: LedgerTabNotationMode) => void;
  compactStrings?: boolean;
  onCompactStringsChange?: (compact: boolean) => void;
  /** When compactStrings is true, preserve contiguous interior strings (e.g. 4–8) instead of skipping holes */
  autoCropContiguous?: boolean;
  /** Render stems, beams, dots, tuplets, and rests directly beneath the tab box */
  showIntegratedRhythm?: boolean;
  onToggleIntegratedRhythm?: (show: boolean) => void;
  paperMode?: boolean;
  themeMode?: 'auto' | 'light' | 'dark';
  title?: string;
  tuningLabel?: string;
  keyLabel?: string;
  compact?: boolean;
  showInlineControls?: boolean;
  collapsibleControls?: boolean;
  playOnStepClick?: boolean;
  /** Exact fixed beat column width in px — matches StandardStaffEngraver columnWidth for 1:1 alignment */
  columnWidth?: number;
  /** Exact fixed left string-gutter width in px — matches StandardStaffEngraver fixedHeaderWidth for 1:1 alignment */
  leftHeaderWidth?: number;
  /** Override visible string lanes so multi-bar spans keep identical cropped strings across every bar */
  forcedVisibleStringIndices?: number[];
  /** Hide the left string-number gutter (used on continuation bars within the same horizontal row) */
  hideStringGutter?: boolean;
  /** Stretch beat columns proportionally to fill 100% of container width for seamless multi-bar alignment */
  fillWidth?: boolean;
  /** Control outer vertical borders so adjacent bars join into one unbroken tablature row */
  leftBorderStyle?: 'outer' | 'none';
  rightBorderStyle?: 'outer' | 'dashed' | 'none';
  /** Reserve vertical chord / expressive-callout header height so multi-bar rows align pixel-for-pixel */
  reserveChordSpace?: boolean;
  reserveCalloutSpace?: boolean;
  /** Optional external scroll container disable so parent can synchronize staff + tab scroll */
  disableInternalScroll?: boolean;
  activeStepIdx?: number;
  selectedStepIdx?: number;
  onStepClick?: (globalStepIdx: number) => void;
  testId?: string;
}

export interface LedgerBeatColumn {
  step: TabStep;
  globalIdx: number;
  barlineAfter: boolean;
}

interface LedgerArc {
  fromCol: number;
  toCol: number;
  laneIdx: number;
  kind: 'tie' | 'slur';
}

interface CircledGripCapsule {
  colIdx: number;
  minLaneIdx: number;
  maxLaneIdx: number;
}

/**
 * Normalizes raw TabSteps into exact beat columns matching convertTabStepsToEngravedBeats:
 * `type === 'bar'` steps become `barlineAfter: true` on the preceding beat column so that
 * beat column `i` in Studio Ledger aligns 1:1 pixel-for-pixel with beat `i` in StandardStaffEngraver.
 */
export function buildLedgerBeatColumns(steps: TabStep[], globalOffset = 0): LedgerBeatColumn[] {
  const cols: LedgerBeatColumn[] = [];
  steps.forEach((step, idx) => {
    if (step.type === 'bar') {
      if (cols.length > 0) {
        cols[cols.length - 1].barlineAfter = true;
      }
      return;
    }
    cols.push({
      step,
      globalIdx: globalOffset + idx,
      barlineAfter: false
    });
  });
  return cols;
}

function resolveStepCalloutMark(step: TabStep): string {
  if (step.stepMark) return step.stepMark;
  if (!step.notes) return '';
  const vals = Object.values(step.notes);
  if (vals.some(n => Boolean(n?.squeeze))) return 'SQ';
  if (vals.some(n => Boolean(n?.releaseMark))) return 'RLS';
  if (vals.some(n => Boolean(n?.harmonic))) return 'CHIME';
  return '';
}

export const StudioLedgerTabEngraver: React.FC<StudioLedgerTabEngraverProps> = ({
  steps,
  psg,
  notationMode = 'semitone',
  onNotationModeChange,
  compactStrings = false,
  onCompactStringsChange,
  autoCropContiguous = true,
  showIntegratedRhythm = false,
  onToggleIntegratedRhythm,
  paperMode: paperModeProp = false,
  themeMode = 'auto',
  title,
  tuningLabel,
  keyLabel,
  compact = false,
  showInlineControls = false,
  collapsibleControls = false,
  playOnStepClick = true,
  columnWidth,
  leftHeaderWidth,
  forcedVisibleStringIndices,
  hideStringGutter = false,
  fillWidth = false,
  leftBorderStyle = 'outer',
  rightBorderStyle = 'outer',
  reserveChordSpace = false,
  reserveCalloutSpace = false,
  disableInternalScroll = false,
  activeStepIdx = -1,
  selectedStepIdx = -1,
  onStepClick,
  testId
}) => {
  const totalStrings = psg.notes.length;
  const domThemeLight = useIsLightTheme();
  const paperMode =
    themeMode === 'light'
      ? true
      : themeMode === 'dark'
      ? false
      : Boolean(paperModeProp || domThemeLight);
  const [controlsExpanded, setControlsExpanded] = React.useState<boolean>(!collapsibleControls);
  const showControlsPanel = !collapsibleControls || controlsExpanded;

  const playLedgerStep = React.useCallback(
    (step: TabStep) => {
      if (!playOnStepClick || !step || !step.notes || step.type === 'bar' || step.type === 'rest') {
        return;
      }
      soundEngine.init();
      Object.entries(step.notes).forEach(([sKey, noteVal]) => {
        if (!noteVal || noteVal.fret === undefined || noteVal.tie) return;
        const stringIdx = Number(sKey);
        const openStrName = psg.notes[stringIdx];
        if (!openStrName) return;
        const openMidi = new Note(openStrName).num;
        const delta = computeTabNoteSemitoneDelta(noteVal, stringIdx, psg);
        const soundingMidi = openMidi + noteVal.fret + delta;
        soundEngine.playNote(new Note(soundingMidi), {
          startNote: new Note(openMidi),
          stringIdx,
          fret: noteVal.fret,
          duration: 0.45
        });
      });
    },
    [playOnStepClick, psg]
  );

  const visibleStringIndices = React.useMemo(() => {
    if (forcedVisibleStringIndices && forcedVisibleStringIndices.length > 0) {
      return forcedVisibleStringIndices;
    }
    const all = Array.from({ length: totalStrings }, (_, i) => i);
    if (!compactStrings) return all;
    if (autoCropContiguous) {
      return computeContiguousActiveStringBand(steps, totalStrings, 4);
    }
    const active = all.filter(sIdx =>
      steps.some(st => st.type !== 'bar' && st.notes && st.notes[sIdx] !== undefined)
    );
    return active.length > 0 ? active : all.slice(0, Math.min(6, totalStrings));
  }, [forcedVisibleStringIndices, totalStrings, compactStrings, autoCropContiguous, steps]);

  const beatCols = React.useMemo(() => buildLedgerBeatColumns(steps), [steps]);
  const rhythmStems = React.useMemo(
    () => (showIntegratedRhythm ? computeTabStepRhythmStems(steps) : []),
    [showIntegratedRhythm, steps]
  );

  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const [measuredWidth, setMeasuredWidth] = React.useState<number>(0);

  React.useLayoutEffect(() => {
    if (!fillWidth) return;
    const el = rootRef.current;
    if (!el) return;
    const updateWidth = () => {
      const nextW = Math.floor(el.getBoundingClientRect().width);
      if (nextW > 0) setMeasuredWidth(prev => (prev === nextW ? prev : nextW));
    };
    updateWidth();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(updateWidth);
      ro.observe(el);
      return () => ro.disconnect();
    }
  }, [fillWidth]);

  const laneHeight = compact ? 16 : 22;
  const baseColW = columnWidth ?? (compact ? 42 : 54);
  const gutterW = hideStringGutter ? 0 : leftHeaderWidth ?? (compact ? 24 : 32);
  const colW =
    fillWidth && measuredWidth > gutterW + 16
      ? (measuredWidth - gutterW) / Math.max(1, beatCols.length)
      : baseColW;

  // Exact pixel-locked grid width so HTML columns and SVG ties/slurs/rhythms share identical coordinates
  const totalGridWidth =
    fillWidth && measuredWidth > gutterW + 16
      ? measuredWidth
      : gutterW + Math.max(1, beatCols.length) * colW;
  const totalGridHeight = visibleStringIndices.length * laneHeight;
  const gridTemplateCols = hideStringGutter
    ? beatCols.map(() => `${colW}px`).join(' ')
    : `${gutterW}px ${beatCols.map(() => `${colW}px`).join(' ')}`;

  // Palette: crisp black-ink-on-white Paper Ink vs Pedalgogue Dark Lacquer
  const inkRuleColor = paperMode ? '#1e293b' : 'rgba(148, 163, 184, 0.34)';
  const outerBorderColor = paperMode ? '#0f172a' : 'rgba(217, 160, 74, 0.55)';
  const dashedBarColor = paperMode ? '#334155' : 'rgba(217, 160, 74, 0.72)';
  const bgSurface = paperMode ? '#ffffff' : 'rgba(10, 14, 24, 0.94)';
  const gutterBg = paperMode ? '#f8fafc' : 'rgba(15, 23, 42, 0.96)';
  const inkTextClass = paperMode ? 'text-slate-950' : 'text-amber-100';
  const gutterTextClass = paperMode ? 'text-slate-900' : 'text-slate-400';
  const chordTextClass = paperMode ? 'text-slate-950' : 'text-amber-300';
  const tieStroke = paperMode ? '#0f172a' : '#38bdf8';
  const slurStroke = paperMode ? '#0f172a' : '#fbbf24';
  const rhythmInk = paperMode ? '#0f172a' : '#e2e8f0';

  const hasAnyChords = beatCols.some(item => Boolean(item.step.chordLabel));
  const stepCallouts = React.useMemo(
    () => beatCols.map(item => resolveStepCalloutMark(item.step)),
    [beatCols]
  );
  const hasAnyCallouts = stepCallouts.some(Boolean);

  // Compute exact pixel-accurate overhead tie/slur arcs + circled grip capsules
  const { arcs, gripCapsules } = React.useMemo(() => {
    const resultArcs: LedgerArc[] = [];
    const capsules: CircledGripCapsule[] = [];

    for (let colIdx = 0; colIdx < beatCols.length; colIdx++) {
      const curr = beatCols[colIdx].step;
      if (curr.notes) {
        const activeLanePositions: number[] = [];
        const circledLanePositions: number[] = [];
        visibleStringIndices.forEach((sIdx, laneIdx) => {
          const n = curr.notes?.[sIdx];
          if (n) {
            activeLanePositions.push(laneIdx);
            if (n.circled) circledLanePositions.push(laneIdx);
          }
        });
        if (curr.circledGrip && activeLanePositions.length >= 2) {
          capsules.push({
            colIdx,
            minLaneIdx: Math.min(...activeLanePositions),
            maxLaneIdx: Math.max(...activeLanePositions)
          });
        } else if (circledLanePositions.length >= 2) {
          capsules.push({
            colIdx,
            minLaneIdx: Math.min(...circledLanePositions),
            maxLaneIdx: Math.max(...circledLanePositions)
          });
        }
      }

      if (colIdx === 0) continue;
      const prev = beatCols[colIdx - 1].step;
      if (!prev.notes || !curr.notes) continue;

      const matchedLanes: { laneIdx: number; kind: 'tie' | 'slur' }[] = [];
      for (let laneIdx = 0; laneIdx < visibleStringIndices.length; laneIdx++) {
        const sIdx = visibleStringIndices[laneIdx];
        const kind = resolveTabConnectionKind(
          prev.notes[sIdx],
          curr.notes[sIdx],
          sIdx,
          psg,
          curr.articulation
        );
        if (kind) {
          matchedLanes.push({ laneIdx, kind });
        }
      }

      // Draw individual tie arcs for true ties (each tied string clearly connects its own notes across barlines too),
      // and collapse parallel multi-string slurs/slides into a single clean overhead slur on the top voice.
      let addedSlur = false;
      matchedLanes.forEach(m => {
        if (m.kind === 'tie') {
          resultArcs.push({ fromCol: colIdx - 1, toCol: colIdx, laneIdx: m.laneIdx, kind: 'tie' });
        } else if (!addedSlur) {
          resultArcs.push({ fromCol: colIdx - 1, toCol: colIdx, laneIdx: m.laneIdx, kind: 'slur' });
          addedSlur = true;
        }
      });
    }
    return { arcs: resultArcs, gripCapsules: capsules };
  }, [beatCols, visibleStringIndices, psg]);

  const rhythmSvgHeight = compact ? 20 : 24;

  const gridBody = (
    <div style={{ width: fillWidth ? '100%' : `${totalGridWidth}px` }} className={fillWidth ? 'block w-full' : 'inline-block'}>
      {/* Chord Symbol Header Row Above Top Rule */}
      {(hasAnyChords || reserveChordSpace) && (
        <div
          style={{ gridTemplateColumns: gridTemplateCols }}
          className="grid items-end pb-0.5"
        >
          {!hideStringGutter && <span />}
          {beatCols.map((item, cIdx) => (
            <span
              key={cIdx}
              className={`text-center font-serif italic font-black leading-none truncate px-0.5 ${
                compact ? 'text-[9.5px]' : 'text-xs'
              } ${chordTextClass}`}
            >
              {item.step.chordLabel || '\u00A0'}
            </span>
          ))}
        </div>
      )}

      {/* SQ / RLS / CHIME Steel Expressive Callouts Directly Above Top Rule */}
      {(hasAnyCallouts || reserveCalloutSpace) && (
        <div
          style={{ gridTemplateColumns: gridTemplateCols }}
          className="grid items-end pb-0.5"
          data-testid="ledger-step-callouts-row"
        >
          {!hideStringGutter && <span />}
          {stepCallouts.map((mark, cIdx) => (
            <span
              key={cIdx}
              className={`text-center font-mono font-black tracking-tight leading-none ${
                compact ? 'text-[8px]' : 'text-[9.5px]'
              } ${
                mark === 'SQ'
                  ? paperMode
                    ? 'text-amber-800'
                    : 'text-amber-300'
                  : mark === 'RLS'
                  ? paperMode
                    ? 'text-sky-800'
                    : 'text-sky-300'
                  : paperMode
                  ? 'text-emerald-800'
                  : 'text-emerald-300'
              }`}
              title={
                mark === 'SQ'
                  ? 'SQ — Volume Pedal Squeeze / Swell'
                  : mark === 'RLS'
                  ? 'RLS — Smooth Pedal / Knee Lever Release'
                  : mark === 'CHIME'
                  ? 'Chime / Harmonic'
                  : undefined
              }
            >
              {mark === 'CHIME' ? '*Chime' : mark || '\u00A0'}
            </span>
          ))}
        </div>
      )}

      {/* Boxed Ruled-Lane Ledger Grid + Pixel-Exact SVG Tie/Slur/Capsule Overlay */}
      <div
        className="relative box-border"
        style={{
          width: fillWidth ? '100%' : `${totalGridWidth}px`,
          backgroundColor: bgSurface,
          borderTop: `1.5px solid ${outerBorderColor}`,
          borderBottom: `1.5px solid ${outerBorderColor}`,
          borderLeft: leftBorderStyle === 'none' ? 'none' : `1.5px solid ${outerBorderColor}`,
          borderRight:
            rightBorderStyle === 'none'
              ? 'none'
              : rightBorderStyle === 'dashed'
              ? `1.5px dashed ${dashedBarColor}`
              : `1.5px solid ${outerBorderColor}`
        }}
      >
        {visibleStringIndices.map((sIdx, laneIdx) => (
          <div
            key={sIdx}
            style={{
              gridTemplateColumns: gridTemplateCols,
              height: `${laneHeight}px`,
              borderBottom:
                laneIdx < visibleStringIndices.length - 1
                  ? `1px solid ${inkRuleColor}`
                  : undefined
            }}
            className="grid items-center"
          >
            {/* Left String-Number Gutter (Rendered only on row start bars) */}
            {!hideStringGutter && (
              <div
                data-testid="ledger-string-gutter-cell"
                style={{
                  width: `${gutterW}px`,
                  backgroundColor: gutterBg,
                  borderRight: `1.5px solid ${outerBorderColor}`,
                  height: `${laneHeight}px`
                }}
                className={`flex items-center justify-center font-mono font-black leading-none ${
                  compact ? 'text-[8.5px]' : 'text-[10.5px]'
                } ${gutterTextClass}`}
              >
                {sIdx + 1}
              </div>
            )}

            {/* Beat Columns — Pixel-Locked Width, Blank Negative Space When Empty, Dashed Barlines on Right Border */}
            {beatCols.map((item, colIdx) => {
              const note = item.step.notes?.[sIdx];
              const isPlayingCol =
                activeStepIdx >= 0 && item.globalIdx === activeStepIdx;
              const isSelectedCol =
                selectedStepIdx >= 0 && item.globalIdx === selectedStepIdx;
              const baseFormatted = note
                ? formatFranklinTabNoteCell(note, sIdx, psg, notationMode)
                : '';
              const formatted = note?.harmonic && baseFormatted ? `${baseFormatted}*` : baseFormatted;
              const isIndividualCircled =
                Boolean(note?.circled) &&
                !gripCapsules.some(
                  cap => cap.colIdx === colIdx && laneIdx >= cap.minLaneIdx && laneIdx <= cap.maxLaneIdx
                );

              return (
                <div
                  key={colIdx}
                  onClick={
                    playOnStepClick || (onStepClick && item.globalIdx >= 0)
                      ? () => {
                          if (playOnStepClick) playLedgerStep(item.step);
                          if (onStepClick && item.globalIdx >= 0) onStepClick(item.globalIdx);
                        }
                      : undefined
                  }
                  style={{
                    width: `${colW}px`,
                    borderRight:
                      item.barlineAfter && colIdx < beatCols.length - 1
                        ? `1.5px dashed ${dashedBarColor}`
                        : undefined
                  }}
                  className={`h-full flex items-center justify-center tabular-nums whitespace-nowrap leading-none transition-colors ${
                    playOnStepClick || onStepClick ? 'cursor-pointer' : ''
                  } ${
                    isPlayingCol
                      ? paperMode
                        ? 'bg-emerald-200/70'
                        : 'bg-emerald-500/25'
                      : isSelectedCol
                      ? paperMode
                        ? 'bg-amber-200/60'
                        : 'bg-amber-500/20'
                      : ''
                  }`}
                >
                  {formatted && (
                    <span
                      className={`font-mono italic font-extrabold tracking-tight ${
                        compact ? 'text-[9.5px]' : 'text-[12.5px]'
                      } ${inkTextClass} ${
                        isIndividualCircled
                          ? `rounded-full border px-1 py-0.2 ${
                              paperMode ? 'border-slate-950' : 'border-amber-300'
                            }`
                          : ''
                      }`}
                    >
                      {formatted}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        ))}

        {/* Pixel-Exact SVG Overlay for Circled Target Grips + Overhead Cross-Barline Tie & Slur Arcs */}
        {(arcs.length > 0 || gripCapsules.length > 0) && (
          <svg
            width={totalGridWidth}
            height={totalGridHeight}
            viewBox={`0 0 ${totalGridWidth} ${totalGridHeight}`}
            className="absolute top-0 left-0 pointer-events-none overflow-visible"
            aria-hidden="true"
          >
            {gripCapsules.map((cap, idx) => {
              const cx = gutterW + cap.colIdx * colW + colW / 2;
              const boxW = Math.min(colW - 6, compact ? 26 : 32);
              const topY = cap.minLaneIdx * laneHeight + 1.5;
              const botY = (cap.maxLaneIdx + 1) * laneHeight - 1.5;
              return (
                <rect
                  key={`cap-${idx}`}
                  data-testid={`ledger-circled-grip-${cap.colIdx}`}
                  x={cx - boxW / 2}
                  y={topY}
                  width={boxW}
                  height={Math.max(laneHeight - 3, botY - topY)}
                  rx={boxW / 2}
                  fill="none"
                  stroke={slurStroke}
                  strokeWidth={compact ? 1.25 : 1.5}
                />
              );
            })}

            {arcs.map((arc, idx) => {
              const x1 = gutterW + arc.fromCol * colW + colW / 2;
              const x2 = gutterW + arc.toCol * colW + colW / 2;
              const midX = (x1 + x2) / 2;
              const anchorY = arc.laneIdx * laneHeight + (compact ? 2.5 : 3.5);
              const ctrlY = anchorY - (compact ? 6.5 : 8.5);
              return (
                <path
                  key={`arc-${idx}`}
                  data-testid={`ledger-arc-${arc.kind}-${arc.fromCol}-${arc.toCol}`}
                  d={`M ${x1.toFixed(1)} ${anchorY.toFixed(1)} Q ${midX.toFixed(1)} ${ctrlY.toFixed(1)} ${x2.toFixed(1)} ${anchorY.toFixed(1)}`}
                  fill="none"
                  stroke={arc.kind === 'tie' ? tieStroke : slurStroke}
                  strokeWidth={compact ? 1.3 : 1.6}
                  strokeLinecap="round"
                />
              );
            })}
          </svg>
        )}
      </div>

      {/* Integrated Tab Rhythm Lane (Stems, Beamed 8ths/16ths, Dots, Triplets & Rests Below Box) */}
      {showIntegratedRhythm && rhythmStems.length > 0 && (
        <svg
          data-testid="ledger-integrated-rhythm-svg"
          width={totalGridWidth}
          height={rhythmSvgHeight}
          viewBox={`0 0 ${totalGridWidth} ${rhythmSvgHeight}`}
          className="block pointer-events-none overflow-visible"
          aria-label="Integrated tab rhythm notation"
        >
          {rhythmStems.map((st, idx) => {
            const cx = gutterW + st.colIdx * colW + colW / 2;
            const stemTop = 2;
            const beamY1 = rhythmSvgHeight - 4;
            const beamY2 = rhythmSvgHeight - 7.5;
            const barAfter = beatCols[st.colIdx]?.barlineAfter;

            return (
              <g key={idx}>
                {/* Continuation dashed barline through rhythm strip */}
                {barAfter && st.colIdx < beatCols.length - 1 && (
                  <line
                    x1={gutterW + (st.colIdx + 1) * colW}
                    y1={0}
                    x2={gutterW + (st.colIdx + 1) * colW}
                    y2={rhythmSvgHeight}
                    stroke={dashedBarColor}
                    strokeWidth={1.1}
                    strokeDasharray="2.5 2.5"
                  />
                )}

                {st.isRest ? (
                  <g>
                    {renderEngravedRestGlyph(
                      cx,
                      Math.max(2, stemTop - 2),
                      rhythmSvgHeight - 5,
                      st.duration === 'w' ||
                        st.duration === 'h' ||
                        st.duration === 'q' ||
                        st.duration === '8' ||
                        st.duration === '16'
                        ? st.duration
                        : 'q',
                      rhythmInk,
                      st.dotted,
                      rhythmInk
                    )}
                  </g>
                ) : st.duration === 'w' ? (
                  <ellipse
                    cx={cx}
                    cy={rhythmSvgHeight / 2}
                    rx={4.2}
                    ry={2.8}
                    fill="none"
                    stroke={rhythmInk}
                    strokeWidth={1.35}
                  />
                ) : (
                  <>
                    {/* Vertical Stem */}
                    <line
                      x1={cx}
                      y1={st.duration === 'h' ? stemTop + 4 : stemTop}
                      x2={cx}
                      y2={beamY1}
                      stroke={rhythmInk}
                      strokeWidth={1.3}
                    />
                    {/* Half-note open diamond/ring marker on stem */}
                    {st.duration === 'h' && (
                      <circle
                        cx={cx}
                        cy={stemTop + 2.5}
                        r={2.3}
                        fill="none"
                        stroke={rhythmInk}
                        strokeWidth={1.25}
                      />
                    )}
                    {/* Standalone 8th / 16th flags when not beamed to neighbor */}
                    {(st.duration === '8' || st.duration === '16') &&
                      st.beamLeft === 0 &&
                      st.beamRight === 0 && (
                        <>
                          <path
                            d={`M ${cx} ${beamY1} Q ${cx + 5} ${beamY1 - 4}, ${cx + 4} ${beamY1 - 8}`}
                            fill="none"
                            stroke={rhythmInk}
                            strokeWidth={1.4}
                            strokeLinecap="round"
                          />
                          {st.duration === '16' && (
                            <path
                              d={`M ${cx} ${beamY2} Q ${cx + 5} ${beamY2 - 4}, ${cx + 4} ${beamY2 - 7}`}
                              fill="none"
                              stroke={rhythmInk}
                              strokeWidth={1.3}
                              strokeLinecap="round"
                            />
                          )}
                        </>
                      )}
                    {/* Left Horizontal Beams */}
                    {st.beamLeft >= 1 && (
                      <line
                        x1={cx - colW / 2}
                        y1={beamY1}
                        x2={cx}
                        y2={beamY1}
                        stroke={rhythmInk}
                        strokeWidth={2.2}
                      />
                    )}
                    {st.beamLeft >= 2 && (
                      <line
                        x1={cx - colW / 2}
                        y1={beamY2}
                        x2={cx}
                        y2={beamY2}
                        stroke={rhythmInk}
                        strokeWidth={1.8}
                      />
                    )}
                    {/* Right Horizontal Beams */}
                    {st.beamRight >= 1 && (
                      <line
                        x1={cx}
                        y1={beamY1}
                        x2={cx + colW / 2}
                        y2={beamY1}
                        stroke={rhythmInk}
                        strokeWidth={2.2}
                      />
                    )}
                    {st.beamRight >= 2 && (
                      <line
                        x1={cx}
                        y1={beamY2}
                        x2={cx + colW / 2}
                        y2={beamY2}
                        stroke={rhythmInk}
                        strokeWidth={1.8}
                      />
                    )}
                    {/* Augmentation Dot */}
                    {st.dotted && (
                      <circle
                        cx={cx + 5.5}
                        cy={beamY1 - 4.5}
                        r={1.5}
                        fill={rhythmInk}
                      />
                    )}
                    {/* Triplet Numeral 3 */}
                    {(st.tripletPos === 'mid' || st.tripletPos === 'single') && (
                      <text
                        x={cx}
                        y={rhythmSvgHeight - 0.5}
                        textAnchor="middle"
                        fontSize={8.5}
                        fontWeight="800"
                        fontStyle="italic"
                        fill={rhythmInk}
                      >
                        3
                      </text>
                    )}
                  </>
                )}
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );

  return (
    <div
      ref={rootRef}
      data-testid={testId || 'studio-ledger-tab-engraver'}
      data-notation-mode={notationMode}
      data-compact-strings={compactStrings ? 'true' : 'false'}
      data-integrated-rhythm={showIntegratedRhythm ? 'true' : 'false'}
      data-hide-gutter={hideStringGutter ? 'true' : 'false'}
      data-visible-strings={visibleStringIndices.join(',')}
      className={`studio-ledger-tab-root w-full select-none ${
        paperMode ? 'text-slate-950' : 'text-slate-100'
      }`}
    >
      {(title || tuningLabel || keyLabel || showInlineControls) && (
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
          <div className="flex items-baseline gap-2 min-w-0">
            {tuningLabel && (
              <span
                className={`font-serif italic font-black tracking-tight ${
                  compact ? 'text-[10px]' : 'text-xs'
                } ${chordTextClass}`}
              >
                {tuningLabel}
              </span>
            )}
            {title && (
              <span
                className={`font-mono font-bold truncate ${
                  compact ? 'text-[9.5px]' : 'text-xs'
                } ${paperMode ? 'text-slate-900' : 'text-slate-200'}`}
              >
                {title}
              </span>
            )}
            {keyLabel && (
              <span
                className={`font-serif italic ${compact ? 'text-[9px]' : 'text-[11px]'} ${
                  paperMode ? 'text-slate-700' : 'text-slate-400'
                }`}
              >
                {keyLabel}
              </span>
            )}
          </div>

          {showInlineControls && (
            <div className="flex items-center gap-1 no-print shrink-0 flex-wrap justify-end">
              {collapsibleControls && (
                <button
                  type="button"
                  data-testid="ledger-options-toggle"
                  onClick={e => {
                    e.stopPropagation();
                    setControlsExpanded(prev => !prev);
                  }}
                  className={`px-1.5 py-0.5 rounded border text-[8.5px] font-mono font-bold cursor-pointer transition-colors ${
                    controlsExpanded
                      ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                      : paperMode
                      ? 'bg-slate-100 border-slate-300 text-slate-700 hover:text-slate-950'
                      : 'bg-slate-900/90 border-slate-700/80 text-slate-400 hover:text-white'
                  }`}
                  title="Show or collapse Ledger display options"
                >
                  {controlsExpanded ? 'Options ▴' : 'Options ▾'}
                </button>
              )}

              {showControlsPanel && onNotationModeChange && (
                <div
                  className={`inline-flex rounded border p-0.5 text-[8.5px] font-mono ${
                    paperMode
                      ? 'bg-slate-100 border-slate-300'
                      : 'bg-slate-900/90 border-slate-700/80'
                  }`}
                >
                  <button
                    type="button"
                    data-testid="ledger-mode-semitone"
                    onClick={e => {
                      e.stopPropagation();
                      onNotationModeChange('semitone');
                    }}
                    className={`px-1.5 py-0.5 rounded-xs font-bold cursor-pointer transition-colors ${
                      notationMode === 'semitone'
                        ? 'bg-amber-500 text-slate-950'
                        : paperMode
                        ? 'text-slate-600 hover:text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                    title="Semitone Pitch-Shift Shorthand (+, ++, -, --)"
                  >
                    ± Semi
                  </button>
                  <button
                    type="button"
                    data-testid="ledger-mode-pedal"
                    onClick={e => {
                      e.stopPropagation();
                      onNotationModeChange('pedal');
                    }}
                    className={`px-1.5 py-0.5 rounded-xs font-bold cursor-pointer transition-colors ${
                      notationMode === 'pedal'
                        ? 'bg-amber-500 text-slate-950'
                        : paperMode
                        ? 'text-slate-600 hover:text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                    title="Explicit Pedal & Knee Lever Letters (A, B, C, LKL...)"
                  >
                    A/B
                  </button>
                </div>
              )}

              {showControlsPanel && onCompactStringsChange && (
                <button
                  type="button"
                  data-testid="ledger-compact-strings-toggle"
                  onClick={e => {
                    e.stopPropagation();
                    onCompactStringsChange(!compactStrings);
                  }}
                  className={`px-1.5 py-0.5 rounded border text-[8.5px] font-mono font-bold cursor-pointer transition-colors ${
                    compactStrings
                      ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                      : paperMode
                      ? 'bg-slate-100 border-slate-300 text-slate-700 hover:text-slate-950'
                      : 'bg-slate-900/90 border-slate-700/80 text-slate-400 hover:text-white'
                  }`}
                  title={
                    compactStrings
                      ? 'Auto-Cropped to active contiguous string band — click for full neck'
                      : `Showing all ${totalStrings} string lanes — click to auto-crop active strings`
                  }
                >
                  {compactStrings
                    ? `Crop (${visibleStringIndices[0] + 1}–${visibleStringIndices[visibleStringIndices.length - 1] + 1})`
                    : `All ${totalStrings}`}
                </button>
              )}

              {showControlsPanel && onToggleIntegratedRhythm && (
                <button
                  type="button"
                  data-testid="ledger-integrated-rhythm-toggle"
                  onClick={e => {
                    e.stopPropagation();
                    onToggleIntegratedRhythm(!showIntegratedRhythm);
                  }}
                  className={`px-1.5 py-0.5 rounded border text-[8.5px] font-mono font-bold cursor-pointer transition-colors ${
                    showIntegratedRhythm
                      ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                      : paperMode
                      ? 'bg-slate-100 border-slate-300 text-slate-700 hover:text-slate-950'
                      : 'bg-slate-900/90 border-slate-700/80 text-slate-400 hover:text-white'
                  }`}
                  title="Toggle integrated note stems, beams & rests directly below tab"
                >
                  ♪ Stems
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {disableInternalScroll ? (
        gridBody
      ) : (
        <div className="overflow-x-auto studio-scroll">{gridBody}</div>
      )}
    </div>
  );
};
