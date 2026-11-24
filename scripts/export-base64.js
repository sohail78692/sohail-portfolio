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
  buffer.writeUInt16LE(1, 20); // PCM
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

const SAMPLE_RATE = 44100;

// 1. TACTILE CLICK: Crisp, dry, wooden/glass haptic switch (18ms)
// Inspired by Apple trackpad haptic & Linear toggle
function generateTactileClick() {
  const duration = 0.018; // 18ms
  const totalSamples = Math.floor(SAMPLE_RATE * duration);
  const samples = new Float32Array(totalSamples);

  for (let i = 0; i < totalSamples; i++) {
    const t = i / SAMPLE_RATE;
    // High-frequency dry contact click
    const click = Math.sin(2 * Math.PI * 1850 * t) * Math.exp(-t / 0.0022);
    // Low wooden body thump
    const body = Math.sin(2 * Math.PI * 480 * t) * Math.exp(-t / 0.004);
    // Subtle white noise snap
    const noise = (Math.random() * 2 - 1) * Math.exp(-t / 0.0015) * 0.35;

    const fadeOut = Math.min(1, (duration - t) / 0.002);
    samples[i] = (click * 0.6 + body * 0.35 + noise) * fadeOut * 0.85;
  }
  return samples;
}

// 2. MASCOT BUBBLE POP: Soft, cute, rounded organic bubble pop (45ms)
// Inspired by Duolingo / iOS message pop
function generateMascotPop() {
  const duration = 0.048; // 48ms
  const totalSamples = Math.floor(SAMPLE_RATE * duration);
  const samples = new Float32Array(totalSamples);

  let phase = 0;
  for (let i = 0; i < totalSamples; i++) {
    const t = i / SAMPLE_RATE;

    // Fluid cavity expansion pitch curve: 420Hz -> 820Hz in 12ms, then settles smoothly to 520Hz
    let freq;
    if (t < 0.012) {
      freq = 420 + (820 - 420) * (t / 0.012);
    } else {
      freq = 820 - (820 - 520) * Math.pow((t - 0.012) / (duration - 0.012), 0.6);
    }

    phase += (2 * Math.PI * freq) / SAMPLE_RATE;

    // Warm rounded acoustic tone with pure sine
    const tone = Math.sin(phase) + 0.18 * Math.sin(phase * 2);

    // Ultra-soft 2ms attack so it has NO harsh click, just a warm bubble pop
    const attack = Math.min(1, t / 0.002);
    const decay = Math.exp(-t / 0.014);
    const fadeOut = Math.min(1, (duration - t) / 0.004);

    samples[i] = tone * attack * decay * fadeOut * 0.9;
  }
  return samples;
}

// 3. UNMUTE CHIME: Gentle dual crystalline chime (140ms)
function generateChime() {
  const duration = 0.15; // 150ms
  const totalSamples = Math.floor(SAMPLE_RATE * duration);
  const samples = new Float32Array(totalSamples);

  for (let i = 0; i < totalSamples; i++) {
    const t = i / SAMPLE_RATE;
    const tone1 = Math.sin(2 * Math.PI * 987.77 * t) * Math.exp(-t / 0.045) * 0.55; // B5
    let tone2 = 0;
    if (t >= 0.025) {
      const t2 = t - 0.025;
      tone2 = Math.sin(2 * Math.PI * 1318.51 * t2) * Math.exp(-t2 / 0.045) * 0.45; // E6
    }
    const fadeOut = Math.min(1, (duration - t) / 0.008);
    samples[i] = (tone1 + tone2) * fadeOut * 0.75;
  }
  return samples;
}

// 4. MUTE THUD: Soft muted low tick (25ms)
function generateMute() {
  const duration = 0.025; // 25ms
  const totalSamples = Math.floor(SAMPLE_RATE * duration);
  const samples = new Float32Array(totalSamples);

  for (let i = 0; i < totalSamples; i++) {
    const t = i / SAMPLE_RATE;
    const freq = 180 - (180 - 60) * (t / duration);
    const body = Math.sin(2 * Math.PI * freq * t) * Math.exp(-t / 0.006);
    const fadeOut = Math.min(1, (duration - t) / 0.003);
    samples[i] = body * fadeOut * 0.6;
  }
  return samples;
}

const clickWav = createWavBuffer(SAMPLE_RATE, generateTactileClick());
const popWav = createWavBuffer(SAMPLE_RATE, generateMascotPop());
const chimeWav = createWavBuffer(SAMPLE_RATE, generateChime());
const muteWav = createWavBuffer(SAMPLE_RATE, generateMute());

const outTs = `// Auto-generated high-fidelity PCM WAV audio base64 data URIs
// Completely eliminates external network fetching, CORS, and browser autoplay suspension bugs!

export const CLICK_SOUND_URI = 'data:audio/wav;base64,${clickWav.toString('base64')}';
export const POP_SOUND_URI = 'data:audio/wav;base64,${popWav.toString('base64')}';
export const CHIME_SOUND_URI = 'data:audio/wav;base64,${chimeWav.toString('base64')}';
export const MUTE_SOUND_URI = 'data:audio/wav;base64,${muteWav.toString('base64')}';
`;

fs.writeFileSync(path.resolve('src/lib/audioData.ts'), outTs);
console.log('Successfully generated src/lib/audioData.ts with inline WAV data URIs!');
