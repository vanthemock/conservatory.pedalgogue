// ============================================================================
// PEDALGOGUE CONSERVATORY — STANDALONE MUSIC THEORY CLASSROOM SHELL
// Adaptive across Desktop (>=1200), iPad/Tablet (768-1199), Mobile (<768)
// ============================================================================

import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarCheck,
  Music,
  Layers,
  Headphones,
  Download,
  Sun,
  Moon,
  AlertCircle,
  AlertTriangle,
  Sparkles,
  CheckCircle2,
  Play,
  Sliders
} from 'lucide-react';
import { CopedentData, NeckType, ThemePalette } from '../types/pedalSteel';
import { RootMotionCycle } from '../types/quizEngineV2';
import {
  COPEDENT_PRESETS,
  DEFAULT_C6_COPEDENT,
  DEFAULT_E9_COPEDENT,
  DEFAULT_LAP_COPEDENT,
  DEFAULT_U12_COPEDENT
} from '../constants/copedents';
import {
  loadStoredCopedent,
  persistCopedentForNeck,
  removeStoredCopedentForNeck
} from '../utils/appWorkbenchHelpers';
import { ThemeContext, StudioThemeMode } from '../contexts/StudioContexts';
import { useViewportClass } from '../hooks/useViewportClass';
import { usePersistedState } from '../hooks/usePersistedState';
import { soundEngine } from '../services/soundEngine';
import {
  createEmptySatbScore,
  deleteVoiceEvent,
  getVerticalSlices,
  SatbScore,
  SatbVoiceId,
  TICKS_PER_QUARTER,
  upsertVoiceEvent,
  VoiceEvent,
  VoiceLeadingRuleProfile
} from '../theory/satbScoreModel';
import {
  getKeySignature,
  MAJOR_KEY_SIGNATURES,
  MINOR_KEY_SIGNATURES,
  NATURAL_PC,
  parseSpelledPitch,
  SpelledPitch
} from '../theory/spelledPitch';
import { parseFiguredBassString } from '../theory/figuredBassEngine';
import { exportSatbScoreToMidiBytes } from '../theory/satbEngravingLayout';
import { evaluateSatbScore, VoiceLeadingDiagnostic } from '../theory/voiceLeadingDiagnostics';
import { SatbGrandStaffEngraver } from '../components/notation/SatbGrandStaffEngraver';
import { PedalSteelBridgeDrawer } from './components/PedalSteelBridgeDrawer';
import { CurriculumView } from './views/CurriculumView';
import { FormAndReductionView } from './views/FormAndReductionView';
import { EarLabView } from './views/EarLabView';
import {
  generateScaffoldedSatbExercise,
  SatbWorkshopStage
} from '../theory/curriculumEnginesTiers4to5';
import {
  ALL_12_CONSERVATORY_KEYS,
  buildConservatoryDailySession,
  ClassroomTabId,
  ConservatoryMasteryState,
  generateConservatoryDiaryMarkdown,
  getNextKeyForCycle,
  loadMasteryState,
  recordConceptKeyAttempt,
  saveMasteryState
} from './masteryLedger';

const CopedentStudioModal = React.lazy(() =>
  import('../components/modals/CopedentStudioModal').then(m => ({
    default: m.CopedentStudioModal
  }))
);

function makeEv(
  id: string,
  startBeat: number,
  durBeats: number,
  pitchStr: string | null,
  extra: Partial<VoiceEvent> = {}
): VoiceEvent {
  return {
    id,
    startTick: startBeat * TICKS_PER_QUARTER,
    durationTicks: durBeats * TICKS_PER_QUARTER,
    pitch: pitchStr ? parseSpelledPitch(pitchStr) : null,
    ...extra
  };
}

