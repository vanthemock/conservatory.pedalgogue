// ============================================================================
// PEDALGOGUE CONSERVATORY — TIER 6: "BOOK-CLOSED" EAR & EPHEMERAL SIGHT-READING
// Tension-Tone Accumulator (1->5->3->7->11->9->13), Book-Closed Dictation,
// Dual-Voice Contrapuntal Hearing w/ YIN Mic Monitor & 2-Take Sight-Reading
// ============================================================================

import React, { useEffect, useMemo, useState } from 'react';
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
import { soundEngine } from '../../services/soundEngine';
import { Note } from '../../utils/musicTheory';
import { YinPitchResult } from '../../utils/pitchYin';
import { ViewportClass } from '../../hooks/useViewportClass';

interface EarLabViewProps {
  activeKey: string;
  viewportClass: ViewportClass;
  onRecordAttempt: (params: {
    conceptId: string;
    tier: CurriculumTierId;
    keyCenter: string;
    isCorrect: boolean;
  }) => void;
  onDemonstrateVoicesOnSteel: (voices: Partial<Record<SatbVoiceId, SpelledPitch | null>>) => void;
}

type EarTab = 'tension' | 'dictation' | 'dual_voice' | 'sight_reading';

export const EarLabView: React.FC<EarLabViewProps> = ({
  activeKey,
  viewportClass,
  onRecordAttempt,
  onDemonstrateVoicesOnSteel
}) => {
  const [earTab, setEarTab] = useState<EarTab>('tension');

  // 1. Tension-Tone Accumulator State
  const [modeId, setModeId] = useState<ModalVampPreset['id']>('dorian');
  const [unlockedCount, setUnlockedCount] = useState<number>(4);
  const [tensionSeed, setTensionSeed] = useState(0);
  const [pickedDegree, setPickedDegree] = useState<TensionDegreeKey | null>(null);
  const [droneOn, setDroneOn] = useState(false);

  // 2. Book-Closed Dictation State
  const [dictSeed, setDictSeed] = useState(0);
  const [pickedDict, setPickedDict] = useState<string | null>(null);
  const [revealDictNotation, setRevealDictNotation] = useState(false);

  // 3. Dual-Voice + YIN Mic State
  const [dualSeed, setDualSeed] = useState(0);
  const [pickedMotion, setPickedMotion] = useState<string | null>(null);
  const [micActive, setMicActive] = useState(false);
  const [micPitch, setMicPitch] = useState<YinPitchResult | null>(null);
  const [micError, setMicError] = useState<string | null>(null);

  // 4. Ephemeral 2-Take Sight-Reading State
  const [esrSeed, setEsrSeed] = useState(0);
  const [esrTakes, setEsrTakes] = useState(0);

  // Cleanup drone & microphone safely on unmount
  useEffect(() => {
    return () => {
      soundEngine.stopTonicDrone();
      soundEngine.stopMicPitchTracking();
    };
  }, []);

  const tensionPrompt = useMemo(
    () => generateTensionAccumulatorPrompt(activeKey, modeId, unlockedCount, tensionSeed),
    [activeKey, modeId, unlockedCount, tensionSeed]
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
    () => generateEphemeralSightReadingPassage(activeKey, esrSeed),
    [activeKey, esrSeed]
  );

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
          voicePart: 'S'
        });
      }
      if (which === 'both' || which === 'bass') {
        soundEngine.playNote(new Note(dualPrompt.bassMidis[i]), {
          audioTime: t,
          duration: 0.62,
          timbreOverride: 'warm_strings',
          voicePart: 'B'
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
              { id: 'tension', label: 'Tension Accumulator' },
              { id: 'dictation', label: 'Book-Closed Dictation' },
              { id: 'dual_voice', label: 'Dual-Voice Ear' },
              { id: 'sight_reading', label: '2-Take Sight-Reading' }
            ] as const
          ).map(t => (
            <button
              key={t.id}
              type="button"
              onClick={() => setEarTab(t.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                earTab === t.id
                  ? 'bg-[var(--pg-accent-amber)] text-slate-950 border-transparent'
                  : 'bg-[var(--pg-bg-recessed)] border-[var(--pg-border)] text-[var(--pg-text-main)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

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
                    setPickedDegree(deg);
                    onRecordAttempt({
                      conceptId: `tier_6_tension_${modeId}`,
                      tier: 6,
                      keyCenter: activeKey,
                      isCorrect: isExpected
                    });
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
                    setPickedDict(opt);
                    setRevealDictNotation(true);
                    onRecordAttempt({
                      conceptId: 'tier_6_book_closed_dictation',
                      tier: 6,
                      keyCenter: activeKey,
                      isCorrect: isExpected
                    });
                  }}
                  className={`rounded-xl border p-3 text-xs font-bold text-left transition ${cls}`}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          {(pickedDict || revealDictNotation) && (
            <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-elevated)] p-3 text-xs space-y-1">
              <div className="font-mono font-bold text-[var(--pg-accent-amber)]">
                Roman: {dictPrompt.romanProgression} · NNS: {dictPrompt.nnsProgression}
              </div>
              <p className="text-[var(--pg-text-muted)]">{dictPrompt.explanation}</p>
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
            <div className="rounded-lg border border-sky-500/40 bg-sky-500/10 p-2.5 text-xs font-mono flex items-center justify-between">
              <span>Live YIN Pitch Detector:</span>
              <span className="font-bold text-sky-200">
                {micPitch
                  ? `${micPitch.noteNameWithOctave} (${micPitch.centsDeviation >= 0 ? `+${micPitch.centsDeviation}` : micPitch.centsDeviation}¢)`
                  : 'Sing or play a tone…'}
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
                    setPickedMotion(opt);
                    onRecordAttempt({
                      conceptId: 'tier_6_dual_voice',
                      tier: 6,
                      keyCenter: activeKey,
                      isCorrect: isExpected
                    });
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
              <button
                type="button"
                onClick={() => {
                  setDualSeed(s => s + 1);
                  setPickedMotion(null);
                }}
                className="text-[var(--pg-accent-amber)] font-bold hover:underline"
              >
                Next Dual-Voice Drill →
              </button>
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
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-lg bg-[var(--pg-bg-recessed)] border border-[var(--pg-border)] font-mono text-xs font-bold">
                Take {Math.min(esrTakes, 2)} / {esrEtude.maxTakes}
              </span>
              <button
                type="button"
                onClick={() => {
                  if (esrTakes >= esrEtude.maxTakes) {
                    setEsrSeed(s => s + 1);
                    setEsrTakes(0);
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
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)]"
              >
                Fresh Passage
              </button>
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
    </div>
  );
};
