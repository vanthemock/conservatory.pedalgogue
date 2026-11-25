import { NoteDuration, TabNote, TabStep } from '../types/pedalSteel';
import {
  Note,
  Chord,
  CHROMATIC_SHARP,
  PedalSteelGuitar,
  applyAutoBarlines,
  getBeatsPerMeasure
} from './musicTheory';
import {
  solveOptimalPedalSteelBeatVoicing,
  solveErgonomicPedalSteelBeatVoicing,
  paginateEngravedScoreSystems
} from './notationEngravingEngine';

export interface MidiParsedNoteEvent {
  trackIdx: number;
  channel: number;
  midi: number;
  velocity: number;
  startTick: number;
  endTick: number;
  durationTicks: number;
}

export interface MidiTrackSummary {
  trackIdx: number;
  name: number | string;
  noteCount: number;
  channels: number[];
  minMidi: number;
  maxMidi: number;
  isDrum: boolean;
}

export interface ParsedMidiFileData {
  format: number;
  numTracks: number;
  ticksPerQuarter: number;
  bpm: number;
  timeSig: string;
  keySignature: string;
  title: string;
  tracks: MidiTrackSummary[];
  notes: MidiParsedNoteEvent[];
}

export interface MidiTranscriptionOptions {
  trackIdx?: number | 'all' | 'auto';
  transposeSemitones?: number;
  autoFitRange?: boolean;
  maxVoicesPerBeat?: number;
  maxSteps?: number;
  autoBar?: boolean;
  fileName?: string;
  timeSigOverride?: string;
  pickupBeatsOverride?: number;
}

export interface MidiAnacrusisAnalysis {
  pickupBeats: number;
  confidenceScore: number;
  candidateScores: Record<number, number>;
  timeSig: string;
  measureCapacityBeats: number;
}

export interface MidiTranscriptionResult {
  title: string;
  bpm: number;
  timeSig: string;
  keySignature: string;
  steps: TabStep[];
  tracks: MidiTrackSummary[];
  selectedTrackLabel: string;
  totalNotesParsed: number;
  totalMeasures?: number;
  prunedBeatsCount?: number;
  unplayableRawCount?: number;
  pickupBeats?: number;
  detectedPickupBeats?: number;
}

const KEY_SF_TO_MAJOR_ROOT: Record<number, string> = {
  [-7]: 'Cb',
  [-6]: 'Gb',
  [-5]: 'Db',
  [-4]: 'Ab',
  [-3]: 'Eb',
  [-2]: 'Bb',
  [-1]: 'F',
  0: 'C',
  1: 'G',
  2: 'D',
  3: 'A',
  4: 'E',
  5: 'B',
  6: 'F#',
  7: 'C#'
};

/**
 * Parses raw Standard MIDI File (.mid / .midi) bytes into structured tracks, tempo, meter, key signature, and note events.
 */
