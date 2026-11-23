import { useState, useEffect, useRef, useCallback } from 'react';
import confetti from 'canvas-confetti';
import Ferrofluid from './components/Ferrofluid';

const COLOR_PRESETS = [
  {
    name: 'Cyber Neon',
    colors: ['#a855f7', '#06b6d4', '#ec4899'], // Violet key, Cyan strips, Pink fill
    stageGlow: 'from-purple-500/25 via-pink-500/15 to-cyan-500/20',
  },
  {
    name: 'Sunset Ember',
    colors: ['#f59e0b', '#f43f5e', '#8b5cf6'], // Amber key, Rose strips, Violet fill
    stageGlow: 'from-amber-500/25 via-rose-500/15 to-purple-500/20',
  },
  {
    name: 'Electric Aurora',
    colors: ['#06b6d4', '#10b981', '#6366f1'], // Cyan key, Emerald strips, Indigo fill
    stageGlow: 'from-cyan-500/25 via-emerald-500/15 to-indigo-500/20',
  },
  {
    name: 'Midnight Blue',
    colors: ['#38bdf8', '#818cf8', '#ffffff'], // Sky key, Indigo strips, White fill
    stageGlow: 'from-sky-500/25 via-indigo-500/15 to-blue-500/20',
  },
  {
    name: 'Toxic Lime & Purple',
    colors: ['#a3e635', '#a855f7', '#06b6d4'], // Lime key, Purple strips, Cyan fill
    stageGlow: 'from-lime-500/25 via-purple-500/15 to-cyan-500/20',
  },
];

const REACTION_FRAMES = [
  'react_happy.png',
  'react_wink.png',
  'react_shades.png',
  'react_laugh.png',
  'react_thinking.png',
  'react_silly.png',
  'react_surprised.png',
];

const ALL_FRAMES = [
  'dir_top_left.png', 'dir_top_center.png', 'dir_top_right.png',
  'dir_mid_left.png', 'dir_center.png', 'dir_mid_right.png',
  'dir_bottom_left.png', 'dir_bottom_center.png', 'dir_bottom_right.png',
  'react_blink.png', 'react_happy.png', 'react_wink.png',
  'react_surprised.png', 'react_laugh.png', 'react_smirk.png',
  'react_shades.png', 'react_thinking.png', 'react_silly.png'
];

