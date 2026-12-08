// ============================================================================
// PEDALGOGUE CONSERVATORY — LIVE BI-DIRECTIONAL PEDAL STEEL DOCK
// Uses the authentic OG luthier <Fretboard /> + <PedalKneeLeverBay /> +
// continuous cents Tone-Bar slider + horizontal Pedalgogue Concept Transfers.
// ============================================================================

import React, { useEffect, useMemo, useState } from 'react';
import { Sliders, Sparkles, Volume2 } from 'lucide-react';
import { CopedentData, NeckType } from '../../types/pedalSteel';
import { COPEDENT_PRESETS } from '../../constants/copedents';
import { Note, PedalSteelGuitar } from '../../utils/musicTheory';
import { PedalKneeLeverBay } from '../../components/PedalKneeLeverBay';
import { SatbVoiceId } from '../../theory/satbScoreModel';
import { formatSpelledPitch, SpelledPitch, spelledPitchToMidi } from '../../theory/spelledPitch';
import { projectSatbSliceToSteel } from '../../theory/satbSteelProjector';
import { soundEngine } from '../../services/soundEngine';
import { AuthenticSteelFretboard } from './AuthenticSteelFretboard';
import { ConceptSendMenu } from './ConceptSendMenu';
import {
  buildGripCandidateFromMidis,
  conceptToContextAttrs,
  getExclusivityForNeck
} from '../conservatoryConceptBus';
import type { ConservatoryConceptPayload } from '../../types/studioBridge';

interface LivePedalSteelDockProps {
  activeNeck: NeckType;
  onNeckChange: (neck: NeckType) => void;
  copedentMap: Record<NeckType, CopedentData>;
  activePresetKeys: Record<NeckType, string>;
  onSelectPresetKey: (neck: NeckType, key: string) => void;
  onOpenCopedentModal: () => void;
  targetVoices?: Partial<Record<SatbVoiceId, SpelledPitch | null>>;
  contextLabel?: string;
  showMicrotonalBar?: boolean;
  activeKey?: string;
}

