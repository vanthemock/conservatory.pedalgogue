import React from 'react';
import { NoteDuration, TabBeat } from '../types/pedalSteel';
import { PedalSteelGuitar, Note } from '../utils/musicTheory';
import {
  StaffClefMode,
  StaffAccidentalInputMode,
  computeEngravedScoreLayout,
  staffLineOffsetToMidi,
  findOptimalPedalSteelTabForPitch,
  getKeySignatureSpec,
  EngravedBeatLayout,
  EngravedStaffNote,
  VOICE_COLOR_PALETTE
} from '../utils/notationEngravingEngine';
import { soundEngine } from '../services/soundEngine';
import { useIsLightTheme } from '../contexts/StudioContexts';
import {
  computeAutoScrollTargetLeft,
  computeChunkedVirtualWindow,
  getPsgTuningSignature
} from '../utils/tabPlaybackWindowing';

interface StandardStaffEngraverProps {
  beats: TabBeat[];
  psg: PedalSteelGuitar;
  timeSig?: string;
  keySignatureRoot?: string;
  clefMode?: StaffClefMode;
  preferFlats?: boolean;
  activeBeatIdx?: number;
  selectedBeatIdx?: number;
  selectedBeatRange?: { startBeatIdx: number; endBeatIdx: number } | null;
  rangeSelectMode?: boolean;
  columnWidth?: number;
  leftHeaderWidth?: number;
  paperMode?: boolean;
  lightMode?: boolean;
  themeMode?: 'auto' | 'light' | 'dark';
  voiceColorCoding?: boolean;
  showErgonomicWarnings?: boolean;
  showTabAnnotations?: boolean;
  startBeatNumberOffset?: number;
  interactive?: boolean;
  compact?: boolean;
  accidentalInput?: StaffAccidentalInputMode;
  preferredFret?: number | null;
  disableInternalScroll?: boolean;
  fixedHeaderWidth?: number;
  customBeatXPositions?: number[];
  customBarXPositions?: number[];
  customTotalWidth?: number;
  visibleBeatRange?: { start: number; end: number };
  onSelectBeat?: (beatIdx: number, isShiftKey?: boolean) => void;
  onToggleStaffPitchOnBeat?: (
    beatIdx: number,
    midi: number,
    existingNote?: EngravedStaffNote
  ) => void;
}

interface StaffEngraverColors {
  staffLineColor: string;
  barlineColor: string;
  noteColor: string;
  activeColor: string;
  selectedBg: string;
  rangeSelectedBg: string;
  playingBg: string;
  beamColor: string;
  mechBadgeColor: string;
  restGlyphColor: string;
}

interface StemGeom {
  stemX: number;
  stemY1: number;
  stemY2: number;
}

interface HoverCellTarget {
  beatIdx: number;
  clef: 'treble' | 'bass';
  offset: number;
}

