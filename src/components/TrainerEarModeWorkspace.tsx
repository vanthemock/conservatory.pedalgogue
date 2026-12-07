import React, { useState, useEffect, useRef, useCallback } from 'react';
import { SlidersHorizontal, Timer, Play, Volume2, Sparkles, Mic, MicOff, Radio } from 'lucide-react';
import {
  NeckType,
  NoteCellData
} from '../types/pedalSteel';
import { Note, PedalSteelGuitar } from '../utils/musicTheory';
import { soundEngine } from '../services/soundEngine';
import { useStudioActionRegistry } from '../contexts/StudioContexts';
import {
  CLASSIC_EAR_CHAPTERS,
  EASY_EAR_CHAPTERS,
  CONSERVATORY_EAR_CHAPTERS,
  ARCADE_BLITZ_DRILLS,
  EAR_INTERVALS_24,
  EAR_CHORD_TYPES_36,
  EAR_SCALES_28,
  EarCurriculumChapter,
  EarCurriculumDrill,
  EarDrillEngineId,
  EarGeneratedQuestion,
  TheoryAuditionItem,
  NotationSystemId,
  CustomProgramDefinition,
  generateEarDrillQuestion,
  evaluateDrillAttemptStars,
  computeEarPromptPlaybackSec,
  computeStreakMultiplier,
  encodeCustomProgramHash,
  decodeCustomProgramHash,
  mapMidiNotesToSlimNeckBadges,
  spliceEarQuestionForRetry
} from '../utils/earTrainingCurriculumEngine';
import {
  computeQuestionXpGain,
  computeRoundCompletionBonusXp
} from '../utils/trainerGamificationEngine';
import { TrainerEarArenaDeck, FretClickEventPayload } from './TrainerEarArenaDeck';
import { QuizNeckSyncPayload, QuizExternalInteractionHandlers } from '../utils/trainerAppliedQuestionEngine';
import { useTrainerMidiInput } from '../utils/trainerMidiController';

export interface EarDrillProgressRecord {
  drillId: string;
  bestStars: 0 | 1 | 2 | 3 | 4 | 5;
  bestAccuracyPct: number;
  bestLatencySec: number;
  highScore: number;
  attempts: number;
}

interface EarRoundLedgerItem {
  index: number;
  question: EarGeneratedQuestion;
  userAnswer: string;
  isCorrect: boolean;
  latencySec: number;
  pointsAwarded: number;
}

interface TrainerEarModeWorkspaceProps {
  activeSubMode: 'ear_classic' | 'ear_easy' | 'ear_conservatory' | 'arcade_blitz' | 'custom_programs';
  currentNeck: NeckType;
  psg: PedalSteelGuitar;
  notationSystem: NotationSystemId;
  tonicKey?: string;
  cadentialPrimingEnabled?: boolean;
  autoPlayAudio?: boolean;
  resetNonce?: number;
  externalWeakSpotLaunch?: { nonce: number; label: string; engine: EarDrillEngineId; poolIds: string[] } | null;
  onSyncQuizNeckState?: (state: QuizNeckSyncPayload) => void;
  quizInteractionRef?: React.MutableRefObject<QuizExternalInteractionHandlers | null>;
  onLaunchAppliedSteelBlitz?: (moduleId: string, durationSec: number) => void;
  onOpenAudioPopover?: () => void;
  onActiveDrillChange?: (isActive: boolean, resumeInfo?: { label: string; drill: EarCurriculumDrill }) => void;
  externalResumeTriggerRef?: React.MutableRefObject<(() => void) | null>;
  onQuestionGraded?: (info: {
    key: string;
    label: string;
    engine: string;
    isCorrect: boolean;
    latencySec: number;
    targetFastSec: number;
    streakAfterAnswer: number;
    xpEarned: number;
    multiplier: 1 | 2 | 4 | 8;
    speedTier: string;
    chosenWrongAnswer?: string;
  }) => void;
  onRoundCompleted?: (info: { stars: 0 | 1 | 2 | 3 | 4 | 5; bonusXp: number }) => void;
}

const STORAGE_KEY_PROGRESS = 'pedalgogue_ear_curriculum_progress_v1';
const STORAGE_KEY_PROGRAMS = 'pedalgogue_ear_custom_programs_v1';
const STORAGE_KEY_ARCADE = 'pedalgogue_ear_arcade_leaderboard_v1';