function buildStarterScores(): Record<string, SatbScore> {
  const cMaj = getKeySignature('C', 'major');
  const gMaj = getKeySignature('G', 'major');
  const dMin = getKeySignature('D', 'minor');
  const bbMaj = getKeySignature('Bb', 'major');

  return {
    bach_cadence_c: createEmptySatbScore({
      id: 'bach_cadence_c',
      title: '18th-Century Chorale Cadence (I – IV6/4 – I – V6/5 – I)',
      keySignature: cMaj,
      timeSignature: { numerator: 4, denominator: 4 },
      tempoBpm: 72,
      ruleProfile: 'strict_chorale',
      voices: {
        S: [makeEv('s1', 0, 1, 'E5'), makeEv('s2', 1, 1, 'F5'), makeEv('s3', 2, 1, 'E5'), makeEv('s4', 3, 1, 'D5'), makeEv('s5', 4, 2, 'C5')],
        A: [makeEv('a1', 0, 1, 'G4'), makeEv('a2', 1, 1, 'A4'), makeEv('a3', 2, 1, 'G4'), makeEv('a4', 3, 1, 'G4'), makeEv('a5', 4, 2, 'E4')],
        T: [makeEv('t1', 0, 1, 'C4'), makeEv('t2', 1, 1, 'C4'), makeEv('t3', 2, 1, 'C4'), makeEv('t4', 3, 1, 'F4'), makeEv('t5', 4, 2, 'C4')],
        B: [makeEv('b1', 0, 1, 'C3'), makeEv('b2', 1, 1, 'C3'), makeEv('b3', 2, 1, 'C3'), makeEv('b4', 3, 1, 'B2'), makeEv('b5', 4, 2, 'C3')]
      }
    }),
    figured_bass_sus_g: createEmptySatbScore({
      id: 'figured_bass_sus_g',
      title: 'Figured Bass Realization w/ 4–3 Suspension in G',
      keySignature: gMaj,
      timeSignature: { numerator: 4, denominator: 4 },
      tempoBpm: 70,
      ruleProfile: 'strict_chorale',
      annotations: [
        { tick: 0, figuredBass: parseFiguredBassString(''), romanNumeral: 'I' },
        { tick: 480, figuredBass: parseFiguredBassString('6'), romanNumeral: 'IV6' },
        { tick: 960, figuredBass: parseFiguredBassString('4-3'), romanNumeral: 'V4-3' },
        { tick: 1920, figuredBass: parseFiguredBassString(''), romanNumeral: 'I', cadenceLabel: 'PAC' }
      ],
      voices: {
        S: [makeEv('s1', 0, 1, 'B4'), makeEv('s2', 1, 1, 'C5'), makeEv('s3', 2, 1, 'D5'), makeEv('s4', 3, 1, 'D5'), makeEv('s5', 4, 2, 'B4')],
        A: [makeEv('a1', 0, 1, 'G4'), makeEv('a2', 1, 1, 'G4', { tieToNext: true }), makeEv('a3', 2, 1, 'G4', { tieFromPrev: true, nctTag: 'SUS' }), makeEv('a4', 3, 1, 'F#4'), makeEv('a5', 4, 2, 'G4')],
        T: [makeEv('t1', 0, 1, 'D4'), makeEv('t2', 1, 1, 'C4'), makeEv('t3', 2, 2, 'A3'), makeEv('t5', 4, 2, 'D4')],
        B: [makeEv('b1', 0, 1, 'G3'), makeEv('b2', 1, 1, 'E3'), makeEv('b3', 2, 2, 'D3'), makeEv('b5', 4, 2, 'G3')]
      }
    }),
    species_1_dorian: createEmptySatbScore({
      id: 'species_1_dorian',
      title: 'First Species Counterpoint (D Dorian Cantus)',
      keySignature: dMin,
      timeSignature: { numerator: 4, denominator: 4 },
      tempoBpm: 84,
      mode: 'two_voice_counterpoint',
      ruleProfile: 'species_1',
      voices: {
        S: [makeEv('s1', 0, 2, 'A4'), makeEv('s2', 2, 2, 'G4'), makeEv('s3', 4, 2, 'C#5'), makeEv('s4', 6, 2, 'D5')],
        A: [],
        T: [],
        B: [makeEv('b1', 0, 2, 'D3'), makeEv('b2', 2, 2, 'E3'), makeEv('b3', 4, 2, 'E3'), makeEv('b4', 6, 2, 'D3')]
      }
    }),
    jazz_drop2_bb: createEmptySatbScore({
      id: 'jazz_drop2_bb',
      title: 'Modern Jazz Drop-2 ii7 – V7 – IMaj7 in Bb',
      keySignature: bbMaj,
      timeSignature: { numerator: 4, denominator: 4 },
      tempoBpm: 92,
      ruleProfile: 'modern_jazz',
      voices: {
        S: [makeEv('s1', 0, 2, 'Bb4'), makeEv('s2', 2, 2, 'A4'), makeEv('s3', 4, 4, 'A4')],
        A: [makeEv('a1', 0, 2, 'G4'), makeEv('a2', 2, 2, 'F4'), makeEv('a3', 4, 4, 'F4')],
        T: [makeEv('t1', 0, 2, 'Eb4'), makeEv('t2', 2, 2, 'Eb4'), makeEv('t3', 4, 4, 'D4')],
        B: [makeEv('b1', 0, 2, 'C3'), makeEv('b2', 2, 2, 'F3'), makeEv('b3', 4, 4, 'Bb2')]
      }
    })
  };
}

const NAV_ITEMS: Array<{ id: ClassroomTabId; label: string; shortLabel: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'today', label: 'Daily Studio', shortLabel: 'Today', icon: CalendarCheck },
  { id: 'curriculum', label: '6-Tier Syllabus', shortLabel: 'Syllabus', icon: BookOpen },
  { id: 'satb_studio', label: '4-Part SATB Studio', shortLabel: '4-Part', icon: Music },
  { id: 'form_lab', label: 'Reduction & Form', shortLabel: 'Form', icon: Layers },
  { id: 'ear_lab', label: 'Book-Closed Ear', shortLabel: 'Ear', icon: Headphones }
];

