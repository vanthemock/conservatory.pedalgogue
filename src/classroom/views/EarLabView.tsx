// ============================================================================
// PEDALGOGUE CONSERVATORY — TIER 6: "BOOK-CLOSED" EAR & EPHEMERAL SIGHT-READING
// Tension-Tone Accumulator (1->5->3->7->11->9->13), Book-Closed Dictation,
// Dual-Voice Contrapuntal Hearing w/ YIN Mic Monitor & 2-Take Sight-Reading
// ============================================================================

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Headphones,
  Mic,
  MicOff,
  Play,
  RefreshCw,
  Sliders,
  Volume2,
  Eye,
  EyeOff
} from 'lucide-react';
import { CurriculumTierId } from '../masteryLedger';
import {
  generateBookClosedDictationPrompt,
  generateDualVoiceHearingPrompt,
  generateEphemeralSightReadingPassage,
  generateTensionAccumulatorPrompt,
  MODAL_VAMP_PRESETS,
  ModalVampPreset,
  TENSION_ORDER,
  TensionDegreeKey
} from '../../theory/curriculumEngineTier6Ear';
import { SatbVoiceId } from '../../theory/satbScoreModel';
import {
  formatSpelledPitch,
  getKeySignature,
  NATURAL_PC,
  SpelledPitch,
  spellMidiInKey
} from '../../theory/spelledPitch';
import { SatbGrandStaffEngraver } from '../../components/notation/SatbGrandStaffEngraver';
import { ConservatoryMusicalFigure } from '../components/ConservatoryMusicalFigure';
import { ConceptSendMenu } from '../components/ConceptSendMenu';
import { soundEngine } from '../../services/soundEngine';
import { Note } from '../../utils/musicTheory';
import { YinPitchResult } from '../../utils/pitchYin';
import { ViewportClass } from '../../hooks/useViewportClass';
import { NeckType } from '../../types/pedalSteel';
import {
  buildMeheganRuleDrill,
  generateBlindfoldedNeckPrompt,
  generateBookClosedRootPrompt
} from '../../theory/tier0FoundationsEngine';
import { ListeningFromAfarPanel } from '../components/ListeningFromAfarPanel';
import { EarLabSubTab } from '../classroomRouter';

interface EarLabViewProps {
  activeKey: string;
  viewportClass: ViewportClass;
  activeNeck?: NeckType;
  initialTab?: EarLabSubTab;
  onAwardXp?: (xp: number) => void;
  onRecordAttempt: (params: {
    conceptId: string;
    tier: CurriculumTierId;
    keyCenter: string;
    isCorrect: boolean;
  }) => void;
  onDemonstrateVoicesOnSteel: (voices: Partial<Record<SatbVoiceId, SpelledPitch | null>>) => void;
}

