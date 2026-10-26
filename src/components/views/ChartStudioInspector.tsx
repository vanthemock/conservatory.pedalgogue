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
  NnsChordItem,
  NnsMelodyNoteEvent,
  NnsStampedNotationSnippet,
  NoteDuration,
  NotationStampLayerMode
} from '../../types/pedalSteel';
import { nnsChordItemToChordSlot } from '../../utils/musicTheory';
import {
  getChromaticDegreeMeta,
  getFunctionalChordSuggestions,
  formatConcertChordSlot,
  CADENCE_MACROS,
  RHYTHM_FIGURE_STAMPS,
  CadenceMacroPreset,
  FunctionalChordSuggestion,
  EngravedRhythmEvent
} from '../../utils/chartStudioEngine';
import {
  EngravedRhythmSvg,
  EngravedRhythmFigureSvg,
  EngravedMelodyStaffSnippetSvg,
  convertBuilderEventsToRhythmEvents,
  staffOffsetToKeyDegreeEvent
} from '../EngravedRhythmSvg';
import {
  getKeySignatureSpec,
  StaffAccidentalInputMode
} from '../../utils/notationEngravingEngine';
import { soundEngine } from '../../services/soundEngine';
import { NNS_QUALITIES } from './NnsChartWriterView';

export type StudioKeypadTab =
  | 'notes'
  | 'harmony'
  | 'articulations'
  | 'dynamics'
  | 'barlines'
  | 'melody_steel';

export type StudioDeckId = 'deck1_core' | 'deck2_engraver' | 'deck3_harmony';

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
  onStampTabToMeasureFrame: (layerMode?: NotationStampLayerMode) => void;
  isModal?: boolean;
  onToggleModal?: () => void;
}

