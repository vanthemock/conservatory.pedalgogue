import { useEffect, useRef, useState } from 'react';
import { Note } from './musicTheory';

export type ParsedMidiEvent =
  | { type: 'note_on'; midi: number; velocity: number; channel: number; noteName: string; noteNameWithOctave: string }
  | { type: 'note_off'; midi: number; channel: number }
  | { type: 'cc'; controller: number; value: number; channel: number; isFootswitchPress: boolean }
  | { type: 'other'; status: number };

/**
 * Pure parser for raw WebMIDI `Uint8Array` / byte arrays, supporting NoteOn, NoteOff,
 * and Sustain/Sostenuto (`CC#64`, `CC#66`) hands-free foot-switch triggers.
 */
export function parseRawMidiMessageBytes(data: Uint8Array | number[]): ParsedMidiEvent {
  if (!data || data.length < 2) {
    return { type: 'other', status: 0 };
  }
  const status = data[0] & 0xf0;
  const channel = data[0] & 0x0f;
  const d1 = data[1] ?? 0;
  const d2 = data[2] ?? 0;

  if (status === 0x90 && d2 > 0) {
    const n = new Note(d1);
    return {
      type: 'note_on',
      midi: d1,
      velocity: d2,
      channel,
      noteName: n.getName(),
      noteNameWithOctave: n.getNameWithOctave()
    };
  }
  if (status === 0x80 || (status === 0x90 && d2 === 0)) {
    return { type: 'note_off', midi: d1, channel };
  }
  if (status === 0xb0) {
    const isFootswitchPress = (d1 === 64 || d1 === 66) && d2 >= 64;
    return {
      type: 'cc',
      controller: d1,
      value: d2,
      channel,
      isFootswitchPress
    };
  }
  return { type: 'other', status };
}

export interface UseTrainerMidiInputOptions {
  enabled: boolean;
  onNoteOn?: (payload: { midi: number; noteName: string; noteNameWithOctave: string; activeMidis: number[] }) => void;
  onFootswitchPress?: () => void;
}

export interface TrainerMidiInputStatus {
  supported: boolean;
  connectedInputs: number;
  lastMidiLabel: string;
}

/**
 * SSR- and sandbox-safe WebMIDI listener hook for Trainer hands-free pedal/keyboard answering.
 */
export function useTrainerMidiInput(options: UseTrainerMidiInputOptions): TrainerMidiInputStatus {
  const { enabled, onNoteOn, onFootswitchPress } = options;
  const supported =
    typeof navigator !== 'undefined' && typeof (navigator as any).requestMIDIAccess === 'function';
  const [connectedInputs, setConnectedInputs] = useState(0);
  const [lastMidiLabel, setLastMidiLabel] = useState('');

  const onNoteOnRef = useRef(onNoteOn);
  onNoteOnRef.current = onNoteOn;
  const onFootswitchRef = useRef(onFootswitchPress);
  onFootswitchRef.current = onFootswitchPress;

  useEffect(() => {
    if (!enabled || !supported) {
      setConnectedInputs(0);
      return;
    }

    let cancelled = false;
    let midiAccess: any = null;
    const heldMidis = new Set<number>();
    let footswitchWasDown = false;

    const handleMidiMessage = (ev: { data: Uint8Array }) => {
      if (cancelled || !ev?.data) return;
      const parsed = parseRawMidiMessageBytes(ev.data);
      if (parsed.type === 'note_on') {
        heldMidis.add(parsed.midi);
        setLastMidiLabel(parsed.noteNameWithOctave);
        onNoteOnRef.current?.({
          midi: parsed.midi,
          noteName: parsed.noteName,
          noteNameWithOctave: parsed.noteNameWithOctave,
          activeMidis: Array.from(heldMidis).sort((a, b) => a - b)
        });
      } else if (parsed.type === 'note_off') {
        heldMidis.delete(parsed.midi);
      } else if (parsed.type === 'cc' && (parsed.controller === 64 || parsed.controller === 66)) {
        const isDown = parsed.value >= 64;
        if (isDown && !footswitchWasDown) {
          footswitchWasDown = true;
          onFootswitchRef.current?.();
        } else if (!isDown) {
          footswitchWasDown = false;
        }
      }
    };

    const bindInputs = () => {
      if (!midiAccess || cancelled) return;
      let count = 0;
      midiAccess.inputs.forEach((input: any) => {
        count += 1;
        input.onmidimessage = handleMidiMessage;
      });
      setConnectedInputs(count);
    };

    (navigator as any)
      .requestMIDIAccess({ sysex: false })
      .then((access: any) => {
        if (cancelled) return;
        midiAccess = access;
        bindInputs();
        access.onstatechange = bindInputs;
      })
      .catch(() => {
        if (!cancelled) setConnectedInputs(0);
      });

    return () => {
      cancelled = true;
      if (midiAccess) {
        midiAccess.inputs.forEach((input: any) => {
          input.onmidimessage = null;
        });
        midiAccess.onstatechange = null;
      }
    };
  }, [enabled, supported]);

  return { supported, connectedInputs, lastMidiLabel };
}
