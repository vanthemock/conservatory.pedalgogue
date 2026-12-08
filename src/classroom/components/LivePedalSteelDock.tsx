// ============================================================================
// PEDALGOGUE CONSERVATORY — LIVE INTERACTIVE PEDAL STEEL DOCK
// Bi-directional Classroom Instrument powered by Pedalgogue's real
// PedalSteelGuitar + PedalKneeLeverBay + clickable/strummable fretboard
// + continuous cents Tone-Bar slider + real-time chord/pull readout
// ============================================================================

import React, { useEffect, useMemo, useState } from 'react';
import { Sliders, Sparkles, Volume2 } from 'lucide-react';
import { CopedentData, NeckType } from '../../types/pedalSteel';
import {
  COPEDENT_PRESETS,
  C6_EXCLUSIVITY,
  E9_EXCLUSIVITY,
  LAP_EXCLUSIVITY,
  U12_EXCLUSIVITY
} from '../../constants/copedents';
import { Note, PedalSteelGuitar } from '../../utils/musicTheory';
import { PedalKneeLeverBay } from '../../components/PedalKneeLeverBay';
import { SatbVoiceId } from '../../theory/satbScoreModel';
import { SpelledPitch } from '../../theory/spelledPitch';
import { projectSatbSliceToSteel } from '../../theory/satbSteelProjector';
import { soundEngine } from '../../services/soundEngine';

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
}