const mapTabToDeck = (tab?: StudioKeypadTab): StudioDeckId => {
  if (tab === 'harmony') return 'deck3_harmony';
  if (tab === 'dynamics' || tab === 'melody_steel') return 'deck2_engraver';
  return 'deck1_core';
};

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
  const [activeDeck, setActiveDeck] = React.useState<StudioDeckId>(() =>
    mapTabToDeck(activeKeypadTab)
  );

  React.useEffect(() => {
    if (activeKeypadTab) {
      setActiveDeck(mapTabToDeck(activeKeypadTab));
    }
  }, [activeKeypadTab]);

  const handleSelectDeck = (deck: StudioDeckId) => {
    setActiveDeck(deck);
    if (deck === 'deck1_core') onSelectKeypadTab?.('notes');
    else if (deck === 'deck2_engraver') onSelectKeypadTab?.('melody_steel');
    else if (deck === 'deck3_harmony') onSelectKeypadTab?.('harmony');
  };

  // Free-Input Engraved Notation Builder State (Item #6.1)
  const [engraverMode, setEngraverMode] = React.useState<'slash' | 'pitched'>('pitched');
  const [engraverClef, setEngraverClef] = React.useState<'treble' | 'bass' | 'grand'>('treble');
  const [engraverDuration, setEngraverDuration] = React.useState<NoteDuration>('q');
  const [engraverDotted, setEngraverDotted] = React.useState<boolean>(false);
  const [engraverTriplet, setEngraverTriplet] = React.useState<boolean>(false);
  const [engraverTie, setEngraverTie] = React.useState<boolean>(false);
  const [engraverOctave, setEngraverOctave] = React.useState<-1 | 0 | 1>(0);
  const [engraverArticulation, setEngraverArticulation] = React.useState<
    'none' | 'slide' | 'bend' | 'vibrato' | 'staccato' | 'accent' | 'marcato' | 'fermata'
  >('none');
  const [engraverPedalLabel, setEngraverPedalLabel] = React.useState<string>('');
  const [accidentalInput, setAccidentalInput] = React.useState<StaffAccidentalInputMode>('key');
  const [selectedBeatIdx, setSelectedBeatIdx] = React.useState<number | null>(0);
  const [engraverEvents, setEngraverEvents] = React.useState<NnsMelodyNoteEvent[]>([
    { degree: '1', duration: 'q', octaveShift: 0 },
    { degree: '3', duration: '8', octaveShift: 0 },
    { degree: '5', duration: '8', octaveShift: 0 },
    { degree: '6', duration: 'q', octaveShift: 0, pedalLabel: 'A+B' }
  ]);
  const [stampLayerMode, setStampLayerMode] = React.useState<NotationStampLayerMode>('both');

  // Sync existing stamped notation into the Free-Input Notation Builder when a chord/measure with a stamp is selected
  React.useEffect(() => {
    const existing = selChord?.stampedNotation || selMeasure?.stampedNotation;
    if (existing && existing.events && existing.events.length > 0) {
      setEngraverEvents(existing.events);
      setEngraverMode(existing.mode === 'slash' || existing.mode === 'rhythm' ? 'slash' : 'pitched');
      if (existing.clef === 'bass' || existing.clef === 'grand' || existing.clef === 'treble') {
        setEngraverClef(existing.clef);
      }
      setSelectedBeatIdx(0);
    }
  }, [selChord?.id, selMeasure?.id]);

  if (!selMeasure) return null;

  const chordDegree = selChord?.degree || '1';
  const chordQuality = selChord?.quality || '';
  const degreeMeta = getChromaticDegreeMeta(chordDegree, chordQuality);
  const slot = selChord ? nnsChordItemToChordSlot(selChord, keyRoot) : null;
  const letterDisplay = slot ? formatConcertChordSlot(slot) : keyRoot;
  const keySigSpec = getKeySignatureSpec(keyRoot);

  // Extract base degree number (1..7) and accidental ('b' | '#' | '')
  const currentAccidental = chordDegree.startsWith('b')
    ? 'b'
    : chordDegree.startsWith('#')
    ? '#'
    : '';
  const currentBaseNum = chordDegree.replace(/^[b#]/, '') || '1';

  const handleSetBaseDegree = (numStr: string) => {
    onUpdateSelectedChord(c => ({
      ...c,
      degree: `${currentAccidental}${numStr}`
    }));
  };

  const handleToggleAccidental = (acc: 'b' | '#') => {
    onUpdateSelectedChord(c => {
      const base = (c.degree || '1').replace(/^[b#]/, '') || '1';
      const currAcc = c.degree.startsWith('b') ? 'b' : c.degree.startsWith('#') ? '#' : '';
      const nextAcc = currAcc === acc ? '' : acc;
      return {
        ...c,
        degree: `${nextAcc}${base}`
      };
    });
  };

  const suggestions = getFunctionalChordSuggestions(chordDegree, chordQuality);
  const primarySugs = suggestions.filter(s => s.category === 'primary');
  const secondarySugs = suggestions.filter(s => s.category === 'secondary');
  const borrowedSugs = suggestions.filter(s => s.category === 'borrowed');

  const updateSelectedBeatEvent = (updater: (ev: NnsMelodyNoteEvent) => NnsMelodyNoteEvent) => {
    if (selectedBeatIdx === null) return;
    setEngraverEvents(prev =>
      prev.map((ev, idx) => (idx === selectedBeatIdx ? updater(ev) : ev))
    );
  };

  // Append a note or rest to the Free-Input Notation Builder
  const handleAddEngraverEvent = (degOrRest: string) => {
    const isRest = degOrRest === 'R';
    const nextEv: NnsMelodyNoteEvent = {
      degree: isRest ? 'R' : degOrRest,
      isRest,
      octaveShift: isRest ? 0 : engraverOctave,
      duration: engraverDuration,
      dotted: engraverDotted,
      tuplet: engraverTriplet,
      tieNext: engraverTie,
      articulation: engraverArticulation,
      pedalLabel: !isRest && engraverPedalLabel ? engraverPedalLabel : undefined
    };
    setEngraverEvents(prev => {
      const next = [...prev, nextEv];
      setSelectedBeatIdx(next.length - 1);
      return next;
    });
  };

  // Interactive Click-on-Staff Note Entry (mirrors Tab Writer's StandardStaffEngraver)
  const handleStaffClickPosition = (beatIdx: number, staffLineOffset: number) => {
    const activeClef: 'treble' | 'bass' = engraverClef === 'bass' ? 'bass' : 'treble';
    const mapped = staffOffsetToKeyDegreeEvent(
      activeClef,
      staffLineOffset,
      accidentalInput,
      keyRoot
    );
    try {
      soundEngine.playNote(mapped.midi, 0.35);
    } catch {
      // Ignore audio errors in headless environments
    }

    setEngraverEvents(prev => {
      if (beatIdx >= 0 && beatIdx < prev.length) {
        const updated = [...prev];
        const existing = updated[beatIdx];
        updated[beatIdx] = {
          ...existing,
          degree: mapped.degree,
          isRest: false,
          octaveShift: mapped.octaveShift,
          midi: mapped.midi,
          staffLineOffset: mapped.staffLineOffset,
          duration: existing.duration || engraverDuration,
          pedalLabel: engraverPedalLabel || existing.pedalLabel
        };
        return updated;
      } else {
        const newEv: NnsMelodyNoteEvent = {
          degree: mapped.degree,
          isRest: false,
          octaveShift: mapped.octaveShift,
          midi: mapped.midi,
          staffLineOffset: mapped.staffLineOffset,
          duration: engraverDuration,
          dotted: engraverDotted,
          tuplet: engraverTriplet,
          tieNext: engraverTie,
          articulation: engraverArticulation,
          pedalLabel: engraverPedalLabel || undefined
        };
        return [...prev, newEv];
      }
    });
    setSelectedBeatIdx(beatIdx);
  };

  // Serialize engraver events to melodyString for EngravedMelodyStaffSnippetSvg
  const buildMelodyStringFromEvents = (evs: NnsMelodyNoteEvent[]) => {
    return evs
      .map(ev => {
        const isRest = ev.isRest || ev.degree === 'R';
        const octChar = !isRest && ev.octaveShift === -1 ? '↓' : !isRest && ev.octaveShift === 1 ? '↑' : '';
        const durSuffix = `${ev.duration}${ev.dotted ? '.' : ''}${ev.tuplet ? 't' : ''}`;
        const tieChar = ev.tieNext || ev.tied ? '~' : '';
        const pullTag = !isRest && ev.pedalLabel ? `[${ev.pedalLabel}]` : '';
        return `${ isRest ? 'R' : ev.degree || '1' }${octChar}${pullTag}:${durSuffix}${tieChar}`;
      })
      .join(' ');
  };

  const liveMelodyString = buildMelodyStringFromEvents(engraverEvents);
  const liveSlashEvents = convertBuilderEventsToRhythmEvents(engraverEvents);

  const handleStampNotationToSelectedChord = () => {
    if (engraverEvents.length === 0) return;
    const snippet: NnsStampedNotationSnippet = {
      id: `snip_ch_${Date.now()}`,
      label: engraverMode === 'slash' ? 'Rhythm Slash' : 'Staff Phrase',
      clef: engraverMode === 'slash' ? 'none' : engraverClef,
      mode: engraverMode,
      events: engraverEvents.map(ev => ({ ...ev })),
      rawSummary: liveMelodyString
    };
    onUpdateSelectedChord(c => ({
      ...c,
      stampedNotation: snippet,
      rhythmStampId: undefined,
      chordMelodyClef: engraverMode === 'slash' ? 'none' : engraverClef === 'bass' ? 'bass' : 'treble',
      chordMelodyNumbers: engraverMode === 'pitched' ? liveMelodyString : undefined
    }));
  };

  const handleStampNotationToSelectedMeasure = () => {
    if (engraverEvents.length === 0) return;
    const snippet: NnsStampedNotationSnippet = {
      id: `snip_bar_${Date.now()}`,
      label: engraverMode === 'slash' ? 'Bar Rhythm' : 'Bar Notation',
      clef: engraverMode === 'slash' ? 'none' : engraverClef,
      mode: engraverMode,
      events: engraverEvents.map(ev => ({ ...ev })),
      rawSummary: liveMelodyString
    };
    onUpdateSelectedMeasure(m => ({
      ...m,
      stampedNotation: snippet,
      rhythmFigureId: undefined,
      melodyClef: engraverMode === 'slash' ? 'none' : engraverClef === 'bass' ? 'bass' : 'treble',
      melodyNumbers: engraverMode === 'pitched' ? liveMelodyString : undefined
    }));
  };

  return (
    <div
      data-testid="chart-studio-3deck-console"
      className="nns-editor-palette no-print rounded-xl bg-slate-950 border border-slate-800 shadow-lg overflow-hidden text-xs font-mono"
    >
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

        {/* Right: Quick Measure & Compact ⌨ Key Entry Pill */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={onToggleRapidKeyMode}
            data-testid="chart-rapid-key-entry-btn"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-bold text-[11px] border transition-colors cursor-pointer ${
              rapidKeyMode
                ? 'bg-amber-500 text-slate-950 border-amber-300 shadow-xs'
                : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-700'
            }`}
            title="Rapid Score Keyboard Shortcuts (?): Press 1–7 to set degree, M for Minor, Q to cycle Quality, D for Diamond, P for Push, T for Tie, R for Rhythm Stamp, B for Boxed Bar, S to Split Bar, ←/→/↑/↓ to navigate"
          >
            <Keyboard className="w-3.5 h-3.5" />
            <span>⌨ Key Entry</span>
            <span
              className={`px-1 rounded text-[9.5px] font-black ${
                rapidKeyMode ? 'bg-slate-950/20 text-slate-950' : 'bg-slate-800 text-amber-300'
              }`}
            >
              ?
            </span>
          </button>

          <button
            type="button"
            onClick={onAddChordToMeasure}
            disabled={selMeasure.chords.length >= 4}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-sky-600 hover:bg-sky-500 text-white font-bold text-[11px] cursor-pointer disabled:opacity-40"
            title="Split this measure into multiple chords with a solid Nashville underline bar (Shortcut: S)"
          >
            <Plus className="w-3 h-3" />
            <span>+ Split Bar ({selMeasure.chords.length}/4)</span>
          </button>

          {selMeasure.chords.length > 1 && selChord && (
            <button
              type="button"
              onClick={() => onDeleteChordFromMeasure(selChord.id)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-rose-950 hover:bg-rose-900 border border-rose-700/60 text-rose-200 font-bold text-[11px] cursor-pointer"
              title="Remove selected chord from split measure (Shortcut: Delete / Backspace)"
            >
              <Trash2 className="w-3 h-3" />
              <span>Remove Split</span>
            </button>
          )}

          <button
            type="button"
            onClick={onCopyMeasure}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-[11px] cursor-pointer"
            title="Copy selected measure (Shortcut: C)"
          >
            <Copy className="w-3 h-3" />
            <span>Copy</span>
          </button>

          <button
            type="button"
            onClick={onPasteMeasure}
            disabled={!copiedMeasure}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-300 font-bold text-[11px] cursor-pointer disabled:opacity-35"
            title="Paste copied measure into currently selected bar (Shortcut: V)"
          >
            <ClipboardPaste className="w-3 h-3" />
            <span>Paste</span>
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
              title={
                isModal
                  ? 'Dock Studio Inspector back below the chart'
                  : 'Pop out Studio & Functional Harmony Inspector as a floating modal'
              }
            >
              <span>{isModal ? '↙ Dock' : '↗ Pop-Out'}</span>
            </button>
          )}
        </div>
      </div>

      {/* 3-Deck Studio Console Navigation Bar */}
      <div
        className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 p-2 bg-slate-950 border-b border-slate-800"
        role="tablist"
        aria-label="3-Deck Studio Console"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeDeck === 'deck1_core'}
          data-testid="studio-deck-tab-1"
          onClick={() => handleSelectDeck('deck1_core')}
          className={`min-h-[42px] px-3 py-2 rounded-lg font-bold text-xs flex items-center justify-between gap-2 transition-all border cursor-pointer ${
            activeDeck === 'deck1_core'
              ? 'bg-sky-600 text-white border-sky-400 shadow-sm'
              : 'bg-slate-900/90 text-slate-300 border-slate-800 hover:text-white hover:bg-slate-900'
          }`}
        >
          <span>Deck 1 · Chord, Rhythm &amp; Form</span>
          <span className="px-1.5 py-0.5 rounded bg-slate-950/60 text-[10px] text-amber-300">
            Core NNS Pad
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeDeck === 'deck2_engraver'}
          data-testid="studio-deck-tab-2"
          onClick={() => handleSelectDeck('deck2_engraver')}
          className={`min-h-[42px] px-3 py-2 rounded-lg font-bold text-xs flex items-center justify-between gap-2 transition-all border cursor-pointer ${
            activeDeck === 'deck2_engraver'
              ? 'bg-amber-500 text-slate-950 border-amber-300 shadow-sm'
              : 'bg-slate-900/90 text-slate-300 border-slate-800 hover:text-white hover:bg-slate-900'
          }`}
        >
          <span>Deck 2 · Notation, Tab &amp; Dynamics Engraver</span>
          <span
            className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold ${
              activeDeck === 'deck2_engraver'
                ? 'bg-slate-950 text-amber-300'
                : 'bg-amber-500/20 text-amber-300'
            }`}
          >
            𝄞 + ⌗
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeDeck === 'deck3_harmony'}
          data-testid="studio-deck-tab-3"
          onClick={() => handleSelectDeck('deck3_harmony')}
          className={`min-h-[42px] px-3 py-2 rounded-lg font-bold text-xs flex items-center justify-between gap-2 transition-all border cursor-pointer ${
            activeDeck === 'deck3_harmony'
              ? 'bg-purple-600 text-white border-purple-400 shadow-sm'
              : 'bg-slate-900/90 text-slate-300 border-slate-800 hover:text-white hover:bg-slate-900'
          }`}
        >
          <span>Deck 3 · Harmony &amp; Pivot Assistant</span>
          <span className="px-1.5 py-0.5 rounded bg-slate-950/60 text-[10px] text-emerald-300">
            Cadences
          </span>
        </button>
      </div>

      {/* DECK 1: CHORD, RHYTHM & FORM (Core NNS Pad — Zero Tab Switching) */}
      {activeDeck === 'deck1_core' && (
        <div className="p-3.5 space-y-3" data-testid="studio-deck-1-panel">
          {/* Row 1: Degrees (1–7) + Accidental Modifiers (b / #) + Split Chord Selector */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pb-2.5 border-b border-slate-800/80">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] font-bold uppercase text-amber-400 mr-1">
                Degree (1–7):
              </span>
              {['1', '2', '3', '4', '5', '6', '7'].map(d => {
                const fullDeg = `${currentAccidental}${d}`;
                const meta = getChromaticDegreeMeta(fullDeg, chordQuality);
                const isActive = currentBaseNum === d;
                return (
                  <button
                    key={d}
                    type="button"
                    data-testid={`nns-degree-btn-${d}`}
                    onClick={() => handleSetBaseDegree(d)}
                    style={{
                      backgroundColor: isActive ? meta.colorHex : meta.bgSoftHex,
                      borderColor: isActive ? '#ffffff' : meta.borderHex
                    }}
                    className={`min-h-[42px] min-w-[44px] px-3 py-1.5 rounded-lg font-console font-black text-sm text-white border transition-transform cursor-pointer ${
                      isActive ? 'scale-105 ring-2 ring-white shadow-md' : 'hover:scale-102'
                    }`}
                    title={`Scale Degree ${fullDeg} (${meta.romanLabel} — ${meta.functionalRole})`}
                  >
                    {isActive && currentAccidental ? `${currentAccidental}${d}` : d}
                  </button>
                );
              })}

              <div className="inline-flex items-center gap-1 ml-1 pl-2 border-l border-slate-800">
                <button
                  type="button"
                  data-testid="nns-accidental-flat-btn"
                  onClick={() => handleToggleAccidental('b')}
                  className={`min-h-[42px] px-3 py-1.5 rounded-lg font-bold text-sm border cursor-pointer ${
                    currentAccidental === 'b'
                      ? 'bg-indigo-600 text-white border-indigo-300 shadow'
                      : 'bg-slate-900 text-slate-300 border-slate-700 hover:text-white'
                  }`}
                  title="Toggle Flat (♭) accidental on active scale degree (e.g. b3, b6, b7)"
                >
                  ♭ Flat
                </button>
                <button
                  type="button"
                  data-testid="nns-accidental-sharp-btn"
                  onClick={() => handleToggleAccidental('#')}
                  className={`min-h-[42px] px-3 py-1.5 rounded-lg font-bold text-sm border cursor-pointer ${
                    currentAccidental === '#'
                      ? 'bg-sky-600 text-white border-sky-300 shadow'
                      : 'bg-slate-900 text-slate-300 border-slate-700 hover:text-white'
                  }`}
                  title="Toggle Sharp (♯) accidental on active scale degree (e.g. #4, #5)"
                >
                  ♯ Sharp
                </button>
              </div>
            </div>

            {/* Active Split Chord Slot Selector when measure has multiple chords */}
            {selMeasure.chords.length > 1 && (
              <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800">
                <span className="text-[10px] font-bold uppercase text-slate-400 px-1.5">
                  Split Slot:
                </span>
                {selMeasure.chords.map((ch, idx) => {
                  const isChSel = selChord?.id === ch.id;
                  return (
                    <span
                      key={ch.id}
                      className={`px-2 py-1 rounded text-xs font-extrabold ${
                        isChSel ? 'bg-amber-500 text-slate-950' : 'text-slate-400'
                      }`}
                    >
                      #{idx + 1}: {ch.degree}
                      {ch.quality}
                    </span>
                  );
                })}
              </div>
            )}
          </div>

          {/* Row 2: Clean Chord Qualities (Zero '(1)' Clutter) + Slash Bass Selector */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pb-2.5 border-b border-slate-800/80">
            <div className="flex items-center gap-1 flex-wrap flex-1">
              <span className="text-[10px] font-bold uppercase text-sky-400 mr-1">
                Quality:
              </span>
              {NNS_QUALITIES.map(q => {
                const isSelected = selChord?.quality === q.val;
                return (
                  <button
                    key={q.val || 'maj'}
                    type="button"
                    data-testid={`nns-quality-btn-${q.val || 'maj'}`}
                    onClick={() => onUpdateSelectedChord(c => ({ ...c, quality: q.val }))}
                    className={`min-h-[38px] px-2.5 py-1 rounded-md font-bold text-xs border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-amber-500 text-slate-950 border-amber-300 shadow-xs'
                        : 'bg-slate-900 hover:bg-slate-800 text-slate-200 border-slate-800'
                    }`}
                  >
                    {q.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <label className="text-[10px] font-bold uppercase text-slate-400">/ Bass:</label>
              <select
                value={selChord?.bassDegree || ''}
                onChange={e =>
                  onUpdateSelectedChord(c => ({
                    ...c,
                    bassDegree: e.target.value || undefined
                  }))
                }
                data-testid="nns-slash-bass-select"
                className="min-h-[38px] px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-sky-300 font-bold text-xs cursor-pointer"
              >
                <option value="">Root Bass</option>
                {['1', '2', 'b3', '3', '4', '5', '6', 'b7', '7'].map(d => (
                  <option key={d} value={d}>
                    /{d} Bass
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 3: Bar Splits, NNS Holds, Articulations & Barlines */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={onAddChordToMeasure}
                disabled={selMeasure.chords.length >= 4}
                className="min-h-[38px] px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white font-bold cursor-pointer"
              >
                + Split Bar
              </button>

              <button
                type="button"
                data-testid="nns-toggle-diamond-btn"
                onClick={() => onUpdateSelectedChord(c => ({ ...c, diamond: !c.diamond }))}
                className={`min-h-[38px] px-2.5 py-1 rounded-lg border font-bold cursor-pointer ${
                  selChord?.diamond
                    ? 'bg-amber-500 text-slate-950 border-amber-300'
                    : 'bg-slate-900 text-slate-200 border-slate-700 hover:text-white'
                }`}
              >
                ◇ Diamond
              </button>

              <button
                type="button"
                data-testid="nns-toggle-push-btn"
                onClick={() => onUpdateSelectedChord(c => ({ ...c, push: !c.push }))}
                className={`min-h-[38px] px-2.5 py-1 rounded-lg border font-bold cursor-pointer ${
                  selChord?.push
                    ? 'bg-amber-500 text-slate-950 border-amber-300'
                    : 'bg-slate-900 text-slate-200 border-slate-700 hover:text-white'
                }`}
              >
                ^ Push
              </button>

              <button
                type="button"
                data-testid="nns-toggle-tie-btn"
                onClick={() => onUpdateSelectedChord(c => ({ ...c, tieNext: !c.tieNext }))}
                className={`min-h-[38px] px-2.5 py-1 rounded-lg border font-bold cursor-pointer ${
                  selChord?.tieNext
                    ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                    : 'bg-slate-900 text-slate-200 border-slate-700 hover:text-white'
                }`}
              >
                ⌢ Tie
              </button>

              <button
                type="button"
                onClick={() =>
                  onUpdateSelectedChord(c => ({
                    ...c,
                    cutOff: c.cutOff === 'dot' ? 'none' : 'dot'
                  }))
                }
                className={`min-h-[38px] px-2.5 py-1 rounded-lg border font-bold cursor-pointer ${
                  selChord?.cutOff === 'dot'
                    ? 'bg-rose-600 text-white border-rose-400'
                    : 'bg-slate-900 text-slate-200 border-slate-700 hover:text-white'
                }`}
              >
                • Staccato
              </button>

              <button
                type="button"
                onClick={() =>
                  onUpdateSelectedChord(c => ({
                    ...c,
                    cutOff: c.cutOff === 'fermata' ? 'none' : 'fermata'
                  }))
                }
                className={`min-h-[38px] px-2.5 py-1 rounded-lg border font-bold cursor-pointer ${
                  selChord?.cutOff === 'fermata'
                    ? 'bg-purple-600 text-white border-purple-400'
                    : 'bg-slate-900 text-slate-200 border-slate-700 hover:text-white'
                }`}
              >
                𝄐 Fermata
              </button>

              <button
                type="button"
                onClick={() => onUpdateSelectedMeasure(m => ({ ...m, boxed: !m.boxed }))}
                className={`min-h-[38px] px-2.5 py-1 rounded-lg border font-bold cursor-pointer ${
                  selMeasure.boxed
                    ? 'bg-amber-500 text-slate-950 border-amber-300'
                    : 'bg-slate-900 text-slate-200 border-slate-700 hover:text-white'
                }`}
              >
                [ Box ]
              </button>

              <button
                type="button"
                onClick={() =>
                  onUpdateSelectedMeasure(m => ({ ...m, repeatPrevBar: !m.repeatPrevBar }))
                }
                className={`min-h-[38px] px-2.5 py-1 rounded-lg border font-bold cursor-pointer ${
                  selMeasure.repeatPrevBar
                    ? 'bg-amber-500 text-slate-950 border-amber-300'
                    : 'bg-slate-900 text-slate-200 border-slate-700 hover:text-white'
                }`}
              >
                % Repeat
              </button>
            </div>

            {/* Barlines & Endings */}
            <div className="flex items-center gap-1 flex-wrap">
              <button
                type="button"
                onClick={() =>
                  onUpdateSelectedMeasure(m => ({ ...m, repeatStart: !m.repeatStart }))
                }
                className={`min-h-[38px] px-2.5 py-1 rounded-lg border font-bold cursor-pointer ${
                  selMeasure.repeatStart
                    ? 'bg-amber-500 text-slate-950 border-amber-300'
                    : 'bg-slate-900 text-slate-300 border-slate-700'
                }`}
              >
                ||:
              </button>
              <button
                type="button"
                onClick={() => onUpdateSelectedMeasure(m => ({ ...m, repeatEnd: !m.repeatEnd }))}
                className={`min-h-[38px] px-2.5 py-1 rounded-lg border font-bold cursor-pointer ${
                  selMeasure.repeatEnd
                    ? 'bg-amber-500 text-slate-950 border-amber-300'
                    : 'bg-slate-900 text-slate-300 border-slate-700'
                }`}
              >
                :||
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateSelectedMeasure(m => ({
                    ...m,
                    endingVolta: m.endingVolta === '1' ? undefined : '1'
                  }))
                }
                className={`min-h-[38px] px-2.5 py-1 rounded-lg border font-bold cursor-pointer ${
                  selMeasure.endingVolta === '1'
                    ? 'bg-sky-600 text-white border-sky-300'
                    : 'bg-slate-900 text-slate-300 border-slate-700'
                }`}
              >
                1.
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateSelectedMeasure(m => ({
                    ...m,
                    endingVolta: m.endingVolta === '2' ? undefined : '2'
                  }))
                }
                className={`min-h-[38px] px-2.5 py-1 rounded-lg border font-bold cursor-pointer ${
                  selMeasure.endingVolta === '2'
                    ? 'bg-sky-600 text-white border-sky-300'
                    : 'bg-slate-900 text-slate-300 border-slate-700'
                }`}
              >
                2.
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DECK 2: NOTATION, TAB & DYNAMICS ENGRAVER (Free-Input Notation Builder + Layer Stamping) */}
      {activeDeck === 'deck2_engraver' && (
        <div className="p-3.5 space-y-3.5" data-testid="studio-deck-2-panel">
          {/* Live Custom Notation & Rhythm Engraver Strip (Item #6.1) */}
          <div
            data-testid="free-input-notation-engraver"
            className="p-3 rounded-xl bg-slate-900/90 border border-amber-500/40 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-console font-extrabold text-amber-300 text-xs uppercase tracking-wider">
                  𝄞 Live Custom Notation &amp; Rhythm Engraver
                </span>
                <div className="inline-flex rounded-lg bg-slate-950 p-0.5 border border-slate-700">
                  <button
                    type="button"
                    data-testid="engraver-mode-pitched-btn"
                    onClick={() => setEngraverMode('pitched')}
                    className={`px-2.5 py-1 rounded-md font-bold text-[11px] cursor-pointer ${
                      engraverMode === 'pitched'
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Pitched Staff (1–7)
                  </button>
                  <button
                    type="button"
                    data-testid="engraver-mode-slash-btn"
                    onClick={() => setEngraverMode('slash')}
                    className={`px-2.5 py-1 rounded-md font-bold text-[11px] cursor-pointer ${
                      engraverMode === 'slash'
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Rhythmic Slash / Stem
                  </button>
                </div>

                {engraverMode === 'pitched' && (
                  <div className="inline-flex rounded-lg bg-slate-950 p-0.5 border border-slate-700">
                    {(['treble', 'bass', 'grand'] as const).map(cl => (
                      <button
                        key={cl}
                        type="button"
                        onClick={() => setEngraverClef(cl)}
                        className={`px-2 py-1 rounded-md font-bold text-[10.5px] uppercase cursor-pointer ${
                          engraverClef === cl
                            ? 'bg-indigo-600 text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {cl}
                      </button>
                    ))}
                  </div>
                )}

                <span
                  data-testid="engraver-active-key-badge"
                  className="px-2 py-0.5 rounded bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 font-bold text-[10.5px]"
                  title="Staff key signature, note placement, and contextual accidentals automatically reflect the chart's selected key"
                >
                  Key: {keyRoot} ({keySigSpec.count === 0 ? '♮' : `${keySigSpec.count}${keySigSpec.type === '#' ? '♯' : '♭'}`})
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {selectedBeatIdx !== null && engraverEvents[selectedBeatIdx] && (
                  <button
                    type="button"
                    data-testid="engraver-delete-selected-beat-btn"
                    onClick={() => {
                      setEngraverEvents(prev => {
                        const next = prev.filter((_, i) => i !== selectedBeatIdx);
                        setSelectedBeatIdx(next.length > 0 ? Math.min(selectedBeatIdx, next.length - 1) : null);
                        return next;
                      });
                    }}
                    className="px-2 py-1 rounded bg-slate-800 hover:bg-rose-900/70 border border-slate-700 text-rose-300 font-bold text-[11px] cursor-pointer"
                    title="Delete selected beat"
                  >
                    ✕ Beat #{selectedBeatIdx + 1}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    setEngraverEvents(prev => {
                      const next = prev.slice(0, -1);
                      setSelectedBeatIdx(next.length > 0 ? next.length - 1 : null);
                      return next;
                    })
                  }
                  disabled={engraverEvents.length === 0}
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 font-bold text-[11px] cursor-pointer disabled:opacity-40"
                >
                  ⌫ Undo Note
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEngraverEvents([]);
                    setSelectedBeatIdx(null);
                  }}
                  disabled={engraverEvents.length === 0}
                  className="px-2 py-1 rounded bg-rose-950/80 hover:bg-rose-900 border border-rose-700/50 text-rose-200 font-bold text-[11px] cursor-pointer disabled:opacity-40"
                >
                  ✕ Clear Strip
                </button>
              </div>
            </div>

            {/* Duration, Modifiers, Accidental Input Mode, Octave, Articulation & Pedal Pull Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 flex-wrap">
                <span className="text-[10px] font-bold uppercase text-slate-400 mr-1">
                  Duration:
                </span>
                {(
                  [
                    { id: 'w', label: '1/1' },
                    { id: 'h', label: '1/2' },
                    { id: 'q', label: '1/4' },
                    { id: '8', label: '1/8' },
                    { id: '16', label: '1/16' }
                  ] as const
                ).map(d => (
                  <button
                    key={d.id}
                    type="button"
                    data-testid={`engraver-dur-${d.id}`}
                    onClick={() => {
                      setEngraverDuration(d.id);
                      updateSelectedBeatEvent(ev => ({ ...ev, duration: d.id }));
                    }}
                    className={`min-h-[36px] px-2.5 py-1 rounded-md font-extrabold text-xs border cursor-pointer ${
                      engraverDuration === d.id
                        ? 'bg-amber-500 text-slate-950 border-amber-300'
                        : 'bg-slate-950 text-slate-300 border-slate-800 hover:text-white'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}

                <button
                  type="button"
                  data-testid="engraver-dotted-btn"
                  onClick={() => {
                    const next = !engraverDotted;
                    setEngraverDotted(next);
                    updateSelectedBeatEvent(ev => ({ ...ev, dotted: next }));
                  }}
                  className={`min-h-[36px] px-2.5 py-1 rounded-md font-bold text-xs border cursor-pointer ${
                    engraverDotted
                      ? 'bg-sky-600 text-white border-sky-300'
                      : 'bg-slate-950 text-slate-300 border-slate-800'
                  }`}
                >
                  • Dotted
                </button>
                <button
                  type="button"
                  data-testid="engraver-triplet-btn"
                  onClick={() => {
                    const next = !engraverTriplet;
                    setEngraverTriplet(next);
                    updateSelectedBeatEvent(ev => ({ ...ev, tuplet: next }));
                  }}
                  className={`min-h-[36px] px-2.5 py-1 rounded-md font-bold text-xs border cursor-pointer ${
                    engraverTriplet
                      ? 'bg-purple-600 text-white border-purple-300'
                      : 'bg-slate-950 text-slate-300 border-slate-800'
                  }`}
                >
                  3 Triplet
                </button>
                <button
                  type="button"
                  data-testid="engraver-tie-btn"
                  onClick={() => {
                    const next = !engraverTie;
                    setEngraverTie(next);
                    updateSelectedBeatEvent(ev => ({ ...ev, tieNext: next }));
                  }}
                  className={`min-h-[36px] px-2.5 py-1 rounded-md font-bold text-xs border cursor-pointer ${
                    engraverTie
                      ? 'bg-emerald-600 text-white border-emerald-300'
                      : 'bg-slate-950 text-slate-300 border-slate-800'
                  }`}
                >
                  ⌢ Tie
                </button>
                <button
                  type="button"
                  data-testid="engraver-add-rest-btn"
                  onClick={() => handleAddEngraverEvent('R')}
                  className="min-h-[36px] px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-600 text-amber-300 font-extrabold text-xs cursor-pointer"
                >
                  + Rest (𝄽)
                </button>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {engraverMode === 'pitched' && (
                  <>
                    {/* Accidental Input Mode Selector (for Click-on-Staff entry, matching Tab Writer) */}
                    <div
                      className="inline-flex rounded-md bg-slate-950 p-0.5 border border-slate-800"
                      role="group"
                      aria-label="Staff Click Accidental Mode"
                    >
                      {(
                        [
                          { id: 'key', label: 'Key Sig' },
                          { id: 'flat', label: '♭ Flat' },
                          { id: 'natural', label: '♮ Nat' },
                          { id: 'sharp', label: '♯ Sharp' }
                        ] as const
                      ).map(acc => (
                        <button
                          key={acc.id}
                          type="button"
                          data-testid={`engraver-acc-${acc.id}`}
                          onClick={() => setAccidentalInput(acc.id)}
                          className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer ${
                            accidentalInput === acc.id
                              ? 'bg-amber-500 text-slate-950'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {acc.label}
                        </button>
                      ))}
                    </div>

                    <div className="inline-flex rounded-md bg-slate-950 p-0.5 border border-slate-800">
                      {(
                        [
                          { oct: -1, label: '↓ Low' },
                          { oct: 0, label: 'Mid' },
                          { oct: 1, label: '↑ High' }
                        ] as const
                      ).map(o => (
                        <button
                          key={o.oct}
                          type="button"
                          onClick={() => {
                            setEngraverOctave(o.oct);
                            updateSelectedBeatEvent(ev => ({ ...ev, octaveShift: o.oct }));
                          }}
                          className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer ${
                            engraverOctave === o.oct
                              ? 'bg-sky-600 text-white'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {o.label}
                        </button>
                      ))}
                    </div>
                  </>
                )}

                <select
                  data-testid="engraver-articulation-select"
                  value={engraverArticulation}
                  onChange={e => {
                    const val = e.target.value as typeof engraverArticulation;
                    setEngraverArticulation(val);
                    updateSelectedBeatEvent(ev => ({ ...ev, articulation: val }));
                  }}
                  aria-label="Note or Slash Articulation"
                  className="px-2 py-1 rounded bg-slate-950 border border-slate-700 text-sky-300 font-bold text-[11px]"
                >
                  <option value="none">Artic: None</option>
                  <option value="staccato">• Staccato</option>
                  <option value="accent">&gt; Accent</option>
                  <option value="marcato">^ Marcato</option>
                  <option value="fermata">𝄐 Fermata</option>
                  <option value="slide">/ Slide</option>
                </select>

                {engraverMode === 'pitched' && (
                  <select
                    value={engraverPedalLabel}
                    onChange={e => {
                      const val = e.target.value;
                      setEngraverPedalLabel(val);
                      updateSelectedBeatEvent(ev => ({
                        ...ev,
                        pedalLabel: val || undefined
                      }));
                    }}
                    aria-label="Pedal Pull Annotation"
                    className="px-2 py-1 rounded bg-slate-950 border border-slate-700 text-amber-300 font-bold text-[11px]"
                  >
                    <option value="">Pull: None</option>
                    <option value="A">Pull: A</option>
                    <option value="B">Pull: B</option>
                    <option value="A+B">Pull: A+B</option>
                    <option value="B+C">Pull: B+C</option>
                    <option value="LKL">Pull: LKL (F)</option>
                    <option value="LKR">Pull: LKR (E↓)</option>
                    <option value="P5">Pull: P5</option>
                    <option value="P6">Pull: P6</option>
                    <option value="P7">Pull: P7</option>
                  </select>
                )}
              </div>
            </div>

            {/* Pitch / Slash Entry Buttons */}
            <div className="flex flex-wrap items-center gap-1.5">
              {engraverMode === 'pitched' ? (
                <>
                  <span className="text-[10px] font-bold uppercase text-emerald-400 mr-1">
                    Add Note (1–7 or Click Staff Below):
                  </span>
                  {['1', 'b2', '2', 'b3', '3', '4', '#4', '5', 'b6', '6', 'b7', '7'].map(deg => (
                    <button
                      key={deg}
                      type="button"
                      data-testid={`engraver-pitch-btn-${deg}`}
                      onClick={() => handleAddEngraverEvent(deg)}
                      className="min-h-[38px] px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-sky-900/60 border border-slate-700 hover:border-sky-400 text-white font-extrabold text-xs cursor-pointer"
                    >
                      +{deg}
                      {engraverOctave === -1 ? '↓' : engraverOctave === 1 ? '↑' : ''}
                    </button>
                  ))}
                </>
              ) : (
                <>
                  <span className="text-[10px] font-bold uppercase text-amber-400 mr-1">
                    Add Slash / Stem Kick:
                  </span>
                  <button
                    type="button"
                    data-testid="engraver-add-slash-hit-btn"
                    onClick={() => handleAddEngraverEvent('1')}
                    className="min-h-[38px] px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs cursor-pointer"
                  >
                    + Add Slash Hit ({engraverDuration.toUpperCase()}
                    {engraverDotted ? '•' : ''}
                    {engraverTriplet ? '³' : ''})
                  </button>
                  {RHYTHM_FIGURE_STAMPS.slice(0, 6).map(fig => (
                    <button
                      key={fig.id}
                      type="button"
                      data-testid={`engraver-load-preset-${fig.id}`}
                      onClick={() => {
                        const mapped: NnsMelodyNoteEvent[] = fig.events.map(ev => ({
                          degree: ev.kind === 'rest' ? 'R' : '1',
                          isRest: ev.kind === 'rest',
                          duration: ev.duration,
                          dotted: ev.dotted,
                          tuplet: ev.triplet,
                          tieNext: ev.tieNext
                        }));
                        setEngraverEvents(mapped);
                        setSelectedBeatIdx(0);
                      }}
                      className="min-h-[38px] px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-sky-300 font-bold text-[11px] cursor-pointer"
                    >
                      Load {fig.label}
                    </button>
                  ))}
                </>
              )}
            </div>

            {/* Live Interactive Engraved SVG Preview + Stamp to Selected Chord / Bar(s) */}
            <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 overflow-x-auto py-1">
                {engraverMode === 'pitched' ? (
                  <EngravedMelodyStaffSnippetSvg
                    melodyString={liveMelodyString}
                    events={engraverEvents}
                    keyRoot={keyRoot}
                    clef={engraverClef === 'bass' ? 'bass' : 'treble'}
                    compact={false}
                    interactive={true}
                    selectedBeatIdx={selectedBeatIdx}
                    accidentalInput={accidentalInput}
                    onSelectBeat={idx => {
                      setSelectedBeatIdx(idx);
                      const ev = engraverEvents[idx];
                      if (ev) {
                        setEngraverDuration(ev.duration);
                        setEngraverDotted(Boolean(ev.dotted));
                        setEngraverTriplet(Boolean(ev.tuplet));
                        setEngraverTie(Boolean(ev.tieNext));
                        if (ev.octaveShift !== undefined) setEngraverOctave(ev.octaveShift);
                        if (ev.articulation) setEngraverArticulation(ev.articulation);
                        setEngraverPedalLabel(ev.pedalLabel || '');
                      }
                    }}
                    onClickStaffPosition={handleStaffClickPosition}
                  />
                ) : engraverEvents.length === 0 ? (
                  <span className="text-slate-500 text-xs">
                    Click &ldquo;+ Add Slash Hit&rdquo; or load a preset above to build a rhythmic slash figure...
                  </span>
                ) : (
                  <EngravedRhythmFigureSvg
                    events={liveSlashEvents}
                    compact={false}
                    interactive={true}
                    selectedIdx={selectedBeatIdx}
                    onSelectEvent={idx => {
                      setSelectedBeatIdx(idx);
                      const ev = engraverEvents[idx];
                      if (ev) {
                        setEngraverDuration(ev.duration);
                        setEngraverDotted(Boolean(ev.dotted));
                        setEngraverTriplet(Boolean(ev.tuplet));
                        setEngraverTie(Boolean(ev.tieNext));
                        if (ev.articulation) setEngraverArticulation(ev.articulation);
                      }
                    }}
                    onAddBeatClick={() => handleAddEngraverEvent('1')}
                  />
                )}

                {engraverEvents.some(e => e.pedalLabel) && (
                  <div className="flex items-center gap-1 flex-wrap">
                    {engraverEvents.map((e, idx) =>
                      e.pedalLabel ? (
                        <span
                          key={idx}
                          className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 text-[10px] font-bold text-amber-300"
                        >
                          Note #{idx + 1}: {e.pedalLabel}
                        </span>
                      ) : null
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  data-testid="engraver-stamp-chord-btn"
                  onClick={handleStampNotationToSelectedChord}
                  disabled={engraverEvents.length === 0}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white font-extrabold text-xs cursor-pointer shadow"
                >
                  Stamp to Selected Chord
                </button>
                <button
                  type="button"
                  data-testid="engraver-stamp-bar-btn"
                  onClick={handleStampNotationToSelectedMeasure}
                  disabled={engraverEvents.length === 0}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-extrabold text-xs cursor-pointer shadow"
                >
                  Stamp to Selected Bar(s)
                </button>
              </div>
            </div>
          </div>

          {/* Row 2: Tab & Grip Stamp Manager (With Notation Only | Tab Only | Both Layer Selector) + Dynamics + Section Markers */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
            {/* Column A: Tab & Fretboard Grip Stampers */}
            <div className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase text-amber-300">
                  Tab &amp; Grip Stamp Layer
                </span>
                <div
                  className="inline-flex rounded bg-slate-950 p-0.5 border border-slate-700 text-[10px]"
                  role="group"
                  aria-label="Stamp Layer Selector"
                >
                  {(
                    [
                      { id: 'notation', label: '𝄞 Notation' },
                      { id: 'tab', label: '⌗ Tab' },
                      { id: 'both', label: '𝄞+⌗ Both' }
                    ] as const
                  ).map(m => (
                    <button
                      key={m.id}
                      type="button"
                      data-testid={`inspector-stamp-layer-${m.id}`}
                      onClick={() => {
                        setStampLayerMode(m.id);
                        onUpdateSelectedMeasure(meas => ({ ...meas, stampedLayerMode: m.id }));
                      }}
                      className={`px-1.5 py-0.5 rounded font-bold cursor-pointer ${
                        (selMeasure.stampedLayerMode || stampLayerMode) === m.id
                          ? 'bg-amber-500 text-slate-950'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={onStampCurrentGripToMeasure}
                  className="flex-1 min-h-[36px] px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] cursor-pointer"
                >
                  + Stamp Neck Grip
                </button>
                <button
                  type="button"
                  onClick={onAutoSolveGripForMeasure}
                  className="min-h-[36px] px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[11px] cursor-pointer"
                >
                  Auto-Grip
                </button>
                <button
                  type="button"
                  onClick={() => onStampTabToMeasureFrame(stampLayerMode)}
                  className="w-full min-h-[36px] px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 border border-amber-500/40 text-amber-300 font-bold text-[11px] cursor-pointer"
                >
                  + Stamp Active Tab Score ({stampLayerMode.toUpperCase()})
                </button>
              </div>
            </div>

            {/* Column B: Dynamics (pp..ff) & Volume Pedal Hairpins (< / >) */}
            <div className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
              <span className="text-[10px] font-bold uppercase text-sky-300 block">
                Dynamics &amp; Volume Pedal Swells
              </span>
              <div className="flex items-center gap-1 flex-wrap">
                {(['pp', 'p', 'mp', 'mf', 'f', 'ff'] as const).map(dyn => (
                  <button
                    key={dyn}
                    type="button"
                    onClick={() =>
                      onUpdateSelectedMeasure(m => ({
                        ...m,
                        dynamicMark: m.dynamicMark === dyn ? undefined : dyn
                      }))
                    }
                    className={`min-h-[34px] px-2 py-1 rounded font-serif italic font-black text-xs border cursor-pointer ${
                      selMeasure.dynamicMark === dyn
                        ? 'bg-amber-500 text-slate-950 border-amber-300'
                        : 'bg-slate-950 text-slate-300 border-slate-800'
                    }`}
                  >
                    {dyn}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSelectedMeasure(m => ({
                      ...m,
                      hairpin: m.hairpin === 'cresc' ? 'none' : 'cresc'
                    }))
                  }
                  className={`min-h-[34px] px-2 py-1 rounded font-bold text-[11px] border cursor-pointer ${
                    selMeasure.hairpin === 'cresc'
                      ? 'bg-sky-600 text-white border-sky-300'
                      : 'bg-slate-950 text-sky-300 border-slate-800'
                  }`}
                >
                  &lt; Swell
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSelectedMeasure(m => ({
                      ...m,
                      hairpin: m.hairpin === 'dim' ? 'none' : 'dim'
                    }))
                  }
                  className={`min-h-[34px] px-2 py-1 rounded font-bold text-[11px] border cursor-pointer ${
                    selMeasure.hairpin === 'dim'
                      ? 'bg-rose-600 text-white border-rose-300'
                      : 'bg-slate-950 text-rose-300 border-slate-800'
                  }`}
                >
                  &gt; Fade
                </button>
              </div>
            </div>

            {/* Column C: Section / Road-Map Markers (D.S., Coda, Segno, Rehearsal Marks) */}
            <div className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
              <span className="text-[10px] font-bold uppercase text-purple-300 block">
                Road-Map &amp; Section Markers
              </span>
              <div className="flex items-center gap-1 flex-wrap">
                {(['A', 'B', 'C', 'Intro', 'Verse', 'Chorus', 'Solo'] as const).map(rm => (
                  <button
                    key={rm}
                    type="button"
                    onClick={() =>
                      onUpdateSelectedMeasure(m => ({
                        ...m,
                        rehearsalMark: m.rehearsalMark === rm ? undefined : rm
                      }))
                    }
                    className={`min-h-[34px] px-2 py-1 rounded font-bold text-[11px] border cursor-pointer ${
                      selMeasure.rehearsalMark === rm
                        ? 'bg-purple-600 text-white border-purple-300'
                        : 'bg-slate-950 text-slate-300 border-slate-800'
                    }`}
                  >
                    [{rm}]
                  </button>
                ))}
                {(['𝄋 Segno', '⊕ Coda', 'D.S. al Coda', 'Fine'] as const).map(nav => (
                  <button
                    key={nav}
                    type="button"
                    onClick={() =>
                      onUpdateSelectedMeasure(m => ({
                        ...m,
                        navigationMarker: m.navigationMarker === nav ? undefined : nav
                      }))
                    }
                    className={`min-h-[34px] px-2 py-1 rounded font-bold text-[10.5px] border cursor-pointer ${
                      selMeasure.navigationMarker === nav
                        ? 'bg-amber-500 text-slate-950 border-amber-300'
                        : 'bg-slate-950 text-amber-300 border-slate-800'
                    }`}
                  >
                    {nav}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DECK 3: HARMONY & PIVOT ASSISTANT (Cadence Suggestions + 4-Bar Macros) */}
      {activeDeck === 'deck3_harmony' && (
        <div className="p-3.5 space-y-3" data-testid="studio-deck-3-panel">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {[
              { title: 'Diatonic Resolutions', items: primarySugs, border: 'border-emerald-500/30' },
              { title: 'Secondary Dominants (V7/X)', items: secondarySugs, border: 'border-amber-500/30' },
              { title: 'Borrowed & Modal Interchange', items: borrowedSugs, border: 'border-purple-500/30' }
            ].map(group => (
              <div
                key={group.title}
                className={`p-2.5 rounded-xl bg-slate-900/75 border ${group.border} space-y-2`}
              >
                <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-300">
                  {group.title}
                </div>
                <div className="space-y-1.5">
                  {group.items.map(sug => {
                    const sMeta = getChromaticDegreeMeta(sug.degree, sug.quality);
                    return (
                      <div
                        key={sug.id}
                        className="p-2 rounded-lg bg-slate-950 border border-slate-800 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span
                            style={{ backgroundColor: sMeta.colorHex }}
                            className="px-2 py-0.5 rounded font-console font-black text-xs text-white"
                          >
                            {sug.degree}
                            {sug.quality}
                            {sug.bassDegree ? `/${sug.bassDegree}` : ''} ({sug.roman})
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onApplyChordSuggestion(sug, 'replace')}
                              className="px-2 py-0.5 rounded bg-sky-600 hover:bg-sky-500 text-white font-bold text-[10px] cursor-pointer"
                            >
                              Replace
                            </button>
                            <button
                              type="button"
                              onClick={() => onApplyChordSuggestion(sug, 'split')}
                              className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold text-[10px] cursor-pointer"
                            >
                              +Split
                            </button>
                            <button
                              type="button"
                              onClick={() => onApplyChordSuggestion(sug, 'next_measure')}
                              className="px-2 py-0.5 rounded bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-[10px] cursor-pointer"
                            >
                              → Next Bar
                            </button>
                          </div>
                        </div>
                        <div className="text-[10px] text-slate-400">{sug.reason}</div>
                        <div className="text-[10px] text-emerald-300 font-semibold">
                          Pivot: {sug.steelExecution}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* 4-Bar Cadence Macros */}
          <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-bold uppercase text-amber-300 mr-1">
              4-Bar Row Cadence Macros:
            </span>
            {CADENCE_MACROS.map(macro => (
              <button
                key={macro.id}
                type="button"
                onClick={() => onApplyCadenceMacroToRow(macro)}
                className="min-h-[36px] px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold text-[11px] cursor-pointer"
                title={macro.description}
              >
                {macro.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