export function parseStandardMidiFileBytes(bytes: Uint8Array, defaultTitle = 'Imported MIDI Score'): ParsedMidiFileData {
  if (!bytes || bytes.length < 14) {
    throw new Error('Invalid MIDI file: file is too short.');
  }

  // Verify MThd header magic
  const magic = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
  if (magic !== 'MThd') {
    throw new Error('Invalid MIDI file: missing MThd header.');
  }

  const headerLen =
    ((bytes[4] << 24) >>> 0) | (bytes[5] << 16) | (bytes[6] << 8) | bytes[7];
  const format = (bytes[8] << 8) | bytes[9];
  const numTracks = (bytes[10] << 8) | bytes[11];
  const rawDivision = (bytes[12] << 8) | bytes[13];

  let ticksPerQuarter = 480;
  if ((rawDivision & 0x8000) === 0 && rawDivision > 0) {
    ticksPerQuarter = rawDivision;
  }

  let pos = 8 + Math.max(6, headerLen);
  let bpm = 100;
  let timeSig = '4/4';
  let keySignature = 'C';
  let detectedTitle = '';

  const allNotes: MidiParsedNoteEvent[] = [];
  const tracks: MidiTrackSummary[] = [];

  const readVarLen = (startOffset: number, limit: number): { value: number; nextOffset: number } => {
    let value = 0;
    let offset = startOffset;
    let count = 0;
    while (offset < limit && count < 4) {
      const b = bytes[offset++];
      value = (value << 7) | (b & 0x7f);
      count++;
      if ((b & 0x80) === 0) break;
    }
    return { value, nextOffset: offset };
  };

  for (let tIdx = 0; tIdx < numTracks && pos + 8 <= bytes.length; tIdx++) {
    const chunkId = String.fromCharCode(
      bytes[pos],
      bytes[pos + 1],
      bytes[pos + 2],
      bytes[pos + 3]
    );
    const chunkLen =
      ((bytes[pos + 4] << 24) >>> 0) |
      (bytes[pos + 5] << 16) |
      (bytes[pos + 6] << 8) |
      bytes[pos + 7];
    pos += 8;

    const chunkEnd = Math.min(bytes.length, pos + chunkLen);
    if (chunkId !== 'MTrk') {
      pos = chunkEnd;
      continue;
    }

    let trackPos = pos;
    let currentTick = 0;
    let runningStatus = 0;
    let trackName = '';
    const activeNoteOns = new Map<string, { startTick: number; velocity: number }[]>();
    const trackNotes: MidiParsedNoteEvent[] = [];
    const trackChannels = new Set<number>();

    while (trackPos < chunkEnd) {
      const delta = readVarLen(trackPos, chunkEnd);
      currentTick += delta.value;
      trackPos = delta.nextOffset;
      if (trackPos >= chunkEnd) break;

      let statusByte = bytes[trackPos];
      if (statusByte < 0x80) {
        // Running status
        if (!runningStatus) {
          trackPos++;
          continue;
        }
        statusByte = runningStatus;
      } else {
        trackPos++;
        if (statusByte < 0xf0) {
          runningStatus = statusByte;
        }
      }

      if (statusByte === 0xff) {
        // Meta Event
        if (trackPos >= chunkEnd) break;
        const metaType = bytes[trackPos++];
        const lenInfo = readVarLen(trackPos, chunkEnd);
        const metaStart = lenInfo.nextOffset;
        const metaEnd = Math.min(chunkEnd, metaStart + lenInfo.value);

        if (metaType === 0x03 && metaEnd > metaStart) {
          // Sequence / Track Name
          const chars: string[] = [];
          for (let i = metaStart; i < metaEnd; i++) {
            if (bytes[i] >= 32 && bytes[i] <= 126) {
              chars.push(String.fromCharCode(bytes[i]));
            }
          }
          const str = chars.join('').trim();
          if (str) {
            trackName = str;
            if (!detectedTitle) detectedTitle = str;
          }
        } else if (metaType === 0x51 && lenInfo.value === 3 && metaStart + 3 <= chunkEnd) {
          // Set Tempo (microseconds per quarter note)
          const mpqn =
            (bytes[metaStart] << 16) | (bytes[metaStart + 1] << 8) | bytes[metaStart + 2];
          if (mpqn > 0) {
            bpm = Math.max(40, Math.min(240, Math.round(60000000 / mpqn)));
          }
        } else if (metaType === 0x58 && lenInfo.value >= 2 && metaStart + 2 <= chunkEnd) {
          // Time Signature
          const num = bytes[metaStart];
          const denPow = bytes[metaStart + 1];
          const den = Math.pow(2, denPow);
          if (num > 0 && (den === 2 || den === 4 || den === 8)) {
            const candidateSig = `${num}/${den}`;
            const supported = ['4/4', '2/4', '2/2', '3/4', '3/8', '6/8', '9/8', '12/8', '5/4', '7/8'];
            timeSig = supported.includes(candidateSig)
              ? candidateSig
              : `${num}/${den === 2 ? 4 : den}`;
          }
        } else if (metaType === 0x59 && lenInfo.value >= 2 && metaStart + 2 <= chunkEnd) {
          // Key Signature: signed byte sf (-7..+7), mi (0=major, 1=minor)
          const rawSf = bytes[metaStart];
          const sf = rawSf > 127 ? rawSf - 256 : rawSf;
          const mappedKey = KEY_SF_TO_MAJOR_ROOT[Math.max(-6, Math.min(7, sf))];
          if (mappedKey && mappedKey !== 'Cb') {
            keySignature = mappedKey;
          }
        }

        trackPos = metaEnd;
      } else if (statusByte === 0xf0 || statusByte === 0xf7) {
        // SysEx event
        const lenInfo = readVarLen(trackPos, chunkEnd);
        trackPos = Math.min(chunkEnd, lenInfo.nextOffset + lenInfo.value);
      } else {
        // Channel message
        const cmd = statusByte & 0xf0;
        const channel = statusByte & 0x0f;

        if (cmd === 0x90 && trackPos + 1 < chunkEnd) {
          const midi = bytes[trackPos++];
          const vel = bytes[trackPos++];
          const key = `${channel}:${midi}`;
          if (vel > 0) {
            trackChannels.add(channel);
            const stack = activeNoteOns.get(key) || [];
            stack.push({ startTick: currentTick, velocity: vel });
            activeNoteOns.set(key, stack);
          } else {
            // Note On with velocity 0 === Note Off
            const stack = activeNoteOns.get(key);
            if (stack && stack.length > 0) {
              const started = stack.shift()!;
              const durTicks = Math.max(1, currentTick - started.startTick);
              trackNotes.push({
                trackIdx: tIdx,
                channel,
                midi,
                velocity: started.velocity,
                startTick: started.startTick,
                endTick: currentTick,
                durationTicks: durTicks
              });
            }
          }
        } else if (cmd === 0x80 && trackPos + 1 < chunkEnd) {
          const midi = bytes[trackPos++];
          trackPos++; // velocity
          const key = `${channel}:${midi}`;
          const stack = activeNoteOns.get(key);
          if (stack && stack.length > 0) {
            const started = stack.shift()!;
            const durTicks = Math.max(1, currentTick - started.startTick);
            trackNotes.push({
              trackIdx: tIdx,
              channel,
              midi,
              velocity: started.velocity,
              startTick: started.startTick,
              endTick: currentTick,
              durationTicks: durTicks
            });
          }
        } else if (cmd === 0xa0 || cmd === 0xb0 || cmd === 0xe0) {
          trackPos += 2;
        } else if (cmd === 0xc0 || cmd === 0xd0) {
          trackPos += 1;
        } else {
          trackPos += 1;
        }
      }
    }

    // Close any unclosed Note-Ons at end of track
    activeNoteOns.forEach((stack, key) => {
      const [chStr, midiStr] = key.split(':');
      const channel = parseInt(chStr, 10);
      const midi = parseInt(midiStr, 10);
      stack.forEach(started => {
        const durTicks = Math.max(ticksPerQuarter / 2, currentTick - started.startTick);
        trackNotes.push({
          trackIdx: tIdx,
          channel,
          midi,
          velocity: started.velocity,
          startTick: started.startTick,
          endTick: started.startTick + durTicks,
          durationTicks: durTicks
        });
      });
    });

    if (trackNotes.length > 0) {
      const midis = trackNotes.map(n => n.midi);
      const channels = Array.from(trackChannels).sort((a, b) => a - b);
      const isDrum = channels.length === 1 && channels[0] === 9;
      tracks.push({
        trackIdx: tIdx,
        name: trackName || `Track ${tIdx + 1}`,
        noteCount: trackNotes.length,
        channels,
        minMidi: Math.min(...midis),
        maxMidi: Math.max(...midis),
        isDrum
      });
      allNotes.push(...trackNotes);
    }

    pos = chunkEnd;
  }

  return {
    format,
    numTracks,
    ticksPerQuarter,
    bpm,
    timeSig,
    keySignature,
    title: detectedTitle || defaultTitle,
    tracks,
    notes: allNotes
  };
}