export default function App() {
  const [currentFrame, setCurrentFrame] = useState('/mascot/dir_center.png');
  const [isReacting, setIsReacting] = useState(false);
  const [isPoked, setIsPoked] = useState(false);
  const [pokeCount, setPokeCount] = useState(0);
  const [activePresetIndex, setActivePresetIndex] = useState(0);

  const activePreset = COLOR_PRESETS[activePresetIndex];

  const lastDirectionRef = useRef('/mascot/dir_center.png');
  const audioCtxRef = useRef<AudioContext | null>(null);

  // Preload all 18 frames into memory
  useEffect(() => {
    ALL_FRAMES.forEach(f => {
      const img = new Image();
      img.src = `/mascot/${f}`;
    });
  }, []);

  // Natural Blinking Loop
  useEffect(() => {
    const blinkInterval = setInterval(() => {
      if (isReacting) return;
      setCurrentFrame('/mascot/react_blink.png');
      setTimeout(() => {
        if (!isReacting) {
          setCurrentFrame(lastDirectionRef.current);
        }
      }, 160);
    }, 4000 + Math.random() * 2000);

    return () => clearInterval(blinkInterval);
  }, [isReacting]);

  // Audio Synth for Satisfying Pops
  const playBoop = useCallback((pitch = 600) => {
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume();

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(pitch, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(pitch * 1.6, ctx.currentTime + 0.08);

      gain.gain.setValueAtTime(0.14, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.12);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.12);
    } catch {
      // AudioContext muted/unsupported
    }
  }, []);

  // Real-Time 9-Direction Mouse Tracking Across the Entire Screen
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isReacting) return;

      const normX = e.clientX / window.innerWidth;
      const normY = e.clientY / window.innerHeight;

      let frameName = 'dir_center.png';

      // 9 Direction calculation matching user's gaze
      if (normY < 0.38) {
        if (normX < 0.38) frameName = 'dir_top_left.png';
        else if (normX > 0.62) frameName = 'dir_top_right.png';
        else frameName = 'dir_top_center.png';
      } else if (normY > 0.62) {
        if (normX < 0.38) frameName = 'dir_bottom_left.png';
        else if (normX > 0.62) frameName = 'dir_bottom_right.png';
        else frameName = 'dir_bottom_center.png';
      } else {
        if (normX < 0.38) frameName = 'dir_mid_left.png';
        else if (normX > 0.62) frameName = 'dir_mid_right.png';
        else frameName = 'dir_center.png';
      }

      const fullPath = `/mascot/${frameName}`;
      if (lastDirectionRef.current !== fullPath) {
        lastDirectionRef.current = fullPath;
        setCurrentFrame(fullPath);
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [isReacting]);

  // Poke Reaction Handler (Click on mascot directly)
  const handlePoke = () => {
    setIsReacting(true);
    setIsPoked(true);
    setPokeCount(prev => prev + 1);
    playBoop(700 + Math.random() * 250);

    // Pick random reaction frame
    const randomFrame = REACTION_FRAMES[Math.floor(Math.random() * REACTION_FRAMES.length)];
    setCurrentFrame(`/mascot/${randomFrame}`);

    // Confetti on milestone pokes
    if ((pokeCount + 1) % 3 === 0) {
      confetti({
        particleCount: 50,
        spread: 75,
        origin: { y: 0.65 },
        colors: ['#f59e0b', '#38bdf8', '#ec4899', '#10b981']
      });
    }

    setTimeout(() => {
      setIsPoked(false);
      setIsReacting(false);
      setCurrentFrame(lastDirectionRef.current);
    }, 900);
  };

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#07080c] flex flex-col justify-end items-center select-none font-sans">
      
      {/* Sleek Floating Palette Switcher */}
      <div className="absolute top-6 right-6 z-30 flex items-center gap-2.5 px-3.5 py-2 rounded-full bg-black/50 backdrop-blur-md border border-white/10 shadow-2xl transition hover:border-white/20">
        <span className="text-[11px] font-mono uppercase tracking-wider text-white/50 mr-1 hidden sm:inline select-none">
          {activePreset.name}
        </span>
        {COLOR_PRESETS.map((preset, idx) => (
          <button
            key={preset.name}
            onClick={() => setActivePresetIndex(idx)}
            title={preset.name}
            aria-label={`Switch to ${preset.name}`}
            className={`relative w-4 h-4 rounded-full transition-all duration-300 transform hover:scale-125 cursor-pointer ${
              activePresetIndex === idx 
                ? 'ring-2 ring-white scale-125 shadow-[0_0_12px_rgba(255,255,255,0.6)]' 
                : 'opacity-50 hover:opacity-100'
            }`}
            style={{
              background: `linear-gradient(135deg, ${preset.colors[0]}, ${preset.colors[1]})`
            }}
          />
        ))}
      </div>

      {/* React Bits Ferrofluid Interactive WebGL2 Fluid Layer */}
      <div className="absolute inset-0 z-0">
        <Ferrofluid
          key={activePreset.name}
          colors={activePreset.colors}
          spikeHeight={1.15}
          sharpness={2.6}
          tilt={48}
          fluidity={0.65}
          turbulence={0.9}
          speed={0.45}
          mouseInteraction={true}
          mouseStrength={1.25}
          mouseRadius={0.24}
          clickPulse={true}
          transparent={true}
          opacity={0.92}
        />
      </div>

      {/* Soft Ambient Mascot Stage Glow Matching Active Theme */}
      <div className={`absolute bottom-0 left-1/2 -translate-x-1/2 w-[720px] h-[380px] bg-gradient-to-t ${activePreset.stageGlow} rounded-full blur-[140px] pointer-events-none z-10 transition-colors duration-700`} />

      {/* Mascot Layer Anchored Down at the Bottom */}
      <div className="relative z-20 w-full flex flex-col items-center justify-end pb-0">

        {/* Mascot Figure with 9 Gaze Angles & Expressions */}
        <div 
          className="relative flex flex-col items-center select-none cursor-pointer group"
          onClick={handlePoke}
        >
          {/* Subtle Ambient Backlight Halo */}
          <div className="absolute -inset-8 bg-amber-500/15 rounded-full blur-3xl opacity-50 group-hover:opacity-90 transition duration-500" />

          {/* Sliced Sprite Display Anchored Down */}
          <div 
            className={`relative w-[340px] h-[360px] sm:w-[420px] sm:h-[440px] md:w-[480px] md:h-[500px] transition-transform duration-100 ease-out ${
              isPoked ? 'animate-squish' : ''
            }`}
          >
            <img 
              key={currentFrame}
              src={currentFrame} 
              alt="Sohail Interactive Mascot" 
              className="w-full h-full object-contain object-bottom drop-shadow-[0_25px_45px_rgba(0,0,0,0.95)] pointer-events-none"
            />
          </div>

        </div>

      </div>

    </main>
  );
}
