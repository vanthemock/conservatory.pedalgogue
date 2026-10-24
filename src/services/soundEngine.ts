import { AccompanimentSpec, NoteLike, NoteCellData } from '../types/pedalSteel';
import { Note } from '../utils/musicTheory';
import { detectPitchYin, YinPitchResult } from '../utils/trainerEngineV2';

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

  // Tonic Drone & 3-Voice Accompaniment Worklet State
  private droneOscs: OscillatorNode[] = [];
  private droneGain: GainNode | null = null;
  private droneKeyCenter: string | null = null;
  private accompanimentTimer: ReturnType<typeof setInterval> | null = null;
  private accompanimentActive = false;

  // Monophonic Microphone YIN Pitch Stream State
  private micStream: MediaStream | null = null;
  private micSource: MediaStreamAudioSourceNode | null = null;
  private micAnalyser: AnalyserNode | null = null;
  private micPollTimer: ReturnType<typeof setInterval> | null = null;

  // WebAudio Hardware Clock Lookahead Sequence Scheduler State
  private seqLookaheadTimer: ReturnType<typeof setInterval> | null = null;
  private seqRafId: number | null = null;
  private seqStartTime = 0;
  private seqTotalDuration = 0;
  private seqLoop = false;
  private seqEvents: Array<{
    stepIndex: number;
    timeOffsetSec: number;
    durationSec: number;
    scheduledInCycle: boolean;
    triggerAudio?: (audioTime: number, durSec: number) => void;
    onTriggerAudio?: (audioDelaySec: number) => void;
  }> = [];
  private seqLastVisualStep = -1;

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
    this.stopSequenceScheduler();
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
      audioTime?: number;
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
      audioTime,
      stringIdx = null,
      fret = null,
      role = null,
      centsOffset = 0
    } = options;

    const effectiveDelay =
      typeof audioTime === 'number'
        ? Math.max(0, audioTime - this.ctx.currentTime)
        : delay;

    // Schedule notes within the 350ms WebAudio lookahead window directly onto AudioContext.currentTime
    // so DOM re-renders never delay note-ons. Only route far-future (>350ms) standalone calls via timeout.
    if (effectiveDelay > 0.35 && typeof audioTime !== 'number') {
      this.scheduleTimeout(() => {
        this.playNote(noteObj, {
          ...options,
          delay: 0
        });
      }, Math.max(0, Math.round((effectiveDelay - 0.12) * 1000)));
      return;
    }

    this.pruneExpiredVoices();

    // Same-string voice stealing: if the same physical string is re-plucked immediately, steal its previous voice
    if (stringIdx !== null && effectiveDelay <= 0.05) {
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

    const now =
      typeof audioTime === 'number'
        ? Math.max(this.ctx.currentTime + 0.002, audioTime)
        : this.ctx.currentTime + Math.max(0.002, effectiveDelay || 0.002);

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

  strumGripAtAudioTime(
    notesData: (NoteCellData | null)[],
    stringMaskArray: (string | number | boolean)[] | null = null,
    audioTime?: number,
    durationSec: number = 1.65,
    mutedSet = new Set<number>()
  ) {
    if (!this.audioEnabled || !notesData) return;
    this.init();
    const baseAudioTime =
      typeof audioTime === 'number' ? audioTime : this.getCurrentAudioTime() + 0.005;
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
    const capped = playable.slice(-6);
    capped.forEach((item, step) => {
      this.playNote(item.d.note, {
        startNote: item.d.openFretNote,
        audioTime: baseAudioTime + step * 0.032,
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

  // ===========================================================================
  // v2.0 INVOCATION TONIC DRONE & 3-VOICE PROCEDURAL ACCOMPANIMENT ENGINE
  // ===========================================================================

  public isDroneActive(): boolean {
    return this.droneOscs.length > 0;
  }

  public getDroneKeyCenter(): string | null {
    return this.droneKeyCenter;
  }

  public startTonicDrone(keyCenter: string) {
    if (!this.audioEnabled) return;
    this.init();
    this.stopTonicDrone();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const keyPc = Note.pitchClassFromName(keyCenter);
    const rootFreq = new Note(48 + keyPc).getFrequency();
    const fifthFreq = new Note(55 + keyPc).getFrequency();
    const octaveFreq = new Note(60 + keyPc).getFrequency();

    const masterDroneGain = this.ctx.createGain();
    masterDroneGain.gain.setValueAtTime(0.0001, now);
    masterDroneGain.gain.linearRampToValueAtTime(0.065, now + 0.35);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(620, now);
    filter.Q.setValueAtTime(1.2, now);

    const freqs = [rootFreq, fifthFreq, octaveFreq];
    const oscs: OscillatorNode[] = [];

    freqs.forEach((f, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const vGain = this.ctx.createGain();
      osc.type = idx === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(f, now);
      vGain.gain.value = idx === 0 ? 0.45 : idx === 1 ? 0.32 : 0.23;
      osc.connect(vGain);
      vGain.connect(filter);
      osc.start(now);
      oscs.push(osc);
    });

    filter.connect(masterDroneGain);
    if (this.masterBus) {
      masterDroneGain.connect(this.masterBus);
    } else {
      masterDroneGain.connect(this.ctx.destination);
    }

    this.droneOscs = oscs;
    this.droneGain = masterDroneGain;
    this.droneKeyCenter = keyCenter;
  }

  public stopTonicDrone() {
    if (this.droneGain && this.ctx) {
      try {
        const now = this.ctx.currentTime;
        this.droneGain.gain.cancelScheduledValues(now);
        this.droneGain.gain.setValueAtTime(Math.max(0.0001, this.droneGain.gain.value || 0.04), now);
        this.droneGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
      } catch (e) {}
    }
    const oscsToStop = [...this.droneOscs];
    const gainToDisconnect = this.droneGain;
    this.droneOscs = [];
    this.droneGain = null;
    this.droneKeyCenter = null;

    setTimeout(() => {
      for (const osc of oscsToStop) {
        try {
          osc.stop();
          osc.disconnect();
        } catch (e) {}
      }
      try {
        gainToDisconnect?.disconnect();
      } catch (e) {}
    }, 95);
  }

  /**
   * Voice 1 (Harmonic Pad): Warm triangle/sine Rhodes-style polyphonic chord voicing with low-pass filtering.
   */
  public playRhodesPadVoicing(midiNotes: number[], durationSec: number) {
    if (!this.audioEnabled || !this.ctx || midiNotes.length === 0) return;
    const now = this.ctx.currentTime + 0.005;
    const safeDur = Math.max(0.25, Math.min(4.0, durationSec));

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1150, now);
    filter.frequency.exponentialRampToValueAtTime(680, now + safeDur);

    const env = this.ctx.createGain();
    const voiceScale = 0.055 / Math.sqrt(Math.max(1, midiNotes.length));
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(voiceScale, now + 0.025);
    env.gain.exponentialRampToValueAtTime(voiceScale * 0.65, now + safeDur * 0.5);
    env.gain.exponentialRampToValueAtTime(0.0001, now + safeDur);

    filter.connect(env);
    if (this.masterBus) {
      env.connect(this.masterBus);
    } else {
      env.connect(this.ctx.destination);
    }

    midiNotes.slice(0, 5).forEach(midi => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(new Note(midi).getFrequency(), now);
      osc.connect(filter);
      osc.start(now);
      osc.stop(now + safeDur + 0.02);
    });
  }

  /**
   * Voice 2 (Bass Ground): Plucked low-register fundamental playing roots, 5ths, or walking bass lines.
   */
  public playWalkingBassNote(midiNote: number, durationSec: number) {
    if (!this.audioEnabled || !this.ctx) return;
    const now = this.ctx.currentTime + 0.004;
    const safeDur = Math.max(0.18, Math.min(1.5, durationSec));
    const freq = new Note(Math.max(28, Math.min(60, midiNote))).getFrequency();

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    const subHarm = this.ctx.createOscillator();
    subHarm.type = 'triangle';
    subHarm.frequency.setValueAtTime(freq * 2, now);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.exponentialRampToValueAtTime(190, now + safeDur);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.12, now + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0004, now + safeDur);

    osc.connect(filter);
    subHarm.connect(filter);
    filter.connect(env);
    if (this.masterBus) {
      env.connect(this.masterBus);
    } else {
      env.connect(this.ctx.destination);
    }

    osc.start(now);
    subHarm.start(now);
    osc.stop(now + safeDur + 0.02);
    subHarm.stop(now + safeDur + 0.02);
  }

  /**
   * Voice 3 (Rhythmic Pulse): Filtered woodblock/hi-hat click providing metrical stress
   * (beats 2 & 4 for Swing, or 1, 2, 3, 4 with drop-out bar support).
   */
  public playRhythmicPulseClick(accent: boolean) {
    if (!this.audioEnabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(accent ? 1280 : 860, now);
    osc.frequency.exponentialRampToValueAtTime(accent ? 540 : 390, now + 0.028);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(accent ? 1400 : 950, now);

    gain.gain.setValueAtTime(accent ? 0.11 : 0.065, now);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.032);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.036);
  }

  public isAccompanimentLooping(): boolean {
    return this.accompanimentActive;
  }

  /**
   * Starts the 3-Voice Procedural Accompaniment Loop (Pad + Bass + Rhythmic Pulse).
   */
  public startAccompanimentLoop(
    spec: AccompanimentSpec,
    options: {
      dropOutEveryFourthBar?: boolean;
      onBeat?: (info: { chordIndex: number; beatInChord: number; barCount: number; romanNns: string; concertSymbol: string }) => void;
    } = {}
  ) {
    this.init();
    this.stopAccompanimentLoop();
    if (!this.ctx || !spec.chords || spec.chords.length === 0) return;

    this.accompanimentActive = true;
    const bpm = Math.max(45, Math.min(220, spec.tempoBpm || 108));
    const beatMs = Math.round((60 / bpm) * 1000);
    const beatSec = 60 / bpm;

    let chordIdx = 0;
    let beatInChord = 0;
    let barCount = 0;

    const tick = () => {
      if (!this.accompanimentActive) return;
      const activeChord = spec.chords[chordIdx % spec.chords.length];
      const durBeats = Math.max(1, activeChord.durationBeats || 4);
      const isDropOutBar = Boolean(options.dropOutEveryFourthBar && barCount % 4 === 3);

      if (beatInChord === 0 && !isDropOutBar) {
        this.playRhodesPadVoicing(activeChord.voicingMidi, durBeats * beatSec * 0.92);
      }

      if (!isDropOutBar) {
        const bassMidi =
          activeChord.bassLineMidi[beatInChord % activeChord.bassLineMidi.length] || 48;
        if (
          spec.style === 'western_swing' ||
          spec.style === 'bebop_2_5_1' ||
          beatInChord % 2 === 0
        ) {
          this.playWalkingBassNote(bassMidi, beatSec * 0.85);
        }
      }

      // Voice 3: Rhythmic Pulse (beats 2 & 4 in Swing/Bebop, or 1..4 in Shuffle/Ballad)
      const isSwingBackbeat = spec.style === 'western_swing' || spec.style === 'bebop_2_5_1';
      if (!isDropOutBar) {
        if (isSwingBackbeat) {
          if (beatInChord % 2 === 1) {
            this.playRhythmicPulseClick(true);
          }
        } else {
          this.playRhythmicPulseClick(beatInChord === 0);
        }
      }

      options.onBeat?.({
        chordIndex: chordIdx % spec.chords.length,
        beatInChord,
        barCount,
        romanNns: activeChord.romanNns,
        concertSymbol: activeChord.concertSymbol
      });

      beatInChord++;
      if (beatInChord >= durBeats) {
        beatInChord = 0;
        chordIdx = (chordIdx + 1) % spec.chords.length;
        barCount++;
      }
    };

    tick();
    this.accompanimentTimer = setInterval(tick, beatMs);
  }

  public stopAccompanimentLoop() {
    this.accompanimentActive = false;
    if (this.accompanimentTimer) {
      clearInterval(this.accompanimentTimer);
      this.accompanimentTimer = null;
    }
  }

  // ===========================================================================
  // v2.0 MONOPHONIC MICROPHONE YIN PITCH TRACKING STREAM
  // ===========================================================================

  public async startMicPitchTracking(
    onPitchDetected: (pitch: YinPitchResult | null) => void
  ): Promise<{ ok: boolean; error?: string }> {
    this.init();
    this.stopMicPitchTracking();

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      return {
        ok: false,
        error: 'Microphone API unavailable in this browser environment — use Virtual Audition or Simulated Pitch.'
      };
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          autoGainControl: false,
          noiseSuppression: false
        }
      });
      if (!this.ctx) {
        return { ok: false, error: 'AudioContext unavailable' };
      }

      this.micStream = stream;
      this.micSource = this.ctx.createMediaStreamSource(stream);
      this.micAnalyser = this.ctx.createAnalyser();
      this.micAnalyser.fftSize = 2048;
      this.micSource.connect(this.micAnalyser);

      const floatBuf = new Float32Array(this.micAnalyser.fftSize);
      const sampleRate = this.ctx.sampleRate;

      this.micPollTimer = setInterval(() => {
        if (!this.micAnalyser) return;
        this.micAnalyser.getFloatTimeDomainData(floatBuf);
        const res = detectPitchYin(floatBuf, sampleRate);
        onPitchDetected(res);
      }, 65);

      return { ok: true };
    } catch (err: any) {
      return {
        ok: false,
        error: err?.message || 'Microphone permission denied — use Simulated Mic Pitch Audition below.'
      };
    }
  }

  public stopMicPitchTracking() {
    if (this.micPollTimer) {
      clearInterval(this.micPollTimer);
      this.micPollTimer = null;
    }
    try {
      this.micSource?.disconnect();
      this.micAnalyser?.disconnect();
    } catch (e) {}
    if (this.micStream) {
      this.micStream.getTracks().forEach(t => t.stop());
    }
    this.micStream = null;
    this.micSource = null;
    this.micAnalyser = null;
  }

  // ===========================================================================
  // WEBAUDIO HARDWARE CLOCK LOOKAHEAD SEQUENCE SCHEDULER + RAF VISUAL SYNC
  // ===========================================================================

  public getCurrentAudioTime(): number {
    this.init();
    return this.ctx ? this.ctx.currentTime : performance.now() / 1000;
  }

  /**
   * Plays a crisp woodblock/rim metronome click with optional subdivision accent
   * (downbeat = 1180Hz, quarter beat = 880Hz, eighth/triplet subdivision = 640Hz softer).
   */
  public playMetronomeSubdivisionClick(kind: 'downbeat' | 'beat' | 'subdivision' = 'beat') {
    if (!this.audioEnabled) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'triangle';
    const freq = kind === 'downbeat' ? 1180 : kind === 'beat' ? 880 : 640;
    const peakGain = kind === 'downbeat' ? 0.14 : kind === 'beat' ? 0.10 : 0.055;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.45, now + 0.028);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peakGain, now + 0.002);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);

    osc.connect(env);
    if (this.masterBus) {
      env.connect(this.masterBus);
    } else {
      env.connect(this.ctx.destination);
    }
    osc.start(now);
    osc.stop(now + 0.038);
  }

  /**
   * Starts a sample-accurate WebAudio lookahead sequence scheduler (25ms lookahead timer
   * scheduling notes 135ms ahead on AudioContext.currentTime) paired with a requestAnimationFrame
   * playhead poller so Fretboard and Tab/Score playheads stay locked to the audio clock even >180 BPM.
   *
   * Supports both calling styles:
   * 1) `startSequenceScheduler(eventsArray, loop, onComplete)`
   * 2) `startSequenceScheduler({ events, totalDurationSec, loop, onVisualStepChange, onComplete })`
   */
  public startSequenceScheduler(
    eventsOrConfig:
      | Array<{
          stepIndex: number;
          durationSec: number;
          timeOffsetSec?: number;
          triggerAudio?: (audioTime: number, durSec: number) => void;
          onTriggerAudio?: (audioDelaySec: number) => void;
        }>
      | {
          events: Array<{
            stepIndex: number;
            timeOffsetSec?: number;
            durationSec: number;
            triggerAudio?: (audioTime: number, durSec: number) => void;
            onTriggerAudio?: (audioDelaySec: number) => void;
          }>;
          totalDurationSec?: number;
          loop?: boolean;
          onVisualStepChange?: (stepIndex: number) => void;
          onComplete?: () => void;
        },
    loopArg?: boolean,
    onCompleteArg?: () => void
  ): void {
    this.stopSequenceScheduler();
    this.init();

    const isArrayCall = Array.isArray(eventsOrConfig);
    const rawEvents = isArrayCall
      ? eventsOrConfig
      : eventsOrConfig && Array.isArray(eventsOrConfig.events)
      ? eventsOrConfig.events
      : [];
    const loopFlag = isArrayCall ? Boolean(loopArg) : Boolean(eventsOrConfig?.loop);
    const onCompleteCb = isArrayCall ? onCompleteArg : eventsOrConfig?.onComplete;
    const onVisualStepChangeCb = isArrayCall ? undefined : eventsOrConfig?.onVisualStepChange;

    if (!rawEvents.length) {
      onCompleteCb?.();
      return;
    }

    let runningOffset = 0;
    const normalizedEvents = rawEvents.map(ev => {
      const dur = Math.max(0.04, Number(ev.durationSec) || 0.25);
      const offset =
        typeof ev.timeOffsetSec === 'number' && !Number.isNaN(ev.timeOffsetSec)
          ? ev.timeOffsetSec
          : runningOffset;
      runningOffset = Math.max(runningOffset, offset + dur);
      return {
        stepIndex: ev.stepIndex,
        timeOffsetSec: offset,
        durationSec: dur,
        scheduledInCycle: false,
        triggerAudio: ev.triggerAudio,
        onTriggerAudio: ev.onTriggerAudio
      };
    });

    const explicitTotal =
      !isArrayCall && typeof eventsOrConfig?.totalDurationSec === 'number'
        ? eventsOrConfig.totalDurationSec
        : runningOffset;
    const totalDurationSec = Math.max(0.05, explicitTotal || runningOffset);

    const baseNow = this.getCurrentAudioTime();
    this.seqStartTime = baseNow + 0.015;
    this.seqTotalDuration = totalDurationSec;
    this.seqLoop = loopFlag;
    this.seqEvents = normalizedEvents;
    this.seqLastVisualStep = -1;

    const SCHEDULE_AHEAD_SEC = 0.135; // 135ms hardware lookahead window
    const LOOKAHEAD_INTERVAL_MS = 25; // 25ms scheduler tick

    const scheduleLookaheadWindow = () => {
      const now = this.getCurrentAudioTime();
      let elapsed = now - this.seqStartTime;

      // Handle loop wrap-around when reaching the end of the sequence cycle
      if (elapsed >= this.seqTotalDuration) {
        if (this.seqLoop) {
          const cyclesPassed = Math.max(1, Math.floor(elapsed / this.seqTotalDuration));
          this.seqStartTime += cyclesPassed * this.seqTotalDuration;
          elapsed = now - this.seqStartTime;
          for (const ev of this.seqEvents) {
            ev.scheduledInCycle = false;
          }
        } else {
          this.stopSequenceScheduler();
          onCompleteCb?.();
          return;
        }
      }

      // Schedule all events falling within [elapsed, elapsed + SCHEDULE_AHEAD_SEC]
      for (const ev of this.seqEvents) {
        if (!ev.scheduledInCycle && ev.timeOffsetSec <= elapsed + SCHEDULE_AHEAD_SEC) {
          ev.scheduledInCycle = true;
          const targetAudioTime = Math.max(now + 0.002, this.seqStartTime + ev.timeOffsetSec);
          const audioDelaySec = Math.max(0.002, targetAudioTime - now);
          ev.triggerAudio?.(targetAudioTime, ev.durationSec);
          ev.onTriggerAudio?.(audioDelaySec);
        }
      }
    };

    // Immediate first lookahead pass so Step 0 is scheduled on AudioContext immediately
    scheduleLookaheadWindow();
    if (this.seqEvents[0] && onVisualStepChangeCb) {
      this.seqLastVisualStep = this.seqEvents[0].stepIndex;
      onVisualStepChangeCb(this.seqEvents[0].stepIndex);
    }

    this.seqLookaheadTimer = setInterval(scheduleLookaheadWindow, LOOKAHEAD_INTERVAL_MS);

    // Drive visual playhead updates via requestAnimationFrame polling AudioContext.currentTime
    if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
      const pollVisualPlayhead = () => {
        if (!this.seqLookaheadTimer) return;
        const currentStep = this.getSequencePlayheadStep();
        if (currentStep >= 0 && currentStep !== this.seqLastVisualStep) {
          this.seqLastVisualStep = currentStep;
          onVisualStepChangeCb?.(currentStep);
        }
        this.seqRafId = window.requestAnimationFrame(pollVisualPlayhead);
      };
      this.seqRafId = window.requestAnimationFrame(pollVisualPlayhead);
    }
  }

  public isSequenceRunning(): boolean {
    return this.seqLookaheadTimer !== null;
  }

  /**
   * Returns the active stepIndex at the current hardware AudioContext.currentTime.
   */
  public getSequencePlayheadStep(): number {
    if (!this.seqEvents.length || this.seqTotalDuration <= 0) return -1;
    const now = this.getCurrentAudioTime();
    let elapsed = now - this.seqStartTime;
    if (elapsed < 0) return this.seqEvents[0]?.stepIndex ?? 0;
    if (this.seqLoop && this.seqTotalDuration > 0) {
      elapsed = elapsed % this.seqTotalDuration;
    }
    let activeStep = this.seqEvents[0].stepIndex;
    for (let i = 0; i < this.seqEvents.length; i++) {
      if (this.seqEvents[i].timeOffsetSec <= elapsed + 0.008) {
        activeStep = this.seqEvents[i].stepIndex;
      } else {
        break;
      }
    }
    return activeStep;
  }

  public stopSequenceScheduler(): void {
    if (this.seqLookaheadTimer) {
      clearInterval(this.seqLookaheadTimer);
      this.seqLookaheadTimer = null;
    }
    if (this.seqRafId !== null && typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function') {
      window.cancelAnimationFrame(this.seqRafId);
      this.seqRafId = null;
    }
    this.seqEvents = [];
    this.seqLastVisualStep = -1;
  }
}

export const soundEngine = new SoundEngine();


