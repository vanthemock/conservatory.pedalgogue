import React from 'react';
import { RightHandExercise } from '../../types/pedalSteel';
import {
  PedalSteelGuitar,
  RH_PRESET_4STR,
  RH_PRESET_5STR_4F,
  RH_PRESET_5STR_3F,
  transposeRhExerciseToGroup
} from '../../utils/musicTheory';
import {
  ModularSection,
  useModuleLayout,
  ModuleLayoutConfig
} from '../ModularSection';
import { soundEngine } from '../../services/soundEngine';
import { useStudioActionRegistry } from '../../contexts/StudioContexts';

const DEFAULT_PICKING_LAYOUT: ModuleLayoutConfig[] = [
  { id: 'workout_config', title: 'Right-Hand Picking Workout Configuration & Gallery Switcher', defaultCollapsed: false },
  { id: 'active_drill_stage', title: 'Active Picking Permutation Stage & Metronome Transport', defaultCollapsed: false }
];

interface PickingDrillsViewProps {
  psg: PedalSteelGuitar;
  highlightedFret: number;
  theme: 'light' | 'dark';
  onAuditionExercise: (ex: RightHandExercise, bpm?: number, subdivision?: 'quarter' | 'eighth' | 'triplet' | 'sixteenth') => void;
  onStampExerciseToTab: (ex: RightHandExercise) => void;
  onStampExerciseToChart?: (ex: RightHandExercise) => void;
  onPlayMetronomeTick: () => void;
}

