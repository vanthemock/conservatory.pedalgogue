import React from 'react';
import {
  CopedentData,
  FretboardView,
  GrabFilter,
  GripCandidate,
  MarkerStyle,
  MobileFretboardMode,
  NeckType,
  NoteCellData,
  ProgressionPathStep,
  RightHandExercise,
  ScaleView,
  TabStep,
  TabWriterState,
  ThemePalette,
  WorkstationMode
} from './types/pedalSteel';
import {
  Chord,
  Scale,
  Note,
  PedalSteelGuitar,
  exportTabToMidiFile,
  applyAutoBarlines
} from './utils/musicTheory';
import { getTabNoteSoundingMidi } from './utils/notationEngravingEngine';
import {
  DEFAULT_C6_COPEDENT,
  DEFAULT_E9_COPEDENT,
  DEFAULT_U12_COPEDENT,
  COPEDENT_PRESETS,
  C6_EXCLUSIVITY,
  E9_EXCLUSIVITY,
  U12_EXCLUSIVITY
} from './constants/copedents';
import { soundEngine } from './services/soundEngine';

import { Header } from './components/Header';
import { Fretboard } from './components/Fretboard';
import { ThreeBayConsole } from './components/ThreeBayConsole';
import { MobilePedalDock } from './components/MobilePedalDock';
import { ChordsAndScalesView } from './components/views/ChordsAndScalesView';
import { GripLabView } from './components/views/GripLabView';
import { SequencerView } from './components/views/SequencerView';
import { TabScoreView } from './components/views/TabScoreView';
import { NnsChartWriterView, DEFAULT_CHART } from './components/views/NnsChartWriterView';
import { PickingDrillsView } from './components/views/PickingDrillsView';
import { TrainerQuizView } from './components/views/TrainerQuizView';

import { CopedentStudioModal } from './components/modals/CopedentStudioModal';
import { MidiConverterDrawer } from './components/modals/MidiConverterDrawer';
import { PrintSheetModal } from './components/modals/PrintSheetModal';
import { HandbookModal } from './components/modals/HandbookModal';
import { TermsModal } from './components/modals/TermsModal';

const STORAGE_KEY_C6 = 'user_copedent_c6';
const STORAGE_KEY_E9 = 'user_copedent_e9';
const STORAGE_KEY_U12 = 'user_copedent_u12';
const STORAGE_KEY_THEME = 'pedalgogue_theme';
const STORAGE_KEY_PALETTE = 'pedalgogue_palette_v1';
const STORAGE_KEY_MARKER = 'pedalgogue_marker_style_v1';
const STORAGE_KEY_TAB = 'pedalgogue_tabwriter_v1';
const STORAGE_KEY_TUTORIAL = 'psg_tutorial_dismissed_v1';

function loadStoredCopedent(neck: NeckType, fallback: CopedentData): CopedentData {
  try {
    const key = neck === 'c6' ? STORAGE_KEY_C6 : neck === 'u12' ? STORAGE_KEY_U12 : STORAGE_KEY_E9;
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.openStrings) && parsed.mechanisms) {
        return parsed;
      }
    }
  } catch (e) {}
  return JSON.parse(JSON.stringify(fallback));
}

function loadStoredTabState(): TabWriterState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_TAB);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.steps) && parsed.steps.length > 0) {
        return {
          title: parsed.title || 'Untitled Pedalgogue Arrangement',
          timeSig: parsed.timeSig || '4/4',
          autoBar: parsed.autoBar !== undefined ? Boolean(parsed.autoBar) : true,
          bpm: parsed.bpm || 100,
          rhythmEnabled: parsed.rhythmEnabled !== undefined ? Boolean(parsed.rhythmEnabled) : true,
          inputMode: parsed.inputMode === 'auto' ? 'auto' : 'stack',
          clickArt: parsed.clickArt || 'pluck',
          duration: parsed.duration || 'q',
          dotted: Boolean(parsed.dotted),
          triplet: Boolean(parsed.triplet),
          cursorIdx: 0,
          playingIdx: -1,
          steps: parsed.steps
        };
      }
    }
  } catch (e) {}
  return {
    title: 'Untitled Pedalgogue Arrangement',
    timeSig: '4/4',
    autoBar: true,
    bpm: 100,
    rhythmEnabled: true,
    inputMode: 'stack',
    clickArt: 'pluck',
    duration: 'q',
    dotted: false,
    triplet: false,
    cursorIdx: 0,
    playingIdx: -1,
    steps: [{ type: 'note', duration: 'q', notes: {} }]
  };
}

