import React from 'react';
import {
  Sparkles,
  Music,
  FileSpreadsheet,
  Copy,
  ClipboardPaste,
  Plus,
  Trash2,
  Wand2,
  Keyboard
} from 'lucide-react';
import {
  NnsChartRow,
  NnsMeasure,
  NnsChordItem
} from '../../types/pedalSteel';
import {
  nnsChordItemToChordSlot
} from '../../utils/musicTheory';
import {
  getChromaticDegreeMeta,
  getFunctionalChordSuggestions,
  formatConcertChordSlot,
  CADENCE_MACROS,
  RHYTHM_FIGURE_STAMPS,
  CadenceMacroPreset,
  FunctionalChordSuggestion
} from '../../utils/chartStudioEngine';
import { EngravedRhythmSvg } from '../EngravedRhythmSvg';
import { NNS_DEGREES, NNS_QUALITIES } from './NnsChartWriterView';

export type StudioKeypadTab =
  | 'notes'
  | 'harmony'
  | 'articulations'
  | 'dynamics'
  | 'barlines'
  | 'melody_steel';

interface ChartStudioInspectorProps {
  keyRoot: string;
  selRow: NnsChartRow | null;
  selMeasure: NnsMeasure | null;
  selChord: NnsChordItem | null;
  copiedMeasure: NnsMeasure | null;
  rapidKeyMode: boolean;
  activeKeypadTab?: StudioKeypadTab;
  onSelectKeypadTab?: (tab: StudioKeypadTab) => void;
  onToggleRapidKeyMode: () => void;
  onUpdateSelectedChord: (updater: (ch: NnsChordItem) => NnsChordItem) => void;
  onUpdateSelectedMeasure: (updater: (m: NnsMeasure) => NnsMeasure) => void;
  onAddChordToMeasure: () => void;
  onDeleteChordFromMeasure: (chordId: string) => void;
  onCopyMeasure: () => void;
  onPasteMeasure: () => void;
  onApplyChordSuggestion: (sug: FunctionalChordSuggestion, mode: 'replace' | 'split' | 'next_measure') => void;
  onApplyCadenceMacroToRow: (macro: CadenceMacroPreset) => void;
  onStampCurrentGripToMeasure: () => void;
  onAutoSolveGripForMeasure: () => void;
  onStampTabToMeasureFrame: () => void;
  isModal?: boolean;
  onToggleModal?: () => void;
}

