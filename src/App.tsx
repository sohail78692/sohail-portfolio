import { useState, useEffect, useRef, useCallback } from 'react';
import confetti from 'canvas-confetti';
import { AnimatedGridPattern } from './components/AnimatedGridPattern';
import Ferrofluid from './components/Ferrofluid';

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
  const [mousePos, setMousePos] = useState<{ x: number; y: number } | null>(null);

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
      setMousePos({ x: e.clientX, y: e.clientY });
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
      
      {/* React Bits Ferrofluid Interactive WebGL2 Fluid Layer */}
      <div className="absolute inset-0 z-0">
        <Ferrofluid
          colors={['#ffffff', '#f59e0b', '#38bdf8']}
          spikeHeight={1.1}
          sharpness={2.5}
          tilt={48}
          fluidity={0.6}
          turbulence={0.9}
          speed={0.4}
          mouseInteraction={true}
          mouseStrength={1.2}
          mouseRadius={0.24}
          clickPulse={true}
          transparent={true}
          opacity={0.88}
        />
      </div>

      {/* Magic UI Animated Grid Pattern with Cursor Spotlight */}
      <AnimatedGridPattern 
        width={44}
        height={44}
        numSquares={28}
        maxOpacity={0.25}
        duration={3.5}
        mousePos={mousePos}
        enableSpotlight={true}
        className="z-10 opacity-70"
      />

      {/* Soft Ambient Mascot Stage Glow */}
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[700px] h-[360px] bg-gradient-to-t from-amber-500/15 via-indigo-500/10 to-transparent rounded-full blur-[130px] pointer-events-none z-10" />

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
