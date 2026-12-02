import React from 'react';
import { Gauge, Mic, MicOff, Volume2, X } from 'lucide-react';
import { PedalSteelGuitar, Note } from '../../utils/musicTheory';
import { soundEngine } from '../../services/soundEngine';
import {
  SweetenedTuningTarget,
  TunerTemperament,
  buildCopedentTuningTargets,
  matchPitchToTuningTarget
} from '../../utils/sweetenedTunerEngine';
import { YinPitchResult } from '../../utils/pitchYin';

interface SweetenedTunerModalProps {
  isOpen: boolean;
  onClose: () => void;
  psg: PedalSteelGuitar;
  rootNote: string;
}

export const SweetenedTunerModal: React.FC<SweetenedTunerModalProps> = ({
  isOpen,
  onClose,
  psg,
  rootNote
}) => {
  const [temperament, setTemperament] = React.useState<TunerTemperament>('sweetened_ji');
  const [activeTab, setActiveTab] = React.useState<'open' | 'pull'>('open');
  const [lockedTargetId, setLockedTargetId] = React.useState<string | null>(null);
  const [micActive, setMicActive] = React.useState(false);
  const [micError, setMicError] = React.useState<string | null>(null);
  const [pitchReading, setPitchReading] = React.useState<YinPitchResult | null>(null);

  const allTargets = React.useMemo(
    () => buildCopedentTuningTargets(psg, rootNote || 'E', 440, temperament),
    [psg, rootNote, temperament]
  );

  const visibleTargets = React.useMemo(
    () => allTargets.filter(t => t.kind === activeTab),
    [allTargets, activeTab]
  );

  const matched = React.useMemo(() => {
    if (!pitchReading) return null;
    return matchPitchToTuningTarget(pitchReading.freqHz, allTargets, lockedTargetId);
  }, [pitchReading, allTargets, lockedTargetId]);

  React.useEffect(() => {
    if (!isOpen && micActive) {
      soundEngine.stopMicPitchTracking();
      setMicActive(false);
    }
    return () => {
      soundEngine.stopMicPitchTracking();
    };
  }, [isOpen, micActive]);

  if (!isOpen) return null;

  const toggleMic = async () => {
    if (micActive) {
      soundEngine.stopMicPitchTracking();
      setMicActive(false);
      setPitchReading(null);
      return;
    }
    setMicError(null);
    soundEngine.init();
    const res = await soundEngine.startMicPitchTracking(detected => {
      if (detected && detected.confidence >= 0.68) {
        setPitchReading(detected);
      }
    });
    if (res.ok) {
      setMicActive(true);
    } else {
      setMicError(res.error || 'Could not access microphone.');
    }
  };

  const playReferenceTarget = (t: SweetenedTuningTarget) => {
    soundEngine.init();
    soundEngine.playNote(new Note(t.midi), {
      centsOffset: t.sweetenedCentsOffset,
      duration: 1.5,
      timbreOverride: 'pedal_steel'
    });
  };

  const centsClamped = matched ? Math.max(-50, Math.min(50, matched.centsError)) : 0;
  const meterPercent = ((centsClamped + 50) / 100) * 100;

  return (
    <div
      data-testid="sweetened-tuner-modal"
      className="fixed inset-0 z-[9990] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 font-ui"
      onClick={onClose}
    >
      <div
        className="luthier-popover w-full max-w-2xl p-4 sm:p-5 space-y-4 max-h-[90dvh] overflow-y-auto studio-scroll shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b" style={{ borderColor: 'var(--pg-border)' }}>
          <div className="flex items-center gap-2">
            <Gauge className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="font-display text-lg font-semibold" style={{ color: 'var(--pg-text-main)' }}>
                Copedent-Aware Pedal Steel Tuner
              </h2>
              <p className="font-mono text-[11px] text-slate-400">
                Sweetened Just Intonation &amp; Equal 440Hz nylon-nut stop targets for your active neck.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Tuner"
            className="luthier-btn h-8 w-8 p-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode & Temperament Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-lg luthier-well p-0.5 text-xs font-mono">
            <button
              type="button"
              data-testid="tuner-tab-open"
              onClick={() => {
                setActiveTab('open');
                setLockedTargetId(null);
              }}
              className={`px-3 py-1.5 rounded-md font-bold cursor-pointer ${
                activeTab === 'open' ? 'luthier-btn-brass' : 'text-slate-300'
              }`}
            >
              Open Strings ({allTargets.filter(t => t.kind === 'open').length})
            </button>
            <button
              type="button"
              data-testid="tuner-tab-pulls"
              onClick={() => {
                setActiveTab('pull');
                setLockedTargetId(null);
              }}
              className={`px-3 py-1.5 rounded-md font-bold cursor-pointer ${
                activeTab === 'pull' ? 'luthier-btn-brass' : 'text-slate-300'
              }`}
            >
              Copedent Pull Stops ({allTargets.filter(t => t.kind === 'pull').length})
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="tuner-temperament-toggle"
              onClick={() => setTemperament(prev => (prev === 'sweetened_ji' ? 'equal' : 'sweetened_ji'))}
              className="luthier-btn px-2.5 py-1.5 text-xs font-mono text-amber-300"
            >
              {temperament === 'sweetened_ji' ? 'Sweetened JI' : 'Equal 440Hz'}
            </button>
            <button
              type="button"
              data-testid="tuner-mic-toggle-btn"
              onClick={toggleMic}
              className={`px-3 py-1.5 rounded-lg font-mono text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                micActive ? 'bg-rose-600 text-white' : 'bg-emerald-600 hover:bg-emerald-500 text-white'
              }`}
            >
              {micActive ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              <span>{micActive ? 'Stop Mic' : 'Start Mic Tuner'}</span>
            </button>
          </div>
        </div>

        {micError && (
          <div className="p-2 rounded-lg border border-rose-500/40 bg-rose-950/40 text-rose-200 font-mono text-xs">
            {micError}
          </div>
        )}

        {/* Live Cent Gauge */}
        <div className="p-3.5 rounded-xl luthier-well space-y-2.5 font-mono">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400">
              {matched ? `Tracking: ${matched.target.label} (${matched.target.noteName})` : micActive ? 'Listening for steady steel pitch...' : 'Click any card below to audition target or start mic.'}
            </span>
            <span
              className={`font-black text-sm ${
                matched
                  ? matched.inTune
                    ? 'text-emerald-400'
                    : 'text-amber-300'
                  : 'text-slate-500'
              }`}
            >
              {matched
                ? `${matched.centsError > 0 ? '+' : ''}${matched.centsError}¢ · ${pitchReading?.freqHz} Hz`
                : 'Target A4 = 440 Hz'}
            </span>
          </div>

          <div className="relative h-4 rounded-full bg-slate-950 border border-slate-700 overflow-hidden">
            <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-5 bg-emerald-500/25 border-x border-emerald-400/50" />
            <div className="absolute inset-y-0 left-1/2 w-0.5 bg-emerald-300" />
            {matched && (
              <div
                className={`absolute top-0.5 bottom-0.5 w-2.5 -ml-1.25 rounded-full transition-all duration-75 ${
                  matched.inTune ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]' : 'bg-amber-400'
                }`}
                style={{ left: `${meterPercent}%` }}
              />
            )}
          </div>

          <div className="flex justify-between text-[10px] text-slate-500">
            <span>-50¢ Flat</span>
            <span>0¢ Target ({temperament === 'sweetened_ji' ? 'Cabinet JI' : 'ET'})</span>
            <span>+50¢ Sharp</span>
          </div>
        </div>

        {/* Target Matrix */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-64 overflow-y-auto studio-scroll pr-1 font-mono text-xs">
          {visibleTargets.map(t => {
            const isLocked = lockedTargetId === t.id;
            const isMatched = matched?.target.id === t.id;
            return (
              <button
                key={t.id}
                type="button"
                data-testid={`tuner-target-${t.id}`}
                onClick={() => {
                  setLockedTargetId(prev => (prev === t.id ? null : t.id));
                  playReferenceTarget(t);
                }}
                className={`p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                  isLocked || isMatched
                    ? 'border-amber-400 bg-amber-500/15'
                    : 'border-slate-800 bg-slate-900/90 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-bold text-white">{t.label}</span>
                  <span className="text-amber-300 font-black">{t.noteName}</span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400 mt-1">
                  <span>{t.targetHz.toFixed(1)} Hz</span>
                  <span className={t.sweetenedCentsOffset < 0 ? 'text-sky-300' : t.sweetenedCentsOffset > 0 ? 'text-emerald-300' : 'text-slate-400'}>
                    {t.sweetenedCentsOffset > 0 ? '+' : ''}
                    {t.sweetenedCentsOffset}¢
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