export const ChartStudioInspector: React.FC<ChartStudioInspectorProps> = ({
  keyRoot,
  selRow,
  selMeasure,
  selChord,
  copiedMeasure,
  rapidKeyMode,
  activeKeypadTab,
  onSelectKeypadTab,
  onToggleRapidKeyMode,
  onUpdateSelectedChord,
  onUpdateSelectedMeasure,
  onAddChordToMeasure,
  onDeleteChordFromMeasure,
  onCopyMeasure,
  onPasteMeasure,
  onApplyChordSuggestion,
  onApplyCadenceMacroToRow,
  onStampCurrentGripToMeasure,
  onAutoSolveGripForMeasure,
  onStampTabToMeasureFrame,
  isModal = false,
  onToggleModal
}) => {
  const [internalTab, setInternalTab] = React.useState<StudioKeypadTab>('notes');
  const activeTab = activeKeypadTab ?? internalTab;
  const setActiveTab = (t: StudioKeypadTab) => {
    setInternalTab(t);
    onSelectKeypadTab?.(t);
  };

  const chordDegree = selChord?.degree || '1';
  const chordQuality = selChord?.quality || '';
  const degreeMeta = getChromaticDegreeMeta(chordDegree, chordQuality);
  const slot = selChord ? nnsChordItemToChordSlot(selChord, keyRoot) : null;
  const letterDisplay = slot ? formatConcertChordSlot(slot) : keyRoot;

  const suggestions = React.useMemo(
    () => getFunctionalChordSuggestions(chordDegree, chordQuality),
    [chordDegree, chordQuality]
  );

  if (!selMeasure) return null;

  const primarySugs = suggestions.filter(s => s.category === 'primary');
  const secondarySugs = suggestions.filter(s => s.category === 'secondary');
  const borrowedSugs = suggestions.filter(s => s.category === 'borrowed');

  const keypadTabs: { id: StudioKeypadTab; num: string; label: string; badge?: string }[] = [
    { id: 'notes', num: 'F1', label: 'Notes & Degrees' },
    { id: 'harmony', num: 'F2', label: 'Functional Harmony', badge: 'Theory' },
    { id: 'articulations', num: 'F3', label: 'Rhythm & Articulations' },
    { id: 'dynamics', num: 'F4', label: 'Dynamics & Tempo' },
    { id: 'barlines', num: 'F5', label: 'Barlines & Form' },
    { id: 'melody_steel', num: 'F6', label: 'Melody & Steel Stamp' }
  ];

  return (
    <div className="nns-editor-palette no-print rounded-xl bg-slate-950 border border-slate-800 shadow-lg overflow-hidden text-xs font-mono">
      {/* Top Studio Score & Functional Harmony Telemetry Header */}
      <div className="px-3.5 py-2.5 bg-slate-900/90 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 flex-wrap">
          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-console font-extrabold text-sm text-white shadow-xs"
            style={{
              backgroundColor: degreeMeta.colorHex,
              border: `1px solid ${degreeMeta.borderHex}`
            }}
          >
            <span>
              {selChord
                ? `${selChord.degree}${selChord.quality}${selChord.bassDegree ? `/${selChord.bassDegree}` : ''}`
                : '1'}
            </span>
            <span className="text-[11px] opacity-90 font-mono">({degreeMeta.romanLabel})</span>
          </span>

          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-200">
                Concert: <strong className="text-amber-300">{letterDisplay}</strong>
              </span>
              <span className="text-slate-600">·</span>
              <span className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-[10px] font-bold text-sky-300">
                {degreeMeta.functionalRole}
              </span>
            </div>
            <span className="text-[10px] text-slate-400">
              Steel Copedent Guide: <strong className="text-emerald-300">{degreeMeta.steelPivotHint}</strong>
            </span>
          </div>
        </div>

        {/* Right: Quick Measure & Rapid Keyboard Entry Controls */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={onToggleRapidKeyMode}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-bold text-[11px] border transition-colors cursor-pointer ${
              rapidKeyMode
                ? 'bg-amber-500 text-slate-950 border-amber-300 shadow-xs'
                : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-700'
            }`}
            title="Toggle Rapid Score Keyboard Entry: Press 1–7 to set degree, M for Minor, Q to cycle Quality, D for Diamond, P for Push, T for Tie, R for Rhythm Stamp, B for Boxed Bar, S to Split Bar, F1–F6 for Keypad Tabs, ←/→/↑/↓ to navigate"
          >
            <Keyboard className="w-3.5 h-3.5" />
            <span>Key Entry: {rapidKeyMode ? 'ON (1-7, D, P, R, S, F1-F6)' : 'OFF'}</span>
          </button>

          <button
            type="button"
            onClick={onAddChordToMeasure}
            disabled={selMeasure.chords.length >= 4}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-sky-600 hover:bg-sky-500 text-white font-bold text-[11px] cursor-pointer disabled:opacity-40"
            title="Split this measure into multiple chords with a solid Nashville underline bar (Shortcut: S)"
          >
            <Plus className="w-3 h-3" />
            <span>Split Bar ({selMeasure.chords.length}/4)</span>
          </button>

          {selMeasure.chords.length > 1 && selChord && (
            <button
              type="button"
              onClick={() => onDeleteChordFromMeasure(selChord.id)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-rose-950 hover:bg-rose-900 border border-rose-700/60 text-rose-200 font-bold text-[11px] cursor-pointer"
              title="Remove selected chord from split measure (Shortcut: Delete / Backspace)"
            >
              <Trash2 className="w-3 h-3" />
              <span>Remove Chord</span>
            </button>
          )}

          <button
            type="button"
            onClick={onCopyMeasure}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-[11px] cursor-pointer"
            title="Copy selected measure (Shortcut: C)"
          >
            <Copy className="w-3 h-3" />
            <span>Copy Bar</span>
          </button>

          <button
            type="button"
            onClick={onPasteMeasure}
            disabled={!copiedMeasure}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-300 font-bold text-[11px] cursor-pointer disabled:opacity-35"
            title="Paste copied measure into currently selected bar (Shortcut: V)"
          >
            <ClipboardPaste className="w-3 h-3" />
            <span>Paste Bar</span>
          </button>

          {onToggleModal && (
            <button
              type="button"
              onClick={onToggleModal}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border font-bold text-[11px] cursor-pointer ${
                isModal
                  ? 'bg-amber-500 text-slate-950 border-amber-300'
                  : 'bg-slate-800 hover:bg-slate-700 border-sky-500/40 text-sky-300'
              }`}
              title={isModal ? 'Dock Studio Inspector back below the chart' : 'Pop out Studio & Functional Harmony Inspector as a floating modal'}
            >
              <span>{isModal ? '↙ Dock Inspector' : '↗ Pop-Out Modal'}</span>
            </button>
          )}

          {isModal && onToggleModal && (
            <button
              type="button"
              data-testid="modal-close-btn"
              aria-label="Close modal"
              onClick={onToggleModal}
              className="w-8 h-8 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white flex items-center justify-center text-lg font-bold leading-none shrink-0 cursor-pointer"
            >
              &times;
            </button>
          )}
        </div>
      </div>

      {/* 6-Tab Studio Keypad Navigation Bar */}
      <div
        className="flex items-center gap-1 px-3 pt-2 bg-slate-950 border-b border-slate-800 overflow-x-auto studio-scroll"
        role="tablist"
        aria-label="Studio Score & Harmony Inspector Keypads"
      >
        {keypadTabs.map(t => {
          const isAct = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={isAct}
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-t-lg font-bold text-xs border-t border-x transition-colors whitespace-nowrap cursor-pointer ${
                isAct
                  ? 'bg-slate-900 text-amber-300 border-slate-700 border-b-transparent'
                  : 'bg-slate-950/60 text-slate-400 hover:text-slate-200 border-transparent'
              }`}
            >
              <span className="px-1 py-0.2 rounded bg-slate-800 text-[10px] text-slate-400">{t.num}</span>
              <span>{t.label}</span>
              {t.badge && (
                <span className="px-1.5 py-0.2 rounded bg-purple-500/20 border border-purple-500/40 text-[9px] text-purple-300">
                  {t.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Keypad Body */}
      <div className="p-3.5 bg-slate-900/50">
        {/* TAB 1: NOTES, DEGREES & BEAT SUBDIVISIONS */}
        {activeTab === 'notes' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Scale Degree Chromatic Pad */}
            <div className="lg:col-span-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase text-amber-400">
                  Scale Degree (Chromatic Functional Palette)
                </span>
                <span className="text-[10px] text-slate-400">1=Red · 4=Green · 5=Blue · 6=Purple</span>
              </div>
              <div className="grid grid-cols-5 sm:grid-cols-8 gap-1.5">
                {NNS_DEGREES.map(deg => {
                  const meta = getChromaticDegreeMeta(deg, selChord?.quality || '');
                  const isSelected = selChord?.degree === deg;
                  return (
                    <button
                      key={deg}
                      type="button"
                      onClick={() => onUpdateSelectedChord(c => ({ ...c, degree: deg }))}
                      style={
                        isSelected
                          ? { backgroundColor: meta.colorHex, borderColor: '#ffffff', color: '#ffffff' }
                          : { borderColor: meta.borderHex, backgroundColor: meta.bgSoftHex }
                      }
                      className={`h-9 rounded-md font-console font-black text-sm border transition-transform cursor-pointer flex flex-col items-center justify-center leading-none ${
                        isSelected ? 'scale-105 shadow-md ring-1 ring-white' : 'hover:scale-102 text-slate-100'
                      }`}
                      title={`Set Scale Degree ${deg} (${meta.romanLabel} — ${meta.functionalRole})`}
                    >
                      <span>{deg}</span>
                      <span className="text-[8px] font-mono opacity-80 mt-0.5">{meta.romanLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Chord Quality / Extension Superscript Pad */}
            <div className="lg:col-span-4 space-y-2">
              <span className="text-[11px] font-bold uppercase text-sky-400 block">
                Chord Quality &amp; Extension Superscript (Key: M / Q)
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {NNS_QUALITIES.map(q => {
                  const isSel = selChord?.quality === q.val;
                  return (
                    <button
                      key={q.val}
                      type="button"
                      onClick={() => onUpdateSelectedChord(c => ({ ...c, quality: q.val }))}
                      className={`px-2 py-1.5 rounded-md font-bold text-[11px] border cursor-pointer transition-colors ${
                        isSel
                          ? 'bg-sky-600 border-sky-300 text-white shadow'
                          : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800'
                      }`}
                    >
                      {q.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Slash Bass Inversion & Beat Duration Ticks */}
            <div className="lg:col-span-3 space-y-3">
              <div>
                <label className="text-[11px] font-bold uppercase text-emerald-400 block mb-1">
                  Slash Bass Inversion (e.g. 1/3, 5/7)
                </label>
                <select
                  value={selChord?.bassDegree || ''}
                  onChange={e =>
                    onUpdateSelectedChord(c => ({ ...c, bassDegree: e.target.value || undefined }))
                  }
                  className="w-full p-1.5 rounded-md bg-slate-900 border border-slate-700 text-amber-300 font-mono text-xs"
                >
                  <option value="">Root Bass (Default)</option>
                  <option value="3">/3 (1st Inversion Bass)</option>
                  <option value="5">/5 (2nd Inversion 6/4 Bass)</option>
                  <option value="7">/7 (3rd Inversion Maj7 Bass)</option>
                  <option value="b7">/b7 (Dominant 4/2 Bass Walk)</option>
                  <option value="4">/4 (Suspended Pedal Bass)</option>
                  <option value="1">/1 (Tonic Pedal Point)</option>
                  <option value="2">/2 (Supertonic Bass)</option>
                  <option value="6">/6 (Submediant Bass)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">
                  Beat Duration Ticks (&apos; &apos;&apos; &apos;&apos;&apos;) &amp; Dots (• •• •••)
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  <div className="flex items-center gap-1 bg-slate-900 border border-slate-700 rounded-md p-1">
                    <span className="text-[10px] text-slate-400 px-1">Ticks:</span>
                    {[0, 1, 2, 3].map(cnt => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => onUpdateSelectedChord(c => ({ ...c, hashMarks: cnt }))}
                        className={`flex-1 py-1 rounded font-bold text-[11px] cursor-pointer ${
                          (selChord?.hashMarks || 0) === cnt
                            ? 'bg-sky-600 text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {cnt === 0 ? 'Auto' : "'".repeat(cnt)}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1 bg-slate-900 border border-slate-700 rounded-md p-1">
                    <span className="text-[10px] text-slate-400 px-1">Dots:</span>
                    {[0, 1, 2, 3].map(cnt => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => onUpdateSelectedChord(c => ({ ...c, beatDots: cnt }))}
                        className={`flex-1 py-1 rounded font-bold text-[11px] cursor-pointer ${
                          (selChord?.beatDots || 0) === cnt
                            ? 'bg-amber-500 text-slate-950'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {cnt === 0 ? '0' : '•'.repeat(cnt)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: FUNCTIONAL HARMONY SUGGESTIONS & 4-BAR CADENCE MACROS */}
        {activeTab === 'harmony' && (
          <div className="space-y-4">
            {/* Contextual Instruction Header */}
            <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span className="text-slate-300">
                  <strong className="text-white">Next-Chord Cadence &amp; Pedal Pivot Assistant:</strong>{' '}
                  Showing harmonic moves from selected chord{' '}
                  <strong className="text-amber-300">
                    {chordDegree}
                    {chordQuality} ({letterDisplay})
                  </strong>{' '}
                  in Key of <strong className="text-sky-300">{keyRoot}</strong>.
                </span>
              </div>
              <span className="text-[11px] text-slate-400">
                Click <strong className="text-sky-300">Replace</strong> (current chord),{' '}
                <strong className="text-amber-300">+ Split</strong> (same bar), or{' '}
                <strong className="text-emerald-300">→ Next Bar</strong>.
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
              {/* Column 1: Primary Diatonic Next-Chord Moves */}
              <div className="p-3 rounded-lg bg-slate-950/90 border border-slate-800 space-y-2">
                <div className="border-b border-slate-800 pb-1.5">
                  <div className="font-bold text-emerald-400 uppercase text-[11px]">
                    1. Primary Diatonic Resolutions (From {chordDegree}{chordQuality})
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    Natural in-key chord moves with common-tone pedal pivots
                  </div>
                </div>
                <div className="space-y-2">
                  {primarySugs.map(sug => {
                    const meta = getChromaticDegreeMeta(sug.degree, sug.quality);
                    const sugSlot = nnsChordItemToChordSlot(
                      { id: sug.id, degree: sug.degree, quality: sug.quality, bassDegree: sug.bassDegree },
                      keyRoot
                    );
                    const sugConcert = formatConcertChordSlot(sugSlot);
                    return (
                      <div
                        key={sug.id}
                        className="p-2.5 rounded-md bg-slate-900/90 border border-slate-800 flex flex-col gap-2"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className="px-2 py-0.5 rounded font-console font-black text-xs text-white shadow-xs"
                              style={{ backgroundColor: meta.colorHex }}
                            >
                              {sug.nnsDisplay}
                            </span>
                            <span className="font-mono font-bold text-amber-300 text-xs">
                              ({sugConcert})
                            </span>
                            <span className="font-bold text-slate-200 text-xs">{sug.romanLabel}</span>
                            <span className="text-[10px] text-emerald-400 font-bold ml-auto">
                              {sug.probabilityPct}% fit
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-200 leading-snug">{sug.reason}</div>
                          <div className="text-[10px] text-amber-300/95 leading-snug">
                            <span className="text-slate-400">Steel Pivot:</span> {sug.steelPivotTip}
                          </div>
                        </div>
                        <div className="grid grid-cols-3 gap-1 pt-1 border-t border-slate-800/80">
                          <button
                            type="button"
                            onClick={() => onApplyChordSuggestion(sug, 'replace')}
                            className="px-2 py-1 rounded bg-sky-600 hover:bg-sky-500 text-white font-bold text-[10px] cursor-pointer"
                            title="Replace the currently selected chord with this suggestion"
                          >
                            Replace
                          </button>
                          <button
                            type="button"
                            onClick={() => onApplyChordSuggestion(sug, 'split')}
                            className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-amber-300 font-bold text-[10px] cursor-pointer"
                            title="Append this chord into the current measure as a split bar"
                          >
                            + Split
                          </button>
                          <button
                            type="button"
                            onClick={() => onApplyChordSuggestion(sug, 'next_measure')}
                            className="px-2 py-1 rounded bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-500/50 text-emerald-300 font-bold text-[10px] cursor-pointer"
                            title="Write this chord into the next measure and advance the cursor"
                          >
                            → Next Bar
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Column 2: Secondary Dominants (Applied V/x) */}
              <div className="p-3 rounded-lg bg-slate-950/90 border border-slate-800 space-y-2">
                <div className="border-b border-slate-800 pb-1.5">
                  <div className="font-bold text-amber-400 uppercase text-[11px]">
                    2. Secondary Dominants (Applied V7/x)
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    Major/dominant 7th chords that pull strongly into a target degree
                  </div>
                </div>
                <div className="space-y-2">
                  {secondarySugs.map(sug => {
                    const meta = getChromaticDegreeMeta(sug.degree, sug.quality);
                    const sugSlot = nnsChordItemToChordSlot(
                      { id: sug.id, degree: sug.degree, quality: sug.quality, bassDegree: sug.bassDegree },
                      keyRoot
                    );
                    const sugConcert = formatConcertChordSlot(sugSlot);
                    return (
                      <div
                        key={sug.id}
                        className="p-2.5 rounded-md bg-slate-900/90 border border-slate-800 flex flex-col gap-2"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className="px-2 py-0.5 rounded font-console font-black text-xs text-white shadow-xs"
                              style={{ backgroundColor: meta.colorHex }}
                            >
                              {sug.nnsDisplay}
                            </span>
                            <span className="font-mono font-bold text-amber-300 text-xs">
                              ({sugConcert})
                            </span>
                            <span className="text-amber-300 font-bold text-xs">
                              {sug.romanLabel}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-200 leading-snug">{sug.reason}</div>
                          <div className="text-[10px] text-sky-300 leading-snug">
                            <span className="text-slate-400">Steel Pivot:</span> {sug.steelPivotTip}
                          </div>
                        </div>
                        <div className="grid grid-cols-3 gap-1 pt-1 border-t border-slate-800/80">
                          <button
                            type="button"
                            onClick={() => onApplyChordSuggestion(sug, 'replace')}
                            className="px-2 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[10px] cursor-pointer"
                            title="Replace the currently selected chord with this secondary dominant"
                          >
                            Replace
                          </button>
                          <button
                            type="button"
                            onClick={() => onApplyChordSuggestion(sug, 'split')}
                            className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-amber-300 font-bold text-[10px] cursor-pointer"
                            title="Append this secondary dominant into the current measure as a split bar"
                          >
                            + Split
                          </button>
                          <button
                            type="button"
                            onClick={() => onApplyChordSuggestion(sug, 'next_measure')}
                            className="px-2 py-1 rounded bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-500/50 text-emerald-300 font-bold text-[10px] cursor-pointer"
                            title="Write this secondary dominant into the next measure and advance the cursor"
                          >
                            → Next Bar
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Column 3: Modal Mixture & Borrowed Chords */}
              <div className="p-3 rounded-lg bg-slate-950/90 border border-slate-800 space-y-2">
                <div className="border-b border-slate-800 pb-1.5">
                  <div className="font-bold text-purple-400 uppercase text-[11px]">
                    3. Modal Mixture &amp; Borrowed Chords
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    Chords borrowed from parallel minor/Mixolydian (4-, b7, b6, b3)
                  </div>
                </div>
                <div className="space-y-2">
                  {borrowedSugs.map(sug => {
                    const meta = getChromaticDegreeMeta(sug.degree, sug.quality);
                    const sugSlot = nnsChordItemToChordSlot(
                      { id: sug.id, degree: sug.degree, quality: sug.quality, bassDegree: sug.bassDegree },
                      keyRoot
                    );
                    const sugConcert = formatConcertChordSlot(sugSlot);
                    return (
                      <div
                        key={sug.id}
                        className="p-2.5 rounded-md bg-slate-900/90 border border-slate-800 flex flex-col gap-2"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className="px-2 py-0.5 rounded font-console font-black text-xs text-white shadow-xs"
                              style={{ backgroundColor: meta.colorHex }}
                            >
                              {sug.nnsDisplay}
                            </span>
                            <span className="font-mono font-bold text-amber-300 text-xs">
                              ({sugConcert})
                            </span>
                            <span className="text-purple-300 font-bold text-xs">
                              {sug.romanLabel}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-200 leading-snug">{sug.reason}</div>
                          <div className="text-[10px] text-emerald-300 leading-snug">
                            <span className="text-slate-400">Steel Pivot:</span> {sug.steelPivotTip}
                          </div>
                        </div>
                        <div className="grid grid-cols-3 gap-1 pt-1 border-t border-slate-800/80">
                          <button
                            type="button"
                            onClick={() => onApplyChordSuggestion(sug, 'replace')}
                            className="px-2 py-1 rounded bg-purple-600 hover:bg-purple-500 text-white font-bold text-[10px] cursor-pointer"
                            title="Replace the currently selected chord with this borrowed chord"
                          >
                            Replace
                          </button>
                          <button
                            type="button"
                            onClick={() => onApplyChordSuggestion(sug, 'split')}
                            className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-amber-300 font-bold text-[10px] cursor-pointer"
                            title="Append this borrowed chord into the current measure as a split bar"
                          >
                            + Split
                          </button>
                          <button
                            type="button"
                            onClick={() => onApplyChordSuggestion(sug, 'next_measure')}
                            className="px-2 py-1 rounded bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-500/50 text-emerald-300 font-bold text-[10px] cursor-pointer"
                            title="Write this borrowed chord into the next measure and advance the cursor"
                          >
                            → Next Bar
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 1-Click 4-Bar Cadence & Turnaround Macros */}
            <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sky-400 uppercase text-[11px] flex items-center gap-1.5">
                  <Wand2 className="w-3.5 h-3.5 text-amber-400" />
                  <span>1-Click 4-Bar Phrase &amp; Turnaround Macros (Stamps Active Row)</span>
                </span>
                <span className="text-[10px] text-slate-400">
                  Target Row: {selRow?.sectionBadge ? `Section [${selRow.sectionBadge}]` : 'Current Phrase Row'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                {CADENCE_MACROS.map(macro => {
                  const concertPreview = (macro.measures || [])
                    .map(m =>
                      (m.chords || [])
                        .map(ch =>
                          formatConcertChordSlot(
                            nnsChordItemToChordSlot(
                              { id: 'tmp', degree: ch.degree, quality: ch.quality, bassDegree: ch.bassDegree },
                              keyRoot
                            )
                          )
                        )
                        .join('/')
                    )
                    .join(' · ');
                  return (
                    <button
                      key={macro.id}
                      type="button"
                      onClick={() => onApplyCadenceMacroToRow(macro)}
                      className="p-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-amber-400 text-left transition-colors cursor-pointer group flex flex-col justify-between gap-1"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] font-bold text-amber-400 uppercase">{macro.category}</span>
                          <span className="text-[10px] text-sky-400 group-hover:underline">Stamp Row →</span>
                        </div>
                        <div className="font-console font-bold text-xs text-white mt-0.5">{macro.name}</div>
                        <div className="text-[10.5px] font-mono font-bold text-emerald-300 mt-0.5">
                          In {keyRoot}: {concertPreview}
                        </div>
                      </div>
                      <div className="text-[10px] text-slate-300 leading-snug pt-1 border-t border-slate-800/80">
                        {macro.subtitle}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: NNS ARTICULATIONS, HOLDS & ENGRAVED RHYTHM FIGURE STAMPS */}
        {activeTab === 'articulations' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-6 space-y-2">
                <span className="text-[11px] font-bold uppercase text-amber-400 block">
                  Nashville Number System Articulations &amp; Holds
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => onUpdateSelectedChord(c => ({ ...c, diamond: !c.diamond }))}
                    className={`p-2 rounded-md border text-xs font-bold cursor-pointer text-left ${
                      selChord?.diamond
                        ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
                    }`}
                  >
                    <div>◇ Diamond (D)</div>
                    <div className="text-[9.5px] font-normal opacity-75">Whole-bar ring hold</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onUpdateSelectedChord(c => ({ ...c, push: !c.push }))}
                    className={`p-2 rounded-md border text-xs font-bold cursor-pointer text-left ${
                      selChord?.push
                        ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
                    }`}
                  >
                    <div>^ Push (P)</div>
                    <div className="text-[9.5px] font-normal opacity-75">1/8th anticipation</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onUpdateSelectedChord(c => ({ ...c, tieNext: !c.tieNext }))}
                    className={`p-2 rounded-md border text-xs font-bold cursor-pointer text-left ${
                      selChord?.tieNext
                        ? 'bg-sky-950/70 border-sky-400 text-sky-300'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
                    }`}
                  >
                    <div>⁀ Tie Arc (T)</div>
                    <div className="text-[9.5px] font-normal opacity-75">Hold across beat/bar</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onUpdateSelectedChord(c => ({ ...c, subUnderline: !c.subUnderline }))}
                    className={`p-2 rounded-md border text-xs font-bold cursor-pointer text-left ${
                      selChord?.subUnderline
                        ? 'bg-indigo-950/70 border-indigo-400 text-indigo-300'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
                    }`}
                  >
                    <div>= Sub-Split</div>
                    <div className="text-[9.5px] font-normal opacity-75">1/8th sub-underline</div>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSelectedChord(c => ({
                        ...c,
                        cutOff: c.cutOff === 'caret' ? 'none' : 'caret'
                      }))
                    }
                    className={`p-2 rounded-md border text-xs font-bold cursor-pointer text-left ${
                      selChord?.cutOff === 'caret'
                        ? 'bg-rose-950/70 border-rose-500 text-rose-300'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
                    }`}
                  >
                    <div>▲ Caret Choke</div>
                    <div className="text-[9.5px] font-normal opacity-75">Hard accented stop</div>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSelectedChord(c => ({
                        ...c,
                        cutOff: c.cutOff === 'dot' ? 'none' : 'dot'
                      }))
                    }
                    className={`p-2 rounded-md border text-xs font-bold cursor-pointer text-left ${
                      selChord?.cutOff === 'dot'
                        ? 'bg-rose-950/70 border-rose-500 text-rose-300'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
                    }`}
                  >
                    <div>• Staccato Dot</div>
                    <div className="text-[9.5px] font-normal opacity-75">Short staccato release</div>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSelectedChord(c => ({
                        ...c,
                        cutOff: c.cutOff === 'fermata' ? 'none' : 'fermata'
                      }))
                    }
                    className={`p-2 rounded-md border text-xs font-bold cursor-pointer text-left ${
                      selChord?.cutOff === 'fermata'
                        ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
                    }`}
                  >
                    <div>𝄐 Fermata Hold</div>
                    <div className="text-[9.5px] font-normal opacity-75">Hold on cue</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const dirs: ('none' | 'up' | 'down')[] = ['none', 'up', 'down'];
                      const nextD = dirs[(dirs.indexOf(selChord?.walkDir || 'none') + 1) % dirs.length];
                      onUpdateSelectedChord(c => ({ ...c, walkDir: nextD }));
                    }}
                    className={`p-2 rounded-md border text-xs font-bold cursor-pointer text-left ${
                      selChord?.walkDir && selChord.walkDir !== 'none'
                        ? 'bg-emerald-950/70 border-emerald-500 text-emerald-300'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
                    }`}
                  >
                    <div>
                      {selChord?.walkDir === 'up'
                        ? '↗︎ Walk-Up'
                        : selChord?.walkDir === 'down'
                        ? '↘︎ Walk-Down'
                        : '↗︎/↘︎ Bass Walk'}
                    </div>
                    <div className="text-[9.5px] font-normal opacity-75">Stepwise bass line</div>
                  </button>
                </div>
              </div>

              {/* Engraved Rhythmic Figure Stamps (Chord & Boxed Measure) */}
              <div className="lg:col-span-6 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase text-sky-400">
                    Engraved Rhythmic Figure Stamps (Key: R to Cycle on Chord)
                  </span>
                  <div className="flex items-center gap-2">
                    {selChord?.rhythmStampId && (
                      <button
                        type="button"
                        onClick={() => onUpdateSelectedChord(c => ({ ...c, rhythmStampId: undefined }))}
                        className="text-[10px] text-rose-400 hover:underline cursor-pointer"
                      >
                        Clear Chord Stamp
                      </button>
                    )}
                    {(selMeasure.rhythmFigureId || selMeasure.rhythmBelow) && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateSelectedMeasure(m => ({
                            ...m,
                            rhythmFigureId: undefined,
                            rhythmBelow: ''
                          }))
                        }
                        className="text-[10px] text-amber-400 hover:underline cursor-pointer"
                      >
                        Clear Bar Cue
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2 max-h-80 overflow-y-auto studio-scroll pr-1">
                  {RHYTHM_FIGURE_STAMPS.map(fig => {
                    const isChordStamped = selChord?.rhythmStampId === fig.id;
                    const isMeasureStamped = selMeasure.rhythmFigureId === fig.id;
                    return (
                      <div
                        key={fig.id}
                        className={`p-2 rounded-md border flex flex-col justify-between gap-1.5 transition-colors ${
                          isChordStamped || isMeasureStamped
                            ? 'bg-sky-950/60 border-sky-400 text-sky-200'
                            : 'bg-slate-900 border-slate-700 text-slate-300'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-1">
                          <span className="font-bold text-[10.5px] text-white leading-tight" title={fig.description}>
                            {fig.label}
                          </span>
                          <span className="text-[8.5px] text-slate-400 uppercase shrink-0">{fig.category}</span>
                        </div>

                        <div className="flex items-center justify-center py-1 rounded bg-slate-950/80 border border-slate-800 text-amber-300">
                          <EngravedRhythmSvg figureId={fig.id} width={84} height={26} />
                        </div>

                        <div className="grid grid-cols-2 gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateSelectedChord(c => ({
                                ...c,
                                rhythmStampId: c.rhythmStampId === fig.id ? undefined : fig.id
                              }))
                            }
                            className={`px-1.5 py-0.5 rounded font-bold text-[9.5px] cursor-pointer ${
                              isChordStamped
                                ? 'bg-amber-500 text-slate-950'
                                : 'bg-slate-800 hover:bg-slate-700 text-amber-300'
                            }`}
                            title={`Stamp ${fig.label} directly onto the selected chord`}
                          >
                            {isChordStamped ? '✓ On Chord' : 'Stamp Chord'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateSelectedMeasure(m => ({
                                ...m,
                                rhythmFigureId: m.rhythmFigureId === fig.id ? undefined : fig.id,
                                rhythmBelow: m.rhythmFigureId === fig.id ? '' : fig.glyphText,
                                boxed: true
                              }))
                            }
                            className={`px-1.5 py-0.5 rounded font-bold text-[9.5px] cursor-pointer ${
                              isMeasureStamped
                                ? 'bg-sky-500 text-slate-950'
                                : 'bg-slate-800 hover:bg-slate-700 text-sky-300'
                            }`}
                            title={`Stamp ${fig.label} as a boxed measure rhythm cue`}
                          >
                            {isMeasureStamped ? '✓ On Bar' : 'Stamp Bar'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <input
                  type="text"
                  value={selMeasure.rhythmBelow || ''}
                  onChange={e => onUpdateSelectedMeasure(m => ({ ...m, rhythmBelow: e.target.value }))}
                  placeholder="Custom text rhythm cue below measure (e.g. ♩. ♪ ♩ ♩)"
                  className="w-full p-1.5 rounded-md bg-slate-900 border border-slate-700 text-sky-300 text-xs"
                />
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: DYNAMICS, HAIRPIN WEDGES & TEMPO EXPRESSIONS */}
        {activeTab === 'dynamics' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Dynamic Markings (pp .. ff) */}
            <div className="lg:col-span-4 space-y-2">
              <span className="text-[11px] font-bold uppercase text-amber-400 block">
                Engraved Dynamic Markings (Italic Serif)
              </span>
              <div className="grid grid-cols-7 gap-1.5">
                {(['pp', 'p', 'mp', 'mf', 'f', 'ff'] as const).map(dyn => {
                  const isAct = selMeasure.dynamicMark === dyn;
                  return (
                    <button
                      key={dyn}
                      type="button"
                      onClick={() =>
                        onUpdateSelectedMeasure(m => ({
                          ...m,
                          dynamicMark: m.dynamicMark === dyn ? undefined : dyn
                        }))
                      }
                      className={`py-2 rounded-md font-serif italic font-black text-sm border cursor-pointer ${
                        isAct
                          ? 'bg-amber-500 text-slate-950 border-amber-300 shadow'
                          : 'bg-slate-900 text-slate-200 border-slate-700 hover:bg-slate-800'
                      }`}
                    >
                      {dyn}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => onUpdateSelectedMeasure(m => ({ ...m, dynamicMark: undefined }))}
                  className="py-2 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] text-slate-400 cursor-pointer"
                >
                  Clear
                </button>
              </div>
            </div>

            {/* Crescendo / Diminuendo Hairpins */}
            <div className="lg:col-span-4 space-y-2">
              <span className="text-[11px] font-bold uppercase text-sky-400 block">
                Volume Pedal / Dynamic Hairpin Wedges
              </span>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSelectedMeasure(m => ({
                      ...m,
                      hairpin: m.hairpin === 'cresc' ? 'none' : 'cresc'
                    }))
                  }
                  className={`p-2 rounded-md border font-bold text-xs cursor-pointer ${
                    selMeasure.hairpin === 'cresc'
                      ? 'bg-sky-600 text-white border-sky-300'
                      : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                  }`}
                >
                  <div>&lt; Crescendo</div>
                  <div className="text-[9.5px] font-normal opacity-80">Volume swell up</div>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onUpdateSelectedMeasure(m => ({
                      ...m,
                      hairpin: m.hairpin === 'dim' ? 'none' : 'dim'
                    }))
                  }
                  className={`p-2 rounded-md border font-bold text-xs cursor-pointer ${
                    selMeasure.hairpin === 'dim'
                      ? 'bg-sky-600 text-white border-sky-300'
                      : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                  }`}
                >
                  <div>&gt; Diminuendo</div>
                  <div className="text-[9.5px] font-normal opacity-80">Volume taper down</div>
                </button>

                <button
                  type="button"
                  onClick={() => onUpdateSelectedMeasure(m => ({ ...m, hairpin: 'none' }))}
                  className="p-2 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-400 text-xs font-bold cursor-pointer"
                >
                  No Hairpin
                </button>
              </div>
            </div>

            {/* Tempo & Expression Text + Rehearsal Box */}
            <div className="lg:col-span-4 space-y-2">
              <span className="text-[11px] font-bold uppercase text-emerald-400 block">
                Tempo / Expression Text &amp; Rehearsal Mark
              </span>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={selMeasure.tempoText || ''}
                  onChange={e =>
                    onUpdateSelectedMeasure(m => ({ ...m, tempoText: e.target.value || undefined }))
                  }
                  placeholder="Tempo/Expression (e.g. rit., a tempo, Swell)..."
                  className="flex-1 p-1.5 rounded-md bg-slate-900 border border-slate-700 text-emerald-300 text-xs"
                />
                <select
                  value={selMeasure.rehearsalMark || ''}
                  onChange={e =>
                    onUpdateSelectedMeasure(m => ({ ...m, rehearsalMark: e.target.value || undefined }))
                  }
                  className="p-1.5 rounded-md bg-slate-900 border border-slate-700 text-amber-300 font-bold text-xs"
                >
                  <option value="">No Box Mark</option>
                  <option value="[A]">[A] Rehearsal</option>
                  <option value="[B]">[B] Rehearsal</option>
                  <option value="[C]">[C] Rehearsal</option>
                  <option value="[SOLO]">[SOLO]</option>
                  <option value="[TAG]">[TAG]</option>
                </select>
              </div>
              <div className="flex flex-wrap gap-1">
                {['rit.', 'accel.', 'a tempo', 'Swell Vol.', 'Harmonics', 'Muted'].map(exp => (
                  <button
                    key={exp}
                    type="button"
                    onClick={() =>
                      onUpdateSelectedMeasure(m => ({
                        ...m,
                        tempoText: m.tempoText === exp ? undefined : exp
                      }))
                    }
                    className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] text-emerald-300 cursor-pointer"
                  >
                    {exp}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: BARLINES, VOLTAS & ROADMAPS */}
        {activeTab === 'barlines' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 space-y-2">
              <span className="text-[11px] font-bold uppercase text-amber-400 block">
                Measure Framing, Repeats &amp; Phrase Dots
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <label className="flex items-center gap-2 p-2 rounded-md bg-slate-900 border border-slate-700 cursor-pointer text-slate-200">
                  <input
                    type="checkbox"
                    checked={Boolean(selMeasure.boxed)}
                    onChange={e => onUpdateSelectedMeasure(m => ({ ...m, boxed: e.target.checked }))}
                  />
                  <span>[ Boxed Bar (B) ]</span>
                </label>

                <label className="flex items-center gap-2 p-2 rounded-md bg-slate-900 border border-slate-700 cursor-pointer text-slate-200">
                  <input
                    type="checkbox"
                    checked={Boolean(selMeasure.phraseDotBefore)}
                    onChange={e =>
                      onUpdateSelectedMeasure(m => ({ ...m, phraseDotBefore: e.target.checked }))
                    }
                  />
                  <span>• Phrase Dot</span>
                </label>

                <label className="flex items-center gap-2 p-2 rounded-md bg-slate-900 border border-slate-700 cursor-pointer text-slate-200">
                  <input
                    type="checkbox"
                    checked={Boolean(selMeasure.repeatPrevBar)}
                    onChange={e =>
                      onUpdateSelectedMeasure(m => ({ ...m, repeatPrevBar: e.target.checked }))
                    }
                  />
                  <span>% Repeat Bar</span>
                </label>

                <label className="flex items-center gap-2 p-2 rounded-md bg-slate-900 border border-slate-700 cursor-pointer text-slate-200">
                  <input
                    type="checkbox"
                    checked={Boolean(selMeasure.repeatStart)}
                    onChange={e =>
                      onUpdateSelectedMeasure(m => ({ ...m, repeatStart: e.target.checked }))
                    }
                  />
                  <span>||: Repeat Start</span>
                </label>

                <label className="flex items-center gap-2 p-2 rounded-md bg-slate-900 border border-slate-700 cursor-pointer text-slate-200">
                  <input
                    type="checkbox"
                    checked={Boolean(selMeasure.repeatEnd)}
                    onChange={e =>
                      onUpdateSelectedMeasure(m => ({ ...m, repeatEnd: e.target.checked }))
                    }
                  />
                  <span>:|| Repeat End</span>
                </label>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[11px] font-bold uppercase text-sky-400 block mb-1">
                  Engraved Right Barline
                </label>
                <select
                  value={selMeasure.barlineRight || 'normal'}
                  onChange={e =>
                    onUpdateSelectedMeasure(m => ({
                      ...m,
                      barlineRight: e.target.value as NnsMeasure['barlineRight']
                    }))
                  }
                  className="w-full p-2 rounded-md bg-slate-900 border border-slate-700 text-slate-200 text-xs"
                >
                  <option value="normal">Standard Single</option>
                  <option value="double">|| Double Barline</option>
                  <option value="final">|] Final Barline</option>
                  <option value="dashed">¦ Dashed Sub-Bar</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase text-amber-400 block mb-1">
                  Ending Volta &amp; Meter Change
                </label>
                <div className="space-y-1.5">
                  <select
                    value={selMeasure.endingNum || ''}
                    onChange={e =>
                      onUpdateSelectedMeasure(m => ({ ...m, endingNum: e.target.value || undefined }))
                    }
                    className="w-full p-1.5 rounded-md bg-slate-900 border border-slate-700 text-amber-300 text-xs"
                  >
                    <option value="">No Ending Bracket</option>
                    <option value="1.">1. First Ending</option>
                    <option value="2.">2. Second Ending</option>
                    <option value="3.">3. Third Ending</option>
                  </select>

                  <select
                    value={selMeasure.timeSigChange || ''}
                    onChange={e =>
                      onUpdateSelectedMeasure(m => ({
                        ...m,
                        timeSigChange: e.target.value || undefined
                      }))
                    }
                    className="w-full p-1.5 rounded-md bg-slate-900 border border-slate-700 text-sky-300 text-xs"
                  >
                    <option value="">Same Meter</option>
                    <option value="(2/4)">(2/4) Bar Change</option>
                    <option value="(3/4)">(3/4) Bar Change</option>
                    <option value="(4/4)">(4/4) Return</option>
                    <option value="(6/8)">(6/8) Bar Change</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase text-emerald-400 block mb-1">
                  Score Roadmap Marker
                </label>
                <select
                  value={selMeasure.roadmapMark || ''}
                  onChange={e =>
                    onUpdateSelectedMeasure(m => ({
                      ...m,
                      roadmapMark: e.target.value || undefined
                    }))
                  }
                  className="w-full p-2 rounded-md bg-slate-900 border border-slate-700 text-emerald-300 text-xs"
                >
                  <option value="">No Roadmap Mark</option>
                  <option value="𝄋 Segno">𝄋 Segno</option>
                  <option value="To Coda ⊕">To Coda ⊕</option>
                  <option value="D.S. al Coda">D.S. al Coda</option>
                  <option value="D.C. al Fine">D.C. al Fine</option>
                  <option value="⊕ Coda">⊕ Coda</option>
                  <option value="Fine">Fine</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: NOTATION-DRIVEN MELODY STAMPING (TREBLE/BASS/GRAND STAFF & RHYTHM), LYRICS & STEEL FRAME STAMPING */}
        {activeTab === 'melody_steel' && (
          <MelodyNotationStamperPanel
            keyRoot={keyRoot}
            selMeasure={selMeasure}
            selChord={selChord}
            onUpdateSelectedMeasure={onUpdateSelectedMeasure}
            onUpdateSelectedChord={onUpdateSelectedChord}
            onStampCurrentGripToMeasure={onStampCurrentGripToMeasure}
            onAutoSolveGripForMeasure={onAutoSolveGripForMeasure}
            onStampTabToMeasureFrame={onStampTabToMeasureFrame}
          />
        )}
      </div>
    </div>
  );
};

const MELODY_NOTATION_PRESETS = [
  { id: 'pent_walk', label: 'Pentatonic Walk-Up', value: '1:8 2:8 3:q 5:q 6:q' },
  { id: 'pedal_ab', label: 'Pedal A+B Intro Lick', value: '5↓:8 6↓:8 1:8 2:8 3:h' },
  { id: 'bakersfield', label: 'Bakersfield Turnaround', value: '1↑:q. 6:8 5:q 3:q' },
  { id: 'dom_climb', label: 'Chromatic Dominant Climb', value: '3:8 4:8 #4:8 5:8 1↑:h' },
  { id: 'gospel_walk', label: 'Gospel Walk-Down', value: '5:8 3:8 1:q 6↓:8 5↓:8 1:q' }
];

const MelodyNotationStamperPanel: React.FC<{
  keyRoot: string;
  selMeasure: NnsMeasure;
  selChord: NnsChordItem | null;
  onUpdateSelectedMeasure: (updater: (m: NnsMeasure) => NnsMeasure) => void;
  onUpdateSelectedChord: (updater: (ch: NnsChordItem) => NnsChordItem) => void;
  onStampCurrentGripToMeasure: () => void;
  onAutoSolveGripForMeasure: () => void;
  onStampTabToMeasureFrame: () => void;
}> = ({
  keyRoot,
  selMeasure,
  selChord,
  onUpdateSelectedMeasure,
  onUpdateSelectedChord,
  onStampCurrentGripToMeasure,
  onAutoSolveGripForMeasure,
  onStampTabToMeasureFrame
}) => {
  const [stampTarget, setStampTarget] = React.useState<'measure' | 'chord'>('measure');
  const [noteDur, setNoteDur] = React.useState<NoteDuration>('8');
  const [noteDotted, setNoteDotted] = React.useState<boolean>(false);

  const activeMelodyString =
    stampTarget === 'chord'
      ? selChord?.chordMelodyNumbers || ''
      : selMeasure.melodyNumbers || '';

  const activeClefMode =
    stampTarget === 'chord'
      ? selChord?.chordMelodyClef || 'treble'
      : selMeasure.melodyClef || 'treble';

  const setMelodyString = (nextVal: string) => {
    if (stampTarget === 'chord') {
      onUpdateSelectedChord(ch => ({
        ...ch,
        chordMelodyNumbers: nextVal,
        chordMelodyClef: ch.chordMelodyClef || 'treble'
      }));
    } else {
      onUpdateSelectedMeasure(m => ({
        ...m,
        melodyNumbers: nextVal,
        melodyClef: m.melodyClef || 'treble'
      }));
    }
  };

  const setClefMode = (nextClef: 'treble' | 'bass' | 'grand' | 'rhythm' | 'none') => {
    if (stampTarget === 'chord') {
      onUpdateSelectedChord(ch => ({ ...ch, chordMelodyClef: nextClef }));
    } else {
      onUpdateSelectedMeasure(m => ({ ...m, melodyClef: nextClef }));
    }
  };

  const handleAppendDegreeToken = (degTok: string) => {
    const durSuffix = `:${noteDur}${noteDotted ? '.' : ''}`;
    const formattedTok = `${degTok}${durSuffix}`;
    const nextStr = `${activeMelodyString ? `${activeMelodyString.trim()} ` : ''}${formattedTok}`;
    setMelodyString(nextStr);

    // Audition note pitch using the notation engraving core parser
    const parsed = parseMelodyNotationTokens(
      formattedTok,
      keyRoot,
      activeClefMode === 'bass' ? 'bass' : 'treble'
    );
    if (parsed.length > 0 && !parsed[0].isRest) {
      soundEngine.init();
      soundEngine.playNote(new Note(parsed[0].midi), 0.35);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className="lg:col-span-8 space-y-3">
        {/* Top Row: Target Selector (Measure Line vs Selected Chord) & Clef/Engraving Mode */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-bold uppercase text-amber-400">
              Notation-Driven Melody &amp; Staff Snippet Stamper
            </span>
            <div className="inline-flex rounded bg-slate-900 p-0.5 border border-slate-700 text-[10.5px]">
              <button
                type="button"
                onClick={() => setStampTarget('measure')}
                className={`px-2.5 py-0.5 rounded font-bold cursor-pointer ${
                  stampTarget === 'measure'
                    ? 'bg-sky-600 text-white shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Stamp on Measure Line
              </button>
              <button
                type="button"
                onClick={() => setStampTarget('chord')}
                className={`px-2.5 py-0.5 rounded font-bold cursor-pointer ${
                  stampTarget === 'chord'
                    ? 'bg-amber-500 text-slate-950 shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Stamp Inside Selected Chord ({selChord?.degree || '1'}{selChord?.quality || ''})
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <div className="inline-flex rounded bg-slate-900 p-0.5 border border-slate-700 text-[10px]">
              {([
                { id: 'treble', label: '𝄞 Treble Staff' },
                { id: 'bass', label: '𝄢 Bass Staff' },
                { id: 'grand', label: '𝄞+𝄢 Grand' },
                { id: 'rhythm', label: '♩ Rhythm + NNS' },
                { id: 'none', label: '123 Compact' }
              ] as const).map(cm => (
                <button
                  key={cm.id}
                  type="button"
                  onClick={() => setClefMode(cm.id)}
                  className={`px-2 py-0.5 rounded font-bold cursor-pointer ${
                    activeClefMode === cm.id
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {cm.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setMelodyString('')}
              className="px-2 py-0.5 rounded bg-rose-950/60 border border-rose-500/40 text-[10px] font-bold text-rose-300 hover:text-white cursor-pointer"
            >
              Clear {stampTarget === 'chord' ? 'Chord' : 'Line'} Melody
            </button>
          </div>
        </div>

        {/* Duration & Subdivision Selector + Scale-Degree Note Buttons */}
        <div className="p-2.5 rounded-lg bg-slate-900/70 border border-slate-800 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] font-bold uppercase text-sky-400">
                1. Select Rhythm Duration:
              </span>
              {([
                { id: 'w' as const, label: '1/1 Whole (:w)' },
                { id: 'h' as const, label: '1/2 Half (:h)' },
                { id: 'q' as const, label: '1/4 Qtr (:q)' },
                { id: '8' as const, label: '1/8 8th (:8)' },
                { id: '16' as const, label: '1/16 16th (:16)' }
              ]).map(d => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setNoteDur(d.id)}
                  className={`px-2 py-0.5 rounded border text-[10px] font-bold cursor-pointer ${
                    noteDur === d.id
                      ? 'bg-sky-600 border-sky-400 text-white'
                      : 'bg-slate-950 border-slate-700 text-slate-300 hover:text-white'
                  }`}
                >
                  {d.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setNoteDotted(v => !v)}
                className={`px-2 py-0.5 rounded border text-[10px] font-bold cursor-pointer ${
                  noteDotted
                    ? 'bg-amber-500 border-amber-300 text-slate-950'
                    : 'bg-slate-950 border-slate-700 text-slate-300'
                }`}
              >
                • Dotted (.)
              </button>
              <button
                type="button"
                onClick={() => handleAppendDegreeToken('R')}
                className="px-2 py-0.5 rounded border border-amber-500/40 bg-amber-950/30 text-[10px] font-bold text-amber-300 hover:bg-amber-900/50 cursor-pointer"
                title="Append an engraved Rest with the selected duration"
              >
                + Rest (R:{noteDur})
              </button>
            </div>
          </div>

          <div>
            <div className="text-[10px] font-bold uppercase text-amber-300 mb-1">
              2. Click Scale-Degree Pitch to Stamp with Rhythm (:{noteDur}{noteDotted ? '.' : ''}) in Key of {keyRoot}:
            </div>
            <div className="flex flex-wrap gap-1">
              {[
                '5↓',
                '6↓',
                'b7↓',
                '7↓',
                '1↓',
                '1',
                '2',
                'b3',
                '3',
                '4',
                '#4',
                '5',
                'b6',
                '6',
                'b7',
                '7',
                '1↑',
                '2↑',
                '3↑',
                '5↑'
              ].map(tok => {
                const cleanD = tok.replace(/[↓↑]/g, '');
                const meta = getChromaticDegreeMeta(cleanD, '');
                return (
                  <button
                    key={tok}
                    type="button"
                    onClick={() => handleAppendDegreeToken(tok)}
                    style={{ borderColor: meta.borderHex, backgroundColor: meta.bgSoftHex }}
                    className="px-2 py-1 rounded border text-[10.5px] font-bold text-white hover:scale-105 transition-transform cursor-pointer"
                    title={`Stamp scale-degree ${tok} (${noteDur}${noteDotted ? '.' : ''}) onto ${stampTarget === 'chord' ? 'selected chord' : 'measure line'}`}
                  >
                    +{tok}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 1-Click Melodic & Rhythmic Phrase Presets */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-800/80">
            <span className="text-[9.5px] font-bold uppercase text-emerald-400">
              1-Click Phrase Stamps:
            </span>
            {MELODY_NOTATION_PRESETS.map(p => (
              <button
                key={p.id}
                type="button"
                onClick={() => setMelodyString(p.value)}
                className="px-2 py-0.5 rounded bg-slate-950 hover:bg-slate-800 border border-slate-700 hover:border-emerald-400 text-[10px] font-bold text-emerald-300 cursor-pointer"
                title={`Stamp "${p.value}"`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Direct Text Input & Live Engraved Staff Preview */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
              {stampTarget === 'chord' ? 'Chord Melody Notation String' : 'Measure Melody Notation String'} (e.g. 3:8 5:8 6:q 1↑:h)
            </label>
            <input
              type="text"
              value={activeMelodyString}
              onChange={e => setMelodyString(e.target.value)}
              placeholder="e.g. 3:8 5:8 6:q 5:h or 3 1↓ 3 1 6↓ 5↓"
              className="w-full p-2 rounded-md bg-slate-900 border border-slate-700 text-amber-200 text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
              Lyric Cue Below Measure
            </label>
            <input
              type="text"
              value={selMeasure.lyricsBelow || ''}
              onChange={e =>
                onUpdateSelectedMeasure(m => ({ ...m, lyricsBelow: e.target.value }))
              }
              placeholder="Lyric cue below measure (e.g. Swing low, sweet cha-ri-ot)"
              className="w-full p-2 rounded-md bg-slate-900 border border-slate-700 text-slate-200 text-xs"
            />
          </div>
        </div>

        {/* Live Engraved Staff Snippet Preview */}
        {activeMelodyString.trim() && activeClefMode !== 'none' && (
          <div className="p-2 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between gap-3 overflow-x-auto">
            <span className="text-[10px] font-bold uppercase text-sky-400 shrink-0">
              Live Engraved Preview ({activeClefMode.toUpperCase()}):
            </span>
            <EngravedMelodyStaffSnippetSvg
              melodyString={activeMelodyString}
              keyRoot={keyRoot}
              clef={activeClefMode === 'rhythm' ? 'rhythm' : activeClefMode}
            />
          </div>
        )}
      </div>

      <div className="lg:col-span-4 space-y-2.5">
        <span className="text-[11px] font-bold uppercase text-emerald-400 block">
          Pedal Steel Frame Stamping (Vertical Grip Slice &amp; Tablature)
        </span>
        <div className="grid grid-cols-1 gap-2">
          <button
            type="button"
            onClick={onStampCurrentGripToMeasure}
            className="p-2.5 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-2 shadow cursor-pointer"
          >
            <Music className="w-4 h-4" />
            <span>Stamp Current Neck Grip to Measure</span>
          </button>

          <button
            type="button"
            onClick={onAutoSolveGripForMeasure}
            className="p-2.5 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>Auto-Solve Voice-Led Grip for Measure</span>
          </button>

          <button
            type="button"
            onClick={onStampTabToMeasureFrame}
            className="p-2.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Stamp Tab Writer Lick + Staff into Measure</span>
          </button>
        </div>
      </div>
    </div>
  );
};

