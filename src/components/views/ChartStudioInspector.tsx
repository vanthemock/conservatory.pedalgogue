import React from 'react';
import {
  Copy,
  ClipboardPaste,
  Plus,
  Trash2,
  Keyboard,
  ArrowLeft,
  ArrowRight,
  Sliders,
  Volume2,
  Wand2
} from 'lucide-react';
import {
  NnsChartRow,
  NnsMeasure,
  NnsChordItem,
  NnsMelodyNoteEvent,
  NnsStampedNotationSnippet,
  NnsStampedGrip,
  NoteDuration,
  NotationStampLayerMode
} from '../../types/pedalSteel';
import { Chord, Note, PedalSteelGuitar, findChordPositions, nnsChordItemToChordSlot } from '../../utils/musicTheory';
import {
  getChromaticDegreeMeta,
  getFunctionalChordSuggestions,
  formatConcertChordSlot,
  CADENCE_MACROS,
  RHYTHM_FIGURE_STAMPS,
  CadenceMacroPreset,
  FunctionalChordSuggestion
} from '../../utils/chartStudioEngine';
import {
  EngravedRhythmSvg,
  EngravedRhythmFigureSvg,
  EngravedMelodyStaffSnippetSvg,
  convertBuilderEventsToRhythmEvents,
  parseMelodyNotationTokens,
  staffOffsetToKeyDegreeEvent
} from '../EngravedRhythmSvg';
import {
  getKeySignatureSpec,
  StaffAccidentalInputMode
} from '../../utils/notationEngravingEngine';
import { soundEngine } from '../../services/soundEngine';
import { NNS_QUALITIES } from './NnsChartWriterView';
import { VerticalGripSlice } from '../VerticalGripSlice';

export type StudioKeypadTab =
  | 'notes'
  | 'harmony'
  | 'articulations'
  | 'dynamics'
  | 'barlines'
  | 'melody_steel'
  | 'grips';

export type StudioDeckId = 'deck1_core' | 'deck2_engraver' | 'deck_grips' | 'deck3_harmony';

export type ChartSelectedElementType = 'chord' | 'notation' | 'grip' | 'tab' | 'lyrics' | 'row';

interface ChartStudioInspectorProps {
  psg: PedalSteelGuitar;
  highlightedFret: number;
  keyRoot: string;
  selRow: NnsChartRow | null;
  selMeasure: NnsMeasure | null;
  selChord: NnsChordItem | null;
  copiedMeasure: NnsMeasure | null;
  rapidKeyMode: boolean;
  activeKeypadTab?: StudioKeypadTab;
  selectedElementType?: ChartSelectedElementType;
  currentElementScale?: number;
  canMoveMeasurePrev?: boolean;
  canMoveMeasureNext?: boolean;
  onSelectKeypadTab?: (tab: StudioKeypadTab) => void;
  onSelectElementType?: (el: ChartSelectedElementType) => void;
  onSelectChordId?: (chordId: string) => void;
  onMoveMeasure?: (dir: -1 | 1) => void;
  onMoveSplitChord?: (dir: -1 | 1) => void;
  onScaleSelectedElement?: (scale: number) => void;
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
  if (tab === 'grips') return 'deck_grips';
  if (tab === 'harmony') return 'deck3_harmony';
  if (tab === 'dynamics' || tab === 'melody_steel') return 'deck2_engraver';
  return 'deck1_core';
};

