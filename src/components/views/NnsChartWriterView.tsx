import React from 'react';
import {
  Play,
  Square,
  Plus,
  Trash2,
  Printer,
  Music,
  Volume2,
  Sparkles,
  ArrowRight,
  Wand2,
  FileSpreadsheet,
  Undo2,
  Redo2,
  Palette,
  Eye,
  Keyboard,
  FolderOpen,
  Save,
  Download,
  Upload,
  FilePlus2,
  Sliders
} from 'lucide-react';
import { useViewportClampedPopover } from '../../utils/popoverPosition';
import {
  STORAGE_KEY_NNS_SETLISTS,
  NnsSetlist,
  createSetlist,
  addChartToSetlist,
  removeSetlistItem,
  moveSetlistItem,
  stepSetlistIndex,
  applySetlistGigOverrides,
  resolveBandstandPedalAction
} from '../../utils/setlistBinderEngine';
import { useScreenWakeLock } from '../../hooks/useScreenWakeLock';
import {
  NnsChartDocument,
  NnsChartRow,
  NnsMeasure,
  NnsChordItem,
  NnsStampedGrip,
  TabStep,
  GripCandidate,
  NeckType,
  ChordSlot,
  ProgressionPathStep
} from '../../types/pedalSteel';
import {
  PedalSteelGuitar,
  Note,
  Chord,
  CHROMATIC_SMART,
  getSmartKeySignatureMeta,
  isSmartFlatKey,
  normalizeSmartKeyRoot,
  parseChordSymbolToken,
  nnsChordItemToChordSlot,
  chordSlotToNnsItem,
  findChordPositions,
  formatTabNoteCell,
  LedgerTabNotationMode,
  SUPPORTED_TIME_SIGNATURES,
  getBeatsPerMeasure,
  getStepBeatLength,
  computeTabNoteSemitoneDelta
} from '../../utils/musicTheory';
import {
  toggleProgressionStepVoiceAtCell,
  applyPedalChangeToProgressionGrip,
  slideProgressionGripToFret,
  syncSlotChordFromAlteredGrip
} from '../../utils/workspaceUxEngine';
import {
  getChromaticDegreeMeta,
  computeMeasureBeatLayout,
  parseMelodyDegreeTokens,
  computeVoiceLeadingRuler,
  formatConcertChordSlot,
  RHYTHM_FIGURE_STAMPS,
  resolveTwoColumnSplitIndex,
  HistoryStackState,
  pushHistoryState,
  undoHistoryState,
  redoHistoryState,
  FunctionalChordSuggestion,
  CadenceMacroPreset,
  partitionTabStepsByMeasure,
  parsePickupTextToRhythmEvents,
  stampedGripToLedgerStep,
  computeContiguousActiveStringBand
} from '../../utils/chartStudioEngine';
import { advanceMobileChartCursor } from '../../utils/mobileUxEngine';
import { convertTabStepsToEngravedBeats } from '../../utils/notationEngravingEngine';
import { soundEngine } from '../../services/soundEngine';
import { useStudioActionRegistry, useIsLightTheme } from '../../contexts/StudioContexts';
import {
  EngravedRhythmSvg,
  EngravedRhythmFigureSvg,
  EngravedMelodyStaffSnippetSvg,
  convertBuilderEventsToRhythmEvents
} from '../EngravedRhythmSvg';
import { StandardStaffEngraver } from '../StandardStaffEngraver';
import { StudioLedgerTabEngraver } from '../StudioLedgerTabEngraver';
import { useModuleLayout } from '../ModularSection';
import {
  ChartStudioInspector,
  StudioKeypadTab,
  ChartSelectedElementType
} from './ChartStudioInspector';

const STORAGE_KEY_NNS_LIBRARY = 'pedalgogue_nns_chart_library_v2';
const DEFAULT_CHART_WRITER_MODULES = [
  { id: 'chart_canvas', title: 'Bandstand Chart Canvas', defaultCollapsed: false },
  { id: 'studio_inspector', title: 'Chart Studio Inspector', defaultCollapsed: true }
];

export interface ChartFretboardExternalCommands {
  selectMeasureIdx: (idx: number) => void;
  togglePlay: () => void;
  toggleVoiceAtCell: (stringIdx: number, fret: number) => void;
  applyPedalChange: (overridePsg?: PedalSteelGuitar) => void;
  slideToFret: (targetFret: number) => void;
}

interface NnsChartWriterViewProps {
  psg: PedalSteelGuitar;
  currentNeck: NeckType;
  highlightedFret: number;
  activeGripOverride: GripCandidate | null;
  tabSteps: TabStep[];
  onStampGripToChart?: (grip: GripCandidate) => void;
  onSendToTabWriter?: (steps: TabStep[], title?: string, bpm?: number) => void;
  onSendToProgressionLab?: (slots: ChordSlot[], keyRoot: string, bpm: number) => void;
  onSelectGripOnNeck?: (grip: GripCandidate) => void;
  externalCommandRef?: React.MutableRefObject<ChartFretboardExternalCommands | null>;
  onSyncChartFretboardState?: (state: {
    steps: ProgressionPathStep[];
    selectedIdx: number;
    isPlaying: boolean;
  }) => void;
}

const STORAGE_KEY_NNS = 'pedalgogue_nns_chart_v2';

export const NNS_DEGREES = ['1', 'b2', '2', '#2', 'b3', '3', '4', '#4', 'b5', '5', '#5', 'b6', '6', 'b7', '7'];
export const NNS_QUALITIES = [
  { val: '', label: 'Maj' },
  { val: '-', label: 'Min' },
  { val: '7', label: '7' },
  { val: 'Δ', label: 'Maj7' },
  { val: '-7', label: 'm7' },
  { val: '6', label: '6' },
  { val: '-6', label: 'm6' },
  { val: 'add9', label: 'add9' },
  { val: 'Δ9', label: 'Maj9' },
  { val: '9', label: '9' },
  { val: 'sus', label: 'sus4' },
  { val: '7sus', label: '7sus' },
  { val: '+', label: 'aug' },
  { val: '°', label: 'dim' },
  { val: '°7', label: 'dim7' },
  { val: 'ø', label: 'ø7' },
  { val: '7b9', label: '7♭9' },
  { val: '13', label: '13' }
];

export const SECTION_BADGES = [
  { val: 'I', label: 'Intro [I]' },
  { val: 'Int', label: 'Interlude [Int]' },
  { val: 'Int1,2', label: 'Interludes [Int1,2]' },
  { val: 'V', label: 'Verse [V]' },
  { val: 'V1', label: 'Verse 1 [V1]' },
  { val: 'V1,2', label: 'Verses 1–2 [V1,2]' },
  { val: 'V2', label: 'Verse 2 [V2]' },
  { val: 'V3', label: 'Verse 3 [V3]' },
  { val: 'Pre', label: 'Pre-Chorus [Pre]' },
  { val: 'C', label: 'Chorus [C]' },
  { val: 'C1', label: 'Chorus 1 [C1]' },
  { val: 'C1,2', label: 'Choruses 1–2 [C1,2]' },
  { val: 'C2', label: 'Chorus 2 [C2]' },
  { val: 'C3', label: 'Chorus 3 [C3]' },
  { val: 'C3,4', label: 'Choruses 3–4 [C3,4]' },
  { val: 'B', label: 'Bridge [B]' },
  { val: 'SOLO', label: 'Steel / Inst Solo [SOLO]' },
  { val: 'TURN', label: 'Turnaround [TURN]' },
  { val: 'TAG', label: 'Tag [TAG]' },
  { val: 'END', label: 'Ending [END]' },
  { val: 'OUT', label: 'Outro [OUT]' }
];

const WingedRepeatBracketSvg: React.FC<{
  side: 'start' | 'end';
  isPaper: boolean;
  multiplier?: number;
}> = ({ side, isPaper, multiplier }) => {
  const strokeColor = isPaper ? '#0f172a' : '#fbbf24';
  if (side === 'start') {
    return (
      <span
        data-testid="nns-winged-repeat-start"
        className="inline-flex items-center shrink-0 select-none mr-1"
        title="Opening Architectural Repeat Bracket ([||:)"
      >
        <svg viewBox="0 0 18 52" className="w-4 h-12 sm:h-14 overflow-visible" aria-hidden="true">
          {/* Angled top & bottom wings + bold outer bar + thin inner bar + 2 repeat dots */}
          <path
            d="M 11 1 L 3 7 L 3 45 L 11 51"
            fill="none"
            stroke={strokeColor}
            strokeWidth="3.0"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <line x1="7.5" y1="6.5" x2="7.5" y2="45.5" stroke={strokeColor} strokeWidth="1.4" />
          <circle cx="13" cy="20" r="2.2" fill={strokeColor} />
          <circle cx="13" cy="32" r="2.2" fill={strokeColor} />
        </svg>
      </span>
    );
  }
  return (
    <span
      data-testid="nns-winged-repeat-end"
      className="inline-flex items-center shrink-0 select-none ml-1 gap-0.5"
      title={`Closing Architectural Repeat Bracket (:||])${multiplier && multiplier > 1 ? ` x${multiplier}` : ''}`}
    >
      <svg viewBox="0 0 18 52" className="w-4 h-12 sm:h-14 overflow-visible" aria-hidden="true">
        <circle cx="5" cy="20" r="2.2" fill={strokeColor} />
        <circle cx="5" cy="32" r="2.2" fill={strokeColor} />
        <line x1="10.5" y1="6.5" x2="10.5" y2="45.5" stroke={strokeColor} strokeWidth="1.4" />
        <path
          d="M 7 1 L 15 7 L 15 45 L 7 51"
          fill="none"
          stroke={strokeColor}
          strokeWidth="3.0"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {multiplier && multiplier > 1 && (
        <span
          data-testid="nns-repeat-multiplier"
          className={`font-console font-black text-base sm:text-lg leading-none ${
            isPaper ? 'text-slate-950' : 'text-amber-300'
          }`}
        >
          x{multiplier}
        </span>
      )}
    </span>
  );
};

export const DEFAULT_CHART: NnsChartDocument = {
  id: 'chart_default',
  title: 'Heartaches & Steel Strings',
  subtitle: 'Classic Nashville Studio Ballad',
  keyRoot: 'G',
  timeSig: '4/4',
  bpm: 76,
  feelText: 'Slow Country Ballad',
  referenceSong: 'Like: "Crazy" / "Together Again"',
  pickupBoxText: '"1 2 3 4 . 1 2 .." Steel P\'ups',
  rows: [
    {
      id: 'row_intro',
      sectionBadge: 'I',
      sectionUnderline: true,
      rightMarginCue: 'Steel Lead In',
      rowNote: 'Swell volume pedal smoothly on the 1 diamond into verse',
      measures: [
        {
          id: 'm_i1',
          rehearsalMark: 'A',
          dynamicMark: 'mp',
          hairpin: 'cresc',
          melodyNumbers: '5↓:8 6↓:8 1:q 2:8 3:8 5:q',
          chords: [{ id: 'c1', degree: '1', quality: '', diamond: true }],
          boxed: false
        },
        {
          id: 'm_i2',
          melodyNumbers: '6:q. 5:8 4:h',
          chords: [{ id: 'c2', degree: '4', quality: '', diamond: true }],
          boxed: false
        },
        {
          id: 'm_i3',
          dynamicMark: 'mf',
          melodyNumbers: '3:8 2:8 1:q 2:q. 7↓:8',
          chords: [
            { id: 'c3_1', degree: '1', quality: '', hashMarks: 2 },
            { id: 'c3_2', degree: '5', quality: '7', hashMarks: 2, push: true, tieNext: true }
          ],
          boxed: false
        },
        {
          id: 'm_i4',
          tempoText: 'a tempo',
          barlineStyle: 'double',
          melodyNumbers: '1:w',
          chords: [{ id: 'c4', degree: '1', quality: '', cutOff: 'dot' }],
          boxed: false
        }
      ]
    },
    {
      id: 'row_verse1',
      sectionBadge: 'V1',
      sectionUnderline: true,
      rightMarginCue: 'Fiddle fill',
      measures: [
        {
          id: 'm_v1_1',
          rehearsalMark: 'B',
          dynamicMark: 'p',
          chords: [{ id: 'c_v1_1', degree: '1', quality: '' }],
          lyricsBelow: 'When the neon lights go down...'
        },
        {
          id: 'm_v1_2',
          chords: [{ id: 'c_v1_2', degree: '4', quality: '' }]
        },
        {
          id: 'm_v1_3',
          chords: [{ id: 'c_v1_3', degree: '1', quality: '' }]
        },
        {
          id: 'm_v1_4',
          hairpin: 'cresc',
          chords: [{ id: 'c_v1_4', degree: '5', quality: '7', walkDir: 'up' }]
        }
      ]
    },
    {
      id: 'row_verse1_b',
      sectionBadge: '',
      measures: [
        {
          id: 'm_v1_5',
          chords: [{ id: 'c_v1_5', degree: '1', quality: '' }]
        },
        {
          id: 'm_v1_6',
          chords: [{ id: 'c_v1_6', degree: '4', quality: '' }]
        },
        {
          id: 'm_v1_7',
          chords: [
            { id: 'c_v1_7_1', degree: '1', quality: '', bassDegree: '3', hashMarks: 2 },
            { id: 'c_v1_7_2', degree: '5', quality: '7', hashMarks: 2 }
          ]
        },
        {
          id: 'm_v1_8',
          chords: [{ id: 'c_v1_8', degree: '1', quality: '', cutOff: 'caret' }]
        }
      ]
    },
    {
      id: 'row_chorus',
      sectionBadge: 'C',
      sectionUnderline: true,
      rightMarginCue: 'Steel Fill',
      measures: [
        {
          id: 'm_c1',
          repeatStart: true,
          chords: [{ id: 'cc1', degree: '4', quality: 'Δ' }]
        },
        {
          id: 'm_c2',
          chords: [{ id: 'cc2', degree: '1', quality: '', bassDegree: '3' }]
        },
        {
          id: 'm_c3',
          chords: [
            { id: 'cc3_1', degree: '6', quality: '-7', hashMarks: 2 },
            { id: 'cc3_2', degree: '2', quality: '7', hashMarks: 2 }
          ]
        },
        {
          id: 'm_c4',
          repeatEnd: true,
          chords: [{ id: 'cc4', degree: '5', quality: '7', diamond: true }]
        }
      ]
    }
  ]
};

export const SOUTH_OF_NEON_CHART: NnsChartDocument = {
  id: 'chart_south_of_neon',
  title: 'South of Neon',
  subtitle: 'Bandstand Steel Roadhouse Showcase (Key of G -> A)',
  artist: 'DDLG Bandstand Series',
  keyRoot: 'G',
  timeSig: '4/4',
  bpm: 120,
  feelText: 'Driving Country Two-Step',
  swingFeel: 'straight',
  pickupEnabled: true,
  pickupRhythmText: 'rest:q rest:8 8 16 16',
  pickupInstrument: 'GTR',
  columnLayout: 2,
  autoFitOnePage: true,
  rows: [
    {
      id: 'son_intro',
      sectionBadge: 'I',
      sectionUnderline: true,
      sidemanCue: 'GTR & Steel Unison Hook',
      measures: [
        {
          id: 'son_m1',
          chords: [{ id: 'son_c1', degree: '1', quality: '', diamond: true, cutOff: 'fermata' }],
          continuityArrowSpan: 4,
          continuityCue: 'Intro Riff'
        },
        {
          id: 'son_m2',
          chords: [{ id: 'son_c2', degree: '4', quality: '' }]
        },
        {
          id: 'son_m3',
          chords: [{ id: 'son_c3', degree: '5', quality: '' }],
          stampedTabLabel: 'Intro Pedal Licks',
          stampedLayerMode: 'tab',
          stampedTabAutoCrop: true,
          stampedTabShowRhythm: true,
          stampedPhraseSpanBars: 2,
          stampedTabSteps: [
            {
              type: 'note',
              duration: '8',
              stepMark: 'SQ',
              notes: {
                4: { fret: 8, mechs: ['A'], squeeze: true },
                5: { fret: 8, mechs: ['B'] }
              }
            },
            {
              type: 'note',
              duration: '8',
              notes: {
                4: { fret: 10, mechs: ['A'], art: 'slide' },
                5: { fret: 10, mechs: ['B'], art: 'slide' }
              }
            },
            {
              type: 'note',
              duration: 'q',
              circledGrip: true,
              notes: {
                3: { fret: 10, mechs: [], circled: true },
                4: { fret: 10, mechs: [], circled: true },
                5: { fret: 10, mechs: [], circled: true }
              }
            },
            { type: 'bar' },
            {
              type: 'note',
              duration: '8',
              stepMark: 'RLS',
              notes: {
                4: { fret: 10, mechs: ['A'], releaseMark: true },
                5: { fret: 10, mechs: ['B'] }
              }
            },
            {
              type: 'note',
              duration: '8',
              notes: {
                4: { fret: 10, mechs: [] },
                5: { fret: 10, mechs: [] }
              }
            },
            {
              type: 'note',
              duration: 'h',
              notes: {
                4: { fret: 12, mechs: [], harmonic: true }
              }
            }
          ]
        },
        {
          id: 'son_m4',
          chords: [{ id: 'son_c4', degree: '5', quality: '' }]
        }
      ]
    },
    {
      id: 'son_v12',
      sectionBadge: 'V1,2',
      sectionUnderline: true,
      sidemanCue: 'All GTR Layout · 1st: Pads',
      measures: [
        { id: 'son_v1', repeatStart: true, chords: [{ id: 'son_vc1', degree: '1', quality: '' }] },
        { id: 'son_v2', chords: [{ id: 'son_vc2', degree: '4', quality: '' }] },
        { id: 'son_v3', chords: [{ id: 'son_vc3', degree: '5', quality: '' }] },
        {
          id: 'son_v4',
          chords: [{ id: 'son_vc4', degree: '5', quality: '' }],
          passCallout: '1ST TIME ONLY'
        },
        {
          id: 'son_v5_ext',
          phraseDotBefore: true,
          repeatEnd: true,
          repeatMultiplier: 2,
          chords: [
            { id: 'son_vc5_1', degree: '2', quality: '-', beatDots: 2 },
            { id: 'son_vc5_2', degree: '5', quality: '7', beatDots: 2 }
          ]
        }
      ]
    },
    {
      id: 'son_c12',
      sectionBadge: 'C1,2',
      sectionUnderline: true,
      sidemanCue: 'Big Choruses · w/ Fiddle',
      measures: [
        { id: 'son_c1_m', repeatStart: true, chords: [{ id: 'son_cc1', degree: '1', quality: '' }] },
        { id: 'son_c2_m', chords: [{ id: 'son_cc2', degree: '4', quality: '' }] },
        {
          id: 'son_c3_m',
          chords: [
            { id: 'son_cc3_1', degree: '4', quality: '', beatDots: 2 },
            { id: 'son_cc3_2', degree: '5', quality: '', diamond: true, beatDots: 2, tieNext: true }
          ]
        },
        {
          id: 'son_c4_m',
          repeatEnd: true,
          repeatMultiplier: 3,
          roadmapMark: 'D.C. al Fine',
          dangerHighlight: true,
          chords: [{ id: 'son_cc4', degree: '5', quality: '', diamond: true }]
        }
      ]
    },
    {
      id: 'son_solo',
      sectionBadge: 'SOLO',
      sectionUnderline: true,
      sidemanCue: 'Steel Solo (Fiddle Tag)',
      measures: [
        { id: 'son_s1', chords: [{ id: 'son_sc1', degree: '1', quality: '' }] },
        { id: 'son_s2', chords: [{ id: 'son_sc2', degree: '4', quality: '' }] },
        { id: 'son_s3', chords: [{ id: 'son_sc3', degree: '5', quality: '' }] },
        {
          id: 'son_s4',
          passCallout: 'DRUM FILL',
          dangerHighlight: true,
          chords: [{ id: 'son_sc4', degree: 'NC', quality: '', diamond: true }]
        }
      ]
    },
    {
      id: 'son_ending',
      sectionBadge: 'END',
      sectionUnderline: true,
      columnBreakBefore: true,
      modulationText: 'MOD ↑ 1W',
      modulationKey: 'A',
      dangerHighlightMod: true,
      sidemanCue: 'Whole Band Driving Finish',
      measures: [
        { id: 'son_e1', repeatStart: true, chords: [{ id: 'son_ec1', degree: '1', quality: '' }] },
        { id: 'son_e2', chords: [{ id: 'son_ec2', degree: '4', quality: '' }] },
        { id: 'son_e3', chords: [{ id: 'son_ec3', degree: '5', quality: '' }] },
        {
          id: 'son_e4',
          repeatEnd: true,
          chords: [
            { id: 'son_ec4_1', degree: '2', quality: '-', beatDots: 2 },
            { id: 'son_ec4_2', degree: '5', quality: '', diamond: true, beatDots: 2 }
          ]
        }
      ]
    },
    {
      id: 'son_tag',
      sectionBadge: 'TAG',
      sectionUnderline: true,
      measures: [
        { id: 'son_t1', chords: [{ id: 'son_tc1', degree: '1', quality: '' }] },
        { id: 'son_t2', chords: [{ id: 'son_tc2', degree: '4', quality: '' }] },
        {
          id: 'son_t3',
          chords: [{ id: 'son_tc3', degree: '5', quality: '', diamond: true, tieNext: true }]
        },
        {
          id: 'son_t4',
          barlineStyle: 'final',
          chords: [{ id: 'son_tc4', degree: '1', quality: '', diamond: true, cutOff: 'fermata' }]
        }
      ]
    }
  ]
};

export const SWING_LOW_CHART: NnsChartDocument = {
  id: 'chart_swing_low',
  title: 'Swing Low, Sweet Chariot',
  subtitle: 'Traditional Spiritual — 8-Bar Gospel Ballad Chorus (Key of G)',
  keyRoot: 'G',
  timeSig: '4/4',
  bpm: 84,
  feelText: 'Gospel Ballad',
  referenceSong: 'Traditional Gospel Arrangement',
  pickupBoxText: 'Beat 4 Pickup: "Swing" (3)',
  rows: [
    {
      id: 'r_sl1',
      sectionBadge: 'C',
      sectionUnderline: true,
      rightMarginCue: 'Vocal & Steel',
      measures: [
        {
          id: 'm_sl1',
          chords: [{ id: 'csl1', degree: '1', quality: '' }],
          melodyNumbers: '1:h. 3:q',
          lyricsBelow: 'low, sweet'
        },
        {
          id: 'm_sl2',
          chords: [
            { id: 'csl2_1', degree: '4', quality: '' },
            { id: 'csl2_2', degree: '1', quality: '', push: true }
          ],
          melodyNumbers: '1:8 1:8 6↓:q 5↓:h',
          lyricsBelow: 'cha-ri-ot,'
        },
        {
          id: 'm_sl3',
          chords: [{ id: 'csl3', degree: '1', quality: '' }],
          melodyNumbers: '1:8 1:8 1:8 1:8 2:8 3:8 5:q',
          lyricsBelow: 'Com-ing for to car-ry me'
        },
        {
          id: 'm_sl4',
          chords: [{ id: 'csl4', degree: '5', quality: '7' }],
          melodyNumbers: '5:h. 6:q',
          lyricsBelow: 'home, (Swing)'
        }
      ]
    },
    {
      id: 'r_sl2',
      sectionBadge: '',
      sectionUnderline: false,
      rightMarginCue: 'Tag / Diamond',
      measures: [
        {
          id: 'm_sl5',
          chords: [
            { id: 'csl5_1', degree: '1', quality: '' },
            { id: 'csl5_2', degree: '1', quality: '7' }
          ],
          melodyNumbers: '5:h. 3:q',
          lyricsBelow: 'low, sweet'
        },
        {
          id: 'm_sl6',
          chords: [
            { id: 'csl6_1', degree: '4', quality: '' },
            { id: 'csl6_2', degree: '1', quality: '' }
          ],
          melodyNumbers: '3:8 1:8 6↓:q 5↓:h',
          lyricsBelow: 'cha-ri-ot,'
        },
        {
          id: 'm_sl7',
          chords: [
            { id: 'csl7_1', degree: '1', quality: '', bassDegree: '5', hashMarks: 2 },
            { id: 'csl7_2', degree: '5', quality: '7', hashMarks: 2 }
          ],
          melodyNumbers: '1:8 1:8 1:8 1:8 3:8 3:8 2:q',
          lyricsBelow: 'Com-ing for to car-ry me'
        },
        {
          id: 'm_sl8',
          barlineStyle: 'final',
          chords: [{ id: 'csl8', degree: '1', quality: '', diamond: true }],
          melodyNumbers: '1:w',
          lyricsBelow: 'home.'
        }
      ]
    }
  ]
};

const CornerScaleHandle: React.FC<{
  scale: number;
  onScaleChange: (nextScale: number) => void;
  title?: string;
  testId?: string;
  min?: number;
  max?: number;
  visible?: boolean;
}> = ({ scale, onScaleChange, title, testId, min = 0.65, max = 1.6, visible = false }) => {
  const onChangeRef = React.useRef(onScaleChange);
  onChangeRef.current = onScaleChange;

  return (
    <div
      role="slider"
      aria-label={title || 'Drag corner to resize'}
      aria-valuemin={Math.round(min * 100)}
      aria-valuemax={Math.round(max * 100)}
      aria-valuenow={Math.round((scale || 1) * 100)}
      data-testid={testId}
      draggable={false}
      onDragStart={e => {
        e.preventDefault();
        e.stopPropagation();
      }}
      onClick={e => e.stopPropagation()}
      onDoubleClick={e => {
        e.stopPropagation();
        e.preventDefault();
        onChangeRef.current(1);
      }}
      onPointerDown={e => {
        e.stopPropagation();
        e.preventDefault();
        const startX = e.clientX;
        const startY = e.clientY;
        const startScale = scale || 1;
        const handleMove = (ev: PointerEvent) => {
          const delta = (ev.clientX - startX + (ev.clientY - startY)) / 180;
          const next = Math.max(min, Math.min(max, Number((startScale + delta).toFixed(2))));
          onChangeRef.current(next);
        };
        const handleUp = () => {
          window.removeEventListener('pointermove', handleMove);
          window.removeEventListener('pointerup', handleUp);
        };
        window.addEventListener('pointermove', handleMove);
        window.addEventListener('pointerup', handleUp);
      }}
      title={title || `Drag corner to resize (${Math.round((scale || 1) * 100)}%) · Double-click to reset`}
      className={`no-print absolute bottom-0.5 right-0.5 z-30 w-3.5 h-3.5 cursor-nwse-resize flex items-end justify-end p-0.5 text-amber-400/75 hover:text-amber-300 transition-opacity select-none ${
        visible ? 'opacity-90' : 'opacity-0 group-hover/mcell:opacity-75 hover:!opacity-100'
      }`}
    >
      <svg viewBox="0 0 10 10" className="w-2.5 h-2.5 pointer-events-none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
        <line x1="9" y1="3" x2="3" y2="9" />
        <line x1="9" y1="6.5" x2="6.5" y2="9" />
      </svg>
    </div>
  );
};

const RowChordGridWithTies: React.FC<{
  rowMeasures: NnsMeasure[];
  isPaper: boolean;
  className: string;
  layoutKey: string;
  children: React.ReactNode;
}> = ({ rowMeasures, isPaper, className, layoutKey, children }) => {
  const gridRef = React.useRef<HTMLDivElement | null>(null);
  const [tieArcs, setTieArcs] = React.useState<
    { id: string; x1: number; y1: number; x2: number; y2: number; midX: number; ctrlY: number }[]
  >([]);

  const computeArcs = React.useCallback(() => {
    const gridEl = gridRef.current;
    if (!gridEl) return;
    const gridRect = gridEl.getBoundingClientRect();
    if (gridRect.width <= 0 || gridRect.height <= 0) return;

    const nextArcs: { id: string; x1: number; y1: number; x2: number; y2: number; midX: number; ctrlY: number }[] = [];
    for (let mIdx = 0; mIdx < rowMeasures.length - 1; mIdx++) {
      const meas = rowMeasures[mIdx];
      const nextMeas = rowMeasures[mIdx + 1];
      if (!meas || !nextMeas || !meas.chords.length || !nextMeas.chords.length) continue;
      const lastCh = meas.chords[meas.chords.length - 1];
      const nextCh = nextMeas.chords[0];
      if (!lastCh?.tieNext || !nextCh) continue;

      const srcEl = gridEl.querySelector(`[data-chord-numeral-id="${lastCh.id}"]`) as HTMLElement | null;
      const dstEl = gridEl.querySelector(`[data-chord-numeral-id="${nextCh.id}"]`) as HTMLElement | null;
      if (!srcEl || !dstEl) continue;

      const sR = srcEl.getBoundingClientRect();
      const dR = dstEl.getBoundingClientRect();
      // Only draw horizontal tie if both chords are on the same visual row
      if (Math.abs(sR.top - dR.top) > 60 || dR.left <= sR.right - 6) continue;

      const x1 = sR.right - gridRect.left - 1;
      const y1 = sR.bottom - gridRect.top - 4;
      const x2 = dR.left - gridRect.left + 1;
      const y2 = dR.bottom - gridRect.top - 4;
      const span = Math.max(20, x2 - x1);
      const midX = (x1 + x2) / 2;
      const ctrlY = Math.max(y1, y2) + Math.min(22, Math.max(12, span * 0.14));
      nextArcs.push({ id: lastCh.id, x1, y1, x2, y2, midX, ctrlY });
    }
    setTieArcs(nextArcs);
  }, [rowMeasures]);

  React.useLayoutEffect(() => {
    computeArcs();
    const rafId = window.requestAnimationFrame(computeArcs);
    const el = gridRef.current;
    let ro: ResizeObserver | null = null;
    if (el && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(computeArcs);
      ro.observe(el);
    }
    window.addEventListener('resize', computeArcs);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', computeArcs);
    };
  }, [computeArcs, layoutKey]);

  return (
    <div ref={gridRef} className={`${className} relative`}>
      {children}
      {tieArcs.length > 0 && (
        <svg
          data-testid="nns-row-cross-bar-ties"
          className="pointer-events-none absolute inset-0 w-full h-full z-20 overflow-visible"
          aria-hidden="true"
        >
          {tieArcs.map(arc => (
            <path
              key={arc.id}
              data-testid={`nns-chord-tie-${arc.id}`}
              d={`M ${arc.x1.toFixed(1)} ${arc.y1.toFixed(1)} Q ${arc.midX.toFixed(1)} ${arc.ctrlY.toFixed(1)} ${arc.x2.toFixed(1)} ${arc.y2.toFixed(1)}`}
              fill="none"
              stroke={isPaper ? '#0f172a' : '#fbbf24'}
              strokeWidth="2.3"
              strokeLinecap="round"
            />
          ))}
        </svg>
      )}
    </div>
  );
};