export default function App() {
  // Navigation & Neck State
  const [currentNeck, setCurrentNeck] = React.useState<NeckType>('c6');
  const [activeMode, setActiveMode] = React.useState<WorkstationMode>('chord');

  // Theme, Aesthetic Palette, Marker Style & Mobile State
  const [theme, setTheme] = React.useState<'light' | 'dark'>(() => {
    return (localStorage.getItem(STORAGE_KEY_THEME) as 'light' | 'dark') || 'dark';
  });
  const [palette, setPalette] = React.useState<ThemePalette>(() => {
    return (localStorage.getItem(STORAGE_KEY_PALETTE) as ThemePalette) || 'pool';
  });
  const [markerStyle, setMarkerStyle] = React.useState<MarkerStyle>('suits');
  const [isMobileMode, setIsMobileMode] = React.useState<boolean>(() => {
    return typeof window !== 'undefined' && window.innerWidth < 768;
  });
  const [mobileFretboardMode, setMobileFretboardMode] = React.useState<MobileFretboardMode>(() => {
    return typeof window !== 'undefined' && window.innerWidth < 768 ? 'pocket' : 'scroll';
  });
  const [mobileActiveBay, setMobileActiveBay] = React.useState<'1' | '2' | '3' | 'none'>('1');
  const [pedalDockVisible, setPedalDockVisible] = React.useState<boolean>(() => {
    return typeof window !== 'undefined' && window.innerWidth < 768;
  });

  // Harmony Matrix State
  const [rootNote, setRootNote] = React.useState<string>('C');
  const [chordType, setChordType] = React.useState<string>('M');
  const [scaleType, setScaleType] = React.useState<string>('ionian');
  const [scaleView, setScaleView] = React.useState<ScaleView>('pockets');
  const [harmonizedStrings, setHarmonizedStrings] = React.useState<string>('1,2');
  const [bassFilter, setBassFilter] = React.useState<string>('any');
  const [includeSlants, setIncludeSlants] = React.useState<boolean>(false);
  const [maxSlantSpan, setMaxSlantSpan] = React.useState<number>(2);
  const [isReverseLookup, setIsReverseLookup] = React.useState<boolean>(false);
  const [analyzedFret, setAnalyzedFret] = React.useState<number>(-1);
  const [grabFilter, setGrabFilter] = React.useState<GrabFilter>('all');

  // Fretboard State
  const [highlightedFret, setHighlightedFret] = React.useState<number>(0);
  const [highlightedPocketFrets, setHighlightedPocketFrets] = React.useState<number[]>([]);
  const [activeGripOverride, setActiveGripOverride] = React.useState<GripCandidate | null>(null);
  const [fbView, setFbView] = React.useState<FretboardView>('both');
  const [fbMaxFret, setFbMaxFret] = React.useState<number>(() => {
    return typeof window !== 'undefined' && window.innerWidth < 768 ? 12 : 24;
  });

  // Audio State
  const [audioEnabled, setAudioEnabled] = React.useState<boolean>(true);
  const [bendGlissando, setBendGlissando] = React.useState<boolean>(false);
  const [useJustIntonation, setUseJustIntonation] = React.useState<boolean>(false);
  const [liveAudioText, setLiveAudioText] = React.useState<string>('');

  // Modals & Drawers
  const [isCopedentStudioOpen, setIsCopedentStudioOpen] = React.useState<boolean>(false);
  const [isMidiOpen, setIsMidiOpen] = React.useState<boolean>(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = React.useState<boolean>(false);
  const [isHandbookOpen, setIsHandbookOpen] = React.useState<boolean>(false);
  const [isTermsOpen, setIsTermsOpen] = React.useState<boolean>(false);
  const [showTutorialBanner, setShowTutorialBanner] = React.useState<boolean>(() => {
    return !localStorage.getItem(STORAGE_KEY_TUTORIAL);
  });
  const [showTourExpanded, setShowTourExpanded] = React.useState<boolean>(false);
  const [isConsoleCompact, setIsConsoleCompact] = React.useState<boolean>(false);
  const [isFretboardCollapsed, setIsFretboardCollapsed] = React.useState<boolean>(false);
  const [toastMessage, setToastMessage] = React.useState<string | null>(null);

  React.useEffect(() => {
    setIsFretboardCollapsed(activeMode === 'nnschart');
  }, [activeMode]);

  // Tab Writer State
  const [tabWriterState, setTabWriterState] = React.useState<TabWriterState>(loadStoredTabState);
  const [isTabPlaying, setIsTabPlaying] = React.useState<boolean>(false);

  // Sequencer State
  const [progressionSlots, setProgressionSlots] = React.useState<{ root: string; type: string; bass: string }[]>([
    { root: 'C', type: 'M7', bass: 'R' },
    { root: 'C', type: 'M7', bass: 'note:B' },
    { root: 'A', type: 'm7', bass: 'R' },
    { root: 'A', type: 'm7', bass: 'note:G' },
    { root: 'D', type: 'm7', bass: 'note:F' },
    { root: 'G', type: 'dom7', bass: 'note:B' },
    { root: 'C', type: '6', bass: 'R' }
  ]);
  const [progAnchorZone, setProgAnchorZone] = React.useState<string>('any');
  const [progGrabFilter, setProgGrabFilter] = React.useState<string>('all');
  const [progExportTies, setProgExportTies] = React.useState<boolean>(true);
  const [progBpm, setProgBpm] = React.useState<number>(85);
  const [progLoop, setProgLoop] = React.useState<boolean>(false);
  const [progPlaying, setProgPlaying] = React.useState<boolean>(false);
  const [progActiveStepIdx, setProgActiveStepIdx] = React.useState<number>(-1);

  // Grip Lab State
  const [selectedGripStrings, setSelectedGripStrings] = React.useState<Record<number, number>>({});
  const [activeLensChord, setActiveLensChord] = React.useState<Chord | null>(null);

  // Copedents per Neck
  const [copedentMap, setCopedentMap] = React.useState<{ c6: CopedentData; e9: CopedentData; u12: CopedentData }>(() => ({
    c6: loadStoredCopedent('c6', DEFAULT_C6_COPEDENT),
    e9: loadStoredCopedent('e9', DEFAULT_E9_COPEDENT),
    u12: loadStoredCopedent('u12', DEFAULT_U12_COPEDENT)
  }));
  const [selectedPresetKeys, setSelectedPresetKeys] = React.useState<{ c6: string; e9: string; u12: string }>({
    c6: 'c6_default',
    e9: 'e9_default',
    u12: 'u12_default'
  });
  const [mutedStringsMap, setMutedStringsMap] = React.useState<{ c6: Set<number>; e9: Set<number>; u12: Set<number> }>({
    c6: new Set<number>(),
    e9: new Set<number>(),
    u12: new Set<number>()
  });

  // Active PSG instance
  const [psg, setPsg] = React.useState<PedalSteelGuitar>(() => {
    return new PedalSteelGuitar(
      copedentMap[currentNeck],
      currentNeck === 'c6' ? C6_EXCLUSIVITY : currentNeck === 'u12' ? U12_EXCLUSIVITY : E9_EXCLUSIVITY
    );
  });

  // Rebuild PSG on neck or copedent change
  React.useEffect(() => {
    const rules = currentNeck === 'c6' ? C6_EXCLUSIVITY : currentNeck === 'u12' ? U12_EXCLUSIVITY : E9_EXCLUSIVITY;
    const newPsg = new PedalSteelGuitar(copedentMap[currentNeck], rules);
    setPsg(newPsg);
    setActiveGripOverride(null);
    setHarmonizedStrings(currentNeck === 'c6' ? '1,2' : '2,4');
  }, [currentNeck, copedentMap]);

  // Apply theme & aesthetic palette to document
  React.useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('theme-light', theme === 'light');
    ['pool', 'vegas', 'speedway', 'tiki', 'studio'].forEach(p => {
      root.classList.remove(`palette-${p}`);
    });
    root.classList.add(`palette-${palette}`);
    localStorage.setItem(STORAGE_KEY_THEME, theme);
    localStorage.setItem(STORAGE_KEY_PALETTE, palette);
  }, [theme, palette]);

  React.useEffect(() => {
    localStorage.setItem(STORAGE_KEY_MARKER, markerStyle);
  }, [markerStyle]);

  // Handle window resizing for responsive layout
  React.useEffect(() => {
    const handleResize = () => {
      const isMobile = window.innerWidth < 768;
      setIsMobileMode(isMobile);
      setPedalDockVisible(isMobile);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Global keyboard shortcuts for Workstation Mode switching (Alt+1..8) and Handbook (?)
  React.useEffect(() => {
    const onGlobalKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.key === '?' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setIsHandbookOpen(prev => !prev);
        return;
      }
      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        const modeMap: Record<string, WorkstationMode> = {
          '1': 'chord',
          '2': 'scale',
          '3': 'gripanalyzer',
          '4': 'progression',
          '5': 'nnschart',
          '6': 'tabwriter',
          '7': 'righthand',
          '8': 'quiz'
        };
        if (modeMap[e.key]) {
          e.preventDefault();
          handleWorkstationModeChange(modeMap[e.key]);
        }
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, [selectedGripStrings, highlightedFret]);

  const handleTrainerAuditionNote = React.useCallback((noteObj: any) => {
    soundEngine.playNote(noteObj);
  }, []);

  const handleTrainerStrumGrip = React.useCallback((notesData: any[], mask?: any) => {
    soundEngine.strumGrip(notesData, mask);
  }, []);

  // Audio callback
  React.useEffect(() => {
    soundEngine.audioEnabled = audioEnabled;
    soundEngine.bendGlissando = bendGlissando;
    soundEngine.useJustIntonation = useJustIntonation;
    soundEngine.onLiveNoteCallback = ({ noteName, freq, stringIdx, fret }) => {
      if (activeMode === 'quiz') return;
      const loc = stringIdx !== null && stringIdx !== undefined && fret !== null && fret !== undefined
        ? `S${stringIdx + 1} F${fret} `
        : '';
      const nextText = `♪ ${loc}(${noteName}) • ${freq.toFixed(1)} Hz`;
      setLiveAudioText(prev => (prev === nextText ? prev : nextText));
    };
  }, [audioEnabled, bendGlissando, useJustIntonation, activeMode]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2200);
  };

  // Strum active fret / grip (supports targetFret and overrideGrip to eliminate double-click delay)
  const handleStrumActive = (targetFret?: number, overrideGrip?: GripCandidate | null) => {
    const activeFret = targetFret !== undefined ? targetFret : highlightedFret;
    const gripToUse = overrideGrip !== undefined ? overrideGrip : (targetFret !== undefined ? null : activeGripOverride);
    const muted = mutedStringsMap[currentNeck];
    if (activeMode === 'gripanalyzer') {
      const sKeys = Object.keys(selectedGripStrings).map(Number);
      if (sKeys.length > 0) {
        const notesData = Array(psg.notes.length).fill(null);
        const mask = Array(psg.notes.length).fill(0);
        sKeys.forEach(sIdx => {
          if (!muted.has(sIdx)) {
            const f = selectedGripStrings[sIdx];
            notesData[sIdx] = psg.getNoteAt(sIdx, f);
            mask[sIdx] = 'R';
          }
        });
        soundEngine.strumGrip(notesData, mask);
      }
      return;
    }

    if (gripToUse && Array.isArray(gripToUse.strings)) {
      const notesData = Array.from({ length: psg.notes.length }, (_, sIdx) => {
        if (!gripToUse.strings[sIdx]) return null;
        const sFret = (gripToUse.stringFrets && gripToUse.stringFrets[sIdx] !== null)
          ? gripToUse.stringFrets[sIdx]!
          : gripToUse.fret;
        return gripToUse.notesData?.[sIdx] || psg.getNoteAt(sIdx, sFret);
      });
      soundEngine.strumGrip(notesData, gripToUse.strings);
      return;
    }

    const notesAtFret = psg.getNotesAt(activeFret);
    if (activeMode === 'scale') {
      const sc = new Scale(rootNote, scaleType);
      const mask = notesAtFret.map((d, sIdx) => (!muted.has(sIdx) && d?.note) ? sc.contains(d) : 0);
      soundEngine.strumGrip(notesAtFret, mask);
      return;
    }

    const ch = new Chord(rootNote, chordType, bassFilter);
    const ev = ch.evaluateVoicingAtFret(notesAtFret, muted);
    const mask = ev ? ev.strings : notesAtFret.map((d, sIdx) => (!muted.has(sIdx) && d?.note) ? ch.contains(d) : 0);
    soundEngine.strumGrip(notesAtFret, mask);
  };

  // Stamp grip to tab scratchpad
  const handleStampGripToTab = (entry: GripCandidate, label?: string) => {
    const nextSteps = [...tabWriterState.steps];
    const notesMap: Record<number, any> = {};
    (entry.strings || []).forEach((role, sIdx) => {
      if (!role) return;
      const fretForStr = (entry.stringFrets && entry.stringFrets[sIdx] !== null)
        ? entry.stringFrets[sIdx]!
        : entry.fret;
      const mechs = (entry.mechList || []).filter(m => psg.pedals[m]?.[sIdx]);
      const d = entry.notesData?.[sIdx] || psg.getNoteAt(sIdx, fretForStr);
      const custom = entry.customNoteMeta?.[sIdx] || {};
      notesMap[sIdx] = {
        fret: fretForStr,
        mechs,
        art: custom.art || 'pluck',
        tie: !!custom.tie,
        midi: d?.note?.num || 60
      };
    });

    const curr = nextSteps[tabWriterState.cursorIdx];
    if (curr && curr.type === 'note' && Object.keys(curr.notes || {}).length === 0 && !curr.chordLabel) {
      curr.chordLabel = label || entry.chord?.name || '';
      curr.notes = notesMap;
    } else {
      nextSteps.push({
        type: 'note',
        duration: tabWriterState.duration,
        chordLabel: label || entry.chord?.name || '',
        notes: notesMap
      });
    }

    const nextState = {
      ...tabWriterState,
      steps: nextSteps,
      cursorIdx: nextSteps.length - 1
    };
    setTabWriterState(nextState);
    try {
      localStorage.setItem(STORAGE_KEY_TAB, JSON.stringify(nextState));
    } catch (e) {}
    showToast(`Added ${label || 'Grip'} to Tab Writer!`);
  };

  // Stamp any grip from Chords, Scales, Grip Lab, or MIDI Converter directly into Chart Writer
  const handleStampGripToChart = (entry: GripCandidate, label?: string) => {
    try {
      const raw = localStorage.getItem('pedalgogue_nns_chart_v2');
      const parsed = raw ? JSON.parse(raw) : null;
      if (parsed && Array.isArray(parsed.rows) && parsed.rows.length > 0) {
        const keyPC = Note.pitchClassFromName(parsed.keyRoot || rootNote);
        const degMap: Record<number, string> = {
          0: '1', 1: 'b2', 2: '2', 3: 'b3', 4: '3', 5: '4',
          6: '#4', 7: '5', 8: 'b6', 9: '6', 10: 'b7', 11: '7'
        };
        const qualMap: Record<string, string> = {
          M: '', m: '-', dom7: '7', M7: 'Δ', m7: '-7', '6': '6', m6: '-6',
          dom9: '9', maj9: 'Δ9', m9: '-9', m7b5: 'ø', dim7: '°7', aug: '+'
        };
        const chObj = entry.chord;
        let deg = '1';
        let qual = '';
        if (chObj) {
          const rPC = Note.pitchClassFromName(chObj.rootName);
          const rel = (((rPC - keyPC) % 12) + 12) % 12;
          deg = degMap[rel] || '1';
          qual = qualMap[chObj.type] !== undefined ? qualMap[chObj.type] : '';
        }

        const stampedGrip = {
          fret: entry.fret,
          isSlant: Boolean(entry.isSlant),
          mechList: entry.mechList || [],
          mechLabel: entry.mechLabel || 'Open',
          strings: entry.strings || [],
          stringFrets: entry.stringFrets,
          notesSummary: `F${entry.fret} (${entry.mechLabel || 'Open'})`,
          customLabel: label || chObj?.name || `F${entry.fret} ${entry.mechLabel || 'Open'}`
        };

        // Find first measure without a stampedGrip, or fallback to first measure of first row
        let stamped = false;
        for (const r of parsed.rows) {
          for (const m of r.measures || []) {
            if (!m.stampedGrip) {
              m.stampedGrip = stampedGrip;
              if (chObj && m.chords?.[0]) {
                m.chords[0].degree = deg;
                m.chords[0].quality = qual;
              }
              stamped = true;
              break;
            }
          }
          if (stamped) break;
        }
        if (!stamped && parsed.rows[0]?.measures?.[0]) {
          parsed.rows[0].measures[0].stampedGrip = stampedGrip;
        }
        localStorage.setItem('pedalgogue_nns_chart_v2', JSON.stringify(parsed));
      }
    } catch (e) {}
    setActiveMode('nnschart');
    showToast(`Stamped ${label || `Fret ${entry.fret} (${entry.mechLabel})`} to Chart Writer!`);
  };

  // Strum scale run
  const handlePlayHarmonizedPathway = (steps: any[], scaleObj: Scale) => {
    steps.forEach((st, idx) => {
      setTimeout(() => {
        const act: Record<string, boolean> = {};
        (st.mechList || []).forEach((m: string) => { act[m] = true; });
        psg.applyActuatedState(act);
        setHighlightedFret(st.fret);
        (st.cellNotes || []).forEach((c: any) => {
          if (c.data?.note) {
            soundEngine.playNote(c.data.note, {
              startNote: c.data.openFretNote,
              duration: 0.65,
              stringIdx: c.sIdx,
              fret: st.fret
            });
          }
        });
      }, idx * 480);
    });
  };

  // Progression Playback Loop with immediate Step 0 audition & AudioContext startup
  React.useEffect(() => {
    if (!progPlaying) {
      setProgActiveStepIdx(-1);
      return;
    }

    let isMounted = true;
    let timer: any = null;
    const intervalMs = Math.round((60 / Math.max(40, Math.min(220, progBpm))) * 2 * 1000);

    soundEngine.ensureRunning().then(() => {
      if (!isMounted) return;
      setProgActiveStepIdx(0);
      let stepIdx = 1;

      timer = setInterval(() => {
        if (!isMounted) return;
        if (stepIdx >= progressionSlots.length) {
          if (progLoop) {
            stepIdx = 0;
          } else {
            setProgPlaying(false);
            setProgActiveStepIdx(-1);
            clearInterval(timer);
            return;
          }
        }
        setProgActiveStepIdx(stepIdx);
        stepIdx++;
      }, intervalMs);
    });

    return () => {
      isMounted = false;
      if (timer) clearInterval(timer);
    };
  }, [progPlaying, progLoop, progBpm, progressionSlots]);

  // Tab Playback Loop with Guaranteed AudioContext startup & synchronization
  React.useEffect(() => {
    if (!isTabPlaying) {
      setTabWriterState(prev => (prev.playingIdx !== -1 ? { ...prev, playingIdx: -1 } : prev));
      return;
    }

    let isMounted = true;
    let timerId: any = null;

    soundEngine.ensureRunning().then(() => {
      if (!isMounted) return;
      let idx = 0;
      const steps = tabWriterState.steps;
      const secPerBeat = 60 / tabWriterState.bpm;
      const useRhythm = Boolean(tabWriterState.rhythmEnabled);

      const playNext = () => {
        if (!isMounted) return;
        // Advance over barlines and hidden rests
        while (
          idx < steps.length &&
          (steps[idx].type === 'bar' || (!useRhythm && steps[idx].type === 'rest'))
        ) {
          idx++;
        }
        if (idx >= steps.length) {
          setIsTabPlaying(false);
          setTabWriterState(prev => ({ ...prev, playingIdx: -1 }));
          return;
        }

        const currentIdx = idx;
        const st = steps[currentIdx];

        // Simultaneously set visual highlight and trigger audio for currentIdx
        setTabWriterState(prev => ({ ...prev, playingIdx: currentIdx, cursorIdx: currentIdx }));

        if (st.type === 'note' && st.notes && Object.keys(st.notes).length > 0) {
          Object.entries(st.notes).forEach(([sKey, nInfo]) => {
            const sIdx = parseInt(sKey, 10);
            const soundingMidi = getTabNoteSoundingMidi(psg, sIdx, nInfo.fret, nInfo.mechs);
            soundEngine.playNote(new Note(soundingMidi), {
              stringIdx: sIdx,
              fret: nInfo.fret,
              duration: 1.1
            });
          });
        }

        const durBeats = useRhythm
          ? (st.duration === 'w' ? 4 : st.duration === 'h' ? 2 : st.duration === '8' ? 0.5 : st.duration === '16' ? 0.25 : 1) *
            (st.dotted ? 1.5 : 1) *
            (st.triplet ? (2 / 3) : 1)
          : 1;
        const waitMs = Math.max(120, Math.round(durBeats * secPerBeat * 1000));
        idx++;
        timerId = setTimeout(playNext, waitMs);
      };

      playNext();
    });

    return () => {
      isMounted = false;
      if (timerId) clearTimeout(timerId);
    };
  }, [isTabPlaying, tabWriterState.bpm, tabWriterState.steps, tabWriterState.rhythmEnabled]);

  // Share Link generator
  const handleShareLink = () => {
    try {
      const payload = {
        v: 3,
        n: currentNeck,
        m: activeMode,
        r: rootNote,
        ct: chordType,
        st: scaleType,
        bf: bassFilter,
        sl: includeSlants,
        hf: highlightedFret,
        pk: selectedPresetKeys,
        c6: copedentMap.c6,
        e9: copedentMap.e9,
        u12: copedentMap.u12,
        act: psg.actuated,
        ga: selectedGripStrings,
        pr: progressionSlots,
        tw: {
          title: tabWriterState.title,
          bpm: tabWriterState.bpm,
          timeSig: tabWriterState.timeSig,
          steps: tabWriterState.steps
        }
      };
      const jsonStr = JSON.stringify(payload);
      const b64 = btoa(unescape(encodeURIComponent(jsonStr)));
      const baseUrl = window.location.href.split('#')[0];
      const fullUrl = `${baseUrl}#studio=${b64}`;
      try { window.history.replaceState(null, '', `#studio=${b64}`); } catch (e) {}

      navigator.clipboard?.writeText(fullUrl).then(() => {
        showToast('🔗 Copied Shareable Studio Link to Clipboard!');
      }).catch(() => {
        showToast('Link created in address bar!');
      });
    } catch (e) {
      showToast('Could not encode share link');
    }
  };

  // Restore State from Hash on Mount
  React.useEffect(() => {
    try {
      const hash = window.location.hash || '';
      if (!hash.startsWith('#studio=')) return;
      const b64 = hash.slice(8);
      const jsonStr = decodeURIComponent(escape(atob(b64)));
      const data = JSON.parse(jsonStr);
      if (!data) return;

      if (data.c6 && data.e9 && data.u12) {
        setCopedentMap({ c6: data.c6, e9: data.e9, u12: data.u12 });
      }
      if (data.n) setCurrentNeck(data.n);
      if (data.m) setActiveMode(data.m);
      if (data.r) setRootNote(data.r);
      if (data.ct) setChordType(data.ct);
      if (data.st) setScaleType(data.st);
      if (data.bf) setBassFilter(data.bf);
      if (typeof data.sl === 'boolean') setIncludeSlants(data.sl);
      if (typeof data.hf === 'number') setHighlightedFret(data.hf);
      if (data.ga) setSelectedGripStrings(data.ga);
      if (Array.isArray(data.pr)) setProgressionSlots(data.pr);
      if (data.tw && Array.isArray(data.tw.steps)) {
        setTabWriterState(prev => ({
          ...prev,
          title: data.tw.title || prev.title,
          bpm: data.tw.bpm || prev.bpm,
          timeSig: data.tw.timeSig || prev.timeSig,
          steps: data.tw.steps
        }));
      }
      showToast('Restored shared Pedal Steel state from link!');
    } catch (e) {}
  }, []);

  const activeChord = new Chord(rootNote, chordType, bassFilter);
  const activeScale = new Scale(rootNote, scaleType);
  const activeMusicalObj = activeMode === 'scale' ? activeScale : activeChord;
  const activeMechsList = Object.keys(psg.actuated).filter(m => psg.actuated[m]);
  const engagedMechsLabel = activeMechsList.length > 0 ? activeMechsList.join(' + ') : 'Open';
  const currentPresetLabel = COPEDENT_PRESETS[selectedPresetKeys[currentNeck]]?.label || 'Custom Copedent';

  const handleWorkstationModeChange = (mode: WorkstationMode) => {
    soundEngine.stopAllVoices();
    setIsTabPlaying(false);
    setProgPlaying(false);
    if (mode === 'quiz') {
      setLiveAudioText('');
    }
    setActiveMode(mode);
    if (mode !== 'scale') setHighlightedPocketFrets([]);
    // Auto-populate Grip Lab with core strings 3,4,5,6 if empty so user immediately sees live voicing anatomy
    if (mode === 'gripanalyzer' && Object.keys(selectedGripStrings).length === 0) {
      setSelectedGripStrings({
        2: highlightedFret,
        3: highlightedFret,
        4: highlightedFret,
        5: highlightedFret
      });
    }
    // Auto-compact 3-Bay Console in Bar Optimizer, NNS Charts, Tab Score, and Picking Drills
    if (mode === 'progression' || mode === 'nnschart' || mode === 'tabwriter' || mode === 'righthand') {
      setIsConsoleCompact(true);
    } else if (mode === 'chord' || mode === 'scale') {
      setIsConsoleCompact(false);
    }
  };

  const modeWorkflowGuides: Record<WorkstationMode, { title: string; guide: string }> = {
    chord: {
      title: 'Chords & Voicings Explorer (53 Copedents)',
      guide: 'Select a Root & Quality in Bay 1 (or use the Nashville 1–7 Explorer Ribbon), engage animated pedals/levers in Bay 2, and click any voicing card to latch and audition.'
    },
    scale: {
      title: 'Scales, 5-Fret Pockets & Harmonized Pairs',
      guide: 'Choose from 25 Scales/Modes and switch between stationary 5-Fret Scale Pockets and horizontal Harmonized String Pairs with sister-pair roadmaps.'
    },
    gripanalyzer: {
      title: 'Streamlined Grip & Voicing Lab',
      guide: 'Click notes on the fretboard while engaging pedals/levers to inspect your compact vertical grip slice, exact chord symbol, inversion, and rootless matches.'
    },
    progression: {
      title: 'Progression Lab & Cadence Assistant',
      guide: 'Click any chord card in the progression slots to focus that step, inspect the Optimal Voice-Leading Path, and expand the Functional Harmony Cadence Assistant directly below.'
    },
    nnschart: {
      title: 'Chart Writer — NNS, Library & Staff Stamping',
      guide: 'Start a New/Clear Chart, save/import/export JSON charts in your Local Library, stamp Treble/Bass/Grand Staff melodies (F6), and print in high-contrast Paper Mode.'
    },
    tabwriter: {
      title: 'Bi-Directional Grand Staff & Tab Composer',
      guide: 'Click notes on the Fretboard OR directly on the engraved Treble/Bass/Grand Staff to auto-solve pedal steel tablature, beam rhythms, and export Grand Staff sheet music.'
    },
    righthand: {
      title: 'Right-Hand Picking Permutation Drills',
      guide: 'Practice 24 4-string and 120 5-string right-hand rolls (T · I · M · R) synced to your active neck, fret, and engaged pedals with metronome auto-advance.'
    },
    quiz: {
      title: 'Complete Ear Trainer & Pedagogical Academy',
      guide: 'Train across 4 Conservatory Ear Worlds (Intervals, Chords, Melodic Contours, NNS Cadences) and 12 cross-mode pedagogical recall drills including Staff-to-Tab sight-reading.'
    }
  };

  return (
    <div id="top" className="min-h-screen text-slate-100 font-sans antialiased pb-28 lg:pb-12">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="no-print fixed bottom-5 right-5 z-50 px-4 py-2 rounded-lg bg-sky-600 text-white text-xs font-bold shadow-lg">
          {toastMessage}
        </div>
      )}

      {/* Top Header & Instrument Telemetry Sub-Bar */}
      <Header
        currentNeck={currentNeck}
        onNeckChange={neck => {
          setCurrentNeck(neck);
          setActiveGripOverride(null);
        }}
        activeMode={activeMode}
        onModeChange={handleWorkstationModeChange}
        tabCount={tabWriterState.steps.filter(s => s.type === 'rest' || Object.keys(s.notes || {}).length > 0).length}
        isMobileMode={isMobileMode}
        onToggleMobileMode={() => {
          const next = !isMobileMode;
          setIsMobileMode(next);
          setMobileFretboardMode(next ? 'pocket' : 'scroll');
          setPedalDockVisible(next);
        }}
        theme={theme}
        onToggleTheme={() => setTheme(theme === 'light' ? 'dark' : 'light')}
        palette={palette}
        onPaletteChange={setPalette}
        markerStyle={markerStyle}
        onMarkerStyleChange={setMarkerStyle}
        isMidiOpen={isMidiOpen}
        onToggleMidi={() => {
          soundEngine.init();
          setIsMidiOpen(!isMidiOpen);
        }}
        hasMidiDevice={false}
        audioEnabled={audioEnabled}
        onToggleAudio={() => setAudioEnabled(!audioEnabled)}
        onTogglePedalDock={() => setPedalDockVisible(!pedalDockVisible)}
        onShareLink={handleShareLink}
        onOpenCopedentStudio={() => setIsCopedentStudioOpen(true)}
        onOpenManual={() => setIsHandbookOpen(true)}
        activeContextLabel={activeMode === 'scale' ? `${activeScale.rootName} ${activeScale.type}` : activeChord.name}
        highlightedFret={highlightedFret}
        engagedMechsLabel={engagedMechsLabel}
        liveAudioText={liveAudioText}
        isConsoleCompact={isConsoleCompact}
        onToggleConsoleCompact={() => setIsConsoleCompact(!isConsoleCompact)}
        presetLabel={currentPresetLabel}
      />

      <main className="max-w-[1640px] mx-auto px-4 sm:px-6 pt-3 space-y-3">
        {/* Contextual Studio Walkthrough & 8-Mode Tutorial Splash Bar */}
        {showTutorialBanner && (
          <div className="console-unit px-4 py-2.5 no-print">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs min-w-0 flex-1">
                <span className="font-console font-bold text-amber-400 whitespace-nowrap shrink-0">
                  {modeWorkflowGuides[activeMode].title}
                </span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <p className="text-slate-300 truncate sm:whitespace-normal">
                  {modeWorkflowGuides[activeMode].guide}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0 font-mono text-xs">
                <button
                  type="button"
                  onClick={() => setShowTourExpanded(!showTourExpanded)}
                  title="Expand or collapse the complete 8-module interactive workstation walkthrough"
                  className="px-2.5 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white font-semibold whitespace-nowrap cursor-pointer"
                >
                  {showTourExpanded ? 'Hide Walkthrough ▲' : '8-Module Walkthrough ▼'}
                </button>
                <button
                  type="button"
                  onClick={() => setIsHandbookOpen(true)}
                  title="Open the full 7-chapter Studio Handbook & Keyboard Shortcuts reference"
                  className="px-2.5 py-1 rounded-md bg-sky-950/70 hover:bg-sky-900 border border-sky-500/40 text-sky-300 hover:text-white font-semibold whitespace-nowrap cursor-pointer"
                >
                  📖 Full Manual
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowTutorialBanner(false);
                    localStorage.setItem(STORAGE_KEY_TUTORIAL, '1');
                  }}
                  title="Hide this tutorial splash bar (can be restored anytime from the Manual)"
                  className="px-2.5 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-slate-200 font-semibold whitespace-nowrap cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </div>

            {showTourExpanded && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-3 mt-2.5 border-t border-slate-800 text-xs text-slate-300">
                <div className="p-2.5 console-well">
                  <strong className="text-sky-400 font-console">01. Chords, Scales &amp; 53 Copedents:</strong> Switch between 53 E9, C6 &amp; U12 artist copedents with animated pedal/lever pitch-bend indicators, 5-Fret Scale Pockets, and Harmonized String Pairs.
                </div>
                <div className="p-2.5 console-well">
                  <strong className="text-emerald-400 font-console">02. Streamlined Grip Lab:</strong> Click notes on the fretboard to inspect a clean vertical grip slice, exact chord symbol, inversion, and rootless matches in any Song Key.
                </div>
                <div className="p-2.5 console-well">
                  <strong className="text-cyan-400 font-console">03. Clickable Progression Lab:</strong> Click any chord slot card to focus that step, compute minimal-bar-travel voice leading, and expand the Functional Harmony Cadence Assistant below.
                </div>
                <div className="p-2.5 console-well">
                  <strong className="text-indigo-400 font-console">04. Chart Writer &amp; Library:</strong> Create New/Blank charts, save/load in Local Library, Import/Export JSON, stamp Treble/Bass/Grand Staff melodies, and print in crisp Paper Mode.
                </div>
                <div className="p-2.5 console-well">
                  <strong className="text-amber-400 font-console">05. Bi-Directional Staff &amp; Tab:</strong> Click notes directly on the Standard/Grand Staff to auto-convert into Pedal Steel Tablature, beam rhythms, and export Grand Staff scores.
                </div>
                <div className="p-2.5 console-well">
                  <strong className="text-orange-400 font-console">06. Right-Hand Picking Drills:</strong> Master 24 4-string and 120 5-string T·I·M·R picking permutations synced to your active fret and engaged pedals.
                </div>
                <div className="p-2.5 console-well">
                  <strong className="text-purple-400 font-console">07. Complete Ear Trainer Academy:</strong> Practice 4 Conservatory Ear Worlds (Intervals, Chords, Melodies, NNS Cadences) plus 12 cross-mode pedagogical recall modules.
                </div>
                <div className="p-2.5 console-well">
                  <strong className="text-rose-400 font-console">08. Modular Drag-Reorderable UI:</strong> Collapse (<code className="text-sky-300">▼/▶</code>) or reorder (<code className="text-sky-300">↑/↓</code> or drag <code className="text-sky-300">⋮⋮</code>) any module across every view to customize your studio layout.
                </div>
              </div>
            )}
          </div>
        )}

        {/* MIDI Converter Drawer */}
        <MidiConverterDrawer
          isOpen={isMidiOpen}
          onClose={() => setIsMidiOpen(false)}
          psg={psg}
          activeMode={activeMode}
          highlightedFret={highlightedFret}
          mutedStrings={mutedStringsMap[currentNeck]}
          includeSlants={includeSlants}
          maxSlantSpan={maxSlantSpan}
          onApplyCandidate={(cand, target) => {
            const act: Record<string, boolean> = {};
            cand.mechList.forEach(m => { act[m] = true; });
            psg.applyActuatedState(act);
            setHighlightedFret(cand.fret);
            setActiveGripOverride(cand);
            setPsg(psg.getCopy());
            soundEngine.strumGrip(cand.notesData || psg.getNotesAt(cand.fret), cand.strings);

            const activeStrMap: Record<number, number> = {};
            (cand.strings || []).forEach((role: any, sIdx: number) => {
              if (role) {
                activeStrMap[sIdx] = (cand.stringFrets && cand.stringFrets[sIdx] !== null)
                  ? cand.stringFrets[sIdx]!
                  : cand.fret;
              }
            });

            if (target === 'tabwriter' || (target === 'auto' && activeMode === 'tabwriter')) {
              handleStampGripToTab(cand);
              setActiveMode('tabwriter');
              showToast(`Stamped Fret ${cand.fret} (${cand.mechLabel}) to Tab Writer!`);
            } else if (target === 'nnschart' || (target === 'auto' && activeMode === 'nnschart')) {
              handleStampGripToChart(cand, cand.chord?.name);
            } else if (target === 'gripanalyzer' || (target === 'auto' && activeMode === 'gripanalyzer')) {
              setSelectedGripStrings(activeStrMap);
              setAnalyzedFret(cand.fret);
              setActiveMode('gripanalyzer');
              showToast(`Routed Fret ${cand.fret} (${cand.mechLabel}) to Grip Lab!`);
            } else {
              setSelectedGripStrings(activeStrMap);
              showToast(`Applied Fret ${cand.fret} (${cand.mechLabel}) to Neck`);
            }
          }}
        />

        {/* Explorer Workspace (When not in full-screen Trainer mode) */}
        {activeMode !== 'quiz' ? (
          <div className="space-y-3">
            {/* Full-Width Interactive Fretboard */}
            <Fretboard
              currentNeck={currentNeck}
              psg={psg}
              activeMode={activeMode}
              musicalObject={activeMusicalObj}
              highlightedFret={highlightedFret}
              highlightedPocketFrets={highlightedPocketFrets}
              activeGripOverride={activeGripOverride}
              selectedStrings={selectedGripStrings}
              mutedStrings={mutedStringsMap[currentNeck]}
              fbView={fbView}
              fbMaxFret={fbMaxFret}
              isMobileMode={isMobileMode}
              mobileFretboardMode={mobileFretboardMode}
              markerStyle={markerStyle}
              onFretClick={f => {
                setHighlightedFret(f);
                setActiveGripOverride(null);
                if (isReverseLookup) setAnalyzedFret(f);
                if (activeMode === 'gripanalyzer') {
                  const keys = Object.keys(selectedGripStrings);
                  if (keys.length > 0) {
                    const minSelected = Math.min(...keys.map(k => selectedGripStrings[parseInt(k, 10)]));
                    const delta = f - minSelected;
                    const next: Record<number, number> = {};
                    keys.forEach(k => {
                      const idx = parseInt(k, 10);
                      next[idx] = Math.max(0, Math.min(24, selectedGripStrings[idx] + delta));
                    });
                    setSelectedGripStrings(next);
                  }
                }
                handleStrumActive(f, null);
              }}
              onCellClick={(s, f, cellD) => {
                setHighlightedFret(f);
                if (isReverseLookup) setAnalyzedFret(f);
                if (cellD.note) {
                  soundEngine.playNote(cellD.note, {
                    startNote: cellD.openFretNote,
                    stringIdx: s,
                    fret: f
                  });
                }
                if (activeMode === 'gripanalyzer') {
                  setSelectedGripStrings(prev => {
                    const next = { ...prev };
                    if (next[s] === f) delete next[s];
                    else next[s] = f;
                    return next;
                  });
                } else if (activeMode === 'tabwriter') {
                  const nextSteps = [...tabWriterState.steps];
                  const currIdx = tabWriterState.cursorIdx;
                  const stickyDur = tabWriterState.duration || 'q';
                  const existingStep = nextSteps[currIdx];
                  const wasEmpty =
                    !existingStep ||
                    (existingStep.type === 'note' && Object.keys(existingStep.notes || {}).length === 0);
                  const curr = {
                    ...(existingStep || {
                      type: 'note' as const,
                      duration: stickyDur,
                      dotted: Boolean(tabWriterState.dotted),
                      triplet: Boolean(tabWriterState.triplet),
                      notes: {}
                    })
                  };
                  if (wasEmpty) {
                    curr.duration = stickyDur;
                    curr.dotted = Boolean(tabWriterState.dotted);
                    curr.triplet = Boolean(tabWriterState.triplet);
                  }
                  const mechs = Object.keys(psg.actuated).filter(m => psg.actuated[m] && psg.pedals[m]?.[s]);
                  const notes = { ...(curr.notes || {}) };

                  if (notes[s] && notes[s].fret === f && tabWriterState.inputMode === 'stack') {
                    delete notes[s];
                  } else {
                    notes[s] = {
                      fret: f,
                      mechs,
                      art: tabWriterState.clickArt,
                      tie: tabWriterState.clickArt === 'tie',
                      midi: cellD.note?.num || getTabNoteSoundingMidi(psg, s, f, mechs)
                    };
                  }
                  curr.notes = notes;
                  nextSteps[currIdx] = curr;

                  let nextIdx = currIdx;
                  if (tabWriterState.inputMode === 'auto') {
                    nextSteps.splice(currIdx + 1, 0, {
                      type: 'note',
                      duration: stickyDur,
                      dotted: Boolean(tabWriterState.dotted),
                      triplet: Boolean(tabWriterState.triplet),
                      notes: {}
                    });
                    nextIdx++;
                  }
                  const formatted = tabWriterState.autoBar
                    ? applyAutoBarlines(
                        nextSteps,
                        nextIdx,
                        tabWriterState.timeSig,
                        true,
                        Boolean(tabWriterState.rhythmEnabled),
                        stickyDur
                      )
                    : { steps: nextSteps, cursorIdx: nextIdx };
                  const nextTabState = {
                    ...tabWriterState,
                    duration: stickyDur,
                    steps: formatted.steps,
                    cursorIdx: formatted.cursorIdx
                  };
                  setTabWriterState(nextTabState);
                  try {
                    localStorage.setItem(STORAGE_KEY_TAB, JSON.stringify(nextTabState));
                  } catch (e) {}
                }
              }}
              onToggleStringMute={s => {
                setMutedStringsMap(prev => {
                  const nextSet = new Set(prev[currentNeck]);
                  if (nextSet.has(s)) nextSet.delete(s);
                  else nextSet.add(s);
                  return { ...prev, [currentNeck]: nextSet };
                });
              }}
              onFbViewChange={setFbView}
              onFbMaxFretChange={setFbMaxFret}
              onMobileFretboardModeChange={setMobileFretboardMode}
              onStrumGrip={handleStrumActive}
              onStampToTab={() => {
                if (activeGripOverride) {
                  handleStampGripToTab(activeGripOverride);
                } else {
                  const notesData = psg.getNotesAt(highlightedFret);
                  handleStampGripToTab({
                    fret: highlightedFret,
                    mechList: Object.keys(psg.actuated).filter(m => psg.actuated[m]),
                    mechLabel: Object.keys(psg.actuated).filter(m => psg.actuated[m]).join(' + ') || 'Open',
                    strings: notesData.map((d, i) => (!mutedStringsMap[currentNeck].has(i) && d?.note) ? (activeChord.contains(d) || 'R') : 0),
                    stringFrets: Array(psg.notes.length).fill(highlightedFret),
                    bassStringIdx: 0,
                    notesData
                  });
                }
              }}
              liveAudioText={liveAudioText}
              isCollapsed={isFretboardCollapsed}
              onToggleCollapsed={() => setIsFretboardCollapsed(prev => !prev)}
            />

            {/* 3-Bay Hardware Console */}
            <ThreeBayConsole
              currentNeck={currentNeck}
              psg={psg}
              activeMode={activeMode}
              rootNote={rootNote}
              onRootNoteChange={r => {
                setRootNote(r);
                setActiveGripOverride(null);
              }}
              chordType={chordType}
              onChordTypeChange={t => {
                setChordType(t);
                setActiveGripOverride(null);
              }}
              scaleType={scaleType}
              onScaleTypeChange={st => {
                setScaleType(st);
                setHighlightedPocketFrets([]);
              }}
              scaleView={scaleView}
              onScaleViewChange={v => {
                setScaleView(v);
                setHighlightedPocketFrets([]);
              }}
              harmonizedStrings={harmonizedStrings}
              onHarmonizedStringsChange={setHarmonizedStrings}
              bassFilter={bassFilter}
              onBassFilterChange={b => {
                setBassFilter(b);
                setActiveGripOverride(null);
              }}
              includeSlants={includeSlants}
              onToggleSlants={sl => {
                setIncludeSlants(sl);
                setActiveGripOverride(null);
              }}
              maxSlantSpan={maxSlantSpan}
              onMaxSlantSpanChange={setMaxSlantSpan}
              isReverseLookup={isReverseLookup}
              onToggleReverseLookup={() => setIsReverseLookup(!isReverseLookup)}
              activePresetKey={selectedPresetKeys[currentNeck]}
              onSelectPresetKey={pk => {
                setSelectedPresetKeys(prev => ({ ...prev, [currentNeck]: pk }));
                const preset = COPEDENT_PRESETS[pk];
                if (preset) {
                  setCopedentMap(prev => ({ ...prev, [currentNeck]: JSON.parse(JSON.stringify(preset.data)) }));
                  showToast(`Loaded ${preset.label}`);
                }
              }}
              onPedalToggle={mech => {
                psg.pedalToggle(mech);
                setActiveGripOverride(null);
                // force rerender
                setPsg(psg.getCopy());
              }}
              onReleaseAllMechs={() => {
                psg.resetStrings();
                setActiveGripOverride(null);
                setPsg(psg.getCopy());
              }}
              bendGlissando={bendGlissando}
              onToggleGlissando={() => setBendGlissando(!bendGlissando)}
              useJustIntonation={useJustIntonation}
              onToggleJustIntonation={() => setUseJustIntonation(!useJustIntonation)}
              isMobileMode={isMobileMode}
              mobileActiveBay={mobileActiveBay}
              onMobileActiveBayChange={setMobileActiveBay}
              activeToneTypes={activeMusicalObj.getAllToneTypes()}
              activeChordSymbol={activeChord.name}
              isConsoleCompact={isConsoleCompact}
              onToggleConsoleCompact={() => setIsConsoleCompact(!isConsoleCompact)}
              highlightedFret={highlightedFret}
            />

            {/* Active Mode Workbench */}
            <div>
              {activeMode === 'chord' || activeMode === 'scale' ? (
                <ChordsAndScalesView
                  currentNeck={currentNeck}
                  psg={psg}
                  activeMode={activeMode}
                  rootNote={rootNote}
                  chordType={chordType}
                  bassFilter={bassFilter}
                  grabFilter={grabFilter}
                  onGrabFilterChange={setGrabFilter}
                  scaleType={scaleType}
                  scaleView={scaleView}
                  harmonizedStrings={harmonizedStrings}
                  isReverseLookup={isReverseLookup}
                  analyzedFret={analyzedFret}
                  highlightedFret={highlightedFret}
                  includeSlants={includeSlants}
                  maxSlantSpan={maxSlantSpan}
                  mutedStrings={mutedStringsMap[currentNeck]}
                  activeGripOverride={activeGripOverride}
                  markerStyle={markerStyle}
                  onSelectRootAndQuality={(nextRoot, nextType) => {
                    setRootNote(nextRoot);
                    setChordType(nextType);
                  }}
                  onSelectGrip={g => {
                    const act: Record<string, boolean> = {};
                    (g.mechList || []).forEach(m => { act[m] = true; });
                    psg.applyActuatedState(act);
                    setHighlightedFret(g.fret);
                    setHighlightedPocketFrets([]);
                    setActiveGripOverride(g);
                    soundEngine.strumGrip(g.notesData || psg.getNotesAt(g.fret), g.strings);
                    setPsg(psg.getCopy());
                  }}
                  onSelectScalePocket={(fret, validFrets, mechList, scaleObj) => {
                    const act: Record<string, boolean> = {};
                    mechList.forEach(m => { act[m] = true; });
                    psg.applyActuatedState(act);
                    setHighlightedFret(fret);
                    setHighlightedPocketFrets(validFrets);
                    setActiveGripOverride(null);
                    setPsg(psg.getCopy());

                    const scaleNotes: any[] = [];
                    const seenMidi = new Set<number>();
                    validFrets.forEach(f => {
                      psg.getNotesAt(f).forEach(d => {
                        if (d?.note && scaleObj.contains(d) && !seenMidi.has(d.note.num)) {
                          seenMidi.add(d.note.num);
                          scaleNotes.push(d.note);
                        }
                      });
                    });
                    scaleNotes.sort((a, b) => a.num - b.num);
                    scaleNotes.slice(0, 8).forEach((n, idx) => {
                      soundEngine.playNote(n, { delay: idx * 0.16, duration: 0.65 });
                    });
                  }}
                  onStampGripToTab={handleStampGripToTab}
                  onStampGripToChart={handleStampGripToChart}
                  onPlayHarmonizedPathway={handlePlayHarmonizedPathway}
                />
              ) : activeMode === 'gripanalyzer' ? (
                <GripLabView
                  psg={psg}
                  selectedStrings={selectedGripStrings}
                  onSelectStrings={setSelectedGripStrings}
                  highlightedFret={highlightedFret}
                  onFretChange={setHighlightedFret}
                  activeLensChord={activeLensChord}
                  onSelectLensChord={setActiveLensChord}
                  onStampGripToTab={handleStampGripToTab}
                  onStampGripToChart={handleStampGripToChart}
                />
              ) : activeMode === 'progression' ? (
                <SequencerView
                  psg={psg}
                  rootKey={rootNote}
                  slots={progressionSlots}
                  onSlotsChange={setProgressionSlots}
                  anchorZone={progAnchorZone}
                  onAnchorZoneChange={setProgAnchorZone}
                  grabFilter={progGrabFilter}
                  onGrabFilterChange={setProgGrabFilter}
                  exportTies={progExportTies}
                  onExportTiesChange={setProgExportTies}
                  bpm={progBpm}
                  onBpmChange={setProgBpm}
                  loop={progLoop}
                  onLoopChange={setProgLoop}
                  highlightedFret={highlightedFret}
                  activeStepIdx={progActiveStepIdx}
                  isPlaying={progPlaying}
                  markerStyle={markerStyle}
                  onTogglePlay={() => setProgPlaying(!progPlaying)}
                  onStampGripToTab={handleStampGripToTab}
                  onStampGripToChart={handleStampGripToChart}
                  onExportToTab={path => {
                    const nextSteps: TabStep[] = [];
                    path.forEach((entry, idx) => {
                      const notesMap: Record<number, any> = {};
                      (entry.strings || []).forEach((role, sIdx) => {
                        if (!role) return;
                        const fretForStr = (entry.stringFrets && entry.stringFrets[sIdx] !== null)
                          ? entry.stringFrets[sIdx]!
                          : entry.fret;
                        const mechs = (entry.mechList || []).filter(m => psg.pedals[m]?.[sIdx]);
                        const d = entry.notesData?.[sIdx] || psg.getNoteAt(sIdx, fretForStr);
                        notesMap[sIdx] = {
                          fret: fretForStr,
                          mechs,
                          art: 'pluck',
                          tie: false,
                          midi: d?.note?.num || 60
                        };
                      });
                      nextSteps.push({
                        type: 'note',
                        duration: 'q',
                        chordLabel: entry.chord?.name || `Step ${idx + 1}`,
                        notes: notesMap
                      });
                    });
                    const formatted = tabWriterState.autoBar
                      ? applyAutoBarlines(nextSteps, nextSteps.length - 1, tabWriterState.timeSig, true, Boolean(tabWriterState.rhythmEnabled))
                      : { steps: nextSteps, cursorIdx: nextSteps.length - 1 };
                    const nextState = {
                      ...tabWriterState,
                      steps: formatted.steps,
                      cursorIdx: 0
                    };
                    setTabWriterState(nextState);
                    try {
                      localStorage.setItem(STORAGE_KEY_TAB, JSON.stringify(nextState));
                    } catch (e) {}
                    setActiveMode('tabwriter');
                    showToast('Exported voice-led progression to Tab Writer!');
                  }}
                  onExportToChart={path => {
                    const keyPC = Note.pitchClassFromName(rootNote);
                    const degMap: Record<number, string> = {
                      0: '1', 1: 'b2', 2: '2', 3: 'b3', 4: '3', 5: '4',
                      6: '#4', 7: '5', 8: 'b6', 9: '6', 10: 'b7', 11: '7'
                    };
                    const qualMap: Record<string, string> = {
                      M: '', m: '-', dom7: '7', M7: 'Δ', m7: '-7', '6': '6', m6: '-6',
                      dom9: '9', maj9: 'Δ9', m9: '-9', m7b5: 'ø', dim7: '°7', aug: '+'
                    };
                    const measures = path.map((entry, idx) => {
                      const slot = progressionSlots[idx] || { root: rootNote, type: 'M', bass: 'any' };
                      const rootPC = Note.pitchClassFromName(slot.root);
                      const rel = ((rootPC - keyPC) % 12 + 12) % 12;
                      const deg = degMap[rel] || '1';
                      const qual = qualMap[slot.type] !== undefined ? qualMap[slot.type] : slot.type;
                      return {
                        id: `m_prog_${Date.now()}_${idx}`,
                        chords: [
                          {
                            id: `c_prog_${Date.now()}_${idx}`,
                            degree: deg,
                            quality: qual
                          }
                        ],
                        stampedGrip: {
                          fret: entry.fret,
                          mechList: entry.mechList || [],
                          mechLabel: entry.mechLabel || 'Open',
                          strings: entry.strings || [],
                          stringFrets: entry.stringFrets,
                          notesSummary: `F${entry.fret} (${entry.mechLabel})`,
                          customLabel: entry.chord?.name || `${deg}${qual}`
                        }
                      };
                    });

                    const rows = [];
                    for (let i = 0; i < measures.length; i += 4) {
                      rows.push({
                        id: `row_prog_${Date.now()}_${i}`,
                        sectionBadge: i === 0 ? 'V' : '',
                        sectionUnderline: i === 0,
                        rightMarginCue: i === 0 ? 'Voice-Led Path' : '',
                        measures: measures.slice(i, i + 4)
                      });
                    }

                    const chartDoc = {
                      id: `chart_prog_${Date.now()}`,
                      title: 'Progression Lab Voice-Led Chart',
                      subtitle: `Optimized Bar-Travel Path in Key of (${rootNote})`,
                      keyRoot: rootNote,
                      timeSig: '4/4',
                      bpm: progBpm,
                      feelText: 'Voice-Led Steel Arrangement',
                      referenceSong: 'Generated from Progression Lab',
                      pickupBoxText: '"1 2 3 4" Steel Lead-In',
                      rows
                    };

                    try {
                      localStorage.setItem('pedalgogue_nns_chart_v2', JSON.stringify(chartDoc));
                    } catch (e) {}
                    setActiveMode('nnschart');
                    showToast('Sent voice-led progression & grips to Chart Writer!');
                  }}
                  onSelectGrip={g => {
                    const act: Record<string, boolean> = {};
                    (g.mechList || []).forEach(m => { act[m] = true; });
                    psg.applyActuatedState(act);
                    setHighlightedFret(g.fret);
                    setActiveGripOverride(g);
                    soundEngine.strumGrip(g.notesData || psg.getNotesAt(g.fret), g.strings);
                    setPsg(psg.getCopy());
                  }}
                />
              ) : activeMode === 'nnschart' ? (
                <NnsChartWriterView
                  psg={psg}
                  currentNeck={currentNeck}
                  highlightedFret={highlightedFret}
                  activeGripOverride={activeGripOverride}
                  tabSteps={tabWriterState.steps}
                  onStampGripToChart={g => {
                    handleStampGripToTab(g);
                  }}
                  onSendToTabWriter={(steps, title, bpm) => {
                    const nextTab = {
                      ...tabWriterState,
                      steps,
                      cursorIdx: 0,
                      title: title || tabWriterState.title,
                      bpm: bpm || tabWriterState.bpm
                    };
                    setTabWriterState(nextTab);
                    try {
                      localStorage.setItem(STORAGE_KEY_TAB, JSON.stringify(nextTab));
                    } catch (e) {}
                    setActiveMode('tabwriter');
                    showToast('Exported Nashville Chart to Tab Writer!');
                  }}
                  onSendToProgressionLab={(slots, keyRoot, bpm) => {
                    setProgressionSlots(slots);
                    setRootNote(keyRoot);
                    setProgBpm(bpm);
                    setActiveMode('progression');
                    showToast('Sent Nashville Chart to Progression Lab!');
                  }}
                  onSelectGripOnNeck={g => {
                    const act: Record<string, boolean> = {};
                    (g.mechList || []).forEach(m => {
                      act[m] = true;
                    });
                    psg.applyActuatedState(act);
                    setHighlightedFret(g.fret);
                    setActiveGripOverride(g);
                    setPsg(psg.getCopy());
                  }}
                />
              ) : activeMode === 'tabwriter' ? (
                <TabScoreView
                  psg={psg}
                  tabState={tabWriterState}
                  globalRootNote={rootNote}
                  onGlobalRootNoteChange={nextRoot => setRootNote(nextRoot)}
                  onTabStateChange={next => {
                    setTabWriterState(next);
                    try {
                      localStorage.setItem(STORAGE_KEY_TAB, JSON.stringify(next));
                    } catch (e) {}
                  }}
                  isPlaying={isTabPlaying}
                  onTogglePlay={() => {
                    soundEngine.init();
                    setIsTabPlaying(!isTabPlaying);
                  }}
                  onOpenPrintModal={() => setIsPrintModalOpen(true)}
                  onShareScore={handleShareLink}
                  onStepClick={idx => {
                    setTabWriterState(prev => ({ ...prev, cursorIdx: idx }));
                    const st = tabWriterState.steps[idx];
                    if (st?.type === 'note') {
                      Object.entries(st.notes || {}).forEach(([sKey, n]) => {
                        const sIdx = parseInt(sKey, 10);
                        const soundingMidi = getTabNoteSoundingMidi(psg, sIdx, n.fret, n.mechs);
                        soundEngine.playNote(new Note(soundingMidi), { stringIdx: sIdx, fret: n.fret });
                      });
                    }
                  }}
                  onExportMidi={() => {
                    exportTabToMidiFile(tabWriterState.steps, tabWriterState.bpm, tabWriterState.title);
                    showToast('Downloaded MIDI file (.mid)!');
                  }}
                  onSendToChart={payload => {
                    const stepsToStamp =
                      payload?.steps && payload.steps.length > 0
                        ? payload.steps
                        : tabWriterState.steps;
                    const stampLabel =
                      payload?.label || tabWriterState.title || 'Stamped Tab Lick';
                    const targetSpec = payload?.targetSpec || 'auto';

                    try {
                      const raw = localStorage.getItem('pedalgogue_nns_chart_v2');
                      const parsed = raw
                        ? JSON.parse(raw)
                        : JSON.parse(JSON.stringify(DEFAULT_CHART));
                      if (parsed && Array.isArray(parsed.rows) && parsed.rows.length > 0) {
                        if (targetSpec.startsWith('meas:')) {
                          const parts = targetSpec.split(':');
                          const rIdx = parseInt(parts[1] || '0', 10);
                          const mIdx = parseInt(parts[2] || '0', 10);
                          if (parsed.rows[rIdx]?.measures?.[mIdx]) {
                            parsed.rows[rIdx].measures[mIdx].stampedTabSteps = JSON.parse(
                              JSON.stringify(stepsToStamp)
                            );
                            parsed.rows[rIdx].measures[mIdx].stampedTabLabel = stampLabel;
                          }
                        } else if (targetSpec.startsWith('row:')) {
                          const parts = targetSpec.split(':');
                          const rIdx = parseInt(parts[1] || '0', 10);
                          if (parsed.rows[rIdx]) {
                            parsed.rows[rIdx].stampedTabSteps = JSON.parse(
                              JSON.stringify(stepsToStamp)
                            );
                            parsed.rows[rIdx].stampedTabLabel = stampLabel;
                          }
                        } else {
                          // Auto target: stamp into row 0 and measure 0
                          parsed.rows[0].stampedTabSteps = JSON.parse(
                            JSON.stringify(stepsToStamp)
                          );
                          parsed.rows[0].stampedTabLabel = stampLabel;
                          if (parsed.rows[0].measures?.[0]) {
                            parsed.rows[0].measures[0].stampedTabSteps = JSON.parse(
                              JSON.stringify(stepsToStamp)
                            );
                            parsed.rows[0].measures[0].stampedTabLabel = stampLabel;
                          }
                        }
                        localStorage.setItem('pedalgogue_nns_chart_v2', JSON.stringify(parsed));
                      }
                    } catch (e) {}
                    setActiveMode('nnschart');
                    showToast(`Stamped "${stampLabel}" (${stepsToStamp.length} steps) into Chart Writer!`);
                  }}
                />
              ) : activeMode === 'righthand' ? (
                <PickingDrillsView
                  psg={psg}
                  highlightedFret={highlightedFret}
                  theme={theme}
                  onAuditionExercise={ex => {
                    const notesAtFret = psg.getNotesAt(highlightedFret);
                    ex.permutation.forEach((strNum, idx) => {
                      const sIdx = strNum - 1;
                      const d = notesAtFret[sIdx];
                      if (d?.note) {
                        soundEngine.playNote(d.note, {
                          startNote: d.openFretNote,
                          delay: idx * 0.16,
                          duration: 0.35,
                          stringIdx: sIdx,
                          fret: highlightedFret
                        });
                      }
                    });
                  }}
                  onStampExerciseToTab={ex => {
                    const notesAtFret = psg.getNotesAt(highlightedFret);
                    const nextSteps = [...tabWriterState.steps];
                    ex.permutation.forEach((strNum, idx) => {
                      const sIdx = strNum - 1;
                      const d = notesAtFret[sIdx];
                      const finger = ex.fingering?.[idx] || '';
                      nextSteps.push({
                        type: 'note',
                        duration: '8',
                        chordLabel: idx === 0 ? `Perm #${ex.exerciseNumber}` : finger,
                        notes: {
                          [sIdx]: {
                            fret: highlightedFret,
                            mechs: Object.keys(psg.actuated).filter(m => psg.actuated[m] && psg.pedals[m]?.[sIdx]),
                            art: 'pluck',
                            tie: false,
                            midi: d?.note?.num || 60
                          }
                        }
                      });
                    });
                    nextSteps.push({ type: 'bar' });
                    setTabWriterState({ ...tabWriterState, steps: nextSteps, cursorIdx: nextSteps.length - 1 });
                    showToast(`Stamped Permutation #${ex.exerciseNumber} to Tab!`);
                  }}
                  onPlayMetronomeTick={() => soundEngine.playMetronomeClick()}
                />
              ) : null}
            </div>
          </div>
        ) : (
          /* Trainer & Quiz Mode */
          <TrainerQuizView
            currentNeck={currentNeck}
            psg={psg}
            onAuditionNote={handleTrainerAuditionNote}
            onStrumGrip={handleTrainerStrumGrip}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="max-w-[1560px] mx-auto px-3 sm:px-6 mt-10 pt-6 pb-6 border-t border-slate-800/80 text-center text-xs text-slate-400">
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-6">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="suit-motif-badge scale-90 select-none" aria-hidden="true">
              <span className="text-rose-500 font-black text-center">♥</span>
              <span className="text-amber-100 font-black text-center">♠</span>
              <span className="text-emerald-400 font-black text-center">♣</span>
              <span className="text-rose-500 font-black text-center">♦</span>
            </span>
            <span
              className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700/80 font-mono font-bold text-amber-300 text-[11px]"
              title="Pedalgogue Release Version v.1.0"
            >
              v.1.0
            </span>
            <span className="text-slate-600">•</span>
            <span>© 2026 Mick Holdsworth. All rights reserved.</span>
            <span className="text-slate-600">•</span>
            <button
              type="button"
              onClick={() => setIsTermsOpen(true)}
              title="View Pedalgogue Terms of Use & Proprietary Notice"
              className="text-amber-400 underline font-semibold cursor-pointer"
            >
              Terms of Use
            </button>
          </div>
          <a
            href="https://buymeacoffee.com/mickholdsworth"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center rounded-lg transition-transform hover:-translate-y-0.5"
            aria-label="Support the project on Buy Me a Coffee"
          >
            <img
              src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png"
              alt="Buy Me A Coffee"
              style={{ height: '40px', width: 'auto', borderRadius: '8px' }}
            />
          </a>
        </div>
      </footer>

      {/* Mobile Pedal Dock */}
      {pedalDockVisible && (
        <MobilePedalDock
          currentNeck={currentNeck}
          onNeckChange={setCurrentNeck}
          psg={psg}
          highlightedFret={highlightedFret}
          onFretNudge={delta => {
            const next = Math.max(0, Math.min(24, highlightedFret + delta));
            setHighlightedFret(next);
            setActiveGripOverride(null);
            if (isReverseLookup) setAnalyzedFret(next);
            handleStrumActive(next, null);
          }}
          onPedalToggle={m => {
            psg.pedalToggle(m);
            setActiveGripOverride(null);
            setPsg(psg.getCopy());
          }}
          onReleaseAllMechs={() => {
            psg.resetStrings();
            setActiveGripOverride(null);
            setPsg(psg.getCopy());
          }}
          onStrum={handleStrumActive}
          onStamp={() => {
            if (activeGripOverride) handleStampGripToTab(activeGripOverride);
            else handleStrumActive();
          }}
          activeMode={activeMode}
          onModeChange={setActiveMode}
          onClose={() => setPedalDockVisible(false)}
        />
      )}

      {/* Modals */}
      <CopedentStudioModal
        isOpen={isCopedentStudioOpen}
        onClose={() => setIsCopedentStudioOpen(false)}
        neck={currentNeck}
        copedentData={copedentMap[currentNeck]}
        onSaveCopedent={(n, d) => {
          setCopedentMap(prev => ({ ...prev, [n]: d }));
          try {
            const key = n === 'c6' ? STORAGE_KEY_C6 : n === 'u12' ? STORAGE_KEY_U12 : STORAGE_KEY_E9;
            localStorage.setItem(key, JSON.stringify(d));
          } catch (e) {}
        }}
        onResetCopedent={n => {
          const fallback = n === 'c6' ? DEFAULT_C6_COPEDENT : n === 'u12' ? DEFAULT_U12_COPEDENT : DEFAULT_E9_COPEDENT;
          setCopedentMap(prev => ({ ...prev, [n]: JSON.parse(JSON.stringify(fallback)) }));
          try {
            const key = n === 'c6' ? STORAGE_KEY_C6 : n === 'u12' ? STORAGE_KEY_U12 : STORAGE_KEY_E9;
            localStorage.removeItem(key);
          } catch (e) {}
        }}
      />

      <PrintSheetModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        neck={currentNeck}
        psg={psg}
        tabState={tabWriterState}
      />

      <HandbookModal
        isOpen={isHandbookOpen}
        onClose={() => setIsHandbookOpen(false)}
        onRestoreWelcomeTip={() => {
          localStorage.removeItem(STORAGE_KEY_TUTORIAL);
          setShowTutorialBanner(true);
          setIsHandbookOpen(false);
        }}
      />

      <TermsModal
        isOpen={isTermsOpen}
        onClose={() => setIsTermsOpen(false)}
      />
    </div>
  );
}
