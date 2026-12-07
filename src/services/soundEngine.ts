import { AccompanimentSpec, NoteLike, NoteCellData } from '../types/pedalSteel';
import { Note } from '../utils/musicTheory';
import { detectPitchYin, YinPitchResult } from '../utils/pitchYin';
import { findActivePlayheadEventIndex } from '../utils/tabPlaybackWindowing';
import {
  SATB_VOICE_ORDER,
  SatbScore,
  SatbVoiceId,
  TICKS_PER_QUARTER
} from '../theory/satbScoreModel';
import { spelledPitchToMidi } from '../theory/spelledPitch';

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

export type TimbreProfileId =
  | 'pedal_steel'
  | 'grand_piano'
  | 'rhodes'
  | 'drawbar_organ'
  | 'acoustic_guitar'
  | 'warm_strings'
  | 'harpsichord_continuo'
  // Legacy aliases mapped cleanly to the distinct physical models:
  | 'upright_piano'
  | 'clean_guitar'
  | 'concert_harp'
  | 'electric_piano'
  | 'organ'
  | 'vibraphone'
  | 'harpsichord'
  | 'continuo'
  | 'strings_arco'
  | 'strings_pizz';

export interface SatbVoiceMixState {
  muted: Record<SatbVoiceId, boolean>;
  solo: SatbVoiceId | 'outer' | 'inner' | null;
  gains: Record<SatbVoiceId, number>;
}

export type AutoRotateTimbreMode = 'off' | 'every_drill' | 'every_1' | 'every_4' | 'every_6' | 'every_8';
export type SustainMode = 'natural' | 'extended' | 'gated_on_answer';

export interface TimbreProfileMeta {
  id: TimbreProfileId;
  label: string;
  shortLabel: string;
  synthesisArchitecture: string;
  harmonics: number[];
  attackSec: number;
  bloomSec: number;
  sustainRatio: number;
  cutoffMult: number;
  vibratoDepthRatio: number;
  peakingFreq: number;
  peakingGain: number;
}

export const PG_SYNTH_PATCHES: TimbreProfileMeta[] = [
  {
    id: 'pedal_steel',
    label: 'Pedal Steel (Twin Tube Studio)',
    shortLabel: 'Pedal Steel',
    synthesisArchitecture: '24-partial metallic steel harmonic choir + fingerpick transient + 28ms volume-pedal swell + 12AX7 tube warmth + Twin speaker EQ + stereo spring/plate',
    harmonics: [0, 1.0, 0.72, 0.54, 0.38, 0.27, 0.21, 0.14, 0.11, 0.085, 0.068, 0.052, 0.04, 0.031, 0.024, 0.019, 0.015, 0.012, 0.009, 0.007, 0.005, 0.004, 0.003, 0.002, 0.0015],
    attackSec: 0.022,
    bloomSec: 0.082,
    sustainRatio: 0.62,
    cutoffMult: 7.4,
    vibratoDepthRatio: 0.0023,
    peakingFreq: 2150,
    peakingGain: 3.1
  },
  {
    id: 'grand_piano',
    label: 'Concert Grand Piano (Steinway Hall)',
    shortLabel: 'Grand Piano',
    synthesisArchitecture: 'Triple-unison stretched piano choir + pitch-tracked felt-hammer noise transient + soundboard wood resonance + two-stage lowpass decay + stereo keybed spread',
    harmonics: [0, 1.0, 0.56, 0.36, 0.24, 0.16, 0.11, 0.075, 0.052, 0.038, 0.028, 0.021, 0.016, 0.012, 0.009, 0.007, 0.005, 0.004, 0.003, 0.002, 0.0015, 0.001, 0.0008, 0.0006, 0.0004],
    attackSec: 0.004,
    bloomSec: 0.02,
    sustainRatio: 0.36,
    cutoffMult: 6.8,
    vibratoDepthRatio: 0.00008,
    peakingFreq: 1850,
    peakingGain: 2.2
  },
  {
    id: 'rhodes',
    label: 'Suitcase Rhodes Mark I (Stereo)',
    shortLabel: 'Rhodes EP',
    synthesisArchitecture: 'Warm tone-bar body + asymmetric 2× bark FM + inharmonic 7.1× metallic tine bell chime + Suitcase preamp + stereo auto-pan tremolo',
    harmonics: [0, 1.0, 0.34, 0.19, 0.075, 0.042, 0.095, 0.028, 0.016, 0.011, 0.007, 0.005, 0.004, 0.003, 0.002, 0.0015, 0.001, 0.0008, 0.0006, 0.0005, 0.0004, 0.0003, 0.0002, 0.00015, 0.0001],
    attackSec: 0.005,
    bloomSec: 0.034,
    sustainRatio: 0.52,
    cutoffMult: 4.8,
    vibratoDepthRatio: 0.0012,
    peakingFreq: 1050,
    peakingGain: 3.4
  },
  {
    id: 'drawbar_organ',
    label: 'Hammond B3 (Leslie 122 Rotary)',
    shortLabel: 'Drawbar Organ',
    synthesisArchitecture: '9-drawbar tonewheel stack + 3rd-harmonic percussion chime + 7ms multi-contact key-click burst + Leslie 122 rotary stereo horn modulation',
    harmonics: [0, 1.0, 0.88, 0.72, 0.58, 0.11, 0.39, 0.06, 0.27, 0.04, 0.19, 0.03, 0.14, 0.02, 0.09, 0.015, 0.06, 0.01, 0.04, 0.008, 0.03, 0.006, 0.02, 0.004, 0.015],
    attackSec: 0.007,
    bloomSec: 0.022,
    sustainRatio: 0.94,
    cutoffMult: 4.9,
    vibratoDepthRatio: 0.0032,
    peakingFreq: 1380,
    peakingGain: 3.0
  },
  {
    id: 'acoustic_guitar',
    label: 'Acoustic Dreadnought / Resonator',
    shortLabel: 'Acoustic / Dobro',
    synthesisArchitecture: 'Plucked steel/spruce harmonic spectrum + 12ms pick-scrape transient + dual Helmholtz body cavity resonances (115 Hz / 245 Hz) + steep string damping',
    harmonics: [0, 1.0, 0.82, 0.62, 0.44, 0.32, 0.24, 0.18, 0.13, 0.095, 0.072, 0.054, 0.041, 0.031, 0.023, 0.017, 0.013, 0.01, 0.0075, 0.0055, 0.004, 0.003, 0.0022, 0.0016, 0.0012],
    attackSec: 0.003,
    bloomSec: 0.016,
    sustainRatio: 0.34,
    cutoffMult: 7.4,
    vibratoDepthRatio: 0.00045,
    peakingFreq: 245,
    peakingGain: 4.2
  },
  {
    id: 'warm_strings',
    label: 'Chamber String Ensemble (Stereo)',
    shortLabel: 'Warm Strings',
    synthesisArchitecture: '4-voice stereo string choir (-11/-4/+4/+11c) + bow-rosin breath layer + wooden violin/cello body formants + slow 180ms bowed swell',
    harmonics: [0, 1.0, 0.72, 0.54, 0.41, 0.31, 0.24, 0.18, 0.14, 0.105, 0.082, 0.064, 0.049, 0.038, 0.029, 0.022, 0.017, 0.013, 0.01, 0.0075, 0.0055, 0.004, 0.003, 0.0022, 0.0015],
    attackSec: 0.14,
    bloomSec: 0.26,
    sustainRatio: 0.88,
    cutoffMult: 3.8,
    vibratoDepthRatio: 0.0034,
    peakingFreq: 310,
    peakingGain: 2.8
  }
];

export const CLASSROOM_EXTRA_PATCHES: TimbreProfileMeta[] = [
  {
    id: 'harpsichord_continuo',
    label: 'Harpsichord / Figured Bass Continuo',
    shortLabel: 'Continuo',
    synthesisArchitecture: 'Bright plucked harpsichord quill choir + upper-harmonic shimmer + dry chamber body resonance',
    harmonics: [0, 1.0, 0.92, 0.84, 0.72, 0.61, 0.52, 0.43, 0.35, 0.28, 0.22, 0.17, 0.13, 0.095, 0.072, 0.054, 0.04, 0.03, 0.022, 0.016, 0.012, 0.008, 0.006, 0.004, 0.003],
    attackSec: 0.002,
    bloomSec: 0.009,
    sustainRatio: 0.28,
    cutoffMult: 9.0,
    vibratoDepthRatio: 0.00005,
    peakingFreq: 2650,
    peakingGain: 3.4
  }
];

export const TIMBRE_PROFILES_META: TimbreProfileMeta[] = [
  ...PG_SYNTH_PATCHES,
  ...CLASSROOM_EXTRA_PATCHES
];

export function normalizeTimbreProfileId(id: string | undefined | null): TimbreProfileId {
  if (!id) return 'pedal_steel';
  if (id === 'upright_piano') return 'grand_piano';
  if (id === 'electric_piano' || id === 'vibraphone') return 'rhodes';
  if (id === 'organ') return 'drawbar_organ';
  if (id === 'harpsichord' || id === 'continuo') return 'harpsichord_continuo';
  if (id === 'clean_guitar' || id === 'concert_harp' || id === 'strings_pizz') return 'acoustic_guitar';
  if (id === 'strings_arco') return 'warm_strings';
  if (TIMBRE_PROFILES_META.some(p => p.id === id)) return id as TimbreProfileId;
  return 'pedal_steel';
}

interface ActiveSynthVoice {
  id: number;
  startedAt: number;
  stopTime: number;
  stringIdx: number | null;
  fret?: number | null;
  pitchedOscs: Array<{ osc: OscillatorNode; mult: number }>;
  oscs: AudioScheduledSourceNode[];
  ampEnv: GainNode;
  cleanup: () => void;
}

export interface LiveNoteEvent {
  noteName: string;
  freq: number;
  stringIdx?: number | null;
  fret?: number | null;
}

/**
 * Pure health classifier for iPadOS / iOS WebAudio `AudioContext` lifecycle recovery.
 * Detects `'closed'` contexts, stuck `'interrupted'` / `'suspended'` resumes, and frozen
 * hardware clocks where `currentTime` stops advancing while `state === 'running'`.
 */
export function evaluateAudioContextHealth(params: {
  state: string;
  currentTime: number;
  prevCurrentTime: number;
  elapsedWallMs: number;
  resumePendingMs?: number;
}): 'healthy' | 'needs_resume' | 'needs_rebuild' {
  const { state, currentTime, prevCurrentTime, elapsedWallMs, resumePendingMs = 0 } = params;
  if (state === 'closed') return 'needs_rebuild';
  if (state === 'interrupted') {
    return resumePendingMs >= 450 ? 'needs_rebuild' : 'needs_resume';
  }
  if (state === 'suspended') {
    return resumePendingMs >= 700 ? 'needs_rebuild' : 'needs_resume';
  }
  if (state === 'running') {
    if (elapsedWallMs >= 600 && prevCurrentTime >= 0 && Math.abs(currentTime - prevCurrentTime) < 0.001) {
      return 'needs_rebuild';
    }
    return 'healthy';
  }
  return 'needs_resume';
}

