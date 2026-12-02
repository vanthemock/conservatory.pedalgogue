import React from 'react';
import { GripCandidate, WorkstationMode } from '../../types/pedalSteel';
import {
  Note,
  Chord,
  CHROMATIC_SHARP,
  PedalSteelGuitar,
  getMechanismCombinations
} from '../../utils/musicTheory';
import { soundEngine } from '../../services/soundEngine';
import { VerticalGripSlice } from '../VerticalGripSlice';

export type MidiRoutingTarget = 'auto' | 'gripanalyzer' | 'tabwriter' | 'nnschart' | 'neck';

interface MidiConverterDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  psg: PedalSteelGuitar;
  activeMode: WorkstationMode;
  highlightedFret: number;
  mutedStrings: Set<number>;
  includeSlants: boolean;
  maxSlantSpan: number;
  onApplyCandidate: (candidate: GripCandidate, target: MidiRoutingTarget) => void;
  onMidiDeviceStatusChange?: (connected: boolean) => void;
}

const SEMITONE_ROLE_MAP: Record<number, string> = {
  0: 'R',
  1: 'm2',
  2: 'M2',
  3: 'm3',
  4: 'M3',
  5: 'P4',
  6: 'd5',
  7: 'P5',
  8: 'A5',
  9: 'M6',
  10: 'm7',
  11: 'M7'
};

