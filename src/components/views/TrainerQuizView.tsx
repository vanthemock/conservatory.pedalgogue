import React from 'react';
import {
  NeckType,
  NoteCellData,
  QuizAttemptRecord,
  QuizFretboardCellBadge,
  QuizQuestion,
  ScoreboardEntry,
  WorkstationMode
} from '../../types/pedalSteel';
import { buildDailyWoodshedPlan } from '../../utils/dailyWoodshedEngine';
import {
  Chord,
  Note,
  PedalSteelGuitar,
  CHROMATIC_SHARP,
  CHROMATIC_FLAT,
  CHROMATIC_SMART,
  getSmartKeySignatureMeta,
  isSmartFlatKey
} from '../../utils/musicTheory';
import {
  soundEngine,
  TIMBRE_PROFILES_META,
  TimbreProfileId,
  AutoRotateTimbreMode,
  SustainMode
} from '../../services/soundEngine';
import { StandardStaffEngraver } from '../StandardStaffEngraver';
import { convertTabStepsToEngravedBeats } from '../../utils/notationEngravingEngine';
import { Check, X, Volume2, SlidersHorizontal, Mic, MicOff, Radio, Timer } from 'lucide-react';
import { validateSameFretVoiceLeadingPivot } from '../../utils/ProceduralQuizEngine';
import { showStudioToast } from '../../utils/studioToast';
import { useStudioActionRegistry } from '../../contexts/StudioContexts';
import { useViewportClampedPopover } from '../../utils/popoverPosition';
import {
  TrainerGripDifficultyLevel,
  TrainerIntervalDifficultyLevel,
  TrainerChordQualityId,
  computeCopedentFingerprint,
  validateGripChordAnswer,
  validateTrainerIntervalAnswer,
  createIntervalRevealMusicalObject,
  createChordRevealMusicalObject,
  createPitchRevealMusicalObject,
  createScaleRevealMusicalObject,
  validateChordInputSubmission,
  validateTrainerSingleNoteAnswer,
  validateStaffSightreadSubmission,
  findAllFretboardPositionsForMidi
} from '../../utils/trainerGripEngine';
import { TrainerChordWheelsDeck } from '../TrainerChordWheelsDeck';
import { TrainerIntervalWheelsDeck } from '../TrainerIntervalWheelsDeck';
import { TrainerNoteWheelsDeck } from '../TrainerNoteWheelsDeck';
import {
  NotationSystemId,
  EarDrillEngineId,
  computeStreakMultiplier,
  evaluateDrillAttemptStars
} from '../../utils/earTrainingCurriculumEngine';
import { TrainerEarModeWorkspace } from '../TrainerEarModeWorkspace';
import { TrainerMasteryBar } from '../TrainerMasteryBar';
import { TrainerSessionSummaryCard } from '../trainer/TrainerSessionSummaryCard';
import {
  TrainerGamificationProfile,
  TrainerTrackId,
  loadGamificationProfile,
  saveGamificationProfile,
  resetGamificationProfile,
  clearTrackWeakSpots,
  getActiveWeakSpots,
  computeQuestionXpGain,
  computeRoundCompletionBonusXp,
  recordPracticeActivityForDate,
  recordConceptAttempt,
  setTrackDailyXpGoal,
  recordTrackStats
} from '../../utils/trainerGamificationEngine';
import { useTrainerMidiInput } from '../../utils/trainerMidiController';
import {
  QuizNeckSyncPayload,
  QuizExternalInteractionHandlers,
  TRAINER_MODULES_META,
  ALL_MODULE_IDS,
  APPLIED_STUDIES_MODULE_IDS,
  FUNCTIONAL_EAR_MODULE_IDS,
  INTERVAL_CATALOG,
  FUNCTIONAL_SCALE_DEGREES,
  FUNCTIONAL_NNS_MOVEMENTS,
  MELODY_OVER_CHORD_VOICINGS,
  TRIAD_INVERSION_CATALOG,
  NNS_16_BAR_STUDIO_PROGRESSION,
  buildCadentialPrimingEvents,
  auditQuizQuestionSanitization,
  buildSessionQuestionQueue,
  findCleanFretboardCellForMidi,
  spliceAppliedQuestionForRetry,
  buildAppliedComparativeAudioEvents
} from '../../utils/trainerAppliedQuestionEngine';

export {
  TRAINER_MODULES_META,
  ALL_MODULE_IDS,
  APPLIED_STUDIES_MODULE_IDS,
  FUNCTIONAL_EAR_MODULE_IDS,
  INTERVAL_CATALOG,
  FUNCTIONAL_SCALE_DEGREES,
  FUNCTIONAL_NNS_MOVEMENTS,
  MELODY_OVER_CHORD_VOICINGS,
  TRIAD_INVERSION_CATALOG,
  NNS_16_BAR_STUDIO_PROGRESSION,
  buildCadentialPrimingEvents,
  auditQuizQuestionSanitization,
  buildSessionQuestionQueue,
  findCleanFretboardCellForMidi
};
export type { QuizNeckSyncPayload, QuizExternalInteractionHandlers };

interface TrainerQuizViewProps {
  currentNeck: NeckType;
  psg: PedalSteelGuitar;
  onAuditionNote: (note: any) => void;
  onStrumGrip: (notesData: any[], mask?: any) => void;
  onOpenCopedentStudio?: () => void;
  onSyncQuizNeckState?: (state: QuizNeckSyncPayload) => void;
  quizInteractionRef?: React.MutableRefObject<QuizExternalInteractionHandlers | null>;
  onRequestFretboardCollapsed?: (collapsed: boolean) => void;
  onSessionActiveChange?: (active: boolean) => void;
  onNavigateMode?: (mode: WorkstationMode) => void;
}

