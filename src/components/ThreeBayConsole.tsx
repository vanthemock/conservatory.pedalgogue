import React from 'react';
import { RotateCcw, Maximize2, Minimize2, Columns2, Columns3 } from 'lucide-react';
import { NeckType, ScaleView, WorkstationMode } from '../types/pedalSteel';
import {
  CHROMATIC_SHARP,
  FUNCTION_NAMES,
  HARMONIZED_PAIR_OPTIONS,
  PedalSteelGuitar
} from '../utils/musicTheory';
import { COPEDENT_PRESETS } from '../constants/copedents';
import { ConsoleLayoutMode } from '../utils/workspaceUxEngine';

const ALL_CHORD_TYPE_OPTIONS = [
  { group: 'Triads & Sixths', options: [
    { value: 'M', label: 'Major Triad (Maj)' },
    { value: 'm', label: 'Minor Triad (m)' },
    { value: '6', label: 'Major 6th (6)' },
    { value: 'm6', label: 'Minor 6th (m6)' },
    { value: '6/9', label: 'Six-Nine (6/9)' },
    { value: 'm6/9', label: 'Minor 6/9 (m6/9)' },
    { value: 'aug', label: 'Augmented (+)' },
    { value: 'dim', label: 'Diminished (°)' }
  ]},
  { group: 'Seventh Chords', options: [
    { value: 'dom7', label: 'Dominant 7th (7)' },
    { value: 'M7', label: 'Major 7th (Maj7)' },
    { value: 'm7', label: 'Minor 7th (m7)' },
    { value: 'm7b5', label: 'Half-Diminished (m7b5)' },
    { value: 'dim7', label: 'Diminished 7th (dim7)' },
    { value: 'm(maj7)', label: 'Minor-Major 7th (mMaj7)' },
    { value: '7sus4', label: 'Dominant 7sus4' }
  ]},
  { group: 'Extended & Altered', options: [
    { value: 'dom9', label: 'Dominant 9th (9)' },
    { value: 'maj9', label: 'Major 9th (Maj9)' },
    { value: 'm9', label: 'Minor 9th (m9)' },
    { value: 'm11', label: 'Minor 11th (m11)' },
    { value: 'dom13', label: 'Dominant 13th (13)' },
    { value: 'maj13', label: 'Major 13th (Maj13)' },
    { value: 'm13', label: 'Minor 13th (m13)' },
    { value: '13sus4', label: 'Dominant 13sus4' },
    { value: 'maj7s11', label: 'Major 7th #11 (Maj7#11)' },
    { value: 'maj7s5', label: 'Major 7th #5 (Maj7#5)' },
    { value: '7b5', label: 'Dominant 7b5' },
    { value: '7s5', label: 'Dominant 7#5' },
    { value: '7b9', label: 'Dominant 7b9' },
    { value: '7s9', label: 'Dominant 7#9' },
    { value: '7s11', label: 'Dominant 7#11' },
    { value: '7alt', label: 'Altered Dominant (7alt)' }
  ]}
];

