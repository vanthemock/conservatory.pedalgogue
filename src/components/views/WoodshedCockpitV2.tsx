import React from 'react';
import {
  ConceptMasteryNode,
  InputModality,
  MasteryStage,
  MechanicalState,
  NeckType,
  PillarId,
  ProceduralExercisePrompt,
  WoodshedSessionState
} from '../../types/pedalSteel';
import { Note, PedalSteelGuitar } from '../../utils/musicTheory';
import {
  ALL_12_KEYS,
  BOOK_CLOSED_NNS_CHUNKS,
  INTERMINABLE_TENSION_HIERARCHY,
  PILLAR_CATALOG_V2,
  YinPitchResult,
  computeMechanicalStatePitches,
  computeWoodshedPhaseFromTime,
  detectPitchYin,
  evaluateMechanicalStateSolution,
  generateProceduralExercisePrompt,
  generateWoodshedDiaryMarkdown,
  neckToTuningSchema,
  selectNextTargetConceptNode,
  synthesizeTestSineWave,
  updateConceptMasteryNode
} from '../../utils/trainerEngineV2';
import { soundEngine } from '../../services/soundEngine';
import { StandardStaffEngraver } from '../StandardStaffEngraver';
import { convertTabStepsToEngravedBeats } from '../../utils/notationEngravingEngine';
import {
  Activity,
  Award,
  BookOpen,
  Check,
  ChevronRight,
  Clock,
  Copy,
  FileText,
  Headphones,
  Layers,
  Mic,
  Music,
  Play,
  Radio,
  RotateCcw,
  Sliders,
  Sparkles,
  Square,
  Volume2,
  X
} from 'lucide-react';

interface WoodshedCockpitV2Props {
  currentNeck: NeckType;
  psg: PedalSteelGuitar;
  onSwitchToLegacyDrills?: () => void;
}

const STORAGE_KEY_MASTERY_V2 = 'pedalgogue_v2_concept_mastery_nodes';
const STORAGE_KEY_SR_HASHES_V2 = 'pedalgogue_v2_sr_hashes_today';

function loadStoredMasteryNodes(): Record<string, ConceptMasteryNode> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_MASTERY_V2);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch (e) {}
  return {};
}

function loadStoredSightReadingHashes(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SR_HASHES_V2);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {}
  return [];
}