export const ChartStudioInspector: React.FC<ChartStudioInspectorProps> = ({
  psg,
  highlightedFret,
  keyRoot,
  selRow,
  selMeasure,
  selChord,
  copiedMeasure,
  rapidKeyMode,
  activeKeypadTab,
  selectedElementType = 'chord',
  currentElementScale = 1,
  canMoveMeasurePrev = true,
  canMoveMeasureNext = true,
  onSelectKeypadTab,
  onSelectElementType,
  onSelectChordId,
  onMoveMeasure,
  onMoveSplitChord,
  onScaleSelectedElement,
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
  const [liveSyncNotation, setLiveSyncNotation] = React.useState<boolean>(true);
  const [customGripLabelInput, setCustomGripLabelInput] = React.useState<string>('');

  React.useEffect(() => {
    if (activeKeypadTab) {
      setActiveDeck(mapTabToDeck(activeKeypadTab));
    }
  }, [activeKeypadTab]);

  const handleSelectDeck = (deck: StudioDeckId) => {
    setActiveDeck(deck);
    if (deck === 'deck1_core') onSelectKeypadTab?.('notes');
    else if (deck === 'deck2_engraver') onSelectKeypadTab?.('melody_steel');
    else if (deck === 'deck_grips') onSelectKeypadTab?.('grips');
    else if (deck === 'deck3_harmony') onSelectKeypadTab?.('harmony');
  };

  // Free-Input Engraved Notation Builder State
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

  const hydratedSignatureRef = React.useRef<string>('');

  const serializeMelodyString = React.useCallback((evs: NnsMelodyNoteEvent[]) => {
    return evs
      .map(ev => {
        const isRest = ev.isRest || ev.degree === 'R';
        const octChar = !isRest && ev.octaveShift === -1 ? '↓' : !isRest && ev.octaveShift === 1 ? '↑' : '';
        const durSuffix = `${ev.duration}${ev.dotted ? '.' : ''}${ev.tuplet ? 't' : ''}`;
        const tieChar = ev.tieNext || ev.tied ? '~' : '';
        const pullTag = !isRest && ev.pedalLabel ? `[${ev.pedalLabel}]` : '';
        return `${isRest ? 'R' : ev.degree || '1'}${octChar}${pullTag}:${durSuffix}${tieChar}`;
      })
      .join(' ');
  }, []);

  // Hydrate Free-Input Notation Builder whenever selected chord or measure changes
  React.useEffect(() => {
    const existing = selChord?.stampedNotation || selMeasure?.stampedNotation;
    let nextEvents: NnsMelodyNoteEvent[] | null = null;
    let nextMode: 'slash' | 'pitched' = engraverMode;
    let nextClef: 'treble' | 'bass' | 'grand' = engraverClef;

    if (existing && existing.events && existing.events.length > 0) {
      nextEvents = existing.events;
      nextMode = existing.mode === 'slash' || existing.mode === 'rhythm' ? 'slash' : 'pitched';
      if (existing.clef === 'bass' || existing.clef === 'grand' || existing.clef === 'treble') {
        nextClef = existing.clef;
      }
    } else {
      const strSource = selChord?.chordMelodyNumbers || selMeasure?.melodyNumbers || '';
      if (strSource.trim().length > 0) {
        const targetClef: 'treble' | 'bass' =
          selChord?.chordMelodyClef === 'bass' || selMeasure?.melodyClef === 'bass' ? 'bass' : 'treble';
        const parsedTokens = parseMelodyNotationTokens(strSource, keyRoot, targetClef);
        if (parsedTokens.length > 0) {
          nextEvents = parsedTokens.map(tok => {
            const cleanDeg = tok.degreeLabel.replace(/\[[^\]]+\]/g, '').replace(/[↓↑]/g, '');
            const octShift = tok.rawToken.includes('↓') ? -1 : tok.rawToken.includes('↑') ? 1 : 0;
            return {
              degree: tok.isRest ? 'R' : cleanDeg || '1',
              isRest: tok.isRest,
              octaveShift: octShift,
              duration: tok.duration,
              dotted: tok.dotted,
              tuplet: tok.tuplet,
              tieNext: tok.tieNext,
              pedalLabel: tok.pedalLabel,
              midi: tok.isRest ? undefined : tok.midi,
              staffLineOffset: tok.isRest ? undefined : tok.staffLineOffset
            };
          });
          nextMode = 'pitched';
          nextClef = targetClef;
        }
      }
    }

    if (nextEvents) {
      hydratedSignatureRef.current = JSON.stringify({
        evs: nextEvents,
        mode: nextMode,
        clef: nextClef,
        chId: selChord?.id,
        mId: selMeasure?.id
      });
      setEngraverEvents(nextEvents);
      setEngraverMode(nextMode);
      setEngraverClef(nextClef);
      setSelectedBeatIdx(0);
    }
    setCustomGripLabelInput((selChord?.stampedGrip || selMeasure?.stampedGrip)?.customLabel || '');
  }, [selChord?.id, selMeasure?.id]);

  // Real-time live sync: editing in Notation Engraver immediately updates the chart
  React.useEffect(() => {
    if (!liveSyncNotation || activeDeck !== 'deck2_engraver' || !selMeasure) return;
    const currentSig = JSON.stringify({
      evs: engraverEvents,
      mode: engraverMode,
      clef: engraverClef,
      chId: selChord?.id,
      mId: selMeasure?.id
    });
    if (currentSig === hydratedSignatureRef.current) return;
    hydratedSignatureRef.current = currentSig;

    const str = serializeMelodyString(engraverEvents);
    const targetIsChord = Boolean(selChord?.stampedNotation || selChord?.chordMelodyNumbers);
    const targetIsMeasure = Boolean(selMeasure?.stampedNotation || selMeasure?.melodyNumbers);

    if (engraverEvents.length === 0) {
      if (targetIsChord && selChord) {
        onUpdateSelectedChord(c => ({
          ...c,
          stampedNotation: undefined,
          chordMelodyNumbers: undefined
        }));
      } else if (targetIsMeasure) {
        onUpdateSelectedMeasure(m => ({
          ...m,
          stampedNotation: undefined,
          melodyNumbers: undefined
        }));
      }
      return;
    }

    const snippet: NnsStampedNotationSnippet = {
      id: `snip_live_${selMeasure.id}`,
      label: engraverMode === 'slash' ? 'Rhythm Slash' : 'Staff Phrase',
      clef: engraverMode === 'slash' ? 'none' : engraverClef,
      mode: engraverMode,
      events: engraverEvents.map(ev => ({ ...ev })),
      rawSummary: str
    };

    if (targetIsChord && selChord) {
      onUpdateSelectedChord(c => ({
        ...c,
        stampedNotation: snippet,
        rhythmStampId: undefined,
        chordMelodyClef: engraverMode === 'slash' ? 'none' : engraverClef === 'bass' ? 'bass' : 'treble',
        chordMelodyNumbers: engraverMode === 'pitched' ? str : undefined
      }));
    } else {
      onUpdateSelectedMeasure(m => ({
        ...m,
        stampedNotation: snippet,
        rhythmFigureId: undefined,
        melodyClef: engraverMode === 'slash' ? 'none' : engraverClef === 'bass' ? 'bass' : 'treble',
        melodyNumbers: engraverMode === 'pitched' ? str : undefined
      }));
    }
  }, [engraverEvents, engraverMode, engraverClef, activeDeck, liveSyncNotation]);

  const slot = React.useMemo(
    () => (selChord ? nnsChordItemToChordSlot(selChord, keyRoot) : null),
    [selChord, keyRoot]
  );

  const solvedGripAlternatives = React.useMemo(() => {
    if (!slot) return [];
    try {
      return findChordPositions(new Chord(slot.root, slot.type, slot.bass), psg, false, '4', false, 2);
    } catch {
      return [];
    }
  }, [slot, psg]);

  if (!selMeasure) return null;

  const chordDegree = selChord?.degree || '1';
  const chordQuality = selChord?.quality || '';
  const degreeMeta = getChromaticDegreeMeta(chordDegree, chordQuality);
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

  const handleStaffClickPosition = (beatIdx: number, staffLineOffset: number) => {
    const activeClef: 'treble' | 'bass' = engraverClef === 'bass' ? 'bass' : 'treble';
    const mapped = staffOffsetToKeyDegreeEvent(
      activeClef,
      staffLineOffset,
      accidentalInput,
      keyRoot
    );
    try {
      soundEngine.playNote(new Note(mapped.midi), { duration: 0.35 });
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

  const liveMelodyString = serializeMelodyString(engraverEvents);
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

  // Active Stamped Grip Editor Helpers
  const activeGripTarget: NnsStampedGrip | undefined | null = selChord?.stampedGrip || selMeasure.stampedGrip;
  const gripTargetOwner: 'chord' | 'measure' = selChord?.stampedGrip ? 'chord' : 'measure';

  const buildGripNotesAndSummary = (fret: number, mechList: string[], stringsArr: (string | number)[]) => {
    const tempPsg = psg.getCopy();
    const act: Record<string, boolean> = {};
    mechList.forEach(m => {
      act[m] = true;
    });
    tempPsg.applyActuatedState(act);
    const notesAtFret = tempPsg.getNotesAt(fret);
    const activeLabels = stringsArr
      .map((val, idx) => (val && notesAtFret[idx]?.note ? `S${idx + 1}(${notesAtFret[idx].note.toString()})` : null))
      .filter(Boolean);
    return {
      notesAtFret,
      notesSummary: activeLabels.join('·') || 'Custom Grip'
    };
  };

  const updateActiveStampedGrip = (updater: (g: NnsStampedGrip) => NnsStampedGrip | null) => {
    const defaultStrings = psg.notes.map((_, idx) => (idx >= 2 && idx <= 5 ? '•' : 0));
    const baseGrip: NnsStampedGrip = activeGripTarget || {
      fret: highlightedFret || 0,
      mechList: [],
      mechLabel: 'Open',
      strings: defaultStrings,
      notesSummary: 'S3·S4·S5·S6',
      scale: 1
    };
    const rawNext = updater(baseGrip);
    let next: NnsStampedGrip | null = null;
    if (rawNext) {
      const mList = rawNext.mechList || [];
      const { notesSummary } = buildGripNotesAndSummary(rawNext.fret, mList, rawNext.strings);
      next = {
        ...rawNext,
        mechList: mList,
        mechLabel: mList.length > 0 ? mList.join('+') : 'Open',
        notesSummary
      };
    }
    if (gripTargetOwner === 'chord' && selChord?.stampedGrip) {
      onUpdateSelectedChord(c => ({ ...c, stampedGrip: next }));
    } else {
      onUpdateSelectedMeasure(m => ({ ...m, stampedGrip: next }));
    }
  };

  const availableControlCodes = Object.keys(psg.pedals || {}).slice(0, 12);

  const elementTypeLabel: Record<ChartSelectedElementType, string> = {
    chord: 'Chord',
    notation: 'Notation',
    grip: 'Grip',
    tab: 'Tab Frame',
    lyrics: 'Lyrics / Cue',
    row: 'Row'
  };

  const displayScalePct = Math.round((currentElementScale || 1) * 100);

  return (
    <div
      data-testid="chart-studio-3deck-console"
      className="nns-editor-palette no-print luthier-surface overflow-hidden text-xs font-mono"
    >
      {/* Top Studio Score & Telemetry Header */}
      <div
        className="px-3.5 py-2.5 border-b flex flex-wrap items-center justify-between gap-2.5"
        style={{ backgroundColor: 'var(--pg-bg-recessed)', borderColor: 'var(--pg-border)' }}
      >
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
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold text-[var(--pg-text-primary)]">
                Concert: <strong className="text-[var(--pg-accent-amber)]">{letterDisplay}</strong>
              </span>
              <span className="text-[var(--pg-text-muted)]">·</span>
              <span className="px-1.5 py-0.5 rounded luthier-well text-[10px] font-bold text-[var(--pg-accent-amber)]">
                {degreeMeta.functionalRole}
              </span>
              <span className="px-1.5 py-0.5 rounded luthier-well text-[10px] font-semibold text-[var(--pg-text-secondary)]">
                Target: {elementTypeLabel[selectedElementType]}
              </span>
            </div>
            <span className="text-[10px] text-[var(--pg-text-secondary)]">
              Steel Guide: <strong className="text-[var(--pg-accent-sage)]">{degreeMeta.steelPivotHint}</strong>
            </span>
          </div>
        </div>

        {/* Right: Bar Reorder, Element Scale, Split, Copy/Paste & Rapid Entry */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {onMoveMeasure && (
            <div className="inline-flex items-center rounded-md luthier-well p-0.5 gap-0.5">
              <button
                type="button"
                data-testid="inspector-bar-move-prev-btn"
                onClick={() => onMoveMeasure(-1)}
                disabled={!canMoveMeasurePrev}
                className="luthier-btn px-2 py-0.5 text-[11px] disabled:opacity-35"
                title="Move active bar earlier"
              >
                <ArrowLeft className="w-3 h-3" />
              </button>
              <span className="px-1.5 text-[10px] font-bold text-[var(--pg-text-secondary)] uppercase">
                Bar
              </span>
              <button
                type="button"
                data-testid="inspector-bar-move-next-btn"
                onClick={() => onMoveMeasure(1)}
                disabled={!canMoveMeasureNext}
                className="luthier-btn px-2 py-0.5 text-[11px] disabled:opacity-35"
                title="Move active bar later"
              >
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          )}

          {onScaleSelectedElement && (
            <div
              className="inline-flex items-center rounded-md luthier-well p-0.5 gap-0.5"
              title="Scale the active element (Chord, Notation, Grip, Lyrics or Bar)"
            >
              <Sliders className="w-3 h-3 ml-1 text-[var(--pg-text-secondary)]" />
              <button
                type="button"
                data-testid="inspector-element-scale-down"
                onClick={() =>
                  onScaleSelectedElement(Math.max(0.65, Number(((currentElementScale || 1) - 0.1).toFixed(2))))
                }
                className="luthier-btn px-1.5 py-0.5 text-[11px]"
                title="Scale smaller (-10%)"
              >
                −
              </button>
              <span
                data-testid="inspector-element-scale-value"
                className="px-1.5 text-[10.5px] font-bold text-[var(--pg-accent-amber)] tabular-nums"
              >
                {displayScalePct}%
              </span>
              <button
                type="button"
                data-testid="inspector-element-scale-up"
                onClick={() =>
                  onScaleSelectedElement(Math.min(1.6, Number(((currentElementScale || 1) + 0.1).toFixed(2))))
                }
                className="luthier-btn px-1.5 py-0.5 text-[11px]"
                title="Scale larger (+10%)"
              >
                +
              </button>
              {Math.abs((currentElementScale || 1) - 1) > 0.02 && (
                <button
                  type="button"
                  data-testid="inspector-element-scale-reset"
                  onClick={() => onScaleSelectedElement(1)}
                  className="luthier-btn px-1.5 py-0.5 text-[9.5px]"
                  title="Reset element scale to 100%"
                >
                  Reset
                </button>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={onToggleRapidKeyMode}
            data-testid="chart-rapid-key-entry-btn"
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md font-bold text-[11px] border transition-colors cursor-pointer ${
              rapidKeyMode ? 'luthier-btn-brass' : 'luthier-btn'
            }`}
            title="Rapid Score Keyboard Shortcuts (?): 1–7 degrees, M minor, Q quality, D diamond, P push, T tie, R rhythm, B box, S split"
          >
            <Keyboard className="w-3.5 h-3.5" />
            <span>Keys</span>
          </button>

          <button
            type="button"
            onClick={onAddChordToMeasure}
            disabled={selMeasure.chords.length >= 4}
            className="luthier-btn inline-flex items-center gap-1 px-2 py-1 text-[11px] disabled:opacity-40"
            title="Split this measure into multiple chords (Shortcut: S)"
          >
            <Plus className="w-3 h-3" />
            <span>Split ({selMeasure.chords.length}/4)</span>
          </button>

          {selMeasure.chords.length > 1 && selChord && (
            <button
              type="button"
              onClick={() => onDeleteChordFromMeasure(selChord.id)}
              className="luthier-btn inline-flex items-center gap-1 px-2 py-1 text-[11px] text-rose-300"
              title="Remove selected chord from split measure"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          )}

          <button
            type="button"
            onClick={onCopyMeasure}
            className="luthier-btn inline-flex items-center gap-1 px-2 py-1 text-[11px]"
            title="Copy selected measure (Shortcut: C)"
          >
            <Copy className="w-3 h-3" />
            <span>Copy</span>
          </button>

          <button
            type="button"
            onClick={onPasteMeasure}
            disabled={!copiedMeasure}
            className="luthier-btn inline-flex items-center gap-1 px-2 py-1 text-[11px] disabled:opacity-35"
            title="Paste copied measure (Shortcut: V)"
          >
            <ClipboardPaste className="w-3 h-3" />
            <span>Paste</span>
          </button>

          {onToggleModal && (
            <button
              type="button"
              onClick={onToggleModal}
              className="luthier-btn px-2 py-1 text-[11px]"
              title={isModal ? 'Dock inspector back above the chart' : 'Pop-out large inspector modal'}
            >
              <span>{isModal ? '↙ Dock' : '↗ Modal'}</span>
            </button>
          )}
        </div>
      </div>

      {/* 4-Tab Studio Console Navigation Bar */}
      <div
        className="grid grid-cols-2 lg:grid-cols-4 gap-1.5 p-2 border-b"
        style={{ backgroundColor: 'var(--pg-bg-recessed)', borderColor: 'var(--pg-border)' }}
        role="tablist"
        aria-label="Chart Inspector Decks"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeDeck === 'deck1_core'}
          data-testid="studio-deck-tab-1"
          onClick={() => {
            handleSelectDeck('deck1_core');
            onSelectElementType?.('chord');
          }}
          className={`min-h-[38px] px-3 py-1.5 rounded-lg font-bold text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
            activeDeck === 'deck1_core' ? 'luthier-btn-brass' : 'luthier-btn'
          }`}
        >
          <span>1. Chord &amp; Form</span>
          <span className="text-[10px] opacity-75">NNS Pad</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeDeck === 'deck2_engraver'}
          data-testid="studio-deck-tab-2"
          onClick={() => {
            handleSelectDeck('deck2_engraver');
            onSelectElementType?.('notation');
          }}
          className={`min-h-[38px] px-3 py-1.5 rounded-lg font-bold text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
            activeDeck === 'deck2_engraver' ? 'luthier-btn-brass' : 'luthier-btn'
          }`}
        >
          <span>2. Notation Engraver</span>
          <span className="text-[10px] opacity-75">Staff / Slash</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeDeck === 'deck_grips'}
          data-testid="studio-deck-tab-grips"
          onClick={() => {
            handleSelectDeck('deck_grips');
            onSelectElementType?.('grip');
          }}
          className={`min-h-[38px] px-3 py-1.5 rounded-lg font-bold text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
            activeDeck === 'deck_grips' ? 'luthier-btn-brass' : 'luthier-btn'
          }`}
        >
          <span>3. Stamped Grips &amp; Tab</span>
          <span className="text-[10px] opacity-75">
            {activeGripTarget ? `Fr ${activeGripTarget.fret}` : 'Steel Grip'}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeDeck === 'deck3_harmony'}
          data-testid="studio-deck-tab-3"
          onClick={() => handleSelectDeck('deck3_harmony')}
          className={`min-h-[38px] px-3 py-1.5 rounded-lg font-bold text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
            activeDeck === 'deck3_harmony' ? 'luthier-btn-brass' : 'luthier-btn'
          }`}
        >
          <span>4. Harmony &amp; Cadences</span>
          <span className="text-[10px] opacity-75">Pivots</span>
        </button>
      </div>

      {/* DECK 1: CHORD, RHYTHM & FORM */}
      {activeDeck === 'deck1_core' && (
        <div className="p-3.5 space-y-3" data-testid="studio-deck-1-panel">
          {/* Row 1: Degrees (1–7) + Accidental Modifiers (b / #) + Clickable Split Chord Slots */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pb-2.5 border-b border-[var(--pg-border-subtle)]">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] font-bold uppercase text-[var(--pg-accent-amber)] mr-1">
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
                    className={`min-h-[40px] min-w-[42px] px-3 py-1 rounded-lg font-console font-black text-sm text-white border transition-transform cursor-pointer ${
                      isActive ? 'scale-105 ring-2 ring-white shadow-md' : 'hover:scale-102'
                    }`}
                    title={`Scale Degree ${fullDeg} (${meta.romanLabel} — ${meta.functionalRole})`}
                  >
                    {isActive && currentAccidental ? `${currentAccidental}${d}` : d}
                  </button>
                );
              })}

              <div className="inline-flex items-center gap-1 ml-1 pl-2 border-l border-[var(--pg-border)]">
                <button
                  type="button"
                  data-testid="nns-accidental-flat-btn"
                  onClick={() => handleToggleAccidental('b')}
                  className={`min-h-[40px] px-2.5 py-1 rounded-lg font-bold text-sm cursor-pointer ${
                    currentAccidental === 'b' ? 'luthier-btn-brass' : 'luthier-btn'
                  }`}
                  title="Toggle Flat (♭) accidental on active scale degree"
                >
                  ♭ Flat
                </button>
                <button
                  type="button"
                  data-testid="nns-accidental-sharp-btn"
                  onClick={() => handleToggleAccidental('#')}
                  className={`min-h-[40px] px-2.5 py-1 rounded-lg font-bold text-sm cursor-pointer ${
                    currentAccidental === '#' ? 'luthier-btn-brass' : 'luthier-btn'
                  }`}
                  title="Toggle Sharp (♯) accidental on active scale degree"
                >
                  ♯ Sharp
                </button>
              </div>
            </div>

            {/* Interactive Split Chord Slot Selector & Split Reorder */}
            {selMeasure.chords.length > 1 && (
              <div className="flex items-center gap-1 luthier-well p-1 rounded-lg flex-wrap">
                <span className="text-[10px] font-bold uppercase text-[var(--pg-text-secondary)] px-1.5">
                  Split Slot:
                </span>
                {selMeasure.chords.map((ch, idx) => {
                  const isChSel = selChord?.id === ch.id;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      data-testid={`inspector-split-slot-${idx}`}
                      onClick={() => {
                        onSelectChordId?.(ch.id);
                        onSelectElementType?.('chord');
                      }}
                      className={`px-2 py-1 rounded text-xs font-extrabold cursor-pointer transition-colors ${
                        isChSel ? 'luthier-btn-brass' : 'luthier-btn'
                      }`}
                    >
                      #{idx + 1}: {ch.degree}
                      {ch.quality}
                    </button>
                  );
                })}
                {onMoveSplitChord && (
                  <div className="inline-flex items-center gap-0.5 pl-1 border-l border-[var(--pg-border)]">
                    <button
                      type="button"
                      data-testid="inspector-split-move-left"
                      onClick={() => onMoveSplitChord(-1)}
                      className="luthier-btn px-1.5 py-1 text-[10px]"
                      title="Move active split chord left"
                    >
                      ◀
                    </button>
                    <button
                      type="button"
                      data-testid="inspector-split-move-right"
                      onClick={() => onMoveSplitChord(1)}
                      className="luthier-btn px-1.5 py-1 text-[10px]"
                      title="Move active split chord right"
                    >
                      ▶
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Row 2: Clean Chord Qualities + Slash Bass Selector */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pb-2.5 border-b border-[var(--pg-border-subtle)]">
            <div className="flex items-center gap-1 flex-wrap flex-1">
              <span className="text-[10px] font-bold uppercase text-[var(--pg-text-secondary)] mr-1">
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
                    className={`min-h-[36px] px-2.5 py-1 rounded-md font-bold text-xs transition-colors cursor-pointer ${
                      isSelected ? 'luthier-btn-brass' : 'luthier-btn'
                    }`}
                  >
                    {q.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <label className="text-[10px] font-bold uppercase text-[var(--pg-text-secondary)]">
                / Bass:
              </label>
              <select
                value={selChord?.bassDegree || ''}
                onChange={e =>
                  onUpdateSelectedChord(c => ({
                    ...c,
                    bassDegree: e.target.value || undefined
                  }))
                }
                data-testid="nns-slash-bass-select"
                className="min-h-[36px] px-2 py-1 rounded-lg luthier-well text-[var(--pg-accent-amber)] font-bold text-xs cursor-pointer"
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

          {/* Row 3: NNS Holds, Articulations & Barlines + Inline Lyrics / Cue Inputs */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-2.5 items-center">
            <div className="xl:col-span-7 flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={onAddChordToMeasure}
                disabled={selMeasure.chords.length >= 4}
                className="luthier-btn min-h-[36px] px-2.5 py-1 font-bold disabled:opacity-40"
              >
                + Split Bar
              </button>

              <button
                type="button"
                data-testid="nns-toggle-diamond-btn"
                onClick={() => onUpdateSelectedChord(c => ({ ...c, diamond: !c.diamond }))}
                className={`min-h-[36px] px-2.5 py-1 font-bold ${
                  selChord?.diamond ? 'luthier-btn-brass' : 'luthier-btn'
                }`}
              >
                ◇ Diamond
              </button>

              <button
                type="button"
                data-testid="nns-toggle-push-btn"
                onClick={() => onUpdateSelectedChord(c => ({ ...c, push: !c.push }))}
                className={`min-h-[36px] px-2.5 py-1 font-bold ${
                  selChord?.push ? 'luthier-btn-brass' : 'luthier-btn'
                }`}
              >
                ^ Push
              </button>

              <button
                type="button"
                data-testid="nns-toggle-tie-btn"
                onClick={() => onUpdateSelectedChord(c => ({ ...c, tieNext: !c.tieNext }))}
                className={`min-h-[36px] px-2.5 py-1 font-bold ${
                  selChord?.tieNext ? 'luthier-btn-brass' : 'luthier-btn'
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
                className={`min-h-[36px] px-2.5 py-1 font-bold ${
                  selChord?.cutOff === 'dot' ? 'luthier-btn-brass' : 'luthier-btn'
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
                className={`min-h-[36px] px-2.5 py-1 font-bold ${
                  selChord?.cutOff === 'fermata' ? 'luthier-btn-brass' : 'luthier-btn'
                }`}
              >
                𝄐 Fermata
              </button>

              <button
                type="button"
                onClick={() => onUpdateSelectedMeasure(m => ({ ...m, boxed: !m.boxed }))}
                className={`min-h-[36px] px-2.5 py-1 font-bold ${
                  selMeasure.boxed ? 'luthier-btn-brass' : 'luthier-btn'
                }`}
              >
                [ Box ]
              </button>

              <button
                type="button"
                onClick={() =>
                  onUpdateSelectedMeasure(m => ({ ...m, repeatPrevBar: !m.repeatPrevBar }))
                }
                className={`min-h-[36px] px-2.5 py-1 font-bold ${
                  selMeasure.repeatPrevBar ? 'luthier-btn-brass' : 'luthier-btn'
                }`}
              >
                % Repeat
              </button>

              <div className="inline-flex items-center gap-1 ml-1 pl-1.5 border-l border-[var(--pg-border)]">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSelectedMeasure(m => ({ ...m, repeatStart: !m.repeatStart }))
                  }
                  className={`min-h-[36px] px-2 py-1 font-bold ${
                    selMeasure.repeatStart ? 'luthier-btn-brass' : 'luthier-btn'
                  }`}
                >
                  ||:
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateSelectedMeasure(m => ({ ...m, repeatEnd: !m.repeatEnd }))}
                  className={`min-h-[36px] px-2 py-1 font-bold ${
                    selMeasure.repeatEnd ? 'luthier-btn-brass' : 'luthier-btn'
                  }`}
                >
                  :||
                </button>
                {(['1', '2'] as const).map(endN => (
                  <button
                    key={endN}
                    type="button"
                    onClick={() =>
                      onUpdateSelectedMeasure(m => ({
                        ...m,
                        endingNum: m.endingNum === endN ? '' : endN
                      }))
                    }
                    className={`min-h-[36px] px-2 py-1 font-bold ${
                      selMeasure.endingNum === endN ? 'luthier-btn-brass' : 'luthier-btn'
                    }`}
                  >
                    {endN}.
                  </button>
                ))}
              </div>
            </div>

            <div className="xl:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="text-[9.5px] font-bold uppercase text-[var(--pg-text-secondary)] block mb-0.5">
                  Bar Lyric / Phrasing Line
                </label>
                <input
                  type="text"
                  data-testid="inspector-lyrics-input"
                  value={selMeasure.lyricsBelow || ''}
                  onChange={e => {
                    onSelectElementType?.('lyrics');
                    const v = e.target.value;
                    onUpdateSelectedMeasure(m => ({ ...m, lyricsBelow: v || undefined }));
                  }}
                  placeholder="Lyric or feel note..."
                  className="w-full min-h-[34px] px-2.5 py-1 rounded-md luthier-well text-xs text-[var(--pg-text-primary)]"
                />
              </div>
              <div>
                <label className="text-[9.5px] font-bold uppercase text-[var(--pg-text-secondary)] block mb-0.5">
                  Arrangement / Cue Text
                </label>
                <input
                  type="text"
                  data-testid="inspector-cue-input"
                  value={selMeasure.freestyleNote || ''}
                  onChange={e => {
                    const v = e.target.value;
                    onUpdateSelectedMeasure(m => ({ ...m, freestyleNote: v || undefined }));
                  }}
                  placeholder="e.g. Steel solo, Swell..."
                  className="w-full min-h-[34px] px-2.5 py-1 rounded-md luthier-well text-xs text-[var(--pg-text-primary)]"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DECK 2: NOTATION & DYNAMICS ENGRAVER */}
      {activeDeck === 'deck2_engraver' && (
        <div className="p-3.5 space-y-3" data-testid="studio-deck-2-panel">
          {/* Live Custom Notation & Rhythm Engraver Strip */}
          <div
            data-testid="free-input-notation-engraver"
            className="p-3 rounded-xl luthier-well space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--pg-border-subtle)] pb-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-console font-extrabold text-[var(--pg-accent-amber)] text-xs uppercase tracking-wider">
                  Live Custom Notation &amp; Rhythm Engraver
                </span>
                <div className="inline-flex rounded-lg luthier-surface p-0.5">
                  <button
                    type="button"
                    data-testid="engraver-mode-pitched-btn"
                    onClick={() => setEngraverMode('pitched')}
                    className={`px-2.5 py-1 rounded-md font-bold text-[11px] cursor-pointer ${
                      engraverMode === 'pitched'
                        ? 'luthier-btn-brass'
                        : 'text-[var(--pg-text-secondary)] hover:text-white'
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
                        ? 'luthier-btn-brass'
                        : 'text-[var(--pg-text-secondary)] hover:text-white'
                    }`}
                  >
                    Rhythmic Slash / Stem
                  </button>
                </div>

                {engraverMode === 'pitched' && (
                  <div className="inline-flex rounded-lg luthier-surface p-0.5">
                    {(['treble', 'bass', 'grand'] as const).map(cl => (
                      <button
                        key={cl}
                        type="button"
                        onClick={() => setEngraverClef(cl)}
                        className={`px-2 py-1 rounded-md font-bold text-[10.5px] uppercase cursor-pointer ${
                          engraverClef === cl
                            ? 'luthier-btn-brass'
                            : 'text-[var(--pg-text-secondary)] hover:text-white'
                        }`}
                      >
                        {cl}
                      </button>
                    ))}
                  </div>
                )}

                <span
                  data-testid="engraver-active-key-badge"
                  className="px-2 py-0.5 rounded luthier-surface text-[var(--pg-accent-sage)] font-bold text-[10.5px]"
                  title="Staff key signature automatically follows the chart's selected key"
                >
                  Key: {keyRoot} ({keySigSpec.count === 0 ? '♮' : `${keySigSpec.count}${keySigSpec.type === '#' ? '♯' : '♭'}`})
                </span>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  data-testid="inspector-engraver-livesync-toggle"
                  onClick={() => setLiveSyncNotation(v => !v)}
                  className={`px-2 py-1 rounded font-bold text-[11px] cursor-pointer ${
                    liveSyncNotation ? 'luthier-btn-brass' : 'luthier-btn'
                  }`}
                  title="When active, changes made inside this Engraver sync directly to the selected chart bar"
                >
                  {liveSyncNotation ? 'Live Sync: On' : 'Live Sync: Manual'}
                </button>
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
                    className="luthier-btn px-2 py-1 text-rose-300 font-bold text-[11px]"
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
                  className="luthier-btn px-2 py-1 font-bold text-[11px] disabled:opacity-40"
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
                  className="luthier-btn px-2 py-1 text-rose-300 font-bold text-[11px] disabled:opacity-40"
                >
                  ✕ Clear Strip
                </button>
              </div>
            </div>

            {/* Duration, Modifiers, Accidental Input Mode, Octave, Articulation & Pedal Pull Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 flex-wrap">
                <span className="text-[10px] font-bold uppercase text-[var(--pg-text-secondary)] mr-1">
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
                    className={`min-h-[34px] px-2.5 py-1 rounded-md font-extrabold text-xs cursor-pointer ${
                      engraverDuration === d.id ? 'luthier-btn-brass' : 'luthier-btn'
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
                  className={`min-h-[34px] px-2.5 py-1 rounded-md font-bold text-xs cursor-pointer ${
                    engraverDotted ? 'luthier-btn-brass' : 'luthier-btn'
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
                  className={`min-h-[34px] px-2.5 py-1 rounded-md font-bold text-xs cursor-pointer ${
                    engraverTriplet ? 'luthier-btn-brass' : 'luthier-btn'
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
                  className={`min-h-[34px] px-2.5 py-1 rounded-md font-bold text-xs cursor-pointer ${
                    engraverTie ? 'luthier-btn-brass' : 'luthier-btn'
                  }`}
                >
                  ⌢ Tie
                </button>
                <button
                  type="button"
                  data-testid="engraver-add-rest-btn"
                  onClick={() => handleAddEngraverEvent('R')}
                  className="luthier-btn min-h-[34px] px-2.5 py-1 font-extrabold text-xs text-[var(--pg-accent-amber)]"
                >
                  + Rest (𝄽)
                </button>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {engraverMode === 'pitched' && (
                  <>
                    <div
                      className="inline-flex rounded-md luthier-surface p-0.5"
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
                              ? 'luthier-btn-brass'
                              : 'text-[var(--pg-text-secondary)] hover:text-white'
                          }`}
                        >
                          {acc.label}
                        </button>
                      ))}
                    </div>

                    <div className="inline-flex rounded-md luthier-surface p-0.5">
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
                              ? 'luthier-btn-brass'
                              : 'text-[var(--pg-text-secondary)] hover:text-white'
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
                  className="px-2 py-1 rounded luthier-surface text-[var(--pg-text-primary)] font-bold text-[11px]"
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
                    className="px-2 py-1 rounded luthier-surface text-[var(--pg-accent-amber)] font-bold text-[11px]"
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
                  <span className="text-[10px] font-bold uppercase text-[var(--pg-accent-sage)] mr-1">
                    Add Note (1–7 or Click Staff Below):
                  </span>
                  {['1', 'b2', '2', 'b3', '3', '4', '#4', '5', 'b6', '6', 'b7', '7'].map(deg => (
                    <button
                      key={deg}
                      type="button"
                      data-testid={`engraver-pitch-btn-${deg}`}
                      onClick={() => handleAddEngraverEvent(deg)}
                      className="luthier-btn min-h-[34px] px-2.5 py-1 font-extrabold text-xs"
                    >
                      +{deg}
                      {engraverOctave === -1 ? '↓' : engraverOctave === 1 ? '↑' : ''}
                    </button>
                  ))}
                </>
              ) : (
                <>
                  <span className="text-[10px] font-bold uppercase text-[var(--pg-accent-amber)] mr-1">
                    Add Slash / Stem Kick:
                  </span>
                  <button
                    type="button"
                    data-testid="engraver-add-slash-hit-btn"
                    onClick={() => handleAddEngraverEvent('1')}
                    className="luthier-btn-brass min-h-[36px] px-3 py-1 font-extrabold text-xs"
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
                      className="luthier-btn min-h-[36px] px-2.5 py-1 font-bold text-[11px]"
                    >
                      Load {fig.label}
                    </button>
                  ))}
                </>
              )}
            </div>

            {/* Live Interactive Engraved SVG Preview + Stamp Buttons */}
            <div className="p-2.5 rounded-lg luthier-surface flex flex-wrap items-center justify-between gap-3">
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
                  <span className="text-[var(--pg-text-muted)] text-xs">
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
                          className="px-1.5 py-0.5 rounded luthier-well text-[10px] font-bold text-[var(--pg-accent-amber)]"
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
                  className="luthier-btn min-h-[36px] px-3 py-1 font-extrabold text-xs disabled:opacity-40"
                >
                  Stamp to Chord
                </button>
                <button
                  type="button"
                  data-testid="engraver-stamp-bar-btn"
                  onClick={handleStampNotationToSelectedMeasure}
                  disabled={engraverEvents.length === 0}
                  className="luthier-btn-brass min-h-[36px] px-3 py-1 font-extrabold text-xs disabled:opacity-40"
                >
                  Stamp to Bar
                </button>
              </div>
            </div>
          </div>

          {/* Dynamics & Road-Map Section Markers */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <div className="p-2.5 rounded-xl luthier-well space-y-2">
              <span className="text-[10px] font-bold uppercase text-[var(--pg-text-secondary)] block">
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
                    className={`min-h-[32px] px-2 py-0.5 rounded font-serif italic font-black text-xs cursor-pointer ${
                      selMeasure.dynamicMark === dyn ? 'luthier-btn-brass' : 'luthier-btn'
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
                  className={`min-h-[32px] px-2 py-0.5 rounded font-bold text-[11px] cursor-pointer ${
                    selMeasure.hairpin === 'cresc' ? 'luthier-btn-brass' : 'luthier-btn'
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
                  className={`min-h-[32px] px-2 py-0.5 rounded font-bold text-[11px] cursor-pointer ${
                    selMeasure.hairpin === 'dim' ? 'luthier-btn-brass' : 'luthier-btn'
                  }`}
                >
                  &gt; Fade
                </button>
              </div>
            </div>

            <div className="p-2.5 rounded-xl luthier-well space-y-2">
              <span className="text-[10px] font-bold uppercase text-[var(--pg-text-secondary)] block">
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
                    className={`min-h-[32px] px-2 py-0.5 rounded font-bold text-[11px] cursor-pointer ${
                      selMeasure.rehearsalMark === rm ? 'luthier-btn-brass' : 'luthier-btn'
                    }`}
                  >
                    [{rm}]
                  </button>
                ))}
                {(['Segno', 'Coda', 'D.S. al Coda', 'Fine'] as const).map(nav => (
                  <button
                    key={nav}
                    type="button"
                    onClick={() =>
                      onUpdateSelectedMeasure(m => ({
                        ...m,
                        roadmapMark: m.roadmapMark === nav ? undefined : nav
                      }))
                    }
                    className={`min-h-[32px] px-2 py-0.5 rounded font-bold text-[10.5px] cursor-pointer ${
                      selMeasure.roadmapMark === nav ? 'luthier-btn-brass' : 'luthier-btn'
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

      {/* DECK GRIPS: LIVE STAMPED GRIP EDITOR & TAB INTEGRATION */}
      {activeDeck === 'deck_grips' && (
        <div className="p-3.5 space-y-3" data-testid="studio-deck-grips-panel">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
            {/* Left: Interactive Vertical Fingerboard Grip Editor */}
            <div className="lg:col-span-5 p-3 rounded-xl luthier-well flex flex-col items-center gap-2.5">
              <div className="w-full flex items-center justify-between gap-2 border-b border-[var(--pg-border-subtle)] pb-1.5">
                <span className="text-[10.5px] font-bold uppercase text-[var(--pg-accent-amber)]">
                  Interactive Stamped Grip ({gripTargetOwner === 'chord' ? 'Chord' : 'Bar'})
                </span>
                {activeGripTarget && (
                  <button
                    type="button"
                    data-testid="inspector-grip-audition-btn"
                    onClick={() => {
                      soundEngine.init();
                      const { notesAtFret } = buildGripNotesAndSummary(
                        activeGripTarget.fret,
                        activeGripTarget.mechList || [],
                        activeGripTarget.strings || []
                      );
                      soundEngine.strumGrip(notesAtFret, activeGripTarget.strings || []);
                    }}
                    className="luthier-btn px-2 py-0.5 text-[10.5px] inline-flex items-center gap-1"
                  >
                    <Volume2 className="w-3 h-3" />
                    <span>Hear Grip</span>
                  </button>
                )}
              </div>

              {activeGripTarget ? (
                <>
                  <p className="text-[10px] text-[var(--pg-text-secondary)] text-center">
                    Click any string row below to add or remove strings from this stamped slice.
                  </p>
                  <VerticalGripSlice
                    psg={psg}
                    fret={activeGripTarget.fret}
                    isSlant={activeGripTarget.isSlant}
                    mechs={activeGripTarget.mechList || []}
                    strings={activeGripTarget.strings || []}
                    stringFrets={activeGripTarget.stringFrets}
                    totalStrings={psg.notes.length}
                    label={
                      activeGripTarget.customLabel ||
                      `${letterDisplay} (Fr ${activeGripTarget.fret})`
                    }
                    compact={false}
                    onToggleString={sIdx => {
                      updateActiveStampedGrip(g => {
                        const baseArr =
                          g.strings && g.strings.length === psg.notes.length
                            ? [...g.strings]
                            : psg.notes.map(() => 0 as string | number);
                        const wasActive = Boolean(baseArr[sIdx]);
                        const activeCount = baseArr.filter(Boolean).length;
                        if (wasActive && activeCount <= 1) return g;
                        baseArr[sIdx] = wasActive ? 0 : '•';
                        return { ...g, strings: baseArr };
                      });
                    }}
                  />
                </>
              ) : (
                <div className="py-6 text-center space-y-2.5">
                  <p className="text-xs text-[var(--pg-text-secondary)]">
                    No grip diagram is stamped on this chord or bar yet.
                  </p>
                  <div className="flex items-center justify-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={onStampCurrentGripToMeasure}
                      className="luthier-btn-brass px-3 py-1.5 text-xs font-bold"
                    >
                      + Stamp Active Neck Grip
                    </button>
                    <button
                      type="button"
                      onClick={onAutoSolveGripForMeasure}
                      className="luthier-btn px-3 py-1.5 text-xs font-bold inline-flex items-center gap-1"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      <span>Auto-Solve for {letterDisplay}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Right: Fret, Pedals/Levers, Alt Voicings, Custom Label & Active Tab Score Stamping */}
            <div className="lg:col-span-7 space-y-3">
              {/* Grip Controls */}
              <div className="p-3 rounded-xl luthier-well space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-bold uppercase text-[var(--pg-text-secondary)]">
                      Bar Position:
                    </span>
                    <button
                      type="button"
                      data-testid="inspector-grip-fret-down"
                      onClick={() =>
                        updateActiveStampedGrip(g => ({ ...g, fret: Math.max(0, g.fret - 1) }))
                      }
                      className="luthier-btn px-2.5 py-1 text-xs font-bold"
                    >
                      ◀
                    </button>
                    <span className="px-2.5 py-1 rounded luthier-surface text-xs font-bold text-[var(--pg-accent-amber)] min-w-[54px] text-center">
                      Fr {activeGripTarget?.fret ?? highlightedFret ?? 0}
                    </span>
                    <button
                      type="button"
                      data-testid="inspector-grip-fret-up"
                      onClick={() =>
                        updateActiveStampedGrip(g => ({ ...g, fret: Math.min(24, g.fret + 1) }))
                      }
                      className="luthier-btn px-2.5 py-1 text-xs font-bold"
                    >
                      ▶
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={onStampCurrentGripToMeasure}
                      className="luthier-btn px-2.5 py-1 text-[11px]"
                    >
                      Pull From Fretboard
                    </button>
                    <button
                      type="button"
                      onClick={onAutoSolveGripForMeasure}
                      className="luthier-btn-brass px-2.5 py-1 text-[11px] inline-flex items-center gap-1"
                    >
                      <Wand2 className="w-3 h-3" />
                      <span>Auto-Solve</span>
                    </button>
                    {activeGripTarget && (
                      <button
                        type="button"
                        data-testid="inspector-grip-clear-btn"
                        onClick={() => updateActiveStampedGrip(() => null)}
                        className="luthier-btn px-2.5 py-1 text-[11px] text-rose-300"
                      >
                        Remove Grip
                      </button>
                    )}
                  </div>
                </div>

                {/* Pedal / Knee Lever Multi-Toggle */}
                <div>
                  <span className="text-[10px] font-bold uppercase text-[var(--pg-text-secondary)] block mb-1">
                    Pedals &amp; Knee Levers:
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {availableControlCodes.map(code => {
                      const isOn = activeGripTarget?.mechList?.includes(code) || false;
                      return (
                        <button
                          key={code}
                          type="button"
                          data-testid={`inspector-grip-pedal-pill-${code}`}
                          onClick={() => {
                            updateActiveStampedGrip(g => {
                              const prev = g.mechList || [];
                              const next = prev.includes(code)
                                ? prev.filter(p => p !== code)
                                : [...prev, code];
                              return { ...g, mechList: next };
                            });
                          }}
                          className={`px-2 py-1 rounded text-[11px] font-bold cursor-pointer ${
                            isOn ? 'luthier-btn-brass' : 'luthier-btn'
                          }`}
                        >
                          {code}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Custom Grip Label */}
                <div className="flex items-center gap-2">
                  <label className="text-[10px] font-bold uppercase text-[var(--pg-text-secondary)] shrink-0">
                    Caption:
                  </label>
                  <input
                    type="text"
                    data-testid="inspector-grip-custom-label-input"
                    value={customGripLabelInput}
                    onChange={e => {
                      const val = e.target.value;
                      setCustomGripLabelInput(val);
                      updateActiveStampedGrip(g => ({ ...g, customLabel: val || undefined }));
                    }}
                    placeholder={`e.g. ${letterDisplay} (Fr ${activeGripTarget?.fret ?? highlightedFret})`}
                    className="flex-1 min-h-[32px] px-2.5 py-1 rounded luthier-surface text-xs text-[var(--pg-text-primary)]"
                  />
                </div>

                {/* Alternative Solved Voicings for Active Chord */}
                {solvedGripAlternatives.length > 0 && (
                  <div>
                    <span className="text-[10px] font-bold uppercase text-[var(--pg-text-secondary)] block mb-1">
                      One-Click Solved {letterDisplay} Voicings:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {solvedGripAlternatives.slice(0, 6).map((sol, idx) => {
                        const pedalText = sol.mechList.length > 0 ? ` ${sol.mechList.join('+')}` : '';
                        const activeStrList = sol.strings
                          .map((v, sIdx) => (v ? sIdx + 1 : null))
                          .filter(Boolean)
                          .join('-');
                        return (
                          <button
                            key={`${sol.fret}_${idx}`}
                            type="button"
                            data-testid={`inspector-grip-alt-voicing-${idx}`}
                            onClick={() => {
                              const { notesSummary } = buildGripNotesAndSummary(
                                sol.fret,
                                sol.mechList,
                                sol.strings
                              );
                              const nextGrip: NnsStampedGrip = {
                                fret: sol.fret,
                                mechList: sol.mechList,
                                mechLabel: sol.mechLabel || (sol.mechList.length ? sol.mechList.join('+') : 'Open'),
                                strings: sol.strings,
                                stringFrets: sol.stringFrets,
                                notesSummary,
                                scale: activeGripTarget?.scale ?? 1
                              };
                              if (gripTargetOwner === 'chord' && selChord?.stampedGrip) {
                                onUpdateSelectedChord(c => ({ ...c, stampedGrip: nextGrip }));
                              } else {
                                onUpdateSelectedMeasure(m => ({ ...m, stampedGrip: nextGrip }));
                              }
                            }}
                            className="luthier-btn px-2.5 py-1 text-[11px] font-semibold"
                          >
                            Fr {sol.fret}
                            {pedalText} · Str {activeStrList}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Active Tab Frame Layer Stamping */}
              <div className="p-3 rounded-xl luthier-well space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase text-[var(--pg-accent-amber)]">
                    Active Tab Score &amp; Notation Frame Layer
                  </span>
                  <div
                    className="inline-flex rounded luthier-surface p-0.5 text-[10px]"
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
                        className={`px-2 py-0.5 rounded font-bold cursor-pointer ${
                          (selMeasure.stampedLayerMode || stampLayerMode) === m.id
                            ? 'luthier-btn-brass'
                            : 'text-[var(--pg-text-secondary)] hover:text-white'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onStampTabToMeasureFrame(stampLayerMode)}
                  className="luthier-btn w-full min-h-[34px] px-2.5 py-1 font-bold text-[11px] text-[var(--pg-accent-amber)]"
                >
                  + Stamp Active Tab Score ({stampLayerMode.toUpperCase()})
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DECK 4: HARMONY & CADENCE ASSISTANT */}
      {activeDeck === 'deck3_harmony' && (
        <div className="p-3.5 space-y-3" data-testid="studio-deck-3-panel">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {[
              { title: 'Diatonic Resolutions', items: primarySugs, accent: 'var(--pg-accent-sage)' },
              { title: 'Secondary Dominants (V7/X)', items: secondarySugs, accent: 'var(--pg-accent-amber)' },
              { title: 'Borrowed & Modal Interchange', items: borrowedSugs, accent: '#b794f4' }
            ].map(group => (
              <div
                key={group.title}
                className="p-2.5 rounded-xl luthier-well space-y-2"
                style={{ borderTop: `2px solid ${group.accent}` }}
              >
                <div className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--pg-text-secondary)]">
                  {group.title}
                </div>
                <div className="space-y-1.5">
                  {group.items.map(sug => {
                    const sMeta = getChromaticDegreeMeta(sug.degree, sug.quality);
                    return (
                      <div
                        key={sug.id}
                        className="p-2 rounded-lg luthier-surface space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-1 flex-wrap">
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
                              className="luthier-btn-brass px-2 py-0.5 text-[10px]"
                            >
                              Replace
                            </button>
                            <button
                              type="button"
                              onClick={() => onApplyChordSuggestion(sug, 'split')}
                              className="luthier-btn px-2 py-0.5 text-[10px]"
                            >
                              +Split
                            </button>
                            <button
                              type="button"
                              onClick={() => onApplyChordSuggestion(sug, 'next_measure')}
                              className="luthier-btn px-2 py-0.5 text-[10px]"
                            >
                              → Next
                            </button>
                          </div>
                        </div>
                        <div className="text-[10px] text-[var(--pg-text-secondary)]">{sug.reason}</div>
                        <div className="text-[10px] text-[var(--pg-accent-sage)] font-semibold">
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
          <div className="pt-2 border-t flex flex-wrap items-center gap-1.5" style={{ borderColor: 'var(--pg-border)' }}>
            <span className="text-[10px] font-bold uppercase text-[var(--pg-accent-amber)] mr-1">
              4-Bar Row Cadence Macros:
            </span>
            {CADENCE_MACROS.map(macro => (
              <button
                key={macro.id}
                type="button"
                onClick={() => onApplyCadenceMacroToRow(macro)}
                className="luthier-btn min-h-[34px] px-2.5 py-1 text-[11px]"
                title={macro.subtitle}
              >
                {macro.name}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
