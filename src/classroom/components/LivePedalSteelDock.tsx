// ============================================================================
// PEDALGOGUE CONSERVATORY — LIVE BI-DIRECTIONAL PEDAL STEEL DOCK
// Uses the authentic OG luthier <Fretboard /> + <PedalKneeLeverBay /> +
// continuous cents Tone-Bar slider + horizontal Pedalgogue Concept Transfers.
// ============================================================================

import React, { useEffect, useMemo, useState } from 'react';
import { PictureInPicture2, Sliders, Sparkles, Volume2 } from 'lucide-react';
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
  getExclusivityForNeck,
  useConservatoryStudioBus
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
  const bus = useConservatoryStudioBus();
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
  const [snapCandidateIdx, setSnapCandidateIdx] = useState<number>(0);
  const [lastSnappedKey, setLastSnappedKey] = useState<string>('');
  const [snapNotice, setSnapNotice] = useState<string | null>(null);
  const [nowPlayingLabel, setNowPlayingLabel] = useState<string | null>(null);

  const activeCopedent = copedentMap[activeNeck];
  const psg = useMemo(() => {
    const inst = new PedalSteelGuitar(activeCopedent, getExclusivityForNeck(activeNeck));
    inst.applyActuatedState(actuated);
    return inst;
  }, [activeCopedent, activeNeck, actuated]);

  const targetVoiceSignature = useMemo(() => {
    if (!targetVoices) return '';
    return (['B', 'T', 'A', 'S'] as SatbVoiceId[])
      .map(v => (targetVoices[v] ? `${v}:${spelledPitchToMidi(targetVoices[v]!)}` : ''))
      .filter(Boolean)
      .join('|');
  }, [targetVoices]);

  const snapSolutions = useMemo(() => {
    if (!targetVoices) return [];
    const basePsg = new PedalSteelGuitar(activeCopedent, getExclusivityForNeck(activeNeck));
    const candidates = projectSatbSliceToSteel(targetVoices, basePsg, {
      neckId: activeNeck,
      copedentLabel: COPEDENT_PRESETS[activePresetKeys[activeNeck]]?.label || activeNeck.toUpperCase(),
      mode: 'exact_or_folded',
      allowSlants: true
    });

    const mapped = candidates.map(c => ({
      fret: c.fret,
      mechanisms: c.mechanisms.filter(m => m && m !== 'Open'),
      mechLabel: c.mechLabel || (c.mechanisms.length ? c.mechanisms.join('+') : 'Open'),
      strings: c.assignments.reduce<Record<number, number>>((acc, a) => {
        acc[a.stringIdx] = a.fret;
        return acc;
      }, {}),
      midis: [...c.assignments]
        .sort((a, b) => a.soundingMidi - b.soundingMidi)
        .map(a => ({ midi: a.soundingMidi, stringIdx: a.stringIdx, fret: a.fret }))
    }));

    if (mapped.length > 0) return mapped;

    // Guaranteed fallback via Pedalgogue Grip Candidate solver so Snap never silently fails
    const targetMidis = (['B', 'T', 'A', 'S'] as SatbVoiceId[])
      .map(v => targetVoices[v])
      .filter((p): p is SpelledPitch => Boolean(p))
      .map(spelledPitchToMidi);
    if (targetMidis.length === 0) return [];

    const fallback = buildGripCandidateFromMidis(targetMidis, basePsg, {
      neckId: activeNeck,
      chordRoot: activeKey
    });
    const fallbackStrings: Record<number, number> = {};
    const fallbackMidis: Array<{ midi: number; stringIdx: number; fret: number }> = [];
    fallback.strings.forEach((role, sIdx) => {
      if (!role) return;
      const f = fallback.stringFrets?.[sIdx] ?? fallback.fret;
      fallbackStrings[sIdx] = f;
      const cell = fallback.notesData?.[sIdx] || basePsg.getNoteAt(sIdx, f);
      if (cell?.note) {
        fallbackMidis.push({ midi: cell.note.num, stringIdx: sIdx, fret: f });
      }
    });
    fallbackMidis.sort((a, b) => a.midi - b.midi);
    return [
      {
        fret: fallback.fret,
        mechanisms: (fallback.mechList || []).filter(m => m && m !== 'Open'),
        mechLabel: fallback.mechLabel || 'Open',
        strings: fallbackStrings,
        midis: fallbackMidis
      }
    ];
  }, [targetVoices, activeCopedent, activeNeck, activePresetKeys, activeKey]);

  const applySnapSolution = (
    sol: (typeof snapSolutions)[number],
    idx: number,
    total: number,
    audition: boolean
  ) => {
    const nextActuated: Record<string, boolean> = {};
    sol.mechanisms.forEach(m => {
      nextActuated[m] = true;
    });
    setActuated(nextActuated);
    setBarFret(sol.fret);
    setSelectedStrings(sol.strings);
    setSnapCandidateIdx(idx);
    setLastSnappedKey(`${targetVoiceSignature}@${activeNeck}`);
    setSnapNotice(
      `Snapped to Fret ${sol.fret} (${sol.mechLabel})${total > 1 ? ` · Pocket ${idx + 1}/${total}` : ''}`
    );

    if (audition) {
      soundEngine.init();
      sol.midis.forEach((a, i) => {
        soundEngine.playNote(new Note(a.midi), {
          delay: i * 0.032,
          duration: 1.4,
          centsOffset: barCentsOffset,
          timbreOverride: 'pedal_steel',
          stringIdx: a.stringIdx,
          fret: a.fret,
          ignoreSatbMixer: true
        });
      });
    }
  };

  // Auto-sync fretboard silently when lesson chord or active neck changes
  useEffect(() => {
    if (snapSolutions.length > 0) {
      applySnapSolution(snapSolutions[0], 0, snapSolutions.length, false);
    } else {
      setActuated({});
      setSnapNotice(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetVoiceSignature, activeNeck]);

  // Live playback mirror: whenever ANY example plays across the app, display it immediately on the embedded fretboard
  useEffect(() => {
    const proj = bus.liveFretboardProjection;
    if (!proj || (!proj.midis.length && !proj.voices)) return;
    const basePsg = new PedalSteelGuitar(activeCopedent, getExclusivityForNeck(activeNeck));
    const candidates = proj.voices
      ? projectSatbSliceToSteel(proj.voices, basePsg, {
          neckId: activeNeck,
          copedentLabel:
            COPEDENT_PRESETS[activePresetKeys[activeNeck]]?.label || activeNeck.toUpperCase(),
          mode: 'exact_or_folded',
          allowSlants: true
        })
      : [];

    if (candidates.length > 0) {
      const best = candidates[0];
      const nextAct: Record<string, boolean> = {};
      best.mechanisms
        .filter(m => m && m !== 'Open')
        .forEach(m => {
          nextAct[m] = true;
        });
      const nextStr: Record<number, number> = {};
      best.assignments.forEach(a => {
        nextStr[a.stringIdx] = a.fret;
      });
      setActuated(nextAct);
      setBarFret(best.fret);
      setSelectedStrings(nextStr);
      setNowPlayingLabel(
        `${proj.label || 'Playing Example'} · Fret ${best.fret} (${best.mechLabel || 'Open'})`
      );
      return;
    }

    if (proj.midis.length > 0) {
      const fallback = buildGripCandidateFromMidis(proj.midis, basePsg, {
        neckId: activeNeck,
        chordRoot: activeKey
      });
      const nextAct: Record<string, boolean> = {};
      (fallback.mechList || [])
        .filter(m => m && m !== 'Open')
        .forEach(m => {
          nextAct[m] = true;
        });
      const nextStr: Record<number, number> = {};
      fallback.strings.forEach((role, sIdx) => {
        if (!role) return;
        nextStr[sIdx] = fallback.stringFrets?.[sIdx] ?? fallback.fret;
      });
      setActuated(nextAct);
      setBarFret(fallback.fret);
      setSelectedStrings(nextStr);
      setNowPlayingLabel(
        `${proj.label || 'Playing Example'} · Fret ${fallback.fret} (${fallback.mechLabel || 'Open'})`
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bus.liveFretboardProjection?.seq]);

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
    if (snapSolutions.length === 0) return;
    setNowPlayingLabel(null);
    const sigKey = `${targetVoiceSignature}@${activeNeck}`;
    const alreadyOnCurrentSnap =
      lastSnappedKey === sigKey &&
      barFret === snapSolutions[snapCandidateIdx]?.fret;
    const nextIdx = alreadyOnCurrentSnap
      ? (snapCandidateIdx + 1) % snapSolutions.length
      : 0;
    applySnapSolution(snapSolutions[nextIdx], nextIdx, snapSolutions.length, true);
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
      {/* Top Toolbar (fixed-height status line prevents any vertical layout bounce during playback) */}
      <div className="space-y-2 border-b border-[var(--pg-border)] pb-2.5">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="text-[11px] font-mono font-bold text-[var(--pg-accent-amber)] flex items-center gap-1.5 min-w-0 truncate">
            <Sliders className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              LIVE BI-DIRECTIONAL PEDALGOGUE INSTRUMENT DOCK ({activeNeck.toUpperCase()})
            </span>
          </div>
          {bus.toggleFloatingFretboard && (
            <button
              type="button"
              onClick={bus.toggleFloatingFretboard}
              title="Open a small, draggable, resizable floating fretboard window for quick reference"
              className={`shrink-0 px-2.5 py-1 rounded-lg font-bold border text-[11px] inline-flex items-center gap-1 whitespace-nowrap transition ${
                bus.isFloatingFretboardOpen
                  ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                  : 'bg-[var(--pg-bg-recessed)] border-[var(--pg-border)] text-[var(--pg-text-main)] hover:border-[var(--pg-border-accent)]'
              }`}
            >
              <PictureInPicture2 className="w-3.5 h-3.5 shrink-0" />
              <span>{bus.isFloatingFretboardOpen ? 'Floating Active' : 'Float Window'}</span>
            </button>
          )}
        </div>

        {contextLabel && (
          <div className="h-4 leading-4 text-[11px] text-[var(--pg-text-muted)] truncate">
            {contextLabel}
          </div>
        )}

        {/* Fixed-height single-line live status row — never wraps or bounces */}
        <div className="h-6 overflow-hidden flex items-center flex-nowrap gap-2 min-w-0 text-[10.5px] font-mono tabular-nums text-emerald-300">
          {targetSummary && (
            <span className="shrink-0 truncate max-w-[45%]" title={`Projected Lesson Voices: ${targetSummary}`}>
              Voices: {targetSummary}
            </span>
          )}
          {nowPlayingLabel ? (
            <span
              className="min-w-0 truncate px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-200"
              title={nowPlayingLabel}
            >
              ▶ {nowPlayingLabel}
            </span>
          ) : snapNotice ? (
            <span
              className="min-w-0 truncate px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-200"
              title={snapNotice}
            >
              {snapNotice}
            </span>
          ) : (
            <span className="min-w-0 truncate text-[var(--pg-text-muted)]">
              Ready — click Play on any example to mirror live
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          {(['e9', 'c6', 'u12', 'lap'] as const).map(n => (
            <button
              key={n}
              type="button"
              onClick={() => onNeckChange(n)}
              className={`px-2.5 py-1 rounded-lg font-bold border whitespace-nowrap ${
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
              title={
                snapSolutions.length > 1
                  ? 'Click to snap & cycle through alternative neck pockets for this lesson chord'
                  : 'Snap bar, pedals, and strings to the lesson chord'
              }
              className="px-2.5 py-1 rounded-lg font-bold border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 inline-flex items-center gap-1 whitespace-nowrap tabular-nums transition"
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>
                Snap to Lesson Chord
                {snapSolutions.length > 1 ? ` (${snapCandidateIdx + 1}/${snapSolutions.length})` : ''}
              </span>
            </button>
          )}
          <ConceptSendMenu payload={dockConceptPayload} label="Send Grip ▾" compact />
          <button
            type="button"
            onClick={handleStrumGrip}
            className="luthier-btn-primary px-3 py-1 rounded-lg font-bold inline-flex items-center gap-1 whitespace-nowrap"
          >
            <Volume2 className="w-3.5 h-3.5 shrink-0" /> Strum Grip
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

      {/* Live Sounding Pitch Readout (fixed single-line height prevents bouncing on note count changes) */}
      <div className="h-9 overflow-hidden flex items-center justify-between gap-3 flex-nowrap rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] px-3 text-[11px] tabular-nums">
        <div className="flex items-center gap-2 min-w-0 flex-1 overflow-hidden">
          <span className="shrink-0 w-[68px] font-mono">
            <strong>Bar:</strong> F{barFret}
          </span>
          <span className="shrink-0 opacity-40">·</span>
          <span
            className="shrink-0 w-28 truncate font-mono"
            title={activeMechNames.length > 0 ? activeMechNames.join(' + ') : 'Open'}
          >
            <strong>Mechs:</strong> {activeMechNames.length > 0 ? activeMechNames.join('+') : 'Open'}
          </span>
          <span className="shrink-0 opacity-40">·</span>
          <span
            className="min-w-0 flex-1 truncate font-mono"
            title={
              soundingNotes.length > 0
                ? soundingNotes.map(n => `S${n.stringIdx + 1}:${n.note.name}`).join(' · ')
                : 'Tap any strings on the fretboard above to build a grip'
            }
          >
            <strong>Grip:</strong>{' '}
            {soundingNotes.length > 0
              ? soundingNotes.map(n => `S${n.stringIdx + 1}:${n.note.name}`).join(' · ')
              : 'Tap strings above to build a grip'}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setSelectedStrings({})}
          className="shrink-0 whitespace-nowrap text-[11px] font-semibold text-[var(--pg-accent-amber)] hover:underline"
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
