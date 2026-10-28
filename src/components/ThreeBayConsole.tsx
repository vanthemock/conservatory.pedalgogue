import React from 'react';
import { Sliders, ChevronDown, ChevronUp, Info } from 'lucide-react';
import { NeckType, ScaleView, WorkstationMode } from '../types/pedalSteel';
import {
  CHROMATIC_SMART,
  CHORD_TYPES,
  CHORD_FORMULAS,
  SCALE_TYPES,
  FUNCTION_NAMES,
  Scale,
  Note,
  PedalSteelGuitar,
  getSmartKeySignatureMeta,
  normalizeSmartKeyRoot
} from '../utils/musicTheory';
import { COPEDENT_PRESETS } from '../constants/copedents';
import { ConsoleLayoutMode } from '../utils/workspaceUxEngine';
import { soundEngine } from '../services/soundEngine';

interface ThreeBayConsoleProps {
  currentNeck: NeckType;
  psg: PedalSteelGuitar;
  activeMode: WorkstationMode;
  rootNote: string;
  onRootNoteChange: (r: string) => void;
  chordType: string;
  onChordTypeChange: (t: string) => void;
  scaleType: string;
  onScaleTypeChange: (s: string) => void;
  scaleView: ScaleView;
  onScaleViewChange: (v: ScaleView) => void;
  harmonizedStrings: string;
  onHarmonizedStringsChange: (hs: string) => void;
  bassFilter: string;
  onBassFilterChange: (b: string) => void;
  includeSlants: boolean;
  onToggleSlants: (sl: boolean) => void;
  maxSlantSpan: number;
  onMaxSlantSpanChange: (span: number) => void;
  isReverseLookup: boolean;
  onToggleReverseLookup: () => void;
  activePresetKey: string;
  onSelectPresetKey: (key: string) => void;
  onPedalToggle: (mech: string) => void;
  onReleaseAllMechs: () => void;
  bendGlissando: boolean;
  onToggleGlissando: () => void;
  useJustIntonation: boolean;
  onToggleJustIntonation: () => void;
  isMobileMode: boolean;
  mobileActiveBay: '1' | '2' | '3' | 'none';
  onMobileActiveBayChange: (bay: '1' | '2' | '3' | 'none') => void;
  activeToneTypes: string[];
  activeChordSymbol?: string;
  isConsoleCompact?: boolean;
  onToggleConsoleCompact?: () => void;
  consoleLayoutMode?: ConsoleLayoutMode;
  onConsoleLayoutModeChange?: (mode: ConsoleLayoutMode) => void;
  highlightedFret?: number;
  sectionFilter?: 'target_harmony_only' | 'roles_tuning_only' | 'all';
  defaultRolesCollapsed?: boolean;
}

const QUICK_CHORD_PILLS: { id: string; label: string; formula: string; tip: string }[] = [
  { id: 'M', label: 'Maj', formula: '1 - 3 - 5', tip: 'Major Triad (Formula: 1 - 3 - 5 · Root, Major 3rd, Perfect 5th)' },
  { id: 'm', label: 'Min', formula: '1 - b3 - 5', tip: 'Minor Triad (Formula: 1 - b3 - 5 · Root, Minor 3rd, Perfect 5th)' },
  { id: 'dom7', label: '7', formula: '1 - 3 - 5 - b7', tip: 'Dominant 7th (Formula: 1 - 3 - 5 - b7 · Root, Major 3rd, Perfect 5th, Minor 7th)' },
  { id: 'M7', label: 'Maj7', formula: '1 - 3 - 5 - 7', tip: 'Major 7th (Formula: 1 - 3 - 5 - 7 · Root, Major 3rd, Perfect 5th, Major 7th)' },
  { id: 'm7', label: 'm7', formula: '1 - b3 - 5 - b7', tip: 'Minor 7th (Formula: 1 - b3 - 5 - b7 · Root, Minor 3rd, Perfect 5th, Minor 7th)' },
  { id: '6', label: '6', formula: '1 - 3 - 5 - 6', tip: 'Major 6th (Formula: 1 - 3 - 5 - 6 · Root, Major 3rd, Perfect 5th, Major 6th — Classic C6 & Western Swing tonic)' },
  { id: 'dom9', label: '9', formula: '1 - 3 - 5 - b7 - 9', tip: 'Dominant 9th (Formula: 1 - 3 - 5 - b7 - 9 · Root, Major 3rd, Perfect 5th, Minor 7th, Major 9th)' },
  { id: 'm7b5', label: 'm7b5', formula: '1 - b3 - b5 - b7', tip: 'Half-Diminished / Minor 7th Flat-5 (Formula: 1 - b3 - b5 - b7 · Root, Minor 3rd, Diminished 5th, Minor 7th)' }
];

