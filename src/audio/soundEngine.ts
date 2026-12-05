import type { FighterForm } from '../types/game';

export type SynthTrackId = 1 | 2 | 3;

export interface SynthTrackMeta {
  id: SynthTrackId;
  bpm: number;
  titleRu: string;
  titleEn: string;
  titleZh: string;
}

export const SYNTH_TRACKS: Record<SynthTrackId, SynthTrackMeta> = {
  1: {
    id: 1,
    bpm: 126,
    titleRu: 'Неон Фелис Пульс',
    titleEn: 'Neon Felis Pulse',
    titleZh: '霓虹猫脉冲',
  },
  2: {
    id: 2,
    bpm: 134,
    titleRu: 'Гипер-Зверь Старт',
    titleEn: 'Hyper-Beast Ignition',
    titleZh: '超兽点火',
  },
  3: {
    id: 3,
    bpm: 140,
    titleRu: 'Омега Овердрайв',
    titleEn: 'Omega Core Overdrive',
    titleZh: '欧米茄超载',
  },
};

interface TrackPattern {
  bpm: number;
  bass: number[]; // 16-step Hz (0 = rest)
  arp: number[]; // 16-step Hz
  lead: number[]; // 16-step Hz (0 = rest)
  kicks: number[]; // 16 steps 0/1
  snares: number[]; // 16 steps 0/1
}

const TRACK_PATTERNS: Record<SynthTrackId, TrackPattern> = {
  // Track 1: D-minor cyber-fighting synthwave pulse
  1: {
    bpm: 126,
    bass: [73.42, 73.42, 0, 73.42, 87.31, 87.31, 0, 65.41, 73.42, 73.42, 0, 98.0, 82.41, 82.41, 65.41, 87.31],
    arp: [293.66, 349.23, 440.0, 523.25, 440.0, 349.23, 293.66, 440.0, 261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 293.66, 349.23],
    lead: [587.33, 0, 523.25, 0, 659.25, 0, 587.33, 440.0, 0, 523.25, 587.33, 0, 698.46, 0, 659.25, 523.25],
    kicks: [1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1, 0, 0, 0],
    snares: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0],
  },
  // Track 2: E-minor Digimon-inspired high-energy cyber-beast beat
  2: {
    bpm: 134,
    bass: [82.41, 164.81, 82.41, 164.81, 98.0, 196.0, 98.0, 82.41, 73.42, 146.83, 73.42, 146.83, 110.0, 98.0, 82.41, 73.42],
    arp: [329.63, 392.0, 493.88, 659.25, 493.88, 392.0, 329.63, 493.88, 293.66, 369.99, 440.0, 587.33, 440.0, 369.99, 329.63, 493.88],
    lead: [659.25, 0, 783.99, 659.25, 987.77, 0, 880.0, 783.99, 659.25, 587.33, 659.25, 0, 783.99, 880.0, 987.77, 0],
    kicks: [1, 0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1, 0, 1, 0],
    snares: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
  },
  // Track 3: C#-minor heroic Transformers-style climax overdrive
  3: {
    bpm: 140,
    bass: [69.3, 138.59, 69.3, 138.59, 55.0, 110.0, 61.74, 123.47, 69.3, 138.59, 69.3, 138.59, 82.41, 77.78, 61.74, 55.0],
    arp: [277.18, 329.63, 415.3, 554.37, 440.0, 554.37, 659.25, 493.88, 277.18, 329.63, 415.3, 554.37, 493.88, 415.3, 329.63, 277.18],
    lead: [554.37, 554.37, 659.25, 0, 830.61, 0, 739.99, 659.25, 554.37, 0, 659.25, 830.61, 987.77, 0, 830.61, 659.25],
    kicks: [1, 0, 0, 1, 1, 0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 1],
    snares: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0],
  },
};