export const LivePedalSteelDock: React.FC<LivePedalSteelDockProps> = ({
  activeNeck,
  onNeckChange,
  copedentMap,
  activePresetKeys,
  onSelectPresetKey,
  onOpenCopedentModal,
  targetVoices,
  contextLabel,
  showMicrotonalBar = false,
  activeKey = 'C'
}) => {
  const [actuated, setActuated] = useState<Record<string, boolean>>({});
  const [barFret, setBarFret] = useState<number>(3);
  const [selectedStrings, setSelectedStrings] = useState<Record<number, number>>({
    2: 3,
    3: 3,
    4: 3,
    5: 3
  });
  const [useJustIntonation, setUseJustIntonation] = useState<boolean>(true);
  const [barCentsOffset, setBarCentsOffset] = useState<number>(0);

  const activeCopedent = copedentMap[activeNeck];
  const psg = useMemo(() => {
    const inst = new PedalSteelGuitar(activeCopedent, getExclusivityForNeck(activeNeck));
    inst.applyActuatedState(actuated);
    return inst;
  }, [activeCopedent, activeNeck, actuated]);

  useEffect(() => {
    setActuated({});
  }, [activeNeck]);

  const handleToggleMechanism = (mech: string) => {
    setActuated(prev => {
      const next = { ...prev };
      const turningOn = !next[mech];
      if (turningOn) {
        const excl = psg.exclusivityRules[mech] || [];
        excl.forEach(e => {
          next[e] = false;
        });
      }
      next[mech] = turningOn;
      return next;
    });
  };

  const handleAutoProjectCourseVoices = () => {
    if (!targetVoices) return;
    const basePsg = new PedalSteelGuitar(activeCopedent, getExclusivityForNeck(activeNeck));
    const candidates = projectSatbSliceToSteel(targetVoices, basePsg, {
      neckId: activeNeck,
      copedentLabel: COPEDENT_PRESETS[activePresetKeys[activeNeck]]?.label || activeNeck.toUpperCase(),
      mode: 'exact_or_folded',
      allowSlants: true
    });
    const best = candidates[0];
    if (!best) return;
    const nextActuated: Record<string, boolean> = {};
    best.mechanisms.forEach(m => {
      nextActuated[m] = true;
    });
    const nextStrings: Record<number, number> = {};
    best.assignments.forEach(a => {
      nextStrings[a.stringIdx] = a.fret;
    });
    setActuated(nextActuated);
    setBarFret(best.fret);
    setSelectedStrings(nextStrings);

    soundEngine.init();
    [...best.assignments]
      .sort((a, b) => a.soundingMidi - b.soundingMidi)
      .forEach((a, idx) => {
        soundEngine.playNote(new Note(a.soundingMidi), {
          delay: idx * 0.032,
          duration: 1.4,
          centsOffset: barCentsOffset,
          timbreOverride: 'pedal_steel',
          stringIdx: a.stringIdx,
          fret: a.fret,
          ignoreSatbMixer: true
        });
      });
  };

  // Compute current sounding notes across selectedStrings
  const soundingNotes = useMemo(() => {
    return Object.entries(selectedStrings)
      .map(([sStr, f]) => {
        const sIdx = Number(sStr);
        const cell = psg.getNoteAt(sIdx, f);
        return cell.note
          ? { stringIdx: sIdx, fret: f, note: cell.note, delta: cell.delta }
          : null;
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => a.note.num - b.note.num);
  }, [psg, selectedStrings]);

  const handleStrumGrip = () => {
    soundEngine.init();
    soundingNotes.forEach((item, idx) => {
      soundEngine.playNote(item.note, {
        delay: idx * 0.035,
        duration: 1.5,
        centsOffset: barCentsOffset,
        timbreOverride: 'pedal_steel',
        stringIdx: item.stringIdx,
        fret: item.fret,
        ignoreSatbMixer: true
      });
    });
  };

  const activeMechNames = Object.keys(actuated).filter(k => actuated[k]);

  const dockConceptPayload: ConservatoryConceptPayload = useMemo(() => {
    const midis = soundingNotes.map(n => n.note.num);
    return {
      kind: 'chord',
      title: contextLabel ? `${activeNeck.toUpperCase()} Dock · ${contextLabel.split(':')[0]}` : `${activeNeck.toUpperCase()} Dock Grip`,
      subtitle: `Fret ${barFret} · ${activeMechNames.length ? activeMechNames.join('+') : 'Open'} · ${soundingNotes.map(n => n.note.name.replace(/\d+$/, '')).join('-')}`,
      root: soundingNotes[0]?.note.name.replace(/\d+$/, '') || activeKey,
      midis,
      recommendedNeck: activeNeck,
      fret: barFret,
      mechs: activeMechNames,
      stringIndices: soundingNotes.map(n => n.stringIdx)
    };
  }, [soundingNotes, contextLabel, activeNeck, barFret, activeMechNames, activeKey]);

  const targetSummary = useMemo(() => {
    if (!targetVoices) return null;
    const ordered = (['B', 'T', 'A', 'S'] as SatbVoiceId[])
      .filter(v => Boolean(targetVoices[v]))
      .map(v => `${v}:${formatSpelledPitch(targetVoices[v]!, 'unicode', false)}`);
    return ordered.length ? ordered.join(' · ') : null;
  }, [targetVoices]);

  return (
    <div
      className="luthier-surface rounded-2xl border border-[var(--pg-border)] p-3.5 sm:p-4 space-y-3 text-xs"
      {...conceptToContextAttrs(dockConceptPayload)}
    >
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--pg-border)] pb-2.5">
        <div className="space-y-0.5 min-w-0 flex-1">
          <div className="text-[11px] font-mono font-bold text-[var(--pg-accent-amber)] flex items-center gap-1.5">
            <Sliders className="w-3.5 h-3.5 shrink-0" />
            <span>LIVE BI-DIRECTIONAL PEDALGOGUE INSTRUMENT DOCK ({activeNeck.toUpperCase()})</span>
          </div>
          {contextLabel && (
            <div className="text-[11px] text-[var(--pg-text-muted)] truncate">{contextLabel}</div>
          )}
          {targetSummary && (
            <div className="text-[10.5px] font-mono text-emerald-300">
              Projected Lesson Voices: {targetSummary}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(['e9', 'c6', 'u12', 'lap'] as const).map(n => (
            <button
              key={n}
              type="button"
              onClick={() => onNeckChange(n)}
              className={`px-2.5 py-1 rounded-lg font-bold border ${
                activeNeck === n
                  ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent'
                  : 'bg-[var(--pg-bg-recessed)] border-[var(--pg-border)]'
              }`}
            >
              {n.toUpperCase()}
            </button>
          ))}
          {targetVoices && (
            <button
              type="button"
              onClick={handleAutoProjectCourseVoices}
              className="px-2.5 py-1 rounded-lg font-bold border border-emerald-500/40 bg-emerald-500/15 text-emerald-200 inline-flex items-center gap-1"
            >
              <Sparkles className="w-3.5 h-3.5" /> Snap to Lesson Chord
            </button>
          )}
          <ConceptSendMenu payload={dockConceptPayload} label="Send Grip ▾" compact />
          <button
            type="button"
            onClick={handleStrumGrip}
            className="luthier-btn-primary px-3 py-1 rounded-lg font-bold inline-flex items-center gap-1"
          >
            <Volume2 className="w-3.5 h-3.5" /> Strum Grip
          </button>
        </div>
      </div>

      {/* Continuous Microtonal Tone-Bar Calibration Slider (for Acoustics / JI / Spectral Modules) */}
      {showMicrotonalBar && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-amber-200">
              Continuous Tone-Bar Intonation Offset:{' '}
              <span className="font-mono">
                {barCentsOffset > 0 ? `+${barCentsOffset}` : barCentsOffset}¢
              </span>
            </span>
            <div className="flex flex-wrap items-center gap-1">
              {[
                { label: '12-TET (0¢)', val: 0 },
                { label: 'Pure 5:4 M3 (-14¢)', val: -14 },
                { label: '7th Partial (-31¢)', val: -31 },
                { label: 'Quarter-Tone (-50¢)', val: -50 }
              ].map(p => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setBarCentsOffset(p.val)}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                    barCentsOffset === p.val
                      ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent'
                      : 'bg-[var(--pg-bg-card)] border-[var(--pg-border)]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
          <input
            aria-label="Continuous Tone-Bar Cents Offset"
            type="range"
            min={-50}
            max={50}
            step={1}
            value={barCentsOffset}
            onChange={e => setBarCentsOffset(Number(e.target.value))}
            className="w-full accent-[var(--pg-accent-amber)]"
          />
        </div>
      )}

      {/* Authentic Proportional-Fret OG Pedalgogue Fingerboard */}
      <AuthenticSteelFretboard
        currentNeck={activeNeck}
        psg={psg}
        activeKey={activeKey}
        highlightedFret={barFret}
        onFretChange={setBarFret}
        selectedStrings={selectedStrings}
        onSelectStrings={setSelectedStrings}
        activeMode="gripanalyzer"
        activePresetKey={activePresetKeys[activeNeck]}
        onSelectPresetKey={key => onSelectPresetKey(activeNeck, key)}
        onPedalToggle={handleToggleMechanism}
        onReleaseAllMechs={() => setActuated({})}
        onOpenCopedentStudio={onOpenCopedentModal}
        centsOffset={barCentsOffset}
        conceptTitle={dockConceptPayload.title}
        compact
      />

      {/* Live Sounding Pitch Readout */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] px-3 py-2 text-[11px]">
        <div className="flex flex-wrap items-center gap-2">
          <span>
            <strong>Bar:</strong> Fret {barFret}
          </span>
          <span>·</span>
          <span>
            <strong>Pedals/Levers:</strong>{' '}
            {activeMechNames.length > 0 ? activeMechNames.join(' + ') : 'Open'}
          </span>
          <span>·</span>
          <span>
            <strong>Sounding Grip:</strong>{' '}
            {soundingNotes.length > 0
              ? soundingNotes.map(n => `S${n.stringIdx + 1}:${n.note.name}`).join(' · ')
              : 'Tap any strings on the fretboard above to build a grip'}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setSelectedStrings({})}
          className="text-[11px] font-semibold text-[var(--pg-accent-amber)] hover:underline"
        >
          Clear Grip
        </button>
      </div>

      {/* Pedalgogue Real Interactive Cast-Metal Pedal & Knee Lever Rack */}
      <PedalKneeLeverBay
        currentNeck={activeNeck}
        psg={psg}
        activePresetKey={activePresetKeys[activeNeck]}
        onSelectPresetKey={key => onSelectPresetKey(activeNeck, key)}
        onPedalToggle={handleToggleMechanism}
        onReleaseAllMechs={() => setActuated({})}
        onOpenCopedentStudio={onOpenCopedentModal}
        highlightedFret={barFret}
        useJustIntonation={useJustIntonation}
        onToggleJustIntonation={() => setUseJustIntonation(v => !v)}
        variant="mechanical"
      />
    </div>
  );
};
