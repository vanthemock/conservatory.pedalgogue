import React from 'react';
import { soundEngine } from '../services/soundEngine';
import { WorkstationMode } from '../types/pedalSteel';

interface LiveAudioStatusPillProps {
  activeMode: WorkstationMode;
  isBlindQuiz: boolean;
  pulledStringsCount?: number;
  isStrummingVisual?: boolean;
}

export const LiveAudioStatusPill: React.FC<LiveAudioStatusPillProps> = ({
  activeMode,
  isStrummingVisual = false
}) => {
  const [liveAudioText, setLiveAudioText] = React.useState<string>('');
  const [isPulsing, setIsPulsing] = React.useState<boolean>(false);
  const pulseTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeModeRef = React.useRef<WorkstationMode>(activeMode);
  activeModeRef.current = activeMode;

  React.useEffect(() => {
    if (activeMode === 'quiz') {
      setLiveAudioText('');
    }
  }, [activeMode]);

  React.useEffect(() => {
    const unsubNote = soundEngine.subscribeLiveNote(({ noteName, freq, stringIdx, fret }) => {
      if (activeModeRef.current === 'quiz') return;
      const loc =
        stringIdx !== null && stringIdx !== undefined && fret !== null && fret !== undefined
          ? `S${stringIdx + 1} F${fret} `
          : '';
      const nextText = `♪ ${loc}(${noteName}) • ${freq.toFixed(1)} Hz`;
      setLiveAudioText(prev => (prev === nextText ? prev : nextText));
    });

    const unsubPulse = soundEngine.subscribeAudioPulse((durationMs: number) => {
      setIsPulsing(true);
      if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
      pulseTimerRef.current = setTimeout(() => {
        setIsPulsing(false);
      }, durationMs);
    });

    return () => {
      unsubNote();
      unsubPulse();
      if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
    };
  }, []);

  if (!liveAudioText) {
    return null;
  }

  const activeAudioGlow = isStrummingVisual || isPulsing;

  return (
    <div className="hidden md:flex items-center gap-2 text-xs font-mono text-slate-400 tabular-nums max-w-[230px] min-w-0">
      <span aria-hidden="true" className="text-slate-700 shrink-0">|</span>
      <span
        data-testid="fretboard-live-audio-status"
        className={`truncate transition-colors ${
          activeAudioGlow ? 'text-emerald-300 font-bold' : 'text-sky-300'
        }`}
      >
        {liveAudioText}
      </span>
    </div>
  );
};
