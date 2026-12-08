// ============================================================================
// PEDALGOGUE CONSERVATORY — ULTRA-COMPACT FLOATING FRETBOARD REFERENCE WINDOW
// Space-efficient, draggable, resizable, zoomable (default 50%) mini reference
// powered by AuthenticSteelFretboard (OG Fretboard.tsx) + live playback sync.
// Defeats the embedded dock when active (mutually exclusive) & iPad-tuned.
// ============================================================================

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  GripHorizontal,
  Maximize2,
  Minimize2,
  PanelBottom,
  Volume2,
  X,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import { CopedentData, NeckType } from '../../types/pedalSteel';
import { COPEDENT_PRESETS } from '../../constants/copedents';
import { Note, PedalSteelGuitar } from '../../utils/musicTheory';
import { projectSatbSliceToSteel } from '../../theory/satbSteelProjector';
import { soundEngine } from '../../services/soundEngine';
import { AuthenticSteelFretboard } from './AuthenticSteelFretboard';
import {
  buildGripCandidateFromMidis,
  conceptToContextAttrs,
  getExclusivityForNeck,
  useConservatoryStudioBus
} from '../conservatoryConceptBus';
import type { ConservatoryConceptPayload } from '../../types/studioBridge';

interface FloatingRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const RECT_STORAGE_KEY = 'pg_floating_fretboard_rect_v2';
const ZOOM_STORAGE_KEY = 'pg_floating_fretboard_zoom_v1';
const NECK_ORDER: NeckType[] = ['e9', 'c6', 'u12', 'lap'];
const MIN_W = 300;
const MIN_H = 155;
const MIN_ZOOM = 0.35;
const MAX_ZOOM = 1.1;
const DEFAULT_ZOOM = 0.5;

function loadInitialRect(): FloatingRect {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 768;
  const fallbackW = Math.min(480, Math.max(MIN_W, vw - 24));
  const fallbackH = 210;
  const fallback: FloatingRect = {
    x: Math.max(10, vw - fallbackW - 16),
    y: Math.max(60, vh - fallbackH - 20),
    w: fallbackW,
    h: fallbackH
  };

  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(RECT_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<FloatingRect>;
    if (
      typeof parsed.x === 'number' &&
      typeof parsed.y === 'number' &&
      typeof parsed.w === 'number' &&
      typeof parsed.h === 'number'
    ) {
      const w = Math.max(MIN_W, Math.min(vw - 16, parsed.w));
      const h = Math.max(MIN_H, Math.min(vh - 16, parsed.h));
      const x = Math.max(8, Math.min(vw - w - 8, parsed.x));
      const y = Math.max(8, Math.min(vh - 48, parsed.y));
      return { x, y, w, h };
    }
  } catch {
    // ignore storage errors
  }
  return fallback;
}

function loadInitialZoom(): number {
  if (typeof window === 'undefined') return DEFAULT_ZOOM;
  try {
    const raw = window.localStorage.getItem(ZOOM_STORAGE_KEY);
    const num = raw ? Number(raw) : NaN;
    if (Number.isFinite(num) && num >= MIN_ZOOM && num <= MAX_ZOOM) {
      return Math.round(num * 100) / 100;
    }
  } catch {
    // ignore
  }
  return DEFAULT_ZOOM;
}

interface FloatingFretboardWindowProps {
  isOpen: boolean;
  onClose: () => void;
  activeNeck: NeckType;
  onNeckChange: (neck: NeckType) => void;
  copedentMap: Record<NeckType, CopedentData>;
  activePresetKeys: Record<NeckType, string>;
  onSelectPresetKey: (neck: NeckType, key: string) => void;
  onOpenCopedentModal: () => void;
  activeKey: string;
}