export const NnsChartWriterView: React.FC<NnsChartWriterViewProps> = ({
  psg,
  currentNeck,
  highlightedFret,
  activeGripOverride,
  tabSteps,
  onStampGripToChart,
  onSendToTabWriter,
  onSendToProgressionLab,
  onSelectGripOnNeck,
  externalCommandRef,
  onSyncChartFretboardState
}) => {
  const actionRegistry = useStudioActionRegistry();
  const domThemeLight = useIsLightTheme();
  const [doc, setDoc] = React.useState<NnsChartDocument>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_NNS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.rows) && parsed.rows.length > 0) {
          if (parsed.id === 'chart_swing_low' && parsed.rows.length === 1) {
            return SWING_LOW_CHART;
          }
          if (parsed.id === 'chart_default' && parsed.rows[0]?.measures?.[1]?.melodyNumbers === '6 4 1 6↓') {
            return DEFAULT_CHART;
          }
          if (
            parsed.id === 'chart_south_of_neon' &&
            parsed.rows[0]?.measures?.[3]?.stampedTabSteps &&
            !parsed.rows[0]?.measures?.[2]?.stampedTabSteps
          ) {
            return SOUTH_OF_NEON_CHART;
          }
          return parsed;
        }
      }
    } catch (e) {}
    return DEFAULT_CHART;
  });

  const [selectedMeasureId, setSelectedMeasureId] = React.useState<string | null>('m_i1');
  const [selectedChordId, setSelectedChordId] = React.useState<string | null>('c1');
  const [showLetterHints, setShowLetterHints] = React.useState<boolean>(false);
  const [isPaperPreviewMode, setIsPaperPreview] = React.useState<boolean>(false);
  const [isPrinting, setIsPrinting] = React.useState<boolean>(false);
  const isPaperPreview = isPaperPreviewMode || isPrinting;
  const effectivePaperPreview = isPaperPreview;
  const isLightChart = isPaperPreview || domThemeLight;
  const [expandedTabOptionsId, setExpandedTabOptionsId] = React.useState<string | null>(null);
  const [mobileChartMode, setMobileChartMode] = React.useState<'edit' | 'stand'>('edit');
  const [mobileAutoAdvance, setMobileAutoAdvance] = React.useState<boolean>(true);
  const [isPlayingChart, setIsPlayingChart] = React.useState<boolean>(false);
  const [activePlayMeasureId, setActivePlayMeasureId] = React.useState<string | null>(null);
  const [metronomeClickEnabled, setMetronomeClickEnabled] = React.useState<boolean>(true);
  const [countInEnabled, setCountInEnabled] = React.useState<boolean>(false);
  const [activeBeatPulseIdx, setActiveBeatPulseIdx] = React.useState<number>(-1);
  const [quickChartText, setQuickChartText] = React.useState<string>('');
  const [copiedMeasure, setCopiedMeasure] = React.useState<NnsMeasure | null>(null);
  const [rapidKeyMode, setRapidKeyMode] = React.useState<boolean>(true);
  const [activeKeypadTab, setActiveKeypadTab] = React.useState<StudioKeypadTab>('notes');
  const [selectedElementType, setSelectedElementType] = React.useState<ChartSelectedElementType>('chord');
  const [ledgerTabNotationMode, setLedgerTabNotationMode] =
    React.useState<LedgerTabNotationMode>('semitone');
  const [ledgerCompactStrings, setLedgerCompactStrings] = React.useState<boolean>(false);
  const [historyStack, setHistoryStack] = React.useState<HistoryStackState<NnsChartDocument>>(() => ({
    past: [],
    present: doc,
    future: []
  }));
  const canvasRef = React.useRef<HTMLDivElement | null>(null);
  const [measuredCanvasHeight, setMeasuredCanvasHeight] = React.useState<number>(0);

  const docRef = React.useRef(doc);
  docRef.current = doc;

  const updateDoc = React.useCallback((newDoc: NnsChartDocument, recordHistory: boolean = true) => {
    docRef.current = newDoc;
    setDoc(newDoc);
    if (recordHistory) {
      setHistoryStack(prev => pushHistoryState(prev, newDoc));
    }
    try {
      localStorage.setItem(STORAGE_KEY_NNS, JSON.stringify(newDoc));
    } catch (e) {}
  }, []);

  const handleUndo = React.useCallback(() => {
    setHistoryStack(prev => {
      if (prev.past.length === 0) return prev;
      const next = undoHistoryState(prev);
      setDoc(next.present);
      try {
        localStorage.setItem(STORAGE_KEY_NNS, JSON.stringify(next.present));
      } catch (e) {}
      return next;
    });
  }, []);

  const handleRedo = React.useCallback(() => {
    setHistoryStack(prev => {
      if (prev.future.length === 0) return prev;
      const next = redoHistoryState(prev);
      setDoc(next.present);
      try {
        localStorage.setItem(STORAGE_KEY_NNS, JSON.stringify(next.present));
      } catch (e) {}
      return next;
    });
  }, []);

  const columnLayout: 1 | 2 = doc.columnLayout === 2 ? 2 : 1;
  const autoFitOnePage: boolean = doc.autoFitOnePage !== false;
  const manualPrintScale: number = doc.manualPrintScale ?? 1.0;
  const chromaticColorMode: boolean = Boolean(doc.chromaticColorMode);
  const showMelodyDegreeStrip: boolean = doc.showMelodyDegreeStrip !== false;
  const scoreViewFilter = doc.scoreViewFilter || 'full';

  // Collapsible UI drawers to keep the Chart Writer clean and uncluttered
  const [showSongSetupDrawer, setShowSongSetupDrawer] = React.useState<boolean>(false);
  const [showQuickEntryDrawer, setShowQuickEntryDrawer] = React.useState<boolean>(false);
  const [showTravelRulerDrawer, setShowTravelRulerDrawer] = React.useState<boolean>(false);
  const [showLibraryDrawer, setShowLibraryDrawer] = React.useState<boolean>(false);
  const [showViewMenuPopover, setShowViewMenuPopover] = React.useState<boolean>(false);
  const viewMenuRef = React.useRef<HTMLDivElement | null>(null);
  const viewMenuPopoverStyle = useViewportClampedPopover(viewMenuRef, showViewMenuPopover, 256, 12, 'right');
  const [showMobileToolsRow, setShowMobileToolsRow] = React.useState<boolean>(false);
  const [isInspectorModalOpen, setIsInspectorModalOpen] = React.useState<boolean>(false);
  const [isSheetMaximized, setIsSheetMaximized] = React.useState<boolean>(false);
  const [staffMelodyMode, setStaffMelodyMode] = React.useState<boolean>(true);
  const [libraryStatusMsg, setLibraryStatusMsg] = React.useState<string>('');
  const importChartInputRef = React.useRef<HTMLInputElement | null>(null);
  const importLibraryInputRef = React.useRef<HTMLInputElement | null>(null);

  const layout = useModuleLayout('chart_writer_v2', DEFAULT_CHART_WRITER_MODULES);

  // Listen for external Universal Stamp Target Picker updates
  React.useEffect(() => {
    const onExternalChartUpdate = (ev: Event) => {
      const customEv = ev as CustomEvent<{ doc?: NnsChartDocument; measureId?: string; chordId?: string; toast?: string }>;
      if (customEv.detail?.doc) {
        setDoc(customEv.detail.doc);
        setHistoryStack(prev => pushHistoryState(prev, customEv.detail.doc!));
      } else {
        try {
          const raw = localStorage.getItem(STORAGE_KEY_NNS);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && Array.isArray(parsed.rows)) {
              setDoc(parsed);
            }
          }
        } catch (e) {}
      }
      if (customEv.detail?.measureId) {
        setSelectedMeasureId(customEv.detail.measureId);
      }
      if (customEv.detail?.chordId) {
        setSelectedChordId(customEv.detail.chordId);
      }
      if (customEv.detail?.toast) {
        flashLibraryStatus(customEv.detail.toast);
      }
    };
    window.addEventListener('pedalgogue:chart-updated', onExternalChartUpdate);
    return () => window.removeEventListener('pedalgogue:chart-updated', onExternalChartUpdate);
  }, []);

  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleBeforePrint = () => {
      setIsPrinting(true);
      if (layout.collapsed['chart_canvas']) {
        layout.setModuleCollapsed('chart_canvas', false);
      }
    };
    const handleAfterPrint = () => {
      setIsPrinting(false);
    };
    window.addEventListener('beforeprint', handleBeforePrint);
    window.addEventListener('afterprint', handleAfterPrint);
    return () => {
      window.removeEventListener('beforeprint', handleBeforePrint);
      window.removeEventListener('afterprint', handleAfterPrint);
    };
  }, [layout]);

  // Local Storage Chart Library State
  const [chartLibrary, setChartLibrary] = React.useState<NnsChartDocument[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_NNS_LIBRARY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
        if (parsed && Array.isArray(parsed.charts)) return parsed.charts;
      }
    } catch (e) {}
    return [DEFAULT_CHART];
  });

  const persistLibrary = React.useCallback((nextLib: NnsChartDocument[]) => {
    setChartLibrary(nextLib);
    try {
      localStorage.setItem(STORAGE_KEY_NNS_LIBRARY, JSON.stringify(nextLib));
    } catch (e) {}
  }, []);

  // Gigging Setlist Binder State
  const [setlists, setSetlists] = React.useState<NnsSetlist[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_NNS_SETLISTS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    return [createSetlist('Main Bandstand Set')];
  });
  const [activeSetlistId, setActiveSetlistId] = React.useState<string>('');
  const [activeSetlistIdx, setActiveSetlistIdx] = React.useState<number>(0);

  const persistSetlists = React.useCallback((next: NnsSetlist[]) => {
    setSetlists(next);
    try {
      localStorage.setItem(STORAGE_KEY_NNS_SETLISTS, JSON.stringify(next));
    } catch (e) {}
  }, []);

  const currentSetlist = React.useMemo(
    () => setlists.find(s => s.id === activeSetlistId) || setlists[0] || null,
    [setlists, activeSetlistId]
  );

  const loadSetlistSongAt = React.useCallback(
    (setlist: NnsSetlist | null, targetIdx: number) => {
      if (!setlist || setlist.items.length === 0) return;
      const safeIdx = Math.max(0, Math.min(setlist.items.length - 1, targetIdx));
      const item = setlist.items[safeIdx];
      setActiveSetlistIdx(safeIdx);
      const sourceDoc =
        chartLibrary.find(c => c.id === item.chartId) ||
        (docRef.current.id === item.chartId ? docRef.current : chartLibrary[0] || docRef.current);
      if (!sourceDoc) return;
      const gigViewDoc = applySetlistGigOverrides(sourceDoc, item);
      setDoc(gigViewDoc);
      docRef.current = gigViewDoc;
      setHistoryStack(prev => pushHistoryState(prev, gigViewDoc));
      const firstM = gigViewDoc.rows?.[0]?.measures?.[0];
      if (firstM) {
        setSelectedMeasureId(firstM.id);
        setSelectedChordId(firstM.chords?.[0]?.id || null);
      }
    },
    [chartLibrary]
  );

  const isBandstandActive = Boolean(isSheetMaximized || mobileChartMode === 'stand');
  const stageWakeLock = useScreenWakeLock(isBandstandActive || isPlayingChart);

  React.useEffect(() => {
    if (!isBandstandActive || !currentSetlist || currentSetlist.items.length < 2) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase() || '';
      const isEditable =
        Boolean(target?.isContentEditable) ||
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select';
      const action = resolveBandstandPedalAction(e.key, isEditable);
      if (!action) return;
      e.preventDefault();
      const nextIdx = stepSetlistIndex(currentSetlist, activeSetlistIdx, action === 'next' ? 1 : -1);
      if (nextIdx !== activeSetlistIdx) {
        loadSetlistSongAt(currentSetlist, nextIdx);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isBandstandActive, currentSetlist, activeSetlistIdx, loadSetlistSongAt]);

  const flashLibraryStatus = (msg: string) => {
    setLibraryStatusMsg(msg);
    setTimeout(() => setLibraryStatusMsg(''), 3200);
  };

  // Clear / New Blank Chart
  const handleClearNewChart = () => {
    const now = Date.now();
    const blankRows: NnsChartRow[] = [
      {
        id: `r_new_1_${now}`,
        sectionBadge: 'I',
        sectionUnderline: true,
        measures: [0, 1, 2, 3].map(idx => ({
          id: `m_new_1_${now}_${idx}`,
          chords: [{ id: `c_new_1_${now}_${idx}`, degree: '1', quality: '' }]
        }))
      },
      {
        id: `r_new_2_${now}`,
        sectionBadge: 'V',
        sectionUnderline: true,
        measures: [0, 1, 2, 3].map(idx => ({
          id: `m_new_2_${now}_${idx}`,
          chords: [{ id: `c_new_2_${now}_${idx}`, degree: '1', quality: '' }]
        }))
      }
    ];
    const blankChart: NnsChartDocument = {
      id: `chart_${now}`,
      title: 'Untitled Nashville Chart',
      subtitle: '',
      keyRoot: doc.keyRoot || 'G',
      timeSig: '4/4',
      bpm: 100,
      feelText: 'Medium Studio Groove',
      referenceSong: '',
      pickupBoxText: '',
      columnLayout: 1,
      autoFitOnePage: true,
      manualPrintScale: 1.0,
      chromaticColorMode: false,
      showMelodyDegreeStrip: true,
      scoreViewFilter: 'full',
      rows: blankRows
    };
    updateDoc(blankChart);
    setSelectedMeasureId(blankRows[0].measures[0].id);
    setSelectedChordId(blankRows[0].measures[0].chords[0].id);
    flashLibraryStatus('Created fresh blank Nashville chart.');
  };

  // Save or Update Current Chart in Local Library
  const handleSaveChartToLibrary = (asNewCopy: boolean = false) => {
    const nowIso = new Date().toISOString();
    const chartToSave: NnsChartDocument = {
      ...JSON.parse(JSON.stringify(doc)),
      id: asNewCopy || !doc.id || doc.id === 'chart_default' ? `chart_${Date.now()}` : doc.id,
      title: asNewCopy ? `${doc.title || 'Untitled Chart'} (Copy)` : (doc.title || 'Untitled Chart')
    };
    (chartToSave as any).savedAt = nowIso;

    const existingIdx = chartLibrary.findIndex(c => c.id === chartToSave.id);
    let nextLib: NnsChartDocument[];
    if (!asNewCopy && existingIdx >= 0) {
      nextLib = [...chartLibrary];
      nextLib[existingIdx] = chartToSave;
    } else {
      nextLib = [chartToSave, ...chartLibrary];
    }
    persistLibrary(nextLib);
    if (chartToSave.id !== doc.id) {
      updateDoc(chartToSave, false);
    }
    flashLibraryStatus(`Saved "${chartToSave.title}" to Local Chart Library (${nextLib.length} charts).`);
  };

  const handleDeleteChartFromLibrary = (chartId: string) => {
    const nextLib = chartLibrary.filter(c => c.id !== chartId);
    persistLibrary(nextLib);
    flashLibraryStatus('Removed chart from Local Chart Library.');
  };

  // Export Individual Chart as JSON
  const handleExportSingleChartJson = (targetChart: NnsChartDocument = doc) => {
    const payload = JSON.stringify(targetChart, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeName = (targetChart.title || 'nashville-chart').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    a.href = url;
    a.download = `${safeName}.nns-chart.json`;
    a.click();
    URL.revokeObjectURL(url);
    flashLibraryStatus(`Exported "${targetChart.title}" (.json).`);
  };

  // Export Entire Chart Library as JSON
  const handleExportLibraryJson = () => {
    const bundle = {
      type: 'pedalgogue_nns_chart_library',
      version: 2,
      exportedAt: new Date().toISOString(),
      charts: chartLibrary
    };
    const payload = JSON.stringify(bundle, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pedalgogue-chart-library-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    flashLibraryStatus(`Exported full Chart Library (${chartLibrary.length} charts).`);
  };

  // Import Individual Chart or Entire Chart Library from JSON file
  const handleImportJsonFile = (e: React.ChangeEvent<HTMLInputElement>, mode: 'single' | 'library') => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const parsed = JSON.parse(String(ev.target?.result || ''));
        if (parsed && Array.isArray(parsed.charts)) {
          // Imported a Chart Library bundle
          const validCharts = parsed.charts.filter((c: any) => c && Array.isArray(c.rows));
          if (validCharts.length > 0) {
            const mergedMap = new Map<string, NnsChartDocument>();
            validCharts.forEach((c: NnsChartDocument) => mergedMap.set(c.id || `imp_${Math.random()}`, c));
            chartLibrary.forEach(c => {
              if (!mergedMap.has(c.id)) mergedMap.set(c.id, c);
            });
            const merged = Array.from(mergedMap.values());
            persistLibrary(merged);
            if (mode === 'single') {
              updateDoc(validCharts[0]);
            }
            flashLibraryStatus(`Imported ${validCharts.length} chart(s) into Local Chart Library.`);
          }
        } else if (Array.isArray(parsed)) {
          const validCharts = parsed.filter((c: any) => c && Array.isArray(c.rows));
          if (validCharts.length > 0) {
            persistLibrary([...validCharts, ...chartLibrary]);
            flashLibraryStatus(`Imported ${validCharts.length} chart(s) into Local Chart Library.`);
          }
        } else if (parsed && Array.isArray(parsed.rows)) {
          // Imported a single NnsChartDocument
          const importedChart: NnsChartDocument = {
            ...parsed,
            id: parsed.id || `chart_imp_${Date.now()}`
          };
          updateDoc(importedChart);
          const nextLib = [importedChart, ...chartLibrary.filter(c => c.id !== importedChart.id)];
          persistLibrary(nextLib);
          const firstM = importedChart.rows[0]?.measures[0];
          if (firstM) {
            setSelectedMeasureId(firstM.id);
            setSelectedChordId(firstM.chords[0]?.id || null);
          }
          flashLibraryStatus(`Imported chart "${importedChart.title || 'Untitled'}" and saved to Library.`);
        }
      } catch (err) {
        flashLibraryStatus('Invalid JSON file. Please select a valid Chart or Library JSON export.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Estimate visual print height & balanced 2-column split index so earlier rows read top-to-bottom on left
  // and latter rows read top-to-bottom on right
  const { splitRowIdx, computedAutoScale } = React.useMemo(() => {
    const rowHeights = doc.rows.map(r => {
      let h = 82; // Base phrase row height in print
      const hasTopMarkers = r.measures.some(
        m => m.rehearsalMark || m.endingNum || m.tempoText || m.roadmapMark
      );
      const hasChordRhythm = r.measures.some(m => m.chords.some(c => Boolean(c.rhythmStampId)));
      const hasChordNotation = r.measures.some(m =>
        m.chords.some(c => Boolean(c.chordMelodyNumbers || c.stampedNotation))
      );
      const hasChordGrips =
        (scoreViewFilter === 'full' || scoreViewFilter === 'steel_arranger') &&
        r.measures.some(m => m.chords.some(c => Boolean(c.stampedGrip)));
      const hasDynamics = r.measures.some(
        m => Boolean(m.dynamicMark || (m.hairpin && m.hairpin !== 'none'))
      );
      const hasRhythmCue =
        scoreViewFilter !== 'rhythm' &&
        r.measures.some(m => Boolean(m.rhythmFigureId || m.rhythmBelow));
      const hasMeasureNotation =
        scoreViewFilter !== 'rhythm' &&
        r.measures.some(m => Boolean(m.melodyNumbers || m.stampedNotation));
      const hasMeasureStaff =
        hasMeasureNotation &&
        staffMelodyMode &&
        r.measures.some(
          m =>
            (m.melodyNumbers || m.stampedNotation) &&
            m.melodyClef !== 'none' &&
            m.stampedNotation?.mode !== 'slash' &&
            m.stampedNotation?.mode !== 'rhythm'
        );
      const hasLyricsOrNote =
        scoreViewFilter !== 'rhythm' &&
        r.measures.some(m => Boolean(m.lyricsBelow || m.freestyleNote));
      const hasMeasureGrips =
        (scoreViewFilter === 'full' || scoreViewFilter === 'steel_arranger') &&
        r.measures.some(m => Boolean(m.stampedGrip));
      const hasMeasureTabs =
        (scoreViewFilter === 'full' || scoreViewFilter === 'steel_arranger') &&
        r.measures.some(m => Boolean(m.stampedTabSteps && m.stampedTabSteps.length > 0));
      const hasRowTab = Boolean(r.stampedTabSteps && r.stampedTabSteps.length > 0);

      if (hasTopMarkers) h += 18;
      if (hasChordRhythm) h += 24;
      if (hasChordNotation) h += staffMelodyMode ? 68 : 24;
      if (hasChordGrips) h += 84;
      if (hasDynamics) h += 16;
      if (hasRhythmCue) h += 28;
      if (hasMeasureNotation) h += hasMeasureStaff ? 74 : 26;
      if (hasLyricsOrNote) h += 24;
      if (hasMeasureGrips) h += 84;
      if (hasMeasureTabs) h += 165;
      if (hasRowTab) h += 185;
      if (r.rowNote) h += 22;
      return h;
    });

    const totalRowHeight = rowHeights.reduce((a, b) => a + b, 0);
    let bestSplit = Math.ceil(doc.rows.length / 2);
    if (doc.rows.length > 1) {
      let running = 0;
      let minDiff = Infinity;
      for (let i = 1; i < doc.rows.length; i++) {
        running += rowHeights[i - 1];
        const rightH = totalRowHeight - running;
        // Slightly favor left column being >= right column
        const diff = Math.abs(running - rightH);
        if (diff < minDiff) {
          minDiff = diff;
          bestSplit = i;
        }
      }
    }

    const leftHeight = rowHeights.slice(0, bestSplit).reduce((a, b) => a + b, 0);
    const rightHeight = rowHeights.slice(bestSplit).reduce((a, b) => a + b, 0);
    const effectiveBodyHeight = columnLayout === 2 ? Math.max(leftHeight, rightHeight) : totalRowHeight;
    const structuralPrintHeight = 104 + effectiveBodyHeight; // Header (104px) + body

    // Printable single-sheet Letter height target (~840px at 96dpi with 0.3in margins)
    const targetSinglePageHeight = 840;
    const controllingHeight = structuralPrintHeight;

    let scale = 1.0;
    if (controllingHeight > targetSinglePageHeight) {
      scale = targetSinglePageHeight / controllingHeight;
    }
    // In 2-column mode with stamped vertical grips, ensure horizontal width also fits comfortably
    const anyGripInTwoCol =
      columnLayout === 2 &&
      doc.rows.some(r =>
        r.measures.some(m => Boolean(m.stampedGrip) || m.chords.some(c => Boolean(c.stampedGrip)))
      );
    if (anyGripInTwoCol) {
      scale = Math.min(scale, 0.78);
    } else if (columnLayout === 2) {
      scale = Math.min(scale, 0.92);
    }

    return {
      splitRowIdx: resolveTwoColumnSplitIndex(doc.rows, Math.max(1, bestSplit)),
      computedAutoScale: Math.max(0.24, Math.min(1.0, Number(scale.toFixed(2))))
    };
  }, [doc.rows, columnLayout, scoreViewFilter, staffMelodyMode]);

  React.useEffect(() => {
    const el = canvasRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(entries => {
      for (const entry of entries) {
        setMeasuredCanvasHeight(entry.contentRect.height);
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const effectivePrintScale = React.useMemo(() => {
    const raw = autoFitOnePage ? computedAutoScale * manualPrintScale : manualPrintScale;
    return Math.max(0.22, Math.min(1.15, Number(raw.toFixed(2))));
  }, [autoFitOnePage, computedAutoScale, manualPrintScale]);


  // Find selected measure, row, and chord (with automatic fallback to first measure on preset load)
  let selRow: NnsChartRow | null = null;
  let selMeasure: NnsMeasure | null = null;
  let selChord: NnsChordItem | null = null;

  for (const r of doc.rows) {
    for (const m of r.measures) {
      if (m.id === selectedMeasureId) {
        selRow = r;
        selMeasure = m;
        selChord = m.chords.find(c => c.id === selectedChordId) || m.chords[0] || null;
        break;
      }
    }
    if (selMeasure) break;
  }

  if (!selMeasure && doc.rows[0]?.measures[0]) {
    selRow = doc.rows[0];
    selMeasure = doc.rows[0].measures[0];
    selChord = selMeasure.chords[0] || null;
  }

  // Solve best pedal steel grip for a given NnsChordItem in the chart's Key
  const solveBestGripForChordItem = (item: NnsChordItem, anchorFret: number = highlightedFret): GripCandidate | null => {
    const slot = nnsChordItemToChordSlot(item, doc.keyRoot);
    const ch = new Chord(slot.root, slot.type, slot.bass);
    const positions = findChordPositions(ch, psg, false, '4', false, 2, new Set());
    if (!positions.length) return null;
    // Sort by proximity to anchorFret + voicing score
    const sorted = [...positions].sort((a, b) => {
      const distA = Math.abs(a.fret - anchorFret) * 2.5 - (a.score || 0) * 0.1;
      const distB = Math.abs(b.fret - anchorFret) * 2.5 - (b.score || 0) * 0.1;
      return distA - distB;
    });
    return sorted[0];
  };

  // Reconstruct a full GripCandidate for a measure (using stampedGrip if present, otherwise solving voice-led grip)
  const resolveGripForMeasure = (measure: NnsMeasure, anchorFret: number): GripCandidate => {
    const ch0 = measure.chords[0] || { id: 'c_fallback', degree: '1', quality: '' };
    const slot = nnsChordItemToChordSlot(ch0, doc.keyRoot);
    const ch = new Chord(slot.root, slot.type, slot.bass);
    const defaultLabel = `${ch0.degree}${ch0.quality}${ch0.bassDegree ? `/${ch0.bassDegree}` : ''} (${formatConcertChordSlot(slot)})`;

    if (measure.stampedGrip) {
      const g = measure.stampedGrip;
      const tempPsg = psg.getCopy();
      const act: Record<string, boolean> = {};
      (g.mechList || []).forEach(m => {
        act[m] = true;
      });
      tempPsg.applyActuatedState(act);
      const numStrings = tempPsg.notes.length;
      const stringFrets = Array.isArray(g.stringFrets) && g.stringFrets.length === numStrings
        ? [...g.stringFrets]
        : Array.from({ length: numStrings }, (_, sIdx) => (g.strings?.[sIdx] ? g.fret : null));
      const notesData = Array.from({ length: numStrings }, (_, sIdx) => {
        if (!g.strings?.[sIdx]) return null;
        const f = stringFrets[sIdx] !== null && stringFrets[sIdx] !== undefined ? stringFrets[sIdx]! : g.fret;
        return tempPsg.getNoteAt(sIdx, f);
      });
      let bassStringIdx = -1;
      let lowestMidi = 999;
      notesData.forEach((d, sIdx) => {
        if (g.strings?.[sIdx] && d?.note && d.note.num < lowestMidi) {
          lowestMidi = d.note.num;
          bassStringIdx = sIdx;
        }
      });
      ch.name = g.customLabel || defaultLabel;
      return {
        fret: g.fret,
        isSlant: Boolean(g.isSlant),
        mechList: g.mechList || [],
        mechLabel: g.mechLabel || 'Open',
        strings: g.strings || [],
        stringFrets,
        notesData,
        bassStringIdx,
        chord: ch
      };
    }

    const solved = solveBestGripForChordItem(ch0, anchorFret);
    if (solved) {
      const copyCh = new Chord(slot.root, slot.type, slot.bass);
      copyCh.name = defaultLabel;
      return {
        ...solved,
        chord: copyCh
      };
    }

    const notesAtFret = psg.getNotesAt(anchorFret);
    const ev = ch.evaluateVoicingAtFret(notesAtFret);
    ch.name = defaultLabel;
    return {
      fret: anchorFret,
      isSlant: false,
      mechList: [],
      mechLabel: 'Open',
      strings: ev ? ev.strings : notesAtFret.map((d, idx) => (idx >= 2 && idx <= 5 && d?.note ? (ch.contains(d) || 'R') : 0)),
      stringFrets: Array(psg.notes.length).fill(anchorFret),
      notesData: notesAtFret,
      bassStringIdx: ev ? ev.bassStringIdx : 5,
      chord: ch
    };
  };

  // Compute flatMeasures and voice-led chartFretboardSteps across all measures in the chart
  const { flatMeasures, chartFretboardSteps } = React.useMemo(() => {
    const measures: NnsMeasure[] = [];
    doc.rows.forEach(r => r.measures.forEach(m => measures.push(m)));
    let runningAnchor = 3;
    const steps: ProgressionPathStep[] = measures.map((m, idx) => {
      const g = resolveGripForMeasure(m, runningAnchor);
      const prevFret = idx > 0 ? runningAnchor : g.fret;
      runningAnchor = g.fret;
      return {
        ...g,
        candidateIdx: 0,
        allCandidates: [g],
        transition: null,
        stepIndex: idx,
        fretJump: idx === 0 ? 0 : Math.abs(g.fret - prevFret),
        commonToneCount: 0
      };
    });
    return { flatMeasures: measures, chartFretboardSteps: steps };
  }, [doc.rows, doc.keyRoot, psg.notes.join(',')]);

  const activeMeasureIdx = React.useMemo(() => {
    const targetId = isPlayingChart && activePlayMeasureId ? activePlayMeasureId : (selMeasure?.id || selectedMeasureId);
    const idx = flatMeasures.findIndex(m => m.id === targetId);
    return idx >= 0 ? idx : 0;
  }, [flatMeasures, isPlayingChart, activePlayMeasureId, selMeasure?.id, selectedMeasureId]);

  // Sync chart fretboard ribbon state up to App
  React.useEffect(() => {
    if (onSyncChartFretboardState) {
      onSyncChartFretboardState({
        steps: chartFretboardSteps,
        selectedIdx: activeMeasureIdx,
        isPlaying: isPlayingChart
      });
    }
  }, [chartFretboardSteps, activeMeasureIdx, isPlayingChart]);

  type ChartDragStampType =
    | 'grip'
    | 'tab'
    | 'notation'
    | 'chord_grip'
    | 'rhythm_fig'
    | 'measure_reorder'
    | 'row_reorder'
    | 'chord_reorder'
    | 'lyrics';

  const [draggedGripMeasureId, setDraggedGripMeasureId] = React.useState<string | null>(null);
  const [draggedRowId, setDraggedRowId] = React.useState<string | null>(null);
  const [draggedStampType, setDraggedStampType] = React.useState<ChartDragStampType | null>(null);
  const [draggedSourceChordId, setDraggedSourceChordId] = React.useState<string | null>(null);
  const [dragOverMeasureId, setDragOverMeasureId] = React.useState<string | null>(null);
  const [dragOverChordId, setDragOverChordId] = React.useState<string | null>(null);

  const serializeDragPayload = (
    measureId: string,
    type: ChartDragStampType,
    chordId?: string | null,
    rowId?: string | null
  ) => JSON.stringify({ measureId, type, chordId: chordId || null, rowId: rowId || null });

  const parseDragPayload = (
    raw: string
  ): {
    measureId: string;
    type: ChartDragStampType;
    chordId: string | null;
    rowId?: string | null;
  } | null => {
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      if (parsed && (typeof parsed.measureId === 'string' || typeof parsed.rowId === 'string')) {
        return {
          measureId: parsed.measureId || '',
          type: parsed.type || draggedStampType || 'grip',
          chordId: parsed.chordId || null,
          rowId: parsed.rowId || null
        };
      }
    } catch {
      // Legacy plainmeasureId fallback
    }
    return {
      measureId: raw,
      type: draggedStampType || 'grip',
      chordId: draggedSourceChordId || null,
      rowId: draggedRowId || null
    };
  };

  const handleMoveBar = React.useCallback(
    (sourceMeasureId: string, targetMeasureId: string) => {
      if (!sourceMeasureId || !targetMeasureId || sourceMeasureId === targetMeasureId) return;
      const flat: NnsMeasure[] = [];
      const rowSizes: number[] = [];
      doc.rows.forEach(r => {
        rowSizes.push(r.measures.length);
        r.measures.forEach(m => flat.push(m));
      });
      const srcIdx = flat.findIndex(m => m.id === sourceMeasureId);
      const tgtIdx = flat.findIndex(m => m.id === targetMeasureId);
      if (srcIdx < 0 || tgtIdx < 0) return;

      const reordered = [...flat];
      const [moved] = reordered.splice(srcIdx, 1);
      reordered.splice(tgtIdx, 0, moved);

      let cursor = 0;
      const updatedRows = doc.rows.map((r, rIdx) => {
        const len = rowSizes[rIdx] || r.measures.length;
        const slice = reordered.slice(cursor, cursor + len);
        cursor += len;
        return { ...r, measures: slice };
      });
      updateDoc({ ...doc, rows: updatedRows });
      setSelectedMeasureId(moved.id);
      flashLibraryStatus(`Moved bar M${srcIdx + 1} to position M${tgtIdx + 1}.`);
    },
    [doc]
  );

  const handleMoveSelectedMeasure = React.useCallback(
    (dir: -1 | 1) => {
      if (!selMeasure) return;
      const curIdx = flatMeasures.findIndex(m => m.id === selMeasure.id);
      const targetIdx = curIdx + dir;
      if (curIdx < 0 || targetIdx < 0 || targetIdx >= flatMeasures.length) return;
      handleMoveBar(selMeasure.id, flatMeasures[targetIdx].id);
    },
    [selMeasure, flatMeasures, handleMoveBar]
  );

  const handleMoveRowToIndex = React.useCallback(
    (sourceRowId: string, targetRowIdx: number) => {
      const srcIdx = doc.rows.findIndex(r => r.id === sourceRowId);
      if (srcIdx < 0 || targetRowIdx < 0 || targetRowIdx >= doc.rows.length || srcIdx === targetRowIdx) {
        return;
      }
      const nextRows = [...doc.rows];
      const [movedRow] = nextRows.splice(srcIdx, 1);
      nextRows.splice(targetRowIdx, 0, movedRow);
      updateDoc({ ...doc, rows: nextRows });
      flashLibraryStatus(`Moved chart row to position #${targetRowIdx + 1}.`);
    },
    [doc]
  );

  const handleMoveSplitChord = React.useCallback(
    (dir: -1 | 1) => {
      if (!selMeasure || !selChord || selMeasure.chords.length <= 1) return;
      const curIdx = selMeasure.chords.findIndex(c => c.id === selChord.id);
      const tgtIdx = curIdx + dir;
      if (curIdx < 0 || tgtIdx < 0 || tgtIdx >= selMeasure.chords.length) return;
      const nextChords = [...selMeasure.chords];
      const [movedCh] = nextChords.splice(curIdx, 1);
      nextChords.splice(tgtIdx, 0, movedCh);
      const updatedRows = doc.rows.map(r => ({
        ...r,
        measures: r.measures.map(m => (m.id === selMeasure!.id ? { ...m, chords: nextChords } : m))
      }));
      updateDoc({ ...doc, rows: updatedRows });
    },
    [doc, selMeasure, selChord]
  );

  const currentElementScale = React.useMemo(() => {
    if (!selMeasure) return 1;
    if (selectedElementType === 'chord') return selChord?.scale ?? selMeasure.elementScale ?? 1;
    if (selectedElementType === 'notation') {
      return selChord?.stampedNotation?.scale ?? selMeasure.stampedNotation?.scale ?? selMeasure.notationScale ?? 1;
    }
    if (selectedElementType === 'grip') {
      return selChord?.stampedGrip?.scale ?? selMeasure.stampedGrip?.scale ?? selMeasure.gripScale ?? 1;
    }
    if (selectedElementType === 'tab') {
      return selMeasure.stampedTabScale ?? 1;
    }
    if (selectedElementType === 'lyrics') return selMeasure.lyricsScale ?? 1;
    if (selectedElementType === 'row') return selRow?.rowScale ?? 1;
    return selMeasure.elementScale ?? 1;
  }, [selMeasure, selChord, selRow, selectedElementType]);

  const handleScaleSelectedElement = React.useCallback(
    (nextScale: number) => {
      const clamped = Math.max(0.65, Math.min(1.6, Number(nextScale.toFixed(2))));
      if (selectedElementType === 'row' && selRow) {
        updateDoc({
          ...doc,
          rows: doc.rows.map(r => (r.id === selRow!.id ? { ...r, rowScale: clamped } : r))
        });
        return;
      }
      if (!selMeasure) return;
      const updatedRows = doc.rows.map(r => ({
        ...r,
        measures: r.measures.map(m => {
          if (m.id !== selMeasure!.id) return m;
          if (selectedElementType === 'chord' && selChord) {
            return {
              ...m,
              chords: m.chords.map(c => (c.id === selChord!.id ? { ...c, scale: clamped } : c))
            };
          }
          if (selectedElementType === 'notation') {
            return {
              ...m,
              notationScale: clamped,
              stampedNotation: m.stampedNotation ? { ...m.stampedNotation, scale: clamped } : m.stampedNotation,
              chords: m.chords.map(c =>
                c.id === selChord?.id && c.stampedNotation
                  ? { ...c, stampedNotation: { ...c.stampedNotation, scale: clamped } }
                  : c
              )
            };
          }
          if (selectedElementType === 'grip') {
            return {
              ...m,
              gripScale: clamped,
              stampedGrip: m.stampedGrip ? { ...m.stampedGrip, scale: clamped } : m.stampedGrip,
              chords: m.chords.map(c =>
                c.id === selChord?.id && c.stampedGrip
                  ? { ...c, stampedGrip: { ...c.stampedGrip, scale: clamped } }
                  : c
              )
            };
          }
          if (selectedElementType === 'tab') {
            return { ...m, stampedTabScale: clamped };
          }
          if (selectedElementType === 'lyrics') {
            return { ...m, lyricsScale: clamped };
          }
          return { ...m, elementScale: clamped };
        })
      }));
      updateDoc({ ...doc, rows: updatedRows });
    },
    [doc, selMeasure, selChord, selRow, selectedElementType]
  );

  const updateElementScaleById = React.useCallback(
    (
      measId: string,
      target: 'measure' | 'chord' | 'notation' | 'grip' | 'tab' | 'lyrics',
      nextScale: number,
      chordId?: string
    ) => {
      const clamped = Math.max(0.65, Math.min(1.6, Number(nextScale.toFixed(2))));
      const latest = docRef.current;
      updateDoc(
        {
          ...latest,
          rows: latest.rows.map(r => ({
            ...r,
            measures: r.measures.map(m => {
              if (m.id !== measId) return m;
              if (target === 'chord' && chordId) {
                return {
                  ...m,
                  chords: m.chords.map(c => (c.id === chordId ? { ...c, scale: clamped } : c))
                };
              }
              if (target === 'notation') {
                if (chordId) {
                  return {
                    ...m,
                    chords: m.chords.map(c =>
                      c.id === chordId && c.stampedNotation
                        ? { ...c, stampedNotation: { ...c.stampedNotation, scale: clamped } }
                        : c
                    )
                  };
                }
                return {
                  ...m,
                  notationScale: clamped,
                  stampedNotation: m.stampedNotation
                    ? { ...m.stampedNotation, scale: clamped }
                    : m.stampedNotation
                };
              }
              if (target === 'grip') {
                if (chordId) {
                  return {
                    ...m,
                    chords: m.chords.map(c =>
                      c.id === chordId && c.stampedGrip
                        ? { ...c, stampedGrip: { ...c.stampedGrip, scale: clamped } }
                        : c
                    )
                  };
                }
                return {
                  ...m,
                  gripScale: clamped,
                  stampedGrip: m.stampedGrip ? { ...m.stampedGrip, scale: clamped } : m.stampedGrip
                };
              }
              if (target === 'tab') {
                return { ...m, stampedTabScale: clamped };
              }
              if (target === 'lyrics') {
                return { ...m, lyricsScale: clamped };
              }
              return { ...m, elementScale: clamped };
            })
          }))
        },
        false
      );
    },
    [updateDoc]
  );

  const handlePlayTabPhrase = React.useCallback(
    (steps: TabStep[]) => {
      const playable = (steps || []).filter(st => st && st.type !== 'bar');
      if (playable.length === 0) return;
      soundEngine.init();
      soundEngine.stopAllVoices();
      const bpm = Math.max(40, doc.bpm || 100);
      const secPerBeat = 60 / bpm;
      let accBeats = 0;
      playable.forEach(st => {
        const durBeats = Math.max(0.25, getStepBeatLength(st, true));
        const startMs = Math.round(accBeats * secPerBeat * 1000);
        const durSec = Math.max(0.18, durBeats * secPerBeat * 0.92);
        if (st.type !== 'rest' && st.notes) {
          soundEngine.scheduleTimeout(() => {
            Object.entries(st.notes || {}).forEach(([sKey, noteVal]) => {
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
                duration: durSec
              });
            });
          }, startMs);
        }
        accBeats += durBeats;
      });
    },
    [doc.bpm, psg]
  );

  const handlePlayEngravedSnippet = React.useCallback(
    (meas: NnsMeasure, ch?: NnsChordItem) => {
      const stamp = ch?.stampedNotation || meas.stampedNotation;
      const melodySummary = ch?.chordMelodyNumbers || meas.melodyNumbers || stamp?.rawSummary || '';
      const bpm = Math.max(40, doc.bpm || 100);
      const secPerBeat = 60 / bpm;
      const keyPc = new Note(doc.keyRoot || 'C').getPitchClass();
      const DEGREE_OFFSET: Record<string, number> = {
        '1': 0,
        b2: 1,
        '#1': 1,
        '2': 2,
        b3: 3,
        '#2': 3,
        '3': 4,
        '4': 5,
        '#4': 6,
        b5: 6,
        '5': 7,
        '#5': 8,
        b6: 8,
        '6': 9,
        bb7: 9,
        b7: 10,
        '#6': 10,
        '7': 11
      };
      const DUR_BEATS: Record<string, number> = { w: 4, h: 2, q: 1, '8': 0.5, '16': 0.25 };

      soundEngine.init();
      soundEngine.stopAllVoices();

      if (stamp && (stamp.mode === 'slash' || stamp.mode === 'rhythm') && (stamp.events || []).length > 0) {
        const targetChord = ch || meas.chords[0] || { id: 'tmp', degree: '1', quality: '' };
        const slot = nnsChordItemToChordSlot(targetChord, doc.keyRoot);
        const chordObj = new Chord(slot.root, slot.type || 'M', slot.bass);
        const chordMidis = chordObj.tones.slice(0, 4).map(t => t.note.num);
        let accBeats = 0;
        (stamp.events || []).forEach(ev => {
          const baseBeats = DUR_BEATS[ev.duration || 'q'] || 1;
          const beats = baseBeats * (ev.dotted ? 1.5 : 1) * (ev.triplet ? 2 / 3 : 1);
          const startMs = Math.round(accBeats * secPerBeat * 1000);
          const durSec = Math.max(0.16, beats * secPerBeat * 0.88);
          if (!ev.isRest && ev.degree !== 'R') {
            soundEngine.scheduleTimeout(() => {
              chordMidis.slice(0, 4).forEach((m: number) => soundEngine.playNote(new Note(m), { duration: durSec }));
            }, startMs);
          }
          accBeats += beats;
        });
        return;
      }

      if (stamp && (stamp.events || []).length > 0) {
        let accBeats = 0;
        (stamp.events || []).forEach(ev => {
          const baseBeats = DUR_BEATS[ev.duration || 'q'] || 1;
          const beats = baseBeats * (ev.dotted ? 1.5 : 1) * (ev.triplet ? 2 / 3 : 1);
          const startMs = Math.round(accBeats * secPerBeat * 1000);
          const durSec = Math.max(0.18, beats * secPerBeat * 0.92);
          if (!ev.isRest && ev.degree && ev.degree !== 'R') {
            const raw = String(ev.degree).trim();
            const up = raw.includes('↑') || raw.includes('^');
            const dn = raw.includes('↓') || raw.includes('v');
            const cleanDeg = raw.replace(/[↑↓^v]/g, '');
            const semi = DEGREE_OFFSET[cleanDeg];
            if (semi !== undefined) {
              const midi =
                60 +
                keyPc +
                semi +
                (ev.octaveShift ? ev.octaveShift * 12 : 0) +
                (up ? 12 : 0) -
                (dn ? 12 : 0);
              soundEngine.scheduleTimeout(() => {
                soundEngine.playNote(new Note(midi), { duration: durSec });
              }, startMs);
            }
          }
          accBeats += beats;
        });
        return;
      }

      const tokens = parseMelodyDegreeTokens(melodySummary);
      if (tokens.length > 0) {
        let accBeats = 0;
        tokens.forEach(tok => {
          const durPart = tok.raw.includes(':') ? tok.raw.split(':')[1] : 'q';
          const baseDur = durPart.replace('.', '');
          const beats = (DUR_BEATS[baseDur] || 1) * (durPart.includes('.') ? 1.5 : 1);
          const startMs = Math.round(accBeats * secPerBeat * 1000);
          const durSec = Math.max(0.18, beats * secPerBeat * 0.92);
          if (tok.degree.toUpperCase() !== 'R') {
            const cleanDeg = tok.degree.replace(/[↑↓^v]/g, '');
            const semi = DEGREE_OFFSET[cleanDeg];
            if (semi !== undefined) {
              const up = tok.raw.includes('↑') || tok.raw.includes('^');
              const dn = tok.raw.includes('↓') || tok.raw.includes('v');
              const midi = 60 + keyPc + semi + (up ? 12 : 0) - (dn ? 12 : 0);
              soundEngine.scheduleTimeout(() => {
                soundEngine.playNote(new Note(midi), { duration: durSec });
              }, startMs);
            }
          }
          accBeats += beats;
        });
      }
    },
    [doc.bpm, doc.keyRoot]
  );

  const handleMoveOrSwapStampedGrip = React.useCallback(
    (
      sourceMeasureId: string,
      targetMeasureId: string,
      explicitType?: ChartDragStampType | null,
      explicitSourceChordId?: string | null,
      targetChordId?: string | null
    ) => {
      const srcChordId =
        explicitSourceChordId !== undefined ? explicitSourceChordId : draggedSourceChordId;
      const tgtChordId = targetChordId || null;

      if (!sourceMeasureId || !targetMeasureId) return;
      if (sourceMeasureId === targetMeasureId && srcChordId === tgtChordId) return;

      const mode = explicitType || draggedStampType || 'grip';

      if (mode === 'chord_reorder' && srcChordId) {
        if (sourceMeasureId === targetMeasureId && tgtChordId && srcChordId !== tgtChordId) {
          const updatedRows = doc.rows.map(r => ({
            ...r,
            measures: r.measures.map(m => {
              if (m.id !== sourceMeasureId) return m;
              const sIdx = m.chords.findIndex(c => c.id === srcChordId);
              const tIdx = m.chords.findIndex(c => c.id === tgtChordId);
              if (sIdx < 0 || tIdx < 0) return m;
              const nextCh = [...m.chords];
              const [mv] = nextCh.splice(sIdx, 1);
              nextCh.splice(tIdx, 0, mv);
              return { ...m, chords: nextCh };
            })
          }));
          updateDoc({ ...doc, rows: updatedRows });
          setSelectedMeasureId(targetMeasureId);
          setSelectedChordId(srcChordId);
          flashLibraryStatus('Reordered chord within split measure.');
          return;
        }
        if (sourceMeasureId !== targetMeasureId) {
          let srcChObj: NnsChordItem | null = null;
          let tgtChObj: NnsChordItem | null = null;
          doc.rows.forEach(r =>
            r.measures.forEach(m => {
              if (m.id === sourceMeasureId) {
                srcChObj = m.chords.find(c => c.id === srcChordId) || null;
              }
              if (m.id === targetMeasureId) {
                tgtChObj = (tgtChordId ? m.chords.find(c => c.id === tgtChordId) : m.chords[0]) || null;
              }
            })
          );
          if (!srcChObj || !tgtChObj) return;
          const sCh: NnsChordItem = srcChObj;
          const tCh: NnsChordItem = tgtChObj;
          const updatedRows = doc.rows.map(r => ({
            ...r,
            measures: r.measures.map(m => {
              if (m.id === sourceMeasureId) {
                return { ...m, chords: m.chords.map(c => (c.id === sCh.id ? { ...tCh, id: sCh.id } : c)) };
              }
              if (m.id === targetMeasureId) {
                return { ...m, chords: m.chords.map(c => (c.id === tCh.id ? { ...sCh, id: tCh.id } : c)) };
              }
              return m;
            })
          }));
          updateDoc({ ...doc, rows: updatedRows });
          setSelectedMeasureId(targetMeasureId);
          setSelectedChordId(tCh.id);
          flashLibraryStatus('Swapped chord across measures.');
          return;
        }
      }

      if (mode === 'lyrics') {
        let srcLyrics: string | undefined;
        let tgtLyrics: string | undefined;
        doc.rows.forEach(r =>
          r.measures.forEach(m => {
            if (m.id === sourceMeasureId) srcLyrics = m.lyricsBelow;
            if (m.id === targetMeasureId) tgtLyrics = m.lyricsBelow;
          })
        );
        const updatedRows = doc.rows.map(r => ({
          ...r,
          measures: r.measures.map(m => {
            if (m.id === sourceMeasureId) return { ...m, lyricsBelow: tgtLyrics };
            if (m.id === targetMeasureId) return { ...m, lyricsBelow: srcLyrics };
            return m;
          })
        }));
        updateDoc({ ...doc, rows: updatedRows });
        setSelectedMeasureId(targetMeasureId);
        flashLibraryStatus('Moved lyric text to target bar.');
        return;
      }

      if (mode === 'tab') {
        if (sourceMeasureId === targetMeasureId) return;
        let srcSteps: TabStep[] | null = null;
        let srcLabel: string | undefined;
        let srcLayer: 'notation' | 'tab' | 'both' | undefined;
        let srcSpan: number | undefined;
        let tgtSteps: TabStep[] | null = null;
        let tgtLabel: string | undefined;
        let tgtLayer: 'notation' | 'tab' | 'both' | undefined;
        let tgtSpan: number | undefined;

        for (const r of doc.rows) {
          for (const m of r.measures) {
            if (m.id === sourceMeasureId) {
              srcSteps = m.stampedTabSteps || null;
              srcLabel = m.stampedTabLabel;
              srcLayer = m.stampedLayerMode;
              srcSpan = m.stampedPhraseSpanBars;
            }
            if (m.id === targetMeasureId) {
              tgtSteps = m.stampedTabSteps || null;
              tgtLabel = m.stampedTabLabel;
              tgtLayer = m.stampedLayerMode;
              tgtSpan = m.stampedPhraseSpanBars;
            }
          }
        }
        if (!srcSteps) return;
        const updatedRows = doc.rows.map(r => ({
          ...r,
          measures: r.measures.map(m => {
            if (m.id === sourceMeasureId) {
              return {
                ...m,
                stampedTabSteps: tgtSteps,
                stampedTabLabel: tgtLabel,
                stampedLayerMode: tgtLayer,
                stampedPhraseSpanBars: tgtSpan
              };
            }
            if (m.id === targetMeasureId) {
              return {
                ...m,
                stampedTabSteps: srcSteps,
                stampedTabLabel: srcLabel,
                stampedLayerMode: srcLayer,
                stampedPhraseSpanBars: srcSpan
              };
            }
            return m;
          })
        }));
        updateDoc({ ...doc, rows: updatedRows });
        setSelectedMeasureId(targetMeasureId);
        flashLibraryStatus('Moved stamped phrase to target measure.');
        return;
      }

      if (mode === 'rhythm_fig') {
        let srcFigId: string | undefined;
        for (const r of doc.rows) {
          for (const m of r.measures) {
            if (m.id === sourceMeasureId) {
              if (srcChordId) {
                const ch = m.chords.find(c => c.id === srcChordId);
                srcFigId = ch?.rhythmStampId;
              } else {
                srcFigId = m.rhythmFigureId || m.chords[0]?.rhythmStampId;
              }
            }
          }
        }
        if (!srcFigId) return;

        const updatedRows = doc.rows.map(r => ({
          ...r,
          measures: r.measures.map(m => {
            let nextChords = m.chords.map(c => ({ ...c }));
            let nextMeas = { ...m, chords: nextChords };

            if (m.id === sourceMeasureId) {
              if (srcChordId) {
                nextMeas.chords = nextMeas.chords.map(c =>
                  c.id === srcChordId ? { ...c, rhythmStampId: undefined } : c
                );
              } else {
                nextMeas.rhythmFigureId = undefined;
              }
            }

            if (m.id === targetMeasureId) {
              const resolvedTgtChordId = tgtChordId || nextMeas.chords[0]?.id;
              if (resolvedTgtChordId && (tgtChordId || srcChordId)) {
                nextMeas.chords = nextMeas.chords.map(c =>
                  c.id === resolvedTgtChordId ? { ...c, rhythmStampId: srcFigId } : c
                );
              } else {
                nextMeas.rhythmFigureId = srcFigId;
              }
            }
            return nextMeas;
          })
        }));
        updateDoc({ ...doc, rows: updatedRows });
        setSelectedMeasureId(targetMeasureId);
        if (tgtChordId) setSelectedChordId(tgtChordId);
        flashLibraryStatus('Moved rhythmic figure stamp.');
        return;
      }

      if (mode === 'notation') {
        let srcNot: any = null;
        let srcMel: string | undefined;
        let srcClef: 'treble' | 'bass' | 'grand' | 'nns_staff' | 'none' | undefined;

        for (const r of doc.rows) {
          for (const m of r.measures) {
            if (m.id === sourceMeasureId) {
              if (srcChordId) {
                const ch = m.chords.find(c => c.id === srcChordId);
                if (ch) {
                  srcNot = ch.stampedNotation || null;
                  srcMel = ch.chordMelodyNumbers;
                  srcClef = ch.chordMelodyClef;
                }
              }
              if (!srcNot && !srcMel) {
                srcNot = m.stampedNotation || null;
                srcMel = m.melodyNumbers;
                srcClef = m.melodyClef;
              }
            }
          }
        }

        if (!srcNot && !srcMel) return;

        // Determine if dropping onto a specific chord or a measure
        const dropToChord = Boolean(tgtChordId || srcChordId);

        const updatedRows = doc.rows.map(r => ({
          ...r,
          measures: r.measures.map(m => {
            let nextMeas: NnsMeasure = {
              ...m,
              chords: m.chords.map(c => ({ ...c }))
            };

            // Clear from source
            if (m.id === sourceMeasureId) {
              if (srcChordId) {
                nextMeas.chords = nextMeas.chords.map(c =>
                  c.id === srcChordId
                    ? {
                        ...c,
                        stampedNotation: null,
                        chordMelodyNumbers: undefined,
                        chordMelodyClef: undefined
                      }
                    : c
                );
              } else {
                nextMeas.stampedNotation = null;
                nextMeas.melodyNumbers = undefined;
              }
            }

            // Apply to target
            if (m.id === targetMeasureId) {
              if (dropToChord) {
                const destChordId = tgtChordId || nextMeas.chords[0]?.id;
                if (destChordId) {
                  nextMeas.chords = nextMeas.chords.map(c =>
                    c.id === destChordId
                      ? {
                          ...c,
                          stampedNotation: srcNot,
                          chordMelodyNumbers: srcMel,
                          chordMelodyClef: srcClef
                        }
                      : c
                  );
                }
              } else {
                nextMeas.stampedNotation = srcNot;
                nextMeas.melodyNumbers = srcMel;
                if (srcClef) nextMeas.melodyClef = srcClef;
              }
            }

            return nextMeas;
          })
        }));

        updateDoc({ ...doc, rows: updatedRows });
        setSelectedMeasureId(targetMeasureId);
        if (tgtChordId) {
          setSelectedChordId(tgtChordId);
        } else {
          const targetMeas = flatMeasures.find(m => m.id === targetMeasureId);
          if (targetMeas) setSelectedChordId(targetMeas.chords[0]?.id || null);
        }
        flashLibraryStatus(
          dropToChord
            ? 'Moved stamped notation to target chord.'
            : 'Moved engraved notation stamp to target measure.'
        );
        return;
      }

      // 'grip' or 'chord_grip'
      let sourceGrip: NnsStampedGrip | null = null;
      for (const r of doc.rows) {
        for (const m of r.measures) {
          if (m.id === sourceMeasureId) {
            if (srcChordId) {
              const ch = m.chords.find(c => c.id === srcChordId);
              sourceGrip = ch?.stampedGrip || null;
            }
            if (!sourceGrip) {
              sourceGrip = m.stampedGrip || null;
            }
          }
        }
      }
      if (!sourceGrip) return;

      const dropToChordGrip = Boolean(tgtChordId || (mode === 'chord_grip' && srcChordId));

      const updatedRows = doc.rows.map(r => ({
        ...r,
        measures: r.measures.map(m => {
          let nextMeas: NnsMeasure = {
            ...m,
            chords: m.chords.map(c => ({ ...c }))
          };

          if (m.id === sourceMeasureId) {
            if (srcChordId) {
              nextMeas.chords = nextMeas.chords.map(c =>
                c.id === srcChordId ? { ...c, stampedGrip: null } : c
              );
            } else {
              nextMeas.stampedGrip = null;
            }
          }

          if (m.id === targetMeasureId) {
            if (dropToChordGrip) {
              const destChordId = tgtChordId || nextMeas.chords[0]?.id;
              if (destChordId) {
                nextMeas.chords = nextMeas.chords.map(c =>
                  c.id === destChordId ? { ...c, stampedGrip: sourceGrip } : c
                );
              }
            } else {
              nextMeas.stampedGrip = sourceGrip;
            }
          }
          return nextMeas;
        })
      }));
      updateDoc({ ...doc, rows: updatedRows });
      setSelectedMeasureId(targetMeasureId);
      if (tgtChordId) {
        setSelectedChordId(tgtChordId);
      } else {
        const targetMeas = flatMeasures.find(m => m.id === targetMeasureId);
        if (targetMeas) {
          setSelectedChordId(targetMeas.chords[0]?.id || null);
        }
      }
      flashLibraryStatus(
        dropToChordGrip
          ? 'Moved stamped grip to target chord.'
          : 'Moved stamped grip to target measure.'
      );
    },
    [doc, flatMeasures, draggedStampType, draggedSourceChordId]
  );

  // Keyboard arrow-key navigation across NnsMeasures (syncs Fretboard & Pedal Bay automatically)
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isInspectorModalOpen) return;
      const activeEl = document.activeElement;
      if (
        activeEl &&
        (activeEl.tagName === 'INPUT' ||
          activeEl.tagName === 'TEXTAREA' ||
          activeEl.tagName === 'SELECT' ||
          (activeEl as HTMLElement).isContentEditable)
      ) {
        return;
      }
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
      if (flatMeasures.length === 0) return;

      e.preventDefault();
      let nextIdx = activeMeasureIdx;
      if (e.key === 'ArrowLeft') {
        nextIdx = Math.max(0, activeMeasureIdx - 1);
      } else if (e.key === 'ArrowRight') {
        nextIdx = Math.min(flatMeasures.length - 1, activeMeasureIdx + 1);
      } else if (e.key === 'ArrowUp') {
        nextIdx = Math.max(0, activeMeasureIdx - 4);
      } else if (e.key === 'ArrowDown') {
        nextIdx = Math.min(flatMeasures.length - 1, activeMeasureIdx + 4);
      }
      const nextMeas = flatMeasures[nextIdx];
      if (nextMeas) {
        setSelectedMeasureId(nextMeas.id);
        setSelectedChordId(nextMeas.chords[0]?.id || null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [flatMeasures, activeMeasureIdx, isInspectorModalOpen]);

  // Sync main fingerboard when selecting a measure in Chart Writer (while frozen)
  React.useEffect(() => {
    if (isPlayingChart) return;
    const step = chartFretboardSteps[activeMeasureIdx];
    if (step && onSelectGripOnNeck) {
      onSelectGripOnNeck(step);
    }
  }, [activeMeasureIdx, chartFretboardSteps, isPlayingChart]);

  // Audition single chord (or stamped grip if measure has one) and animate on neck
  const handleAuditionChord = (item: NnsChordItem, measure?: NnsMeasure) => {
    soundEngine.init();
    if (measure) {
      const resolvedGrip = resolveGripForMeasure(measure, highlightedFret);
      soundEngine.strumGrip(resolvedGrip.notesData || psg.getNotesAt(resolvedGrip.fret), resolvedGrip.strings);
      if (onSelectGripOnNeck) {
        onSelectGripOnNeck(resolvedGrip);
      }
      return;
    }

    const bestGrip = solveBestGripForChordItem(item, highlightedFret);
    if (bestGrip) {
      soundEngine.strumGrip(bestGrip.notesData || psg.getNotesAt(bestGrip.fret), bestGrip.strings);
      if (onSelectGripOnNeck) {
        onSelectGripOnNeck(bestGrip);
      }
    } else {
      const slot = nnsChordItemToChordSlot(item, doc.keyRoot);
      const ch = new Chord(slot.root, slot.type, slot.bass);
      const notesAtFret = psg.getNotesAt(highlightedFret);
      const ev = ch.evaluateVoicingAtFret(notesAtFret);
      const mask = ev ? ev.strings : notesAtFret.map(d => (d?.note ? ch.contains(d) || 'R' : 0));
      soundEngine.strumGrip(notesAtFret, mask);
    }
  };

  // Play through the entire chart with optional Metronome Click & 1-Bar Count-In
  React.useEffect(() => {
    if (!isPlayingChart) {
      setActivePlayMeasureId(null);
      setActiveBeatPulseIdx(-1);
      return;
    }
    soundEngine.ensureRunning();
    const allMeasures: NnsMeasure[] = [];
    doc.rows.forEach(r => r.measures.forEach(m => allMeasures.push(m)));
    if (!allMeasures.length) {
      setIsPlayingChart(false);
      return;
    }

    const secPerBeat = 60 / Math.max(40, Math.min(240, doc.bpm));
    const beatMs = Math.round(secPerBeat * 1000);
    const beatsPerMeasure = getBeatsPerMeasure(doc.timeSig);
    const measureDurationMs = Math.round(beatsPerMeasure * secPerBeat * 1000);
    let mIdx = countInEnabled ? -1 : 0;
    const subTimers: any[] = [];

    const playStep = () => {
      if (mIdx >= allMeasures.length) {
        setIsPlayingChart(false);
        setActivePlayMeasureId(null);
        setActiveBeatPulseIdx(-1);
        return;
      }

      // Schedule woodblock clicks & visual beat pulse for each beat in the bar
      for (let b = 0; b < beatsPerMeasure; b++) {
        const t = setTimeout(() => {
          setActiveBeatPulseIdx(b);
          if (metronomeClickEnabled || mIdx < 0) {
            soundEngine.playMetronomeClick(b === 0);
          }
        }, b * beatMs);
        subTimers.push(t);
      }

      if (mIdx < 0) {
        // Count-In Measure
        setActivePlayMeasureId(allMeasures[0]?.id || null);
        mIdx++;
        return;
      }

      const meas = allMeasures[mIdx];
      setActivePlayMeasureId(meas.id);
      setSelectedMeasureId(meas.id);
      setSelectedChordId(meas.chords[0]?.id || null);

      if (meas.chords.length === 1 || meas.stampedGrip) {
        handleAuditionChord(meas.chords[0], meas);
      } else if (meas.chords.length > 1) {
        meas.chords.forEach((ch, cIdx) => {
          const delayMs = (measureDurationMs / meas.chords.length) * cIdx;
          const ct = setTimeout(() => {
            handleAuditionChord(ch);
          }, delayMs);
          subTimers.push(ct);
        });
      }

      mIdx++;
    };

    playStep();
    const interval = setInterval(playStep, measureDurationMs);
    return () => {
      clearInterval(interval);
      subTimers.forEach(t => clearTimeout(t));
    };
  }, [isPlayingChart, doc.bpm, doc.timeSig, doc.keyRoot, doc.rows, metronomeClickEnabled, countInEnabled]);

  // Transpose Chart Key (using Smart Key Signatures: Db, Eb, Ab, Bb)
  const handleTransposeKey = (semitones: number) => {
    const curPC = Note.pitchClassFromName(doc.keyRoot);
    const nextRoot = CHROMATIC_SMART[((curPC + semitones) % 12 + 12) % 12];
    Note.setGlobalPreferFlats(isSmartFlatKey(nextRoot));
    updateDoc({ ...doc, keyRoot: nextRoot });
  };

  // Modify chord on selected measure
  const handleUpdateSelectedChord = (updater: (prev: NnsChordItem) => NnsChordItem) => {
    if (!selMeasure || !selChord) return;
    const updatedRows = doc.rows.map(r => ({
      ...r,
      measures: r.measures.map(m => {
        if (m.id !== selMeasure!.id) return m;
        return {
          ...m,
          chords: m.chords.map(c => (c.id === selChord!.id ? updater(c) : c))
        };
      })
    }));
    updateDoc({ ...doc, rows: updatedRows });
  };

  // Modify row attributes
  const handleUpdateSelectedRow = (updater: (prev: NnsChartRow) => NnsChartRow) => {
    if (!selRow) return;
    const updatedRows = doc.rows.map(r => (r.id === selRow!.id ? updater(r) : r));
    updateDoc({ ...doc, rows: updatedRows });
  };

  // Modify measure attributes
  const handleUpdateSelectedMeasure = (updater: (prev: NnsMeasure) => NnsMeasure) => {
    if (!selMeasure) return;
    const updatedRows = doc.rows.map(r => ({
      ...r,
      measures: r.measures.map(m => (m.id === selMeasure!.id ? updater(m) : m))
    }));
    updateDoc({ ...doc, rows: updatedRows });
  };

  // Add chord to selected measure (split bar)
  const handleAddChordToMeasure = () => {
    if (!selMeasure) return;
    if (selMeasure.chords.length >= 4) return;
    const newChord: NnsChordItem = {
      id: `c_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      degree: '5',
      quality: '',
      hashMarks: 0
    };
    const updatedChords = [...selMeasure.chords, newChord];
    handleUpdateSelectedMeasure(m => ({ ...m, chords: updatedChords }));
    setSelectedChordId(newChord.id);
  };

  // Delete chord from measure
  const handleDeleteChordFromMeasure = (chordId: string) => {
    if (!selMeasure || selMeasure.chords.length <= 1) return;
    const nextChords = selMeasure.chords.filter(c => c.id !== chordId);
    handleUpdateSelectedMeasure(m => ({ ...m, chords: nextChords }));
    setSelectedChordId(nextChords[0]?.id || null);
  };

  // Copy & Paste Measure (Score Clipboard)
  const handleCopyMeasure = () => {
    if (!selMeasure) return;
    setCopiedMeasure(JSON.parse(JSON.stringify(selMeasure)));
  };

  const handlePasteMeasure = () => {
    if (!selMeasure || !copiedMeasure) return;
    const cloned: NnsMeasure = JSON.parse(JSON.stringify(copiedMeasure));
    cloned.id = selMeasure.id;
    cloned.chords = cloned.chords.map((c, idx) => ({
      ...c,
      id: `c_paste_${Date.now()}_${idx}`
    }));
    handleUpdateSelectedMeasure(() => cloned);
    setSelectedChordId(cloned.chords[0]?.id || null);
  };

  // Apply Functional Harmony Next-Chord Suggestion
  const handleApplyChordSuggestion = (
    sug: FunctionalChordSuggestion,
    mode: 'replace' | 'split' | 'next_measure'
  ) => {
    if (!selMeasure) return;
    if (mode === 'replace') {
      handleUpdateSelectedChord(ch => ({
        ...ch,
        degree: sug.degree,
        quality: sug.quality,
        bassDegree: sug.bassDegree
      }));
    } else if (mode === 'split') {
      if (selMeasure.chords.length >= 4) return;
      const newChord: NnsChordItem = {
        id: `c_fn_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        degree: sug.degree,
        quality: sug.quality,
        bassDegree: sug.bassDegree
      };
      const updatedChords = [...selMeasure.chords, newChord];
      handleUpdateSelectedMeasure(m => ({ ...m, chords: updatedChords }));
      setSelectedChordId(newChord.id);
      handleAuditionChord(newChord);
    } else if (mode === 'next_measure') {
      const flatMeasures: NnsMeasure[] = [];
      doc.rows.forEach(r => r.measures.forEach(m => flatMeasures.push(m)));
      const curIdx = flatMeasures.findIndex(m => m.id === selMeasure!.id);
      const targetMeas = curIdx >= 0 && curIdx + 1 < flatMeasures.length ? flatMeasures[curIdx + 1] : null;
      if (targetMeas) {
        const newCh: NnsChordItem = {
          id: `c_fn_${Date.now()}`,
          degree: sug.degree,
          quality: sug.quality,
          bassDegree: sug.bassDegree
        };
        const updatedRows = doc.rows.map(r => ({
          ...r,
          measures: r.measures.map(m =>
            m.id === targetMeas.id ? { ...m, chords: [newCh] } : m
          )
        }));
        updateDoc({ ...doc, rows: updatedRows });
        setSelectedMeasureId(targetMeas.id);
        setSelectedChordId(newCh.id);
        handleAuditionChord(newCh);
      }
    }
  };

  // Apply 4-Bar Cadence Macro Template to Active Row
  const handleApplyCadenceMacroToRow = (macro: CadenceMacroPreset) => {
    if (!selRow) return;
    const updatedRows = doc.rows.map(r => {
      if (r.id !== selRow!.id) return r;
      const nextMeasures: NnsMeasure[] = macro.measures.map((mDef, idx) => {
        const existingM = r.measures[idx];
        return {
          ...(existingM || {}),
          id: existingM?.id || `m_mac_${Date.now()}_${idx}`,
          boxed: mDef.boxed ?? existingM?.boxed,
          dynamicMark: mDef.dynamicMark ?? existingM?.dynamicMark,
          hairpin: mDef.hairpin ?? existingM?.hairpin,
          chords: mDef.chords.map((cDef, cIdx) => ({
            id: `c_mac_${Date.now()}_${idx}_${cIdx}`,
            degree: cDef.degree,
            quality: cDef.quality,
            bassDegree: cDef.bassDegree,
            diamond: cDef.diamond,
            push: cDef.push,
            tieNext: cDef.tieNext,
            hashMarks: cDef.hashMarks,
            cutOff: cDef.cutOff
          }))
        };
      });
      return { ...r, measures: nextMeasures };
    });
    updateDoc({ ...doc, rows: updatedRows });
  };

  // Rapid Score Keyboard Entry Mode Listener
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInputFocused =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        if (isInputFocused) return;
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        if (isInputFocused) return;
        e.preventDefault();
        handleRedo();
        return;
      }

      if (isInputFocused) return;

      // F1..F6 switch Studio Keypad Inspector tabs directly
      const fMap: Record<string, StudioKeypadTab> = {
        F1: 'notes',
        F2: 'harmony',
        F3: 'articulations',
        F4: 'dynamics',
        F5: 'barlines',
        F6: 'melody_steel'
      };
      if (fMap[e.key]) {
        e.preventDefault();
        setActiveKeypadTab(fMap[e.key]);
        return;
      }

      // Space toggles chart audio playback
      if (e.key === ' ' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        setIsPlayingChart(prev => !prev);
        return;
      }

      if (!rapidKeyMode || !selMeasure) return;

      // Scale Degrees 1..7
      if (/^[1-7]$/.test(e.key) && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        const deg = e.key;
        handleUpdateSelectedChord(c => {
          const next = { ...c, degree: deg };
          handleAuditionChord(next, selMeasure || undefined);
          return next;
        });
        return;
      }

      // M or - toggles minor chord quality
      if ((e.key === '-' || e.key.toLowerCase() === 'm') && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        handleUpdateSelectedChord(c => ({ ...c, quality: c.quality === '-' ? '' : '-' }));
        return;
      }

      // Q cycles common chord qualities
      if (e.key.toLowerCase() === 'q' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        const qCycle = ['', '-', '7', 'Δ', '-7', 'sus'];
        handleUpdateSelectedChord(c => {
          const idx = qCycle.indexOf(c.quality || '');
          const nextQ = qCycle[(idx + 1) % qCycle.length];
          return { ...c, quality: nextQ };
        });
        return;
      }

      if (e.key.toLowerCase() === 'd' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        handleUpdateSelectedChord(c => ({ ...c, diamond: !c.diamond }));
        return;
      }

      if ((e.key.toLowerCase() === 'p' || e.key === '^') && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        handleUpdateSelectedChord(c => ({ ...c, push: !c.push }));
        return;
      }

      if (e.key.toLowerCase() === 't' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        handleUpdateSelectedChord(c => ({ ...c, tieNext: !c.tieNext }));
        return;
      }

      // R cycles engraved rhythmic figure stamp on the active chord
      if (e.key.toLowerCase() === 'r' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        const stampIds = [undefined, ...RHYTHM_FIGURE_STAMPS.map(f => f.id)];
        handleUpdateSelectedChord(c => {
          const curIdx = stampIds.indexOf(c.rhythmStampId);
          const nextStamp = stampIds[(curIdx + 1) % stampIds.length];
          return { ...c, rhythmStampId: nextStamp };
        });
        return;
      }

      if (e.key.toLowerCase() === 's' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        handleAddChordToMeasure();
        return;
      }

      if (e.key.toLowerCase() === 'b' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        handleUpdateSelectedMeasure(m => ({ ...m, boxed: !m.boxed }));
        return;
      }

      if (e.key.toLowerCase() === 'c' && !e.altKey) {
        e.preventDefault();
        handleCopyMeasure();
        return;
      }

      if (e.key.toLowerCase() === 'v' && !e.altKey) {
        e.preventDefault();
        handlePasteMeasure();
        return;
      }

      if ((e.key === 'Delete' || e.key === 'Backspace') && selChord && selMeasure.chords.length > 1) {
        e.preventDefault();
        handleDeleteChordFromMeasure(selChord.id);
        return;
      }

      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const flatMeasures: NnsMeasure[] = [];
        doc.rows.forEach(r => r.measures.forEach(m => flatMeasures.push(m)));
        const mIdx = flatMeasures.findIndex(m => m.id === selMeasure!.id);
        if (mIdx === -1) return;
        const cIdx = selMeasure.chords.findIndex(c => c.id === selChord?.id);

        if (e.key === 'ArrowRight') {
          if (cIdx >= 0 && cIdx + 1 < selMeasure.chords.length) {
            setSelectedChordId(selMeasure.chords[cIdx + 1].id);
          } else if (mIdx + 1 < flatMeasures.length) {
            const nextM = flatMeasures[mIdx + 1];
            setSelectedMeasureId(nextM.id);
            setSelectedChordId(nextM.chords[0]?.id || null);
          }
        } else {
          if (cIdx > 0) {
            setSelectedChordId(selMeasure.chords[cIdx - 1].id);
          } else if (mIdx > 0) {
            const prevM = flatMeasures[mIdx - 1];
            setSelectedMeasureId(prevM.id);
            setSelectedChordId(prevM.chords[prevM.chords.length - 1]?.id || null);
          }
        }
        return;
      }

      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (!selRow) return;
        const rIdx = doc.rows.findIndex(r => r.id === selRow!.id);
        const mColIdx = selRow.measures.findIndex(m => m.id === selMeasure!.id);
        const targetRowIdx = e.key === 'ArrowDown' ? rIdx + 1 : rIdx - 1;
        if (targetRowIdx >= 0 && targetRowIdx < doc.rows.length) {
          const targetRow = doc.rows[targetRowIdx];
          const targetMeas =
            targetRow.measures[Math.min(Math.max(0, mColIdx), targetRow.measures.length - 1)];
          if (targetMeas) {
            setSelectedMeasureId(targetMeas.id);
            setSelectedChordId(targetMeas.chords[0]?.id || null);
          }
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // Build NnsStampedGrip from a GripCandidate
  const buildStampedGrip = (grip: GripCandidate, label?: string): NnsStampedGrip => {
    const stringsUsed: string[] = [];
    (grip.strings || []).forEach((r, idx) => {
      if (r) stringsUsed.push(`S${idx + 1}`);
    });
    return {
      fret: grip.fret,
      isSlant: Boolean(grip.isSlant),
      mechList: grip.mechList || [],
      mechLabel: grip.mechLabel || 'Open',
      strings: grip.strings || [],
      stringFrets: grip.stringFrets,
      notesSummary: `F${grip.fret} (${grip.mechLabel || 'Open'}) ${stringsUsed.slice(0, 4).join('·')}`,
      customLabel: label || (grip.chord ? grip.chord.name : undefined)
    };
  };

  // Expose chart fretboard commands to App for On-Neck Ribbon & Frozen Fretboard/Pedal Editing
  if (externalCommandRef) {
    const applyFrozenChartVoicingMutation = (
      mutate: (
        currentGrip: GripCandidate,
        currentSlot: ChordSlot,
        prevSlot: ChordSlot | null,
        nextSlot: ChordSlot | null
      ) => { nextGrip: GripCandidate; nextSlot: ChordSlot }
    ) => {
      if (isPlayingChart) setIsPlayingChart(false);
      const currentMeas = flatMeasures[activeMeasureIdx] || selMeasure;
      const currentGrip = activeGripOverride || chartFretboardSteps[activeMeasureIdx];
      if (!currentMeas || !currentGrip) return;

      const ch0 = currentMeas.chords[0] || { id: `c_${Date.now()}`, degree: '1', quality: '' };
      const currentSlot = nnsChordItemToChordSlot(ch0, doc.keyRoot);
      const prevMeas = flatMeasures[activeMeasureIdx - 1];
      const nextMeas = flatMeasures[activeMeasureIdx + 1];
      const prevSlot = prevMeas?.chords[0] ? nnsChordItemToChordSlot(prevMeas.chords[0], doc.keyRoot) : null;
      const nextSlotAdj = nextMeas?.chords[0] ? nnsChordItemToChordSlot(nextMeas.chords[0], doc.keyRoot) : null;

      const { nextGrip, nextSlot } = mutate(currentGrip, currentSlot, prevSlot, nextSlotAdj);
      const nnsItem = chordSlotToNnsItem(nextSlot, doc.keyRoot);
      const concertName = nextSlot.customChordLabel || formatConcertChordSlot(nextSlot);
      const label = `${nnsItem.degree}${nnsItem.quality}${nnsItem.bassDegree ? `/${nnsItem.bassDegree}` : ''} (${concertName})`;
      if (nextGrip.chord) {
        nextGrip.chord.name = label;
      }

      const updatedRows = doc.rows.map(r => ({
        ...r,
        measures: r.measures.map(m => {
          if (m.id !== currentMeas.id) return m;
          const nextChords = m.chords.length > 0
            ? m.chords.map((c, idx) =>
                idx === 0
                  ? {
                      ...c,
                      degree: nnsItem.degree,
                      quality: nnsItem.quality,
                      bassDegree: nnsItem.bassDegree
                    }
                  : c
              )
            : [
                {
                  id: ch0.id,
                  degree: nnsItem.degree,
                  quality: nnsItem.quality,
                  bassDegree: nnsItem.bassDegree
                }
              ];
          return {
            ...m,
            chords: nextChords,
            stampedGrip: buildStampedGrip(nextGrip, label)
          };
        })
      }));
      updateDoc({ ...doc, rows: updatedRows });
      if (onSelectGripOnNeck) {
        onSelectGripOnNeck(nextGrip);
      }
    };

    externalCommandRef.current = {
      selectMeasureIdx: idx => {
        if (isPlayingChart) setIsPlayingChart(false);
        const meas = flatMeasures[idx];
        const step = chartFretboardSteps[idx];
        if (!meas) return;
        setSelectedMeasureId(meas.id);
        setSelectedChordId(meas.chords[0]?.id || null);
        if (step) {
          soundEngine.init();
          soundEngine.strumGrip(step.notesData || psg.getNotesAt(step.fret), step.strings);
          if (onSelectGripOnNeck) {
            onSelectGripOnNeck(step);
          }
        }
      },
      togglePlay: () => {
        setIsPlayingChart(prev => !prev);
      },
      toggleVoiceAtCell: (stringIdx, fret) => {
        applyFrozenChartVoicingMutation((currentGrip, currentSlot, prevSlot, nextSlot) =>
          toggleProgressionStepVoiceAtCell({
            currentGrip,
            slot: currentSlot,
            stringIdx,
            fret,
            psg,
            keyRoot: doc.keyRoot,
            prevSlot: prevSlot ?? undefined,
            nextSlot: nextSlot ?? undefined
          })
        );
      },
      applyPedalChange: (overridePsg?: PedalSteelGuitar) => {
        const activePsg = overridePsg || psg;
        applyFrozenChartVoicingMutation((currentGrip, currentSlot, prevSlot, nextSlot) => {
          const rawGrip = applyPedalChangeToProgressionGrip({
            currentGrip,
            slot: currentSlot,
            psg: activePsg,
            keyRoot: doc.keyRoot,
            prevSlot: prevSlot ?? undefined,
            nextSlot: nextSlot ?? undefined
          });
          return syncSlotChordFromAlteredGrip({
            grip: rawGrip,
            slot: currentSlot,
            psg: activePsg,
            keyRoot: doc.keyRoot,
            prevSlot: prevSlot ?? undefined,
            nextSlot: nextSlot ?? undefined
          });
        });
      },
      slideToFret: targetFret => {
        applyFrozenChartVoicingMutation((currentGrip, currentSlot, prevSlot, nextSlot) => {
          const rawGrip = slideProgressionGripToFret({
            currentGrip,
            slot: currentSlot,
            targetFret,
            psg,
            keyRoot: doc.keyRoot,
            prevSlot: prevSlot ?? undefined,
            nextSlot: nextSlot ?? undefined
          });
          return syncSlotChordFromAlteredGrip({
            grip: rawGrip,
            slot: currentSlot,
            psg,
            keyRoot: doc.keyRoot,
            prevSlot: prevSlot ?? undefined,
            nextSlot: nextSlot ?? undefined
          });
        });
      }
    };
  }

  // Stamp current fretboard grip onto selected measure frame
  const handleStampCurrentGripToMeasure = () => {
    if (!selMeasure) return;
    const gripToStamp: GripCandidate = activeGripOverride || {
      fret: highlightedFret,
      mechList: Object.keys(psg.actuated).filter(m => psg.actuated[m]),
      mechLabel: Object.keys(psg.actuated).filter(m => psg.actuated[m]).join(' + ') || 'Open',
      strings: psg.getNotesAt(highlightedFret).map((d, idx) => (idx >= 2 && idx <= 5 && d?.note ? 'R' : 0)),
      stringFrets: Array(psg.notes.length).fill(highlightedFret),
      bassStringIdx: 5
    };
    const slot = selChord ? nnsChordItemToChordSlot(selChord, doc.keyRoot) : null;
    const label = slot ? `${selChord?.degree}${selChord?.quality} (${formatConcertChordSlot(slot)})` : undefined;
    handleUpdateSelectedMeasure(m => ({ ...m, stampedGrip: buildStampedGrip(gripToStamp, label) }));
  };

  // Auto-solve optimal grip for the selected measure's chord and stamp vertical slice
  const handleAutoSolveGripForMeasure = () => {
    if (!selMeasure || !selChord) return;
    const solved = solveBestGripForChordItem(selChord, highlightedFret);
    if (!solved) return;
    const slot = nnsChordItemToChordSlot(selChord, doc.keyRoot);
    const label = `${selChord.degree}${selChord.quality} (${formatConcertChordSlot(slot)})`;
    handleUpdateSelectedMeasure(m => ({ ...m, stampedGrip: buildStampedGrip(solved, label) }));
    if (onSelectGripOnNeck) onSelectGripOnNeck(solved);
  };

  // Auto-solve optimal voice-led grips for ALL measures in the chart
  const handleAutoSolveAllMeasures = () => {
    let currentAnchor = highlightedFret;
    const updatedRows = doc.rows.map(r => ({
      ...r,
      measures: r.measures.map(m => {
        const primaryChord = m.chords[0];
        if (!primaryChord) return m;
        const solved = solveBestGripForChordItem(primaryChord, currentAnchor);
        if (!solved) return m;
        currentAnchor = solved.fret;
        const slot = nnsChordItemToChordSlot(primaryChord, doc.keyRoot);
        const label = `${primaryChord.degree}${primaryChord.quality} (${formatConcertChordSlot(slot)})`;
        return {
          ...m,
          stampedGrip: buildStampedGrip(solved, label)
        };
      })
    }));
    updateDoc({ ...doc, rows: updatedRows });
  };

  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    const resolveBarEntry = (barNumber: number) => {
      let counter = 0;
      for (let rIdx = 0; rIdx < doc.rows.length; rIdx++) {
        const row = doc.rows[rIdx];
        for (let mIdx = 0; mIdx < row.measures.length; mIdx++) {
          counter++;
          if (counter === barNumber) {
            return { row, rIdx, meas: row.measures[mIdx], mIdx, flatIdx: counter - 1 };
          }
        }
      }
      const fallbackRow = doc.rows[0];
      const fallbackMeas = fallbackRow?.measures[0];
      return fallbackMeas
        ? { row: fallbackRow, rIdx: 0, meas: fallbackMeas, mIdx: 0, flatIdx: 0 }
        : null;
    };

    const synthesizePlayableGrip = (entry: NonNullable<ReturnType<typeof resolveBarEntry>>): GripCandidate => {
      const existingStep = chartFretboardSteps[entry.flatIdx];
      if (existingStep && Array.isArray(existingStep.strings) && existingStep.strings.some(Boolean)) {
        return existingStep;
      }
      const ch0 = entry.meas.chords[0] || { id: 'c_def', degree: '1', quality: '' };
      const solved = solveBestGripForChordItem(ch0, highlightedFret);
      if (solved && Array.isArray(solved.strings) && solved.strings.some(Boolean)) {
        return solved;
      }
      const slot = nnsChordItemToChordSlot(ch0, doc.keyRoot);
      const chordObj = new Chord(slot.root, slot.type || 'maj', 'any');
      const candidates = findChordPositions(chordObj, psg, false);
      if (candidates.length > 0) return candidates[0];
      const notesAtFret = psg.getNotesAt(highlightedFret);
      return {
        fret: highlightedFret,
        mechList: [],
        mechLabel: 'Open',
        strings: notesAtFret.map((d, idx) => (idx >= 3 && idx <= 5 && d?.note ? 'R' : 0)),
        stringFrets: notesAtFret.map((_, idx) => (idx >= 3 && idx <= 5 ? highlightedFret : null)),
        bassStringIdx: 5,
        notesData: notesAtFret,
        chord: chordObj
      };
    };

    actionRegistry.current.chartWriter = {
      getBarPayload: (barNumber: number) => {
        const entry = resolveBarEntry(barNumber);
        if (!entry) return null;
        const ch0 = entry.meas.chords[0] || { id: 'c_def', degree: '1', quality: '' };
        const nnsToken = entry.meas.repeatPrevBar
          ? '%'
          : entry.meas.chords
              .map(c => `${c.push ? '^' : ''}${c.diamond ? `<${c.degree}${c.quality || ''}>` : `${c.degree}${c.quality || ''}`}${c.bassDegree ? `/${c.bassDegree}` : ''}`)
              .join(' ');
        const slot0 = nnsChordItemToChordSlot(ch0, doc.keyRoot);
        const chordSymbol = formatConcertChordSlot(slot0);
        const grip = synthesizePlayableGrip(entry);
        return {
          barNumber,
          measureId: entry.meas.id,
          nnsToken,
          chordSymbol,
          root: slot0.root,
          quality: slot0.type || 'maj',
          keyRoot: doc.keyRoot,
          grip
        };
      },
      strumBar: (barNumber: number) => {
        const entry = resolveBarEntry(barNumber);
        if (!entry) return null;
        setSelectedMeasureId(entry.meas.id);
        setSelectedChordId(entry.meas.chords[0]?.id || null);
        const grip = synthesizePlayableGrip(entry);
        soundEngine.init();
        soundEngine.strumGrip(grip.notesData || psg.getNotesAt(grip.fret), grip.strings);
        if (onSelectGripOnNeck) onSelectGripOnNeck(grip);
        return grip;
      },
      playFromBar: (barNumber: number) => {
        const entry = resolveBarEntry(barNumber);
        if (entry) {
          setSelectedMeasureId(entry.meas.id);
          setSelectedChordId(entry.meas.chords[0]?.id || null);
        }
        setIsPlayingChart(true);
      },
      setBarSplitOrArticulation: (barNumber: number, modeLabel: string) => {
        const entry = resolveBarEntry(barNumber);
        if (!entry) return;
        setSelectedMeasureId(entry.meas.id);
        const updatedRows = doc.rows.map((r, rI) => {
          if (rI !== entry.rIdx) return r;
          return {
            ...r,
            measures: r.measures.map((m, mI) => {
              if (mI !== entry.mIdx) return m;
              const baseCh = m.chords[0] || { id: `c_${Date.now()}_0`, degree: '1', quality: '' };
              if (modeLabel.includes('Repeat') || modeLabel.includes('%')) {
                return { ...m, repeatPrevBar: !m.repeatPrevBar };
              }
              if (modeLabel.includes('Hold') || modeLabel.includes('♦')) {
                return {
                  ...m,
                  repeatPrevBar: false,
                  chords: m.chords.map((c, idx) => (idx === 0 ? { ...c, diamond: !c.diamond } : c))
                };
              }
              if (modeLabel.includes('Push') || modeLabel.includes('^')) {
                return {
                  ...m,
                  repeatPrevBar: false,
                  chords: m.chords.map((c, idx) => (idx === 0 ? { ...c, push: !c.push } : c))
                };
              }
              if (modeLabel.includes('Split 4')) {
                const nextChords = [0, 1, 2, 3].map(idx =>
                  m.chords[idx] || {
                    id: `c_${Date.now()}_${idx}`,
                    degree: idx % 2 === 0 ? baseCh.degree : '5',
                    quality: idx % 2 === 0 ? baseCh.quality : ''
                  }
                );
                return { ...m, repeatPrevBar: false, chords: nextChords };
              }
              if (modeLabel.includes('Split 2')) {
                const nextChords = [
                  baseCh,
                  m.chords[1] || { id: `c_${Date.now()}_1`, degree: '5', quality: '' }
                ];
                return { ...m, repeatPrevBar: false, chords: nextChords };
              }
              // Default: 1 Chord
              return { ...m, repeatPrevBar: false, chords: [baseCh] };
            })
          };
        });
        updateDoc({ ...doc, rows: updatedRows });
      },
      stampCurrentGripToBar: (barNumber: number) => {
        const entry = resolveBarEntry(barNumber);
        if (!entry) return null;
        setSelectedMeasureId(entry.meas.id);
        const gripToStamp = synthesizePlayableGrip(entry);
        const ch0 = entry.meas.chords[0] || { id: 'c_0', degree: '1', quality: '' };
        const slot = nnsChordItemToChordSlot(ch0, doc.keyRoot);
        const label = `${ch0.degree}${ch0.quality} (${formatConcertChordSlot(slot)})`;
        const stamped = buildStampedGrip(gripToStamp, label);
        const updatedRows = doc.rows.map((r, rI) =>
          rI !== entry.rIdx
            ? r
            : {
                ...r,
                measures: r.measures.map((m, mI) =>
                  mI !== entry.mIdx ? m : { ...m, stampedGrip: stamped }
                )
              }
        );
        updateDoc({ ...doc, rows: updatedRows });
        if (onSelectGripOnNeck) onSelectGripOnNeck(gripToStamp);
        return stamped;
      },
      cycleClosestGripForBar: (barNumber: number) => {
        const entry = resolveBarEntry(barNumber);
        if (!entry) return null;
        setSelectedMeasureId(entry.meas.id);
        const ch0 = entry.meas.chords[0] || { id: 'c_0', degree: '1', quality: '' };
        const slot = nnsChordItemToChordSlot(ch0, doc.keyRoot);
        const chordObj = new Chord(slot.root, slot.type || 'maj', 'any');
        const allGrips = findChordPositions(chordObj, psg, false).slice(0, 12);
        if (allGrips.length === 0) return null;
        const currFret = entry.meas.stampedGrip?.fret ?? highlightedFret;
        const currIdx = allGrips.findIndex(
          g => g.fret === currFret && (g.mechLabel || 'Open') === (entry.meas.stampedGrip?.mechLabel || 'Open')
        );
        const nextGrip = allGrips[(currIdx + 1) % allGrips.length];
        const label = `${ch0.degree}${ch0.quality} (${formatConcertChordSlot(slot)})`;
        const stamped = buildStampedGrip(nextGrip, label);
        const updatedRows = doc.rows.map((r, rI) =>
          rI !== entry.rIdx
            ? r
            : {
                ...r,
                measures: r.measures.map((m, mI) =>
                  mI !== entry.mIdx ? m : { ...m, stampedGrip: stamped }
                )
              }
        );
        updateDoc({ ...doc, rows: updatedRows });
        soundEngine.init();
        soundEngine.strumGrip(nextGrip.notesData || psg.getNotesAt(nextGrip.fret), nextGrip.strings);
        if (onSelectGripOnNeck) onSelectGripOnNeck(nextGrip);
        return nextGrip;
      },
      suggestTurnaroundIntoNextBar: (barNumber: number) => {
        const entry = resolveBarEntry(barNumber);
        if (!entry) return;
        setSelectedMeasureId(entry.meas.id);
        const baseCh = entry.meas.chords[0] || { id: `c_${Date.now()}_0`, degree: '1', quality: '' };
        const turnaroundChord: NnsChordItem = {
          id: `c_${Date.now()}_turn`,
          degree: '5',
          quality: '7',
          push: false
        };
        const updatedRows = doc.rows.map((r, rI) =>
          rI !== entry.rIdx
            ? r
            : {
                ...r,
                measures: r.measures.map((m, mI) =>
                  mI !== entry.mIdx
                    ? m
                    : { ...m, repeatPrevBar: false, chords: [baseCh, turnaroundChord] }
                )
              }
        );
        updateDoc({ ...doc, rows: updatedRows });
      },
      insertEmptyBarBefore: (barNumber: number) => {
        const entry = resolveBarEntry(barNumber);
        if (!entry) return;
        const newMeas: NnsMeasure = {
          id: `m_${Date.now()}_ins`,
          chords: [{ id: `c_${Date.now()}_ins`, degree: '1', quality: '' }]
        };
        const updatedRows = doc.rows.map((r, rI) => {
          if (rI !== entry.rIdx) return r;
          const nextMeasures = [...r.measures];
          nextMeasures.splice(entry.mIdx, 0, newMeas);
          return { ...r, measures: nextMeasures };
        });
        updateDoc({ ...doc, rows: updatedRows });
        setSelectedMeasureId(newMeas.id);
      },
      duplicateBar: (barNumber: number) => {
        const entry = resolveBarEntry(barNumber);
        if (!entry) return;
        const cloned: NnsMeasure = {
          ...JSON.parse(JSON.stringify(entry.meas)),
          id: `m_${Date.now()}_dup`,
          chords: entry.meas.chords.map((c, idx) => ({
            ...c,
            id: `c_${Date.now()}_dup_${idx}`
          }))
        };
        const updatedRows = doc.rows.map((r, rI) => {
          if (rI !== entry.rIdx) return r;
          const nextMeasures = [...r.measures];
          nextMeasures.splice(entry.mIdx + 1, 0, cloned);
          return { ...r, measures: nextMeasures };
        });
        updateDoc({ ...doc, rows: updatedRows });
        setSelectedMeasureId(cloned.id);
      },
      deleteBar: (barNumber: number) => {
        const entry = resolveBarEntry(barNumber);
        if (!entry) return;
        handleDeleteMeasureFromRow(entry.row.id, entry.meas.id);
      },
      playSection: (sectionIdx: number) => {
        const row = doc.rows[sectionIdx] || doc.rows[0];
        if (row?.measures[0]) {
          setSelectedMeasureId(row.measures[0].id);
          setSelectedChordId(row.measures[0].chords[0]?.id || null);
        }
        setIsPlayingChart(true);
      },
      renameSection: (sectionIdx: number, badgeLabel: string) => {
        const mapBadge: Record<string, string> = {
          Intro: 'I',
          Verse: 'V',
          Chorus: 'C',
          Bridge: 'B',
          Solo: 'S',
          Tag: 'Tag',
          Outro: 'Outro'
        };
        const nextBadge = mapBadge[badgeLabel] || badgeLabel;
        const updatedRows = doc.rows.map((r, rI) =>
          rI === sectionIdx ? { ...r, sectionBadge: nextBadge } : r
        );
        updateDoc({ ...doc, rows: updatedRows });
      },
      insert4BarRowBelow: (sectionIdx: number) => {
        const newRowId = `row_${Date.now()}`;
        const newMeasures: NnsMeasure[] = Array.from({ length: 4 }, (_, i) => ({
          id: `m_${newRowId}_${i + 1}`,
          chords: [{ id: `c_${newRowId}_${i + 1}`, degree: '1', quality: '' }]
        }));
        const newRow: NnsChartRow = {
          id: newRowId,
          sectionBadge: 'V',
          sectionUnderline: true,
          measures: newMeasures
        };
        const nextRows = [...doc.rows];
        nextRows.splice(sectionIdx + 1, 0, newRow);
        updateDoc({ ...doc, rows: nextRows });
      },
      duplicateSectionRow: (sectionIdx: number) => {
        const sourceRow = doc.rows[sectionIdx] || doc.rows[0];
        if (!sourceRow) return;
        const dupId = `row_${Date.now()}_dup`;
        const dupRow: NnsChartRow = {
          ...JSON.parse(JSON.stringify(sourceRow)),
          id: dupId,
          measures: sourceRow.measures.map((m, mI) => ({
            ...JSON.parse(JSON.stringify(m)),
            id: `m_${dupId}_${mI}`,
            chords: m.chords.map((c, cI) => ({ ...c, id: `c_${dupId}_${mI}_${cI}` }))
          }))
        };
        const nextRows = [...doc.rows];
        nextRows.splice(sectionIdx + 1, 0, dupRow);
        updateDoc({ ...doc, rows: nextRows });
      },
      autoStampGripsForSection: (sectionIdx: number) => {
        let currentAnchor = highlightedFret;
        const updatedRows = doc.rows.map((r, rI) => {
          if (rI !== sectionIdx) return r;
          return {
            ...r,
            measures: r.measures.map(m => {
              const primaryChord = m.chords[0];
              if (!primaryChord) return m;
              const solved = solveBestGripForChordItem(primaryChord, currentAnchor);
              if (!solved) return m;
              currentAnchor = solved.fret;
              const slot = nnsChordItemToChordSlot(primaryChord, doc.keyRoot);
              const label = `${primaryChord.degree}${primaryChord.quality} (${formatConcertChordSlot(slot)})`;
              return { ...m, stampedGrip: buildStampedGrip(solved, label) };
            })
          };
        });
        updateDoc({ ...doc, rows: updatedRows });
      },
      deleteSectionRow: (sectionIdx: number) => {
        const row = doc.rows[sectionIdx];
        if (row) handleDeleteRow(row.id);
      },
      exportSectionToProgressionLab: (sectionIdx: number) => {
        if (!onSendToProgressionLab) return;
        const row = doc.rows[sectionIdx] || doc.rows[0];
        if (!row) return;
        const slots: ChordSlot[] = [];
        row.measures.forEach(m => {
          m.chords.forEach(ch => {
            slots.push(nnsChordItemToChordSlot(ch, doc.keyRoot));
          });
        });
        if (slots.length > 0) onSendToProgressionLab(slots, doc.keyRoot, doc.bpm);
      },
      exportSectionToTabWriter: () => {
        handleExportChartToTabWriter();
      }
    };
  });

  React.useEffect(
    () => () => {
      actionRegistry.current.chartWriter = undefined;
    },
    [actionRegistry]
  );

  // Stamp current Tab Writer steps across 1-bar-per-measure frames starting at selected Measure
  const handleStampTabToMeasureFrame = (preferredLayer: 'notation' | 'tab' | 'both' = 'tab') => {
    if (!selMeasure) return;
    const validSteps = (tabSteps || []).filter(
      st => st.type === 'bar' || st.type === 'rest' || Object.keys(st.notes || {}).length > 0
    );
    const stepsToStamp: TabStep[] =
      validSteps.length > 0
        ? JSON.parse(JSON.stringify(validSteps))
        : [
            {
              type: 'note',
              duration: 'q',
              chordLabel: selChord ? `${selChord.degree}${selChord.quality}` : '1',
              notes: {
                3: { fret: highlightedFret, mechs: Object.keys(psg.actuated).filter(m => psg.actuated[m] && psg.pedals[m]?.[3]), art: 'pluck', tie: false, midi: psg.getNoteAt(3, highlightedFret)?.note?.num || 64 },
                4: { fret: highlightedFret, mechs: Object.keys(psg.actuated).filter(m => psg.actuated[m] && psg.pedals[m]?.[4]), art: 'pluck', tie: false, midi: psg.getNoteAt(4, highlightedFret)?.note?.num || 60 },
                5: { fret: highlightedFret, mechs: Object.keys(psg.actuated).filter(m => psg.actuated[m] && psg.pedals[m]?.[5]), art: 'pluck', tie: false, midi: psg.getNoteAt(5, highlightedFret)?.note?.num || 55 }
              }
            }
          ];

    const barSlices = partitionTabStepsByMeasure(stepsToStamp, selMeasure.timeSigChange || doc.timeSig);
    if (barSlices.length <= 1) {
      handleUpdateSelectedMeasure(m => ({
        ...m,
        stampedTabSteps: barSlices[0] || stepsToStamp,
        stampedLayerMode: preferredLayer,
        stampedTabAutoCrop: m.stampedTabAutoCrop ?? true,
        stampedTabShowRhythm: m.stampedTabShowRhythm ?? true,
        stampedPhraseSpanBars: undefined,
        stampedTabLabel: `${selChord ? `${selChord.degree}${selChord.quality}` : 'Measure'} Lick`
      }));
      return;
    }

    const nextRows: NnsChartRow[] = JSON.parse(JSON.stringify(doc.rows));
    let startRowIdx = nextRows.findIndex(r => r.measures.some(m => m.id === selMeasure.id));
    let startMeasIdx = startRowIdx >= 0 ? nextRows[startRowIdx].measures.findIndex(m => m.id === selMeasure.id) : -1;
    if (startRowIdx < 0 || startMeasIdx < 0) return;

    let sliceCursor = 0;
    let rIdx = startRowIdx;
    let mIdx = startMeasIdx;
    const baseLabel = `${selChord ? `${selChord.degree}${selChord.quality}` : 'Measure'} Phrase`;

    while (sliceCursor < barSlices.length && rIdx < nextRows.length) {
      const rowRef = nextRows[rIdx];
      const availableInRow = Math.max(0, rowRef.measures.length - mIdx);
      if (availableInRow <= 0) {
        rIdx++;
        mIdx = 0;
        continue;
      }
      const barsInSeg = Math.min(barSlices.length - sliceCursor, availableInRow);
      const segSlices = barSlices.slice(sliceCursor, sliceCursor + barsInSeg);
      const joinedSegSteps: TabStep[] = [];
      segSlices.forEach((sl, sIdx) => {
        if (sIdx > 0) joinedSegSteps.push({ type: 'bar' });
        joinedSegSteps.push(...sl);
      });

      rowRef.measures[mIdx] = {
        ...rowRef.measures[mIdx],
        stampedTabSteps: joinedSegSteps,
        stampedLayerMode: preferredLayer,
        stampedTabAutoCrop: rowRef.measures[mIdx].stampedTabAutoCrop ?? true,
        stampedTabShowRhythm: rowRef.measures[mIdx].stampedTabShowRhythm ?? true,
        stampedPhraseSpanBars: barsInSeg > 1 ? barsInSeg : undefined,
        stampedTabLabel: baseLabel
      };
      for (let clearOffset = 1; clearOffset < barsInSeg; clearOffset++) {
        const covered = rowRef.measures[mIdx + clearOffset];
        if (covered) {
          covered.stampedTabSteps = null;
          covered.stampedPhraseSpanBars = undefined;
        }
      }

      sliceCursor += barsInSeg;
      rIdx++;
      mIdx = 0;
    }

    updateDoc({ ...doc, rows: nextRows });
  };

  // Stamp current Tab arrangement onto selected row
  const handleStampTabToRow = (rowId: string) => {
    if (!tabSteps || !tabSteps.length) return;
    const updatedRows = doc.rows.map(r => {
      if (r.id !== rowId) return r;
      return {
        ...r,
        stampedTabSteps: JSON.parse(JSON.stringify(tabSteps)),
        stampedTabLabel: 'Pedal Steel Tab Lick'
      };
    });
    updateDoc({ ...doc, rows: updatedRows });
  };

  // Export entire NNS Chart to Progression Lab (preserving per-chord beat durations)
  const handleExportToProgressionLab = () => {
    if (!onSendToProgressionLab) return;
    const beatsPerBar = getBeatsPerMeasure(doc.timeSig || '4/4');
    const slots: ChordSlot[] = [];
    doc.rows.forEach(r => {
      r.measures.forEach(m => {
        if (!m.chords || m.chords.length === 0) return;
        const perChordBeats = Math.max(
          1,
          Math.min(4, Math.round(beatsPerBar / Math.max(1, m.chords.length)))
        ) as 1 | 2 | 3 | 4;
        m.chords.forEach(ch => {
          const baseSlot = nnsChordItemToChordSlot(ch, doc.keyRoot);
          const rawBeats = (ch as any).beats;
          const clampedBeats = (
            rawBeats && rawBeats >= 1 && rawBeats <= 4 ? rawBeats : perChordBeats
          ) as 1 | 2 | 3 | 4;
          slots.push({ ...baseSlot, beats: clampedBeats });
        });
      });
    });
    if (slots.length > 0) {
      onSendToProgressionLab(slots, doc.keyRoot, doc.bpm);
    }
  };

  // Export entire NNS Chart to Tab Writer
  const handleExportChartToTabWriter = () => {
    if (!onSendToTabWriter) return;
    let anchor = highlightedFret;
    const steps: TabStep[] = [];

    doc.rows.forEach(r => {
      r.measures.forEach((m, mIdx) => {
        if (m.stampedTabSteps && m.stampedTabSteps.length > 0) {
          m.stampedTabSteps.forEach(st => steps.push(JSON.parse(JSON.stringify(st))));
        } else if (m.stampedGrip) {
          const g = m.stampedGrip;
          const tempPsg = psg.getCopy();
          const act: Record<string, boolean> = {};
          (g.mechList || []).forEach(mech => { act[mech] = true; });
          tempPsg.applyActuatedState(act);

          const notesMap: Record<number, any> = {};
          (g.strings || []).forEach((role, sIdx) => {
            if (!role) return;
            const f = g.stringFrets && g.stringFrets[sIdx] !== null ? g.stringFrets[sIdx]! : g.fret;
            const mechs = (g.mechList || []).filter(mech => psg.pedals[mech]?.[sIdx]);
            const cellD = tempPsg.getNoteAt(sIdx, f);
            notesMap[sIdx] = {
              fret: f,
              mechs,
              art: 'pluck',
              tie: false,
              midi: cellD?.note?.num || 60
            };
          });
          const ch0 = m.chords[0];
          const slot = ch0 ? nnsChordItemToChordSlot(ch0, doc.keyRoot) : null;
          steps.push({
            type: 'note',
            duration: ch0?.diamond ? 'w' : 'q',
            chordLabel: ch0 ? `${ch0.degree}${ch0.quality}${slot ? ` (${formatConcertChordSlot(slot)})` : ''}` : '',
            notes: notesMap
          });
          anchor = g.fret;
        } else {
          m.chords.forEach(ch => {
            const solved = solveBestGripForChordItem(ch, anchor);
            const slot = nnsChordItemToChordSlot(ch, doc.keyRoot);
            const notesMap: Record<number, any> = {};
            if (solved) {
              anchor = solved.fret;
              const tempPsg = psg.getCopy();
              const act: Record<string, boolean> = {};
              (solved.mechList || []).forEach(mech => { act[mech] = true; });
              tempPsg.applyActuatedState(act);

              (solved.strings || []).forEach((role, sIdx) => {
                if (!role) return;
                const f = solved.stringFrets && solved.stringFrets[sIdx] !== null ? solved.stringFrets[sIdx]! : solved.fret;
                const mechs = (solved.mechList || []).filter(mech => psg.pedals[mech]?.[sIdx]);
                const cellD = tempPsg.getNoteAt(sIdx, f);
                notesMap[sIdx] = {
                  fret: f,
                  mechs,
                  art: 'pluck',
                  tie: false,
                  midi: cellD?.note?.num || 60
                };
              });
            }
            steps.push({
              type: 'note',
              duration: ch.diamond ? 'w' : m.chords.length === 2 ? 'h' : 'q',
              chordLabel: `${ch.degree}${ch.quality} (${formatConcertChordSlot(slot)})`,
              notes: notesMap
            });
          });
        }
        // Add measure barline
        if (mIdx < r.measures.length - 1 || r !== doc.rows[doc.rows.length - 1]) {
          steps.push({ type: 'bar' });
        }
      });
    });

    if (steps.length > 0) {
      onSendToTabWriter(steps, doc.title, doc.bpm);
    }
  };

  // Add row
  const handleAddRow = () => {
    const newRowId = `row_${Date.now()}`;
    const newMeasures: NnsMeasure[] = Array.from({ length: 4 }, (_, i) => ({
      id: `m_${newRowId}_${i + 1}`,
      chords: [{ id: `c_${newRowId}_${i + 1}`, degree: '1', quality: '' }]
    }));
    const newRow: NnsChartRow = {
      id: newRowId,
      sectionBadge: 'V2',
      sectionUnderline: true,
      measures: newMeasures
    };
    updateDoc({ ...doc, rows: [...doc.rows, newRow] });
    setSelectedMeasureId(newMeasures[0].id);
    setSelectedChordId(newMeasures[0].chords[0].id);
  };

  // Add extra 5th measure with Phrase Dot • to a row
  const handleAddExtraMeasureToRow = (rowId: string) => {
    const updatedRows = doc.rows.map(r => {
      if (r.id !== rowId || r.measures.length >= 6) return r;
      const newM: NnsMeasure = {
        id: `m_${Date.now()}`,
        phraseDotBefore: r.measures.length === 4,
        chords: [{ id: `c_${Date.now()}`, degree: '1', quality: '' }]
      };
      return { ...r, measures: [...r.measures, newM] };
    });
    updateDoc({ ...doc, rows: updatedRows });
  };

  // Delete measure from row
  const handleDeleteMeasureFromRow = (rowId: string, measureId: string) => {
    const updatedRows = doc.rows.map(r => {
      if (r.id !== rowId || r.measures.length <= 1) return r;
      return { ...r, measures: r.measures.filter(m => m.id !== measureId) };
    });
    updateDoc({ ...doc, rows: updatedRows });
  };

  // Delete row
  const handleDeleteRow = (rowId: string) => {
    if (doc.rows.length <= 1) return;
    const nextRows = doc.rows.filter(r => r.id !== rowId);
    updateDoc({ ...doc, rows: nextRows });
    if (selRow?.id === rowId) {
      setSelectedMeasureId(nextRows[0]?.measures[0]?.id || null);
    }
  };

  // Parse Quick NNS Text String into a New Row
  const handleParseQuickNnsRow = () => {
    if (!quickChartText.trim()) return;
    // Split by | or whitespace groups
    const rawMeasures = quickChartText.includes('|')
      ? quickChartText.split('|').map(s => s.trim()).filter(Boolean)
      : quickChartText.trim().split(/\s+/);

    if (!rawMeasures.length) return;
    const chunks: string[][] = [];
    for (let i = 0; i < rawMeasures.length; i += 4) {
      chunks.push(rawMeasures.slice(i, i + 4));
    }

    const newRows: NnsChartRow[] = chunks.map((chunk, cIdx) => ({
      id: `row_q_${Date.now()}_${cIdx}`,
      sectionBadge: cIdx === 0 ? 'V' : '',
      sectionUnderline: cIdx === 0,
      measures: chunk.map((mStr, mIdx) => {
        const subTokens = mStr.split(/\s+/).filter(Boolean);
        const chordItems: NnsChordItem[] = subTokens.map((tok, tIdx) => {
          const isDiamond = tok.startsWith('<') && tok.endsWith('>');
          const clean = tok.replace(/[<>]/g, '');
          const isPush = clean.startsWith('^') || clean.startsWith('>');
          const noPush = clean.replace(/^[\^>]+/, '');
          const slashParts = noPush.split('/');
          const mainPart = slashParts[0] || '1';
          const bassPart = slashParts[1];
          const degMatch = mainPart.match(/^([b#]?[1-7])(.*)$/);
          const degree = degMatch ? degMatch[1] : '1';
          const quality = degMatch ? degMatch[2] : '';
          return {
            id: `cq_${Date.now()}_${cIdx}_${mIdx}_${tIdx}`,
            degree,
            quality,
            bassDegree: bassPart,
            diamond: isDiamond,
            push: isPush
          };
        });
        return {
          id: `mq_${Date.now()}_${cIdx}_${mIdx}`,
          chords: chordItems.length ? chordItems : [{ id: `cq_def_${mIdx}`, degree: '1', quality: '' }]
        };
      })
    }));

    updateDoc({ ...doc, rows: [...doc.rows, ...newRows] });
    setQuickChartText('');
  };

  // Studio Chart Presets & Reference Templates
  const handleLoadPreset = (key: string) => {
    if (key === 'default') {
      updateDoc(DEFAULT_CHART);
    } else if (key === 'south_of_neon') {
      updateDoc(SOUTH_OF_NEON_CHART);
    } else if (key === 'swing_low_pdf') {
      updateDoc(SWING_LOW_CHART);
    } else if (key === 'whats_my_name_pdf') {
      updateDoc({
        id: 'chart_whats_my_name',
        title: 'Studio Shuffle Etude',
        subtitle: 'Session Chart Study — Boxed Bars, Phrase Dot (•), Walk-Ups & Cut-Offs',
        keyRoot: 'A',
        timeSig: '4/4',
        bpm: 108,
        feelText: 'Med. Shuffle',
        referenceSong: 'Nashville Session Shuffle Study',
        pickupBoxText: '"1 2 3 4 . 1 2 .." Band P\'ups',
        rows: [
          {
            id: 'r_wn1',
            sectionBadge: 'I',
            sectionUnderline: true,
            rightMarginCue: 'Steel Lead',
            measures: [
              { id: 'm_wn1', chords: [{ id: 'cwn1', degree: '1', quality: '' }] },
              { id: 'm_wn2', chords: [{ id: 'cwn2', degree: '4', quality: '' }] },
              {
                id: 'm_wn3',
                boxed: true,
                timeSigChange: '(2/4)',
                rhythmBelow: '♩   ♩',
                chords: [
                  { id: 'cwn3_1', degree: '1', quality: '', cutOff: 'caret' },
                  { id: 'cwn3_2', degree: '5', quality: '', cutOff: 'caret' }
                ]
              },
              {
                id: 'm_wn4',
                timeSigChange: '(4/4)',
                chords: [{ id: 'cwn4', degree: '1', quality: '', diamond: true }]
              }
            ]
          },
          {
            id: 'r_wn2',
            sectionBadge: 'V',
            sectionUnderline: true,
            rightMarginCue: 'Gtr. Fill',
            measures: [
              { id: 'm_wn5', repeatStart: true, chords: [{ id: 'cwn5', degree: '1', quality: '', walkDir: 'up' }] },
              { id: 'm_wn6', chords: [{ id: 'cwn6', degree: '2', quality: '-7' }] },
              { id: 'm_wn7', chords: [{ id: 'cwn7', degree: '5', quality: '7' }] },
              { id: 'm_wn8', chords: [{ id: 'cwn8', degree: '1', quality: '', walkDir: 'down' }] },
              {
                id: 'm_wn9',
                phraseDotBefore: true,
                repeatEnd: true,
                chords: [
                  { id: 'cwn9_1', degree: '6', quality: '-', hashMarks: 3 },
                  { id: 'cwn9_2', degree: '5', quality: '7', hashMarks: 1, push: true }
                ]
              }
            ]
          },
          {
            id: 'r_wn3',
            sectionBadge: 'C',
            sectionUnderline: true,
            modulationText: 'Mod ↗ 1 step to (B)',
            measures: [
              {
                id: 'm_wn10',
                boxed: true,
                rhythmBelow: '♩.   ♪ ♩   ♩',
                chords: [
                  { id: 'cwn10_1', degree: '4', quality: '', hashMarks: 2 },
                  { id: 'cwn10_2', degree: '5', quality: '7', hashMarks: 2, push: true, tieNext: true }
                ]
              },
              { id: 'm_wn11', endingNum: '1.', chords: [{ id: 'cwn11', degree: '1', quality: '' }] },
              { id: 'm_wn12', endingNum: '2.', chords: [{ id: 'cwn12', degree: '1', quality: '', bassDegree: '3' }] },
              { id: 'm_wn13', chords: [{ id: 'cwn13', degree: '1', quality: '', diamond: true, cutOff: 'fermata' }] }
            ]
          }
        ]
      });
    } else if (key === 'blues_12bar') {
      const bRows: NnsChartRow[] = [
        {
          id: 'r_b1',
          sectionBadge: 'I',
          sectionUnderline: true,
          measures: [
            { id: 'm_b1', chords: [{ id: 'cb1', degree: '1', quality: '7' }] },
            { id: 'm_b2', chords: [{ id: 'cb2', degree: '4', quality: '7' }] },
            { id: 'm_b3', chords: [{ id: 'cb3', degree: '1', quality: '7' }] },
            { id: 'm_b4', chords: [{ id: 'cb4', degree: '1', quality: '7' }] }
          ]
        },
        {
          id: 'r_b2',
          sectionBadge: '',
          measures: [
            { id: 'm_b5', chords: [{ id: 'cb5', degree: '4', quality: '7' }] },
            { id: 'm_b6', chords: [{ id: 'cb6', degree: '4', quality: '7' }] },
            { id: 'm_b7', chords: [{ id: 'cb7', degree: '1', quality: '7' }] },
            { id: 'm_b8', chords: [{ id: 'cb8', degree: '1', quality: '7' }] }
          ]
        },
        {
          id: 'r_b3',
          sectionBadge: '',
          measures: [
            { id: 'm_b9', chords: [{ id: 'cb9', degree: '5', quality: '7' }] },
            { id: 'm_b10', chords: [{ id: 'cb10', degree: '4', quality: '7' }] },
            { id: 'm_b11', chords: [{ id: 'cb11', degree: '1', quality: '7' }] },
            {
              id: 'm_b12',
              chords: [
                { id: 'cb12_1', degree: '1', quality: '7', hashMarks: 2 },
                { id: 'cb12_2', degree: '5', quality: '7', hashMarks: 2, push: true }
              ]
            }
          ]
        }
      ];
      updateDoc({
        id: 'chart_blues',
        title: '12-Bar Blues with Quick 4',
        subtitle: 'Standard Texas Swing & Honky Tonk Form',
        keyRoot: 'A',
        timeSig: '4/4',
        bpm: 110,
        feelText: 'Driving Shuffle',
        referenceSong: 'Texas Honky Tonk Standards',
        pickupBoxText: 'Short Fiddle & Steel Lead-In',
        rows: bRows
      });
    } else if (key === 'western_swing') {
      const sRows: NnsChartRow[] = [
        {
          id: 'r_s1',
          sectionBadge: 'I',
          sectionUnderline: true,
          measures: [
            { id: 'm_s1', chords: [{ id: 'cs1', degree: '1', quality: '6' }] },
            { id: 'm_s2', chords: [{ id: 'cs2', degree: '1', quality: '7' }] },
            { id: 'm_s3', chords: [{ id: 'cs3', degree: '4', quality: '6' }] },
            { id: 'm_s4', chords: [{ id: 'cs4', degree: '4', quality: '-6' }] }
          ]
        },
        {
          id: 'r_s2',
          sectionBadge: 'V1',
          sectionUnderline: true,
          measures: [
            { id: 'm_s5', chords: [{ id: 'cs5', degree: '1', quality: '6' }] },
            { id: 'm_s6', chords: [{ id: 'cs6', degree: '6', quality: '7' }] },
            { id: 'm_s7', chords: [{ id: 'cs7', degree: '2', quality: '7' }] },
            { id: 'm_s8', chords: [{ id: 'cs8', degree: '5', quality: '7' }] }
          ]
        }
      ];
      updateDoc({
        id: 'chart_swing',
        title: 'Western Swing 8-Bar Cycle',
        subtitle: 'Classic Dancehall Swing Progression',
        keyRoot: 'C',
        timeSig: '4/4',
        bpm: 130,
        feelText: 'Bright Western Swing',
        referenceSong: 'Traditional Dancehall Swing',
        pickupBoxText: '"1  2  3  4" Steel Walk-In',
        rows: sRows
      });
    }
  };

  return (
    <div
      className={`chart-writer-workspace ${
        isPaperPreview ? 'is-paper-mode' : ''
      } luthier-surface p-2.5 sm:p-4 space-y-3`}
      style={{ color: 'var(--pg-text-main)' }}
    >
      {/* Bespoke Mobile Chart Workflow Bar (< 768px) */}
      <div
        data-testid="mobile-chart-workflow-bar"
        className="md:hidden no-print flex items-center justify-between gap-1.5 pb-2 border-b font-mono text-[11px]"
        style={{ borderColor: 'var(--pg-border)' }}
      >
        <div className="inline-flex rounded-lg luthier-well p-0.5 text-[10.5px]">
          <button
            type="button"
            data-testid="mobile-chart-mode-edit"
            onClick={() => setMobileChartMode('edit')}
            className={`px-2 py-1 rounded font-bold cursor-pointer ${
              mobileChartMode === 'edit' ? 'luthier-btn-brass' : 'text-slate-400'
            }`}
          >
            Edit Keypad
          </button>
          <button
            type="button"
            data-testid="mobile-chart-mode-stand"
            onClick={() => setMobileChartMode('stand')}
            className={`px-2 py-1 rounded font-bold cursor-pointer ${
              mobileChartMode === 'stand' ? 'luthier-btn-brass' : 'text-slate-400'
            }`}
          >
            Bandstand
          </button>
        </div>

        <div className="flex items-center gap-1">
          <div className="inline-flex items-center rounded-lg luthier-well overflow-hidden text-[10.5px]">
            <button
              type="button"
              onClick={() => handleTransposeKey(-1)}
              className="px-1.5 py-1 font-bold text-slate-300 cursor-pointer"
              title="Transpose -1"
            >
              -1
            </button>
            <span className="px-1.5 font-bold text-amber-300">Key {doc.keyRoot}</span>
            <button
              type="button"
              onClick={() => handleTransposeKey(1)}
              className="px-1.5 py-1 font-bold text-slate-300 cursor-pointer"
              title="Transpose +1"
            >
              +1
            </button>
          </div>
          <button
            type="button"
            onClick={() => setIsPlayingChart(!isPlayingChart)}
            className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
              isPlayingChart ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white'
            }`}
          >
            {isPlayingChart ? 'Stop' : 'Play'}
          </button>
        </div>
      </div>

      {/* Calm Single-Row Studio Document & Action Bar (Hidden when printing or in Mobile Bandstand Read Mode) */}
      <div
        className={`${
          mobileChartMode === 'stand' ? 'hidden md:block ' : ''
        }nns-action-bar no-print space-y-2 pb-3 border-b`}
        style={{ borderColor: 'var(--pg-border)' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 flex-wrap min-w-0">
            <input
              type="text"
              value={doc.title || ''}
              onChange={e => updateDoc({ ...doc, title: e.target.value })}
              placeholder="Untitled Nashville Chart"
              aria-label="Chart Song Title"
              className="font-display text-base sm:text-lg font-semibold bg-transparent border-b border-transparent hover:border-[var(--pg-border)] focus:border-[var(--pg-accent-amber)] focus:outline-none px-0.5 py-0.5 w-[180px] sm:w-[230px] truncate"
              style={{ color: 'var(--pg-text-main)' }}
            />
            {/* Inline Key & Instant Transpose Pill */}
            <div className="inline-flex items-center gap-1 px-2 py-1 rounded-md luthier-well font-mono text-xs">
              <span className="text-[10px] font-bold uppercase text-amber-400">Key</span>
              <select
                value={normalizeSmartKeyRoot(doc.keyRoot)}
                onChange={e => {
                  const nextK = e.target.value;
                  Note.setGlobalPreferFlats(isSmartFlatKey(nextK));
                  updateDoc({ ...doc, keyRoot: nextK });
                }}
                aria-label="Chart Key Center"
                className="bg-transparent text-amber-300 font-bold text-xs focus:outline-none cursor-pointer"
              >
                {CHROMATIC_SMART.map(k => {
                  const kMeta = getSmartKeySignatureMeta(k);
                  return (
                    <option key={k} value={k} className="bg-slate-900">
                      {k} ({kMeta.signatureBadge})
                    </option>
                  );
                })}
              </select>
              <button
                type="button"
                onClick={() => handleTransposeKey(-1)}
                className="px-1.5 py-0.2 rounded hover:bg-[var(--pg-bg-elevated)] font-semibold cursor-pointer"
                title="Transpose down 1 semitone"
              >
                -1
              </button>
              <button
                type="button"
                onClick={() => handleTransposeKey(1)}
                className="px-1.5 py-0.2 rounded hover:bg-[var(--pg-bg-elevated)] font-semibold cursor-pointer"
                title="Transpose up 1 semitone"
              >
                +1
              </button>
            </div>
            <span className="text-xs font-mono" style={{ color: 'var(--pg-text-muted)' }}>
              {doc.timeSig} · {doc.bpm} BPM
            </span>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap text-xs">
            {/* Play Chart Audio */}
            <button
              type="button"
              data-testid="chart-play-btn"
              onClick={() => setIsPlayingChart(!isPlayingChart)}
              className={`luthier-btn-live px-3 py-1.5 text-xs ${
                isPlayingChart ? '!bg-rose-600' : ''
              }`}
              title="Play through the Nashville chart"
            >
              {isPlayingChart ? <Square className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
              <span>{isPlayingChart ? 'Stop' : 'Play'}</span>
            </button>

            {/* Bar Inspector Drawer Toggle */}
            <button
              type="button"
              data-testid="chart-inspector-toggle-btn"
              onClick={() => layout.toggleCollapse('studio_inspector')}
              className={`luthier-btn px-2.5 py-1.5 text-xs ${
                !layout.collapsed['studio_inspector'] ? 'border-[var(--pg-accent-amber)] text-amber-300' : ''
              }`}
              title="Open or collapse the 3-Deck Bar Inspector (Chords, Notation & Cadence Assistant)"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Bar Inspector</span>
            </button>

            {/* Quick Type Drawer */}
            <button
              type="button"
              onClick={() => setShowQuickEntryDrawer(prev => !prev)}
              className={`luthier-btn px-2.5 py-1.5 text-xs ${
                showQuickEntryDrawer ? 'border-[var(--pg-accent-amber)] text-amber-300' : ''
              }`}
              title="Type Nashville numbers (e.g. 1 | 4 | 1 5/7 | 6- 57) to add a 4-bar row"
            >
              <Keyboard className="w-3.5 h-3.5" />
              <span>Quick Type</span>
            </button>

            {/* Undo / Redo */}
            <div className="inline-flex items-center p-0.5 rounded-lg luthier-well">
              <button
                type="button"
                onClick={handleUndo}
                disabled={historyStack.past.length === 0}
                title="Undo chart edit (Ctrl+Z)"
                className="px-2 py-1 rounded text-slate-300 hover:text-white disabled:opacity-30 cursor-pointer"
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleRedo}
                disabled={historyStack.future.length === 0}
                title="Redo chart edit (Ctrl+Y)"
                className="px-2 py-1 rounded text-slate-300 hover:text-white disabled:opacity-30 cursor-pointer"
              >
                <Redo2 className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Templates Selector */}
            <select
              defaultValue=""
              onChange={e => {
                if (e.target.value) handleLoadPreset(e.target.value);
              }}
              title="Load a Nashville Number System template"
              className="py-1.5 px-2 rounded-lg border text-xs font-medium cursor-pointer"
              style={{
                backgroundColor: 'var(--pg-bg-recessed)',
                borderColor: 'var(--pg-border)',
                color: 'var(--pg-text-main)'
              }}
            >
              <option value="">Templates...</option>
              <option value="default">Heartaches &amp; Steel Strings (Ballad)</option>
              <option value="south_of_neon">South of Neon (Bandstand 2-Col + Mini-Tab)</option>
              <option value="swing_low_pdf">Swing Low, Sweet Chariot (Gospel Standard)</option>
              <option value="whats_my_name_pdf">Studio Shuffle Etude (Boxed Bars &amp; Walk-Ups)</option>
              <option value="blues_12bar">12-Bar Blues w/ Quick 4 (Shuffle)</option>
              <option value="western_swing">Western Swing 8-Bar Cycle</option>
            </select>

            {/* Quick 1-Click 1-Col / 2-Col Bandstand Overflow Toggle */}
            <div
              className="inline-flex items-center p-0.5 rounded-lg luthier-well text-[11px]"
              role="group"
              aria-label="Page Column Layout"
            >
              <button
                type="button"
                data-testid="chart-col-layout-1-btn"
                onClick={() => updateDoc({ ...doc, columnLayout: 1 })}
                className={`px-2 py-1 rounded font-bold cursor-pointer ${
                  columnLayout === 1
                    ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)]'
                    : 'text-slate-400 hover:text-white'
                }`}
                title="Single-column vertical chart layout"
              >
                1 Col
              </button>
              <button
                type="button"
                data-testid="chart-col-layout-2-btn"
                onClick={() => updateDoc({ ...doc, columnLayout: 2 })}
                className={`px-2 py-1 rounded font-bold cursor-pointer ${
                  columnLayout === 2
                    ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)]'
                    : 'text-slate-400 hover:text-white'
                }`}
                title="Two-column 1-page bandstand split overflow layout"
              >
                2 Col
              </button>
            </div>

            {/* Consolidated View & Studio Menu Popover */}
            <div className="relative" ref={viewMenuRef}>
              <button
                type="button"
                data-testid="chart-view-menu-btn"
                onClick={() => setShowViewMenuPopover(prev => !prev)}
                className={`luthier-btn px-2.5 py-1.5 text-xs ${
                  showViewMenuPopover ? 'border-[var(--pg-accent-amber)] text-amber-300' : ''
                }`}
                title="Chart display, tools, playback options, and exports"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>View &amp; Tools ▾</span>
              </button>

              {showViewMenuPopover && (
                <div
                  data-testid="chart-view-menu-popover"
                  style={viewMenuPopoverStyle}
                  className="luthier-popover absolute right-0 mt-1.5 w-72 p-3 z-50 space-y-2.5 text-xs font-ui"
                >
                  {/* View Layer & Columns */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10.5px] font-semibold uppercase" style={{ color: 'var(--pg-text-muted)' }}>Score Layer</span>
                    <select
                      value={scoreViewFilter}
                      onChange={e =>
                        updateDoc({
                          ...doc,
                          scoreViewFilter: e.target.value as 'full' | 'lead_sheet' | 'rhythm' | 'steel_arranger'
                        })
                      }
                      aria-label="Score Layer Filter"
                      className="px-2 py-0.5 rounded border text-[11px] font-medium cursor-pointer"
                      style={{
                        backgroundColor: 'var(--pg-bg-recessed)',
                        borderColor: 'var(--pg-border)',
                        color: 'var(--pg-text-main)'
                      }}
                    >
                      <option value="full">Full Score</option>
                      <option value="lead_sheet">Lead Sheet</option>
                      <option value="rhythm">NNS Only</option>
                      <option value="steel_arranger">Steel Arranger</option>
                    </select>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10.5px] font-semibold uppercase" style={{ color: 'var(--pg-text-muted)' }}>Columns</span>
                    <div className="inline-flex items-center p-0.5 rounded-md luthier-well" role="group" aria-label="Chart Column Layout">
                      <button
                        type="button"
                        onClick={() => updateDoc({ ...doc, columnLayout: 1 })}
                        className={`px-2 py-0.5 rounded font-semibold cursor-pointer ${
                          columnLayout === 1
                            ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)]'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        1 Col
                      </button>
                      <button
                        type="button"
                        onClick={() => updateDoc({ ...doc, columnLayout: 2 })}
                        className={`px-2 py-0.5 rounded font-semibold cursor-pointer ${
                          columnLayout === 2
                            ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)]'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        2 Col
                      </button>
                    </div>
                  </div>

                  {/* Display & Playback Flags */}
                  <div className="grid grid-cols-2 gap-1.5 pt-2 border-t" style={{ borderColor: 'var(--pg-border)' }}>
                    <button
                      type="button"
                      onClick={() => setStaffMelodyMode(prev => !prev)}
                      className={`px-2 py-1 rounded-md font-semibold border cursor-pointer text-left ${
                        staffMelodyMode ? 'border-[var(--pg-accent-amber)] text-amber-300' : 'luthier-btn'
                      }`}
                    >
                      Staff: {staffMelodyMode ? 'ON' : 'OFF'}
                    </button>
                    <button
                      type="button"
                      onClick={() => updateDoc({ ...doc, chromaticColorMode: !chromaticColorMode })}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-md font-semibold border cursor-pointer ${
                        chromaticColorMode ? 'border-emerald-500/60 text-emerald-300' : 'luthier-btn'
                      }`}
                    >
                      <Palette className="w-3 h-3" />
                      <span>Colors: {chromaticColorMode ? 'ON' : 'OFF'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowLetterHints(!showLetterHints)}
                      className={`px-2 py-1 rounded-md font-semibold border cursor-pointer text-left ${
                        showLetterHints ? 'border-[var(--pg-accent-amber)] text-amber-300' : 'luthier-btn'
                      }`}
                    >
                      Letters: {showLetterHints ? 'ON' : 'OFF'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsPaperPreview(!isPaperPreview)}
                      className={`px-2 py-1 rounded-md font-semibold border cursor-pointer text-left ${
                        isPaperPreview ? 'bg-white text-slate-950 border-amber-400' : 'luthier-btn'
                      }`}
                    >
                      Paper View: {isPaperPreview ? 'ON' : 'OFF'}
                    </button>
                    <button
                      type="button"
                      data-testid="chart-metronome-click-btn"
                      onClick={() => setMetronomeClickEnabled(prev => !prev)}
                      className={`px-2 py-1 rounded-md font-semibold border cursor-pointer text-left ${
                        metronomeClickEnabled ? 'border-[var(--pg-accent-amber)] text-amber-300' : 'luthier-btn'
                      }`}
                    >
                      Click: {metronomeClickEnabled ? 'ON' : 'OFF'}
                    </button>
                    <button
                      type="button"
                      data-testid="chart-count-in-btn"
                      onClick={() => setCountInEnabled(prev => !prev)}
                      className={`px-2 py-1 rounded-md font-semibold border cursor-pointer text-left ${
                        countInEnabled ? 'border-[var(--pg-accent-amber)] text-amber-300' : 'luthier-btn'
                      }`}
                    >
                      Count-In: {countInEnabled ? 'ON' : 'OFF'}
                    </button>
                  </div>

                  {/* Drawers & Steel Arranger Tools */}
                  <div className="space-y-1.5 pt-2 border-t" style={{ borderColor: 'var(--pg-border)' }}>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setShowSongSetupDrawer(prev => !prev);
                          setShowViewMenuPopover(false);
                        }}
                        className="luthier-btn px-2 py-1 text-[11px] justify-start"
                      >
                        Song Setup
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowTravelRulerDrawer(prev => !prev);
                          setShowViewMenuPopover(false);
                        }}
                        className="luthier-btn px-2 py-1 text-[11px] justify-start"
                      >
                        Fret Ruler
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveKeypadTab('harmony');
                          setIsInspectorModalOpen(true);
                          setShowViewMenuPopover(false);
                        }}
                        className="luthier-btn px-2 py-1 text-[11px] justify-start"
                      >
                        <Sparkles className="w-3 h-3 text-amber-300" />
                        <span>Harmony</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          handleAutoSolveAllMeasures();
                          setShowViewMenuPopover(false);
                        }}
                        className="luthier-btn px-2 py-1 text-[11px] justify-start"
                      >
                        <Wand2 className="w-3 h-3 text-amber-300" />
                        <span>Auto-Grip</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          handleClearNewChart();
                          setShowViewMenuPopover(false);
                        }}
                        className="luthier-btn px-2 py-1 text-[11px]"
                      >
                        New
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          handleSaveChartToLibrary(false);
                          setShowViewMenuPopover(false);
                        }}
                        className="luthier-btn px-2 py-1 text-[11px]"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowLibraryDrawer(prev => !prev);
                          setShowViewMenuPopover(false);
                        }}
                        className="luthier-btn px-2 py-1 text-[11px]"
                      >
                        Library ({chartLibrary.length})
                      </button>
                    </div>

                    <div className="flex flex-col gap-1 pt-1 border-t" style={{ borderColor: 'var(--pg-border)' }}>
                      <button
                        type="button"
                        data-testid="chart-maximize-sheet-btn"
                        onClick={() => {
                          const next = !isSheetMaximized;
                          setIsSheetMaximized(next);
                          layout.setModuleCollapsed('studio_inspector', next);
                          layout.setModuleCollapsed('chart_canvas', false);
                          if (typeof document !== 'undefined') {
                            document.body.classList.toggle('is-stand-fullscreen', next);
                          }
                          setShowViewMenuPopover(false);
                        }}
                        className="luthier-btn w-full justify-between px-2.5 py-1.5 text-[11px]"
                      >
                        <span>{isSheetMaximized ? 'Exit Stand Mode (Esc)' : 'Stand Mode (Full Screen)'}</span>
                      </button>
                      {onSendToProgressionLab && (
                        <button
                          type="button"
                          onClick={() => {
                            handleExportToProgressionLab();
                            setShowViewMenuPopover(false);
                          }}
                          className="luthier-btn w-full justify-between px-2.5 py-1.5 text-[11px]"
                        >
                          <span>Send to Voice-Leading Studio</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      )}
                      {onSendToTabWriter && (
                        <button
                          type="button"
                          onClick={() => {
                            handleExportChartToTabWriter();
                            setShowViewMenuPopover(false);
                          }}
                          className="luthier-btn w-full justify-between px-2.5 py-1.5 text-[11px]"
                        >
                          <span>Send to Tab &amp; Staff Studio</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Direct Send to Voice-Leading Studio */}
            {onSendToProgressionLab && (
              <button
                type="button"
                data-testid="chart-voice-lead-toolbar-btn"
                onClick={handleExportToProgressionLab}
                className="luthier-btn px-2.5 py-1.5 text-xs border-cyan-500/40 text-cyan-300"
                title="Send this Nashville Chart to Voice-Leading Studio"
              >
                <ArrowRight className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Voice-Lead</span>
              </button>
            )}

            {/* Print Button */}
            <button
              type="button"
              onClick={() => {
                if (layout.collapsed['chart_canvas']) {
                  layout.setModuleCollapsed('chart_canvas', false);
                }
                setIsPrinting(true);
                if (canvasRef.current) {
                  canvasRef.current.style.setProperty('--nns-print-scale', String(effectivePrintScale));
                }
                setTimeout(() => {
                  window.print();
                  setIsPrinting(false);
                }, 40);
              }}
              className="luthier-btn-brass px-3 py-1.5 text-xs"
              title={`Print Nashville Number Chart at ${Math.round(effectivePrintScale * 100)}% scale`}
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </button>
          </div>
        </div>

        {libraryStatusMsg && (
          <div
            data-testid="nns-library-toast"
            className="luthier-popover fixed bottom-[calc(var(--pg-dock-height,110px)+12px)] md:bottom-5 right-3 md:right-5 z-50 px-4 py-2.5 text-xs font-medium flex items-center gap-3"
          >
            <span className="text-emerald-300">{libraryStatusMsg}</span>
            <button
              type="button"
              onClick={() => setLibraryStatusMsg('')}
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              ×
            </button>
          </div>
        )}
      </div>

      {/* Collapsible Drawer 0: Local Chart Library & JSON Import/Export Manager */}
      {showLibraryDrawer && (
        <div className="no-print p-3.5 rounded-xl bg-slate-950 border border-amber-500/40 space-y-3 font-mono text-xs shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800">
            <div>
              <h3 className="text-sm font-console font-bold text-amber-300 flex items-center gap-2">
                <FolderOpen className="w-4 h-4" />
                <span>Local Chart Library &amp; JSON Import / Export Manager</span>
              </h3>
              <p className="text-[11px] text-slate-400">
                Save charts to browser localStorage, organize your repertoire, and export/import single charts or your entire library as JSON.
              </p>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => handleSaveChartToLibrary(false)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save / Update Current</span>
              </button>
              <button
                type="button"
                onClick={() => handleSaveChartToLibrary(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-sky-600 hover:bg-sky-500 text-white font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Save As Copy</span>
              </button>
              <button
                type="button"
                onClick={() => handleExportSingleChartJson(doc)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-amber-300 font-bold cursor-pointer"
                title="Download the currently active chart as a standalone .json file"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Chart (.JSON)</span>
              </button>
              <button
                type="button"
                onClick={() => importChartInputRef.current?.click()}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-sky-300 font-bold cursor-pointer"
                title="Import a single chart .json file into the workspace"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Import Chart (.JSON)</span>
              </button>
              <button
                type="button"
                onClick={handleExportLibraryJson}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-indigo-950/90 hover:bg-indigo-900 border border-indigo-400/50 text-indigo-200 font-bold cursor-pointer"
                title="Export all charts in your Local Chart Library as a single JSON archive"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Full Library ({chartLibrary.length})</span>
              </button>
              <button
                type="button"
                onClick={() => importLibraryInputRef.current?.click()}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-indigo-950/90 hover:bg-indigo-900 border border-indigo-400/50 text-indigo-200 font-bold cursor-pointer"
                title="Import and merge a Chart Library .json archive"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Import Library (.JSON)</span>
              </button>

              <input
                ref={importChartInputRef}
                type="file"
                accept=".json,application/json"
                onChange={e => handleImportJsonFile(e, 'single')}
                className="hidden"
              />
              <input
                ref={importLibraryInputRef}
                type="file"
                accept=".json,application/json"
                onChange={e => handleImportJsonFile(e, 'library')}
                className="hidden"
              />
            </div>
          </div>

          {/* Saved Charts Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-64 overflow-y-auto studio-scroll pr-1">
            {chartLibrary.length === 0 ? (
              <div className="col-span-full text-slate-400 py-4 text-center">
                Your Local Chart Library is empty. Click &ldquo;Save / Update Current&rdquo; to store charts in localStorage.
              </div>
            ) : (
              chartLibrary.map(savedChart => {
                const isCurrent = savedChart.id === doc.id;
                const totalBars = (savedChart.rows || []).reduce(
                  (acc, r) => acc + (r.measures?.length || 0),
                  0
                );
                return (
                  <div
                    key={savedChart.id}
                    className={`p-2.5 rounded-lg border flex flex-col justify-between gap-2 transition-colors ${
                      isCurrent
                        ? 'bg-sky-950/40 border-sky-400'
                        : 'bg-slate-900/90 border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-console font-bold text-white truncate">
                          {savedChart.title || 'Untitled Chart'}
                        </span>
                        <span className="px-1.5 py-0.2 rounded bg-amber-500/20 border border-amber-500/40 text-amber-300 font-bold text-[10px] shrink-0">
                          Key: {savedChart.keyRoot}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        {savedChart.timeSig} · {savedChart.bpm} BPM · {totalBars} Bars · {savedChart.feelText || 'Standard'}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-1.5 pt-1.5 border-t border-slate-800">
                      <button
                        type="button"
                        onClick={() => {
                          updateDoc(JSON.parse(JSON.stringify(savedChart)));
                          const firstM = savedChart.rows?.[0]?.measures?.[0];
                          if (firstM) {
                            setSelectedMeasureId(firstM.id);
                            setSelectedChordId(firstM.chords[0]?.id || null);
                          }
                          flashLibraryStatus(`Loaded "${savedChart.title}" from Library.`);
                        }}
                        className="flex-1 px-2 py-1 rounded bg-sky-600 hover:bg-sky-500 text-white font-bold text-[10.5px] cursor-pointer"
                      >
                        Load Chart
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExportSingleChartJson(savedChart)}
                        className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-300 font-bold text-[10.5px] cursor-pointer"
                        title="Export this chart as JSON"
                      >
                        .JSON
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteChartFromLibrary(savedChart.id)}
                        className="px-2 py-1 rounded bg-slate-900 hover:bg-rose-950 border border-slate-800 text-slate-400 hover:text-rose-300 font-bold text-[10.5px] cursor-pointer"
                        title="Delete from Local Chart Library"
                      >
                        ×
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Gigging Setlist Binder */}
          <div
            data-testid="chart-setlist-binder-panel"
            className="pt-3 border-t border-slate-800 space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-console font-bold text-emerald-300">
                  Gigging Setlist Binder (Ordered Songs &amp; Per-Gig Key Overrides)
                </h4>
                <p className="text-[10.5px] text-slate-400">
                  Step through ordered gig songs with Bluetooth foot-pedals (PageDown/Arrows) &amp; automatic Screen Wake Lock.
                </p>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <select
                  aria-label="Select Active Setlist"
                  value={currentSetlist?.id || ''}
                  onChange={e => {
                    setActiveSetlistId(e.target.value);
                    setActiveSetlistIdx(0);
                  }}
                  className="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-white text-[11px] font-bold"
                >
                  {setlists.map(sl => (
                    <option key={sl.id} value={sl.id}>
                      {sl.name} ({sl.items.length})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    const nextSl = createSetlist(`Set ${setlists.length + 1}`);
                    persistSetlists([...setlists, nextSl]);
                    setActiveSetlistId(nextSl.id);
                    setActiveSetlistIdx(0);
                  }}
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-[11px] cursor-pointer"
                >
                  + New Setlist
                </button>
                <button
                  type="button"
                  data-testid="add-current-to-setlist-btn"
                  onClick={() => {
                    if (!currentSetlist) return;
                    if (!chartLibrary.some(c => c.id === doc.id)) {
                      persistLibrary([JSON.parse(JSON.stringify(doc)), ...chartLibrary]);
                    }
                    const updated = addChartToSetlist(currentSetlist, doc);
                    persistSetlists(setlists.map(sl => (sl.id === currentSetlist.id ? updated : sl)));
                  }}
                  className="px-2.5 py-1 rounded bg-sky-600 hover:bg-sky-500 text-white font-bold text-[11px] cursor-pointer"
                >
                  + Add Current Chart
                </button>
                <button
                  type="button"
                  data-testid="launch-setlist-bandstand-btn"
                  disabled={!currentSetlist || currentSetlist.items.length === 0}
                  onClick={() => {
                    if (!currentSetlist || currentSetlist.items.length === 0) return;
                    loadSetlistSongAt(currentSetlist, 0);
                    setIsSheetMaximized(true);
                    layout.setModuleCollapsed('studio_inspector', true);
                    layout.setModuleCollapsed('chart_canvas', false);
                    setShowLibraryDrawer(false);
                  }}
                  className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-bold text-[11px] cursor-pointer"
                >
                  Open Setlist on Bandstand
                </button>
              </div>
            </div>

            {currentSetlist && currentSetlist.items.length > 0 && (
              <div className="space-y-1.5 max-h-40 overflow-y-auto studio-scroll pr-1">
                {currentSetlist.items.map((item, idx) => (
                  <div
                    key={item.id}
                    className={`px-2.5 py-1.5 rounded-lg border flex flex-wrap items-center justify-between gap-2 ${
                      idx === activeSetlistIdx
                        ? 'bg-emerald-950/40 border-emerald-500/50'
                        : 'bg-slate-900/90 border-slate-800'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => loadSetlistSongAt(currentSetlist, idx)}
                      className="text-left flex items-center gap-2 font-bold text-white hover:text-amber-300 cursor-pointer"
                    >
                      <span className="text-amber-400">#{idx + 1}</span>
                      <span>{item.titleSnapshot}</span>
                    </button>
                    <div className="flex items-center gap-1.5">
                      <select
                        aria-label={`Gig key override for ${item.titleSnapshot}`}
                        value={item.gigKeyOverride || ''}
                        onChange={e => {
                          const keyVal = e.target.value || undefined;
                          const nextItems = currentSetlist.items.map(it =>
                            it.id === item.id ? { ...it, gigKeyOverride: keyVal } : it
                          );
                          persistSetlists(
                            setlists.map(sl => (sl.id === currentSetlist.id ? { ...sl, items: nextItems } : sl))
                          );
                        }}
                        className="px-1.5 py-0.5 rounded bg-slate-950 border border-slate-700 text-amber-300 text-[10.5px] font-bold"
                      >
                        <option value="">Master Key</option>
                        {CHROMATIC_SMART.map(k => (
                          <option key={k} value={k}>
                            Gig: {k}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          const updated = moveSetlistItem(currentSetlist, item.id, -1);
                          persistSetlists(setlists.map(sl => (sl.id === currentSetlist.id ? updated : sl)));
                        }}
                        className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-bold cursor-pointer"
                        title="Move Up"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const updated = moveSetlistItem(currentSetlist, item.id, 1);
                          persistSetlists(setlists.map(sl => (sl.id === currentSetlist.id ? updated : sl)));
                        }}
                        className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-bold cursor-pointer"
                        title="Move Down"
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const updated = removeSetlistItem(currentSetlist, item.id);
                          persistSetlists(setlists.map(sl => (sl.id === currentSetlist.id ? updated : sl)));
                        }}
                        className="px-1.5 py-0.5 rounded bg-slate-900 text-slate-400 hover:text-rose-300 font-bold cursor-pointer"
                        title="Remove from Setlist"
                      >
                        ×
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Collapsible Drawer 1: Song Metadata, Feel, P/U Pickup Header & Print Scale (Hidden when printing) */}
      {showSongSetupDrawer && (
        <div className="nns-metadata-inputs no-print grid grid-cols-1 md:grid-cols-12 gap-3 p-3 console-well text-xs font-mono">
          <div className="md:col-span-4 space-y-1">
            <label className="block text-[10px] font-bold uppercase text-slate-400">
              Song Title, Artist &amp; Feel / Swing
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              <input
                type="text"
                value={doc.title}
                onChange={e => updateDoc({ ...doc, title: e.target.value })}
                placeholder="Song Title"
                className="p-1.5 rounded bg-slate-900 border border-slate-700 text-white font-bold"
              />
              <input
                type="text"
                value={doc.artist || doc.referenceSong || doc.subtitle || ''}
                onChange={e =>
                  updateDoc({
                    ...doc,
                    artist: e.target.value,
                    referenceSong: e.target.value,
                    subtitle: e.target.value
                  })
                }
                placeholder="Artist / Style Ref"
                className="p-1.5 rounded bg-slate-900 border border-slate-700 text-slate-300"
              />
            </div>
            <div className="grid grid-cols-3 gap-1.5 pt-1">
              <select
                value={doc.timeSig}
                onChange={e => updateDoc({ ...doc, timeSig: e.target.value })}
                aria-label="Chart Time Signature"
                className="p-1.5 rounded bg-slate-900 border border-slate-700 text-white font-bold"
              >
                {SUPPORTED_TIME_SIGNATURES.map(ts => (
                  <option key={ts.value} value={ts.value}>
                    {ts.label}
                  </option>
                ))}
                <option value="¢">¢ (Cut)</option>
              </select>
              <select
                value={doc.swingFeel || ''}
                onChange={e =>
                  updateDoc({
                    ...doc,
                    swingFeel: e.target.value as 'straight' | 'swing' | 'shuffle' | 'cut' | ''
                  })
                }
                aria-label="Swing or Straight Feel"
                className="p-1.5 rounded bg-slate-900 border border-slate-700 text-amber-300 font-bold"
              >
                <option value="">Auto Feel</option>
                <option value="straight">Straight 8ths</option>
                <option value="swing">Swing ♪=♪³</option>
                <option value="shuffle">Shuffle</option>
                <option value="cut">Cut Time (¢)</option>
              </select>
              <input
                type="text"
                value={doc.feelText}
                onChange={e => updateDoc({ ...doc, feelText: e.target.value })}
                placeholder="Feel note..."
                className="p-1.5 rounded bg-slate-900 border border-slate-700 text-slate-200"
              />
            </div>
          </div>

          <div className="md:col-span-6 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <label className="text-[10px] font-bold uppercase text-amber-300">
                P/U (Pickup) Header &amp; Count-In Row
              </label>
              <button
                type="button"
                data-testid="chart-pickup-toggle-btn"
                onClick={() =>
                  updateDoc({
                    ...doc,
                    pickupEnabled: !doc.pickupEnabled,
                    pickupRhythmText: doc.pickupRhythmText || 'rest:q rest:8 8 16 16',
                    pickupInstrument: doc.pickupInstrument || 'GTR'
                  })
                }
                className={`px-2 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                  doc.pickupEnabled
                    ? 'bg-amber-500 text-slate-950 border-amber-300'
                    : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
                }`}
              >
                P/U Row: {doc.pickupEnabled ? 'ON' : 'OFF'}
              </button>
            </div>
            <div className="grid grid-cols-12 gap-1.5">
              <input
                type="text"
                value={doc.pickupRhythmText ?? doc.pickupBoxText ?? ''}
                onChange={e =>
                  updateDoc({
                    ...doc,
                    pickupEnabled: true,
                    pickupRhythmText: e.target.value,
                    pickupBoxText: e.target.value
                  })
                }
                placeholder='Pickup rhythm e.g. rest:q rest:8 8 16 16'
                className="col-span-7 p-1.5 rounded bg-slate-900 border border-slate-700 text-amber-200"
              />
              <input
                type="text"
                value={doc.pickupInstrument || ''}
                onChange={e =>
                  updateDoc({
                    ...doc,
                    pickupEnabled: true,
                    pickupInstrument: e.target.value
                  })
                }
                placeholder="Inst (GTR, DRUMS...)"
                className="col-span-5 p-1.5 rounded bg-slate-900 border border-slate-700 text-sky-300 font-bold"
              />
            </div>
            <div className="flex flex-wrap items-center gap-1 pt-0.5">
              <span className="text-[9.5px] text-slate-500 uppercase mr-0.5">Quick Inst:</span>
              {(['GTR', 'AC GTR', 'DRUMS / SN', 'FIDDLE', 'STEEL'] as const).map(inst => (
                <button
                  key={inst}
                  type="button"
                  onClick={() =>
                    updateDoc({
                      ...doc,
                      pickupEnabled: true,
                      pickupRhythmText: doc.pickupRhythmText || 'rest:q rest:8 8 16 16',
                      pickupInstrument: inst
                    })
                  }
                  className={`px-1.5 py-0.5 rounded text-[9.5px] font-bold border cursor-pointer ${
                    doc.pickupInstrument === inst
                      ? 'bg-sky-500 text-slate-950 border-sky-300'
                      : 'bg-slate-900 text-slate-300 border-slate-700 hover:text-white'
                  }`}
                >
                  {inst}
                </button>
              ))}
            </div>
          </div>

          <div className="md:col-span-2 space-y-1">
            <label className="block text-[10px] font-bold uppercase text-emerald-400">1-Page Print Scale</label>
            <div className="flex items-center gap-1.5 p-1 rounded bg-slate-900 border border-slate-700">
              <button
                type="button"
                onClick={() => updateDoc({ ...doc, autoFitOnePage: !autoFitOnePage })}
                className={`px-1.5 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                  autoFitOnePage ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-400'
                }`}
              >
                {autoFitOnePage ? 'AUTO' : 'MAN'}
              </button>
              <input
                type="range"
                min="0.35"
                max="1.15"
                step="0.02"
                value={manualPrintScale}
                onChange={e => updateDoc({ ...doc, manualPrintScale: parseFloat(e.target.value) || 1.0 })}
                className="w-full accent-amber-400 cursor-pointer"
              />
              <span className="text-[10px] font-bold text-amber-300">{Math.round(effectivePrintScale * 100)}%</span>
            </div>
          </div>
        </div>
      )}

      {/* Collapsible Drawer 2: Quick Text-to-NNS Row Appender (Hidden when printing) */}
      {showQuickEntryDrawer && (
        <div className="no-print flex flex-wrap items-center gap-2 p-2.5 console-well text-xs font-mono">
          <span className="font-bold text-sky-400">Quick NNS Line:</span>
          <input
            type="text"
            value={quickChartText}
            onChange={e => setQuickChartText(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') handleParseQuickNnsRow();
            }}
            placeholder="Type numbers e.g.: <1> | 4 | 1 5/7 | 6- ^57  (use <1> for diamond, ^ for push, | for bar)"
            className="flex-1 min-w-[260px] p-1.5 rounded bg-slate-900 border border-slate-700 text-white"
          />
          <button
            type="button"
            onClick={handleParseQuickNnsRow}
            className="px-3 py-1.5 rounded bg-sky-600 hover:bg-sky-500 text-white font-bold cursor-pointer"
          >
            + Append NNS Row
          </button>
        </div>
      )}

      {/* Collapsible Drawer 3: Horizontal Voice-Leading & Fretboard Travel Ruler (Hidden when printing) */}
      {showTravelRulerDrawer && (
        <div className="no-print p-2.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-1.5 font-mono text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-amber-400">
              Chromatic Scale-Degree &amp; Pedal Steel Voice-Leading Ruler
            </span>
            <span className="text-[10px] text-slate-400">
              Click any step to jump to bar &amp; audition · Δ0f = Zero-bar-travel pedal pivot
            </span>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto studio-scroll pb-1">
            {computeVoiceLeadingRuler(doc, doc.keyRoot, { neck: currentNeck, psg }).map((step, idx) => {
              const isStepSel = step.chordId === selectedChordId;
              return (
                <button
                  key={`${step.measureId}_${step.chordId}_${idx}`}
                  type="button"
                  onClick={() => {
                    setSelectedMeasureId(step.measureId);
                    setSelectedChordId(step.chordId);
                  }}
                  style={{
                    backgroundColor: isStepSel ? step.colorHex : step.colorHex + '22',
                    borderColor: isStepSel ? '#ffffff' : step.colorHex
                  }}
                  className={`px-2 py-1 rounded-md border text-left shrink-0 transition-transform cursor-pointer ${
                    isStepSel ? 'scale-105 ring-1 ring-white text-white shadow' : 'hover:scale-102 text-slate-100'
                  }`}
                  title={`Measure ${step.measureNumber}: ${step.degreeDisplay} (${step.romanLabel} · ${step.functionalRole}) — ${step.pivotType}`}
                >
                  <div className="flex items-center gap-1.5">
                    <span className="text-[9px] opacity-75">M{step.measureNumber}</span>
                    <span className="font-console font-black text-xs">{step.degreeDisplay}</span>
                    <span className="text-[9.5px] opacity-90">({step.romanLabel})</span>
                  </div>
                  <div className="flex items-center justify-between gap-1.5 text-[9px] mt-0.5">
                    <span className="text-amber-300 font-bold">F{step.suggestedFret}</span>
                    <span
                      className={`px-1 rounded ${
                        step.fretDelta === 0
                          ? 'bg-emerald-500/30 text-emerald-200 font-bold'
                          : 'bg-slate-900/70 text-slate-300'
                      }`}
                    >
                      Δ{step.fretDelta}f
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SHEET-FIRST LEAD SHEET & CONTEXTUAL BAR INSPECTOR                     */}
      {/* ===================================================================== */}
      <div className="space-y-4">
        {!layout.collapsed['studio_inspector'] && (
          <div className="no-print luthier-surface overflow-hidden">
            <div
              className="px-3.5 py-2 border-b flex flex-wrap items-center justify-between gap-2"
              style={{ backgroundColor: 'var(--pg-bg-recessed)', borderColor: 'var(--pg-border)' }}
            >
              <div className="min-w-0">
                <div className="font-display text-sm font-semibold" style={{ color: 'var(--pg-text-main)' }}>
                  Bar &amp; Notation Inspector
                </div>
                <div className="text-[11px]" style={{ color: 'var(--pg-text-muted)' }}>
                  Chords, Rhythm &amp; Form · Notation, Tab &amp; Dynamics Engraver · Harmony &amp; Pivot Assistant
                </div>
              </div>
              <button
                type="button"
                data-testid="close-studio-keypad-btn"
                onClick={() => layout.setModuleCollapsed('studio_inspector', true)}
                className="luthier-btn px-2.5 py-1 text-[11px] font-mono"
              >
                ✕ Close Inspector
              </button>
            </div>
            {isInspectorModalOpen ? (
              <div
                className="fixed inset-0 z-[9990] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs no-print"
                onClick={() => setIsInspectorModalOpen(false)}
              >
                <div
                  className="w-full max-w-6xl max-h-[90vh] overflow-y-auto studio-scroll rounded-2xl border border-slate-700 bg-slate-950 shadow-2xl"
                  onClick={e => e.stopPropagation()}
                >
                  <ChartStudioInspector
                    psg={psg}
                    highlightedFret={highlightedFret}
                    keyRoot={doc.keyRoot}
                    selRow={selRow}
                    selMeasure={selMeasure}
                    selChord={selChord}
                    copiedMeasure={copiedMeasure}
                    rapidKeyMode={rapidKeyMode}
                    activeKeypadTab={activeKeypadTab}
                    selectedElementType={selectedElementType}
                    currentElementScale={currentElementScale}
                    canMoveMeasurePrev={activeMeasureIdx > 0}
                    canMoveMeasureNext={activeMeasureIdx < flatMeasures.length - 1}
                    onSelectKeypadTab={setActiveKeypadTab}
                    onSelectElementType={setSelectedElementType}
                    onSelectChordId={setSelectedChordId}
                    onMoveMeasure={handleMoveSelectedMeasure}
                    onMoveSplitChord={handleMoveSplitChord}
                    onScaleSelectedElement={handleScaleSelectedElement}
                    onToggleRapidKeyMode={() => setRapidKeyMode(!rapidKeyMode)}
                    onUpdateSelectedChord={handleUpdateSelectedChord}
                    onUpdateSelectedMeasure={handleUpdateSelectedMeasure}
                    onUpdateSelectedRow={handleUpdateSelectedRow}
                    onAddChordToMeasure={handleAddChordToMeasure}
                    onDeleteChordFromMeasure={handleDeleteChordFromMeasure}
                    onCopyMeasure={handleCopyMeasure}
                    onPasteMeasure={handlePasteMeasure}
                    onApplyChordSuggestion={handleApplyChordSuggestion}
                    onApplyCadenceMacroToRow={handleApplyCadenceMacroToRow}
                    onStampCurrentGripToMeasure={handleStampCurrentGripToMeasure}
                    onAutoSolveGripForMeasure={handleAutoSolveGripForMeasure}
                    onStampTabToMeasureFrame={handleStampTabToMeasureFrame}
                    isModal={true}
                    onToggleModal={() => setIsInspectorModalOpen(false)}
                  />
                </div>
              </div>
            ) : (
              <ChartStudioInspector
                psg={psg}
                highlightedFret={highlightedFret}
                keyRoot={doc.keyRoot}
                selRow={selRow}
                selMeasure={selMeasure}
                selChord={selChord}
                copiedMeasure={copiedMeasure}
                rapidKeyMode={rapidKeyMode}
                activeKeypadTab={activeKeypadTab}
                selectedElementType={selectedElementType}
                currentElementScale={currentElementScale}
                canMoveMeasurePrev={activeMeasureIdx > 0}
                canMoveMeasureNext={activeMeasureIdx < flatMeasures.length - 1}
                onSelectKeypadTab={setActiveKeypadTab}
                onSelectElementType={setSelectedElementType}
                onSelectChordId={setSelectedChordId}
                onMoveMeasure={handleMoveSelectedMeasure}
                onMoveSplitChord={handleMoveSplitChord}
                onScaleSelectedElement={handleScaleSelectedElement}
                onToggleRapidKeyMode={() => setRapidKeyMode(!rapidKeyMode)}
                onUpdateSelectedChord={handleUpdateSelectedChord}
                onUpdateSelectedMeasure={handleUpdateSelectedMeasure}
                onUpdateSelectedRow={handleUpdateSelectedRow}
                onAddChordToMeasure={handleAddChordToMeasure}
                onDeleteChordFromMeasure={handleDeleteChordFromMeasure}
                onCopyMeasure={handleCopyMeasure}
                onPasteMeasure={handlePasteMeasure}
                onApplyChordSuggestion={handleApplyChordSuggestion}
                onApplyCadenceMacroToRow={handleApplyCadenceMacroToRow}
                onStampCurrentGripToMeasure={handleStampCurrentGripToMeasure}
                onAutoSolveGripForMeasure={handleAutoSolveGripForMeasure}
                onStampTabToMeasureFrame={handleStampTabToMeasureFrame}
                isModal={false}
                onToggleModal={() => setIsInspectorModalOpen(true)}
              />
            )}
          </div>
        )}

      {/* Mobile NNS & Chord Quick-Keypad (< 768px) — Rapid 1-Tap Measure Entry + Bandstand Auto-Advance */}
      {mobileChartMode === 'edit' && selMeasure && selChord && !effectivePaperPreview && (
        <div
          data-testid="mobile-nns-quick-keypad"
          className="md:hidden no-print mb-3 p-2.5 rounded-xl bg-slate-950 border border-amber-500/40 space-y-2 font-mono text-xs shadow-lg"
        >
          <div className="flex items-center justify-between gap-1.5 text-[11px]">
            <div className="inline-flex items-center gap-1 min-w-0">
              <button
                type="button"
                data-testid="mobile-nns-bar-prev"
                onClick={() => {
                  const prevPos = advanceMobileChartCursor(doc.rows, selectedMeasureId, -1);
                  if (prevPos) {
                    setSelectedMeasureId(prevPos.measureId);
                    setSelectedChordId(prevPos.chordId);
                  }
                }}
                className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-200 font-bold cursor-pointer"
                aria-label="Previous Chart Bar"
              >
                ◀
              </button>
              <span className="font-bold text-amber-300 uppercase truncate">
                Bar {activeMeasureIdx + 1}:{' '}
                <strong className="text-white">
                  {selChord.degree}
                  {selChord.quality}
                  {selChord.bassDegree ? `/${selChord.bassDegree}` : ''}
                </strong>
              </span>
              <button
                type="button"
                data-testid="mobile-nns-bar-next"
                onClick={() => {
                  const nextPos = advanceMobileChartCursor(doc.rows, selectedMeasureId, 1);
                  if (nextPos) {
                    setSelectedMeasureId(nextPos.measureId);
                    setSelectedChordId(nextPos.chordId);
                  }
                }}
                className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-200 font-bold cursor-pointer"
                aria-label="Next Chart Bar"
              >
                ▶
              </button>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                data-testid="mobile-nns-auto-advance-btn"
                onClick={() => setMobileAutoAdvance(prev => !prev)}
                className={`px-2 py-0.5 rounded border font-bold text-[10px] cursor-pointer ${
                  mobileAutoAdvance
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                    : 'bg-slate-800 border-slate-700 text-slate-400'
                }`}
                title="Automatically advance to the next bar after tapping a chord number"
              >
                Auto ▶
              </button>
              <button
                type="button"
                onClick={handleAddChordToMeasure}
                className="px-2 py-0.5 rounded bg-sky-600/30 border border-sky-400/50 text-sky-200 font-bold text-[10px] cursor-pointer"
              >
                + Split
              </button>
            </div>
          </div>

          {/* Row 1: Degrees 1-7 */}
          <div className="grid grid-cols-7 gap-1">
            {['1', '2', '3', '4', '5', '6', '7'].map(degNum => {
              const curBase = selChord.degree.replace(/^[b#]/, '');
              const isAct = curBase === degNum;
              return (
                <button
                  key={degNum}
                  type="button"
                  data-testid={`mobile-nns-deg-${degNum}`}
                  onClick={() => {
                    const updatedChord = { ...selChord, degree: degNum };
                    handleUpdateSelectedChord(() => updatedChord);
                    handleAuditionChord(updatedChord, selMeasure);
                    if (mobileAutoAdvance) {
                      const chordIdxInBar = selMeasure.chords.findIndex(c => c.id === selChord.id);
                      if (chordIdxInBar >= 0 && chordIdxInBar + 1 < selMeasure.chords.length) {
                        setSelectedChordId(selMeasure.chords[chordIdxInBar + 1].id);
                      } else {
                        const nextPos = advanceMobileChartCursor(doc.rows, selMeasure.id, 1);
                        if (nextPos) {
                          setSelectedMeasureId(nextPos.measureId);
                          setSelectedChordId(nextPos.chordId);
                        }
                      }
                    }
                  }}
                  className={`h-10 rounded-lg font-console font-black text-sm border cursor-pointer ${
                    isAct
                      ? 'bg-amber-500 text-slate-950 border-amber-300 shadow'
                      : 'bg-slate-900 text-white border-slate-700 active:bg-slate-800'
                  }`}
                >
                  {degNum}
                </button>
              );
            })}
          </div>

          {/* Row 2: Accidentals & Qualities */}
          <div className="grid grid-cols-7 gap-1 text-[11px]">
            <button
              type="button"
              onClick={() =>
                handleUpdateSelectedChord(c => {
                  const base = c.degree.replace(/^[b#]/, '');
                  const nextDeg = c.degree.startsWith('b') ? base : `b${base}`;
                  return { ...c, degree: nextDeg };
                })
              }
              className={`h-8 rounded-lg font-bold border cursor-pointer ${
                selChord.degree.startsWith('b')
                  ? 'bg-sky-600 text-white border-sky-300'
                  : 'bg-slate-900 text-sky-300 border-slate-700'
              }`}
            >
              ♭
            </button>
            <button
              type="button"
              onClick={() =>
                handleUpdateSelectedChord(c => {
                  const base = c.degree.replace(/^[b#]/, '');
                  const nextDeg = c.degree.startsWith('#') ? base : `#${base}`;
                  return { ...c, degree: nextDeg };
                })
              }
              className={`h-8 rounded-lg font-bold border cursor-pointer ${
                selChord.degree.startsWith('#')
                  ? 'bg-sky-600 text-white border-sky-300'
                  : 'bg-slate-900 text-sky-300 border-slate-700'
              }`}
            >
              ♯
            </button>
            {[
              { q: '-', label: 'm (-)' },
              { q: '7', label: '7' },
              { q: 'Δ', label: 'Δ' },
              { q: '-7', label: '-7' },
              { q: '6', label: '6' }
            ].map(item => (
              <button
                key={item.q}
                type="button"
                onClick={() =>
                  handleUpdateSelectedChord(c => ({
                    ...c,
                    quality: c.quality === item.q ? '' : item.q
                  }))
                }
                className={`h-8 rounded-lg font-bold border cursor-pointer ${
                  selChord.quality === item.q
                    ? 'bg-emerald-600 text-white border-emerald-300'
                    : 'bg-slate-900 text-slate-200 border-slate-700'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Row 3: Nashville Form & Rhythm Articulations */}
          <div className="flex items-center justify-between gap-1 text-[10.5px]">
            <button
              type="button"
              onClick={() => handleUpdateSelectedChord(c => ({ ...c, diamond: !c.diamond }))}
              className={`flex-1 py-1.5 rounded-lg font-bold border cursor-pointer ${
                selChord.diamond
                  ? 'bg-amber-500 text-slate-950 border-amber-300'
                  : 'bg-slate-900 text-slate-300 border-slate-700'
              }`}
            >
              &lt;&gt;
            </button>
            <button
              type="button"
              onClick={() => handleUpdateSelectedChord(c => ({ ...c, push: !c.push }))}
              className={`flex-1 py-1.5 rounded-lg font-bold border cursor-pointer ${
                selChord.push
                  ? 'bg-amber-500 text-slate-950 border-amber-300'
                  : 'bg-slate-900 text-slate-300 border-slate-700'
              }`}
            >
              ^ Push
            </button>
            <button
              type="button"
              onClick={() =>
                handleUpdateSelectedChord(c => ({ ...c, beatDots: c.beatDots === 2 ? undefined : 2 }))
              }
              className={`flex-1 py-1.5 rounded-lg font-bold border cursor-pointer ${
                selChord.beatDots === 2
                  ? 'bg-amber-500 text-slate-950 border-amber-300'
                  : 'bg-slate-900 text-slate-300 border-slate-700'
              }`}
            >
              •• 2b
            </button>
            <button
              type="button"
              onClick={() =>
                handleUpdateSelectedMeasure(m => ({ ...m, repeatPrevBar: !m.repeatPrevBar }))
              }
              className={`flex-1 py-1.5 rounded-lg font-bold border cursor-pointer ${
                selMeasure.repeatPrevBar
                  ? 'bg-amber-500 text-slate-950 border-amber-300'
                  : 'bg-slate-900 text-slate-300 border-slate-700'
              }`}
            >
              % Bar
            </button>
            <button
              type="button"
              onClick={() => layout.toggleCollapse('studio_inspector')}
              className="flex-1 py-1.5 rounded-lg font-bold border bg-slate-900 border-sky-500/40 text-sky-300 cursor-pointer"
            >
              Inspector
            </button>
          </div>
        </div>
      )}

      {/* Bandstand Stage & Setlist Bar (Active in Stand Mode or Mobile Bandstand Read Mode) */}
      {isBandstandActive && (
        <div
          data-testid="bandstand-setlist-bar"
          className="no-print mb-2 p-2.5 rounded-xl bg-slate-950/95 border border-emerald-500/40 flex flex-wrap items-center justify-between gap-2 font-mono text-xs shadow-lg"
        >
          <div className="flex items-center gap-1.5 flex-wrap">
            {currentSetlist && currentSetlist.items.length > 0 ? (
              <>
                <button
                  type="button"
                  data-testid="bandstand-prev-song-btn"
                  disabled={activeSetlistIdx <= 0}
                  onClick={() =>
                    loadSetlistSongAt(currentSetlist, stepSetlistIndex(currentSetlist, activeSetlistIdx, -1))
                  }
                  className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 disabled:opacity-40 text-white font-bold cursor-pointer"
                >
                  ◀ Prev Song
                </button>
                <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 font-bold">
                  {activeSetlistIdx + 1}/{currentSetlist.items.length}: {doc.title} · Key {doc.keyRoot} · {doc.bpm} BPM
                </span>
                <button
                  type="button"
                  data-testid="bandstand-next-song-btn"
                  disabled={activeSetlistIdx >= currentSetlist.items.length - 1}
                  onClick={() =>
                    loadSetlistSongAt(currentSetlist, stepSetlistIndex(currentSetlist, activeSetlistIdx, 1))
                  }
                  className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 disabled:opacity-40 text-white font-bold cursor-pointer"
                >
                  Next Song ▶
                </button>
              </>
            ) : (
              <span className="text-amber-300 font-bold">
                Bandstand View · {doc.title} · Key {doc.keyRoot}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <span
              className={`px-2 py-0.5 rounded border text-[10.5px] font-bold ${
                stageWakeLock.isLocked
                  ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                  : 'border-slate-700 bg-slate-900 text-slate-300'
              }`}
              title="Prevents mobile/tablet screens from sleeping on stage"
            >
              {stageWakeLock.isLocked ? 'Screen Awake' : 'Stage Lock Ready'}
            </span>
            <span className="hidden sm:inline px-2 py-0.5 rounded border border-slate-700 bg-slate-900 text-sky-300 text-[10.5px]">
              Pedal Turn: ← / →
            </span>
            {isSheetMaximized && (
              <button
                type="button"
                onClick={() => {
                  setIsSheetMaximized(false);
                  if (typeof document !== 'undefined') {
                    document.body.classList.remove('is-stand-fullscreen');
                  }
                }}
                className="px-2.5 py-1 rounded-lg bg-rose-700 hover:bg-rose-600 text-white font-bold cursor-pointer"
              >
                Exit Stand
              </button>
            )}
          </div>
        </div>
      )}

      <div
        ref={canvasRef}
        style={
          {
            '--nns-print-scale': String(effectivePrintScale),
            ...(isPaperPreviewMode ? { zoom: effectivePrintScale } : {})
          } as React.CSSProperties
        }
        className={`nns-chart-canvas p-3 sm:p-8 rounded-xl border shadow-inner space-y-6 transition-colors ${
          effectivePaperPreview
            ? 'nns-paper-preview bg-white text-slate-950 border-slate-300'
            : 'bg-slate-950 text-slate-100 border-slate-700/80'
        }`}
      >
        {/* Authentic 3-Column Bandstand Studio Header */}
        <div
          onClick={() => {
            if (!isPaperPreview) setShowSongSetupDrawer(prev => !prev);
          }}
          title={!isPaperPreview ? 'Click to edit Key, Time Signature, Tempo, Swing Feel & P/U Pickup' : undefined}
          className={`nns-sheet-header grid grid-cols-1 sm:grid-cols-12 items-center gap-3 border-b-2 pb-3 ${
            !isPaperPreview ? 'cursor-pointer' : ''
          } ${
            isPaperPreview ? 'border-slate-900' : 'border-slate-700'
          }`}
        >
          {/* Top-Left: High-Visibility Circled Song Key, Time Sig, Tempo & Swing/Feel Badge */}
          <div className="sm:col-span-4 space-y-1 font-mono text-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                data-testid="nns-header-key-circle"
                className={`nns-key-circle inline-flex items-center justify-center w-10 h-10 rounded-full border-[2.5px] font-console font-black text-xl shrink-0 shadow-xs ${
                  isPaperPreview
                    ? 'border-slate-950 text-slate-950 bg-transparent'
                    : 'border-amber-400 text-amber-300 bg-amber-500/10'
                }`}
              >
                {doc.keyRoot}
              </span>
              <span
                className={`font-console font-black text-base px-2 py-0.5 rounded border ${
                  isPaperPreview
                    ? 'text-slate-950 bg-slate-100 border-slate-900'
                    : 'text-white bg-slate-900 border-slate-700'
                }`}
              >
                {doc.timeSig}
              </span>
              <span
                className={`font-serif font-bold text-xs ${
                  isPaperPreview ? 'text-slate-900' : 'text-slate-200'
                }`}
              >
                ♩ = {doc.bpm}
              </span>
              {doc.swingFeel && (
                <span
                  data-testid="nns-header-swing-badge"
                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase border ${
                    isPaperPreview
                      ? 'border-slate-800 text-slate-900 bg-slate-100'
                      : 'border-sky-500/40 text-sky-300 bg-sky-950/30'
                  }`}
                >
                  {doc.swingFeel === 'swing'
                    ? 'Swing ♪=♪³'
                    : doc.swingFeel === 'straight'
                    ? 'Straight 8ths'
                    : doc.swingFeel === 'shuffle'
                    ? 'Shuffle'
                    : 'Cut ¢'}
                </span>
              )}
            </div>
            {doc.feelText && (
              <div
                className={`font-serif italic text-xs ${
                  isPaperPreview ? 'text-slate-800 font-semibold' : 'text-slate-300'
                }`}
              >
                {doc.feelText}
              </div>
            )}
          </div>

          {/* Top-Center: Underlined Song Title */}
          <div className="sm:col-span-4 text-center">
            <h1
              className={`text-2xl sm:text-3xl tracking-tight ${
                isPaperPreview
                  ? 'text-slate-950 font-serif font-black underline decoration-2 underline-offset-4'
                  : 'font-display font-bold underline decoration-amber-500/40 underline-offset-4'
              }`}
              style={!isPaperPreview ? { color: 'var(--pg-text-main)' } : undefined}
            >
              {doc.title || 'Untitled Nashville Chart'}
            </h1>
            {(doc.referenceSong || doc.subtitle) && (
              <p
                className={`text-[11px] font-serif italic mt-1 ${
                  isPaperPreview ? 'text-slate-700' : 'text-slate-400'
                }`}
              >
                {doc.referenceSong || doc.subtitle}
              </p>
            )}
          </div>

          {/* Top-Right: Artist Name + Quick Setup Trigger */}
          <div className="sm:col-span-4 flex flex-col sm:items-end justify-center gap-1">
            {doc.artist && (
              <div
                data-testid="nns-header-artist"
                className={`font-serif italic font-bold text-sm ${
                  isPaperPreview ? 'text-slate-900' : 'text-slate-200'
                }`}
              >
                {doc.artist}
              </div>
            )}
            {!isPaperPreview && (
              <span className="no-print text-[9.5px] font-mono text-slate-500 hover:text-amber-300">
                Click header to edit Song Setup / P/U
              </span>
            )}
          </div>
        </div>

        {/* Intelligent P/U (Pickup) Row — Clean Count-In Strip Directly Above Intro */}
        {(doc.pickupEnabled || doc.pickupRhythmText || doc.pickupBoxText) && (() => {
          const rawPickup = doc.pickupRhythmText || doc.pickupBoxText || 'rest:q rest:8 8 16 16';
          const pickupEvents = parsePickupTextToRhythmEvents(rawPickup);
          return (
            <div
              data-testid="nns-pickup-header-row"
              onClick={() => {
                if (!isPaperPreview) setShowSongSetupDrawer(true);
              }}
              className={`nns-pickup-row flex flex-wrap items-center gap-3 px-2 py-1.5 rounded-md border text-xs font-mono ${
                !isPaperPreview ? 'cursor-pointer' : ''
              } ${
                isPaperPreview
                  ? 'border-slate-800 bg-slate-50 text-slate-950'
                  : 'border-slate-800/90 bg-slate-900/60 text-slate-100 hover:border-amber-500/40'
              }`}
              title={!isPaperPreview ? 'Click to edit Pickup Rhythm & Instrumentation' : undefined}
            >
              <span
                className={`sm:w-10 text-center font-serif italic font-black text-base leading-none ${
                  isPaperPreview ? 'text-slate-950' : 'text-amber-400'
                }`}
              >
                P/U
              </span>
              {pickupEvents.length > 0 ? (
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border font-bold ${
                    isPaperPreview
                      ? 'border-slate-900 bg-white text-slate-950'
                      : 'border-slate-700 bg-slate-950 text-amber-200'
                  }`}
                >
                  <span className="text-sm font-black opacity-75 select-none">|</span>
                  <EngravedRhythmFigureSvg
                    events={pickupEvents}
                    paperMode={isLightChart}
                    compact={true}
                  />
                  <span className="text-sm font-black opacity-75 select-none">|</span>
                </span>
              ) : (
                <span
                  className={`px-2 py-0.5 rounded border font-bold tracking-wider ${
                    isPaperPreview
                      ? 'border-slate-900 bg-white text-slate-950'
                      : 'border-slate-700 bg-slate-950 text-amber-200'
                  }`}
                >
                  {rawPickup}
                </span>
              )}
              {doc.pickupInstrument && (
                <span
                  className={`font-serif italic font-bold ${
                    isPaperPreview ? 'text-slate-900' : 'text-sky-300'
                  }`}
                >
                  ({doc.pickupInstrument})
                </span>
              )}
            </div>
          );
        })()}

        {/* Chart Phrase Rows (Supports 1-Column or Chronological 2-Column Split) */}
        {(() => {
          const renderPhraseRow = (row: NnsChartRow, rIdx: number) => {
            const priorBarsCount = doc.rows
              .slice(0, rIdx)
              .reduce((acc, r) => acc + r.measures.length, 0);
            const sectionLabelClean = row.sectionBadge || `Row ${rIdx + 1}`;
            return (
              <div
                key={row.id}
                data-section-idx={rIdx}
                data-section-label={sectionLabelClean}
                data-bar-count={row.measures.length}
                onDragOver={e => {
                  if (draggedStampType === 'row_reorder') {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                  }
                }}
                onDrop={e => {
                  if (draggedStampType !== 'row_reorder') return;
                  e.preventDefault();
                  const payload = parseDragPayload(e.dataTransfer.getData('text/plain'));
                  const srcRowId = payload?.rowId || draggedRowId;
                  if (srcRowId && srcRowId !== row.id) {
                    handleMoveRowToIndex(srcRowId, rIdx);
                  }
                  setDraggedRowId(null);
                  setDraggedStampType(null);
                }}
                style={
                  !isPaperPreview && row.rowScale
                    ? ({ zoom: row.rowScale } as React.CSSProperties)
                    : undefined
                }
                className={`nns-row group/nnsrow chart-section-row space-y-2 p-2.5 rounded-lg border transition-colors ${
                  isPaperPreview
                    ? 'bg-transparent border-transparent border-b border-dotted border-b-slate-300 rounded-none px-0'
                    : 'bg-slate-900/50 border-slate-800/80'
                }`}
              >
                {/* Row Top Toolbar — Progressive Disclosure (only shown for selected row or on hover, never in print) */}
                <div
                  data-section-idx={rIdx}
                  data-section-label={sectionLabelClean}
                  data-bar-count={row.measures.length}
                  onClick={() => {
                    if (row.measures[0]) {
                      setSelectedMeasureId(row.measures[0].id);
                      setSelectedChordId(row.measures[0].chords[0]?.id || null);
                    }
                    setSelectedElementType('row');
                  }}
                  className={`chart-section-header flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-400 no-print transition-opacity ${
                    selRow?.id === row.id
                      ? 'flex opacity-100'
                      : 'hidden group-hover/nnsrow:flex focus-within:flex opacity-95'
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto min-w-0">
                    {!isPaperPreview && (
                      <div className="inline-flex items-center gap-0.5 rounded bg-slate-900 border border-slate-800 px-1 py-0.5">
                        <span
                          draggable
                          onDragStart={e => {
                            e.stopPropagation();
                            setDraggedRowId(row.id);
                            setDraggedStampType('row_reorder');
                            e.dataTransfer.effectAllowed = 'move';
                            e.dataTransfer.setData(
                              'text/plain',
                              JSON.stringify({ type: 'row_reorder', rowId: row.id })
                            );
                          }}
                          onDragEnd={() => {
                            setDraggedRowId(null);
                            setDraggedStampType(null);
                          }}
                          className="cursor-grab active:cursor-grabbing text-slate-400 hover:text-amber-300 px-1 select-none"
                          title="Drag row to reorder chart sections"
                        >
                          ⋮⋮
                        </span>
                        <button
                          type="button"
                          data-testid={`nns-row-move-up-${rIdx}`}
                          disabled={rIdx === 0}
                          onClick={e => {
                            e.stopPropagation();
                            handleMoveRowToIndex(row.id, rIdx - 1);
                          }}
                          className="px-1 text-[10px] hover:text-amber-300 disabled:opacity-30 cursor-pointer"
                          title="Move row up"
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          data-testid={`nns-row-move-down-${rIdx}`}
                          disabled={rIdx === doc.rows.length - 1}
                          onClick={e => {
                            e.stopPropagation();
                            handleMoveRowToIndex(row.id, rIdx + 1);
                          }}
                          className="px-1 text-[10px] hover:text-amber-300 disabled:opacity-30 cursor-pointer"
                          title="Move row down"
                        >
                          ↓
                        </button>
                      </div>
                    )}
                    <select
                      value={row.sectionBadge || ''}
                      onChange={e => {
                        const updated = doc.rows.map(r =>
                          r.id === row.id ? { ...r, sectionBadge: e.target.value } : r
                        );
                        updateDoc({ ...doc, rows: updated });
                      }}
                      className={`px-2 py-0.5 rounded bg-slate-900 border border-amber-500/40 text-amber-300 font-bold font-ui text-xs transition-opacity ${
                        row.sectionBadge
                          ? 'opacity-100'
                          : 'opacity-40 hover:opacity-100 focus:opacity-100'
                      }`}
                      title="Section Badge (Intro, V1,2, C1,2, Bridge, Solo, Tag, End)"
                    >
                      <option value="">Section...</option>
                      {SECTION_BADGES.map(b => (
                        <option key={b.val} value={b.val}>
                          {b.label}
                        </option>
                      ))}
                      {row.sectionBadge && !SECTION_BADGES.some(b => b.val === row.sectionBadge) && (
                        <option value={row.sectionBadge}>{row.sectionBadge}</option>
                      )}
                    </select>

                    <input
                      type="text"
                      value={row.sidemanCue ?? row.rightMarginCue ?? ''}
                      onChange={e => {
                        const val = e.target.value;
                        const updated = doc.rows.map(r =>
                          r.id === row.id ? { ...r, sidemanCue: val, rightMarginCue: val } : r
                        );
                        updateDoc({ ...doc, rows: updated });
                      }}
                      placeholder="Sideman cue (e.g. Pads, Layout)"
                      className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-sky-300 text-[11px] min-w-0 flex-1 sm:flex-none sm:w-44"
                    />

                    <input
                      type="text"
                      value={row.modulationText || ''}
                      onChange={e => {
                        const updated = doc.rows.map(r =>
                          r.id === row.id ? { ...r, modulationText: e.target.value } : r
                        );
                        updateDoc({ ...doc, rows: updated });
                      }}
                      placeholder="Mod (e.g. MOD ↑ 1W)"
                      className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-emerald-300 text-[11px] min-w-0 flex-1 sm:flex-none sm:w-36"
                    />
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    {rIdx >= 1 && (
                      <button
                        type="button"
                        data-testid={`nns-row-col2-break-${rIdx}`}
                        onClick={e => {
                          e.stopPropagation();
                          const nextBreak = !row.columnBreakBefore;
                          const updated = doc.rows.map((r, idx) =>
                            r.id === row.id
                              ? { ...r, columnBreakBefore: nextBreak }
                              : idx !== rIdx && nextBreak
                              ? { ...r, columnBreakBefore: false }
                              : r
                          );
                          updateDoc({
                            ...doc,
                            columnLayout: nextBreak ? 2 : doc.columnLayout,
                            rows: updated
                          });
                        }}
                        className={`px-2 py-0.5 rounded border text-[11px] font-bold cursor-pointer ${
                          row.columnBreakBefore
                            ? 'bg-amber-500 text-slate-950 border-amber-300'
                            : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
                        }`}
                        title="Start Column 2 of a 1-page two-column chart at this section"
                      >
                        ⇥ Col 2
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleAddExtraMeasureToRow(row.id)}
                      className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] text-slate-300 hover:text-white cursor-pointer"
                      title="Add an extra measure to this phrase row (adds • phrase dot before 5th measure per NNS standard)"
                    >
                      + Bar (•)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStampTabToRow(row.id)}
                      className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-amber-500/30 text-[11px] font-bold text-amber-300 hover:text-white cursor-pointer"
                      title="Stamp current lick from Tab Writer across this row"
                    >
                      + Tab Row
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteRow(row.id)}
                      disabled={doc.rows.length <= 1}
                      className="px-2 py-0.5 rounded text-[11px] text-slate-500 hover:text-rose-400 disabled:opacity-30 cursor-pointer"
                      title="Delete this chart row"
                    >
                      ×
                    </button>
                  </div>
                </div>

                {/* Clean Sheet Row Sideman Cue & Danger-Zone Modulation Header Strip (Rendered on Paper & Studio Canvas) */}
                {(row.sidemanCue || row.modulationText || row.modulationKey) && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pl-12 pr-1 text-[11px] font-mono">
                    {row.sidemanCue ? (
                      <span
                        data-testid={`nns-row-sideman-cue-${rIdx}`}
                        className={`font-serif italic font-semibold ${
                          isPaperPreview ? 'text-slate-800' : 'text-sky-300'
                        }`}
                      >
                        ({row.sidemanCue})
                      </span>
                    ) : (
                      <span />
                    )}

                    {(row.modulationText || row.modulationKey) && (
                      <div
                        data-testid={`nns-row-modulation-${rIdx}`}
                        className={`inline-flex items-center gap-1.5 font-extrabold ${
                          row.dangerHighlightMod
                            ? 'nns-danger-highlight'
                            : isPaperPreview
                            ? 'text-slate-950'
                            : 'text-emerald-300'
                        }`}
                      >
                        {row.modulationText && <span>{row.modulationText}</span>}
                        {row.modulationKey && (
                          <span className="inline-flex items-center gap-1">
                            <span className="font-serif italic font-normal text-[10px]">in</span>
                            <span
                              className={`inline-flex items-center justify-center w-5 h-5 rounded-full border-2 font-console font-black text-xs leading-none ${
                                row.dangerHighlightMod
                                  ? 'border-slate-950 text-slate-950 bg-yellow-300'
                                  : isPaperPreview
                                  ? 'border-slate-950 text-slate-950'
                                  : 'border-emerald-300 text-emerald-200'
                              }`}
                            >
                              {row.modulationKey}
                            </span>
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Authentic Row Body: Left Section Badge + 4/5 Measure Frames + Right Margin Cue */}
                <div className="flex flex-col sm:flex-row items-stretch gap-2">
                  {/* Left Margin Section Badge (I, V, C, B, etc.) */}
                  <div
                    data-section-idx={rIdx}
                    data-section-label={sectionLabelClean}
                    data-bar-count={row.measures.length}
                    className="nns-left-badge-col chart-section-header sm:w-10 shrink-0 flex flex-row sm:flex-col items-center justify-start sm:justify-center cursor-pointer"
                  >
                    {row.sectionBadge ? (
                      <span
                        className={`nns-section-badge px-2 py-0.5 font-console font-black text-xl leading-none tracking-tight border-b-[3px] ${
                          isPaperPreview
                            ? 'text-slate-950 border-slate-950 font-serif'
                            : 'text-amber-400 border-amber-400'
                        }`}
                      >
                        {row.sectionBadge}
                      </span>
                    ) : null}
                  </div>

                  {/* Measure Frames Grid (Stratum 1: Chord Numbers & Symbols with Cross-Barline Tie Overlay) */}
                  <RowChordGridWithTies
                    rowMeasures={row.measures}
                    isPaper={isPaperPreview}
                    layoutKey={`${columnLayout}_${row.measures.length}_${isPaperPreview}_${row.measures
                      .map(m => `${m.id}:${m.elementScale || 1}:${m.chords.map(c => `${c.id}${c.tieNext ? 'T' : ''}${c.scale || 1}`).join(',')}`)
                      .join('|')}`}
                    className={`nns-measure-grid ${
                      row.measures.length >= 5
                        ? 'nns-measure-grid-5'
                        : row.measures.length === 4
                        ? 'nns-measure-grid-4'
                        : row.measures.length === 3
                        ? 'nns-measure-grid-3'
                        : 'nns-measure-grid-2'
                    } flex-1 min-w-0 grid gap-2 items-stretch ${
                      effectivePaperPreview
                        ? row.measures.length >= 5
                          ? 'grid-cols-5'
                          : row.measures.length === 3
                          ? 'grid-cols-3'
                          : row.measures.length <= 2
                          ? 'grid-cols-2'
                          : 'grid-cols-4'
                        : row.measures.length >= 5
                        ? 'grid-cols-2 lg:grid-cols-5'
                        : row.measures.length === 4
                        ? 'grid-cols-2 lg:grid-cols-4'
                        : row.measures.length === 3
                        ? 'grid-cols-1 sm:grid-cols-3'
                        : 'grid-cols-2'
                    }`}
                  >
                    {row.measures.map((meas, mIdx) => {
                      const isSel = meas.id === selectedMeasureId;
                      const isPlayingThis = meas.id === activePlayMeasureId;
                      const isSplit = meas.chords.length > 1;
                      const isDenseSplit = meas.chords.length >= 3;
                      const isCompactSplit = isSplit && (isDenseSplit || columnLayout === 2 || row.measures.length >= 5);
                      const rowHasTopMarkers = row.measures.some(
                        m =>
                          (m.continuityArrowSpan && m.continuityArrowSpan >= 2) ||
                          Boolean(m.rehearsalMark || m.endingNum || m.tempoText || m.roadmapMark || m.passCallout)
                      );
                      const globalFlatIdx = priorBarsCount + mIdx;
                      const barNum = globalFlatIdx + 1;
                      const ch0 = meas.chords[0] || { id: 'c_def', degree: '1', quality: '' };
                      const cleanNnsToken = meas.repeatPrevBar
                        ? '%'
                        : meas.chords
                            .map(c => `${c.push ? '^' : ''}${c.diamond ? `<${c.degree}${c.quality || ''}>` : `${c.degree}${c.quality || ''}`}${c.bassDegree ? `/${c.bassDegree}` : ''}`)
                            .join(' ');
                      const slot0 = nnsChordItemToChordSlot(ch0, doc.keyRoot);
                      const concertChordSymbol = formatConcertChordSlot(slot0);
                      const stepGrip = chartFretboardSteps[globalFlatIdx];

                      return (
                        <div key={meas.id} className="flex items-stretch gap-1 min-w-0">
                          {/* Phrase Dot • before extra measure at end of 4-bar phrase */}
                          {meas.phraseDotBefore && (
                            <div
                              className={`flex items-center justify-center px-0.5 text-2xl font-black select-none ${
                                isPaperPreview ? 'text-slate-950' : 'text-amber-400'
                              }`}
                              title="Nashville Phrase Dot (•): Indicates extra measure added to standard 4-bar phrase"
                            >
                              •
                            </div>
                          )}

                          <div
                            data-testid={`nns-measure-cell-${barNum}`}
                            data-bar-index={barNum}
                            data-nns={cleanNnsToken}
                            data-chord-symbol={concertChordSymbol}
                            data-chord-root={slot0.root}
                            data-chord-quality={slot0.type || 'maj'}
                            data-pg-context-type="chart-bar"
                            data-pg-context-payload={JSON.stringify({
                              measureIdx: globalFlatIdx,
                              barNumber: barNum,
                              measureId: meas.id,
                              nnsToken: cleanNnsToken,
                              chordName: concertChordSymbol,
                              chordSymbol: concertChordSymbol,
                              root: slot0.root,
                              quality: slot0.type || 'maj',
                              keyRoot: doc.keyRoot,
                              fret: meas.stampedGrip?.fret ?? stepGrip?.fret ?? highlightedFret,
                              pullLabel: meas.stampedGrip?.mechLabel ?? stepGrip?.mechLabel ?? 'Open',
                              strings: meas.stampedGrip?.strings ?? stepGrip?.strings ?? [0, 0, 0, 'R', '3', '5', 0, 0, 0, 0]
                            })}
                            onClick={() => {
                              setSelectedMeasureId(meas.id);
                              setSelectedChordId(meas.chords[0]?.id || null);
                              if (layout.collapsed['studio_inspector']) {
                                layout.setModuleCollapsed('studio_inspector', false);
                              }
                            }}
                            onDragOver={e => {
                              e.preventDefault();
                              e.dataTransfer.dropEffect = 'move';
                              if (dragOverMeasureId !== meas.id) {
                                setDragOverMeasureId(meas.id);
                              }
                            }}
                            onDragLeave={() => {
                              if (dragOverMeasureId === meas.id) {
                                setDragOverMeasureId(null);
                              }
                            }}
                            onDrop={e => {
                              e.preventDefault();
                              const payload = parseDragPayload(e.dataTransfer.getData('text/plain'));
                              const srcId = payload?.measureId || draggedGripMeasureId;
                              const srcChId =
                                payload?.chordId !== undefined ? payload.chordId : draggedSourceChordId;
                              const sType = payload?.type || draggedStampType;
                              if (sType === 'measure_reorder' && srcId && srcId !== meas.id) {
                                handleMoveBar(srcId, meas.id);
                              } else if (srcId && (srcId !== meas.id || srcChId)) {
                                handleMoveOrSwapStampedGrip(srcId, meas.id, sType, srcChId, null);
                              }
                              setDraggedGripMeasureId(null);
                              setDraggedSourceChordId(null);
                              setDraggedStampType(null);
                              setDragOverMeasureId(null);
                              setDragOverChordId(null);
                            }}
                            style={
                              !isPaperPreview && meas.elementScale
                                ? ({ zoom: meas.elementScale } as React.CSSProperties)
                                : undefined
                            }
                            className={`nns-measure-cell group/mcell flex-1 min-w-0 overflow-visible relative px-2 ${
                              rowHasTopMarkers ? 'pt-7 pb-2.5' : 'py-2.5'
                            } rounded-lg flex flex-col justify-center min-h-[100px] cursor-pointer transition-all ${
                              dragOverMeasureId === meas.id
                                ? 'bg-emerald-950/50 border-2 border-dashed border-emerald-400 ring-2 ring-emerald-400/70'
                                : isPlayingThis
                                ? 'bg-emerald-950/40 border border-emerald-400 shadow-lg ring-1 ring-emerald-400'
                                : isPaperPreview
                                ? isSel
                                  ? 'bg-amber-50/70 border-2 border-dashed border-amber-500'
                                  : 'bg-transparent border border-transparent hover:border-slate-300'
                                : isSel
                                ? 'bg-slate-900 border-2 border-amber-400 shadow-[0_0_16px_rgba(245,158,11,0.28)] ring-2 ring-amber-400/70'
                                : 'bg-slate-950/90 border border-slate-800 hover:border-slate-700'
                            } ${
                              meas.boxed
                                ? isPaperPreview
                                  ? 'nns-boxed-measure !border-[2.5px] !border-solid !border-slate-950 !rounded-xs bg-white'
                                  : 'nns-boxed-measure !border-2 !border-solid !border-sky-400 bg-sky-950/20'
                                : ''
                            }`}
                          >
                            {/* Multi-Bar Horizontal Continuity Arrow (Floating in uniform top lane so chords stay aligned) */}
                            {meas.continuityArrowSpan && meas.continuityArrowSpan >= 2 && (
                              <div
                                data-testid={`nns-continuity-arrow-${meas.id}`}
                                style={{
                                  width: `calc(${meas.continuityArrowSpan * 100}% - 8px)`
                                }}
                                className="pointer-events-none absolute top-1.5 left-2 flex items-center gap-1.5 z-10"
                              >
                                {meas.continuityCue && (
                                  <span
                                    className={`font-serif italic font-bold text-[9.5px] shrink-0 ${
                                      isPaperPreview ? 'text-slate-900' : 'text-amber-300'
                                    }`}
                                  >
                                    {meas.continuityCue}
                                  </span>
                                )}
                                <div className="flex-1 flex items-center">
                                  <div
                                    className={`h-[1.5px] flex-1 ${
                                      isPaperPreview ? 'bg-slate-900' : 'bg-amber-400/80'
                                    }`}
                                  />
                                  <span
                                    className={`text-[10px] leading-none -ml-0.5 ${
                                      isPaperPreview ? 'text-slate-900' : 'text-amber-400'
                                    }`}
                                  >
                                    ▶
                                  </span>
                                </div>
                              </div>
                            )}

                            {/* Minimal Floating Active-Bar Control Pill (Top-Right Outside Content Flow) */}
                            {isSel && !isPaperPreview && (
                              <div
                                data-testid="nns-floating-measure-pill"
                                onClick={e => e.stopPropagation()}
                                className="no-print absolute -top-2.5 right-1.5 z-20 inline-flex items-center gap-0.5 rounded-full bg-slate-900 border border-amber-400/75 px-1.5 py-0.5 text-[9px] font-mono shadow-md"
                              >
                                <span
                                  draggable
                                  onDragStart={e => {
                                    e.stopPropagation();
                                    setDraggedGripMeasureId(meas.id);
                                    setDraggedStampType('measure_reorder');
                                    e.dataTransfer.effectAllowed = 'move';
                                    e.dataTransfer.setData(
                                      'text/plain',
                                      serializeDragPayload(meas.id, 'measure_reorder', null)
                                    );
                                  }}
                                  onDragEnd={() => {
                                    setDraggedGripMeasureId(null);
                                    setDraggedStampType(null);
                                    setDragOverMeasureId(null);
                                  }}
                                  className="cursor-grab active:cursor-grabbing text-amber-300 font-bold px-0.5 select-none"
                                  title={`Drag to reorder Bar ${barNum}`}
                                >
                                  ⋮⋮ M{barNum}
                                </span>
                                <button
                                  type="button"
                                  data-testid={`nns-bar-move-left-${meas.id}`}
                                  disabled={globalFlatIdx === 0}
                                  onClick={e => {
                                    e.stopPropagation();
                                    const prevM = flatMeasures[globalFlatIdx - 1];
                                    if (prevM) handleMoveBar(meas.id, prevM.id);
                                  }}
                                  className="px-1 rounded text-slate-300 hover:text-amber-300 disabled:opacity-30 cursor-pointer"
                                  title="Move bar earlier"
                                >
                                  ◀
                                </button>
                                <button
                                  type="button"
                                  data-testid={`nns-bar-move-right-${meas.id}`}
                                  disabled={globalFlatIdx >= flatMeasures.length - 1}
                                  onClick={e => {
                                    e.stopPropagation();
                                    const nextM = flatMeasures[globalFlatIdx + 1];
                                    if (nextM) handleMoveBar(meas.id, nextM.id);
                                  }}
                                  className="px-1 rounded text-slate-300 hover:text-amber-300 disabled:opacity-30 cursor-pointer"
                                  title="Move bar later"
                                >
                                  ▶
                                </button>
                                {row.measures.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={e => {
                                      e.stopPropagation();
                                      handleDeleteMeasureFromRow(row.id, meas.id);
                                    }}
                                    className="px-1 text-slate-400 hover:text-rose-400 cursor-pointer"
                                    title="Remove this measure from row"
                                  >
                                    ×
                                  </button>
                                )}
                              </div>
                            )}
                            {/* Engraved Rehearsal Mark [A], 1st/2nd Ending Volta Bracket, Pass Callout & Roadmap Mark (Floating in uniform top lane) */}
                            {(meas.rehearsalMark || meas.endingNum || meas.tempoText || meas.roadmapMark || meas.passCallout) && (
                              <div className="pointer-events-none absolute top-1.5 inset-x-1.5 z-10 flex items-center justify-between gap-1 flex-wrap">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  {meas.rehearsalMark && (
                                    <span
                                      className={`inline-flex items-center justify-center px-1.5 py-0.5 border-2 font-serif font-black text-xs leading-none shadow-xs ${
                                        isPaperPreview
                                          ? 'border-slate-950 text-slate-950 bg-white'
                                          : 'border-amber-400 text-amber-300 bg-slate-950'
                                      }`}
                                      title={`Rehearsal Mark [${meas.rehearsalMark}]`}
                                    >
                                      {meas.rehearsalMark}
                                    </span>
                                  )}
                                  {meas.endingNum && (
                                    <div
                                      className={`border-t-2 border-l-2 px-1.5 py-0.2 text-[10px] font-mono font-black ${
                                        isPaperPreview
                                          ? 'border-slate-950 text-slate-950'
                                          : 'border-amber-400 text-amber-300'
                                      }`}
                                    >
                                      {meas.endingNum}
                                    </div>
                                  )}
                                  {meas.passCallout && (
                                    <span
                                      data-testid={`nns-pass-callout-${meas.id}`}
                                      className={`text-[9.5px] font-mono font-black uppercase tracking-tight px-1 rounded ${
                                        meas.dangerHighlight
                                          ? 'nns-danger-highlight'
                                          : isPaperPreview
                                          ? 'border border-slate-800 text-slate-950 bg-slate-100'
                                          : 'border border-slate-700 text-slate-200 bg-slate-900'
                                      }`}
                                    >
                                      {meas.passCallout}
                                    </span>
                                  )}
                                  {meas.tempoText && (
                                    <span
                                      className={`text-[10.5px] font-serif italic font-bold ${
                                        isPaperPreview ? 'text-slate-950' : 'text-sky-300'
                                      }`}
                                    >
                                      {meas.tempoText}
                                    </span>
                                  )}
                                </div>

                                {meas.roadmapMark && (
                                  <span
                                    data-testid={`nns-roadmap-mark-${meas.id}`}
                                    className={`text-[10px] font-serif italic font-black px-1.5 py-0.2 rounded ${
                                      meas.dangerHighlight
                                        ? 'nns-danger-highlight'
                                        : isPaperPreview
                                        ? 'text-slate-950 bg-slate-100 border border-slate-400'
                                        : 'text-amber-300 bg-amber-950/50 border border-amber-500/30'
                                    }`}
                                  >
                                    {meas.roadmapMark}
                                  </span>
                                )}
                              </div>
                            )}

                            {/* Proportional Beat-Duration Chromatic Color Ruler (Shown in Studio Mode when Degree Colors are ON) */}
                            {chromaticColorMode && !isPaperPreview && !meas.repeatPrevBar && (
                              <div className="no-print flex items-stretch gap-1 w-full h-4 mb-1 rounded bg-slate-900/90 border border-slate-800/80 p-0.5">
                                {computeMeasureBeatLayout(
                                  meas.chords,
                                  meas.timeSigChange || doc.timeSig
                                ).map(bSlot => {
                                  const meta = getChromaticDegreeMeta(bSlot.degree, bSlot.quality);
                                  return (
                                    <div
                                      key={bSlot.chordId}
                                      style={{
                                        flex: `${bSlot.beatCount} 1 0%`,
                                        backgroundColor: meta.bgSoftHex,
                                        borderColor: meta.borderHex,
                                        color: meta.textHex
                                      }}
                                      className="h-full rounded-xs border px-1.5 flex items-center justify-between text-[8.5px] font-mono font-extrabold leading-none truncate"
                                      title={`Beat ${bSlot.startBeat} (${bSlot.beatCount}b) · ${meta.romanLabel} (${meta.functionalRole})`}
                                    >
                                      <span>{meta.romanLabel}</span>
                                      <span className="opacity-80">{bSlot.beatCount}b</span>
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                            {/* Top Measure Musical Markers Row (Barlines & Meter Changes only) */}
                            {(meas.timeSigChange || meas.barlineStyle) && (
                              <div className="flex items-center justify-between text-[10px] font-mono">
                                <div className="flex items-center gap-1">
                                  {meas.timeSigChange && (
                                    <span
                                      className={`font-extrabold text-xs ${
                                        isPaperPreview ? 'text-slate-950' : 'text-sky-300'
                                      }`}
                                    >
                                      {meas.timeSigChange.startsWith('(')
                                        ? meas.timeSigChange
                                        : `(${meas.timeSigChange})`}
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-1">
                                  {meas.barlineStyle === 'double' && (
                                    <span
                                      className={`font-black text-sm tracking-tighter ${
                                        isPaperPreview ? 'text-slate-950' : 'text-sky-300'
                                      }`}
                                      title="Engraved Double Barline (||)"
                                    >
                                      ||
                                    </span>
                                  )}
                                  {meas.barlineStyle === 'final' && (
                                    <span
                                      className={`font-black text-sm tracking-tighter ${
                                        isPaperPreview ? 'text-slate-950' : 'text-amber-400'
                                      }`}
                                      title="Engraved Final End Barline (|])"
                                    >
                                      |]
                                    </span>
                                  )}
                                  {meas.barlineStyle === 'dashed' && (
                                    <span
                                      className={`font-black text-sm ${
                                        isPaperPreview ? 'text-slate-950' : 'text-slate-400'
                                      }`}
                                      title="Engraved Dashed Barline (⋮)"
                                    >
                                      ⋮
                                    </span>
                                  )}
                                </div>
                              </div>
                            )}

                            {/* Main Nashville Chords Row Bookended by Tall Winged Repeat Brackets */}
                            <div className="my-auto flex items-center justify-center py-1 relative">
                              {(meas.repeatStart || meas.barlineStyle === 'repeat_both') && (
                                <WingedRepeatBracketSvg side="start" isPaper={isPaperPreview} />
                              )}
                              <div className="flex-1 flex flex-col items-center justify-center min-w-0">
                              {meas.repeatPrevBar ? (
                                <div
                                  className={`font-serif font-black text-3xl select-none py-1 ${
                                    isPaperPreview ? 'text-slate-950' : 'text-amber-300'
                                  }`}
                                  title="Repeat Previous Measure (%)"
                                >
                                  %
                                </div>
                              ) : (
                                <div
                                  className={`inline-flex flex-nowrap items-center justify-center whitespace-nowrap max-w-full border-b-[2.5px] pb-1.5 ${
                                    isCompactSplit ? 'gap-1 px-0.5' : isSplit ? 'gap-1.5 px-1' : 'gap-2 px-1.5'
                                  } ${
                                    isSplit
                                      ? `nns-split-underline ${
                                          isPaperPreview ? 'border-slate-950' : 'border-amber-300'
                                        }`
                                      : 'border-transparent'
                                  }`}
                                >
                                  {meas.chords.map((ch, chIdx) => {
                                    const isChSel = ch.id === selectedChordId && isSel;
                                    const isLastChordInMeasure = chIdx === meas.chords.length - 1;
                                    const slot = nnsChordItemToChordSlot(ch, doc.keyRoot);
                                    const tickStr = ch.hashMarks ? "'".repeat(ch.hashMarks) : '';
                                    const dotStr = ch.beatDots ? '•'.repeat(ch.beatDots) : '';
                                    const degMeta = getChromaticDegreeMeta(ch.degree, ch.quality);

                                      return (
                                        <div
                                          key={ch.id}
                                          data-testid={`nns-chord-token-${ch.id}`}
                                          draggable={!isPaperPreview}
                                          onDragStart={e => {
                                            e.stopPropagation();
                                            setDraggedGripMeasureId(meas.id);
                                            setDraggedStampType('chord_reorder');
                                            setDraggedSourceChordId(ch.id);
                                            e.dataTransfer.effectAllowed = 'move';
                                            e.dataTransfer.setData(
                                              'text/plain',
                                              serializeDragPayload(meas.id, 'chord_reorder', ch.id)
                                            );
                                          }}
                                          onDragEnd={() => {
                                            setDraggedGripMeasureId(null);
                                            setDraggedSourceChordId(null);
                                            setDraggedStampType(null);
                                            setDragOverMeasureId(null);
                                            setDragOverChordId(null);
                                          }}
                                          onClick={e => {
                                            e.stopPropagation();
                                            setSelectedMeasureId(meas.id);
                                            setSelectedChordId(ch.id);
                                            setSelectedElementType('chord');
                                            handleAuditionChord(ch, meas);
                                          }}
                                          onDragOver={e => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            e.dataTransfer.dropEffect = 'move';
                                            if (dragOverChordId !== ch.id) {
                                              setDragOverChordId(ch.id);
                                            }
                                          }}
                                          onDragLeave={e => {
                                            e.stopPropagation();
                                            if (dragOverChordId === ch.id) {
                                              setDragOverChordId(null);
                                            }
                                          }}
                                          onDrop={e => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            const payload = parseDragPayload(
                                              e.dataTransfer.getData('text/plain')
                                            );
                                            const srcMeasId = payload?.measureId || draggedGripMeasureId;
                                            const srcChId =
                                              payload?.chordId !== undefined
                                                ? payload.chordId
                                                : draggedSourceChordId;
                                            const sType = payload?.type || draggedStampType;
                                            if (srcMeasId && (srcMeasId !== meas.id || srcChId !== ch.id)) {
                                              handleMoveOrSwapStampedGrip(
                                                srcMeasId,
                                                meas.id,
                                                sType,
                                                srcChId,
                                                ch.id
                                              );
                                            }
                                            setDraggedGripMeasureId(null);
                                            setDraggedSourceChordId(null);
                                            setDraggedStampType(null);
                                            setDragOverMeasureId(null);
                                            setDragOverChordId(null);
                                          }}
                                          style={{
                                            ...(chromaticColorMode && !isPaperPreview
                                              ? {
                                                  backgroundColor: isChSel ? degMeta.bgSoftHex : 'transparent',
                                                  borderColor: isChSel ? degMeta.borderHex : 'transparent'
                                                }
                                              : {}),
                                            ...(!isPaperPreview && ch.scale
                                              ? ({ zoom: ch.scale } as React.CSSProperties)
                                              : {})
                                          }}
                                        className={`nns-chord-token group/chtok relative ${
                                          isCompactSplit ? 'px-0.5' : isDenseSplit ? 'px-1' : 'px-1.5'
                                        } py-0.5 rounded text-center cursor-pointer transition-colors ${
                                          dragOverChordId === ch.id
                                            ? 'bg-emerald-950/70 ring-2 ring-emerald-400 border border-dashed border-emerald-400'
                                            : isChSel
                                            ? isPaperPreview
                                              ? 'bg-amber-200/70 ring-1 ring-amber-600'
                                              : 'bg-amber-500/20 ring-1 ring-amber-400/60'
                                            : isPaperPreview
                                            ? 'hover:bg-slate-100'
                                            : 'hover:bg-slate-900'
                                        } ${
                                          ch.subUnderline
                                            ? `border-b-2 ${
                                                isPaperPreview ? 'border-slate-950' : 'border-sky-400'
                                              }`
                                            : ''
                                        }`}
                                        title={`Click to select & audition ${ch.degree}${ch.quality}${
                                          ch.bassDegree ? `/${ch.bassDegree}` : ''
                                        } (${formatConcertChordSlot(slot)}) · ${degMeta.romanLabel} (${degMeta.functionalRole})`}
                                      >
                                        {/* Engraved Rhythmic Figure Stamp above chord (when ch.rhythmStampId is set) */}
                                        {ch.rhythmStampId && (
                                          <div
                                            draggable={!isPaperPreview}
                                            onDragStart={e => {
                                              e.stopPropagation();
                                              setDraggedGripMeasureId(meas.id);
                                              setDraggedStampType('rhythm_fig');
                                              setDraggedSourceChordId(ch.id);
                                              e.dataTransfer.effectAllowed = 'move';
                                              e.dataTransfer.setData(
                                                'text/plain',
                                                serializeDragPayload(meas.id, 'rhythm_fig', ch.id)
                                              );
                                            }}
                                            onDragEnd={() => {
                                              setDraggedGripMeasureId(null);
                                              setDraggedSourceChordId(null);
                                              setDraggedStampType(null);
                                              setDragOverMeasureId(null);
                                              setDragOverChordId(null);
                                            }}
                                            className={`flex justify-center mb-0.5 cursor-grab active:cursor-grabbing ${
                                              isPaperPreview ? 'text-slate-950' : 'text-sky-300'
                                            }`}
                                            title="Stamped Rhythmic Figure (Drag to move to another chord or bar)"
                                          >
                                            <EngravedRhythmSvg
                                              figureId={ch.rhythmStampId}
                                              width={isSplit ? 48 : 62}
                                              height={19}
                                            />
                                          </div>
                                        )}

                                        {/* Top Articulation Row: Push (^ / <), Cut-Off (▲ / • / 𝄐 / —), Beat Hash Ticks (' '' '''), Beat Dots (• •• •••) */}
                                        <div className="min-h-[15px] text-[11px] font-mono font-black leading-none flex items-center justify-center gap-0.5 mb-0.5">
                                          {ch.push && (
                                            <span
                                              className={isPaperPreview ? 'text-slate-950 text-xs' : 'text-amber-400 text-xs'}
                                              title="Push / Anticipation (played 1/8th note early)"
                                            >
                                              ^
                                            </span>
                                          )}
                                          {ch.cutOff === 'caret' && (
                                            <span
                                              className={isPaperPreview ? 'text-slate-950 text-[11px]' : 'text-rose-400 text-[11px]'}
                                              title="Caret Cut-Off (▲): Accented stop / choke"
                                            >
                                              ▲
                                            </span>
                                          )}
                                          {ch.cutOff === 'dot' && (
                                            <span
                                              className={isPaperPreview ? 'text-slate-950 text-sm leading-none' : 'text-rose-400 text-sm leading-none'}
                                              title="Dot Cut-Off (•): Staccato choke"
                                            >
                                              •
                                            </span>
                                          )}
                                          {ch.cutOff === 'fermata' && !ch.diamond && (
                                            <span
                                              className={isPaperPreview ? 'text-slate-950 text-sm leading-none' : 'text-amber-300 text-sm leading-none'}
                                              title="Fermata (𝄐): Hold until cue"
                                            >
                                              𝄐
                                            </span>
                                          )}
                                          {ch.cutOff === 'tenuto' && (
                                            <span
                                              className={isPaperPreview ? 'text-slate-950 text-xs leading-none' : 'text-sky-300 text-xs leading-none'}
                                              title="Tenuto (—): Sustained stress mark"
                                            >
                                              —
                                            </span>
                                          )}
                                          {tickStr && (
                                            <span
                                              className={`text-xs tracking-tighter ${
                                                isPaperPreview ? 'text-slate-950' : 'text-sky-300'
                                              }`}
                                              title={`${ch.hashMarks} Beat${ch.hashMarks! > 1 ? 's' : ''}`}
                                            >
                                              {tickStr}
                                            </span>
                                          )}
                                          {dotStr && (
                                            <span
                                              className={`text-[10px] tracking-widest ${
                                                isPaperPreview ? 'text-slate-950' : 'text-amber-300'
                                              }`}
                                              title={`${ch.beatDots} Beat${ch.beatDots! > 1 ? 's' : ''}`}
                                            >
                                              {dotStr}
                                            </span>
                                          )}
                                        </div>

                                        {/* Chord Number with Authentic Vector SVG Diamond Rhombus & Uniform Horizontal Baseline */}
                                        <div
                                          data-chord-numeral-id={ch.id}
                                          className="relative inline-flex items-center justify-center min-h-[44px]"
                                        >
                                          {ch.diamond ? (
                                            <div className="relative inline-flex items-center justify-center px-0.5">
                                              {ch.cutOff === 'fermata' && (
                                                <span
                                                  data-testid={`nns-diamond-fermata-${ch.id}`}
                                                  className={`absolute -top-4 left-1/2 -translate-x-1/2 font-serif text-base leading-none pointer-events-none ${
                                                    isPaperPreview ? 'text-slate-950' : 'text-amber-300'
                                                  }`}
                                                  title="Fermata Diamond (𝄐 <>): Rubato / Hold until cue"
                                                >
                                                  𝄐
                                                </span>
                                              )}
                                              <div
                                                className={`relative inline-flex items-center justify-center ${
                                                  isCompactSplit
                                                    ? 'w-9 h-9'
                                                    : 'w-10 h-10 sm:w-11 sm:h-11'
                                                }`}
                                              >
                                                <svg
                                                  viewBox="0 0 44 44"
                                                  overflow="visible"
                                                  className="nns-diamond-svg absolute inset-0 w-full h-full pointer-events-none overflow-visible"
                                                >
                                                  <polygon
                                                    points="22,2.5 41.5,22 22,41.5 2.5,22"
                                                    fill="none"
                                                    stroke={
                                                      isPaperPreview
                                                        ? '#0f172a'
                                                        : chromaticColorMode
                                                        ? degMeta.colorHex
                                                        : '#fbbf24'
                                                    }
                                                    strokeWidth="2.4"
                                                    strokeLinejoin="round"
                                                  />
                                                </svg>
                                                <span
                                                  style={
                                                    chromaticColorMode && !isPaperPreview
                                                      ? { color: degMeta.textHex }
                                                      : undefined
                                                  }
                                                  className={`relative z-10 font-console font-black ${
                                                    ch.degree === 'NC'
                                                      ? 'text-xs tracking-tighter'
                                                      : isSplit
                                                      ? 'text-lg sm:text-xl'
                                                      : 'text-xl sm:text-2xl'
                                                  } leading-none ${
                                                    isPaperPreview ? 'text-slate-950 font-serif' : 'text-white'
                                                  }`}
                                                >
                                                  {ch.degree === 'NC' ? 'NC' : ch.degree}
                                                </span>
                                              </div>
                                              {/* Superscript Quality & Slash Bass right beside/above Diamond edge */}
                                              {(ch.quality || ch.bassDegree) && (
                                                <div className="flex flex-col items-start justify-center -ml-0.5">
                                                  {ch.quality && (
                                                    <sup
                                                      className={`text-xs font-extrabold leading-none ${
                                                        isPaperPreview ? 'text-slate-950' : 'text-amber-300'
                                                      }`}
                                                    >
                                                      {ch.quality}
                                                    </sup>
                                                  )}
                                                  {ch.bassDegree && (
                                                    <span
                                                      className={`text-xs font-bold leading-none mt-1 ${
                                                        isPaperPreview ? 'text-slate-900' : 'text-sky-300'
                                                      }`}
                                                    >
                                                      /{ch.bassDegree}
                                                    </span>
                                                  )}
                                                </div>
                                              )}
                                            </div>
                                          ) : (
                                            <div
                                              className={`flex items-center justify-center font-console font-black tracking-tight leading-none ${
                                                isCompactSplit
                                                  ? 'text-lg sm:text-xl'
                                                  : isSplit
                                                  ? 'text-xl sm:text-2xl'
                                                  : 'text-2xl sm:text-[26px]'
                                              }`}
                                            >
                                              <span
                                                style={
                                                  chromaticColorMode && !isPaperPreview
                                                    ? { color: degMeta.textHex }
                                                    : undefined
                                                }
                                                className={isPaperPreview ? 'text-slate-950 font-serif' : 'text-white'}
                                              >
                                                {ch.degree}
                                              </span>
                                              {ch.quality && (
                                                <sup
                                                  className={`text-xs sm:text-sm font-extrabold ml-0.5 ${
                                                    isPaperPreview ? 'text-slate-950' : 'text-amber-300'
                                                  }`}
                                                >
                                                  {ch.quality}
                                                </sup>
                                              )}
                                              {ch.bassDegree && (
                                                <span
                                                  className={`text-sm font-bold ml-0.5 ${
                                                    isPaperPreview ? 'text-slate-900' : 'text-sky-300'
                                                  }`}
                                                >
                                                  /{ch.bassDegree}
                                                </span>
                                              )}
                                            </div>
                                          )}

                                          {/* Walk-Up / Walk-Down Crisp Vector Arrows */}
                                          {ch.walkDir === 'up' && (
                                            <span
                                              className={`inline-flex items-center ml-1 ${
                                                isPaperPreview ? 'text-slate-950' : 'text-emerald-400'
                                              }`}
                                              title="Bass Walk-Up"
                                            >
                                              <svg viewBox="0 0 14 14" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                                <path d="M 3 11 L 11 3 M 5 3 L 11 3 L 11 9" />
                                              </svg>
                                            </span>
                                          )}
                                          {ch.walkDir === 'down' && (
                                            <span
                                              className={`inline-flex items-center ml-1 ${
                                                isPaperPreview ? 'text-slate-950' : 'text-rose-400'
                                              }`}
                                              title="Bass Walk-Down"
                                            >
                                              <svg viewBox="0 0 14 14" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                                <path d="M 3 3 L 11 11 M 11 5 L 11 11 L 5 11" />
                                              </svg>
                                            </span>
                                          )}

                                          {/* Intra-Bar SVG Tie Arc (Cross-barline ties are drawn seamlessly by RowChordGridWithTies) */}
                                          {ch.tieNext && !isLastChordInMeasure && (
                                            <svg
                                              data-testid={`nns-chord-tie-${ch.id}`}
                                              viewBox="0 0 28 14"
                                              className="w-6 h-3.5 ml-0.5 -mb-2 z-10 shrink-0 pointer-events-none overflow-visible"
                                              aria-label="Tied to next chord"
                                            >
                                              <path
                                                d="M 1 3 Q 14 14 27 3"
                                                fill="none"
                                                stroke={isPaperPreview ? '#0f172a' : '#fbbf24'}
                                                strokeWidth="2.3"
                                                strokeLinecap="round"
                                              />
                                            </svg>
                                          )}
                                        </div>

                                        {/* Optional Letter Chord Hint below */}
                                        {showLetterHints && (
                                          <div
                                            className={`text-[9px] font-mono leading-none mt-1 ${
                                              isPaperPreview ? 'text-slate-600 font-semibold' : 'text-slate-400'
                                            }`}
                                          >
                                            {formatConcertChordSlot(slot)}
                                          </div>
                                        )}
                                        {!isPaperPreview && (
                                          <CornerScaleHandle
                                            scale={ch.scale ?? 1}
                                            onScaleChange={s => updateElementScaleById(meas.id, 'chord', s, ch.id)}
                                            visible={isChSel && selectedElementType === 'chord'}
                                            testId={`corner-scale-chord-${ch.id}`}
                                          />
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                              </div>
                              {(meas.repeatEnd || meas.barlineStyle === 'repeat_both') && (
                                <WingedRepeatBracketSvg
                                  side="end"
                                  isPaper={isPaperPreview}
                                  multiplier={meas.repeatMultiplier}
                                />
                              )}
                            </div>

                            {/* Engraved Dynamics (pp..ff) & Vector Hairpin Wedge (< / >) */}
                            {(meas.dynamicMark || (meas.hairpin && meas.hairpin !== 'none')) && (
                              <div className="flex items-center gap-1.5 px-1 pt-0.5">
                                {meas.dynamicMark && (
                                  <span
                                    className={`font-serif italic font-black text-xs leading-none tracking-tight ${
                                      isPaperPreview ? 'text-slate-950' : 'text-amber-300'
                                    }`}
                                    title={`Dynamic Mark: ${meas.dynamicMark}`}
                                  >
                                    {meas.dynamicMark}
                                  </span>
                                )}
                                {meas.hairpin === 'cresc' && (
                                  <svg
                                    viewBox="0 0 80 12"
                                    className="flex-1 h-2.5 overflow-visible"
                                    aria-label="Crescendo hairpin"
                                  >
                                    <path
                                      d="M 78 1 L 2 6 L 78 11"
                                      fill="none"
                                      stroke={isPaperPreview ? '#0f172a' : '#38bdf8'}
                                      strokeWidth="1.6"
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                    />
                                  </svg>
                                )}
                                {meas.hairpin === 'dim' && (
                                  <svg
                                    viewBox="0 0 80 12"
                                    className="flex-1 h-2.5 overflow-visible"
                                    aria-label="Decrescendo hairpin"
                                  >
                                    <path
                                      d="M 2 1 L 78 6 L 2 11"
                                      fill="none"
                                      stroke={isPaperPreview ? '#0f172a' : '#fb7185'}
                                      strokeWidth="1.6"
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                    />
                                  </svg>
                                )}
                              </div>
                            )}

                            {/* Lyrics & Freestyle Arrangement Cue Below Measure */}
                            {scoreViewFilter !== 'rhythm' && (meas.lyricsBelow || meas.freestyleNote) && (
                              <div
                                className={`nns-rhythm-below mt-1 pt-1 border-t text-center space-y-1 ${
                                  isPaperPreview ? 'border-slate-300' : 'border-slate-800/70'
                                }`}
                              >
                                {meas.lyricsBelow && (
                                  <div
                                    draggable={!isPaperPreview}
                                    onDragStart={e => {
                                      e.stopPropagation();
                                      setDraggedGripMeasureId(meas.id);
                                      setDraggedStampType('lyrics');
                                      e.dataTransfer.effectAllowed = 'move';
                                      e.dataTransfer.setData(
                                        'text/plain',
                                        serializeDragPayload(meas.id, 'lyrics', null)
                                      );
                                    }}
                                    onDragEnd={() => {
                                      setDraggedGripMeasureId(null);
                                      setDraggedStampType(null);
                                      setDragOverMeasureId(null);
                                    }}
                                    onClick={e => {
                                      e.stopPropagation();
                                      setSelectedMeasureId(meas.id);
                                      setSelectedChordId(meas.chords[0]?.id || null);
                                      setSelectedElementType('lyrics');
                                      setActiveKeypadTab('notes');
                                      if (layout.collapsed['studio_inspector']) {
                                        layout.setModuleCollapsed('studio_inspector', false);
                                      }
                                    }}
                                    style={
                                      !isPaperPreview && meas.lyricsScale
                                        ? ({ zoom: meas.lyricsScale } as React.CSSProperties)
                                        : undefined
                                    }
                                    className={`relative text-[10.5px] font-serif italic cursor-grab active:cursor-grabbing rounded px-1 ${
                                      isPaperPreview ? 'text-slate-800' : 'text-slate-300'
                                    } ${
                                      isSel && selectedElementType === 'lyrics' && !isPaperPreview
                                        ? 'ring-1 ring-amber-400/70'
                                        : ''
                                    }`}
                                    title="Click to edit or scale lyric · Drag corner to resize · Drag to move"
                                  >
                                    {meas.lyricsBelow}
                                    {!isPaperPreview && (
                                      <CornerScaleHandle
                                        scale={meas.lyricsScale ?? 1}
                                        onScaleChange={s => updateElementScaleById(meas.id, 'lyrics', s)}
                                        visible={isSel && selectedElementType === 'lyrics'}
                                        testId={`corner-scale-lyrics-${meas.id}`}
                                      />
                                    )}
                                  </div>
                                )}
                                {meas.freestyleNote && (
                                  <div
                                    onClick={e => {
                                      e.stopPropagation();
                                      setSelectedMeasureId(meas.id);
                                      setSelectedChordId(meas.chords[0]?.id || null);
                                      setSelectedElementType('lyrics');
                                      setActiveKeypadTab('notes');
                                      if (layout.collapsed['studio_inspector']) {
                                        layout.setModuleCollapsed('studio_inspector', false);
                                      }
                                    }}
                                    style={
                                      !isPaperPreview && meas.lyricsScale
                                        ? ({ zoom: meas.lyricsScale } as React.CSSProperties)
                                        : undefined
                                    }
                                    className={`text-[10px] font-mono cursor-pointer ${
                                      isPaperPreview ? 'text-slate-700' : 'text-emerald-300'
                                    }`}
                                    title="Click to edit arrangement cue"
                                  >
                                    {meas.freestyleNote}
                                  </div>
                                )}
                              </div>
                            )}

                            {!isPaperPreview && (
                              <CornerScaleHandle
                                scale={meas.elementScale ?? 1}
                                onScaleChange={s => updateElementScaleById(meas.id, 'measure', s)}
                                visible={isSel}
                                testId={`corner-scale-measure-${meas.id}`}
                              />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </RowChordGridWithTies>

                  {/* Right Margin Cue & Modulation Column */}
                  {(row.rightMarginCue || row.modulationText) && (
                    <div className="nns-right-cue-col sm:w-24 shrink-0 flex flex-row sm:flex-col justify-start sm:justify-center items-center sm:items-end gap-2 sm:gap-0 text-left sm:text-right font-mono text-xs sm:pl-1">
                      {row.rightMarginCue && (
                        <span
                          className={`font-serif italic font-semibold ${
                            isPaperPreview ? 'text-slate-900' : 'text-sky-300'
                          }`}
                        >
                          {row.rightMarginCue}
                        </span>
                      )}
                      {row.modulationText && (
                        <span
                          className={`mt-1 px-1.5 py-0.5 rounded border font-bold text-[10px] ${
                            isPaperPreview
                              ? 'border-slate-900 text-slate-950 bg-slate-100'
                              : 'border-emerald-500/50 text-emerald-300'
                          }`}
                        >
                          {row.modulationText}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* STRATUM 2 — Engraved Notation & Staves Lane (Collapses completely when no measure in this row has notation) */}
                {scoreViewFilter !== 'rhythm' &&
                  row.measures.some(m =>
                    Boolean(
                      m.rhythmFigureId ||
                        m.rhythmBelow ||
                        m.melodyNumbers ||
                        m.stampedNotation ||
                        m.chords.some(c => Boolean(c.chordMelodyNumbers || c.stampedNotation))
                    )
                  ) && (
                    <div
                      data-testid={`nns-stratum-notation-${row.id}`}
                      className="flex items-stretch gap-2 pt-1"
                    >
                      <div className="sm:w-10 shrink-0" />
                      <div
                        className="flex-1 min-w-0 grid gap-2 items-center"
                        style={{
                          gridTemplateColumns: `repeat(${row.measures.length}, minmax(0, 1fr))`
                        }}
                      >
                        {row.measures.map((meas, mIdx) => {
                          const isSel = meas.id === selectedMeasureId;
                          const chordNotations = meas.chords.filter(
                            c => Boolean(c.chordMelodyNumbers || c.stampedNotation)
                          );
                          const hasMeasNot = Boolean(
                            meas.rhythmFigureId || meas.rhythmBelow || meas.melodyNumbers || meas.stampedNotation
                          );
                          if (!hasMeasNot && chordNotations.length === 0) {
                            return <div key={`not_empty_${meas.id}`} style={{ gridColumn: mIdx + 1 }} />;
                          }
                          return (
                            <div
                              key={`not_lane_${meas.id}`}
                              style={{ gridColumn: mIdx + 1 }}
                              className="min-w-0 flex flex-col items-center justify-center gap-1"
                            >
                              {meas.rhythmFigureId && (
                                <div
                                  className={`flex justify-center ${
                                    isLightChart ? 'text-slate-950' : 'text-sky-300'
                                  }`}
                                  title="Engraved Boxed Measure Rhythm Cue"
                                >
                                  <EngravedRhythmSvg figureId={meas.rhythmFigureId} width={82} height={24} />
                                </div>
                              )}
                              {meas.rhythmBelow && !meas.rhythmFigureId && (
                                <div
                                  className={`text-xs font-mono font-bold tracking-widest ${
                                    isLightChart ? 'text-slate-950' : 'text-sky-300'
                                  }`}
                                >
                                  {meas.rhythmBelow}
                                </div>
                              )}
                              {(meas.melodyNumbers || meas.stampedNotation) && (
                                <div
                                  data-testid={`nns-measure-stamped-notation-${meas.id}`}
                                  draggable={!isPaperPreview}
                                  onDragStart={e => {
                                    e.stopPropagation();
                                    setDraggedGripMeasureId(meas.id);
                                    setDraggedStampType('notation');
                                    setDraggedSourceChordId(null);
                                    e.dataTransfer.effectAllowed = 'move';
                                    e.dataTransfer.setData(
                                      'text/plain',
                                      serializeDragPayload(meas.id, 'notation', null)
                                    );
                                  }}
                                  onDragEnd={() => {
                                    setDraggedGripMeasureId(null);
                                    setDraggedSourceChordId(null);
                                    setDraggedStampType(null);
                                    setDragOverMeasureId(null);
                                    setDragOverChordId(null);
                                  }}
                                  onClick={e => {
                                    e.stopPropagation();
                                    setSelectedMeasureId(meas.id);
                                    setSelectedChordId(meas.chords[0]?.id || null);
                                    setSelectedElementType('notation');
                                    setActiveKeypadTab('melody_steel');
                                    handlePlayEngravedSnippet(meas);
                                  }}
                                  onDoubleClick={e => {
                                    e.stopPropagation();
                                    setSelectedMeasureId(meas.id);
                                    setSelectedChordId(meas.chords[0]?.id || null);
                                    setSelectedElementType('notation');
                                    setActiveKeypadTab('melody_steel');
                                    if (layout.collapsed['studio_inspector']) {
                                      layout.setModuleCollapsed('studio_inspector', false);
                                    }
                                  }}
                                  style={
                                    !isPaperPreview
                                      ? ({
                                          zoom: meas.stampedNotation?.scale ?? meas.notationScale ?? 1
                                        } as React.CSSProperties)
                                      : undefined
                                  }
                                  className={`relative w-full space-y-1 cursor-pointer active:cursor-grabbing group/measnot rounded px-1 py-0.5 transition-all ${
                                    isSel && selectedElementType === 'notation' && !isPaperPreview
                                      ? 'ring-1 ring-amber-400/80 bg-amber-500/5'
                                      : ''
                                  }`}
                                  title="Engraved Notation — Click to play · Double-click to edit · Drag to move · Drag corner to resize"
                                >
                                  {meas.stampedNotation?.mode === 'slash' ||
                                  meas.stampedNotation?.mode === 'rhythm' ? (
                                    <div className="flex justify-center overflow-x-auto py-0.5">
                                      <EngravedRhythmFigureSvg
                                        events={convertBuilderEventsToRhythmEvents(
                                          meas.stampedNotation.events || []
                                        )}
                                        paperMode={isLightChart}
                                        compact={true}
                                      />
                                    </div>
                                  ) : staffMelodyMode && meas.melodyClef !== 'none' ? (
                                    <div className="flex justify-center overflow-x-auto py-0.5">
                                      <EngravedMelodyStaffSnippetSvg
                                        melodyString={
                                          meas.melodyNumbers || meas.stampedNotation?.rawSummary || ''
                                        }
                                        events={meas.stampedNotation?.events}
                                        keyRoot={doc.keyRoot}
                                        clef={meas.melodyClef || meas.stampedNotation?.clef || 'treble'}
                                        paperMode={isLightChart}
                                        compact={true}
                                      />
                                    </div>
                                  ) : chromaticColorMode && showMelodyDegreeStrip && !isPaperPreview ? (
                                    <div className="flex flex-wrap items-center justify-center gap-0.5 py-0.5">
                                      {parseMelodyDegreeTokens(
                                        meas.melodyNumbers ||
                                          meas.stampedNotation?.rawSummary ||
                                          (meas.stampedNotation?.events || [])
                                            .map(ev => (ev.isRest || ev.degree === 'R' ? 'R' : `${ev.degree || '1'}`))
                                            .join(' ')
                                      ).map((mTok, tIdx) => (
                                        <span
                                          key={tIdx}
                                          style={{
                                            backgroundColor: mTok.colorHex + '28',
                                            borderColor: mTok.colorHex,
                                            color: '#ffffff'
                                          }}
                                          className="px-1 py-0.2 rounded-[3px] border text-[9.5px] font-mono font-extrabold leading-tight"
                                          title={`Melody Degree ${mTok.raw}`}
                                        >
                                          {mTok.raw}
                                        </span>
                                      ))}
                                    </div>
                                  ) : (
                                    <div
                                      className={`text-[10.5px] font-mono font-bold tracking-wider text-center ${
                                        isPaperPreview ? 'text-slate-900' : 'text-amber-200'
                                      }`}
                                    >
                                      {meas.melodyNumbers || meas.stampedNotation?.rawSummary}
                                    </div>
                                  )}
                                  {!isPaperPreview && (
                                    <CornerScaleHandle
                                      scale={meas.stampedNotation?.scale ?? meas.notationScale ?? 1}
                                      onScaleChange={s => updateElementScaleById(meas.id, 'notation', s)}
                                      visible={isSel && selectedElementType === 'notation'}
                                      testId={`corner-scale-notation-${meas.id}`}
                                    />
                                  )}
                                </div>
                              )}
                              {chordNotations.length > 0 && (
                                <div className="flex items-center justify-center gap-1.5 flex-wrap w-full">
                                  {chordNotations.map(ch => {
                                    const isChSel = ch.id === selectedChordId && isSel;
                                    return (
                                      <div
                                        key={`chnot_${ch.id}`}
                                        data-testid={`nns-chord-stamped-notation-${ch.id}`}
                                        draggable={!isPaperPreview}
                                        onDragStart={e => {
                                          e.stopPropagation();
                                          setDraggedGripMeasureId(meas.id);
                                          setDraggedStampType('notation');
                                          setDraggedSourceChordId(ch.id);
                                          e.dataTransfer.effectAllowed = 'move';
                                          e.dataTransfer.setData(
                                            'text/plain',
                                            serializeDragPayload(meas.id, 'notation', ch.id)
                                          );
                                        }}
                                        onDragEnd={() => {
                                          setDraggedGripMeasureId(null);
                                          setDraggedSourceChordId(null);
                                          setDraggedStampType(null);
                                          setDragOverMeasureId(null);
                                          setDragOverChordId(null);
                                        }}
                                        onClick={e => {
                                          e.stopPropagation();
                                          setSelectedMeasureId(meas.id);
                                          setSelectedChordId(ch.id);
                                          setSelectedElementType('notation');
                                          setActiveKeypadTab('melody_steel');
                                          handlePlayEngravedSnippet(meas, ch);
                                        }}
                                        onDoubleClick={e => {
                                          e.stopPropagation();
                                          setSelectedMeasureId(meas.id);
                                          setSelectedChordId(ch.id);
                                          setSelectedElementType('notation');
                                          setActiveKeypadTab('melody_steel');
                                          if (layout.collapsed['studio_inspector']) {
                                            layout.setModuleCollapsed('studio_inspector', false);
                                          }
                                        }}
                                        style={
                                          !isPaperPreview
                                            ? ({
                                                zoom: ch.stampedNotation?.scale ?? meas.notationScale ?? 1
                                              } as React.CSSProperties)
                                            : undefined
                                        }
                                        className={`relative flex flex-col items-center justify-center cursor-pointer active:cursor-grabbing rounded px-0.5 ${
                                          isChSel && selectedElementType === 'notation' && !isPaperPreview
                                            ? 'ring-1 ring-amber-400/80'
                                            : ''
                                        }`}
                                        title="Click to play · Double-click to edit in Engraved Notation · Drag to move"
                                      >
                                        {ch.stampedNotation?.mode === 'slash' ||
                                        ch.stampedNotation?.mode === 'rhythm' ? (
                                          <EngravedRhythmFigureSvg
                                            events={convertBuilderEventsToRhythmEvents(
                                              ch.stampedNotation.events || []
                                            )}
                                            paperMode={isLightChart}
                                            compact={true}
                                          />
                                        ) : staffMelodyMode && ch.chordMelodyClef !== 'none' ? (
                                          <EngravedMelodyStaffSnippetSvg
                                            melodyString={
                                              ch.chordMelodyNumbers || ch.stampedNotation?.rawSummary || ''
                                            }
                                            events={ch.stampedNotation?.events}
                                            keyRoot={doc.keyRoot}
                                            clef={ch.chordMelodyClef || ch.stampedNotation?.clef || 'treble'}
                                            paperMode={isLightChart}
                                            compact={true}
                                          />
                                        ) : (
                                          <span
                                            className={`text-[9.5px] font-mono font-bold px-1 rounded ${
                                              isPaperPreview
                                                ? 'text-slate-900 bg-slate-100'
                                                : 'text-amber-300 bg-slate-900'
                                            }`}
                                          >
                                            {ch.chordMelodyNumbers || ch.stampedNotation?.rawSummary}
                                          </span>
                                        )}
                                        {!isPaperPreview && (
                                          <CornerScaleHandle
                                            scale={ch.stampedNotation?.scale ?? meas.notationScale ?? 1}
                                            onScaleChange={s => updateElementScaleById(meas.id, 'notation', s, ch.id)}
                                            visible={isChSel && selectedElementType === 'notation'}
                                            testId={`corner-scale-chord-notation-${ch.id}`}
                                          />
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                      {(row.rightMarginCue || row.modulationText) && <div className="sm:w-24 shrink-0" />}
                    </div>
                  )}

                {/* STRATUM 3 — Unified Grips & Tablature Lane (Grips, 1-Bar Tabs, and Multi-Bar Spanning Tabs share ONE consistent row; collapses when empty) */}
                {(scoreViewFilter === 'full' || scoreViewFilter === 'steel_arranger') &&
                  row.measures.some(m =>
                    Boolean(
                      m.stampedGrip ||
                        (m.stampedTabSteps && m.stampedTabSteps.length > 0) ||
                        m.chords.some(c => Boolean(c.stampedGrip))
                    )
                  ) && (() => {
                    let coveredUntilIdx = 0;
                    return (
                      <div
                        data-testid={`nns-stratum-grips-tab-${row.id}`}
                        className="flex items-stretch gap-2 pt-1"
                      >
                        <div className="sm:w-10 shrink-0" />
                        <div
                          className="flex-1 min-w-0 grid gap-2 items-start"
                          style={{
                            gridTemplateColumns: `repeat(${row.measures.length}, minmax(0, 1fr))`
                          }}
                        >
                          {row.measures.map((meas, mIdx) => {
                            if (mIdx < coveredUntilIdx) return null;
                            const isSel = meas.id === selectedMeasureId;
                            const hasTab = Boolean(meas.stampedTabSteps && meas.stampedTabSteps.length > 0);
                            const partitionedBars = hasTab
                              ? partitionTabStepsByMeasure(meas.stampedTabSteps!, meas.timeSigChange || doc.timeSig)
                              : [];
                            const desiredSpan = hasTab
                              ? Math.max(meas.stampedPhraseSpanBars || 1, partitionedBars.length)
                              : 1;
                            const spanCols = hasTab ? Math.min(desiredSpan, row.measures.length - mIdx) : 1;

                            if (hasTab && spanCols > 1) {
                              coveredUntilIdx = mIdx + spanCols;
                              const layerMode = meas.stampedLayerMode || 'both';
                              const effectiveSlices =
                                partitionedBars.length >= spanCols
                                  ? partitionedBars.slice(0, spanCols)
                                  : Array.from({ length: spanCols }, (_, idx) => partitionedBars[idx] || partitionedBars[0] || []);
                              const isTabOptsOpen = expandedTabOptionsId === meas.id;
                              const spanStartBar = priorBarsCount + mIdx + 1;
                              const spanEndBar = spanStartBar + spanCols - 1;
                              const useCompactCrop = meas.stampedTabAutoCrop ?? true;
                              const sharedVisibleStringIndices = useCompactCrop
                                ? computeContiguousActiveStringBand(meas.stampedTabSteps!, psg.notes.length, 4)
                                : Array.from({ length: psg.notes.length }, (_, i) => i);
                              const phraseHasChords = effectiveSlices.some(sl =>
                                sl.some(st => Boolean(st.chordLabel))
                              );
                              const phraseHasCallouts = effectiveSlices.some(sl =>
                                sl.some(
                                  st =>
                                    Boolean(st.stepMark) ||
                                    Object.values(st.notes || {}).some(
                                      n => Boolean(n?.squeeze || n?.releaseMark || n?.harmonic)
                                    )
                                )
                              );

                              return (
                                <div
                                  key={`span_phrase_${meas.id}`}
                                  data-testid={`nns-spanning-phrase-${meas.id}`}
                                  draggable={!isPaperPreview}
                                  onDragStart={e => {
                                    e.stopPropagation();
                                    setDraggedGripMeasureId(meas.id);
                                    setDraggedStampType('tab');
                                    e.dataTransfer.effectAllowed = 'move';
                                    e.dataTransfer.setData('text/plain', meas.id);
                                  }}
                                  onDragEnd={() => {
                                    setDraggedGripMeasureId(null);
                                    setDraggedStampType(null);
                                    setDragOverMeasureId(null);
                                  }}
                                  onClick={e => {
                                    e.stopPropagation();
                                    setSelectedMeasureId(meas.id);
                                    setSelectedChordId(meas.chords[0]?.id || null);
                                    setSelectedElementType('tab');
                                    handlePlayTabPhrase(meas.stampedTabSteps!);
                                  }}
                                  style={{
                                    gridColumn: `${mIdx + 1} / span ${spanCols}`,
                                    ...(!isPaperPreview && meas.stampedTabScale
                                      ? ({ zoom: meas.stampedTabScale } as React.CSSProperties)
                                      : {})
                                  }}
                                  title="Click anywhere to play phrase · Drag to move · Drag corner to resize"
                                  className={`relative p-2 rounded-lg border font-mono text-[9.5px] space-y-1.5 cursor-pointer active:cursor-grabbing ${
                                    isLightChart
                                      ? 'bg-slate-50 border-slate-400 text-slate-950'
                                      : 'bg-slate-950/95 border-amber-500/50 text-slate-100 shadow-md'
                                  }`}
                                >
                                  <div className="flex items-center justify-between border-b border-slate-800/40 pb-1 gap-2">
                                    <span className={`font-bold truncate ${isLightChart ? 'text-slate-900' : 'text-amber-300'}`}>
                                      {meas.stampedTabLabel || 'Multi-Bar Phrase'} (M{spanStartBar}–M{spanEndBar})
                                    </span>
                                    <div
                                      className="flex items-center gap-1 no-print shrink-0"
                                      onClick={e => e.stopPropagation()}
                                    >
                                      {isTabOptsOpen && (
                                        <>
                                          {(['notation', 'tab', 'both'] as const).map(lMode => (
                                            <button
                                              key={lMode}
                                              type="button"
                                              onClick={() => {
                                                const updated = doc.rows.map(r => ({
                                                  ...r,
                                                  measures: r.measures.map(m =>
                                                    m.id === meas.id ? { ...m, stampedLayerMode: lMode } : m
                                                  )
                                                }));
                                                updateDoc({ ...doc, rows: updated });
                                              }}
                                              className={`px-1.5 py-0.5 rounded text-[8.5px] font-bold border cursor-pointer ${
                                                layerMode === lMode
                                                  ? 'bg-amber-500 text-slate-950 border-amber-300'
                                                  : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-white'
                                              }`}
                                            >
                                              {lMode === 'notation' ? '𝄞 Notation' : lMode === 'tab' ? '⌗ Tab' : '𝄞+⌗ Both'}
                                            </button>
                                          ))}
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setLedgerTabNotationMode(prev => (prev === 'semitone' ? 'pedal' : 'semitone'))
                                            }
                                            className="px-1.5 py-0.5 rounded text-[8.5px] font-bold border border-slate-700 bg-slate-900 text-amber-300 hover:text-white cursor-pointer"
                                            title="Switch between ± Semitone shorthand and A/B Pedal labels"
                                          >
                                            {ledgerTabNotationMode === 'semitone' ? '± Semi' : 'A/B'}
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const nextCrop = !useCompactCrop;
                                              setLedgerCompactStrings(nextCrop);
                                              const updated = doc.rows.map(r => ({
                                                ...r,
                                                measures: r.measures.map(m =>
                                                  m.id === meas.id ? { ...m, stampedTabAutoCrop: nextCrop } : m
                                                )
                                              }));
                                              updateDoc({ ...doc, rows: updated });
                                            }}
                                            className={`px-1.5 py-0.5 rounded text-[8.5px] font-bold border cursor-pointer ${
                                              useCompactCrop
                                                ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                                                : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                                            }`}
                                            title="Crop to active strings consistently across all bars of this phrase"
                                          >
                                            {useCompactCrop ? 'Crop' : 'All Str'}
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const nextRhythm = !(meas.stampedTabShowRhythm ?? true);
                                              const updated = doc.rows.map(r => ({
                                                ...r,
                                                measures: r.measures.map(m =>
                                                  m.id === meas.id ? { ...m, stampedTabShowRhythm: nextRhythm } : m
                                                )
                                              }));
                                              updateDoc({ ...doc, rows: updated });
                                            }}
                                            className={`px-1.5 py-0.5 rounded text-[8.5px] font-bold border cursor-pointer ${
                                              (meas.stampedTabShowRhythm ?? true)
                                                ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                                                : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                                            }`}
                                            title="Toggle integrated stems, beams & rests below tablature"
                                          >
                                            ♪ Stems
                                          </button>
                                          {onSendToTabWriter && (
                                            <button
                                              type="button"
                                              onClick={() =>
                                                onSendToTabWriter(
                                                  meas.stampedTabSteps!,
                                                  meas.stampedTabLabel || doc.title,
                                                  doc.bpm
                                                )
                                              }
                                              className="text-sky-400 hover:underline font-bold px-1.5 cursor-pointer"
                                              title="Open multi-bar phrase in Tab Writer"
                                            >
                                              Edit
                                            </button>
                                          )}
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const updated = doc.rows.map(r => ({
                                                ...r,
                                                measures: r.measures.map(m =>
                                                  m.id === meas.id
                                                    ? { ...m, stampedTabSteps: null, stampedPhraseSpanBars: undefined }
                                                    : m
                                                )
                                              }));
                                              updateDoc({ ...doc, rows: updated });
                                            }}
                                            className="text-slate-400 hover:text-rose-400 font-bold px-1.5 cursor-pointer"
                                            title="Remove multi-bar phrase"
                                          >
                                            ×
                                          </button>
                                        </>
                                      )}
                                      <button
                                        type="button"
                                        data-testid={`stamp-options-toggle-${meas.id}`}
                                        onClick={() =>
                                          setExpandedTabOptionsId(prev => (prev === meas.id ? null : meas.id))
                                        }
                                        className={`px-1.5 py-0.5 rounded text-[8.5px] font-bold border cursor-pointer ${
                                          isTabOptsOpen
                                            ? 'bg-amber-500 text-slate-950 border-amber-300'
                                            : isLightChart
                                            ? 'bg-white text-slate-700 border-slate-300 hover:text-slate-950'
                                            : 'bg-slate-900 text-slate-300 border-slate-700 hover:text-white'
                                        }`}
                                        title="Show or collapse phrase options"
                                      >
                                        {isTabOptsOpen ? 'Options ▴' : 'Options ▾'}
                                      </button>
                                    </div>
                                  </div>

                                  {/* One Consistent Unbroken Multi-Bar Tablature Row Spaced Under Each Measure */}
                                  <div
                                    data-testid={`nns-spanning-tab-row-${meas.id}`}
                                    className="grid gap-0 items-start"
                                    style={{
                                      gridTemplateColumns: `repeat(${spanCols}, minmax(0, 1fr))`
                                    }}
                                  >
                                    {effectiveSlices.map((barSteps, sliceIdx) => (
                                      <div key={sliceIdx} className="min-w-0 space-y-1">
                                        {layerMode !== 'tab' && barSteps.length > 0 && (
                                          <div className="py-0.5 overflow-x-auto studio-scroll">
                                            <StandardStaffEngraver
                                              beats={convertTabStepsToEngravedBeats(barSteps, psg.notes.length).beats}
                                              psg={psg}
                                              clefMode="treble"
                                              timeSig={doc.timeSig}
                                              keySignatureRoot={doc.keyRoot}
                                              paperMode={isLightChart}
                                              themeMode={isLightChart ? 'light' : 'dark'}
                                              compact={true}
                                              columnWidth={42}
                                              leftHeaderWidth={sliceIdx === 0 ? 52 : 12}
                                              fixedHeaderWidth={sliceIdx === 0 ? 52 : 12}
                                              disableInternalScroll={true}
                                            />
                                          </div>
                                        )}
                                        {layerMode !== 'notation' && (
                                          <StudioLedgerTabEngraver
                                            steps={barSteps}
                                            psg={psg}
                                            notationMode={ledgerTabNotationMode}
                                            compactStrings={useCompactCrop}
                                            forcedVisibleStringIndices={sharedVisibleStringIndices}
                                            hideStringGutter={sliceIdx > 0}
                                            fillWidth={true}
                                            leftBorderStyle={sliceIdx === 0 ? 'outer' : 'none'}
                                            rightBorderStyle={sliceIdx < effectiveSlices.length - 1 ? 'dashed' : 'outer'}
                                            reserveChordSpace={phraseHasChords}
                                            reserveCalloutSpace={phraseHasCallouts}
                                            autoCropContiguous={true}
                                            showIntegratedRhythm={
                                              layerMode === 'tab' ? meas.stampedTabShowRhythm ?? true : false
                                            }
                                            paperMode={isLightChart}
                                            themeMode={isLightChart ? 'light' : 'dark'}
                                            compact={true}
                                            columnWidth={36}
                                            leftHeaderWidth={layerMode !== 'tab' ? 52 : 22}
                                            disableInternalScroll={true}
                                            showInlineControls={false}
                                            playOnStepClick={false}
                                            testId={`ledger-span-tab-${meas.id}-${sliceIdx}`}
                                          />
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                  {!isPaperPreview && (
                                    <CornerScaleHandle
                                      scale={meas.stampedTabScale ?? 1}
                                      onScaleChange={s => updateElementScaleById(meas.id, 'tab', s)}
                                      visible={isSel && selectedElementType === 'tab'}
                                      testId={`corner-scale-span-tab-${meas.id}`}
                                    />
                                  )}
                                </div>
                              );
                            }

                            const chordGrips = meas.chords.filter(c => Boolean(c.stampedGrip));
                            const hasSingleBarTab = hasTab && spanCols <= 1;
                            if (!meas.stampedGrip && chordGrips.length === 0 && !hasSingleBarTab) {
                              return <div key={`gt_empty_${meas.id}`} style={{ gridColumn: mIdx + 1 }} />;
                            }

                            const singleBarSteps = hasSingleBarTab ? partitionedBars[0] || meas.stampedTabSteps! : [];
                            const isTabOptsOpen = expandedTabOptionsId === meas.id;

                            return (
                              <div
                                key={`gt_cell_${meas.id}`}
                                style={{ gridColumn: mIdx + 1 }}
                                className="min-w-0 flex flex-col items-center gap-1.5"
                              >
                                {meas.stampedGrip && (
                                  <div
                                    data-testid={`nns-stamped-grip-${meas.id}`}
                                    draggable={!isPaperPreview}
                                    onDragStart={e => {
                                      e.stopPropagation();
                                      setDraggedGripMeasureId(meas.id);
                                      setDraggedStampType('grip');
                                      e.dataTransfer.effectAllowed = 'move';
                                      e.dataTransfer.setData(
                                        'text/plain',
                                        serializeDragPayload(meas.id, 'grip', null)
                                      );
                                    }}
                                    onDragEnd={() => {
                                      setDraggedGripMeasureId(null);
                                      setDraggedStampType(null);
                                      setDragOverMeasureId(null);
                                    }}
                                    className={`group/gripstrip relative inline-flex flex-col items-center cursor-pointer active:cursor-grabbing rounded p-0.5 transition-all ${
                                      draggedGripMeasureId === meas.id ? 'opacity-50' : 'opacity-100'
                                    } ${
                                      isSel && selectedElementType === 'grip' && !isPaperPreview
                                        ? 'ring-1 ring-amber-400/80'
                                        : ''
                                    }`}
                                    style={
                                      !isPaperPreview
                                        ? ({
                                            zoom: meas.stampedGrip.scale ?? meas.gripScale ?? 1
                                          } as React.CSSProperties)
                                        : undefined
                                    }
                                    onClick={e => {
                                      e.stopPropagation();
                                      setSelectedMeasureId(meas.id);
                                      setSelectedChordId(meas.chords[0]?.id || null);
                                      setSelectedElementType('grip');
                                      setActiveKeypadTab('grips');
                                      soundEngine.init();
                                      const tempPsg = psg.getCopy();
                                      const act: Record<string, boolean> = {};
                                      (meas.stampedGrip!.mechList || []).forEach(m => {
                                        act[m] = true;
                                      });
                                      tempPsg.applyActuatedState(act);
                                      soundEngine.strumGrip(
                                        tempPsg.getNotesAt(meas.stampedGrip!.fret),
                                        meas.stampedGrip!.strings
                                      );
                                      if (onSelectGripOnNeck) {
                                        onSelectGripOnNeck(resolveGripForMeasure(meas, highlightedFret));
                                      }
                                    }}
                                    onDoubleClick={e => {
                                      e.stopPropagation();
                                      setSelectedMeasureId(meas.id);
                                      setSelectedChordId(meas.chords[0]?.id || null);
                                      setSelectedElementType('grip');
                                      setActiveKeypadTab('grips');
                                      if (layout.collapsed['studio_inspector']) {
                                        layout.setModuleCollapsed('studio_inspector', false);
                                      }
                                    }}
                                    title={`${meas.stampedGrip.notesSummary || `Fret ${meas.stampedGrip.fret}`} (${meas.stampedGrip.mechLabel || 'Open'}) · Click to strum · Double-click to edit · Drag corner to resize · Drag to move`}
                                  >
                                    {!isPaperPreview && (
                                      <button
                                        type="button"
                                        onClick={e => {
                                          e.stopPropagation();
                                          const updated = doc.rows.map(r => ({
                                            ...r,
                                            measures: r.measures.map(m =>
                                              m.id === meas.id ? { ...m, stampedGrip: null } : m
                                            )
                                          }));
                                          updateDoc({ ...doc, rows: updated });
                                        }}
                                        className="no-print absolute -top-1.5 -right-1.5 z-20 w-3.5 h-3.5 rounded-full bg-slate-900 border border-slate-700 text-[9px] leading-none text-slate-400 hover:text-rose-400 flex items-center justify-center opacity-0 group-hover/gripstrip:opacity-100 transition-opacity cursor-pointer"
                                        title="Remove stamped grip"
                                      >
                                        ×
                                      </button>
                                    )}
                                    <div className="inline-block">
                                      <StudioLedgerTabEngraver
                                        steps={[stampedGripToLedgerStep(meas.stampedGrip, psg)]}
                                        psg={psg}
                                        notationMode={ledgerTabNotationMode}
                                        compactStrings={true}
                                        autoCropContiguous={true}
                                        showIntegratedRhythm={false}
                                        paperMode={isLightChart}
                                        themeMode={isLightChart ? 'light' : 'dark'}
                                        compact={true}
                                        columnWidth={36}
                                        leftHeaderWidth={20}
                                        disableInternalScroll={true}
                                        showInlineControls={false}
                                        playOnStepClick={false}
                                        testId={`ledger-measure-grip-${meas.id}`}
                                      />
                                    </div>
                                    {!isPaperPreview && (
                                      <CornerScaleHandle
                                        scale={meas.stampedGrip.scale ?? meas.gripScale ?? 1}
                                        onScaleChange={s => updateElementScaleById(meas.id, 'grip', s)}
                                        visible={isSel && selectedElementType === 'grip'}
                                        testId={`corner-scale-grip-${meas.id}`}
                                      />
                                    )}
                                  </div>
                                )}

                                {chordGrips.length > 0 && (
                                  <div className="flex items-start justify-center gap-1.5 flex-wrap">
                                    {chordGrips.map(ch => {
                                      const isChSel = ch.id === selectedChordId && isSel;
                                      return (
                                        <div
                                          key={`chgrip_${ch.id}`}
                                          data-testid={`nns-chord-stamped-grip-${ch.id}`}
                                          draggable={!isPaperPreview}
                                          onDragStart={e => {
                                            e.stopPropagation();
                                            setDraggedGripMeasureId(meas.id);
                                            setDraggedStampType('chord_grip');
                                            setDraggedSourceChordId(ch.id);
                                            e.dataTransfer.effectAllowed = 'move';
                                            e.dataTransfer.setData(
                                              'text/plain',
                                              serializeDragPayload(meas.id, 'chord_grip', ch.id)
                                            );
                                          }}
                                          onDragEnd={() => {
                                            setDraggedGripMeasureId(null);
                                            setDraggedSourceChordId(null);
                                            setDraggedStampType(null);
                                            setDragOverMeasureId(null);
                                            setDragOverChordId(null);
                                          }}
                                          onClick={e => {
                                            e.stopPropagation();
                                            setSelectedMeasureId(meas.id);
                                            setSelectedChordId(ch.id);
                                            setSelectedElementType('grip');
                                            setActiveKeypadTab('grips');
                                            soundEngine.init();
                                            const tempPsg = psg.getCopy();
                                            const act: Record<string, boolean> = {};
                                            (ch.stampedGrip!.mechList || []).forEach(m => {
                                              act[m] = true;
                                            });
                                            tempPsg.applyActuatedState(act);
                                            soundEngine.strumGrip(
                                              tempPsg.getNotesAt(ch.stampedGrip!.fret),
                                              ch.stampedGrip!.strings
                                            );
                                          }}
                                          onDoubleClick={e => {
                                            e.stopPropagation();
                                            setSelectedMeasureId(meas.id);
                                            setSelectedChordId(ch.id);
                                            setSelectedElementType('grip');
                                            setActiveKeypadTab('grips');
                                            if (layout.collapsed['studio_inspector']) {
                                              layout.setModuleCollapsed('studio_inspector', false);
                                            }
                                          }}
                                          style={
                                            !isPaperPreview
                                              ? ({
                                                  zoom: ch.stampedGrip!.scale ?? meas.gripScale ?? 1
                                                } as React.CSSProperties)
                                              : undefined
                                          }
                                          className={`group/gripstrip relative inline-flex flex-col items-center cursor-pointer active:cursor-grabbing rounded p-0.5 transition-all ${
                                            isChSel && selectedElementType === 'grip' && !isPaperPreview
                                              ? 'ring-1 ring-amber-400/80'
                                              : ''
                                          }`}
                                          title={`${ch.stampedGrip!.notesSummary || `Fret ${ch.stampedGrip!.fret}`} (${ch.stampedGrip!.mechLabel || 'Open'}) · Click to strum · Double-click to edit · Drag corner to resize`}
                                        >
                                          {!isPaperPreview && (
                                            <button
                                              type="button"
                                              onClick={e => {
                                                e.stopPropagation();
                                                const updated = doc.rows.map(r => ({
                                                  ...r,
                                                  measures: r.measures.map(m =>
                                                    m.id === meas.id
                                                      ? {
                                                          ...m,
                                                          chords: m.chords.map(c =>
                                                            c.id === ch.id ? { ...c, stampedGrip: null } : c
                                                          )
                                                        }
                                                      : m
                                                  )
                                                }));
                                                updateDoc({ ...doc, rows: updated });
                                              }}
                                              className="no-print absolute -top-1.5 -right-1.5 z-20 w-3.5 h-3.5 rounded-full bg-slate-900 border border-slate-700 text-[9px] leading-none text-slate-400 hover:text-rose-400 flex items-center justify-center opacity-0 group-hover/gripstrip:opacity-100 transition-opacity cursor-pointer"
                                              title="Remove stamped grip"
                                            >
                                              ×
                                            </button>
                                          )}
                                          <div className="inline-block">
                                            <StudioLedgerTabEngraver
                                              steps={[stampedGripToLedgerStep(ch.stampedGrip!, psg)]}
                                              psg={psg}
                                              notationMode={ledgerTabNotationMode}
                                              compactStrings={true}
                                              autoCropContiguous={true}
                                              showIntegratedRhythm={false}
                                              paperMode={isLightChart}
                                              themeMode={isLightChart ? 'light' : 'dark'}
                                              compact={true}
                                              columnWidth={36}
                                              leftHeaderWidth={20}
                                              disableInternalScroll={true}
                                              showInlineControls={false}
                                              playOnStepClick={false}
                                              testId={`ledger-chord-grip-${ch.id}`}
                                            />
                                          </div>
                                          {!isPaperPreview && (
                                            <CornerScaleHandle
                                              scale={ch.stampedGrip!.scale ?? meas.gripScale ?? 1}
                                              onScaleChange={s => updateElementScaleById(meas.id, 'grip', s, ch.id)}
                                              visible={isChSel && selectedElementType === 'grip'}
                                              testId={`corner-scale-chord-grip-${ch.id}`}
                                            />
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}

                                {hasSingleBarTab && (
                                  <div
                                    data-testid={`nns-stamped-tab-${meas.id}`}
                                    draggable={!isPaperPreview}
                                    onDragStart={e => {
                                      e.stopPropagation();
                                      setDraggedGripMeasureId(meas.id);
                                      setDraggedStampType('tab');
                                      e.dataTransfer.effectAllowed = 'move';
                                      e.dataTransfer.setData('text/plain', meas.id);
                                    }}
                                    onDragEnd={() => {
                                      setDraggedGripMeasureId(null);
                                      setDraggedStampType(null);
                                      setDragOverMeasureId(null);
                                    }}
                                    onClick={e => {
                                      e.stopPropagation();
                                      setSelectedMeasureId(meas.id);
                                      setSelectedChordId(meas.chords[0]?.id || null);
                                      setSelectedElementType('tab');
                                      handlePlayTabPhrase(singleBarSteps);
                                    }}
                                    title="Click anywhere to play stamped tab phrase · Drag to move · Drag corner to scale"
                                    className={`relative w-full p-1.5 rounded border font-mono text-[9px] space-y-1 cursor-pointer active:cursor-grabbing ${
                                      isLightChart
                                        ? 'bg-slate-50 border-slate-400 text-slate-950'
                                        : 'bg-slate-950 border-amber-500/40 text-slate-100'
                                    }`}
                                  >
                                    <div className="flex items-center justify-between border-b border-slate-700/30 pb-0.5 gap-1">
                                      <span
                                        className={`font-bold truncate ${
                                          isLightChart ? 'text-slate-900' : 'text-amber-300'
                                        }`}
                                      >
                                        {meas.stampedTabLabel || 'Stamped Phrase'}
                                      </span>
                                      <div
                                        className="flex items-center gap-0.5 no-print shrink-0"
                                        onClick={e => e.stopPropagation()}
                                      >
                                        {isTabOptsOpen && (
                                          <>
                                            {(['notation', 'tab', 'both'] as const).map(lMode => {
                                              const curLayer = meas.stampedLayerMode || 'tab';
                                              const isLAct = curLayer === lMode;
                                              return (
                                                <button
                                                  key={lMode}
                                                  type="button"
                                                  data-testid={`measure-stamp-layer-${meas.id}-${lMode}`}
                                                  onClick={() => {
                                                    const updated = doc.rows.map(r => ({
                                                      ...r,
                                                      measures: r.measures.map(m =>
                                                        m.id === meas.id ? { ...m, stampedLayerMode: lMode } : m
                                                      )
                                                    }));
                                                    updateDoc({ ...doc, rows: updated });
                                                  }}
                                                  className={`px-1 py-0.2 rounded text-[8px] font-bold border cursor-pointer ${
                                                    isLAct
                                                      ? 'bg-amber-500 text-slate-950 border-amber-300'
                                                      : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-white'
                                                  }`}
                                                >
                                                  {lMode === 'notation' ? '𝄞' : lMode === 'tab' ? '⌗' : '𝄞+⌗'}
                                                </button>
                                              );
                                            })}
                                            {onSendToTabWriter && (
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  onSendToTabWriter(
                                                    meas.stampedTabSteps!,
                                                    meas.stampedTabLabel || doc.title,
                                                    doc.bpm
                                                  )
                                                }
                                                className="text-sky-400 hover:underline font-bold px-1 cursor-pointer"
                                                title="Open this measure's stamped tablature in Tab Writer"
                                              >
                                                Edit
                                              </button>
                                            )}
                                            <button
                                              type="button"
                                              onClick={() => {
                                                const updated = doc.rows.map(r => ({
                                                  ...r,
                                                  measures: r.measures.map(m =>
                                                    m.id === meas.id
                                                      ? { ...m, stampedTabSteps: null, stampedPhraseSpanBars: undefined }
                                                      : m
                                                  )
                                                }));
                                                updateDoc({ ...doc, rows: updated });
                                              }}
                                              className="text-slate-500 hover:text-rose-400 font-bold px-1 cursor-pointer"
                                              title="Remove stamped frame tab"
                                            >
                                              ×
                                            </button>
                                          </>
                                        )}
                                        <button
                                          type="button"
                                          data-testid={`stamp-options-toggle-${meas.id}`}
                                          onClick={() =>
                                            setExpandedTabOptionsId(prev => (prev === meas.id ? null : meas.id))
                                          }
                                          className={`px-1.5 py-0.2 rounded text-[8px] font-bold border cursor-pointer ${
                                            isTabOptsOpen
                                              ? 'bg-amber-500 text-slate-950 border-amber-300'
                                              : isLightChart
                                              ? 'bg-white text-slate-700 border-slate-300 hover:text-slate-950'
                                              : 'bg-slate-900 text-slate-300 border-slate-700 hover:text-white'
                                          }`}
                                          title="Show or collapse stamped tab options"
                                        >
                                          {isTabOptsOpen ? 'Options ▴' : 'Options ▾'}
                                        </button>
                                      </div>
                                    </div>
                                    <div
                                      style={
                                        !isPaperPreview && meas.stampedTabScale
                                          ? ({ zoom: meas.stampedTabScale } as React.CSSProperties)
                                          : undefined
                                      }
                                      className="w-full"
                                    >
                                      {(meas.stampedLayerMode || 'tab') !== 'tab' && (
                                        <div className="py-0.5 overflow-x-auto studio-scroll">
                                          <StandardStaffEngraver
                                            beats={convertTabStepsToEngravedBeats(singleBarSteps, psg.notes.length).beats}
                                            psg={psg}
                                            clefMode="treble"
                                            timeSig={doc.timeSig}
                                            keySignatureRoot={doc.keyRoot}
                                            paperMode={isLightChart}
                                            themeMode={isLightChart ? 'light' : 'dark'}
                                            compact={true}
                                            columnWidth={42}
                                            leftHeaderWidth={52}
                                            fixedHeaderWidth={52}
                                            disableInternalScroll={true}
                                          />
                                        </div>
                                      )}
                                      {(meas.stampedLayerMode || 'tab') !== 'notation' && (
                                        <StudioLedgerTabEngraver
                                          steps={singleBarSteps}
                                          psg={psg}
                                          notationMode={ledgerTabNotationMode}
                                          onNotationModeChange={setLedgerTabNotationMode}
                                          compactStrings={meas.stampedTabAutoCrop ?? true}
                                          onCompactStringsChange={nextCrop => {
                                            const updated = doc.rows.map(r => ({
                                              ...r,
                                              measures: r.measures.map(m =>
                                                m.id === meas.id ? { ...m, stampedTabAutoCrop: nextCrop } : m
                                              )
                                            }));
                                            updateDoc({ ...doc, rows: updated });
                                          }}
                                          autoCropContiguous={true}
                                          fillWidth={true}
                                          showIntegratedRhythm={
                                            (meas.stampedLayerMode || 'tab') === 'tab'
                                              ? meas.stampedTabShowRhythm ?? true
                                              : false
                                          }
                                          onToggleIntegratedRhythm={nextRhythm => {
                                            const updated = doc.rows.map(r => ({
                                              ...r,
                                              measures: r.measures.map(m =>
                                                m.id === meas.id ? { ...m, stampedTabShowRhythm: nextRhythm } : m
                                              )
                                            }));
                                            updateDoc({ ...doc, rows: updated });
                                          }}
                                          paperMode={isLightChart}
                                          themeMode={isLightChart ? 'light' : 'dark'}
                                          compact={true}
                                          columnWidth={36}
                                          leftHeaderWidth={(meas.stampedLayerMode || 'tab') !== 'tab' ? 52 : 22}
                                          disableInternalScroll={true}
                                          showInlineControls={isTabOptsOpen}
                                          playOnStepClick={false}
                                          testId={`ledger-measure-tab-${meas.id}`}
                                        />
                                      )}
                                    </div>
                                    {!isPaperPreview && (
                                      <CornerScaleHandle
                                        scale={meas.stampedTabScale ?? 1}
                                        onScaleChange={s => updateElementScaleById(meas.id, 'tab', s)}
                                        visible={isSel && selectedElementType === 'tab'}
                                        testId={`corner-scale-tab-${meas.id}`}
                                      />
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                        {(row.rightMarginCue || row.modulationText) && <div className="sm:w-24 shrink-0" />}
                      </div>
                    );
                  })()}

                {/* Stamped Row-Wide Tablature Lick (If present) */}
                {row.stampedTabSteps && row.stampedTabSteps.length > 0 && (
                  <div
                    onClick={() => handlePlayTabPhrase(row.stampedTabSteps!)}
                    className={`p-2.5 rounded border text-xs font-mono space-y-1 cursor-pointer ${
                      isLightChart
                        ? 'bg-slate-50 border-slate-400 text-slate-950'
                        : 'bg-slate-950 border-slate-800 text-slate-100'
                    }`}
                  >
                    <div className="flex items-center justify-between font-bold text-[11px]">
                      <span className={isPaperPreview ? 'text-slate-900' : 'text-amber-300'}>
                        Row Phrase Staff ({row.stampedTabSteps.length} steps)
                      </span>
                      <div className="flex items-center gap-1.5 no-print">
                        {(['notation', 'tab', 'both'] as const).map(lMode => {
                          const curLayer = row.stampedLayerMode || 'both';
                          return (
                            <button
                              key={lMode}
                              type="button"
                              onClick={() => {
                                const updated = doc.rows.map(r =>
                                  r.id === row.id ? { ...r, stampedLayerMode: lMode } : r
                                );
                                updateDoc({ ...doc, rows: updated });
                              }}
                              className={`px-1.5 py-0.5 rounded text-[9px] font-bold border cursor-pointer ${
                                curLayer === lMode
                                  ? 'bg-amber-500 text-slate-950 border-amber-300'
                                  : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-white'
                              }`}
                            >
                              {lMode === 'notation' ? '𝄞 Notation' : lMode === 'tab' ? '⌗ Tab' : '𝄞+⌗ Both'}
                            </button>
                          );
                        })}
                        {onSendToTabWriter && (
                          <button
                            type="button"
                            onClick={() =>
                              onSendToTabWriter(
                                row.stampedTabSteps!,
                                row.stampedTabLabel || doc.title,
                                doc.bpm
                              )
                            }
                            className="text-sky-400 hover:underline text-[10px] cursor-pointer"
                          >
                            Edit in Tab Writer
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            const updated = doc.rows.map(r =>
                              r.id === row.id ? { ...r, stampedTabSteps: null } : r
                            );
                            updateDoc({ ...doc, rows: updated });
                          }}
                          className="text-slate-500 hover:text-rose-400 text-[10px] cursor-pointer"
                        >
                          Remove Row Tab
                        </button>
                      </div>
                    </div>
                    {/* 1:1 Synchronized Standard Staff + Studio Ledger Row Phrase */}
                    <div className="overflow-x-auto studio-scroll">
                      <div className="inline-block min-w-full space-y-1">
                        {(row.stampedLayerMode || 'both') !== 'tab' && (
                          <div className="py-0.5">
                            <StandardStaffEngraver
                              beats={convertTabStepsToEngravedBeats(row.stampedTabSteps!, psg.notes.length).beats}
                              psg={psg}
                              clefMode="grand"
                              timeSig={doc.timeSig}
                              keySignatureRoot={doc.keyRoot}
                              paperMode={isLightChart}
                              themeMode={isLightChart ? 'light' : 'dark'}
                              compact={true}
                              columnWidth={52}
                              leftHeaderWidth={78}
                              fixedHeaderWidth={78}
                              disableInternalScroll={true}
                            />
                          </div>
                        )}
                        {(row.stampedLayerMode || 'both') !== 'notation' && (
                          <StudioLedgerTabEngraver
                            steps={row.stampedTabSteps!}
                            psg={psg}
                            notationMode={ledgerTabNotationMode}
                            onNotationModeChange={setLedgerTabNotationMode}
                            compactStrings={ledgerCompactStrings}
                            onCompactStringsChange={setLedgerCompactStrings}
                            paperMode={isLightChart}
                            themeMode={isLightChart ? 'light' : 'dark'}
                            tuningLabel={currentNeck}
                            keyLabel={`Key of ${doc.keyRoot}`}
                            compact={false}
                            columnWidth={52}
                            leftHeaderWidth={(row.stampedLayerMode || 'both') !== 'tab' ? 78 : 32}
                            disableInternalScroll={true}
                            showInlineControls={true}
                            collapsibleControls={true}
                            playOnStepClick={false}
                            testId={`ledger-row-tab-${row.id}`}
                          />
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Row Freestyle Note (rendered only when populated; edit/add via Inspector Deck 2) */}
                {Boolean(row.rowNote) && (
                  <div className="flex items-center gap-2 pl-12 pt-0.5">
                    <input
                      type="text"
                      value={row.rowNote || ''}
                      onChange={e => {
                        const updated = doc.rows.map(r =>
                          r.id === row.id ? { ...r, rowNote: e.target.value } : r
                        );
                        updateDoc({ ...doc, rows: updated });
                      }}
                      placeholder="Row performance note..."
                      className={`flex-1 bg-transparent border-b text-[11px] focus:outline-none font-serif italic py-0.5 ${
                        isLightChart
                          ? 'border-slate-300 text-slate-800 placeholder:text-slate-400'
                          : 'border-slate-800/80 text-slate-300 placeholder:text-slate-600 focus:border-amber-400'
                      }`}
                    />
                  </div>
                )}
              </div>
            );
          };

          if (columnLayout === 2 && doc.rows.length > 1) {
            const leftRows = doc.rows.slice(0, splitRowIdx);
            const rightRows = doc.rows.slice(splitRowIdx);
            return (
              <div className="nns-two-col-grid grid grid-cols-1 lg:grid-cols-2 gap-x-6 gap-y-4 items-stretch">
                {leftRows.map((row, idx) => (
                  <div
                    key={row.id}
                    style={{ '--nns-grid-row': idx + 1 } as React.CSSProperties}
                    className={`nns-col-left nns-col-left-item ${
                      isPaperPreview
                        ? 'lg:border-r-2 lg:border-slate-900 lg:pr-5'
                        : 'lg:border-r lg:border-slate-800 lg:pr-5'
                    }`}
                  >
                    {renderPhraseRow(row, idx)}
                  </div>
                ))}
                {rightRows.map((row, idx) => (
                  <div
                    key={row.id}
                    style={{ '--nns-grid-row': idx + 1 } as React.CSSProperties}
                    className="nns-col-right nns-col-right-item"
                  >
                    {renderPhraseRow(row, splitRowIdx + idx)}
                  </div>
                ))}
              </div>
            );
          }

          return (
            <div className="nns-chart-rows space-y-4">
              {doc.rows.map((row, rIdx) => renderPhraseRow(row, rIdx))}
            </div>
          );
        })()}

        {/* Add Row Button (Hidden when printing) */}
        <div className="no-print text-center pt-2">
          <button
            type="button"
            onClick={handleAddRow}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-mono font-bold text-sky-300 hover:text-white cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add 4-Bar Phrase Row</span>
          </button>
        </div>
      </div>
      </div>
    </div>
  );
};
