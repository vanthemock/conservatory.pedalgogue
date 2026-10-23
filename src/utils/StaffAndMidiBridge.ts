import {
  MidiPlaybackPayload,
  StaffNotationPayload
} from '../types/quizEngineV2';
import { TabStep } from '../types/pedalSteel';
import { Note } from './musicTheory';
import { soundEngine } from '../services/soundEngine';

const SHARP_NAMES = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b'];
const FLAT_NAMES = ['c', 'db', 'd', 'eb', 'e', 'f', 'gb', 'g', 'ab', 'a', 'bb', 'b'];
const FLAT_KEYS = new Set(['F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb', 'A#', 'D#', 'G#']);

/**
 * Converts a MIDI note number into VexFlow/engraver key notation (e.g. 'f#/4', 'bb/3').
 */
export function midiToVexKey(midi: number, keySignature = 'C'): string {
  const safeMidi = Math.max(24, Math.min(96, Math.round(midi)));
  const octave = Math.floor(safeMidi / 12) - 1;
  const step = ((safeMidi % 12) + 12) % 12;
  const useFlats = FLAT_KEYS.has(keySignature);
  const name = useFlats ? FLAT_NAMES[step] : SHARP_NAMES[step];
  return `${name}/${octave}`;
}

/**
 * Parses a VexFlow-style key string (e.g. 'f#/4', 'bb/3', 'c/4') back into a MIDI number.
 */
export function vexKeyToMidi(vexKey: string): number {
  const cleaned = vexKey.trim();
  const parts = cleaned.split('/');
  if (parts.length !== 2) {
    return new Note('C4').num;
  }
  const pitchPart = parts[0].charAt(0).toUpperCase() + parts[0].slice(1);
  const octPart = parseInt(parts[1], 10);
  const octave = Number.isFinite(octPart) ? octPart : 4;
  return new Note(`${pitchPart}${octave}`).num;
}

/**
 * Chooses the optimal clef ('treble' | 'bass' | 'grand') for a set of MIDI notes.
 */
export function chooseClefForMidiNotes(midiNotes: number[]): 'treble' | 'bass' | 'grand' {
  if (!midiNotes || midiNotes.length === 0) return 'treble';
  const minMidi = Math.min(...midiNotes);
  const maxMidi = Math.max(...midiNotes);
  if (minMidi < 55 && maxMidi >= 60) return 'grand';
  if (maxMidi < 57) return 'bass';
  return 'treble';
}

/**
 * Builds a single-note StaffNotationPayload and matching MidiPlaybackPayload.
 */
export function buildSingleNoteStaffAndMidi(params: {
  midi: number;
  strIdx?: number;
  fret?: number;
  actuators?: string[];
  keySignature?: string;
  chordSymbol?: string;
  playCadencePrimer?: boolean;
  revealOnAnswerOnly?: boolean;
}): {
  staffPayload: StaffNotationPayload;
  midiPayload: MidiPlaybackPayload;
} {
  const keySig = params.keySignature || 'C';
  const clef = chooseClefForMidiNotes([params.midi]);
  const staffPayload: StaffNotationPayload = {
    clef,
    keySignature: keySig,
    chordSymbols: params.chordSymbol ? [params.chordSymbol] : undefined,
    revealOnAnswerOnly: Boolean(params.revealOnAnswerOnly),
    measures: [
      {
        notes: [
          {
            keys: [midiToVexKey(params.midi, keySig)],
            midiNotes: [params.midi],
            stringIndices: params.strIdx !== undefined ? [params.strIdx] : [0],
            frets: params.fret !== undefined ? [params.fret] : [0],
            actuators: params.actuators || [],
            duration: 'h',
            highlightColor: '#38bdf8'
          }
        ]
      }
    ]
  };

  const midiPayload: MidiPlaybackPayload = {
    playCadencePrimer: Boolean(params.playCadencePrimer),
    events: [
      {
        timeOffsetMs: 0,
        durationMs: 800,
        midiNotes: [params.midi],
        playbackStyle: 'single'
      }
    ]
  };

  return { staffPayload, midiPayload };
}