export const MidiConverterDrawer: React.FC<MidiConverterDrawerProps> = ({
  isOpen,
  onClose,
  psg,
  activeMode,
  highlightedFret,
  mutedStrings,
  includeSlants,
  maxSlantSpan,
  onApplyCandidate,
  onMidiDeviceStatusChange
}) => {
  const [deviceList, setDeviceList] = React.useState<{ id: string; name: string }[]>([]);
  const [selectedDevice, setSelectedDevice] = React.useState<string>('all');
  const [statusText, setStatusText] = React.useState<string>('Scanning for MIDI devices...');
  const [targetMode, setTargetMode] = React.useState<MidiRoutingTarget>('auto');
  const [autoPedals, setAutoPedals] = React.useState<boolean>(true);
  const [octaveFold, setOctaveFold] = React.useState<boolean>(true);
  const [lockZone, setLockZone] = React.useState<boolean>(false);
  const [latchChord, setLatchChord] = React.useState<boolean>(true);
  const [activeMidiNotes, setActiveMidiNotes] = React.useState<Set<number>>(new Set());
  const [candidates, setCandidates] = React.useState<any[]>([]);
  const [selectedCandidateIdx, setSelectedCandidateIdx] = React.useState<number>(0);
  const [midiSequenceSteps, setMidiSequenceSteps] = React.useState<{ notes: number[]; durationSec: number; label: string }[]>([]);
  const [midiSeqPlaying, setMidiSeqPlaying] = React.useState<boolean>(false);
  const [midiSeqActiveIdx, setMidiSeqActiveIdx] = React.useState<number>(0);
  const [midiSeqWindowStart, setMidiSeqWindowStart] = React.useState<number>(0);

  // Stop sequence scheduler when drawer closes or unmounts
  React.useEffect(() => {
    if (!isOpen && midiSeqPlaying) {
      soundEngine.stopSequenceScheduler();
      setMidiSeqPlaying(false);
    }
  }, [isOpen, midiSeqPlaying]);

  React.useEffect(() => {
    if (!midiSeqPlaying || midiSequenceSteps.length === 0) return;

    const scheduledEvents = midiSequenceSteps.map((st, idx) => ({
      stepIndex: idx,
      durationSec: Math.max(0.08, st.durationSec || 0.35),
      triggerAudio: (audioTime: number, dur: number) => {
        st.notes.forEach((m, nIdx) => {
          soundEngine.playNote(new Note(m), {
            audioTime: audioTime + nIdx * 0.012,
            duration: Math.max(0.18, dur * 0.92)
          });
        });
      }
    }));

    soundEngine.startSequenceScheduler(scheduledEvents, true, () => {
      setMidiSeqPlaying(false);
    });

    let rafId = 0;
    let lastStep = -1;
    const pollPlayhead = () => {
      const currentStep = soundEngine.getSequencePlayheadStep();
      if (currentStep >= 0 && currentStep !== lastStep) {
        lastStep = currentStep;
        setMidiSeqActiveIdx(currentStep);
        const stepObj = midiSequenceSteps[currentStep];
        if (stepObj && stepObj.notes.length > 0) {
          setActiveMidiNotes(new Set(stepObj.notes));
        }
        // Auto-window chunked step view so long MIDI files never render > 60 DOM pills at once
        setMidiSeqWindowStart(prev =>
          currentStep < prev || currentStep >= prev + 48
            ? Math.floor(currentStep / 48) * 48
            : prev
        );
      }
      if (soundEngine.isSequenceRunning()) {
        rafId = requestAnimationFrame(pollPlayhead);
      }
    };
    rafId = requestAnimationFrame(pollPlayhead);

    return () => {
      cancelAnimationFrame(rafId);
      soundEngine.stopSequenceScheduler();
    };
  }, [midiSeqPlaying, midiSequenceSteps]);

  const selectedDeviceRef = React.useRef<string>(selectedDevice);
  React.useEffect(() => {
    selectedDeviceRef.current = selectedDevice;
  }, [selectedDevice]);

  const latchChordRef = React.useRef<boolean>(latchChord);
  React.useEffect(() => {
    latchChordRef.current = latchChord;
  }, [latchChord]);

  // Web MIDI API Initialization & Live Audio Triggering (Strictly Lazy — Never on Page Load)
  const rescanMidi = React.useCallback((userInitiated = false) => {
    if (typeof navigator === 'undefined' || !navigator.requestMIDIAccess) {
      setStatusText('Web MIDI API not supported in this browser — Virtual Keys available below');
      return;
    }
    navigator
      .requestMIDIAccess({ sysex: false })
      .then(access => {
        if (userInitiated) {
          try {
            localStorage.setItem('pg_midi_autoconnect', '1');
          } catch {}
        }
        const inputs = Array.from(access.inputs.values());
        setDeviceList(inputs.map(i => ({ id: i.id, name: i.name || `MIDI Input ${i.id}` })));
        onMidiDeviceStatusChange?.(inputs.length > 0);
        if (inputs.length > 0) {
          setStatusText(`Connected: ${inputs.map(i => i.name).join(', ')}`);
        } else {
          setStatusText('No USB MIDI devices detected — plug in keyboard or use Virtual Keys below');
        }

        access.onstatechange = () => {
          const updatedInputs = Array.from(access.inputs.values());
          setDeviceList(updatedInputs.map(i => ({ id: i.id, name: i.name || `MIDI Input ${i.id}` })));
          onMidiDeviceStatusChange?.(updatedInputs.length > 0);
          if (updatedInputs.length > 0) {
            setStatusText(`Connected: ${updatedInputs.map(i => i.name).join(', ')}`);
          } else {
            setStatusText('No USB MIDI devices detected — plug in keyboard or use Virtual Keys below');
          }
        };

        inputs.forEach(input => {
          input.onmidimessage = (msg: any) => {
            if (selectedDeviceRef.current !== 'all' && input.id !== selectedDeviceRef.current) return;
            const [status, data1, data2] = msg.data;
            const cmd = status & 0xf0;

            if (cmd === 0x90 && data2 > 0) {
              soundEngine.init();
              soundEngine.playNote(new Note(data1), { duration: 0.9 });
              setActiveMidiNotes(prev => {
                const next = new Set(prev);
                next.add(data1);
                return next;
              });
            } else if (cmd === 0xb0 && (data1 === 7 || data1 === 11)) {
              soundEngine.init();
              soundEngine.setExpressionPedalLevel((data2 || 0) / 127);
            } else if (cmd === 0x80 || (cmd === 0x90 && data2 === 0)) {
              if (!latchChordRef.current) {
                setActiveMidiNotes(prev => {
                  const next = new Set(prev);
                  next.delete(data1);
                  return next;
                });
              }
            }
          };
        });
      })
      .catch(() => {
        setStatusText('Web MIDI permission blocked — Virtual Keys ready below');
      });
  }, []);

  React.useEffect(() => {
    if (!isOpen) return;
    try {
      if (localStorage.getItem('pg_midi_autoconnect') === '1') {
        rescanMidi(false);
      } else {
        setStatusText('Click "Connect MIDI" to enable USB MIDI hardware — or play Virtual Keys below');
      }
    } catch {
      // ignore storage errors
    }
  }, [isOpen, rescanMidi]);

  // Identify best harmonic chord from held MIDI notes so string roles match Chords Mode (R, M3, P5, m7, etc.)
  const detectedChord = React.useMemo<Chord | null>(() => {
    const sorted = [...activeMidiNotes].sort((a, b) => a - b);
    if (sorted.length < 2) return null;
    const noteObjs = sorted.map(m => new Note(m));
    const uniquePCs = [...new Set(noteObjs.map(n => n.getPitchClass()))];
    const bassPC = noteObjs[0].getPitchClass();

    const QUALS = [
      'M', 'm', '6', 'm6', 'dom7', 'M7', 'm7', 'm7b5', 'dim7', 'aug', 'dim',
      '7sus4', 'dom9', 'maj9', 'm9', 'dom13', '6/9'
    ];
    let bestChord: Chord | null = null;
    let bestScore = -999;

    CHROMATIC_SHARP.forEach(rName => {
      const rootPC = ((new Chord(rName, 'M').rootNote.num % 12) + 12) % 12;
      if (!uniquePCs.includes(rootPC)) return;
      QUALS.forEach(q => {
        const c = new Chord(rName, q, 'any');
        const roles = noteObjs.map(n => c.contains(n));
        if (roles.some(r => !r)) return;
        const roleSet = new Set(roles);
        const hitEssentials = c.essentialTones.filter(req => roleSet.has(req));
        if (hitEssentials.length === c.essentialTones.length) {
          const score =
            roleSet.size * 25 -
            (c.tones.length - roleSet.size) * 8 +
            (rootPC === bassPC ? 12 : 0);
          if (score > bestScore) {
            bestScore = score;
            bestChord = c;
          }
        }
      });
    });

    return bestChord;
  }, [activeMidiNotes]);

  // Solve candidates whenever activeMidiNotes change
  React.useEffect(() => {
    const sorted = [...activeMidiNotes].sort((a, b) => a - b);
    if (!sorted.length) {
      setCandidates([]);
      return;
    }

    const combos = getMechanismCombinations(psg, !autoPedals);
    const tempPsg = psg.getCopy();
    const anchor = Math.max(0, highlightedFret);
    const results: any[] = [];

    const evaluate = (fret: number, mechList: string[], exactOctave: boolean) => {
      const notesAtFret = tempPsg.getNotesAt(fret);
      const usedStrings = new Set<number>();
      const stringMap: Record<number, any> = {};
      let matchedCount = 0;

      for (const targetMidi of sorted) {
        let bestStr = -1;
        let bestPitchDiff = Infinity;
        for (let s = psg.notes.length - 1; s >= 0; s--) {
          if (mutedStrings.has(s) || usedStrings.has(s)) continue;
          const cell = notesAtFret[s];
          if (!cell?.note) continue;

          if (exactOctave) {
            if (cell.note.num === targetMidi) {
              bestStr = s;
              break;
            }
          } else {
            if (cell.note.getPitchClass() === ((targetMidi % 12) + 12) % 12) {
              const diff = Math.abs(cell.note.num - targetMidi);
              if (diff < bestPitchDiff) {
                bestPitchDiff = diff;
                bestStr = s;
              }
            }
          }
        }
        if (bestStr !== -1) {
          usedStrings.add(bestStr);
          const cellNote = notesAtFret[bestStr].note!;
          // Compute exact harmonic role matching Chords Mode GripCard
          let role = 'R';
          if (detectedChord) {
            role = String(detectedChord.contains(cellNote) || 'R');
          } else {
            const bassMidi = sorted[0];
            const semi = (((cellNote.num - bassMidi) % 12) + 12) % 12;
            role = SEMITONE_ROLE_MAP[semi] || 'R';
          }
          stringMap[bestStr] = {
            fret,
            midi: cellNote.num,
            note: cellNote,
            role
          };
          matchedCount++;
        }
      }

      if (matchedCount < sorted.length) return null;
      const sIndices = Object.keys(stringMap).map(Number);
      const stringSpread = sIndices.length > 1 ? Math.max(...sIndices) - Math.min(...sIndices) : 0;
      const fretDist = Math.abs(fret - anchor);
      const score =
        (exactOctave ? 100 : 70) -
        fretDist * (lockZone ? 6 : 2) -
        mechList.length * 3 -
        stringSpread * 1.5;

      return {
        fret,
        isSlant: false,
        mechList,
        mechLabel: mechList.length ? mechList.join(' + ') : 'Open',
        stringMap,
        notesData: notesAtFret.map(d => (d ? { ...d } : null)),
        score
      };
    };

    combos.forEach(mechList => {
      const act: Record<string, boolean> = {};
      mechList.forEach(m => {
        act[m] = true;
      });
      tempPsg.applyActuatedState(act);

      for (let f = 0; f <= 15; f++) {
        if (lockZone && Math.abs(f - anchor) > 3) continue;
        const res = evaluate(f, mechList, true);
        if (res) results.push(res);
      }
    });

    if (!results.length && octaveFold && sorted.length >= 2) {
      combos.forEach(mechList => {
        const act: Record<string, boolean> = {};
        mechList.forEach(m => {
          act[m] = true;
        });
        tempPsg.applyActuatedState(act);
        for (let f = 0; f <= 12; f++) {
          if (lockZone && Math.abs(f - anchor) > 4) continue;
          const res = evaluate(f, mechList, false);
          if (res) results.push(res);
        }
      });
    }

    results.sort((a, b) => b.score - a.score);
    const seen = new Set<string>();
    const unique: any[] = [];
    results.forEach(r => {
      const sig = `${r.fret}|${r.mechLabel}|${Object.keys(r.stringMap).join(',')}`;
      if (!seen.has(sig)) {
        seen.add(sig);
        unique.push(r);
      }
    });

    setCandidates(unique.slice(0, 12));
    setSelectedCandidateIdx(0);
  }, [activeMidiNotes, psg, autoPedals, octaveFold, lockZone, highlightedFret, mutedStrings, detectedChord]);

  if (!isOpen) return null;

  const buildGripCandidate = (cand: any): GripCandidate => {
    const tempPsg = psg.getCopy();
    const act: Record<string, boolean> = {};
    (cand.mechList || []).forEach((m: string) => {
      act[m] = true;
    });
    tempPsg.applyActuatedState(act);

    const stringsArr = Array(psg.notes.length).fill(0);
    const stringFretsArr = Array(psg.notes.length).fill(null);
    const notesDataArr = tempPsg.getNotesAt(cand.fret);
    let lowestMidi = Infinity;
    let lowestSIdx = -1;

    Object.entries(cand.stringMap).forEach(([sKey, info]: [string, any]) => {
      const sIdx = parseInt(sKey, 10);
      stringsArr[sIdx] = info.role || 'R';
      stringFretsArr[sIdx] = info.fret;
      if (info.midi < lowestMidi) {
        lowestMidi = info.midi;
        lowestSIdx = sIdx;
      }
    });

    return {
      fret: cand.fret,
      isSlant: Boolean(cand.isSlant),
      mechList: cand.mechList,
      mechLabel: cand.mechLabel,
      strings: stringsArr,
      stringFrets: stringFretsArr,
      bassStringIdx: lowestSIdx,
      bassMidi: lowestMidi,
      notesData: notesDataArr,
      chord: detectedChord || undefined
    };
  };

  const handleApply = (cand: any, targetOverride?: MidiRoutingTarget) => {
    const candidateObj = buildGripCandidate(cand);
    const finalTarget = targetOverride || targetMode;
    onApplyCandidate(candidateObj, finalTarget);
  };

  const sortedNotes = [...activeMidiNotes].sort((a, b) => a - b);
  const noteNamesReadout = sortedNotes.length
    ? sortedNotes.map(m => new Note(m).getNameWithOctave()).join(' · ')
    : 'Play MIDI keyboard or virtual keys below...';

  const routingButtonLabel =
    targetMode === 'gripanalyzer'
      ? 'Route to Grip Lab'
      : targetMode === 'tabwriter'
      ? 'Stamp to Tab Writer'
      : targetMode === 'nnschart'
      ? 'Stamp to Chart Writer'
      : targetMode === 'neck'
      ? 'Apply to Neck'
      : activeMode === 'tabwriter'
      ? 'Stamp to Tab'
      : activeMode === 'nnschart'
      ? 'Stamp to Chart'
      : activeMode === 'gripanalyzer'
      ? 'Route to Grip Lab'
      : 'Apply Voicing';

  return (
    <div className="mb-3 console-unit border-indigo-500/50 p-3.5 space-y-3">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-slate-800">
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="px-2.5 py-0.5 rounded-sm bg-indigo-600 text-white text-xs font-console uppercase tracking-wider font-bold">
            MIDI-to-Pedal-Steel Converter
          </span>
          <span className="text-xs font-mono text-indigo-300">{statusText}</span>
        </div>
        <div className="flex items-center gap-2 flex-wrap font-mono">
          <select
            value={selectedDevice}
            onChange={e => setSelectedDevice(e.target.value)}
            className="p-1 rounded bg-slate-900 border border-slate-700 text-xs text-white"
          >
            <option value="all">All MIDI Inputs + Virtual Keys</option>
            {deviceList.map(d => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            data-testid="midi-drawer-connect-btn"
            onClick={() => rescanMidi(true)}
            className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 border border-emerald-400 text-xs font-bold text-slate-950 cursor-pointer"
          >
            Connect MIDI
          </button>
          <button
            type="button"
            onClick={() => rescanMidi(true)}
            className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-sky-300 cursor-pointer"
          >
            RESCAN
          </button>
          <button
            type="button"
            data-testid="modal-close-btn"
            aria-label="Close modal"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white flex items-center justify-center text-lg font-bold leading-none shrink-0 cursor-pointer"
          >
            &times;
          </button>
        </div>
      </div>

      {/* Controls Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center text-xs">
        {/* 1. MIDI Routing Target */}
        <div className="md:col-span-5 flex flex-col gap-1 p-2 console-well">
          <span className="text-[10px] font-mono uppercase text-indigo-400 font-bold">
            1. MIDI Routing Target
          </span>
          <div className="flex items-center gap-1.5 flex-wrap">
            {[
              { id: 'auto', label: 'Follow Active Mode' },
              { id: 'gripanalyzer', label: 'To Grip Lab' },
              { id: 'tabwriter', label: 'To Tab Writer' },
              { id: 'nnschart', label: 'To Chart Writer' },
              { id: 'neck', label: 'To Neck' }
            ].map(b => (
              <button
                key={b.id}
                type="button"
                onClick={() => setTargetMode(b.id as MidiRoutingTarget)}
                className={`px-2 py-1 rounded-sm font-bold text-[11px] cursor-pointer transition-colors ${
                  targetMode === b.id
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-800 text-slate-300 hover:text-white'
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>

        {/* 2. Solver Preferences & Latch Chord */}
        <div className="md:col-span-4 flex flex-col gap-1 p-2 console-well">
          <span className="text-[10px] font-mono uppercase text-indigo-400 font-bold">
            2. Grip Solver &amp; Chord Latch
          </span>
          <div className="flex items-center gap-3 flex-wrap">
            <label className="flex items-center gap-1.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={latchChord}
                onChange={e => setLatchChord(e.target.checked)}
                className="rounded text-amber-500"
              />
              <span className="text-amber-300 font-bold">Latch Chord Mode</span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoPedals}
                onChange={e => setAutoPedals(e.target.checked)}
                className="rounded text-indigo-500"
              />
              <span className="text-slate-200 font-semibold">Auto-Pedals</span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={octaveFold}
                onChange={e => setOctaveFold(e.target.checked)}
                className="rounded text-indigo-500"
              />
              <span className="text-slate-200 font-semibold">Smart Octave</span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={lockZone}
                onChange={e => setLockZone(e.target.checked)}
                className="rounded text-indigo-500"
              />
              <span className="text-slate-200 font-semibold">Lock Fret {highlightedFret}</span>
            </label>
          </div>
        </div>

        {/* 3. Live MIDI Buffer */}
        <div className="md:col-span-3 flex flex-col justify-between gap-1 p-2 console-well">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono uppercase text-amber-400 font-bold">
              Live MIDI Buffer {detectedChord ? `— ${detectedChord.name}` : ''}
            </span>
            <button
              type="button"
              onClick={() => setActiveMidiNotes(new Set())}
              title="Clear all held or latched MIDI notes"
              className="text-[10px] font-mono text-slate-400 hover:text-red-300 font-bold cursor-pointer"
            >
              CLEAR ({sortedNotes.length})
            </button>
          </div>
          <div className="flex items-center justify-between gap-1.5">
            <span className="font-mono font-bold text-emerald-300 truncate text-[11px]">{noteNamesReadout}</span>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  soundEngine.init();
                  sortedNotes.forEach((m, i) => {
                    soundEngine.playNote(new Note(m), { delay: i * 0.04, duration: 1.0 });
                  });
                }}
                disabled={!sortedNotes.length}
                title="Audition held notes through the steel synth"
                className="px-2 py-0.5 rounded-sm bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-mono font-extrabold text-[11px] whitespace-nowrap cursor-pointer"
              >
                ▶ PLAY
              </button>
              <button
                type="button"
                onClick={() => {
                  if (candidates[selectedCandidateIdx] || candidates[0]) {
                    handleApply(candidates[selectedCandidateIdx] || candidates[0]);
                  }
                }}
                disabled={!candidates.length}
                title={`Route the selected steel voicing according to target: ${targetMode}`}
                className="px-2 py-0.5 rounded-sm bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-mono font-extrabold text-[11px] whitespace-nowrap cursor-pointer"
              >
                ✓ ROUTE
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Candidate Steel Positions — Displayed as Grip Cards Matching Chords Mode */}
      {candidates.length > 0 && (
        <div className="p-3 console-well border-indigo-500/40 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-slate-800/80">
            <div className="flex items-center gap-2">
              <span className="text-xs font-console font-bold text-white">
                {detectedChord ? `${detectedChord.name} — ` : ''}Playable Steel Grips ({candidates.length})
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                Click any grip card to audition on the neck &amp; route ({routingButtonLabel})
              </span>
            </div>
            <span className="text-[11px] font-mono text-amber-300">
              Showing {candidates.length} physical vertical neck slice{candidates.length > 1 ? 's' : ''}
            </span>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {candidates.map((cand, idx) => {
              const gripObj = buildGripCandidate(cand);
              return (
                <VerticalGripSlice
                  key={`${cand.fret}-${cand.mechLabel}-${idx}`}
                  fret={gripObj.fret}
                  isSlant={gripObj.isSlant}
                  mechs={gripObj.mechList}
                  strings={gripObj.strings}
                  stringFrets={gripObj.stringFrets}
                  notesData={gripObj.notesData}
                  totalStrings={psg.notes.length}
                  psg={psg}
                  bassStringIdx={gripObj.bassStringIdx}
                  isSelected={selectedCandidateIdx === idx}
                  onApply={() => {
                    setSelectedCandidateIdx(idx);
                    handleApply(cand);
                  }}
                  onStampToTab={() => {
                    setSelectedCandidateIdx(idx);
                    handleApply(cand, 'tabwriter');
                  }}
                  onStampToChart={() => {
                    setSelectedCandidateIdx(idx);
                    handleApply(cand, 'nnschart');
                  }}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* Virtual Piano (C2–E5) with Latch Mode */}
      <div className="p-2.5 console-well space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-2">
            <span className="font-mono font-bold text-slate-300 uppercase">Virtual Keyboard (C2–E5):</span>
            <div className="inline-flex rounded-sm bg-slate-800 p-0.5 border border-slate-700 font-mono">
              <button
                type="button"
                onClick={() => setLatchChord(false)}
                title="Lead Tap: Clicking a key plays a single note"
                className={`px-2 py-0.5 rounded-sm font-bold cursor-pointer ${
                  !latchChord ? 'bg-indigo-600 text-white' : 'text-slate-400'
                }`}
              >
                LEAD TAP
              </button>
              <button
                type="button"
                onClick={() => setLatchChord(true)}
                title="Latch Chord: Click multiple keys to build and hold chord voicings"
                className={`px-2 py-0.5 rounded-sm font-bold cursor-pointer ${
                  latchChord ? 'bg-amber-500 text-slate-950 font-black' : 'text-slate-400'
                }`}
              >
                LATCH CHORD
              </button>
            </div>
          </div>
          <span className="text-slate-400 font-mono text-[10px]">
            {latchChord
              ? 'Latch Chord ON: Click keys to add/toggle notes in chord'
              : 'Lead Tap ON: Click key to play and solve single note'}
          </span>
        </div>

        <div className="studio-scroll overflow-x-auto flex items-start gap-0.5 py-1 select-none touch-pan-x">
          {Array.from({ length: 41 }, (_, i) => 36 + i).map(midi => {
            const pc = midi % 12;
            const isBlack = [1, 3, 6, 8, 10].includes(pc);
            const isActive = activeMidiNotes.has(midi);
            const noteObj = new Note(midi);

            return (
              <button
                key={midi}
                type="button"
                title={`MIDI Note ${midi} (${noteObj.getNameWithOctave()}) — Click to audition and solve steel positions`}
                onClick={() => {
                  soundEngine.init();
                  if (latchChord) {
                    const willActivate = !activeMidiNotes.has(midi);
                    if (willActivate) {
                      soundEngine.playNote(noteObj, { duration: 0.9 });
                    }
                    setActiveMidiNotes(prev => {
                      const next = new Set(prev);
                      if (next.has(midi)) next.delete(midi);
                      else next.add(midi);
                      return next;
                    });
                  } else {
                    soundEngine.playNote(noteObj, { duration: 0.9 });
                    setActiveMidiNotes(new Set([midi]));
                  }
                }}
                className={`cursor-pointer shrink-0 transition-all ${
                  isBlack
                    ? `h-14 w-6 -mx-2.5 z-10 rounded-b-md border text-[9px] font-mono font-bold flex flex-col justify-end items-center pb-1 ${
                        isActive
                          ? 'bg-amber-400 text-slate-950 border-amber-200 shadow-[0_0_10px_#f59e0b]'
                          : 'bg-slate-900 text-slate-400 border-slate-700 hover:bg-slate-800'
                      }`
                    : `h-20 min-w-[36px] w-9 sm:w-8 rounded-b-md border text-[10px] font-mono font-bold flex flex-col justify-end items-center pb-1.5 ${
                        isActive
                          ? 'bg-indigo-500 text-white border-indigo-300 shadow-[0_0_10px_#6366f1]'
                          : 'bg-slate-200 text-slate-900 border-slate-400 hover:bg-white'
                      }`
                }`}
              >
                <span>{noteObj.getNameWithOctave()}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