/**
 * Maps a duration in quarter-note beats (e.g. 0.25, 0.5, 0.75, 1.0, 1.5, 2.0, 3.0, 4.0)
 * to the closest engraved NoteDuration + dotted/triplet flags.
 */
export function quantizeQuarterDurationToNotation(quarters: number): {
  duration: 'w' | 'h' | 'q' | '8' | '16';
  dotted: boolean;
  triplet: boolean;
  exactQuarters: number;
} {
  const candidates: {
    duration: 'w' | 'h' | 'q' | '8' | '16';
    dotted: boolean;
    triplet: boolean;
    q: number;
  }[] = [
    { duration: '16', dotted: false, triplet: false, q: 0.25 },
    { duration: '8', dotted: false, triplet: true, q: 1 / 3 },
    { duration: '16', dotted: true, triplet: false, q: 0.375 },
    { duration: '8', dotted: false, triplet: false, q: 0.5 },
    { duration: 'q', dotted: false, triplet: true, q: 2 / 3 },
    { duration: '8', dotted: true, triplet: false, q: 0.75 },
    { duration: 'q', dotted: false, triplet: false, q: 1.0 },
    { duration: 'q', dotted: true, triplet: false, q: 1.5 },
    { duration: 'h', dotted: false, triplet: false, q: 2.0 },
    { duration: 'h', dotted: true, triplet: false, q: 3.0 },
    { duration: 'w', dotted: false, triplet: false, q: 4.0 }
  ];

  const clamped = Math.max(0.2, Math.min(4.0, quarters));
  let best = candidates[6]; // default 'q'
  let bestDiff = Infinity;

  for (const c of candidates) {
    const diff = Math.abs(c.q - clamped);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = c;
    }
  }

  return {
    duration: best.duration,
    dotted: best.dotted,
    triplet: best.triplet,
    exactQuarters: best.q
  };
}

/**
 * Decomposes a rest gap in quarter-note beats into one or more standard engraved rest TabSteps.
 */
function decomposeQuarterGapIntoRests(gapQuarters: number): TabStep[] {
  const rests: TabStep[] = [];
  let rem = Math.round(gapQuarters * 4) / 4;
  const standardRests: { q: number; duration: 'w' | 'h' | 'q' | '8' | '16'; dotted?: boolean }[] = [
    { q: 4.0, duration: 'w' },
    { q: 3.0, duration: 'h', dotted: true },
    { q: 2.0, duration: 'h' },
    { q: 1.5, duration: 'q', dotted: true },
    { q: 1.0, duration: 'q' },
    { q: 0.75, duration: '8', dotted: true },
    { q: 0.5, duration: '8' },
    { q: 0.25, duration: '16' }
  ];

  let safety = 0;
  while (rem >= 0.24 && safety < 16) {
    safety++;
    const found =
      standardRests.find(r => r.q <= rem + 0.02) || standardRests[standardRests.length - 1];
    rests.push({
      type: 'rest',
      duration: found.duration,
      dotted: Boolean(found.dotted),
      triplet: false
    });
    rem -= found.q;
  }
  return rests;
}

/**
 * Detects a concise chord symbol when a beat contains 3 or more distinct pitch classes.
 */
function detectBeatChordSymbol(midis: number[]): string {
  const sorted = [...midis].sort((a, b) => a - b);
  if (sorted.length < 3) return '';
  const noteObjs = sorted.map(m => new Note(m));
  const uniquePCs = Array.from(new Set(noteObjs.map(n => n.getPitchClass())));
  if (uniquePCs.length < 3) return '';

  const bassPC = noteObjs[0].getPitchClass();
  const quals = ['M', 'm', 'dom7', 'M7', 'm7', '6', 'm6', 'dim7', 'm7b5', 'aug'];
  let bestName = '';
  let bestScore = -999;

  for (const rName of CHROMATIC_SHARP) {
    const rootPC = ((new Chord(rName, 'M').rootNote.num % 12) + 12) % 12;
    if (!uniquePCs.includes(rootPC)) continue;
    for (const q of quals) {
      const c = new Chord(rName, q, 'any');
      const roles = noteObjs.map(n => c.contains(n));
      if (roles.some(r => !r)) continue;
      const roleSet = new Set(roles);
      const hitEssentials = c.essentialTones.filter(req => roleSet.has(req));
      if (hitEssentials.length === c.essentialTones.length) {
        const score =
          roleSet.size * 25 -
          (c.tones.length - roleSet.size) * 8 +
          (rootPC === bassPC ? 12 : 0);
        if (score > bestScore) {
          bestScore = score;
          bestName = c.name;
        }
      }
    }
  }
  return bestName;
}

/**
 * Automatically parses a Standard MIDI File (.mid) and transcribes its note events, chords, and rests
 * into playable Pedal Steel Tablature & Engraved Standard Notation for the active copedent.
 */