export const PickingDrillsView: React.FC<PickingDrillsViewProps> = ({
  psg,
  highlightedFret,
  theme,
  onAuditionExercise,
  onStampExerciseToTab,
  onStampExerciseToChart,
  onPlayMetronomeTick
}) => {
  const actionRegistry = useStudioActionRegistry();
  const [view, setView] = React.useState<'setup' | 'gallery'>('setup');
  const [mode, setMode] = React.useState<string>('seq4');
  const [stringGroup, setStringGroup] = React.useState<string>('8,7,6,5');
  const [queuedStringGroup, setQueuedStringGroup] = React.useState<string | null>(null);
  const [totalMins, setTotalMins] = React.useState<number>(6);
  const [numDrills, setNumDrills] = React.useState<number>(12);
  const [multiPerm, setMultiPerm] = React.useState<boolean>(false);
  const [autoAudition, setAutoAudition] = React.useState<boolean>(false);
  const [metronome, setMetronome] = React.useState<boolean>(false);
  const [metronomeSubdivision, setMetronomeSubdivision] = React.useState<'quarter' | 'eighth' | 'triplet' | 'sixteenth'>('quarter');
  const [bpm, setBpm] = React.useState<number>(100);
  const [gallerySet, setGallerySet] = React.useState<string>('4str');
  const [customPlaylist, setCustomPlaylist] = React.useState<RightHandExercise[]>([]);

  const [workoutList, setWorkoutList] = React.useState<RightHandExercise[]>([]);
  const [currentIdx, setCurrentIdx] = React.useState<number>(0);
  const [remainingSec, setRemainingSec] = React.useState<number>(30);
  const [isRunning, setIsRunning] = React.useState<boolean>(false);
  const [isPaused, setIsPaused] = React.useState<boolean>(false);
  const [isMobileSetupOpen, setIsMobileSetupOpen] = React.useState<boolean>(
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [isMaximizedSheet, setIsMaximizedSheet] = React.useState<boolean>(false);
  const layout = useModuleLayout('pedalgogue_layout_picking_v1', DEFAULT_PICKING_LAYOUT);

  const timePerDrillSec = Math.max(5, Math.round((totalMins * 60) / numDrills));

  const generatePoolForGroup = React.useCallback(
    (targetGroup: string): RightHandExercise[] => {
      let pool: RightHandExercise[] = [];
      const is5 = mode.includes('5');

      if (mode === 'custom' && customPlaylist.length > 0) {
        pool = customPlaylist.map(ex => transposeRhExerciseToGroup(ex, targetGroup, ex.permutation.length));
      } else if (mode === 'seq4' || mode === 'shuf4') {
        pool = RH_PRESET_4STR.map(ex => transposeRhExerciseToGroup(ex, targetGroup, 4));
      } else if (mode === 'seq5' || mode === 'shuf5') {
        pool = RH_PRESET_5STR_4F.map(ex => transposeRhExerciseToGroup(ex, targetGroup, 5));
      } else if (mode === 'seq5_3f' || mode === 'shuf5_3f') {
        pool = RH_PRESET_5STR_3F.map(ex => transposeRhExerciseToGroup(ex, targetGroup, 5));
      } else if (mode === 'rand4' || mode === 'rand5') {
        const base = is5 ? RH_PRESET_5STR_4F : RH_PRESET_4STR;
        for (let i = 0; i < numDrills; i++) {
          const pick = base[Math.floor(Math.random() * base.length)];
          pool.push({
            ...transposeRhExerciseToGroup(pick, targetGroup, is5 ? 5 : 4),
            exerciseNumber: i + 1,
            isRandom: true
          });
        }
      }

      if (mode.startsWith('shuf')) {
        pool.sort(() => Math.random() - 0.5);
      }
      if (!pool.length) pool = [...RH_PRESET_4STR];

      const out: RightHandExercise[] = [];
      while (out.length < numDrills) {
        out.push(...pool);
      }
      return out.slice(0, numDrills);
    },
    [mode, numDrills, customPlaylist]
  );

  const buildList = React.useCallback(() => {
    const list = generatePoolForGroup(stringGroup);
    setWorkoutList(list);
    setCurrentIdx(0);
    setRemainingSec(timePerDrillSec);
  }, [generatePoolForGroup, stringGroup, timePerDrillSec]);

  React.useEffect(() => {
    if (!isRunning) {
      buildList();
    }
  }, [buildList, isRunning]);

  // Metronome Timer with Subdivision Support (Quarter = 1, Eighth = 2, Triplet = 3, Sixteenth = 4)
  React.useEffect(() => {
    if (!isRunning || isPaused || !metronome) return;
    const subMult =
      metronomeSubdivision === 'sixteenth'
        ? 4
        : metronomeSubdivision === 'triplet'
        ? 3
        : metronomeSubdivision === 'eighth'
        ? 2
        : 1;
    const beatMs = (60 / Math.max(40, Math.min(240, bpm))) * 1000;
    const intervalMs = Math.max(45, Math.round(beatMs / subMult));
    let subStep = 0;
    let beatStep = 0;
    const metTimer = setInterval(() => {
      if (subStep === 0) {
        if (beatStep === 0) {
          soundEngine.playMetronomeSubdivisionClick('downbeat');
        } else {
          onPlayMetronomeTick();
        }
        beatStep = (beatStep + 1) % 4;
      } else {
        soundEngine.playMetronomeSubdivisionClick('subdivision');
      }
      subStep = (subStep + 1) % subMult;
    }, intervalMs);
    return () => clearInterval(metTimer);
  }, [isRunning, isPaused, metronome, metronomeSubdivision, bpm, onPlayMetronomeTick]);

  // Drill Countdown Timer (Applies queuedStringGroup at the start of the next cycle)
  React.useEffect(() => {
    if (!isRunning || isPaused) return;
    const timer = setInterval(() => {
      setRemainingSec(prev => {
        if (prev <= 1) {
          const step = multiPerm ? 2 : 1;
          let activeList = workoutList;
          if (queuedStringGroup) {
            setStringGroup(queuedStringGroup);
            activeList = workoutList.map(ex =>
              transposeRhExerciseToGroup(ex, queuedStringGroup, ex.permutation.length)
            );
            setWorkoutList(activeList);
            setQueuedStringGroup(null);
          }
          setCurrentIdx(ci => {
            if (ci + step < activeList.length) {
              if (autoAudition && activeList[ci + step]) {
                onAuditionExercise(activeList[ci + step], bpm, metronomeSubdivision);
              }
              return ci + step;
            } else {
              setIsRunning(false);
              return 0;
            }
          });
          return timePerDrillSec;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isRunning, isPaused, multiPerm, workoutList, queuedStringGroup, timePerDrillSec, autoAudition, onAuditionExercise]);

  const ex1 = workoutList[currentIdx] || RH_PRESET_4STR[0];
  const ex2 = multiPerm && currentIdx + 1 < workoutList.length ? workoutList[currentIdx + 1] : null;

  React.useEffect(() => {
    actionRegistry.current.pickingDrills = {
      auditionDrill: (patternId?: number, halfSpeed?: boolean) => {
        const targetEx =
          patternId !== undefined
            ? workoutList.find(e => e.exerciseNumber === patternId) || ex1
            : ex1;
        const effBpm = halfSpeed ? Math.max(30, Math.round(bpm / 2)) : bpm;
        onAuditionExercise(targetEx, effBpm, metronomeSubdivision);
      },
      setSubdivision: (sub: 'quarter' | 'eighth' | 'triplet') => {
        setMetronomeSubdivision(sub);
      },
      reversePickingRoll: () => {
        setWorkoutList(prev => {
          const next = [...prev];
          const cur = next[currentIdx];
          if (cur) {
            next[currentIdx] = {
              ...cur,
              permutation: [...cur.permutation].reverse(),
              fingering: [...cur.fingering].reverse()
            };
          }
          return next;
        });
      },
      invertDirection: () => {
        setWorkoutList(prev => {
          const next = [...prev];
          const cur = next[currentIdx];
          if (cur) {
            next[currentIdx] = {
              ...cur,
              permutation: [...cur.permutation].reverse(),
              fingering: [...cur.fingering].reverse()
            };
          }
          return next;
        });
      },
      rotateFingerAssignment: () => {
        const order = ['T', 'I', 'M'];
        setWorkoutList(prev => {
          const next = [...prev];
          const cur = next[currentIdx];
          if (cur) {
            next[currentIdx] = {
              ...cur,
              fingering: cur.fingering.map(f => {
                const i = order.indexOf(f);
                return i >= 0 ? order[(i + 1) % order.length] : f;
              })
            };
          }
          return next;
        });
      },
      togglePracticePlaylist: (patternId?: number) => {
        const targetEx =
          patternId !== undefined
            ? workoutList.find(e => e.exerciseNumber === patternId) || ex1
            : ex1;
        setCustomPlaylist(prev => {
          const idx = prev.findIndex(
            p =>
              p.exerciseNumber === targetEx.exerciseNumber &&
              p.permutation.join(',') === targetEx.permutation.join(',')
          );
          if (idx >= 0) return prev.filter((_, i) => i !== idx);
          return [...prev, targetEx];
        });
      },
      toggleSideBySideComparison: () => {
        setMultiPerm(prev => !prev);
      },
      setPluckNodeFinger: (stepIdx: number, finger: 'T' | 'I' | 'M') => {
        setWorkoutList(prev => {
          const next = [...prev];
          const cur = next[currentIdx];
          if (cur && stepIdx >= 0 && stepIdx < cur.fingering.length) {
            const nextF = [...cur.fingering];
            nextF[stepIdx] = finger;
            next[currentIdx] = { ...cur, fingering: nextF };
          }
          return next;
        });
      },
      nudgePluckNodeString: (stepIdx: number, deltaStr: number) => {
        const maxS = psg.notes.length;
        setWorkoutList(prev => {
          const next = [...prev];
          const cur = next[currentIdx];
          if (cur && stepIdx >= 0 && stepIdx < cur.permutation.length) {
            const nextP = [...cur.permutation];
            nextP[stepIdx] = Math.max(1, Math.min(maxS, nextP[stepIdx] + deltaStr));
            next[currentIdx] = { ...cur, permutation: nextP };
          }
          return next;
        });
      },
      setBpm: (nextBpm: number) => {
        setBpm(Math.max(40, Math.min(240, Math.round(nextBpm))));
      },
      nudgeBpm: (delta: number) => {
        setBpm(prev => Math.max(40, Math.min(240, prev + delta)));
      },
      selectPattern: (patternId: string | number) => {
        const idx = workoutList.findIndex(e => String(e.exerciseNumber) === String(patternId));
        if (idx >= 0) {
          setCurrentIdx(idx);
          setRemainingSec(timePerDrillSec);
        }
      },
      startDrill: () => {
        setIsRunning(true);
        setIsPaused(false);
        setIsMobileSetupOpen(false);
        if (autoAudition) onAuditionExercise(ex1, bpm, metronomeSubdivision);
      },
      stopDrill: () => {
        setIsRunning(false);
        setIsPaused(false);
      },
      shiftStringGroup: (delta: number) => {
        const presets = ['4,3,2,1', '5,4,3,2', '6,5,4,3', '7,6,5,4', '8,7,6,5', '10,8,6,5'];
        const curIdx = presets.indexOf(queuedStringGroup || stringGroup);
        const nextIdx = Math.max(
          0,
          Math.min(presets.length - 1, (curIdx >= 0 ? curIdx : 4) + (delta < 0 ? -1 : 1))
        );
        const nextVal = presets[nextIdx];
        if (isRunning && !isPaused) {
          setQueuedStringGroup(nextVal === stringGroup ? null : nextVal);
        } else {
          setQueuedStringGroup(null);
          setStringGroup(nextVal);
        }
      },
      toggleTimer: () => {
        if (!isRunning) {
          setIsRunning(true);
          setIsPaused(false);
        } else {
          setIsPaused(p => !p);
        }
      },
      resetTimer: () => {
        setRemainingSec(timePerDrillSec);
        setIsRunning(false);
        setIsPaused(false);
      },
      setTimerMinutes: (sec: number) => {
        const s = Math.max(5, Math.round(sec));
        setRemainingSec(s);
        setTotalMins(Math.max(1, Math.round((s * numDrills) / 60)));
      },
      skipNextStep: () => {
        const step = multiPerm ? 2 : 1;
        setCurrentIdx(ci => (ci + step < workoutList.length ? ci + step : 0));
        setRemainingSec(timePerDrillSec);
      },
      startTimerSec: (sec: number) => {
        setRemainingSec(sec);
        setIsRunning(true);
        setIsPaused(false);
      },
      stampActiveDrillToTab: (patternId?: number) => {
        const targetEx =
          patternId !== undefined
            ? workoutList.find(e => e.exerciseNumber === patternId) || ex1
            : ex1;
        onStampExerciseToTab(targetEx);
      },
      exportPatternToTab: () => {
        onStampExerciseToTab(ex1);
      },
      stampActiveDrillToChart: (patternId?: number) => {
        const targetEx =
          patternId !== undefined
            ? workoutList.find(e => e.exerciseNumber === patternId) || ex1
            : ex1;
        onStampExerciseToChart?.(targetEx);
      },
      getState: () => ({
        ex1,
        ex2,
        bpm,
        metronomeSubdivision,
        multiPerm,
        remainingSec,
        timePerDrillSec,
        inPlaylist: customPlaylist.some(p => p.exerciseNumber === ex1.exerciseNumber)
      })
    };
  }, [
    actionRegistry,
    ex1,
    ex2,
    workoutList,
    currentIdx,
    bpm,
    metronomeSubdivision,
    multiPerm,
    remainingSec,
    timePerDrillSec,
    customPlaylist,
    psg,
    isRunning,
    isPaused,
    stringGroup,
    queuedStringGroup,
    numDrills,
    autoAudition
  ]);

  React.useEffect(
    () => () => {
      actionRegistry.current.pickingDrills = undefined;
    },
    [actionRegistry]
  );

  const renderSvgStaff = (ex: RightHandExercise, compact = false) => {
    const numStrings = psg.notes.length;
    const notesAtFret = psg.getNotesAt(highlightedFret);
    const isLight = theme === 'light';
    const colW = compact ? 34 : 46;
    const startX = compact ? 30 : 40;
    const startY = compact ? 13 : 18;
    const lineGap = compact ? 13 : 16;
    const width = startX + (ex.permutation.length + 0.5) * colW;
    const height = startY + (numStrings - 1) * lineGap + (compact ? 18 : 26);
    const activeSet = new Set(ex.permutation);

    return (
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto mx-auto rounded-lg bg-slate-900 border border-slate-800"
        style={{
          maxWidth: compact ? `${Math.round(width * 1.05)}px` : `${Math.round(width * 1.25)}px`,
          maxHeight: compact ? '155px' : '235px'
        }}
      >
        {Array.from({ length: numStrings }, (_, i) => {
          const sNum = i + 1;
          const y = startY + i * lineGap;
          const isActive = activeSet.has(sNum);
          return (
            <React.Fragment key={i}>
              <line
                x1={startX - 6}
                y1={y}
                x2={width - 10}
                y2={y}
                stroke={isActive ? (isLight ? '#4a3b2c' : '#d6c5a5') : (isLight ? '#d5c4a8' : '#3d3024')}
                strokeWidth={isActive ? 1.7 : 0.9}
              />
              <text
                x={startX - 18}
                y={y + 4}
                fill={isActive ? (isLight ? '#0f766e' : '#2dd4bf') : (isLight ? '#785f47' : '#8c7a68')}
                fontSize={compact ? '9' : '11'}
                fontFamily="monospace"
                fontWeight={isActive ? 'bold' : 'normal'}
                textAnchor="middle"
              >
                S{sNum}
              </text>
            </React.Fragment>
          );
        })}

        {ex.permutation.map((sNum, idx) => {
          const x = startX + (idx + 0.5) * colW;
          const y = startY + (sNum - 1) * lineGap;
          const cellD = notesAtFret[sNum - 1];
          const noteName = cellD?.note ? cellD.note.getName() : `Fr ${highlightedFret}`;
          const finger = ex.fingering?.[idx] || '';
          const boxW = compact ? 24 : 31;
          const boxH = compact ? 13 : 16;

          return (
            <g
              key={idx}
              className="drill-pluck-node cursor-pointer"
              data-testid={`drill-pluck-node-${idx}`}
              data-drill-pluck-step={idx + 1}
              data-step-idx={idx}
              data-string-num={sNum}
              data-finger={finger || 'T'}
              data-note-name={noteName}
            >
              <rect
                x={x - boxW / 2}
                y={y - boxH / 2}
                width={boxW}
                height={boxH}
                rx={3.5}
                fill={isLight ? '#fffdf9' : '#14100d'}
                stroke="#ea580c"
                strokeWidth={1.4}
              />
              <text
                x={x}
                y={y + 4}
                fill={isLight ? '#1f1710' : '#f7f0e4'}
                fontSize={compact ? '9.5' : '11.5'}
                fontFamily="monospace"
                fontWeight="bold"
                textAnchor="middle"
              >
                {noteName}
              </text>
              {finger && (
                <text
                  x={x}
                  y={y + (compact ? 14.5 : 18)}
                  fill={isLight ? '#c2410c' : '#fb923c'}
                  fontSize={compact ? '10' : '12.5'}
                  fontFamily="monospace"
                  fontWeight="900"
                  textAnchor="middle"
                >
                  {finger}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    );
  };

  const gallerySource =
    gallerySet === '5str4f'
      ? RH_PRESET_5STR_4F
      : gallerySet === '5str3f'
      ? RH_PRESET_5STR_3F
      : RH_PRESET_4STR;

  return (
    <div className="space-y-3">
      <div className="console-unit p-3 sm:p-4 space-y-3 sm:space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-800">
        <div className="flex items-center gap-2 flex-wrap">
          <h2 className="text-base font-console font-bold text-white">
            Picking Drills
          </h2>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span
            data-testid="picking-custom-playlist-chip"
            title="Click + on any permutation card in Gallery to build a custom workout playlist"
            onClick={() => setView('gallery')}
            className={`px-2.5 py-0.5 rounded-full text-xs font-mono tabular-nums border cursor-pointer transition-colors ${
              customPlaylist.length === 0
                ? 'bg-slate-900/90 border-dashed border-slate-700 text-slate-400 hover:border-amber-500/60 hover:text-amber-300'
                : 'bg-amber-950/60 border-amber-500/60 text-amber-300 font-bold'
            }`}
          >
            Playlist: {customPlaylist.length}
          </span>
          {view === 'setup' && (
            <button
              type="button"
              data-testid="picking-drill-setup-toggle-btn"
              onClick={() => setIsMobileSetupOpen(prev => !prev)}
              className={`px-2.5 py-1 rounded-md border text-xs font-mono font-bold cursor-pointer transition-colors ${
                isMobileSetupOpen
                  ? 'bg-sky-600/25 border-sky-400 text-sky-200'
                  : 'bg-slate-900 border-slate-700 text-sky-300 hover:text-white'
              }`}
            >
              ⚙ Drill Setup ({mode.includes('5') ? '5-Str' : '4-Str'} · S{(queuedStringGroup || stringGroup).replace(/,/g, '·')} · {bpm} BPM) {isMobileSetupOpen ? '▴' : '▾'}
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex rounded-sm bg-slate-950 p-0.5 border border-slate-700 text-xs font-mono">
            <button
              type="button"
              onClick={() => setView('setup')}
              title="Active Workout & Drills: Run timed right-hand picking permutation workouts with metronome and auto-advance"
              className={`px-3 py-1 rounded-sm font-bold cursor-pointer ${
                view === 'setup' ? 'bg-orange-600 text-white shadow' : 'text-slate-300 hover:text-white'
              }`}
            >
              Workout
            </button>
            <button
              type="button"
              onClick={() => setView('gallery')}
              title="Permutation Gallery: Browse all 24 4-string and 120 5-string picking patterns to build a custom playlist"
              className={`px-3 py-1 rounded-sm font-bold cursor-pointer ${
                view === 'gallery' ? 'bg-orange-600 text-white shadow' : 'text-slate-300 hover:text-white'
              }`}
            >
              Gallery
            </button>
          </div>
        </div>
      </div>

      {view === 'gallery' ? (
        /* Permutation Gallery */
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold text-slate-300">Browse Set:</span>
              <select
                value={gallerySet}
                onChange={e => setGallerySet(e.target.value)}
                title="Choose which permutation library to browse in the gallery"
                className="p-1.5 rounded bg-slate-800 border border-slate-700 text-white font-semibold"
              >
                <option value="4str">4-String Permutations (1–24)</option>
                <option value="5str4f">5-String 4-Finger (1–120)</option>
                <option value="5str3f">5-String 3-Finger (1–120)</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCustomPlaylist([])}
                title="Remove all exercises from your custom playlist"
                className="px-2.5 py-1 rounded bg-red-950/60 hover:bg-red-900/60 border border-red-700/50 text-red-200 font-bold cursor-pointer"
              >
                Clear Playlist
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!customPlaylist.length) return;
                  setMode('custom');
                  setView('setup');
                }}
                disabled={!customPlaylist.length}
                title="Start a workout using your selected custom playlist permutations"
                className="px-3 py-1 rounded bg-orange-600 hover:bg-orange-500 disabled:opacity-40 text-white font-extrabold cursor-pointer"
              >
                Launch Playlist Workout →
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2 sm:gap-3 max-h-[34rem] overflow-y-auto studio-scroll p-1">
            {gallerySource.map(rawEx => {
              const ex = transposeRhExerciseToGroup(rawEx, stringGroup, rawEx.permutation.length);
              const isSelected = customPlaylist.some(
                p => p.exerciseNumber === ex.exerciseNumber && p.permutation.join(',') === ex.permutation.join(',')
              );

              return (
                <div
                  key={`${ex.exerciseNumber}-${ex.permutation.join('-')}`}
                  data-testid={`picking-gallery-card-${ex.exerciseNumber}`}
                  data-pattern-id={ex.exerciseNumber}
                  data-fingering={ex.fingering.join(' · ')}
                  data-string-group={ex.permutation.map(n => `S${n}`).join('·')}
                  data-bpm={bpm}
                  onClick={() => {
                    const idx = customPlaylist.findIndex(
                      p => p.exerciseNumber === ex.exerciseNumber && p.permutation.join(',') === ex.permutation.join(',')
                    );
                    if (idx >= 0) {
                      setCustomPlaylist(customPlaylist.filter((_, i) => i !== idx));
                    } else {
                      setCustomPlaylist([...customPlaylist, ex]);
                    }
                  }}
                  title={`Permutation #${ex.exerciseNumber} (${ex.fingering.join('·')}) — Click card to toggle in Custom Playlist`}
                  className={`drill-gallery-card picking-drill-card p-2.5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                    isSelected ? 'bg-orange-950/30 border-orange-500 shadow-lg' : 'bg-slate-950 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-extrabold text-orange-300">Perm #{ex.exerciseNumber}</span>
                    <span className="font-mono text-[11px] text-slate-400">{ex.fingering.join('·')}</span>
                  </div>
                  {renderSvgStaff(ex, true)}
                  <div className="flex items-center justify-between pt-1 border-t border-slate-800/80 text-[10px] font-mono">
                    <span className={isSelected ? 'text-orange-400 font-bold' : 'text-slate-500'}>
                      {isSelected ? '✓ IN PLAYLIST' : '+ ADD TO PLAYLIST'}
                    </span>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          onAuditionExercise(ex, bpm, metronomeSubdivision);
                        }}
                        title="Audition this right-hand picking pattern at your active fret"
                        className="px-2 py-0.5 rounded-sm bg-slate-800 hover:bg-emerald-600 text-white font-bold cursor-pointer"
                      >
                        HEAR
                      </button>
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          onStampExerciseToTab(ex);
                        }}
                        title="Stamp this picking permutation into the Tab Writer"
                        className="px-2 py-0.5 rounded-sm bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold cursor-pointer"
                      >
                        +TAB
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* Workout & Drills View */
        <div className="space-y-4">
          {!isMaximizedSheet && isMobileSetupOpen && (
          <div
            data-testid="picking-drill-setup-drawer"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs"
          >
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Pattern Set:</label>
              <select
                value={mode}
                onChange={e => setMode(e.target.value)}
                title="Select the permutation sequence or random generator for your picking workout"
                className="w-full p-1.5 rounded bg-slate-800 border border-slate-700 text-white font-semibold"
              >
                <option value="seq4">Sequential 4-String (1–24)</option>
                <option value="shuf4">Shuffled 4-String (1–24)</option>
                <option value="seq5">Sequential 5-String 4-Finger (1–120)</option>
                <option value="shuf5">Shuffled 5-String 4-Finger (1–120)</option>
                <option value="seq5_3f">Sequential 5-String 3-Finger (1–120)</option>
                <option value="shuf5_3f">Shuffled 5-String 3-Finger (1–120)</option>
                <option value="rand4">Random Generator (4-String)</option>
                <option value="rand5">Random Generator (5-String)</option>
                <option value="custom" disabled={!customPlaylist.length}>
                  Custom Gallery Playlist ({customPlaylist.length})
                </option>
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-[10px] font-bold uppercase text-slate-400">Strings:</label>
                {queuedStringGroup && (
                  <span
                    data-testid="picking-queued-group-badge"
                    className="text-[10px] font-mono font-bold text-amber-300 bg-amber-950/60 border border-amber-500/40 px-1.5 py-0.5 rounded"
                  >
                    Queued for next cycle: {queuedStringGroup}
                  </span>
                )}
              </div>
              <select
                data-testid="picking-string-group-select"
                value={queuedStringGroup || stringGroup}
                onChange={e => {
                  const val = e.target.value;
                  if (isRunning && !isPaused) {
                    setQueuedStringGroup(val === stringGroup ? null : val);
                  } else {
                    setQueuedStringGroup(null);
                    setStringGroup(val);
                  }
                }}
                title="Choose which strings on your active neck are targeted by the picking drill (queues for the next bar/cycle while timer is running)"
                className="w-full p-1.5 rounded bg-slate-800 border border-slate-700 text-white font-mono"
              >
                <option value="8,7,6,5">Strings 8·7·6·5 (Core Grips)</option>
                <option value="7,6,5,4">Strings 7·6·5·4</option>
                <option value="6,5,4,3">Strings 6·5·4·3 (Upper Country/Swing)</option>
                <option value="5,4,3,2">Strings 5·4·3·2</option>
                <option value="4,3,2,1">Strings 4·3·2·1 (High Register)</option>
                <option value="10,8,6,5">Strings 10·8·6·5 (Wide Grip)</option>
                <option value="9,8,7,6,5">5-Str: 9·8·7·6·5</option>
                <option value="8,7,6,5,4">5-Str: 8·7·6·5·4</option>
                <option value="6,5,4,3,2">5-Str: 6·5·4·3·2</option>
                <option value="random">Random Group Each Drill</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Total Mins</label>
                <input
                  type="number"
                  min="1"
                  max="60"
                  value={totalMins}
                  onChange={e => setTotalMins(Math.max(1, parseInt(e.target.value, 10) || 6))}
                  title="Total workout duration in minutes (divided evenly across all drills)"
                  className="w-full p-1.5 rounded bg-slate-800 border border-slate-700 text-white font-mono text-center"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1"># Drills</label>
                <input
                  type="number"
                  min="1"
                  max="120"
                  value={numDrills}
                  onChange={e => setNumDrills(Math.max(1, parseInt(e.target.value, 10) || 12))}
                  title="Number of permutation drills in this workout session"
                  className="w-full p-1.5 rounded bg-slate-800 border border-slate-700 text-white font-mono text-center"
                />
              </div>
            </div>

            <div className="flex flex-col justify-between gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  className="hidden sm:flex items-center gap-1.5 cursor-pointer select-none"
                  title="Display two consecutive permutation cards side-by-side for 2-bar practice"
                >
                  <input
                    type="checkbox"
                    checked={multiPerm}
                    onChange={e => setMultiPerm(e.target.checked)}
                    className="rounded text-orange-500"
                  />
                  <span className="font-semibold text-slate-200">Dual Card (2x)</span>
                </label>
                <label
                  className="flex items-center gap-1.5 cursor-pointer select-none"
                  title="Automatically audition each new permutation roll when the drill advances"
                >
                  <input
                    type="checkbox"
                    checked={autoAudition}
                    onChange={e => setAutoAudition(e.target.checked)}
                    className="rounded text-orange-500"
                  />
                  <span className="font-semibold text-emerald-300">Auto-Hear</span>
                </label>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                <label
                  className="flex items-center gap-1.5 cursor-pointer select-none"
                  title="Enable an audible metronome click track during the drill"
                >
                  <input
                    type="checkbox"
                    checked={metronome}
                    onChange={e => setMetronome(e.target.checked)}
                    className="rounded text-orange-500"
                  />
                  <span className="font-semibold text-slate-200">Click BPM:</span>
                </label>
                <input
                  id="drillBpmBadge"
                  data-testid="picking-bpm-input"
                  data-drill-bpm={bpm}
                  type="number"
                  min="40"
                  max="240"
                  value={bpm}
                  onChange={e => setBpm(Math.max(40, Math.min(240, parseInt(e.target.value, 10) || 100)))}
                  title="Metronome Tempo in Beats Per Minute (40–240 BPM)"
                  className="w-14 p-1 rounded bg-slate-800 border border-slate-700 text-center font-mono text-amber-300"
                />
                <select
                  data-testid="picking-metronome-subdivision"
                  value={metronomeSubdivision}
                  onChange={e => setMetronomeSubdivision(e.target.value as 'quarter' | 'eighth' | 'triplet' | 'sixteenth')}
                  title="Metronome Subdivision Click (Quarter, Eighth, Triplet, or Sixteenth)"
                  className="p-1 rounded bg-slate-800 border border-slate-700 text-[11px] font-mono text-sky-300"
                >
                  <option value="quarter">♩ Quarter</option>
                  <option value="eighth">♪ Eighth</option>
                  <option value="triplet">³ Triplet</option>
                  <option value="sixteenth">♬ Sixteenth</option>
                </select>
              </div>
            </div>
          </div>
          )}

          {/* Transport & Active Visual */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-xs font-mono uppercase text-slate-400">
                  {isRunning ? (isPaused ? 'Paused' : 'Active Session') : 'Ready'} • Drill {currentIdx + 1} of {workoutList.length} • Fret {highlightedFret}
                </span>
                <h3 className="text-lg font-extrabold text-orange-400">
                  {ex2
                    ? `Perm #${ex1.exerciseNumber} (${ex1.fingering.join('·')}) & Perm #${ex2.exerciseNumber} (${ex2.fingering.join('·')})`
                    : `Permutation #${ex1.exerciseNumber} • Fingering: ${ex1.fingering.join(' · ')}`}
                </h3>
              </div>

              <div className="flex items-center gap-2 flex-wrap font-mono">
                <span
                  id="drillTimerBadge"
                  data-testid="picking-timer-badge"
                  data-drill-timer={remainingSec}
                  data-drill-bpm={bpm}
                  className="px-2.5 py-1 rounded-sm bg-slate-900 border border-slate-700 text-sm font-mono font-extrabold text-amber-300 cursor-pointer"
                  title="Remaining time on the current picking permutation drill (Right-click for quick timer & BPM options)"
                >
                  {String(Math.floor(remainingSec / 60)).padStart(2, '0')}:{String(remainingSec % 60).padStart(2, '0')}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setIsRunning(true);
                    setIsPaused(false);
                    setIsMobileSetupOpen(false);
                    if (autoAudition) onAuditionExercise(ex1, bpm, metronomeSubdivision);
                  }}
                  title="Start the timed right-hand picking workout"
                  className="min-h-[38px] sm:min-h-0 px-3.5 py-1.5 rounded-sm bg-orange-600 hover:bg-orange-500 text-xs font-extrabold text-white shadow cursor-pointer"
                >
                  ▶ Start
                </button>
                {isRunning && (
                  <button
                    type="button"
                    onClick={() => setIsPaused(!isPaused)}
                    title="Pause or Resume the active drill timer"
                    className="min-h-[38px] sm:min-h-0 px-3 py-1.5 rounded-sm bg-amber-600 hover:bg-amber-500 text-xs font-bold text-white cursor-pointer"
                  >
                    {isPaused ? '▶ Resume' : '⏸ Pause'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const step = multiPerm ? 2 : 1;
                    setCurrentIdx(Math.max(0, currentIdx - step));
                    setRemainingSec(timePerDrillSec);
                  }}
                  title="Go back to the previous picking permutation drill"
                  className="min-h-[38px] sm:min-h-0 px-2.5 py-1.5 rounded-sm bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-300 cursor-pointer"
                >
                  ◀ Prev
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const step = multiPerm ? 2 : 1;
                    if (currentIdx + step < workoutList.length) setCurrentIdx(currentIdx + step);
                    else setCurrentIdx(0);
                    setRemainingSec(timePerDrillSec);
                  }}
                  title="Advance to the next picking permutation drill"
                  className="min-h-[38px] sm:min-h-0 px-2.5 py-1.5 rounded-sm bg-sky-600 hover:bg-sky-500 text-xs font-bold text-white cursor-pointer"
                >
                  Next ▶
                </button>
                <button
                  type="button"
                  onClick={() => onAuditionExercise(ex1, bpm, metronomeSubdivision)}
                  title="Audition the active picking permutation roll using the Pedal Steel Synthesizer"
                  className="min-h-[38px] sm:min-h-0 px-3 py-1.5 rounded-sm bg-emerald-600/90 hover:bg-emerald-500 text-xs font-bold text-white cursor-pointer"
                >
                  ▶ Hear
                </button>
                <button
                  type="button"
                  onClick={() => onStampExerciseToTab(ex1)}
                  title="Stamp this picking permutation into the Tab Writer"
                  className="min-h-[38px] sm:min-h-0 px-3 py-1.5 rounded-sm bg-slate-800 hover:bg-slate-700 border border-amber-500/40 text-xs font-bold text-amber-300 cursor-pointer"
                >
                  + Tab
                </button>
                {onStampExerciseToChart && (
                  <button
                    type="button"
                    data-testid="picking-stamp-chart-btn"
                    onClick={() => onStampExerciseToChart(ex1)}
                    title="Send this picking permutation to Chart Writer via Universal Stamp Target Picker"
                    className="min-h-[38px] sm:min-h-0 px-3 py-1.5 rounded-sm bg-slate-800 hover:bg-slate-700 border border-emerald-500/40 text-xs font-bold text-emerald-300 cursor-pointer"
                  >
                    + Chart
                  </button>
                )}
              </div>
            </div>

            {/* Progress Bar */}
            <div className="w-full h-2.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
              <div
                className="h-full bg-gradient-to-r from-orange-500 to-amber-400 transition-all duration-100"
                style={{ width: `${Math.max(0, Math.min(100, (remainingSec / Math.max(1, timePerDrillSec)) * 100))}%` }}
              />
            </div>

            {/* SVG Staff Mount (Force single-card display on portrait mobile < 640px) */}
            <div className={`grid gap-3 pt-1 ${ex2 ? 'grid-cols-1 md:grid-cols-2 max-w-3xl mx-auto' : 'grid-cols-1 max-w-md mx-auto'}`}>
              <div
                id="activePickingDrillCard"
                data-testid="picking-drill-card-1"
                data-pattern-id={ex1.exerciseNumber}
                data-fingering={ex1.fingering.join(' · ')}
                data-string-group={ex1.permutation.map(n => `S${n}`).join('·')}
                data-bpm={bpm}
                className="picking-drill-card p-2.5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-1.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-orange-300">Permutation #{ex1.exerciseNumber}</span>
                  <span className="font-mono text-[11px] text-slate-300">Strings: {ex1.permutation.map(n => `S${n}`).join(' → ')}</span>
                </div>
                {renderSvgStaff(ex1, false)}
              </div>
              {ex2 && (
                <div
                  data-testid="picking-drill-card-2"
                  data-pattern-id={ex2.exerciseNumber}
                  data-fingering={ex2.fingering.join(' · ')}
                  data-string-group={ex2.permutation.map(n => `S${n}`).join('·')}
                  data-bpm={bpm}
                  className="picking-drill-card hidden sm:block p-2.5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-orange-300">Permutation #{ex2.exerciseNumber}</span>
                    <span className="font-mono text-[11px] text-slate-300">Strings: {ex2.permutation.map(n => `S${n}`).join(' → ')}</span>
                  </div>
                  {renderSvgStaff(ex2, false)}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
};