/**
 * Builds a 2-step Mechanical Pitch Mutation payload (Open pitch -> Mutated pitch with pedal/lever glissando).
 */
export function buildMutationStaffAndMidi(params: {
  openMidi: number;
  mutatedMidi: number;
  strIdx: number;
  fret: number;
  actuators: string[];
  keySignature?: string;
  revealOnAnswerOnly?: boolean;
}): {
  staffPayload: StaffNotationPayload;
  midiPayload: MidiPlaybackPayload;
} {
  const keySig = params.keySignature || 'C';
  const clef = chooseClefForMidiNotes([params.openMidi, params.mutatedMidi]);
  const delta = params.mutatedMidi - params.openMidi;
  const arrow: 'up' | 'down' | 'hold' = delta > 0 ? 'up' : delta < 0 ? 'down' : 'hold';

  const staffPayload: StaffNotationPayload = {
    clef,
    keySignature: keySig,
    chordSymbols: ['Open', params.actuators.join('+') || 'Engaged'],
    revealOnAnswerOnly: Boolean(params.revealOnAnswerOnly),
    measures: [
      {
        notes: [
          {
            keys: [midiToVexKey(params.openMidi, keySig)],
            midiNotes: [params.openMidi],
            stringIndices: [params.strIdx],
            frets: [params.fret],
            actuators: [],
            duration: 'h'
          },
          {
            keys: [midiToVexKey(params.mutatedMidi, keySig)],
            midiNotes: [params.mutatedMidi],
            stringIndices: [params.strIdx],
            frets: [params.fret],
            actuators: params.actuators,
            duration: 'h',
            highlightColor: '#f59e0b',
            voiceLeadingArrow: arrow
          }
        ]
      }
    ]
  };

  const midiPayload: MidiPlaybackPayload = {
    playCadencePrimer: false,
    events: [
      {
        timeOffsetMs: 0,
        durationMs: 550,
        midiNotes: [params.openMidi],
        playbackStyle: 'single'
      },
      {
        timeOffsetMs: 620,
        durationMs: 850,
        midiNotes: [params.openMidi],
        glissandoTargetMidiNotes: [params.mutatedMidi],
        playbackStyle: 'pedal_glissando'
      }
    ]
  };

  return { staffPayload, midiPayload };
}

/**
 * Builds a Multi-Voice Chord Grip payload for Engraved Staff & MIDI playback.
 */
export function buildChordVoicingStaffAndMidi(params: {
  chordName: string;
  keySignature?: string;
  voices: Array<{ strIdx: number; fret: number; midi: number }>;
  actuators?: string[];
  playbackStyle?: 'block_chord' | 'arpeggio_up';
  revealOnAnswerOnly?: boolean;
}): {
  staffPayload: StaffNotationPayload;
  midiPayload: MidiPlaybackPayload;
} {
  const keySig = params.keySignature || 'C';
  const sortedVoices = [...params.voices].sort((a, b) => a.midi - b.midi);
  const midis = sortedVoices.map(v => v.midi);
  const clef = chooseClefForMidiNotes(midis);

  const staffPayload: StaffNotationPayload = {
    clef,
    keySignature: keySig,
    chordSymbols: [params.chordName],
    revealOnAnswerOnly: Boolean(params.revealOnAnswerOnly),
    measures: [
      {
        notes: [
          {
            keys: sortedVoices.map(v => midiToVexKey(v.midi, keySig)),
            midiNotes: midis,
            stringIndices: sortedVoices.map(v => v.strIdx),
            frets: sortedVoices.map(v => v.fret),
            actuators: params.actuators || [],
            duration: 'w'
          }
        ]
      }
    ]
  };

  const midiPayload: MidiPlaybackPayload = {
    playCadencePrimer: false,
    events: [
      {
        timeOffsetMs: 0,
        durationMs: 1100,
        midiNotes: midis,
        playbackStyle: params.playbackStyle || 'arpeggio_up'
      }
    ]
  };

  return { staffPayload, midiPayload };
}