export const EarLabView: React.FC<EarLabViewProps> = ({
  activeKey,
  viewportClass,
  activeNeck = 'e9',
  initialTab,
  onAwardXp,
  onRecordAttempt,
  onDemonstrateVoicesOnSteel
}) => {
  const [earTab, setEarTab] = useState<EarLabSubTab>(initialTab || 'tier0_foundations');

  useEffect(() => {
    if (initialTab) {
      setEarTab(initialTab);
    }
  }, [initialTab]);

  // Tier 0 AURL 101 State (Mehegan Rules 1-3, Aebersold Root-Finder, Bergonzi Blindfold)
  const [meheganRule, setMeheganRule] = useState<1 | 2 | 3>(1);
  const [meheganSeed, setMeheganSeed] = useState(0);
  const [rootSeed, setRootSeed] = useState(0);
  const [pickedRootOption, setPickedRootOption] = useState<string | null>(null);
  const [blindfoldSeed, setBlindfoldSeed] = useState(0);
  const [revealBlindfold, setRevealBlindfold] = useState(false);

  // 1. Tension-Tone Accumulator State (with weak-spot weighting)
  const [modeId, setModeId] = useState<ModalVampPreset['id']>('dorian');
  const [unlockedCount, setUnlockedCount] = useState<number>(4);
  const [tensionSeed, setTensionSeed] = useState(0);
  const [pickedDegree, setPickedDegree] = useState<TensionDegreeKey | null>(null);
  const [weakTensions, setWeakTensions] = useState<TensionDegreeKey[]>([]);
  const [droneOn, setDroneOn] = useState(false);

  // 2. Book-Closed Dictation State
  const [dictSeed, setDictSeed] = useState(0);
  const [pickedDict, setPickedDict] = useState<string | null>(null);
  const [revealDictNotation, setRevealDictNotation] = useState(false);

  // 3. Dual-Voice + YIN Mic Pitch Verification State
  const [dualSeed, setDualSeed] = useState(0);
  const [pickedMotion, setPickedMotion] = useState<string | null>(null);
  const [micActive, setMicActive] = useState(false);
  const [micPitch, setMicPitch] = useState<YinPitchResult | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const [yinTargetIdx, setYinTargetIdx] = useState(0);
  const [yinVerified, setYinVerified] = useState(false);
  const yinHoldStartRef = useRef<number | null>(null);

  // 4. Ephemeral 2-Take Sight-Reading State (with 10s pre-hearing countdown + meter/mode)
  const [esrSeed, setEsrSeed] = useState(0);
  const [esrTakes, setEsrTakes] = useState(0);
  const [esrMeter, setEsrMeter] = useState<'2/4' | '3/4' | '4/4'>('2/4');
  const [esrMode, setEsrMode] = useState<'major' | 'minor'>('major');
  const [preScanSec, setPreScanSec] = useState<number | null>(null);

  // Cleanup drone & microphone safely on unmount
  useEffect(() => {
    return () => {
      soundEngine.stopTonicDrone();
      soundEngine.stopMicPitchTracking();
    };
  }, []);

  // Automatically retune active modal drone whenever global activeKey changes
  useEffect(() => {
    if (droneOn) {
      soundEngine.stopTonicDrone();
      soundEngine.startTonicDrone(activeKey);
    }
  }, [activeKey, droneOn]);

  // 10-second pre-hearing countdown timer for Ephemeral Sight-Reading
  useEffect(() => {
    if (preScanSec === null || preScanSec <= 0) return;
    const t = window.setTimeout(() => {
      setPreScanSec(s => (s !== null && s > 1 ? s - 1 : 0));
    }, 1000);
    return () => window.clearTimeout(t);
  }, [preScanSec]);

  const tensionPrompt = useMemo(
    () => generateTensionAccumulatorPrompt(activeKey, modeId, unlockedCount, tensionSeed, weakTensions),
    [activeKey, modeId, unlockedCount, tensionSeed, weakTensions]
  );

  const dictPrompt = useMemo(
    () => generateBookClosedDictationPrompt(activeKey, dictSeed),
    [activeKey, dictSeed]
  );

  const dualPrompt = useMemo(
    () => generateDualVoiceHearingPrompt(activeKey, dualSeed),
    [activeKey, dualSeed]
  );

  const esrEtude = useMemo(
    () => generateEphemeralSightReadingPassage(activeKey, esrSeed, { meter: esrMeter, mode: esrMode }),
    [activeKey, esrSeed, esrMeter, esrMode]
  );

  const meheganDrill = useMemo(
    () => buildMeheganRuleDrill(meheganRule, activeKey, meheganSeed),
    [meheganRule, activeKey, meheganSeed]
  );

  const rootFinderPrompt = useMemo(
    () => generateBookClosedRootPrompt(activeKey, rootSeed),
    [activeKey, rootSeed]
  );

  const blindfoldPrompt = useMemo(
    () => generateBlindfoldedNeckPrompt(activeKey, activeNeck, blindfoldSeed),
    [activeKey, activeNeck, blindfoldSeed]
  );

  // Live YIN Pitch Verification against target Bass pitch line (±35 cents sustained >=250ms)
  useEffect(() => {
    if (!micActive || !micPitch || yinVerified) {
      yinHoldStartRef.current = null;
      return;
    }
    const targetMidi = dualPrompt.bassMidis[yinTargetIdx];
    if (typeof targetMidi !== 'number') return;
    const semitoneMatch = ((Math.round(micPitch.nearestMidi) - targetMidi) % 12 + 12) % 12 === 0;
    const centsOk = Math.abs(micPitch.centsDeviation) <= 35;
    if (semitoneMatch && centsOk) {
      const now = Date.now();
      if (yinHoldStartRef.current === null) {
        yinHoldStartRef.current = now;
      } else if (now - yinHoldStartRef.current >= 250) {
        yinHoldStartRef.current = null;
        if (yinTargetIdx + 1 >= dualPrompt.bassMidis.length) {
          setYinVerified(true);
          onRecordAttempt({
            conceptId: 'tier_6_dual_voice_singing',
            tier: 6,
            keyCenter: activeKey,
            isCorrect: true
          });
        } else {
          setYinTargetIdx(idx => idx + 1);
        }
      }
    } else {
      yinHoldStartRef.current = null;
    }
  }, [micActive, micPitch, yinTargetIdx, yinVerified, dualPrompt, activeKey, onRecordAttempt]);

  const toggleDrone = () => {
    if (droneOn) {
      soundEngine.stopTonicDrone();
      setDroneOn(false);
    } else {
      soundEngine.startTonicDrone(activeKey);
      setDroneOn(true);
    }
  };

  const playMysteryTension = () => {
    tensionPrompt.vampChordMidis.forEach(m => {
      soundEngine.playNote(new Note(m), { duration: 1.8, timbreOverride: 'rhodes' });
    });
    soundEngine.playNote(new Note(tensionPrompt.targetMidi), {
      delay: 0.35,
      duration: 1.5,
      timbreOverride: 'grand_piano'
    });
  };

  const playBookClosedProgression = () => {
    soundEngine.stopAllVoices();
    const ks = getKeySignature(activeKey, 'major');
    const rootPc = ((NATURAL_PC[ks.tonic.letter] + ks.tonic.alter) % 12 + 12) % 12;
    soundEngine.playVoiceLedCadencePrimer(rootPc, 'major', 'grand_piano');

    const start = soundEngine.getCurrentAudioTime() + 2.85;
    dictPrompt.chordMidis.forEach((arr, idx) => {
      arr.forEach((m, vIdx) => {
        soundEngine.playNote(new Note(m), {
          audioTime: start + idx * 0.85,
          duration: 0.78,
          timbreOverride: vIdx === 0 ? 'acoustic_guitar' : 'rhodes'
        });
      });
    });
  };

  const playDualVoices = (which: 'both' | 'soprano' | 'bass') => {
    soundEngine.stopAllVoices();
    const start = soundEngine.getCurrentAudioTime() + 0.04;
    const len = dualPrompt.sopranoMidis.length;
    for (let i = 0; i < len; i++) {
      const t = start + i * 0.68;
      if (which === 'both' || which === 'soprano') {
        soundEngine.playNote(new Note(dualPrompt.sopranoMidis[i]), {
          audioTime: t,
          duration: 0.62,
          timbreOverride: 'grand_piano',
          voicePart: 'S',
          ignoreSatbMixer: true
        });
      }
      if (which === 'both' || which === 'bass') {
        soundEngine.playNote(new Note(dualPrompt.bassMidis[i]), {
          audioTime: t,
          duration: 0.62,
          timbreOverride: 'warm_strings',
          voicePart: 'B',
          ignoreSatbMixer: true
        });
      }
    }
  };

  const toggleMic = async () => {
    if (micActive) {
      soundEngine.stopMicPitchTracking();
      setMicActive(false);
      setMicPitch(null);
      return;
    }
    setMicError(null);
    const res = await soundEngine.startMicPitchTracking(pitch => setMicPitch(pitch));
    if (res.ok) {
      setMicActive(true);
    } else {
      setMicError(res.error || 'Microphone unavailable');
    }
  };

  const currentModePreset = MODAL_VAMP_PRESETS.find(m => m.id === modeId) || MODAL_VAMP_PRESETS[0];

  return (
    <div className="max-w-6xl mx-auto space-y-4">
      {/* Sub-navigation */}
      <div className="luthier-surface rounded-xl border border-[var(--pg-border)] p-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Headphones className="w-4 h-4 text-[var(--pg-accent-amber)]" />
          <h1 className="text-sm font-bold">Tier 6 · "Book-Closed" Ear Lab & Ephemeral Sight-Reading ({activeKey})</h1>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'tier0_foundations', label: 'Tier 0 · Mehegan & Root' },
              { id: 'tension', label: 'Tension Accumulator' },
              { id: 'dictation', label: 'Book-Closed Dictation' },
              { id: 'dual_voice', label: 'Dual-Voice Ear' },
              { id: 'sight_reading', label: '2-Take Sight-Reading' },
              { id: 'listening_afar', label: 'Listening From Afar' }
            ] as const
          ).map(t => (
            <button
              key={t.id}
              type="button"
              onClick={() => setEarTab(t.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                earTab === t.id
                  ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent'
                  : 'bg-[var(--pg-bg-recessed)] border-[var(--pg-border)] text-[var(--pg-text-main)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* 0. TIER 0 AURL 101 FOUNDATIONS: MEHEGAN RULES 1-3, AEBERSOLD ROOT FINDER & BERGONZI BLINDFOLD */}
      {earTab === 'tier0_foundations' && (
        <div className="space-y-4">
          {/* Mehegan Rules 1-3 + Tonic Drone */}
          <div className="luthier-surface rounded-xl border border-[var(--pg-border)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold">{meheganDrill.title} ({activeKey})</h2>
                <p className="text-xs text-[var(--pg-text-muted)]">{meheganDrill.instruction}</p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {([1, 2, 3] as const).map(ruleNum => (
                  <button
                    key={ruleNum}
                    type="button"
                    onClick={() => setMeheganRule(ruleNum)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                      meheganRule === ruleNum
                        ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent'
                        : 'bg-[var(--pg-bg-recessed)] border-[var(--pg-border)]'
                    }`}
                  >
                    Rule {ruleNum}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={toggleDrone}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                    droneOn
                      ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                      : 'bg-[var(--pg-bg-recessed)] border-[var(--pg-border)]'
                  }`}
                >
                  {droneOn ? 'Drone Active' : 'Start Tonic Drone'}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  soundEngine.stopAllVoices();
                  const start = soundEngine.getCurrentAudioTime() + 0.04;
                  meheganDrill.expectedMidis.forEach((m, i) => {
                    soundEngine.playNote(new Note(m), {
                      audioTime: start + i * 0.55,
                      duration: 0.52,
                      timbreOverride: 'grand_piano',
                      ignoreSatbMixer: true
                    });
                  });
                }}
                className="luthier-btn-primary px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5" /> Hear {meheganDrill.chordQualityLabel}
              </button>
              {meheganRule === 2 && (
                <button
                  type="button"
                  onClick={() => setMeheganSeed(s => s + 1)}
                  className="px-3 py-2 rounded-lg text-xs font-semibold border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] inline-flex items-center gap-1"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Next 7th Quality
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {meheganDrill.degreeLabels.map((deg, idx) => (
                <div
                  key={`${deg}_${idx}`}
                  className="rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-2.5 text-center"
                >
                  <div className="text-[11px] font-mono text-[var(--pg-accent-amber)]">{deg}</div>
                  <div className="text-sm font-bold">{meheganDrill.noteNames[idx]}</div>
                </div>
              ))}
            </div>

            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs">
              <strong className="text-amber-300">Pedal Steel Link: </strong>
              {meheganDrill.pedalSteelHint}
            </div>
          </div>

          {/* Aebersold Book-Closed Root Finder + Bergonzi Blindfolded Neck */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="luthier-surface rounded-xl border border-[var(--pg-border)] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold">Aebersold Book-Closed Root Finder</h3>
                <button
                  type="button"
                  onClick={() => {
                    setRootSeed(s => s + 1);
                    setPickedRootOption(null);
                  }}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)]"
                >
                  New Sequence
                </button>
              </div>
              <p className="text-xs text-[var(--pg-text-muted)]">
                Audition the 4-chord sequence against the {activeKey} cadence primer, track the bass movement, and identify the harmonic path before revealing roots.
              </p>
              <button
                type="button"
                onClick={() => {
                  soundEngine.stopAllVoices();
                  const ks = getKeySignature(activeKey, 'major');
                  const rootPc = ((NATURAL_PC[ks.tonic.letter] + ks.tonic.alter) % 12 + 12) % 12;
                  soundEngine.playVoiceLedCadencePrimer(rootPc, 'major', 'grand_piano');
                  const start = soundEngine.getCurrentAudioTime() + 2.8;
                  rootFinderPrompt.chordMidis.forEach((arr, idx) => {
                    arr.forEach((m, vIdx) => {
                      soundEngine.playNote(new Note(m), {
                        audioTime: start + idx * 0.9,
                        duration: 0.84,
                        timbreOverride: vIdx === 0 ? 'acoustic_guitar' : 'rhodes',
                        ignoreSatbMixer: true
                      });
                    });
                  });
                }}
                className="luthier-btn-primary px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Volume2 className="w-4 h-4" /> Play Cadence + Mystery Roots
              </button>

              <div className="space-y-1.5">
                {rootFinderPrompt.options.map(opt => {
                  const chosen = pickedRootOption === opt;
                  const right = pickedRootOption !== null && opt === rootFinderPrompt.correctOption;
                  const wrong = chosen && opt !== rootFinderPrompt.correctOption;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        if (pickedRootOption === null) {
                          onRecordAttempt({
                            conceptId: 'tier0_book_closed_roots',
                            tier: 6,
                            keyCenter: activeKey,
                            isCorrect: opt === rootFinderPrompt.correctOption
                          });
                        }
                        setPickedRootOption(opt);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs border transition ${
                        right
                          ? 'border-emerald-500 bg-emerald-500/20 text-emerald-200 font-bold'
                          : wrong
                          ? 'border-rose-500 bg-rose-500/20 text-rose-200 font-bold'
                          : 'border-[var(--pg-border)] bg-[var(--pg-bg-recessed)]'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              {pickedRootOption && (
                <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-2.5 text-[11px] space-y-1">
                  <div>
                    <strong>Roots:</strong> {rootFinderPrompt.expectedRoots.join(' → ')} (
                    {rootFinderPrompt.romanLabels.join(' – ')})
                  </div>
                  <div className="text-[var(--pg-text-muted)]">{rootFinderPrompt.pedalSteelHint}</div>
                </div>
              )}
            </div>

            <div className="luthier-surface rounded-xl border border-[var(--pg-border)] p-4 space-y-3 flex flex-col justify-between">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold">Bergonzi Blindfolded Steel Visualizer</h3>
                  <button
                    type="button"
                    onClick={() => {
                      setBlindfoldSeed(s => s + 1);
                      setRevealBlindfold(false);
                    }}
                    className="px-2.5 py-1 rounded-lg text-xs font-semibold border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)]"
                  >
                    Next Target
                  </button>
                </div>
                <div className="text-xs font-mono font-bold text-[var(--pg-accent-amber)]">
                  Target: {blindfoldPrompt.targetDegrees}
                </div>
                <p className="text-xs leading-relaxed">{blindfoldPrompt.prompt}</p>
                <div className="rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-2.5 text-[11px] text-[var(--pg-text-muted)]">
                  <strong>Mental Cue:</strong> {blindfoldPrompt.mentalPracticeCue}
                </div>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setRevealBlindfold(r => !r)}
                  className="px-3 py-2 rounded-lg text-xs font-bold border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] inline-flex items-center gap-1.5"
                >
                  {revealBlindfold ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  {revealBlindfold ? 'Hide Fretboard Answer' : 'Verify Mental Map on Copedent'}
                </button>
                {revealBlindfold && (
                  <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200 font-semibold">
                    {blindfoldPrompt.revealAnswer}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 1. TENSION-TONE ACCUMULATOR */}
      {earTab === 'tension' && (
        <div className="luthier-surface rounded-xl border border-[var(--pg-border)] p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold">Progressive Tension-Tone Accumulator (1 → 5 → 3 → 7 → 11 → 9 → 13)</h2>
              <p className="text-xs text-[var(--pg-text-muted)]">
                Pre-hear the tension color against the modal vamp before identifying it.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Modal Vamp"
                value={modeId}
                onChange={e => {
                  setModeId(e.target.value as ModalVampPreset['id']);
                  setPickedDegree(null);
                }}
                className="text-xs px-2.5 py-1.5 rounded-lg bg-[var(--pg-bg-recessed)] border border-[var(--pg-border)]"
              >
                {MODAL_VAMP_PRESETS.map(m => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>

              <select
                aria-label="Unlocked Tension Depth"
                value={unlockedCount}
                onChange={e => {
                  setUnlockedCount(Number(e.target.value));
                  setPickedDegree(null);
                }}
                className="text-xs px-2.5 py-1.5 rounded-lg bg-[var(--pg-bg-recessed)] border border-[var(--pg-border)]"
              >
                {[3, 4, 5, 6, 7].map(n => (
                  <option key={n} value={n}>
                    Unlock {n} Tones ({TENSION_ORDER.slice(0, n).join('·')})
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={toggleDrone}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                  droneOn
                    ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                    : 'bg-[var(--pg-bg-recessed)] border-[var(--pg-border)]'
                }`}
              >
                {droneOn ? 'Drone Active' : 'Start Tonic Drone'}
              </button>
              <ConceptSendMenu
                compact
                payload={{
                  kind: 'scale',
                  title: `${activeKey} ${modeId} Modal Vamp`,
                  root: activeKey,
                  keyCenter: activeKey,
                  scaleType: modeId,
                  sourceLabel: 'Book-Closed Ear · Tension Accumulator'
                }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={playMysteryTension}
              className="luthier-btn-primary px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Volume2 className="w-4 h-4" /> Hear Mystery Tension
            </button>
            <button
              type="button"
              onClick={() => {
                setTensionSeed(s => s + 1);
                setPickedDegree(null);
              }}
              className="px-3 py-2 rounded-lg text-xs font-semibold border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] inline-flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Next Tone
            </button>
            <button
              type="button"
              onClick={() => {
                const ks = getKeySignature(activeKey, 'major');
                onDemonstrateVoicesOnSteel({
                  S: tensionPrompt.spelledPitch,
                  T: spellMidiInKey(tensionPrompt.vampChordMidis[1] || 64, ks),
                  B: spellMidiInKey(tensionPrompt.vampChordMidis[0] || 48, ks)
                });
              }}
              className="px-3 py-2 rounded-lg text-xs font-semibold bg-amber-500/15 border border-amber-400/40 text-amber-200 inline-flex items-center gap-1.5"
            >
              <Sliders className="w-3.5 h-3.5" /> Locate Extension on Steel
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
            {tensionPrompt.unlockedDegrees.map(deg => {
              const spec = currentModePreset.degreeSemitones[deg];
              const isExpected = deg === tensionPrompt.targetDegree;
              const isPicked = pickedDegree === deg;
              let cls = 'border-[var(--pg-border)] bg-[var(--pg-bg-recessed)]';
              if (pickedDegree) {
                if (isExpected) cls = 'border-emerald-500 bg-emerald-500/20 text-emerald-200';
                else if (isPicked) cls = 'border-rose-500 bg-rose-500/20 text-rose-200';
              }
              return (
                <button
                  key={deg}
                  type="button"
                  onClick={() => {
                    const alreadyAnswered = pickedDegree !== null;
                    setPickedDegree(deg);
                    if (!alreadyAnswered) {
                      if (!isExpected) {
                        setWeakTensions(prev => Array.from(new Set([...prev, tensionPrompt.targetDegree])));
                      } else {
                        setWeakTensions(prev => prev.filter(d => d !== deg));
                      }
                      onRecordAttempt({
                        conceptId: `tier_6_tension_${modeId}`,
                        tier: 6,
                        keyCenter: activeKey,
                        isCorrect: isExpected
                      });
                    }
                  }}
                  className={`rounded-xl border p-3 text-left transition ${cls}`}
                >
                  <div className="text-sm font-extrabold font-mono">{spec.label}</div>
                  <div className="text-[10px] text-[var(--pg-text-muted)] mt-1">
                    {spec.colorHint}
                  </div>
                </button>
              );
            })}
          </div>

          {pickedDegree && (
            <div className="rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-elevated)] p-3 text-xs">
              Target Pitch: <strong>{formatSpelledPitch(tensionPrompt.spelledPitch, 'unicode', true)}</strong> —{' '}
              {tensionPrompt.targetLabel} ({tensionPrompt.colorHint})
            </div>
          )}
        </div>
      )}

      {/* 2. BOOK-CLOSED HARMONIC DICTATION */}
      {earTab === 'dictation' && (
        <div className="luthier-surface rounded-xl border border-[var(--pg-border)] p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold">"Book-Closed" Harmonic Dictation ({activeKey} Major)</h2>
              <p className="text-xs text-[var(--pg-text-muted)]">
                Audition the cadential primer followed by the 4-bar progression—identify the functional chunk by ear.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={playBookClosedProgression}
                className="luthier-btn-primary px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5" /> Play Primer + Dictation
              </button>
              <button
                type="button"
                onClick={() => setRevealDictNotation(v => !v)}
                className="px-3 py-2 rounded-lg text-xs font-semibold border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] inline-flex items-center gap-1"
              >
                {revealDictNotation ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                {revealDictNotation ? 'Hide Book' : 'Peek Answer'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setDictSeed(s => s + 1);
                  setPickedDict(null);
                  setRevealDictNotation(false);
                }}
                className="px-3 py-2 rounded-lg text-xs font-semibold border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)]"
              >
                Next →
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {dictPrompt.options.map(opt => {
              const isExpected = opt === dictPrompt.expectedOption;
              const isPicked = pickedDict === opt;
              let cls = 'border-[var(--pg-border)] bg-[var(--pg-bg-recessed)]';
              if (pickedDict) {
                if (isExpected) cls = 'border-emerald-500 bg-emerald-500/20 text-emerald-200';
                else if (isPicked) cls = 'border-rose-500 bg-rose-500/20 text-rose-200';
              }
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    const alreadyAnswered = pickedDict !== null;
                    setPickedDict(opt);
                    setRevealDictNotation(true);
                    if (!alreadyAnswered) {
                      onRecordAttempt({
                        conceptId: 'tier_6_book_closed_dictation',
                        tier: 6,
                        keyCenter: activeKey,
                        isCorrect: isExpected
                      });
                    }
                  }}
                  className={`rounded-xl border p-3 text-xs font-bold text-left transition ${cls}`}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          {(pickedDict || revealDictNotation) && (
            <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-elevated)] p-3 text-xs space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-mono font-bold text-[var(--pg-accent-amber)]">
                  Roman: {dictPrompt.romanProgression} · NNS: {dictPrompt.nnsProgression}
                </div>
                <ConceptSendMenu
                  compact
                  payload={{
                    kind: 'progression',
                    title: `Dictation: ${dictPrompt.romanProgression} (${activeKey})`,
                    root: activeKey,
                    keyCenter: activeKey,
                    progressionSlots: dictPrompt.chordMidis.map((m, idx) => ({
                      chordSymbol: `Ch ${idx + 1}`,
                      midis: m,
                      beats: 2
                    })),
                    sourceLabel: 'Book-Closed Harmonic Dictation'
                  }}
                />
              </div>
              <p className="text-[var(--pg-text-muted)]">{dictPrompt.explanation}</p>
              <ConservatoryMusicalFigure
                title={`Revealed Dictation (${dictPrompt.romanProgression}) on Staff & Steel`}
                activeKey={activeKey}
                transposeFromC={false}
                chordSteps={dictPrompt.chordMidis.map((m, idx) => ({
                  label: `Ch ${idx + 1}`,
                  midis: m
                }))}
                conceptPayload={{
                  kind: 'progression',
                  title: `Dictation: ${dictPrompt.romanProgression} (${activeKey})`,
                  root: activeKey,
                  keyCenter: activeKey,
                  sourceLabel: 'Book-Closed Harmonic Dictation'
                }}
              />
            </div>
          )}
        </div>
      )}

      {/* 3. DUAL-VOICE CONTRAPUNTAL EAR TRAINING */}
      {earTab === 'dual_voice' && (
        <div className="luthier-surface rounded-xl border border-[var(--pg-border)] p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold">Dual-Voice Polyphonic Hearing ({activeKey})</h2>
              <p className="text-xs text-[var(--pg-text-muted)]">{dualPrompt.singInstruction}</p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => playDualVoices('both')}
                className="luthier-btn-primary px-3 py-1.5 rounded-lg text-xs font-bold"
              >
                Hear Both Voices
              </button>
              <button
                type="button"
                onClick={() => playDualVoices('soprano')}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)]"
              >
                Soprano Only
              </button>
              <button
                type="button"
                onClick={() => playDualVoices('bass')}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)]"
              >
                Bass Only
              </button>
              <button
                type="button"
                onClick={toggleMic}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border inline-flex items-center gap-1 ${
                  micActive
                    ? 'bg-rose-500/20 border-rose-500/50 text-rose-200'
                    : 'bg-[var(--pg-bg-recessed)] border-[var(--pg-border)]'
                }`}
              >
                {micActive ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                {micActive ? 'Stop Mic' : 'Sing w/ YIN Mic'}
              </button>
            </div>
          </div>

          {micActive && (
            <div className="rounded-lg border border-sky-500/40 bg-sky-500/10 p-2.5 text-xs font-mono flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span>
                  Target Bass Note {yinTargetIdx + 1}/{dualPrompt.bassMidis.length}:{' '}
                  <strong className="text-[var(--pg-accent-amber)]">
                    {formatSpelledPitch(spellMidiInKey(dualPrompt.bassMidis[yinTargetIdx] || 48, getKeySignature(activeKey, 'major')), 'unicode', true)}
                  </strong>
                </span>
                {yinVerified && (
                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">
                    ✓ Line Intonation Verified (±35¢)
                  </span>
                )}
              </div>
              <span className="font-bold text-sky-200">
                {micPitch
                  ? `${micPitch.noteNameWithOctave} (${micPitch.centsDeviation >= 0 ? `+${micPitch.centsDeviation}` : micPitch.centsDeviation}¢)`
                  : 'Sing or play a tone (±35¢)…'}
              </span>
            </div>
          )}
          {micError && <div className="text-xs text-rose-300">{micError}</div>}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {dualPrompt.options.map(opt => {
              const isExpected = opt === dualPrompt.motionType;
              const isPicked = pickedMotion === opt;
              let cls = 'border-[var(--pg-border)] bg-[var(--pg-bg-recessed)]';
              if (pickedMotion) {
                if (isExpected) cls = 'border-emerald-500 bg-emerald-500/20 text-emerald-200';
                else if (isPicked) cls = 'border-rose-500 bg-rose-500/20 text-rose-200';
              }
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    const alreadyAnswered = pickedMotion !== null;
                    setPickedMotion(opt);
                    if (!alreadyAnswered) {
                      onRecordAttempt({
                        conceptId: 'tier_6_dual_voice',
                        tier: 6,
                        keyCenter: activeKey,
                        isCorrect: isExpected
                      });
                    }
                  }}
                  className={`rounded-xl border p-3 text-xs font-bold ${cls}`}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          {pickedMotion && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-elevated)] p-3 text-xs">
              <span>{dualPrompt.explanation}</span>
              <div className="flex items-center gap-2">
                <ConceptSendMenu
                  compact
                  payload={{
                    kind: 'melody',
                    title: `Dual-Voice ${dualPrompt.motionType} (${activeKey})`,
                    root: activeKey,
                    keyCenter: activeKey,
                    midis: [...dualPrompt.sopranoMidis, ...dualPrompt.bassMidis],
                    sourceLabel: 'Book-Closed Dual-Voice Ear'
                  }}
                />
                <button
                  type="button"
                  onClick={() => {
                    setDualSeed(s => s + 1);
                    setPickedMotion(null);
                    setYinTargetIdx(0);
                    setYinVerified(false);
                  }}
                  className="text-[var(--pg-accent-amber)] font-bold hover:underline"
                >
                  Next Dual-Voice Drill →
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. EPHEMERAL 2-TAKE SIGHT-READING */}
      {earTab === 'sight_reading' && (
        <div className="luthier-surface rounded-xl border border-[var(--pg-border)] p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold">{esrEtude.score.title}</h2>
              <p className="text-xs text-[var(--pg-text-muted)]">
                Retired automatically after 2 takes to prevent muscle-memory memorization.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Sight-Reading Meter"
                value={esrMeter}
                onChange={e => {
                  setEsrMeter(e.target.value as '2/4' | '3/4' | '4/4');
                  setEsrTakes(0);
                  setPreScanSec(null);
                }}
                className="text-xs px-2 py-1.5 rounded-lg bg-[var(--pg-bg-recessed)] border border-[var(--pg-border)]"
              >
                <option value="2/4">2/4 Time</option>
                <option value="3/4">3/4 Time</option>
                <option value="4/4">4/4 Time</option>
              </select>
              <select
                aria-label="Sight-Reading Mode"
                value={esrMode}
                onChange={e => {
                  setEsrMode(e.target.value as 'major' | 'minor');
                  setEsrTakes(0);
                  setPreScanSec(null);
                }}
                className="text-xs px-2 py-1.5 rounded-lg bg-[var(--pg-bg-recessed)] border border-[var(--pg-border)]"
              >
                <option value="major">Major</option>
                <option value="minor">Minor</option>
              </select>
              <button
                type="button"
                onClick={() => setPreScanSec(10)}
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[var(--pg-border-accent)] bg-[var(--pg-accent-wash)] text-[var(--pg-accent-amber)]"
              >
                {preScanSec !== null && preScanSec > 0
                  ? `Audiate: ${preScanSec}s…`
                  : preScanSec === 0
                  ? 'Scan Done ✓'
                  : '10s Pre-Hear'}
              </button>
              <span className="px-2.5 py-1 rounded-lg bg-[var(--pg-bg-recessed)] border border-[var(--pg-border)] font-mono text-xs font-bold">
                Take {Math.min(esrTakes, 2)} / {esrEtude.maxTakes}
              </span>
              <button
                type="button"
                onClick={() => {
                  if (esrTakes >= esrEtude.maxTakes) {
                    setEsrSeed(s => s + 1);
                    setEsrTakes(0);
                    setPreScanSec(null);
                    return;
                  }
                  setEsrTakes(t => t + 1);
                  soundEngine.playSatbScore(esrEtude.score, { timbre: 'grand_piano' });
                }}
                className="luthier-btn-primary px-3 py-1.5 rounded-lg text-xs font-bold"
              >
                {esrTakes >= esrEtude.maxTakes ? 'Retire & Generate Fresh Etude →' : `Audition Take ${esrTakes + 1}`}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEsrSeed(s => s + 1);
                  setEsrTakes(0);
                  setPreScanSec(null);
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)]"
              >
                Fresh Passage
              </button>
              <ConceptSendMenu
                compact
                payload={{
                  kind: 'melody',
                  title: esrEtude.score.title,
                  root: activeKey,
                  keyCenter: activeKey,
                  satbScore: esrEtude.score,
                  sourceLabel: 'Ephemeral 2-Take Sight-Reading'
                }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] text-[var(--pg-text-muted)]">
            {esrEtude.preScanChecklist.map(item => (
              <div
                key={item}
                className="rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] px-2.5 py-1.5"
              >
                {item}
              </div>
            ))}
          </div>

          <SatbGrandStaffEngraver
            score={esrEtude.score}
            activeVoice="S"
            interactive={false}
            showFiguredBass={false}
            showRomanNumerals={true}
            showModernNns={true}
            viewportClass={viewportClass}
            onDemonstrateOnSteel={() => {
              onDemonstrateVoicesOnSteel({
                S: esrEtude.score.voices.S[0]?.pitch || null,
                B: esrEtude.score.voices.B[0]?.pitch || null
              });
            }}
          />
        </div>
      )}

      {/* 5. LISTENING FROM AFAR AUDIO RECORDER & 6-AXIS CRITIQUE */}
      {earTab === 'listening_afar' && (
        <ListeningFromAfarPanel
          activeKey={activeKey}
          activeNeck={activeNeck}
          tierId={0}
          onCompleteCritique={() => {
            onRecordAttempt({
              conceptId: 'listening_from_afar_6axis',
              tier: 6,
              keyCenter: activeKey,
              isCorrect: true
            });
            onAwardXp?.(100);
          }}
        />
      )}
    </div>
  );
};