export const WoodshedCockpitV2: React.FC<WoodshedCockpitV2Props> = ({
  currentNeck,
  psg,
  onSwitchToLegacyDrills
}) => {
  const activeTuning = neckToTuningSchema(currentNeck);

  // Core v2.0 Woodshed Session State
  const [invocationCompleted, setInvocationCompleted] = React.useState<boolean>(false);
  const [inputModality, setInputModality] = React.useState<InputModality>('away_from_steel');
  const [activePillar, setActivePillar] = React.useState<PillarId>('p1_interminable_ear');
  const [keyCenter, setKeyCenter] = React.useState<string>('C');
  const [masteryStage, setMasteryStage] = React.useState<MasteryStage>(1);
  const [tempoBpm, setTempoBpm] = React.useState<number>(120);
  const [targetDurationMinutes, setTargetDurationMinutes] = React.useState<15 | 30 | 45 | 60>(30);
  const [elapsedActiveSeconds, setElapsedActiveSeconds] = React.useState<number>(0);
  const [variantCounter, setVariantCounter] = React.useState<number>(0);

  // Mastery Nodes & Spaced Turnover Memory
  const [masteryNodes, setMasteryNodes] = React.useState<Record<string, ConceptMasteryNode>>(
    loadStoredMasteryNodes
  );
  const [sightReadingHashesUsedToday, setSightReadingHashesUsedToday] = React.useState<string[]>(
    loadStoredSightReadingHashes
  );
  const [sightReadingTakesByHash, setSightReadingTakesByHash] = React.useState<
    Record<string, number>
  >({});

  // Audio Transport & Accompaniment State
  const [isDroneActive, setIsDroneActive] = React.useState<boolean>(false);
  const [isBackingLooping, setIsBackingLooping] = React.useState<boolean>(false);
  const [dropOutEveryFourthBar, setDropOutEveryFourthBar] = React.useState<boolean>(false);
  const [liveBackingBeatInfo, setLiveBackingBeatInfo] = React.useState<{
    chordIndex: number;
    beatInChord: number;
    barCount: number;
    romanNns: string;
    concertSymbol: string;
  } | null>(null);

  // Interactive Virtual Steel Console State (MechanicalState)
  const [userMechState, setUserMechState] = React.useState<MechanicalState>({
    fret: 8,
    barSlant: 'straight',
    activePedals: [],
    activeLevers: [],
    activeStrings: [4, 5, 6],
    blockingMethod: 'palm'
  });

  // Scale-Degree / NNS Selection State (for Pillar 1 & Pillar 3)
  const [selectedScaleDegree, setSelectedScaleDegree] = React.useState<string | null>(null);
  const [selectedNnsChunk, setSelectedNnsChunk] = React.useState<string | null>(null);

  // Pillar 4 Sight-Reading 10-Second Pre-Read Checklist State
  const [preReadScanRemainingSec, setPreReadScanRemainingSec] = React.useState<number>(10);
  const [preReadChecklist, setPreReadChecklist] = React.useState<{
    rhythmScanned: boolean;
    keyScanned: boolean;
    cuesScanned: boolean;
  }>({
    rhythmScanned: false,
    keyScanned: false,
    cuesScanned: false
  });

  // Modality B: Monophonic Mic YIN Pitch Detection State
  const [preSingingVerified, setPreSingingVerified] = React.useState<boolean>(false);
  const [liveMicPitch, setLiveMicPitch] = React.useState<YinPitchResult | null>(null);
  const [micStatusMessage, setMicStatusMessage] = React.useState<string | null>(null);

  // Evaluation, HUD Explanation Drawer & Diary Summary Overlay State
  const [promptStartTimeMs, setPromptStartTimeMs] = React.useState<number>(() => Date.now());
  const [evaluationResult, setEvaluationResult] = React.useState<{
    evaluated: boolean;
    passed: boolean;
    headline: string;
    detail: string;
    turnoverTriggered?: boolean;
    promotedToStage?: MasteryStage;
  } | null>(null);
  const [explanationDrawerOpen, setExplanationDrawerOpen] = React.useState<boolean>(false);
  const [diaryDrawerOpen, setDiaryDrawerOpen] = React.useState<boolean>(false);
  const [exportedMarkdown, setExportedMarkdown] = React.useState<string>('');
  const [copiedDiaryBanner, setCopiedDiaryBanner] = React.useState<boolean>(false);

  // Self-Critique Rubric State ("Listening From Afar")
  const [selfCritiqueLog, setSelfCritiqueLog] = React.useState<{
    intonationRating: 1 | 2 | 3 | 4 | 5;
    blockingCleanlinessRating: 1 | 2 | 3 | 4 | 5;
    timeFeelAndSpaceRating: 1 | 2 | 3 | 4 | 5;
    workingNotes: string;
  }>({
    intonationRating: 4,
    blockingCleanlinessRating: 4,
    timeFeelAndSpaceRating: 4,
    workingNotes: 'Focused on stationary-bar pocket pivots, half-pedal A intonation, and clean palm blocking.'
  });

  const [sessionHistoryLogs, setSessionHistoryLogs] = React.useState<
    Array<{
      pillarId: PillarId;
      title: string;
      keyCenter: string;
      stage: MasteryStage;
      passed: boolean;
      latencyMs: number;
      turnoverTriggered?: boolean;
    }>
  >([]);

  // Generate current procedural prompt deterministically from the 5 generative axes
  const currentPrompt: ProceduralExercisePrompt = React.useMemo(() => {
    return generateProceduralExercisePrompt({
      pillarId: activePillar,
      neck: currentNeck,
      psg,
      keyCenter,
      masteryStage,
      modality: inputModality,
      tempoBpm,
      excludedSightReadingHashes: sightReadingHashesUsedToday,
      variantIndex: variantCounter
    });
  }, [
    activePillar,
    currentNeck,
    psg,
    keyCenter,
    masteryStage,
    inputModality,
    tempoBpm,
    sightReadingHashesUsedToday,
    variantCounter
  ]);

  // Sync default console state when prompt changes so user starts in a sensible neighborhood
  React.useEffect(() => {
    setPromptStartTimeMs(Date.now());
    setEvaluationResult(null);
    setSelectedScaleDegree(null);
    setSelectedNnsChunk(null);
    setPreSingingVerified(false);
    setPreReadScanRemainingSec(10);
    setPreReadChecklist({ rhythmScanned: false, keyScanned: false, cuesScanned: false });

    const firstValid = currentPrompt.targetSolutions[0]?.validMechanicalStates[0];
    if (firstValid) {
      setUserMechState({
        fret: firstValid.fret,
        barSlant: firstValid.barSlant,
        activePedals: [...firstValid.activePedals],
        activeLevers: [...firstValid.activeLevers],
        activeStrings: [...firstValid.activeStrings],
        blockingMethod: firstValid.blockingMethod || 'palm'
      });
    }
  }, [currentPrompt.id]);

  // Cleanup audio on unmount
  React.useEffect(() => {
    return () => {
      soundEngine.stopAllVoices();
      soundEngine.stopTonicDrone();
      soundEngine.stopAccompanimentLoop();
      soundEngine.stopMicPitchTracking();
    };
  }, []);

  // Session active elapsed clock
  React.useEffect(() => {
    if (!invocationCompleted) return;
    const timer = setInterval(() => {
      setElapsedActiveSeconds(prev => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [invocationCompleted]);

  // 10-second Pre-Read Scan countdown for Pillar 4 Sight-Reading
  React.useEffect(() => {
    if (activePillar !== 'p4_sight_reading' || preReadScanRemainingSec <= 0) return;
    const t = setInterval(() => {
      setPreReadScanRemainingSec(prev => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [activePillar, preReadScanRemainingSec]);

  const playPromptCallAudio = React.useCallback(
    (promptToPlay: ProceduralExercisePrompt) => {
      soundEngine.init();
      soundEngine.stopAllVoices();

      // Enforce Pillar 4 Max 2 Takes rule
      if (promptToPlay.pillarId === 'p4_sight_reading' && promptToPlay.sightReadingHash) {
        const hash = promptToPlay.sightReadingHash;
        const currentTakes = sightReadingTakesByHash[hash] || 0;
        if (currentTakes >= 2) {
          // Recycle immediately into a brand-new sight-reading etude!
          const updatedUsed = Array.from(new Set([...sightReadingHashesUsedToday, hash]));
          setSightReadingHashesUsedToday(updatedUsed);
          try {
            localStorage.setItem(STORAGE_KEY_SR_HASHES_V2, JSON.stringify(updatedUsed));
          } catch (e) {}
          setVariantCounter(c => c + 1);
          return;
        }
        const nextTakes = currentTakes + 1;
        setSightReadingTakesByHash(prev => ({ ...prev, [hash]: nextTakes }));
        if (nextTakes >= 2) {
          const updatedUsed = Array.from(new Set([...sightReadingHashesUsedToday, hash]));
          setSightReadingHashesUsedToday(updatedUsed);
          try {
            localStorage.setItem(STORAGE_KEY_SR_HASHES_V2, JSON.stringify(updatedUsed));
          } catch (e) {}
        }
      }

      const notes = promptToPlay.callPhraseNotes || [];
      notes.forEach(n => {
        soundEngine.playNote(new Note(n.midi), {
          startNote: n.startMidi ? new Note(n.startMidi) : undefined,
          delay: n.delaySec,
          duration: n.durationSec
        });
      });
    },
    [sightReadingHashesUsedToday, sightReadingTakesByHash]
  );

  // Spacebar shortcut for Next Prompt when inside the Cockpit
  const handleAdvanceNextPrompt = React.useCallback(() => {
    soundEngine.stopAllVoices();
    setExplanationDrawerOpen(false);

    // Query the Spaced Turnover Scheduler for the next target key/stage if in adaptive flow
    const nextTarget = selectNextTargetConceptNode(
      masteryNodes,
      activePillar,
      activeTuning
    );
    if (nextTarget && variantCounter % 2 === 1) {
      setKeyCenter(nextTarget.keyCenter);
      setMasteryStage(nextTarget.masteryStage);
    }
    setVariantCounter(c => c + 1);
  }, [masteryNodes, activePillar, activeTuning, variantCounter]);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }
      if (e.code === 'Space' && !diaryDrawerOpen) {
        e.preventDefault();
        handleAdvanceNextPrompt();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleAdvanceNextPrompt, diaryDrawerOpen]);

  // "Tune Up & Enter the Shed" Invocation Ritual Handler (Section 8.2)
  const handleInvocationRitual = async () => {
    soundEngine.init();
    await soundEngine.ensureRunning();
    soundEngine.startTonicDrone(keyCenter);
    setIsDroneActive(true);
    setInvocationCompleted(true);

    if (inputModality === 'monophonic_mic') {
      const res = await soundEngine.startMicPitchTracking(pitch => {
        if (pitch) setLiveMicPitch(pitch);
      });
      if (!res.ok && res.error) {
        setMicStatusMessage(res.error);
      } else {
        setMicStatusMessage('Live Microphone YIN Pitch Tracker Active');
      }
    }

    playPromptCallAudio(currentPrompt);
  };

  const handleToggleDrone = () => {
    soundEngine.init();
    if (isDroneActive) {
      soundEngine.stopTonicDrone();
      setIsDroneActive(false);
    } else {
      soundEngine.startTonicDrone(keyCenter);
      setIsDroneActive(true);
    }
  };

  const handleToggleBackingLoop = () => {
    soundEngine.init();
    if (isBackingLooping) {
      soundEngine.stopAccompanimentLoop();
      setIsBackingLooping(false);
      setLiveBackingBeatInfo(null);
    } else {
      soundEngine.startAccompanimentLoop(
        {
          ...currentPrompt.accompaniment,
          tempoBpm
        },
        {
          dropOutEveryFourthBar,
          onBeat: info => setLiveBackingBeatInfo(info)
        }
      );
      setIsBackingLooping(true);
    }
  };

  const handleAuditionUserConsoleGrip = () => {
    soundEngine.init();
    soundEngine.stopAllVoices();
    const pitches = computeMechanicalStatePitches(userMechState, psg);
    pitches.forEach((p, idx) => {
      soundEngine.playNote(new Note(p.nearestMidi), {
        delay: idx * 0.035,
        duration: 1.15,
        stringIdx: p.stringNumber - 1,
        fret: p.effectiveFret
      });
    });
  };

  // Simulated YIN Pitch Verification (allows testing the YIN DSP algorithm deterministically even without a hardware mic)
  const handleSimulateMicPitchInput = (detuneCents = 0) => {
    const targetPitchStr = currentPrompt.targetSolutions[0]?.targetPitchesConcert[0] || 'C4';
    const cleanName = targetPitchStr.replace(/[0-9-]/g, '');
    const octMatch = targetPitchStr.match(/([0-9])/);
    const oct = octMatch ? parseInt(octMatch[1], 10) : 4;
    const midi = (oct + 1) * 12 + Note.pitchClassFromName(cleanName);
    const baseFreq = new Note(midi).getFrequency(detuneCents);

    const syntheticWave = synthesizeTestSineWave(baseFreq, 44100, 2048);
    const yinResult = detectPitchYin(syntheticWave, 44100);
    if (yinResult) {
      setLiveMicPitch(yinResult);
      soundEngine.init();
      soundEngine.playNote(new Note(midi), { duration: 0.85, centsOffset: detuneCents });
    }
  };

  // Evaluate User Submission across Modalities & Update Spaced Turnover Scheduler
  const handleVerifySubmission = (overridePass?: boolean) => {
    soundEngine.stopAllVoices();
    const latencyMs = Math.max(350, Date.now() - promptStartTimeMs);
    const mechEval = evaluateMechanicalStateSolution(userMechState, currentPrompt, psg, 0);

    let passed = mechEval.passed;
    let detail = '';

    if (overridePass !== undefined) {
      passed = overridePass;
      detail = overridePass
        ? 'Verified via "Listening From Afar" Self-Evaluation Rubric.'
        : 'Marked for deliberate practice review.';
    } else if (inputModality === 'monophonic_mic') {
      const targetSol = currentPrompt.targetSolutions[0];
      const tol = targetSol?.centTolerance ?? 15;
      const targetPCs = (targetSol?.targetPitchesConcert || []).map(p =>
        Note.pitchClassFromName(p.replace(/[0-9-]/g, ''))
      );
      const micMatchesPitch =
        liveMicPitch !== null &&
        targetPCs.includes(Note.pitchClassFromName(liveMicPitch.noteName)) &&
        Math.abs(liveMicPitch.centsDeviation) <= tol;

      passed = ( !currentPrompt.requirePreSinging || preSingingVerified ) && (micMatchesPitch || mechEval.passed);
      detail = liveMicPitch
        ? `YIN Pitch: ${liveMicPitch.noteNameWithOctave} (${liveMicPitch.freqHz} Hz, ${
            liveMicPitch.centsDeviation >= 0 ? '+' : ''
          }${liveMicPitch.centsDeviation} cents • tol ±${tol}c).`
        : mechEval.restrictionViolationReason ||
          `Sounding Grip: ${mechEval.soundingPitches.join(', ')}`;
    } else if (activePillar === 'p1_interminable_ear') {
      const targetDeg = currentPrompt.targetSolutions[0]?.targetScaleDegrees[0];
      const degMatches = !selectedScaleDegree || selectedScaleDegree === targetDeg;
      passed = mechEval.passed && degMatches;
      detail =
        mechEval.restrictionViolationReason ||
        `Target Degree: ${targetDeg} • Console Grip: Fret ${userMechState.fret} (${mechEval.soundingPitches.join(', ')})`;
    } else if (activePillar === 'p3_nns_chunks') {
      const chunkMatches =
        !currentPrompt.targetNnsChunk ||
        !selectedNnsChunk ||
        selectedNnsChunk === currentPrompt.targetNnsChunk;
      passed = mechEval.passed && chunkMatches;
      detail =
        mechEval.restrictionViolationReason ||
        `Target Chunk: ${currentPrompt.targetNnsChunk} • Resolving Grip: ${mechEval.soundingPitches.join(', ')}`;
    } else {
      detail =
        mechEval.restrictionViolationReason ||
        `Console Sounding Pitches: ${mechEval.soundingPitches.join(', ')}`;
    }

    const pocketZone = userMechState.fret;
    const nodeKey = `${activePillar}:${activeTuning}:${keyCenter}:stage${masteryStage}:pocket${pocketZone}`;
    const turnoverUpdate = updateConceptMasteryNode(masteryNodes[nodeKey], nodeKey, {
      isCorrect: passed,
      latencyMs,
      tempoBpm
    });

    const nextNodes = {
      ...masteryNodes,
      [nodeKey]: turnoverUpdate.updatedNode
    };
    setMasteryNodes(nextNodes);
    try {
      localStorage.setItem(STORAGE_KEY_MASTERY_V2, JSON.stringify(nextNodes));
    } catch (e) {}

    setSessionHistoryLogs(prev => [
      ...prev,
      {
        pillarId: activePillar,
        title: currentPrompt.title,
        keyCenter,
        stage: masteryStage,
        passed,
        latencyMs,
        turnoverTriggered: turnoverUpdate.turnoverTriggered
      }
    ]);

    if (turnoverUpdate.promotedToStage) {
      setMasteryStage(turnoverUpdate.promotedToStage);
    }

    setEvaluationResult({
      evaluated: true,
      passed,
      headline: turnoverUpdate.turnoverTriggered
        ? '🏆 TURNOVER THRESHOLD ACHIEVED (>=92% @ >=120 BPM) — Node Phased Out to Dormant Archive!'
        : passed
        ? '[PASS] Target Schema & Mechanical Solution Verified'
        : '[ADJUST] Adjustment Needed — Inspect Fretboard Math & Restrictions',
      detail,
      turnoverTriggered: turnoverUpdate.turnoverTriggered,
      promotedToStage: turnoverUpdate.promotedToStage
    });
  };

  // Compute 3-Phase Daily Session status
  const phaseInfo = computeWoodshedPhaseFromTime(elapsedActiveSeconds, targetDurationMinutes);
  const currentSoundingPitches = computeMechanicalStatePitches(userMechState, psg);
  const activeMechsList = psg.allMechanisms.filter(m => psg.pedals[m]?.some(v => v !== 0));
  const PEDAL_IDS_SET = new Set(['A', 'B', 'C', 'D', 'P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'P8', 'P9', 'P10']);
  const pedalMechs = activeMechsList.filter(m => PEDAL_IDS_SET.has(m));
  const leverMechs = activeMechsList.filter(m => !PEDAL_IDS_SET.has(m));

  const schemaNodesList = Object.values(masteryNodes).filter(n =>
    n.nodeKey.includes(activeTuning)
  );
  const phasedOutCount = schemaNodesList.filter(n => n.status === 'phased_out_mastered').length;
  const activeSightReadingTakes = currentPrompt.sightReadingHash
    ? sightReadingTakesByHash[currentPrompt.sightReadingHash] || 0
    : 0;

  const handleOpenDiaryExporter = () => {
    const sessionStateSnapshot: WoodshedSessionState = {
      sessionId: `woodshed_${activeTuning}_${Date.now()}`,
      activeTuning,
      inputModality,
      sessionPhase: phaseInfo.phase,
      targetDurationMinutes,
      elapsedActiveSeconds,
      fatigueWarningTriggered: phaseInfo.fatigueWarningTriggered,
      currentPrompt,
      sightReadingHashesUsedToday,
      sightReadingTakesByHash,
      selfCritiqueLog
    };
    const md = generateWoodshedDiaryMarkdown({
      sessionState: sessionStateSnapshot,
      masteryNodes,
      sessionHistoryLogs
    });
    setExportedMarkdown(md);
    setDiaryDrawerOpen(true);
  };

  const togglePedalWithHalfSupport = (pedalId: string) => {
    setUserMechState(prev => {
      const existing = prev.activePedals.find(p => p.id === pedalId);
      let nextPedals: Array<{ id: string; depression: 0.5 | 1.0 }>;
      if (!existing) {
        nextPedals = [...prev.activePedals, { id: pedalId, depression: 1.0 }];
      } else if (existing.depression === 1.0) {
        nextPedals = prev.activePedals.map(p =>
          p.id === pedalId ? { id: pedalId, depression: 0.5 as const } : p
        );
      } else {
        nextPedals = prev.activePedals.filter(p => p.id !== pedalId);
      }
      return { ...prev, activePedals: nextPedals };
    });
  };

  const toggleKneeLever = (leverId: string) => {
    setUserMechState(prev => {
      const has = prev.activeLevers.includes(leverId);
      return {
        ...prev,
        activeLevers: has
          ? prev.activeLevers.filter(l => l !== leverId)
          : [...prev.activeLevers, leverId]
      };
    });
  };

  const toggleActiveString = (strNum: number) => {
    setUserMechState(prev => {
      const has = prev.activeStrings.includes(strNum);
      const next = has
        ? prev.activeStrings.filter(s => s !== strNum)
        : [...prev.activeStrings, strNum].sort((a, b) => a - b);
      return {
        ...prev,
        activeStrings: next.length > 0 ? next : [strNum]
      };
    });
  };

  return (
    <section
      data-testid="woodshed-cockpit-v2"
      aria-label="Pedalgogue Contextual Training Engine v2.0 Cockpit"
      className="relative w-full lg:h-[calc(100vh-116px)] lg:min-h-[700px] lg:max-h-[900px] overflow-y-auto lg:overflow-hidden rounded-2xl bg-slate-950 border-2 border-slate-800 shadow-2xl flex flex-col select-none"
    >
      {/* =================================================================== */}
      {/* ZONE 1: FIXED TOP BAR (64px) — PHASE, MODALITY, SCHEMA & INVOCATION */}
      {/* =================================================================== */}
      <header
        data-testid="cockpit-top-bar"
        className="min-h-[60px] lg:h-16 shrink-0 px-3 py-1.5 bg-slate-900/95 border-b border-slate-800 flex flex-wrap lg:flex-nowrap items-center justify-between gap-2"
      >
        {/* Left: Engine Title, Active Copedent Schema Badge & 3-Phase Indicator */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1.5">
            <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 font-mono text-[10.5px] font-extrabold">
              v2.0 SHED
            </span>
            <span
              data-testid="active-tuning-schema-badge"
              className="px-2 py-0.5 rounded bg-sky-950 border border-sky-500/50 text-sky-300 font-mono text-[10.5px] font-bold"
              title="Strict Copedent Schema Separation"
            >
              {activeTuning}
            </span>
          </div>

          {/* 3-Phase Daily Woodshed Stepper */}
          <div
            data-testid="session-phase-stepper"
            className="hidden xl:flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-lg border border-slate-800 text-[10px] font-mono"
          >
            <span
              className={`px-1.5 py-0.5 rounded font-bold ${
                phaseInfo.phase === 'invocation_warmup'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-400'
              }`}
            >
              1. Warmup
            </span>
            <ChevronRight className="w-3 h-3 text-slate-600" />
            <span
              className={`px-1.5 py-0.5 rounded font-bold ${
                phaseInfo.phase === 'deliberate_work'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-400'
              }`}
            >
              2. Work
            </span>
            <ChevronRight className="w-3 h-3 text-slate-600" />
            <span
              className={`px-1.5 py-0.5 rounded font-bold ${
                phaseInfo.phase === 'creative_application'
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-400'
              }`}
            >
              3. Apply
            </span>
          </div>
        </div>

        {/* Center: Dual-Modality Switcher */}
        <div
          role="group"
          aria-label="Input Modality Switcher"
          className="inline-flex items-center rounded-lg bg-slate-950 p-0.5 border border-slate-800 text-[10.5px] font-mono shrink-0"
        >
          <button
            type="button"
            data-testid="modality-away-btn"
            onClick={() => {
              soundEngine.stopMicPitchTracking();
              setInputModality('away_from_steel');
            }}
            className={`px-2 py-1 rounded-md font-bold transition-colors cursor-pointer ${
              inputModality === 'away_from_steel'
                ? 'bg-sky-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            🧠 Away From Steel
          </button>
          <button
            type="button"
            data-testid="modality-mic-btn"
            onClick={async () => {
              setInputModality('monophonic_mic');
              const res = await soundEngine.startMicPitchTracking(p => {
                if (p) setLiveMicPitch(p);
              });
              if (!res.ok && res.error) setMicStatusMessage(res.error);
            }}
            className={`px-2 py-1 rounded-md font-bold transition-colors cursor-pointer ${
              inputModality === 'monophonic_mic'
                ? 'bg-emerald-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            🎤 Mic Input (YIN)
          </button>
          <button
            type="button"
            data-testid="modality-backing-btn"
            onClick={() => {
              soundEngine.stopMicPitchTracking();
              setInputModality('unmonitored_steel');
            }}
            className={`px-2 py-1 rounded-md font-bold transition-colors cursor-pointer ${
              inputModality === 'unmonitored_steel'
                ? 'bg-amber-500 text-slate-950 shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            🎸 Live Backing
          </button>
        </div>

        {/* Right: Invocation Ritual Button, Turnover & Fatigue Meter, Legacy Switch */}
        <div className="flex items-center gap-1.5 shrink-0 font-mono text-[10.5px]">
          <div
            data-testid="turnover-fatigue-meter"
            className="hidden sm:flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-950 border border-slate-800"
          >
            <span className="text-amber-300 font-bold" title="Coker Turnover Phased-Out Nodes">
              🏆 Turnover: {phasedOutCount}
            </span>
            <span className="text-slate-600">•</span>
            <span
              className={
                phaseInfo.fatigueWarningTriggered ? 'text-rose-400 font-extrabold' : 'text-slate-300'
              }
            >
              ⏱ {Math.floor(elapsedActiveSeconds / 60)}:
              {String(elapsedActiveSeconds % 60).padStart(2, '0')}/{targetDurationMinutes}m
            </span>
          </div>

          <button
            type="button"
            data-testid="invocation-tune-up-btn"
            onClick={handleInvocationRitual}
            className={`px-2.5 py-1 rounded-lg font-extrabold shadow transition-all cursor-pointer ${
              invocationCompleted
                ? 'bg-emerald-950/80 border border-emerald-500/60 text-emerald-300 hover:bg-emerald-900'
                : 'bg-amber-500 hover:bg-amber-400 text-slate-950 animate-pulse'
            }`}
          >
            {invocationCompleted ? '🔔 Prime Shed' : '🔥 Tune Up & Enter Shed'}
          </button>

          {onSwitchToLegacyDrills && (
            <button
              type="button"
              data-testid="switch-legacy-drills-btn"
              onClick={() => {
                soundEngine.stopAllVoices();
                soundEngine.stopTonicDrone();
                soundEngine.stopAccompanimentLoop();
                onSwitchToLegacyDrills();
              }}
              className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 font-bold text-slate-300 cursor-pointer"
              title="Open Classic v1.0 Quick Drills & Scoreboard"
            >
              v1 Drills
            </button>
          )}
        </div>
      </header>

      {/* =================================================================== */}
      {/* ZONE 2: CENTER STAGE (flex-1 Split Panel — Zero Vertical Overflow)  */}
      {/* =================================================================== */}
      <div className="flex-1 lg:min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 p-3 lg:overflow-hidden">
        {/* ----------------------------------------------------------------- */}
        {/* LEFT PANEL (5 cols): CURRICULUM PILLARS & CONTEXTUAL PROMPT STAGE */}
        {/* ----------------------------------------------------------------- */}
        <div
          data-testid="cockpit-context-panel"
          className="lg:col-span-5 lg:min-h-0 flex flex-col justify-between gap-2.5 p-3.5 rounded-xl bg-slate-900/75 border border-slate-800 lg:overflow-y-auto studio-scroll"
        >
          <div className="space-y-2.5">
            {/* 5 Procedural Curriculum Pillars Strip */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10px] font-mono uppercase text-slate-400">
                <span className="font-bold text-emerald-400">
                  5 Procedural Curriculum Pillars
                </span>
                <span>Stage {masteryStage} of 4 • Key of {keyCenter}</span>
              </div>
              <div className="grid grid-cols-5 gap-1">
                {PILLAR_CATALOG_V2.map((p, idx) => {
                  const active = activePillar === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      data-testid={`pillar-tab-${p.id}`}
                      onClick={() => {
                        soundEngine.stopAllVoices();
                        setActivePillar(p.id);
                      }}
                      className={`px-1.5 py-1.5 rounded-lg border text-center font-mono text-[10.5px] font-extrabold transition-all cursor-pointer truncate ${
                        active
                          ? 'bg-emerald-600 border-emerald-300 text-white shadow'
                          : 'bg-slate-950 hover:bg-slate-800 border-slate-800 text-slate-300'
                      }`}
                      title={p.fullTitle}
                    >
                      P{idx + 1} • {p.shortTitle.split('•')[1]?.trim()}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Key Center (All 12 Keys), Mastery Stage (1-4), and Session Cap Bar */}
            <div className="p-2 rounded-lg bg-slate-950 border border-slate-800/90 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
              <div className="flex items-center gap-1.5">
                <label htmlFor="v2-key-select" className="text-slate-400 font-bold">
                  Key:
                </label>
                <select
                  id="v2-key-select"
                  aria-label="Woodshed Key Center"
                  data-testid="v2-key-center-select"
                  value={keyCenter}
                  onChange={e => {
                    const nextKey = e.target.value;
                    setKeyCenter(nextKey);
                    if (isDroneActive) soundEngine.startTonicDrone(nextKey);
                  }}
                  className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-amber-300 font-bold"
                >
                  {ALL_12_KEYS.map(k => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1">
                <span className="text-slate-400 font-bold">Stage:</span>
                {([1, 2, 3, 4] as MasteryStage[]).map(st => (
                  <button
                    key={st}
                    type="button"
                    data-testid={`stage-btn-${st}`}
                    onClick={() => setMasteryStage(st)}
                    className={`w-6 h-6 rounded text-[11px] font-extrabold cursor-pointer ${
                      masteryStage === st
                        ? 'bg-sky-500 text-slate-950'
                        : 'bg-slate-900 text-slate-400 hover:text-white'
                    }`}
                    title={`Mastery Stage ${st}`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1">
                <label htmlFor="v2-dur-select" className="text-slate-400 font-bold">
                  Block:
                </label>
                <select
                  id="v2-dur-select"
                  aria-label="Woodshed Session Duration Cap"
                  value={targetDurationMinutes}
                  onChange={e =>
                    setTargetDurationMinutes(parseInt(e.target.value, 10) as 15 | 30 | 45 | 60)
                  }
                  className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-200 font-bold"
                >
                  <option value={15}>15m</option>
                  <option value={30}>30m</option>
                  <option value={45}>45m</option>
                  <option value={60}>60m Cap</option>
                </select>
              </div>
            </div>

            {/* Active Prompt Header & Guiding Restrictions Tags */}
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span
                  data-testid="v2-prompt-title"
                  className="text-xs sm:text-sm font-extrabold text-white"
                >
                  {currentPrompt.title}
                </span>
                <span className="px-2 py-0.5 rounded bg-sky-950 border border-sky-700/70 text-[10px] font-mono font-bold text-sky-300 uppercase">
                  {currentPrompt.performanceMode.replace(/_/g, ' ')}
                </span>
              </div>

              <p
                data-testid="v2-prompt-directive"
                className="text-xs text-slate-200 leading-relaxed"
              >
                {currentPrompt.directiveText}
              </p>

              {/* Guiding Restrictions Badges */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1 font-mono text-[10px]">
                {currentPrompt.restrictions.fretWindow && (
                  <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/40 text-amber-300 font-bold">
                    🔒 Pocket Frets {currentPrompt.restrictions.fretWindow[0]}–
                    {currentPrompt.restrictions.fretWindow[1]}
                  </span>
                )}
                {currentPrompt.restrictions.forbidPedals && (
                  <span className="px-2 py-0.5 rounded bg-rose-500/20 border border-rose-400/50 text-rose-300 font-bold">
                    🚫 Slant-Only (Pedals Forbidden)
                  </span>
                )}
                {currentPrompt.restrictions.allowedStrings && (
                  <span className="px-2 py-0.5 rounded bg-indigo-500/20 border border-indigo-400/40 text-indigo-300 font-bold">
                    🎸 Strings: {currentPrompt.restrictions.allowedStrings.join(', ')}
                  </span>
                )}
                {currentPrompt.restrictions.rhythmicGear && (
                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 font-bold">
                    ⚙ Gear: {currentPrompt.restrictions.rhythmicGear.toUpperCase()}
                  </span>
                )}
                {currentPrompt.accompaniment.bookClosedMode && (
                  <span className="px-2 py-0.5 rounded bg-purple-500/20 border border-purple-400/40 text-purple-300 font-bold">
                    📕 Book Closed (Aural First)
                  </span>
                )}
              </div>
            </div>

            {/* PILLAR-SPECIFIC CONTEXT STAGE */}
            {/* Pillar 2: Multi-Step "Fretboard Math" Chain */}
            {currentPrompt.mathChainSteps && currentPrompt.mathChainSteps.length > 0 && (
              <div
                data-testid="fretboard-math-chain"
                className="p-3 rounded-xl bg-slate-950/90 border border-sky-500/40 space-y-1.5 font-mono text-xs"
              >
                <div className="text-[10px] font-extrabold uppercase text-sky-400">
                  Fretboard Math Mental Chain (Compute Before Executing):
                </div>
                {currentPrompt.mathChainSteps.map((stepStr, idx) => (
                  <div
                    key={idx}
                    className="px-2.5 py-1.5 rounded bg-slate-900 border border-slate-800 text-slate-200 text-[11px]"
                  >
                    {stepStr}
                  </div>
                ))}
              </div>
            )}

            {/* Pillar 3: Book-Closed NNS Progression Visualizer */}
            {activePillar === 'p3_nns_chunks' && (
              <div
                data-testid="book-closed-visualizer"
                className="p-3 rounded-xl bg-slate-950 border border-purple-500/40 space-y-2 font-mono"
              >
                <div className="flex items-center justify-between text-[10px] text-purple-300 font-bold uppercase">
                  <span>
                    {evaluationResult?.evaluated
                      ? '📖 Chart Turned Over — Revealed NNS & Concert Harmony'
                      : '📕 Book-Closed Audio Visualizer — Symbols Hidden'}
                  </span>
                  <span>{currentPrompt.accompaniment.rootMotion.replace(/_/g, ' ')}</span>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {currentPrompt.accompaniment.chords.map((ch, idx) => {
                    const isCurrentBeat = liveBackingBeatInfo?.chordIndex === idx;
                    const revealed = Boolean(evaluationResult?.evaluated);
                    return (
                      <div
                        key={idx}
                        className={`p-2 rounded-lg border text-center transition-all ${
                          isCurrentBeat
                            ? 'bg-purple-900/50 border-amber-400 shadow'
                            : 'bg-slate-900 border-slate-800'
                        }`}
                      >
                        <div className="text-[10px] text-slate-400">Bar {idx + 1}</div>
                        <div className="text-xs font-extrabold text-white mt-0.5">
                          {revealed ? ch.romanNns : '? • ?'}
                        </div>
                        <div className="text-[10px] text-amber-300 mt-0.5">
                          {revealed ? ch.concertSymbol : 'Listen'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Pillar 4: Sight-Reading 10s Pre-Read Checklist + Max 2 Takes Engraved Etude */}
            {activePillar === 'p4_sight_reading' && currentPrompt.sightReadingSteps && (
              <div
                data-testid="sight-reading-stage"
                className="p-3 rounded-xl bg-slate-950 border border-amber-500/40 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                  <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-300 font-extrabold">
                    ⏱ Pre-Read Scan: {preReadScanRemainingSec}s
                  </span>
                  <span
                    data-testid="sight-reading-take-counter"
                    className={`px-2 py-0.5 rounded font-extrabold ${
                      activeSightReadingTakes >= 2
                        ? 'bg-rose-600 text-white'
                        : 'bg-slate-800 text-sky-300'
                    }`}
                  >
                    Takes Used: {activeSightReadingTakes} / 2 Max
                  </span>
                </div>

                {/* Navy School 4-Step Pre-Read Checklist */}
                <div className="grid grid-cols-3 gap-1.5 font-mono text-[10px]">
                  <label className="flex items-center gap-1.5 p-1.5 rounded bg-slate-900 border border-slate-800 text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preReadChecklist.rhythmScanned}
                      onChange={e =>
                        setPreReadChecklist(p => ({ ...p, rhythmScanned: e.target.checked }))
                      }
                    />
                    <span>I. Rhythm</span>
                  </label>
                  <label className="flex items-center gap-1.5 p-1.5 rounded bg-slate-900 border border-slate-800 text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preReadChecklist.keyScanned}
                      onChange={e =>
                        setPreReadChecklist(p => ({ ...p, keyScanned: e.target.checked }))
                      }
                    />
                    <span>II. Key ({keyCenter})</span>
                  </label>
                  <label className="flex items-center gap-1.5 p-1.5 rounded bg-slate-900 border border-slate-800 text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preReadChecklist.cuesScanned}
                      onChange={e =>
                        setPreReadChecklist(p => ({ ...p, cuesScanned: e.target.checked }))
                      }
                    />
                    <span>III. Bar/Pedal Cues</span>
                  </label>
                </div>

                <div className="rounded-lg bg-slate-900/90 border border-slate-800 p-1.5 overflow-x-auto">
                  <StandardStaffEngraver
                    beats={
                      convertTabStepsToEngravedBeats(
                        currentPrompt.sightReadingSteps,
                        psg.notes.length
                      ).beats
                    }
                    psg={psg}
                    clefMode="treble"
                    timeSig="4/4"
                    keySignature={keyCenter}
                    activeBeatIdx={0}
                    compact={true}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Bottom of Left Panel: Fixed-Height Evaluation Status Banner */}
          <div className="min-h-[64px] flex items-center">
            {evaluationResult ? (
              <div
                data-testid="v2-evaluation-banner"
                className={`w-full p-2.5 rounded-xl border text-xs font-mono flex items-center justify-between gap-2 ${
                  evaluationResult.passed
                    ? 'bg-emerald-950/60 border-emerald-500 text-emerald-200'
                    : 'bg-rose-950/60 border-rose-500 text-rose-200'
                }`}
              >
                <div className="min-w-0">
                  <div className="font-extrabold truncate">{evaluationResult.headline}</div>
                  <div className="text-[11px] text-slate-300 truncate">
                    {evaluationResult.detail}
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="open-explanation-hud-btn"
                  onClick={() => setExplanationDrawerOpen(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10.5px] font-bold text-amber-300 shrink-0 cursor-pointer"
                >
                  <span>Math HUD</span>
                  <ChevronRight className="w-3 h-3" />
                </button>
              </div>
            ) : (
              <div className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-[11px] font-mono text-slate-400 flex items-center justify-between">
                <span>
                  Configure your solution on the Virtual Steel Console &amp; click Verify.
                </span>
                <span className="text-sky-400 font-bold">[Spacebar] = Next</span>
              </div>
            )}
          </div>
        </div>

        {/* ----------------------------------------------------------------- */}
        {/* RIGHT PANEL (7 cols): DUAL-MODALITY INTERACTIVE STEEL CONSOLE     */}
        {/* ----------------------------------------------------------------- */}
        <div
          data-testid="cockpit-interactive-console"
          className="lg:col-span-7 min-h-0 flex flex-col justify-between gap-2.5 p-3.5 rounded-xl bg-slate-900/75 border border-slate-800 overflow-y-auto studio-scroll"
        >
          <div className="space-y-3">
            {/* Console Header & Live Sounding Pitch Readout */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800 font-mono">
              <div className="flex items-center gap-2">
                <span className="text-xs font-extrabold uppercase text-sky-400">
                  Interactive Virtual Steel Console ({currentNeck.toUpperCase()})
                </span>
                <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-[11px] text-amber-300 font-bold">
                  Fret {userMechState.fret} • {userMechState.barSlant.replace('_', ' ')}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span
                  data-testid="console-sounding-pitches"
                  className="px-2.5 py-0.5 rounded bg-emerald-950/60 border border-emerald-500/40 text-[11px] font-bold text-emerald-300"
                >
                  Sounding: {currentSoundingPitches.map(p => p.pitchWithOctave).join(' – ')}
                </span>
                <button
                  type="button"
                  data-testid="audition-console-grip-btn"
                  onClick={handleAuditionUserConsoleGrip}
                  className="px-2.5 py-1 rounded bg-sky-600 hover:bg-sky-500 text-[11px] font-extrabold text-white cursor-pointer"
                >
                  🔊 Strum Console Grip
                </button>
              </div>
            </div>

            {/* MODALITY B PANEL: MONOPHONIC MIC YIN PITCH TRACKER & "SING FIRST" */}
            {inputModality === 'monophonic_mic' && (
              <div
                data-testid="monophonic-mic-yin-panel"
                className="p-3 rounded-xl bg-emerald-950/25 border border-emerald-500/50 space-y-2 font-mono text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Mic className="w-4 h-4 text-emerald-400" />
                    <span className="font-extrabold text-emerald-300 uppercase">
                      Monophonic YIN Pitch Detector (±15 Cent Intonation Gate)
                    </span>
                  </div>
                  <label className="inline-flex items-center gap-1.5 text-amber-300 font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      data-testid="sing-first-checkbox"
                      checked={preSingingVerified}
                      onChange={e => setPreSingingVerified(e.target.checked)}
                    />
                    <span>Step 1: "Sing First" Pre-Hearing Verified</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
                  <div className="p-2 rounded bg-slate-950 border border-slate-800">
                    <div className="text-[10px] text-slate-400">Detected Note / Freq</div>
                    <div
                      data-testid="yin-detected-note"
                      className="text-sm font-extrabold text-white"
                    >
                      {liveMicPitch
                        ? `${liveMicPitch.noteNameWithOctave} (${liveMicPitch.freqHz} Hz)`
                        : 'Awaiting Signal...'}
                    </div>
                  </div>
                  <div className="p-2 rounded bg-slate-950 border border-slate-800">
                    <div className="text-[10px] text-slate-400">Microtonal Cent Deviation</div>
                    <div
                      data-testid="yin-cents-deviation"
                      className={`text-sm font-extrabold ${
                        liveMicPitch && Math.abs(liveMicPitch.centsDeviation) <= 15
                          ? 'text-emerald-400'
                          : 'text-amber-400'
                      }`}
                    >
                      {liveMicPitch
                        ? `${liveMicPitch.centsDeviation >= 0 ? '+' : ''}${
                            liveMicPitch.centsDeviation
                          } cents`
                        : '0.0 cents'}
                    </div>
                  </div>
                  <div className="flex flex-col gap-1">
                    <button
                      type="button"
                      data-testid="simulate-yin-pitch-btn"
                      onClick={() => handleSimulateMicPitchInput(0)}
                      className="px-2.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-extrabold cursor-pointer"
                    >
                      🎯 Audition &amp; Feed Target Pitch to YIN
                    </button>
                  </div>
                </div>
                {micStatusMessage && (
                  <div className="text-[10px] text-slate-400">{micStatusMessage}</div>
                )}
              </div>
            )}

            {/* 1. 24-FRET BAR POSITION SELECTOR WITH POCKET LOCK HIGHLIGHT */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10.5px] font-mono text-slate-400">
                <span className="font-bold text-slate-200">
                  1. Bar Fret Position (0–24) &amp; Orientation:
                </span>
                {currentPrompt.restrictions.fretWindow && (
                  <span className="text-amber-300 font-bold">
                    Stationary Pocket Window: Frets {currentPrompt.restrictions.fretWindow[0]}–
                    {currentPrompt.restrictions.fretWindow[1]}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-13 gap-1">
                {Array.from({ length: 25 }, (_, f) => {
                  const inPocket =
                    currentPrompt.restrictions.fretWindow &&
                    f >= currentPrompt.restrictions.fretWindow[0] &&
                    f <= currentPrompt.restrictions.fretWindow[1];
                  const isSelected = userMechState.fret === f;
                  return (
                    <button
                      key={f}
                      type="button"
                      data-testid={`console-fret-${f}`}
                      onClick={() => setUserMechState(prev => ({ ...prev, fret: f }))}
                      className={`h-8 rounded border font-mono text-[11px] font-extrabold transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-sky-500 border-white text-slate-950 shadow'
                          : inPocket
                          ? 'bg-amber-950/60 border-amber-500/60 text-amber-200 hover:bg-amber-800/60'
                          : 'bg-slate-950 hover:bg-slate-800 border-slate-800 text-slate-300'
                      }`}
                    >
                      F{f}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. BAR SLANT & RIGHT-HAND BLOCKING METHOD */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="p-2 rounded-lg bg-slate-950 border border-slate-800 space-y-1">
                <div className="text-[10px] font-mono font-bold uppercase text-slate-400">
                  Bar Slant Orientation:
                </div>
                <div className="grid grid-cols-5 gap-1 font-mono text-[10px]">
                  {(
                    [
                      { id: 'straight', label: 'Straight' },
                      { id: 'forward_1', label: 'Fwd +1' },
                      { id: 'forward_2', label: 'Fwd +2' },
                      { id: 'reverse_1', label: 'Rev -1' },
                      { id: 'reverse_2', label: 'Rev -2' }
                    ] as const
                  ).map(sl => (
                    <button
                      key={sl.id}
                      type="button"
                      data-testid={`slant-btn-${sl.id}`}
                      onClick={() =>
                        setUserMechState(prev => ({ ...prev, barSlant: sl.id }))
                      }
                      className={`py-1 px-1 rounded border font-bold cursor-pointer ${
                        userMechState.barSlant === sl.id
                          ? 'bg-amber-500 border-amber-300 text-slate-950'
                          : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white'
                      }`}
                    >
                      {sl.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-2 rounded-lg bg-slate-950 border border-slate-800 space-y-1">
                <div className="text-[10px] font-mono font-bold uppercase text-slate-400">
                  Right-Hand Blocking Pillar:
                </div>
                <div className="grid grid-cols-3 gap-1 font-mono text-[10px]">
                  {(
                    [
                      { id: 'palm', label: 'Palm Block' },
                      { id: 'pick', label: 'Pick Block' },
                      { id: 'trailing_finger', label: 'Trailing Finger' }
                    ] as const
                  ).map(bl => (
                    <button
                      key={bl.id}
                      type="button"
                      data-testid={`blocking-btn-${bl.id}`}
                      onClick={() =>
                        setUserMechState(prev => ({ ...prev, blockingMethod: bl.id }))
                      }
                      className={`py-1 px-1.5 rounded border font-bold cursor-pointer ${
                        userMechState.blockingMethod === bl.id
                          ? 'bg-emerald-600 border-emerald-300 text-white'
                          : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white'
                      }`}
                    >
                      {bl.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 3. COPEDENT ACTUATORS (PEDALS WITH 0.5 HALF-PEDAL SUPPORT & KNEE LEVERS) */}
            <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                <span className="font-bold uppercase text-sky-400">
                  2. Copedent Pedals (Click 1x = Full 1.0 • Click 2x = Half-Pedal 0.5) &amp; Knee Levers:
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setUserMechState(prev => ({ ...prev, activePedals: [], activeLevers: [] }))
                  }
                  className="text-slate-400 hover:text-white underline cursor-pointer"
                >
                  Release All (Open)
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 font-mono">
                {pedalMechs.map(pId => {
                  const entry = userMechState.activePedals.find(p => p.id === pId);
                  return (
                    <button
                      key={pId}
                      type="button"
                      data-testid={`console-pedal-${pId}`}
                      onClick={() => togglePedalWithHalfSupport(pId)}
                      className={`px-2.5 py-1 rounded-lg border text-xs font-extrabold transition-colors cursor-pointer ${
                        entry?.depression === 1.0
                          ? 'bg-emerald-600 border-emerald-300 text-white shadow'
                          : entry?.depression === 0.5
                          ? 'bg-amber-500 border-amber-300 text-slate-950 shadow'
                          : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
                      }`}
                    >
                      Pedal {pId} {entry ? (entry.depression === 0.5 ? '(½ 0.5)' : '(1.0)') : ''}
                    </button>
                  );
                })}
                {leverMechs.map(lId => {
                  const active = userMechState.activeLevers.includes(lId);
                  return (
                    <button
                      key={lId}
                      type="button"
                      data-testid={`console-lever-${lId}`}
                      onClick={() => toggleKneeLever(lId)}
                      className={`px-2.5 py-1 rounded-lg border text-xs font-extrabold transition-colors cursor-pointer ${
                        active
                          ? 'bg-sky-600 border-sky-300 text-white shadow'
                          : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
                      }`}
                    >
                      {lId.replace('_Half', ' ½').replace('_Full', '')}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4. STRING GRIP SELECTOR (STRINGS 1..10/12) */}
            <div className="space-y-1">
              <div className="text-[10.5px] font-mono font-bold text-slate-300">
                3. Active String Grip Selection (Strings 1–{psg.notes.length}):
              </div>
              <div className="grid grid-cols-5 sm:grid-cols-10 gap-1 font-mono">
                {Array.from({ length: psg.notes.length }, (_, idx) => {
                  const sNum = idx + 1;
                  const active = userMechState.activeStrings.includes(sNum);
                  return (
                    <button
                      key={sNum}
                      type="button"
                      data-testid={`console-string-${sNum}`}
                      onClick={() => toggleActiveString(sNum)}
                      className={`py-1.5 rounded-lg border text-[11px] font-extrabold transition-colors cursor-pointer ${
                        active
                          ? 'bg-indigo-600 border-indigo-300 text-white shadow'
                          : 'bg-slate-950 hover:bg-slate-800 border-slate-800 text-slate-400'
                      }`}
                    >
                      S{sNum}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 5. CONTEXTUAL TENSION-ORDERED SCALE BOARD (P1) OR BOOK-CLOSED NNS BOARD (P3) */}
            {activePillar === 'p1_interminable_ear' && (
              <div
                data-testid="p1-tension-board"
                className="p-2.5 rounded-xl bg-slate-950 border border-emerald-500/40 space-y-1.5 font-mono"
              >
                <div className="text-[10px] font-extrabold uppercase text-emerald-400">
                  Tension-Ordered Scale-Degree Selector (1 → 5 → 3 → 7 → 11 → 9 → 13):
                </div>
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5">
                  {INTERMINABLE_TENSION_HIERARCHY.map(t => (
                    <button
                      key={t.degree}
                      type="button"
                      data-testid={`tension-deg-${t.degree}`}
                      onClick={() => setSelectedScaleDegree(t.degree)}
                      className={`p-1.5 rounded-lg border text-left text-[10.5px] font-bold cursor-pointer ${
                        selectedScaleDegree === t.degree
                          ? 'bg-emerald-600 border-emerald-300 text-white shadow'
                          : 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-slate-200'
                      }`}
                    >
                      <div className="text-amber-300 font-extrabold">Deg {t.degree}</div>
                      <div className="text-[9.5px] text-slate-400 truncate">{t.tensionLabel}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {activePillar === 'p3_nns_chunks' && currentPrompt.nnsChunkOptions && (
              <div
                data-testid="p3-nns-chunk-board"
                className="p-2.5 rounded-xl bg-slate-950 border border-purple-500/40 space-y-1.5 font-mono"
              >
                <div className="text-[10px] font-extrabold uppercase text-purple-300">
                  Step 1: Select "Book-Closed" Nashville Number Functional Chunk:
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {currentPrompt.nnsChunkOptions.map((opt, idx) => (
                    <button
                      key={opt}
                      type="button"
                      data-testid={`nns-chunk-opt-${idx}`}
                      onClick={() => setSelectedNnsChunk(opt)}
                      className={`p-2 rounded-lg border text-left text-[11px] font-bold cursor-pointer ${
                        selectedNnsChunk === opt
                          ? 'bg-purple-600 border-purple-300 text-white shadow'
                          : 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-slate-200'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Primary Console Action Strip */}
          <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 font-mono">
            {inputModality === 'unmonitored_steel' ? (
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  data-testid="self-grade-pass-btn"
                  onClick={() => handleVerifySubmission(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-extrabold text-white shadow cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Clean Execution (Pass &amp; Log)</span>
                </button>
                <button
                  type="button"
                  data-testid="self-grade-work-btn"
                  onClick={() => handleVerifySubmission(false)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-xs font-extrabold text-white shadow cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Needs Woodshed Work</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                data-testid="verify-console-solution-btn"
                onClick={() => handleVerifySubmission()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-extrabold text-white shadow-lg cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Verify Console &amp; Schema Solution</span>
              </button>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                data-testid="open-self-critique-diary-btn"
                onClick={handleOpenDiaryExporter}
                className="px-3 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-xs font-bold text-amber-300 cursor-pointer"
              >
                📓 Self-Critique &amp; Deacon Diary
              </button>
              <button
                type="button"
                data-testid="next-procedural-prompt-btn"
                onClick={handleAdvanceNextPrompt}
                className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-xs font-extrabold text-white shadow cursor-pointer"
              >
                <span>Next Prompt [Space]</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* =================================================================== */}
      {/* ZONE 3: FIXED BOTTOM DOCK (80px) — 3-VOICE TRANSPORT & DRONE        */}
      {/* =================================================================== */}
      <footer
        data-testid="cockpit-bottom-dock"
        className="h-20 shrink-0 px-4 bg-slate-900/95 border-t border-slate-800 flex items-center justify-between gap-3 overflow-x-auto font-mono text-xs"
      >
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="toggle-3voice-backing-btn"
            onClick={handleToggleBackingLoop}
            className={`px-3.5 py-2 rounded-xl font-extrabold flex items-center gap-1.5 shadow cursor-pointer ${
              isBackingLooping
                ? 'bg-rose-600 hover:bg-rose-500 text-white'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white'
            }`}
          >
            {isBackingLooping ? (
              <>
                <Square className="w-3.5 h-3.5" />
                <span>Stop 3-Voice Ground</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                <span>Loop 3-Voice Ground ({currentPrompt.accompaniment.style.replace(/_/g, ' ')})</span>
              </>
            )}
          </button>

          <button
            type="button"
            data-testid="toggle-tonic-drone-btn"
            onClick={handleToggleDrone}
            className={`px-3 py-2 rounded-xl border font-bold cursor-pointer ${
              isDroneActive
                ? 'bg-amber-500 text-slate-950 border-amber-300 shadow'
                : 'bg-slate-950 hover:bg-slate-800 border-slate-700 text-amber-300'
            }`}
          >
            🔔 Tonic Drone ({keyCenter}): {isDroneActive ? 'ON' : 'OFF'}
          </button>

          <button
            type="button"
            data-testid="replay-prompt-call-btn"
            onClick={() => playPromptCallAudio(currentPrompt)}
            className="px-3 py-2 rounded-xl bg-sky-950 hover:bg-sky-900 border border-sky-500/50 text-sky-200 font-bold cursor-pointer"
          >
            🔊 Play Prompt Call
          </button>
        </div>

        {/* Tempo Fluency Slider (Benchmark: 120 BPM) & 4th-Bar Drop-Out Toggle */}
        <div className="flex items-center gap-4 shrink-0">
          <div className="flex items-center gap-2">
            <label htmlFor="v2-tempo-slider" className="text-slate-400 font-bold">
              Tempo: <strong className="text-emerald-400">{tempoBpm} BPM</strong>
            </label>
            <input
              id="v2-tempo-slider"
              type="range"
              min={60}
              max={180}
              value={tempoBpm}
              onChange={e => setTempoBpm(parseInt(e.target.value, 10))}
              className="w-28 accent-emerald-500 cursor-pointer"
            />
          </div>

          <label className="hidden md:inline-flex items-center gap-1.5 text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={dropOutEveryFourthBar}
              onChange={e => setDropOutEveryFourthBar(e.target.checked)}
            />
            <span>4th-Bar Time Drop-Out</span>
          </label>
        </div>
      </footer>

      {/* =================================================================== */}
      {/* SLIDE-OVER EXPLANATION HUD DRAWER (NEVER PUSHES DOM ELEMENTS DOWN)  */}
      {/* =================================================================== */}
      {explanationDrawerOpen && (
        <aside
          data-testid="explanation-hud-drawer"
          aria-label="Pedagogical Explanation and Fretboard Math HUD"
          className="absolute inset-y-16 right-0 w-full max-w-md bg-slate-950/98 border-l-2 border-emerald-500/60 p-5 z-30 shadow-2xl flex flex-col justify-between overflow-y-auto studio-scroll"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <span className="text-xs font-mono font-extrabold uppercase text-emerald-400">
                Fretboard Math &amp; Voice-Leading HUD
              </span>
              <button
                type="button"
                aria-label="Close Explanation HUD"
                onClick={() => setExplanationDrawerOpen(false)}
                className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-bold text-white">
                {currentPrompt.explanation.title}
              </h3>
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-200 space-y-1">
                <div className="text-[10px] font-mono font-bold uppercase text-sky-400">
                  Fretboard Math Breakdown:
                </div>
                <p>{currentPrompt.explanation.fretboardMathBreakdown}</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-200 space-y-1">
                <div className="text-[10px] font-mono font-bold uppercase text-amber-400">
                  Guide-Tone &amp; Voice-Leading Notes:
                </div>
                <p>{currentPrompt.explanation.voiceLeadingNotes}</p>
              </div>
              {currentPrompt.explanation.historicalContext && (
                <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300 space-y-1">
                  <div className="text-[10px] font-mono font-bold uppercase text-purple-400">
                    Historical &amp; Stylistic Reference:
                  </div>
                  <p>{currentPrompt.explanation.historicalContext}</p>
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setExplanationDrawerOpen(false)}
            className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-mono font-extrabold text-white cursor-pointer"
          >
            Close HUD Drawer
          </button>
        </aside>
      )}

      {/* =================================================================== */}
      {/* SLIDE-OVER PHASE 3 SELF-CRITIQUE & DEACON HOLLOWAY DIARY EXPORTER   */}
      {/* =================================================================== */}
      {diaryDrawerOpen && (
        <aside
          data-testid="deacon-diary-drawer"
          aria-label="Listening From Afar Self-Critique and Deacon Holloway Woodshed Diary Exporter"
          className="absolute inset-y-16 right-0 w-full max-w-xl bg-slate-950/98 border-l-2 border-amber-500/70 p-5 z-30 shadow-2xl flex flex-col justify-between gap-4 overflow-y-auto studio-scroll"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <span className="text-[10px] font-mono font-extrabold uppercase text-amber-400">
                  Phase 3 • "Listening From Afar" &amp; Turnover Archive
                </span>
                <h3 className="text-sm font-extrabold text-white">
                  Self-Critique Rubric &amp; Deacon Holloway (v9.1) Woodshed Diary
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close Woodshed Diary Drawer"
                data-testid="close-diary-drawer-btn"
                onClick={() => setDiaryDrawerOpen(false)}
                className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 3-Pillar Self-Assessment Rubric */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono text-xs">
              {(
                [
                  { key: 'intonationRating', label: 'Bar & ½-Pedal Intonation' },
                  { key: 'blockingCleanlinessRating', label: 'Palm/Pick Blocking' },
                  { key: 'timeFeelAndSpaceRating', label: 'Time-Feel & Space' }
                ] as const
              ).map(item => (
                <div
                  key={item.key}
                  className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1"
                >
                  <div className="text-[10px] text-slate-400 font-bold">{item.label}</div>
                  <div className="flex items-center gap-1">
                    {([1, 2, 3, 4, 5] as const).map(val => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => {
                          const nextCritique = { ...selfCritiqueLog, [item.key]: val };
                          setSelfCritiqueLog(nextCritique);
                          const md = generateWoodshedDiaryMarkdown({
                            sessionState: {
                              sessionId: `woodshed_${activeTuning}`,
                              activeTuning,
                              inputModality,
                              sessionPhase: phaseInfo.phase,
                              targetDurationMinutes,
                              elapsedActiveSeconds,
                              fatigueWarningTriggered: phaseInfo.fatigueWarningTriggered,
                              currentPrompt,
                              sightReadingHashesUsedToday,
                              sightReadingTakesByHash,
                              selfCritiqueLog: nextCritique
                            },
                            masteryNodes,
                            sessionHistoryLogs
                          });
                          setExportedMarkdown(md);
                        }}
                        className={`w-6 h-6 rounded text-xs font-extrabold cursor-pointer ${
                          selfCritiqueLog[item.key] >= val
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-slate-800 text-slate-500'
                        }`}
                      >
                        {val}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-1 font-mono text-xs">
              <label htmlFor="woodshed-working-notes" className="text-slate-300 font-bold">
                Working Notes for Weekly Check-In:
              </label>
              <textarea
                id="woodshed-working-notes"
                rows={2}
                value={selfCritiqueLog.workingNotes}
                onChange={e => {
                  const nextCritique = { ...selfCritiqueLog, workingNotes: e.target.value };
                  setSelfCritiqueLog(nextCritique);
                  const md = generateWoodshedDiaryMarkdown({
                    sessionState: {
                      sessionId: `woodshed_${activeTuning}`,
                      activeTuning,
                      inputModality,
                      sessionPhase: phaseInfo.phase,
                      targetDurationMinutes,
                      elapsedActiveSeconds,
                      fatigueWarningTriggered: phaseInfo.fatigueWarningTriggered,
                      currentPrompt,
                      sightReadingHashesUsedToday,
                      sightReadingTakesByHash,
                      selfCritiqueLog: nextCritique
                    },
                    masteryNodes,
                    sessionHistoryLogs
                  });
                  setExportedMarkdown(md);
                }}
                className="w-full p-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs"
              />
            </div>

            {/* Markdown Preview Box */}
            <div className="space-y-1 font-mono">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-emerald-400">
                  Deacon Holloway (v9.1) Weekly Woodshed Check-In Markdown:
                </span>
                <button
                  type="button"
                  data-testid="copy-woodshed-markdown-btn"
                  onClick={() => {
                    navigator.clipboard?.writeText(exportedMarkdown).catch(() => {});
                    setCopiedDiaryBanner(true);
                    setTimeout(() => setCopiedDiaryBanner(false), 2000);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold cursor-pointer"
                >
                  {copiedDiaryBanner ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Copied Markdown!</span>
                    </>
                  ) : (
                    <span>📋 Copy Woodshed Diary Markdown</span>
                  )}
                </button>
              </div>
              <pre
                data-testid="woodshed-diary-markdown-preview"
                className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-[10.5px] text-slate-200 whitespace-pre-wrap max-h-56 overflow-y-auto studio-scroll"
              >
                {exportedMarkdown}
              </pre>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setDiaryDrawerOpen(false)}
            className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-mono font-bold text-white cursor-pointer"
          >
            Return to Woodshed Cockpit
          </button>
        </aside>
      )}
    </section>
  );
};