const INVERSION_PILLS: { id: string; label: string; tip: string }[] = [
  { id: 'any', label: 'Any Bass', tip: 'Allow any chord tone in the lowest bass voice' },
  { id: 'R', label: 'Root', tip: 'Root Position: Lowest sounding string must be the Root (R)' },
  { id: '3', label: '1st Inv', tip: '1st Inversion: Lowest sounding string must be the 3rd (M3 or m3)' },
  { id: '5', label: '2nd Inv', tip: '2nd Inversion: Lowest sounding string must be the 5th (P5, d5, or A5)' },
  { id: '7', label: '3rd Inv', tip: '3rd Inversion: Lowest sounding string must be the 7th or 6th' }
];

export const ThreeBayConsole: React.FC<ThreeBayConsoleProps> = ({
  currentNeck,
  psg,
  activeMode,
  rootNote,
  onRootNoteChange,
  chordType,
  onChordTypeChange,
  scaleType,
  onScaleTypeChange,
  scaleView,
  onScaleViewChange,
  harmonizedStrings,
  onHarmonizedStringsChange,
  bassFilter,
  onBassFilterChange,
  includeSlants,
  onToggleSlants,
  maxSlantSpan,
  onMaxSlantSpanChange,
  isReverseLookup,
  onToggleReverseLookup,
  activePresetKey,
  onSelectPresetKey,
  onReleaseAllMechs,
  bendGlissando,
  onToggleGlissando,
  useJustIntonation,
  onToggleJustIntonation,
  isMobileMode,
  mobileActiveBay,
  onMobileActiveBayChange,
  activeToneTypes,
  activeChordSymbol,
  consoleLayoutMode = 'two_bay',
  onConsoleLayoutModeChange,
  highlightedFret = 0,
  sectionFilter = 'all',
  defaultRolesCollapsed = true
}) => {
  const [isRolesDrawerCollapsed, setIsRolesDrawerCollapsed] = React.useState<boolean>(defaultRolesCollapsed);
  const [showJargonGlossary, setShowJargonGlossary] = React.useState<boolean>(false);

  const isScaleMode = activeMode === 'scale';
  const isGripMode = activeMode === 'gripanalyzer';
  const isProgressionMode = activeMode === 'progression';
  const isChartMode = activeMode === 'nnschart';
  const isTabMode = activeMode === 'tabwriter';
  const isRightHandMode = activeMode === 'righthand';

  const activeMechs = Object.keys(psg.actuated).filter(m => psg.actuated[m]);
  const engagedLabel = activeMechs.length > 0 ? activeMechs.join(' + ') : 'Open (No Pedals)';
  const fretNotes = psg.getNotesAt(highlightedFret);
  const pulledStringEntries = fretNotes
    .map((d, sIdx) => ({
      sIdx,
      delta: d.delta,
      openNote: d.openFretNote?.getName() || psg.notes[sIdx]?.replace(/\d+$/, '') || '',
      soundingNote: d.note?.getName() || ''
    }))
    .filter(item => item.delta !== 0);

  if (consoleLayoutMode === 'hidden' && sectionFilter === 'all') {
    return (
      <div
        className="console-unit px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 font-mono text-xs"
        data-testid="console-hidden-bar"
      >
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-console font-bold text-amber-400">Console Minimized</span>
          <span className="text-slate-400">·</span>
          <span className="font-bold text-white">
            {isScaleMode ? `${rootNote} ${scaleType}` : activeChordSymbol || `${rootNote} ${chordType}`}
          </span>
          <span className="text-slate-400">·</span>
          <span className="text-sky-300 font-bold">{engagedLabel}</span>
        </div>
        {onConsoleLayoutModeChange && (
          <button
            type="button"
            onClick={() => onConsoleLayoutModeChange('two_bay')}
            className="px-2.5 py-1 rounded bg-sky-600 hover:bg-sky-500 text-white font-bold cursor-pointer"
          >
            Show Harmony Console
          </button>
        )}
      </div>
    );
  }

  const activeQualityFormula = React.useMemo(() => {
    const q = QUICK_CHORD_PILLS.find(p => p.id === chordType);
    if (q) return q.formula;
    return CHORD_FORMULAS[chordType]?.formula || '';
  }, [chordType]);

  const [longPressFormula, setLongPressFormula] = React.useState<string | null>(null);
  const longPressTimerRef = React.useRef<number | null>(null);

  const handleTouchFormulaStart = (formulaText: string) => {
    if (longPressTimerRef.current) window.clearTimeout(longPressTimerRef.current);
    longPressTimerRef.current = window.setTimeout(() => {
      setLongPressFormula(formulaText);
    }, 300);
  };

  const handleTouchFormulaEnd = () => {
    if (longPressTimerRef.current) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  React.useEffect(() => {
    if (activeMode === 'righthand' || activeMode === 'quiz') {
      setIsRolesDrawerCollapsed(true);
    }
  }, [activeMode]);

  // Render Target Harmony & Scale Command Bar (Placed ABOVE the Fretboard)
  const renderTargetHarmonyBar = () => (
    <section
      className="console-unit p-3 space-y-2.5 border-sky-500/30 shadow-md"
      aria-label="Target Chord and Scale Command Bar"
      data-testid="target-harmony-command-bar"
    >
      {/* Row 1: Target Harmony Header + Smart Key Signature Root Selector + Quick Chord/Scale Pills + Full Dropdown */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        {/* Left: Target Badge + Smart Key Signature Selector */}
        <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
          {(() => {
            const keyMeta = getSmartKeySignatureMeta(rootNote, isScaleMode ? scaleType : chordType);
            const displayRoot = normalizeSmartKeyRoot(rootNote);
            return (
              <div className="inline-flex items-center gap-1.5">
                <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/40 font-console font-extrabold text-xs text-amber-300">
                  {isScaleMode ? `${displayRoot} ${scaleType}` : activeChordSymbol || `${displayRoot} ${chordType}`}
                </span>
                <span
                  data-testid="smart-key-signature-badge"
                  title={`${keyMeta.description} · Note names across the neck and cards are automatically spelled with ${keyMeta.preferFlats ? 'flats (b)' : 'sharps (#)'}`}
                  className={`px-2 py-0.5 rounded border font-mono text-[10px] font-extrabold tracking-wide whitespace-nowrap ${
                    keyMeta.preferFlats
                      ? 'bg-indigo-500/20 border-indigo-400/50 text-indigo-200'
                      : 'bg-sky-500/15 border-sky-400/40 text-sky-300'
                  }`}
                >
                  {keyMeta.signatureBadge} · {keyMeta.preferFlats ? 'b' : '#'}
                </span>
                {longPressFormula && (
                  <button
                    type="button"
                    data-testid="mobile-formula-micro-pill"
                    onClick={() => setLongPressFormula(null)}
                    className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 font-mono text-[10px] font-extrabold shadow-md cursor-pointer"
                  >
                    {longPressFormula} ✕
                  </button>
                )}
              </div>
            );
          })()}

          {/* 12 Smart Key Signature Root Pitch Buttons (6x2 touch grid on mobile, inline strip on desktop) */}
          <div
            id="rootNoteGrid"
            className="grid grid-cols-6 sm:inline-flex items-center gap-1 sm:gap-0.5 bg-slate-950/90 p-1 rounded-lg border border-slate-800 max-w-full w-full sm:w-auto"
            role="group"
            aria-label="Key Signature and Root Pitch Selector"
          >
            <span className="text-[10px] font-mono uppercase text-slate-400 font-bold px-1.5 select-none hidden sm:inline">
              Key / Root:
            </span>
            {CHROMATIC_SMART.map(r => {
              const rMeta = getSmartKeySignatureMeta(r);
              const isSelectedRoot = Note.pitchClassFromName(rootNote) === Note.pitchClassFromName(r);
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => onRootNoteChange(r)}
                  data-testid={`root-note-btn-${r}`}
                  title={`${rMeta.description}`}
                  className={`min-h-[42px] sm:min-h-0 px-2 py-1 rounded text-xs font-mono font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 flex items-center justify-center ${
                    isSelectedRoot
                      ? 'bg-sky-500 text-slate-950 shadow-xs sm:scale-105'
                      : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800/80'
                  }`}
                >
                  <span>{r}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Quick Chord Qualities OR Scale Selector */}
        <div className="flex items-center gap-2 flex-wrap flex-1 justify-end w-full sm:w-auto">
          {!isScaleMode ? (
            <>
              <div
                id="quickChordPills"
                className="grid grid-cols-4 sm:inline-flex items-center gap-1 bg-slate-950/90 p-1 rounded-lg border border-slate-800 w-full sm:w-auto"
                role="group"
                aria-label="Quick Chord Quality Selector"
              >
                <span className="text-[10px] font-mono uppercase text-slate-400 font-bold px-1.5 select-none hidden xl:inline">
                  Quality:
                </span>
                {QUICK_CHORD_PILLS.map(q => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => onChordTypeChange(q.id)}
                    onTouchStart={() => handleTouchFormulaStart(`${q.label} · ${q.formula}`)}
                    onTouchEnd={handleTouchFormulaEnd}
                    onTouchCancel={handleTouchFormulaEnd}
                    data-testid={`quick-quality-btn-${q.id}`}
                    data-formula-tooltip={`${q.label} · ${q.formula}`}
                    aria-label={`${q.label} (${q.formula})`}
                    title={`${q.tip} (${q.formula})`}
                    className={`min-h-[42px] sm:min-h-0 px-2.5 py-1 rounded text-xs font-mono font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center justify-center ${
                      chordType === q.id
                        ? 'bg-amber-500 text-slate-950 shadow-xs'
                        : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800'
                    }`}
                  >
                    <span>{q.label}</span>
                  </button>
                ))}
              </div>

              <div
                data-formula-tooltip={activeQualityFormula ? `${chordType} · ${activeQualityFormula}` : undefined}
                className="inline-flex w-full sm:w-auto"
              >
                <select
                  value={chordType}
                  onChange={e => onChordTypeChange(e.target.value)}
                  aria-label="All 30 Chord Types"
                  data-testid="all-chord-types-select"
                  title={`Browse all 30 supported chord qualities (${activeQualityFormula})`}
                  className="min-h-[42px] sm:min-h-0 w-full sm:w-auto py-1 px-2.5 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono text-slate-100 cursor-pointer"
                >
                  {Object.entries(CHORD_TYPES).map(([k, v]) => {
                    const formulaStr = CHORD_FORMULAS[k]?.formula || '';
                    return (
                      <option key={k} value={k}>
                        {rootNote} {v.name} ({k}){formulaStr ? ` — ${formulaStr}` : ''}
                      </option>
                    );
                  })}
                </select>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2 flex-wrap">
              <div className="inline-flex items-center gap-1.5">
                <label className="text-[10px] font-mono uppercase text-slate-400 font-bold">
                  Scale / Mode:
                </label>
                <select
                  value={scaleType}
                  onChange={e => onScaleTypeChange(e.target.value)}
                  data-testid="scale-type-select"
                  className="py-1 px-2.5 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono text-slate-100 cursor-pointer"
                >
                  {Object.entries(SCALE_TYPES).map(([k, v]) => (
                    <option key={k} value={k}>
                      {rootNote} {v.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Scale View Selector with clear human-readable labels */}
              <div
                className="inline-flex flex-wrap rounded-lg bg-slate-950 p-0.5 border border-slate-800 text-xs font-mono max-w-full"
                role="group"
                aria-label="Scale Mapping Mode"
              >
                <button
                  type="button"
                  onClick={() => onScaleViewChange('pockets')}
                  title="5-Fret Stationary Box Pockets: Play the entire scale within a 5-fret reach without sliding the bar"
                  className={`px-2.5 py-1 rounded font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                    scaleView === 'pockets' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  5-Fret Pockets
                </button>
                <button
                  type="button"
                  onClick={() => onScaleViewChange('harmonized')}
                  title="Harmonized Dyad & Triad Pathways: Two- and three-string harmonized scale runs across the neck"
                  className={`px-2.5 py-1 rounded font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                    scaleView === 'harmonized' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Harmonized Pairs
                </button>
                <button
                  type="button"
                  onClick={() => onScaleViewChange('single')}
                  title="Single-Note Full Neck View: Highlight every scale degree across all strings and frets"
                  className={`px-2.5 py-1 rounded font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                    scaleView === 'single' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Full Neck
                </button>
              </div>

              {/* Play Scale Audition Button */}
              <button
                type="button"
                data-testid="play-scale-up-down-btn"
                onClick={() => {
                  soundEngine.init();
                  soundEngine.stopAllVoices();
                  const sc = new Scale(rootNote, scaleType);
                  const rootMidi = 60 + Note.pitchClassFromName(rootNote);
                  const semitoneOffsets = sc.tones.map(t => {
                    const diff = (t.note.getPitchClass() - sc.rootNote.getPitchClass() + 12) % 12;
                    return diff;
                  }).sort((a, b) => a - b);
                  const ascMidis = [...semitoneOffsets.map(semi => rootMidi + semi), rootMidi + 12];
                  const descMidis = [...ascMidis].slice(0, -1).reverse();
                  const fullRun = [...ascMidis, ...descMidis];
                  fullRun.forEach((m, idx) => {
                    soundEngine.playNote(new Note(m), {
                      delay: idx * 0.2,
                      duration: 0.24
                    });
                  });
                }}
                title={`Audition ${rootNote} ${scaleType} ascending and descending (Up/Down)`}
                className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 border border-emerald-400 text-white text-xs font-mono font-bold cursor-pointer whitespace-nowrap shrink-0 shadow-xs"
              >
                ▶ Play Scale
              </button>

              {scaleView === 'harmonized' && (
                <select
                  value={harmonizedStrings}
                  onChange={e => onHarmonizedStringsChange(e.target.value)}
                  aria-label="Target String Pair or Triad"
                  title="Select which strings to harmonize up and down the neck"
                  className="py-1 px-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono text-amber-300 cursor-pointer"
                >
                  <optgroup label="2-String Dyads">
                    <option value="1,2">Strings 1 &amp; 2</option>
                    <option value="2,4">Strings 2 &amp; 4</option>
                    <option value="3,4">Strings 3 &amp; 4</option>
                    <option value="3,5">Strings 3 &amp; 5 (Classic E9 3rds/6ths)</option>
                    <option value="4,5">Strings 4 &amp; 5 (A+B Pedal Track)</option>
                    <option value="5,6">Strings 5 &amp; 6 (B+C / P5+P6 Track)</option>
                    <option value="5,8">Strings 5 &amp; 8 (Wide 6ths)</option>
                    <option value="6,8">Strings 6 &amp; 8 (Lower Dyad Track)</option>
                    <option value="8,10">Strings 8 &amp; 10 (Low Bass Dyads)</option>
                  </optgroup>
                  <optgroup label="3-String Triads">
                    <option value="3,4,5">Strings 3, 4 &amp; 5 (Upper Triad)</option>
                    <option value="4,5,6">Strings 4, 5 &amp; 6 (Core Pedal Triad)</option>
                    <option value="5,6,8">Strings 5, 6 &amp; 8 (Mid-Register Triad)</option>
                    <option value="6,8,10">Strings 6, 8 &amp; 10 (Lower Grip Triad)</option>
                  </optgroup>
                </select>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Row 2 (Chords Mode, hidden in Grip Lab): Inversion Filter + Bar Slants + Fret Lookup */}
      {!isScaleMode && !isGripMode && (
        <div className="pt-2 border-t border-slate-800/70 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
          <div className="flex items-center gap-2 flex-wrap min-w-0 max-w-full">
            {/* Inversion Pills */}
            <div
              className="inline-flex flex-wrap items-center gap-0.5 bg-slate-950 p-0.5 rounded-lg border border-slate-800 max-w-full"
              role="group"
              aria-label="Chord Inversion Filter"
            >
              <span className="text-[10px] uppercase text-slate-400 font-bold px-1.5 select-none">
                Inversion:
              </span>
              {INVERSION_PILLS.map(inv => (
                <button
                  key={inv.id}
                  type="button"
                  onClick={() => onBassFilterChange(inv.id)}
                  title={inv.tip}
                  className={`px-2 py-0.5 rounded text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    bassFilter === inv.id
                      ? 'bg-sky-600 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {inv.label}
                </button>
              ))}
            </div>

            {/* Bar Slants Stateful Pill Switch */}
            <div className="inline-flex items-center gap-1 bg-slate-950 p-0.5 rounded-lg border border-slate-800">
              <button
                type="button"
                role="switch"
                aria-checked={includeSlants}
                data-testid="toggle-bar-slants-switch"
                onClick={() => onToggleSlants(!includeSlants)}
                title="Include forward and reverse bar slants (angling the steel bar across adjacent frets) when searching for chord grips"
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  includeSlants
                    ? 'bg-purple-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`inline-block w-2 h-2 rounded-full transition-colors ${
                    includeSlants ? 'bg-white shadow-[0_0_6px_#fff]' : 'bg-slate-600'
                  }`}
                />
                <span>Bar Slants</span>
              </button>
              {includeSlants && (
                <select
                  value={maxSlantSpan}
                  onChange={e => onMaxSlantSpanChange(parseInt(e.target.value, 10))}
                  className="bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-[11px] text-purple-300 cursor-pointer"
                  aria-label="Maximum Bar Slant Fret Span"
                  title="Maximum fret distance spanned by an angled bar slant"
                >
                  <option value={1}>±1 Fret Span</option>
                  <option value={2}>±2 Fret Span</option>
                </select>
              )}
            </div>

            {/* Fret Lookup Stateful Pill Switch + Inline ? Tooltip Badge */}
            <div className="inline-flex items-center gap-1 bg-slate-950 p-0.5 rounded-lg border border-slate-800">
              <button
                type="button"
                role="switch"
                aria-checked={isReverseLookup}
                data-testid="toggle-reverse-fret-scan-switch"
                onClick={onToggleReverseLookup}
                title="Scans the currently highlighted fret and lists all playable chords matching your engaged pedals/levers."
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isReverseLookup
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`inline-block w-2 h-2 rounded-full transition-colors ${
                    isReverseLookup ? 'bg-slate-950' : 'bg-slate-600'
                  }`}
                />
                <span>{isReverseLookup ? `Fret Lookup (F${highlightedFret})` : 'Fret Lookup'}</span>
              </button>
              <span
                data-testid="reverse-fret-scan-tooltip-badge"
                title="Scans the currently highlighted fret and lists all playable chords matching your engaged pedals/levers."
                className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-[10px] font-extrabold text-sky-300 cursor-help select-none"
              >
                ?
              </span>
            </div>
          </div>
        </div>
      )}
    </section>
  );

  // Render Interval Roles, Active String Pulls & Tuning Reference Drawer (Placed BELOW the Pedal Bay)
  const renderRolesAndTuningDrawer = () => (
    <section
      className="console-unit overflow-hidden"
      aria-label="Interval Roles, String Pulls and Tuning Reference"
      data-testid="roles-pulls-tuning-drawer"
    >
      {/* Collapsible Header Bar */}
      <div className="px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 bg-slate-950/70">
        <button
          type="button"
          onClick={() => setIsRolesDrawerCollapsed(prev => !prev)}
          data-testid="toggle-roles-tuning-drawer-btn"
          aria-expanded={!isRolesDrawerCollapsed}
          className="flex items-center gap-2 text-left cursor-pointer group"
        >
          <span className="text-xs font-console font-bold text-emerald-400 tracking-wide group-hover:underline">
            Roles &amp; Tuning
          </span>
          <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-[10.5px] font-mono text-slate-300">
            {activeToneTypes.length} Interval Roles ·{' '}
            {pulledStringEntries.length > 0
              ? `${pulledStringEntries.length} Active Pull${pulledStringEntries.length === 1 ? '' : 's'}`
              : 'All Pedals Up'}
          </span>
          <span className="inline-flex items-center justify-center p-1 rounded bg-slate-900 border border-slate-700 text-sky-300 group-hover:text-white">
            {isRolesDrawerCollapsed ? (
              <ChevronDown className="w-3 h-3" />
            ) : (
              <ChevronUp className="w-3 h-3" />
            )}
          </span>
        </button>

        {/* Always-Visible Quick Audio & Temperament Pills with Full Human-Readable Tooltips */}
        <div className="flex items-center gap-1.5 flex-wrap font-mono text-[11px]">
          <button
            type="button"
            onClick={onToggleGlissando}
            title="Pedal Pitch-Bend Glissando: When ON, pressing a pedal or knee lever produces an audible smooth pitch slide into the target note"
            className={`px-2.5 py-0.5 rounded border font-bold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
              bendGlissando
                ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
            }`}
          >
            Gliss
          </button>
          <button
            type="button"
            onClick={onToggleJustIntonation}
            title={
              useJustIntonation
                ? 'Just Intonation (JI Sweetened): Applies authentic pedal steel cabinet-drop and sweetened Major 3rd / Perfect 5th cent offsets for beatless country/swing chords'
                : 'Equal Temperament (ET 440 Hz): Standard 12-tone equal temperament tuning matching piano and guitar'
            }
            className={`px-2.5 py-0.5 rounded border font-bold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
              useJustIntonation
                ? 'bg-amber-500 text-slate-950 border-amber-400'
                : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
            }`}
          >
            {useJustIntonation ? 'JI Sweetened' : 'ET 440 Hz'}
          </button>
          <button
            type="button"
            onClick={() => {
              setIsRolesDrawerCollapsed(false);
              setShowJargonGlossary(prev => !prev);
            }}
            data-testid="toggle-jargon-glossary-btn"
            title="View plain-English explanations for LKL, LKV, LKR, RKL, RKR, Half-Stops, and Pedal Steel terminology"
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border font-bold cursor-pointer whitespace-nowrap shrink-0 ${
              showJargonGlossary
                ? 'bg-sky-600 text-white border-sky-400'
                : 'bg-slate-900 text-sky-300 border-slate-800 hover:border-slate-700'
            }`}
          >
            <Info className="w-3 h-3" />
            <span>Glossary</span>
          </button>
        </div>
      </div>

      {/* Expandable Body */}
      {!isRolesDrawerCollapsed && (
        <div className="p-3 border-t border-slate-800/80 space-y-3 text-xs font-mono">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {/* Left Column: Harmonic Interval Roles Color Legend */}
            <div className="p-2.5 rounded-lg bg-slate-950/90 border border-slate-800/80 space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Harmonic Interval Roles on Fretboard ({activeChordSymbol || `${rootNote} ${isScaleMode ? scaleType : chordType}`}):
              </div>
              <div className="flex flex-wrap gap-1.5">
                {activeToneTypes.map(role => (
                  <span
                    key={role}
                    title={`Interval Role ${role}: ${FUNCTION_NAMES[role] || role}`}
                    className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold ${role} whitespace-nowrap`}
                  >
                    {role} = {FUNCTION_NAMES[role] || role}
                  </span>
                ))}
              </div>
            </div>

            {/* Right Column: Active String Pulls at Highlighted Fret */}
            <div className="p-2.5 rounded-lg bg-slate-950/90 border border-slate-800/80 space-y-1.5 tabular-nums">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Active String Pulls @ Fret {highlightedFret} ({engagedLabel}):
                </span>
                {pulledStringEntries.length > 0 && (
                  <button
                    type="button"
                    onClick={onReleaseAllMechs}
                    className="text-[10px] text-amber-300 hover:underline cursor-pointer"
                  >
                    Release All Pedals
                  </button>
                )}
              </div>
              {pulledStringEntries.length === 0 ? (
                <div className="text-[11px] text-slate-400">
                  No strings currently pulled. Click any Floor Pedal (P1–P8 / A–C) or Knee Lever (LKL–RKR) in the bay above to bend pitches in real time.
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {pulledStringEntries.map(p => (
                    <span
                      key={p.sIdx}
                      className={`px-2 py-0.5 rounded text-[11px] font-bold border whitespace-nowrap ${
                        p.delta > 0
                          ? 'bg-amber-500/20 text-amber-300 border-amber-400/50'
                          : 'bg-sky-500/20 text-sky-300 border-sky-400/50'
                      }`}
                      title={`String ${p.sIdx + 1}: Pulled ${p.delta > 0 ? `+${p.delta}` : p.delta} semitone(s) from ${p.openNote} to ${p.soundingNote}`}
                    >
                      S{p.sIdx + 1}: {p.openNote}→{p.soundingNote} ({p.delta > 0 ? `+${p.delta}` : p.delta}st)
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Inline Pedal Steel Mechanical Jargon Glossary */}
          {showJargonGlossary && (
            <div
              data-testid="jargon-glossary-panel"
              className="p-3 rounded-lg bg-slate-950 border border-sky-500/40 space-y-2 text-[11px]"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                <span className="font-console font-bold text-sky-300">
                  Pedal Steel Mechanical &amp; Tuning Quick Reference
                </span>
                <button
                  type="button"
                  onClick={() => setShowJargonGlossary(false)}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  Close
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-slate-300">
                <div className="space-y-1">
                  <div className="font-bold text-amber-300">Left Knee Levers</div>
                  <div><strong className="text-white">LKL</strong>: Left Knee Moving Left (E9: raises F# strings 4 &amp; 8 to G)</div>
                  <div><strong className="text-white">LKV</strong>: Left Knee Vertical / Upward (E9: lowers B strings 5 &amp; 10 to Bb)</div>
                  <div><strong className="text-white">LKR</strong>: Left Knee Moving Right (E9: lowers E strings 4 &amp; 8 to Eb)</div>
                </div>
                <div className="space-y-1">
                  <div className="font-bold text-amber-300">Right Knee Levers &amp; Stops</div>
                  <div><strong className="text-white">RKL</strong>: Right Knee Moving Left (E9: raises F# string 1/2 to G/G#)</div>
                  <div><strong className="text-white">RKR</strong>: Right Knee Moving Right (E9: lowers D# string 2 to D/C# with ½ stop)</div>
                  <div><strong className="text-white">½ (Half-Stop)</strong>: Physical feel-stop halfway through lever/pedal travel</div>
                </div>
                <div className="space-y-1">
                  <div className="font-bold text-amber-300">Tuning &amp; Voicing Terms</div>
                  <div><strong className="text-white">ET 440 Hz</strong>: Standard Equal Temperament (matches keyboards/fretted guitars)</div>
                  <div><strong className="text-white">JI Sweetened</strong>: Pure Just Intonation intervals (sweetens Major 3rds -14¢)</div>
                  <div><strong className="text-white">Bar Slant</strong>: Angling the steel bar across adjacent frets for split intervals</div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );

  const renderMobileCopedentAndPullsBay = () => {
    const neckPresets = Object.entries(COPEDENT_PRESETS).filter(([, p]) => p.neck === currentNeck);
    return (
      <section
        className="console-unit p-3 space-y-2.5 border-amber-500/30 shadow-md font-mono text-xs"
        aria-label="Copedent Preset and Active Pulls Bay"
        data-testid="mobile-copedent-pulls-bay"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <label className="text-[10px] font-bold uppercase text-amber-300">
              Copedent Preset:
            </label>
            <select
              value={activePresetKey}
              onChange={e => onSelectPresetKey(e.target.value)}
              className="py-1 px-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 cursor-pointer"
            >
              {neckPresets.map(([k, p]) => (
                <option key={k} value={k}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
          {pulledStringEntries.length > 0 && (
            <button
              type="button"
              onClick={onReleaseAllMechs}
              className="px-2.5 py-1 rounded bg-rose-950/70 border border-rose-500/50 text-rose-200 font-bold text-[11px] cursor-pointer"
            >
              Release All ({pulledStringEntries.length})
            </button>
          )}
        </div>
        <div className="p-2 rounded-lg bg-slate-950/90 border border-slate-800 space-y-1">
          <div className="text-[10px] uppercase font-bold text-slate-400">
            Active Pulls @ Fret {highlightedFret} ({engagedLabel}):
          </div>
          {pulledStringEntries.length === 0 ? (
            <div className="text-[11px] text-slate-400">
              No strings pulled. Use the bottom Thumb Pedal Dock to engage pedals &amp; knee levers.
            </div>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {pulledStringEntries.map(p => (
                <span
                  key={p.sIdx}
                  className={`px-2 py-0.5 rounded text-[11px] font-bold border whitespace-nowrap ${
                    p.delta > 0
                      ? 'bg-amber-500/20 text-amber-300 border-amber-400/50'
                      : 'bg-sky-500/20 text-sky-300 border-sky-400/50'
                  }`}
                >
                  S{p.sIdx + 1}: {p.openNote}→{p.soundingNote} ({p.delta > 0 ? `+${p.delta}` : p.delta}st)
                </span>
              ))}
            </div>
          )}
        </div>
      </section>
    );
  };

  if (isMobileMode) {
    if (
      sectionFilter === 'roles_tuning_only' ||
      activeMode === 'nnschart' ||
      activeMode === 'righthand'
    ) {
      return null;
    }
    const effectiveBay = mobileActiveBay;
    const toggleBay = (bay: '1' | '2' | '3') => {
      onMobileActiveBayChange(effectiveBay === bay ? 'none' : bay);
    };
    return (
      <div className="space-y-1.5" data-testid="mobile-three-bay-drawer-bar">
        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-950/95 border border-slate-800 font-mono text-[10.5px]">
          <button
            type="button"
            data-testid="mobile-bay-tab-1"
            onClick={() => toggleBay('1')}
            className={`min-h-[34px] px-2 py-1 rounded-lg font-bold transition-colors cursor-pointer truncate ${
              effectiveBay === '1'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'bg-slate-900/70 text-slate-300 hover:text-white'
            }`}
          >
            1. Harmony &amp; Root {effectiveBay === '1' ? '▴' : '▾'}
          </button>
          <button
            type="button"
            data-testid="mobile-bay-tab-2"
            onClick={() => toggleBay('2')}
            className={`min-h-[34px] px-2 py-1 rounded-lg font-bold transition-colors cursor-pointer truncate ${
              effectiveBay === '2'
                ? 'bg-amber-500 text-slate-950 shadow-xs'
                : 'bg-slate-900/70 text-slate-300 hover:text-white'
            }`}
          >
            2. Copedent ({activeMechs.length}) {effectiveBay === '2' ? '▴' : '▾'}
          </button>
          <button
            type="button"
            data-testid="mobile-bay-tab-3"
            onClick={() => toggleBay('3')}
            className={`min-h-[34px] px-2 py-1 rounded-lg font-bold transition-colors cursor-pointer truncate ${
              effectiveBay === '3'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-slate-900/70 text-slate-300 hover:text-white'
            }`}
          >
            3. Tuning &amp; Roles {effectiveBay === '3' ? '▴' : '▾'}
          </button>
        </div>

        {effectiveBay === '1' && renderTargetHarmonyBar()}
        {effectiveBay === '2' && renderMobileCopedentAndPullsBay()}
        {effectiveBay === '3' && renderRolesAndTuningDrawer()}
      </div>
    );
  }

  if (sectionFilter === 'target_harmony_only') {
    return renderTargetHarmonyBar();
  }

  if (sectionFilter === 'roles_tuning_only') {
    return renderRolesAndTuningDrawer();
  }

  return (
    <div className="space-y-2.5">
      {renderTargetHarmonyBar()}
      {renderRolesAndTuningDrawer()}
    </div>
  );
};

