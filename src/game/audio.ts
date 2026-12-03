import { BiomeId } from './types';

interface BiomeTrackSpec {
  bpm: number;
  scaleHz: number[];
  bassHz: number[];
  melodyPattern: number[]; // -1 = rest, 0..N = scale index
  bassPattern: number[];
  wave: OscillatorType;
  padWave: OscillatorType;
  brightness: number;
}

const BIOME_TRACKS: Record<BiomeId, BiomeTrackSpec> = {
  peach: {
    bpm: 96,
    scaleHz: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25], // C major pentatonic
    bassHz: [130.81, 146.83, 164.81, 196.0],
    melodyPattern: [0, -1, 2, 4, 5, -1, 4, 2, 3, -1, 4, 5, 7, -1, 5, 4],
    bassPattern: [0, -1, -1, -1, 2, -1, -1, -1, 3, -1, -1, -1, 1, -1, 3, -1],
    wave: 'triangle',
    padWave: 'sine',
    brightness: 1.0,
  },
  meadow: {
    bpm: 106,
    scaleHz: [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99], // D major pentatonic
    bassHz: [146.83, 164.81, 196.0, 220.0],
    melodyPattern: [2, 4, 5, -1, 7, 5, 4, -1, 3, 5, 4, 2, 0, -1, 2, 4],
    bassPattern: [0, -1, 2, -1, 3, -1, 2, -1, 1, -1, 3, -1, 0, -1, 3, -1],
    wave: 'sine',
    padWave: 'triangle',
    brightness: 1.15,
  },
  frost: {
    bpm: 84,
    scaleHz: [329.63, 392.0, 440.0, 493.88, 587.33, 659.25, 783.99, 880.0], // E minor pentatonic / airy
    bassHz: [164.81, 146.83, 130.81, 196.0],
    melodyPattern: [5, -1, 7, -1, 6, 4, 5, -1, 3, -1, 5, -1, 4, 2, 0, -1],
    bassPattern: [0, -1, -1, -1, 1, -1, -1, -1, 2, -1, -1, -1, 3, -1, -1, -1],
    wave: 'sine',
    padWave: 'sine',
    brightness: 1.3,
  },
  sakura: {
    bpm: 90,
    scaleHz: [293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99], // Yo pentatonic
    bassHz: [146.83, 196.0, 130.81, 164.81],
    melodyPattern: [0, 2, 3, -1, 5, -1, 4, 3, 2, -1, 3, 5, 6, -1, 5, 3],
    bassPattern: [0, -1, -1, 1, 2, -1, -1, 1, 0, -1, 3, -1, 1, -1, -1, -1],
    wave: 'triangle',
    padWave: 'sine',
    brightness: 1.05,
  },
  twilight: {
    bpm: 88,
    scaleHz: [220.0, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33], // A minor pentatonic
    bassHz: [110.0, 130.81, 146.83, 164.81],
    melodyPattern: [0, 3, 4, 5, -1, 7, 5, 4, 3, -1, 5, 4, 2, 3, 0, -1],
    bassPattern: [0, -1, -1, -1, 1, -1, -1, -1, 2, -1, -1, -1, 3, -1, 0, -1],
    wave: 'sine',
    padWave: 'triangle',
    brightness: 0.9,
  },
};

/**
 * 100% Free Procedural Web Audio Soundtrack & SFX Engine.
 * Synthesizes warm biome-matched puzzle music + tactile stretch/wall/victory sounds
 * with zero external audio files or paid API dependencies.
 */
class LongcatAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private musicEnabled = true;
  private sfxEnabled = true;
  private currentBiome: BiomeId = 'peach';
  private stepIndex = 0;
  private timerId: number | null = null;
  private nextNoteTime = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.85;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicEnabled ? 0.24 : 0;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxEnabled ? 0.55 : 0;
      this.sfxGain.connect(this.masterGain);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (ctx && this.musicEnabled && this.timerId === null) {
      this.startMusicLoop();
    }
  }

  public setBiome(biome: BiomeId): void {
    this.currentBiome = biome;
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    const ctx = this.ensureContext();
    if (this.musicGain && ctx) {
      this.musicGain.gain.setTargetAtTime(enabled ? 0.24 : 0, ctx.currentTime, 0.08);
    }
    if (enabled && ctx && this.timerId === null) {
      this.startMusicLoop();
    } else if (!enabled && this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  public setSfxEnabled(enabled: boolean): void {
    this.sfxEnabled = enabled;
    const ctx = this.ensureContext();
    if (this.sfxGain && ctx) {
      this.sfxGain.gain.setTargetAtTime(enabled ? 0.55 : 0, ctx.currentTime, 0.04);
    }
  }

  private startMusicLoop(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
    }
    this.nextNoteTime = ctx.currentTime + 0.05;
    this.timerId = window.setInterval(() => {
      if (!this.ctx || !this.musicEnabled) return;
      const spec = BIOME_TRACKS[this.currentBiome];
      const stepDur = 60 / spec.bpm / 2; // eighth notes
      while (this.nextNoteTime < this.ctx.currentTime + 0.16) {
        this.scheduleMusicStep(this.nextNoteTime, this.stepIndex, spec, stepDur);
        this.nextNoteTime += stepDur;
        this.stepIndex = (this.stepIndex + 1) % spec.melodyPattern.length;
      }
    }, 55);
  }

  private scheduleMusicStep(
    time: number,
    step: number,
    spec: BiomeTrackSpec,
    stepDur: number,
  ): void {
    if (!this.ctx || !this.musicGain) return;

    const melNote = spec.melodyPattern[step];
    if (melNote >= 0) {
      const freq = spec.scaleHz[melNote % spec.scaleHz.length];
      // Slight octave sparkle on bar 2
      const octaveMul = step === 12 ? 2 : 1;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = spec.wave;
      osc.frequency.setValueAtTime(freq * octaveMul, time);

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(0.18, time + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0008, time + stepDur * 1.65);

      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(time);
      osc.stop(time + stepDur * 1.75);
    }

    const bassNote = spec.bassPattern[step];
    if (bassNote >= 0) {
      const freq = spec.bassHz[bassNote % spec.bassHz.length];
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = spec.padWave;
      osc.frequency.setValueAtTime(freq, time);

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(0.22, time + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, time + stepDur * 3.2);

      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(time);
      osc.stop(time + stepDur * 3.3);
    }
  }

  /** Ascending marimba tick played for each tile the cat stretches over */
  public playSlideStep(stepNumber: number): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const spec = BIOME_TRACKS[this.currentBiome];
    const baseFreq = spec.scaleHz[stepNumber % spec.scaleHz.length];
    const octave = stepNumber >= spec.scaleHz.length ? 1.5 : 1.0;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq * octave, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * octave * 1.06, now + 0.045);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  /** Cushioned tactile wall thud on landing */
  public playWallThud(intensity = 1): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(145 + intensity * 25, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.085);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.32 * Math.min(1.2, intensity), now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  /** Soft pillow boing when stopping on a Cushion tile */
  public playCushionBoing(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.07);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.16);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.28, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  /** Shimmering chord on Portal warp */
  public playPortalWarp(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const freqs = [523.25, 659.25, 987.77];

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f * 0.85, now + idx * 0.02);
      osc.frequency.exponentialRampToValueAtTime(f * 1.2, now + idx * 0.02 + 0.14);

      gain.gain.setValueAtTime(0.001, now + idx * 0.02);
      gain.gain.linearRampToValueAtTime(0.16, now + idx * 0.02 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.02 + 0.18);

      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + idx * 0.02);
      osc.stop(now + idx * 0.02 + 0.19);
    });
  }

  /** Gentle bump when trying to slide into an adjacent wall/body */
  public playBlockedBump(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.07);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.1, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  /** Snappy reverse pop on Undo */
  public playUndo(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.09);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  /** Sympathetic downward sigh when trapped with gaps left */
  public playTrapped(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const notes = [330, 293.66, 246.94];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.085;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.18, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.16);
    });
  }

  /** Bright joyful victory fanfare + cute synthesized cat purr-chirp */
  public playVictory(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51];

    chord.forEach((freq, i) => {
      const t = now + i * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === chord.length - 1 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.24, t + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);

      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.45);
    });

    // Cute upbeat "mrrp!" upward chirp
    const chirpTime = now + 0.28;
    const chirp = ctx.createOscillator();
    const chirpGain = ctx.createGain();
    chirp.type = 'sine';
    chirp.frequency.setValueAtTime(540, chirpTime);
    chirp.frequency.exponentialRampToValueAtTime(890, chirpTime + 0.11);
    chirp.frequency.exponentialRampToValueAtTime(760, chirpTime + 0.18);

    chirpGain.gain.setValueAtTime(0.001, chirpTime);
    chirpGain.gain.linearRampToValueAtTime(0.18, chirpTime + 0.02);
    chirpGain.gain.exponentialRampToValueAtTime(0.001, chirpTime + 0.2);

    chirp.connect(chirpGain);
    chirpGain.connect(this.sfxGain);
    chirp.start(chirpTime);
    chirp.stop(chirpTime + 0.21);
  }

  public dispose(): void {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export const audioEngine = new LongcatAudioEngine();