export const FloatingFretboardWindow: React.FC<FloatingFretboardWindowProps> = ({
  isOpen,
  onClose,
  activeNeck,
  onNeckChange,
  copedentMap,
  activePresetKeys,
  onSelectPresetKey,
  onOpenCopedentModal,
  activeKey
}) => {
  const bus = useConservatoryStudioBus();
  const [rect, setRect] = useState<FloatingRect>(() => loadInitialRect());
  const [zoom, setZoom] = useState<number>(() => loadInitialZoom());
  const [minimized, setMinimized] = useState(false);
  const [actuated, setActuated] = useState<Record<string, boolean>>({});
  const [barFret, setBarFret] = useState<number>(3);
  const [selectedStrings, setSelectedStrings] = useState<Record<number, number>>({
    2: 3,
    3: 3,
    4: 3,
    5: 3
  });

  const dragRef = useRef<{
    mode: 'drag' | 'resize';
    startX: number;
    startY: number;
    orig: FloatingRect;
  } | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(RECT_STORAGE_KEY, JSON.stringify(rect));
    } catch {
      // ignore
    }
  }, [rect]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(ZOOM_STORAGE_KEY, String(zoom));
    } catch {
      // ignore
    }
  }, [zoom]);

  useEffect(() => {
    const onResize = () => {
      setRect(prev => {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const w = Math.max(MIN_W, Math.min(vw - 16, prev.w));
        const h = Math.max(MIN_H, Math.min(vh - 16, prev.h));
        const x = Math.max(8, Math.min(vw - w - 8, prev.x));
        const y = Math.max(8, Math.min(vh - 48, prev.y));
        return { x, y, w, h };
      });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const activeCopedent = copedentMap[activeNeck];
  const psg = useMemo(() => {
    const inst = new PedalSteelGuitar(activeCopedent, getExclusivityForNeck(activeNeck));
    inst.applyActuatedState(actuated);
    return inst;
  }, [activeCopedent, activeNeck, actuated]);

  useEffect(() => {
    setActuated({});
  }, [activeNeck]);

  // Mirror live playback from anywhere in Conservatory
  useEffect(() => {
    const proj = bus.liveFretboardProjection;
    if (!proj || (!proj.midis.length && !proj.voices)) return;

    const basePsg = new PedalSteelGuitar(activeCopedent, getExclusivityForNeck(activeNeck));
    const candidates = proj.voices
      ? projectSatbSliceToSteel(proj.voices, basePsg, {
          neckId: activeNeck,
          copedentLabel:
            COPEDENT_PRESETS[activePresetKeys[activeNeck]]?.label || activeNeck.toUpperCase(),
          mode: 'exact_or_folded',
          allowSlants: true
        })
      : [];

    if (candidates.length > 0) {
      const best = candidates[0];
      const nextAct: Record<string, boolean> = {};
      best.mechanisms
        .filter(m => m && m !== 'Open')
        .forEach(m => {
          nextAct[m] = true;
        });
      const nextStr: Record<number, number> = {};
      best.assignments.forEach(a => {
        nextStr[a.stringIdx] = a.fret;
      });
      setActuated(nextAct);
      setBarFret(best.fret);
      setSelectedStrings(nextStr);
      return;
    }

    if (proj.midis.length > 0) {
      const fallback = buildGripCandidateFromMidis(proj.midis, basePsg, {
        neckId: activeNeck,
        chordRoot: activeKey
      });
      const nextAct: Record<string, boolean> = {};
      (fallback.mechList || [])
        .filter(m => m && m !== 'Open')
        .forEach(m => {
          nextAct[m] = true;
        });
      const nextStr: Record<number, number> = {};
      fallback.strings.forEach((role, sIdx) => {
        if (!role) return;
        nextStr[sIdx] = fallback.stringFrets?.[sIdx] ?? fallback.fret;
      });
      setActuated(nextAct);
      setBarFret(fallback.fret);
      setSelectedStrings(nextStr);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bus.liveFretboardProjection?.seq, activeNeck]);

  const handleToggleMechanism = (mech: string) => {
    setActuated(prev => {
      const next = { ...prev };
      const turningOn = !next[mech];
      if (turningOn) {
        const excl = psg.exclusivityRules[mech] || [];
        excl.forEach(e => {
          next[e] = false;
        });
      }
      next[mech] = turningOn;
      return next;
    });
  };

  const soundingNotes = useMemo(() => {
    return Object.entries(selectedStrings)
      .map(([sStr, f]) => {
        const sIdx = Number(sStr);
        const cell = psg.getNoteAt(sIdx, f);
        return cell.note ? { stringIdx: sIdx, fret: f, note: cell.note } : null;
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => a.note.num - b.note.num);
  }, [psg, selectedStrings]);

  const activeMechNames = Object.keys(actuated).filter(k => actuated[k]);

  const copedentMechanisms = useMemo(() => {
    const mechs = activeCopedent?.mechanisms || {};
    return Object.keys(mechs).filter(k => {
      const pulls = mechs[k];
      return Array.isArray(pulls) && pulls.some(v => typeof v === 'number' && v !== 0);
    });
  }, [activeCopedent]);

  const floatingPayload: ConservatoryConceptPayload = useMemo(
    () => ({
      kind: 'chord',
      title: `${activeNeck.toUpperCase()} Mini Neck · F${barFret}`,
      subtitle: activeMechNames.length ? activeMechNames.join('+') : 'Open',
      root: soundingNotes[0]?.note.name.replace(/\d+$/, '') || activeKey,
      midis: soundingNotes.map(n => n.note.num),
      recommendedNeck: activeNeck,
      fret: barFret,
      mechs: activeMechNames,
      stringIndices: soundingNotes.map(n => n.stringIdx)
    }),
    [activeNeck, barFret, activeMechNames, soundingNotes, activeKey]
  );

  const handleStrum = () => {
    soundEngine.init();
    soundingNotes.forEach((item, idx) => {
      soundEngine.playNote(item.note, {
        delay: idx * 0.032,
        duration: 1.4,
        timbreOverride: 'pedal_steel',
        stringIdx: item.stringIdx,
        fret: item.fret,
        ignoreSatbMixer: true
      });
    });
  };

  const cycleNeck = () => {
    const idx = NECK_ORDER.indexOf(activeNeck);
    onNeckChange(NECK_ORDER[(idx + 1) % NECK_ORDER.length]);
  };

  const adjustZoom = (delta: number) => {
    setZoom(prev => {
      const next = Math.round((prev + delta) * 100) / 100;
      return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, next));
    });
  };

  const onPointerDownHandle = (mode: 'drag' | 'resize') => (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button, select, input')) return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = {
      mode,
      startX: e.clientX,
      startY: e.clientY,
      orig: { ...rect }
    };
  };

  const onPointerMoveHandle = (e: React.PointerEvent) => {
    const st = dragRef.current;
    if (!st) return;
    const dx = e.clientX - st.startX;
    const dy = e.clientY - st.startY;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    if (st.mode === 'drag') {
      const nextX = Math.max(8, Math.min(vw - st.orig.w - 8, st.orig.x + dx));
      const nextY = Math.max(8, Math.min(vh - 44, st.orig.y + dy));
      setRect(prev => ({ ...prev, x: nextX, y: nextY }));
    } else {
      const maxW = vw - st.orig.x - 8;
      const maxH = vh - st.orig.y - 8;
      const nextW = Math.max(MIN_W, Math.min(maxW, st.orig.w + dx));
      const nextH = Math.max(MIN_H, Math.min(maxH, st.orig.h + dy));
      setRect(prev => ({ ...prev, w: nextW, h: nextH }));
    }
  };

  const onPointerUpHandle = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    dragRef.current = null;
  };

  if (!isOpen) return null;

  const zoomPct = Math.round(zoom * 100);
  const compactStatus = `F${barFret}${activeMechNames.length ? ` ${activeMechNames.join('+')}` : ''}`;

  return (
    <div
      role="region"
      aria-label="Floating Mini Pedal Steel Fretboard"
      {...conceptToContextAttrs(floatingPayload)}
      style={{
        left: `${rect.x}px`,
        top: `${rect.y}px`,
        width: minimized ? '220px' : `${rect.w}px`,
        height: minimized ? 'auto' : `${rect.h}px`
      }}
      className="fixed z-40 rounded-xl border border-[var(--pg-border-accent)] bg-[var(--pg-bg-deep)]/95 backdrop-blur-md shadow-2xl flex flex-col overflow-hidden select-none"
    >
      {/* Ultra-Compact Single-Row Draggable Header (iPad touch-friendly 36px height) */}
      <div
        onPointerDown={onPointerDownHandle('drag')}
        onPointerMove={onPointerMoveHandle}
        onPointerUp={onPointerUpHandle}
        onPointerCancel={onPointerUpHandle}
        className="h-9 shrink-0 px-2 border-b border-[var(--pg-border)] bg-[var(--pg-bg-recessed)]/95 flex items-center justify-between gap-1 cursor-grab active:cursor-grabbing touch-none"
      >
        <div className="flex items-center gap-1.5 min-w-0 overflow-hidden">
          <GripHorizontal className="w-4 h-4 text-[var(--pg-text-muted)] shrink-0" />
          <button
            type="button"
            onClick={cycleNeck}
            title="Tap to cycle neck (E9 / C6 / U12 / Lap)"
            className="px-1.5 py-0.5 rounded bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] font-mono text-[10px] font-extrabold shrink-0"
          >
            {activeNeck.toUpperCase()}
          </button>
          <span className="text-[10.5px] font-mono font-bold tabular-nums text-[var(--pg-text-main)] truncate">
            {compactStatus}
          </span>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          {!minimized && (
            <>
              <button
                type="button"
                onClick={() => adjustZoom(-0.1)}
                disabled={zoom <= MIN_ZOOM}
                aria-label="Zoom out mini fretboard"
                title="Zoom out"
                className="w-7 h-7 rounded flex items-center justify-center text-[var(--pg-text-muted)] hover:text-[var(--pg-text-main)] hover:bg-[var(--pg-bg-card)] disabled:opacity-35"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoom(DEFAULT_ZOOM)}
                title="Reset zoom to 50%"
                className="px-1 h-7 rounded font-mono text-[10px] tabular-nums text-[var(--pg-text-muted)] hover:text-[var(--pg-accent-amber)] hover:bg-[var(--pg-bg-card)]"
              >
                {zoomPct}%
              </button>
              <button
                type="button"
                onClick={() => adjustZoom(0.1)}
                disabled={zoom >= MAX_ZOOM}
                aria-label="Zoom in mini fretboard"
                title="Zoom in"
                className="w-7 h-7 rounded flex items-center justify-center text-[var(--pg-text-muted)] hover:text-[var(--pg-text-main)] hover:bg-[var(--pg-bg-card)] disabled:opacity-35"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleStrum}
                aria-label="Strum grip"
                title="Strum grip"
                className="w-7 h-7 rounded flex items-center justify-center text-[var(--pg-accent-amber)] hover:bg-[var(--pg-bg-card)]"
              >
                <Volume2 className="w-3.5 h-3.5" />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setMinimized(v => !v)}
            aria-label={minimized ? 'Expand mini fretboard' : 'Minimize mini fretboard'}
            title={minimized ? 'Expand' : 'Minimize'}
            className="w-7 h-7 rounded flex items-center justify-center text-[var(--pg-text-muted)] hover:text-[var(--pg-text-main)] hover:bg-[var(--pg-bg-card)]"
          >
            {minimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Re-dock fretboard"
            title="Re-dock fretboard into lesson"
            className="w-7 h-7 rounded flex items-center justify-center text-[var(--pg-text-muted)] hover:text-emerald-300 hover:bg-[var(--pg-bg-card)]"
          >
            <PanelBottom className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close floating fretboard"
            title="Close"
            className="w-7 h-7 rounded flex items-center justify-center text-[var(--pg-text-muted)] hover:text-rose-300 hover:bg-rose-500/20"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Scaled Pure-Neck Mini Reference Viewport (default 50% zoom, zero scrollbars) */}
      {!minimized && (
        <>
          <div className="relative flex-1 min-h-0 overflow-hidden bg-[var(--pg-bg-deep)] [&_*]:[scrollbar-width:none] [&_*::-webkit-scrollbar]:hidden">
            <div
              style={{
                transform: `scale(${zoom})`,
                transformOrigin: 'top left',
                width: `${100 / zoom}%`,
                height: `${100 / zoom}%`
              }}
            >
              <AuthenticSteelFretboard
                currentNeck={activeNeck}
                psg={psg}
                activeKey={activeKey}
                highlightedFret={barFret}
                onFretChange={setBarFret}
                selectedStrings={selectedStrings}
                onSelectStrings={setSelectedStrings}
                activeMode="gripanalyzer"
                activePresetKey={activePresetKeys[activeNeck]}
                onSelectPresetKey={key => onSelectPresetKey(activeNeck, key)}
                onPedalToggle={handleToggleMechanism}
                onReleaseAllMechs={() => setActuated({})}
                onOpenCopedentStudio={onOpenCopedentModal}
                conceptTitle={floatingPayload.title}
                compact
                minimalChrome
              />
            </div>
          </div>

          {/* Ultra-Compact Single-Row Pedal & Knee Lever Strip + Corner Resize Handle (zero scrollbars) */}
          <div className="h-7 shrink-0 pl-2 pr-0.5 border-t border-[var(--pg-border)] bg-[var(--pg-bg-recessed)]/95 flex items-center justify-between gap-1 overflow-hidden">
            <div className="flex items-center gap-1 min-w-0 flex-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {copedentMechanisms.length > 0 ? (
                copedentMechanisms.map(mech => {
                  const isOn = Boolean(actuated[mech]);
                  return (
                    <button
                      key={mech}
                      type="button"
                      onClick={() => handleToggleMechanism(mech)}
                      aria-pressed={isOn}
                      title={`Toggle ${mech}`}
                      className={`shrink-0 px-1.5 py-0.5 rounded font-mono text-[10px] font-bold border leading-none transition ${
                        isOn
                          ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent shadow-sm'
                          : 'bg-[var(--pg-bg-card)]/70 border-[var(--pg-border)] text-[var(--pg-text-muted)] hover:text-[var(--pg-text-main)]'
                      }`}
                    >
                      {mech}
                    </button>
                  );
                })
              ) : (
                <span className="text-[10px] font-mono text-[var(--pg-text-muted)]">
                  Non-Pedal ({activeNeck.toUpperCase()})
                </span>
              )}
            </div>

            {/* Generous iPad-Friendly Bottom-Right Corner Resize Handle */}
            <div
              onPointerDown={onPointerDownHandle('resize')}
              onPointerMove={onPointerMoveHandle}
              onPointerUp={onPointerUpHandle}
              onPointerCancel={onPointerUpHandle}
              role="separator"
              aria-label="Resize floating fretboard"
              title="Drag to resize"
              className="w-7 h-7 shrink-0 flex items-center justify-center cursor-nwse-resize touch-none text-[var(--pg-accent-amber)]/80 hover:text-[var(--pg-accent-amber)]"
            >
              <svg viewBox="0 0 12 12" className="w-3.5 h-3.5">
                <path
                  d="M11 2L2 11M11 6L6 11M11 10L10 11"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
