import { Rarity } from '../types/game';

class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    startOffset = 0,
    type: OscillatorType = 'triangle',
    volume = 0.08
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playTear() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const bufferSize = ctx.sampleRate * 0.22;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.4));
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(3400, ctx.currentTime + 0.2);
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.14, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
  }

  public playReveal(rarity: Rarity) {
    if (rarity === 'N') {
      this.pluck(392, 0, 0.05);
      return;
    }
    if (rarity === 'R') {
      [523.25, 659.25, 783.99].forEach((f, i) => this.pluck(f, i * 0.08, 0.06));
      return;
    }
    if (rarity === 'SR') {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
        this.playTone(f, 0.5, i * 0.075, 'triangle', 0.085)
      );
      return;
    }
    if (rarity === 'SSR') {
      [392, 523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) =>
        this.playTone(f, 0.7, i * 0.065, 'triangle', 0.1)
      );
      return;
    }
    [261.63, 392, 523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => {
      this.playTone(f, 1.05, i * 0.06, i % 2 === 0 ? 'triangle' : 'sine', 0.1);
    });
  }

  // ==================== 揭晓仪式音效（五声音阶：宫商角徵羽） ====================

  private static PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];

  private noise(duration: number, offset: number, filterType: BiquadFilterType, f0: number, f1: number, volume: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + offset;
    const size = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, size, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < size; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / size);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(f0, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(20, f1), now + duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + Math.min(0.04, duration * 0.3));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }

  /** 音高下滑的低音：鼓、印章落下 */
  private thump(f0: number, f1: number, duration: number, offset: number, volume: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + offset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f0, now);
    osc.frequency.exponentialRampToValueAtTime(f1, now + duration * 0.8);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  /** 拨弦：像古筝一样快起慢落 */
  private pluck(freq: number, offset = 0, volume = 0.07) {
    this.playTone(freq, 0.9, offset, 'triangle', volume);
    this.playTone(freq * 2, 0.35, offset, 'sine', volume * 0.35);
  }

  public sfx(name: 'flip' | 'swell' | 'gong' | 'stamp' | 'beat' | 'drop' | 'shimmer' | 'land' | 'bloop', tier = 0) {
    const P = SoundEngine.PENTA;
    switch (name) {
      case 'flip':
        this.noise(0.16, 0, 'bandpass', 900, 3200, 0.08);
        break;
      case 'swell':
        this.noise(1.6, 0, 'lowpass', 300, 4200, 0.06);
        [0, 2, 4].forEach((k, i) => this.playTone(P[k] / 2, 1.8, 0.2 + i * 0.12, 'sine', 0.035));
        break;
      case 'gong':
        [1, 2.76, 5.4].forEach((m, i) => this.playTone(98 * m, 3.2 - i * 0.8, 0, 'sine', 0.12 / (i + 1)));
        this.noise(1.2, 0, 'bandpass', 1400, 500, 0.05);
        break;
      case 'stamp':
        this.thump(150, 48, 0.3, 0, 0.32);
        this.noise(0.09, 0, 'highpass', 2400, 1200, 0.12);
        break;
      case 'beat':
        this.thump(120, 42, 0.32, 0, 0.36);
        this.noise(0.12, 0, 'bandpass', 700, 300, 0.08);
        break;
      case 'drop':
        this.thump(90, 32, 0.9, 0, 0.42);
        this.noise(1.4, 0, 'highpass', 6000, 3000, 0.1);
        [0, 2, 3, 5].forEach((k, i) => this.playTone(P[k], 1.6, 0.04 + i * 0.05, 'triangle', 0.05));
        break;
      case 'shimmer':
        [7, 6, 5, 4, 3, 5, 6, 7].forEach((k, i) => this.pluck(P[k] * 2, i * 0.07, 0.035));
        break;
      case 'land':
        [0, 2, 4, 5, 7].forEach((k, i) => this.pluck(P[k], i * 0.06, 0.06));
        this.thump(110, 50, 0.5, 0, 0.2);
        break;
      case 'bloop':
        this.pluck(P[(tier * 2 + Math.floor(Math.random() * 4)) % P.length], 0, 0.045);
        break;
    }
  }

  public playClick() {
    this.playTone(660, 0.07, 0, 'sine', 0.04);
  }

  public playLevelUp() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.playTone(f, 0.45, i * 0.08, 'sine', 0.09);
    });
  }

  public playMultiOpen(count: number) {
    this.playTear();
    const n = Math.min(count, 5);
    for (let i = 0; i < n; i++) {
      this.pluck(SoundEngine.PENTA[i % SoundEngine.PENTA.length], 0.08 + i * 0.06, 0.055);
    }
  }

  public playFuse() {
    this.thump(140, 55, 0.35, 0, 0.24);
    [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => {
      this.pluck(f, 0.06 + i * 0.065, 0.075);
    });
  }

  public playTrophy() {
    [783.99, 1046.5, 1318.51].forEach((f, i) => {
      this.playTone(f, 0.55, i * 0.07, 'triangle', 0.075);
    });
  }
}

export const soundEngine = new SoundEngine();