export function transcribeMidiToPedalSteelTab(
  bytes: Uint8Array,
  psg: PedalSteelGuitar,
  options: MidiTranscriptionOptions = {}
): MidiTranscriptionResult {
  const cleanFileName = (options.fileName || 'Imported MIDI Arrangement')
    .replace(/\.(mid|midi)$/i, '')
    .replace(/[-_]+/g, ' ')
    .trim();

  const parsed = parseStandardMidiFileBytes(bytes, cleanFileName || 'Imported MIDI Score');
  const transpose = options.transposeSemitones || 0;
  const autoFitRange = options.autoFitRange !== false;
  const maxVoices = options.maxVoicesPerBeat || 8;
  // Remove arbitrary file length restrictions so full-length songs (150+ measures) parse completely
  const maxSteps = options.maxSteps || Number.MAX_SAFE_INTEGER;

  // Determine playable MIDI range of the active Pedal Steel copedent
  const openMidis = psg.notes.filter(Boolean).map(n => new Note(n).num);
  const minPlayableMidi = openMidis.length > 0 ? Math.min(...openMidis) - 2 : 36;
  const maxPlayableMidi = openMidis.length > 0 ? Math.max(...openMidis) + 22 : 88;

  // Filter notes by track selection
  let selectedNotes = parsed.notes;
  let selectedTrackLabel = 'All Melodic Tracks';

  if (typeof options.trackIdx === 'number') {
    selectedNotes = parsed.notes.filter(n => n.trackIdx === options.trackIdx);
    const trk = parsed.tracks.find(t => t.trackIdx === options.trackIdx);
    selectedTrackLabel = trk ? String(trk.name) : `Track ${options.trackIdx + 1}`;
  } else {
    const nonDrumNotes = parsed.notes.filter(n => n.channel !== 9);
    if (nonDrumNotes.length > 0) {
      selectedNotes = nonDrumNotes;
    }
  }

  if (selectedNotes.length === 0) {
    return {
      title: parsed.title,
      bpm: parsed.bpm,
      timeSig: parsed.timeSig,
      keySignature: parsed.keySignature,
      steps: [
        {
          type: 'note',
          duration: 'q',
          notes: {}
        }
      ],
      tracks: parsed.tracks,
      selectedTrackLabel,
      totalNotesParsed: 0,
      totalMeasures: 1,
      prunedBeatsCount: 0,
      unplayableRawCount: 0
    };
  }

  // Determine active meter and run 2-Stage Anacrusis & Downbeat Solver
  const activeTimeSig = options.timeSigOverride || parsed.timeSig || '4/4';
  const tpq = parsed.ticksPerQuarter || 480;
  const anacrusisInfo = detectMidiAnacrusisAndMeter(selectedNotes, tpq, activeTimeSig);
  const effectivePickupBeats =
    options.pickupBeatsOverride !== undefined
      ? Math.max(0, options.pickupBeatsOverride)
      : anacrusisInfo.pickupBeats;

  // Normalize start ticks to the first note onset so pickup notes form Measure 0 without leading full-bar silence
  const minStartTick = Math.min(...selectedNotes.map(n => n.startTick));
  const tickShift = minStartTick > 0 ? minStartTick : 0;

  // Quantize note start times to 16th-note grid (0.25 quarter notes)
  const clustersMap = new Map<
    number,
    { quarterStart: number; notes: MidiParsedNoteEvent[] }
  >();

  for (const n of selectedNotes) {
    const shiftedTick = Math.max(0, n.startTick - tickShift);
    const rawQuarter = shiftedTick / tpq;
    const quantizedSlot = Math.round(rawQuarter * 4); // 4 slots per quarter note (16th grid)
    const quarterStart = quantizedSlot / 4;
    const existing = clustersMap.get(quantizedSlot);
    if (existing) {
      existing.notes.push(n);
    } else {
      clustersMap.set(quantizedSlot, { quarterStart, notes: [n] });
    }
  }

  const sortedClusters = Array.from(clustersMap.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([, val]) => val);

  const rawSteps: TabStep[] = [];
  let currentQuarterCursor = 0;
  let runningFretAnchor: number | null = null;
  let prunedBeatsCount = 0;
  let unplayableRawCount = 0;

  for (let cIdx = 0; cIdx < sortedClusters.length && rawSteps.length < maxSteps; cIdx++) {
    const cluster = sortedClusters[cIdx];
    const nextCluster = sortedClusters[cIdx + 1];

    // Insert rests if there is a gap >= 0.25 quarters before this cluster
    const gapBefore = cluster.quarterStart - currentQuarterCursor;
    if (gapBefore >= 0.24) {
      const restSteps = decomposeQuarterGapIntoRests(Math.min(gapBefore, 16.0));
      rawSteps.push(...restSteps);
      currentQuarterCursor = cluster.quarterStart;
    }

    // Compute average sounding duration of notes in this cluster
    const avgNoteDurQuarters =
      cluster.notes.reduce((acc, n) => acc + n.durationTicks / tpq, 0) /
      cluster.notes.length;
    const maxAllowedDur = nextCluster
      ? Math.max(0.25, nextCluster.quarterStart - cluster.quarterStart)
      : Math.max(0.25, avgNoteDurQuarters);
    const effectiveQuarters = Math.min(avgNoteDurQuarters, maxAllowedDur);
    const qDur = quantizeQuarterDurationToNotation(effectiveQuarters);

    // Prepare MIDI pitches for this beat
    const foldedMidis: number[] = [];
    for (const ev of cluster.notes) {
      let m = ev.midi + transpose;
      if (autoFitRange) {
        while (m < minPlayableMidi) m += 12;
        while (m > maxPlayableMidi) m -= 12;
      }
      foldedMidis.push(m);
    }

    let uniqueMidis = Array.from(new Set(foldedMidis)).sort((a, b) => a - b);
    if (uniqueMidis.length > maxVoices) {
      const lowest = uniqueMidis[0];
      const highest = uniqueMidis[uniqueMidis.length - 1];
      const middle = uniqueMidis.slice(1, -1).slice(-(maxVoices - 2));
      uniqueMidis = [lowest, ...middle, highest];
    }

    // Solve ergonomic Pedal Steel voicing + voice-priority pruning hierarchy (Melody -> Shell 3rd/7th -> Root/5th)
    const ergonomicSolved = solveErgonomicPedalSteelBeatVoicing(
      uniqueMidis,
      psg,
      runningFretAnchor
    );

    const stepNotes: Record<number, TabNote> = {};
    const solvedFrets: number[] = [];
    Object.entries(ergonomicSolved.prunedNotes).forEach(([sKey, v]) => {
      const sNum = parseInt(sKey, 10);
      stepNotes[sNum] = {
        ...v,
        art: (v.mechs?.length || 0) > 0 ? 'bend' : 'pluck',
        tie: false
      };
      solvedFrets.push(v.fret);
    });

    const stepRawNotes: Record<number, TabNote> = {};
    Object.entries(ergonomicSolved.rawNotes).forEach(([sKey, v]) => {
      const sNum = parseInt(sKey, 10);
      stepRawNotes[sNum] = {
        ...v,
        art: (v.mechs?.length || 0) > 0 ? 'bend' : 'pluck',
        tie: false
      };
    });

    if (ergonomicSolved.droppedVoices.length > 0) {
      prunedBeatsCount++;
      unplayableRawCount++;
    } else if (ergonomicSolved.ergonomicStatus === 'unplayable') {
      unplayableRawCount++;
    }

    if (solvedFrets.length > 0) {
      runningFretAnchor = Math.round(
        solvedFrets.reduce((a, b) => a + b, 0) / solvedFrets.length
      );
    }

    const chordLabel = detectBeatChordSymbol(uniqueMidis);

    rawSteps.push({
      type: 'note',
      duration: qDur.duration as NoteDuration,
      dotted: qDur.dotted,
      triplet: qDur.triplet,
      chordLabel,
      notes: stepNotes,
      rawNotes: stepRawNotes,
      prunedNotes: stepNotes,
      droppedVoices: ergonomicSolved.droppedVoices,
      ergonomicStatus: ergonomicSolved.ergonomicStatus,
      ergonomicReason: ergonomicSolved.ergonomicReason
    });

    currentQuarterCursor = cluster.quarterStart + qDur.exactQuarters;
  }

  const autoBarEnabled = options.autoBar !== false;
  const formatted = autoBarEnabled
    ? applyAutoBarlines(rawSteps, 0, activeTimeSig, true, true, 'q', effectivePickupBeats)
    : { steps: rawSteps, cursorIdx: 0 };

  const pagination = paginateEngravedScoreSystems(formatted.steps, activeTimeSig, 4, 3);

  return {
    title: parsed.title,
    bpm: parsed.bpm,
    timeSig: activeTimeSig,
    keySignature: parsed.keySignature,
    steps: formatted.steps,
    tracks: parsed.tracks,
    selectedTrackLabel,
    totalNotesParsed: selectedNotes.length,
    totalMeasures: pagination.totalMeasures,
    prunedBeatsCount,
    unplayableRawCount,
    pickupBeats: effectivePickupBeats,
    detectedPickupBeats: anacrusisInfo.pickupBeats
  };
}

