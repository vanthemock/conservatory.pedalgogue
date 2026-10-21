import { NoteLike, NoteCellData } from '../types/pedalSteel';

/**
 * Sweetened Just Intonation cent offsets for Pedal Steel harmonic roles
 * (modeled after standard pedal steel cabinet-drop & JI tuning charts)
 */
const JI_ROLE_CENTS: Record<string, number> = {
  R: 0,
  BASS: 0,
  M2: +4,
  m3: +15.6,
  M3: -13.7,
  P4: -2.0,
  d5: -10.0,
  P5: +1.95,
  A5: -14.0,
  M6: -15.6,
  d7: -12.0,
  m7: -17.5,
  M7: -11.7,
  b9: +12.0,
  M9: +3.9,
  s9: +15.6,
  P11: -2.0,
  s11: -10.0,
  M13: -15.6
};

interface ActiveSynthVoice {
  id: number;
  startedAt: number;
  stopTime: number;
  stringIdx: number | null;
  oscMain: OscillatorNode;
  oscBody: OscillatorNode;
  vibratoOsc: OscillatorNode;
  ampEnv: GainNode;
  cleanup: () => void;
}

export class SoundEngine {
  public static readonly MAX_POLYPHONY = 24;

  private ctx: AudioContext | null = null;
  private steelWave: PeriodicWave | null = null;
  private masterBus: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private reverbConvolver: ConvolverNode | null = null;
  private reverbWetGain: GainNode | null = null;

  private activeVoices: ActiveSynthVoice[] = [];
  private nextVoiceId = 1;
  private scheduledTimers: ReturnType<typeof setTimeout>[] = [];

  public audioEnabled = true;
  public bendGlissando = false;
  public useJustIntonation = false;
  public onLiveNoteCallback: ((info: { noteName: string; freq: number; stringIdx?: number | null; fret?: number | null }) => void) | null = null;

  init() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.setupPedalSteelChain();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public async ensureRunning(): Promise<void> {
    this.init();
    if (this.ctx && this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch (e) {}
    }
  }

  public getActiveVoiceCount(): number {
    this.pruneExpiredVoices();
    return this.activeVoices.length;
  }

  public getMaxPolyphony(): number {
    return SoundEngine.MAX_POLYPHONY;
  }

  public scheduleTimeout(fn: () => void, delayMs: number): ReturnType<typeof setTimeout> {
    const timer = setTimeout(() => {
      this.scheduledTimers = this.scheduledTimers.filter(t => t !== timer);
      fn();
    }, Math.max(0, delayMs));
    this.scheduledTimers.push(timer);
    return timer;
  }

  public clearScheduledTimeouts(): void {
    for (const timer of this.scheduledTimers) {
      clearTimeout(timer);
    }
    this.scheduledTimers = [];
  }

  private pruneExpiredVoices(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const expired = this.activeVoices.filter(v => now >= v.stopTime + 0.05);
    for (const v of expired) {
      v.cleanup();
    }
  }