interface ThreeBayConsoleProps {
  currentNeck: NeckType;
  psg: PedalSteelGuitar;
  activeMode: WorkstationMode;
  rootNote: string;
  onRootNoteChange: (root: string) => void;
  chordType: string;
  onChordTypeChange: (type: string) => void;
  scaleType: string;
  onScaleTypeChange: (scale: string) => void;
  scaleView: ScaleView;
  onScaleViewChange: (view: ScaleView) => void;
  harmonizedStrings: string;
  onHarmonizedStringsChange: (strings: string) => void;
  bassFilter: string;
  onBassFilterChange: (bass: string) => void;
  includeSlants: boolean;
  onToggleSlants: (include: boolean) => void;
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
  activeChordSymbol: string;
  isConsoleCompact?: boolean;
  onToggleConsoleCompact?: () => void;
  consoleLayoutMode?: ConsoleLayoutMode;
  onConsoleLayoutModeChange?: (mode: ConsoleLayoutMode) => void;
  highlightedFret?: number;
}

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
  onPedalToggle,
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
  isConsoleCompact = false,
  onToggleConsoleCompact,
  consoleLayoutMode,
  onConsoleLayoutModeChange,
  highlightedFret = 0
}) => {
  const effectiveLayoutMode: ConsoleLayoutMode =
    consoleLayoutMode || (isConsoleCompact ? 'compact' : 'three_bay');

  const isScale = activeMode === 'scale';
  const activeMechsList = Object.keys(psg.actuated).filter(m => psg.actuated[m]);

  // Compute live string pull breakdown at highlightedFret
  const livePullDetails: { sIdx: number; fromPitch: string; toPitch: string; delta: number }[] = [];
  for (let s = 0; s < psg.notes.length; s++) {
    const cellD = psg.getNoteAt(s, highlightedFret);
    if (cellD.delta !== 0 && cellD.note && cellD.openFretNote) {
      livePullDetails.push({
        sIdx: s,
        fromPitch: cellD.openFretNote.getNameWithOctave(),
        toPitch: cellD.note.getNameWithOctave(),
        delta: cellD.delta
      });
    }
  }

  const quickPills = [
    { val: 'M', label: 'Maj' }, { val: 'm', label: 'Min' },
    { val: 'dom7', label: '7' }, { val: 'M7', label: 'Maj7' },
    { val: 'm7', label: 'm7' }, { val: '6', label: '6' },
    { val: 'dom9', label: '9' }, { val: 'm7b5', label: 'm7b5' }
  ];

  const handleSetLayoutMode = (nextMode: ConsoleLayoutMode) => {
    if (onConsoleLayoutModeChange) {
      onConsoleLayoutModeChange(nextMode);
    } else if (onToggleConsoleCompact) {
      onToggleConsoleCompact();
    }
  };

  // Compact Quick-Control Ribbon Mode
  if (effectiveLayoutMode === 'compact' && !isMobileMode) {
    return (
      <section
        className="console-unit px-4 py-2.5 flex flex-wrap items-center justify-between gap-3"
        aria-label="Compact Harmony & Key Ribbon"
      >
        {/* Left: Root & Quality Quick Pickers */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-bold text-slate-400">Key:</span>
          <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-950 border border-slate-800 font-mono">
            {CHROMATIC_SHARP.map(r => (
              <button
                key={r}
                type="button"
                onClick={() => onRootNoteChange(r)}
                title={`Select ${r} as the Root Pitch / Key Center`}
                className={`px-2 py-1 rounded text-xs font-bold transition-colors cursor-pointer ${
                  rootNote === r
                    ? 'bg-sky-500 text-slate-950 font-extrabold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          {!isScale ? (
            <select
              value={chordType}
              onChange={e => onChordTypeChange(e.target.value)}
              title="Select Chord Quality (Triads, Sixths, Sevenths, Extended & Altered)"
              className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white font-mono focus:outline-none focus:border-sky-500"
              aria-label="Chord Quality"
            >
              {ALL_CHORD_TYPE_OPTIONS.map(grp => (
                <optgroup key={grp.group} label={grp.group}>
                  {grp.options.map(opt => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          ) : (
            <select
              value={scaleType}
              onChange={e => onScaleTypeChange(e.target.value)}
              title="Select Scale or Mode"
              className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white font-mono focus:outline-none focus:border-sky-500"
              aria-label="Scale Mode"
            >
              <option value="ionian">Ionian (Major)</option>
              <option value="dorian">Dorian</option>
              <option value="mixolydian">Mixolydian</option>
              <option value="aeolian">Aeolian (Minor)</option>
              <option value="majorPentatonic">Major Pentatonic</option>
              <option value="minorPentatonic">Minor Pentatonic</option>
              <option value="blues">Blues Scale</option>
              <option value="countryBlues">Country Blues</option>
            </select>
          )}
        </div>

        {/* Right: Expand Harmony & Roles Console */}
        <div className="flex items-center gap-1.5 font-mono text-xs shrink-0">
          <button
            type="button"
            onClick={() => handleSetLayoutMode('three_bay')}
            title="Expand Harmony Matrix, Inversions, Slants & String Pull Inspector"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 font-semibold text-sky-300 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>Expand Harmony &amp; Roles</span>
          </button>
        </div>
      </section>
    );
  }

  const isTwoBay = effectiveLayoutMode === 'two_bay' && !isMobileMode;

  return (
    <>
      {/* Mobile Compact Bay Switcher */}
      {isMobileMode && (
        <div className="console-unit p-1.5 font-mono text-xs">
          <div className="grid grid-cols-3 gap-1">
            <button
              type="button"
              onClick={() => onMobileActiveBayChange('1')}
              className={`py-1.5 px-2 rounded font-bold text-[11px] truncate cursor-pointer ${
                mobileActiveBay === '1' ? 'bg-sky-600 text-white shadow-xs' : 'bg-slate-800 text-slate-300'
              }`}
            >
              1. Harmony
            </button>
            <button
              type="button"
              onClick={() => onMobileActiveBayChange('3')}
              className={`py-1.5 px-2 rounded font-bold text-[11px] truncate cursor-pointer ${
                mobileActiveBay === '3' ? 'bg-sky-600 text-white shadow-xs' : 'bg-slate-800 text-slate-300'
              }`}
            >
              2. Roles/Tune
            </button>
            <button
              type="button"
              onClick={() => onMobileActiveBayChange('none')}
              className={`py-1.5 px-2 rounded font-bold text-[11px] truncate cursor-pointer ${
                mobileActiveBay === 'none' ? 'bg-amber-600 text-white shadow-xs' : 'bg-slate-900 text-slate-400'
              }`}
            >
              Hide Bays ▲
            </button>
          </div>
        </div>
      )}

      {/* Harmony & Roles Console */}
      <section
        className={`grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch ${
          isMobileMode && mobileActiveBay === 'none' ? 'hidden' : ''
        }`}
        aria-label="Harmony, Roles & Tuning Console"
      >
        {/* BAY 1: ROOT PITCH & HARMONY MATRIX */}
        <details
          open
          className={`${isTwoBay ? 'lg:col-span-12' : 'lg:col-span-7'} console-unit ${
            isMobileMode && mobileActiveBay !== '1' ? 'hidden lg:block' : ''
          }`}
        >
          <summary className="px-4 py-2.5 cursor-pointer flex items-center justify-between select-none border-b border-slate-800/80">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-console font-bold text-sky-400">
                01. Root &amp; Harmony Matrix
              </span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="font-mono font-bold text-amber-400">
                {activeChordSymbol}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {isTwoBay && (
                <div className="flex items-center gap-1.5 font-mono text-[11px]">
                  <button
                    type="button"
                    onClick={e => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleSetLayoutMode('three_bay');
                    }}
                    className="text-sky-400 hover:text-sky-300 inline-flex items-center gap-1 cursor-pointer"
                    title="Expand Roles, Live String Pulls & Temperament Bay"
                  >
                    <Columns3 className="w-3 h-3" />
                    <span>+ Roles &amp; Pulls</span>
                  </button>
                  <span aria-hidden="true" className="text-slate-700">|</span>
                  <button
                    type="button"
                    onClick={e => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleSetLayoutMode('compact');
                    }}
                    className="text-slate-400 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                    title="Collapse Console to 1-Line Compact Ribbon"
                  >
                    <Minimize2 className="w-3 h-3" />
                    <span>1-Line</span>
                  </button>
                </div>
              )}
              <span className="text-slate-500 text-[10px]">▼</span>
            </div>
          </summary>

          <div className="p-3.5 space-y-3 flex-1">
            {/* Root Note 12-Key Matrix + Reverse Fret Scan */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-300" title="Select the Root Pitch (Key Center) for chords, scales, and harmonic role colors">
                  Root Pitch
                </label>
                <div className="flex items-center gap-2" title="Reverse Fret Scan: When enabled, clicking a fret column lists all chords playable at that fret with your engaged pedals">
                  <span className="text-xs text-slate-400">Reverse Fret Scan</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isReverseLookup}
                    onClick={onToggleReverseLookup}
                    title="Toggle Reverse Fret Scan: discover every chord playable at the highlighted fret"
                    className={`relative inline-flex h-4 w-8 items-center rounded-full transition-colors cursor-pointer ${
                      isReverseLookup ? 'bg-sky-600' : 'bg-slate-700'
                    }`}
                  >
                    <span
                      className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                        isReverseLookup ? 'translate-x-4' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-6 sm:grid-cols-12 gap-1 font-mono">
                {CHROMATIC_SHARP.map(r => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => onRootNoteChange(r)}
                    title={`Set Root Pitch to ${r}`}
                    className={`py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                      rootNote === r
                        ? 'bg-sky-500 text-slate-950 font-extrabold shadow-xs'
                        : 'bg-slate-800/90 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            {/* Chord Mode Controls */}
            {!isScale ? (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                  <div className="sm:col-span-7">
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5" title="1-click buttons for the 8 most common pedal steel chord qualities">
                      Quick Qualities
                    </label>
                    <div className="grid grid-cols-4 gap-1 font-mono">
                      {quickPills.map(q => (
                        <button
                          key={q.val}
                          type="button"
                          onClick={() => onChordTypeChange(q.val)}
                          title={`Select ${q.label} chord quality`}
                          className={`py-1 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                            chordType === q.val
                              ? 'bg-sky-600 text-white shadow-xs'
                              : 'bg-slate-800/90 text-slate-400 hover:text-white'
                          }`}
                        >
                          {q.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="sm:col-span-5">
                    <label
                      htmlFor="selectChordTypeReact"
                      className="block text-xs font-semibold text-slate-300 mb-1.5"
                    >
                      All 30 Chord Types
                    </label>
                    <select
                      id="selectChordTypeReact"
                      value={chordType}
                      onChange={e => onChordTypeChange(e.target.value)}
                      title="Browse all 30 chord types including Triads, Sixths, Sevenths, Extended 9ths/11ths/13ths, and Altered Dominants"
                      className="w-full p-1.5 rounded-md bg-slate-950 border border-slate-700 text-xs text-white font-mono focus:outline-none focus:border-sky-500"
                    >
                      {ALL_CHORD_TYPE_OPTIONS.map(grp => (
                        <optgroup key={grp.group} label={grp.group}>
                          {grp.options.map(opt => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Direct 1-Click Bass Inversion & Bar Slant Controls */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-0.5">
                  <div className="sm:col-span-7 p-2 console-well flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-slate-300 whitespace-nowrap" title="Filter chord voicings by which chord degree is in the lowest sounding bass voice">
                      Inversion:
                    </span>
                    <div className="inline-flex items-center gap-1 font-mono">
                      {[
                        { val: 'any', label: 'Any', tip: 'Allow any chord tone in the lowest bass voice' },
                        { val: 'R', label: 'Root', tip: 'Root Position: lowest sounding string must be the Root (R)' },
                        { val: '3', label: '1st', tip: '1st Inversion: lowest sounding string must be the 3rd (M3/m3)' },
                        { val: '5', label: '2nd', tip: '2nd Inversion: lowest sounding string must be the 5th (P5/d5/A5)' },
                        { val: '7', label: '3rd', tip: '3rd Inversion: lowest sounding string must be the 7th or 6th' }
                      ].map(inv => (
                        <button
                          key={inv.val}
                          type="button"
                          onClick={() => onBassFilterChange(inv.val)}
                          title={inv.tip}
                          className={`px-2 py-0.5 rounded text-[11px] font-bold transition-colors cursor-pointer ${
                            bassFilter === inv.val
                              ? 'bg-amber-500 text-slate-950'
                              : 'bg-slate-800 text-slate-300 hover:text-white'
                          }`}
                        >
                          {inv.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="sm:col-span-5 p-2 console-well flex items-center justify-between gap-2">
                    <label
                      className="flex items-center gap-1.5 cursor-pointer select-none"
                      title="Include forward (/) and reverse (\) slanted tone-bar voicings across adjacent frets"
                    >
                      <input
                        type="checkbox"
                        checked={includeSlants}
                        onChange={e => onToggleSlants(e.target.checked)}
                        className="w-3.5 h-3.5 rounded text-purple-500"
                      />
                      <span className="text-[11px] font-semibold text-purple-300 whitespace-nowrap">
                        Bar Slants (/ \)
                      </span>
                    </label>
                    {includeSlants ? (
                      <div className="flex items-center gap-1 font-mono text-[11px]">
                        <button
                          type="button"
                          onClick={() => onMaxSlantSpanChange(1)}
                          title="Limit bar slants to a 1-fret span (±1 fret)"
                          className={`px-1.5 py-0.5 rounded font-bold cursor-pointer ${
                            maxSlantSpan === 1 ? 'bg-purple-600 text-white' : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          ±1f
                        </button>
                        <button
                          type="button"
                          onClick={() => onMaxSlantSpanChange(2)}
                          title="Allow up to a 2-fret bar slant span (±2 frets)"
                          className={`px-1.5 py-0.5 rounded font-bold cursor-pointer ${
                            maxSlantSpan === 2 ? 'bg-purple-600 text-white' : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          ±2f
                        </button>
                      </div>
                    ) : (
                      <span className="text-[11px] font-mono text-slate-500" title="Bar slants currently disabled">Off</span>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              /* Scale Mode Controls */
              <div className="space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-end">
                  <div>
                    <label
                      htmlFor="selectScaleTypeReact"
                      className="block text-xs font-semibold text-slate-300 mb-1.5"
                    >
                      Scale / Mode (25)
                    </label>
                    <select
                      id="selectScaleTypeReact"
                      value={scaleType}
                      onChange={e => onScaleTypeChange(e.target.value)}
                      title="Select from 25 Diatonic Modes, Melodic Minor Modes, Pentatonic/Blues, and Bebop/Symmetrical scales"
                      className="w-full p-1.5 rounded-md bg-slate-950 border border-slate-700 text-xs text-white font-mono focus:outline-none focus:border-sky-500"
                    >
                      <optgroup label="Diatonic Major Modes (7)">
                        <option value="ionian">Ionian (Major Scale)</option>
                        <option value="dorian">Dorian</option>
                        <option value="phrygian">Phrygian</option>
                        <option value="lydian">Lydian</option>
                        <option value="mixolydian">Mixolydian</option>
                        <option value="aeolian">Aeolian (Natural Minor)</option>
                        <option value="locrian">Locrian</option>
                      </optgroup>
                      <optgroup label="Melodic Minor Modes (7)">
                        <option value="melodicMinor">Melodic Minor (Jazz Minor)</option>
                        <option value="dorianB2">Dorian b2 (Phrygian #6)</option>
                        <option value="lydianAugmented">Lydian Augmented (#5)</option>
                        <option value="lydianDominant">Lydian Dominant (7#11 Overtone)</option>
                        <option value="mixolydianB6">Mixolydian b6 (Hindu)</option>
                        <option value="locrianS2">Locrian #2 (Half-Diminished)</option>
                        <option value="altered">Altered Scale (Super Locrian)</option>
                      </optgroup>
                      <optgroup label="Pentatonic, Blues & Country (4)">
                        <option value="majorPentatonic">Major Pentatonic</option>
                        <option value="minorPentatonic">Minor Pentatonic</option>
                        <option value="blues">Minor Blues Scale (Hexatonic)</option>
                        <option value="countryBlues">Country / Major Blues Scale</option>
                      </optgroup>
                      <optgroup label="Symmetrical, Harmonic & Bebop (7)">
                        <option value="harmonicMinor">Harmonic Minor</option>
                        <option value="phrygianDominant">Phrygian Dominant (Spanish Gypsy)</option>
                        <option value="harmonicMajor">Harmonic Major</option>
                        <option value="bebopDominant">Bebop Dominant</option>
                        <option value="bebopMajor">Bebop Major</option>
                        <option value="wholeTone">Whole Tone</option>
                        <option value="halfWholeDim">Half-Whole Diminished (Dom 13b9)</option>
                        <option value="wholeHalfDim">Whole-Half Diminished (dim7)</option>
                      </optgroup>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      Scale Topology View
                    </label>
                    <div className="grid grid-cols-2 rounded-md bg-slate-950 p-0.5 border border-slate-700 text-xs font-mono">
                      <button
                        type="button"
                        onClick={() => onScaleViewChange('pockets')}
                        title="5-Fret Stationary Pockets: Find compact 5-fret boxes where every scale degree is available without wide bar jumps"
                        className={`py-1 px-2 rounded font-bold cursor-pointer ${
                          scaleView === 'pockets' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        5-Fret Pockets
                      </button>
                      <button
                        type="button"
                        onClick={() => onScaleViewChange('harmonized')}
                        title="Harmonized String Pairs: Play diatonic 3rds, 6ths, and triad pathways horizontally up and down the neck"
                        className={`py-1 px-2 rounded font-bold cursor-pointer ${
                          scaleView === 'harmonized' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Harmonized Pairs
                      </button>
                    </div>
                  </div>
                </div>

                {scaleView === 'harmonized' && (
                  <div className="p-2 console-well space-y-1">
                    <label className="block text-[11px] font-semibold text-amber-300">
                      Target String Pair / Triad Group:
                    </label>
                    <select
                      value={harmonizedStrings}
                      onChange={e => onHarmonizedStringsChange(e.target.value)}
                      title="Select the string pair or 3-string triad group to harmonize across the scale"
                      className="w-full p-1.5 rounded bg-slate-900 border border-slate-700 text-xs text-white font-mono"
                    >
                      {(HARMONIZED_PAIR_OPTIONS[currentNeck] || HARMONIZED_PAIR_OPTIONS.e9).map(grp => (
                        <optgroup key={grp.group} label={grp.group}>
                          {grp.items.map(item => (
                            <option key={item.value} value={item.value}>
                              {item.label}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            )}
          </div>
        </details>

        {/* BAY 2: ROLES, ACTIVE PULLS & TUNING (Hidden on desktop when in Harmony-Only Split mode) */}
        {!isTwoBay && (
          <details
            open
            className={`lg:col-span-5 console-unit ${
              isMobileMode && mobileActiveBay !== '3' ? 'hidden lg:block' : ''
            }`}
          >
            <summary className="px-4 py-2.5 cursor-pointer flex items-center justify-between select-none border-b border-slate-800/80">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-console font-bold text-slate-200">
                  02. Roles, Pulls &amp; Tuning
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5 font-mono text-[11px]">
                  <button
                    type="button"
                    onClick={e => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleSetLayoutMode('two_bay');
                    }}
                    className="text-amber-300 hover:text-amber-200 inline-flex items-center gap-1 cursor-pointer"
                    title="Expand Harmony Matrix across full width (hide Roles & Pulls panel)"
                  >
                    <Columns2 className="w-3 h-3" />
                    <span>Harmony Only</span>
                  </button>
                  <span aria-hidden="true" className="text-slate-700">|</span>
                  <button
                    type="button"
                    onClick={e => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleSetLayoutMode('compact');
                    }}
                    className="text-sky-400 hover:text-sky-300 inline-flex items-center gap-1 cursor-pointer"
                    title="Collapse into 1-line Compact Console Strip"
                  >
                    <Minimize2 className="w-3 h-3" />
                    <span>1-Line</span>
                  </button>
                </div>
                <span className="text-slate-500 text-[10px]">▼</span>
              </div>
            </summary>

            <div className="p-3.5 space-y-2.5">
              {/* Top: Audio Glissando & Temperament Controls */}
              <div className="flex items-center justify-between gap-1.5 font-mono text-xs">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onToggleGlissando}
                    className={`px-2.5 py-1 rounded-md border font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      bendGlissando
                        ? 'bg-sky-600 text-white border-sky-400'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'
                    }`}
                    title="Toggle audible pedal/lever pitch bend glissando On/Off"
                  >
                    {bendGlissando ? 'Gliss: On' : 'Gliss: Off'}
                  </button>
                  <button
                    type="button"
                    onClick={onToggleJustIntonation}
                    className={`px-2.5 py-1 rounded-md border font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      useJustIntonation
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                        : 'bg-slate-950 text-slate-300 border-slate-800 hover:text-white'
                    }`}
                    title="Switch between 440 Hz Equal Temperament and Sweetened Just Intonation"
                  >
                    {useJustIntonation ? 'JI Sweetened' : 'ET 440 Hz'}
                  </button>
                </div>
                <span className="text-[11px] text-amber-400 font-semibold" title="Gold ring marks lowest sounding chord tone">
                  Gold Ring = Bass
                </span>
              </div>

              {/* Middle: Live Changer Pull Inspector */}
              <div className="p-2.5 console-well space-y-1 text-xs font-mono tabular-nums">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-sans font-semibold text-slate-300">
                    {livePullDetails.length > 0 ? `Active String Pulls (@ F${highlightedFret})` : 'Changer Status'}
                  </span>
                  <span className="text-amber-400 font-bold">
                    {activeMechsList.length > 0 ? activeMechsList.join(' + ') : 'Pedals Up (Open)'}
                  </span>
                </div>
                {livePullDetails.length > 0 ? (
                  <div className="grid grid-cols-2 gap-1 pt-0.5">
                    {livePullDetails.map(p => (
                      <div
                        key={p.sIdx}
                        className="text-[11px] text-slate-300 flex items-center justify-between bg-slate-900/80 px-2 py-0.5 rounded border border-slate-800"
                      >
                        <span className="font-bold text-amber-300">S{p.sIdx + 1}</span>
                        <span>
                          {p.fromPitch} → <strong className="text-white">{p.toPitch}</strong>
                        </span>
                        <span className="text-sky-400 font-bold">
                          ({p.delta > 0 ? `+${p.delta}` : p.delta})
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] font-sans text-slate-400 leading-snug">
                    Engage any floor pedal or knee lever in the horizontal Pedal &amp; Knee Lever Bay above to inspect exact string semitone pulls here.
                  </p>
                )}
              </div>

              {/* Bottom: Harmonic Interval Role Legend */}
              <div className="p-2.5 console-well space-y-1.5">
                <div className="text-[11px] font-semibold text-slate-300" title="Color-coded harmonic interval roles for the active chord or scale">
                  Active Harmonic Degrees
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-[11px] font-mono">
                  {[...new Set(activeToneTypes)].map(t => (
                    <div
                      key={t}
                      className="flex items-center gap-1.5"
                      title={`${t}: ${FUNCTION_NAMES[t] || t} interval degree`}
                    >
                      <span className={`px-1.5 py-0.5 rounded font-bold text-[10px] shrink-0 ${t}`}>{t}</span>
                      <span className="text-slate-300 truncate">{FUNCTION_NAMES[t] || t}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </details>
        )}
      </section>
    </>
  );
};