export const TrainerEarModeWorkspace: React.FC<TrainerEarModeWorkspaceProps> = ({
  activeSubMode,
  currentNeck,
  psg,
  notationSystem,
  tonicKey = 'random',
  cadentialPrimingEnabled = false,
  autoPlayAudio = true,
  resetNonce = 0,
  externalWeakSpotLaunch = null,
  onSyncQuizNeckState,
  quizInteractionRef,
  onLaunchAppliedSteelBlitz,
  onOpenAudioPopover,
  onActiveDrillChange,
  externalResumeTriggerRef,
  onQuestionGraded,
  onRoundCompleted
}) => {
  const actionRegistry = useStudioActionRegistry();
  const [progressMap, setProgressMap] = useState<Record<string, EarDrillProgressRecord>>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_PROGRESS);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return {};
  });

  const [unlockAllChapters, setUnlockAllChapters] = useState<boolean>(false);
  const [selectedClassicLevel, setSelectedClassicLevel] = useState<1 | 2 | 3 | 4>(1);
  const [selectedClassicChapterId, setSelectedClassicChapterId] = useState<string>(
    CLASSIC_EAR_CHAPTERS[0].id
  );
  const [selectedEasyChapterId, setSelectedEasyChapterId] = useState<string>(
    EASY_EAR_CHAPTERS[0].id
  );
  const [selectedConservatoryChapterId, setSelectedConservatoryChapterId] = useState<string>(
    CONSERVATORY_EAR_CHAPTERS[0].id
  );
  const [theoryAuditionOpen, setTheoryAuditionOpen] = useState<boolean>(false);

  // Strict State-Machine View Isolation: 'hub' | 'active_gameplay' | 'results_ledger'
  const [screenState, setScreenState] = useState<'hub' | 'active_gameplay' | 'results_ledger'>('hub');
  const [activeDrill, setActiveDrill] = useState<EarCurriculumDrill | null>(null);
  const [isArcadeSession, setIsArcadeSession] = useState<boolean>(false);
  const [arcadeBlitzDurationSec, setArcadeBlitzDurationSec] = useState<number>(60);
  const [arcadeRemainingSec, setArcadeRemainingSec] = useState<number>(60);

  // Active Gameplay State
  const [questionQueue, setQuestionQueue] = useState<EarGeneratedQuestion[]>([]);
  const [currentQIdx, setCurrentQIdx] = useState<number>(0);
  const [isAnswered, setIsAnswered] = useState<boolean>(false);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [isCurrentCorrect, setIsCurrentCorrect] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [theoryHintOpen, setTheoryHintOpen] = useState<boolean>(false);
  const [autoAdvanceMode, setAutoAdvanceMode] = useState<'auto' | 'tap'>('tap');
  const [useAltChordSymbols, setUseAltChordSymbols] = useState<boolean>(false);
  const [externalFretClickedNote, setExternalFretClickedNote] = useState<string | null>(null);
  const [externalFretClickEvent, setExternalFretClickEvent] = useState<FretClickEventPayload | null>(null);
  const [slowPlayback, setSlowPlayback] = useState<boolean>(false);
  const [steelPocketVoicing, setSteelPocketVoicing] = useState<boolean>(true);
  const [droneEnabled, setDroneEnabled] = useState<boolean>(false);
  const [earMicActive, setEarMicActive] = useState<boolean>(false);
  const [earMicDetected, setEarMicDetected] = useState<{ label: string; cents: number } | null>(null);
  const [singFirstGate, setSingFirstGate] = useState<boolean>(false);
  const [singGateCleared, setSingGateCleared] = useState<boolean>(false);
  const [activeAudioStepId, setActiveAudioStepId] = useState<string | null>(null);
  const [roundXpEarned, setRoundXpEarned] = useState<number>(0);
  const stepTimerRefs = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const micSteadyRef = useRef<{ midi: number; count: number }>({ midi: -1, count: 0 });

  // Sync resetNonce from parent Reset Records modal
  useEffect(() => {
    if (resetNonce === 0) return;
    try {
      const rawP = localStorage.getItem(STORAGE_KEY_PROGRESS);
      setProgressMap(rawP ? JSON.parse(rawP) : {});
    } catch {
      setProgressMap({});
    }
    try {
      const rawA = localStorage.getItem(STORAGE_KEY_ARCADE);
      setArcadeBoard(rawA ? JSON.parse(rawA) : []);
    } catch {
      setArcadeBoard([]);
    }
  }, [resetNonce]);

  // Scoring, Streak, Latency & Ledger
  const [roundScore, setRoundScore] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [bestRoundStreak, setBestRoundStreak] = useState<number>(0);
  const [liveQuestionElapsedSec, setLiveQuestionElapsedSec] = useState<number>(0);
  const [isPromptPlaying, setIsPromptPlaying] = useState<boolean>(false);
  const [ledger, setLedger] = useState<EarRoundLedgerItem[]>([]);
  const questionStartMsRef = useRef<number>(0);
  const autoAdvanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Custom Sandbox & Program Builder State
  const [customTab, setCustomTab] = useState<'sandbox' | 'programs'>('sandbox');
  const [sandboxEngine, setSandboxEngine] = useState<EarDrillEngineId>('interval_id');
  const [sandboxDirections, setSandboxDirections] = useState<Array<'asc' | 'desc' | 'harm' | 'gliss'>>([
    'asc',
    'harm'
  ]);
  const [sandboxQCount, setSandboxQCount] = useState<number>(10);
  const [customPrograms, setCustomPrograms] = useState<CustomProgramDefinition[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_PROGRAMS);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return [
      {
        id: 'prog-default-1',
        title: 'Nashville Studio Relative Pitch Bootcamp',
        author: 'Pedalgogue Conservatory',
        createdAt: '2026-10-28',
        chapters: [
          {
            id: 'cprog-ch-1',
            title: 'Module 1: 3rds, 6ths & Pedal Bends',
            drills: CLASSIC_EAR_CHAPTERS[3].drills.slice(0, 3)
          },
          {
            id: 'cprog-ch-2',
            title: 'Module 2: Core 7th Grips & NNS Progressions',
            drills: [CLASSIC_EAR_CHAPTERS[13].drills[0], CLASSIC_EAR_CHAPTERS[26].drills[0]]
          }
        ]
      }
    ];
  });
  const [newProgTitle, setNewProgTitle] = useState<string>('');
  const [importHashInput, setImportHashInput] = useState<string>('');
  const [shareHashPreview, setShareHashPreview] = useState<string>('');

  // Arcade Leaderboard
  const [arcadeBoard, setArcadeBoard] = useState<
    Array<{ title: string; score: number; maxStreak: number; qpm: number; date: string }>
  >(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_ARCADE);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return [];
  });

  // Reset to hub when switching top-level operating mode tabs
  useEffect(() => {
    soundEngine.stopAllVoices();
    soundEngine.stopTonicDrone();
    setDroneEnabled(false);
    setEarMicActive(false);
    soundEngine.stopMicPitchTracking();
    setScreenState('hub');
    setTheoryAuditionOpen(false);
  }, [activeSubMode]);

  useEffect(() => {
    return () => {
      soundEngine.stopTonicDrone();
      soundEngine.stopMicPitchTracking();
    };
  }, []);

  const currentQ = questionQueue[currentQIdx] || null;

  const clearStepTimers = useCallback(() => {
    stepTimerRefs.current.forEach(t => clearTimeout(t));
    stepTimerRefs.current = [];
    setActiveAudioStepId(null);
  }, []);

  const playQuestionEvents = useCallback(
    (q: EarGeneratedQuestion, useBroken = false, overrideEvents?: Array<{ midi: number; delaySec: number; durationSec: number; startMidi?: number }>, singleStepId?: string) => {
      clearStepTimers();
      soundEngine.init();
      soundEngine.stopAllVoices();
      const speedScale = slowPlayback ? 1.54 : 1.0;

      let leadOffset = 0;
      if (!overrideEvents && !useBroken && cadentialPrimingEnabled && q.cadenceEvents && q.engine !== 'functional_harmony') {
        q.cadenceEvents.forEach(ev => {
          soundEngine.playNote(new Note(ev.midi), {
            delay: ev.delaySec * speedScale,
            duration: ev.durationSec * speedScale
          });
        });
        leadOffset = 1.65 * speedScale;
      }

      const events = overrideEvents
        ? overrideEvents
        : useBroken && q.brokenEvents
        ? q.brokenEvents
        : q.playbackEvents;

      events.forEach(ev => {
        const startMidi = (ev as { startMidi?: number }).startMidi;
        soundEngine.playNote(new Note(ev.midi), {
          startNote: startMidi ? new Note(startMidi) : undefined,
          delay: leadOffset + ev.delaySec * speedScale,
          duration: ev.durationSec * speedScale
        });
      });

      if (singleStepId) {
        setActiveAudioStepId(singleStepId);
        const maxDur = events.reduce((m, e) => Math.max(m, (e.delaySec + e.durationSec) * speedScale), 0.7);
        const endT = setTimeout(() => setActiveAudioStepId(null), Math.round(maxDur * 1000) + 120);
        stepTimerRefs.current.push(endT);
      } else if (!overrideEvents && !useBroken && q.audioSteps && q.audioSteps.length > 0) {
        q.audioSteps.forEach(step => {
          const startMs = Math.round((leadOffset + step.startSec * speedScale) * 1000);
          const endMs = Math.round((leadOffset + (step.startSec + step.durationSec) * speedScale) * 1000);
          stepTimerRefs.current.push(setTimeout(() => setActiveAudioStepId(step.id), startMs));
          stepTimerRefs.current.push(
            setTimeout(() => setActiveAudioStepId(curr => (curr === step.id ? null : curr)), endMs)
          );
        });
      }
    },
    [cadentialPrimingEnabled, clearStepTimers, slowPlayback]
  );

  useEffect(() => () => clearStepTimers(), [clearStepTimers]);

  // Sync Slim Neck Fretboard Cabinet & click handlers during Active Gameplay
  useEffect(() => {
    if (screenState !== 'active_gameplay' || !currentQ) return;
    onSyncQuizNeckState?.({
      actuated: isAnswered ? currentQ.revealActuated || {} : {},
      highlightedFret: 5,
      activeGripOverride: null,
      quizFretboardConfig: isAnswered
        ? currentQ.revealFretboardConfig
        : currentQ.promptFretboardConfig,
      quizInteractivePrompt: null
    });
  }, [screenState, currentQ, isAnswered, onSyncQuizNeckState]);

  useEffect(() => {
    if (!quizInteractionRef) return;
    if (screenState === 'active_gameplay' && currentQ && !isAnswered) {
      quizInteractionRef.current = {
        onCellClick: (s: number, f: number, cellD: NoteCellData) => {
          if (cellD?.note) {
            soundEngine.playNote(cellD.note, {
              startNote: cellD.openFretNote,
              stringIdx: s,
              fret: f
            });
            setExternalFretClickedNote(`${cellD.note.getName()}${Date.now() % 100}`);
            setExternalFretClickEvent({
              midi: cellD.note.num,
              stringIdx: s,
              fret: f,
              nonce: Date.now()
            });
          }
        }
      };
    }
  }, [quizInteractionRef, screenState, currentQ, isAnswered]);

  // Live post-audio question response timer: waits until the initial prompt playback finishes before counting response time
  useEffect(() => {
    if (screenState !== 'active_gameplay' || isAnswered || isPaused || !currentQ) {
      setIsPromptPlaying(false);
      return;
    }

    const willAutoPlay = autoPlayAudio && currentQ.engine !== 'interval_spell';
    const initialLeadDelayMs = willAutoPlay ? 150 : 0;
    const promptPlaybackSec = willAutoPlay
      ? computeEarPromptPlaybackSec(currentQ, cadentialPrimingEnabled, slowPlayback)
      : 0;
    const totalWaitMs = initialLeadDelayMs + Math.round(promptPlaybackSec * 1000);

    setLiveQuestionElapsedSec(0);
    if (totalWaitMs > 0) {
      questionStartMsRef.current = 0;
      setIsPromptPlaying(true);
    } else {
      questionStartMsRef.current = Date.now();
      setIsPromptPlaying(false);
    }

    let interval: ReturnType<typeof setInterval> | null = null;
    const armTimer =
      totalWaitMs > 0
        ? setTimeout(() => {
            questionStartMsRef.current = Date.now();
            setIsPromptPlaying(false);
            setLiveQuestionElapsedSec(0);
            interval = setInterval(() => {
              if (questionStartMsRef.current <= 0) return;
              const elapsed = (Date.now() - questionStartMsRef.current) / 1000;
              setLiveQuestionElapsedSec(Number(elapsed.toFixed(1)));
            }, 100);
          }, totalWaitMs)
        : null;

    if (totalWaitMs === 0) {
      interval = setInterval(() => {
        if (questionStartMsRef.current <= 0) return;
        const elapsed = (Date.now() - questionStartMsRef.current) / 1000;
        setLiveQuestionElapsedSec(Number(elapsed.toFixed(1)));
      }, 100);
    }

    return () => {
      if (armTimer) clearTimeout(armTimer);
      if (interval) clearInterval(interval);
    };
  }, [screenState, currentQIdx, currentQ, isAnswered, isPaused, autoPlayAudio, cadentialPrimingEnabled, slowPlayback]);

  // Arcade Blitz countdown timer
  useEffect(() => {
    if (screenState !== 'active_gameplay' || !isArcadeSession || isPaused) return;
    const timer = setInterval(() => {
      setArcadeRemainingSec(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          finishDrillRound();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [screenState, isArcadeSession, isPaused]);

  const launchEarDrill = useCallback(
    (drill: EarCurriculumDrill, arcadeMode = false, customQuestions?: EarGeneratedQuestion[]) => {
      if (autoAdvanceTimerRef.current) clearTimeout(autoAdvanceTimerRef.current);
      clearStepTimers();
      soundEngine.init();
      soundEngine.stopAllVoices();
      soundEngine.rotateTimbreIfNeeded(0, true);

      const easyFlag = activeSubMode === 'ear_easy';
      const qList: EarGeneratedQuestion[] = [];
      if (customQuestions && customQuestions.length > 0) {
        qList.push(...customQuestions);
      } else {
        let lastSig = '';
        const sessionEntropy = Math.floor(Math.random() * 0x7ffffff);
        for (let idx = 0; idx < drill.questionCount; idx++) {
          let cand = generateEarDrillQuestion({
            engine: drill.engine,
            poolIds: drill.poolIds,
            directions: drill.directions,
            psg,
            neckType: currentNeck,
            seedIndex: idx,
            entropySalt: sessionEntropy + idx * 104729,
            easyMode: easyFlag,
            fixedRoot: tonicKey,
            cadentialPriming: cadentialPrimingEnabled,
            notationSystem,
            voicingStyle: steelPocketVoicing ? 'steel_pocket' : 'close'
          });
          let attempts = 0;
          while (
            attempts < 8 &&
            `${cand.correctAnswer}:${cand.promptBadge}` === lastSig &&
            drill.poolIds.length > 1
          ) {
            cand = generateEarDrillQuestion({
              engine: drill.engine,
              poolIds: drill.poolIds,
              directions: drill.directions,
              psg,
              neckType: currentNeck,
              seedIndex: idx + attempts * 37,
              entropySalt: sessionEntropy + (attempts + 1) * 99991,
              easyMode: easyFlag,
              fixedRoot: tonicKey,
              cadentialPriming: cadentialPrimingEnabled,
              notationSystem,
              voicingStyle: steelPocketVoicing ? 'steel_pocket' : 'close'
            });
            attempts++;
          }
          lastSig = `${cand.correctAnswer}:${cand.promptBadge}`;
          qList.push(cand);
        }
      }

      setActiveDrill(drill);
      setIsArcadeSession(arcadeMode);
      if (arcadeMode) {
        setArcadeRemainingSec(arcadeBlitzDurationSec);
      }
      setQuestionQueue(qList);
      setCurrentQIdx(0);
      setIsAnswered(false);
      setSelectedAnswer(null);
      setIsCurrentCorrect(false);
      setIsPaused(false);
      setTheoryHintOpen(false);
      setSingGateCleared(false);
      setRoundScore(0);
      setRoundXpEarned(0);
      setStreak(0);
      setBestRoundStreak(0);
      setLedger([]);
      setScreenState('active_gameplay');
      const shouldAutoDrone = drill.engine === 'drone_degree' || droneEnabled;
      if (shouldAutoDrone && qList[0]) {
        setDroneEnabled(true);
        soundEngine.startTonicDrone(qList[0].rootSpelling);
      } else {
        soundEngine.stopTonicDrone();
      }
      onActiveDrillChange?.(true, {
        label: `Ch ${drill.code} · ${drill.title.split('—')[0].trim()}`,
        drill
      });

      if (autoPlayAudio && qList[0] && qList[0].engine !== 'interval_spell') {
        setTimeout(() => playQuestionEvents(qList[0], false), 140);
      }
    },
    [
      activeSubMode,
      arcadeBlitzDurationSec,
      autoPlayAudio,
      cadentialPrimingEnabled,
      clearStepTimers,
      currentNeck,
      droneEnabled,
      notationSystem,
      onActiveDrillChange,
      playQuestionEvents,
      psg,
      steelPocketVoicing,
      tonicKey
    ]
  );

  // Trigger Weak-Spot Ear Remediation Drill from Conservatory Mastery Bar
  const lastWeakNonceRef = useRef<number>(0);
  useEffect(() => {
    if (!externalWeakSpotLaunch || externalWeakSpotLaunch.nonce === lastWeakNonceRef.current) return;
    lastWeakNonceRef.current = externalWeakSpotLaunch.nonce;
    launchEarDrill(
      {
        id: `weakspot-${externalWeakSpotLaunch.engine}`,
        chapterId: 'weakspots',
        code: 'SRS 1.5×',
        title: `Weak-Spot Workout: ${externalWeakSpotLaunch.label}`,
        engine: externalWeakSpotLaunch.engine,
        poolIds: externalWeakSpotLaunch.poolIds,
        directions: ['asc', 'desc', 'harm'],
        questionCount: 8,
        targetFastSec: 2.0,
        targetPassSec: 4.0
      },
      false
    );
  }, [externalWeakSpotLaunch, launchEarDrill]);

  // Hook up quick-resume trigger in parent Top Studio Bar
  useEffect(() => {
    if (!externalResumeTriggerRef) return;
    externalResumeTriggerRef.current = () => {
      // Find first unmastered (<3 stars) drill in Classic chapters
      for (const ch of CLASSIC_EAR_CHAPTERS) {
        for (const d of ch.drills) {
          const rec = progressMap[d.id];
          if (!rec || rec.bestStars < 3) {
            launchEarDrill(d, false);
            return;
          }
        }
      }
      launchEarDrill(CLASSIC_EAR_CHAPTERS[0].drills[0], false);
    };
  }, [externalResumeTriggerRef, launchEarDrill, progressMap]);

  const finishDrillRound = useCallback(
    (finalLedgerOverride?: EarRoundLedgerItem[], finalScoreOverride?: number, finalBestStreakOverride?: number) => {
      if (autoAdvanceTimerRef.current) clearTimeout(autoAdvanceTimerRef.current);
      clearStepTimers();
      soundEngine.stopAllVoices();
      soundEngine.stopTonicDrone();
      soundEngine.stopMicPitchTracking();
      setEarMicActive(false);
      const usedLedger = finalLedgerOverride || ledger;
      const usedScore = finalScoreOverride !== undefined ? finalScoreOverride : roundScore;
      const usedBestStreak =
        finalBestStreakOverride !== undefined ? finalBestStreakOverride : bestRoundStreak;

      if (activeDrill && usedLedger.length > 0) {
        const correctCount = usedLedger.filter(i => i.isCorrect).length;
        const avgLat =
          usedLedger.reduce((acc, i) => acc + i.latencySec, 0) / Math.max(1, usedLedger.length);
        const evalRes = evaluateDrillAttemptStars({
          correctCount,
          totalQuestions: usedLedger.length,
          avgLatencySec: avgLat,
          targetFastSec: activeDrill.targetFastSec,
          targetPassSec: activeDrill.targetPassSec
        });

        const bonusXp = computeRoundCompletionBonusXp(evalRes.stars, usedLedger.length);
        if (bonusXp > 0) {
          setRoundXpEarned(prev => prev + bonusXp);
          onRoundCompleted?.({ stars: evalRes.stars, bonusXp });
        }

        setProgressMap(prev => {
          const existing = prev[activeDrill.id];
          const updated: EarDrillProgressRecord = {
            drillId: activeDrill.id,
            bestStars: Math.max(existing?.bestStars || 0, evalRes.stars) as 0 | 1 | 2 | 3 | 4 | 5,
            bestAccuracyPct: Math.max(existing?.bestAccuracyPct || 0, evalRes.accuracyPct),
            bestLatencySec:
              existing?.bestLatencySec && existing.bestLatencySec > 0
                ? Math.min(existing.bestLatencySec, evalRes.avgLatencySec)
                : evalRes.avgLatencySec,
            highScore: Math.max(existing?.highScore || 0, usedScore),
            attempts: (existing?.attempts || 0) + 1
          };
          const nextMap = { ...prev, [activeDrill.id]: updated };
          try {
            localStorage.setItem(STORAGE_KEY_PROGRESS, JSON.stringify(nextMap));
          } catch (e) {}
          return nextMap;
        });

        if (isArcadeSession) {
          const elapsedMin = Math.max(0.25, arcadeBlitzDurationSec / 60);
          const qpm = Number((correctCount / elapsedMin).toFixed(1));
          setArcadeBoard(prev => {
            const next = [
              {
                title: activeDrill.title,
                score: usedScore,
                maxStreak: usedBestStreak,
                qpm,
                date: new Date().toLocaleDateString()
              },
              ...prev
            ]
              .sort((a, b) => b.score - a.score)
              .slice(0, 15);
            try {
              localStorage.setItem(STORAGE_KEY_ARCADE, JSON.stringify(next));
            } catch (e) {}
            return next;
          });
        }
      }

      setScreenState('results_ledger');
      onActiveDrillChange?.(false);
    },
    [
      activeDrill,
      arcadeBlitzDurationSec,
      bestRoundStreak,
      clearStepTimers,
      isArcadeSession,
      ledger,
      onActiveDrillChange,
      onRoundCompleted,
      roundScore
    ]
  );

  const handleAdvanceQuestion = useCallback(
    (nextLedgerSnapshot?: EarRoundLedgerItem[], nextScoreSnapshot?: number, nextBestStreakSnapshot?: number) => {
      if (autoAdvanceTimerRef.current) clearTimeout(autoAdvanceTimerRef.current);
      clearStepTimers();
      let queueRef = questionQueue;
      if (currentQIdx + 1 >= questionQueue.length) {
        if (isArcadeSession && activeDrill) {
          // Replenish queue in Arcade mode until timer expires
          const sessionEntropy = Math.floor(Math.random() * 0x7ffffff);
          const more = Array.from({ length: 10 }, (_, idx) =>
            generateEarDrillQuestion({
              engine: activeDrill.engine,
              poolIds: activeDrill.poolIds,
              directions: activeDrill.directions,
              psg,
              neckType: currentNeck,
              seedIndex: questionQueue.length + idx,
              entropySalt: sessionEntropy + idx * 7919,
              fixedRoot: tonicKey,
              cadentialPriming: cadentialPrimingEnabled,
              notationSystem,
              voicingStyle: steelPocketVoicing ? 'steel_pocket' : 'close'
            })
          );
          queueRef = [...questionQueue, ...more];
          setQuestionQueue(queueRef);
        } else {
          finishDrillRound(nextLedgerSnapshot, nextScoreSnapshot, nextBestStreakSnapshot);
          return;
        }
      }

      const nextIdx = currentQIdx + 1;
      soundEngine.rotateTimbreIfNeeded(nextIdx, false);
      setCurrentQIdx(nextIdx);
      setIsAnswered(false);
      setSelectedAnswer(null);
      setIsCurrentCorrect(false);
      setTheoryHintOpen(false);
      setSingGateCleared(false);
      const nextQ = queueRef[nextIdx];
      if (droneEnabled && nextQ) {
        soundEngine.startTonicDrone(nextQ.rootSpelling);
      }
      if (autoPlayAudio && nextQ && nextQ.engine !== 'interval_spell') {
        setTimeout(() => playQuestionEvents(nextQ, false), 120);
      }
    },
    [
      activeDrill,
      autoPlayAudio,
      cadentialPrimingEnabled,
      clearStepTimers,
      currentNeck,
      currentQIdx,
      droneEnabled,
      finishDrillRound,
      isArcadeSession,
      notationSystem,
      playQuestionEvents,
      psg,
      questionQueue,
      steelPocketVoicing,
      tonicKey
    ]
  );

  const handleSubmitEarAnswer = useCallback(
    (userAnswer: string, isCorrectOverride?: boolean, partialScoreRatio?: number) => {
      if (!currentQ || isAnswered) return;
      soundEngine.gateOnAnswerIfConfigured();

      const latencySec =
        questionStartMsRef.current <= 0
          ? 0.2
          : Math.max(
              0.2,
              Number(((Date.now() - questionStartMsRef.current) / 1000).toFixed(2))
            );
      const isCorrect =
        typeof isCorrectOverride === 'boolean'
          ? isCorrectOverride
          : userAnswer.trim().toLowerCase() === currentQ.correctAnswer.trim().toLowerCase();

      const nextStreak = isCorrect ? streak + 1 : 0;
      const nextBestStreak = Math.max(bestRoundStreak, nextStreak);
      const mult = computeStreakMultiplier(nextStreak);
      const speedBonus = latencySec <= 1.8 ? 150 : latencySec <= 3.0 ? 75 : 25;
      const partialPoints =
        !isCorrect && typeof partialScoreRatio === 'number' && partialScoreRatio > 0
          ? Math.round(180 * partialScoreRatio)
          : 0;
      const points = isCorrect ? (200 + speedBonus) * mult : partialPoints;
      const nextScore = roundScore + points;

      const isWeakSpotRun = Boolean(activeDrill?.id.startsWith('weakspot-'));
      const drillChapterLevel =
        [...CLASSIC_EAR_CHAPTERS, ...EASY_EAR_CHAPTERS, ...CONSERVATORY_EAR_CHAPTERS].find(
          c => c.id === activeDrill?.chapterId
        )?.level ?? 2;
      const xpRes = computeQuestionXpGain({
        isCorrect,
        streakAfterAnswer: nextStreak,
        responseLatencySec: latencySec,
        targetFastSec: activeDrill?.targetFastSec ?? 2.0,
        isWeakSpotRemediation: isWeakSpotRun,
        moduleOrEngine: currentQ.engine,
        difficulty: drillChapterLevel,
        category: 'ear'
      });
      setRoundXpEarned(prev => prev + xpRes.totalXp);

      onQuestionGraded?.({
        key: `ear:${currentQ.engine}:${currentQ.correctAnswer}`,
        label: `${currentQ.promptBadge.replace(/^Identify\s+/i, '')}: ${currentQ.correctAnswer}`,
        engine: currentQ.engine,
        isCorrect,
        latencySec,
        targetFastSec: activeDrill?.targetFastSec ?? 2.0,
        streakAfterAnswer: nextStreak,
        xpEarned: xpRes.totalXp,
        multiplier: xpRes.multiplier,
        speedTier: xpRes.speedTier,
        chosenWrongAnswer: isCorrect ? undefined : userAnswer
      });

      const newEntry: EarRoundLedgerItem = {
        index: currentQIdx + 1,
        question: currentQ,
        userAnswer,
        isCorrect,
        latencySec,
        pointsAwarded: points
      };
      const nextLedger = [...ledger, newEntry];

      // In-round immediate reinforcement: splice missed non-arcade question 4 cards ahead (max 1 retry)
      if (!isCorrect && !isArcadeSession && !currentQ.isRetry) {
        setQuestionQueue(prev => spliceEarQuestionForRetry(prev, currentQIdx, currentQ, 4));
      }

      setSelectedAnswer(userAnswer);
      setIsCurrentCorrect(isCorrect);
      setIsAnswered(true);
      setStreak(nextStreak);
      setBestRoundStreak(nextBestStreak);
      setRoundScore(nextScore);
      setLedger(nextLedger);

      // Play confirmation audio on interval_spell
      if (currentQ.engine === 'interval_spell') {
        playQuestionEvents(currentQ, false);
      }

      if (autoAdvanceMode === 'auto' || isArcadeSession) {
        autoAdvanceTimerRef.current = setTimeout(() => {
          handleAdvanceQuestion(nextLedger, nextScore, nextBestStreak);
        }, isArcadeSession ? 550 : 800);
      }
    },
    [
      activeDrill,
      autoAdvanceMode,
      bestRoundStreak,
      currentQ,
      currentQIdx,
      handleAdvanceQuestion,
      isAnswered,
      isArcadeSession,
      ledger,
      onQuestionGraded,
      playQuestionEvents,
      roundScore,
      streak
    ]
  );

  // Live Microphone YIN Pitch Answering & Pre-Singing Audiation Gate in Ear Mode
  const handleSubmitRef = useRef(handleSubmitEarAnswer);
  handleSubmitRef.current = handleSubmitEarAnswer;

  useEffect(() => {
    if (!earMicActive || screenState !== 'active_gameplay' || !currentQ || isAnswered) {
      if (!earMicActive) {
        soundEngine.stopMicPitchTracking();
        setEarMicDetected(null);
      }
      micSteadyRef.current = { midi: -1, count: 0 };
      return;
    }

    let cancelled = false;
    soundEngine.init();
    soundEngine
      .startMicPitchTracking(detected => {
        if (cancelled || !detected || detected.confidence < 0.78) return;
        setEarMicDetected({
          label: detected.noteNameWithOctave,
          cents: detected.centsDeviation
        });

        if (micSteadyRef.current.midi === detected.nearestMidi) {
          micSteadyRef.current.count += 1;
        } else {
          micSteadyRef.current = { midi: detected.nearestMidi, count: 1 };
        }

        if (micSteadyRef.current.count >= 3) {
          micSteadyRef.current = { midi: -1, count: 0 };

          // 1. Pre-Singing Audiation Gate cleared when user hums/sings a steady note
          if (singFirstGate && !singGateCleared) {
            setSingGateCleared(true);
            return;
          }

          // 2. Live Steel Call-and-Response Pitch Grading for interval/degree/drone/dictation
          const supportsPitchAnswer =
            currentQ.engine === 'drone_degree' ||
            currentQ.engine === 'functional_harmony' ||
            currentQ.engine === 'interval_id' ||
            currentQ.engine === 'interval_spell';

          if (supportsPitchAnswer) {
            const targetEv = currentQ.playbackEvents[currentQ.playbackEvents.length - 1];
            const targetPc = targetEv ? ((targetEv.midi % 12) + 12) % 12 : -1;
            const detPc = ((detected.nearestMidi % 12) + 12) % 12;
            const isMatch = detPc === targetPc;
            handleSubmitRef.current(
              isMatch ? currentQ.correctAnswer : `Mic: ${detected.noteNameWithOctave}`,
              isMatch
            );
          } else if (
            currentQ.engine === 'melodic_dictation' ||
            currentQ.engine === 'chord_spell' ||
            currentQ.engine === 'scale_spell'
          ) {
            // Feed steady detected pitch directly into active slot!
            setExternalFretClickEvent({
              midi: detected.nearestMidi,
              stringIdx: 4,
              fret: 0,
              nonce: Date.now()
            });
          }
        }
      })
      .then(res => {
        if (!res.ok && !cancelled) {
          setEarMicActive(false);
        }
      });

    return () => {
      cancelled = true;
      soundEngine.stopMicPitchTracking();
    };
  }, [earMicActive, screenState, currentQ, isAnswered, singFirstGate, singGateCleared]);

  // WebMIDI Keyboard + Foot-Switch (CC#64) Listener during Active Ear Gameplay
  const midiStatus = useTrainerMidiInput({
    enabled: screenState === 'active_gameplay' && !isPaused,
    onNoteOn: ({ midi }) => {
      if (!currentQ || isAnswered) return;
      if (
        currentQ.engine === 'melodic_dictation' ||
        currentQ.engine === 'interval_spell' ||
        currentQ.engine === 'chord_spell' ||
        currentQ.engine === 'scale_spell'
      ) {
        setExternalFretClickEvent({ midi, stringIdx: 0, fret: 0, nonce: Date.now() });
      } else if (
        currentQ.engine === 'drone_degree' ||
        currentQ.engine === 'functional_harmony' ||
        currentQ.engine === 'interval_id'
      ) {
        const targetEv = currentQ.playbackEvents[currentQ.playbackEvents.length - 1];
        const targetPc = targetEv ? ((targetEv.midi % 12) + 12) % 12 : -1;
        const hitPc = ((midi % 12) + 12) % 12;
        const match = hitPc === targetPc;
        handleSubmitRef.current(
          match ? currentQ.correctAnswer : `MIDI: ${new Note(midi).getNameWithOctave()}`,
          match
        );
      }
    },
    onFootswitchPress: () => {
      if (!currentQ) return;
      if (isAnswered) {
        handleAdvanceQuestion();
      } else {
        playQuestionEvents(currentQ, false);
      }
    }
  });

  // Full Hardware Keyboard Shortcuts (R = Replay, B = Break/Arp, D = Drone, Space/Enter = Next, 1-9 = Option)
  useEffect(() => {
    if (screenState !== 'active_gameplay' || !currentQ) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        playQuestionEvents(currentQ, false);
        return;
      }
      if (e.key === 'b' || e.key === 'B') {
        e.preventDefault();
        playQuestionEvents(currentQ, true);
        return;
      }
      if (e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        setDroneEnabled(prev => {
          const next = !prev;
          if (next) soundEngine.startTonicDrone(currentQ.rootSpelling);
          else soundEngine.stopTonicDrone();
          return next;
        });
        return;
      }
      if ((e.key === ' ' || e.key === 'Enter') && isAnswered) {
        e.preventDefault();
        handleAdvanceQuestion();
        return;
      }
      if (!isAnswered && currentQ.options.length > 0 && /^[1-9]$/.test(e.key)) {
        const idx = parseInt(e.key, 10) - 1;
        if (currentQ.options[idx]) {
          e.preventDefault();
          handleSubmitEarAnswer(currentQ.options[idx]);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentQ, handleAdvanceQuestion, handleSubmitEarAnswer, isAnswered, playQuestionEvents, screenState]);

  const handleAuditionTheoryItem = (item: TheoryAuditionItem) => {
    soundEngine.init();
    soundEngine.stopAllVoices();
    const baseMidi = 60; // C4
    const semis = item.semitones || [0, 4, 7];

    semis.forEach((s, idx) => {
      soundEngine.playNote(new Note(baseMidi + s), {
        delay: item.auditionKind === 'chord' ? idx * 0.04 : idx * 0.24,
        duration: item.auditionKind === 'scale' ? 0.5 : 1.35
      });
    });

    const neckMap = mapMidiNotesToSlimNeckBadges(
      psg,
      semis.map((s, idx) => ({
        midi: baseMidi + s,
        label: idx === 0 ? `Root:C` : `${item.badge}`,
        variant: idx === 0 ? 'quiz-grip' : 'quiz-correct'
      })),
      5
    );
    onSyncQuizNeckState?.({
      actuated: {},
      highlightedFret: 5,
      activeGripOverride: null,
      quizFretboardConfig: {
        blindMode: false,
        isAnswered: true,
        instructionBanner: `Theory Audition: ${item.title} (${item.formulaText})`,
        cellBadges: neckMap.badges
      },
      quizInteractivePrompt: null
    });
  };

  const isChapterUnlocked = (chapters: EarCurriculumChapter[], chIdx: number): boolean => {
    if (unlockAllChapters || chIdx === 0) return true;
    const prevChapter = chapters[chIdx - 1];
    if (!prevChapter) return true;
    return prevChapter.drills.every(d => (progressMap[d.id]?.bestStars || 0) >= 3);
  };

  const renderStarsInline = (count: number) => (
    <span className="font-mono text-xs tracking-tight text-amber-400">
      {'★'.repeat(Math.max(0, Math.min(5, count)))}
      <span className="text-slate-600">{'☆'.repeat(Math.max(0, 5 - count))}</span>
    </span>
  );

  // Sync StudioActionRegistry trainerState when Ear Training gameplay is active
  useEffect(() => {
    if (screenState === 'active_gameplay' && activeDrill && currentQ) {
      actionRegistry.current.trainerState = {
        sessionActive: true,
        isQuestionGraded: Boolean(isAnswered),
        currentQuestion: currentQ,
        difficultyTier: 1
      };
    }
  }, [actionRegistry, screenState, activeDrill, currentQ, isAnswered]);

  useEffect(
    () => () => {
      actionRegistry.current.trainerState = undefined;
    },
    [actionRegistry]
  );

  // ============================================================================
  // STATE 2: ACTIVE GAMEPLAY VIEW (Strict State-Machine Isolation)
  // ============================================================================
  if (screenState === 'active_gameplay' && activeDrill && currentQ) {
    const mult = computeStreakMultiplier(streak);
    const totalQs = questionQueue.length;
    const progressPct = Math.min(100, Math.round(((currentQIdx + 1) / Math.max(1, totalQs)) * 100));

    return (
      <div
        id="quizPromptCard"
        data-testid="ear-active-gameplay-arena"
        className="space-y-3 rounded-2xl border border-slate-800 bg-slate-950/95 p-4 shadow-2xl"
      >
        {/* Top Gameplay Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="ear-gameplay-back-btn"
              onClick={() => {
                soundEngine.stopAllVoices();
                soundEngine.stopTonicDrone();
                soundEngine.stopMicPitchTracking();
                setDroneEnabled(false);
                setEarMicActive(false);
                setScreenState('hub');
                onActiveDrillChange?.(false);
              }}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 font-mono text-xs font-bold text-slate-200 hover:border-slate-500"
            >
              ← Back
            </button>
            <span className="rounded bg-emerald-950/80 px-2 py-0.5 font-mono text-xs font-black text-emerald-300 border border-emerald-500/40">
              {activeDrill.code}
            </span>
            {currentQ.isRetry && (
              <span
                data-testid="ear-retry-badge"
                className="rounded bg-amber-500/20 px-2 py-0.5 font-mono text-[10px] font-black text-amber-300 border border-amber-400/50"
              >
                ↻ RETRY
              </span>
            )}
            <h3 className="font-console text-sm font-extrabold text-white sm:text-base">
              {activeDrill.title}
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs">
            <button
              type="button"
              data-testid="ear-drone-toggle-btn"
              onClick={() => {
                setDroneEnabled(prev => {
                  const next = !prev;
                  if (next) soundEngine.startTonicDrone(currentQ.rootSpelling);
                  else soundEngine.stopTonicDrone();
                  return next;
                });
              }}
              data-tooltip="Toggle continuous tonic drone (Shortcut: D)"
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-bold cursor-pointer ${
                droneEnabled
                  ? 'border-emerald-400 bg-emerald-500/25 text-emerald-200'
                  : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              <span>{droneEnabled ? 'Drone ON' : '〰 Drone'}</span>
            </button>
            <button
              type="button"
              data-testid="ear-mic-toggle-btn"
              onClick={() => setEarMicActive(m => !m)}
              data-tooltip="Answer with live steel / mic pitch"
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-bold cursor-pointer ${
                earMicActive
                  ? 'border-rose-400 bg-rose-500/25 text-rose-200'
                  : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
              }`}
            >
              {earMicActive ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
              <span>{earMicActive ? 'Mic ON' : 'Mic'}</span>
            </button>
            {earMicDetected && (
              <span
                data-testid="ear-mic-cents-badge"
                className={`rounded-lg border px-2 py-1 text-[11px] font-black ${
                  Math.abs(earMicDetected.cents) <= 8
                    ? 'border-emerald-400/60 bg-emerald-950/60 text-emerald-200'
                    : 'border-amber-400/60 bg-amber-950/60 text-amber-200'
                }`}
              >
                {earMicDetected.label} · {earMicDetected.cents > 0 ? `+${earMicDetected.cents}` : earMicDetected.cents}¢
              </span>
            )}
            {midiStatus.connectedInputs > 0 && (
              <span
                data-testid="ear-midi-status-pill"
                className="rounded-lg border border-sky-400/50 bg-sky-950/50 px-2 py-1 text-[10px] font-black text-sky-200"
              >
                MIDI ×{midiStatus.connectedInputs}
              </span>
            )}
            <button
              type="button"
              onClick={() => setIsPaused(p => !p)}
              className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 font-bold text-slate-300 hover:border-slate-500"
            >
              {isPaused ? '▶ Resume' : '⏸ Pause'}
            </button>
            <button
              type="button"
              onClick={() => launchEarDrill(activeDrill, isArcadeSession)}
              className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 font-bold text-slate-300 hover:border-slate-500"
            >
              ↻ Restart
            </button>
            {onOpenAudioPopover && (
              <button
                type="button"
                onClick={onOpenAudioPopover}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 font-bold text-amber-300 hover:border-amber-400/60 cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Audio</span>
              </button>
            )}
          </div>
        </div>

        {/* Progress, Timer, Streak Multiplier & Score Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800/90 bg-slate-900/70 px-3 py-2 font-mono text-xs">
          <div className="flex items-center gap-2.5 flex-1 min-w-[180px]">
            <span className="inline-flex items-center gap-1 text-slate-400 font-bold">
              {isArcadeSession ? (
                <>
                  <Timer className="w-3.5 h-3.5 text-amber-400" />
                  <span>{arcadeRemainingSec}s</span>
                </>
              ) : (
                `${currentQIdx + 1}/${totalQs}`
              )}
            </span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-slate-300" data-testid="ear-question-timer">
              Time{' '}
              <strong className={isPromptPlaying ? 'text-amber-300' : 'text-sky-300'}>
                {isPromptPlaying ? 'Listening…' : `${liveQuestionElapsedSec.toFixed(1)}s`}
              </strong>
            </span>
            <span className="text-slate-300">
              Streak <strong className="text-amber-400">{streak}</strong>{' '}
              <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-black text-amber-300">
                {mult}×
              </span>
            </span>
            <span className="text-slate-300">
              Score: <strong className="text-emerald-400">{roundScore.toLocaleString()}</strong>
            </span>
            <span className="text-amber-300 font-bold">
              +{roundXpEarned} XP
            </span>
          </div>
        </div>

        {/* Challenge-First Hero Focal Strip & Interactive Audio Step Stage */}
        <div
          onClick={e => {
            if (e.target === e.currentTarget) {
              soundEngine.stopAllVoices();
            }
          }}
          title="Tap empty space to gate/mute active sustain"
          className="luthier-surface p-3.5 space-y-2.5"
        >
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="space-y-1 text-center sm:text-left">
              {currentQ.challengeSpecs ? (
                <>
                  <div className="font-mono text-[10px] font-extrabold uppercase tracking-widest text-emerald-400">
                    {currentQ.challengeSpecs.actionLabel}
                  </div>
                  <div
                    data-testid="ear-active-prompt-badge"
                    className="font-mono text-xl sm:text-2xl font-black tracking-tight text-amber-300 leading-tight"
                  >
                    {currentQ.challengeSpecs.heroToken}
                  </div>
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 pt-0.5">
                    {currentQ.challengeSpecs.contextPills.map((pill, pIdx) => (
                      <span
                        key={pIdx}
                        className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-bold ${
                          pill.tone === 'brass'
                            ? 'border-amber-500/50 bg-amber-500/15 text-amber-200'
                            : pill.tone === 'emerald'
                            ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-200'
                            : pill.tone === 'sky'
                            ? 'border-sky-500/50 bg-sky-500/15 text-sky-200'
                            : 'border-slate-700 bg-slate-900/90 text-slate-300'
                        }`}
                      >
                        <span className="text-[9.5px] uppercase opacity-75">{pill.label}:</span>
                        <span>{pill.value}</span>
                      </span>
                    ))}
                  </div>
                </>
              ) : (
                <>
                  <div
                    data-testid="ear-active-prompt-badge"
                    className="font-mono text-base font-black tracking-tight text-white sm:text-lg"
                  >
                    {currentQ.promptBadge}
                  </div>
                  {currentQ.subBadge && (
                    <div className="font-mono text-xs font-bold text-amber-300/90">
                      {currentQ.subBadge}
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 shrink-0">
              <button
                type="button"
                data-testid="ear-replay-audio-btn"
                onClick={() => playQuestionEvents(currentQ, false)}
                data-tooltip="Replay prompt audio (Shortcut: R)"
                className="luthier-btn-live inline-flex items-center gap-1.5 min-h-[42px] touch-manipulation px-4 py-2 font-mono text-xs cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>Replay</span>
              </button>
              {currentQ.brokenEvents && (
                <button
                  type="button"
                  data-testid="ear-break-interval-btn"
                  onClick={() => playQuestionEvents(currentQ, true)}
                  data-tooltip="Play notes broken/arpeggiated (Shortcut: B)"
                  className="luthier-btn min-h-[42px] touch-manipulation px-3 py-2 font-mono text-xs cursor-pointer"
                >
                  {currentQ.engine === 'chord_id' || currentQ.engine === 'chord_inversion' ? 'Arpeggiate' : 'Break'}
                </button>
              )}
              <button
                type="button"
                data-testid="ear-slow-playback-toggle"
                onClick={() => setSlowPlayback(s => !s)}
                data-tooltip="Toggle 0.65× slow playback speed for complex phrases"
                className={`min-h-[42px] touch-manipulation rounded-lg border px-2.5 py-2 font-mono text-[11px] font-bold cursor-pointer transition-colors ${
                  slowPlayback
                    ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                    : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                }`}
              >
                0.65× Slow
              </button>
            </div>
          </div>

          {/* Interactive Step-by-Step Audio Stage (Each Note / Interval A vs B / Bar / Cadence Step Clickable & Synced) */}
          {currentQ.audioSteps && currentQ.audioSteps.length > 0 && (
            <div
              data-testid="ear-audio-steps-strip"
              className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-800/80 font-mono text-[11px]"
            >
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">
                Audio Stage:
              </span>
              {currentQ.cadenceEvents && (
                <button
                  type="button"
                  data-testid="ear-cadence-prime-btn"
                  onClick={() =>
                    playQuestionEvents(currentQ, false, currentQ.cadenceEvents, 'cadence-prime')
                  }
                  className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 font-bold cursor-pointer transition-all ${
                    activeAudioStepId === 'cadence-prime'
                      ? 'border-sky-300 bg-sky-500/30 text-white shadow'
                      : 'border-sky-500/40 bg-sky-950/40 text-sky-200 hover:border-sky-400'
                  }`}
                >
                  <Play className="w-2.5 h-2.5" />
                  <span>I–IV–V–I Cadence</span>
                </button>
              )}
              {currentQ.audioSteps.map(step => {
                const isLit = activeAudioStepId === step.id;
                return (
                  <button
                    key={step.id}
                    type="button"
                    data-testid={`ear-audio-step-${step.id}`}
                    onClick={() => playQuestionEvents(currentQ, false, step.events, step.id)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-bold cursor-pointer transition-all ${
                      isLit
                        ? 'border-amber-300 bg-amber-500 text-slate-950 shadow scale-[1.03]'
                        : 'border-slate-700 bg-slate-900/90 text-slate-200 hover:border-amber-400/60'
                    }`}
                  >
                    <Play className="w-2.5 h-2.5" />
                    <span>{step.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Fixed-Height Answer Evaluation Bar (Zero Layout Shift Between Prompts) */}
        <div
          data-testid={isAnswered ? 'ear-answer-feedback-banner' : 'ear-answer-feedback-slot'}
          className={`min-h-[46px] flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-1.5 font-mono text-xs transition-colors ${
            !isAnswered
              ? 'luthier-well text-slate-400'
              : isCurrentCorrect
              ? 'border-emerald-500/70 bg-emerald-950/50 text-emerald-200'
              : 'border-rose-500/70 bg-rose-950/50 text-rose-200'
          }`}
        >
          {isAnswered ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <strong className="text-sm">
                  {isCurrentCorrect ? '✓ Correct!' : `✕ Missed · Target: ${currentQ.correctAnswer}`}
                </strong>
                {!isCurrentCorrect && currentQ.explanationShort && (
                  <button
                    type="button"
                    data-action="explain-trainer-miss"
                    data-testid="ear-why-btn"
                    onClick={() => setTheoryHintOpen(prev => !prev)}
                    data-tooltip={currentQ.explanationShort}
                    className="inline-flex items-center gap-1 rounded bg-slate-900/90 hover:bg-sky-950 border border-sky-500/60 px-2.5 py-0.5 text-[11px] font-bold text-sky-300 cursor-pointer"
                  >
                    Why? ⓘ
                    <span className="sr-only">{currentQ.explanationShort}</span>
                  </button>
                )}
              </div>
              <button
                type="button"
                data-testid="ear-next-question-btn"
                onClick={() => handleAdvanceQuestion()}
                data-tooltip="Advance to next prompt (Shortcut: Space)"
                className="luthier-btn-brass min-h-[34px] touch-manipulation px-3.5 py-1 font-mono text-xs"
              >
                {currentQIdx + 1 >= totalQs && !isArcadeSession ? 'Finish & View Stars ➔' : 'Next ➔'}
              </button>
            </>
          ) : (
            <div className="flex items-center justify-between w-full text-[11px] text-slate-400">
              <span>Listen &amp; select your answer below</span>
              <span className="text-slate-500">Ready</span>
            </div>
          )}
        </div>

        {/* Interactive Theory & Copedent Breakdown Card when Why? ⓘ is clicked on a miss */}
        {isAnswered && !isCurrentCorrect && theoryHintOpen && currentQ.explanationShort && (
          <div
            data-testid="ear-why-explanation-card"
            className="luthier-surface p-3 font-mono text-xs text-slate-200 space-y-1"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                Ear &amp; Theory Breakdown
              </span>
              <button
                type="button"
                onClick={() => setTheoryHintOpen(false)}
                className="luthier-btn px-1.5 py-0.5 text-[11px]"
              >
                ✕ Close
              </button>
            </div>
            <div className="text-slate-200 leading-relaxed">{currentQ.explanationShort}</div>
          </div>
        )}

        {/* Pre-Singing Audiation Gate ("Ears -> Mind -> Hands") */}
        {singFirstGate && !singGateCleared && !isAnswered && (
          <div
            data-testid="ear-sing-first-gate"
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/60 bg-amber-950/35 px-3.5 py-2.5 font-mono text-xs"
          >
            <div className="space-y-0.5">
              <div className="font-extrabold text-amber-200">
                Sing / Hum Target First (&ldquo;Ears → Mind → Hands&rdquo;)
              </div>
              <div className="text-[11px] text-slate-300">
                Audiate or hum the target pitch over the tonic{earMicActive ? ' (live mic auto-unlocks)' : ''}, then unlock answers.
              </div>
            </div>
            <button
              type="button"
              data-testid="ear-sing-unlock-btn"
              onClick={() => setSingGateCleared(true)}
              className="luthier-btn-brass px-3 py-1.5 text-xs font-black cursor-pointer"
            >
              ✓ Hummed · Unlock Options
            </button>
          </div>
        )}

        {/* Unified Answer Deck */}
        {(!singFirstGate || singGateCleared || isAnswered) && (
          <TrainerEarArenaDeck
            question={currentQ}
            isAnswered={isAnswered}
            selectedAnswer={selectedAnswer}
            onSubmitAnswer={handleSubmitEarAnswer}
            onInspectStepSlot={slotIdx => {
              const stepCfg = currentQ.stepFretboardConfigs?.[slotIdx];
              if (stepCfg) {
                onSyncQuizNeckState?.({
                  actuated: {},
                  highlightedFret: 5,
                  activeGripOverride: null,
                  quizFretboardConfig: stepCfg,
                  quizInteractivePrompt: null
                });
              }
            }}
            notationSystem={notationSystem}
            useAltChordSymbols={useAltChordSymbols}
            onToggleAltChordSymbols={() => setUseAltChordSymbols(v => !v)}
            externalFretClickedNote={externalFretClickedNote}
            externalFretClickEvent={externalFretClickEvent}
          />
        )}

        {/* Footer: Theory Hint, Sing-First / Steel Voicing Toggles & Auto-Advance Switch */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-2 font-mono text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTheoryHintOpen(h => !h)}
              className="luthier-btn px-2.5 py-1 text-[11px]"
            >
              Theory Hint {theoryHintOpen ? '▴' : '▾'}
            </button>
            <label className="inline-flex items-center gap-1 cursor-pointer text-[11px] text-slate-300">
              <input
                type="checkbox"
                data-testid="ear-sing-first-checkbox"
                checked={singFirstGate}
                onChange={e => {
                  setSingFirstGate(e.target.checked);
                  setSingGateCleared(false);
                }}
                className="rounded text-amber-500"
              />
              <span>Sing First</span>
            </label>
            <label className="inline-flex items-center gap-1 cursor-pointer text-[11px] text-slate-300">
              <input
                type="checkbox"
                data-testid="ear-steel-pocket-checkbox"
                checked={steelPocketVoicing}
                onChange={e => setSteelPocketVoicing(e.target.checked)}
                className="rounded text-emerald-500"
              />
              <span>Steel Grips</span>
            </label>
            {theoryHintOpen && (
              <span className="ml-1 text-[11px] text-slate-300">
                Anchor pitch is highlighted on the Slim Neck above; listen relative to {currentQ.rootSpelling}.
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
            <span>Advance:</span>
            <button
              type="button"
              onClick={() => setAutoAdvanceMode('auto')}
              className={`rounded px-2 py-0.5 font-bold ${
                autoAdvanceMode === 'auto'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-900 text-slate-400'
              }`}
            >
              ● Auto (0.8s)
            </button>
            <button
              type="button"
              onClick={() => setAutoAdvanceMode('tap')}
              className={`rounded px-2 py-0.5 font-bold ${
                autoAdvanceMode === 'tap'
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-900 text-slate-400'
              }`}
            >
              ○ Tap
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // STATE 3: POST-ROUND DIAGNOSTIC SCREEN, 5-STAR LATENCY & DEFICIT COACHING
  // ============================================================================
  if (screenState === 'results_ledger' && activeDrill) {
    const correctCount = ledger.filter(i => i.isCorrect).length;
    const avgLatency =
      ledger.length > 0
        ? ledger.reduce((sum, i) => sum + i.latencySec, 0) / ledger.length
        : 0;

    // Find next drill in chapter for Deficit Coaching Banner & Next Drill button
    const allChapters = [...CLASSIC_EAR_CHAPTERS, ...EASY_EAR_CHAPTERS, ...CONSERVATORY_EAR_CHAPTERS];
    const parentChapter = allChapters.find(c => c.id === activeDrill.chapterId);
    const drillIdxInCh = parentChapter?.drills.findIndex(d => d.id === activeDrill.id) ?? -1;
    const nextDrillInCh =
      parentChapter && drillIdxInCh >= 0 && drillIdxInCh + 1 < parentChapter.drills.length
        ? parentChapter.drills[drillIdxInCh + 1]
        : null;

    const evalResult = evaluateDrillAttemptStars({
      correctCount,
      totalQuestions: Math.max(1, ledger.length),
      avgLatencySec: avgLatency,
      targetFastSec: activeDrill.targetFastSec,
      targetPassSec: activeDrill.targetPassSec,
      nextDrillLabel: nextDrillInCh ? `Drill ${nextDrillInCh.code}` : 'the next chapter'
    });

    const missedItems = ledger.filter(i => !i.isCorrect);

    return (
      <div
        data-testid="ear-results-ledger-screen"
        className="space-y-4 rounded-2xl border-2 border-emerald-500/60 bg-slate-950 p-4 shadow-2xl"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-amber-500/20 px-2.5 py-0.5 font-mono text-sm font-black text-amber-300 border border-amber-400/40">
                {renderStarsInline(evalResult.stars)} ({evalResult.stars}/5 ★)
              </span>
              <span className="font-mono text-xs font-bold text-slate-400">
                {activeDrill.code} · {activeDrill.title}
              </span>
            </div>
            <h3 className="mt-1 font-console text-base font-extrabold text-white">
              {evalResult.passedMasteryGate
                ? 'Mastery Gate Passed — Next Drill Unlocked!'
                : 'Round Complete — Keep Sharpening Latency & Accuracy'}
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
            {missedItems.length > 0 && (
              <button
                type="button"
                data-testid="ear-retry-missed-btn"
                onClick={() =>
                  launchEarDrill(
                    activeDrill,
                    false,
                    missedItems.map(m => m.question)
                  )
                }
                className="rounded-xl bg-amber-500 px-3.5 py-1.5 font-extrabold text-slate-950 shadow hover:bg-amber-400"
              >
                ↻ Retry Missed Only ({missedItems.length})
              </button>
            )}
            <button
              type="button"
              data-testid="ear-replay-drill-btn"
              onClick={() => launchEarDrill(activeDrill, isArcadeSession)}
              className="rounded-xl bg-slate-800 border border-slate-700 px-3.5 py-1.5 font-bold text-slate-100 hover:bg-slate-700"
            >
              ↻ Replay Drill
            </button>
            {nextDrillInCh && (
              <button
                type="button"
                data-testid="ear-next-drill-btn"
                onClick={() => launchEarDrill(nextDrillInCh, false)}
                className="rounded-xl bg-emerald-600 px-3.5 py-1.5 font-extrabold text-white shadow hover:bg-emerald-500"
              >
                ▶ Next Drill ({nextDrillInCh.code}) ➔
              </button>
            )}
            <button
              type="button"
              onClick={() => setScreenState('hub')}
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 font-bold text-slate-300 hover:text-white"
            >
              ← Chapter Hub
            </button>
          </div>
        </div>

        {/* 1-Line Deficit Coaching Callout when < 3 Stars */}
        {evalResult.deficitCoachingText && (
          <div
            data-testid="ear-deficit-coaching-banner"
            className="rounded-xl border border-amber-500/60 bg-amber-950/40 px-3.5 py-2.5 font-mono text-xs font-bold text-amber-200"
          >
            {evalResult.deficitCoachingText}
          </div>
        )}

        {/* 4 Telemetry Summary Cards */}
        <div className="grid grid-cols-2 gap-2.5 text-center font-mono sm:grid-cols-4">
          <div className="luthier-well p-3">
            <div className="text-[10px] font-bold uppercase text-slate-400">Stars Earned</div>
            <div className="mt-1 text-lg font-black text-amber-400">
              {evalResult.stars} / 5 ★
            </div>
          </div>
          <div className="luthier-well p-3">
            <div className="text-[10px] font-bold uppercase text-slate-400">Accuracy</div>
            <div className="mt-1 text-lg font-black text-emerald-400">
              {evalResult.accuracyPct}% ({correctCount}/{ledger.length})
            </div>
          </div>
          <div className="luthier-well p-3">
            <div className="text-[10px] font-bold uppercase text-slate-400">Avg Latency</div>
            <div className="mt-1 text-lg font-black text-sky-400">
              {evalResult.avgLatencySec.toFixed(2)}s
            </div>
          </div>
          <div className="luthier-well p-3">
            <div className="text-[10px] font-bold uppercase text-slate-400">XP Earned</div>
            <div className="mt-1 inline-flex items-center justify-center gap-1 text-lg font-black text-amber-300">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>+{roundXpEarned} XP</span>
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              Score: {roundScore.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Interactive Question Ledger */}
        <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1 font-mono text-xs">
          {ledger.map(item => (
            <div
              key={item.index}
              className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 ${
                item.isCorrect
                  ? 'border-emerald-500/30 bg-emerald-950/15'
                  : 'border-rose-500/40 bg-rose-950/20'
              }`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-slate-400">#{item.index}</span>
                <span className="font-bold text-white">{item.question.promptBadge}</span>
                <span
                  className={`rounded px-2 py-0.5 text-[10px] font-black ${
                    item.isCorrect
                      ? 'bg-emerald-600/80 text-white'
                      : 'bg-rose-600/80 text-white'
                  }`}
                >
                  {item.isCorrect
                    ? `✓ ${item.userAnswer}`
                    : `✗ ${item.userAnswer} → ${item.question.correctAnswer}`}
                </span>
                <span className="text-[11px] text-slate-400">{item.latencySec.toFixed(2)}s</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  playQuestionEvents(item.question, false);
                  onSyncQuizNeckState?.({
                    actuated: item.question.revealActuated || {},
                    highlightedFret: 5,
                    activeGripOverride: null,
                    quizFretboardConfig: item.question.revealFretboardConfig,
                    quizInteractivePrompt: null
                  });
                }}
                className="luthier-btn px-2.5 py-1 text-[11px]"
              >
                Replay &amp; View on Neck
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ============================================================================
  // STATE 1: CHAPTER HUB / ARCADE BLITZ / CUSTOM & PROGRAMS VIEW
  // ============================================================================
  const cleanUiTitle = (t: string) => t.replace(/^[\p{Extended_Pictographic}\uFE0F\s]+/u, '');

  // A. CLASSIC MODE (28 Chapters), CONSERVATORY MODE (6 Chapters) & EASY MODE (12 Chapters)
  if (activeSubMode === 'ear_classic' || activeSubMode === 'ear_easy' || activeSubMode === 'ear_conservatory') {
    const isClassic = activeSubMode === 'ear_classic';
    const isConservatory = activeSubMode === 'ear_conservatory';
    const allChapters = isClassic
      ? CLASSIC_EAR_CHAPTERS
      : isConservatory
      ? CONSERVATORY_EAR_CHAPTERS
      : EASY_EAR_CHAPTERS;
    const filteredChapters = isClassic
      ? allChapters.filter(c => c.level === selectedClassicLevel)
      : allChapters;
    const activeChapterId = isClassic
      ? selectedClassicChapterId
      : isConservatory
      ? selectedConservatoryChapterId
      : selectedEasyChapterId;
    const activeChapter =
      allChapters.find(c => c.id === activeChapterId) || filteredChapters[0] || allChapters[0];

    return (
      <div data-testid="ear-chapter-hub-view" className="space-y-3">
        {/* Level Switcher + Steel Voicing & Instructor Unlock Toggles */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          {isClassic ? (
            <div className="inline-flex flex-wrap gap-1 rounded-xl luthier-well p-1 font-mono text-xs">
              {([1, 2, 3, 4] as const).map(lvl => (
                <button
                  key={lvl}
                  type="button"
                  data-testid={`ear-classic-level-${lvl}`}
                  onClick={() => {
                    setSelectedClassicLevel(lvl);
                    const firstInLvl = CLASSIC_EAR_CHAPTERS.find(c => c.level === lvl);
                    if (firstInLvl) setSelectedClassicChapterId(firstInLvl.id);
                  }}
                  className={`rounded-lg px-3 py-1.5 font-semibold transition cursor-pointer ${
                    selectedClassicLevel === lvl
                      ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] font-bold shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Lv {lvl}{' '}
                  <span className="hidden sm:inline text-[10px] opacity-80">
                    {lvl === 1
                      ? '· Intervals'
                      : lvl === 2
                      ? '· Compound & Triads'
                      : lvl === 3
                      ? '· 36 Chords & 28 Scales'
                      : '· Harmony & Dictation'}
                  </span>
                </button>
              ))}
            </div>
          ) : isConservatory ? (
            <div className="font-mono text-xs font-extrabold uppercase tracking-wider text-amber-300">
              Ear: Drone &amp; Steel Conservatory — Continuous Drone, Lead Separation &amp; Pedal Squeezes
            </div>
          ) : (
            <div className="font-mono text-xs font-extrabold uppercase tracking-wider text-emerald-400">
              Ear: Foundations Onboarding — 12 Scaffolding Chapters
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-slate-300">
            <label className="inline-flex cursor-pointer items-center gap-1.5 hover:text-white">
              <input
                type="checkbox"
                checked={steelPocketVoicing}
                onChange={e => setSteelPocketVoicing(e.target.checked)}
                className="rounded text-amber-500"
              />
              <span>Steel Grips</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-slate-400 hover:text-slate-200">
              <input
                type="checkbox"
                checked={unlockAllChapters}
                onChange={e => setUnlockAllChapters(e.target.checked)}
                className="rounded text-emerald-500"
              />
              <span>Unlock All Chapters</span>
            </label>
          </div>
        </div>

        {/* 2-Pane Split Chapter Accordion Grid */}
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
          {/* Left Pane: Chapter List */}
          <div className="max-h-[420px] space-y-1.5 overflow-y-auto pr-1 lg:col-span-5">
            {filteredChapters.map(ch => {
              const globalIdx = allChapters.findIndex(c => c.id === ch.id);
              const unlocked = isChapterUnlocked(allChapters, globalIdx);
              const isSelected = activeChapter.id === ch.id;
              const earnedStars = ch.drills.reduce(
                (sum, d) => sum + (progressMap[d.id]?.bestStars || 0),
                0
              );
              const maxStars = ch.drills.length * 5;

              return (
                <button
                  key={ch.id}
                  type="button"
                  data-testid={`ear-chapter-btn-${ch.chapterNumber}`}
                  data-module-id={ch.id}
                  data-module-title={`Ch ${ch.chapterNumber}: ${ch.title}`}
                  data-module-accuracy={Math.round((earnedStars / Math.max(1, maxStars)) * 100)}
                  onClick={() => {
                    if (isClassic) setSelectedClassicChapterId(ch.id);
                    else if (isConservatory) setSelectedConservatoryChapterId(ch.id);
                    else setSelectedEasyChapterId(ch.id);
                  }}
                  className={`trainer-module-card drill-launch-card flex w-full items-center justify-between gap-2 rounded-xl border p-3 text-left font-mono transition cursor-pointer ${
                    isSelected
                      ? 'luthier-surface border-[var(--pg-accent-amber)] text-white shadow-md'
                      : unlocked
                      ? 'luthier-well text-slate-200 hover:border-slate-600'
                      : 'border-slate-900 bg-slate-950/50 text-slate-500 opacity-75'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-emerald-400">
                      <span>{unlocked ? 'Open' : 'Locked'}</span>
                      <span>Ch {ch.chapterNumber}</span>
                      <span>·</span>
                      <span className="text-slate-400">{ch.subtitleBadge}</span>
                    </div>
                    <div className="mt-0.5 truncate text-xs font-extrabold">{ch.title}</div>
                  </div>
                  <span className="shrink-0 rounded-lg luthier-well px-2 py-1 text-[11px] font-extrabold text-amber-300">
                    {earnedStars}/{maxStars} ★
                  </span>
                </button>
              );
            })}
          </div>

          {/* Right Pane: Active Chapter Drills & Theory Wizard Audition Popover */}
          <div className="luthier-surface flex flex-col justify-between gap-3 p-4 lg:col-span-7">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2.5" style={{ borderColor: 'var(--pg-border)' }}>
                <div>
                  <span className="font-mono text-[10px] font-extrabold uppercase text-emerald-400">
                    Chapter {activeChapter.chapterNumber} · {activeChapter.subtitleBadge}
                  </span>
                  <h4 className="font-display text-base font-semibold" style={{ color: 'var(--pg-text-main)' }}>
                    {activeChapter.title}
                  </h4>
                </div>
                <button
                  type="button"
                  data-testid="theory-primer-audition-btn"
                  onClick={() => setTheoryAuditionOpen(o => !o)}
                  className={`rounded-xl border px-3 py-1.5 font-mono text-xs font-bold transition cursor-pointer ${
                    theoryAuditionOpen
                      ? 'border-transparent bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] shadow'
                      : 'luthier-btn'
                  }`}
                >
                  Theory Primer &amp; Audition {theoryAuditionOpen ? '▴' : '▾'}
                </button>
              </div>

              {/* Expandable Interactive Theory Wizard & Fretboard Audition Card */}
              {theoryAuditionOpen && (
                <div
                  data-testid="theory-audition-card"
                  className="luthier-well space-y-2 p-3 font-mono text-xs"
                >
                  <div className="flex items-center justify-between text-[11px] font-bold text-amber-300">
                    <span>{activeChapter.theoryPrimerTitle}</span>
                    <span className="text-[10px] text-slate-400">
                      Tap any pill to hear &amp; illuminate on Slim Neck ↑
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {activeChapter.theoryAuditionItems.map(item => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/90 px-2.5 py-2"
                      >
                        <div className="min-w-0">
                          <div className="font-extrabold text-white">
                            <span className="text-amber-300 mr-1.5">{item.badge}</span>
                            {item.title}
                          </div>
                          <div className="text-[10px] text-slate-400">{item.formulaText}</div>
                        </div>
                        <button
                          type="button"
                          data-testid={`audition-pill-${item.payloadId}`}
                          onClick={() => handleAuditionTheoryItem(item)}
                          className="luthier-btn-live shrink-0 px-2.5 py-1 text-[11px]"
                        >
                          Audition
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Chapter Progressive Drill Rows */}
              <div className="space-y-2">
                {activeChapter.drills.map(drill => {
                  const rec = progressMap[drill.id];
                  const stars = rec?.bestStars || 0;
                  const bestLat = rec?.bestLatencySec ? `${rec.bestLatencySec.toFixed(1)}s` : '—';

                  return (
                    <div
                      key={drill.id}
                      data-testid={`ear-drill-row-${drill.code}`}
                      data-module-id={drill.id}
                      data-module-title={`${drill.code}: ${drill.title}`}
                      data-module-accuracy={Math.min(100, stars * 20)}
                      className="trainer-module-card drill-launch-card luthier-well flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 font-mono text-xs hover:border-slate-600"
                    >
                      <div className="min-w-[180px] flex-1">
                        <span className="mr-2 rounded bg-slate-800 px-1.5 py-0.5 text-[11px] font-black text-emerald-300">
                          {drill.code}
                        </span>
                        <span className="font-bold text-white">{cleanUiTitle(drill.title)}</span>
                      </div>

                      <div className="flex items-center gap-3">
                        {renderStarsInline(stars)}
                        <span className="w-12 text-right text-[11px] text-sky-300">{bestLat}</span>
                        <button
                          type="button"
                          data-testid={`play-ear-drill-${drill.code}`}
                          onClick={() => launchEarDrill(drill, false)}
                          className="luthier-btn-live px-3 py-1.5 text-xs"
                        >
                          Play
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // B. ARCADE BLITZ MODE (21 High-Speed Challenge Drills across Ear & Applied Steel)
  if (activeSubMode === 'arcade_blitz') {
    return (
      <div data-testid="ear-arcade-blitz-view" className="space-y-3 font-mono">
        <div className="luthier-surface flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs">
          <div>
            <span className="font-display text-sm font-semibold text-amber-300">
              Arcade Blitz — 21 High-Speed Reflex Drills (1× → 2× → 4× → 8× Streak Multipliers)
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-slate-300">Countdown:</span>
            {[60, 120, 180, 300].map(sec => (
              <button
                key={sec}
                type="button"
                onClick={() => setArcadeBlitzDurationSec(sec)}
                className={`rounded px-2 py-1 text-[11px] font-bold cursor-pointer ${
                  arcadeBlitzDurationSec === sec
                    ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)]'
                    : 'luthier-btn'
                }`}
              >
                {sec / 60}m
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {ARCADE_BLITZ_DRILLS.map(blitz => (
            <div
              key={blitz.id}
              data-module-id={blitz.id}
              data-module-title={`${blitz.badge}: ${cleanUiTitle(blitz.title)}`}
              className="trainer-module-card drill-launch-card luthier-surface flex flex-col justify-between gap-2 p-3 hover:border-[var(--pg-accent-amber)]"
            >
              <div>
                <div className="flex items-center justify-between text-[10px] font-bold uppercase">
                  <span
                    className={
                      blitz.track === 'applied_steel' ? 'text-sky-400' : 'text-emerald-400'
                    }
                  >
                    {blitz.badge}
                  </span>
                  <span className="text-slate-500">{blitz.questionTimeLimitSec}s / Q</span>
                </div>
                <div className="mt-1 text-xs font-extrabold text-white">{cleanUiTitle(blitz.title)}</div>
              </div>

              <button
                type="button"
                data-testid={`launch-arcade-${blitz.id}`}
                onClick={() => {
                  if (blitz.track === 'applied_steel' && onLaunchAppliedSteelBlitz) {
                    onLaunchAppliedSteelBlitz(blitz.engine, arcadeBlitzDurationSec);
                  } else {
                    launchEarDrill(
                      {
                        id: blitz.id,
                        chapterId: 'arcade',
                        code: blitz.badge,
                        title: cleanUiTitle(blitz.title),
                        engine: blitz.engine as EarDrillEngineId,
                        poolIds: blitz.poolIds,
                        directions: ['asc', 'desc', 'harm'],
                        questionCount: 40,
                        targetFastSec: 2.2,
                        targetPassSec: 4.5
                      },
                      true
                    );
                  }
                }}
                className="luthier-btn-brass w-full py-1.5 text-xs"
              >
                Launch Blitz ({arcadeBlitzDurationSec / 60}m)
              </button>
            </div>
          ))}
        </div>

        {arcadeBoard.length > 0 && (
          <div className="luthier-surface p-3 text-xs">
            <div className="mb-2 font-extrabold uppercase text-amber-400">
              Local Arcade Leaderboard
            </div>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
              {arcadeBoard.slice(0, 6).map((row, idx) => (
                <div
                  key={idx}
                  className="luthier-well flex items-center justify-between px-2.5 py-1.5 text-[11px]"
                >
                  <span className="truncate font-bold text-white">
                    #{idx + 1} {cleanUiTitle(row.title)}
                  </span>
                  <span className="shrink-0 font-black text-emerald-400">
                    {row.score.toLocaleString()} pts · Streak {row.maxStreak}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // C. CUSTOM SANDBOX & TEACHER PROGRAM BUILDER
  const engineSpecs: Array<{ id: EarDrillEngineId; label: string }> = [
    { id: 'interval_id', label: '3.1 Interval Recognition (24 Intervals)' },
    { id: 'interval_compare', label: '3.2 Interval Width Comparison' },
    { id: 'interval_spell', label: '3.3 Interval Spelling (Note Wheel)' },
    { id: 'chord_id', label: '3.4 Chord Quality Recognition (36 Chords)' },
    { id: 'chord_inversion', label: '3.5 Chord Inversion Recognition' },
    { id: 'chord_spell', label: '3.6 Chord Spelling (Multi-Slot)' },
    { id: 'scale_id', label: '3.7 Scale & Mode Recognition (28 Scales)' },
    { id: 'scale_spell', label: '3.8 Scale Spelling (Degree Slots)' },
    { id: 'melodic_dictation', label: '3.9 Melodic Dictation (Neck Click / Wheel)' },
    { id: 'functional_harmony', label: '3.10 Functional Harmony & Scale Degrees' },
    { id: 'chord_progressions', label: '3.11 Multi-Bar Chord Progressions' },
    { id: 'drone_degree', label: '3.12 "The Interminable" Drone Degrees' },
    { id: 'melody_over_chord', label: '3.13 Lead Tone Over Band Chord' },
    { id: 'pedal_squeeze_id', label: '3.14 Pedal-Squeeze & Lever Harmonic ID' }
  ];

  return (
    <div data-testid="ear-custom-programs-view" className="space-y-3 font-mono text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2" style={{ borderColor: 'var(--pg-border)' }}>
        <div className="inline-flex rounded-xl luthier-well p-1">
          <button
            type="button"
            onClick={() => setCustomTab('sandbox')}
            className={`rounded-lg px-3 py-1.5 font-semibold cursor-pointer ${
              customTab === 'sandbox'
                ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            A. Quick Custom Ear Sandbox
          </button>
          <button
            type="button"
            data-testid="custom-program-builder-tab"
            onClick={() => setCustomTab('programs')}
            className={`rounded-lg px-3 py-1.5 font-semibold cursor-pointer ${
              customTab === 'programs'
                ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            B. Custom Program Builder &amp; Class Sharing
          </button>
        </div>
      </div>

      {customTab === 'sandbox' ? (
        <div className="luthier-surface space-y-3 p-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-400">
                1. Ear Drill Engine (All 14 Engines):
              </label>
              <select
                value={sandboxEngine}
                onChange={e => setSandboxEngine(e.target.value as EarDrillEngineId)}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 font-bold text-white"
              >
                {engineSpecs.map(es => (
                  <option key={es.id} value={es.id}>
                    {es.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-400">
                2. Playback Directions:
              </label>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {(['asc', 'desc', 'harm', 'gliss'] as const).map(d => {
                  const active = sandboxDirections.includes(d);
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => {
                        if (active && sandboxDirections.length > 1) {
                          setSandboxDirections(sandboxDirections.filter(x => x !== d));
                        } else if (!active) {
                          setSandboxDirections([...sandboxDirections, d]);
                        }
                      }}
                      className={`rounded-lg border px-2.5 py-1.5 font-bold uppercase cursor-pointer ${
                        active
                          ? 'border-emerald-400 bg-emerald-600/30 text-emerald-200'
                          : 'luthier-btn'
                      }`}
                    >
                      {d}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-400">
                3. Question Count &amp; Launch:
              </label>
              <div className="mt-1 flex items-center gap-2">
                <select
                  value={sandboxQCount}
                  onChange={e => setSandboxQCount(parseInt(e.target.value, 10) || 10)}
                  className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 font-bold text-amber-300"
                >
                  <option value={5}>5 Qs</option>
                  <option value={10}>10 Qs</option>
                  <option value={15}>15 Qs</option>
                  <option value={25}>25 Qs</option>
                </select>
                <button
                  type="button"
                  data-testid="launch-custom-sandbox-btn"
                  onClick={() => {
                    const defaultPool =
                      sandboxEngine.startsWith('interval')
                        ? EAR_INTERVALS_24.slice(1, 13).map(i => i.id)
                        : sandboxEngine.startsWith('chord_prog')
                        ? ['I-IV-V-I', 'I-V-vi-IV', 'ii-V-I-vi', 'I-IV-iv-I']
                        : sandboxEngine === 'melody_over_chord'
                        ? ['3', '5', '6', 'b7', '7', '9']
                        : sandboxEngine === 'pedal_squeeze_id'
                        ? ['ab_1_4', 'bc_1_6m', 'sus_release_4_3', 'iv_minor_plagal', 'a_elower_2m', 'b_elower_57']
                        : sandboxEngine === 'drone_degree'
                        ? ['1', '5', '3', '7', 'b7', '11', '9', '13', 'b3', '#11']
                        : sandboxEngine.startsWith('chord')
                        ? EAR_CHORD_TYPES_36.slice(0, 12).map(c => c.id)
                        : sandboxEngine.startsWith('scale') || sandboxEngine === 'melodic_dictation'
                        ? EAR_SCALES_28.slice(0, 7).map(s => s.id)
                        : ['1', '2', '3', '4', '5', '6', '7'];

                    launchEarDrill({
                      id: `sandbox-${sandboxEngine}`,
                      chapterId: 'sandbox',
                      code: 'CUSTOM',
                      title: engineSpecs.find(e => e.id === sandboxEngine)?.label || 'Custom Drill',
                      engine: sandboxEngine,
                      poolIds: defaultPool,
                      directions: sandboxDirections,
                      questionCount: sandboxQCount,
                      targetFastSec: 1.8,
                      targetPassSec: 3.5
                    });
                  }}
                  className="luthier-btn-live flex-1 px-4 py-2 text-xs"
                >
                  Launch Sandbox Drill
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="luthier-surface space-y-3 p-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {/* Create / Export Shareable Program */}
            <div className="luthier-well space-y-2 p-3">
              <div className="font-extrabold text-amber-300">
                Create &amp; Share Custom Curriculum Program (#program=...)
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newProgTitle}
                  onChange={e => setNewProgTitle(e.target.value)}
                  placeholder="Program Title (e.g. Week 4 Jazz Steel Ear Lab)"
                  className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newProgTitle.trim()) return;
                    const created: CustomProgramDefinition = {
                      id: `prog-${Date.now()}`,
                      title: newProgTitle.trim(),
                      author: 'Studio Instructor',
                      createdAt: new Date().toISOString().slice(0, 10),
                      chapters: [
                        {
                          id: 'ch-1',
                          title: 'Chapter 1: Selected Mastery Drills',
                          drills: CLASSIC_EAR_CHAPTERS[0].drills.slice(0, 3)
                        }
                      ]
                    };
                    const next = [created, ...customPrograms];
                    setCustomPrograms(next);
                    setNewProgTitle('');
                    setShareHashPreview(encodeCustomProgramHash(created));
                    try {
                      localStorage.setItem(STORAGE_KEY_PROGRAMS, JSON.stringify(next));
                    } catch (e) {}
                  }}
                  className="luthier-btn-brass px-3 py-1.5 text-xs"
                >
                  + Save &amp; Encode URL
                </button>
              </div>
              {shareHashPreview && (
                <div className="rounded border border-amber-500/40 bg-slate-950 p-2 text-[10px] text-amber-200 break-all">
                  Shareable Hash: {shareHashPreview}
                </div>
              )}
            </div>

            {/* Import Program Hash */}
            <div className="luthier-well space-y-2 p-3">
              <div className="font-extrabold text-emerald-300">
                Import Class Program Hash (#program=...)
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={importHashInput}
                  onChange={e => setImportHashInput(e.target.value)}
                  placeholder="Paste #program=... hash string"
                  className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    const decoded = decodeCustomProgramHash(importHashInput);
                    if (decoded) {
                      const next = [decoded, ...customPrograms];
                      setCustomPrograms(next);
                      setImportHashInput('');
                      try {
                        localStorage.setItem(STORAGE_KEY_PROGRAMS, JSON.stringify(next));
                      } catch (e) {}
                    }
                  }}
                  className="luthier-btn-live px-3 py-1.5 text-xs"
                >
                  Import
                </button>
              </div>
            </div>
          </div>

          {/* Saved Programs List */}
          <div className="space-y-2">
            {customPrograms.map(prog => (
              <div
                key={prog.id}
                className="luthier-well flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5"
              >
                <div>
                  <div className="font-extrabold text-white">{prog.title}</div>
                  <div className="text-[10px] text-slate-400">
                    Author: {prog.author} · {prog.chapters.length} Chapters
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShareHashPreview(encodeCustomProgramHash(prog))}
                    className="luthier-btn px-2.5 py-1 text-[11px]"
                  >
                    Share URL Hash
                  </button>
                  {prog.chapters[0]?.drills[0] && (
                    <button
                      type="button"
                      onClick={() => launchEarDrill(prog.chapters[0].drills[0], false)}
                      className="luthier-btn-live px-3 py-1 text-xs"
                    >
                      Start Program
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
