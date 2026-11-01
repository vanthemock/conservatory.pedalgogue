import React, { useEffect, useState } from 'react';
import { WorkstationMode } from '../types/pedalSteel';

export type StudioContextSurfaceType =
  | 'fretboard-cell'
  | 'grip-card'
  | 'progression-step'
  | 'chart-bar'
  | 'tab-beat';

export interface StudioContextPayload {
  surface: StudioContextSurfaceType;
  title: string;
  subtitle?: string;
  stringIdx?: number;
  fret?: number;
  noteName?: string;
  chordRoot?: string;
  chordType?: string;
  chordName?: string;
  mechList?: string[];
  mechLabel?: string;
  stringIndices?: number[];
  stepIndex?: number;
  barIndex?: number;
}

interface StudioContextMenuProps {
  onPluckCell: (stringIdx: number, fret: number) => void;
  onSendCellToGripLab: (stringIdx: number, fret: number) => void;
  onScanChordsAtFret: (fret: number) => void;
  onInsertCellToTab: (stringIdx: number, fret: number) => void;
  onMoveBarToFret: (fret: number) => void;
  onSendGripToLab: (payload: StudioContextPayload) => void;
  onAppendChordToProgression: (root: string, type: string, fret?: number, mechList?: string[]) => void;
  onStampPayloadToTab: (payload: StudioContextPayload) => void;
  onStampPayloadToChart: (payload: StudioContextPayload) => void;
  onCopyShareLink: (payload?: StudioContextPayload) => void;
  onSwitchMode: (mode: WorkstationMode) => void;
}