/**
 * Stage 1 — Automated Downbeat & Pickup Heuristics:
 * Evaluates pre-bar silence and harmonic/metric downbeat weight across candidate pickup lengths
 * delta in {0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5} beats.
 */
export function detectMidiAnacrusisAndMeter(
  notes: MidiParsedNoteEvent[],
  ticksPerQuarter: number,
  timeSig = '4/4'
): MidiAnacrusisAnalysis {
  const tpq = Math.max(24, ticksPerQuarter || 480);
  const capacityBeats = getBeatsPerMeasure(timeSig);
  if (!notes || notes.length === 0) {
    return {
      pickupBeats: 0,
      confidenceScore: 0,
      candidateScores: { 0: 0 },
      timeSig,
      measureCapacityBeats: capacityBeats
    };
  }

  const sorted = [...notes].sort((a, b) => a.startTick - b.startTick);
  const firstTick = sorted[0].startTick;
  const firstBeatFromZero = firstTick / tpq;
  const offsetInFirstBar =
    ((firstBeatFromZero % capacityBeats) + capacityBeats) % capacityBeats;

  // 1. Pre-Bar Silence Check: if the first noteOn occurs inside a count-in bar (e.g. Beat 4 of 4/4 -> 1-beat pickup)
  if (firstTick > 0 && offsetInFirstBar >= 0.24 && offsetInFirstBar <= capacityBeats - 0.24) {
    const rawPickup = capacityBeats - offsetInFirstBar;
    const quantizedPickup = Math.round(rawPickup * 2) / 2;
    if (quantizedPickup > 0 && quantizedPickup < capacityBeats) {
      return {
        pickupBeats: quantizedPickup,
        confidenceScore: 10,
        candidateScores: { [quantizedPickup]: 10 },
        timeSig,
        measureCapacityBeats: capacityBeats
      };
    }
  }

  // 2. Harmonic & Metric Weight Downbeat Scoring (When MIDI Starts at Tick 0)
  // Group notes into 1/8-beat (0.5 quarter) onset clusters relative to firstTick across the first 8 bars
  const maxWindowBeats = capacityBeats * 8;
  const clusterMap = new Map<number, MidiParsedNoteEvent[]>();
  let totalVel = 0;
  let countVel = 0;

  for (const ev of sorted) {
    const relBeat = (ev.startTick - firstTick) / tpq;
    if (relBeat > maxWindowBeats) break;
    const quantBeat = Math.round(relBeat * 4) / 4;
    const arr = clusterMap.get(quantBeat) || [];
    arr.push(ev);
    clusterMap.set(quantBeat, arr);
    totalVel += ev.velocity;
    countVel++;
  }

  const meanVel = countVel > 0 ? totalVel / countVel : 80;
  const candidateOffsets = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].filter(
    d => d < capacityBeats - 0.1
  );
  const candidateScores: Record<number, number> = {};

  for (const delta of candidateOffsets) {
    let score = 0;
    // Penalize pickup hypothesis slightly so delta=0 wins ties unless there is clear downbeat evidence at delta > 0
    if (delta > 0) {
      score -= 1.25;
      // Check if the opening notes before delta look like short pickup notes (< 1 beat)
      let allShortBeforeDelta = true;
      clusterMap.forEach((evs, beatPos) => {
        if (beatPos < delta - 0.05) {
          const avgDur =
            evs.reduce((acc, n) => acc + n.durationTicks / tpq, 0) / evs.length;
          if (avgDur >= 1.25 || evs.length >= 3) {
            allShortBeforeDelta = false;
          }
        }
      });
      if (allShortBeforeDelta) score += 1.5;
    }

    // Score periodic downbeats at delta + k * capacityBeats for k = 0..7
    for (let k = 0; k < 8; k++) {
      const targetDownbeat = Math.round((delta + k * capacityBeats) * 4) / 4;
      const evs = clusterMap.get(targetDownbeat);
      if (!evs || evs.length === 0) continue;

      const hasBass = evs.some(n => n.midi < 55);
      const isPolyphonic = evs.length >= 2;
      const maxDurBeats = Math.max(...evs.map(n => n.durationTicks / tpq));
      const maxVel = Math.max(...evs.map(n => n.velocity));

      // Polyphonic / Chord Onset or Bass Note Weight (+3.0)
      if (isPolyphonic || hasBass) {
        score += 3.0;
      }
      // Agogic (Duration >= 1 beat) Weight (+2.0)
      if (maxDurBeats >= 0.95) {
        score += 2.0;
      }
      // Velocity Accent Weight (+1.5)
      if (maxVel > meanVel + 4) {
        score += 1.5;
      }
    }

    candidateScores[delta] = Math.round(score * 100) / 100;
  }

  let bestDelta = 0;
  let bestScore = candidateScores[0] ?? 0;
  for (const delta of candidateOffsets) {
    const s = candidateScores[delta] ?? -999;
    if (s > bestScore + 0.5) {
      bestScore = s;
      bestDelta = delta;
    }
  }

  return {
    pickupBeats: bestDelta,
    confidenceScore: bestScore,
    candidateScores,
    timeSig,
    measureCapacityBeats: capacityBeats
  };
}

