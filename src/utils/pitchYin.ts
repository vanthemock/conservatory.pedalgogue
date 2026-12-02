import { Note } from './musicTheory';

export interface YinPitchResult {
  freqHz: number;
  midiFloat: number;
  nearestMidi: number;
  noteName: string;
  noteNameWithOctave: string;
  centsDeviation: number;
  confidence: number;
}

/**
 * Real-time YIN Autocorrelation Pitch Detection Algorithm (de Cheveigné & Kawahara).
 * Measures fundamental frequency f0(t), nearest MIDI note, and microtonal cent deviation (+/- cents).
 */
export function detectPitchYin(
  buffer: Float32Array,
  sampleRate: number,
  threshold = 0.15
): YinPitchResult | null {
  const n = buffer.length;
  if (n < 256 || sampleRate <= 0) return null;

  let sumSq = 0;
  for (let i = 0; i < n; i++) {
    sumSq += buffer[i] * buffer[i];
  }
  const rms = Math.sqrt(sumSq / n);
  if (rms < 0.01) return null;

  const halfN = Math.floor(n / 2);
  const minTau = Math.max(2, Math.floor(sampleRate / 1400));
  const maxTau = Math.min(halfN - 1, Math.floor(sampleRate / 55));
  if (maxTau <= minTau) return null;

  const yinBuffer = new Float32Array(maxTau + 1);
  yinBuffer[0] = 1;

  let runningSum = 0;
  for (let tau = 1; tau <= maxTau; tau++) {
    let deltaSum = 0;
    for (let i = 0; i < halfN; i++) {
      const diff = buffer[i] - buffer[i + tau];
      deltaSum += diff * diff;
    }
    runningSum += deltaSum;
    yinBuffer[tau] = runningSum > 0 ? (deltaSum * tau) / runningSum : 1;
  }

  let tauEstimate = -1;
  for (let tau = minTau; tau <= maxTau; tau++) {
    if (yinBuffer[tau] < threshold) {
      while (tau + 1 <= maxTau && yinBuffer[tau + 1] < yinBuffer[tau]) {
        tau++;
      }
      tauEstimate = tau;
      break;
    }
  }

  if (tauEstimate === -1) {
    let minVal = Infinity;
    let minIdx = -1;
    for (let tau = minTau; tau <= maxTau; tau++) {
      if (yinBuffer[tau] < minVal) {
        minVal = yinBuffer[tau];
        minIdx = tau;
      }
    }
    if (minVal < 0.42) {
      tauEstimate = minIdx;
    } else {
      return null;
    }
  }

  let betterTau = tauEstimate;
  if (tauEstimate > 1 && tauEstimate < maxTau) {
    const s0 = yinBuffer[tauEstimate - 1];
    const s1 = yinBuffer[tauEstimate];
    const s2 = yinBuffer[tauEstimate + 1];
    const denom = 2 * (2 * s1 - s2 - s0);
    if (Math.abs(denom) > 1e-9) {
      betterTau = tauEstimate + (s2 - s0) / denom;
    }
  }

  const freqHz = sampleRate / betterTau;
  if (!Number.isFinite(freqHz) || freqHz < 50 || freqHz > 1600) return null;

  const midiFloat = 69 + 12 * Math.log2(freqHz / 440);
  const nearestMidi = Math.round(midiFloat);
  const centsDeviation = Math.round((midiFloat - nearestMidi) * 100 * 10) / 10;
  const noteObj = new Note(nearestMidi);
  const confidence = Math.max(0, Math.min(1, 1 - yinBuffer[tauEstimate]));

  return {
    freqHz: Math.round(freqHz * 100) / 100,
    midiFloat,
    nearestMidi,
    noteName: noteObj.getName(),
    noteNameWithOctave: noteObj.getNameWithOctave(),
    centsDeviation,
    confidence: Math.round(confidence * 100) / 100
  };
}
