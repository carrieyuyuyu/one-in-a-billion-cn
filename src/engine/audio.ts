import { Rarity } from '../types/game';
import { loadVoiceData, prepareAudioOutput, VOICE_BUFFER_ONLY, voiceUrl, type VoiceKey } from './audioPlatform';

export type { VoiceKey };
export type SfxName =
  | 'flip'
  | 'swell'
  | 'gong'
  | 'stamp'
  | 'beat'
  | 'drop'
  | 'shimmer'
  | 'land'
  | 'bloop'
  | 'foil';

const VOICE_TEXT: Record<VoiceKey, string> = {
  ssr: '哇！风云人物！',
  ur: '哇！绝世无双！',
  foil: '天呐！异彩降世！'
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private sfxBus: GainNode | null = null;
  private voiceBus: GainNode | null = null;
  private reverbBus: GainNode | null = null;
  private _muted = false;
  private _gachaSfxMuted = false;
  private voiceGeneration = 0;

  private voiceCache = new Map<VoiceKey, AudioBuffer>();
  private voiceLoading = new Map<VoiceKey, Promise<AudioBuffer | null>>();
  private preloaded = false;

  private activeVoiceSource: AudioBufferSourceNode | null = null;
  private activeVoiceAudio: HTMLAudioElement | null = null;
  private duckTimer: number | null = null;
  private ceremonySources = new Set<AudioScheduledSourceNode>();

  public get muted(): boolean {
    return this._muted;
  }

  public set muted(val: boolean) {
    this._muted = val;
    if (val) {
      this.stopCeremonyAudio();
    }
  }

  public get gachaSfxMuted(): boolean {
    return this._gachaSfxMuted;
  }

  public set gachaSfxMuted(val: boolean) {
    this._gachaSfxMuted = val;
    if (val) {
      this.stopCeremonyAudio();
    }
  }

  private isGachaSilent(): boolean {
    return this._muted || this._gachaSfxMuted;
  }

  private createImpulseResponse(ctx: AudioContext, duration = 1.3, decay = 2.6): AudioBuffer {
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const t = i / length;
        const env = Math.pow(1 - t, decay) * (i < 120 ? i / 120 : 1);
        data[i] = (Math.random() * 2 - 1) * env;
      }
    }
    return buffer;
  }

  private ensureContext(): AudioContext | null {
    if (this._muted) return null;
    if (typeof window === 'undefined') return null;
    prepareAudioOutput();

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        try {
          this.ctx = new AudioCtx();
        } catch (error) {
          console.warn('AudioContext could not be created', error);
          return null;
        }
      }
    }

    if (!this.ctx) return null;

    if (this.ctx.state !== 'running' && this.ctx.state !== 'closed') {
      // Retry on every call: a resume requested outside a real gesture (e.g. a touch
      // pointerdown) can stay pending, and must not block the later touchend/click.
      this.ctx.resume().catch((error) => {
        console.warn('AudioContext could not resume', error);
      });
    }

    if (!this.sfxBus || !this.voiceBus || !this.reverbBus) {
      const ctx = this.ctx;

      const sfxBus = ctx.createGain();
      sfxBus.gain.setValueAtTime(1, ctx.currentTime);
      sfxBus.connect(ctx.destination);

      const reverbFilter = ctx.createBiquadFilter();
      reverbFilter.type = 'lowpass';
      reverbFilter.frequency.setValueAtTime(3400, ctx.currentTime);

      const convolver = ctx.createConvolver();
      convolver.buffer = this.createImpulseResponse(ctx, 1.3, 2.5);

      const reverbWet = ctx.createGain();
      reverbWet.gain.setValueAtTime(0.22, ctx.currentTime);

      reverbFilter.connect(convolver);
      convolver.connect(reverbWet);
      reverbWet.connect(ctx.destination);

      const voiceBus = ctx.createGain();
      voiceBus.gain.setValueAtTime(1.05, ctx.currentTime);
      voiceBus.connect(ctx.destination);

      const voiceReverbSend = ctx.createGain();
      voiceReverbSend.gain.setValueAtTime(0.18, ctx.currentTime);
      voiceBus.connect(voiceReverbSend);
      voiceReverbSend.connect(reverbFilter);

      this.sfxBus = sfxBus;
      this.voiceBus = voiceBus;
      this.reverbBus = reverbFilter;
    }

    if (!this.preloaded) {
      this.preloaded = true;
      this.preloadVoices();
    }

    return this.ctx;
  }

  public preloadVoices(): void {
    if (typeof window === 'undefined') return;
    (['ssr', 'ur', 'foil'] as VoiceKey[]).forEach((key) => {
      void this.loadVoiceBuffer(key);
    });
  }

  private async loadVoiceBuffer(key: VoiceKey): Promise<AudioBuffer | null> {
    const cached = this.voiceCache.get(key);
    if (cached) return cached;

    const existing = this.voiceLoading.get(key);
    if (existing) return existing;

    const ctx = this.ctx;
    if (!ctx) return null;

    const promise = (async () => {
      try {
        const arr = await loadVoiceData(key);
        if (!arr) return null;
        // The callback overload works in older WebKit as well as Chrome 61.
        const decoded = await new Promise<AudioBuffer>((resolve, reject) => {
          // 新浏览器同时返回 Promise，失败时会额外 reject；吞掉它，错误已由回调处理
          const ret = ctx.decodeAudioData(arr, resolve, reject) as Promise<AudioBuffer> | undefined;
          ret?.catch?.(() => {});
        });
        this.voiceCache.set(key, decoded);
        return decoded;
      } catch {
        return null;
      } finally {
        this.voiceLoading.delete(key);
      }
    })();

    this.voiceLoading.set(key, promise);
    return promise;
  }

  private trackCeremonySource(node: AudioScheduledSourceNode) {
    this.ceremonySources.add(node);
    node.onended = () => {
      this.ceremonySources.delete(node);
    };
  }

  private connectOutput(gain: AudioNode, sendReverb = 0) {
    const ctx = this.ctx;
    if (!ctx) return;
    if (this.sfxBus) {
      gain.connect(this.sfxBus);
    } else {
      gain.connect(ctx.destination);
    }
    if (sendReverb > 0 && this.reverbBus) {
      const send = ctx.createGain();
      send.gain.setValueAtTime(sendReverb, ctx.currentTime);
      gain.connect(send);
      send.connect(this.reverbBus);
    }
  }

  private duckSfx(durationSec: number) {
    const ctx = this.ctx;
    const sfxBus = this.sfxBus;
    if (!ctx || !sfxBus) return;
    if (this.duckTimer !== null) {
      window.clearTimeout(this.duckTimer);
      this.duckTimer = null;
    }
    const now = ctx.currentTime;
    sfxBus.gain.cancelScheduledValues(now);
    sfxBus.gain.setValueAtTime(sfxBus.gain.value, now);
    sfxBus.gain.linearRampToValueAtTime(0.62, now + 0.08);

    const holdMs = Math.max(400, Math.round(durationSec * 1000));
    this.duckTimer = window.setTimeout(() => {
      this.duckTimer = null;
      if (!this.ctx || !this.sfxBus) return;
      const t = this.ctx.currentTime;
      this.sfxBus.gain.cancelScheduledValues(t);
      this.sfxBus.gain.setValueAtTime(this.sfxBus.gain.value, t);
      this.sfxBus.gain.linearRampToValueAtTime(1, t + 0.35);
    }, holdMs);
  }

  private restoreSfxImmediately() {
    if (this.duckTimer !== null) {
      window.clearTimeout(this.duckTimer);
      this.duckTimer = null;
    }
    if (this.ctx && this.sfxBus) {
      const t = this.ctx.currentTime;
      this.sfxBus.gain.cancelScheduledValues(t);
      this.sfxBus.gain.setValueAtTime(1, t);
    }
  }

  private stopActiveVoice() {
    this.voiceGeneration++;
    if (this.activeVoiceSource) {
      try {
        this.activeVoiceSource.onended = null;
        this.activeVoiceSource.stop();
        this.activeVoiceSource.disconnect();
      } catch {
        // already stopped
      }
      this.activeVoiceSource = null;
    }
    if (this.activeVoiceAudio) {
      try {
        this.activeVoiceAudio.pause();
        this.activeVoiceAudio.currentTime = 0;
      } catch {
        // ignore
      }
      this.activeVoiceAudio = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }

  public stopCeremonyAudio(): void {
    this.stopActiveVoice();
    for (const src of Array.from(this.ceremonySources)) {
      try {
        src.onended = null;
        src.stop();
        src.disconnect();
      } catch {
        // ignore
      }
    }
    this.ceremonySources.clear();
    this.restoreSfxImmediately();
  }

  private speakFallback(key: VoiceKey) {
    if (this._muted || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      const utter = new SpeechSynthesisUtterance(VOICE_TEXT[key]);
      const voices = window.speechSynthesis.getVoices();
      const zhVoice =
        voices.find((v) => v.lang.toLowerCase().startsWith('zh-cn')) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('zh'));
      if (zhVoice) utter.voice = zhVoice;
      utter.lang = 'zh-CN';
      utter.rate = 1.08;
      utter.pitch = 1.12;
      utter.volume = 0.95;
      this.duckSfx(1.8);
      window.speechSynthesis.speak(utter);
    } catch {
      // ignore unsupported environments
    }
  }

  public playVoice(key: VoiceKey): void {
    if (this.isGachaSilent() || typeof window === 'undefined') return;
    const ctx = this.ensureContext();
    this.stopActiveVoice();
    if (VOICE_BUFFER_ONLY) {
      if (!ctx) return;
      const generation = this.voiceGeneration;
      void this.loadVoiceBuffer(key).then((buffer) => {
        if (buffer && !this._muted && generation === this.voiceGeneration) this.playVoiceBuffer(buffer);
      });
      return;
    }

    if (ctx && this.voiceBus) {
      const cached = this.voiceCache.get(key);
      if (cached) {
        this.playVoiceBuffer(cached);
        return;
      }
      void this.loadVoiceBuffer(key);
    }

    try {
      const audio = new Audio(voiceUrl(key));
      audio.volume = 0.92;
      this.activeVoiceAudio = audio;
      this.duckSfx(1.8);
      audio.onended = () => {
        if (this.activeVoiceAudio === audio) {
          this.activeVoiceAudio = null;
        }
      };
      audio.onerror = () => {
        if (this.activeVoiceAudio === audio) {
          this.activeVoiceAudio = null;
          this.speakFallback(key);
        }
      };
      const playPromise = audio.play();
      if (playPromise) {
        playPromise.catch(() => {
          if (this.activeVoiceAudio === audio) {
            this.activeVoiceAudio = null;
          }
          this.speakFallback(key);
        });
      }
    } catch {
      this.speakFallback(key);
    }
  }

  private playVoiceBuffer(buffer: AudioBuffer): void {
    const ctx = this.ctx;
    if (!ctx || !this.voiceBus || this._muted) return;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(this.voiceBus);
    source.onended = () => {
      source.disconnect();
      if (this.activeVoiceSource === source) this.activeVoiceSource = null;
    };
    this.activeVoiceSource = source;
    this.duckSfx(buffer.duration || 1.8);
    source.start(ctx.currentTime);
  }

  /** Call directly within the user's touch/click, before animation timers. */
  public unlockFromGesture(): void {
    const ctx = this.ensureContext();
    if (!ctx || ctx.state === 'closed') return;
    // Playing a silent frame in the gesture also unlocks older iOS WebViews.
    const source = ctx.createBufferSource();
    source.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
    source.connect(ctx.destination);
    source.onended = () => source.disconnect();
    source.start(0);
  }

  private playTone(
    freq: number,
    duration: number,
    startOffset = 0,
    type: OscillatorType = 'triangle',
    volume = 0.08,
    reverbSend = 0,
    ceremony = false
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
    this.connectOutput(gain, reverbSend);
    if (ceremony) this.trackCeremonySource(osc);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private brassChord(freqs: number[], duration: number, offset = 0, volume = 0.055) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + offset;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(2600, now + Math.min(0.28, duration * 0.3));
    filter.frequency.exponentialRampToValueAtTime(1100, now + duration);
    filter.Q.value = 1.1;

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.exponentialRampToValueAtTime(volume, now + 0.08);
    masterGain.gain.exponentialRampToValueAtTime(volume * 0.72, now + duration * 0.65);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    filter.connect(masterGain);
    this.connectOutput(masterGain, 0.45);

    freqs.forEach((f) => {
      [-5, 5].forEach((detune) => {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, now);
        osc.detune.setValueAtTime(detune, now);
        osc.connect(filter);
        this.trackCeremonySource(osc);
        osc.start(now);
        osc.stop(now + duration + 0.03);
      });
    });
  }

  private harpGliss(freqs: number[], offset = 0, step = 0.055, volume = 0.065) {
    freqs.forEach((f, i) => {
      const start = offset + i * step;
      this.playTone(f, 0.95, start, 'triangle', volume, 0.35, true);
      this.playTone(f * 2, 0.45, start, 'sine', volume * 0.35, 0.25, true);
    });
  }

  public playTear(tier?: Rarity) {
    if (this.isGachaSilent()) return;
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
    this.connectOutput(gain);
    noise.start();

    if (tier === 'SSR' || tier === 'UR') {
      // 撕开瞬间透出一丝金鸣预警
      this.playTone(tier === 'UR' ? 130.81 : 146.83, 0.85, 0.04, 'sine', 0.075, 0.35, true);
      this.harpGliss(
        tier === 'UR' ? [1046.5, 1318.5, 1567.98, 2093] : [783.99, 1046.5, 1318.5],
        0.05,
        0.05,
        0.038
      );
    }
  }

  public playReveal(rarity: Rarity) {
    if (this.isGachaSilent()) return;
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
        this.playTone(f, 0.5, i * 0.075, 'triangle', 0.085, 0.2, true)
      );
      return;
    }
    if (rarity === 'SSR') {
      // 鎏金古筝大七和弦双层琶音 + 温暖铜管烘托 + 星辉泛音
      this.brassChord([261.63, 392, 493.88, 659.25], 1.7, 0.02, 0.048);
      this.harpGliss([392, 523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51, 1567.98], 0, 0.055, 0.075);
      [1975.53, 2093, 2637.02].forEach((f, i) =>
        this.playTone(f, 0.7, 0.35 + i * 0.08, 'sine', 0.032, 0.45, true)
      );
      return;
    }
    // UR：华丽全音域管弦铜管 + 双层五声琶音 + 璀璨高音闪烁
    this.brassChord([130.81, 261.63, 392, 523.25, 659.25], 2.1, 0, 0.058);
    this.harpGliss([261.63, 392, 523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093], 0.02, 0.05, 0.08);
    [2093, 2349.32, 2637.02, 3135.96].forEach((f, i) =>
      this.playTone(f, 0.9, 0.38 + i * 0.07, 'sine', 0.034, 0.5, true)
    );
  }

  // ==================== 揭晓仪式音效（五声音阶：宫商角徵羽） ====================

  private static PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];

  private noise(
    duration: number,
    offset: number,
    filterType: BiquadFilterType,
    f0: number,
    f1: number,
    volume: number,
    reverbSend = 0,
    ceremony = false
  ) {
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
    this.connectOutput(gain, reverbSend);
    if (ceremony) this.trackCeremonySource(src);
    src.start(now);
  }

  /** 音高下滑的低音：鼓、印章落下 */
  private thump(f0: number, f1: number, duration: number, offset: number, volume: number, ceremony = false) {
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
    this.connectOutput(gain, 0.15);
    if (ceremony) this.trackCeremonySource(osc);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  /** 拨弦：像古筝一样快起慢落 */
  private pluck(freq: number, offset = 0, volume = 0.07, reverbSend = 0.12, ceremony = false) {
    this.playTone(freq, 0.9, offset, 'triangle', volume, reverbSend, ceremony);
    this.playTone(freq * 2, 0.35, offset, 'sine', volume * 0.35, reverbSend, ceremony);
  }

  public sfx(name: SfxName, tier = 0) {
    if (this.isGachaSilent()) return;
    const P = SoundEngine.PENTA;
    switch (name) {
      case 'flip':
        this.noise(0.16, 0, 'bandpass', 900, 3200, 0.08, 0.1, true);
        break;
      case 'swell':
        this.noise(1.6, 0, 'lowpass', 300, 4200, 0.06, 0.25, true);
        [0, 2, 4].forEach((k, i) => this.playTone(P[k] / 2, 1.8, 0.2 + i * 0.12, 'sine', 0.035, 0.3, true));
        break;
      case 'gong':
        [1, 2.76, 5.4].forEach((m, i) =>
          this.playTone(98 * m, 3.4 - i * 0.8, 0, 'sine', 0.13 / (i + 1), 0.4, true)
        );
        this.brassChord([130.81, 196, 261.63], 2.2, 0.1, 0.038);
        this.noise(1.2, 0, 'bandpass', 1400, 500, 0.055, 0.3, true);
        break;
      case 'stamp':
        this.thump(155, 42, 0.38, 0, 0.38, true);
        this.thump(78, 30, 0.45, 0.01, 0.28, true);
        this.noise(0.24, 0, 'highpass', 3200, 1400, 0.14, 0.35, true);
        this.brassChord([261.63, 392, 523.25], 1.5, 0.02, 0.052);
        break;
      case 'beat':
        this.thump(120, 42, 0.32, 0, 0.36, true);
        this.noise(0.12, 0, 'bandpass', 700, 300, 0.08, 0.15, true);
        break;
      case 'drop':
        this.thump(95, 30, 1.0, 0, 0.46, true);
        this.noise(1.5, 0, 'highpass', 6200, 2800, 0.11, 0.4, true);
        this.brassChord([130.81, 196, 261.63, 392, 523.25], 2.2, 0.02, 0.065);
        this.harpGliss([523.25, 659.25, 783.99, 1046.5, 1318.51], 0.04, 0.045, 0.06);
        break;
      case 'shimmer':
        [7, 6, 5, 4, 3, 5, 6, 7].forEach((k, i) => this.pluck(P[k] * 2, i * 0.07, 0.038, 0.4, true));
        break;
      case 'land':
        this.brassChord([261.63, 392, 523.25, 659.25], 1.8, 0, 0.052);
        this.harpGliss([P[0], P[2], P[4], P[5], P[7], P[5] * 2], 0, 0.055, 0.065);
        this.thump(110, 48, 0.55, 0, 0.22, true);
        break;
      case 'bloop':
        this.pluck(P[(tier * 2 + Math.floor(Math.random() * 4)) % P.length], 0, 0.045, 0.25, true);
        break;
      case 'foil':
        this.noise(0.55, 0, 'highpass', 5200, 9000, 0.055, 0.45, true);
        this.harpGliss([1046.5, 1174.66, 1318.51, 1567.98, 1760, 2093, 2637.02], 0.02, 0.042, 0.048);
        break;
    }
  }

  /** 上升滑音：用于蓄力聚能 */
  private sweepTone(
    f0: number,
    f1: number,
    duration: number,
    offset: number,
    type: OscillatorType,
    volume: number,
    reverbSend = 0.25,
    ceremony = true
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + offset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + duration * 0.72);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    this.connectOutput(gain, reverbSend);
    if (ceremony) this.trackCeremonySource(osc);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  /** 高级卡第 1 段：蓄力音效（0 ~ 0.34s，能量收拢 + 低频上扬） */
  public playHighCardCharge(rarity: Rarity, simplified = false) {
    if (this.isGachaSilent()) return;
    const dur = simplified ? 0.18 : 0.32;
    if (rarity === 'SR') {
      this.noise(dur, 0, 'bandpass', 320, 2200, simplified ? 0.065 : 0.095, 0.28, true);
      this.sweepTone(196, 523.25, dur, 0, 'sine', simplified ? 0.055 : 0.08, 0.3, true);
      return;
    }
    if (rarity === 'SSR') {
      this.noise(dur, 0, 'bandpass', 260, 2800, simplified ? 0.08 : 0.12, 0.34, true);
      this.sweepTone(146.83, 587.33, dur, 0, 'triangle', simplified ? 0.065 : 0.095, 0.35, true);
      this.thump(115, 58, 0.18, 0, simplified ? 0.16 : 0.24, true);
      return;
    }
    // UR
    this.noise(dur, 0, 'bandpass', 220, 3400, simplified ? 0.09 : 0.14, 0.4, true);
    this.sweepTone(110, 659.25, dur, 0, 'sawtooth', simplified ? 0.04 : 0.058, 0.38, true);
    this.sweepTone(220, 880, dur, 0.02, 'sine', simplified ? 0.05 : 0.075, 0.38, true);
    this.thump(130, 48, 0.22, 0, simplified ? 0.2 : 0.3, true);
  }

  /** 高级卡第 2 段：爆发冲击音效（与爆闪、冲击波同帧触发） */
  public playHighCardBurst(rarity: Rarity, simplified = false) {
    if (this.isGachaSilent()) return;
    if (rarity === 'SR') {
      this.thump(145, 48, 0.3, 0, simplified ? 0.22 : 0.32, true);
      this.noise(0.24, 0, 'highpass', 2600, 1100, simplified ? 0.07 : 0.11, 0.32, true);
      this.brassChord([261.63, 392, 523.25], simplified ? 0.75 : 1.05, 0.01, simplified ? 0.036 : 0.048);
      return;
    }
    if (rarity === 'SSR') {
      this.thump(160, 38, 0.42, 0, simplified ? 0.3 : 0.42, true);
      this.thump(82, 30, 0.48, 0.01, simplified ? 0.2 : 0.3, true);
      this.noise(0.32, 0, 'highpass', 3600, 1400, simplified ? 0.1 : 0.15, 0.4, true);
      [1, 2.76, 5.4].forEach((m, i) =>
        this.playTone(110 * m, 1.3 - i * 0.25, 0, 'sine', (simplified ? 0.065 : 0.095) / (i + 1), 0.42, true)
      );
      this.brassChord([261.63, 392, 523.25, 659.25], simplified ? 0.9 : 1.35, 0.015, simplified ? 0.042 : 0.056);
      return;
    }
    // UR：强力重低音冲击 + 破空声 + 华丽全音域和弦爆发
    this.thump(165, 32, 0.56, 0, simplified ? 0.34 : 0.48, true);
    this.thump(86, 26, 0.62, 0.012, simplified ? 0.24 : 0.36, true);
    this.noise(0.45, 0, 'highpass', 4800, 1800, simplified ? 0.11 : 0.16, 0.45, true);
    this.brassChord([130.81, 196, 261.63, 392, 523.25], simplified ? 1.0 : 1.55, 0.01, simplified ? 0.048 : 0.068);
    this.harpGliss([523.25, 659.25, 783.99, 1046.5, 1318.51], 0.02, 0.036, simplified ? 0.048 : 0.064);
  }

  /** 高级卡第 3 段：角色立体登场 + 短主题音乐 */
  public playHighCardEntrance(rarity: Rarity, simplified = false) {
    if (this.isGachaSilent()) return;
    if (simplified) {
      const notes =
        rarity === 'UR'
          ? [523.25, 659.25, 783.99, 1046.5, 1318.51]
          : rarity === 'SSR'
            ? [523.25, 659.25, 783.99, 1046.5]
            : [523.25, 659.25, 783.99];
      this.harpGliss(notes, 0, 0.048, 0.056);
      return;
    }
    if (rarity === 'SR') {
      // 轻灵紫藤五声短主题
      this.harpGliss([523.25, 659.25, 783.99, 880, 1046.5], 0, 0.065, 0.068);
      const theme: Array<[number, number, number]> = [
        [659.25, 0.22, 0.45],
        [783.99, 0.46, 0.45],
        [1046.5, 0.72, 0.85]
      ];
      theme.forEach(([f, off, dur]) => this.playTone(f, dur, off, 'triangle', 0.072, 0.34, true));
      return;
    }
    if (rarity === 'SSR') {
      // 鎏金古筝大七琶音 + 温暖铜管 + 东方主题短句
      this.brassChord([261.63, 392, 493.88, 659.25], 1.75, 0.02, 0.046);
      this.harpGliss([392, 523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51], 0, 0.052, 0.07);
      const melody: Array<[number, number, number]> = [
        [783.99, 0.36, 0.42],
        [880.0, 0.62, 0.38],
        [1046.5, 0.88, 0.52],
        [1318.51, 1.18, 0.9]
      ];
      melody.forEach(([f, off, dur]) => {
        this.playTone(f, dur, off, 'triangle', 0.07, 0.42, true);
        this.playTone(f * 2, dur * 0.55, off, 'sine', 0.024, 0.45, true);
      });
      return;
    }
    // UR：全音域管弦短主题 + 双层五声华彩 + 星辉高音
    this.brassChord([130.81, 261.63, 392, 523.25, 659.25], 2.0, 0, 0.056);
    this.harpGliss([261.63, 392, 523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093], 0.02, 0.044, 0.074);
    const urTheme: Array<[number, number, number]> = [
      [783.99, 0.38, 0.38],
      [1046.5, 0.64, 0.36],
      [1174.66, 0.88, 0.34],
      [1318.51, 1.12, 0.48],
      [1567.98, 1.42, 0.95]
    ];
    urTheme.forEach(([f, off, dur]) => {
      this.playTone(f, dur, off, 'triangle', 0.075, 0.46, true);
      this.playTone(f * 2, dur * 0.6, off + 0.02, 'sine', 0.028, 0.5, true);
    });
  }

  public playClick() {
    this.playTone(660, 0.07, 0, 'sine', 0.04);
  }

  public playLevelUp() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.playTone(f, 0.45, i * 0.08, 'sine', 0.09);
    });
  }

  public playMultiOpen(count: number, bestTier?: Rarity) {
    this.playTear(bestTier);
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