/**
 * Builds a multi-chord Voice-Leading Pivot progression with directional arrows ('up' | 'down' | 'hold').
 */
export function buildVoiceLeadingProgressionStaffAndMidi(params: {
  keySignature: string;
  chords: Array<{
    symbol: string;
    actuators: string[];
    voices: Array<{ strIdx: number; fret: number; midi: number }>;
  }>;
  revealOnAnswerOnly?: boolean;
}): {
  staffPayload: StaffNotationPayload;
  midiPayload: MidiPlaybackPayload;
} {
  const keySig = params.keySignature || 'C';
  const allMidis = params.chords.flatMap(c => c.voices.map(v => v.midi));
  const clef = chooseClefForMidiNotes(allMidis);

  const notes = params.chords.map((chord, idx) => {
    const sorted = [...chord.voices].sort((a, b) => a.midi - b.midi);
    let arrow: 'up' | 'down' | 'hold' | undefined;
    if (idx > 0) {
      const prevMidis = params.chords[idx - 1].voices.map(v => v.midi);
      const currMidis = sorted.map(v => v.midi);
      const prevSum = prevMidis.reduce((s, n) => s + n, 0);
      const currSum = currMidis.reduce((s, n) => s + n, 0);
      arrow = currSum > prevSum ? 'up' : currSum < prevSum ? 'down' : 'hold';
    }
    return {
      keys: sorted.map(v => midiToVexKey(v.midi, keySig)),
      midiNotes: sorted.map(v => v.midi),
      stringIndices: sorted.map(v => v.strIdx),
      frets: sorted.map(v => v.fret),
      actuators: chord.actuators,
      duration: 'h' as const,
      voiceLeadingArrow: arrow
    };
  });

  const staffPayload: StaffNotationPayload = {
    clef,
    keySignature: keySig,
    chordSymbols: params.chords.map(c => c.symbol),
    revealOnAnswerOnly: Boolean(params.revealOnAnswerOnly),
    measures: [{ notes }]
  };

  const events = params.chords.map((c, idx) => ({
    timeOffsetMs: idx * 720,
    durationMs: 650,
    midiNotes: c.voices.map(v => v.midi).sort((a, b) => a - b),
    playbackStyle: 'block_chord' as const
  }));

  return {
    staffPayload,
    midiPayload: {
      playCadencePrimer: false,
      events
    }
  };
}

/**
 * Converts a StaffNotationPayload into `TabStep[]` so `<StandardStaffEngraver />` can render it directly.
 */
export function convertStaffPayloadToTabSteps(payload?: StaffNotationPayload): TabStep[] {
  if (!payload || !payload.measures || payload.measures.length === 0) return [];
  const steps: TabStep[] = [];
  let chordIdx = 0;

  for (const measure of payload.measures) {
    for (const noteGroup of measure.notes) {
      const midis =
        noteGroup.midiNotes && noteGroup.midiNotes.length > 0
          ? noteGroup.midiNotes
          : noteGroup.keys.map(k => vexKeyToMidi(k));

      const notesMap: TabStep['notes'] = {};
      midis.forEach((midi, idx) => {
        const strIdx =
          noteGroup.stringIndices && noteGroup.stringIndices[idx] !== undefined
            ? noteGroup.stringIndices[idx]
            : idx;
        const fret =
          noteGroup.frets && noteGroup.frets[idx] !== undefined ? noteGroup.frets[idx] : 0;
        const arrowPrefix =
          noteGroup.voiceLeadingArrow === 'up'
            ? '↑'
            : noteGroup.voiceLeadingArrow === 'down'
            ? '↓'
            : noteGroup.voiceLeadingArrow === 'hold'
            ? '→'
            : '';

        const mechs = [...(noteGroup.actuators || [])];
        if (arrowPrefix && idx === midis.length - 1 && mechs.length === 0) {
          mechs.push(arrowPrefix);
        }

        notesMap[strIdx] = {
          fret,
          mechs,
          art: 'pluck',
          tie: false,
          midi
        };
      });

      const chordSymbol = payload.chordSymbols?.[chordIdx] || '';
      chordIdx++;

      steps.push({
        type: 'note',
        duration: noteGroup.duration || 'q',
        chordLabel: chordSymbol,
        notes: notesMap
      });
    }
  }

  return steps;
}

