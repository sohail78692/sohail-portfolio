import fs from 'fs';
import path from 'path';

function createWavBuffer(sampleRate, samples) {
  const numChannels = 1;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const dataSize = samples.length * bytesPerSample;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(numChannels, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(byteRate, 28);
  buffer.writeUInt16LE(blockAlign, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    const intSample = Math.floor(clamped < 0 ? clamped * 32768 : clamped * 32767);
    buffer.writeInt16LE(intSample, offset);
    offset += 2;
  }
  return buffer;
}

const SR = 44100;

// 1. Tactile Mechanical Thock / Apple Taptic Click (Velvety, warm, dampened, zero harsh treble)
function generateClick() {
  const dur = 0.018; // 18ms
  const total = Math.floor(SR * dur);
  const out = new Float32Array(total);
  
  let pink = 0;
  for (let i = 0; i < total; i++) {
    const t = i / SR;
    const white = (Math.random() * 2 - 1);
    pink = pink * 0.75 + white * 0.25; // Gentle lowpass filtered touch texture
    
    // Warm body resonance (220Hz chassis thock)
    const body = Math.sin(2 * Math.PI * 220 * t) * Math.exp(-t / 0.005) * 0.7;
    // Tactile keycap snap (520Hz switch tactile bump)
    const snap = Math.sin(2 * Math.PI * 520 * t) * Math.exp(-t / 0.0025) * 0.35;
    // Velvet contact texture (very soft, no harsh treble)
    const texture = pink * Math.exp(-t / 0.0015) * 0.12;
    
    const env = Math.min(1, (dur - t) / 0.002);
    out[i] = (body + snap + texture) * env * 0.85;
  }
  return out;
}

// 2. Mascot Dewdrop / Organic Bubble Pop (Minnaert bubble acoustic resonance, ultra pleasant)
function generatePop() {
  const dur = 0.052; // 52ms
  const total = Math.floor(SR * dur);
  const out = new Float32Array(total);
  
  let phase = 0;
  for (let i = 0; i < total; i++) {
    const t = i / SR;
    // Minnaert bubble frequency contour: 420Hz smooth curve to 610Hz
    const progress = t / dur;
    const freq = 420 + 190 * Math.sin(Math.min(1, progress * 1.7) * Math.PI * 0.5);
    phase += (2 * Math.PI * freq) / SR;
    
    // Fundamental + gentle warm second harmonic
    const tone = Math.sin(phase) + 0.16 * Math.sin(phase * 2);
    // Sub-body warmth for acoustic presence
    const sub = Math.sin(phase * 0.5) * 0.14 * Math.exp(-t / 0.014);
    
    // Soft Hann-window attack (no hard digital click)
    const attack = Math.min(1, t / 0.0016);
    // Organic exponential decay
    const decay = Math.exp(-t / 0.013);
    const fadeOut = Math.min(1, (dur - t) / 0.004);
    
    out[i] = (tone * attack * decay + sub) * fadeOut * 0.82;
  }
  return out;
}

// 3. Ethereal Glass / Kalimba Chime (Unmute)
function generateChime() {
  const dur = 0.24; // 240ms
  const total = Math.floor(SR * dur);
  const out = new Float32Array(total);
  
  for (let i = 0; i < total; i++) {
    const t = i / SR;
    const attack1 = Math.min(1, t / 0.002);
    const tone1 = Math.sin(2 * Math.PI * 1046.5 * t) * attack1 * Math.exp(-t / 0.060) * 0.52;
    
    let tone2 = 0;
    if (t >= 0.022) {
      const t2 = t - 0.022;
      const attack2 = Math.min(1, t2 / 0.002);
      tone2 = Math.sin(2 * Math.PI * 1567.9 * t2) * attack2 * Math.exp(-t2 / 0.070) * 0.42;
    }
    const fadeOut = Math.min(1, (dur - t) / 0.01);
    out[i] = (tone1 + tone2) * fadeOut * 0.75;
  }
  return out;
}

// 4. Muted Felt Tap (Mute)
function generateMute() {
  const dur = 0.032; // 32ms
  const total = Math.floor(SR * dur);
  const out = new Float32Array(total);
  
  for (let i = 0; i < total; i++) {
    const t = i / SR;
    const attack = Math.min(1, t / 0.0015);
    const body = Math.sin(2 * Math.PI * 145 * t) * attack * Math.exp(-t / 0.0075);
    const fadeOut = Math.min(1, (dur - t) / 0.003);
    out[i] = body * fadeOut * 0.6;
  }
  return out;
}

const cBuf = createWavBuffer(SR, generateClick());
const pBuf = createWavBuffer(SR, generatePop());
const chBuf = createWavBuffer(SR, generateChime());
const mBuf = createWavBuffer(SR, generateMute());

const outDir = path.resolve('public/audio');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

fs.writeFileSync(path.join(outDir, 'click.wav'), cBuf);
fs.writeFileSync(path.join(outDir, 'pop.wav'), pBuf);
fs.writeFileSync(path.join(outDir, 'chime.wav'), chBuf);
fs.writeFileSync(path.join(outDir, 'mute.wav'), mBuf);

const audioDataContent = `// Auto-generated high-fidelity PCM WAV audio base64 data URIs
// Studio-grade acoustic physical modeling: Warm Taptic switch thock, organic Minnaert bubble plop, ethereal glass chime.

export const CLICK_SOUND_URI = 'data:audio/wav;base64,${cBuf.toString('base64')}';
export const POP_SOUND_URI = 'data:audio/wav;base64,${pBuf.toString('base64')}';
export const CHIME_SOUND_URI = 'data:audio/wav;base64,${chBuf.toString('base64')}';
export const MUTE_SOUND_URI = 'data:audio/wav;base64,${mBuf.toString('base64')}';
`;

fs.writeFileSync(path.resolve('src/lib/audioData.ts'), audioDataContent, 'utf-8');
console.log('Successfully wrote new audioData.ts and audio files!');
