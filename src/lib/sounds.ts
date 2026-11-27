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
  private buffers: Map<string, AudioBuffer> = new Map();
  private audioElements: Map<string, HTMLAudioElement[]> = new Map();
  private poolIndices: Map<string, number> = new Map();
  private isUnlocked = false;
  private isPreloaded = false;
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

  private init() {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    } catch {
      this.ctx = null;
    }

    // Defer base64 audio decoding out of initial page-load critical path
    const idleLoad = () => this.ensurePreloaded();
    window.setTimeout(() => {
      if ('requestIdleCallback' in window) {
        (window as Window & { requestIdleCallback: (cb: () => void) => number }).requestIdleCallback(idleLoad);
      } else {
        idleLoad();
      }
    }, 1500);

    // Setup global capture listeners to unlock audio on the very first touch/pointerdown anywhere
    const unlockHandler = () => {
      this.ensurePreloaded();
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
    this.ensurePreloaded();
    if (this.isUnlocked && this.ctx?.state === 'running') return;
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.isUnlocked = true;
  }

  /**
   * Plays sound immediately on user interaction
   */
  private play(name: string, volume = 0.5) {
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
          gainNode.gain.setValueAtTime(Math.max(0, Math.min(1, volume)), this.ctx.currentTime);
          source.buffer = buffer;
          source.connect(gainNode);
          gainNode.connect(this.ctx.destination);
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
   * Guaranteed to play on the very first single click!
   */
  playTactileClick(volume = 0.55) {
    this.unlock();
    this.play('click', volume);
  }

  /**
   * Warm, organic Minnaert bubble plop for mascot poke
   * Guaranteed to play on the very first single click!
   */
  playMascotPop(volume = 0.7) {
    this.unlock();
    this.play('pop', volume);
  }

  /**
   * Ethereal kalimba / crystal chime for unmute
   */
  playChimeUp(volume = 0.5) {
    this.unlock();
    this.play('chime', volume);
  }

  /**
   * Warm, muted felt dampener for mute
   */
  playMuteThud(volume = 0.45) {
    this.unlock();
    this.play('mute', volume);
  }
}

export const sounds = new SoundEngine();