/**
 * Plays a rapid I - IV - V - I reference cadence in `keyCenter`, returning the total duration in ms.
 */
export function playKeyCenterCadencePrimer(keyCenter: string): number {
  soundEngine.init();
  const rootPc = Note.pitchClassFromName(keyCenter || 'C');
  const tonicMidi = 48 + rootPc; // C3..B3 range
  const chords = [
    [tonicMidi, tonicMidi + 4, tonicMidi + 7, tonicMidi + 12], // I
    [tonicMidi + 5, tonicMidi + 9, tonicMidi + 12, tonicMidi + 17], // IV
    [tonicMidi + 7, tonicMidi + 11, tonicMidi + 14, tonicMidi + 17], // V7
    [tonicMidi, tonicMidi + 4, tonicMidi + 7, tonicMidi + 12] // I
  ];

  chords.forEach((chordMidis, cIdx) => {
    const delaySec = cIdx * 0.28;
    const durSec = cIdx === 3 ? 0.45 : 0.24;
    chordMidis.forEach(m => {
      soundEngine.playNote(new Note(m), { delay: delaySec, duration: durSec });
    });
  });

  return 1350;
}

/**
 * Executes a `MidiPlaybackPayload` through the Web Audio `soundEngine`.
 */
export function playMidiPlaybackPayload(
  payload?: MidiPlaybackPayload,
  keyCenter = 'C',
  overridePrimer?: boolean
): void {
  if (!payload) return;
  soundEngine.init();
  soundEngine.stopAllVoices();

  const shouldPrime = overridePrimer !== undefined ? overridePrimer : Boolean(payload.playCadencePrimer);
  const baseOffsetMs = shouldPrime ? playKeyCenterCadencePrimer(keyCenter) : 0;

  for (const ev of payload.events) {
    const startSec = (baseOffsetMs + ev.timeOffsetMs) / 1000;
    const durSec = Math.max(0.2, ev.durationMs / 1000);

    if (ev.playbackStyle === 'single') {
      ev.midiNotes.forEach(m => {
        soundEngine.playNote(new Note(m), { delay: startSec, duration: durSec });
      });
    } else if (ev.playbackStyle === 'block_chord') {
      ev.midiNotes.forEach(m => {
        soundEngine.playNote(new Note(m), { delay: startSec, duration: durSec });
      });
    } else if (ev.playbackStyle === 'arpeggio_up') {
      const sorted = [...ev.midiNotes].sort((a, b) => a - b);
      sorted.forEach((m, idx) => {
        soundEngine.playNote(new Note(m), {
          delay: startSec + idx * 0.075,
          duration: durSec
        });
      });
    } else if (ev.playbackStyle === 'pedal_glissando') {
      const targets = ev.glissandoTargetMidiNotes || ev.midiNotes;
      ev.midiNotes.forEach((startMidi, idx) => {
        const endMidi = targets[idx] !== undefined ? targets[idx] : startMidi;
        soundEngine.playNote(new Note(endMidi), {
          startNote: startMidi !== endMidi ? new Note(startMidi) : undefined,
          delay: startSec,
          duration: durSec
        });
      });
    }
  }
}