/**
 * Re-anchors barlines across an existing TabStep sequence given a meter and pickup (anacrusis) beat length.
 */
export function rebarTabStepsWithPickup(
  steps: TabStep[],
  timeSig: string,
  pickupBeats: number,
  defaultDuration: 'w' | 'h' | 'q' | '8' | '16' = 'q'
): TabStep[] {
  const maxBeats = getBeatsPerMeasure(timeSig);
  const normalizedPickup = ((pickupBeats % maxBeats) + maxBeats) % maxBeats;
  return applyAutoBarlines(steps, 0, timeSig, true, true, defaultDuration, normalizedPickup).steps;
}

export type SampleMidiPresetId =
  | 'g_major_steel_lick'
  | 'c6_western_swing'
  | 'f_major_country_ballad'
  | 'wide_stretch_polyphonic'
  | 'full_160_measure_suite';

/**
 * Generates real binary Standard MIDI File (.mid) bytes for built-in Pedal Steel sample phrases
 * so users can test or audition MIDI auto-parsing in 1 click.
 */
export function buildSampleMidiBytes(
  presetId: SampleMidiPresetId
): { bytes: Uint8Array; fileName: string; label: string } {
  const ticksPerQuarter = 480;

  const writeVarLen = (val: number): number[] => {
    let buffer = val & 0x7f;
    const bytes: number[] = [];
    while ((val >>= 7)) {
      buffer <<= 8;
      buffer |= (val & 0x7f) | 0x80;
    }
    while (true) {
      bytes.push(buffer & 0xff);
      if (buffer & 0x80) buffer >>= 8;
      else break;
    }
    return bytes;
  };

  const writeAscii = (str: string): number[] =>
    Array.from(str).map(ch => ch.charCodeAt(0) & 0x7f);

  const buildTrackChunk = (
    trackName: string,
    seq: { restBeforeQ: number; durationQ: number; midis: number[] }[],
    includeMetaHeader: boolean,
    bpm: number,
    sf: number,
    channel: number = 0
  ): number[] => {
    const events: number[] = [];
    const nameBytes = writeAscii(trackName);
    events.push(...writeVarLen(0), 0xff, 0x03, ...writeVarLen(nameBytes.length), ...nameBytes);

    if (includeMetaHeader) {
      const mpqn = Math.round(60000000 / bpm);
      events.push(
        ...writeVarLen(0),
        0xff,
        0x51,
        0x03,
        (mpqn >> 16) & 0xff,
        (mpqn >> 8) & 0xff,
        mpqn & 0xff
      );
      events.push(...writeVarLen(0), 0xff, 0x58, 0x04, 4, 2, 24, 8);
      events.push(...writeVarLen(0), 0xff, 0x59, 0x02, sf < 0 ? 256 + sf : sf, 0);
    }

    let pendingTicks = 0;
    const noteOnStatus = 0x90 | (channel & 0x0f);
    const noteOffStatus = 0x80 | (channel & 0x0f);

    for (const item of seq) {
      pendingTicks += Math.round(item.restBeforeQ * ticksPerQuarter);
      const durTicks = Math.round(item.durationQ * ticksPerQuarter);
      item.midis.forEach((m, idx) => {
        events.push(...writeVarLen(idx === 0 ? pendingTicks : 0), noteOnStatus, m, 96);
      });
      pendingTicks = 0;
      item.midis.forEach((m, idx) => {
        events.push(...writeVarLen(idx === 0 ? durTicks : 0), noteOffStatus, m, 0);
      });
    }

    events.push(...writeVarLen(0), 0xff, 0x2f, 0x00);
    const trackLen = events.length;
    return [
      0x4d, 0x54, 0x72, 0x6b,
      (trackLen >> 24) & 0xff,
      (trackLen >> 16) & 0xff,
      (trackLen >> 8) & 0xff,
      trackLen & 0xff,
      ...events
    ];
  };

  if (presetId === 'full_160_measure_suite') {
    const longTitle =
      'Grand Nashville Studio Concert Suite in G Major — Complete 160-Measure Multi-Track Arrangement for E9th Pedal Steel';
    const fileName = 'grand-nashville-studio-160-measure-suite.mid';
    const bpm = 116;
    const sf = 1; // G Major

    // 4-measure harmonic cycle repeated 40 times = 160 full 4/4 measures
    const fourBarCycle: { restBeforeQ: number; durationQ: number; midis: number[] }[] = [
      // Bar 1: G Major (I)
      { restBeforeQ: 0, durationQ: 1.0, midis: [55, 59, 62, 67] },
      { restBeforeQ: 0, durationQ: 1.0, midis: [59, 62, 71] },
      { restBeforeQ: 0, durationQ: 1.0, midis: [62, 67, 74] },
      { restBeforeQ: 0, durationQ: 1.0, midis: [59, 62, 67] },
      // Bar 2: C Major (IV)
      { restBeforeQ: 0, durationQ: 1.0, midis: [48, 60, 64, 67, 72] },
      { restBeforeQ: 0, durationQ: 1.0, midis: [60, 64, 69] },
      { restBeforeQ: 0, durationQ: 1.0, midis: [60, 64, 67] },
      { restBeforeQ: 0, durationQ: 1.0, midis: [55, 60, 64] },
      // Bar 3: D7 (V7)
      { restBeforeQ: 0, durationQ: 1.0, midis: [50, 57, 60, 66, 74] },
      { restBeforeQ: 0, durationQ: 1.0, midis: [57, 62, 66, 72] },
      { restBeforeQ: 0, durationQ: 1.0, midis: [54, 60, 62, 69] },
      { restBeforeQ: 0, durationQ: 1.0, midis: [57, 60, 66] },
      // Bar 4: G Major Turnaround (I)
      { restBeforeQ: 0, durationQ: 1.0, midis: [55, 59, 62, 67] },
      { restBeforeQ: 0, durationQ: 1.0, midis: [59, 64, 67] },
      { restBeforeQ: 0, durationQ: 2.0, midis: [55, 59, 62, 67, 71] }
    ];

    const track1Seq: { restBeforeQ: number; durationQ: number; midis: number[] }[] = [];
    const track2Seq: { restBeforeQ: number; durationQ: number; midis: number[] }[] = [];
    for (let cycle = 0; cycle < 40; cycle++) {
      track1Seq.push(...fourBarCycle);
      // Track 2: Bass & pad accompaniment across all 160 bars
      track2Seq.push(
        { restBeforeQ: 0, durationQ: 4.0, midis: [43, 50] },
        { restBeforeQ: 0, durationQ: 4.0, midis: [48, 55] },
        { restBeforeQ: 0, durationQ: 4.0, midis: [50, 57] },
        { restBeforeQ: 0, durationQ: 4.0, midis: [43, 50] }
      );
    }

    const trk1 = buildTrackChunk(longTitle, track1Seq, true, bpm, sf, 0);
    const trk2 = buildTrackChunk('Studio Bass & Harmony Pad', track2Seq, false, bpm, sf, 1);

    const header = [
      0x4d, 0x54, 0x68, 0x64, 0x00, 0x00, 0x00, 0x06,
      0x00, 0x01, // Format 1 (multi-track)
      0x00, 0x02, // 2 tracks
      (ticksPerQuarter >> 8) & 0xff,
      ticksPerQuarter & 0xff
    ];

    return {
      bytes: new Uint8Array([...header, ...trk1, ...trk2]),
      fileName,
      label: longTitle
    };
  }

  let title = 'G Major Country Steel Lick';
  let fileName = 'g-major-steel-lick.mid';
  let bpm = 108;
  let sf = 1; // 1 sharp (G major)
  // 2 full 4/4 bars (8.0 beats): I -> IV -> V7 -> I on E9 pedal steel
  let seq: { restBeforeQ: number; durationQ: number; midis: number[] }[] = [
    { restBeforeQ: 0, durationQ: 0.5, midis: [62, 67] },       // Bar 1 B1: D4+G4 pickup dyad (0.5b)
    { restBeforeQ: 0, durationQ: 0.5, midis: [64, 69] },       // B1.5: E4+A4 pedal pass (0.5b)
    { restBeforeQ: 0, durationQ: 1.0, midis: [59, 62, 67, 71] }, // B2: G Maj grip (1.0b)
    { restBeforeQ: 0, durationQ: 1.0, midis: [60, 64, 67, 72] }, // B3: C Maj IV pedal grip (1.0b)
    { restBeforeQ: 0, durationQ: 1.0, midis: [64, 67, 72] },   // B4: C Maj upper hold (1.0b) -> 4.0b
    { restBeforeQ: 0, durationQ: 0.5, midis: [62, 66, 74] },   // Bar 2 B1: D Maj V chord (0.5b)
    { restBeforeQ: 0, durationQ: 0.5, midis: [60, 66, 72] },   // B1.5: D7 flat-7 fall (0.5b)
    { restBeforeQ: 0, durationQ: 1.0, midis: [57, 60, 66, 69] }, // B2: D7 resolution (1.0b)
    { restBeforeQ: 0, durationQ: 2.0, midis: [59, 62, 67] }    // B3-4: G Maj tonic settle (2.0b) -> 8.0b
  ];

  if (presetId === 'c6_western_swing') {
    title = 'C6th Western Swing 6ths & Turnaround';
    fileName = 'c6-western-swing.mid';
    bpm = 124;
    sf = 0; // C major
    // 2 full 4/4 bars (8.0 beats): I6 -> VI7 -> ii7 -> V7 -> I6
    seq = [
      { restBeforeQ: 0, durationQ: 0.5, midis: [60, 64, 69] },     // Bar 1 B1: C6 (0.5b)
      { restBeforeQ: 0, durationQ: 0.5, midis: [62, 67, 71] },     // B1.5: G/D passing 6th (0.5b)
      { restBeforeQ: 0, durationQ: 1.0, midis: [64, 69, 72] },     // B2: C6 top inversion (1.0b)
      { restBeforeQ: 0, durationQ: 1.0, midis: [57, 61, 67, 69] }, // B3: A7 VI7 pull (1.0b)
      { restBeforeQ: 0, durationQ: 1.0, midis: [55, 61, 64, 69] }, // B4: A9 (1.0b) -> 4.0b
      { restBeforeQ: 0, durationQ: 1.0, midis: [60, 65, 69, 72] }, // Bar 2 B1: Dm9 / F6 (1.0b)
      { restBeforeQ: 0, durationQ: 1.0, midis: [59, 65, 69, 74] }, // B2: G13 (1.0b)
      { restBeforeQ: 0, durationQ: 2.0, midis: [60, 64, 67, 69] }  // B3-4: C6 resolve (2.0b) -> 8.0b
    ];
  } else if (presetId === 'f_major_country_ballad') {
    title = 'F Major Pedal Steel Ballad';
    fileName = 'f-major-ballad.mid';
    bpm = 84;
    sf = -1; // 1 flat (F major)
    // 2 full 4/4 bars (8.0 beats): I -> IV -> V7 -> I crying steel swell
    seq = [
      { restBeforeQ: 0, durationQ: 1.0, midis: [60, 65, 69] },     // Bar 1 B1: F Maj (1.0b)
      { restBeforeQ: 0, durationQ: 0.5, midis: [62, 65, 70] },     // B2: Bb Maj passing pedal (0.5b)
      { restBeforeQ: 0, durationQ: 0.5, midis: [60, 65, 69] },     // B2.5: F Maj release (0.5b)
      { restBeforeQ: 0, durationQ: 2.0, midis: [58, 62, 65, 70] }, // B3-4: Bb Maj IV (2.0b) -> 4.0b
      { restBeforeQ: 0, durationQ: 1.0, midis: [57, 60, 65] },     // Bar 2 B1: F/A (1.0b)
      { restBeforeQ: 0, durationQ: 1.0, midis: [55, 58, 64, 67] }, // B2: C7 V7 (1.0b)
      { restBeforeQ: 0, durationQ: 2.0, midis: [57, 60, 65, 69] }  // B3-4: F Maj resolve (2.0b) -> 8.0b
    ];
  } else if (presetId === 'wide_stretch_polyphonic') {
    title =
      'Polyphonic Wide-Stretch Etude — Automated Melody-First Shell Pruning & Bar Slant Analysis';
    fileName = 'wide-stretch-polyphonic-etude.mid';
    bpm = 96;
    sf = 1; // G Major
    seq = [
      // Beat 1: Impossible 3-fret raw stretch (C#3=49 on S10:F2, C4=60 on S6:F5, D#5=75 on S3:F7) -> pruned to playable!
      { restBeforeQ: 0, durationQ: 1.0, midis: [49, 60, 75] },
      // Beat 2: 5-voice G9 chord (G2=43, D3=50, B3=59, F4=65, A4=69) -> drops Root/5th (G2, D3), retains Melody A4 + Shell B3/F4
      { restBeforeQ: 0, durationQ: 1.0, midis: [43, 50, 59, 65, 69] },
      // Beat 3: 5-voice Cmaj7#11 cluster -> prunes bass root/5th reinforcement, retains Melody + 3rd/7th shell
      { restBeforeQ: 0, durationQ: 1.0, midis: [48, 55, 60, 64, 71, 74] },
      // Beat 4: Clean playable E9th grip (G4, B4, D5)
      { restBeforeQ: 0, durationQ: 1.0, midis: [59, 62, 67] },
      // Beat 5: 5-voice D7(9) chord (D3=50, A3=57, C4=60, F#4=66, E5=76) -> retains Melody E5 + Shell F#4/C4
      { restBeforeQ: 0, durationQ: 2.0, midis: [50, 57, 60, 66, 76] },
      // Beat 6: Clean G Major resolution
      { restBeforeQ: 0, durationQ: 2.0, midis: [55, 59, 62, 67] }
    ];
  }

  const trk = buildTrackChunk(title, seq, true, bpm, sf, 0);
  const header = [
    0x4d, 0x54, 0x68, 0x64, 0x00, 0x00, 0x00, 0x06,
    0x00, 0x00, 0x00, 0x01,
    (ticksPerQuarter >> 8) & 0xff,
    ticksPerQuarter & 0xff
  ];

  return {
    bytes: new Uint8Array([...header, ...trk]),
    fileName,
    label: title
  };
}

