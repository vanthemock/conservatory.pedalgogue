// ============================================================================
// PEDALGOGUE CONSERVATORY — INTERACTIVE 4-PART (SATB) GRAND STAFF ENGRAVER
// Publication-quality pure-SVG polyphonic notation, analytical lanes,
// voice-isolated mixer & cross-device (Desktop / iPad / Mobile) note entry
// ============================================================================

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Square,
  Volume2,
  ArrowUp,
  ArrowDown,
  Trash2,
  Eye,
  SlidersHorizontal,
  Undo2,
  Redo2,
  Plus,
  Minus,
  Link2
} from 'lucide-react';
import {
  computeSatbEngravingLayout,
  DisplayAccidental,
  SatbEngravedNote,
  staffOffsetToSpelledPitch
} from '../../theory/satbEngravingLayout';
import { formatFiguredBassRow } from '../../theory/figuredBassEngine';
import {
  getVoiceClef,
  SATB_VOICE_ORDER,
  SatbScore,
  SatbVoiceId,
  TICKS_PER_QUARTER,
  VoiceEvent
} from '../../theory/satbScoreModel';
import {
  Alter,
  formatSpelledPitch,
  SpelledPitch,
  spelledPitchToMidi,
  transposeSpelledPitch
} from '../../theory/spelledPitch';
import { VoiceLeadingDiagnostic } from '../../theory/voiceLeadingDiagnostics';
import { soundEngine, TimbreProfileId } from '../../services/soundEngine';
import { useIsLightTheme } from '../../contexts/StudioContexts';
import { Note } from '../../utils/musicTheory';

export interface SatbGrandStaffEngraverProps {
  score: SatbScore;
  diagnostics?: VoiceLeadingDiagnostic[];
  activeVoice: SatbVoiceId;
  onActiveVoiceChange?: (v: SatbVoiceId) => void;
  selectedTick?: number | null;
  playingTick?: number | null;
  interactive?: boolean;
  accidentalInput?: 'key' | Alter;
  durationTicks?: number;
  onAccidentalInputChange?: (acc: 'key' | Alter) => void;
  onDurationTicksChange?: (ticks: number) => void;
  showFiguredBass?: boolean;
  showRomanNumerals?: boolean;
  showModernNns?: boolean;
  showVoiceThreads?: boolean;
  showModelGhost?: boolean;
  onToggleModelGhost?: () => void;
  paperMode?: boolean;
  viewportClass?: 'mobile' | 'tablet' | 'desktop';
  onPlaceNote?: (voice: SatbVoiceId, tick: number, pitch: SpelledPitch | null) => void;
  onDeleteNote?: (voice: SatbVoiceId, eventId: string) => void;
  onSelectTick?: (tick: number) => void;
  onSelectDiagnostic?: (diag: VoiceLeadingDiagnostic) => void;
  onPlayingTickChange?: (tick: number | null) => void;
  onDemonstrateOnSteel?: (tick: number) => void;
  onInsertRest?: (voice: SatbVoiceId, tick: number) => void;
  onToggleTie?: (voice: SatbVoiceId, tick: number) => void;
  onAddMeasure?: () => void;
  onRemoveMeasure?: () => void;
  onUndo?: () => void;
  onRedo?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
  gridTicks?: number;
  onGridTicksChange?: (ticks: number) => void;
}

const VOICE_META: Record<
  SatbVoiceId,
  { label: string; short: string; darkHex: string; lightHex: string }
> = {
  S: { label: 'Soprano', short: 'S', darkHex: '#38bdf8', lightHex: '#0284c7' },
  A: { label: 'Alto', short: 'A', darkHex: '#34d399', lightHex: '#059669' },
  T: { label: 'Tenor', short: 'T', darkHex: '#f59e0b', lightHex: '#d97706' },
  B: { label: 'Bass', short: 'B', darkHex: '#c084fc', lightHex: '#7c3aed' }
};

const TIMBRE_CHOICES: Array<{ id: TimbreProfileId; label: string }> = [
  { id: 'grand_piano', label: 'Grand Piano' },
  { id: 'warm_strings', label: 'Chamber Strings' },
  { id: 'drawbar_organ', label: 'Organ' },
  { id: 'harpsichord_continuo', label: 'Continuo' },
  { id: 'pedal_steel', label: 'Pedal Steel' }
];

const DURATION_CHOICES: Array<{ label: string; ticks: number }> = [
  { label: '1/1', ticks: TICKS_PER_QUARTER * 4 },
  { label: '1/2', ticks: TICKS_PER_QUARTER * 2 },
  { label: '1/4', ticks: TICKS_PER_QUARTER },
  { label: '1/8', ticks: TICKS_PER_QUARTER / 2 },
  { label: '1/16', ticks: TICKS_PER_QUARTER / 4 }
];

const ACCIDENTAL_CHOICES: Array<{ label: string; value: 'key' | Alter }> = [
  { label: 'Key', value: 'key' },
  { label: '𝄫', value: -2 },
  { label: '♭', value: -1 },
  { label: '♮', value: 0 },
  { label: '♯', value: 1 },
  { label: '𝄪', value: 2 }
];

/**
 * Renders crisp pure-SVG accidentals including double sharp (##) and double flat (bb).
 */