  private stealVoice(voice: ActiveSynthVoice): void {
    this.activeVoices = this.activeVoices.filter(v => v.id !== voice.id);
    if (!this.ctx) {
      voice.cleanup();
      return;
    }
    const now = this.ctx.currentTime;
    if (now < voice.startedAt) {
      try {
        voice.ampEnv.gain.cancelScheduledValues(now);
        voice.ampEnv.gain.setValueAtTime(0.0001, now);
        voice.oscMain.stop(voice.startedAt);
        voice.oscBody.stop(voice.startedAt);
        voice.vibratoOsc.stop(voice.startedAt);
      } catch (e) {}
      voice.cleanup();
      return;
    }
    try {
      voice.ampEnv.gain.cancelScheduledValues(now);
      voice.ampEnv.gain.setValueAtTime(Math.max(0.0001, voice.ampEnv.gain.value || 0.02), now);
      voice.ampEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.015);
      voice.oscMain.stop(now + 0.018);
      voice.oscBody.stop(now + 0.018);
      voice.vibratoOsc.stop(now + 0.018);
    } catch (e) {
      voice.cleanup();
    }
  }

  /**
   * Immediately cancels any pending scheduled sequence timers and smoothly releases all active voices.
   */
  public stopAllVoices(): void {
    this.clearScheduledTimeouts();
    const copy = [...this.activeVoices];
    this.activeVoices = [];
    for (const v of copy) {
      this.stealVoice(v);
    }
  }

  /**
   * Builds a custom Pedal Steel harmonic PeriodicWave (single-coil pickup + heavy steel bar overtones)
   * and a lush vintage tube-amp spring reverb + soft studio limiter bus.
   */
  private setupPedalSteelChain() {
    if (!this.ctx) return;

    const real = new Float32Array([0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const imag = new Float32Array([
      0,
      1.0,    // 1st harmonic (Fundamental warmth)
      0.58,   // 2nd harmonic (Octave fullness - bridge single-coil pickup character)
      0.32,   // 3rd harmonic (Twelfth singing resonance)
      0.16,   // 4th harmonic (Double-octave bell clarity)
      0.09,   // 5th harmonic (Sweet major 3rd overtone)
      0.05,   // 6th harmonic (Fingerpick metallic shimmer)
      0.015,  // 7th harmonic (Lightly damped by heavy bar mass)
      0.02    // 8th harmonic
    ]);
    try {
      this.steelWave = this.ctx.createPeriodicWave(real, imag, { disableNormalization: false });
    } catch (e) {
      this.steelWave = null;
    }

    this.compressor = this.ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -16;
    this.compressor.knee.value = 18;
    this.compressor.ratio.value = 4.0;
    this.compressor.attack.value = 0.006;
    this.compressor.release.value = 0.20;

    this.masterBus = this.ctx.createGain();
    this.masterBus.gain.value = 0.78;

    try {
      const sampleRate = this.ctx.sampleRate;
      const length = Math.floor(sampleRate * 1.35);
      const impulse = this.ctx.createBuffer(2, length, sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const data = impulse.getChannelData(ch);
        for (let i = 0; i < length; i++) {
          const t = i / sampleRate;
          const env = Math.pow(1 - i / length, 2.8);
          const springMod = 1 + 0.18 * Math.sin(t * 190 + ch * 1.4);
          data[i] = (Math.random() * 2 - 1) * env * springMod * 0.32;
        }
      }
      this.reverbConvolver = this.ctx.createConvolver();
      this.reverbConvolver.buffer = impulse;

      const reverbFilter = this.ctx.createBiquadFilter();
      reverbFilter.type = 'lowpass';
      reverbFilter.frequency.value = 2500;

      this.reverbWetGain = this.ctx.createGain();
      this.reverbWetGain.gain.value = 0.22;

      this.masterBus.connect(this.compressor);
      this.masterBus.connect(this.reverbConvolver);
      this.reverbConvolver.connect(reverbFilter);
      reverbFilter.connect(this.reverbWetGain);
      this.reverbWetGain.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);
    } catch (e) {
      this.masterBus.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);
    }
  }

  playNote(
    noteObj: NoteLike | null | undefined,
    options: {
      startNote?: NoteLike | null;
      duration?: number;
      delay?: number;
      stringIdx?: number | null;
      fret?: number | null;
      role?: string | null;
      centsOffset?: number;
    } = {}
  ) {
    if (!this.audioEnabled || !noteObj) return;
    this.init();
    if (!this.ctx) return;

    const {
      startNote = null,
      duration = 1.65,
      delay = 0,
      stringIdx = null,
      fret = null,
      role = null,
      centsOffset = 0
    } = options;

    // Route sequence notes scheduled >220ms in the future through managed timeouts
    // so future multi-chord progressions never pile into activeVoices and steal currently playing chords.
    if (delay > 0.22) {
      this.scheduleTimeout(() => {
        this.playNote(noteObj, {
          ...options,
          delay: 0
        });
      }, Math.round(delay * 1000));
      return;
    }

    this.pruneExpiredVoices();

    // Same-string voice stealing: if the same physical string is re-plucked immediately, steal its previous voice
    if (stringIdx !== null && delay <= 0.05) {
      const sameStringVoice = this.activeVoices.find(v => v.stringIdx === stringIdx);
      if (sameStringVoice) {
        this.stealVoice(sameStringVoice);
      }
    }

    // Global polyphony cap: steal oldest voice(s) if at or above MAX_POLYPHONY
    while (this.activeVoices.length >= SoundEngine.MAX_POLYPHONY) {
      const oldest = this.activeVoices[0];
      if (!oldest) break;
      this.stealVoice(oldest);
    }

    const now = this.ctx.currentTime + Math.max(0.002, delay || 0.002);

    const jiCents =
      this.useJustIntonation && role && JI_ROLE_CENTS[role] !== undefined
        ? JI_ROLE_CENTS[role]
        : 0;
    const totalCents = centsOffset + jiCents;

    const targetFreq = Math.max(30, Math.min(8000, noteObj.getFrequency(totalCents)));
    const hasPullSlide = startNote && startNote.num !== noteObj.num;
    const startFreq =
      this.bendGlissando && hasPullSlide
        ? Math.max(30, Math.min(8000, startNote.getFrequency(totalCents)))
        : targetFreq;

    const oscMain = this.ctx.createOscillator();
    if (this.steelWave) {
      oscMain.setPeriodicWave(this.steelWave);
    } else {
      oscMain.type = 'sawtooth';
    }

    const oscBody = this.ctx.createOscillator();
    oscBody.type = 'sine';

    oscMain.frequency.setValueAtTime(startFreq, now);
    oscBody.frequency.setValueAtTime(startFreq, now);

    if (startFreq !== targetFreq) {
      oscMain.frequency.setValueAtTime(startFreq, now + 0.035);
      oscMain.frequency.exponentialRampToValueAtTime(targetFreq, now + 0.21);
      oscBody.frequency.setValueAtTime(startFreq, now + 0.035);
      oscBody.frequency.exponentialRampToValueAtTime(targetFreq, now + 0.21);
    }

    const vibratoOsc = this.ctx.createOscillator();
    const vibratoGain = this.ctx.createGain();
    vibratoOsc.type = 'sine';
    vibratoOsc.frequency.setValueAtTime(5.2, now);
    const maxVibHz = targetFreq * 0.0021;
    vibratoGain.gain.setValueAtTime(0.0001, now);
    vibratoGain.gain.linearRampToValueAtTime(0.0001, now + 0.18);
    vibratoGain.gain.linearRampToValueAtTime(maxVibHz, now + 0.45);
    vibratoOsc.connect(vibratoGain);
    vibratoGain.connect(oscMain.frequency);
    vibratoGain.connect(oscBody.frequency);

    const lowpass = this.ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.Q.setValueAtTime(1.6, now);
    const peakCutoff = Math.min(6200, Math.max(2400, targetFreq * 7.5));
    const sustainCutoff = Math.min(2800, Math.max(950, targetFreq * 3.4));
    const noteDuration = Math.max(0.32, Math.min(6.0, duration));
    lowpass.frequency.setValueAtTime(peakCutoff, now);
    lowpass.frequency.exponentialRampToValueAtTime(sustainCutoff, now + 0.19);
    lowpass.frequency.exponentialRampToValueAtTime(
      Math.max(700, sustainCutoff * 0.72),
      now + noteDuration
    );

    const cabinetFilter = this.ctx.createBiquadFilter();
    cabinetFilter.type = 'peaking';
    cabinetFilter.frequency.setValueAtTime(1950, now);
    cabinetFilter.Q.setValueAtTime(1.1, now);
    cabinetFilter.gain.setValueAtTime(2.2, now);

    const mainMix = this.ctx.createGain();
    mainMix.gain.value = 0.55;
    const bodyMix = this.ctx.createGain();
    bodyMix.gain.value = 0.45;

    // Polyphony headroom scaling: prevent multi-chord accumulation from clipping Web Audio buffers
    const polyphonyScale = 1 / Math.sqrt(Math.max(1, (this.activeVoices.length + 1) / 3.5));
    const attackGain = 0.13 * polyphonyScale;
    const bloomGain = 0.19 * polyphonyScale;
    const sustainGain = 0.085 * polyphonyScale;

    const ampEnv = this.ctx.createGain();
    ampEnv.gain.setValueAtTime(0.0001, now);
    ampEnv.gain.linearRampToValueAtTime(attackGain, now + 0.012);
    ampEnv.gain.linearRampToValueAtTime(bloomGain, now + 0.065);
    ampEnv.gain.exponentialRampToValueAtTime(sustainGain, now + noteDuration * 0.48);
    ampEnv.gain.exponentialRampToValueAtTime(0.0004, now + noteDuration);

    oscMain.connect(mainMix);
    oscBody.connect(bodyMix);
    mainMix.connect(lowpass);
    bodyMix.connect(lowpass);
    lowpass.connect(cabinetFilter);
    cabinetFilter.connect(ampEnv);

    if (this.masterBus) {
      ampEnv.connect(this.masterBus);
    } else {
      ampEnv.connect(this.ctx.destination);
    }

    const stopTime = now + noteDuration + 0.03;
    const voiceId = this.nextVoiceId++;
    let cleanedUp = false;

    const cleanup = () => {
      if (cleanedUp) return;
      cleanedUp = true;
      this.activeVoices = this.activeVoices.filter(v => v.id !== voiceId);
      try {
        ampEnv.disconnect();
        cabinetFilter.disconnect();
        lowpass.disconnect();
        mainMix.disconnect();
        bodyMix.disconnect();
        vibratoGain.disconnect();
        oscMain.disconnect();
        oscBody.disconnect();
        vibratoOsc.disconnect();
      } catch (e) {}
    };

    oscMain.onended = cleanup;

    this.activeVoices.push({
      id: voiceId,
      startedAt: now,
      stopTime,
      stringIdx,
      oscMain,
      oscBody,
      vibratoOsc,
      ampEnv,
      cleanup
    });

    oscMain.start(now);
    oscBody.start(now);
    vibratoOsc.start(now);

    oscMain.stop(stopTime);
    oscBody.stop(stopTime);
    vibratoOsc.stop(stopTime);

    if (delay === 0 && this.onLiveNoteCallback) {
      this.onLiveNoteCallback({
        noteName: noteObj.getNameWithOctave(),
        freq: targetFreq,
        stringIdx,
        fret
      });
    }
  }

  strumGrip(
    notesData: (NoteCellData | null)[],
    stringMaskArray: (string | number | boolean)[] | null = null,
    mutedSet = new Set<number>(),
    durationSec: number = 1.65
  ) {
    if (!this.audioEnabled || !notesData) return;
    const playable: { idx: number; d: NoteCellData; midi: number; role: string | null }[] = [];

    notesData.forEach((d, idx) => {
      if (mutedSet.has(idx) || !d || !d.note) return;
      if (stringMaskArray && !stringMaskArray[idx]) return;
      const roleVal =
        stringMaskArray && typeof stringMaskArray[idx] === 'string'
          ? (stringMaskArray[idx] as string)
          : null;
      playable.push({ idx, d, midi: d.note.num, role: roleVal });
    });

    playable.sort((a, b) => a.midi - b.midi);
    // Cap max notes per strum to 6 voices so dense grips leave headroom for progressions
    const capped = playable.slice(-6);
    capped.forEach((item, step) => {
      this.playNote(item.d.note, {
        startNote: item.d.openFretNote,
        delay: step * 0.036,
        duration: durationSec,
        stringIdx: item.idx,
        role: item.role
      });
    });
  }

  playMetronomeClick() {
    if (!this.audioEnabled) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1050, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.03);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.onended = () => {
      try {
        gain.disconnect();
        osc.disconnect();
      } catch (e) {}
    };
    osc.start(now);
    osc.stop(now + 0.045);
  }
}

export const soundEngine = new SoundEngine();