function getExclusivity(neck: NeckType) {
  if (neck === 'c6') return C6_EXCLUSIVITY;
  if (neck === 'u12') return U12_EXCLUSIVITY;
  if (neck === 'lap') return LAP_EXCLUSIVITY;
  return E9_EXCLUSIVITY;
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
  showMicrotonalBar = false
}) => {
  const [actuated, setActuated] = useState<Record<string, boolean>>({});
  const [barFret, setBarFret] = useState<number>(3);
  const [selectedStrings, setSelectedStrings] = useState<Record<number, number>>({
    2: 3,
    3: 3,
    4: 3,
    5: 3
  });
  const [fretWindowStart, setFretWindowStart] = useState<number>(0);
  const [useJustIntonation, setUseJustIntonation] = useState<boolean>(true);
  const [barCentsOffset, setBarCentsOffset] = useState<number>(0);

  const activeCopedent = copedentMap[activeNeck];
  const psg = useMemo(() => {
    const inst = new PedalSteelGuitar(activeCopedent, getExclusivity(activeNeck));
    inst.applyActuatedState(actuated);
    return inst;
  }, [activeCopedent, activeNeck, actuated]);

  // Reset actuation safely when neck changes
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
    const basePsg = new PedalSteelGuitar(activeCopedent, getExclusivity(activeNeck));
    const candidates = projectSatbSliceToSteel(targetVoices, basePsg, {
      neckId: activeNeck,
      copedentLabel: COPEDENT_PRESETS[activePresetKeys[activeNeck]]?.label || activeNeck.toUpperCase(),
      mode: 'exact_or_folded',
      allowSlants: false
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
    setFretWindowStart(best.fret > 11 ? 10 : 0);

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

  const visibleFrets = Array.from({ length: 13 }, (_, i) => fretWindowStart + i).filter(f => f <= 24);
  const activeMechNames = Object.keys(actuated).filter(k => actuated[k]);

  return (
    <div className="luthier-surface rounded-2xl border border-[var(--pg-border)] p-3.5 sm:p-4 space-y-3 text-xs">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--pg-border)] pb-2.5">
        <div className="space-y-0.5">
          <div className="text-[11px] font-mono font-bold text-[var(--pg-accent-amber)] flex items-center gap-1.5">
            <Sliders className="w-3.5 h-3.5" />
            <span>LIVE BI-DIRECTIONAL PEDAL STEEL SANDBOX ({activeNeck.toUpperCase()})</span>
          </div>
          {contextLabel && (
            <div className="text-[11px] text-[var(--pg-text-muted)]">{contextLabel}</div>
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

      {/* Interactive Clickable/Strummable Fretboard Grid */}
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="font-mono">
            <strong>Bar:</strong> Fret {barFret} ·{' '}
            <strong>Active Pedals/Levers:</strong>{' '}
            {activeMechNames.length > 0 ? activeMechNames.join(' + ') : 'Open (None)'}
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setFretWindowStart(0)}
              className={`px-2 py-0.5 rounded border ${
                fretWindowStart === 0 ? 'border-[var(--pg-border-accent)] font-bold' : 'border-[var(--pg-border)]'
              }`}
            >
              Frets 0–12
            </button>
            <button
              type="button"
              onClick={() => setFretWindowStart(12)}
              className={`px-2 py-0.5 rounded border ${
                fretWindowStart === 12 ? 'border-[var(--pg-border-accent)] font-bold' : 'border-[var(--pg-border)]'
              }`}
            >
              Frets 12–24
            </button>
          </div>
        </div>

        <div className="conservatory-scroll overflow-x-auto rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-2">
          <table className="w-full min-w-[600px] border-collapse text-center font-mono text-[10px]">
            <thead>
              <tr>
                <th className="p-1 text-left w-16 text-[var(--pg-text-muted)]">Str</th>
                {visibleFrets.map(f => (
                  <th key={f} className="p-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setBarFret(f);
                        const moved: Record<number, number> = {};
                        Object.keys(selectedStrings).forEach(s => {
                          moved[Number(s)] = f;
                        });
                        setSelectedStrings(moved);
                      }}
                      className={`w-full py-0.5 rounded font-bold ${
                        barFret === f
                          ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)]'
                          : 'text-[var(--pg-text-muted)] hover:bg-[var(--pg-bg-card)]'
                      }`}
                    >
                      F{f}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {psg.notes.map((openStr, sIdx) => {
                if (!openStr) return null;
                return (
                  <tr key={sIdx} className="border-t border-[var(--pg-border)]/40">
                    <td className="p-1 text-left font-bold text-[var(--pg-text-muted)] whitespace-nowrap">
                      S{sIdx + 1} {openStr}
                    </td>
                    {visibleFrets.map(f => {
                      const cell = psg.getNoteAt(sIdx, f);
                      const isPicked = selectedStrings[sIdx] === f;
                      const isBarLine = f === barFret;
                      return (
                        <td key={f} className={`p-0.5 ${isBarLine ? 'bg-amber-500/10' : ''}`}>
                          <button
                            type="button"
                            onClick={() => {
                              setBarFret(f);
                              setSelectedStrings(prev => {
                                const copy = { ...prev };
                                if (copy[sIdx] === f) {
                                  delete copy[sIdx];
                                } else {
                                  copy[sIdx] = f;
                                }
                                return copy;
                              });
                              if (cell.note) {
                                soundEngine.init();
                                soundEngine.playNote(cell.note, {
                                  duration: 1.1,
                                  centsOffset: barCentsOffset,
                                  timbreOverride: 'pedal_steel',
                                  stringIdx: sIdx,
                                  fret: f,
                                  ignoreSatbMixer: true
                                });
                              }
                            }}
                            className={`w-full py-1 rounded text-[10px] transition ${
                              isPicked
                                ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] font-bold shadow'
                                : cell.delta > 0
                                ? 'bg-amber-500/15 text-amber-200 hover:bg-amber-500/30'
                                : cell.delta < 0
                                ? 'bg-sky-500/15 text-sky-200 hover:bg-sky-500/30'
                                : 'text-[var(--pg-text-main)] hover:bg-[var(--pg-bg-card)]'
                            }`}
                          >
                            {cell.note ? cell.note.name.replace(/\d+$/, '') : '—'}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Live Sounding Pitch Readout */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] px-3 py-2 text-[11px]">
        <div>
          <strong>Sounding Grip:</strong>{' '}
          {soundingNotes.length > 0
            ? soundingNotes.map(n => `S${n.stringIdx + 1}:${n.note.name}`).join(' · ')
            : 'Click any fret/string cells above to build a grip'}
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