const PALETTES: Array<{ id: ThemePalette; label: string }> = [
  { id: 'pool', label: 'Emerald Room' },
  { id: 'vegas', label: 'Walnut Gold' },
  { id: 'speedway', label: 'Crimson Sunburst' },
  { id: 'tiki', label: 'Midnight Teal' },
  { id: 'studio', label: 'Conservatory Slate' }
];

const RULE_PROFILES: Array<{ id: VoiceLeadingRuleProfile; label: string }> = [
  { id: 'strict_chorale', label: 'Strict 18th-Century Chorale' },
  { id: 'species_1', label: '1st Species Counterpoint' },
  { id: 'species_2', label: '2nd Species Counterpoint' },
  { id: 'species_3', label: '3rd Species Counterpoint' },
  { id: 'species_4', label: '4th Species (Suspensions)' },
  { id: 'modern_jazz', label: 'Modern / Jazz Voice Leading' }
];

export const ClassroomApp: React.FC = () => {
  const { viewportClass, isMobile, isDesktop } = useViewportClass();

  const [themeMode, setThemeMode] = usePersistedState<StudioThemeMode>('pg_theme_mode', 'dark');
  const [palette, setPalette] = usePersistedState<ThemePalette>('pg_theme_palette', 'pool');
  const [activeTab, setActiveTab] = usePersistedState<ClassroomTabId>('pg_conservatory_tab', 'satb_studio');

  const [masteryState, setMasteryState] = useState<ConservatoryMasteryState>(() => loadMasteryState());
  const updateMastery = (next: ConservatoryMasteryState) => {
    setMasteryState(next);
    saveMasteryState(next);
  };

  // Pedal Steel Bridge State (persisted copedents across E9, C6, U12, Lap)
  const [activeNeck, setActiveNeck] = usePersistedState<NeckType>('pg_active_neck', 'e9');
  const [activePresetKeys, setActivePresetKeys] = usePersistedState<Record<NeckType, string>>(
    'pg_active_presets',
    { e9: 'e9_default', c6: 'c6_default', u12: 'u12_default', lap: 'lap_6_c6_std' }
  );
  const [copedentMap, setCopedentMap] = useState<Record<NeckType, CopedentData>>(() => ({
    e9: loadStoredCopedent('e9', DEFAULT_E9_COPEDENT),
    c6: loadStoredCopedent('c6', DEFAULT_C6_COPEDENT),
    u12: loadStoredCopedent('u12', DEFAULT_U12_COPEDENT),
    lap: loadStoredCopedent('lap', DEFAULT_LAP_COPEDENT)
  }));
  const [isSteelBridgeOpen, setIsSteelBridgeOpen] = useState(false);
  const [steelBridgeVoicesOverride, setSteelBridgeVoicesOverride] = useState<Partial<Record<SatbVoiceId, SpelledPitch | null>> | null>(null);
  const [isCopedentModalOpen, setIsCopedentModalOpen] = useState(false);

  // 4-Part SATB Studio State
  const starterScores = useMemo(() => buildStarterScores(), []);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('bach_cadence_c');
  const [satbScore, setSatbScore] = useState<SatbScore>(() => starterScores.bach_cadence_c);
  const [activeVoice, setActiveVoice] = useState<SatbVoiceId>('S');
  const [selectedTick, setSelectedTick] = useState<number>(0);
  const [accidentalInput, setAccidentalInput] = useState<'key' | -2 | -1 | 0 | 1 | 2>('key');
  const [durationTicks, setDurationTicks] = useState<number>(TICKS_PER_QUARTER);
  const [showFiguredBass, setShowFiguredBass] = useState(true);
  const [showRomanNumerals, setShowRomanNumerals] = useState(true);
  const [showModernNns, setShowModernNns] = useState(true);
  const [showVoiceThreads, setShowVoiceThreads] = useState(true);
  const [showModelGhost, setShowModelGhost] = useState(false);

  // Apply palette + light/dark classes onto <html>
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    PALETTES.forEach(p => root.classList.remove(`palette-${p.id}`));
    root.classList.add(`palette-${palette}`);
    if (themeMode === 'light') {
      root.classList.add('theme-light');
    } else {
      root.classList.remove('theme-light');
    }
  }, [palette, themeMode]);

  const diagnosticReport = useMemo(() => evaluateSatbScore(satbScore), [satbScore]);
  const dailySession = useMemo(() => buildConservatoryDailySession(masteryState), [masteryState]);
  const activeKey = getNextKeyForCycle(masteryState.activeCycle, masteryState.activeKeyIndex);

  const selectedSliceVoices = useMemo(() => {
    const slices = getVerticalSlices(satbScore);
    const match = slices.find(s => s.tick === selectedTick) || slices[0];
    if (!match) {
      return {
        S: parseSpelledPitch('E5'),
        A: parseSpelledPitch('G4'),
        T: parseSpelledPitch('C4'),
        B: parseSpelledPitch('C3')
      };
    }
    return {
      S: match.voices.S.pitch,
      A: match.voices.A.pitch,
      T: match.voices.T.pitch,
      B: match.voices.B.pitch
    };
  }, [satbScore, selectedTick]);

  const handlePlaceNote = (voice: SatbVoiceId, tick: number, pitch: SpelledPitch | null) => {
    setSatbScore(prev =>
      upsertVoiceEvent(prev, voice, {
        id: `${voice}_${tick}`,
        startTick: tick,
        durationTicks,
        pitch
      })
    );
  };

  const handleDeleteNote = (voice: SatbVoiceId, eventId: string) => {
    setSatbScore(prev => deleteVoiceEvent(prev, voice, eventId));
  };

  const handleExportMidi = () => {
    const bytes = exportSatbScoreToMidiBytes(satbScore);
    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'audio/midi' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${satbScore.title.replace(/[^a-z0-9]+/gi, '_').toLowerCase()}.mid`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSelectPresetKey = (neck: NeckType, presetKey: string) => {
    const preset = COPEDENT_PRESETS[presetKey];
    if (!preset) return;
    setActivePresetKeys(prev => ({ ...prev, [neck]: presetKey }));
    const copy = JSON.parse(JSON.stringify(preset.data)) as CopedentData;
    setCopedentMap(prev => ({ ...prev, [neck]: copy }));
    persistCopedentForNeck(neck, copy);
  };

  const handleSaveCopedent = (neck: NeckType, data: CopedentData) => {
    setCopedentMap(prev => ({ ...prev, [neck]: data }));
    persistCopedentForNeck(neck, data);
  };

  const handleResetCopedent = (neck: NeckType) => {
    const fallback =
      neck === 'c6'
        ? DEFAULT_C6_COPEDENT
        : neck === 'u12'
        ? DEFAULT_U12_COPEDENT
        : neck === 'lap'
        ? DEFAULT_LAP_COPEDENT
        : DEFAULT_E9_COPEDENT;
    removeStoredCopedentForNeck(neck);
    setCopedentMap(prev => ({ ...prev, [neck]: JSON.parse(JSON.stringify(fallback)) }));
  };

  const handleSelectDiagnostic = (diag: VoiceLeadingDiagnostic) => {
    setSelectedTick(diag.fromTick);
    if (diag.voices[0]) setActiveVoice(diag.voices[0]);
  };

  // Desktop keyboard shortcuts for 4-part studio note navigation
  useEffect(() => {
    if (!isDesktop || activeTab !== 'satb_studio') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === '1') setActiveVoice('S');
      else if (e.key === '2') setActiveVoice('A');
      else if (e.key === '3') setActiveVoice('T');
      else if (e.key === '4') setActiveVoice('B');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isDesktop, activeTab]);

  return (
    <ThemeContext.Provider value={themeMode}>
      <div className="min-h-dvh flex flex-col bg-[var(--pg-bg-deep)] text-[var(--pg-text-main)]">
        {/* Top Conservatory Header Bar */}
        <header className="sticky top-0 z-30 border-b border-[var(--pg-border)] bg-[var(--pg-header-bg)] backdrop-blur-md px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <span className="pinstripe-wordmark text-xl sm:text-2xl">Pedalgogue</span>
            <span className="text-[11px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full border border-[var(--pg-border-accent)] text-[var(--pg-accent-amber)] bg-[var(--pg-accent-wash)]">
              Conservatory
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Active Key & 12-Key Cycle Chip */}
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-card)] text-xs">
              <span className="text-[var(--pg-text-muted)]">Key:</span>
              <strong className="text-[var(--pg-accent-amber)] font-mono">{activeKey}</strong>
              <select
                aria-label="12-Key Cycle"
                value={masteryState.activeCycle}
                onChange={e =>
                  updateMastery({
                    ...masteryState,
                    activeCycle: e.target.value as RootMotionCycle
                  })
                }
                className="bg-transparent text-[11px] text-[var(--pg-text-muted)] focus:outline-none"
              >
                <option value="cycle_of_5ths">Cycle of 5ths</option>
                <option value="chromatic">Chromatic</option>
                <option value="whole_step">Whole-Steps</option>
                <option value="minor_3rds">Minor 3rds</option>
              </select>
              <button
                type="button"
                onClick={() =>
                  updateMastery({
                    ...masteryState,
                    activeKeyIndex: (masteryState.activeKeyIndex + 1) % 12
                  })
                }
                className="px-1.5 py-0.5 rounded bg-[var(--pg-bg-elevated)] text-[10px] font-bold"
                title="Advance to next key in cycle"
              >
                Next →
              </button>
            </div>

            {/* On-Demand Pedal Steel Bridge Trigger */}
            <button
              type="button"
              onClick={() => setIsSteelBridgeOpen(true)}
              className="px-3 py-1.5 rounded-lg text-xs font-bold border border-amber-400/50 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25 inline-flex items-center gap-1.5"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>{activeNeck.toUpperCase()} Bridge</span>
            </button>

            {/* Palette & Light/Dark Theme Controls */}
            <select
              aria-label="Luthier Finish"
              value={palette}
              onChange={e => setPalette(e.target.value as ThemePalette)}
              className="hidden md:block text-xs px-2 py-1.5 rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-card)] text-[var(--pg-text-main)]"
            >
              {PALETTES.map(p => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              aria-label="Toggle Light/Dark Conservatory Theme"
              onClick={() => setThemeMode(prev => (prev === 'dark' ? 'light' : 'dark'))}
              className="p-2 rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-card)] text-[var(--pg-text-main)]"
            >
              {themeMode === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Main Adaptive Workspace Shell */}
        <div className="flex-1 flex min-h-0">
          {/* Desktop Persistent Rail (>=1200px) & iPad Compact Icon Rail (768-1199px) */}
          {!isMobile && (
            <aside
              aria-label="Conservatory Navigation"
              className={`shrink-0 border-r border-[var(--pg-border)] bg-[var(--pg-bg-card)] flex flex-col justify-between p-2.5 ${
                isDesktop ? 'w-60' : 'w-[72px] items-center'
              }`}
            >
              <nav className="space-y-1.5 w-full">
                {NAV_ITEMS.map(item => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTab(item.id)}
                      title={item.label}
                      className={`w-full flex items-center ${
                        isDesktop ? 'justify-start px-3 gap-3' : 'justify-center px-0'
                      } py-2.5 rounded-xl text-xs font-semibold transition ${
                        isActive
                          ? 'bg-[var(--pg-accent-amber)] text-slate-950 font-bold shadow'
                          : 'text-[var(--pg-text-muted)] hover:bg-[var(--pg-bg-elevated)] hover:text-[var(--pg-text-main)]'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      {isDesktop && <span>{item.label}</span>}
                    </button>
                  );
                })}
              </nav>

              {isDesktop && (
                <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3 text-[11px] space-y-1">
                  <div className="font-bold text-[var(--pg-text-main)]">
                    Daily Goal: {masteryState.dailyDurationMinutes}m
                  </div>
                  <div className="text-[var(--pg-text-muted)]">
                    Streak: {masteryState.streakDays} day{masteryState.streakDays === 1 ? '' : 's'}
                  </div>
                  <div className="text-[var(--pg-text-muted)]">
                    Shortcuts: <span className="font-mono">1–4</span> Voice S/A/T/B
                  </div>
                </div>
              )}
            </aside>
          )}

          {/* Main Content Stage */}
          <main className={`flex-1 min-w-0 p-3 sm:p-5 overflow-y-auto ${isMobile ? 'pb-24' : ''}`}>
            {activeTab === 'satb_studio' && (
              <div className="max-w-7xl mx-auto space-y-4">
                {/* Score & Rule Controls */}
                <div className="luthier-surface rounded-xl border border-[var(--pg-border)] p-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label="Starter Study Template"
                      value={selectedTemplateId}
                      onChange={e => {
                        const id = e.target.value;
                        setSelectedTemplateId(id);
                        if (id === 'blank_satb') {
                          setSatbScore(createEmptySatbScore({ title: 'Blank 4-Part Study', keySignature: getKeySignature(activeKey, 'major') }));
                        } else if (starterScores[id]) {
                          setSatbScore(starterScores[id]);
                        }
                        setSelectedTick(0);
                      }}
                      className="text-xs px-2.5 py-1.5 rounded-lg bg-[var(--pg-bg-recessed)] border border-[var(--pg-border)] text-[var(--pg-text-main)] font-semibold"
                    >
                      <option value="bach_cadence_c">Bach Chorale Cadence (C Maj)</option>
                      <option value="figured_bass_sus_g">Figured Bass 4–3 Suspension (G Maj)</option>
                      <option value="species_1_dorian">1st Species Counterpoint (D Minor)</option>
                      <option value="jazz_drop2_bb">Jazz Drop-2 ii–V–I (Bb Maj)</option>
                      <option value="blank_satb">Blank 4-Part Score</option>
                    </select>

                    <select
                      aria-label="Key Signature"
                      value={`${satbScore.keySignature.label}`}
                      onChange={e => {
                        const match = [...MAJOR_KEY_SIGNATURES, ...MINOR_KEY_SIGNATURES].find(
                          ks => ks.label === e.target.value
                        );
                        if (match) {
                          setSatbScore(prev => ({ ...prev, keySignature: match }));
                        }
                      }}
                      className="text-xs px-2.5 py-1.5 rounded-lg bg-[var(--pg-bg-recessed)] border border-[var(--pg-border)] text-[var(--pg-text-main)]"
                    >
                      <optgroup label="Major Keys (15)">
                        {MAJOR_KEY_SIGNATURES.map(ks => (
                          <option key={`maj-${ks.fifths}`} value={ks.label}>
                            {ks.label}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="Minor Keys (15)">
                        {MINOR_KEY_SIGNATURES.map(ks => (
                          <option key={`min-${ks.fifths}`} value={ks.label}>
                            {ks.label}
                          </option>
                        ))}
                      </optgroup>
                    </select>

                    <select
                      aria-label="Voice-Leading Rule Profile"
                      value={satbScore.ruleProfile || 'strict_chorale'}
                      onChange={e => {
                        const nextProfile = e.target.value as VoiceLeadingRuleProfile;
                        setSatbScore(prev => ({
                          ...prev,
                          mode: nextProfile.startsWith('species_') ? 'two_voice_counterpoint' : 'satb',
                          ruleProfile: nextProfile
                        }));
                      }}
                      className="text-xs px-2.5 py-1.5 rounded-lg bg-[var(--pg-bg-recessed)] border border-[var(--pg-border)] text-[var(--pg-text-main)]"
                    >
                      {RULE_PROFILES.map(rp => (
                        <option key={rp.id} value={rp.id}>
                          {rp.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { stage: 'stage_a_inner_voice', label: 'Stage A: Inner Voice', voice: 'A' },
                        { stage: 'stage_b_figured_bass', label: 'Stage B: Figured Bass', voice: 'S' },
                        { stage: 'stage_c_melody_harmonization', label: 'Stage C: Melody Harm.', voice: 'B' },
                        { stage: 'stage_d_chromatic_jazz', label: 'Stage D: Chromatic/Jazz', voice: 'T' }
                      ] as const
                    ).map(w => (
                      <button
                        key={w.stage}
                        type="button"
                        onClick={() => {
                          setSatbScore(generateScaffoldedSatbExercise(activeKey, w.stage as SatbWorkshopStage));
                          setActiveVoice(w.voice);
                          setSelectedTick(0);
                          setShowModelGhost(false);
                        }}
                        className="px-2 py-1 rounded-md text-[11px] font-semibold border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] hover:bg-[var(--pg-bg-elevated)]"
                      >
                        {w.label}
                      </button>
                    ))}
                  </div>

                  {/* Analytical Layer Toggles & Export */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { label: 'Fig. Bass', active: showFiguredBass, toggle: () => setShowFiguredBass(v => !v) },
                        { label: 'Roman', active: showRomanNumerals, toggle: () => setShowRomanNumerals(v => !v) },
                        { label: 'Slash/NNS', active: showModernNns, toggle: () => setShowModernNns(v => !v) },
                        { label: 'Threads', active: showVoiceThreads, toggle: () => setShowVoiceThreads(v => !v) }
                      ] as const
                    ).map(chip => (
                      <button
                        key={chip.label}
                        type="button"
                        onClick={chip.toggle}
                        className={`px-2 py-1 rounded-md text-[11px] font-semibold border ${
                          chip.active
                            ? 'bg-[var(--pg-accent-wash)] border-[var(--pg-border-accent)] text-[var(--pg-accent-amber)]'
                            : 'border-[var(--pg-border)] text-[var(--pg-text-muted)]'
                        }`}
                      >
                        {chip.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        const tonic = satbScore.keySignature.tonic;
                        const pc = ((NATURAL_PC[tonic.letter] + tonic.alter) % 12 + 12) % 12;
                        soundEngine.playVoiceLedCadencePrimer(
                          pc,
                          satbScore.keySignature.mode,
                          'grand_piano'
                        );
                      }}
                      className="px-2.5 py-1 rounded-md text-[11px] font-semibold border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] inline-flex items-center gap-1"
                    >
                      <Play className="w-3 h-3" /> Cadence Primer
                    </button>
                    <button
                      type="button"
                      onClick={handleExportMidi}
                      className="px-2.5 py-1 rounded-md text-[11px] font-semibold border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] inline-flex items-center gap-1"
                    >
                      <Download className="w-3 h-3" /> SATB .mid
                    </button>
                  </div>
                </div>

                {/* Grand Staff + Diagnostic Inspector Adaptive Grid */}
                <div className={`grid gap-4 ${isDesktop ? 'grid-cols-12' : 'grid-cols-1'}`}>
                  <div className={isDesktop ? 'col-span-8' : 'col-span-1'}>
                    <SatbGrandStaffEngraver
                      score={satbScore}
                      diagnostics={diagnosticReport.diagnostics}
                      activeVoice={activeVoice}
                      onActiveVoiceChange={setActiveVoice}
                      selectedTick={selectedTick}
                      onSelectTick={setSelectedTick}
                      accidentalInput={accidentalInput}
                      onAccidentalInputChange={setAccidentalInput}
                      durationTicks={durationTicks}
                      onDurationTicksChange={setDurationTicks}
                      showFiguredBass={showFiguredBass}
                      showRomanNumerals={showRomanNumerals}
                      showModernNns={showModernNns}
                      showVoiceThreads={showVoiceThreads}
                      showModelGhost={showModelGhost}
                      onToggleModelGhost={() => setShowModelGhost(v => !v)}
                      paperMode={themeMode === 'light'}
                      viewportClass={viewportClass}
                      onPlaceNote={handlePlaceNote}
                      onDeleteNote={handleDeleteNote}
                      onSelectDiagnostic={handleSelectDiagnostic}
                      onDemonstrateOnSteel={tick => {
                        setSelectedTick(tick);
                        setIsSteelBridgeOpen(true);
                      }}
                    />
                  </div>

                  {/* Voice-Leading Diagnostic Inspector */}
                  <div
                    className={`${isDesktop ? 'col-span-4' : 'col-span-1'} luthier-surface rounded-xl border border-[var(--pg-border)] p-3.5 flex flex-col gap-3`}
                  >
                    <div className="flex items-center justify-between border-b border-[var(--pg-border)] pb-2.5">
                      <div>
                        <h2 className="text-sm font-bold">Voice-Leading Diagnostics</h2>
                        <p className="text-[11px] text-[var(--pg-text-muted)]">
                          Rule Set: {RULE_PROFILES.find(r => r.id === diagnosticReport.profile)?.label}
                        </p>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-extrabold font-mono text-[var(--pg-accent-amber)]">
                          {diagnosticReport.scorePct}%
                        </div>
                        <div className="text-[10px] text-[var(--pg-text-muted)]">
                          {diagnosticReport.errorCount} err · {diagnosticReport.warningCount} warn
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                      {diagnosticReport.diagnostics.length === 0 ? (
                        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200 flex items-start gap-2">
                          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
                          <div>
                            <div className="font-bold">Clean Conservatory Voice Leading</div>
                            <p className="text-[11px] opacity-85 mt-0.5">
                              Zero parallel 5ths/8ves, proper spacing, and clean tendency-tone resolutions under this rule profile.
                            </p>
                          </div>
                        </div>
                      ) : (
                        diagnosticReport.diagnostics.map(d => {
                          const Icon =
                            d.severity === 'error'
                              ? AlertCircle
                              : d.severity === 'warning'
                              ? AlertTriangle
                              : Sparkles;
                          const colorCls =
                            d.severity === 'error'
                              ? 'border-rose-500/40 bg-rose-500/10 text-rose-200'
                              : d.severity === 'warning'
                              ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                              : 'border-sky-500/40 bg-sky-500/10 text-sky-200';
                          return (
                            <button
                              key={d.id}
                              type="button"
                              onClick={() => handleSelectDiagnostic(d)}
                              className={`w-full text-left rounded-xl border p-2.5 text-xs transition hover:brightness-110 ${colorCls}`}
                            >
                              <div className="font-bold flex items-center gap-1.5">
                                <Icon className="w-3.5 h-3.5 shrink-0" />
                                <span>{d.title}</span>
                              </div>
                              <p className="text-[11px] opacity-90 mt-1 leading-relaxed">
                                {d.explanation}
                              </p>
                              <div className="text-[10px] opacity-70 mt-1 font-mono">
                                {d.sourceCitation}
                              </div>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'today' && (
              <div className="max-w-5xl mx-auto space-y-4">
                <div className="luthier-surface rounded-xl border border-[var(--pg-border)] p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h1 className="text-lg font-bold">Daily Conservatory Session</h1>
                    <p className="text-xs text-[var(--pg-text-muted)]">
                      {dailySession.fatigueGuardrailNote}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {([30, 45, 60] as const).map(mins => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => updateMastery({ ...masteryState, dailyDurationMinutes: mins })}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                          masteryState.dailyDurationMinutes === mins
                            ? 'bg-[var(--pg-accent-amber)] text-slate-950 border-transparent'
                            : 'bg-[var(--pg-bg-recessed)] border-[var(--pg-border)] text-[var(--pg-text-main)]'
                        }`}
                      >
                        {mins} min
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {dailySession.blocks.map(block => (
                    <div
                      key={block.phase}
                      className="luthier-surface rounded-xl border border-[var(--pg-border)] p-4 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono font-bold text-[var(--pg-accent-amber)]">
                            {block.minutes} MIN
                          </span>
                          <span className="px-2 py-0.5 rounded bg-[var(--pg-bg-recessed)] border border-[var(--pg-border)] font-mono text-[11px]">
                            Key: {block.targetKey}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold">{block.title}</h3>
                        <p className="text-xs text-[var(--pg-text-muted)] leading-relaxed">
                          {block.description}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab(block.destinationTab)}
                        className="luthier-btn-primary w-full py-2 rounded-lg text-xs font-bold"
                      >
                        Enter Phase →
                      </button>
                    </div>
                  ))}
                </div>

                {/* 12-Key Fluency Grid */}
                <div className="luthier-surface rounded-xl border border-[var(--pg-border)] p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-sm font-bold">12-Key Fluency & Turnover Map</h2>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-[var(--pg-text-muted)]">
                        Active Cycle: {masteryState.activeCycle.replace(/_/g, ' ')}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const md = generateConservatoryDiaryMarkdown(masteryState);
                          const blob = new Blob([md], { type: 'text/markdown' });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = `conservatory_study_diary_${new Date().toISOString().slice(0, 10)}.md`;
                          a.click();
                          URL.revokeObjectURL(url);
                        }}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] inline-flex items-center gap-1"
                      >
                        <Download className="w-3 h-3" /> Export Diary (.md)
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-12 gap-2">
                    {ALL_12_CONSERVATORY_KEYS.map(k => {
                      const isCurrent = k === activeKey;
                      return (
                        <div
                          key={k}
                          className={`rounded-lg border p-2 text-center font-mono text-xs font-bold ${
                            isCurrent
                              ? 'border-[var(--pg-border-accent)] bg-[var(--pg-accent-wash)] text-[var(--pg-accent-amber)]'
                              : 'border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] text-[var(--pg-text-main)]'
                          }`}
                        >
                          {k}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'curriculum' && (
              <CurriculumView
                activeKey={activeKey}
                masteryState={masteryState}
                onToggleLessonComplete={lessonId => {
                  const exists = masteryState.completedLessonIds.includes(lessonId);
                  const nextIds = exists
                    ? masteryState.completedLessonIds.filter(id => id !== lessonId)
                    : [...masteryState.completedLessonIds, lessonId];
                  updateMastery({ ...masteryState, completedLessonIds: nextIds });
                }}
                onRecordAttempt={params => {
                  updateMastery(recordConceptKeyAttempt(masteryState, params));
                }}
                onOpenScoreInSatbStudio={score => {
                  setSatbScore(score);
                  setSelectedTick(0);
                  setActiveTab('satb_studio');
                }}
                onDemonstrateVoicesOnSteel={voices => {
                  setSteelBridgeVoicesOverride(voices);
                  setIsSteelBridgeOpen(true);
                }}
                onNavigateTab={setActiveTab}
              />
            )}

            {activeTab === 'form_lab' && (
              <FormAndReductionView
                activeKey={activeKey}
                onRecordAttempt={params => {
                  updateMastery(recordConceptKeyAttempt(masteryState, params));
                }}
                onDemonstrateVoicesOnSteel={voices => {
                  setSteelBridgeVoicesOverride(voices);
                  setIsSteelBridgeOpen(true);
                }}
              />
            )}

            {activeTab === 'ear_lab' && (
              <EarLabView
                activeKey={activeKey}
                viewportClass={viewportClass}
                onRecordAttempt={params => {
                  updateMastery(recordConceptKeyAttempt(masteryState, params));
                }}
                onDemonstrateVoicesOnSteel={voices => {
                  setSteelBridgeVoicesOverride(voices);
                  setIsSteelBridgeOpen(true);
                }}
              />
            )}
          </main>
        </div>

        {/* Mobile Persistent Bottom Thumb Navigation (<768px) */}
        {isMobile && (
          <nav
            aria-label="Mobile Conservatory Navigation"
            className="fixed bottom-0 inset-x-0 z-30 border-t border-[var(--pg-border)] bg-[var(--pg-header-bg)] backdrop-blur-md grid grid-cols-5 px-1 pt-1.5"
            style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
          >
            {NAV_ITEMS.map(item => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex flex-col items-center justify-center py-1 rounded-lg text-[10px] font-semibold ${
                    isActive ? 'text-[var(--pg-accent-amber)]' : 'text-[var(--pg-text-muted)]'
                  }`}
                >
                  <Icon className="w-4 h-4 mb-0.5" />
                  <span>{item.shortLabel}</span>
                </button>
              );
            })}
          </nav>
        )}

        {/* On-Demand Pedal Steel Cognitive Bridge */}
        <PedalSteelBridgeDrawer
          isOpen={isSteelBridgeOpen}
          onClose={() => {
            setIsSteelBridgeOpen(false);
            setSteelBridgeVoicesOverride(null);
          }}
          voices={steelBridgeVoicesOverride || selectedSliceVoices}
          activeNeck={activeNeck}
          onNeckChange={setActiveNeck}
          copedentMap={copedentMap}
          activePresetKeys={activePresetKeys}
          onSelectPresetKey={handleSelectPresetKey}
          onOpenCopedentModal={() => setIsCopedentModalOpen(true)}
          viewportClass={viewportClass}
        />

        {/* Custom Copedent Studio Modal (supports any custom copedent & tuning) */}
        <React.Suspense fallback={null}>
          {isCopedentModalOpen && (
            <CopedentStudioModal
              isOpen={isCopedentModalOpen}
              onClose={() => setIsCopedentModalOpen(false)}
              neck={activeNeck}
              copedentData={copedentMap[activeNeck]}
              copedentMap={copedentMap}
              onSaveCopedent={handleSaveCopedent}
              onResetCopedent={handleResetCopedent}
            />
          )}
        </React.Suspense>
      </div>
    </ThemeContext.Provider>
  );
};