/**
 * Procedural Web Audio API sound, 3-track cyber-fighting synth sequencer & stadium crowd applause.
 * Zero external audio assets required.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private musicTimer: number | null = null;
  private musicPlaying = false;
  private musicStep = 0;
  private currentTrack: SynthTrackId = 1;
  private trackListeners = new Set<(track: SynthTrackId) => void>();

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.78;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.24;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.85;
      this.sfxGain.connect(this.masterGain);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const length = Math.floor(ctx.sampleRate * 1.2);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(mute ? 0 : 0.78, this.ctx.currentTime, 0.03);
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public getMusicTrack(): SynthTrackId {
    return this.currentTrack;
  }

  public getTrackMeta(id?: SynthTrackId): SynthTrackMeta {
    return SYNTH_TRACKS[id ?? this.currentTrack];
  }

  public onTrackChange(cb: (track: SynthTrackId) => void): () => void {
    this.trackListeners.add(cb);
    return () => {
      this.trackListeners.delete(cb);
    };
  }

  public setMusicTrack(id: SynthTrackId): void {
    if (this.currentTrack === id) return;
    this.currentTrack = id;
    this.musicStep = 0;
    this.trackListeners.forEach((cb) => cb(id));
  }

  public cycleMusicTrack(): SynthTrackId {
    const next: SynthTrackId = this.currentTrack === 1 ? 2 : this.currentTrack === 2 ? 3 : 1;
    this.setMusicTrack(next);
    if (!this.musicPlaying) {
      this.startMusic();
    }
    return next;
  }

  public startMusic(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.musicPlaying) return;
    this.musicPlaying = true;
    this.musicStep = 0;

    const triggerKick = (now: number) => {
      if (!this.ctx || !this.musicGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(132, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.11);
      gain.gain.setValueAtTime(0.46, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.15);
    };

    const triggerSnare = (now: number) => {
      if (!this.ctx || !this.musicGain) return;
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.getNoiseBuffer(this.ctx);
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.setValueAtTime(1950, now);
      hp.Q.value = 1.2;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      noise.connect(hp);
      hp.connect(gain);
      gain.connect(this.musicGain);
      noise.start(now);
      noise.stop(now + 0.13);
    };

    const triggerHat = (now: number, open = false) => {
      if (!this.ctx || !this.musicGain) return;
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.getNoiseBuffer(this.ctx);
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(7200, now);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(open ? 0.11 : 0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (open ? 0.09 : 0.04));
      noise.connect(hp);
      hp.connect(gain);
      gain.connect(this.musicGain);
      noise.start(now);
      noise.stop(now + (open ? 0.1 : 0.045));
    };

    const scheduleStep = () => {
      if (!this.musicPlaying || !this.ctx || !this.musicGain) return;
      const pat = TRACK_PATTERNS[this.currentTrack];
      const stepDurMs = Math.round((60 / pat.bpm / 4) * 1000); // 16th note
      const stepSec = stepDurMs / 1000;
      const now = this.ctx.currentTime;
      const idx = this.musicStep % 16;

      // 1) Drums
      if (pat.kicks[idx]) triggerKick(now);
      if (pat.snares[idx]) triggerSnare(now);
      if (idx % 2 === 1 || idx % 4 === 2) triggerHat(now, idx % 4 === 2);

      // 2) Driving Synth Bass
      const bassHz = pat.bass[idx];
      if (bassHz > 0) {
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();
        osc.type = this.currentTrack === 3 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(bassHz, now);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(this.currentTrack === 3 ? 620 : 440, now);
        filter.frequency.exponentialRampToValueAtTime(140, now + stepSec * 1.4);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.32, now + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.001, now + stepSec * 1.45);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + stepSec * 1.5);
      }

      // 3) Cyber Arp Shimmer
      const arpHz = pat.arp[idx];
      if (arpHz > 0) {
        const arpOsc = this.ctx.createOscillator();
        const arpGain = this.ctx.createGain();
        arpOsc.type = 'sine';
        arpOsc.frequency.setValueAtTime(arpHz, now);
        arpGain.gain.setValueAtTime(0.001, now);
        arpGain.gain.linearRampToValueAtTime(0.075, now + 0.015);
        arpGain.gain.exponentialRampToValueAtTime(0.001, now + stepSec * 1.6);
        arpOsc.connect(arpGain);
        arpGain.connect(this.musicGain);
        arpOsc.start(now);
        arpOsc.stop(now + stepSec * 1.65);
      }

      // 4) Heroic Synth Lead
      const leadHz = pat.lead[idx];
      if (leadHz > 0) {
        const leadOsc = this.ctx.createOscillator();
        const leadFilter = this.ctx.createBiquadFilter();
        const leadGain = this.ctx.createGain();
        leadOsc.type = this.currentTrack === 2 ? 'square' : 'sawtooth';
        leadOsc.frequency.setValueAtTime(leadHz, now);

        leadFilter.type = 'lowpass';
        leadFilter.frequency.setValueAtTime(2200, now);
        leadFilter.frequency.exponentialRampToValueAtTime(820, now + stepSec * 2.1);

        leadGain.gain.setValueAtTime(0.001, now);
        leadGain.gain.linearRampToValueAtTime(0.11, now + 0.02);
        leadGain.gain.exponentialRampToValueAtTime(0.001, now + stepSec * 2.2);

        leadOsc.connect(leadFilter);
        leadFilter.connect(leadGain);
        leadGain.connect(this.musicGain);
        leadOsc.start(now);
        leadOsc.stop(now + stepSec * 2.25);
      }

      this.musicStep++;
      this.musicTimer = window.setTimeout(scheduleStep, stepDurMs);
    };

    scheduleStep();
  }

  public stopMusic(): void {
    this.musicPlaying = false;
    if (this.musicTimer !== null) {
      clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public playCrowdApplause(intense = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const duration = intense ? 1.85 : 1.3;
    const noiseBuf = this.getNoiseBuffer(ctx);

    // 1) Continuous stadium crowd wash
    const wash = ctx.createBufferSource();
    wash.buffer = noiseBuf;
    wash.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(950, now);
    filter.frequency.exponentialRampToValueAtTime(1650, now + duration * 0.4);
    filter.Q.value = 0.85;

    const washGain = ctx.createGain();
    washGain.gain.setValueAtTime(0.001, now);
    washGain.gain.linearRampToValueAtTime(intense ? 0.28 : 0.19, now + 0.18);
    washGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    wash.connect(filter);
    filter.connect(washGain);
    washGain.connect(this.sfxGain);
    wash.start(now);
    wash.stop(now + duration + 0.05);

    // 2) Staggered distinct paw-clap transients
    const clapCount = intense ? 14 : 9;
    for (let i = 0; i < clapCount; i++) {
      const t = now + 0.05 + (i / clapCount) * (duration * 0.72) + (i % 2) * 0.03;
      const clap = ctx.createBufferSource();
      clap.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1350 + (i % 4) * 280, t);
      bp.Q.value = 2.0;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
      clap.connect(bp);
      bp.connect(g);
      g.connect(this.sfxGain);
      clap.start(t);
      clap.stop(t + 0.065);
    }
  }

  public playStandingOvation(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const duration = 2.8;
    const noiseBuf = this.getNoiseBuffer(ctx);

    // Rich two-band stadium roar & cheering swell that rises then subsides naturally
    [620, 1480].forEach((freq, idx) => {
      const wash = ctx.createBufferSource();
      wash.buffer = noiseBuf;
      wash.loop = true;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(freq, now);
      bp.frequency.exponentialRampToValueAtTime(freq * 1.45, now + 0.55);
      bp.frequency.exponentialRampToValueAtTime(freq * 0.9, now + duration);
      bp.Q.value = idx === 0 ? 0.65 : 1.1;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(idx === 0 ? 0.34 : 0.24, now + 0.26);
      g.gain.setValueAtTime(idx === 0 ? 0.3 : 0.2, now + 1.55);
      g.gain.exponentialRampToValueAtTime(0.001, now + duration);

      wash.connect(bp);
      bp.connect(g);
      g.connect(this.sfxGain!);
      wash.start(now);
      wash.stop(now + duration + 0.06);
    });

    // Rolling thunder of individual stadium claps (24 staggered claps tapering off)
    const clapCount = 24;
    for (let i = 0; i < clapCount; i++) {
      const progress = i / clapCount;
      const t = now + 0.08 + progress * 2.25 + (i % 3) * 0.02;
      const clap = ctx.createBufferSource();
      clap.buffer = noiseBuf;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1180 + (i % 5) * 310, t);
      bp.Q.value = 1.8;

      const amp = 0.17 * (1 - progress * 0.55);
      const g = ctx.createGain();
      g.gain.setValueAtTime(amp, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);

      clap.connect(bp);
      bp.connect(g);
      g.connect(this.sfxGain);
      clap.start(t);
      clap.stop(t + 0.07);
    }

    // Celebratory stadium crowd cheer whistle / horn shimmer
    [587.33, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t = now + 0.12 + i * 0.09;
      osc.frequency.setValueAtTime(freq * 0.94, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.05, t + 0.24);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.075, t + 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.52);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.55);
    });
  }

  public playClick(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.06);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playDash(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.15);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playJump(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.14);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playLevelUp(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.07;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  public playMelee(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(780, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.12);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.14);

    const ring = ctx.createOscillator();
    const ringGain = ctx.createGain();
    ring.type = 'sine';
    ring.frequency.setValueAtTime(1680, now);
    ring.frequency.exponentialRampToValueAtTime(1120, now + 0.11);
    ringGain.gain.setValueAtTime(0.11, now);
    ringGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    ring.connect(ringGain);
    ringGain.connect(this.sfxGain);
    ring.start(now);
    ring.stop(now + 0.13);
  }

  public playPlasma(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1150, now);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.18);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, now);
    filter.Q.value = 3;

    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  public playWhip(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(1420, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.2);

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.23);
  }

  public playHit(heavy = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(heavy ? 185 : 150, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + (heavy ? 0.24 : 0.14));

    gain.gain.setValueAtTime(heavy ? 0.52 : 0.36, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.26 : 0.15));

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + (heavy ? 0.28 : 0.16));

    const crunch = ctx.createOscillator();
    const crunchGain = ctx.createGain();
    crunch.type = 'sawtooth';
    crunch.frequency.setValueAtTime(heavy ? 520 : 410, now);
    crunch.frequency.exponentialRampToValueAtTime(90, now + 0.09);
    crunchGain.gain.setValueAtTime(heavy ? 0.24 : 0.14, now);
    crunchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    crunch.connect(crunchGain);
    crunchGain.connect(this.sfxGain);
    crunch.start(now);
    crunch.stop(now + 0.11);
  }

  public playBlock(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(1320, now + 0.08);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playLowKick(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(115, now + 0.14);
    gain.gain.setValueAtTime(0.26, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playSpinKick(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const whoosh = ctx.createOscillator();
    const wGain = ctx.createGain();
    whoosh.type = 'sawtooth';
    whoosh.frequency.setValueAtTime(280, now);
    whoosh.frequency.exponentialRampToValueAtTime(840, now + 0.11);
    whoosh.frequency.exponentialRampToValueAtTime(170, now + 0.22);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(620, now);
    filter.Q.value = 2.2;

    wGain.gain.setValueAtTime(0.22, now);
    wGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    whoosh.connect(filter);
    filter.connect(wGain);
    wGain.connect(this.sfxGain);
    whoosh.start(now);
    whoosh.stop(now + 0.25);
  }

  public playElbowKnee(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(260, now);
    thud.frequency.exponentialRampToValueAtTime(52, now + 0.16);
    thudGain.gain.setValueAtTime(0.38, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    thud.connect(thudGain);
    thudGain.connect(this.sfxGain);
    thud.start(now);
    thud.stop(now + 0.18);

    const crack = ctx.createOscillator();
    const crackGain = ctx.createGain();
    crack.type = 'sawtooth';
    crack.frequency.setValueAtTime(920, now);
    crack.frequency.exponentialRampToValueAtTime(240, now + 0.08);
    crackGain.gain.setValueAtTime(0.18, now);
    crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    crack.connect(crackGain);
    crackGain.connect(this.sfxGain);
    crack.start(now);
    crack.stop(now + 0.1);
  }

  public playBodyKick(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    // Deep hollow rib/liver impact
    const thump = ctx.createOscillator();
    const tGain = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(165, now);
    thump.frequency.exponentialRampToValueAtTime(48, now + 0.19);
    tGain.gain.setValueAtTime(0.42, now);
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
    thump.connect(tGain);
    tGain.connect(this.sfxGain);
    thump.start(now);
    thump.stop(now + 0.22);

    // Shin whip snap
    const snap = ctx.createOscillator();
    const sGain = ctx.createGain();
    snap.type = 'triangle';
    snap.frequency.setValueAtTime(520, now);
    snap.frequency.exponentialRampToValueAtTime(150, now + 0.1);
    sGain.gain.setValueAtTime(0.22, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    snap.connect(sGain);
    sGain.connect(this.sfxGain);
    snap.start(now);
    snap.stop(now + 0.12);
  }

  public playBackfist(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const whoosh = ctx.createOscillator();
    const wGain = ctx.createGain();
    whoosh.type = 'triangle';
    whoosh.frequency.setValueAtTime(340, now);
    whoosh.frequency.exponentialRampToValueAtTime(1180, now + 0.08);
    whoosh.frequency.exponentialRampToValueAtTime(240, now + 0.18);
    wGain.gain.setValueAtTime(0.24, now);
    wGain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    whoosh.connect(wGain);
    wGain.connect(this.sfxGain);
    whoosh.start(now);
    whoosh.stop(now + 0.2);
  }

  public playSpinElbow(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const slash = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    slash.type = 'sawtooth';
    slash.frequency.setValueAtTime(390, now);
    slash.frequency.exponentialRampToValueAtTime(1260, now + 0.09);
    slash.frequency.exponentialRampToValueAtTime(210, now + 0.2);
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(980, now);
    filter.Q.value = 1.9;
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
    slash.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    slash.start(now);
    slash.stop(now + 0.22);
  }

  public playOverhand(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const arc = ctx.createOscillator();
    const gain = ctx.createGain();
    arc.type = 'sawtooth';
    arc.frequency.setValueAtTime(580, now);
    arc.frequency.exponentialRampToValueAtTime(110, now + 0.18);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    arc.connect(gain);
    gain.connect(this.sfxGain);
    arc.start(now);
    arc.stop(now + 0.2);
  }

  public playFlyingKnee(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    // Ascending leap whoosh + heavy knee surge
    const leap = ctx.createOscillator();
    const lGain = ctx.createGain();
    leap.type = 'sine';
    leap.frequency.setValueAtTime(210, now);
    leap.frequency.exponentialRampToValueAtTime(640, now + 0.13);
    leap.frequency.exponentialRampToValueAtTime(135, now + 0.26);
    lGain.gain.setValueAtTime(0.32, now);
    lGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    leap.connect(lGain);
    lGain.connect(this.sfxGain);
    leap.start(now);
    leap.stop(now + 0.29);
  }

  public playGuardBreak(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    [1180, 740, 320].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 2 ? 'sawtooth' : 'square';
      const t = now + i * 0.035;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.45, t + 0.16);
      gain.gain.setValueAtTime(0.24, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.2);
    });
  }

  public playClinchGrab(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.11);
    gain.gain.setValueAtTime(0.26, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playClinchKnee(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    // Deep rising knee thump
    const thud = ctx.createOscillator();
    const tGain = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(290, now);
    thud.frequency.exponentialRampToValueAtTime(42, now + 0.24);
    tGain.gain.setValueAtTime(0.56, now);
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    thud.connect(tGain);
    tGain.connect(this.sfxGain);
    thud.start(now);
    thud.stop(now + 0.28);

    // Sharp skull/visor impact snap
    const snap = ctx.createOscillator();
    const sGain = ctx.createGain();
    snap.type = 'sawtooth';
    snap.frequency.setValueAtTime(1120, now);
    snap.frequency.exponentialRampToValueAtTime(185, now + 0.12);
    sGain.gain.setValueAtTime(0.26, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    snap.connect(sGain);
    sGain.connect(this.sfxGain);
    snap.start(now);
    snap.stop(now + 0.14);
  }

  public playClinchEscape(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    // Struggle rasp + push-off thud
    [340, 210].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 0 ? 'sawtooth' : 'triangle';
      const t = now + i * 0.06;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.45, t + 0.09);
      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.13);
    });
  }

  public playTransform(form: FighterForm): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const freqs =
      form === 'hybrid'
        ? [330, 495, 660, 990]
        : form === 'beast'
          ? [220, 330, 440, 660]
          : [261.6, 392, 523.2];

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sawtooth' : 'sine';
      const start = now + idx * 0.045;
      osc.frequency.setValueAtTime(f * 0.85, start);
      osc.frequency.exponentialRampToValueAtTime(f * 1.15, start + 0.28);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.16, start + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.42);

      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(start);
      osc.stop(start + 0.45);
    });
  }

  public playRoundBell(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    [523.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.06;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.22, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.48);
    });
  }

  public playKO(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.65);

    gain.gain.setValueAtTime(0.45, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.72);
  }

  public playVictory(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    [440, 554.37, 659.25, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.1;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.22, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.58);
    });
  }

  public playCleanEvade(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(560, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.09);
    gain.gain.setValueAtTime(0.085, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playRegenActivate(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playTrailerCue(act: 1 | 2 | 3 | 4): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const noiseBuf = this.getNoiseBuffer(ctx);

    if (act === 1) {
      // Deep cinema sub-bass boom + wide fifth synth brass chord for city & arena reveal
      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(78, now);
      sub.frequency.exponentialRampToValueAtTime(32, now + 1.35);
      subGain.gain.setValueAtTime(0.42, now);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.45);
      sub.connect(subGain);
      subGain.connect(this.sfxGain);
      sub.start(now);
      sub.stop(now + 1.5);

      [146.83, 220.0, 293.66].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now + 0.08);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(520 + idx * 140, now + 0.08);
        filter.frequency.exponentialRampToValueAtTime(1400, now + 0.9);
        g.gain.setValueAtTime(0.001, now + 0.08);
        g.gain.linearRampToValueAtTime(0.09, now + 0.45);
        g.gain.exponentialRampToValueAtTime(0.001, now + 2.2);
        osc.connect(filter);
        filter.connect(g);
        g.connect(this.sfxGain!);
        osc.start(now + 0.08);
        osc.stop(now + 2.25);
      });
    } else if (act === 2) {
      // Street plaza & queue murmur + subtle neon pass-by whoosh
      const wash = ctx.createBufferSource();
      wash.buffer = noiseBuf;
      wash.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(640, now);
      bp.frequency.exponentialRampToValueAtTime(1120, now + 1.1);
      bp.Q.value = 1.2;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.11, now + 0.3);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.6);
      wash.connect(bp);
      bp.connect(g);
      g.connect(this.sfxGain);
      wash.start(now);
      wash.stop(now + 1.65);

      [196, 293.66].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const og = ctx.createGain();
        osc.type = 'triangle';
        const t = now + idx * 0.14;
        osc.frequency.setValueAtTime(f, t);
        og.gain.setValueAtTime(0.001, t);
        og.gain.linearRampToValueAtTime(0.09, t + 0.08);
        og.gain.exponentialRampToValueAtTime(0.001, t + 0.85);
        osc.connect(og);
        og.connect(this.sfxGain!);
        osc.start(t);
        osc.stop(t + 0.9);
      });
    } else if (act === 3) {
      // Dramatic billboard zoom riser & portal fly-in swoosh
      const riser = ctx.createOscillator();
      const rf = ctx.createBiquadFilter();
      const rg = ctx.createGain();
      riser.type = 'sawtooth';
      riser.frequency.setValueAtTime(140, now);
      riser.frequency.exponentialRampToValueAtTime(580, now + 3.6);
      rf.type = 'bandpass';
      rf.frequency.setValueAtTime(420, now);
      rf.frequency.exponentialRampToValueAtTime(1950, now + 3.6);
      rf.Q.value = 2.0;
      rg.gain.setValueAtTime(0.001, now);
      rg.gain.linearRampToValueAtTime(0.14, now + 1.4);
      rg.gain.exponentialRampToValueAtTime(0.001, now + 4.1);
      riser.connect(rf);
      rf.connect(rg);
      rg.connect(this.sfxGain);
      riser.start(now);
      riser.stop(now + 4.15);

      // Swoosh impact as camera enters portal
      const boom = ctx.createOscillator();
      const bg = ctx.createGain();
      boom.type = 'sine';
      boom.frequency.setValueAtTime(110, now + 3.9);
      boom.frequency.exponentialRampToValueAtTime(36, now + 4.8);
      bg.gain.setValueAtTime(0.001, now + 3.85);
      bg.gain.linearRampToValueAtTime(0.36, now + 3.95);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 4.85);
      boom.connect(bg);
      bg.connect(this.sfxGain);
      boom.start(now + 3.85);
      boom.stop(now + 4.9);
    } else {
      // Act 4: Arena bowl reveal fanfare + roaring stadium ovation
      [293.66, 440, 587.33].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const og = ctx.createGain();
        osc.type = 'triangle';
        const t = now + idx * 0.08;
        osc.frequency.setValueAtTime(f, t);
        og.gain.setValueAtTime(0.001, t);
        og.gain.linearRampToValueAtTime(0.14, t + 0.08);
        og.gain.exponentialRampToValueAtTime(0.001, t + 1.25);
        osc.connect(og);
        og.connect(this.sfxGain!);
        osc.start(t);
        osc.stop(t + 1.3);
      });
      this.playStandingOvation();
    }
  }
}

export const soundEngine = new SoundEngine();
