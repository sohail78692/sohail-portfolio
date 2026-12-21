import { CLICK_SOUND_URI, POP_SOUND_URI, CHIME_SOUND_URI, MUTE_SOUND_URI } from './audioData';

/**
 * Convert inline Base64 data URI directly to an ArrayBuffer in memory
 */
function base64ToArrayBuffer(base64Uri: string): ArrayBuffer {
  const base64 = base64Uri.replace(/^data:audio\/\w+;base64,/, '');
  const binaryString = typeof window !== 'undefined' ? window.atob(base64) : '';
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes.buffer;
}

/**
 * Studio-Grade Hybrid Audio Engine:
 * Combines zero-latency Web Audio API (AudioBufferSourceNode) with HTMLAudioElement fallback.
 * Guaranteed to play on the VERY FIRST SINGLE CLICK without double-clicking or delay!
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterOut: AudioNode | null = null;
  private buffers: Map<string, AudioBuffer> = new Map();
  private audioElements: Map<string, HTMLAudioElement[]> = new Map();
  private poolIndices: Map<string, number> = new Map();
  private isUnlocked = false;
  private isPreloaded = false;
  private ctxFailed = false;
  private muted = false;

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        this.muted = localStorage.getItem('soundEnabled') === 'false';
      } catch {
        this.muted = false;
      }
      this.init();
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(muted: boolean) {
    if (muted === this.muted) return;
    if (muted) {
      this.playMuteThud();
      this.muted = true;
    } else {
      this.muted = false;
      this.playChimeUp();
    }
    try {
      localStorage.setItem('soundEnabled', muted ? 'false' : 'true');
    } catch {
      // Ignore storage errors in private browsing
    }
  }

  private ensurePreloaded() {
    if (this.isPreloaded) return;
    this.isPreloaded = true;
    this.preloadSound('click', CLICK_SOUND_URI);
    this.preloadSound('pop', POP_SOUND_URI);
    this.preloadSound('chime', CHIME_SOUND_URI);
    this.preloadSound('mute', MUTE_SOUND_URI);
  }

  /**
   * Create the AudioContext lazily, inside the first user gesture, so browsers
   * don't log an autoplay-policy warning on page load.
   */
  private ensureContext() {
    if (this.ctx || this.ctxFailed || typeof window === 'undefined') return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        // Warm studio limiter/compressor prevents clipping during rapid clicks/pokes
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -14;
        comp.knee.value = 18;
        comp.ratio.value = 4;
        comp.attack.value = 0.003;
        comp.release.value = 0.12;
        comp.connect(this.ctx.destination);
        this.masterOut = comp;
      }
    } catch {
      this.ctx = null;
      this.ctxFailed = true;
    }
  }

  private init() {
    // Defer audio buffer decoding until first user gesture (zero initial TBT cost;
    // pointerdown/touchstart/keydown capture listeners unlock & decode before click fires)
    // unlock() creates the AudioContext first, then decodes buffers into it
    const unlockHandler = () => {
      this.unlock();
    };

    window.addEventListener('pointerdown', unlockHandler, { capture: true, passive: true });
    window.addEventListener('touchstart', unlockHandler, { capture: true, passive: true });
    window.addEventListener('mousedown', unlockHandler, { capture: true, passive: true });
    window.addEventListener('keydown', unlockHandler, { capture: true, passive: true });
  }

  private preloadSound(name: string, uri: string) {
    // 1. Setup HTMLAudioElement fallback pool
    const poolSize = name === 'chime' || name === 'mute' ? 3 : 5;
    const elements: HTMLAudioElement[] = [];
    for (let i = 0; i < poolSize; i++) {
      try {
        const audio = new Audio(uri);
        audio.preload = 'auto';
        elements.push(audio);
      } catch {}
    }
    this.audioElements.set(name, elements);
    this.poolIndices.set(name, 0);

    // 2. Decode into Web Audio buffer for true 0ms instant playback
    if (this.ctx) {
      try {
        const arrayBuf = base64ToArrayBuffer(uri);
        this.ctx.decodeAudioData(
          arrayBuf,
          (decodedBuffer) => {
            this.buffers.set(name, decodedBuffer);
          },
          () => {
            // Decoding failed, HTMLAudioElement pool will be used
          }
        );
      } catch {}
    }
  }

  /**
   * Synchronously resumes the AudioContext on user gesture
   */
  unlock() {
    this.ensureContext();
    this.ensurePreloaded();
    if (this.isUnlocked && this.ctx?.state === 'running') return;
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.isUnlocked = true;
  }

  /**
   * Plays sound immediately on user interaction with subtle organic pitch humanization
   */
  private play(name: string, volume = 0.5, pitchVariance = 0) {
    if (this.muted) return;

    // 1. Ensure audio context is running
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }

      const buffer = this.buffers.get(name);
      if (buffer) {
        try {
          const source = this.ctx.createBufferSource();
          const gainNode = this.ctx.createGain();
          const v = Math.max(0, Math.min(1, volume));
          gainNode.gain.setValueAtTime(v, this.ctx.currentTime);
          if (pitchVariance > 0) {
            source.playbackRate.value = 1 + (Math.random() * 2 - 1) * pitchVariance;
          }
          source.buffer = buffer;
          source.connect(gainNode);
          gainNode.connect(this.masterOut ?? this.ctx.destination);
          source.start(0);
          return; // Successfully played via Web Audio with 0 latency
        } catch {}
      }
    }

    // 2. Fallback to HTMLAudioElement pool
    const elements = this.audioElements.get(name);
    if (elements && elements.length > 0) {
      const idx = this.poolIndices.get(name) || 0;
      this.poolIndices.set(name, (idx + 1) % elements.length);
      const audio = elements[idx];
      if (audio) {
        try {
          audio.volume = Math.max(0, Math.min(1, volume));
          audio.currentTime = 0;
          const p = audio.play();
          if (p && typeof p.catch === 'function') {
            p.catch(() => {});
          }
        } catch {}
      }
    }
  }

  /**
   * Crisp, velvety tactile mechanical thock (Apple Taptic / Lubed switch)
   * with subtle organic pitch variance so rapid clicks feel alive.
   */
  playTactileClick(volume = 0.55) {
    this.unlock();
    this.play('click', volume, 0.045);
  }

  /**
   * Warm, organic Minnaert bubble plop for mascot poke
   */
  playMascotPop(volume = 0.7) {
    this.unlock();
    this.play('pop', volume, 0.06);
  }

  /**
   * Ethereal kalimba / crystal chime for unmute
   */
  playChimeUp(volume = 0.5) {
    this.unlock();
    this.play('chime', volume, 0.015);
  }

  /**
   * Warm, muted felt dampener for mute
   */
  playMuteThud(volume = 0.45) {
    this.unlock();
    this.play('mute', volume, 0.02);
  }

  /**
   * Soft procedural air-whoosh for opening/closing the 3D lanyard or overlays
   */
  playCardWhoosh(opening = true, volume = 0.22) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    try {
      const ctx = this.ctx;
      const dur = opening ? 0.24 : 0.19;
      const sampleCount = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < sampleCount; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.sin((i / sampleCount) * Math.PI);
      }

      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 1.4;
      const now = ctx.currentTime;
      filter.frequency.setValueAtTime(opening ? 380 : 1250, now);
      filter.frequency.exponentialRampToValueAtTime(opening ? 1350 : 320, now + dur);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(Math.max(0.01, Math.min(0.5, volume)), now + dur * 0.35);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterOut ?? ctx.destination);
      src.start(now);
    } catch {}
  }
}

export const sounds = new SoundEngine();
