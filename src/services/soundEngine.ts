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

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private steelWave: PeriodicWave | null = null;
  private masterBus: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private reverbConvolver: ConvolverNode | null = null;
  private reverbWetGain: GainNode | null = null;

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

  /**
   * Builds a custom Pedal Steel harmonic PeriodicWave (single-coil pickup + heavy steel bar overtones)
   * and a lush vintage tube-amp spring reverb + soft studio limiter bus.
   */
  private setupPedalSteelChain() {
    if (!this.ctx) return;

    // 1. Custom harmonic spectrum of a plucked pedal steel string under a chrome bar:
    // Fundamental + strong 2nd & 3rd singing overtones + sweet 4th/5th bell harmonics,
    // with attenuated harsh upper-odd harmonics (7th/9th).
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

    // 2. Master Compressor / Limiter so multi-string chord grips sound full without clipping
    this.compressor = this.ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -16;
    this.compressor.knee.value = 18;
    this.compressor.ratio.value = 3.5;
    this.compressor.attack.value = 0.008;
    this.compressor.release.value = 0.22;

    this.masterBus = this.ctx.createGain();
    this.masterBus.gain.value = 0.85;

    // 3. Procedural Spring / Plate Studio Reverb Impulse (1.55s warm decay)
    try {
      const sampleRate = this.ctx.sampleRate;
      const length = Math.floor(sampleRate * 1.55);
      const impulse = this.ctx.createBuffer(2, length, sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const data = impulse.getChannelData(ch);
        for (let i = 0; i < length; i++) {
          const t = i / sampleRate;
          // Exponential decay with subtle early spring reflections
          const env = Math.pow(1 - i / length, 2.8);
          const springMod = 1 + 0.18 * Math.sin(t * 190 + ch * 1.4);
          data[i] = (Math.random() * 2 - 1) * env * springMod * 0.35;
        }
      }
      this.reverbConvolver = this.ctx.createConvolver();
      this.reverbConvolver.buffer = impulse;

      const reverbFilter = this.ctx.createBiquadFilter();
      reverbFilter.type = 'lowpass';
      reverbFilter.frequency.value = 2600;

      this.reverbWetGain = this.ctx.createGain();
      this.reverbWetGain.gain.value = 0.26;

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
      duration = 1.85,
      delay = 0,
      stringIdx = null,
      fret = null,
      role = null,
      centsOffset = 0
    } = options;

    // Crisp Web Audio timing synchronized with visual cursor
    const now = this.ctx.currentTime + (delay || 0.002);

    // Apply Just Intonation sweetening if enabled
    const jiCents = this.useJustIntonation && role && JI_ROLE_CENTS[role] !== undefined
      ? JI_ROLE_CENTS[role]
      : 0;
    const totalCents = centsOffset + jiCents;

    const targetFreq = noteObj.getFrequency(totalCents);
    const hasPullSlide = startNote && startNote.num !== noteObj.num;
    const startFreq = (this.bendGlissando && hasPullSlide)
      ? startNote.getFrequency(totalCents)
      : targetFreq;

    // Primary Voice: Custom Pedal Steel Harmonic PeriodicWave
    const oscMain = this.ctx.createOscillator();
    if (this.steelWave) {
      oscMain.setPeriodicWave(this.steelWave);
    } else {
      oscMain.type = 'sawtooth';
    }

    // Secondary Voice: Warm Fundamental Sub-Body (Sine +微微 detuned chorus warmth)
    const oscBody = this.ctx.createOscillator();
    oscBody.type = 'sine';

    oscMain.frequency.setValueAtTime(startFreq, now);
    oscBody.frequency.setValueAtTime(startFreq, now);

    // Audible Pedal / Knee Lever Changer Pitch Glide
    if (startFreq !== targetFreq) {
      // Brief hold on open pitch (35ms), then smooth mechanical changer pull over 175ms
      oscMain.frequency.setValueAtTime(startFreq, now + 0.035);
      oscMain.frequency.exponentialRampToValueAtTime(targetFreq, now + 0.21);
      oscBody.frequency.setValueAtTime(startFreq, now + 0.035);
      oscBody.frequency.exponentialRampToValueAtTime(targetFreq, now + 0.21);
    }

    // Subtle Steel Bar Vibrato LFO (5.2 Hz, delayed onset after note settles)
    const vibratoOsc = this.ctx.createOscillator();
    const vibratoGain = this.ctx.createGain();
    vibratoOsc.type = 'sine';
    vibratoOsc.frequency.setValueAtTime(5.2, now);
    // Vibrato depth in Hz (~3.5 cents of targetFreq), blooming gently at +0.22s
    const maxVibHz = targetFreq * 0.0021;
    vibratoGain.gain.setValueAtTime(0.0001, now);
    vibratoGain.gain.linearRampToValueAtTime(0.0001, now + 0.18);
    vibratoGain.gain.linearRampToValueAtTime(maxVibHz, now + 0.45);
    vibratoOsc.connect(vibratoGain);
    vibratoGain.connect(oscMain.frequency);
    vibratoGain.connect(oscBody.frequency);

    // Dynamic Lowpass Filter (Bright metal fingerpick attack -> warm singing steel sustain)
    const lowpass = this.ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.Q.setValueAtTime(1.8, now);
    const peakCutoff = Math.min(6200, Math.max(2400, targetFreq * 7.5));
    const sustainCutoff = Math.min(2800, Math.max(950, targetFreq * 3.4));
    lowpass.frequency.setValueAtTime(peakCutoff, now);
    lowpass.frequency.exponentialRampToValueAtTime(sustainCutoff, now + 0.19);
    lowpass.frequency.exponentialRampToValueAtTime(Math.max(700, sustainCutoff * 0.72), now + duration);

    // Tube-Amp Cabinet Warmth & Mid-Contour Filter
    const cabinetFilter = this.ctx.createBiquadFilter();
    cabinetFilter.type = 'peaking';
    cabinetFilter.frequency.setValueAtTime(1950, now);
    cabinetFilter.Q.setValueAtTime(1.1, now);
    cabinetFilter.gain.setValueAtTime(2.5, now);

    // Mix Gains
    const mainMix = this.ctx.createGain();
    mainMix.gain.value = 0.55;
    const bodyMix = this.ctx.createGain();
    bodyMix.gain.value = 0.45;

    // Volume-Pedal Swell & Singing Sustain Envelope
    const ampEnv = this.ctx.createGain();
    const noteDuration = Math.max(0.45, duration);
    ampEnv.gain.setValueAtTime(0.0001, now);
    // Crisp metal fingerpick initial contact (12ms)
    ampEnv.gain.linearRampToValueAtTime(0.14, now + 0.012);
    // Subtle volume-pedal swell bloom (65ms)
    ampEnv.gain.linearRampToValueAtTime(0.21, now + 0.068);
    // Long singing sustain plateau before smooth decay
    ampEnv.gain.exponentialRampToValueAtTime(0.09, now + noteDuration * 0.48);
    ampEnv.gain.exponentialRampToValueAtTime(0.0006, now + noteDuration);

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

    oscMain.start(now);
    oscBody.start(now);
    vibratoOsc.start(now);

    const stopTime = now + noteDuration + 0.04;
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
    mutedSet = new Set<number>()
  ) {
    if (!this.audioEnabled || !notesData) return;
    const playable: { idx: number; d: NoteCellData; midi: number; role: string | null }[] = [];

    notesData.forEach((d, idx) => {
      if (mutedSet.has(idx) || !d || !d.note) return;
      if (stringMaskArray && !stringMaskArray[idx]) return;
      const roleVal = stringMaskArray && typeof stringMaskArray[idx] === 'string'
        ? (stringMaskArray[idx] as string)
        : null;
      playable.push({ idx, d, midi: d.note.num, role: roleVal });
    });

    playable.sort((a, b) => a.midi - b.midi);
    playable.forEach((item, step) => {
      this.playNote(item.d.note, {
        startNote: item.d.openFretNote,
        delay: step * 0.042,
        duration: 2.1,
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
    osc.start(now);
    osc.stop(now + 0.045);
  }
}

export const soundEngine = new SoundEngine();