export const StudioContextMenu: React.FC<StudioContextMenuProps> = ({
  onPluckCell,
  onSendCellToGripLab,
  onScanChordsAtFret,
  onInsertCellToTab,
  onMoveBarToFret,
  onSendGripToLab,
  onAppendChordToProgression,
  onStampPayloadToTab,
  onStampPayloadToChart,
  onCopyShareLink,
  onSwitchMode
}) => {
  const [menuState, setMenuState] = useState<{
    x: number;
    y: number;
    payload: StudioContextPayload;
  } | null>(null);

  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const ctxEl = target.closest('[data-pg-context-type]') as HTMLElement | null;
      if (!ctxEl) return;

      e.preventDefault();
      e.stopPropagation();

      const surface = (ctxEl.getAttribute('data-pg-context-type') || 'fretboard-cell') as StudioContextSurfaceType;
      const rawJson = ctxEl.getAttribute('data-pg-context-payload');
      let parsed: Partial<StudioContextPayload> = {};
      if (rawJson) {
        try {
          parsed = JSON.parse(rawJson);
        } catch (_err) {
          // ignore malformed attribute
        }
      }

      const stringIdx =
        parsed.stringIdx !== undefined
          ? Number(parsed.stringIdx)
          : ctxEl.hasAttribute('data-pg-string-idx')
          ? Number(ctxEl.getAttribute('data-pg-string-idx'))
          : undefined;
      const fret =
        parsed.fret !== undefined
          ? Number(parsed.fret)
          : ctxEl.hasAttribute('data-pg-fret')
          ? Number(ctxEl.getAttribute('data-pg-fret'))
          : undefined;
      const noteName = parsed.noteName || ctxEl.getAttribute('data-pg-note') || undefined;
      const chordName = parsed.chordName || ctxEl.getAttribute('data-pg-chord') || undefined;

      const defaultTitle =
        surface === 'fretboard-cell'
          ? `String ${(stringIdx ?? 0) + 1} · Fret ${fret ?? 0}${noteName ? ` (${noteName})` : ''}`
          : surface === 'grip-card'
          ? `${chordName || 'Voicing'} · Fret ${fret ?? 0}`
          : surface === 'progression-step'
          ? `Progression Step ${(parsed.stepIndex ?? 0) + 1}${chordName ? ` · ${chordName}` : ''}`
          : surface === 'chart-bar'
          ? `Chart Bar ${(parsed.barIndex ?? 0) + 1}${chordName ? ` · ${chordName}` : ''}`
          : `Tab Beat ${(parsed.stepIndex ?? 0) + 1}`;

      const payload: StudioContextPayload = {
        surface,
        title: parsed.title || defaultTitle,
        subtitle: parsed.subtitle || parsed.mechLabel,
        stringIdx,
        fret,
        noteName,
        chordRoot: parsed.chordRoot,
        chordType: parsed.chordType,
        chordName,
        mechList: parsed.mechList,
        mechLabel: parsed.mechLabel,
        stringIndices: parsed.stringIndices,
        stepIndex: parsed.stepIndex,
        barIndex: parsed.barIndex
      };

      const clampedX = Math.max(12, Math.min(e.clientX, window.innerWidth - 268));
      const clampedY = Math.max(12, Math.min(e.clientY, window.innerHeight - 320));

      setMenuState({ x: clampedX, y: clampedY, payload });
    };

    const handleClose = () => {
      setMenuState(null);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuState(null);
    };

    window.addEventListener('contextmenu', handleContextMenu);
    window.addEventListener('click', handleClose);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleClose, true);
    return () => {
      window.removeEventListener('contextmenu', handleContextMenu);
      window.removeEventListener('click', handleClose);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleClose, true);
    };
  }, []);

  if (!menuState) return null;

  const { x, y, payload } = menuState;

  const runAndClose = (fn: () => void) => {
    setMenuState(null);
    fn();
  };

  return (
    <div
      id="pgContextMenu"
      data-testid="pg-context-menu"
      style={{ left: `${x}px`, top: `${y}px` }}
      onClick={e => e.stopPropagation()}
      className="fixed z-[95] w-64 rounded-xl bg-slate-950/98 border border-amber-500/45 shadow-2xl shadow-black/90 backdrop-blur-md overflow-hidden text-xs"
    >
      <div className="px-3 py-2 bg-slate-900/95 border-b border-slate-800 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="font-extrabold text-amber-300 truncate">{payload.title}</div>
          {payload.subtitle && (
            <div className="text-[10px] font-mono text-slate-400 truncate">{payload.subtitle}</div>
          )}
        </div>
        <button
          type="button"
          onClick={() => setMenuState(null)}
          className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-slate-300 cursor-pointer shrink-0"
        >
          ✕
        </button>
      </div>

      <div className="p-1.5 flex flex-col gap-0.5">
        {payload.surface === 'fretboard-cell' && (
          <>
            <button
              type="button"
              onClick={() => runAndClose(() => onPluckCell(payload.stringIdx ?? 0, payload.fret ?? 0))}
              className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-800/90 text-left font-bold text-slate-100 flex items-center justify-between cursor-pointer"
            >
              <span>🔊 Pluck Note {payload.noteName ? `(${payload.noteName})` : ''}</span>
              <span className="text-[10px] font-mono text-slate-400">Audition</span>
            </button>
            <button
              type="button"
              onClick={() => runAndClose(() => onSendCellToGripLab(payload.stringIdx ?? 0, payload.fret ?? 0))}
              className="w-full px-2.5 py-1.5 rounded-lg hover:bg-emerald-950/60 text-left font-bold text-emerald-300 flex items-center justify-between cursor-pointer"
            >
              <span>🎸 Send Cell to Grip Lab</span>
              <span className="text-[10px] font-mono text-emerald-400/80">Grip Lab</span>
            </button>
            <button
              type="button"
              onClick={() => runAndClose(() => onScanChordsAtFret(payload.fret ?? 0))}
              className="w-full px-2.5 py-1.5 rounded-lg hover:bg-amber-950/50 text-left font-bold text-amber-300 flex items-center justify-between cursor-pointer"
            >
              <span>🔍 Scan All Chords at Fret {payload.fret ?? 0}</span>
              <span className="text-[10px] font-mono text-amber-400/80">Fret Lookup</span>
            </button>
            <button
              type="button"
              onClick={() => runAndClose(() => onInsertCellToTab(payload.stringIdx ?? 0, payload.fret ?? 0))}
              className="w-full px-2.5 py-1.5 rounded-lg hover:bg-sky-950/60 text-left font-bold text-sky-300 flex items-center justify-between cursor-pointer"
            >
              <span>✍️ Insert Note at Active Tab Beat</span>
              <span className="text-[10px] font-mono text-sky-400/80">+ Tab</span>
            </button>
            <button
              type="button"
              onClick={() => runAndClose(() => onMoveBarToFret(payload.fret ?? 0))}
              className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-800/90 text-left font-bold text-slate-200 flex items-center justify-between cursor-pointer"
            >
              <span>📌 Lock Bar @ Fret {payload.fret ?? 0}</span>
              <span className="text-[10px] font-mono text-slate-400">Bar</span>
            </button>
          </>
        )}

        {(payload.surface === 'grip-card' ||
          payload.surface === 'progression-step' ||
          payload.surface === 'chart-bar' ||
          payload.surface === 'tab-beat') && (
          <>
            {payload.fret !== undefined && (
              <button
                type="button"
                onClick={() => runAndClose(() => onMoveBarToFret(payload.fret!))}
                className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-800/90 text-left font-bold text-slate-100 flex items-center justify-between cursor-pointer"
              >
                <span>📌 Spotlight @ Fret {payload.fret}</span>
                <span className="text-[10px] font-mono text-slate-400">Neck</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => runAndClose(() => onSendGripToLab(payload))}
              className="w-full px-2.5 py-1.5 rounded-lg hover:bg-emerald-950/60 text-left font-bold text-emerald-300 flex items-center justify-between cursor-pointer"
            >
              <span>🎸 Load into Grip Lab</span>
              <span className="text-[10px] font-mono text-emerald-400/80">Inspect</span>
            </button>
            {payload.chordRoot && (
              <button
                type="button"
                onClick={() =>
                  runAndClose(() =>
                    onAppendChordToProgression(
                      payload.chordRoot!,
                      payload.chordType || 'M',
                      payload.fret,
                      payload.mechList
                    )
                  )
                }
                className="w-full px-2.5 py-1.5 rounded-lg hover:bg-indigo-950/60 text-left font-bold text-indigo-300 flex items-center justify-between cursor-pointer"
              >
                <span>➕ Append to Progression Lab</span>
                <span className="text-[10px] font-mono text-indigo-400/80">+ Prog</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => runAndClose(() => onStampPayloadToTab(payload))}
              className="w-full px-2.5 py-1.5 rounded-lg hover:bg-sky-950/60 text-left font-bold text-sky-300 flex items-center justify-between cursor-pointer"
            >
              <span>✍️ Stamp to Tab Writer</span>
              <span className="text-[10px] font-mono text-sky-400/80">+ Tab</span>
            </button>
            <button
              type="button"
              onClick={() => runAndClose(() => onStampPayloadToChart(payload))}
              className="w-full px-2.5 py-1.5 rounded-lg hover:bg-amber-950/50 text-left font-bold text-amber-300 flex items-center justify-between cursor-pointer"
            >
              <span>📋 Stamp to Chart Writer</span>
              <span className="text-[10px] font-mono text-amber-400/80">+ Chart</span>
            </button>
            {payload.surface === 'chart-bar' && (
              <button
                type="button"
                onClick={() => runAndClose(() => onSwitchMode('chord'))}
                className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-800/90 text-left font-bold text-slate-200 flex items-center justify-between cursor-pointer"
              >
                <span>🔍 Explore Voicings in Chords</span>
                <span className="text-[10px] font-mono text-slate-400">Chords</span>
              </button>
            )}
          </>
        )}

        <div className="my-0.5 border-t border-slate-800/90" />
        <button
          type="button"
          onClick={() => runAndClose(() => onCopyShareLink(payload))}
          className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-800/90 text-left font-bold text-slate-300 flex items-center justify-between cursor-pointer"
        >
          <span>🔗 Copy Direct Share Link</span>
          <span className="text-[10px] font-mono text-slate-400">URL</span>
        </button>
      </div>
    </div>
  );
};