function renderVectorAccidentalGlyph(
  acc: DisplayAccidental,
  cx: number,
  cy: number,
  color: string,
  keyStr: string
) {
  if (!acc) return null;

  if (acc === '#') {
    return (
      <g key={keyStr} pointerEvents="none">
        <line x1={cx - 1.6} y1={cy - 5.5} x2={cx - 1.6} y2={cy + 5.5} stroke={color} strokeWidth={1.15} />
        <line x1={cx + 1.6} y1={cy - 5.8} x2={cx + 1.6} y2={cy + 5.2} stroke={color} strokeWidth={1.15} />
        <line x1={cx - 3.4} y1={cy - 1.2} x2={cx + 3.4} y2={cy - 2.6} stroke={color} strokeWidth={1.85} />
        <line x1={cx - 3.4} y1={cy + 2.6} x2={cx + 3.4} y2={cy + 1.2} stroke={color} strokeWidth={1.85} />
      </g>
    );
  }

  if (acc === 'b') {
    return (
      <g key={keyStr} pointerEvents="none">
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

  if (acc === 'n') {
    return (
      <g key={keyStr} pointerEvents="none">
        <line x1={cx - 1.7} y1={cy - 5.8} x2={cx - 1.7} y2={cy + 2.8} stroke={color} strokeWidth={1.2} />
        <line x1={cx + 1.7} y1={cy - 2.8} x2={cx + 1.7} y2={cy + 5.8} stroke={color} strokeWidth={1.2} />
        <line x1={cx - 1.9} y1={cy - 1.4} x2={cx + 1.9} y2={cy - 2.6} stroke={color} strokeWidth={1.8} />
        <line x1={cx - 1.9} y1={cy + 2.6} x2={cx + 1.9} y2={cy + 1.4} stroke={color} strokeWidth={1.8} />
      </g>
    );
  }

  if (acc === '##') {
    // Classical double-sharp (x with serif terminals)
    return (
      <g key={keyStr} pointerEvents="none">
        <line x1={cx - 3.6} y1={cy - 3.6} x2={cx + 3.6} y2={cy + 3.6} stroke={color} strokeWidth={1.35} strokeLinecap="round" />
        <line x1={cx - 3.6} y1={cy + 3.6} x2={cx + 3.6} y2={cy - 3.6} stroke={color} strokeWidth={1.35} strokeLinecap="round" />
        <circle cx={cx - 3.4} cy={cy - 3.4} r={1.25} fill={color} />
        <circle cx={cx + 3.4} cy={cy - 3.4} r={1.25} fill={color} />
        <circle cx={cx - 3.4} cy={cy + 3.4} r={1.25} fill={color} />
        <circle cx={cx + 3.4} cy={cy + 3.4} r={1.25} fill={color} />
      </g>
    );
  }

  // Double flat (bb)
  return (
    <g key={keyStr} pointerEvents="none">
      {[-2.8, 2.2].map((dx, i) => (
        <g key={i}>
          <line x1={cx + dx - 1.6} y1={cy - 7.0} x2={cx + dx - 1.6} y2={cy + 2.8} stroke={color} strokeWidth={1.15} strokeLinecap="round" />
          <path
            d={`M ${cx + dx - 1.6} ${cy - 0.9} C ${cx + dx + 2.2} ${cy - 2.6}, ${cx + dx + 2.5} ${cy + 1.5}, ${cx + dx - 1.6} ${cy + 2.8}`}
            fill="none"
            stroke={color}
            strokeWidth={1.35}
            strokeLinejoin="round"
          />
        </g>
      ))}
    </g>
  );
}

export const SatbGrandStaffEngraver: React.FC<SatbGrandStaffEngraverProps> = ({
  score,
  diagnostics = [],
  activeVoice,
  onActiveVoiceChange,
  selectedTick = 0,
  playingTick = null,
  interactive = true,
  accidentalInput = 'key',
  durationTicks = TICKS_PER_QUARTER,
  onAccidentalInputChange,
  onDurationTicksChange,
  showFiguredBass = true,
  showRomanNumerals = true,
  showModernNns = false,
  showVoiceThreads = true,
  showModelGhost = false,
  onToggleModelGhost,
  paperMode = false,
  viewportClass = 'desktop',
  onPlaceNote,
  onDeleteNote,
  onSelectTick,
  onSelectDiagnostic,
  onPlayingTickChange,
  onDemonstrateOnSteel,
  onInsertRest,
  onToggleTie,
  onAddMeasure,
  onRemoveMeasure,
  onUndo,
  onRedo,
  canUndo = false,
  canRedo = false,
  gridTicks = TICKS_PER_QUARTER,
  onGridTicksChange
}) => {
  const isGlobalLight = useIsLightTheme();
  const isLight = paperMode || isGlobalLight;

  const [timbre, setTimbre] = useState<TimbreProfileId>('grand_piano');
  const [isPlaying, setIsPlaying] = useState(false);
  const [internalPlayTick, setInternalPlayTick] = useState<number | null>(null);
  const [mixState, setMixState] = useState(() => soundEngine.getSatbVoiceMix());
  const [scrubPreview, setScrubPreview] = useState<{
    tick: number;
    pitch: SpelledPitch;
    x: number;
    y: number;
  } | null>(null);
  const [showTouchPad, setShowTouchPad] = useState(true);
  const [touchMode, setTouchMode] = useState<'place' | 'pan'>('place');

  const svgRef = useRef<SVGSVGElement | null>(null);
  const lastScrubMidiRef = useRef<number | null>(null);

  const effectivePlayingTick = playingTick !== null ? playingTick : internalPlayTick;

  const layout = useMemo(
    () =>
      computeSatbEngravingLayout(score, {
        beatSpacing: viewportClass === 'mobile' ? 48 : 58,
        stepSpacing: viewportClass === 'mobile' ? 4.4 : 4.7,
        gridTicks
      }),
    [score, viewportClass, gridTicks]
  );

  const modelLayout = useMemo(() => {
    if (!showModelGhost || !score.modelSolution) return null;
    return computeSatbEngravingLayout(score, {
      beatSpacing: viewportClass === 'mobile' ? 48 : 58,
      stepSpacing: viewportClass === 'mobile' ? 4.4 : 4.7,
      useModelSolution: true,
      gridTicks
    });
  }, [score, showModelGhost, viewportClass, gridTicks]);

  useEffect(() => {
    return () => {
      soundEngine.stopSatbPlayback();
    };
  }, []);

  const colors = isLight
    ? {
        bg: paperMode ? '#ffffff' : '#f8fafc',
        staffLine: '#94a3b8',
        barline: '#475569',
        ink: '#0f172a',
        mutedInk: '#475569',
        selectedCol: 'rgba(14, 165, 233, 0.12)',
        playCol: 'rgba(245, 158, 11, 0.18)',
        fbInk: '#0f172a',
        rnInk: '#1d4ed8',
        nnsInk: '#047857'
      }
    : {
        bg: '#0b1412',
        staffLine: '#334155',
        barline: '#64748b',
        ink: '#e2e8f0',
        mutedInk: '#94a3b8',
        selectedCol: 'rgba(56, 189, 248, 0.14)',
        playCol: 'rgba(245, 158, 11, 0.20)',
        fbInk: '#fcd34d',
        rnInk: '#7dd3fc',
        nnsInk: '#6ee7b7'
      };

  const getVoiceColor = (v: SatbVoiceId) =>
    isLight ? VOICE_META[v].lightHex : VOICE_META[v].darkHex;

  // Map diagnostic notes with severity precedence (error > warning > tip)
  const errorNoteKeys = useMemo(() => {
    const rank = { error: 3, warning: 2, tip: 1 } as const;
    const map = new Map<string, VoiceLeadingDiagnostic>();
    const put = (key: string, d: VoiceLeadingDiagnostic) => {
      const existing = map.get(key);
      if (!existing || rank[d.severity] > rank[existing.severity]) {
        map.set(key, d);
      }
    };
    for (const d of diagnostics) {
      for (const v of d.voices) {
        put(`${v}:${d.fromTick}`, d);
        if (d.toTick !== undefined) {
          put(`${v}:${d.toTick}`, d);
        }
      }
    }
    return map;
  }, [diagnostics]);

  const beamedNoteTipY = useMemo(() => {
    const tipMap = new Map<number, number>();
    const stemLen = 27;
    for (const bg of layout.beamGroups) {
      const first = layout.notes[bg.noteIndices[0]];
      const last = layout.notes[bg.noteIndices[bg.noteIndices.length - 1]];
      if (!first || !last) continue;
      const dir = bg.stemDirection === 'up' ? -1 : 1;
      const dxSpan = bg.stemDirection === 'up' ? 5.2 : -5.2;
      const x1 = first.x + first.noteheadXOffset + dxSpan;
      const x2 = last.x + last.noteheadXOffset + dxSpan;
      const y1 = first.y + dir * stemLen;
      const y2 = last.y + dir * stemLen;
      const span = x2 - x1;
      for (const ni of bg.noteIndices) {
        const n = layout.notes[ni];
        if (!n) continue;
        const nx = n.x + n.noteheadXOffset + dxSpan;
        const t = Math.abs(span) < 0.01 ? 0 : (nx - x1) / span;
        tipMap.set(ni, y1 + (y2 - y1) * t);
      }
    }
    return tipMap;
  }, [layout]);

  // Helper to resolve pointer SVG coordinates -> nearest column tick & pitch
  const resolvePointerTarget = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg || layout.columns.length === 0) return null;
    const rect = svg.getBoundingClientRect();
    const scaleX = layout.totalWidth / Math.max(1, rect.width);
    const scaleY = layout.totalHeight / Math.max(1, rect.height);
    const sx = (clientX - rect.left) * scaleX;
    const sy = (clientY - rect.top) * scaleY;

    // Nearest beat column
    let nearestCol = layout.columns[0];
    let bestDx = Infinity;
    for (const col of layout.columns) {
      const dx = Math.abs(col.x - sx);
      if (dx < bestDx) {
        bestDx = dx;
        nearestCol = col;
      }
    }

    const clef = getVoiceClef(activeVoice);
    const bottomY = clef === 'treble' ? layout.trebleBottomY : layout.bassBottomY;
    const rawOffset = Math.round((bottomY - sy) / layout.stepSpacing);
    const clampedOffset = Math.max(-6, Math.min(14, rawOffset));
    const pitch = staffOffsetToSpelledPitch(
      clef,
      clampedOffset,
      score.keySignature,
      accidentalInput
    );
    const snappedY = bottomY - clampedOffset * layout.stepSpacing;

    return {
      tick: nearestCol.tick,
      x: nearestCol.x,
      y: snappedY,
      pitch
    };
  };

  const handleSvgPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!interactive) return;
    if (viewportClass !== 'desktop' && touchMode === 'pan' && e.pointerType !== 'pen') return;
    const target = resolvePointerTarget(e.clientX, e.clientY);
    if (!target) return;
    onSelectTick?.(target.tick);
    setScrubPreview(target);
    lastScrubMidiRef.current = spelledPitchToMidi(target.pitch);
    soundEngine.playNote(new Note(lastScrubMidiRef.current), {
      duration: 0.45,
      timbreOverride: timbre,
      voicePart: activeVoice
    });
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!interactive || !scrubPreview) return;
    const target = resolvePointerTarget(e.clientX, e.clientY);
    if (!target) return;
    setScrubPreview(target);
    const m = spelledPitchToMidi(target.pitch);
    if (m !== lastScrubMidiRef.current) {
      lastScrubMidiRef.current = m;
      soundEngine.playNote(new Note(m), {
        duration: 0.35,
        timbreOverride: timbre,
        voicePart: activeVoice
      });
    }
  };

  const handleSvgPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!interactive || !scrubPreview) return;
    const finalTarget = resolvePointerTarget(e.clientX, e.clientY) || scrubPreview;
    onPlaceNote?.(activeVoice, finalTarget.tick, finalTarget.pitch);
    setScrubPreview(null);
    lastScrubMidiRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}
  };

  const handlePlayToggle = () => {
    if (isPlaying) {
      soundEngine.stopAllVoices();
      setIsPlaying(false);
      setInternalPlayTick(null);
      onPlayingTickChange?.(null);
      return;
    }
    setIsPlaying(true);
    soundEngine.playSatbScore(score, {
      timbre,
      useModelSolution: showModelGhost,
      onTick: tick => {
        setInternalPlayTick(tick);
        onPlayingTickChange?.(tick);
      },
      onComplete: () => {
        setIsPlaying(false);
        setInternalPlayTick(null);
        onPlayingTickChange?.(null);
      }
    });
  };

  const toggleVoiceSolo = (v: SatbVoiceId | 'outer' | 'inner') => {
    const nextSolo = mixState.solo === v ? null : v;
    soundEngine.setSatbVoiceMix({ solo: nextSolo });
    setMixState(soundEngine.getSatbVoiceMix());
  };

  const toggleVoiceMute = (v: SatbVoiceId) => {
    const nextMuted = { ...mixState.muted, [v]: !mixState.muted[v] };
    soundEngine.setSatbVoiceMix({ muted: nextMuted });
    setMixState(soundEngine.getSatbVoiceMix());
  };

  // Find active event at selectedTick for step-up / step-down / delete controls
  const selectedTickNum = selectedTick ?? layout.columns[0]?.tick ?? 0;
  const activeVoiceEvent: VoiceEvent | undefined = (score.voices[activeVoice] || []).find(
    ev => ev.startTick === selectedTickNum
  );

  const nudgeSelectedNoteDiatonic = (stepDelta: -1 | 1) => {
    if (!onPlaceNote) return;
    const basePitch =
      activeVoiceEvent?.pitch ||
      staffOffsetToSpelledPitch(
        getVoiceClef(activeVoice),
        4,
        score.keySignature,
        accidentalInput
      );
    const nextRaw = transposeSpelledPitch(basePitch, stepDelta, 0);
    const alter =
      accidentalInput === 'key'
        ? score.keySignature.accidentals[nextRaw.letter]
        : accidentalInput;
    const nextPitch: SpelledPitch = { letter: nextRaw.letter, alter, octave: nextRaw.octave };
    onPlaceNote(activeVoice, selectedTickNum, nextPitch);
    soundEngine.playNote(new Note(spelledPitchToMidi(nextPitch)), {
      duration: 0.45,
      timbreOverride: timbre,
      voicePart: activeVoice
    });
  };

  const stepSelectedColumn = (dir: -1 | 1) => {
    if (!onSelectTick || layout.columns.length === 0) return;
    const idx = layout.columns.findIndex(c => c.tick === selectedTickNum);
    const cur = idx >= 0 ? idx : 0;
    const next = Math.max(0, Math.min(layout.columns.length - 1, cur + dir));
    onSelectTick(layout.columns[next].tick);
  };

  const renderStaffSystem = (clef: 'treble' | 'bass') => {
    const bottomY = clef === 'treble' ? layout.trebleBottomY : layout.bassBottomY;
    const topY = clef === 'treble' ? layout.trebleTopY : layout.bassTopY;
    const step = layout.stepSpacing;
    const lineSp = step * 2;

    return (
      <g key={`sys-${clef}`}>
        {[0, 2, 4, 6, 8].map(off => {
          const y = bottomY - off * step;
          return (
            <line
              key={off}
              x1={16}
              y1={y}
              x2={layout.totalWidth - 12}
              y2={y}
              stroke={colors.staffLine}
              strokeWidth={1.1}
            />
          );
        })}

        {/* Clef */}
        {clef === 'treble' ? (
          <g pointerEvents="none">
            <path
              d={`M 30 ${topY - 6} L 30 ${bottomY + 5} C 30 ${bottomY + 9}, 24 ${bottomY + 9}, 24 ${bottomY + 5.5}`}
              fill="none"
              stroke={colors.ink}
              strokeWidth={1.6}
              strokeLinecap="round"
            />
            <circle cx={24} cy={bottomY + 5.2} r={1.8} fill={colors.ink} />
            <path
              d={`M 30 ${topY - 6} C 36 ${topY - 2}, 36 ${topY + 10}, 27 ${topY + 16} C 20 ${topY + 21}, 20 ${bottomY - 1}, 30 ${bottomY - 1} C 37 ${bottomY - 1}, 37 ${bottomY - 2 * step - 6}, 30 ${bottomY - 2 * step - 5} C 25.5 ${bottomY - 2 * step - 4.5}, 25.5 ${bottomY - 2 * step + 3}, 30.5 ${bottomY - 2 * step + 2}`}
              fill="none"
              stroke={colors.ink}
              strokeWidth={1.7}
              strokeLinecap="round"
            />
          </g>
        ) : (
          <g pointerEvents="none">
            <circle cx={25} cy={bottomY - 6 * step} r={2.8} fill={colors.ink} />
            <path
              d={`M 25 ${bottomY - 6 * step} C 25 ${topY - 1}, 35 ${topY - 1}, 34.5 ${bottomY - 6 * step + 2} C 34 ${bottomY - 3}, 27 ${bottomY - 1}, 23 ${bottomY + 1}`}
              fill="none"
              stroke={colors.ink}
              strokeWidth={2.0}
              strokeLinecap="round"
            />
            <circle cx={38.5} cy={bottomY - 7 * step} r={1.55} fill={colors.ink} />
            <circle cx={38.5} cy={bottomY - 5 * step} r={1.55} fill={colors.ink} />
          </g>
        )}

        {/* Key Signature */}
        {layout.keySignatureGlyphs
          .filter(g => g.clef === clef)
          .map((g, idx) =>
            renderVectorAccidentalGlyph(
              g.alter === 1 ? '#' : 'b',
              g.x,
              bottomY - g.staffLineOffset * step,
              isLight ? '#0f172a' : '#fbbf24',
              `ks-${clef}-${idx}`
            )
          )}

        {/* Time Signature */}
        <g transform={`translate(${layout.leftMarginX - 24}, 0)`} pointerEvents="none">
          <text
            x={0}
            y={bottomY - lineSp * 2.15}
            fontSize={14}
            fontWeight="900"
            fontFamily="serif"
            fill={colors.ink}
            textAnchor="middle"
          >
            {score.timeSignature.numerator}
          </text>
          <text
            x={0}
            y={bottomY - lineSp * 0.25}
            fontSize={14}
            fontWeight="900"
            fontFamily="serif"
            fill={colors.ink}
            textAnchor="middle"
          >
            {score.timeSignature.denominator}
          </text>
        </g>
      </g>
    );
  };

  const renderNoteLayer = (notesList: SatbEngravedNote[], isGhost: boolean) => {
    const stemLength = 27;
    return notesList.map((n, idx) => {
      if (!n.pitch) {
        const c = getVoiceColor(n.voice);
        const op = isGhost ? 0.28 : 0.85;
        return (
          <g
            key={`${isGhost ? 'g' : 'r'}-${n.eventId}-${idx}`}
            opacity={op}
            className={!isGhost ? 'cursor-pointer' : undefined}
            onPointerDown={e => {
              if (!isGhost) e.stopPropagation();
            }}
            onClick={e => {
              if (isGhost) return;
              e.stopPropagation();
              onActiveVoiceChange?.(n.voice);
              onSelectTick?.(n.startTick);
            }}
          >
            {n.duration === 'w' ? (
              <rect x={n.x - 5.5} y={n.y - 4} width={11} height={4.5} fill={c} />
            ) : n.duration === 'h' ? (
              <rect x={n.x - 5.5} y={n.y - 0.5} width={11} height={4.5} fill={c} />
            ) : n.duration === 'q' ? (
              <path
                d={`M ${n.x - 2} ${n.y - 9} L ${n.x + 2.8} ${n.y - 3.5} L ${n.x - 2.5} ${n.y + 1.5} L ${n.x + 2.4} ${n.y + 6.5} C ${n.x - 1} ${n.y + 6.5}, ${n.x - 2.5} ${n.y + 9}, ${n.x + 1} ${n.y + 11}`}
                fill="none"
                stroke={c}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : (
              <g>
                <circle cx={n.x - 2.2} cy={n.y - 3.5} r={2} fill={c} />
                <path
                  d={`M ${n.x - 1} ${n.y - 2.5} Q ${n.x + 3} ${n.y - 4.5}, ${n.x + 3.5} ${n.y - 6} L ${n.x - 0.5} ${n.y + 7}`}
                  fill="none"
                  stroke={c}
                  strokeWidth={1.7}
                  strokeLinecap="round"
                />
                {n.duration === '16' && (
                  <circle cx={n.x - 3.2} cy={n.y + 1.5} r={1.8} fill={c} />
                )}
              </g>
            )}
          </g>
        );
      }

      const nx = n.x + n.noteheadXOffset;
      const ny = n.y;
      const color = getVoiceColor(n.voice);
      const isHollow = n.duration === 'w' || n.duration === 'h';
      const hasStem = n.duration !== 'w';
      const stemX = n.stemDirection === 'up' ? nx + 5.2 : nx - 5.2;
      const beamedTip = !isGhost ? beamedNoteTipY.get(idx) : undefined;
      const stemY2 =
        beamedTip !== undefined
          ? beamedTip
          : n.stemDirection === 'up'
          ? ny - stemLength
          : ny + stemLength;
      const isUnbeamedShort =
        (n.duration === '8' || n.duration === '16') && beamedTip === undefined;
      const diag = !isGhost ? errorNoteKeys.get(`${n.voice}:${n.startTick}`) : undefined;
      const isActiveColPlay = !isGhost && effectivePlayingTick === n.startTick;

      return (
        <g
          key={`${isGhost ? 'ghost' : 'note'}-${n.eventId}-${idx}`}
          opacity={isGhost ? 0.32 : 1}
          className={!isGhost ? 'cursor-pointer' : undefined}
          onPointerDown={e => {
            if (!isGhost) e.stopPropagation();
          }}
          onClick={e => {
            if (isGhost) return;
            e.stopPropagation();
            if (diag) onSelectDiagnostic?.(diag);
            onActiveVoiceChange?.(n.voice);
            onSelectTick?.(n.startTick);
          }}
        >
          {/* Ledger Lines */}
          {n.ledgerLines.map(off => {
            const bottomY = n.clef === 'treble' ? layout.trebleBottomY : layout.bassBottomY;
            const ly = bottomY - off * layout.stepSpacing;
            return (
              <line
                key={`ld-${off}`}
                x1={nx - 9}
                y1={ly}
                x2={nx + 9}
                y2={ly}
                stroke={colors.barline}
                strokeWidth={1.3}
                pointerEvents="none"
              />
            );
          })}

          {/* Diagnostic Ring */}
          {diag && (
            <circle
              cx={nx}
              cy={ny}
              r={9.5}
              fill="none"
              stroke={diag.severity === 'error' ? '#ef4444' : diag.severity === 'warning' ? '#f59e0b' : '#38bdf8'}
              strokeWidth={1.8}
              strokeDasharray={diag.severity === 'tip' ? '3 2' : undefined}
            />
          )}

          {/* Contextual Accidental */}
          {n.displayAccidental &&
            renderVectorAccidentalGlyph(
              n.displayAccidental,
              nx + n.accidentalXOffset,
              ny,
              isActiveColPlay ? '#fbbf24' : color,
              `acc-${n.eventId}`
            )}

          {/* Stem & Unbeamed 8th/16th Flags */}
          {hasStem && (
            <line
              x1={stemX}
              y1={ny}
              x2={stemX}
              y2={stemY2}
              stroke={isActiveColPlay ? '#fbbf24' : color}
              strokeWidth={1.55}
              pointerEvents="none"
            />
          )}
          {hasStem && isUnbeamedShort && (
            <g pointerEvents="none">
              <path
                d={
                  n.stemDirection === 'up'
                    ? `M ${stemX} ${stemY2} C ${stemX + 8} ${stemY2 + 4}, ${stemX + 9} ${stemY2 + 12}, ${stemX + 4} ${stemY2 + 17}`
                    : `M ${stemX} ${stemY2} C ${stemX + 8} ${stemY2 - 4}, ${stemX + 9} ${stemY2 - 12}, ${stemX + 4} ${stemY2 - 17}`
                }
                fill="none"
                stroke={isActiveColPlay ? '#fbbf24' : color}
                strokeWidth={1.9}
                strokeLinecap="round"
              />
              {n.duration === '16' && (
                <path
                  d={
                    n.stemDirection === 'up'
                      ? `M ${stemX} ${stemY2 + 5} C ${stemX + 8} ${stemY2 + 9}, ${stemX + 9} ${stemY2 + 17}, ${stemX + 4} ${stemY2 + 22}`
                      : `M ${stemX} ${stemY2 - 5} C ${stemX + 8} ${stemY2 - 9}, ${stemX + 9} ${stemY2 - 17}, ${stemX + 4} ${stemY2 - 22}`
                  }
                  fill="none"
                  stroke={isActiveColPlay ? '#fbbf24' : color}
                  strokeWidth={1.9}
                  strokeLinecap="round"
                />
              )}
            </g>
          )}

          {/* Notehead */}
          <ellipse
            cx={nx}
            cy={ny}
            rx={5.6}
            ry={4.0}
            transform={`rotate(-18 ${nx} ${ny})`}
            fill={isHollow ? colors.bg : isActiveColPlay ? '#fbbf24' : color}
            stroke={isActiveColPlay ? '#fbbf24' : color}
            strokeWidth={isHollow ? 1.8 : 1.1}
            strokeDasharray={n.locked ? '2 1.5' : undefined}
          />

          {/* Augmentation Dot */}
          {n.dotted && (
            <circle
              cx={nx + 8.5}
              cy={ny - 1.5}
              r={1.7}
              fill={color}
              pointerEvents="none"
            />
          )}

          {/* Non-Chord Tone Tag (SUS, PT, NT, etc.) */}
          {!isGhost && n.nctTag && n.nctTag !== 'CT' && (
            <text
              x={nx}
              y={n.stemDirection === 'up' ? ny + 14 : ny - 10}
              fontSize={8.5}
              fontWeight="800"
              fontFamily="monospace"
              fill={colors.fbInk}
              textAnchor="middle"
              pointerEvents="none"
            >
              {n.nctTag}
            </text>
          )}
        </g>
      );
    });
  };

  return (
    <div className="luthier-surface rounded-xl border border-[var(--pg-border)] overflow-hidden flex flex-col">
      {/* Top SATB Toolbar & Voice-Isolated Mixer */}
      <div className="px-3 py-2 border-b border-[var(--pg-border)] flex flex-wrap items-center justify-between gap-2 bg-[var(--pg-surface-elevated)]">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handlePlayToggle}
            className="luthier-btn-primary px-3 py-1.5 min-h-[44px] md:min-h-0 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5"
          >
            {isPlaying ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {isPlaying ? 'Stop' : 'Play SATB'}
          </button>

          <select
            aria-label="SATB Audio Timbre"
            value={timbre}
            onChange={e => setTimbre(e.target.value as TimbreProfileId)}
            className="text-xs px-2 py-1.5 min-h-[44px] md:min-h-0 rounded-lg bg-[var(--pg-well)] border border-[var(--pg-border)] text-[var(--pg-text)]"
          >
            {TIMBRE_CHOICES.map(t => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>

          {/* Voice Solo/Mute Strip */}
          <div className="flex flex-wrap items-center gap-1.5 pl-1 md:border-l border-[var(--pg-border)]">
            <Volume2 className="w-3.5 h-3.5 text-[var(--pg-text-muted)] mr-0.5 hidden sm:inline" />
            {SATB_VOICE_ORDER.map(v => {
              const isSolo = mixState.solo === v;
              const isMuted = mixState.muted[v];
              const isSelectedVoice = activeVoice === v;
              return (
                <div key={v} className="inline-flex items-center rounded-md overflow-hidden border border-[var(--pg-border)]">
                  <button
                    type="button"
                    onClick={() => onActiveVoiceChange?.(v)}
                    title={`Select ${VOICE_META[v].label} for editing`}
                    className={`px-2.5 py-1.5 min-h-[44px] md:min-h-0 md:px-2 md:py-1 text-[11px] font-bold transition ${
                      isSelectedVoice ? 'bg-[var(--pg-accent)] text-[var(--pg-accent-amber-ink)]' : 'bg-[var(--pg-well)] text-[var(--pg-text)]'
                    }`}
                  >
                    {v}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleVoiceSolo(v)}
                    title={`Solo ${VOICE_META[v].label}`}
                    className={`px-2 py-1.5 min-h-[44px] md:min-h-0 md:px-1.5 md:py-1 text-[10px] font-semibold ${
                      isSolo ? 'bg-amber-400 text-slate-950' : 'bg-transparent text-[var(--pg-text-muted)] hover:text-[var(--pg-text)]'
                    }`}
                  >
                    S
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleVoiceMute(v)}
                    title={`Mute ${VOICE_META[v].label}`}
                    className={`px-2 py-1.5 min-h-[44px] md:min-h-0 md:px-1.5 md:py-1 text-[10px] font-semibold ${
                      isMuted ? 'bg-rose-500/80 text-white' : 'bg-transparent text-[var(--pg-text-muted)] hover:text-[var(--pg-text)]'
                    }`}
                  >
                    M
                  </button>
                </div>
              );
            })}

            <button
              type="button"
              onClick={() => toggleVoiceSolo('outer')}
              className={`px-2.5 py-1.5 min-h-[44px] md:min-h-0 md:px-2 md:py-1 rounded text-[11px] font-semibold border border-[var(--pg-border)] ${
                mixState.solo === 'outer' ? 'bg-amber-400 text-slate-950' : 'text-[var(--pg-text-muted)]'
              }`}
              title="Isolate Soprano + Bass outer frame"
            >
              S+B
            </button>
            <button
              type="button"
              onClick={() => toggleVoiceSolo('inner')}
              className={`px-2.5 py-1.5 min-h-[44px] md:min-h-0 md:px-2 md:py-1 rounded text-[11px] font-semibold border border-[var(--pg-border)] ${
                mixState.solo === 'inner' ? 'bg-amber-400 text-slate-950' : 'text-[var(--pg-text-muted)]'
              }`}
              title="Isolate Alto + Tenor inner voices"
            >
              A+T
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {interactive && (onUndo || onRedo) && (
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                disabled={!canUndo}
                onClick={onUndo}
                title="Undo (Cmd/Ctrl+Z)"
                aria-label="Undo"
                className="px-2 py-1.5 min-h-[44px] md:min-h-0 md:py-1 rounded-lg text-xs border border-[var(--pg-border)] bg-[var(--pg-well)] disabled:opacity-40"
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={!canRedo}
                onClick={onRedo}
                title="Redo (Cmd/Ctrl+Shift+Z)"
                aria-label="Redo"
                className="px-2 py-1.5 min-h-[44px] md:min-h-0 md:py-1 rounded-lg text-xs border border-[var(--pg-border)] bg-[var(--pg-well)] disabled:opacity-40"
              >
                <Redo2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          {score.modelSolution && onToggleModelGhost && (
            <button
              type="button"
              onClick={onToggleModelGhost}
              className={`px-2.5 py-1.5 min-h-[44px] md:min-h-0 md:py-1 rounded-lg text-xs font-semibold border border-[var(--pg-border)] inline-flex items-center gap-1 ${
                showModelGhost ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50' : 'text-[var(--pg-text-muted)]'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              {showModelGhost ? 'Model On' : 'Compare Model'}
            </button>
          )}
          {onDemonstrateOnSteel && (
            <button
              type="button"
              onClick={() => onDemonstrateOnSteel(selectedTickNum)}
              className="px-2.5 py-1.5 min-h-[44px] md:min-h-0 md:py-1 rounded-lg text-xs font-semibold bg-amber-500/15 border border-amber-400/40 text-amber-200 hover:bg-amber-500/25"
            >
              Demonstrate on Pedal Steel
            </button>
          )}
          {interactive && (
            <button
              type="button"
              onClick={() => setShowTouchPad(p => !p)}
              className={`px-2.5 py-1.5 min-h-[44px] md:min-h-0 md:py-1 rounded-lg text-xs font-semibold border inline-flex items-center gap-1 ${
                showTouchPad
                  ? 'border-[var(--pg-border-accent)] bg-[var(--pg-accent-wash)] text-[var(--pg-accent-amber)]'
                  : 'border-[var(--pg-border)] text-[var(--pg-text-muted)]'
              }`}
              title="Toggle Note Tools & Entry Pad"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Note Tools</span>
            </button>
          )}
        </div>
      </div>

      {/* Engraved Pure-SVG Grand Staff Viewport */}
      <div className="conservatory-scroll w-full overflow-x-auto" style={{ backgroundColor: colors.bg }}>
        <svg
          ref={svgRef}
          viewBox={`0 0 ${layout.totalWidth} ${layout.totalHeight}`}
          className={`w-full h-auto min-w-[540px] select-none ${
            viewportClass !== 'desktop' && touchMode === 'pan' ? 'touch-pan-x' : 'touch-none md:touch-auto'
          }`}
          style={{ maxHeight: viewportClass === 'mobile' ? '320px' : '440px' }}
          onPointerDown={handleSvgPointerDown}
          onPointerMove={handleSvgPointerMove}
          onPointerUp={handleSvgPointerUp}
        >
          {/* Grand Staff Left Brace & Vertical Connectors */}
          <line
            x1={16}
            y1={layout.trebleTopY}
            x2={16}
            y2={layout.bassBottomY}
            stroke={colors.barline}
            strokeWidth={2}
          />
          <path
            d={`M 14 ${layout.trebleTopY} C 6 ${layout.trebleTopY + 18}, 12 ${(layout.trebleTopY + layout.bassBottomY) / 2 - 12}, 4 ${(layout.trebleTopY + layout.bassBottomY) / 2} C 12 ${(layout.trebleTopY + layout.bassBottomY) / 2 + 12}, 6 ${layout.bassBottomY - 18}, 14 ${layout.bassBottomY}`}
            fill="none"
            stroke={colors.ink}
            strokeWidth={1.8}
          />

          {/* Beat Column Highlight Bands & Analytical Lanes */}
          {layout.columns.map(col => {
            const isSelected = selectedTick === col.tick;
            const isPlayingCol = effectivePlayingTick === col.tick;
            return (
              <g key={`col-${col.tick}`}>
                {(isSelected || isPlayingCol) && (
                  <rect
                    x={col.x - 18}
                    y={layout.trebleTopY - 12}
                    width={36}
                    height={layout.bassBottomY - layout.trebleTopY + 24}
                    rx={6}
                    fill={isPlayingCol ? colors.playCol : colors.selectedCol}
                  />
                )}

                {showFiguredBass &&
                  col.figuredBassRows.map((row, rIdx) => (
                    <text
                      key={`fb-${col.tick}-${rIdx}`}
                      x={col.x}
                      y={layout.bassBottomY + 24 + rIdx * 13}
                      fontSize={11}
                      fontWeight="700"
                      fontFamily="monospace"
                      fill={colors.fbInk}
                      textAnchor="middle"
                    >
                      {formatFiguredBassRow(row)}
                    </text>
                  ))}

                {showRomanNumerals && col.romanNumeral && (
                  <text
                    x={col.x}
                    y={layout.bassBottomY + 62}
                    fontSize={12}
                    fontWeight="800"
                    fontFamily="serif"
                    fill={colors.rnInk}
                    textAnchor="middle"
                  >
                    {col.romanNumeral}
                  </text>
                )}

                {showModernNns && (col.modernSymbol || col.nnsSymbol) && (
                  <text
                    x={col.x}
                    y={layout.bassBottomY + 80}
                    fontSize={10.5}
                    fontWeight="700"
                    fontFamily="monospace"
                    fill={colors.nnsInk}
                    textAnchor="middle"
                  >
                    {[col.modernSymbol, col.nnsSymbol].filter(Boolean).join(' · ')}
                  </text>
                )}

                {col.cadenceLabel && (
                  <g pointerEvents="none">
                    <rect
                      x={col.x - 16}
                      y={layout.trebleTopY - 26}
                      width={32}
                      height={14}
                      rx={4}
                      fill={colors.nnsInk}
                      fillOpacity={0.16}
                      stroke={colors.nnsInk}
                      strokeWidth={0.8}
                    />
                    <text
                      x={col.x}
                      y={layout.trebleTopY - 16}
                      fontSize={9}
                      fontWeight="800"
                      fontFamily="monospace"
                      fill={colors.nnsInk}
                      textAnchor="middle"
                    >
                      {col.cadenceLabel}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* Staves & Barlines */}
          {renderStaffSystem('treble')}
          {renderStaffSystem('bass')}
          {layout.measureBarXs.map((bx, i) => {
            const isFinal = i === layout.measureBarXs.length - 1;
            return (
              <g key={`bar-${i}`} pointerEvents="none">
                <line
                  x1={bx}
                  y1={layout.trebleTopY}
                  x2={bx}
                  y2={layout.bassBottomY}
                  stroke={colors.barline}
                  strokeWidth={isFinal ? 1.2 : 1.4}
                />
                {isFinal && (
                  <line
                    x1={bx + 4.5}
                    y1={layout.trebleTopY}
                    x2={bx + 4.5}
                    y2={layout.bassBottomY}
                    stroke={colors.ink}
                    strokeWidth={3.0}
                  />
                )}
              </g>
            );
          })}

          {/* Voice-Leading Threads */}
          {showVoiceThreads &&
            layout.voiceThreads.map((th, idx) => (
              <path
                key={`vt-${idx}`}
                d={`M ${th.fromX + 6} ${th.fromY} C ${(th.fromX + th.toX) / 2} ${th.fromY}, ${(th.fromX + th.toX) / 2} ${th.toY}, ${th.toX - 6} ${th.toY}`}
                fill="none"
                stroke={getVoiceColor(th.voice)}
                strokeOpacity={th.kind === 'common_tone' ? 0.5 : 0.28}
                strokeWidth={th.kind === 'common_tone' ? 1.8 : 1.2}
                strokeDasharray={th.kind === 'leap' ? '3 3' : undefined}
                pointerEvents="none"
              />
            ))}

          {/* Beams */}
          {layout.beamGroups.map((bg, bIdx) => {
            const first = layout.notes[bg.noteIndices[0]];
            const last = layout.notes[bg.noteIndices[bg.noteIndices.length - 1]];
            if (!first || !last) return null;
            const stemLen = 27;
            const dir = bg.stemDirection === 'up' ? -1 : 1;
            const x1 = first.x + first.noteheadXOffset + (bg.stemDirection === 'up' ? 5.2 : -5.2);
            const x2 = last.x + last.noteheadXOffset + (bg.stemDirection === 'up' ? 5.2 : -5.2);
            const y1 = first.y + dir * stemLen;
            const y2 = last.y + dir * stemLen;
            return (
              <g key={`beam-${bIdx}`} pointerEvents="none">
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={getVoiceColor(bg.voice)}
                  strokeWidth={3.2}
                />
                {bg.beamCount === 2 && (
                  <line
                    x1={x1}
                    y1={y1 - dir * 5}
                    x2={x2}
                    y2={y2 - dir * 5}
                    stroke={getVoiceColor(bg.voice)}
                    strokeWidth={2.6}
                  />
                )}
              </g>
            );
          })}

          {/* Optional Ghost Model Realization */}
          {modelLayout && renderNoteLayer(modelLayout.notes, true)}

          {/* Curved Ties & Slurs (arching away from stem direction) */}
          {layout.notes.map((n, idx) => {
            if (!n.pitch || (!n.tieToNext && !n.slurStart)) return null;
            const nextSameVoice = layout.notes.find(
              (m, mIdx) => mIdx > idx && m.voice === n.voice && m.pitch !== null
            );
            if (!nextSameVoice) return null;
            const sx = n.x + n.noteheadXOffset + 5;
            const ex = nextSameVoice.x + nextSameVoice.noteheadXOffset - 5;
            const arch = n.stemDirection === 'up' ? 12 : -12;
            const sy = n.y + (n.stemDirection === 'up' ? 4.5 : -4.5);
            const ey = nextSameVoice.y + (n.stemDirection === 'up' ? 4.5 : -4.5);
            const mx = (sx + ex) / 2;
            const my = (sy + ey) / 2 + arch;
            return (
              <path
                key={`arc-${n.eventId}-${idx}`}
                d={`M ${sx} ${sy} Q ${mx} ${my}, ${ex} ${ey}`}
                fill="none"
                stroke={getVoiceColor(n.voice)}
                strokeWidth={n.tieToNext ? 1.8 : 1.3}
                strokeDasharray={n.slurStart && !n.tieToNext ? '4 2' : undefined}
                pointerEvents="none"
              />
            );
          })}

          {/* Student / Primary Score Notes */}
          {renderNoteLayer(layout.notes, false)}

          {/* Diagnostic Parallel / Resolution Connector Arrows */}
          {diagnostics
            .filter(d => d.toTick !== undefined && d.toTick !== d.fromTick)
            .map(d => {
              const n1 = layout.notes.find(n => n.startTick === d.fromTick && n.voice === d.voices[0] && n.pitch);
              const n2 = layout.notes.find(n => n.startTick === d.toTick && n.voice === (d.voices[1] || d.voices[0]) && n.pitch);
              if (!n1 || !n2) return null;
              const stroke = d.severity === 'error' ? '#ef4444' : d.severity === 'warning' ? '#f59e0b' : '#38bdf8';
              return (
                <line
                  key={`diag-link-${d.id}`}
                  x1={n1.x + n1.noteheadXOffset}
                  y1={n1.y}
                  x2={n2.x + n2.noteheadXOffset}
                  y2={n2.y}
                  stroke={stroke}
                  strokeWidth={1.6}
                  strokeOpacity={0.75}
                  strokeDasharray="4 3"
                  pointerEvents="none"
                />
              );
            })}

          {/* Touch / Apple Pencil Scrub Preview Loupe */}
          {scrubPreview && (
            <g pointerEvents="none">
              <ellipse
                cx={scrubPreview.x}
                cy={scrubPreview.y}
                rx={6}
                ry={4.3}
                fill="none"
                stroke="#fbbf24"
                strokeWidth={2}
              />
              <rect
                x={scrubPreview.x - 22}
                y={scrubPreview.y - 30}
                width={44}
                height={18}
                rx={5}
                fill="#0f172a"
                stroke="#fbbf24"
                strokeWidth={1}
              />
              <text
                x={scrubPreview.x}
                y={scrubPreview.y - 17.5}
                fontSize={10.5}
                fontWeight="800"
                fontFamily="monospace"
                fill="#fef08a"
                textAnchor="middle"
              >
                {formatSpelledPitch(scrubPreview.pitch, 'unicode', true)}
              </text>
            </g>
          )}
        </svg>
      </div>

      {/* Touch / Mobile / Quick Step Note Entry Bar */}
      {interactive && showTouchPad && (
        <div className="px-3 py-2.5 border-t border-[var(--pg-border)] bg-[var(--pg-surface-elevated)] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {viewportClass !== 'desktop' && (
              <button
                type="button"
                onClick={() => setTouchMode(m => (m === 'place' ? 'pan' : 'place'))}
                className={`px-2.5 py-1.5 min-h-[44px] rounded-lg text-xs font-bold border ${
                  touchMode === 'place'
                    ? 'bg-[var(--pg-accent-wash)] border-[var(--pg-border-accent)] text-[var(--pg-accent-amber)]'
                    : 'bg-[var(--pg-well)] border-[var(--pg-border)] text-[var(--pg-text-muted)]'
                }`}
              >
                {touchMode === 'place' ? 'Touch: Place' : 'Touch: Scroll'}
              </button>
            )}
            <button
              type="button"
              onClick={() => stepSelectedColumn(-1)}
              className="px-2.5 py-1.5 min-h-[44px] md:min-h-0 rounded-lg text-xs font-semibold bg-[var(--pg-well)] border border-[var(--pg-border)]"
            >
              ← Beat
            </button>
            <button
              type="button"
              onClick={() => stepSelectedColumn(1)}
              className="px-2.5 py-1.5 min-h-[44px] md:min-h-0 rounded-lg text-xs font-semibold bg-[var(--pg-well)] border border-[var(--pg-border)]"
            >
              Beat →
            </button>

            <button
              type="button"
              disabled={Boolean(activeVoiceEvent?.locked)}
              onClick={() => nudgeSelectedNoteDiatonic(1)}
              className="px-2.5 py-1.5 min-h-[44px] md:min-h-0 rounded-lg text-xs font-semibold bg-[var(--pg-well)] border border-[var(--pg-border)] inline-flex items-center gap-1 disabled:opacity-40"
            >
              <ArrowUp className="w-3.5 h-3.5" /> Step
            </button>
            <button
              type="button"
              disabled={Boolean(activeVoiceEvent?.locked)}
              onClick={() => nudgeSelectedNoteDiatonic(-1)}
              className="px-2.5 py-1.5 min-h-[44px] md:min-h-0 rounded-lg text-xs font-semibold bg-[var(--pg-well)] border border-[var(--pg-border)] inline-flex items-center gap-1 disabled:opacity-40"
            >
              <ArrowDown className="w-3.5 h-3.5" /> Step
            </button>

            {onInsertRest && (
              <button
                type="button"
                disabled={Boolean(activeVoiceEvent?.locked)}
                onClick={() => onInsertRest(activeVoice, selectedTickNum)}
                className="px-2.5 py-1.5 min-h-[44px] md:min-h-0 rounded-lg text-xs font-semibold bg-[var(--pg-well)] border border-[var(--pg-border)] disabled:opacity-40"
                title="Insert rest at selected beat (R)"
              >
                Rest
              </button>
            )}

            {activeVoiceEvent?.pitch && onToggleTie && (
              <button
                type="button"
                disabled={Boolean(activeVoiceEvent?.locked)}
                onClick={() => onToggleTie(activeVoice, selectedTickNum)}
                className={`px-2.5 py-1.5 min-h-[44px] md:min-h-0 rounded-lg text-xs font-semibold border inline-flex items-center gap-1 disabled:opacity-40 ${
                  activeVoiceEvent.tieToNext
                    ? 'bg-[var(--pg-accent-wash)] border-[var(--pg-border-accent)] text-[var(--pg-accent-amber)]'
                    : 'bg-[var(--pg-well)] border-[var(--pg-border)]'
                }`}
                title="Toggle Tie to next note (T)"
              >
                <Link2 className="w-3 h-3" /> Tie
              </button>
            )}

            {activeVoiceEvent && !activeVoiceEvent.locked && onDeleteNote && (
              <button
                type="button"
                onClick={() => onDeleteNote(activeVoice, activeVoiceEvent.id)}
                className="px-2.5 py-1.5 min-h-[44px] md:min-h-0 rounded-lg text-xs font-semibold bg-rose-500/15 border border-rose-500/40 text-rose-300 inline-flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" /> Del
              </button>
            )}

            {activeVoiceEvent?.locked && (
              <span className="text-[10px] font-mono px-2 py-1 rounded bg-[var(--pg-well)] border border-[var(--pg-border)] text-[var(--pg-text-muted)]">
                Locked Scaffold
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {ACCIDENTAL_CHOICES.map(a => (
              <button
                key={a.label}
                type="button"
                onClick={() => onAccidentalInputChange?.(a.value)}
                className={`px-2.5 py-1.5 min-h-[44px] md:min-h-0 md:py-1 rounded font-bold border ${
                  a.value === -2 || a.value === 2 ? 'text-sm leading-none px-2.5' : 'text-xs'
                } ${
                  accidentalInput === a.value
                    ? 'bg-[var(--pg-accent)] text-[var(--pg-accent-amber-ink)] border-transparent'
                    : 'bg-[var(--pg-well)] text-[var(--pg-text)] border-[var(--pg-border)]'
                }`}
              >
                {a.label}
              </button>
            ))}

            <div className="flex flex-wrap items-center gap-1 pl-1 border-l border-[var(--pg-border)]">
              {DURATION_CHOICES.map(d => (
                <button
                  key={d.label}
                  type="button"
                  onClick={() => onDurationTicksChange?.(d.ticks)}
                  className={`px-2 py-1.5 min-h-[44px] md:min-h-0 md:py-1 rounded text-[11px] font-mono border ${
                    durationTicks === d.ticks
                      ? 'bg-[var(--pg-accent)] text-[var(--pg-accent-amber-ink)] border-transparent font-bold'
                      : 'bg-[var(--pg-well)] text-[var(--pg-text-muted)] border-[var(--pg-border)]'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>

            {onGridTicksChange && (
              <select
                aria-label="Beat Grid Subdivision"
                value={gridTicks}
                onChange={e => onGridTicksChange(Number(e.target.value))}
                className="text-[11px] px-2 py-1.5 min-h-[44px] md:min-h-0 md:py-1 rounded bg-[var(--pg-well)] border border-[var(--pg-border)] text-[var(--pg-text)]"
                title="Grid column resolution"
              >
                <option value={TICKS_PER_QUARTER * 2}>Grid 1/2</option>
                <option value={TICKS_PER_QUARTER}>Grid 1/4</option>
                <option value={TICKS_PER_QUARTER / 2}>Grid 1/8</option>
              </select>
            )}

            {(onAddMeasure || onRemoveMeasure) && (
              <div className="inline-flex items-center gap-1 pl-1 border-l border-[var(--pg-border)]">
                {onAddMeasure && (
                  <button
                    type="button"
                    onClick={onAddMeasure}
                    className="px-2 py-1.5 min-h-[44px] md:min-h-0 md:py-1 rounded text-[11px] font-semibold bg-[var(--pg-well)] border border-[var(--pg-border)] inline-flex items-center gap-0.5"
                    title="Add 1 measure"
                  >
                    <Plus className="w-3 h-3" /> Bar
                  </button>
                )}
                {onRemoveMeasure && (
                  <button
                    type="button"
                    onClick={onRemoveMeasure}
                    className="px-2 py-1.5 min-h-[44px] md:min-h-0 md:py-1 rounded text-[11px] font-semibold bg-[var(--pg-well)] border border-[var(--pg-border)] inline-flex items-center gap-0.5"
                    title="Remove last measure"
                  >
                    <Minus className="w-3 h-3" /> Bar
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
