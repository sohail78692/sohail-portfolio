import fs from 'fs';
import path from 'path';

function createWavBuffer(sampleRate, samples) {
  const numChannels = 1;
  const bytesPerSample = 2; // 16-bit PCM
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const dataSize = samples.length * bytesPerSample;
  const buffer = Buffer.alloc(44 + dataSize);

  // RIFF Chunk Descriptor
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);

  // "fmt " Subchunk
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16); // Subchunk1Size for PCM
  buffer.writeUInt16LE(1, 20);  // AudioFormat (1 = PCM)
  buffer.writeUInt16LE(numChannels, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(byteRate, 28);
  buffer.writeUInt16LE(blockAlign, 32);
  buffer.writeUInt16LE(16, 34); // BitsPerSample

  // "data" Subchunk
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  // Write 16-bit PCM samples
  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    const intSample = Math.floor(clamped < 0 ? clamped * 32768 : clamped * 32767);
    buffer.writeInt16LE(intSample, offset);
    offset += 2;
  }

  return buffer;
}

const SAMPLE_RATE = 44100;

// 1. TACTILE HAPTIC CLICK (Apple Magic Trackpad / Mechanical keycap tactile impulse)
function generateClick() {
  const duration = 0.022; // 22ms
  const totalSamples = Math.floor(SAMPLE_RATE * duration);
  const samples = new Float32Array(totalSamples);

  for (let i = 0; i < totalSamples; i++) {
    const t = i / SAMPLE_RATE;
    // Micro initial noise snap (0 to 4ms)
    const noise = (Math.random() * 2 - 1) * Math.exp(-t / 0.002) * 0.45;
    
    // Primary tactile snap at 1550Hz
    const primary = Math.sin(2 * Math.PI * 1550 * t) * Math.exp(-t / 0.0035) * 0.65;
    
    // Low body thud at 380Hz
    const body = Math.sin(2 * Math.PI * 380 * t) * Math.exp(-t / 0.005) * 0.35;

    // Envelope window to guarantee zero click at end
    const fadeOut = Math.min(1, (duration - t) / 0.003);
    samples[i] = (primary + body + noise) * fadeOut * 0.85;
  }
  return samples;
}

// 2. ORGANIC MASCOT BUBBLE POP (Warm, round, soft Foley bubble)
function generatePop() {
  const duration = 0.065; // 65ms
  const totalSamples = Math.floor(SAMPLE_RATE * duration);
  const samples = new Float32Array(totalSamples);

  let phase = 0;
  for (let i = 0; i < totalSamples; i++) {
    const t = i / SAMPLE_RATE;

    // Frequency sweep: start at 400Hz, rapid bubble chirp to 780Hz at 18ms, settle to 460Hz
    let freq;
    if (t < 0.018) {
      freq = 400 + (780 - 400) * (t / 0.018);
    } else {
      freq = 780 - (780 - 460) * Math.pow((t - 0.018) / (duration - 0.018), 0.7);
    }

    phase += 2 * Math.PI * freq / SAMPLE_RATE;

    // Fundamental + gentle second harmonic
    const tone = Math.sin(phase) + 0.22 * Math.sin(phase * 2);

    // Smooth soft attack (2.5ms) and warm resonant exponential decay
    const attack = Math.min(1, t / 0.0025);
    const decay = Math.exp(-t / 0.016);
    const fadeOut = Math.min(1, (duration - t) / 0.005);

    // Micro membrane snap in first 3ms
    const snap = (Math.random() * 2 - 1) * Math.exp(-t / 0.0015) * 0.15;

    samples[i] = (tone * attack * decay + snap) * fadeOut * 0.75;
  }
  return samples;
}

// 3. CRYSTALLINE UNMUTE CHIME (Warm dual bell)
function generateChime() {
  const duration = 0.22; // 220ms
  const totalSamples = Math.floor(SAMPLE_RATE * duration);
  const samples = new Float32Array(totalSamples);

  for (let i = 0; i < totalSamples; i++) {
    const t = i / SAMPLE_RATE;

    // Bell 1: 880Hz (A5)
    const b1 = Math.sin(2 * Math.PI * 880 * t) * Math.exp(-t / 0.065) * 0.55;

    // Bell 2: 1320Hz (E6), offset by 35ms
    let b2 = 0;
    if (t >= 0.035) {
      const t2 = t - 0.035;
      b2 = Math.sin(2 * Math.PI * 1320 * t2) * Math.exp(-t2 / 0.065) * 0.45;
    }

    const fadeOut = Math.min(1, (duration - t) / 0.01);
    samples[i] = (b1 + b2) * fadeOut * 0.75;
  }
  return samples;
}

// 4. MUTE THUD (Quiet damped thud)
function generateMute() {
  const duration = 0.035; // 35ms
  const totalSamples = Math.floor(SAMPLE_RATE * duration);
  const samples = new Float32Array(totalSamples);

  for (let i = 0; i < totalSamples; i++) {
    const t = i / SAMPLE_RATE;
    const freq = 160 - (160 - 45) * (t / duration);
    const body = Math.sin(2 * Math.PI * freq * t) * Math.exp(-t / 0.008);
    const fadeOut = Math.min(1, (duration - t) / 0.004);
    samples[i] = body * fadeOut * 0.65;
  }
  return samples;
}

const outDir = path.resolve('public/audio');
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

fs.writeFileSync(path.join(outDir, 'click.wav'), createWavBuffer(SAMPLE_RATE, generateClick()));
fs.writeFileSync(path.join(outDir, 'pop.wav'), createWavBuffer(SAMPLE_RATE, generatePop()));
fs.writeFileSync(path.join(outDir, 'chime.wav'), createWavBuffer(SAMPLE_RATE, generateChime()));
fs.writeFileSync(path.join(outDir, 'mute.wav'), createWavBuffer(SAMPLE_RATE, generateMute()));

console.log('Successfully generated studio-grade WAV files in public/audio/');