const SILENT_IOS_WAV_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

class SoundEngine {
  public static readonly MAX_POLYPHONY = 24;

  private ctx: AudioContext | null = null;
  private steelWave: PeriodicWave | null = null;
  private timbreWaves: Partial<Record<TimbreProfileId, PeriodicWave>> = {};
  private velvetNoiseBuffer: AudioBuffer | null = null;
  private tubeWarmthCurve: Float32Array<ArrayBuffer> | null = null;
  private masterBus: GainNode | null = null;
  private expressionGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private reverbConvolver: ConvolverNode | null = null;
  private reverbWetGain: GainNode | null = null;

  // 4-Channel SATB Voice-Isolated Sub-Buses
  private satbVoiceBuses: Partial<Record<SatbVoiceId, { gain: GainNode; panner: StereoPannerNode | null }>> = {};
  private satbVoiceMix: SatbVoiceMixState = {
    muted: { S: false, A: false, T: false, B: false },
    solo: null,
    gains: { S: 1.0, A: 1.0, T: 1.0, B: 1.0 }
  };
  private satbPlayheadTimers: ReturnType<typeof setTimeout>[] = [];

  private activeVoices: ActiveSynthVoice[] = [];
  private nextVoiceId = 1;
  private scheduledTimers: ReturnType<typeof setTimeout>[] = [];

  // Tonic Drone & 3-Voice Accompaniment Worklet State
  private droneOscs: OscillatorNode[] = [];
  private droneGain: GainNode | null = null;
  private droneKeyCenter: string | null = null;
  private accompanimentScheduler: PgTransportScheduler | null = null;
  private accompanimentActive = false;

  // Monophonic Microphone YIN Pitch Stream State
  private micStream: MediaStream | null = null;
  private micSource: MediaStreamAudioSourceNode | null = null;
  private micAnalyser: AnalyserNode | null = null;
  private micPollTimer: ReturnType<typeof setInterval> | null = null;

  // WebAudio Hardware Clock Lookahead Sequence Scheduler State
  private seqLookaheadTimer: ReturnType<typeof setInterval> | null = null;
  private seqRafId: number | null = null;

  // iPadOS / iOS WebAudio Session Interruption & Watchdog Recovery State
  private needsHardwareUnlock = true;
  private lastClockSampleAudioTime = -1;
  private lastClockSampleWallMs = 0;
  private resumeRequestedAtMs = 0;
  private lastSilentWavUnlockMs = 0;
  private isRebuildingContext = false;
  private clockWatchdogTimer: ReturnType<typeof setTimeout> | null = null;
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
  private seqNextScheduleIdx = 0;

  public audioEnabled = true;
  public bendGlissando = false;
  public useJustIntonation = false;
  public timbreProfile: TimbreProfileId = 'pedal_steel';
  public autoRotateTimbre: AutoRotateTimbreMode = 'off';
  public sustainMode: SustainMode = 'natural';
  public onLiveNoteCallback: ((info: LiveNoteEvent) => void) | null = null;
  private liveNoteListeners = new Set<(info: LiveNoteEvent) => void>();
  private audioPulseListeners = new Set<(durationMs: number) => void>();
  private lastAudioPulseEmitMs = 0;

  public subscribeLiveNote(listener: (info: LiveNoteEvent) => void): () => void {
    this.liveNoteListeners.add(listener);
    return () => {
      this.liveNoteListeners.delete(listener);
    };
  }

  public subscribeAudioPulse(listener: (durationMs: number) => void): () => void {
    this.audioPulseListeners.add(listener);
    return () => {
      this.audioPulseListeners.delete(listener);
    };
  }