export const TrainerQuizView: React.FC<TrainerQuizViewProps> = ({
  currentNeck,
  psg,
  onAuditionNote,
  onStrumGrip,
  onSyncQuizNeckState,
  quizInteractionRef,
  onRequestFretboardCollapsed,
  onSessionActiveChange,
  onNavigateMode
}) => {
  const actionRegistry = useStudioActionRegistry();
  // Default landing track: 'levels' (Applied Steel) with Slim Neck & Pedal Bay expanded
  const [mode, setMode] = React.useState<
    'levels' | 'ear_classic' | 'ear_easy' | 'ear_conservatory' | 'arcade_blitz' | 'custom' | 'ear_academy'
  >('levels');
  const [sessionFormat, setSessionFormat] = React.useState<'standard' | 'blitz'>('standard');
  const [gripDifficulty, setGripDifficulty] = React.useState<TrainerGripDifficultyLevel>(2);
  const [intervalVariantMode, setIntervalVariantMode] = React.useState<'both' | 'dyad' | 'band_chord'>('both');

  // Studio Timbre, Auto-Rotate, Sustain Mode & International Notation State
  const [selectedTimbre, setSelectedTimbre] = React.useState<TimbreProfileId>(
    soundEngine.timbreProfile || 'pedal_steel'
  );
  const [autoRotateTimbre, setAutoRotateTimbre] = React.useState<AutoRotateTimbreMode>(
    soundEngine.autoRotateTimbre || 'off'
  );
  const [sustainMode, setSustainMode] = React.useState<SustainMode>(
    soundEngine.sustainMode || 'natural'
  );
  const [notationSystem, setNotationSystem] = React.useState<NotationSystemId>('english');
  const [audioPopoverOpen, setAudioPopoverOpen] = React.useState<boolean>(false);
  const audioPopoverRef = React.useRef<HTMLDivElement | null>(null);
  const audioPopoverStyle = useViewportClampedPopover(audioPopoverRef, audioPopoverOpen, 320, 12, 'right');
  const [earDrillActive, setEarDrillActive] = React.useState<boolean>(false);
  const [micInputActive, setMicInputActive] = React.useState<boolean>(false);
  const [micDetectedLabel, setMicDetectedLabel] = React.useState<string>('');
  const [micCentsDeviation, setMicCentsDeviation] = React.useState<number | null>(null);
  const [droneActive, setDroneActive] = React.useState<boolean>(false);
  const [sightReadingTakesByHash, setSightReadingTakesByHash] = React.useState<Record<string, number>>({});
  const micSteadyRef = React.useRef<{ midi: number; count: number }>({ midi: -1, count: 0 });
  const [continueBannerLabel, setContinueBannerLabel] = React.useState<string>(
    'Ch 1.1 · Open Consonances (P4, P5, P8)'
  );
  const externalResumeTriggerRef = React.useRef<(() => void) | null>(null);

  const handleSelectTimbre = React.useCallback((nextTimbre: TimbreProfileId) => {
    setSelectedTimbre(nextTimbre);
    soundEngine.timbreProfile = nextTimbre;
    try {
      localStorage.setItem('pedalgogue_timbre_profile', nextTimbre);
    } catch (e) {}
    soundEngine.init();
    soundEngine.playNote(new Note(60), { duration: 0.9 });
  }, []);

  const handleChangeAutoRotate = React.useCallback((nextMode: AutoRotateTimbreMode) => {
    setAutoRotateTimbre(nextMode);
    soundEngine.autoRotateTimbre = nextMode;
    try {
      localStorage.setItem('pedalgogue_autorotate_timbre', nextMode);
    } catch (e) {}
  }, []);

  const handleChangeSustainMode = React.useCallback((nextSustain: SustainMode) => {
    setSustainMode(nextSustain);
    soundEngine.sustainMode = nextSustain;
    try {
      localStorage.setItem('pedalgogue_sustain_mode', nextSustain);
    } catch (e) {}
  }, []);

  React.useEffect(() => {
    // Keep Slim Neck Fretboard & Pedal Bay expanded across Applied Steel and Ear Training
    onRequestFretboardCollapsed?.(false);
  }, [mode, onRequestFretboardCollapsed]);

  const [appliedCategoryFilter, setAppliedCategoryFilter] = React.useState<string>('tier');
  const [selectedBatchMods, setSelectedBatchMods] = React.useState<string[]>([]);
  const [earCategoryFilter, setEarCategoryFilter] = React.useState<string>('world');
  const [earWorld, setEarWorld] = React.useState<number>(1);
  const [level, setLevel] = React.useState<number>(1);
  const [fretRange, setFretRange] = React.useState<number>(12);
  const [questionCount, setQuestionCount] = React.useState<number>(10);
  const [blitzSec, setBlitzSec] = React.useState<number>(60);
  const [selectedMods, setSelectedMods] = React.useState<string[]>(ALL_MODULE_IDS);
  const [autoPlayEarAudio, setAutoPlayEarAudio] = React.useState<boolean>(true);
  const [cadentialPrimingEnabled, setCadentialPrimingEnabled] = React.useState<boolean>(true);
  const [earTonicKey, setEarTonicKey] = React.useState<string>('random');
  const [gamificationProfile, setGamificationProfile] = React.useState<TrainerGamificationProfile>(() =>
    loadGamificationProfile()
  );
  const [recentXpToast, setRecentXpToast] = React.useState<{
    xp: number;
    speedTier: string;
    multiplier: number;
    key: number;
  } | null>(null);
  const [appliedRoundXp, setAppliedRoundXp] = React.useState<number>(0);
  const [appliedLatencies, setAppliedLatencies] = React.useState<number[]>([]);
  const [earWorkspaceResetNonce, setEarWorkspaceResetNonce] = React.useState<number>(0);
  const [earLiveStreak, setEarLiveStreak] = React.useState<number>(0);
  const [earLiveMultiplier, setEarLiveMultiplier] = React.useState<1 | 2 | 4 | 8>(1);
  const [isWeakSpotAppliedSession, setIsWeakSpotAppliedSession] = React.useState<boolean>(false);
  const [weakSpotEarLaunch, setWeakSpotEarLaunch] = React.useState<{
    nonce: number;
    label: string;
    engine: EarDrillEngineId;
    poolIds: string[];
  } | null>(null);
  const questionShownMsRef = React.useRef<number>(Date.now());

  const [sessionActive, setSessionActive] = React.useState<boolean>(false);
  const [sessionSummaryOpen, setSessionSummaryOpen] = React.useState<boolean>(false);

  React.useEffect(() => {
    onSessionActiveChange?.(Boolean(sessionActive || earDrillActive));
  }, [sessionActive, earDrillActive, onSessionActiveChange]);

  React.useEffect(
    () => () => {
      onSessionActiveChange?.(false);
    },
    [onSessionActiveChange]
  );
  const [recentRunsExpanded, setRecentRunsExpanded] = React.useState<boolean>(false);

  const [sessionAttempts, setSessionAttempts] = React.useState<QuizAttemptRecord[]>([]);
  const [questions, setQuestions] = React.useState<QuizQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = React.useState<number>(0);
  const [score, setScore] = React.useState<number>(0);
  const [attempted, setAttempted] = React.useState<number>(0);
  const [streak, setStreak] = React.useState<number>(0);
  const [bestStreak, setBestStreak] = React.useState<number>(0);
  const [answeredCurrent, setAnsweredCurrent] = React.useState<boolean>(false);
  const [lastFeedback, setLastFeedback] = React.useState<{
    isCorrect: boolean;
    userChoice: string;
    explanation: string;
  } | null>(null);
  const [whyExplanationOpen, setWhyExplanationOpen] = React.useState<boolean>(false);
  const [userEngagedMechs, setUserEngagedMechs] = React.useState<Record<string, boolean>>({});
  const [userClickedCell, setUserClickedCell] = React.useState<{ stringIdx: number; fret: number } | null>(null);
  const [userConstructedStrings, setUserConstructedStrings] = React.useState<Record<number, number>>({});
  const [blitzRemainingSec, setBlitzRemainingSec] = React.useState<number>(60);
  const [scoreboard, setScoreboard] = React.useState<ScoreboardEntry[]>([]);

  const failedSignaturesRef = React.useRef<Set<string>>(new Set());
  const encounteredSignaturesRef = React.useRef<Set<string>>(new Set());
  const sessionRunIdRef = React.useRef<number>(0);
  const lastAutoPlayedQuestionKeyRef = React.useRef<string | null>(null);
  const playQuestionAudioRef = React.useRef<(q: QuizQuestion) => void>(() => {});

  type ModuleStatEntry = {
    correct: number;
    total: number;
    attempts?: number;
    totalResponseMs?: number;
    lastPlayedAt?: number;
  };
  const normalizeModuleStatMap = (parsed: any): Record<string, ModuleStatEntry> => {
    const normalized: Record<string, ModuleStatEntry> = {};
    if (parsed && typeof parsed === 'object') {
      Object.entries(parsed).forEach(([k, v]: [string, any]) => {
        const total = Number(v?.attempts ?? v?.total ?? 0);
        const correct = Number(v?.correct ?? 0);
        normalized[k] = {
          correct,
          total,
          attempts: total,
          totalResponseMs: Number(v?.totalResponseMs ?? 0),
          lastPlayedAt: Number(v?.lastPlayedAt ?? Date.now())
        };
      });
    }
    return normalized;
  };

  const [moduleStatsByNeck, setModuleStatsByNeck] = React.useState<
    Record<NeckType, Record<string, ModuleStatEntry>>
  >(() => {
    const base: Record<NeckType, Record<string, ModuleStatEntry>> = {
      e9: {},
      c6: {},
      u12: {},
      lap: {}
    };
    try {
      const v2Raw = localStorage.getItem('pg_trainer_lifetime_v2');
      if (v2Raw) {
        const parsed = JSON.parse(v2Raw);
        if (parsed && typeof parsed === 'object') {
          (['e9', 'c6', 'u12', 'lap'] as NeckType[]).forEach(nk => {
            if (parsed[nk]) base[nk] = normalizeModuleStatMap(parsed[nk]);
          });
          return base;
        }
      }
      const lifetimeRaw = localStorage.getItem('pg_trainer_lifetime_v1');
      if (lifetimeRaw) {
        base.e9 = normalizeModuleStatMap(JSON.parse(lifetimeRaw));
        return base;
      }
      const raw = localStorage.getItem('psg_trainer_module_stats_v2');
      if (raw) {
        base.e9 = normalizeModuleStatMap(JSON.parse(raw));
      }
    } catch (e) {}
    return base;
  });

  const moduleStats = React.useMemo(
    () => moduleStatsByNeck[currentNeck] || {},
    [moduleStatsByNeck, currentNeck]
  );
  const [showClearRecordsModal, setShowClearRecordsModal] = React.useState<boolean>(false);

  React.useEffect(() => {
    try {
      const raw = localStorage.getItem('psg_quiz_scoreboard_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setScoreboard(parsed);
      }
    } catch (e) {}
  }, []);

  React.useEffect(() => {
    return () => {
      soundEngine.stopAllVoices();
      soundEngine.stopTonicDrone();
    };
  }, []);

  const dailyWoodshedPlan = React.useMemo(() => {
    let earProgress: Record<string, { accuracy?: number; stars?: number }> = {};
    try {
      const raw = localStorage.getItem('pedalgogue_ear_curriculum_progress_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') earProgress = parsed;
      }
    } catch {}
    const mappedStats: Record<string, { score: number; attempted: number }> = {};
    Object.entries(moduleStats).forEach(([k, st]) => {
      mappedStats[k] = { score: st.correct || 0, attempted: st.total || st.attempts || 0 };
    });
    const mappedWeakSpots = getActiveWeakSpots(gamificationProfile, undefined, undefined, currentNeck).map(w => ({
      itemId: w.key,
      moduleOrEngine: w.moduleOrEngine,
      label: w.label,
      misses: w.misses,
      hits: Math.max(0, w.attempts - w.misses)
    }));
    return buildDailyWoodshedPlan({
      appliedStats: mappedStats,
      earProgress,
      weakSpots: mappedWeakSpots
    });
  }, [moduleStats, gamificationProfile, currentNeck, earWorkspaceResetNonce]);

  const saveScoreEntry = (entry: ScoreboardEntry) => {
    setScoreboard(prev => {
      const next = [...prev, entry].sort((a, b) => b.score - a.score || b.qpm - a.qpm).slice(0, 25);
      try {
        localStorage.setItem('psg_quiz_scoreboard_v1', JSON.stringify(next));
      } catch (e) {}
      return next;
    });
  };

  const recordModuleAttempt = (modLabel: string, isCorrect: boolean, responseMs = 1500) => {
    const matchedMeta = TRAINER_MODULES_META.find(m => modLabel.includes(m.label.slice(3)) || m.label === modLabel);
    const key = matchedMeta ? matchedMeta.id : modLabel;
    setModuleStatsByNeck(prev => {
      const neckStats = prev[currentNeck] || {};
      const curr = neckStats[key] || { correct: 0, total: 0, attempts: 0, totalResponseMs: 0, lastPlayedAt: 0 };
      const nextTotal = (curr.total || curr.attempts || 0) + 1;
      const nextCorrect = (curr.correct || 0) + (isCorrect ? 1 : 0);
      const nextNeckStats = {
        ...neckStats,
        [key]: {
          correct: nextCorrect,
          total: nextTotal,
          attempts: nextTotal,
          totalResponseMs: (curr.totalResponseMs || 0) + responseMs,
          lastPlayedAt: Date.now()
        }
      };
      const next = {
        ...prev,
        [currentNeck]: nextNeckStats
      };
      try {
        localStorage.setItem('pg_trainer_lifetime_v2', JSON.stringify(next));
      } catch (e) {}
      return next;
    });
  };

  const overallProficiencySummary = React.useMemo(() => {
    let totalAttempts = 0;
    let totalCorrect = 0;
    Object.values(moduleStats).forEach(st => {
      const t = Number(st?.total ?? st?.attempts ?? 0);
      const c = Number(st?.correct ?? 0);
      totalAttempts += t;
      totalCorrect += c;
    });
    const pct = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;
    return { totalAttempts, totalCorrect, pct };
  }, [moduleStats]);

  const playCadentialAnchorOnly = React.useCallback((tonicMidi: number) => {
    soundEngine.init();
    soundEngine.stopAllVoices();
    const { events } = buildCadentialPrimingEvents(tonicMidi, false);
    events.forEach(ev => {
      soundEngine.playNote(new Note(ev.midi), {
        delay: ev.delaySec,
        duration: ev.durationSec
      });
    });
  }, []);

  const playQuestionAudio = React.useCallback(
    (q: QuizQuestion) => {
      soundEngine.init();
      soundEngine.stopAllVoices();

      let offsetSec = 0;
      const needsCadentialAnchor =
        cadentialPrimingEnabled &&
        q.type === 'ear' &&
        Boolean(q.tonicMidi) &&
        (q.boardType === 'scale-degree' ||
          q.boardType === 'melody-degree' ||
          q.boardType === 'melodic-contour');

      if (needsCadentialAnchor && q.tonicMidi) {
        const cad = buildCadentialPrimingEvents(q.tonicMidi, false);
        cad.events.forEach(ev => {
          soundEngine.playNote(new Note(ev.midi), {
            delay: ev.delaySec,
            duration: ev.durationSec
          });
        });
        offsetSec = cad.totalDurationSec + 0.12;
      }

      if (q.moduleId === 'name-that-interval') {
        if (q.intervalVariant === 'band_chord' && q.bandChordRoot && q.bandChordQuality) {
          soundEngine.playBandChordPad(q.bandChordRoot, q.bandChordQuality, 1.45);
          offsetSec += 0.52;
        } else if (q.intervalVariant === 'band_chord' && q.bandChordNotesData) {
          onStrumGrip(q.bandChordNotesData, q.bandChordMask);
          offsetSec += 0.55;
        }
        if (q.earSequenceNotes && q.earSequenceNotes.length > 0) {
          q.earSequenceNotes.forEach(item => {
            soundEngine.playNote(new Note(item.midi), {
              delay: offsetSec + item.delaySec,
              duration: item.durationSec || 0.72
            });
          });
          return;
        }
      }

      if (q.earSequenceNotes && q.earSequenceNotes.length > 0) {
        q.earSequenceNotes.forEach(item => {
          soundEngine.playNote(new Note(item.midi), {
            startNote: item.startMidi ? new Note(item.startMidi) : undefined,
            delay: offsetSec + item.delaySec,
            duration: item.durationSec || 0.55
          });
        });
        return;
      }
      if (q.earProgressionChords && q.earProgressionChords.length > 0) {
        q.earProgressionChords.forEach(ch => {
          soundEngine.scheduleTimeout(() => {
            onStrumGrip(ch.notesData, ch.mask);
          }, Math.round((offsetSec + ch.delaySec) * 1000));
        });
        return;
      }
      if (q.moduleId === 'pedal-pivot' && q.startingGrip?.notesData && q.strumNotesData) {
        soundEngine.scheduleTimeout(() => {
          onStrumGrip(q.startingGrip!.notesData!, q.startingGrip!.strings);
        }, Math.round(offsetSec * 1000));
        soundEngine.scheduleTimeout(() => {
          onStrumGrip(q.strumNotesData!, q.strumMask);
        }, Math.round((offsetSec + 0.65) * 1000));
        return;
      }
      if (q.strumNotesData) {
        if (q.bassMidi) {
          soundEngine.scheduleTimeout(() => {
            soundEngine.strumGripWithBass(q.strumNotesData!, q.strumMask, q.bassMidi);
          }, Math.round(offsetSec * 1000));
        } else {
          soundEngine.scheduleTimeout(() => {
            onStrumGrip(q.strumNotesData!, q.strumMask);
          }, Math.round(offsetSec * 1000));
        }
        return;
      }
      if (q.previewNote) {
        soundEngine.playNote(q.previewNote as Note, {
          startNote: q.previewStartNote as Note | undefined,
          delay: offsetSec,
          duration: 0.75
        });
      }
    },
    [onStrumGrip, cadentialPrimingEnabled]
  );

  playQuestionAudioRef.current = playQuestionAudio;

  const resolveAllowedModules = React.useCallback((): string[] => {
    if (mode === 'ear_academy') {
      if (earCategoryFilter !== 'world' && FUNCTIONAL_EAR_MODULE_IDS.includes(earCategoryFilter)) {
        return [earCategoryFilter];
      }
      if (earWorld === 1) return ['ear-scale-degree'];
      if (earWorld === 2) return ['ear-nns-function', 'ear-cadence'];
      if (earWorld === 3) return ['ear-melody-over-chord'];
      if (earWorld === 4) return ['ear-triad-inversion'];
      return FUNCTIONAL_EAR_MODULE_IDS;
    }
    if (mode === 'levels') {
      if (appliedCategoryFilter === 'custom_batch' && selectedBatchMods.length > 0) {
        return selectedBatchMods;
      }
      if (appliedCategoryFilter === 'all_applied') {
        return APPLIED_STUDIES_MODULE_IDS;
      }
      if (appliedCategoryFilter !== 'tier' && APPLIED_STUDIES_MODULE_IDS.includes(appliedCategoryFilter)) {
        return [appliedCategoryFilter];
      }
      if (level === 1) return ['note-radar', 'string-target'];
      if (level === 2) return ['copedent-mech', 'name-that-interval'];
      if (level === 3) return ['grip-anatomy', 'grip-chord-id', 'chord-input', 'staff-sightread'];
      if (level === 4) return ['pedal-pivot', 'chord-input', 'name-that-interval', 'grip-chord-id', 'copedent-mech', 'grip-anatomy', 'staff-sightread'];
      return ['fretboard-math', 'book-closed-nns', 'etude-sightread', 'rhythmic-gears'];
    }
    if (mode === 'custom') {
      return selectedMods.length > 0 ? selectedMods : ALL_MODULE_IDS;
    }
    return ALL_MODULE_IDS;
  }, [mode, earWorld, earCategoryFilter, level, appliedCategoryFilter, selectedBatchMods, selectedMods]);

  const handleStartSession = (
    overrideQuestionList?: QuizQuestion[],
    overrideMods?: string[],
    overrideFormat?: 'standard' | 'blitz',
    overrideBlitzSec?: number,
    isWeakSpotRun = false
  ) => {
    soundEngine.init();
    soundEngine.stopAllVoices();
    sessionRunIdRef.current += 1;
    lastAutoPlayedQuestionKeyRef.current = null;
    questionShownMsRef.current = Date.now();

    setScore(0);
    setAttempted(0);
    setStreak(0);
    setBestStreak(0);
    setAppliedRoundXp(0);
    setAppliedLatencies([]);
    setIsWeakSpotAppliedSession(isWeakSpotRun);
    setCurrentIdx(0);
    setAnsweredCurrent(false);
    setLastFeedback(null);
    setUserEngagedMechs({});
    setUserClickedCell(null);
    setUserConstructedStrings({});
    setSessionAttempts([]);
    setSessionSummaryOpen(false);

    const maxFret = fretRange;
    const allowedMods = overrideMods && overrideMods.length > 0 ? overrideMods : resolveAllowedModules();
    const effectiveFormat = overrideFormat ?? sessionFormat;
    const effectiveBlitzSec = overrideBlitzSec ?? blitzSec;
    const isBlitz = effectiveFormat === 'blitz';
    const targetCount = isBlitz ? 40 : questionCount;

    // Ensure fretboard is expanded if any Applied Steel drill is in the session
    if (allowedMods.some(m => APPLIED_STUDIES_MODULE_IDS.includes(m))) {
      onRequestFretboardCollapsed?.(false);
    }

    const retiredHashes = Object.entries(sightReadingTakesByHash)
      .filter(([, takes]) => takes >= 2)
      .map(([hash]) => hash);

    const activeWeakSpotModIds = getActiveWeakSpots(
      gamificationProfile,
      undefined,
      undefined,
      currentNeck
    ).map(w => w.moduleOrEngine);

    const queue =
      overrideQuestionList && overrideQuestionList.length > 0
        ? overrideQuestionList
        : buildSessionQuestionQueue(targetCount, {
            allowedMods,
            psg,
            currentNeck,
            earTonicKey,
            maxFret,
            gripDifficulty,
            intervalVariantMode,
            failedSignatures: failedSignaturesRef.current,
            encounteredSignatures: encounteredSignaturesRef.current,
            excludedSightReadingHashes: retiredHashes,
            weakSpotModuleIds: activeWeakSpotModIds
          });

    const newEtudeHashes = queue.map(q => q.etudeHash).filter((h): h is string => Boolean(h));
    if (newEtudeHashes.length > 0) {
      setSightReadingTakesByHash(prev => {
        const next = { ...prev };
        newEtudeHashes.forEach(h => {
          next[h] = (next[h] || 0) + 1;
        });
        return next;
      });
    }

    if (isBlitz) {
      setBlitzRemainingSec(effectiveBlitzSec);
    }

    setQuestions(queue);
    setSessionActive(true);
    showStudioToast('Blind Quiz Active — Note names & pull functions masked', {
      duration: 2800
    });
  };

  // Rebuild active Applied Steel question queue automatically if user changes Neck (C6/E9/U12) or Copedent mid-session
  const activeCopedentFp = React.useMemo(
    () => computeCopedentFingerprint(psg, currentNeck),
    [psg, currentNeck]
  );
  const lastSessionFpRef = React.useRef<string>(activeCopedentFp);

  React.useEffect(() => {
    if (lastSessionFpRef.current === activeCopedentFp) return;
    lastSessionFpRef.current = activeCopedentFp;
    if (!sessionActive) return;

    const allowedMods = resolveAllowedModules();
    const isBlitz = sessionFormat === 'blitz';
    const targetCount = isBlitz ? 40 : questionCount;
    const rebuiltQueue = buildSessionQuestionQueue(targetCount, {
      allowedMods,
      psg,
      currentNeck,
      earTonicKey,
      maxFret: fretRange,
      gripDifficulty,
      intervalVariantMode,
      failedSignatures: failedSignaturesRef.current,
      encounteredSignatures: encounteredSignaturesRef.current,
      weakSpotModuleIds: getActiveWeakSpots(gamificationProfile, undefined, undefined, currentNeck).map(
        w => w.moduleOrEngine
      )
    });
    setQuestions(rebuiltQueue);
    setCurrentIdx(0);
    setAnsweredCurrent(false);
    setLastFeedback(null);
    setUserEngagedMechs({});
    setUserClickedCell(null);
    setUserConstructedStrings({});
  }, [
    activeCopedentFp,
    sessionActive,
    resolveAllowedModules,
    sessionFormat,
    questionCount,
    psg,
    currentNeck,
    earTonicKey,
    fretRange,
    gripDifficulty,
    intervalVariantMode
  ]);

  React.useEffect(() => {
    questionShownMsRef.current = Date.now();
    setUserEngagedMechs({});
    setWhyExplanationOpen(false);
    setUserClickedCell(null);
    setUserConstructedStrings({});
  }, [currentIdx, sessionActive]);

  React.useEffect(() => {
    if (!sessionActive || !autoPlayEarAudio || answeredCurrent) return;
    const q = questions[currentIdx];
    if (!q || q.type !== 'ear') return;

    const autoPlayKey = `${sessionRunIdRef.current}:${currentIdx}:${q.signatureKey || q.prompt}`;
    if (lastAutoPlayedQuestionKeyRef.current === autoPlayKey) {
      return;
    }

    const t = setTimeout(() => {
      if (lastAutoPlayedQuestionKeyRef.current === autoPlayKey) return;
      lastAutoPlayedQuestionKeyRef.current = autoPlayKey;
      playQuestionAudioRef.current(q);
    }, 120);
    return () => clearTimeout(t);
  }, [sessionActive, currentIdx, answeredCurrent, autoPlayEarAudio, questions]);

  React.useEffect(() => {
    if (!sessionActive || sessionFormat !== 'blitz') return;
    const timer = setInterval(() => {
      setBlitzRemainingSec(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          handleFinishSession();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [sessionActive, sessionFormat]);

  const handleFinishSession = (finalScoreOverride?: number, finalAttemptedOverride?: number, finalBestStreakOverride?: number) => {
    soundEngine.stopAllVoices();
    soundEngine.stopTonicDrone();
    setDroneActive(false);
    setSessionActive(false);
    setSessionSummaryOpen(true);

    const finalScore = finalScoreOverride !== undefined ? finalScoreOverride : score;
    const finalAttempted = finalAttemptedOverride !== undefined ? finalAttemptedOverride : attempted;
    const finalBestStreak = finalBestStreakOverride !== undefined ? finalBestStreakOverride : bestStreak;

    const isBlitz = sessionFormat === 'blitz';
    const elapsedMin = isBlitz ? blitzSec / 60 : Math.max(0.25, finalAttempted * 0.12);
    const qpm = finalScore / elapsedMin;
    const acc = finalAttempted > 0 ? Math.round((finalScore / finalAttempted) * 100) : 0;
    const baseTrackLabel =
      mode === 'ear_academy'
        ? earCategoryFilter !== 'world'
          ? `Ear: ${earCategoryFilter}`
          : `Ear World ${earWorld}`
        : mode === 'levels'
        ? appliedCategoryFilter !== 'tier'
          ? `Applied: ${appliedCategoryFilter}`
          : `Applied Tier ${level}`
        : 'Custom Mix';
    const modeLabel = isBlitz ? `Blitz ${blitzSec}s (${baseTrackLabel})` : baseTrackLabel;

    if (finalAttempted > 0) {
      const avgLat =
        appliedLatencies.length > 0
          ? appliedLatencies.reduce((a, b) => a + b, 0) / appliedLatencies.length
          : 2.8;
      const evalStars = evaluateDrillAttemptStars({
        correctCount: finalScore,
        totalQuestions: finalAttempted,
        avgLatencySec: avgLat,
        targetFastSec: 2.4,
        targetPassSec: 4.5
      });
      const bonusXp = computeRoundCompletionBonusXp(evalStars.stars, finalAttempted);
      const sessionTrackId: TrainerTrackId =
        mode === 'ear_academy' ||
        (questions.length > 0 && questions.every(item => item.category === 'ear'))
          ? 'ear'
          : currentNeck;
      if (bonusXp > 0) {
        setAppliedRoundXp(prev => prev + bonusXp);
        setGamificationProfile(prev => {
          let nextProf = recordPracticeActivityForDate(prev, bonusXp, undefined, sessionTrackId);
          nextProf = recordTrackStats(nextProf, sessionTrackId, {
            comboStreak: finalBestStreak,
            flawlessRound: finalScore === finalAttempted && finalAttempted >= 5
          });
          saveGamificationProfile(nextProf);
          return nextProf;
        });
      }

      saveScoreEntry({
        neck: currentNeck,
        modeLabel,
        score: finalScore,
        attempted: finalAttempted,
        accuracy: acc,
        qpm,
        bestStreak: finalBestStreak,
        date: new Date().toLocaleDateString()
      });
    }
  };

  const handleAnswer = (isCorrect: boolean, userChoice: string, q: QuizQuestion) => {
    const isBlitz = sessionFormat === 'blitz';
    if (answeredCurrent && !isBlitz) return;

    soundEngine.stopAllVoices();

    const latencySec = Math.max(0.2, Number(((Date.now() - questionShownMsRef.current) / 1000).toFixed(2)));
    const nextAttempted = attempted + 1;
    const nextScore = isCorrect ? score + 1 : score;
    const nextStreak = isCorrect ? streak + 1 : 0;
    const nextBestStreak = Math.max(bestStreak, nextStreak);

    const xpRes = computeQuestionXpGain({
      isCorrect,
      streakAfterAnswer: nextStreak,
      responseLatencySec: latencySec,
      targetFastSec: 2.4,
      isWeakSpotRemediation: isWeakSpotAppliedSession,
      moduleOrEngine: q.moduleId || q.module,
      difficulty:
        q.gripDifficulty ||
        q.intervalDifficulty ||
        q.chordInputDifficulty ||
        gripDifficulty ||
        level,
      category: q.category === 'ear' ? 'ear' : 'applied'
    });

    setAppliedRoundXp(prev => prev + xpRes.totalXp);
    setAppliedLatencies(prev => [...prev, latencySec]);
    setRecentXpToast({
      xp: xpRes.totalXp,
      speedTier: xpRes.speedTier,
      multiplier: xpRes.multiplier,
      key: Date.now()
    });

    setGamificationProfile(prev => {
      const answerTrackId: TrainerTrackId = q.category === 'ear' ? 'ear' : currentNeck;
      const conceptKey = `applied:${q.moduleId || q.module}:${q.challengeSpecs?.heroToken || q.answer}`;
      const withAttempt = recordConceptAttempt(prev, {
        key: conceptKey,
        category: 'applied',
        moduleOrEngine: q.moduleId || q.module,
        label: `${q.module}: ${q.answer}`,
        isCorrect,
        latencyMs: latencySec * 1000,
        chosenWrongAnswer: isCorrect ? undefined : userChoice,
        trackId: answerTrackId
      });
      let updated = recordPracticeActivityForDate(withAttempt, xpRes.totalXp, undefined, answerTrackId);
      updated = recordTrackStats(updated, answerTrackId, { comboStreak: nextStreak });
      saveGamificationProfile(updated);
      return updated;
    });

    // In-round 4-ahead retry splice on missed Standard Applied cards (max 1 retry per card)
    if (!isCorrect && !isBlitz && !q.isRetry) {
      setQuestions(prev => spliceAppliedQuestionForRetry(prev, currentIdx, q, 4));
    }

    setAttempted(nextAttempted);
    setScore(nextScore);
    setStreak(nextStreak);
    setBestStreak(nextBestStreak);
    recordModuleAttempt(q.module, isCorrect, Math.round(latencySec * 1000));

    if (q.signatureKey) {
      encounteredSignaturesRef.current.add(q.signatureKey);
      if (isCorrect) {
        failedSignaturesRef.current.delete(q.signatureKey);
      } else {
        failedSignaturesRef.current.add(q.signatureKey);
      }
    }

    setSessionAttempts(prev => [
      ...prev,
      {
        questionIndex: currentIdx + 1,
        module: q.module,
        prompt: q.prompt,
        userChoice,
        correctAnswer: q.answer,
        isCorrect,
        explanation: q.explanation
      }
    ]);

    if (q.type !== 'ear' && !isBlitz) {
      if (q.moduleId === 'pedal-pivot' && q.startingGrip?.notesData && q.strumNotesData) {
        onStrumGrip(q.startingGrip.notesData, q.startingGrip.strings);
        soundEngine.scheduleTimeout(() => {
          onStrumGrip(q.strumNotesData!, q.strumMask);
        }, 550);
      } else if (q.moduleId === 'name-that-interval' && q.earSequenceNotes) {
        playQuestionAudio(q);
      } else if (q.previewNote) {
        onAuditionNote(q.previewNote);
      } else if (q.strumNotesData) {
        if (q.bassMidi) {
          soundEngine.strumGripWithBass(q.strumNotesData, q.strumMask, q.bassMidi);
        } else {
          onStrumGrip(q.strumNotesData, q.strumMask);
        }
      }
    }

    if (isBlitz) {
      if (currentIdx + 1 >= questions.length) {
        const more = buildSessionQuestionQueue(20, {
          allowedMods: resolveAllowedModules(),
          psg,
          currentNeck,
          earTonicKey,
          maxFret: fretRange,
          gripDifficulty,
          intervalVariantMode,
          failedSignatures: failedSignaturesRef.current,
          encounteredSignatures: encounteredSignaturesRef.current,
          weakSpotModuleIds: getActiveWeakSpots(
            gamificationProfile,
            undefined,
            undefined,
            currentNeck
          ).map(w => w.moduleOrEngine)
        });
        setQuestions(prev => [...prev, ...more]);
      }
      setCurrentIdx(ci => ci + 1);
      return;
    }

    setAnsweredCurrent(true);
    setLastFeedback({ isCorrect, userChoice, explanation: q.explanation });
  };

  const currentQ = questions[currentIdx];

  const handleAnswerRef = React.useRef(handleAnswer);
  handleAnswerRef.current = handleAnswer;

  React.useEffect(() => {
    if (!micInputActive || !sessionActive || !currentQ || answeredCurrent) {
      if (!micInputActive) {
        soundEngine.stopMicPitchTracking();
        setMicDetectedLabel('');
        setMicCentsDeviation(null);
      }
      micSteadyRef.current = { midi: -1, count: 0 };
      return;
    }

    const supportsMic =
      currentQ.moduleId === 'note-radar' ||
      currentQ.moduleId === 'string-target' ||
      currentQ.moduleId === 'staff-sightread' ||
      currentQ.moduleId === 'fretboard-math' ||
      currentQ.moduleId === 'etude-sightread';
    if (!supportsMic) return;

    let cancelled = false;
    soundEngine.init();
    soundEngine
      .startMicPitchTracking(detected => {
        if (cancelled || !detected || detected.confidence < 0.78) return;
        setMicDetectedLabel(detected.noteNameWithOctave);
        setMicCentsDeviation(detected.centsDeviation);
        if (micSteadyRef.current.midi === detected.nearestMidi) {
          micSteadyRef.current.count += 1;
        } else {
          micSteadyRef.current = { midi: detected.nearestMidi, count: 1 };
        }
        if (micSteadyRef.current.count >= 3) {
          micSteadyRef.current = { midi: -1, count: 0 };
          const targetMidi = currentQ.targetMidi;
          const isMatch =
            currentQ.moduleId === 'staff-sightread' || currentQ.moduleId === 'etude-sightread'
              ? detected.nearestMidi === targetMidi
              : typeof targetMidi === 'number'
              ? ((detected.nearestMidi % 12) + 12) % 12 === ((targetMidi % 12) + 12) % 12
              : detected.noteName === currentQ.targetNoteName || detected.noteName === currentQ.answer;
          handleAnswerRef.current(isMatch, `Mic: ${detected.noteNameWithOctave}`, currentQ);
        }
      })
      .then(res => {
        if (!res.ok && !cancelled) {
          setMicInputActive(false);
        }
      });

    return () => {
      cancelled = true;
      soundEngine.stopMicPitchTracking();
    };
  }, [micInputActive, sessionActive, currentQ, answeredCurrent]);

  // WebMIDI Keyboard + Foot-Switch Input for Hands-Free Applied Steel Practice
  const appliedMidiStatus = useTrainerMidiInput({
    enabled: Boolean(sessionActive && currentQ),
    onNoteOn: ({ midi, noteNameWithOctave, noteName }) => {
      if (!currentQ || answeredCurrent) return;
      const supportsMidiNote =
        currentQ.moduleId === 'note-radar' ||
        currentQ.moduleId === 'string-target' ||
        currentQ.moduleId === 'staff-sightread' ||
        currentQ.moduleId === 'fretboard-math' ||
        currentQ.moduleId === 'etude-sightread';
      if (!supportsMidiNote) return;
      const targetMidi = currentQ.targetMidi;
      const isMatch =
        currentQ.moduleId === 'staff-sightread' || currentQ.moduleId === 'etude-sightread'
          ? midi === targetMidi
          : typeof targetMidi === 'number'
          ? ((midi % 12) + 12) % 12 === ((targetMidi % 12) + 12) % 12
          : noteName === currentQ.targetNoteName || noteName === currentQ.answer;
      handleAnswerRef.current(isMatch, `MIDI: ${noteNameWithOctave}`, currentQ);
    },
    onFootswitchPress: () => {
      if (!currentQ) return;
      if (answeredCurrent) {
        soundEngine.stopAllVoices();
        setAnsweredCurrent(false);
        setLastFeedback(null);
        setWhyExplanationOpen(false);
        if (currentIdx + 1 >= questions.length) {
          handleFinishSession();
        } else {
          setCurrentIdx(ci => ci + 1);
        }
      } else {
        playQuestionAudioRef.current(currentQ);
      }
    }
  });

  // Universal Applied Arena Keyboard Shortcuts (R = Replay, B = Arpeggio, D = Tonic Drone, 1-9 = Quick Option, Space = Next)
  React.useEffect(() => {
    if (!sessionActive || !currentQ) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        playQuestionAudioRef.current(currentQ);
        return;
      }
      if (e.key === 'b' || e.key === 'B') {
        e.preventDefault();
        actionRegistry.current.trainer?.hearSlowArpeggio?.();
        return;
      }
      if (e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        const keyRoot =
          currentQ.tonicLabel?.match(/\(([^)]+)\)/)?.[1] ||
          currentQ.previewNote?.getName() ||
          'C';
        setDroneActive(prev => {
          const next = !prev;
          if (next) soundEngine.startTonicDrone(keyRoot);
          else soundEngine.stopTonicDrone();
          return next;
        });
        return;
      }
      if (e.key === ' ' && answeredCurrent) {
        e.preventDefault();
        soundEngine.stopAllVoices();
        setAnsweredCurrent(false);
        setLastFeedback(null);
        setWhyExplanationOpen(false);
        if (currentIdx + 1 >= questions.length) {
          handleFinishSession();
        } else {
          setCurrentIdx(ci => ci + 1);
        }
        return;
      }
      if (
        !answeredCurrent &&
        currentQ.options &&
        currentQ.options.length > 0 &&
        currentQ.boardType !== 'copedent-mech' &&
        currentQ.type !== 'grip-chord-id' &&
        currentQ.type !== 'name-that-interval' &&
        currentQ.type !== 'chord-input' &&
        /^[1-9]$/.test(e.key)
      ) {
        const idx = parseInt(e.key, 10) - 1;
        const opt = currentQ.options[idx];
        if (opt) {
          e.preventDefault();
          handleAnswerRef.current(opt === currentQ.answer, opt, currentQ);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sessionActive, currentQ, answeredCurrent, currentIdx, questions.length, actionRegistry]);

  React.useEffect(() => {
    actionRegistry.current.trainerState = {
      sessionActive: Boolean(sessionActive || earDrillActive),
      isQuestionGraded: Boolean(sessionActive ? answeredCurrent : false),
      currentQuestion: currentQ || null,
      difficultyTier: gripDifficulty
    };
    actionRegistry.current.trainer = {
      startQuick10: (moduleId: string = 'grip-chord-id') => {
        actionRegistry.current.trainer?.startModuleQuiz(moduleId, 'standard', 10);
      },
      startModuleQuiz: (moduleId: string, format: 'standard' | 'blitz', countOrSec: number) => {
        setMode('levels');
        if (format === 'blitz') {
          setSessionFormat('blitz');
          setBlitzSec(countOrSec || 60);
        } else {
          setSessionFormat('standard');
          setQuestionCount(countOrSec || 10);
        }
        if (moduleId.startsWith('tier-')) {
          const tLvl = parseInt(moduleId.replace('tier-', ''), 10) || 1;
          setAppliedCategoryFilter('tier');
          setLevel(tLvl);
          handleStartSession(undefined, undefined, format, countOrSec);
        } else if (moduleId === 'all_applied') {
          setAppliedCategoryFilter('all_applied');
          handleStartSession(undefined, APPLIED_STUDIES_MODULE_IDS, format, countOrSec);
        } else {
          setAppliedCategoryFilter(moduleId);
          handleStartSession(undefined, [moduleId], format, countOrSec);
        }
      },
      setDifficultyTier: (tierLabel: string) => {
        if (tierLabel.includes('Easy')) setGripDifficulty(1);
        else if (tierLabel.includes('Medium')) setGripDifficulty(2);
        else setGripDifficulty(3);
      },
      resetModuleStats: (moduleId: string) => {
        setModuleStatsByNeck(prev => {
          const nextNeck = { ...(prev[currentNeck] || {}) };
          delete nextNeck[moduleId];
          const next = { ...prev, [currentNeck]: nextNeck };
          try {
            localStorage.setItem('pg_trainer_lifetime_v2', JSON.stringify(next));
          } catch (e) {}
          return next;
        });
      },
      strumTargetPrompt: () => {
        if (currentQ) playQuestionAudioRef.current(currentQ);
      },
      hearSlowArpeggio: () => {
        if (!currentQ) return;
        soundEngine.init();
        soundEngine.stopAllVoices();
        if (currentQ.strumNotesData && currentQ.strumMask) {
          const activeNotes: Note[] = [];
          currentQ.strumMask.forEach((role, sIdx) => {
            const n = currentQ.strumNotesData?.[sIdx]?.note;
            if (role && n) activeNotes.push(n instanceof Note ? n : new Note(n.num));
          });
          activeNotes
            .sort((a, b) => a.num - b.num)
            .forEach((n, idx) => {
              soundEngine.playNote(n, { delay: idx * 0.24, duration: 0.75 });
            });
        } else {
          playQuestionAudioRef.current(currentQ);
        }
      },
      revealHint: (): string => {
        if (!currentQ) return 'No active question.';
        const f = currentQ.targetFret ?? currentQ.grip?.fret;
        if (typeof f === 'number') {
          const low = Math.max(0, f - 1);
          const high = Math.min(24, f + 1);
          return `Hint: Target is in Fret Zone ${low}–${high}`;
        }
        if (currentQ.requiredMechs && currentQ.requiredMechs.length > 0) {
          return `Hint: Uses ${currentQ.requiredMechs.length} pedal/lever pull(s)`;
        }
        return 'Hint: Listen carefully to the bass and top voice interval';
      },
      skipQuestion: () => {
        soundEngine.init();
        soundEngine.stopAllVoices();
        setAnsweredCurrent(false);
        setLastFeedback(null);
        setWhyExplanationOpen(false);
        if (currentIdx + 1 >= questions.length) {
          handleFinishSession();
        } else {
          setCurrentIdx(ci => ci + 1);
        }
      }
    };
  }, [actionRegistry, sessionActive, earDrillActive, answeredCurrent, currentQ, gripDifficulty, currentIdx, questions.length]);

  React.useEffect(
    () => () => {
      actionRegistry.current.trainerState = undefined;
      actionRegistry.current.trainer = undefined;
    },
    [actionRegistry]
  );

  const evaluatePedalBaySelection = React.useCallback(
    (engagedMap: Record<string, boolean>, q: QuizQuestion) => {
      const engagedRaw = Object.keys(engagedMap).filter(k => engagedMap[k]);
      const cleanChoice =
        engagedRaw.length > 0
          ? engagedRaw.map(m => m.replace('_Half', ' ½').replace('_Full', ' Full')).join(' + ')
          : 'Open (Pedals Up)';

      const expectedList = q.requiredMechs || (q.mechKey ? [q.mechKey] : []);
      const sortedEngaged = [...engagedRaw].sort().join(',');
      const sortedExpected = [...expectedList].sort().join(',');

      let isCorrect = sortedEngaged === sortedExpected || cleanChoice === q.answer;

      if (!isCorrect && q.moduleId === 'pedal-pivot' && q.pivotChordRoot && q.pivotChordQuality) {
        const targetChord = new Chord(q.pivotChordRoot, q.pivotChordQuality, 'any');
        const activeStrSet = q.grip
          ? q.grip.strings.map((r, idx) => (r ? idx : -1)).filter(idx => idx !== -1)
          : [];
        if (activeStrSet.length >= 3) {
          const check = validateSameFretVoiceLeadingPivot({
            psg,
            fret: q.targetFret ?? 0,
            gripStrings: q.grip!.strings,
            startingMechs: q.startingMechs || [],
            requiredMechs: engagedRaw,
            targetChord
          });
          const expectedTargetPcs = activeStrSet.map(sIdx => {
            const n = q.grip?.notesData?.[sIdx]?.note;
            return n ? n.getPitchClass() : -1;
          });
          const matchesExpectedTargetVoicing =
            expectedTargetPcs.every(pc => pc >= 0) &&
            check.targetPitchClasses.join(',') === expectedTargetPcs.join(',');

          if (check.valid && matchesExpectedTargetVoicing) {
            isCorrect = true;
          }
        }
      }

      handleAnswer(isCorrect, isCorrect ? q.answer : cleanChoice, q);
    },
    [psg, answeredCurrent, sessionFormat, attempted, score, streak, bestStreak, currentIdx, questions]
  );

  const strumUserConstructedGrip = React.useCallback(
    (stringsMap: Record<number, number>, engagedMap: Record<string, boolean>) => {
      const selectedEntries = Object.entries(stringsMap)
        .map(([sKey, fVal]) => ({ sIdx: Number(sKey), fret: fVal }))
        .filter(item => Number.isFinite(item.sIdx) && Number.isFinite(item.fret))
        .sort((a, b) => b.sIdx - a.sIdx); // Strum low string to high string
      if (selectedEntries.length === 0) return;

      soundEngine.init();
      const tempPsg = psg.getCopy();
      tempPsg.applyActuatedState(engagedMap);
      selectedEntries.forEach((item, idx) => {
        const cellD = tempPsg.getNoteAt(item.sIdx, item.fret);
        if (cellD.note) {
          soundEngine.playNote(cellD.note, {
            startNote: cellD.openFretNote,
            stringIdx: item.sIdx,
            fret: item.fret,
            delay: idx * 0.035,
            duration: 0.95
          });
        }
      });
    },
    [psg]
  );

  const evaluateChordInputSelection = React.useCallback(
    (q: QuizQuestion) => {
      const engagedRaw = Object.keys(userEngagedMechs).filter(k => userEngagedMechs[k]);
      const validation = validateChordInputSubmission({
        psg,
        selectedCells: userConstructedStrings,
        engagedMechs: engagedRaw,
        targetRoot: q.chordInputRoot || 'C',
        targetQuality: (q.chordInputType as TrainerChordQualityId) || 'maj',
        targetStringIndices: q.targetStringGroupIndices || null
      });

      handleAnswer(
        validation.isCorrect,
        validation.isCorrect ? q.answer : validation.userSummary,
        q
      );
    },
    [psg, userConstructedStrings, userEngagedMechs, answeredCurrent, sessionFormat, attempted, score, streak, bestStreak, currentIdx, questions]
  );

  // Enter key shortcut to submit Chord Input grip
  React.useEffect(() => {
    if (!sessionActive || answeredCurrent || !currentQ || currentQ.moduleId !== 'chord-input') {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && Object.keys(userConstructedStrings).length >= 3) {
        e.preventDefault();
        evaluateChordInputSelection(currentQ);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sessionActive, answeredCurrent, currentQ, userConstructedStrings, evaluateChordInputSelection]);

  React.useEffect(() => {
    if (!quizInteractionRef) return;
    if (!sessionActive || !currentQ || answeredCurrent) {
      quizInteractionRef.current = {
        onCellClick: (s, f, cellD) => {
          if (cellD.note) {
            soundEngine.playNote(cellD.note, {
              startNote: cellD.openFretNote,
              stringIdx: s,
              fret: f
            });
          }
        }
      };
      return;
    }

    quizInteractionRef.current = {
      onFretClick: (f: number) => {
        if (currentQ.moduleId === 'string-target') {
          const targetS = currentQ.targetStringIdx ?? 0;
          const tempPsg = psg.getCopy();
          tempPsg.applyActuatedState(currentQ.mechKey ? { [currentQ.mechKey]: true } : {});
          const cell = tempPsg.getNoteAt(targetS, f);
          const isAns = Boolean(
            cell.note &&
              currentQ.targetNoteName &&
              cell.note.getPitchClass() === Note.pitchClassFromName(currentQ.targetNoteName)
          );
          setUserClickedCell({ stringIdx: targetS, fret: f });
          handleAnswer(isAns, `Fret ${f}`, currentQ);
          return;
        }

        if (currentQ.moduleId === 'chord-input') {
          const existingStrings = Object.keys(userConstructedStrings)
            .map(Number)
            .filter(Number.isFinite);
          const targetGroup =
            currentQ.targetStringGroupIndices && currentQ.targetStringGroupIndices.length > 0
              ? currentQ.targetStringGroupIndices
              : existingStrings.length >= (currentQ.chordInputRequiredNotes || 3)
              ? existingStrings
              : (currentQ.chordInputRequiredNotes || 3) >= 4
              ? [3, 4, 5, 7]
              : [3, 4, 5];

          const nextMap: Record<number, number> = {};
          targetGroup.forEach((sIdx: number) => {
            if (sIdx >= 0 && sIdx < psg.notes.length) {
              nextMap[sIdx] = f;
            }
          });
          setUserConstructedStrings(nextMap);
          strumUserConstructedGrip(nextMap, userEngagedMechs);
        }
      },
      onCellClick: (s: number, f: number, cellD: NoteCellData) => {
        if (currentQ.moduleId === 'string-target') {
          const targetS = currentQ.targetStringIdx ?? s;
          const tempPsg = psg.getCopy();
          tempPsg.applyActuatedState(currentQ.mechKey ? { [currentQ.mechKey]: true } : {});
          const cell = tempPsg.getNoteAt(targetS, f);
          const isAns = Boolean(
            s === targetS &&
              cell.note &&
              currentQ.targetNoteName &&
              cell.note.getPitchClass() === Note.pitchClassFromName(currentQ.targetNoteName)
          );
          setUserClickedCell({ stringIdx: s, fret: f });
          handleAnswer(isAns, `Fret ${f}`, currentQ);
          return;
        }

        if (currentQ.moduleId === 'chord-input') {
          // Single-fret-per-string click logic with SILENT DESELECTION on re-click
          if (userConstructedStrings[s] === f) {
            setUserConstructedStrings(prev => {
              const next = { ...prev };
              delete next[s];
              return next;
            });
            // Silent deselection: do NOT play any note audio when deselecting a cell!
            return;
          }

          setUserConstructedStrings(prev => ({
            ...prev,
            [s]: f
          }));

          const tempPsg = psg.getCopy();
          tempPsg.applyActuatedState(userEngagedMechs);
          const activeCell = tempPsg.getNoteAt(s, f);
          if (activeCell.note) {
            soundEngine.init();
            soundEngine.playNote(activeCell.note, {
              startNote: activeCell.openFretNote,
              stringIdx: s,
              fret: f
            });
          }
          return;
        }

        if (currentQ.moduleId === 'staff-sightread' || currentQ.moduleId === 'etude-sightread') {
          const engagedUserList = Object.keys(userEngagedMechs).filter(k => userEngagedMechs[k]);
          const engagedActuatedList = Object.keys(psg.actuated).filter(k => psg.actuated[k]);
          const effectiveEngaged =
            engagedUserList.length > 0 ? engagedUserList : engagedActuatedList;
          const expectedMidi =
            currentQ.targetMidi ?? currentQ.previewNote?.num ?? 60;

          const validation = validateStaffSightreadSubmission({
            psg,
            targetMidi: expectedMidi,
            clickedStringIdx: s,
            clickedFret: f,
            engagedMechs: effectiveEngaged,
            canonicalAnswerLabel: currentQ.answer
          });

          const isCorrect =
            validation.isCorrect ||
            (s === currentQ.targetStringIdx &&
              f === currentQ.targetFret &&
              effectiveEngaged.length === (currentQ.requiredMechs?.length || 0));

          setUserClickedCell({ stringIdx: s, fret: f });
          handleAnswer(
            isCorrect,
            validation.userChoiceLabel || currentQ.answer,
            currentQ
          );
          return;
        }

        if (cellD.note) {
          soundEngine.playNote(cellD.note, {
            startNote: cellD.openFretNote,
            stringIdx: s,
            fret: f
          });
        }
      },
      onPedalToggle: (_mech: string, nextActuated: Record<string, boolean>) => {
        setUserEngagedMechs({ ...nextActuated });
        const targetFret = currentQ.targetFret ?? 0;
        const tempPsg = psg.getCopy();
        tempPsg.applyActuatedState(nextActuated);
        if (currentQ.moduleId === 'chord-input') {
          if (Object.keys(userConstructedStrings).length > 0) {
            strumUserConstructedGrip(userConstructedStrings, nextActuated);
          }
          return;
        }
        if (currentQ.targetStringIdx !== undefined) {
          const cellD = tempPsg.getNoteAt(currentQ.targetStringIdx, targetFret);
          if (cellD.note) {
            soundEngine.playNote(cellD.note, {
              startNote: cellD.openFretNote,
              stringIdx: currentQ.targetStringIdx,
              fret: targetFret
            });
          }
        } else if (currentQ.moduleId === 'pedal-pivot' && currentQ.grip) {
          const notesAtFret = tempPsg.getNotesAt(targetFret);
          onStrumGrip(notesAtFret, currentQ.grip.strings);
        }
      }
    };
  }, [
    quizInteractionRef,
    sessionActive,
    currentQ,
    answeredCurrent,
    psg,
    userConstructedStrings,
    userEngagedMechs,
    strumUserConstructedGrip,
    evaluatePedalBaySelection
  ]);

  // Synchronize the persistent top <Fretboard /> and <PedalKneeLeverBay /> with the active question
  React.useEffect(() => {
    if (!onSyncQuizNeckState) return;

    if (!sessionActive || !currentQ) {
      if (mode !== 'levels') return;
      onSyncQuizNeckState({
        actuated: {},
        highlightedFret: 0,
        activeGripOverride: null,
        quizFretboardConfig: {
          blindMode: true,
          isAnswered: false,
          instructionBanner: 'Blind Quiz Mode',
          cellBadges: []
        },
        quizInteractivePrompt: null
      });
      return;
    }

    const modId = currentQ.moduleId || '';
    const isCorrect = Boolean(lastFeedback?.isCorrect);
    if (typeof currentQ.preferFlats === 'boolean') {
      Note.setGlobalPreferFlats(currentQ.preferFlats);
    }

    // 1. FRETBOARD NOTE RADAR & FRETBOARD MATH CHAINS
    if (modId === 'note-radar' || modId === 'fretboard-math') {
      const sIdx = currentQ.targetStringIdx ?? 0;
      const f = currentQ.targetFret ?? 0;
      const actMap: Record<string, boolean> = {};
      if (modId === 'note-radar' || answeredCurrent) {
        (currentQ.requiredMechs || []).forEach(m => {
          actMap[m] = true;
        });
      }

      const radarPc =
        currentQ.previewNote?.getPitchClass() ?? Note.pitchClassFromName(currentQ.answer || 'C');

      onSyncQuizNeckState({
        actuated: actMap,
        highlightedFret: modId === 'fretboard-math' && !answeredCurrent ? 0 : f,
        activeGripOverride: null,
        quizFretboardConfig: {
          blindMode: true,
          isAnswered: answeredCurrent,
          highlightedStringIdx: modId === 'fretboard-math' && !answeredCurrent ? undefined : sIdx,
          instructionBanner: answeredCurrent
            ? `✓ String ${sIdx + 1} · Fret ${f} = ${currentQ.answer}`
            : modId === 'fretboard-math'
            ? 'Visualize Fretboard Math Chain Mentally'
            : `Note Radar: S${sIdx + 1} · Fret ${f}`,
          revealMusicalObject: answeredCurrent
            ? createPitchRevealMusicalObject({
                targetPitchClass: radarPc,
                label: `${currentQ.answer} Unisons & Octaves`
              })
            : null,
          revealContextLabel: answeredCurrent ? `${currentQ.answer} Locations` : undefined,
          cellBadges:
            modId === 'fretboard-math' && !answeredCurrent
              ? []
              : [
                  {
                    stringIdx: sIdx,
                    fret: f,
                    label: answeredCurrent
                      ? isCorrect
                        ? `✓ ${currentQ.answer}`
                        : `✗ ${currentQ.answer}`
                      : '? PITCH',
                    variant: answeredCurrent
                      ? isCorrect
                        ? 'quiz-correct'
                        : 'quiz-wrong'
                      : 'quiz-target'
                  }
                ]
        },
        quizInteractivePrompt: null
      });
      return;
    }

    // 2. STRING TARGET FINDER
    if (modId === 'string-target') {
      const sIdx = currentQ.targetStringIdx ?? 0;
      const targetFret = currentQ.targetFret ?? 0;
      const actMap: Record<string, boolean> = {};
      (currentQ.requiredMechs || []).forEach(m => {
        actMap[m] = true;
      });

      const badges: QuizFretboardCellBadge[] = [];
      if (!answeredCurrent) {
        for (let f = 0; f <= 12; f++) {
          badges.push({
            stringIdx: sIdx,
            fret: f,
            label: `Fr ${f}`,
            variant: 'quiz-clickable'
          });
        }
      } else {
        badges.push({
          stringIdx: sIdx,
          fret: targetFret,
          label: `✓ ${currentQ.targetNoteName} (Fr ${targetFret})`,
          variant: 'quiz-correct'
        });
        if (!isCorrect && userClickedCell && userClickedCell.fret !== targetFret) {
          badges.push({
            stringIdx: userClickedCell.stringIdx,
            fret: userClickedCell.fret,
            label: `✗ Fr ${userClickedCell.fret}`,
            variant: 'quiz-wrong'
          });
        }
      }

      const targetPc = Note.pitchClassFromName(currentQ.targetNoteName || 'C');

      onSyncQuizNeckState({
        actuated: actMap,
        highlightedFret: answeredCurrent ? targetFret : 0,
        activeGripOverride: null,
        quizFretboardConfig: {
          blindMode: true,
          isAnswered: answeredCurrent,
          highlightedStringIdx: sIdx,
          instructionBanner: answeredCurrent
            ? `✓ ${currentQ.targetNoteName} on S${sIdx + 1} = Fret ${targetFret}`
            : `Click [ ${currentQ.targetNoteName} ] on String ${sIdx + 1}`,
          revealMusicalObject: answeredCurrent
            ? createPitchRevealMusicalObject({
                targetPitchClass: targetPc,
                label: `${currentQ.targetNoteName} Locations`
              })
            : null,
          revealContextLabel: answeredCurrent
            ? `${currentQ.targetNoteName} Locations`
            : undefined,
          cellBadges: badges
        },
        quizInteractivePrompt: null
      });
      return;
    }

    // 3. COPEDENT CHANGER & SPLIT MECHANICS
    if (modId === 'copedent-mech') {
      const sIdx = currentQ.targetStringIdx ?? 0;
      const targetF = currentQ.targetFret ?? 0;
      const targetMechs: Record<string, boolean> = {};
      (currentQ.requiredMechs || []).forEach(m => {
        targetMechs[m] = true;
      });
      const activeActuated = answeredCurrent ? targetMechs : userEngagedMechs;
      const engagedLabels = Object.keys(activeActuated)
        .filter(k => activeActuated[k])
        .map(m => m.replace('_Half', ' ½').replace('_Full', ' Full'));

      const pulledPc = currentQ.previewNote?.getPitchClass() ?? 0;
      const openPc = currentQ.previewStartNote?.getPitchClass() ?? null;
      const pullLabel = `${currentQ.previewStartNote?.getName() || ''} → ${currentQ.previewNote?.getName() || ''}`;

      onSyncQuizNeckState({
        actuated: activeActuated,
        highlightedFret: targetF,
        activeGripOverride: null,
        quizFretboardConfig: {
          blindMode: true,
          isAnswered: answeredCurrent,
          highlightedStringIdx: sIdx,
          instructionBanner: answeredCurrent
            ? `✓ ${currentQ.answer} pulls String ${sIdx + 1}`
            : `Select Pedal/Lever for String ${sIdx + 1} @ Fret ${targetF}`,
          revealMusicalObject: answeredCurrent
            ? createPitchRevealMusicalObject({
                targetPitchClass: pulledPc,
                secondaryPitchClass: openPc,
                label: pullLabel
              })
            : null,
          revealContextLabel: answeredCurrent
            ? `${currentQ.answer} (${pullLabel})`
            : undefined,
          cellBadges: [
            {
              stringIdx: sIdx,
              fret: targetF,
              label: answeredCurrent
                ? isCorrect
                  ? `✓ ${currentQ.answer}`
                  : `✗ ${currentQ.answer}`
                : `TARGET S${sIdx + 1}`,
              variant: answeredCurrent
                ? isCorrect
                  ? 'quiz-correct'
                  : 'quiz-wrong'
                : 'quiz-target'
            }
          ]
        },
        quizInteractivePrompt: !answeredCurrent
          ? {
              active: true,
              promptLabel: `Select the Pedal or Knee Lever that pulls String ${sIdx + 1} at Fret ${targetF}`,
              engagedMechs: engagedLabels,
              canSubmit: engagedLabels.length > 0,
              onSubmitMechs: () => evaluatePedalBaySelection(userEngagedMechs, currentQ)
            }
          : null
      });
      return;
    }

    // 4. GRIP VOICING ANATOMY
    if (modId === 'grip-anatomy' && currentQ.grip) {
      const g = currentQ.grip;
      const targetS = currentQ.targetStringIdx ?? 0;
      const actMap: Record<string, boolean> = {};
      (g.mechList || []).forEach(m => {
        actMap[m] = true;
      });

      const activeGripIndices: number[] = [];
      const badges: QuizFretboardCellBadge[] = [];
      g.strings.forEach((role, sIdx) => {
        if (!role) return;
        activeGripIndices.push(sIdx);
        const sFret = g.stringFrets && g.stringFrets[sIdx] !== null ? g.stringFrets[sIdx]! : g.fret;
        if (sIdx === targetS) {
          badges.push({
            stringIdx: sIdx,
            fret: sFret,
            label: answeredCurrent
              ? isCorrect
                ? `✓ ${role} (${currentQ.answer})`
                : `✗ ${role} (${currentQ.answer})`
              : '? ROLE',
            variant: answeredCurrent
              ? isCorrect
                ? 'quiz-correct'
                : 'quiz-wrong'
              : 'quiz-target'
          });
        } else {
          badges.push({
            stringIdx: sIdx,
            fret: sFret,
            label: answeredCurrent ? `${role}` : '● GRIP',
            variant: 'quiz-grip'
          });
        }
      });

      onSyncQuizNeckState({
        actuated: actMap,
        highlightedFret: g.fret,
        activeGripOverride: answeredCurrent ? g : null,
        quizFretboardConfig: {
          blindMode: true,
          isAnswered: answeredCurrent,
          highlightedStringIdx: targetS,
          dimNonGripStrings: true,
          activeGripStringIndices: activeGripIndices,
          instructionBanner: answeredCurrent
            ? `✓ S${targetS + 1} in ${g.chord?.name || 'Grip'} = ${currentQ.answer}`
            : `Role of '?' on String ${targetS + 1} (${g.chord?.name || ''})`,
          revealMusicalObject: answeredCurrent ? g.chord || null : null,
          revealContextLabel: answeredCurrent
            ? `${g.chord?.name || 'Chord'} Tones`
            : undefined,
          cellBadges: badges
        },
        quizInteractivePrompt: null
      });
      return;
    }

    // 5. GRIP CHORD ID (NAME THAT GRIP)
    if (modId === 'grip-chord-id' && currentQ.grip) {
      const g = currentQ.grip;
      const actMap: Record<string, boolean> = {};
      (g.mechList || []).forEach(m => {
        actMap[m] = true;
      });

      const activeGripIndices: number[] = [];
      const badges: QuizFretboardCellBadge[] = [];
      g.strings.forEach((role, sIdx) => {
        if (!role) return;
        activeGripIndices.push(sIdx);
        const sFret = g.stringFrets && g.stringFrets[sIdx] !== null ? g.stringFrets[sIdx]! : g.fret;
        const noteName =
          g.notesData?.[sIdx]?.note?.getName(
            typeof currentQ.preferFlats === 'boolean' ? currentQ.preferFlats : Note.globalPreferFlats
          ) || '';
        badges.push({
          stringIdx: sIdx,
          fret: sFret,
          label: answeredCurrent ? `✓ ${noteName} (${role})` : `? S${sIdx + 1}`,
          variant: answeredCurrent
            ? isCorrect
              ? 'quiz-correct'
              : 'quiz-grip'
            : 'quiz-target'
        });
      });

      const revealChordObj =
        g.chord ||
        createChordRevealMusicalObject({
          rootName: currentQ.acceptedIdentities?.[0]?.root || currentQ.bassRootNote || 'C',
          label: currentQ.answer
        });

      onSyncQuizNeckState({
        actuated: actMap,
        highlightedFret: g.fret,
        activeGripOverride: answeredCurrent ? g : null,
        quizFretboardConfig: {
          blindMode: true,
          isAnswered: answeredCurrent,
          dimNonGripStrings: true,
          activeGripStringIndices: activeGripIndices,
          instructionBanner: answeredCurrent
            ? `✓ Grip = ${currentQ.answer}`
            : `Name the ${activeGripIndices.length}-String Grip @ Fret ${g.fret}`,
          revealMusicalObject: answeredCurrent ? revealChordObj : null,
          revealContextLabel: answeredCurrent ? `${currentQ.answer} Chord Tones` : undefined,
          cellBadges: badges
        },
        quizInteractivePrompt: null
      });
      return;
    }

    // 5A. CHORD INPUT (CONSTRUCT CHORD ON NECK)
    if (modId === 'chord-input') {
      const targetMechs: Record<string, boolean> = {};
      (currentQ.requiredMechs || []).forEach(m => {
        targetMechs[m] = true;
      });
      const activeActuated = answeredCurrent ? targetMechs : userEngagedMechs;
      const engagedLabels = Object.keys(activeActuated)
        .filter(k => activeActuated[k])
        .map(m => m.replace('_Half', ' ½').replace('_Full', ' Full'));

      const targetGroup = currentQ.targetStringGroupIndices || [];
      const userEntries = Object.entries(userConstructedStrings)
        .map(([sKey, fret]) => ({ stringIdx: Number(sKey), fret }))
        .filter(item => Number.isFinite(item.stringIdx) && Number.isFinite(item.fret));

      const badges: QuizFretboardCellBadge[] = [];
      if (!answeredCurrent) {
        userEntries.forEach(item => {
          badges.push({
            stringIdx: item.stringIdx,
            fret: item.fret,
            label: `● S${item.stringIdx + 1}·F${item.fret}`,
            variant: 'quiz-target'
          });
        });
      } else if (currentQ.grip) {
        const g = currentQ.grip;
        g.strings.forEach((role, sIdx) => {
          if (!role) return;
          const sFret = g.stringFrets && g.stringFrets[sIdx] !== null ? g.stringFrets[sIdx]! : g.fret;
          const noteName =
          g.notesData?.[sIdx]?.note?.getName(
            typeof currentQ.preferFlats === 'boolean' ? currentQ.preferFlats : Note.globalPreferFlats
          ) || '';
          badges.push({
            stringIdx: sIdx,
            fret: sFret,
            label: `✓ ${noteName} (${role})`,
            variant: 'quiz-correct'
          });
        });
        if (!isCorrect) {
          userEntries.forEach(item => {
            const matchesCanonical = badges.some(
              b => b.stringIdx === item.stringIdx && b.fret === item.fret
            );
            if (!matchesCanonical) {
              badges.push({
                stringIdx: item.stringIdx,
                fret: item.fret,
                label: `✗ S${item.stringIdx + 1}·F${item.fret}`,
                variant: 'quiz-wrong'
              });
            }
          });
        }
      }

      const chordObj = createChordRevealMusicalObject({
        rootName: currentQ.chordInputRoot || 'C',
        chordTypeKey: (currentQ.chordInputType as TrainerChordQualityId) || 'maj',
        label: currentQ.chordInputSymbol || currentQ.answer
      });

      onSyncQuizNeckState({
        actuated: activeActuated,
        highlightedFret: answeredCurrent
          ? currentQ.targetFret ?? 0
          : userEntries[0]?.fret ?? 0,
        activeGripOverride: answeredCurrent && currentQ.grip ? currentQ.grip : null,
        quizFretboardConfig: {
          blindMode: true,
          isAnswered: answeredCurrent,
          highlightedStringIndices: targetGroup.length > 0 ? targetGroup : undefined,
          dimNonGripStrings: targetGroup.length > 0,
          activeGripStringIndices:
            targetGroup.length > 0
              ? targetGroup
              : userEntries.map(u => u.stringIdx),
          instructionBanner: answeredCurrent
            ? `✓ ${currentQ.chordInputSymbol || currentQ.answer}`
            : `Construct [ ${currentQ.chordInputSymbol || ''} ]${
                currentQ.targetStringGroupLabel ? ` on ${currentQ.targetStringGroupLabel}` : ''
              } (${userEntries.length}/${currentQ.chordInputRequiredNotes || 3} strings placed)`,
          revealMusicalObject: answeredCurrent ? chordObj : null,
          revealContextLabel: answeredCurrent
            ? `${currentQ.chordInputSymbol || chordObj.name} Chord Tones`
            : undefined,
          cellBadges: badges
        },
        quizInteractivePrompt: !answeredCurrent
          ? {
              active: true,
              promptLabel: `Engage any needed Pedals/Levers & click Fretboard cells (or Fret Header number) to build [ ${
                currentQ.chordInputSymbol || ''
              } ]`,
              engagedMechs: engagedLabels,
              canSubmit: userEntries.length >= (currentQ.chordInputRequiredNotes || 3),
              onSubmitMechs: () => evaluateChordInputSelection(currentQ)
            }
          : null
      });
      return;
    }

    // 5B. NAME THAT INTERVAL (TWO-NODE DYAD & CLEAN SINGLE-TARGET BAND CHORD CONTEXT)
    if (modId === 'name-that-interval' && currentQ.intervalNodeA && currentQ.intervalNodeB) {
      const nodeA = currentQ.intervalNodeA;
      const nodeB = currentQ.intervalNodeB;
      const actMap: Record<string, boolean> = {};
      (currentQ.requiredMechs || []).forEach(m => {
        actMap[m] = true;
      });

      const isBandContext = currentQ.intervalVariant === 'band_chord' && Boolean(currentQ.bandChordSymbol);
      const isSingleTargetBand = isBandContext && nodeA.stringIdx < 0;
      const activeIndices = isSingleTargetBand ? [nodeB.stringIdx] : [nodeA.stringIdx, nodeB.stringIdx];
      const centerFret = isSingleTargetBand
        ? nodeB.fret
        : currentQ.targetFret ?? Math.round((nodeA.fret + nodeB.fret) / 2);

      const badges: QuizFretboardCellBadge[] = isSingleTargetBand
        ? [
            {
              stringIdx: nodeB.stringIdx,
              fret: nodeB.fret,
              label: answeredCurrent
                ? `✓ ${nodeB.noteName} (${currentQ.answer})`
                : `? S${nodeB.stringIdx + 1}`,
              variant: answeredCurrent
                ? isCorrect
                  ? 'quiz-correct'
                  : 'quiz-wrong'
                : 'quiz-target'
            }
          ]
        : [
            {
              stringIdx: nodeA.stringIdx,
              fret: nodeA.fret,
              label: answeredCurrent
                ? `✓ ${nodeA.noteName}${isBandContext ? ' (Root)' : ''}`
                : isBandContext
                ? `${currentQ.bandChordRoot || 'ROOT'} (S${nodeA.stringIdx + 1})`
                : `● NODE 1 (S${nodeA.stringIdx + 1})`,
              variant: answeredCurrent
                ? isCorrect
                  ? 'quiz-correct'
                  : 'quiz-grip'
                : isBandContext
                ? 'quiz-grip'
                : 'quiz-target'
            },
            {
              stringIdx: nodeB.stringIdx,
              fret: nodeB.fret,
              label: answeredCurrent
                ? `✓ ${nodeB.noteName} (${currentQ.answer})`
                : `? NODE 2 (S${nodeB.stringIdx + 1})`,
              variant: answeredCurrent
                ? isCorrect
                  ? 'quiz-correct'
                  : 'quiz-wrong'
                : 'quiz-target'
            }
          ];

      const intervalContextLabel = isBandContext
        ? `${currentQ.bandChordSymbol} (${nodeA.noteName} → ${nodeB.noteName})`
        : `${nodeA.noteName} ↔ ${nodeB.noteName} (${currentQ.answer})`;

      onSyncQuizNeckState({
        actuated: actMap,
        highlightedFret: centerFret,
        activeGripOverride: null,
        quizFretboardConfig: {
          blindMode: true,
          isAnswered: answeredCurrent,
          highlightedStringIdx: nodeB.stringIdx,
          highlightedStringIndices: activeIndices,
          dimNonGripStrings: true,
          activeGripStringIndices: activeIndices,
          instructionBanner: answeredCurrent
            ? `✓ Interval = ${currentQ.answer} (${nodeA.noteName} → ${nodeB.noteName})`
            : isSingleTargetBand
            ? `Band Playing [ ${currentQ.bandChordSymbol} ] — Role of S${nodeB.stringIdx + 1} @ Fret ${nodeB.fret}`
            : isBandContext
            ? `Band Playing [ ${currentQ.bandChordSymbol} ] — ID Interval: S${nodeA.stringIdx + 1}@Fr ${nodeA.fret} ↔ S${nodeB.stringIdx + 1}@Fr ${nodeB.fret}`
            : `Name That Interval: S${nodeA.stringIdx + 1}@Fr ${nodeA.fret} ↔ S${nodeB.stringIdx + 1}@Fr ${nodeB.fret}`,
          revealMusicalObject: answeredCurrent
            ? createIntervalRevealMusicalObject({
                nodeAPitchClass: nodeA.midi % 12,
                nodeBPitchClass: nodeB.midi % 12,
                semitones: currentQ.intervalSemitones ?? Math.abs(nodeA.midi - nodeB.midi),
                bandChordRoot: currentQ.bandChordRoot,
                bandChordQuality: currentQ.bandChordQuality,
                label: intervalContextLabel
              })
            : null,
          revealContextLabel: answeredCurrent ? intervalContextLabel : undefined,
          cellBadges: badges
        },
        quizInteractivePrompt: null
      });
      return;
    }

    // 6. SAME-FRET VOICE-LEADING PIVOT (VIABLE 3- & 4-NOTE GRIPS)
    if (modId === 'pedal-pivot') {
      const f = currentQ.targetFret ?? 0;
      const targetMechs: Record<string, boolean> = {};
      (currentQ.requiredMechs || []).forEach(m => {
        targetMechs[m] = true;
      });
      const activeActuated = answeredCurrent ? targetMechs : userEngagedMechs;
      const engagedLabels = Object.keys(activeActuated)
        .filter(k => activeActuated[k])
        .map(m => m.replace('_Half', ' ½').replace('_Full', ' Full'));

      const activeGripIndices: number[] = [];
      const badges: QuizFretboardCellBadge[] = [];
      const displayGrip = answeredCurrent ? currentQ.grip : currentQ.startingGrip || currentQ.grip;
      if (displayGrip) {
        displayGrip.strings.forEach((role, sIdx) => {
          if (!role) return;
          activeGripIndices.push(sIdx);
          const startRole = currentQ.startingGrip?.strings?.[sIdx] || role;
          const targetRole = currentQ.grip?.strings?.[sIdx] || role;
          const startMidi = currentQ.startingGrip?.notesData?.[sIdx]?.note?.num;
          const targetMidi = currentQ.grip?.notesData?.[sIdx]?.note?.num;
          const deltaSemi =
            typeof startMidi === 'number' && typeof targetMidi === 'number'
              ? targetMidi - startMidi
              : 0;
          const pullDirArrow =
            deltaSemi > 0 ? `↑+${deltaSemi}` : deltaSemi < 0 ? `↓${deltaSemi}` : 'Common';
          badges.push({
            stringIdx: sIdx,
            fret: f,
            label: answeredCurrent
              ? `${deltaSemi === 0 ? '● Common' : pullDirArrow} (${targetRole})`
              : `● S${sIdx + 1} (${startRole})`,
            variant: answeredCurrent
              ? deltaSemi === 0
                ? 'quiz-grip'
                : isCorrect
                ? 'quiz-correct'
                : 'quiz-target'
              : 'quiz-target'
          });
        });
      }

      onSyncQuizNeckState({
        actuated: activeActuated,
        highlightedFret: f,
        activeGripOverride: answeredCurrent ? currentQ.grip || null : null,
        quizFretboardConfig: {
          blindMode: true,
          isAnswered: answeredCurrent,
          dimNonGripStrings: activeGripIndices.length > 0,
          activeGripStringIndices: activeGripIndices,
          instructionBanner: answeredCurrent
            ? `✓ ${currentQ.answer} pivots into ${currentQ.grip?.chord?.name || ''}`
            : `Same-Fret Pivot @ Fret ${f}`,
          revealMusicalObject: answeredCurrent ? currentQ.grip?.chord || null : null,
          revealContextLabel: answeredCurrent
            ? `${currentQ.grip?.chord?.name || 'Target'} Chord Tones`
            : undefined,
          cellBadges: badges
        },
        quizInteractivePrompt: !answeredCurrent
          ? {
              active: true,
              promptLabel: `Select Pedals/Levers to pivot Fret ${f} into ${currentQ.grip?.chord?.name || 'target chord'}`,
              engagedMechs: engagedLabels,
              canSubmit: engagedLabels.length > 0,
              onSubmitMechs: () => evaluatePedalBaySelection(userEngagedMechs, currentQ)
            }
          : null
      });
      return;
    }

    // 7. STANDARD STAFF & 4-BAR ETUDE SIGHT-READING
    if (modId === 'staff-sightread' || modId === 'etude-sightread') {
      const targetS = currentQ.targetStringIdx ?? 0;
      const targetF = currentQ.targetFret ?? 0;
      const targetMechs: Record<string, boolean> = {};
      (currentQ.requiredMechs || []).forEach(m => {
        targetMechs[m] = true;
      });
      const activeActuated = answeredCurrent
        ? isCorrect && userClickedCell && (userClickedCell.stringIdx !== targetS || userClickedCell.fret !== targetF)
          ? userEngagedMechs
          : targetMechs
        : userEngagedMechs;
      const engagedLabels = Object.keys(activeActuated)
        .filter(k => activeActuated[k])
        .map(m => m.replace('_Half', ' ½').replace('_Full', ' Full'));

      const badges: QuizFretboardCellBadge[] = [];
      const seenBadgeCoords = new Set<string>();
      const pushBadge = (b: QuizFretboardCellBadge) => {
        const key = `${b.stringIdx}:${b.fret}`;
        if (seenBadgeCoords.has(key)) return;
        seenBadgeCoords.add(key);
        badges.push(b);
      };

      if (answeredCurrent) {
        if (isCorrect && userClickedCell) {
          pushBadge({
            stringIdx: userClickedCell.stringIdx,
            fret: userClickedCell.fret,
            label: `✓ S${userClickedCell.stringIdx + 1}·F${userClickedCell.fret}`,
            variant: 'quiz-correct'
          });
        }
        pushBadge({
          stringIdx: targetS,
          fret: targetF,
          label: `✓ S${targetS + 1}·F${targetF}`,
          variant: 'quiz-correct'
        });
        if (currentQ.targetMidi !== undefined) {
          const equivOpen = findAllFretboardPositionsForMidi(
            psg,
            currentQ.targetMidi,
            fretRange,
            false
          );
          equivOpen.forEach(pos => {
            pushBadge({
              stringIdx: pos.stringIdx,
              fret: pos.fret,
              label: `✓ S${pos.stringIdx + 1}·F${pos.fret}`,
              variant: 'quiz-correct'
            });
          });
        }
        if (
          !isCorrect &&
          userClickedCell &&
          (userClickedCell.stringIdx !== targetS || userClickedCell.fret !== targetF)
        ) {
          pushBadge({
            stringIdx: userClickedCell.stringIdx,
            fret: userClickedCell.fret,
            label: `✗ S${userClickedCell.stringIdx + 1}·F${userClickedCell.fret}`,
            variant: 'quiz-wrong'
          });
        }
      }

      const staffNoteName = currentQ.previewNote?.getName() || 'C';
      const staffPc = currentQ.previewNote?.getPitchClass() ?? ((currentQ.targetMidi ?? 60) % 12);
      const revealPrimaryPos =
        answeredCurrent && isCorrect && lastFeedback?.userChoice
          ? lastFeedback.userChoice
          : currentQ.answer;

      onSyncQuizNeckState({
        actuated: activeActuated,
        highlightedFret: answeredCurrent
          ? isCorrect && userClickedCell
            ? userClickedCell.fret
            : targetF
          : 0,
        activeGripOverride: null,
        quizFretboardConfig: {
          blindMode: true,
          isAnswered: answeredCurrent,
          highlightedStringIdx: answeredCurrent
            ? isCorrect && userClickedCell
              ? userClickedCell.stringIdx
              : targetS
            : undefined,
          instructionBanner: answeredCurrent
            ? `✓ Staff Note = ${revealPrimaryPos}`
            : 'Sight-Read Staff Note on Neck',
          revealMusicalObject: answeredCurrent
            ? createPitchRevealMusicalObject({
                targetPitchClass: staffPc,
                label: `${staffNoteName} Locations`
              })
            : null,
          revealContextLabel: answeredCurrent
            ? `${currentQ.previewNote?.getNameWithOctave() || staffNoteName} Locations`
            : undefined,
          cellBadges: badges
        },
        quizInteractivePrompt: !answeredCurrent
          ? {
              active: true,
              promptLabel: 'Toggle any needed Pedal/Lever, then click any matching (String, Fret) cell above',
              engagedMechs: engagedLabels,
              canSubmit: false,
              onSubmitMechs: () => {}
            }
          : null
      });
      return;
    }

    // 8. FUNCTIONAL EAR TRAINING (8 Modules)
    const badges: QuizFretboardCellBadge[] = [];
    let earFret = 0;
    const earActuated: Record<string, boolean> = {};

    if (currentQ.grip) {
      const g = currentQ.grip;
      earFret = g.fret;
      if (answeredCurrent) {
        (g.mechList || []).forEach(m => {
          earActuated[m] = true;
        });
      }
      g.strings.forEach((role, sIdx) => {
        if (!role) return;
        const sFret = g.stringFrets && g.stringFrets[sIdx] !== null ? g.stringFrets[sIdx]! : g.fret;
        badges.push({
          stringIdx: sIdx,
          fret: sFret,
          label: answeredCurrent ? `✓ ${role}` : '? VOICE',
          variant: answeredCurrent ? 'quiz-correct' : 'quiz-grip'
        });
      });
      if (answeredCurrent && currentQ.targetMidi) {
        const leadCell = findCleanFretboardCellForMidi(psg, currentQ.targetMidi, g.fret);
        badges.push({
          stringIdx: leadCell.stringIdx,
          fret: leadCell.fret,
          label: '★ LEAD',
          variant: 'quiz-target'
        });
      }
    } else if (currentQ.tonicMidi) {
      const tonicCell = findCleanFretboardCellForMidi(psg, currentQ.tonicMidi);
      earFret = tonicCell.fret;
      badges.push({
        stringIdx: tonicCell.stringIdx,
        fret: tonicCell.fret,
        label: currentQ.tonicLabel || 'TONIC REF',
        variant: 'quiz-grip'
      });

      if (answeredCurrent) {
        if (currentQ.targetMidi) {
          const targetCell = findCleanFretboardCellForMidi(psg, currentQ.targetMidi, tonicCell.fret);
          earFret = targetCell.fret;
          badges.push({
            stringIdx: targetCell.stringIdx,
            fret: targetCell.fret,
            label: isCorrect ? '✓ TARGET' : '★ TARGET',
            variant: isCorrect ? 'quiz-correct' : 'quiz-target'
          });
        } else if (currentQ.earSequenceNotes && currentQ.earSequenceNotes.length > 0) {
          currentQ.earSequenceNotes.slice(0, 4).forEach((n, idx) => {
            const c = findCleanFretboardCellForMidi(psg, n.midi, tonicCell.fret);
            badges.push({
              stringIdx: c.stringIdx,
              fret: c.fret,
              label: `♪ ${idx + 1}`,
              variant: 'quiz-correct'
            });
          });
        }
      }
    }

    let earRevealObject: { contains: (cellData: NoteCellData) => string | number; name?: string } | null = null;
    let earRevealLabel: string | undefined;

    if (answeredCurrent) {
      if (modId === 'ear-interval' && currentQ.tonicMidi && currentQ.targetMidi) {
        const nA = new Note(currentQ.tonicMidi);
        const nB = new Note(currentQ.targetMidi);
        earRevealLabel = `${nA.getName()} ↔ ${nB.getName()} (${currentQ.answer})`;
        earRevealObject = createIntervalRevealMusicalObject({
          nodeAPitchClass: currentQ.tonicMidi % 12,
          nodeBPitchClass: currentQ.targetMidi % 12,
          semitones: currentQ.intervalSemitones ?? Math.abs(currentQ.targetMidi - currentQ.tonicMidi),
          label: earRevealLabel
        });
      } else if (modId === 'ear-melody-over-chord' && currentQ.tonicMidi && currentQ.targetMidi) {
        const nA = new Note(currentQ.tonicMidi);
        const nB = new Note(currentQ.targetMidi);
        earRevealLabel = `${currentQ.bandChordSymbol || nA.getName()} + ${nB.getName()} (${currentQ.answer})`;
        earRevealObject = createIntervalRevealMusicalObject({
          nodeAPitchClass: currentQ.tonicMidi % 12,
          nodeBPitchClass: currentQ.targetMidi % 12,
          semitones: currentQ.intervalSemitones ?? Math.abs(currentQ.targetMidi - currentQ.tonicMidi),
          bandChordRoot: currentQ.bandChordRoot || nA.getName(),
          bandChordQuality: currentQ.bandChordQuality || 'M',
          label: earRevealLabel
        });
      } else if (currentQ.grip?.chord) {
        earRevealObject = currentQ.grip.chord;
        earRevealLabel = `${currentQ.grip.chord.name} Tones`;
      } else if (currentQ.tonicMidi) {
        const tonicNote = new Note(currentQ.tonicMidi);
        const seqIntervals =
          currentQ.earSequenceNotes && currentQ.earSequenceNotes.length > 0
            ? Array.from(
                new Set([
                  0,
                  ...currentQ.earSequenceNotes.map(n => ((n.midi - currentQ.tonicMidi!) % 12 + 12) % 12)
                ])
              )
            : [0, 2, 4, 5, 7, 9, 11];
        earRevealLabel = `${tonicNote.getName()} Key Context (${currentQ.answer})`;
        earRevealObject = createScaleRevealMusicalObject({
          rootPitchClass: currentQ.tonicMidi % 12,
          intervals: seqIntervals,
          targetPitchClass: currentQ.targetMidi !== undefined ? currentQ.targetMidi % 12 : null,
          label: earRevealLabel
        });
      }
    }

    onSyncQuizNeckState({
      actuated: earActuated,
      highlightedFret: earFret,
      activeGripOverride: answeredCurrent && currentQ.grip ? currentQ.grip : null,
      quizFretboardConfig: {
        blindMode: true,
        isAnswered: answeredCurrent,
        instructionBanner: answeredCurrent
          ? `✓ ${currentQ.answer}`
          : 'Ear Training Reference',
        revealMusicalObject: earRevealObject,
        revealContextLabel: earRevealLabel,
        cellBadges: badges
      },
      quizInteractivePrompt: null
    });
  }, [
    onSyncQuizNeckState,
    sessionActive,
    currentQ,
    answeredCurrent,
    lastFeedback,
    userEngagedMechs,
    userClickedCell,
    userConstructedStrings,
    psg,
    evaluatePedalBaySelection,
    evaluateChordInputSelection
  ]);

  const bestScore = scoreboard.reduce((max, s) => Math.max(max, s.score || 0), 0);
  const bestQpm = scoreboard.reduce((max, s) => Math.max(max, s.qpm || 0), 0);
  const bestHistoricalStreak = scoreboard.reduce((max, s) => Math.max(max, s.bestStreak || 0), 0);

  const renderFullPaletteAnswerBoard = (q: QuizQuestion) => {
    const boardType = q.boardType;

    // 0A. Interactive Neck & Pedal Bay Chord Input Construction Bar
    if (q.type === 'chord-input' || boardType === 'chord-input') {
      const placedEntries = Object.entries(userConstructedStrings)
        .map(([sKey, fVal]) => ({ stringIdx: Number(sKey), fret: fVal }))
        .filter(it => Number.isFinite(it.stringIdx) && Number.isFinite(it.fret))
        .sort((a, b) => a.stringIdx - b.stringIdx);
      const activeMechsList = Object.keys(userEngagedMechs)
        .filter(k => userEngagedMechs[k])
        .map(m => m.replace('_Half', ' ½').replace('_Full', ' Full'));
      const reqCount = q.chordInputRequiredNotes || 3;

      return (
        <div
          data-testid="full-palette-answer-board"
          data-board-type="chord-input"
          className="p-3 rounded-xl bg-slate-950 border border-indigo-500/50 space-y-2.5 font-mono text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              className="text-[11px] text-slate-300 flex flex-wrap items-center gap-2"
              data-tooltip="Click Fretboard cells (or Fret Header #) & toggle Pedals/Levers above. Click an active cell again to silently deselect."
            >
              <span>
                Strings ({placedEntries.length}/{reqCount}):{' '}
                <strong className="text-amber-300">
                  {placedEntries.length > 0
                    ? placedEntries.map(it => `S${it.stringIdx + 1}@F${it.fret}`).join(', ')
                    : 'None'}
                </strong>
              </span>
              <span>·</span>
              <span>
                Pedals:{' '}
                <strong className="text-emerald-300">
                  {activeMechsList.length > 0 ? activeMechsList.join(' + ') : 'Open'}
                </strong>
              </span>
              {q.targetStringGroupLabel && (
                <>
                  <span>·</span>
                  <span className="px-1.5 py-0.5 rounded bg-indigo-950 border border-indigo-500/40 text-indigo-200 font-bold">
                    Target: {q.targetStringGroupLabel}
                  </span>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-testid="chord-input-strum-btn"
                disabled={placedEntries.length === 0}
                onClick={() => strumUserConstructedGrip(userConstructedStrings, userEngagedMechs)}
                data-tooltip="Audition constructed grip"
                className="min-h-[42px] touch-manipulation px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-600 text-amber-300 font-extrabold text-xs cursor-pointer"
              >
                Strum Grip
              </button>
              {!answeredCurrent && (
                <>
                  <button
                    type="button"
                    data-testid="chord-input-clear-btn"
                    onClick={() => {
                      setUserConstructedStrings({});
                      setUserEngagedMechs({});
                    }}
                    data-tooltip="Clear selected strings and pedals"
                    className="min-h-[42px] touch-manipulation px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-rose-950/60 border border-slate-700 hover:border-rose-500/50 text-slate-300 hover:text-rose-200 font-bold text-xs cursor-pointer"
                  >
                    ✕ Clear Grip
                  </button>
                  <button
                    type="button"
                    data-testid="chord-input-submit-btn"
                    disabled={placedEntries.length < 3}
                    onClick={() => evaluateChordInputSelection(q)}
                    data-tooltip="Submit constructed chord grip (Shortcut: Enter)"
                    className="min-h-[42px] touch-manipulation px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-extrabold text-xs shadow cursor-pointer"
                  >
                    ✓ Submit Grip
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      );
    }

    // 0. Dual-Input Root + Chord Quality Wheels Deck for Grip Chord ID
    if (q.type === 'grip-chord-id' || boardType === 'grip-chord-wheels') {
      return (
        <TrainerChordWheelsDeck
          difficulty={q.gripDifficulty || gripDifficulty}
          bassRootNote={q.bassRootNote}
          isAnswered={answeredCurrent}
          isCorrect={lastFeedback?.isCorrect}
          correctAnswerSymbol={q.answer}
          acceptedIdentities={q.acceptedIdentities as any}
          onStrumGrip={() => playQuestionAudio(q)}
          onSubmitChordAnswer={rawSubmission => {
            const validation = validateGripChordAnswer(
              rawSubmission,
              (q.acceptedIdentities || []) as any
            );
            handleAnswer(
              validation.isCorrect,
              validation.matchedIdentity?.displaySymbol || rawSubmission,
              q
            );
          }}
        />
      );
    }

    // 0B. Dual-Input Interval Type + Quality Wheels Deck for Name That Interval & Grip Anatomy
    if (q.type === 'name-that-interval' || boardType === 'interval-wheels') {
      return (
        <TrainerIntervalWheelsDeck
          difficulty={(q.intervalDifficulty || gripDifficulty) as TrainerIntervalDifficultyLevel}
          bandChordSymbol={q.bandChordSymbol}
          isChordRoleContext={
            q.moduleId === 'grip-anatomy' ||
            q.moduleId === 'ear-melody-over-chord' ||
            Boolean(q.bandChordSymbol)
          }
          nodeA={q.intervalNodeA}
          nodeB={q.intervalNodeB}
          isAnswered={answeredCurrent}
          isCorrect={lastFeedback?.isCorrect}
          correctAnswerSymbol={q.answer}
          acceptedIdentities={q.acceptedIntervalIdentities as any}
          onAuditionDyad={() => playQuestionAudio(q)}
          onSubmitIntervalAnswer={rawSubmission => {
            const validation = validateTrainerIntervalAnswer(
              rawSubmission,
              (q.acceptedIntervalIdentities as any) || []
            );
            handleAnswer(
              validation.isCorrect,
              validation.matchedIdentity?.displayName || rawSubmission,
              q
            );
          }}
        />
      );
    }

    // 1. Two-Wheel Single-Note Answer Deck (Left Wheel: Note Names C..B, Right Wheel: Accidentals ♮, ♯, ♭, 𝄪, ♭♭)
    if (q.type === 'chromatic-pad' || boardType === 'chromatic') {
      return (
        <div
          data-testid="full-palette-answer-board"
          data-board-type="chromatic-12"
          className="space-y-1.5"
        >
          <TrainerNoteWheelsDeck
            isAnswered={answeredCurrent}
            isCorrect={lastFeedback?.isCorrect}
            correctAnswerSymbol={q.answer}
            notationSystem={notationSystem}
            onAuditionNote={q.previewNote ? () => playQuestionAudio(q) : undefined}
            onSubmitNoteAnswer={rawSubmission => {
              const validation = validateTrainerSingleNoteAnswer(rawSubmission, q.answer, {
                requireExactSpelling: false
              });
              handleAnswer(
                validation.isCorrect,
                validation.parsed?.prettySymbol || rawSubmission,
                q
              );
            }}
          />
        </div>
      );
    }

    // 2. Direct Fretboard String Target Finder (Zero Duplicate 13-Fret Strip)
    if (q.type === 'fretboard-click' || boardType === 'fretboard-click') {
      const targetS = (q.targetStringIdx ?? 0) + 1;
      return (
        <div
          data-testid="full-palette-answer-board"
          data-board-type="fretboard-direct"
          data-tooltip="Click any fret cell F0–F12 directly along the highlighted string on the Fretboard Cabinet above"
          className="p-2.5 rounded-xl bg-sky-950/35 border border-sky-500/40 flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-sky-200"
        >
          <span>
            Click target fret on <strong className="text-white">String {targetS}</strong> above
          </span>
          <span className="px-2 py-0.5 rounded bg-slate-900 border border-sky-500/40 text-[10px] font-extrabold text-sky-300 uppercase">
            Direct Neck Input
          </span>
        </div>
      );
    }

    // 3. Streamlined 12-Degree Scale Degree / Roman Numeral Board (No "Deg" Prefix Clutter)
    if (boardType === 'scale-degree') {
      return (
        <div
          data-testid="full-palette-answer-board"
          data-board-type="scale-degree-12"
          className="space-y-1.5"
        >
          <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2">
            {FUNCTIONAL_SCALE_DEGREES.map((degItem, dIdx) => {
              const isSelected = answeredCurrent && lastFeedback?.userChoice === degItem.label;
              const isCorrectAns = answeredCurrent && q.answer === degItem.label;
              return (
                <button
                  key={degItem.degree}
                  type="button"
                  data-testid={`quiz-option-${dIdx}`}
                  onClick={() => handleAnswer(degItem.label === q.answer, degItem.label, q)}
                  className={`min-h-[54px] px-3 py-2 rounded-xl border text-left font-mono transition-colors flex flex-col justify-between cursor-pointer ${
                    isCorrectAns
                      ? 'bg-emerald-600 border-emerald-300 text-white shadow'
                      : isSelected
                      ? 'bg-rose-700 border-rose-400 text-white'
                      : degItem.diatonic
                      ? 'bg-slate-900 hover:bg-emerald-700 border-slate-700 text-white'
                      : 'bg-slate-950 hover:bg-sky-700 border-slate-800 text-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-sm font-extrabold text-amber-300">
                      {degItem.displayDeg}
                    </span>
                    <span className="text-[10.5px] px-1.5 py-0.5 rounded bg-slate-800 text-sky-300 font-bold">
                      {degItem.roman}
                    </span>
                  </div>
                  <div className="text-[10px] leading-snug truncate opacity-85">
                    {degItem.shortSub}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    // 4. Complete 12-Interval Chromatic Board
    if (boardType === 'interval') {
      return (
        <div
          data-testid="full-palette-answer-board"
          data-board-type="interval-12"
          className="space-y-1.5"
        >
          <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2">
            {INTERVAL_CATALOG.map((intItem, iIdx) => {
              const isSelected = answeredCurrent && lastFeedback?.userChoice === intItem.name;
              const isCorrectAns = answeredCurrent && q.answer === intItem.name;
              return (
                <button
                  key={intItem.short}
                  type="button"
                  data-testid={`quiz-option-${iIdx}`}
                  onClick={() => handleAnswer(intItem.name === q.answer, intItem.name, q)}
                  className={`min-h-[54px] p-2.5 rounded-xl border text-left font-mono transition-colors flex flex-col justify-between cursor-pointer ${
                    isCorrectAns
                      ? 'bg-emerald-600 border-emerald-300 text-white shadow'
                      : isSelected
                      ? 'bg-rose-700 border-rose-400 text-white'
                      : 'bg-slate-900 hover:bg-sky-600 border-slate-700 text-white'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-amber-300">{intItem.short}</span>
                    <span className="text-[10px] text-slate-400">{intItem.semitones} st</span>
                  </div>
                  <div className="text-[10px] leading-tight truncate">{intItem.name.split('(')[0].trim()}</div>
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    // 5. Direct Fretboard Sight-Reading Input for Staff-to-Tab (No Multiple-Choice Text Pills)
    if (q.moduleId === 'staff-sightread' || boardType === 'staff-position') {
      const engagedRaw = Object.keys(userEngagedMechs).filter(k => userEngagedMechs[k]);
      return (
        <div
          data-testid="full-palette-answer-board"
          data-board-type="staff-direct-neck"
          className="p-3 rounded-xl bg-sky-950/35 border border-sky-500/40 flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-sky-200"
        >
          <span>
            Sight-read the engraved staff note above: toggle any needed Pedal/Lever (
            <strong className="text-amber-300">
              {engagedRaw.length > 0 ? engagedRaw.join(' + ') : 'Open'}
            </strong>
            ), then <strong className="text-white">click the matching String &amp; Fret cell</strong> directly on the Fingerboard above.
          </span>
          <span className="px-2 py-0.5 rounded bg-slate-900 border border-sky-500/40 text-[10px] font-extrabold text-sky-300 uppercase">
            Direct Neck Sight-Read
          </span>
        </div>
      );
    }

    // 6. Interactive Mirrored Pedal & Knee Lever Console for Copedent Pulls & Same-Fret Pivots
    if (
      (boardType === 'copedent-mech' ||
        q.moduleId === 'copedent-mech' ||
        q.moduleId === 'pedal-pivot') &&
      psg.allMechanisms.length > 0
    ) {
      const activeUserMechsList = Object.keys(userEngagedMechs)
        .filter(k => userEngagedMechs[k])
        .sort();
      const validMechs = psg.allMechanisms.filter(m => psg.pedals[m]?.some(v => v !== 0));
      const cleanMechName = (m: string) => m.replace('_Half', ' ½').replace('_Full', ' Full');
      const expectedMechsSet = new Set(q.requiredMechs || (q.mechKey ? [q.mechKey] : []));

      return (
        <div
          data-testid="full-palette-answer-board"
          data-board-type="pedal-bay-direct"
          className="space-y-2.5 font-mono text-xs"
        >
          <div
            data-testid="quiz-card-pedal-bay-control"
            className="p-3.5 rounded-xl bg-slate-900/90 border border-amber-500/40 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                  Interactive Pedal &amp; Knee Lever Console (Synced with Pedal Bay)
                </div>
                <div className="text-[11px] text-slate-300">
                  Engaged:{' '}
                  <strong className="text-amber-300">
                    {activeUserMechsList.length > 0
                      ? activeUserMechsList.map(cleanMechName).join(' + ')
                      : 'Open (Pedals Up)'}
                  </strong>
                </div>
              </div>

              {!answeredCurrent && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setUserEngagedMechs({})}
                    className="luthier-btn px-2.5 py-1.5 text-[11px] cursor-pointer"
                  >
                    Release Open
                  </button>
                  <button
                    type="button"
                    data-testid="quiz-card-confirm-pedals-btn"
                    onClick={() => evaluatePedalBaySelection(userEngagedMechs, q)}
                    className="luthier-btn-brass min-h-[38px] touch-manipulation px-4 py-1.5 text-xs font-extrabold cursor-pointer"
                  >
                    ✓ Submit Pulls ({activeUserMechsList.length > 0 ? activeUserMechsList.map(cleanMechName).join('+') : 'Open'})
                  </button>
                </div>
              )}
            </div>

            {/* Mirrored Tactile Pedal / Lever Grid inside Card */}
            <div className="flex flex-wrap gap-1.5">
              {validMechs.map(mech => {
                const isEngaged = Boolean(userEngagedMechs[mech]);
                const isExpected = answeredCurrent && expectedMechsSet.has(mech);
                const isWrongPick = answeredCurrent && isEngaged && !isExpected;

                return (
                  <button
                    key={mech}
                    type="button"
                    data-testid={`card-mech-btn-${mech}`}
                    disabled={answeredCurrent}
                    onClick={() => {
                      if (answeredCurrent) return;
                      const nextActuated = { ...userEngagedMechs, [mech]: !isEngaged };
                      if (!nextActuated[mech]) delete nextActuated[mech];
                      setUserEngagedMechs(nextActuated);
                      quizInteractionRef?.current?.onPedalToggle?.(mech, nextActuated);
                    }}
                    className={`min-w-[64px] px-3 py-2 rounded-lg border font-extrabold text-xs transition-all cursor-pointer ${
                      isExpected
                        ? 'border-emerald-400 bg-emerald-600 text-white shadow ring-1 ring-emerald-300/60'
                        : isWrongPick
                        ? 'border-rose-400 bg-rose-700 text-white'
                        : isEngaged
                        ? 'border-amber-300 bg-amber-500 text-slate-950 shadow'
                        : 'border-slate-700 bg-slate-950 text-slate-200 hover:border-amber-400/60'
                    }`}
                  >
                    {cleanMechName(mech)}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      );
    }

    // 7. Generic Contextual Answer Board
    const boardOptions = q.options || [];
    const gridColsClass =
      boardOptions.length >= 9
        ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'
        : boardOptions.length === 8
        ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
        : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';

    return (
      <div
        data-testid="full-palette-answer-board"
        data-board-type={boardType || 'contextual-palette'}
        className="space-y-2"
      >
        <div className={`grid ${gridColsClass} gap-2`}>
          {boardOptions.map((opt, optIdx) => {
            const isSelected = answeredCurrent && lastFeedback?.userChoice === opt;
            const isCorrectAns = answeredCurrent && opt === q.answer;
            return (
              <button
                key={opt}
                type="button"
                data-testid={`quiz-option-${optIdx}`}
                onClick={() => handleAnswer(opt === q.answer, opt, q)}
                className={`min-h-[48px] p-2.5 rounded-xl border text-xs font-bold text-left font-mono transition-colors flex items-center cursor-pointer ${
                  isCorrectAns
                    ? 'bg-emerald-600 border-emerald-300 text-white shadow'
                    : isSelected
                    ? 'bg-rose-700 border-rose-400 text-white'
                    : 'bg-slate-900 hover:bg-sky-600 border-slate-700 text-white'
                }`}
              >
                {opt}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const finalAccuracy = attempted > 0 ? Math.round((score / attempted) * 100) : 0;
  const starCount = finalAccuracy >= 90 ? 3 : finalAccuracy >= 70 ? 2 : 1;
  const milestoneBadge =
    finalAccuracy >= 90
      ? 'Gold Conservatory Master'
      : finalAccuracy >= 70
      ? 'Silver Session Pro'
      : 'Bronze Studio Apprentice';

  const appliedTiersSpec = [
    {
      lvl: 1,
      tag: 'Tier 1 • Neck Geography',
      title: 'Fretboard Radar & String Targets',
      desc: 'Identify masked pitches and click target notes directly along strings.',
      color: 'border-sky-500',
      moduleIds: ['note-radar', 'string-target']
    },
    {
      lvl: 2,
      tag: 'Tier 2 • Copedent & Intervals',
      title: 'Copedent Pulls & Name That Interval',
      desc: 'Identify string raises/lowers and two-node intervals (Lv 1–4 & Band [X] Context) via the Dual Wheels.',
      color: 'border-emerald-500',
      moduleIds: ['copedent-mech', 'name-that-interval']
    },
    {
      lvl: 3,
      tag: 'Tier 3 • Grips, Chord Input & Staff',
      title: 'Grip Anatomy, Name That Grip, Chord Input & Staff',
      desc: 'Name 3/4-string grips, construct chords directly on the neck, identify chord roles & sight-read.',
      color: 'border-amber-500',
      moduleIds: ['grip-anatomy', 'grip-chord-id', 'chord-input', 'staff-sightread']
    },
    {
      lvl: 4,
      tag: 'Tier 4 • Stationary-Bar Pivots',
      title: 'Same-Fret Voice-Leading Pivots',
      desc: 'Pivot playable 3- and 4-note grips into target chords at the same fret.',
      color: 'border-purple-500',
      moduleIds: ['pedal-pivot']
    },
    {
      lvl: 5,
      tag: 'Tier 5 • Conservatory Mastery',
      title: 'Fretboard Math, Book-Closed NNS, 4-Bar Etudes & Rhythmic Gears',
      desc: 'Mental pedal/bar transformation chains, hidden NNS pocket chunks, 2-take unseen 4-bar etudes & Bergonzi rhythmic gears.',
      color: 'border-rose-500',
      moduleIds: ['fretboard-math', 'book-closed-nns', 'etude-sightread', 'rhythmic-gears']
    }
  ];

  const activeTrainerTrackId: TrainerTrackId =
    mode === 'ear_classic' ||
    mode === 'ear_easy' ||
    mode === 'ear_conservatory' ||
    mode === 'ear_academy' ||
    earDrillActive ||
    (sessionActive && questions[currentIdx]?.category === 'ear')
      ? 'ear'
      : currentNeck;

  return (
    <div className="space-y-3" data-testid="ear-neck-trainer-view">
      <div className="luthier-surface p-2.5 sm:p-4 space-y-2.5 sm:space-y-3.5">
        {/* Conservatory XP, Daily Goal Ring, Practice Streak & Weak-Spot SRS Bar */}
        <TrainerMasteryBar
          profile={gamificationProfile}
          activeTrackId={activeTrainerTrackId}
          compactActiveMode={Boolean(sessionActive || earDrillActive)}
          liveStreak={earDrillActive ? earLiveStreak : streak}
          liveMultiplier={earDrillActive ? earLiveMultiplier : computeStreakMultiplier(streak)}
          recentXpToast={recentXpToast}
          onChangeDailyGoal={goal => {
            setGamificationProfile(prev => {
              const next = setTrackDailyXpGoal(prev, activeTrainerTrackId, goal);
              saveGamificationProfile(next);
              return next;
            });
          }}
          onClearWeakSpots={() => {
            setGamificationProfile(prev => {
              const next = clearTrackWeakSpots(prev, activeTrainerTrackId);
              saveGamificationProfile(next);
              return next;
            });
          }}
          onLaunchConfusionShootout={pair => {
            if (pair.category === 'applied') {
              const modId = APPLIED_STUDIES_MODULE_IDS.includes(pair.moduleOrEngine)
                ? pair.moduleOrEngine
                : 'pedal-pivot';
              setMode('levels');
              handleStartSession(undefined, [modId], 'standard', undefined, true);
              return;
            }
            const engine = (pair.moduleOrEngine as EarDrillEngineId) || 'interval_id';
            const cleanTarget = pair.targetKey.split(':').pop() || '';
            const cleanChosen = pair.chosenLabel.trim();
            const poolIds =
              cleanTarget && cleanChosen && cleanTarget !== cleanChosen
                ? [cleanTarget, cleanChosen]
                : [];
            setMode('ear_classic');
            setWeakSpotEarLaunch({
              nonce: Date.now(),
              label: `A/B Shootout: ${cleanTarget || pair.targetLabel} vs ${cleanChosen}`,
              engine,
              poolIds
            });
          }}
          onLaunchWeakSpotWorkout={spots => {
            if (!spots || spots.length === 0) return;
            const appliedSpots = spots.filter(s => s.category === 'applied');
            const earSpots = spots.filter(s => s.category === 'ear');
            if (appliedSpots.length >= earSpots.length) {
              const weakModIds = Array.from(
                new Set(
                  appliedSpots
                    .map(s => s.moduleOrEngine)
                    .filter(id => APPLIED_STUDIES_MODULE_IDS.includes(id))
                )
              );
              setMode('levels');
              handleStartSession(
                undefined,
                weakModIds.length > 0 ? weakModIds : APPLIED_STUDIES_MODULE_IDS,
                'standard',
                undefined,
                true
              );
            } else {
              const topEar = earSpots[0];
              const engine = (topEar.moduleOrEngine as EarDrillEngineId) || 'interval_id';
              setMode('ear_classic');
              setWeakSpotEarLaunch({
                nonce: Date.now(),
                label: topEar.label.split(':')[0] || 'Mixed Ear Concepts',
                engine,
                poolIds: []
              });
            }
          }}
        />

        {/* 10-Min Unified Daily Steel Woodshed Plan */}
        {!sessionActive && !earDrillActive && (
          <div
            data-testid="daily-woodshed-card"
            className="p-3 rounded-xl luthier-well border border-amber-500/30 space-y-2.5 font-mono text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-console font-bold text-amber-300 text-xs sm:text-sm">
                  10-Min Daily Steel Woodshed
                </div>
                <p className="text-[11px] text-slate-400">{dailyWoodshedPlan.summaryText}</p>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 font-bold text-[11px]">
                Readiness: {dailyWoodshedPlan.readinessPercent}%
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
              {dailyWoodshedPlan.blocks.map(block => (
                <button
                  key={block.id}
                  type="button"
                  data-testid={`woodshed-launch-${block.id}`}
                  onClick={() => {
                    if (block.id === 'ear') {
                      setMode('ear_classic');
                      setWeakSpotEarLaunch({
                        nonce: Date.now(),
                        label: block.targetLabel,
                        engine: (block.earEngine as EarDrillEngineId) || 'interval_id',
                        poolIds: []
                      });
                    } else if (block.id === 'applied') {
                      setMode('levels');
                      handleStartSession(undefined, [block.moduleId || 'pedal-pivot'], 'standard');
                    } else {
                      onNavigateMode?.('righthand');
                    }
                  }}
                  className="p-2.5 rounded-lg border border-slate-700/80 bg-slate-900/90 hover:border-amber-400 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-bold text-white">{block.title}</span>
                    <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-bold">
                      {block.minutes} min
                    </span>
                  </div>
                  <div className="text-[11px] text-sky-300 mt-1 truncate">{block.targetLabel}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* SINGLE WRAP-SAFE SESSION CONTROL BAR (ZERO HORIZONTAL SCROLL)     */}
        {/* ================================================================= */}
        <div
          data-testid="trainer-session-control-bar"
          className="relative flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b"
          style={{ borderColor: 'var(--pg-border)' }}
        >
          {/* Left: 5-Tab Operating Mode Selector (Hidden during Active Question Arena for Strict Arena Isolation) */}
          <div className="flex flex-wrap items-center gap-2">
            {sessionActive ? (
              <button
                type="button"
                data-testid="trainer-arena-back-btn"
                onClick={() => {
                  if (attempted === 0) {
                    soundEngine.stopAllVoices();
                    setSessionActive(false);
                    setSessionSummaryOpen(false);
                  } else {
                    handleFinishSession();
                  }
                }}
                className="luthier-btn px-3 py-1.5 text-xs font-semibold"
              >
                ← Back to Curriculum
              </button>
            ) : !earDrillActive ? (
              <>
                <div className="inline-flex flex-wrap rounded-lg luthier-well p-0.5 text-xs">
                  <button
                    type="button"
                    data-testid="trainer-mode-levels"
                    onClick={() => {
                      soundEngine.stopAllVoices();
                      setMode('levels');
                      setSessionActive(false);
                      setSessionSummaryOpen(false);
                    }}
                    className={`px-2.5 py-1.5 rounded-md font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      mode === 'levels'
                        ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] font-bold shadow'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Applied Steel
                  </button>
                  <button
                    type="button"
                    data-testid="trainer-mode-ear-academy"
                    onClick={() => {
                      soundEngine.stopAllVoices();
                      setMode('ear_classic');
                      setSessionActive(false);
                      setSessionSummaryOpen(false);
                    }}
                    className={`px-2.5 py-1.5 rounded-md font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      mode === 'ear_classic'
                        ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] font-bold shadow'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Ear: Classic
                  </button>
                  <button
                    type="button"
                    data-testid="trainer-mode-ear-easy"
                    onClick={() => {
                      soundEngine.stopAllVoices();
                      setMode('ear_easy');
                      setSessionActive(false);
                      setSessionSummaryOpen(false);
                    }}
                    className={`px-2.5 py-1.5 rounded-md font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      mode === 'ear_easy'
                        ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] font-bold shadow'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Ear: Foundations
                  </button>
                  <button
                    type="button"
                    data-testid="trainer-mode-ear-conservatory"
                    onClick={() => {
                      soundEngine.stopAllVoices();
                      setMode('ear_conservatory');
                      setSessionActive(false);
                      setSessionSummaryOpen(false);
                    }}
                    className={`px-2.5 py-1.5 rounded-md font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      mode === 'ear_conservatory'
                        ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] font-bold shadow'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Ear: Drone &amp; Steel
                  </button>
                  <button
                    type="button"
                    data-testid="trainer-mode-arcade-blitz"
                    onClick={() => {
                      soundEngine.stopAllVoices();
                      setMode('arcade_blitz');
                      setSessionActive(false);
                      setSessionSummaryOpen(false);
                    }}
                    className={`px-2.5 py-1.5 rounded-md font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      mode === 'arcade_blitz'
                        ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] font-bold shadow'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Arcade Blitz
                  </button>
                  <button
                    type="button"
                    data-trainer-tab="custom"
                    data-testid="trainer-mode-custom"
                    onClick={() => {
                      soundEngine.stopAllVoices();
                      setMode('custom');
                      setSessionActive(false);
                      setSessionSummaryOpen(false);
                    }}
                    className={`px-2.5 py-1.5 rounded-md font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      mode === 'custom'
                        ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] font-bold shadow'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Custom Programs
                  </button>
                </div>

                {/* Persistent Quick-Resume Continue Pill */}
                {continueBannerLabel && (
                  <button
                    type="button"
                    data-testid="trainer-continue-pill"
                    onClick={() => {
                      if (mode === 'levels') {
                        handleStartSession();
                      } else if (externalResumeTriggerRef.current) {
                        externalResumeTriggerRef.current();
                      } else {
                        setMode('ear_classic');
                        setTimeout(() => externalResumeTriggerRef.current?.(), 40);
                      }
                    }}
                    className="luthier-btn px-2.5 py-1.5 text-[11px] font-semibold text-emerald-300 leading-snug"
                    title={`Resume ${continueBannerLabel}`}
                  >
                    Resume: {continueBannerLabel}
                  </button>
                )}

                {/* Applied Steel Format Switch: Standard vs Timed Round */}
                {mode === 'levels' && (
                  <div className="inline-flex flex-wrap items-center gap-1 rounded-lg luthier-well p-0.5 text-xs">
                    <button
                      type="button"
                      data-testid="trainer-format-standard"
                      onClick={() => {
                        setSessionFormat('standard');
                        setSessionActive(false);
                      }}
                      className={`px-2.5 py-1.5 rounded-md font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        sessionFormat === 'standard'
                          ? 'bg-[var(--pg-bg-elevated)] text-white border border-[var(--pg-border-bright)]'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Standard
                    </button>
                    {sessionFormat === 'standard' && (
                      <select
                        aria-label="Question Count"
                        value={questionCount}
                        onChange={e => setQuestionCount(parseInt(e.target.value, 10) || 10)}
                        className="px-1.5 py-1 rounded border border-[var(--pg-border)] bg-[var(--pg-bg-card)] text-amber-300 font-mono font-bold text-[11px]"
                      >
                        <option value={5}>5 Qs</option>
                        <option value={10}>10 Qs</option>
                        <option value={15}>15 Qs</option>
                        <option value={20}>20 Qs</option>
                        <option value={30}>30 Qs</option>
                      </select>
                    )}
                    <button
                      type="button"
                      data-testid="trainer-mode-timetrial"
                      onClick={() => {
                        setSessionFormat('blitz');
                        setSessionActive(false);
                      }}
                      className={`px-2.5 py-1.5 rounded-md font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        sessionFormat === 'blitz'
                          ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] font-bold shadow'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Timed Round
                    </button>
                    {sessionFormat === 'blitz' && (
                      <div className="inline-flex items-center gap-0.5 pr-1 font-mono">
                        {[60, 120, 180, 300].map(s => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => setBlitzSec(s)}
                            className={`px-1.5 py-0.5 rounded text-[11px] font-bold cursor-pointer ${
                              blitzSec === s
                                ? 'bg-amber-400 text-slate-950'
                                : 'bg-[var(--pg-bg-card)] text-slate-300 hover:text-white'
                            }`}
                          >
                            {s / 60}m
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </>
            ) : null}
          </div>

          {/* Center/Right Context Controls: Multi-Timbre Selector + Audio Options + Primary Action */}
          <div className="flex flex-wrap items-center gap-2 font-ui text-xs">
            {/* Multi-Timbre Studio Quick Pill */}
            <div className="inline-flex items-center gap-1.5 rounded-lg luthier-well px-2 py-1">
              <span className="text-[11px] font-semibold text-amber-300">Timbre:</span>
              <select
                aria-label="Timbre Profile"
                data-testid="trainer-timbre-select"
                value={selectedTimbre}
                onChange={e => handleSelectTimbre(e.target.value as TimbreProfileId)}
                className="border border-[var(--pg-border)] bg-[var(--pg-bg-card)] rounded px-1.5 py-0.5 text-[11px] font-semibold cursor-pointer"
                style={{ color: 'var(--pg-text-main)' }}
              >
                {TIMBRE_PROFILES_META.map(t => (
                  <option key={t.id} value={t.id}>
                    {t.shortLabel}
                  </option>
                ))}
              </select>
            </div>

            {/* Audio / Options Popover Button */}
            <div className="relative" ref={audioPopoverRef}>
              <button
                type="button"
                data-testid="trainer-audio-options-btn"
                onClick={() => setAudioPopoverOpen(prev => !prev)}
                className={`luthier-btn px-2.5 py-1.5 text-xs ${
                  audioPopoverOpen ? 'border-[var(--pg-accent-amber)] text-amber-300' : ''
                }`}
              >
                Audio Options ▾
              </button>

              {audioPopoverOpen && (
                <div
                  data-testid="trainer-audio-options-popover"
                  style={audioPopoverStyle}
                  className="luthier-popover absolute right-0 mt-1.5 w-80 p-3.5 z-50 space-y-3 text-xs font-ui"
                >
                  <div className="flex items-center justify-between pb-1.5 border-b" style={{ borderColor: 'var(--pg-border)' }}>
                    <span className="font-semibold text-amber-300 uppercase text-[11px] tracking-wider">
                      Audio &amp; Ear Studio Options
                    </span>
                    <button
                      type="button"
                      onClick={() => setAudioPopoverOpen(false)}
                      className="text-slate-400 hover:text-white font-bold cursor-pointer"
                    >
                      ×
                    </button>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold uppercase text-amber-300">
                      Instrument Timbre Patch
                    </label>
                    <select
                      aria-label="Audio Popover Timbre Profile"
                      data-testid="trainer-popover-timbre-select"
                      value={selectedTimbre}
                      onChange={e => handleSelectTimbre(e.target.value as TimbreProfileId)}
                      className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white font-bold text-xs"
                    >
                      {TIMBRE_PROFILES_META.map(t => (
                        <option key={t.id} value={t.id}>
                          {t.shortLabel}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold uppercase text-slate-400">
                      Auto-Rotate Timbre (Prevent Timbre Memorization)
                    </label>
                    <select
                      aria-label="Auto-Rotate Timbre"
                      data-testid="trainer-autorotate-timbre-select"
                      value={autoRotateTimbre}
                      onChange={e =>
                        handleChangeAutoRotate(e.target.value as AutoRotateTimbreMode)
                      }
                      className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white font-bold text-xs"
                    >
                      <option value="off">Off (Fixed Instrument)</option>
                      <option value="every_drill">Every New Drill</option>
                      <option value="every_1">Every Question (1 Q)</option>
                      <option value="every_4">Every 4 Questions</option>
                      <option value="every_6">Every 6 Questions</option>
                      <option value="every_8">Every 8 Questions</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold uppercase text-slate-400">
                      Sustain &amp; Gate Mode
                    </label>
                    <select
                      aria-label="Sustain Mode"
                      data-testid="trainer-sustain-mode-select"
                      value={sustainMode}
                      onChange={e => handleChangeSustainMode(e.target.value as SustainMode)}
                      className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white font-bold text-xs"
                    >
                      <option value="natural">Natural Decay</option>
                      <option value="gated_on_answer">Gated on Answer (Auto-Mute on Submit)</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold uppercase text-slate-400">
                      Notation Display System
                    </label>
                    <select
                      aria-label="Notation System"
                      data-testid="trainer-notation-system-select"
                      value={notationSystem}
                      onChange={e =>
                        setNotationSystem(e.target.value as NotationSystemId)
                      }
                      className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white font-bold text-xs"
                    >
                      <option value="english">Pitch Letters (C, D, E)</option>
                      <option value="solfege">Movable-Do Solfege (Do, Re, Mi)</option>
                      <option value="nashville">Nashville Numbers (1, 2, 3)</option>
                      <option value="german">Germanic (C, D, E ... H, B)</option>
                    </select>
                  </div>

                  <div className="space-y-1.5 pt-1 border-t border-slate-800">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-emerald-400">Tonic Key:</span>
                      <select
                        aria-label="Ear Training Tonic Key"
                        data-testid="ear-tonic-key-select"
                        value={earTonicKey}
                        onChange={e => {
                          const nextK = e.target.value;
                          if (nextK !== 'random') {
                            Note.setGlobalPreferFlats(isSmartFlatKey(nextK));
                          }
                          setEarTonicKey(nextK);
                        }}
                        className="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-xs font-bold text-amber-300"
                      >
                        <option value="random">Roving (All 12 Keys)</option>
                        {CHROMATIC_SMART.map(k => {
                          const kMeta = getSmartKeySignatureMeta(k);
                          return (
                            <option key={k} value={k}>
                              {k} ({kMeta.signatureBadge})
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <label className="inline-flex items-center gap-1.5 text-amber-300 text-[11px] cursor-pointer">
                        <input
                          type="checkbox"
                          data-testid="toggle-cadential-priming"
                          checked={cadentialPrimingEnabled}
                          onChange={e => setCadentialPrimingEnabled(e.target.checked)}
                          className="rounded text-amber-500"
                        />
                        <span>Cadence I–IV–V7–I</span>
                      </label>
                      <label className="inline-flex items-center gap-1.5 text-slate-300 text-[11px] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={autoPlayEarAudio}
                          onChange={e => setAutoPlayEarAudio(e.target.checked)}
                          className="rounded text-emerald-500"
                        />
                        <span>Auto-Play Audio</span>
                      </label>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {!sessionActive && !earDrillActive && (mode === 'levels' || mode === 'custom') && (
              <>
                <select
                  aria-label="Fret Range"
                  value={fretRange}
                  onChange={e => setFretRange(parseInt(e.target.value, 10))}
                  className="px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-200 font-bold text-xs"
                >
                  <option value={12}>Frets 0–12</option>
                  <option value={24}>Frets 0–24</option>
                </select>

                {(appliedCategoryFilter === 'grip-chord-id' ||
                  appliedCategoryFilter === 'chord-input' ||
                  appliedCategoryFilter === 'name-that-interval' ||
                  appliedCategoryFilter === 'all_applied' ||
                  (appliedCategoryFilter === 'tier' && level >= 2) ||
                  (mode === 'custom' &&
                    selectedMods.some(m =>
                      ['grip-chord-id', 'chord-input', 'name-that-interval'].includes(m)
                    ))) && (
                  <div
                    data-testid="trainer-grip-difficulty-selector"
                    className="inline-flex items-center rounded-lg bg-slate-950 p-0.5 border border-slate-700 text-[11px]"
                    title="Applied Steel Difficulty Level (Lv 1: Adjacent/Single Fret • Lv 2: ≤3 Frets & ≤1 Oct • Lv 3: All Strings & ≤3 Frets • Lv 4: All Strings & ±12 Frets)"
                  >
                    {([1, 2, 3, 4] as TrainerGripDifficultyLevel[]).map(dLvl => (
                      <button
                        key={dLvl}
                        type="button"
                        data-testid={`trainer-difficulty-lv-${dLvl}`}
                        onClick={() => setGripDifficulty(dLvl)}
                        className={`px-2 py-1 rounded font-extrabold cursor-pointer transition-colors ${
                          gripDifficulty === dLvl
                            ? 'bg-amber-500 text-slate-950'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        Lv {dLvl}
                      </button>
                    ))}
                  </div>
                )}

                {(appliedCategoryFilter === 'name-that-interval' ||
                  (mode === 'custom' && selectedMods.includes('name-that-interval'))) && (
                  <div
                    data-testid="trainer-interval-variant-selector"
                    className="inline-flex items-center rounded-lg bg-slate-950 p-0.5 border border-slate-700 text-[11px]"
                    title="Name That Interval Variant Mode: Both, 2-Node Dyad Only, or Band Chord [X] Context"
                  >
                    {(
                      [
                        { id: 'both', label: 'Both' },
                        { id: 'dyad', label: '2-Node' },
                        { id: 'band_chord', label: 'Band [X]' }
                      ] as const
                    ).map(vOpt => (
                      <button
                        key={vOpt.id}
                        type="button"
                        data-testid={`trainer-interval-variant-${vOpt.id}`}
                        onClick={() => setIntervalVariantMode(vOpt.id)}
                        className={`px-2 py-1 rounded font-extrabold cursor-pointer transition-colors ${
                          intervalVariantMode === vOpt.id
                            ? 'bg-emerald-500 text-slate-950'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {vOpt.label}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}

            {mode === 'levels' && !sessionActive && (
              <button
                type="button"
                data-testid="launch-training-session-btn"
                onClick={() => handleStartSession()}
                className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-extrabold text-white shadow-md cursor-pointer"
              >
                ▶ Start {sessionFormat === 'blitz' ? `Blitz (${blitzSec / 60}m)` : 'Session'}
              </button>
            )}

            {sessionActive && (
              <div className="flex flex-wrap items-center gap-2">
                <span
                  data-testid="trainer-hud-score-streak"
                  className="inline-flex flex-wrap items-center gap-2 px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono text-slate-200"
                >
                  {sessionFormat === 'blitz' ? (
                    <strong className="inline-flex items-center gap-1 text-amber-400">
                      <Timer className="w-3.5 h-3.5" />
                      <span>
                        {Math.floor(blitzRemainingSec / 60)}:
                        {String(blitzRemainingSec % 60).padStart(2, '0')}
                      </span>
                    </strong>
                  ) : (
                    <strong className="text-sky-300">
                      Q {currentIdx + 1}/{questions.length || questionCount}
                    </strong>
                  )}
                  <span className="text-slate-600">·</span>
                  <span>
                    Score <strong className="text-emerald-400">{score}/{attempted}</strong>
                  </span>
                  <span className="text-slate-600">·</span>
                  <span className="inline-flex items-center gap-1">
                    <strong className="text-amber-300">Streak {streak}</strong>
                    <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-black text-amber-300">
                      {computeStreakMultiplier(streak)}×
                    </span>
                  </span>
                  <span className="text-slate-600">·</span>
                  <strong className="text-amber-300">+{appliedRoundXp} XP</strong>
                </span>
                <button
                  type="button"
                  data-testid="end-session-btn"
                  onClick={() => handleFinishSession()}
                  className="px-3 py-1.5 rounded-lg bg-rose-600/90 hover:bg-rose-500 text-white text-xs font-extrabold cursor-pointer"
                >
                  ✕ Exit &amp; Summary
                </button>
              </div>
            )}
          </div>
        </div>

        {/* ================================================================= */}
        {/* STATE 1: DEDICATED SESSION SUMMARY & SCORING SCREEN               */}
        {/* ================================================================= */}
        {!sessionActive && sessionSummaryOpen ? (
          <TrainerSessionSummaryCard
            currentNeck={currentNeck}
            score={score}
            attempted={attempted}
            bestStreak={bestStreak}
            appliedRoundXp={appliedRoundXp}
            appliedLatencies={appliedLatencies}
            sessionAttempts={sessionAttempts}
            questions={questions}
            milestoneBadge={milestoneBadge}
            onRetryMissed={missedQuestions =>
              handleStartSession(missedQuestions, undefined, 'standard', undefined, true)
            }
            onStartNewRound={() => handleStartSession()}
            onReturnToSetup={() => setSessionSummaryOpen(false)}
          />
        ) : !sessionActive ? (
          /* ================================================================= */
          /* STATE 2: UNIFIED CURRICULUM CARDS & NEXT-GEN EAR TRAINING HUB     */
          /* ================================================================= */
          <div className="space-y-3">
            {mode === 'levels' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-sky-400 font-mono">
                      Applied Steel Curriculum
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">
                      Click pills to multi-select a custom batch, or press ▶ for instant 1-drill launch
                    </span>
                  </div>
                  <button
                    type="button"
                    data-testid="applied-category-all_applied"
                    data-module-id="all_applied"
                    data-module-title={`All ${APPLIED_STUDIES_MODULE_IDS.length} Applied Steel Drills Mix`}
                    data-module-accuracy={overallProficiencySummary.pct}
                    onClick={() => {
                      setSelectedBatchMods([]);
                      setAppliedCategoryFilter('all_applied');
                    }}
                    className={`trainer-module-card drill-launch-card min-h-[42px] touch-manipulation px-2.5 py-1 rounded-lg text-[11px] font-mono font-extrabold cursor-pointer transition-colors ${
                      appliedCategoryFilter === 'all_applied'
                        ? 'bg-amber-500 text-slate-950 shadow'
                        : 'bg-slate-950 text-amber-300 border border-slate-700 hover:border-amber-500/50'
                    }`}
                  >
                    All {APPLIED_STUDIES_MODULE_IDS.length} Applied Steel Drills Mix
                  </button>
                </div>

                {/* Contextual Multi-Pill Batch Launch Bar */}
                {appliedCategoryFilter === 'custom_batch' && selectedBatchMods.length > 0 && (
                  <div
                    data-testid="applied-custom-batch-bar"
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/50 bg-amber-950/25 px-3 py-2 shadow-sm"
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-mono font-extrabold text-amber-300 uppercase tracking-wider">
                        {selectedBatchMods.length} {selectedBatchMods.length === 1 ? 'Drill' : 'Drills'} Selected:
                      </span>
                      {selectedBatchMods.map(modId => {
                        const meta = TRAINER_MODULES_META.find(m => m.id === modId);
                        return (
                          <button
                            key={modId}
                            type="button"
                            onClick={() => {
                              const next = selectedBatchMods.filter(id => id !== modId);
                              setSelectedBatchMods(next);
                              if (next.length === 0) setAppliedCategoryFilter('tier');
                            }}
                            title="Remove from batch"
                            className="px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/50 text-[10px] font-mono font-bold text-amber-100 hover:bg-rose-500/25 hover:border-rose-400/60 cursor-pointer"
                          >
                            {meta?.shortLabel || modId} ×
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        data-testid="applied-custom-batch-start-btn"
                        onClick={() => handleStartSession(undefined, selectedBatchMods, 'standard')}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-mono font-extrabold shadow cursor-pointer"
                      >
                        Start {questionCount} Q Batch
                      </button>
                      <button
                        type="button"
                        data-testid="applied-custom-batch-clear-btn"
                        onClick={() => {
                          setSelectedBatchMods([]);
                          setAppliedCategoryFilter('tier');
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-[11px] font-mono font-bold cursor-pointer"
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                )}

                {/* Unified 2x2 Grid of 4 Applied Steel Tier Cards with Nested Individual Drill Pills */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {appliedTiersSpec.map(tier => {
                    const isTierSelected =
                      appliedCategoryFilter === 'tier' && level === tier.lvl;
                    const tierMods = tier.moduleIds
                      .map(id => TRAINER_MODULES_META.find(m => m.id === id))
                      .filter(Boolean) as typeof TRAINER_MODULES_META;

                    return (
                      <div
                        key={tier.lvl}
                        data-testid={`applied-tier-btn-${tier.lvl}`}
                        data-module-id={`tier-${tier.lvl}`}
                        data-module-title={`${tier.tag}: ${tier.title}`}
                        data-module-accuracy={overallProficiencySummary.pct}
                        data-tooltip={tier.desc}
                        title={tier.desc}
                        onClick={() => {
                          setSelectedBatchMods([]);
                          setAppliedCategoryFilter('tier');
                          setLevel(tier.lvl);
                        }}
                        className={`trainer-module-card drill-launch-card p-3.5 rounded-xl border-2 transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                          isTierSelected
                            ? `${tier.color} bg-sky-950/25 shadow-md`
                            : 'border-slate-800 bg-slate-950 hover:border-slate-700'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-extrabold uppercase text-sky-400 font-mono">
                              {tier.tag}
                            </span>
                            {isTierSelected && (
                              <span className="px-2 py-0.5 rounded bg-sky-600 text-[10px] font-mono font-extrabold text-white">
                                Active Tier
                              </span>
                            )}
                          </div>
                          <div className="text-sm font-bold text-white mt-0.5">{tier.title}</div>
                        </div>

                        {/* Embedded Individual Drill Pills */}
                        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-800/80">
                          {tierMods.map(modItem => {
                            const isFocused =
                              appliedCategoryFilter === 'custom_batch'
                                ? selectedBatchMods.includes(modItem.id)
                                : appliedCategoryFilter === modItem.id;
                            const st = moduleStats[modItem.id];
                            const totalQs = st ? Number(st.total ?? st.attempts ?? 0) : 0;
                            const pctVal = totalQs > 0 ? Math.round((st.correct / totalQs) * 100) : null;
                            const badgeColorClass =
                              pctVal === null
                                ? isFocused
                                  ? 'bg-slate-950/25 text-slate-900'
                                  : 'bg-slate-800/80 text-slate-400'
                                : pctVal >= 85
                                ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-500/40'
                                : pctVal >= 65
                                ? 'bg-amber-500/25 text-amber-300 border border-amber-500/40'
                                : 'bg-rose-500/25 text-rose-300 border border-rose-500/40';
                            return (
                              <div
                                key={modItem.id}
                                data-module-id={modItem.id}
                                data-module-title={modItem.label}
                                data-module-accuracy={pctVal ?? 0}
                                className={`trainer-module-card drill-launch-card inline-flex items-center rounded-lg border text-[11px] font-mono transition-colors ${
                                  isFocused
                                    ? 'bg-amber-500 text-slate-950 border-amber-300 font-extrabold shadow'
                                    : 'bg-slate-900 text-slate-200 border-slate-700 hover:border-sky-400'
                                }`}
                              >
                                <button
                                  type="button"
                                  data-testid={`applied-category-${modItem.id}`}
                                  data-module-id={modItem.id}
                                  data-module-title={modItem.label}
                                  data-module-accuracy={pctVal ?? 0}
                                  data-selected={isFocused ? 'true' : 'false'}
                                  onClick={e => {
                                    e.stopPropagation();
                                    const baseBatch =
                                      appliedCategoryFilter === 'custom_batch'
                                        ? selectedBatchMods
                                        : APPLIED_STUDIES_MODULE_IDS.includes(appliedCategoryFilter)
                                        ? [appliedCategoryFilter]
                                        : [];
                                    const nextBatch = baseBatch.includes(modItem.id)
                                      ? baseBatch.filter(id => id !== modItem.id)
                                      : [...baseBatch, modItem.id];
                                    setSelectedBatchMods(nextBatch);
                                    if (nextBatch.length > 0) {
                                      setAppliedCategoryFilter('custom_batch');
                                    } else {
                                      setAppliedCategoryFilter('tier');
                                    }
                                  }}
                                  title={`${modItem.desc} (Click to toggle in custom batch)`}
                                  className="px-2.5 py-1 cursor-pointer flex items-center gap-1.5"
                                >
                                  <span>{modItem.shortLabel}</span>
                                  <span
                                    data-testid={`module-proficiency-badge-${modItem.id}`}
                                    className={`text-[9.5px] px-1.5 py-0.2 rounded font-bold ${badgeColorClass}`}
                                  >
                                    {pctVal !== null ? `${pctVal}% · ${totalQs} Qs` : 'New'}
                                  </span>
                                </button>
                                <button
                                  type="button"
                                  data-testid={`quick-start-${modItem.id}`}
                                  onClick={e => {
                                    e.stopPropagation();
                                    setSelectedBatchMods([modItem.id]);
                                    setAppliedCategoryFilter(modItem.id);
                                    handleStartSession(undefined, [modItem.id]);
                                  }}
                                  title={`Launch ${modItem.label} immediately`}
                                  className={`px-2 py-1 border-l cursor-pointer font-extrabold ${
                                    isFocused
                                      ? 'border-amber-700/40 hover:bg-amber-400 text-slate-950'
                                      : 'border-slate-700 hover:bg-emerald-600 hover:text-white text-emerald-400'
                                  }`}
                                >
                                  ▶
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {(mode === 'ear_classic' || mode === 'ear_easy' || mode === 'ear_conservatory' || mode === 'arcade_blitz') && (
              <TrainerEarModeWorkspace
                psg={psg}
                currentNeck={currentNeck}
                activeSubMode={mode}
                tonicKey={earTonicKey}
                cadentialPrimingEnabled={cadentialPrimingEnabled}
                autoPlayAudio={autoPlayEarAudio}
                notationSystem={notationSystem}
                resetNonce={earWorkspaceResetNonce}
                externalWeakSpotLaunch={weakSpotEarLaunch}
                onSyncQuizNeckState={onSyncQuizNeckState}
                quizInteractionRef={quizInteractionRef}
                onOpenAudioPopover={() => setAudioPopoverOpen(true)}
                onLaunchAppliedSteelBlitz={(moduleId, durationSec) => {
                  setMode('levels');
                  setSessionFormat('blitz');
                  setBlitzSec(durationSec);
                  setAppliedCategoryFilter(moduleId);
                  handleStartSession(undefined, [moduleId], 'blitz', durationSec);
                }}
                onActiveDrillChange={(isActive, resumeInfo) => {
                  setEarDrillActive(isActive);
                  if (resumeInfo?.label) {
                    setContinueBannerLabel(resumeInfo.label);
                  }
                }}
                onQuestionGraded={info => {
                  setEarLiveStreak(info.streakAfterAnswer);
                  setEarLiveMultiplier(info.multiplier);
                  setRecentXpToast({
                    xp: info.xpEarned,
                    speedTier: info.speedTier,
                    multiplier: info.multiplier,
                    key: Date.now()
                  });
                  setGamificationProfile(prev => {
                    const withAttempt = recordConceptAttempt(prev, {
                      key: info.key,
                      category: 'ear',
                      moduleOrEngine: info.engine,
                      label: info.label,
                      isCorrect: info.isCorrect,
                      latencyMs: info.latencySec * 1000,
                      chosenWrongAnswer: info.chosenWrongAnswer,
                      trackId: 'ear'
                    });
                    let updated = recordPracticeActivityForDate(withAttempt, info.xpEarned, undefined, 'ear');
                    updated = recordTrackStats(updated, 'ear', { comboStreak: info.streakAfterAnswer });
                    saveGamificationProfile(updated);
                    return updated;
                  });
                }}
                onRoundCompleted={info => {
                  if (info.bonusXp > 0 || info.stars === 5) {
                    setGamificationProfile(prev => {
                      let nextProf = recordPracticeActivityForDate(prev, info.bonusXp, undefined, 'ear');
                      nextProf = recordTrackStats(nextProf, 'ear', { flawlessRound: info.stars === 5 });
                      saveGamificationProfile(nextProf);
                      return nextProf;
                    });
                  }
                }}
                externalResumeTriggerRef={externalResumeTriggerRef}
              />
            )}

            {mode === 'custom' && (
              <div className="space-y-4">
                <TrainerEarModeWorkspace
                  psg={psg}
                  currentNeck={currentNeck}
                  activeSubMode="custom_programs"
                  tonicKey={earTonicKey}
                  cadentialPrimingEnabled={cadentialPrimingEnabled}
                  autoPlayAudio={autoPlayEarAudio}
                  notationSystem={notationSystem}
                  resetNonce={earWorkspaceResetNonce}
                  externalWeakSpotLaunch={weakSpotEarLaunch}
                  onSyncQuizNeckState={onSyncQuizNeckState}
                  quizInteractionRef={quizInteractionRef}
                  onOpenAudioPopover={() => setAudioPopoverOpen(true)}
                  onLaunchAppliedSteelBlitz={(moduleId, durationSec) => {
                    setMode('levels');
                    setSessionFormat('blitz');
                    setBlitzSec(durationSec);
                    setAppliedCategoryFilter(moduleId);
                    handleStartSession(undefined, [moduleId], 'blitz', durationSec);
                  }}
                  onActiveDrillChange={(isActive, resumeInfo) => {
                    setEarDrillActive(isActive);
                    if (resumeInfo?.label) {
                      setContinueBannerLabel(resumeInfo.label);
                    }
                  }}
                  onQuestionGraded={info => {
                    setEarLiveStreak(info.streakAfterAnswer);
                    setEarLiveMultiplier(info.multiplier);
                    setRecentXpToast({
                      xp: info.xpEarned,
                      speedTier: info.speedTier,
                      multiplier: info.multiplier,
                      key: Date.now()
                    });
                    setGamificationProfile(prev => {
                      const withAttempt = recordConceptAttempt(prev, {
                        key: info.key,
                        category: 'ear',
                        moduleOrEngine: info.engine,
                        label: info.label,
                        isCorrect: info.isCorrect,
                        latencyMs: info.latencySec * 1000,
                        chosenWrongAnswer: info.chosenWrongAnswer,
                        trackId: 'ear'
                      });
                      let updated = recordPracticeActivityForDate(withAttempt, info.xpEarned, undefined, 'ear');
                      updated = recordTrackStats(updated, 'ear', { comboStreak: info.streakAfterAnswer });
                      saveGamificationProfile(updated);
                      return updated;
                    });
                  }}
                  onRoundCompleted={info => {
                    if (info.bonusXp > 0 || info.stars === 5) {
                      setGamificationProfile(prev => {
                        let nextProf = recordPracticeActivityForDate(prev, info.bonusXp, undefined, 'ear');
                        nextProf = recordTrackStats(nextProf, 'ear', { flawlessRound: info.stars === 5 });
                        saveGamificationProfile(nextProf);
                        return nextProf;
                      });
                    }
                  }}
                  externalResumeTriggerRef={externalResumeTriggerRef}
                />

                {!earDrillActive && (
                  <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold uppercase text-sky-400 font-mono">
                        Applied Steel Custom Module Mix ({selectedMods.length} of{' '}
                        {TRAINER_MODULES_META.length} active):
                      </span>
                      <div className="flex flex-wrap gap-1.5 font-mono">
                        <button
                          type="button"
                          onClick={() => setSelectedMods(APPLIED_STUDIES_MODULE_IDS)}
                          className="px-2.5 py-1 rounded bg-sky-950/60 border border-sky-500/40 text-sky-300 hover:text-white font-semibold cursor-pointer"
                        >
                          All {APPLIED_STUDIES_MODULE_IDS.length} Applied Steel ({APPLIED_STUDIES_MODULE_IDS.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedMods([])}
                          className="px-2.5 py-1 rounded bg-slate-900 text-slate-400 hover:text-white cursor-pointer"
                        >
                          Clear
                        </button>
                        <button
                          type="button"
                          data-testid="launch-custom-applied-session-btn"
                          onClick={() => handleStartSession(undefined, selectedMods)}
                          className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold cursor-pointer"
                        >
                          ▶ Launch Custom Applied Mix
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
                      {TRAINER_MODULES_META.filter(m =>
                        APPLIED_STUDIES_MODULE_IDS.includes(m.id)
                      ).map(modItem => {
                        const checked = selectedMods.includes(modItem.id);
                        return (
                          <label
                            key={modItem.id}
                            title={modItem.desc}
                            className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border transition-colors cursor-pointer ${
                              checked
                                ? 'bg-slate-900 border-sky-500/50 text-white'
                                : 'bg-slate-950/60 border-slate-800 text-slate-400 opacity-75'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={e => {
                                  if (e.target.checked)
                                    setSelectedMods([...selectedMods, modItem.id]);
                                  else
                                    setSelectedMods(selectedMods.filter(m => m !== modItem.id));
                                }}
                                className="rounded text-sky-500 shrink-0"
                              />
                              <span className="font-bold truncate">{modItem.label}</span>
                            </div>
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-950 text-sky-400 shrink-0">
                              {modItem.badge.split('•')[1]?.trim() || modItem.badge}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Compact 1-Row Collapsible Scoreboard Telemetry Strip (Setup View) */}
            {!earDrillActive && (
              <div
                data-testid="trainer-compact-scoreboard-strip"
                className="pt-2 border-t border-slate-800 space-y-2"
              >
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs">
                <div className="flex flex-wrap items-center gap-3">
                  <span
                    data-testid="trainer-overall-proficiency-badge"
                    className="text-slate-300 font-bold"
                  >
                    Overall Proficiency:{' '}
                    <strong
                      className={
                        overallProficiencySummary.totalAttempts === 0
                          ? 'text-slate-400'
                          : overallProficiencySummary.pct >= 85
                          ? 'text-emerald-400'
                          : overallProficiencySummary.pct >= 65
                          ? 'text-amber-400'
                          : 'text-rose-400'
                      }
                    >
                      {overallProficiencySummary.pct}% ({overallProficiencySummary.totalAttempts} Qs)
                    </strong>
                  </span>
                  <span className="text-slate-600">·</span>
                  <span className="text-slate-400">
                    Best Score: <strong className="text-amber-400">{bestScore}</strong>
                  </span>
                  <span className="text-slate-600">·</span>
                  <span className="text-slate-400">
                    Best QPM: <strong className="text-sky-400">{bestQpm.toFixed(1)}</strong>
                  </span>
                  <span className="text-slate-600">·</span>
                  <span className="text-slate-400">
                    Best Streak: <strong className="text-emerald-400">{bestHistoricalStreak}</strong>
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    data-testid="toggle-recent-runs-btn"
                    onClick={() => setRecentRunsExpanded(prev => !prev)}
                    className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-bold text-slate-300 cursor-pointer"
                  >
                    View Recent Runs ({scoreboard.length}) {recentRunsExpanded ? '▴' : '▾'}
                  </button>
                  <button
                    type="button"
                    data-testid="trainer-clear-records-btn"
                    onClick={() => setShowClearRecordsModal(true)}
                    className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-rose-950/60 border border-slate-700 hover:border-rose-500/60 text-[11px] font-bold text-slate-300 hover:text-rose-300 cursor-pointer transition-colors"
                  >
                    Clear Records
                  </button>
                </div>
              </div>

              {showClearRecordsModal && (
                <div
                  id="pgClearRecordsModal"
                  data-testid="pg-clear-records-modal"
                  className="fixed inset-0 z-[9990] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
                  onClick={() => setShowClearRecordsModal(false)}
                >
                  <div
                    className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl p-4 space-y-3 font-mono"
                    onClick={e => e.stopPropagation()}
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-extrabold text-white">Clear Trainer Records</h4>
                      <button
                        type="button"
                        onClick={() => setShowClearRecordsModal(false)}
                        className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 hover:text-white text-xs cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Choose whether to reset the current curriculum track or clear all lifetime Trainer &amp; Ear Training records across Pedalgogue.
                    </p>
                    <div className="flex flex-col gap-2 pt-1">
                      <button
                        type="button"
                        data-testid="clear-current-track-records-btn"
                        onClick={() => {
                          if (mode === 'levels') {
                            setModuleStatsByNeck(prev => {
                              const next = { ...prev, [currentNeck]: {} };
                              try {
                                localStorage.setItem('pg_trainer_lifetime_v2', JSON.stringify(next));
                              } catch (e) {}
                              return next;
                            });
                          } else {
                            try {
                              localStorage.removeItem('pedalgogue_ear_curriculum_progress_v1');
                              localStorage.removeItem('pedalgogue_ear_arcade_leaderboard_v1');
                              localStorage.removeItem('pg_ear_progress_v1');
                            } catch (e) {}
                            setEarWorkspaceResetNonce(n => n + 1);
                          }
                          setShowClearRecordsModal(false);
                        }}
                        className="w-full px-3 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/60 text-amber-200 font-bold text-xs cursor-pointer text-left"
                      >
                        Reset Current Track Only (
                        {mode === 'levels'
                          ? `${currentNeck.toUpperCase()} Applied Steel`
                          : mode === 'ear_classic'
                          ? 'Ear: Classic'
                          : mode === 'ear_easy'
                          ? 'Ear: Foundations'
                          : mode === 'ear_conservatory'
                          ? 'Ear: Drone & Steel'
                          : mode === 'arcade_blitz'
                          ? 'Arcade Blitz'
                          : 'Custom Programs'}
                        )
                      </button>
                      <button
                        type="button"
                        data-testid="clear-all-trainer-records-btn"
                        onClick={() => {
                          setModuleStatsByNeck({ e9: {}, c6: {}, u12: {}, lap: {} });
                          setScoreboard([]);
                          setGamificationProfile(resetGamificationProfile());
                          try {
                            localStorage.removeItem('psg_trainer_module_stats_v2');
                            localStorage.removeItem('pg_trainer_lifetime_v1');
                            localStorage.removeItem('pg_trainer_lifetime_v2');
                            localStorage.removeItem('psg_quiz_scoreboard_v1');
                            localStorage.removeItem('pedalgogue_ear_curriculum_progress_v1');
                            localStorage.removeItem('pedalgogue_ear_arcade_leaderboard_v1');
                            localStorage.removeItem('pg_ear_progress_v1');
                          } catch (e) {}
                          setEarWorkspaceResetNonce(n => n + 1);
                          setShowClearRecordsModal(false);
                        }}
                        className="w-full px-3 py-2 rounded-xl bg-rose-600/25 hover:bg-rose-600/40 border border-rose-400/60 text-rose-200 font-bold text-xs cursor-pointer text-left"
                      >
                        Reset All Trainer &amp; Ear Training Records
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {recentRunsExpanded && (
                <div className="max-h-52 overflow-y-auto studio-scroll space-y-1.5 px-1 text-xs font-mono">
                  {scoreboard.length === 0 ? (
                    <p className="text-slate-500 text-center py-3">
                      No sessions recorded yet. Start a session above to log your accuracy and QPM.
                    </p>
                  ) : (
                    scoreboard.map((entry, sIdx) => (
                      <div
                        key={sIdx}
                        className="p-2 rounded-lg bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-2"
                      >
                        <div>
                          <span className="font-extrabold text-amber-400 mr-1.5">#{sIdx + 1}</span>
                          <strong className="text-white">{entry.neck.toUpperCase()}</strong>
                          <span className="text-[11px] text-slate-400 ml-1.5">
                            ({entry.modeLabel})
                          </span>
                        </div>
                        <div className="text-[11px]">
                          <span className="font-extrabold text-emerald-400">{entry.score} pts</span> •{' '}
                          <span className="text-sky-400">{entry.qpm.toFixed(1)} QPM</span> •{' '}
                          <span className="text-slate-400">{entry.accuracy}%</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
            )}
          </div>
        ) : (
          /* ================================================================= */
          /* STATE 3: ZERO-CLUTTER ACTIVE QUESTION ARENA (PINNED DECK)         */
          /* ================================================================= */
          <div id="trainerPinnedDeck" className="space-y-3 min-h-[340px]">
            {currentQ ? (
              <div
                id="quizPromptCard"
                data-testid="active-quiz-card"
                className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-3"
              >
                <div id="trainerPromptAndFeedbackBar" className="space-y-2.5">
                  {/* Challenge-First Hero Focal Strip */}
                  <div className="luthier-well p-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1 flex-1 min-w-[230px]">
                      {currentQ.challengeSpecs ? (
                        <>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[10px] font-extrabold uppercase tracking-widest text-emerald-400">
                              {currentQ.challengeSpecs.actionLabel}
                            </span>
                            <span
                              data-testid="quiz-module-badge"
                              className="px-2 py-0.5 rounded bg-sky-950/90 border border-sky-700/70 text-sky-300 text-[10px] font-mono font-bold"
                            >
                              {currentQ.module}
                            </span>
                            {currentQ.isRetry && (
                              <span
                                data-testid="applied-retry-badge"
                                className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-300 text-[10px] font-mono font-black"
                              >
                                ↻ RETRY
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-baseline gap-2.5">
                            <div
                              data-testid="quiz-question-prompt"
                              className="font-mono text-xl sm:text-2xl font-black tracking-tight text-amber-300 leading-tight"
                            >
                              {currentQ.challengeSpecs.heroToken}
                            </div>
                            {currentQ.challengeSpecs.secondaryToken && (
                              <span className="font-mono text-sm font-extrabold text-white">
                                {currentQ.challengeSpecs.secondaryToken}
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                            {currentQ.challengeSpecs.pills.map((pill, pIdx) => (
                              <span
                                key={pIdx}
                                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-bold ${
                                  pill.tone === 'brass'
                                    ? 'border-amber-500/50 bg-amber-500/15 text-amber-200'
                                    : pill.tone === 'emerald'
                                    ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-200'
                                    : pill.tone === 'sky'
                                    ? 'border-sky-500/50 bg-sky-500/15 text-sky-200'
                                    : 'border-slate-700 bg-slate-900 text-slate-300'
                                }`}
                              >
                                <span className="text-[9.5px] uppercase opacity-75">{pill.label}:</span>
                                <span>{pill.value}</span>
                              </span>
                            ))}
                          </div>
                        </>
                      ) : (
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            data-testid="quiz-module-badge"
                            className="px-2 py-0.5 rounded bg-sky-950 border border-sky-700 text-sky-300 text-[11px] font-mono font-bold"
                          >
                            {currentQ.module}
                          </span>
                          <div
                            data-testid="quiz-question-prompt"
                            className="text-sm sm:text-base font-extrabold text-white"
                          >
                            {currentQ.prompt}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 flex-wrap font-mono">
                      {currentQ.tonicMidi && (
                        <>
                          <button
                            type="button"
                            data-testid="replay-cadence-btn"
                            onClick={() => playCadentialAnchorOnly(currentQ.tonicMidi!)}
                            className="luthier-btn px-2.5 py-1.5 text-[11px] text-sky-200 cursor-pointer"
                          >
                            Cadence
                          </button>
                          <button
                            type="button"
                            data-testid="play-tonic-reference-btn"
                            onClick={() => {
                              soundEngine.init();
                              soundEngine.playNote(new Note(currentQ.tonicMidi!), {
                                duration: 0.85
                              });
                            }}
                            className="luthier-btn px-2.5 py-1.5 text-[11px] text-amber-200 cursor-pointer"
                          >
                            {currentQ.tonicLabel || 'Tonic'}
                          </button>
                        </>
                      )}
                      {(currentQ.moduleId === 'note-radar' ||
                        currentQ.moduleId === 'string-target' ||
                        currentQ.moduleId === 'staff-sightread' ||
                        currentQ.moduleId === 'fretboard-math' ||
                        currentQ.moduleId === 'etude-sightread') && (
                        <>
                          <button
                            type="button"
                            data-testid="trainer-mic-input-toggle"
                            onClick={() => setMicInputActive(prev => !prev)}
                            className={`luthier-btn px-2.5 py-1.5 text-[11px] inline-flex items-center gap-1 cursor-pointer ${
                              micInputActive
                                ? 'border-rose-400 bg-rose-600/20 text-rose-200'
                                : 'text-emerald-300'
                            }`}
                            title="Play notes on your physical pedal steel into the microphone to answer automatically"
                          >
                            {micInputActive ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                            <span>
                              {micInputActive
                                ? micDetectedLabel
                                  ? `Mic: ${micDetectedLabel}${
                                      micCentsDeviation !== null
                                        ? ` (${micCentsDeviation > 0 ? `+${micCentsDeviation}` : micCentsDeviation}¢)`
                                        : ''
                                    }`
                                  : 'Mic On...'
                                : 'Mic Input'}
                            </span>
                          </button>
                          {appliedMidiStatus.connectedInputs > 0 && (
                            <span className="px-2 py-1 rounded-lg bg-sky-950/60 border border-sky-400/50 text-[10px] font-black text-sky-200">
                              MIDI ×{appliedMidiStatus.connectedInputs}
                            </span>
                          )}
                        </>
                      )}
                      <button
                        type="button"
                        data-testid="applied-drone-toggle-btn"
                        onClick={() => {
                          const keyRoot =
                            currentQ.tonicLabel?.match(/\(([^)]+)\)/)?.[1] ||
                            currentQ.previewNote?.getName() ||
                            'C';
                          setDroneActive(prev => {
                            const next = !prev;
                            if (next) soundEngine.startTonicDrone(keyRoot);
                            else soundEngine.stopTonicDrone();
                            return next;
                          });
                        }}
                        title="Toggle tonic drone (Shortcut: D)"
                        className={`luthier-btn px-2.5 py-1.5 text-[11px] inline-flex items-center gap-1 cursor-pointer ${
                          droneActive
                            ? 'border-emerald-400 bg-emerald-600/25 text-emerald-200'
                            : 'text-slate-300'
                        }`}
                      >
                        <Radio className="w-3.5 h-3.5" />
                        <span>{droneActive ? 'Drone ON' : 'Drone'}</span>
                      </button>
                      {(currentQ.type === 'ear' ||
                        currentQ.strumNotesData ||
                        currentQ.earSequenceNotes ||
                        currentQ.earProgressionChords ||
                        currentQ.previewNote) && (
                        <button
                          type="button"
                          data-testid="replay-question-audio-btn"
                          onClick={() => playQuestionAudio(currentQ)}
                          className="luthier-btn-live inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>Hear Prompt</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Pre-Scan Etude Cue & Standard Staff Sight-Reading or Melodic Reveal */}
                  {currentQ.staffSteps &&
                    (currentQ.type === 'staff-sightread' || answeredCurrent) && (
                      <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-700/80 shadow-inner space-y-2">
                        {currentQ.etudePreScanCue && !answeredCurrent && (
                          <div
                            data-testid="etude-prescan-cue"
                            className="px-2.5 py-1.5 rounded-lg bg-amber-950/50 border border-amber-500/40 text-amber-200 font-mono text-[11px] font-bold"
                          >
                            {currentQ.etudePreScanCue}
                          </div>
                        )}
                        <StandardStaffEngraver
                          beats={
                            convertTabStepsToEngravedBeats(
                              currentQ.staffSteps,
                              psg.notes.length
                            ).beats
                          }
                          psg={psg}
                          clefMode={currentQ.staffClef || 'grand'}
                          timeSig="4/4"
                          activeBeatIdx={0}
                          compact={false}
                        />
                      </div>
                    )}

                  {/* Fixed-Height Answer Evaluation Bar (Zero Vertical Layout Shift Between Prompts) */}
                  <div
                    data-testid={answeredCurrent && lastFeedback ? 'quiz-feedback-banner' : 'quiz-feedback-slot'}
                    className={`w-full min-h-[46px] px-3 py-1.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 font-mono text-xs transition-colors ${
                      !answeredCurrent || !lastFeedback
                        ? 'bg-slate-900/60 border-slate-800/90 text-slate-400'
                        : lastFeedback.isCorrect
                        ? 'bg-emerald-950/60 border-emerald-500 text-emerald-200'
                        : 'bg-red-950/60 border-red-500 text-red-200'
                    }`}
                  >
                    {answeredCurrent && lastFeedback ? (
                      <>
                        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[200px]">
                          <div className="font-extrabold text-sm inline-flex items-center gap-1.5">
                            {lastFeedback.isCorrect ? (
                              <>
                                <Check className="w-4 h-4 text-emerald-400" />
                                <span>Correct!</span>
                              </>
                            ) : (
                              <>
                                <X className="w-4 h-4 text-rose-400" />
                                <span>
                                  Missed ({lastFeedback.userChoice}) · Target: {currentQ.answer}
                                </span>
                              </>
                            )}
                          </div>
                          {!lastFeedback.isCorrect && (() => {
                            const comp = buildAppliedComparativeAudioEvents(
                              currentQ,
                              psg,
                              lastFeedback.userChoice
                            );
                            if (!comp) return null;
                            const playGroup = (evs: typeof comp.yoursEvents) => {
                              soundEngine.init();
                              soundEngine.stopAllVoices();
                              evs.forEach(ev =>
                                soundEngine.playNote(new Note(ev.midi), {
                                  delay: ev.delaySec,
                                  duration: ev.durationSec
                                })
                              );
                            };
                            return (
                              <span className="inline-flex flex-wrap items-center gap-1">
                                <button
                                  type="button"
                                  data-testid="applied-hear-yours-btn"
                                  onClick={() => playGroup(comp.yoursEvents)}
                                  className="px-2 py-0.5 rounded bg-rose-950/70 border border-rose-400/60 text-rose-200 text-[10.5px] font-bold cursor-pointer"
                                >
                                  🔊 Yours
                                </button>
                                <button
                                  type="button"
                                  data-testid="applied-hear-target-btn"
                                  onClick={() => playGroup(comp.targetEvents)}
                                  className="px-2 py-0.5 rounded bg-emerald-950/70 border border-emerald-400/60 text-emerald-200 text-[10.5px] font-bold cursor-pointer"
                                >
                                  🔊 Target
                                </button>
                              </span>
                            );
                          })()}
                          {!lastFeedback.isCorrect && lastFeedback.explanation && (
                            <button
                              type="button"
                              data-action="explain-trainer-miss"
                              data-testid="trainer-why-btn"
                              onClick={() => setWhyExplanationOpen(prev => !prev)}
                              data-tooltip={lastFeedback.explanation}
                              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-slate-900/90 hover:bg-sky-950 border border-sky-500/60 text-[11px] font-bold text-sky-300 cursor-pointer"
                            >
                              Why? ⓘ
                              <span className="sr-only">{lastFeedback.explanation}</span>
                            </button>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            data-testid="next-question-btn"
                            onClick={() => {
                              soundEngine.init();
                              soundEngine.stopAllVoices();
                              setAnsweredCurrent(false);
                              setLastFeedback(null);
                              setWhyExplanationOpen(false);
                              if (currentIdx + 1 >= questions.length) {
                                handleFinishSession();
                              } else {
                                setCurrentIdx(ci => ci + 1);
                              }
                            }}
                            className="min-h-[34px] touch-manipulation px-3.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-extrabold text-white shadow cursor-pointer"
                          >
                            {currentIdx + 1 >= questions.length ? 'Summary ➔' : 'Next ➔'}
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="flex items-center justify-between w-full text-[11px] text-slate-400">
                        <span>Submit your answer below or on the Fretboard Cabinet</span>
                        <span className="text-slate-500">
                          {currentNeck.toUpperCase()} · Q {currentIdx + 1}/{questions.length || questionCount}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Interactive Theory & Copedent Breakdown Card (When Why? ⓘ is clicked on a miss) */}
                  {answeredCurrent && lastFeedback && !lastFeedback.isCorrect && whyExplanationOpen && (
                    <div
                      id="trainerWhyExplanationCard"
                      data-testid="trainer-why-explanation-card"
                      className="pg-why-popover p-3.5 rounded-xl bg-slate-950/98 border-2 border-sky-400/80 text-xs font-mono space-y-1.5 shadow-[0_20px_45px_rgba(0,0,0,0.85)] z-[1800]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sky-300 font-extrabold uppercase tracking-wider text-[11px]">
                          Theory &amp; Copedent Breakdown
                        </span>
                        <button
                          type="button"
                          onClick={() => setWhyExplanationOpen(false)}
                          className="text-slate-400 hover:text-white text-[11px] font-bold px-1.5 py-0.5 rounded bg-slate-800 cursor-pointer"
                        >
                          ✕ Close
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] pt-1">
                        <div className="p-2 rounded bg-slate-950/90 border border-rose-500/30">
                          <span className="text-slate-400 block text-[10px]">Your Answer</span>
                          <strong className="text-rose-300">{lastFeedback.userChoice}</strong>
                        </div>
                        <div className="p-2 rounded bg-slate-950/90 border border-emerald-500/30">
                          <span className="text-slate-400 block text-[10px]">Target Answer</span>
                          <strong className="text-emerald-300">{currentQ.answer}</strong>
                        </div>
                        <div className="p-2 rounded bg-slate-950/90 border border-amber-500/30">
                          <span className="text-slate-400 block text-[10px]">Active Copedent Pulls</span>
                          <strong className="text-amber-300">
                            {currentQ.requiredMechs && currentQ.requiredMechs.length > 0
                              ? currentQ.requiredMechs.map(m => m.replace('_Half', ' ½').replace('_Full', ' Full')).join(' + ')
                              : 'Open (Pedals Up)'}
                          </strong>
                        </div>
                      </div>
                      <div className="text-slate-200 leading-relaxed pt-1">
                        {lastFeedback.explanation}
                      </div>
                    </div>
                  )}
                </div>

                {/* Pinned Answer Board */}
                <div id="trainerPinnedAnswerDeck">
                  {renderFullPaletteAnswerBoard(currentQ)}
                </div>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
};