const STAFF_HIT_OFFSETS = [-4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const ACTIVE_CLEFS_BY_MODE: Record<StaffClefMode, readonly ('treble' | 'bass')[]> = {
  treble: ['treble'],
  bass: ['bass'],
  grand: ['treble', 'bass']
};

function computeBottomLineY(
  clefMode: StaffClefMode,
  clef: 'treble' | 'bass',
  topPadding: number,
  staffHeight: number,
  grandStaffGap: number
): number {
  if (clefMode === 'treble' || clefMode === 'bass') {
    return topPadding + staffHeight;
  }
  if (clef === 'treble') {
    return topPadding + staffHeight;
  }
  return topPadding + staffHeight + grandStaffGap + staffHeight;
}

function computeOffsetY(
  clefMode: StaffClefMode,
  clef: 'treble' | 'bass',
  staffLineOffset: number,
  topPadding: number,
  staffHeight: number,
  grandStaffGap: number,
  stepSpacing: number
): number {
  const bottomY = computeBottomLineY(clefMode, clef, topPadding, staffHeight, grandStaffGap);
  return bottomY - staffLineOffset * stepSpacing;
}

/**
 * Renders a pure vector SVG accidental ('#', 'b', or 'n') centered at (cx, cy),
 * guaranteeing crisp engraving on all operating systems without requiring external music fonts.
 */
function renderVectorAccidental(
  accType: '#' | 'b' | 'n',
  cx: number,
  cy: number,
  color: string,
  keyOrTestId?: string
) {
  if (accType === '#') {
    return (
      <g key={keyOrTestId} data-testid={keyOrTestId} pointerEvents="none">
        <line x1={cx - 1.6} y1={cy - 5.5} x2={cx - 1.6} y2={cy + 5.5} stroke={color} strokeWidth={1.15} />
        <line x1={cx + 1.6} y1={cy - 5.8} x2={cx + 1.6} y2={cy + 5.2} stroke={color} strokeWidth={1.15} />
        <line x1={cx - 3.4} y1={cy - 1.2} x2={cx + 3.4} y2={cy - 2.6} stroke={color} strokeWidth={1.85} />
        <line x1={cx - 3.4} y1={cy + 2.6} x2={cx + 3.4} y2={cy + 1.2} stroke={color} strokeWidth={1.85} />
      </g>
    );
  }
  if (accType === 'b') {
    return (
      <g key={keyOrTestId} data-testid={keyOrTestId} pointerEvents="none">
        <line x1={cx - 2.0} y1={cy - 7.2} x2={cx - 2.0} y2={cy + 3.0} stroke={color} strokeWidth={1.25} strokeLinecap="round" />
        <path
          d={`M ${cx - 2.0} ${cy - 1.0} C ${cx + 2.6} ${cy - 3.0}, ${cx + 3.0} ${cy + 1.6}, ${cx - 2.0} ${cy + 3.0}`}
          fill="none"
          stroke={color}
          strokeWidth={1.45}
          strokeLinejoin="round"
        />
      </g>
    );
  }
  return (
    <g key={keyOrTestId} data-testid={keyOrTestId} pointerEvents="none">
      <line x1={cx - 1.7} y1={cy - 5.8} x2={cx - 1.7} y2={cy + 2.8} stroke={color} strokeWidth={1.2} />
      <line x1={cx + 1.7} y1={cy - 2.8} x2={cx + 1.7} y2={cy + 5.8} stroke={color} strokeWidth={1.2} />
      <line x1={cx - 1.9} y1={cy - 1.4} x2={cx + 1.9} y2={cy - 2.6} stroke={color} strokeWidth={1.8} />
      <line x1={cx - 1.9} y1={cy + 2.6} x2={cx + 1.9} y2={cy + 1.4} stroke={color} strokeWidth={1.8} />
    </g>
  );
}

/**
 * Renders an authentic, VexFlow-aligned vector SVG rest glyph directly onto a 5-line staff (`treble` or `bass`).
 */
function renderStaffRestOnClefSvg(
  clefMode: StaffClefMode,
  clef: 'treble' | 'bass',
  centerX: number,
  dur: NoteDuration,
  dotted: boolean | undefined,
  isSecondaryClef: boolean,
  isLightEngraving: boolean,
  restGlyphColor: string,
  topPadding: number,
  staffHeight: number,
  grandStaffGap: number,
  stepSpacing: number,
  compact: boolean
) {
  const color = isSecondaryClef
    ? isLightEngraving
      ? '#000000'
      : '#94a3b8'
    : restGlyphColor;
  const opacity = isSecondaryClef ? 0.72 : 1;
  const getY = (off: number) =>
    computeOffsetY(clefMode, clef, off, topPadding, staffHeight, grandStaffGap, stepSpacing);
  const line4Y = getY(6);
  const line3Y = getY(4);
  const space3Y = getY(5);
  const blockH = stepSpacing * 1.1;
  const blockW = compact ? 9.6 : 11.2;

  if (dur === 'w') {
    return (
      <g key={`rest-${clef}`} opacity={opacity} pointerEvents="none">
        <line
          x1={centerX - blockW * 0.75}
          y1={line4Y}
          x2={centerX + blockW * 0.75}
          y2={line4Y}
          stroke={color}
          strokeWidth={1.6}
        />
        <rect
          x={centerX - blockW / 2}
          y={line4Y}
          width={blockW}
          height={blockH}
          fill={color}
          rx={0.7}
        />
        {dotted && (
          <circle cx={centerX + blockW / 2 + 4.5} cy={space3Y} r={1.8} fill={color} />
        )}
      </g>
    );
  }

  if (dur === 'h') {
    return (
      <g key={`rest-${clef}`} opacity={opacity} pointerEvents="none">
        <line
          x1={centerX - blockW * 0.75}
          y1={line3Y}
          x2={centerX + blockW * 0.75}
          y2={line3Y}
          stroke={color}
          strokeWidth={1.6}
        />
        <rect
          x={centerX - blockW / 2}
          y={line3Y - blockH}
          width={blockW}
          height={blockH}
          fill={color}
          rx={0.7}
        />
        {dotted && (
          <circle cx={centerX + blockW / 2 + 4.5} cy={space3Y} r={1.8} fill={color} />
        )}
      </g>
    );
  }

  if (dur === '8') {
    const topY = getY(6.2);
    const botY = getY(1.8);
    const hookY = getY(5.0);
    return (
      <g key={`rest-${clef}`} opacity={opacity} pointerEvents="none">
        <line
          x1={centerX + 3.8}
          y1={topY + 1.5}
          x2={centerX - 2.2}
          y2={botY}
          stroke={color}
          strokeWidth={2.0}
          strokeLinecap="round"
        />
        <path
          d={`M ${centerX - 2.8} ${hookY} Q ${centerX + 0.6} ${hookY + 2.8} ${centerX + 3.5} ${topY + 2.2}`}
          fill="none"
          stroke={color}
          strokeWidth={1.9}
          strokeLinecap="round"
        />
        <circle cx={centerX - 2.9} cy={hookY - 0.4} r={2.2} fill={color} />
        {dotted && <circle cx={centerX + 7.5} cy={space3Y} r={1.8} fill={color} />}
      </g>
    );
  }

  if (dur === '16' || dur === '32') {
    const topY = getY(6.5);
    const botY = getY(1.0);
    const hook1Y = getY(5.3);
    const hook2Y = getY(3.3);
    return (
      <g key={`rest-${clef}`} opacity={opacity} pointerEvents="none">
        <line
          x1={centerX + 4.4}
          y1={topY + 1.2}
          x2={centerX - 2.8}
          y2={botY}
          stroke={color}
          strokeWidth={2.0}
          strokeLinecap="round"
        />
        <path
          d={`M ${centerX - 2.1} ${hook1Y} Q ${centerX + 1.2} ${hook1Y + 2.5} ${centerX + 4.0} ${topY + 2.0}`}
          fill="none"
          stroke={color}
          strokeWidth={1.8}
          strokeLinecap="round"
        />
        <circle cx={centerX - 2.3} cy={hook1Y - 0.3} r={2.05} fill={color} />
        <path
          d={`M ${centerX - 3.9} ${hook2Y} Q ${centerX - 0.6} ${hook2Y + 2.5} ${centerX + 2.1} ${hook2Y - 1.5}`}
          fill="none"
          stroke={color}
          strokeWidth={1.8}
          strokeLinecap="round"
        />
        <circle cx={centerX - 4.1} cy={hook2Y - 0.3} r={2.05} fill={color} />
        {dotted && <circle cx={centerX + 8.0} cy={space3Y} r={1.8} fill={color} />}
      </g>
    );
  }

  // Quarter Rest ('q')
  const qTopY = getY(6.7);
  const qMidTopY = getY(5.1);
  const qMidBotY = getY(3.5);
  const qHookTopY = getY(2.3);
  const qBotY = getY(1.2);
  return (
    <g key={`rest-${clef}`} opacity={opacity} pointerEvents="none">
      <path
        d={`M ${centerX - 1.5} ${qTopY} L ${centerX + 3.8} ${qMidTopY} L ${centerX - 2.8} ${qMidBotY} L ${centerX + 3.0} ${qHookTopY} C ${centerX - 2.2} ${qHookTopY - 0.6} ${centerX - 4.2} ${qBotY - 1.0} ${centerX - 0.3} ${qBotY + 1.0}`}
        fill="none"
        stroke={color}
        strokeWidth={2.35}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {dotted && <circle cx={centerX + 7.5} cy={space3Y} r={1.8} fill={color} />}
    </g>
  );
}

interface StaffBeatColumnProps {
  bIdx: number;
  layout: EngravedBeatLayout | undefined;
  nextMeasureIdx: number | null;
  hasNextLayout: boolean;
  nextLayout?: EngravedBeatLayout;
  nextColX?: number;
  stemGeom: StemGeom;
  nextStemGeom: StemGeom | undefined;
  colX: number;
  columnWidth: number;
  svgHeight: number;
  topPadding: number;
  staffHeight: number;
  grandStaffGap: number;
  stepSpacing: number;
  sysTopY: number;
  sysBottomY: number;
  clefMode: StaffClefMode;
  compact: boolean;
  paperMode: boolean;
  isLightEngraving: boolean;
  voiceColorCoding: boolean;
  showErgonomicWarnings: boolean;
  showTabAnnotations: boolean;
  startBeatNumberOffset: number;
  rangeSelectMode: boolean;
  accidentalInput: StaffAccidentalInputMode;
  keySignatureRoot: string;
  preferredFret: number | null;
  hasCustomBarXPositions: boolean;
  interactive: boolean;
  showHitZones: boolean;
  isPlaying: boolean;
  isSelected: boolean;
  showSelectedPlayheadLine: boolean;
  isInSelectedRange: boolean;
  hasSelectedBeatRange: boolean;
  hoveredClef: 'treble' | 'bass' | null;
  hoveredOffset: number | null;
  tuningPsg: PedalSteelGuitar;
  colors: StaffEngraverColors;
  onSelectBeatRef: React.RefObject<((beatIdx: number, isShiftKey?: boolean) => void) | undefined>;
  onToggleStaffPitchOnBeatRef: React.RefObject<
    ((beatIdx: number, midi: number, existingNote?: EngravedStaffNote) => void) | undefined
  >;
  onHoverChange: (next: HoverCellTarget | null) => void;
}

const StaffBeatColumn: React.FC<StaffBeatColumnProps> = React.memo(
  ({
    bIdx,
    layout,
    nextMeasureIdx,
    hasNextLayout,
    nextLayout,
    nextColX,
    stemGeom,
    nextStemGeom,
    colX,
    columnWidth,
    svgHeight,
    topPadding,
    staffHeight,
    grandStaffGap,
    stepSpacing,
    sysTopY,
    sysBottomY,
    clefMode,
    compact,
    paperMode,
    isLightEngraving,
    voiceColorCoding,
    showErgonomicWarnings,
    showTabAnnotations,
    startBeatNumberOffset,
    rangeSelectMode,
    accidentalInput,
    keySignatureRoot,
    preferredFret,
    hasCustomBarXPositions,
    interactive,
    showHitZones,
    isPlaying,
    isSelected,
    showSelectedPlayheadLine,
    isInSelectedRange,
    hasSelectedBeatRange,
    hoveredClef,
    hoveredOffset,
    tuningPsg,
    colors,
    onSelectBeatRef,
    onToggleStaffPitchOnBeatRef,
    onHoverChange
  }) => {
    const isGhostColumn = !layout;
    const centerX = colX + columnWidth / 2;
    const dur = layout?.beat.duration || 'q';
    const isHollow = dur === 'w' || dur === 'h';
    const hasStem = dur !== 'w';
    const allNotes = layout?.notes || [];
    const getOffsetY = (clef: 'treble' | 'bass', offset: number) =>
      computeOffsetY(clefMode, clef, offset, topPadding, staffHeight, grandStaffGap, stepSpacing);

    const isMeasureEnd =
      !isGhostColumn &&
      (!hasNextLayout || nextMeasureIdx !== layout.measureIdx);
    const barStyle = isGhostColumn
      ? (bIdx + 1) % 4 === 0
        ? 'single'
        : 'none'
      : layout.beat.barlineAfter && layout.beat.barlineAfter !== 'none'
      ? layout.beat.barlineAfter
      : isMeasureEnd
      ? 'single'
      : 'none';

    const activeClefs = ACTIVE_CLEFS_BY_MODE[clefMode];

    return (
      <g>
        {/* Active / Selected / Range-Selected / Ghost Beat Column Background */}
        {(isPlaying || isSelected || isInSelectedRange) && (
          <g pointerEvents="none">
            <rect
              x={colX + 1}
              y={hasSelectedBeatRange ? 16 : 4}
              width={columnWidth - 2}
              height={svgHeight - (hasSelectedBeatRange ? 20 : 8)}
              rx={4}
              fill={
                isPlaying
                  ? colors.playingBg
                  : isInSelectedRange
                  ? colors.rangeSelectedBg
                  : colors.selectedBg
              }
              stroke={
                isPlaying
                  ? '#10b981'
                  : isInSelectedRange
                  ? 'rgba(16, 185, 129, 0.45)'
                  : '#f59e0b'
              }
              strokeWidth={isPlaying ? 2 : 1}
            />
            {(isPlaying || showSelectedPlayheadLine) && !paperMode && (
              <line
                data-testid="staff-playhead-line"
                x1={colX + 2}
                y1={hasSelectedBeatRange ? 16 : 4}
                x2={colX + 2}
                y2={svgHeight - 4}
                stroke={isPlaying ? '#10b981' : '#f59e0b'}
                strokeWidth={isPlaying ? 3 : 2}
              />
            )}
          </g>
        )}
        {isGhostColumn && (
          <rect
            x={colX + 2}
            y={topPadding - 6}
            width={columnWidth - 4}
            height={sysBottomY - topPadding + 12}
            rx={4}
            fill={isLightEngraving ? 'rgba(148, 163, 184, 0.08)' : 'rgba(30, 41, 59, 0.28)'}
            stroke={isLightEngraving ? 'rgba(100, 116, 139, 0.35)' : 'rgba(51, 65, 85, 0.45)'}
            strokeDasharray="3 3"
          />
        )}

        {/* Beat Index & Chord Symbol Header */}
        <g
          className="cursor-pointer tab-beat-header"
          data-testid={`staff-beat-header-${bIdx}`}
          data-beat-idx={bIdx}
          data-beat-num={startBeatNumberOffset + bIdx + 1}
          data-chord-label={layout?.beat.chordLabel || ''}
          onClick={e =>
            onSelectBeatRef.current?.(bIdx, Boolean(e.shiftKey || rangeSelectMode))
          }
        >
          <rect
            x={colX + 2}
            y={hasSelectedBeatRange ? 15 : 2}
            width={columnWidth - 4}
            height={20}
            fill="transparent"
          />
          {!compact && (
            <text
              x={centerX}
              y={hasSelectedBeatRange ? 24 : 12}
              fontSize={8.5}
              fontWeight="700"
              fill={
                isInSelectedRange
                  ? '#34d399'
                  : isSelected
                  ? '#0284c7'
                  : isGhostColumn
                  ? '#64748b'
                  : isLightEngraving
                  ? '#334155'
                  : '#94a3b8'
              }
              textAnchor="middle"
              fontFamily="monospace"
            >
              {isGhostColumn
                ? `+B${startBeatNumberOffset + bIdx + 1}`
                : `B${startBeatNumberOffset + bIdx + 1}`}
            </text>
          )}
          {layout?.beat.chordLabel && (
            <text
              x={centerX}
              y={compact ? 13 : hasSelectedBeatRange ? 33 : 23}
              fontSize={compact ? 9.5 : 10.5}
              fontWeight="800"
              fill={isLightEngraving ? '#000000' : '#fbbf24'}
              textAnchor="middle"
              fontFamily="monospace"
            >
              {layout.beat.chordLabel}
            </text>
          )}
        </g>

        {/* Interactive Staff Step Hit Zones for Bi-Directional Staff-to-Tab Input (skipped during active playback) */}
        {showHitZones &&
          activeClefs.map(c => (
            <g key={`hit-${c}-${bIdx}`}>
              {STAFF_HIT_OFFSETS.map(off => {
                const y = getOffsetY(c, off);
                const isHovered = hoveredClef === c && hoveredOffset === off;
                const existingAtStep = isHovered
                  ? allNotes.find(n => n.clef === c && n.staffLineOffset === off)
                  : undefined;

                let hoverPreviewText = '';
                if (isHovered && !existingAtStep) {
                  const { midi: hMidi, pitchName: hPitch } = staffLineOffsetToMidi(
                    c,
                    off,
                    accidentalInput,
                    keySignatureRoot
                  );
                  const occupied = new Set(allNotes.map(n => n.stringIdx));
                  const beatAvgFret =
                    allNotes.length > 0
                      ? Math.round(
                          allNotes.reduce((a, b) => a + b.fret, 0) / allNotes.length
                        )
                      : preferredFret;
                  const solved = findOptimalPedalSteelTabForPitch(
                    hMidi,
                    tuningPsg,
                    beatAvgFret,
                    occupied
                  );
                  hoverPreviewText = solved
                    ? `${hPitch} → S${solved.stringIdx + 1}:${solved.cellToken}`
                    : hPitch;
                }

                return (
                  <g key={off}>
                    {isHovered && !existingAtStep && (
                      <g pointerEvents="none" style={{ pointerEvents: 'none' }}>
                        {off <= -2 || off >= 10 ? (
                          <line
                            x1={centerX - 9}
                            y1={y}
                            x2={centerX + 9}
                            y2={y}
                            stroke={colors.activeColor}
                            strokeWidth={1.2}
                            strokeDasharray="2 1"
                          />
                        ) : null}
                        <ellipse
                          cx={centerX}
                          cy={y}
                          rx={5.2}
                          ry={3.6}
                          transform={`rotate(-18 ${centerX} ${y})`}
                          fill={colors.activeColor}
                          fillOpacity={0.5}
                          stroke={colors.activeColor}
                          strokeWidth={1.1}
                        />
                        {hoverPreviewText && (
                          <g transform={`translate(${centerX}, ${Math.max(12, y - 11)})`}>
                            <rect
                              x={-36}
                              y={-9}
                              width={72}
                              height={12}
                              rx={3}
                              fill="#0f172a"
                              stroke={colors.activeColor}
                              strokeWidth={0.8}
                            />
                            <text
                              x={0}
                              y={0}
                              fontSize={8}
                              fontWeight="800"
                              fill="#38bdf8"
                              textAnchor="middle"
                              fontFamily="monospace"
                            >
                              {hoverPreviewText}
                            </text>
                          </g>
                        )}
                      </g>
                    )}
                    <rect
                      x={colX + 3}
                      y={y - stepSpacing / 2}
                      width={columnWidth - 6}
                      height={stepSpacing}
                      fill="transparent"
                      className="cursor-pointer"
                      data-testid={`staff-hit-${c}-b${bIdx}-off${off}`}
                      onMouseEnter={() =>
                        onHoverChange({ beatIdx: bIdx, clef: c, offset: off })
                      }
                      onMouseLeave={() => onHoverChange(null)}
                      onClick={e => {
                        e.stopPropagation();
                        if (rangeSelectMode || e.shiftKey) {
                          onSelectBeatRef.current?.(bIdx, true);
                          return;
                        }
                        const clickExisting = allNotes.find(
                          n => n.clef === c && n.staffLineOffset === off
                        );
                        const { midi } = staffLineOffsetToMidi(
                          c,
                          off,
                          accidentalInput,
                          keySignatureRoot
                        );
                        onToggleStaffPitchOnBeatRef.current?.(bIdx, midi, clickExisting);
                      }}
                    />
                  </g>
                );
              })}
            </g>
          ))}

        {/* Authentic Vector SVG Rest Glyph when beat is an explicit rest */}
        {!isGhostColumn && layout.beat.isRest && (
          <g data-testid={`staff-rest-b${bIdx}`}>
            {(clefMode === 'treble' || clefMode === 'grand') &&
              renderStaffRestOnClefSvg(
                clefMode,
                'treble',
                centerX,
                dur,
                layout.beat.dotted,
                false,
                isLightEngraving,
                colors.restGlyphColor,
                topPadding,
                staffHeight,
                grandStaffGap,
                stepSpacing,
                compact
              )}
            {(clefMode === 'bass' || clefMode === 'grand') &&
              renderStaffRestOnClefSvg(
                clefMode,
                'bass',
                centerX,
                dur,
                layout.beat.dotted,
                clefMode === 'grand',
                isLightEngraving,
                colors.restGlyphColor,
                topPadding,
                staffHeight,
                grandStaffGap,
                stepSpacing,
                compact
              )}
            {!compact && (
              <text
                x={centerX}
                y={sysBottomY + 22}
                fontSize={8.5}
                fontWeight="800"
                fill={paperMode ? '#b45309' : '#fbbf24'}
                textAnchor="middle"
                fontFamily="monospace"
              >
                {`REST (${
                  dur === 'w'
                    ? '1/1'
                    : dur === 'h'
                    ? '1/2'
                    : dur === '8'
                    ? '1/8'
                    : dur === '16'
                    ? '1/16'
                    : '1/4'
                }${layout.beat.dotted ? '.' : ''})`}
              </text>
            )}
          </g>
        )}

        {/* Ledger Lines for all notes in this beat */}
        {allNotes.map((n, nIdx) =>
          n.ledgerLines.map(lOff => {
            const ly = getOffsetY(n.clef, lOff);
            return (
              <line
                key={`ledger-${nIdx}-${lOff}`}
                x1={centerX - 9 + n.noteheadXOffset}
                y1={ly}
                x2={centerX + 9 + n.noteheadXOffset}
                y2={ly}
                stroke={colors.barlineColor}
                strokeWidth={1.3}
                pointerEvents="none"
              />
            );
          })
        )}

        {/* Stem */}
        {!isGhostColumn && allNotes.length > 0 && hasStem && (
          <line
            x1={stemGeom.stemX}
            y1={stemGeom.stemY1}
            x2={stemGeom.stemX}
            y2={stemGeom.stemY2}
            stroke={isPlaying ? colors.activeColor : colors.noteColor}
            strokeWidth={1.5}
            pointerEvents="none"
          />
        )}

        {/* Standalone Flags for unbeamed 8th / 16th / 32nd notes */}
        {!isGhostColumn &&
          allNotes.length > 0 &&
          layout.beamCount > 0 &&
          layout.beamRole === 'single' && (
            <g pointerEvents="none">
              {Array.from({ length: layout.beamCount }).map((_, fIdx) => {
                const dir = layout.stemDirection === 'up' ? 1 : -1;
                const fy = stemGeom.stemY2 + fIdx * 5 * dir;
                return (
                  <path
                    key={fIdx}
                    d={
                      layout.stemDirection === 'up'
                        ? `M ${stemGeom.stemX} ${fy} Q ${stemGeom.stemX + 8} ${
                            fy + 4
                          }, ${stemGeom.stemX + 5} ${fy + 11}`
                        : `M ${stemGeom.stemX} ${fy} Q ${stemGeom.stemX + 8} ${
                            fy - 4
                          }, ${stemGeom.stemX + 5} ${fy - 11}`
                    }
                    fill="none"
                    stroke={isPlaying ? colors.activeColor : colors.beamColor}
                    strokeWidth={2}
                    strokeLinecap="round"
                  />
                );
              })}
            </g>
          )}

        {/* VexFlow Linear Multi-Beam Connections to Next Beat in Group */}
        {!isGhostColumn &&
          allNotes.length > 0 &&
          (layout.beamRole === 'start' || layout.beamRole === 'continue') &&
          hasNextLayout &&
          nextStemGeom && (
            <g pointerEvents="none">
              {Array.from({ length: 1 + layout.secondaryBeamRight }).map((_, beamLevel) => {
                const dir = layout.stemDirection === 'up' ? 1 : -1;
                const yOffset = beamLevel * 4.5 * dir;
                return (
                  <line
                    key={`beam-${beamLevel}`}
                    x1={stemGeom.stemX}
                    y1={stemGeom.stemY2 + yOffset}
                    x2={nextStemGeom.stemX}
                    y2={nextStemGeom.stemY2 + yOffset}
                    stroke={colors.beamColor}
                    strokeWidth={3.1}
                    strokeLinecap="butt"
                  />
                );
              })}
            </g>
          )}

        {/* Fractional Secondary Beam Stub (e.g. Dotted-8th + 16th) */}
        {!isGhostColumn &&
          allNotes.length > 0 &&
          layout.partialBeamStubDirection && (
            <line
              x1={stemGeom.stemX}
              y1={
                stemGeom.stemY2 +
                (layout.beamCount - 1) *
                  4.5 *
                  (layout.stemDirection === 'up' ? 1 : -1)
              }
              x2={
                stemGeom.stemX +
                (layout.partialBeamStubDirection === 'right' ? 10 : -10)
              }
              y2={
                stemGeom.stemY2 +
                (layout.beamCount - 1) *
                  4.5 *
                  (layout.stemDirection === 'up' ? 1 : -1)
              }
              stroke={colors.beamColor}
              strokeWidth={2.8}
              pointerEvents="none"
            />
          )}

        {/* Noteheads, Contextual Accidentals, Augmentation Dots & Pedal/Lever Micro-Tags */}
        {allNotes.map((n, nIdx) => {
          const ny = getOffsetY(n.clef, n.staffLineOffset);
          const nx = centerX + n.noteheadXOffset;
          const voiceSpec = VOICE_COLOR_PALETTE[Math.min(3, n.voiceIndex ?? 0)];
          const effectiveNoteColor = isPlaying
            ? colors.activeColor
            : voiceColorCoding && voiceSpec
            ? isLightEngraving
              ? voiceSpec.lightHex
              : voiceSpec.darkHex
            : colors.noteColor;

          return (
            <g
              key={`note-${nIdx}`}
              className="cursor-pointer staff-notehead"
              data-testid={`staff-notehead-${bIdx}-${n.stringIdx}`}
              data-note-id={`staff-note-${bIdx}-${n.stringIdx}-${n.midi}`}
              data-beat-idx={bIdx}
              data-beat-num={startBeatNumberOffset + bIdx + 1}
              data-string-idx={n.stringIdx}
              data-string-num={n.stringIdx + 1}
              data-fret-num={n.fret}
              data-pitch-name={n.pitchName}
              data-midi={n.midi}
              data-voice-index={n.voiceIndex ?? 0}
              onClick={e => {
                e.stopPropagation();
                if (rangeSelectMode || e.shiftKey) {
                  onSelectBeatRef.current?.(bIdx, true);
                  return;
                }
                onSelectBeatRef.current?.(bIdx, false);
                if (interactive && onToggleStaffPitchOnBeatRef.current) {
                  onToggleStaffPitchOnBeatRef.current(bIdx, n.midi, n);
                } else {
                  soundEngine.init();
                  soundEngine.playNote(new Note(n.midi), {
                    stringIdx: n.stringIdx,
                    fret: n.fret,
                    duration: 0.7
                  });
                }
              }}
            >
              <title>
                {`${n.pitchName} (MIDI ${n.midi}) — String ${n.stringIdx + 1}, Fret ${n.fret}${
                  n.mechSuffix ? ` (${n.mechSuffix})` : ''
                }${voiceSpec ? ` · ${voiceSpec.label}` : ''} · Click to remove or toggle on staff`}
              </title>
              {n.displayAccidental &&
                renderVectorAccidental(
                  n.displayAccidental,
                  centerX + n.accidentalXOffset + 2,
                  ny,
                  effectiveNoteColor,
                  `staff-acc-${bIdx}-${n.pitchName}`
                )}

              <ellipse
                cx={nx}
                cy={ny}
                rx={compact ? 4.6 : 5.2}
                ry={compact ? 3.2 : 3.7}
                transform={dur === 'w' ? undefined : `rotate(-18 ${nx} ${ny})`}
                fill={
                  isHollow
                    ? isLightEngraving
                      ? '#ffffff'
                      : '#0f172a'
                    : effectiveNoteColor
                }
                stroke={effectiveNoteColor}
                strokeWidth={isHollow ? 1.8 : 1.1}
              />

              {layout?.beat.dotted && (
                <circle
                  cx={nx + 8.5}
                  cy={n.staffLineOffset % 2 === 0 ? ny - 2.5 : ny}
                  r={1.7}
                  fill={effectiveNoteColor}
                />
              )}

              {n.mechSuffix && !compact && (
                <text
                  x={nx + 7}
                  y={ny - 5}
                  fontSize={8}
                  fontWeight="800"
                  fill={colors.mechBadgeColor}
                  fontFamily="monospace"
                >
                  {n.mechSuffix}
                </text>
              )}

              {voiceColorCoding && !compact && (
                <text
                  x={nx - 7}
                  y={ny - 5}
                  fontSize={7}
                  fontWeight="900"
                  fill={effectiveNoteColor}
                  textAnchor="end"
                  fontFamily="monospace"
                >
                  {`V${(n.voiceIndex ?? 0) + 1}`}
                </text>
              )}
            </g>
          );
        })}

        {/* Subtle Ergonomic Warning / Pruned Voicing Marker (Never Collides with Stems or Rests) */}
        {showErgonomicWarnings &&
          !compact &&
          !isGhostColumn &&
          layout.beat.ergonomicStatus &&
          layout.beat.ergonomicStatus !== 'playable' && (
            <g>
              <title>
                {layout.beat.ergonomicStatus === 'unplayable'
                  ? 'Large bar stretch across strings — inspect playable voicing in MIDI Inspector'
                  : layout.beat.ergonomicStatus === 'pruned'
                  ? `Pruned ${layout.beat.droppedVoices?.length || 1} redundant lower voice(s) for 10-string playability`
                  : 'Bar slant required for this beat'}
              </title>
              <circle
                cx={centerX}
                cy={sysBottomY + 12}
                r={3.5}
                fill={
                  layout.beat.ergonomicStatus === 'unplayable'
                    ? '#ef4444'
                    : layout.beat.ergonomicStatus === 'pruned'
                    ? isLightEngraving
                      ? '#b45309'
                      : '#f59e0b'
                    : '#0284c7'
                }
              />
            </g>
          )}

        {/* Synchronized Tablature Assignment Footer (Staff-Only mode when not duplicated below) */}
        {showTabAnnotations && !compact && !isGhostColumn && allNotes.length > 0 && (
          <text
            x={centerX}
            y={sysBottomY + 22}
            fontSize={8.5}
            fontWeight="800"
            fill={isLightEngraving ? '#000000' : '#38bdf8'}
            textAnchor="middle"
            fontFamily="monospace"
          >
            {allNotes
              .slice(0, 3)
              .map(n => `S${n.stringIdx + 1}:${n.fret}${n.mechSuffix}`)
              .join(' ')}
          </text>
        )}

        {/* Tuplet [3] Bracket */}
        {!isGhostColumn && layout.beat.tuplet === 3 && (
          <text
            x={centerX}
            y={sysTopY - 6}
            fontSize={9}
            fontWeight="800"
            fill={isLightEngraving ? '#000000' : '#c084fc'}
            textAnchor="middle"
            fontFamily="monospace"
          >
            ⌜3⌝
          </text>
        )}

        {/* Exact Notehead-to-Notehead Tie & Slur Curves */}
        {!isGhostColumn &&
          hasNextLayout &&
          nextLayout &&
          !nextLayout.beat.isRest &&
          (() => {
            const nextAllNotes = [...nextLayout.trebleNotes, ...nextLayout.bassNotes];
            if (allNotes.length === 0 || nextAllNotes.length === 0) return null;
            const resolvedNextColX = typeof nextColX === 'number' ? nextColX : colX + columnWidth;
            const nextCenterX = resolvedNextColX + columnWidth / 2;
            const tieCurves: React.ReactNode[] = [];

            allNotes.forEach((srcNote, nIdx) => {
              const dstNote =
                nextAllNotes.find(nn => nn.stringIdx === srcNote.stringIdx) ||
                nextAllNotes.find(nn => nn.midi === srcNote.midi);
              if (!dstNote) return;

              const isTied =
                Boolean(layout.beat.ties?.[srcNote.stringIdx]) ||
                Boolean(nextLayout.beat.ties?.[srcNote.stringIdx]);
              if (!isTied) return;

              const x1 = centerX + srcNote.noteheadXOffset + (compact ? 4.5 : 5.5);
              const x2 = nextCenterX + dstNote.noteheadXOffset - (compact ? 4.5 : 5.5);
              if (x2 <= x1 + 2) return;

              const y1 = getOffsetY(srcNote.clef, srcNote.staffLineOffset);
              const y2 = getOffsetY(dstNote.clef, dstNote.staffLineOffset);
              // Curve away from the stem direction for clean classical engraving
              const curveDir = layout.stemDirection === 'up' ? 1 : -1;
              const startY = y1 + curveDir * (compact ? 3.5 : 4.2);
              const endY = y2 + curveDir * (compact ? 3.5 : 4.2);
              const midX = (x1 + x2) / 2;
              const midY = (startY + endY) / 2 + curveDir * (compact ? 6.5 : 8.0);

              tieCurves.push(
                <path
                  key={`tie-${bIdx}-${srcNote.stringIdx}-${nIdx}`}
                  data-testid={`staff-tie-${bIdx}-s${srcNote.stringIdx}`}
                  d={`M ${x1.toFixed(1)} ${startY.toFixed(1)} Q ${midX.toFixed(1)} ${midY.toFixed(1)}, ${x2.toFixed(1)} ${endY.toFixed(1)}`}
                  fill="none"
                  stroke={isLightEngraving ? '#000000' : '#38bdf8'}
                  strokeWidth={compact ? 1.35 : 1.65}
                  strokeLinecap="round"
                />
              );
            });

            return tieCurves.length > 0 ? <g pointerEvents="none">{tieCurves}</g> : null;
          })()}

        {/* Dynamic Marking underneath staff */}
        {!isGhostColumn && layout.beat.dynamic && (
          <text
            x={centerX}
            y={sysBottomY + 15}
            fontSize={10.5}
            fontStyle="italic"
            fontWeight="800"
            fontFamily="serif"
            fill={paperMode ? '#b45309' : '#f59e0b'}
            textAnchor="middle"
          >
            {layout.beat.dynamic}
          </text>
        )}

        {/* Measure Barline After Beat (when customBarXPositions is not overriding barline placement) */}
        {!hasCustomBarXPositions && barStyle !== 'none' && (
          <g pointerEvents="none">
            {barStyle === 'single' && (
              <line
                x1={colX + columnWidth}
                y1={sysTopY}
                x2={colX + columnWidth}
                y2={sysBottomY}
                stroke={colors.barlineColor}
                strokeWidth={isGhostColumn ? 0.9 : 1.4}
                strokeDasharray={isGhostColumn ? '3 3' : undefined}
              />
            )}
            {barStyle === 'double' && (
              <>
                <line
                  x1={colX + columnWidth - 3}
                  y1={sysTopY}
                  x2={colX + columnWidth - 3}
                  y2={sysBottomY}
                  stroke={colors.barlineColor}
                  strokeWidth={1.2}
                />
                <line
                  x1={colX + columnWidth}
                  y1={sysTopY}
                  x2={colX + columnWidth}
                  y2={sysBottomY}
                  stroke={colors.barlineColor}
                  strokeWidth={1.2}
                />
              </>
            )}
            {(barStyle === 'end' || barStyle === 'repeat-end') && (
              <>
                <line
                  x1={colX + columnWidth - 4}
                  y1={sysTopY}
                  x2={colX + columnWidth - 4}
                  y2={sysBottomY}
                  stroke={colors.barlineColor}
                  strokeWidth={1.1}
                />
                <line
                  x1={colX + columnWidth - 1}
                  y1={sysTopY}
                  x2={colX + columnWidth - 1}
                  y2={sysBottomY}
                  stroke={colors.barlineColor}
                  strokeWidth={2.8}
                />
              </>
            )}
          </g>
        )}
      </g>
    );
  }
);

StaffBeatColumn.displayName = 'StaffBeatColumn';

/**
 * Publication-grade VexFlow-adapted SVG Standard Staff & Grand Staff Engraver
 * with Bi-Directional Staff-to-Tab Input, Linear Beam Slopes, Key Signatures,
 * Authentic Vector SVG Rests, Interactive Section Range Selection & Live Tab Preview.
 */
export const StandardStaffEngraver: React.FC<StandardStaffEngraverProps> = ({
  beats,
  psg,
  timeSig = '4/4',
  keySignatureRoot = 'C',
  clefMode = 'treble',
  preferFlats = false,
  activeBeatIdx = -1,
  selectedBeatIdx = 0,
  selectedBeatRange = null,
  rangeSelectMode = false,
  columnWidth = 62,
  leftHeaderWidth = 118,
  paperMode = false,
  lightMode = false,
  themeMode = 'auto',
  voiceColorCoding = false,
  showErgonomicWarnings = true,
  showTabAnnotations = true,
  startBeatNumberOffset = 0,
  interactive = true,
  compact = false,
  accidentalInput = 'key',
  preferredFret = null,
  disableInternalScroll = false,
  fixedHeaderWidth,
  customBeatXPositions,
  customBarXPositions,
  customTotalWidth,
  visibleBeatRange,
  onSelectBeat,
  onToggleStaffPitchOnBeat
}) => {
  const [hoverTarget, setHoverTarget] = React.useState<HoverCellTarget | null>(null);
  const [internalScrollBeatAnchor, setInternalScrollBeatAnchor] = React.useState<number>(0);

  const onSelectBeatRef = React.useRef(onSelectBeat);
  onSelectBeatRef.current = onSelectBeat;
  const onToggleStaffPitchOnBeatRef = React.useRef(onToggleStaffPitchOnBeat);
  onToggleStaffPitchOnBeatRef.current = onToggleStaffPitchOnBeat;

  const handleHoverChange = React.useCallback((next: HoverCellTarget | null) => {
    setHoverTarget(next);
  }, []);

  React.useEffect(() => {
    if (activeBeatIdx >= 0) {
      setHoverTarget(prev => (prev === null ? prev : null));
    }
  }, [activeBeatIdx]);

  const domThemeLight = useIsLightTheme();
  const isLightEngraving =
    themeMode === 'light'
      ? true
      : themeMode === 'dark'
      ? false
      : paperMode || lightMode || domThemeLight;

  const psgTuningKey = React.useMemo(() => getPsgTuningSignature(psg), [psg]);
  const stableTuningPsgRef = React.useRef<{ key: string; psg: PedalSteelGuitar }>({
    key: psgTuningKey,
    psg
  });
  if (stableTuningPsgRef.current.key !== psgTuningKey) {
    stableTuningPsgRef.current = { key: psgTuningKey, psg };
  }
  const tuningPsg = stableTuningPsgRef.current.psg;

  const keySpec = React.useMemo(
    () => getKeySignatureSpec(keySignatureRoot),
    [keySignatureRoot]
  );

  const layouts = React.useMemo(
    () =>
      computeEngravedScoreLayout(
        beats,
        tuningPsg,
        timeSig,
        clefMode,
        preferFlats,
        keySignatureRoot
      ),
    [beats, psgTuningKey, timeSig, clefMode, preferFlats, keySignatureRoot]
  );

  // Ensure interactive staff always displays at least 8 beat columns (or 1 extra "+ Beat" slot)
  const totalInteractiveCols =
    interactive && !compact ? Math.max(beats.length + 1, 8) : beats.length;

  const keySigExtraWidth = keySpec.count * 7.5;
  const effectiveHeaderWidth =
    typeof fixedHeaderWidth === 'number'
      ? fixedHeaderWidth
      : leftHeaderWidth + keySigExtraWidth;

  const getBeatColX = React.useCallback(
    (bIdx: number): number => {
      if (customBeatXPositions && customBeatXPositions.length > 0) {
        if (bIdx < customBeatXPositions.length) {
          return customBeatXPositions[bIdx];
        }
        const lastKnownIdx = customBeatXPositions.length - 1;
        const lastKnownX = customBeatXPositions[lastKnownIdx];
        return lastKnownX + (bIdx - lastKnownIdx) * columnWidth;
      }
      return effectiveHeaderWidth + bIdx * columnWidth;
    },
    [customBeatXPositions, effectiveHeaderWidth, columnWidth]
  );

  // Vertical geometry (VexFlow standard proportions)
  const lineSpacing = compact ? 7.5 : 8.5;
  const stepSpacing = lineSpacing / 2;
  const topPadding = compact ? 24 : 36;
  const staffHeight = lineSpacing * 4;
  const grandStaffGap = compact ? 30 : 42;
  const bottomFooterSpace = compact ? 24 : 42;

  const isGrand = clefMode === 'grand';
  const svgHeight = isGrand
    ? topPadding + staffHeight + grandStaffGap + staffHeight + bottomFooterSpace
    : topPadding + staffHeight + bottomFooterSpace;

  const lastColRightEdge =
    totalInteractiveCols > 0
      ? getBeatColX(totalInteractiveCols - 1) + columnWidth
      : effectiveHeaderWidth;
  const totalWidth =
    typeof customTotalWidth === 'number' && customTotalWidth > 0
      ? Math.max(customTotalWidth, lastColRightEdge + 24, 320)
      : Math.max(lastColRightEdge + 28, 320);

  const getBottomLineY = (clef: 'treble' | 'bass'): number =>
    computeBottomLineY(clefMode, clef, topPadding, staffHeight, grandStaffGap);

  const getOffsetY = (clef: 'treble' | 'bass', staffLineOffset: number): number =>
    computeOffsetY(
      clefMode,
      clef,
      staffLineOffset,
      topPadding,
      staffHeight,
      grandStaffGap,
      stepSpacing
    );

  // Enforce solid black (#000000) rendering for all vector engraving assets in Light Mode / Paper Mode
  const colors = React.useMemo<StaffEngraverColors>(
    () => ({
      staffLineColor: isLightEngraving ? '#000000' : '#475569',
      barlineColor: isLightEngraving ? '#000000' : '#94a3b8',
      noteColor: isLightEngraving ? '#000000' : '#f8fafc',
      activeColor: isLightEngraving ? '#0284c7' : '#38bdf8',
      selectedBg: isLightEngraving ? 'rgba(245, 158, 11, 0.14)' : 'rgba(245, 158, 11, 0.13)',
      rangeSelectedBg: isLightEngraving
        ? 'rgba(16, 185, 129, 0.14)'
        : 'rgba(16, 185, 129, 0.15)',
      playingBg: isLightEngraving ? 'rgba(16, 185, 129, 0.22)' : 'rgba(16, 185, 129, 0.20)',
      beamColor: isLightEngraving ? '#000000' : '#38bdf8',
      mechBadgeColor: isLightEngraving ? '#b45309' : '#fbbf24',
      restGlyphColor: isLightEngraving ? '#000000' : '#fbbf24'
    }),
    [isLightEngraving]
  );

  const [numStr, denStr] = (timeSig || '4/4').split('/');
  const sysTopY = topPadding;
  const sysBottomY = isGrand
    ? getBottomLineY('bass')
    : getBottomLineY(clefMode === 'bass' ? 'bass' : 'treble');

  // Precompute VexFlow linear beam equations for each beam group so stems meet a straight beam line
  const stemGeometryByBeat = React.useMemo<StemGeom[]>(() => {
    const minStemLen = compact ? 21 : 25;
    const rawStems = layouts.map((layout, bIdx) => {
      const colX = getBeatColX(bIdx);
      const centerX = colX + columnWidth / 2;
      const allNotes = layout.notes;
      let stemX = centerX;
      let stemY1 = sysTopY + staffHeight / 2;
      let stemY2 = stemY1 - minStemLen;

      if (allNotes.length > 0) {
        const lowestNote = allNotes[0];
        const highestNote = allNotes[allNotes.length - 1];
        const lowY = getOffsetY(lowestNote.clef, lowestNote.staffLineOffset);
        const highY = getOffsetY(highestNote.clef, highestNote.staffLineOffset);

        if (layout.stemDirection === 'up') {
          const middleLineY = getOffsetY(highestNote.clef, 4);
          stemX = centerX + 4.9;
          stemY1 = lowY;
          stemY2 = Math.min(highY - minStemLen, middleLineY);
        } else {
          const middleLineY = getOffsetY(lowestNote.clef, 4);
          stemX = centerX - 4.9;
          stemY1 = highY;
          stemY2 = Math.max(lowY + minStemLen, middleLineY);
        }
      }
      return { stemX, stemY1, stemY2 };
    });

    const visitedGroups = new Set<number>();
    layouts.forEach(layout => {
      if (
        layout.beamGroupId !== null &&
        layout.beamGroupIndices &&
        layout.beamGroupIndices.length >= 2 &&
        !visitedGroups.has(layout.beamGroupId)
      ) {
        visitedGroups.add(layout.beamGroupId);
        const gIndices = layout.beamGroupIndices;
        const firstIdx = gIndices[0];
        const lastIdx = gIndices[gIndices.length - 1];
        const firstStem = rawStems[firstIdx];
        const lastStem = rawStems[lastIdx];
        const dx = lastStem.stemX - firstStem.stemX;
        const rawSlope = dx > 0 ? (lastStem.stemY2 - firstStem.stemY2) / dx : 0;
        const dampedSlope = Math.max(-0.16, Math.min(0.16, rawSlope));

        let baseInterceptY = firstStem.stemY2;
        gIndices.forEach(gIdx => {
          const st = rawStems[gIdx];
          const beamYAtNode = baseInterceptY + dampedSlope * (st.stemX - firstStem.stemX);
          if (layout.stemDirection === 'up') {
            if (beamYAtNode > st.stemY2) {
              baseInterceptY -= beamYAtNode - st.stemY2;
            }
          } else {
            if (beamYAtNode < st.stemY2) {
              baseInterceptY += st.stemY2 - beamYAtNode;
            }
          }
        });

        gIndices.forEach(gIdx => {
          const st = rawStems[gIdx];
          st.stemY2 = baseInterceptY + dampedSlope * (st.stemX - firstStem.stemX);
        });
      }
    });

    return rawStems;
  }, [
    layouts,
    getBeatColX,
    columnWidth,
    compact,
    sysTopY,
    sysBottomY,
    staffHeight,
    clefMode
  ]);

  const renderVectorClef = (clef: 'treble' | 'bass', bottomY: number) => {
    if (clef === 'treble') {
      const g4Y = bottomY - 2 * stepSpacing;
      const topY = bottomY - 8 * stepSpacing;
      return (
        <g pointerEvents="none">
          <path
            d={`M 24 ${topY - 6} L 24 ${bottomY + 5} C 24 ${bottomY + 9}, 18 ${bottomY + 9}, 18 ${bottomY + 5.5}`}
            fill="none"
            stroke={colors.noteColor}
            strokeWidth={1.65}
            strokeLinecap="round"
          />
          <circle cx={18} cy={bottomY + 5.2} r={1.8} fill={colors.noteColor} />
          <path
            d={`M 24 ${topY - 6} C 30 ${topY - 2}, 30 ${topY + 10}, 21 ${topY + 16} C 14 ${topY + 21}, 14 ${bottomY - 1}, 24 ${bottomY - 1} C 31 ${bottomY - 1}, 31 ${g4Y - 6}, 24 ${g4Y - 5} C 19.5 ${g4Y - 4.5}, 19.5 ${g4Y + 3}, 24.5 ${g4Y + 2}`}
            fill="none"
            stroke={colors.noteColor}
            strokeWidth={1.75}
            strokeLinecap="round"
          />
        </g>
      );
    }

    const f3Y = bottomY - 6 * stepSpacing;
    const topY = bottomY - 8 * stepSpacing;
    return (
      <g pointerEvents="none">
        <circle cx={19} cy={f3Y} r={2.8} fill={colors.noteColor} />
        <path
          d={`M 19 ${f3Y} C 19 ${topY - 1}, 29 ${topY - 1}, 28.5 ${f3Y + 2} C 28 ${bottomY - 3}, 21 ${bottomY - 1}, 17 ${bottomY + 1}`}
          fill="none"
          stroke={colors.noteColor}
          strokeWidth={2.0}
          strokeLinecap="round"
        />
        <circle cx={32.5} cy={bottomY - 7 * stepSpacing} r={1.55} fill={colors.noteColor} />
        <circle cx={32.5} cy={bottomY - 5 * stepSpacing} r={1.55} fill={colors.noteColor} />
      </g>
    );
  };

  const renderStaffLines = (clef: 'treble' | 'bass') => {
    const bottomY = getBottomLineY(clef);
    const keyOffsets = clef === 'treble' ? keySpec.trebleOffsets : keySpec.bassOffsets;

    return (
      <g key={`staff-${clef}`}>
        {[0, 2, 4, 6, 8].map(offset => {
          const y = bottomY - offset * stepSpacing;
          return (
            <line
              key={offset}
              x1={10}
              y1={y}
              x2={totalWidth - 8}
              y2={y}
              stroke={colors.staffLineColor}
              strokeWidth={1.1}
            />
          );
        })}
        {renderVectorClef(clef, bottomY)}

        {keyOffsets.map((kOff, kIdx) => {
          const ky = bottomY - kOff * stepSpacing;
          const kx = 43 + kIdx * 7.5;
          return renderVectorAccidental(
            keySpec.type === '#' ? '#' : 'b',
            kx,
            ky,
            isLightEngraving ? '#000000' : '#fbbf24',
            `ks-${clef}-${kIdx}`
          );
        })}

        <g transform={`translate(${(compact ? 50 : 58) + keySigExtraWidth}, 0)`}>
          <text
            x={0}
            y={bottomY - lineSpacing * 2.15}
            fontSize={compact ? 12 : 14}
            fontWeight="900"
            fontFamily="serif"
            fill={colors.noteColor}
            textAnchor="middle"
          >
            {numStr || '4'}
          </text>
          <text
            x={0}
            y={bottomY - lineSpacing * 0.25}
            fontSize={compact ? 12 : 14}
            fontWeight="900"
            fontFamily="serif"
            fill={colors.noteColor}
            textAnchor="middle"
          >
            {denStr || '4'}
          </text>
        </g>

        {!compact && (
          <g>
            <text
              x={effectiveHeaderWidth - 8}
              y={bottomY - staffHeight / 2 - 2}
              fontSize={8.5}
              fontWeight="700"
              fill={isLightEngraving ? '#334155' : '#94a3b8'}
              textAnchor="end"
              fontFamily="monospace"
            >
              {clef === 'treble' ? 'TREBLE' : 'BASS'}
            </text>
            <text
              x={effectiveHeaderWidth - 8}
              y={bottomY - staffHeight / 2 + 8}
              fontSize={8}
              fontWeight="800"
              fill={isLightEngraving ? '#000000' : '#38bdf8'}
              textAnchor="end"
              fontFamily="monospace"
            >
              {keySpec.root}
              {keySpec.count > 0 ? ` (${keySpec.count}${keySpec.type === '#' ? '#' : 'b'})` : ''}
            </text>
          </g>
        )}
      </g>
    );
  };

  const scrollContainerRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (disableInternalScroll || activeBeatIdx < 0 || !scrollContainerRef.current) return;
    const container = scrollContainerRef.current;
    const desiredLeft = computeAutoScrollTargetLeft({
      targetX: getBeatColX(activeBeatIdx),
      colWidth: columnWidth,
      scrollLeft: container.scrollLeft,
      viewportWidth: container.clientWidth,
      leftHeaderWidth: effectiveHeaderWidth,
      isPlaying: true
    });
    if (desiredLeft !== null) {
      container.scrollLeft = desiredLeft;
    }
  }, [disableInternalScroll, activeBeatIdx, getBeatColX, columnWidth, effectiveHeaderWidth]);

  // Determine windowed beat range [renderStartBeatIdx, renderEndBeatIdx]
  let renderStartBeatIdx = 0;
  let renderEndBeatIdx = totalInteractiveCols - 1;
  if (totalInteractiveCols <= 0) {
    renderStartBeatIdx = 0;
    renderEndBeatIdx = -1;
  } else if (visibleBeatRange) {
    renderStartBeatIdx = Math.max(0, Math.min(totalInteractiveCols - 1, visibleBeatRange.start));
    renderEndBeatIdx = Math.max(
      renderStartBeatIdx,
      Math.min(totalInteractiveCols - 1, visibleBeatRange.end)
    );
  } else if (!disableInternalScroll && totalInteractiveCols > 100) {
    const anchor = activeBeatIdx >= 0 ? activeBeatIdx : internalScrollBeatAnchor;
    const win = computeChunkedVirtualWindow(anchor, totalInteractiveCols, {
      chunkSize: 20,
      behind: 25,
      ahead: 65,
      threshold: 100
    });
    renderStartBeatIdx = win.start;
    renderEndBeatIdx = Math.max(win.start, win.end - 1);
  }

  const isWindowed =
    totalInteractiveCols > 0 &&
    (renderStartBeatIdx > 0 || renderEndBeatIdx < totalInteractiveCols - 1);
  const minVisibleX = isWindowed ? getBeatColX(renderStartBeatIdx) - 100 : -Infinity;
  const maxVisibleX = isWindowed ? getBeatColX(renderEndBeatIdx) + columnWidth + 100 : Infinity;

  const renderedColumns: React.ReactNode[] = [];
  const hasSelectedBeatRange = Boolean(selectedBeatRange);
  const showHitZones = Boolean(interactive && onToggleStaffPitchOnBeat && activeBeatIdx < 0);
  const hasCustomBarXPositions = Boolean(customBarXPositions);

  for (let bIdx = renderStartBeatIdx; bIdx <= renderEndBeatIdx; bIdx++) {
    const layout = layouts[bIdx];
    const nextLayout = layouts[bIdx + 1];
    const colX = getBeatColX(bIdx);
    const centerX = colX + columnWidth / 2;
    const stemGeom = stemGeometryByBeat[bIdx] || {
      stemX: centerX,
      stemY1: sysTopY + staffHeight / 2,
      stemY2: sysTopY + staffHeight / 2 - 24
    };
    const isGhostColumn = !layout;
    const isPlaying = !isGhostColumn && activeBeatIdx === bIdx;
    const isSelected = !isGhostColumn && selectedBeatIdx === bIdx;
    const isInSelectedRange =
      !isGhostColumn &&
      Boolean(
        selectedBeatRange &&
          bIdx >= selectedBeatRange.startBeatIdx &&
          bIdx <= selectedBeatRange.endBeatIdx
      );

    renderedColumns.push(
      <StaffBeatColumn
        key={layout?.beat.id ?? `col-${bIdx}`}
        bIdx={bIdx}
        layout={layout}
        nextMeasureIdx={nextLayout ? nextLayout.measureIdx : null}
        hasNextLayout={Boolean(nextLayout)}
        nextLayout={nextLayout}
        nextColX={bIdx + 1 < layouts.length ? getBeatColX(bIdx + 1) : colX + columnWidth}
        stemGeom={stemGeom}
        nextStemGeom={stemGeometryByBeat[bIdx + 1]}
        colX={colX}
        columnWidth={columnWidth}
        svgHeight={svgHeight}
        topPadding={topPadding}
        staffHeight={staffHeight}
        grandStaffGap={grandStaffGap}
        stepSpacing={stepSpacing}
        sysTopY={sysTopY}
        sysBottomY={sysBottomY}
        clefMode={clefMode}
        compact={compact}
        paperMode={paperMode}
        isLightEngraving={isLightEngraving}
        voiceColorCoding={voiceColorCoding}
        showErgonomicWarnings={showErgonomicWarnings}
        showTabAnnotations={showTabAnnotations}
        startBeatNumberOffset={startBeatNumberOffset}
        rangeSelectMode={rangeSelectMode}
        accidentalInput={accidentalInput}
        keySignatureRoot={keySignatureRoot}
        preferredFret={preferredFret}
        hasCustomBarXPositions={hasCustomBarXPositions}
        interactive={interactive}
        showHitZones={showHitZones}
        isPlaying={isPlaying}
        isSelected={isSelected}
        showSelectedPlayheadLine={isSelected && activeBeatIdx < 0}
        isInSelectedRange={isInSelectedRange}
        hasSelectedBeatRange={hasSelectedBeatRange}
        hoveredClef={hoverTarget && hoverTarget.beatIdx === bIdx ? hoverTarget.clef : null}
        hoveredOffset={hoverTarget && hoverTarget.beatIdx === bIdx ? hoverTarget.offset : null}
        tuningPsg={tuningPsg}
        colors={colors}
        onSelectBeatRef={onSelectBeatRef}
        onToggleStaffPitchOnBeatRef={onToggleStaffPitchOnBeatRef}
        onHoverChange={handleHoverChange}
      />
    );
  }

  return (
    <div
      ref={scrollContainerRef}
      onScroll={
        !disableInternalScroll && totalInteractiveCols > 100
          ? e => {
              if (activeBeatIdx >= 0) return;
              const sl = (e.currentTarget as HTMLDivElement).scrollLeft;
              const beatAnchor = Math.max(
                0,
                Math.floor(Math.max(0, sl - effectiveHeaderWidth) / Math.max(1, columnWidth))
              );
              const chunk = Math.floor(beatAnchor / 20) * 20;
              setInternalScrollBeatAnchor(prev => (prev === chunk ? prev : chunk));
            }
          : undefined
      }
      className={
        disableInternalScroll
          ? 'select-none print:overflow-visible'
          : 'w-full overflow-x-auto select-none print:overflow-visible studio-scroll'
      }
      style={disableInternalScroll ? { width: `${totalWidth}px` } : undefined}
    >
      <svg
        width={totalWidth}
        height={svgHeight}
        viewBox={`0 0 ${totalWidth} ${svgHeight}`}
        className="block engraved-staff-svg"
        data-light-engraving={isLightEngraving ? 'true' : 'false'}
      >
        {/* System left connector line & Grand Staff brace */}
        <line
          x1={10}
          y1={topPadding}
          x2={10}
          y2={sysBottomY}
          stroke={colors.barlineColor}
          strokeWidth={2}
        />
        {isGrand && (
          <path
            d={`M 10 ${topPadding} C 2 ${topPadding + 14}, 2 ${
              topPadding + staffHeight + grandStaffGap / 2 - 8
            }, 6 ${topPadding + staffHeight + grandStaffGap / 2} C 2 ${
              topPadding + staffHeight + grandStaffGap / 2 + 8
            }, 2 ${getBottomLineY('bass') - 14}, 10 ${getBottomLineY('bass')}`}
            fill="none"
            stroke={colors.barlineColor}
            strokeWidth={1.8}
          />
        )}

        {/* Staff Horizontal Lines, Clefs & Key Signatures */}
        {(clefMode === 'treble' || clefMode === 'grand') && renderStaffLines('treble')}
        {(clefMode === 'bass' || clefMode === 'grand') && renderStaffLines('bass')}

        {/* Header Divider Barline (Measure #1 Barline Header) */}
        <g
          className="tab-measure-header barline-col cursor-pointer"
          data-testid="staff-measure-header-1"
          data-measure-num={1}
          data-measure-idx={0}
          data-step-idx={0}
          data-time-sig={timeSig}
          data-pg-context-type="tab-measure"
        >
          <rect
            x={effectiveHeaderWidth - 6}
            y={topPadding - 10}
            width={12}
            height={sysBottomY - topPadding + 14}
            fill="transparent"
          />
          <line
            x1={effectiveHeaderWidth}
            y1={topPadding}
            x2={effectiveHeaderWidth}
            y2={sysBottomY}
            stroke={colors.barlineColor}
            strokeWidth={1.4}
          />
        </g>

        {/* Selected Section Range Banner above the Staff */}
        {selectedBeatRange &&
          selectedBeatRange.endBeatIdx >= selectedBeatRange.startBeatIdx && (
            <g pointerEvents="none">
              {(() => {
                const startX = getBeatColX(selectedBeatRange.startBeatIdx) + 2;
                const endX = getBeatColX(selectedBeatRange.endBeatIdx) + columnWidth - 2;
                const spanW = Math.max(12, endX - startX);
                return (
                  <g>
                    <rect
                      x={startX}
                      y={1}
                      width={spanW}
                      height={14}
                      rx={3}
                      fill={paperMode ? '#ecfdf5' : 'rgba(16, 185, 129, 0.22)'}
                      stroke="#10b981"
                      strokeWidth={1}
                    />
                    <text
                      x={startX + spanW / 2}
                      y={10.5}
                      fontSize={8}
                      fontWeight="800"
                      fill={paperMode ? '#047857' : '#34d399'}
                      textAnchor="middle"
                      fontFamily="monospace"
                    >
                      {`SELECTED: B${selectedBeatRange.startBeatIdx + 1}–B${
                        selectedBeatRange.endBeatIdx + 1
                      }`}
                    </text>
                  </g>
                );
              })()}
            </g>
          )}

        {/* Windowed Beat Columns (Active Beats + Clickable Ghost Beat Slots) */}
        {renderedColumns}

        {/* Synchronized 1:1 Measure Barlines aligned to Tablature Bar Step Columns */}
        {customBarXPositions &&
          customBarXPositions.map((barX, barIdx) => {
            if (isWindowed && (barX < minVisibleX || barX > maxVisibleX)) {
              return null;
            }
            return (
              <g
                key={`sync-bar-${barIdx}`}
                className="tab-measure-header cursor-pointer"
                data-testid={`staff-sync-barline-${barIdx}`}
                data-measure-idx={barIdx}
                data-measure-num={barIdx + 1}
                data-time-sig={timeSig}
              >
                <rect
                  x={barX - 5}
                  y={sysTopY}
                  width={10}
                  height={sysBottomY - sysTopY}
                  fill="transparent"
                />
                <line
                  x1={barX}
                  y1={sysTopY}
                  x2={barX}
                  y2={sysBottomY}
                  stroke={colors.barlineColor}
                  strokeWidth={1.5}
                />
              </g>
            );
          })}
      </svg>
    </div>
  );
};