  public emitAudioPulse(durationMs: number = 650): void {
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowMs - this.lastAudioPulseEmitMs < 80) return;
    this.lastAudioPulseEmitMs = nowMs;
    this.audioPulseListeners.forEach(listener => listener(durationMs));
  }

  public rotateTimbreIfNeeded(questionCount: number, isDrillStart = false): TimbreProfileId {
    if (this.autoRotateTimbre === 'off') return this.timbreProfile;
    const shouldRotate =
      (this.autoRotateTimbre === 'every_drill' && isDrillStart) ||
      this.autoRotateTimbre === 'every_1' ||
      (this.autoRotateTimbre === 'every_4' && questionCount > 0 && questionCount % 4 === 0) ||
      (this.autoRotateTimbre === 'every_6' && questionCount > 0 && questionCount % 6 === 0) ||
      (this.autoRotateTimbre === 'every_8' && questionCount > 0 && questionCount % 8 === 0);

    if (shouldRotate) {
      const others = TIMBRE_PROFILES_META.map(t => t.id).filter(id => id !== this.timbreProfile);
      const next = others[Math.floor(Math.random() * others.length)] || 'pedal_steel';
      this.timbreProfile = next;
    }
    return this.timbreProfile;
  }

  public gateOnAnswerIfConfigured(): void {
    if (this.sustainMode === 'gated_on_answer') {
      this.stopAllVoices();
    }
  }

  private assertIosPlaybackSession(): void {
    try {
      if (typeof navigator !== 'undefined' && 'audioSession' in navigator && (navigator as any).audioSession) {
        if ((navigator as any).audioSession.type !== 'playback') {
          (navigator as any).audioSession.type = 'playback';
        }
      }
    } catch {}
  }

  private attachContextLifecycleHandlers(ctx: AudioContext): void {
    try {
      ctx.addEventListener?.('statechange', () => {
        if (this.ctx !== ctx) return;
        if (ctx.state !== 'running') {
          this.needsHardwareUnlock = true;
        } else {
          this.needsHardwareUnlock = false;
          this.resumeRequestedAtMs = 0;
        }
      });
    } catch {}
  }

  private triggerSilentHardwareUnlock(withHtmlAudio: boolean): void {
    if (!this.ctx) return;
    try {
      const buffer = this.ctx.createBuffer(1, 1, 22050);
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(this.ctx.destination);
      source.start(0);
    } catch {}

    if (withHtmlAudio && typeof Audio !== 'undefined') {
      const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
      if (nowMs - this.lastSilentWavUnlockMs >= 1500) {
        this.lastSilentWavUnlockMs = nowMs;
        try {
          const htmlAudio = new Audio(SILENT_IOS_WAV_URI);
          htmlAudio.volume = 0.01;
          htmlAudio
            .play()
            .then(() => {
              htmlAudio.pause();
              htmlAudio.remove();
            })
            .catch(() => {});
        } catch {}
      }
    }
  }

  public markHardwareUnlockNeeded(): void {
    this.needsHardwareUnlock = true;
  }

  public needsRecovery(): boolean {
    if (!this.ctx) return true;
    return this.needsHardwareUnlock || this.ctx.state !== 'running';
  }

  public getAudioContext(): AudioContext | null {
    if (typeof window !== 'undefined') {
      if (this.ctx && this.ctx.state === 'closed') {
        this.ctx = null;
      }
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioCtx) {
          this.assertIosPlaybackSession();
          this.ctx = new AudioCtx();
          this.lastClockSampleAudioTime = -1;
          this.lastClockSampleWallMs = 0;
          this.resumeRequestedAtMs = 0;
          this.needsHardwareUnlock = this.ctx.state !== 'running';
          this.attachContextLifecycleHandlers(this.ctx);
          this.setupPedalSteelChain();
        }
      }
    }
    return this.ctx;
  }

  public async rebuildAudioContext(_reason: string = 'recovery'): Promise<boolean> {
    if (this.isRebuildingContext || typeof window === 'undefined') return false;
    this.isRebuildingContext = true;
    try {
      const prevDroneKey = this.droneKeyCenter;

      if (this.clockWatchdogTimer) {
        clearTimeout(this.clockWatchdogTimer);
        this.clockWatchdogTimer = null;
      }

      this.stopAllVoices();
      const prevDrones = [...this.droneOscs];
      const prevDroneGain = this.droneGain;
      this.droneOscs = [];
      this.droneGain = null;
      this.droneKeyCenter = null;
      prevDrones.forEach(osc => {
        try {
          osc.stop();
          osc.disconnect();
        } catch {}
      });
      try {
        prevDroneGain?.disconnect();
      } catch {}

      const oldCtx = this.ctx;
      this.ctx = null;
      this.masterBus = null;
      this.expressionGain = null;
      this.compressor = null;
      this.reverbConvolver = null;
      this.reverbWetGain = null;
      this.satbVoiceBuses = {};
      this.timbreWaves = {};
      this.steelWave = null;
      this.velvetNoiseBuffer = null;
      this.lastClockSampleAudioTime = -1;
      this.lastClockSampleWallMs = 0;
      this.resumeRequestedAtMs = 0;
      this.needsHardwareUnlock = true;

      if (oldCtx) {
        try {
          void oldCtx.close().catch(() => {});
        } catch {}
      }

      this.assertIosPlaybackSession();
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();
      this.attachContextLifecycleHandlers(this.ctx);
      this.setupPedalSteelChain();
      this.triggerSilentHardwareUnlock(true);
      try {
        await this.ctx.resume();
      } catch {}

      this.needsHardwareUnlock = this.ctx.state !== 'running';
      if (this.ctx.state === 'running') {
        const nowWallMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
        this.lastClockSampleAudioTime = this.ctx.currentTime;
        this.lastClockSampleWallMs = nowWallMs;
      }

      if (prevDroneKey) {
        this.startTonicDrone(prevDroneKey);
      }

      return Boolean(this.ctx && this.ctx.state === 'running');
    } finally {
      this.isRebuildingContext = false;
    }
  }

  public recoverAudioContext(trigger: 'gesture' | 'lifecycle' | 'playback' = 'gesture'): void {
    if (this.isRebuildingContext || typeof window === 'undefined') return;
    this.assertIosPlaybackSession();
    const ctx = this.getAudioContext();
    if (!ctx) return;

    const nowWallMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const elapsedWallMs = this.lastClockSampleWallMs > 0 ? nowWallMs - this.lastClockSampleWallMs : 0;
    const resumePendingMs = this.resumeRequestedAtMs > 0 ? nowWallMs - this.resumeRequestedAtMs : 0;

    const health = evaluateAudioContextHealth({
      state: ctx.state,
      currentTime: ctx.currentTime,
      prevCurrentTime: this.lastClockSampleAudioTime,
      elapsedWallMs,
      resumePendingMs
    });

    if (health === 'needs_rebuild') {
      void this.rebuildAudioContext(trigger);
      return;
    }

    if (health === 'needs_resume' || this.needsHardwareUnlock) {
      if (!this.resumeRequestedAtMs) {
        this.resumeRequestedAtMs = nowWallMs;
      }
      ctx
        .resume()
        .then(() => {
          if (this.ctx === ctx && ctx.state === 'running') {
            this.needsHardwareUnlock = false;
            this.resumeRequestedAtMs = 0;
            this.lastClockSampleAudioTime = ctx.currentTime;
            this.lastClockSampleWallMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
          }
        })
        .catch(() => {
          void this.rebuildAudioContext('resume-failed');
        });
      if (trigger === 'gesture') {
        this.triggerSilentHardwareUnlock(true);
      }
      return;
    }

    // Healthy running state
    this.resumeRequestedAtMs = 0;
    this.needsHardwareUnlock = false;
    this.lastClockSampleAudioTime = ctx.currentTime;
    this.lastClockSampleWallMs = nowWallMs;
  }

  init() {
    this.recoverAudioContext('gesture');
  }

  public async ensureRunning(): Promise<void> {
    this.recoverAudioContext('gesture');
    if (
      this.ctx &&
      (this.ctx.state === 'suspended' || (this.ctx.state as string) === 'interrupted')
    ) {
      try {
        await this.ctx.resume();
      } catch {
        await this.rebuildAudioContext('ensure-running');
      }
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

  private registerVoice(
    startedAt: number,
    stopTime: number,
    stringIdx: number | null,
    oscs: AudioScheduledSourceNode[],
    ampEnv: GainNode,
    cleanup: () => void,
    pitchedOscs: Array<{ osc: OscillatorNode; mult: number }> = [],
    fret: number | null = null
  ): number {
    const id = this.nextVoiceId++;
    this.activeVoices.push({
      id,
      startedAt,
      stopTime,
      stringIdx,
      fret,
      pitchedOscs,
      oscs,
      ampEnv,
      cleanup
    });
    return id;
  }

  /**
   * Scales the master expression/volume pedal gain (CC#7 / CC#11) smoothly
   * using an authentic audio taper while voices sustain.
   */
  public setExpressionPedalLevel(normalized0to1: number): void {
    const clamped = Math.max(0, Math.min(1, normalized0to1));
    const gainVal = Math.max(0.06, Math.pow(clamped, 1.8));
    if (!this.ctx || !this.expressionGain) return;
    const now = this.ctx.currentTime;
    try {
      this.expressionGain.gain.cancelScheduledValues(now);
      this.expressionGain.gain.setTargetAtTime(gainVal, now, 0.025);
    } catch {}
  }

  /**
   * Smoothly bends only the active string voices affected by a new copedent or fret state,
   * leaving unpulled common-tone strings ringing undisturbed.
   */
  public glideActiveVoicesToPsg(
    psg: { getNoteAt: (sIdx: number, fret: number) => NoteCellData },
    fret: number,
    glideSec = 0.12,
    audioTime?: number
  ): number {
    if (!this.ctx || !this.audioEnabled) return 0;
    this.pruneExpiredVoices();
    const now =
      typeof audioTime === 'number'
        ? Math.max(this.ctx.currentTime + 0.002, audioTime)
        : this.ctx.currentTime;
    const dur = Math.max(0.04, Math.min(0.45, glideSec));
    let glided = 0;

    for (const v of this.activeVoices) {
      if (v.stringIdx === null || now >= v.stopTime - 0.03 || !v.pitchedOscs.length) continue;
      const cell = psg.getNoteAt(v.stringIdx, fret);
      if (!cell?.note) continue;
      const nextHz = this.resolveNoteFrequency(cell.note, 0);
      for (const item of v.pitchedOscs) {
        try {
          const curHz = Math.max(30, Math.min(8000, item.osc.frequency.value || nextHz * item.mult));
          const targetHz = Math.max(30, Math.min(8000, nextHz * item.mult));
          if (Math.abs(curHz - targetHz) > 0.25) {
            item.osc.frequency.setValueAtTime(curHz, now);
            item.osc.frequency.exponentialRampToValueAtTime(targetHz, now + dur);
          }
        } catch {}
      }
      v.fret = fret;
      glided++;
    }
    return glided;
  }

  /**
   * Plays a voice-leading progression step with optional authentic Legato Pedal-Glide articulation:
   * keeps stationary common-tone strings ringing uninterrupted, glides same-string pedal/lever
   * bends and <=2-fret slides smoothly at `audioTime`, and gently plucks newly entered voices.
   */
  public glideOrStrumProgressionStep(params: {
    notesData: (NoteCellData | null)[];
    stringMaskArray: (string | number | boolean)[] | null;
    fret: number;
    prevFret?: number | null;
    legatoGlide: boolean;
    audioTime?: number;
    durationSec?: number;
    sustainTailSec?: number;
    glideSec?: number;
    mutedSet?: Set<number>;
  }): void {
    const {
      notesData,
      stringMaskArray,
      fret,
      prevFret = null,
      legatoGlide,
      audioTime,
      durationSec = 1.4,
      sustainTailSec = 0,
      glideSec = 0.11,
      mutedSet = new Set<number>()
    } = params;
    if (!this.audioEnabled || !notesData) return;
    this.init();
    if (!this.ctx) return;

    const baseAudioTime =
      typeof audioTime === 'number'
        ? Math.max(this.ctx.currentTime + 0.002, audioTime)
        : this.getCurrentAudioTime() + 0.005;
    const totalDur = Math.max(0.45, Math.min(5.8, durationSec + sustainTailSec));
    const canLegato =
      legatoGlide &&
      prevFret !== null &&
      prevFret !== undefined &&
      Math.abs(fret - prevFret) <= 2;

    if (!canLegato) {
      this.strumGripAtAudioTime(notesData, stringMaskArray, baseAudioTime, totalDur, mutedSet);
      return;
    }

    this.pruneExpiredVoices();

    const activeByString = new Map<number, ActiveSynthVoice>();
    for (const v of this.activeVoices) {
      if (v.stringIdx !== null && v.stopTime > baseAudioTime + durationSec * 0.65 && v.pitchedOscs.length > 0) {
        activeByString.set(v.stringIdx, v);
      }
    }

    if (activeByString.size === 0) {
      this.strumGripAtAudioTime(notesData, stringMaskArray, baseAudioTime, totalDur, mutedSet);
      return;
    }

    const rampDur = Math.max(0.05, Math.min(0.28, glideSec));
    const newPlucks: { idx: number; d: NoteCellData; midi: number; role: string | null }[] = [];
    const targetStrings = new Set<number>();

    notesData.forEach((d, idx) => {
      if (mutedSet.has(idx) || !d || !d.note) return;
      if (stringMaskArray && !stringMaskArray[idx]) return;
      targetStrings.add(idx);
      const roleVal =
        stringMaskArray && typeof stringMaskArray[idx] === 'string'
          ? (stringMaskArray[idx] as string)
          : null;

      const existing = activeByString.get(idx);
      if (existing) {
        const nextHz = this.resolveNoteFrequency(d.note, 0);
        for (const item of existing.pitchedOscs) {
          try {
            const targetHz = Math.max(30, Math.min(8000, nextHz * item.mult));
            item.osc.frequency.setTargetAtTime(targetHz, baseAudioTime, rampDur * 0.35);
          } catch {}
        }
        existing.fret = fret;
      } else {
        newPlucks.push({ idx, d, midi: d.note.num, role: roleVal });
      }
    });

    // Softly dampen previously ringing voices on strings not present in the new chord
    for (const [sIdx, v] of activeByString.entries()) {
      if (!targetStrings.has(sIdx)) {
        try {
          v.ampEnv.gain.setTargetAtTime(0.0004, baseAudioTime, 0.045);
        } catch {}
      }
    }

    // Softly finger-pick newly entered voices into the sustained chord
    newPlucks.sort((a, b) => a.midi - b.midi);
    newPlucks.slice(-6).forEach((item, step) => {
      this.playNote(item.d.note, {
        startNote: item.d.openFretNote,
        audioTime: baseAudioTime + step * 0.024,
        duration: totalDur,
        stringIdx: item.idx,
        role: item.role
      });
    });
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
        for (const osc of voice.oscs) {
          try {
            osc.stop(voice.startedAt);
          } catch (e) {}
        }
      } catch (e) {}
      voice.cleanup();
      return;
    }
    try {
      voice.ampEnv.gain.cancelScheduledValues(now);
      voice.ampEnv.gain.setValueAtTime(Math.max(0.0001, voice.ampEnv.gain.value || 0.02), now);
      voice.ampEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.015);
      for (const osc of voice.oscs) {
        try {
          osc.stop(now + 0.018);
        } catch (e) {}
      }
    } catch (e) {
      voice.cleanup();
    }
  }

  /**
   * Immediately cancels any pending scheduled sequence timers and smoothly releases all active voices.
   */
  public stopAllVoices(): void {
    this.stopSequenceScheduler();
    this.stopAccompanimentLoop();
    this.stopSatbPlayback();
    this.clearScheduledTimeouts();
    const copy = [...this.activeVoices];
    this.activeVoices = [];
    for (const v of copy) {
      this.stealVoice(v);
    }
  }

  /**
   * Builds custom PeriodicWaves for all 9 studio timbres
   * and a lush vintage tube-amp spring reverb + soft studio limiter bus.
   */
  private setupPedalSteelChain() {
    if (!this.ctx) return;

    for (const profile of TIMBRE_PROFILES_META) {
      try {
        const real = new Float32Array(profile.harmonics.length);
        const imag = new Float32Array(profile.harmonics);
        const wave = this.ctx.createPeriodicWave(real, imag, { disableNormalization: false });
        this.timbreWaves[profile.id] = wave;
        if (profile.id === 'pedal_steel') {
          this.steelWave = wave;
        }
      } catch (e) {}
    }

    // Pre-compute 1.5s pink/velvet noise buffer for hammer felt, fingerpick, key-click & bow breath transients
    try {
      const sr = this.ctx.sampleRate;
      const nLen = Math.floor(sr * 1.5);
      const noiseBuf = this.ctx.createBuffer(1, nLen, sr);
      const ch = noiseBuf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < nLen; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        ch[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
        b6 = white * 0.115926;
      }
      this.velvetNoiseBuffer = noiseBuf;
    } catch (e) {}

    // Pre-compute gentle 12AX7 asymmetric tube saturation curve
    try {
      const samples = 2048;
      const curve = new Float32Array(samples);
      const norm = Math.tanh(1.53);
      for (let i = 0; i < samples; i++) {
        const x = (i * 2) / (samples - 1) - 1;
        curve[i] = Math.tanh(x * 1.45 + 0.08 * x * x) / norm;
      }
      this.tubeWarmthCurve = curve;
    } catch (e) {}

    this.compressor = this.ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -15;
    this.compressor.knee.value = 18;
    this.compressor.ratio.value = 3.8;
    this.compressor.attack.value = 0.006;
    this.compressor.release.value = 0.22;

    this.masterBus = this.ctx.createGain();
    this.masterBus.gain.value = 0.80;

    this.expressionGain = this.ctx.createGain();
    this.expressionGain.gain.value = 1.0;

    // Initialize 4-channel SATB voice sub-buses with subtle choral stereo imaging
    const panMap: Record<SatbVoiceId, number> = { S: -0.22, A: -0.08, T: 0.08, B: 0.22 };
    this.satbVoiceBuses = {};
    for (const v of SATB_VOICE_ORDER) {
      const vGain = this.ctx.createGain();
      vGain.gain.value = this.computeEffectiveSatbBusGain(v);
      let panner: StereoPannerNode | null = null;
      if (typeof this.ctx.createStereoPanner === 'function') {
        panner = this.ctx.createStereoPanner();
        panner.pan.value = panMap[v];
        vGain.connect(panner);
        panner.connect(this.masterBus);
      } else {
        vGain.connect(this.masterBus);
      }
      this.satbVoiceBuses[v] = { gain: vGain, panner };
    }

    // Lush stereo studio plate + subtle vintage spring tail with 14ms pre-delay & HF air damping
    try {
      const sampleRate = this.ctx.sampleRate;
      const length = Math.floor(sampleRate * 1.65);
      const preDelaySamples = Math.floor(sampleRate * 0.014);
      const impulse = this.ctx.createBuffer(2, length, sampleRate);
      const earlyTaps = [0.018, 0.029, 0.041, 0.058, 0.079].map(s => Math.floor(s * sampleRate));
      for (let ch = 0; ch < 2; ch++) {
        const data = impulse.getChannelData(ch);
        let lp = 0;
        for (let i = preDelaySamples; i < length; i++) {
          const t = (i - preDelaySamples) / sampleRate;
          const env = Math.pow(1 - (i - preDelaySamples) / (length - preDelaySamples), 2.55);
          const springMod = 1 + 0.14 * Math.sin(t * 175 + ch * 1.5);
          const raw = (Math.random() * 2 - 1) * env * springMod;
          lp = lp * 0.42 + raw * 0.58;
          data[i] = lp * 0.34;
        }
        earlyTaps.forEach((tapIdx, idx) => {
          const pos = tapIdx + ch * 97;
          if (pos < length) data[pos] += (idx % 2 === 0 ? 1 : -1) * (0.28 / (idx + 1));
        });
      }
      this.reverbConvolver = this.ctx.createConvolver();
      this.reverbConvolver.buffer = impulse;

      const reverbFilter = this.ctx.createBiquadFilter();
      reverbFilter.type = 'lowpass';
      reverbFilter.frequency.value = 3100;

      this.reverbWetGain = this.ctx.createGain();
      this.reverbWetGain.gain.value = 0.24;

      const exprOut: GainNode = this.expressionGain || this.masterBus;
      if (this.expressionGain && this.masterBus) {
        this.masterBus.connect(this.expressionGain);
      }
      exprOut.connect(this.compressor);
      exprOut.connect(this.reverbConvolver);
      this.reverbConvolver.connect(reverbFilter);
      reverbFilter.connect(this.reverbWetGain);
      this.reverbWetGain.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);
    } catch (e) {
      this.masterBus.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);
    }
  }

  private resolveNoteFrequency(n: any, centsOffset = 0): number {
    if (!n) return 261.63;
    if (typeof n.getFrequency === 'function') {
      return n.getFrequency(centsOffset);
    }
    const midi = typeof n.num === 'number' ? n.num : typeof n.midi === 'number' ? n.midi : 60;
    return 440 * Math.pow(2, (midi - 69 + centsOffset / 100) / 12);
  }

  private resolveNoteNameWithOctave(n: any): string {
    if (!n) return '';
    if (typeof n.getNameWithOctave === 'function') {
      return n.getNameWithOctave();
    }
    return String(n.name || n.noteName || '');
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
      timbreOverride?: TimbreProfileId;
      voicePart?: SatbVoiceId;
    } = {}
  ) {
    if (!this.audioEnabled || !noteObj) return;
    this.recoverAudioContext('playback');
    if (!this.ctx) return;

    const {
      startNote = null,
      duration = 1.65,
      delay = 0,
      audioTime,
      stringIdx = null,
      fret = null,
      role = null,
      centsOffset = 0,
      timbreOverride,
      voicePart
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

    const now =
      typeof audioTime === 'number'
        ? Math.max(this.ctx.currentTime + 0.002, audioTime)
        : this.ctx.currentTime + Math.max(0.002, effectiveDelay || 0.002);

    // Same-string voice stealing: if the same physical string is re-plucked immediately, steal its previous voice
    if (stringIdx !== null && effectiveDelay <= 0.05) {
      const sameStringVoice = this.activeVoices.find(
        v => v.stringIdx === stringIdx && v.startedAt < now
      );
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

    const rawTimbreId = timbreOverride || this.timbreProfile || 'pedal_steel';
    const activeTimbreId = normalizeTimbreProfileId(rawTimbreId);
    const profile =
      TIMBRE_PROFILES_META.find(p => p.id === activeTimbreId) || TIMBRE_PROFILES_META[0];

    const jiCents =
      this.useJustIntonation && role && JI_ROLE_CENTS[role] !== undefined
        ? JI_ROLE_CENTS[role]
        : 0;
    const totalCents = centsOffset + jiCents;

    const targetFreq = Math.max(30, Math.min(8000, this.resolveNoteFrequency(noteObj, totalCents)));
    const hasPullSlide = startNote && startNote.num !== noteObj.num;
    const startFreq =
      this.bendGlissando && hasPullSlide
        ? Math.max(30, Math.min(8000, this.resolveNoteFrequency(startNote, totalCents)))
        : targetFreq;

    const oscMain = this.ctx.createOscillator();
    const oscBody = this.ctx.createOscillator();
    const extraOscs: AudioScheduledSourceNode[] = [];
    const pitchedOscs: Array<{ osc: OscillatorNode; mult: number }> = [
      { osc: oscMain, mult: 1 },
      { osc: oscBody, mult: activeTimbreId === 'drawbar_organ' ? 0.5 : 1 }
    ];
    const extraNodes: AudioNode[] = [];

    const customWave = this.timbreWaves[profile.id] || this.steelWave;
    const lowpass = this.ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.Q.setValueAtTime(activeTimbreId === 'acoustic_guitar' ? 2.1 : 1.35, now);

    const mainMix = this.ctx.createGain();
    mainMix.gain.value = 0.56;
    const bodyMix = this.ctx.createGain();
    bodyMix.gain.value = 0.44;

    const spawnTransientNoise = (
      centerHz: number,
      qVal: number,
      peakGain: number,
      decaySec: number,
      dest: AudioNode
    ) => {
      if (!this.ctx || !this.velvetNoiseBuffer) return;
      const src = this.ctx.createBufferSource();
      src.buffer = this.velvetNoiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(Math.min(9500, Math.max(120, centerHz)), now);
      bp.Q.setValueAtTime(qVal, now);
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(peakGain, now);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + decaySec);
      src.connect(bp);
      bp.connect(nGain);
      nGain.connect(dest);
      extraOscs.push(src);
      extraNodes.push(bp, nGain);
    };

    const setPitchRamp = (osc: OscillatorNode, mult: number) => {
      osc.frequency.setValueAtTime(startFreq * mult, now);
      if (startFreq !== targetFreq) {
        osc.frequency.setValueAtTime(startFreq * mult, now + 0.032);
        osc.frequency.exponentialRampToValueAtTime(targetFreq * mult, now + 0.21);
      }
    };

    if (activeTimbreId === 'pedal_steel') {
      if (customWave) {
        oscMain.setPeriodicWave(customWave);
        oscBody.setPeriodicWave(customWave);
      } else {
        oscMain.type = 'sawtooth';
        oscBody.type = 'triangle';
      }
      oscBody.detune.setValueAtTime(1.4, now);
      mainMix.gain.value = 0.62;
      bodyMix.gain.value = 0.36;
      // 5ms crisp metal fingerpick transient
      spawnTransientNoise(Math.min(4400, targetFreq * 5.5), 2.2, 0.075, 0.014, lowpass);
    } else if (activeTimbreId === 'grand_piano') {
      if (customWave) oscMain.setPeriodicWave(customWave);
      else oscMain.type = 'triangle';
      if (customWave) oscBody.setPeriodicWave(customWave);
      else oscBody.type = 'triangle';
      oscMain.detune.setValueAtTime(-1.7, now);
      oscBody.detune.setValueAtTime(1.9, now);
      // 3rd unison string + pitch-tracked felt hammer noise & wooden soundboard thump
      const osc3 = this.ctx.createOscillator();
      if (customWave) osc3.setPeriodicWave(customWave);
      else osc3.type = 'triangle';
      osc3.detune.setValueAtTime(0.4, now);
      setPitchRamp(osc3, 1);
      const o3Mix = this.ctx.createGain();
      o3Mix.gain.value = 0.34;
      osc3.connect(o3Mix);
      o3Mix.connect(lowpass);
      extraOscs.push(osc3);
      extraNodes.push(o3Mix);

      mainMix.gain.value = 0.36;
      bodyMix.gain.value = 0.34;
      spawnTransientNoise(Math.min(3600, Math.max(600, targetFreq * 3.4)), 1.6, 0.14, 0.018, lowpass);
      spawnTransientNoise(165, 1.4, 0.085, 0.028, lowpass);
    } else if (activeTimbreId === 'rhodes') {
      if (customWave) oscMain.setPeriodicWave(customWave);
      else oscMain.type = 'sine';
      oscBody.type = 'sine';
      mainMix.gain.value = 0.45;
      bodyMix.gain.value = 0.55;

      // 2x asymmetric midrange bark FM
      const barkOsc = this.ctx.createOscillator();
      const barkGain = this.ctx.createGain();
      barkOsc.type = 'sine';
      barkOsc.frequency.setValueAtTime(targetFreq * 2, now);
      barkGain.gain.setValueAtTime(targetFreq * 0.55, now);
      barkGain.gain.exponentialRampToValueAtTime(targetFreq * 0.05, now + 0.14);
      barkOsc.connect(barkGain);
      barkGain.connect(oscMain.frequency);
      extraOscs.push(barkOsc);
      extraNodes.push(barkGain);

      // Inharmonic 7.1x metallic tine chime ping
      const tineOsc = this.ctx.createOscillator();
      const tineGain = this.ctx.createGain();
      tineOsc.type = 'sine';
      tineOsc.frequency.setValueAtTime(Math.min(10500, targetFreq * 7.1), now);
      tineGain.gain.setValueAtTime(targetFreq * 1.4, now);
      tineGain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
      tineOsc.connect(tineGain);
      tineGain.connect(oscMain.frequency);
      extraOscs.push(tineOsc);
      extraNodes.push(tineGain);
    } else if (activeTimbreId === 'drawbar_organ') {
      if (customWave) oscMain.setPeriodicWave(customWave);
      else oscMain.type = 'triangle';
      oscBody.type = 'sine'; // 16' sub drawbar
      mainMix.gain.value = 0.62;
      bodyMix.gain.value = 0.32;

      // Hammond 3rd-harmonic percussion chime
      const percOsc = this.ctx.createOscillator();
      const percGain = this.ctx.createGain();
      percOsc.type = 'sine';
      percOsc.frequency.setValueAtTime(Math.min(7800, targetFreq * 3), now);
      percGain.gain.setValueAtTime(0.11, now);
      percGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
      percOsc.connect(percGain);
      percGain.connect(lowpass);
      extraOscs.push(percOsc);
      extraNodes.push(percGain);

      // Authentic 7ms key-click noise transient
      spawnTransientNoise(2200, 2.0, 0.11, 0.009, lowpass);
    } else if (activeTimbreId === 'acoustic_guitar') {
      if (customWave) oscMain.setPeriodicWave(customWave);
      else oscMain.type = 'sawtooth';
      oscBody.type = 'triangle';
      mainMix.gain.value = 0.64;
      bodyMix.gain.value = 0.38;
      // 12ms flatpick string-scrape transient
      spawnTransientNoise(Math.min(5200, targetFreq * 4.5), 2.4, 0.13, 0.014, lowpass);
    } else if (activeTimbreId === 'warm_strings') {
      if (customWave) oscMain.setPeriodicWave(customWave);
      else oscMain.type = 'sawtooth';
      oscBody.type = 'sawtooth';
      oscMain.detune.setValueAtTime(-11, now);
      oscBody.detune.setValueAtTime(11, now);
      mainMix.gain.value = 0.28;
      bodyMix.gain.value = 0.28;

      // Ensemble voices 3 & 4 (-4c / +4c)
      [-4, 4].forEach(c => {
        if (!this.ctx) return;
        const ens = this.ctx.createOscillator();
        ens.type = 'sawtooth';
        ens.detune.setValueAtTime(c, now);
        setPitchRamp(ens, 1);
        const eMix = this.ctx.createGain();
        eMix.gain.value = 0.22;
        ens.connect(eMix);
        eMix.connect(lowpass);
        extraOscs.push(ens);
        extraNodes.push(eMix);
      });

      // Soft bow-rosin breath layer synced to swell
      spawnTransientNoise(2500, 1.5, 0.032, 0.22, lowpass);
    } else if (activeTimbreId === 'harpsichord_continuo') {
      if (customWave) oscMain.setPeriodicWave(customWave);
      else oscMain.type = 'sawtooth';
      oscBody.type = 'triangle';
      oscBody.detune.setValueAtTime(1.8, now);
      mainMix.gain.value = 0.66;
      bodyMix.gain.value = 0.34;
      spawnTransientNoise(Math.min(6400, targetFreq * 6.0), 2.8, 0.14, 0.011, lowpass);
    } else {
      if (customWave) oscMain.setPeriodicWave(customWave);
      else oscMain.type = 'sawtooth';
      oscBody.type = 'sine';
    }

    setPitchRamp(oscMain, 1);
    setPitchRamp(oscBody, activeTimbreId === 'drawbar_organ' ? 0.5 : 1);

    const vibratoOsc = this.ctx.createOscillator();
    const vibratoGain = this.ctx.createGain();
    vibratoOsc.type = 'sine';
    vibratoOsc.frequency.setValueAtTime(
      activeTimbreId === 'drawbar_organ' ? 5.9 : activeTimbreId === 'rhodes' ? 4.2 : 5.2,
      now
    );
    const maxVibHz = Math.max(0.0001, targetFreq * profile.vibratoDepthRatio);
    vibratoGain.gain.setValueAtTime(0.0001, now);
    vibratoGain.gain.linearRampToValueAtTime(
      activeTimbreId === 'drawbar_organ' ? maxVibHz : 0.0001,
      now + (activeTimbreId === 'pedal_steel' ? 0.30 : 0.16)
    );
    vibratoGain.gain.linearRampToValueAtTime(maxVibHz, now + 0.48);
    vibratoOsc.connect(vibratoGain);
    vibratoGain.connect(oscMain.frequency);
    vibratoGain.connect(oscBody.frequency);

    const noteDuration = Math.max(0.28, Math.min(6.0, duration));
    if (activeTimbreId === 'acoustic_guitar') {
      lowpass.frequency.setValueAtTime(7200, now);
      lowpass.frequency.exponentialRampToValueAtTime(920, now + 0.095);
      lowpass.frequency.exponentialRampToValueAtTime(580, now + noteDuration);
    } else if (activeTimbreId === 'warm_strings') {
      lowpass.frequency.setValueAtTime(900, now);
      lowpass.frequency.linearRampToValueAtTime(2150, now + 0.24);
      lowpass.frequency.exponentialRampToValueAtTime(1450, now + noteDuration);
    } else if (activeTimbreId === 'grand_piano') {
      const atkCutoff = Math.min(7800, Math.max(2400, targetFreq * 8.2));
      const decCutoff = Math.min(2400, Math.max(720, targetFreq * 2.5));
      lowpass.frequency.setValueAtTime(atkCutoff, now);
      lowpass.frequency.exponentialRampToValueAtTime(decCutoff, now + 0.26);
      lowpass.frequency.exponentialRampToValueAtTime(Math.max(480, decCutoff * 0.6), now + noteDuration);
    } else {
      const peakCutoff = Math.min(7200, Math.max(2000, targetFreq * profile.cutoffMult));
      const sustainCutoff = Math.min(3400, Math.max(850, targetFreq * (profile.cutoffMult * 0.46)));
      lowpass.frequency.setValueAtTime(peakCutoff, now);
      lowpass.frequency.exponentialRampToValueAtTime(sustainCutoff, now + 0.19);
      lowpass.frequency.exponentialRampToValueAtTime(
        Math.max(650, sustainCutoff * 0.72),
        now + noteDuration
      );
    }

    const cabinetFilter = this.ctx.createBiquadFilter();
    cabinetFilter.type = 'peaking';
    cabinetFilter.frequency.setValueAtTime(profile.peakingFreq, now);
    cabinetFilter.Q.setValueAtTime(1.25, now);
    cabinetFilter.gain.setValueAtTime(profile.peakingGain, now);

    // Polyphony headroom scaling: prevent multi-chord accumulation from clipping Web Audio buffers
    const polyphonyScale = 1 / Math.sqrt(Math.max(1, (this.activeVoices.length + 1) / 3.5));
    const attackGain = 0.135 * polyphonyScale;
    const bloomGain = 0.195 * polyphonyScale;
    const sustainGain = 0.088 * polyphonyScale;

    const ampEnv = this.ctx.createGain();
    ampEnv.gain.setValueAtTime(0.0001, now);
    ampEnv.gain.linearRampToValueAtTime(attackGain, now + profile.attackSec);
    ampEnv.gain.linearRampToValueAtTime(bloomGain, now + profile.bloomSec);
    ampEnv.gain.exponentialRampToValueAtTime(sustainGain, now + noteDuration * profile.sustainRatio);
    ampEnv.gain.exponentialRampToValueAtTime(0.0004, now + noteDuration);

    oscMain.connect(mainMix);
    oscBody.connect(bodyMix);
    mainMix.connect(lowpass);
    bodyMix.connect(lowpass);

    // Route through optional tube warmth wave shaper for Pedal Steel, then cabinet EQ -> ampEnv
    if (activeTimbreId === 'pedal_steel' && this.tubeWarmthCurve) {
      const shaper = this.ctx.createWaveShaper();
      shaper.curve = this.tubeWarmthCurve;
      shaper.oversample = '2x';
      lowpass.connect(shaper);
      shaper.connect(cabinetFilter);
      extraNodes.push(shaper);
    } else if (activeTimbreId === 'acoustic_guitar') {
      // Secondary Helmholtz air cavity peak (115 Hz) alongside 245 Hz top-plate resonance
      const bodyAir = this.ctx.createBiquadFilter();
      bodyAir.type = 'peaking';
      bodyAir.frequency.setValueAtTime(115, now);
      bodyAir.Q.setValueAtTime(2.0, now);
      bodyAir.gain.setValueAtTime(3.2, now);
      lowpass.connect(bodyAir);
      bodyAir.connect(cabinetFilter);
      extraNodes.push(bodyAir);
    } else {
      lowpass.connect(cabinetFilter);
    }
    cabinetFilter.connect(ampEnv);

    // Route into dedicated SATB sub-bus when voicePart is specified, else masterBus
    const satbTarget = voicePart ? this.satbVoiceBuses[voicePart]?.gain : undefined;
    const busTarget: AudioNode = satbTarget || this.masterBus || this.ctx.destination;
    if (typeof this.ctx.createStereoPanner === 'function' && !voicePart) {
      const panner = this.ctx.createStereoPanner();
      const rawMidi = typeof (noteObj as any).num === 'number' ? (noteObj as any).num : 60;
      if (activeTimbreId === 'grand_piano') {
        panner.pan.setValueAtTime(Math.max(-0.42, Math.min(0.42, (rawMidi - 60) / 36)), now);
      } else if (activeTimbreId === 'rhodes' || activeTimbreId === 'drawbar_organ') {
        const panLfo = this.ctx.createOscillator();
        const panDepth = this.ctx.createGain();
        panLfo.type = 'sine';
        panLfo.frequency.setValueAtTime(activeTimbreId === 'rhodes' ? 3.8 : 5.8, now);
        panDepth.gain.setValueAtTime(activeTimbreId === 'rhodes' ? 0.36 : 0.48, now);
        panLfo.connect(panDepth);
        panDepth.connect(panner.pan);
        extraOscs.push(panLfo);
        extraNodes.push(panDepth);
      } else if (activeTimbreId === 'warm_strings') {
        panner.pan.setValueAtTime(stringIdx !== null ? ((stringIdx % 2 === 0 ? -1 : 1) * 0.22) : 0, now);
      }
      ampEnv.connect(panner);
      panner.connect(busTarget);
      extraNodes.push(panner);
    } else {
      ampEnv.connect(busTarget);
    }

    const stopTime = now + noteDuration + 0.03;
    let voiceId = 0;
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
        extraNodes.forEach(n => {
          try {
            n.disconnect();
          } catch (e) {}
        });
        extraOscs.forEach(o => {
          try {
            o.disconnect();
          } catch (e) {}
        });
      } catch (e) {}
    };

    oscMain.onended = cleanup;

    voiceId = this.registerVoice(
      now,
      stopTime,
      stringIdx,
      [oscMain, oscBody, vibratoOsc, ...extraOscs],
      ampEnv,
      cleanup,
      pitchedOscs,
      fret
    );

    oscMain.start(now);
    oscBody.start(now);
    vibratoOsc.start(now);
    extraOscs.forEach(o => {
      try {
        o.start(now);
        o.stop(stopTime);
      } catch (e) {}
    });

    oscMain.stop(stopTime);
    oscBody.stop(stopTime);
    vibratoOsc.stop(stopTime);

    if (delay === 0) {
      const payload: LiveNoteEvent = {
        noteName: this.resolveNoteNameWithOctave(noteObj),
        freq: targetFreq,
        stringIdx,
        fret
      };
      this.onLiveNoteCallback?.(payload);
      this.liveNoteListeners.forEach(listener => listener(payload));
      this.emitAudioPulse(650);

      // Post-playback hardware clock watchdog: detects iOS/iPadOS Safari silent frozen clock
      if (this.ctx && typeof setTimeout !== 'undefined') {
        const sampledTime = this.ctx.currentTime;
        const sampledCtx = this.ctx;
        if (this.clockWatchdogTimer) {
          clearTimeout(this.clockWatchdogTimer);
        }
        this.clockWatchdogTimer = setTimeout(() => {
          this.clockWatchdogTimer = null;
          if (
            this.ctx === sampledCtx &&
            sampledCtx.state === 'running' &&
            Math.abs(sampledCtx.currentTime - sampledTime) < 0.001
          ) {
            void this.rebuildAudioContext('frozen-clock');
          }
        }, 650);
      }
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

  /**
   * Strums a steel grip layered over a warm synthesized bass root so upper-structure voicings
   * (e.g. Cm7/Ab = AbMaj9, Rootless Band Voicings) are always heard against their true harmonic foundation.
   */
  public strumGripWithBass(
    notesData: (NoteCellData | null)[],
    stringMaskArray: (string | number | boolean)[] | null = null,
    bassMidi?: number | null,
    durationSec: number = 1.65,
    mutedSet = new Set<number>()
  ) {
    if (!this.audioEnabled) return;
    this.init();
    const hasBass = typeof bassMidi === 'number' && Number.isFinite(bassMidi);
    if (hasBass) {
      const lowBassMidi = Math.max(28, Math.min(52, bassMidi! < 36 ? bassMidi! : 36 + (bassMidi! % 12)));
      this.playWalkingBassNote(lowBassMidi, Math.min(1.45, durationSec * 0.92));
    }

    if (!notesData) return;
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
    const steelOffset = hasBass ? 0.05 : 0;
    capped.forEach((item, step) => {
      this.playNote(item.d.note, {
        startNote: item.d.openFretNote,
        delay: steelOffset + step * 0.036,
        duration: durationSec,
        stringIdx: item.idx,
        role: item.role
      });
    });
  }

  /**
   * Plays a warm synthesized Band Chord backing (walking bass root + mid-register chord voicing)
   * for Interval-Over-Band-Chord and upper-structure drills without leaking fake fret cells.
   */
  public playBandChordPad(rootName: string, qualityKey: string, durationSec: number = 1.4) {
    if (!this.audioEnabled) return;
    this.init();
    const pc = Note.pitchClassFromName(rootName || 'C');
    const bassMidi = 36 + pc;
    this.playWalkingBassNote(bassMidi, Math.min(1.45, durationSec));

    const intervalsByQual: Record<string, number[]> = {
      M: [0, 4, 7],
      Maj: [0, 4, 7],
      m: [0, 3, 7],
      dom7: [0, 4, 7, 10],
      '7': [0, 4, 7, 10],
      M7: [0, 4, 7, 11],
      Maj7: [0, 4, 7, 11],
      m7: [0, 3, 7, 10],
      m7b5: [0, 3, 6, 10],
      '9sus4': [0, 2, 5, 10],
      '7sus4': [0, 5, 7, 10]
    };
    const ivs = intervalsByQual[qualityKey] || intervalsByQual.M;
    const baseMidi = 48 + pc;
    ivs.forEach((semi, idx) => {
      this.playNote(new Note(baseMidi + semi), {
        delay: 0.02 + idx * 0.024,
        duration: durationSec * 0.9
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

  playMetronomeClick(isDownbeat = false, audioTime?: number) {
    if (!this.audioEnabled) return;
    this.init();
    if (!this.ctx) return;
    const now =
      typeof audioTime === 'number'
        ? Math.max(this.ctx.currentTime + 0.001, audioTime)
        : this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    const startHz = isDownbeat ? 1150 : 780;
    const endHz = isDownbeat ? 680 : 420;
    osc.frequency.setValueAtTime(startHz, now);
    osc.frequency.exponentialRampToValueAtTime(endHz, now + 0.032);
    gain.gain.setValueAtTime(isDownbeat ? 0.22 : 0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.038);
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
  public playRhodesPadVoicing(midiNotes: number[], durationSec: number, audioTime?: number) {
    if (!this.audioEnabled || !this.ctx || midiNotes.length === 0) return;
    const now =
      typeof audioTime === 'number'
        ? Math.max(this.ctx.currentTime + 0.002, audioTime)
        : this.ctx.currentTime + 0.005;
    const safeDur = Math.max(0.25, Math.min(4.0, durationSec));
    const stopTime = now + safeDur + 0.02;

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

    const oscs: OscillatorNode[] = [];
    midiNotes.slice(0, 5).forEach(midi => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(new Note(midi).getFrequency(), now);
      osc.connect(filter);
      osc.start(now);
      osc.stop(stopTime);
      oscs.push(osc);
    });

    if (oscs.length > 0) {
      let voiceId = 0;
      let cleanedUp = false;
      const cleanup = () => {
        if (cleanedUp) return;
        cleanedUp = true;
        this.activeVoices = this.activeVoices.filter(v => v.id !== voiceId);
        try {
          env.disconnect();
          filter.disconnect();
          oscs.forEach(o => {
            try {
              o.disconnect();
            } catch (e) {}
          });
        } catch (e) {}
      };
      oscs[0].onended = cleanup;
      voiceId = this.registerVoice(now, stopTime, null, oscs, env, cleanup);
    }
  }

  /**
   * Voice 2 (Bass Ground): Plucked low-register fundamental playing roots, 5ths, or walking bass lines.
   */
  public playWalkingBassNote(midiNote: number | NoteLike, durationSec: number, audioTime?: number) {
    if (!this.audioEnabled || !this.ctx) return;
    const rawMidi = typeof midiNote === 'number' ? midiNote : midiNote?.num ?? 48;
    const now =
      typeof audioTime === 'number'
        ? Math.max(this.ctx.currentTime + 0.002, audioTime)
        : this.ctx.currentTime + 0.004;
    const safeDur = Math.max(0.18, Math.min(1.5, durationSec));
    const stopTime = now + safeDur + 0.02;
    const freq = new Note(Math.max(28, Math.min(60, rawMidi))).getFrequency();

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

    let voiceId = 0;
    let cleanedUp = false;
    const cleanup = () => {
      if (cleanedUp) return;
      cleanedUp = true;
      this.activeVoices = this.activeVoices.filter(v => v.id !== voiceId);
      try {
        env.disconnect();
        filter.disconnect();
        osc.disconnect();
        subHarm.disconnect();
      } catch (e) {}
    };
    osc.onended = cleanup;
    voiceId = this.registerVoice(now, stopTime, null, [osc, subHarm], env, cleanup);

    osc.start(now);
    subHarm.start(now);
    osc.stop(stopTime);
    subHarm.stop(stopTime);
  }

  /**
   * Voice 3 (Rhythmic Pulse): Filtered woodblock/hi-hat click providing metrical stress
   * (beats 2 & 4 for Swing, or 1, 2, 3, 4 with drop-out bar support).
   */
  public playRhythmicPulseClick(accent: boolean, audioTime?: number) {
    if (!this.audioEnabled || !this.ctx) return;
    const now =
      typeof audioTime === 'number'
        ? Math.max(this.ctx.currentTime + 0.001, audioTime)
        : this.ctx.currentTime;
    const stopTime = now + 0.036;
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

    let voiceId = 0;
    let cleanedUp = false;
    const cleanup = () => {
      if (cleanedUp) return;
      cleanedUp = true;
      this.activeVoices = this.activeVoices.filter(v => v.id !== voiceId);
      try {
        gain.disconnect();
        filter.disconnect();
        osc.disconnect();
      } catch (e) {}
    };
    osc.onended = cleanup;
    voiceId = this.registerVoice(now, stopTime, null, [osc], gain, cleanup);

    osc.start(now);
    osc.stop(stopTime);
  }

  public isAccompanimentLooping(): boolean {
    return this.accompanimentActive;
  }

  /**
   * Starts the 3-Voice Procedural Accompaniment Loop (Pad + Bass + Rhythmic Pulse)
   * using the unified WebAudio lookahead PgTransportScheduler.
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

    const beats: Array<{
      chordIndex: number;
      beatInChord: number;
      durationBeats: number;
      voicingMidi: number[];
      bassLineMidi: number[];
      romanNns: string;
      concertSymbol: string;
    }> = [];

    spec.chords.forEach((ch, chordIndex) => {
      const durationBeats = Math.max(1, ch.durationBeats || 4);
      for (let b = 0; b < durationBeats; b++) {
        beats.push({
          chordIndex,
          beatInChord: b,
          durationBeats,
          voicingMidi: ch.voicingMidi,
          bassLineMidi: ch.bassLineMidi,
          romanNns: ch.romanNns,
          concertSymbol: ch.concertSymbol
        });
      }
    });

    if (beats.length === 0) return;

    this.accompanimentActive = true;
    const bpm = Math.max(45, Math.min(220, spec.tempoBpm || 108));
    const beatSec = 60 / bpm;
    let scheduledBeatCount = 0;
    let visualBeatCount = 0;

    this.accompanimentScheduler = new PgTransportScheduler({
      getAudioCtx: () => this.ctx,
      onScheduleAudioStep: (stepIdx, stepTime) => {
        if (!this.accompanimentActive) return;
        const beat = beats[stepIdx % beats.length];
        const barIdx = Math.floor(scheduledBeatCount / 4);
        scheduledBeatCount += 1;
        const isDropOutBar = Boolean(options.dropOutEveryFourthBar && barIdx % 4 === 3);

        if (beat.beatInChord === 0 && !isDropOutBar) {
          this.playRhodesPadVoicing(beat.voicingMidi, beat.durationBeats * beatSec * 0.92, stepTime);
        }

        if (!isDropOutBar) {
          const bassMidi =
            beat.bassLineMidi[beat.beatInChord % Math.max(1, beat.bassLineMidi.length)] || 48;
          if (
            spec.style === 'western_swing' ||
            spec.style === 'bebop_2_5_1' ||
            beat.beatInChord % 2 === 0
          ) {
            this.playWalkingBassNote(bassMidi, beatSec * 0.85, stepTime);
          }
        }

        const isSwingBackbeat = spec.style === 'western_swing' || spec.style === 'bebop_2_5_1';
        if (!isDropOutBar) {
          if (isSwingBackbeat) {
            if (beat.beatInChord % 2 === 1) {
              this.playRhythmicPulseClick(true, stepTime);
            }
          } else {
            this.playRhythmicPulseClick(beat.beatInChord === 0, stepTime);
          }
        }
      },
      onRenderPlayheadStep: stepIdx => {
        if (!this.accompanimentActive) return;
        const beat = beats[stepIdx % beats.length];
        const barCount = Math.floor(visualBeatCount / 4);
        visualBeatCount += 1;
        options.onBeat?.({
          chordIndex: beat.chordIndex,
          beatInChord: beat.beatInChord,
          barCount,
          romanNns: beat.romanNns,
          concertSymbol: beat.concertSymbol
        });
      }
    });

    this.accompanimentScheduler.start({
      totalSteps: beats.length,
      getStepDurationSec: () => beatSec,
      loop: true
    });
  }

  public stopAccompanimentLoop() {
    this.accompanimentActive = false;
    if (this.accompanimentScheduler) {
      this.accompanimentScheduler.stop();
      this.accompanimentScheduler = null;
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
    // Restore iOS/iPadOS playback routing after closing duplex PlayAndRecord mic session
    this.assertIosPlaybackSession();
    this.markHardwareUnlockNeeded();
    this.recoverAudioContext('lifecycle');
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
  public playMetronomeSubdivisionClick(
    kind: 'downbeat' | 'beat' | 'subdivision' = 'beat',
    audioTime?: number
  ) {
    if (!this.audioEnabled) return;
    this.init();
    if (!this.ctx) return;

    const now =
      typeof audioTime === 'number'
        ? Math.max(this.ctx.currentTime + 0.001, audioTime)
        : this.ctx.currentTime;
    const stopTime = now + 0.038;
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

    let voiceId = 0;
    let cleanedUp = false;
    const cleanup = () => {
      if (cleanedUp) return;
      cleanedUp = true;
      this.activeVoices = this.activeVoices.filter(v => v.id !== voiceId);
      try {
        env.disconnect();
        osc.disconnect();
      } catch (e) {}
    };
    osc.onended = cleanup;
    voiceId = this.registerVoice(now, stopTime, null, [osc], env, cleanup);

    osc.start(now);
    osc.stop(stopTime);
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
    const normalizedEvents = rawEvents
      .map(ev => {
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
      })
      .sort((a, b) => a.timeOffsetSec - b.timeOffsetSec);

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
    this.seqNextScheduleIdx = 0;

    const SCHEDULE_AHEAD_SEC = 0.24; // 240ms hardware lookahead window for resilience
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
          this.seqNextScheduleIdx = 0;
          for (const ev of this.seqEvents) {
            ev.scheduledInCycle = false;
          }
        } else {
          this.stopSequenceScheduler();
          onCompleteCb?.();
          return;
        }
      }

      // Schedule all events falling within [elapsed, elapsed + SCHEDULE_AHEAD_SEC] in O(1) amortized
      while (this.seqNextScheduleIdx < this.seqEvents.length) {
        const ev = this.seqEvents[this.seqNextScheduleIdx];
        if (ev.timeOffsetSec > elapsed + SCHEDULE_AHEAD_SEC) {
          break;
        }
        this.seqNextScheduleIdx++;
        if (!ev.scheduledInCycle) {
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

    // Drive visual playhead updates via requestAnimationFrame only when caller supplies onVisualStepChange
    if (
      onVisualStepChangeCb &&
      typeof window !== 'undefined' &&
      typeof window.requestAnimationFrame === 'function'
    ) {
      const pollVisualPlayhead = () => {
        if (!this.seqLookaheadTimer) return;
        const currentStep = this.getSequencePlayheadStep();
        if (currentStep >= 0 && currentStep !== this.seqLastVisualStep) {
          this.seqLastVisualStep = currentStep;
          onVisualStepChangeCb(currentStep);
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
    const idx = findActivePlayheadEventIndex(this.seqEvents, elapsed, 0.008);
    return idx >= 0 ? this.seqEvents[idx].stepIndex : -1;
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
    this.seqNextScheduleIdx = 0;
  }

  // ===========================================================================
  // 4-CHANNEL SATB VOICE-ISOLATED MIXER, POLYPHONIC PLAYBACK & CADENCE PRIMER
  // ===========================================================================

  private computeEffectiveSatbBusGain(voice: SatbVoiceId): number {
    const { muted, solo, gains } = this.satbVoiceMix;
    const baseGain = Math.max(0, Math.min(1.5, gains[voice] ?? 1));
    if (muted[voice]) return 0.0001;
    if (solo === 'outer') {
      return voice === 'S' || voice === 'B' ? baseGain : 0.0001;
    }
    if (solo === 'inner') {
      return voice === 'A' || voice === 'T' ? baseGain : 0.0001;
    }
    if (solo && solo !== voice) {
      return 0.0001;
    }
    return baseGain;
  }

  public getSatbVoiceMix(): SatbVoiceMixState {
    return {
      muted: { ...this.satbVoiceMix.muted },
      solo: this.satbVoiceMix.solo,
      gains: { ...this.satbVoiceMix.gains }
    };
  }

  public setSatbVoiceMix(partial: Partial<SatbVoiceMixState>): void {
    this.satbVoiceMix = {
      muted: partial.muted ? { ...this.satbVoiceMix.muted, ...partial.muted } : { ...this.satbVoiceMix.muted },
      solo: partial.solo !== undefined ? partial.solo : this.satbVoiceMix.solo,
      gains: partial.gains ? { ...this.satbVoiceMix.gains, ...partial.gains } : { ...this.satbVoiceMix.gains }
    };

    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    for (const v of SATB_VOICE_ORDER) {
      const bus = this.satbVoiceBuses[v];
      if (!bus) continue;
      const target = this.computeEffectiveSatbBusGain(v);
      try {
        bus.gain.gain.cancelScheduledValues(now);
        bus.gain.gain.setValueAtTime(Math.max(0.0001, bus.gain.gain.value || target), now);
        bus.gain.gain.linearRampToValueAtTime(target, now + 0.02);
      } catch {}
    }
  }

  /**
   * Plays a simultaneous 0ms-stagger SATB chord slice with per-voice routing.
   */
  public playSatbChordSlice(
    voices: Partial<Record<SatbVoiceId, number | null>>,
    durationSec = 1.25,
    audioTime?: number,
    timbreOverride: TimbreProfileId = 'grand_piano'
  ): void {
    if (!this.audioEnabled) return;
    this.init();
    const baseTime =
      typeof audioTime === 'number' ? audioTime : this.getCurrentAudioTime() + 0.005;

    for (const v of SATB_VOICE_ORDER) {
      const midi = voices[v];
      if (typeof midi !== 'number' || !Number.isFinite(midi)) continue;
      this.playNote(new Note(midi), {
        audioTime: baseTime,
        duration: durationSec,
        timbreOverride,
        voicePart: v
      });
    }
  }

  public stopSatbPlayback(): void {
    for (const timer of this.satbPlayheadTimers) {
      clearTimeout(timer);
    }
    this.satbPlayheadTimers = [];
  }

  /**
   * Plays a full polyphonic SatbScore with independent voice rhythms, merged ties,
   * live S/A/T/B bus isolation, and hardware-clock playhead callbacks.
   */
  public playSatbScore(
    score: SatbScore,
    opts: {
      timbre?: TimbreProfileId;
      startTick?: number;
      useModelSolution?: boolean;
      onTick?: (tick: number | null) => void;
      onComplete?: () => void;
    } = {}
  ): void {
    if (!this.audioEnabled) return;
    this.init();
    this.stopSatbPlayback();
    this.stopSequenceScheduler();
    if (!this.ctx) return;

    const timbre = opts.timbre || 'grand_piano';
    const startTick = opts.startTick ?? 0;
    const secPerQuarter = 60 / Math.max(30, Math.min(240, score.tempoBpm || 76));
    const secPerTick = secPerQuarter / TICKS_PER_QUARTER;
    const sourceVoices =
      opts.useModelSolution && score.modelSolution ? score.modelSolution : score.voices;

    const scheduledEvents: Array<{
      timeOffsetSec: number;
      durationSec: number;
      tick: number;
      midi: number;
      voice: SatbVoiceId;
    }> = [];

    let maxEndSec = 0;
    const tickSet = new Set<number>();

    for (const voice of SATB_VOICE_ORDER) {
      const events = [...(sourceVoices[voice] || [])].sort((a, b) => a.startTick - b.startTick);
      let idx = 0;
      while (idx < events.length) {
        const ev = events[idx];
        if (ev.startTick < startTick) {
          idx += 1;
          continue;
        }
        tickSet.add(ev.startTick);
        if (!ev.pitch) {
          idx += 1;
          continue;
        }
        const midi = spelledPitchToMidi(ev.pitch);
        let totalTicks = ev.durationTicks;
        let look = idx;
        while (
          events[look]?.tieToNext &&
          look + 1 < events.length &&
          events[look + 1].pitch &&
          spelledPitchToMidi(events[look + 1].pitch!) === midi
        ) {
          look += 1;
          totalTicks += events[look].durationTicks;
        }

        const timeOffsetSec = (ev.startTick - startTick) * secPerTick;
        const durationSec = Math.max(0.18, totalTicks * secPerTick * 0.96);
        maxEndSec = Math.max(maxEndSec, timeOffsetSec + durationSec);
        scheduledEvents.push({
          timeOffsetSec,
          durationSec,
          tick: ev.startTick,
          midi,
          voice
        });
        idx = look + 1;
      }
    }

    if (scheduledEvents.length === 0) {
      opts.onTick?.(null);
      opts.onComplete?.();
      return;
    }

    // Group events by startTick for hardware lookahead scheduler
    const byTick = new Map<number, typeof scheduledEvents>();
    for (const item of scheduledEvents) {
      const arr = byTick.get(item.tick) || [];
      arr.push(item);
      byTick.set(item.tick, arr);
    }
    const sortedTicks = Array.from(byTick.keys()).sort((a, b) => a - b);

    const seqPayload = sortedTicks.map((tick, idx) => {
      const group = byTick.get(tick)!;
      const offsetSec = (tick - startTick) * secPerTick;
      const nextTick = sortedTicks[idx + 1];
      const stepDur =
        nextTick !== undefined
          ? Math.max(0.05, (nextTick - tick) * secPerTick)
          : Math.max(0.4, Math.max(...group.map(g => g.durationSec)));
      return {
        stepIndex: tick,
        timeOffsetSec: offsetSec,
        durationSec: stepDur,
        triggerAudio: (audioTime: number) => {
          for (const item of group) {
            this.playNote(new Note(item.midi), {
              audioTime,
              duration: item.durationSec,
              timbreOverride: timbre,
              voicePart: item.voice
            });
          }
        }
      };
    });

    this.startSequenceScheduler({
      events: seqPayload,
      totalDurationSec: Math.max(0.2, maxEndSec),
      loop: false,
      onVisualStepChange: activeTick => {
        opts.onTick?.(activeTick);
      },
      onComplete: () => {
        opts.onTick?.(null);
        opts.onComplete?.();
      }
    });
  }

  /**
   * Plays a strict 4-part voice-led cadential primer (I - IV6/4 - I - V7 - I)
   * with zero parallel fifths or octaves, suitable for conservatory ear priming.
   */
  public playVoiceLedCadencePrimer(
    tonicPc: number,
    mode: 'major' | 'minor' = 'major',
    timbre: TimbreProfileId = 'grand_piano'
  ): void {
    if (!this.audioEnabled) return;
    this.init();
    const baseRoot = 48 + (((tonicPc % 12) + 12) % 12); // C3..B3 range
    const thirdIv = mode === 'minor' ? 3 : 4;
    const sixthIv = mode === 'minor' ? 8 : 9;

    // Strict SATB voice-led progression:
    // I (B:1, T:5, A:1+8, S:3+8) -> IV6/4 (B:1, T:6, A:1+8, S:4+8) -> I -> V6/5 (B:7, T:5, A:2+8, S:4+8) -> I (B:1, T:5, A:1+8, S:3+8)
    const chords: Array<{ voices: Record<SatbVoiceId, number>; offsetSec: number; durSec: number }> = [
      {
        // I
        voices: {
          B: baseRoot,
          T: baseRoot + 7,
          A: baseRoot + 12,
          S: baseRoot + 12 + thirdIv
        },
        offsetSec: 0,
        durSec: 0.65
      },
      {
        // IV6/4 (Pedal 6/4: bass holds tonic, T steps 5->6, S steps 3->4)
        voices: {
          B: baseRoot,
          T: baseRoot + sixthIv,
          A: baseRoot + 12,
          S: baseRoot + 17
        },
        offsetSec: 0.55,
        durSec: 0.65
      },
      {
        // V7 (root-5th-7th-3rd: B:G, T:D, A:F, S:B -> no parallel 5ths/8ves!)
        voices: {
          B: baseRoot - 5,
          T: baseRoot + 2,
          A: baseRoot + 5,
          S: baseRoot + 11
        },
        offsetSec: 1.1,
        durSec: 0.7
      },
      {
        // I (B:C, T:E, A:E? No: T steps D->C, A steps F->E, S steps B->C -> complete triad with B:C, T:G or B:C, T:C, A:E, S:C)
        // Even cleaner: V7 (B:G2, T:B3? Wait: let's check B:G2(-5), T:D3(+2), A:F3(+5), S:B3(+11) -> I (B:C3(0), T:C3(+0)? No, B:C3, T:E3(+4), A:E3+0? Let's voice V7 as B:G2(-5), T:D3(+2), A:F3(+5), S:B3(+11)? Wait: +2 to +4 is E3, +5 to +4 is E3. Better: B:G2(-5), T:G3(+7), A:F3(+5) -> nope, use B:G2(-5), T:F3(+5), A:B3(+11), S:D4(+14) -> I: B:C3(0), T:E3(+4), A:C4(+12), S:C4(+12)? Even better: S:D4->C4, A:B3->C4, T:F3->E3, B:G2->C3, or V6/5 B:B2(-1)->C3(0), T:G3(+7)->G3(+7), A:F3(+5)->E3(+4), S:D4(+14)->C4(+12)!)
        voices: {
          B: baseRoot,
          T: baseRoot + 7,
          A: baseRoot + 12 + thirdIv,
          S: baseRoot + 12
        },
        offsetSec: 1.75,
        durSec: 1.15
      }
    ];

    // Refine Chord 3 (V6/5) so every voice moves cleanly with zero parallels into Chord 4 (I):
    // V6/5: B = LT (baseRoot - 1), T = 5 (baseRoot + 7), A = 4 (baseRoot + 17? Wait: baseRoot + 5 is F3, below T=G3! So T = baseRoot + 5 (F3), A = baseRoot + 7 (G3), S = baseRoot + 14 (D4)) ->
    // Resolves to I: B: LT->1 (baseRoot), T: 4->3 (baseRoot + thirdIv), A: 5->5 (baseRoot + 7), S: 2->1 (baseRoot + 12)!!
    // Check spacing: S(C4)-A(G3)=5st, A(G3)-T(E3)=3st, T(E3)-B(C3)=4st! And in V6/5: S(D4)-A(G3)=7st, A(G3)-T(F3)=2st, T(F3)-B(B2)=6st! Zero parallels, zero crossing, zero spacing errors!
    chords[2] = {
      voices: {
        B: baseRoot - 1,
        T: baseRoot + 5,
        A: baseRoot + 7,
        S: baseRoot + 14
      },
      offsetSec: 1.1,
      durSec: 0.7
    };
    chords[3] = {
      voices: {
        B: baseRoot,
        T: baseRoot + thirdIv,
        A: baseRoot + 7,
        S: baseRoot + 12
      },
      offsetSec: 1.75,
      durSec: 1.15
    };

    const startTime = this.getCurrentAudioTime() + 0.03;
    for (const c of chords) {
      this.playSatbChordSlice(c.voices, c.durSec, startTime + c.offsetSec, timbre);
    }
  }
}

export const soundEngine = new SoundEngine();

/**
 * Keeps WebAudio unlocked on iPadOS / iOS across interruptions, backgrounding,
 * hardware Ring/Silent mute switches, and multi-tab focus transitions.
 * Gesture & lifecycle listeners remain permanently registered with a fast healthy no-op path.
 */
export function initIpadOsAudioSessionUnlock(getAudioContext: () => AudioContext | null) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const INPUT_EVENTS = ['pointerdown', 'touchstart', 'touchend', 'keydown', 'click'] as const;

  const unlockAudio = () => {
    try {
      const ctx = getAudioContext();
      if (ctx && ctx.state === 'running' && !soundEngine.needsRecovery()) {
        return;
      }
      soundEngine.recoverAudioContext('gesture');
    } catch (_) {
      // Ignore non-fatal audio unlock errors in headless or restricted contexts
    }
  };

  INPUT_EVENTS.forEach(evt => {
    window.addEventListener(evt, unlockAudio, { passive: true, capture: true });
  });

  document.addEventListener('visibilitychange', () => {
    soundEngine.markHardwareUnlockNeeded();
    if (document.visibilityState === 'visible') {
      soundEngine.recoverAudioContext('lifecycle');
    }
  });

  window.addEventListener('pageshow', () => {
    soundEngine.markHardwareUnlockNeeded();
    soundEngine.recoverAudioContext('lifecycle');
  });

  window.addEventListener('pagehide', () => {
    soundEngine.markHardwareUnlockNeeded();
  });

  window.addEventListener('focus', () => {
    soundEngine.recoverAudioContext('lifecycle');
  });
}

/**
 * Hardware-clock WebAudio Lookahead Scheduler for Picking Drills, Scale Runs & Tab Writer.
 * Schedules audio synthesis strictly on `audioCtx.currentTime` and drives DOM highlights via `requestAnimationFrame`.
 */
export class PgTransportScheduler {
  private getAudioCtx: () => AudioContext | null;
  private onScheduleAudioStep?: (stepIndex: number, stepTime: number, stepDurationSec: number) => void;
  private onRenderPlayheadStep?: (stepIndex: number) => void;
  private lookaheadMs = 25.0;
  private scheduleAheadSec = 0.12;
  private isPlaying = false;
  private currentStep = 0;
  private nextNoteTime = 0;
  private timerId: ReturnType<typeof setInterval> | null = null;
  private rafId: number | null = null;
  private visualQueue: Array<{ stepIndex: number; time: number }> = [];
  private lastRenderedStep = -1;
  private getStepDurationSec: (stepIndex: number) => number = () => 0.25;
  private totalSteps = 1;
  private loop = true;
  private onComplete?: () => void;

  constructor({
    getAudioCtx,
    onScheduleAudioStep,
    onRenderPlayheadStep
  }: {
    getAudioCtx: () => AudioContext | null;
    onScheduleAudioStep?: (stepIndex: number, stepTime: number, stepDurationSec: number) => void;
    onRenderPlayheadStep?: (stepIndex: number) => void;
  }) {
    this.getAudioCtx = getAudioCtx;
    this.onScheduleAudioStep = onScheduleAudioStep;
    this.onRenderPlayheadStep = onRenderPlayheadStep;
  }

  public start({
    startStep = 0,
    totalSteps,
    getStepDurationSec,
    loop = true,
    onComplete
  }: {
    startStep?: number;
    totalSteps: number;
    getStepDurationSec: (stepIndex: number) => number;
    loop?: boolean;
    onComplete?: () => void;
  }) {
    this.stop();
    const ctx = this.getAudioCtx();
    if (!ctx) return;
    if (ctx.state !== 'running') {
      ctx.resume().catch(() => {});
    }

    this.isPlaying = true;
    this.currentStep = startStep;
    this.totalSteps = Math.max(1, totalSteps);
    this.getStepDurationSec = getStepDurationSec;
    this.loop = loop;
    this.onComplete = onComplete;
    this.visualQueue = [];
    this.lastRenderedStep = -1;
    this.nextNoteTime = ctx.currentTime + 0.04;

    this.timerId = setInterval(() => this.schedulerTick(), this.lookaheadMs);
    this.schedulerTick();
    if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
      this.rafLoop();
    }
  }

  private schedulerTick() {
    if (!this.isPlaying) return;
    const ctx = this.getAudioCtx();
    if (!ctx) return;
    while (this.nextNoteTime < ctx.currentTime + this.scheduleAheadSec) {
      const stepIdx = this.currentStep;
      const stepTime = this.nextNoteTime;
      const durSec = Math.max(0.03, this.getStepDurationSec(stepIdx));

      this.onScheduleAudioStep?.(stepIdx, stepTime, durSec);
      this.visualQueue.push({ stepIndex: stepIdx, time: stepTime });

      this.nextNoteTime += durSec;
      this.currentStep += 1;
      if (this.currentStep >= this.totalSteps) {
        if (this.loop) {
          this.currentStep = 0;
        } else {
          this.isPlaying = false;
          if (this.timerId) {
            clearInterval(this.timerId);
            this.timerId = null;
          }
          const remainingMs = Math.max(20, (this.nextNoteTime - ctx.currentTime) * 1000);
          setTimeout(() => {
            this.onComplete?.();
          }, remainingMs);
          break;
        }
      }
    }
  }

  private rafLoop() {
    if (!this.isPlaying && this.visualQueue.length === 0) return;
    const ctx = this.getAudioCtx();
    const now = ctx ? ctx.currentTime : 0;
    let latestStep = this.lastRenderedStep;

    while (this.visualQueue.length > 0 && this.visualQueue[0].time <= now + 0.008) {
      latestStep = this.visualQueue.shift()!.stepIndex;
    }

    if (latestStep !== this.lastRenderedStep && latestStep >= 0) {
      this.lastRenderedStep = latestStep;
      this.onRenderPlayheadStep?.(latestStep);
    }

    if (this.isPlaying || this.visualQueue.length > 0) {
      this.rafId = window.requestAnimationFrame(() => this.rafLoop());
    }
  }

  public stop() {
    this.isPlaying = false;
    if (this.timerId) clearInterval(this.timerId);
    if (this.rafId && typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function') {
      window.cancelAnimationFrame(this.rafId);
    }
    this.timerId = null;
    this.rafId = null;
    this.visualQueue = [];
  }
}

initIpadOsAudioSessionUnlock(() => soundEngine.getAudioContext());



