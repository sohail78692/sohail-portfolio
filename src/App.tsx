import { useState, useEffect, useRef, useCallback } from 'react';
import InkBackground from './components/InkBackground';

const REACTION_FRAMES = [
  'react_happy.png',
  'react_wink.png',
  'react_shades.png',
  'react_laugh.png',
  'react_thinking.png',
  'react_smirk.png',
  'react_surprised.png',
];

const ALL_FRAMES = [
  'dir_top_left.png', 'dir_top_center.png', 'dir_top_right.png',
  'dir_mid_left.png', 'dir_center.png', 'dir_mid_right.png',
  'dir_bottom_left.png', 'dir_bottom_center.png', 'dir_bottom_right.png',
  'react_blink.png', 'react_happy.png', 'react_wink.png',
  'react_surprised.png', 'react_laugh.png', 'react_smirk.png',
  'react_shades.png', 'react_thinking.png'
];

export default function App() {
  const [currentFrame, setCurrentFrame] = useState('/mascot/react_happy.png');
  const [isIntro, setIsIntro] = useState(true);
  const [isReacting, setIsReacting] = useState(false);
  const [isPoked, setIsPoked] = useState(false);
  const [isHoveringMascot, setIsHoveringMascot] = useState(false);

  const isIntroRef = useRef(true);
  const lastDirectionRef = useRef('/mascot/dir_center.png');
  const audioCtxRef = useRef<AudioContext | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const hitMaskCache = useRef<Record<string, Uint8Array>>({});

  // Entrance animation on mount / page reload - Smooth, luxurious cinematic pacing (~2.4s total)
  useEffect(() => {
    isIntroRef.current = true;
    setIsIntro(true);

    // 1. Starts with a warm cheerful smile as he slides up from below the floor
    setCurrentFrame('/mascot/react_happy.png');

    // 2. As he cushions smoothly into position (~1.8s), gives a welcoming wink
    const t1 = setTimeout(() => {
      setCurrentFrame('/mascot/react_wink.png');
    }, 1800);

    // 3. Settles into centered gaze and hands off to interactive tracking (~2.7s)
    const t2 = setTimeout(() => {
      setCurrentFrame('/mascot/dir_center.png');
      lastDirectionRef.current = '/mascot/dir_center.png';
      isIntroRef.current = false;
      setIsIntro(false);
    }, 2700);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  // Preload all 18 frames into memory and build 100x100 alpha hitmasks
  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 100;
    canvas.height = 100;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    ALL_FRAMES.forEach(f => {
      const img = new Image();
      img.src = `/mascot/${f}`;
      img.onload = () => {
        if (!ctx) return;
        ctx.clearRect(0, 0, 100, 100);
        ctx.drawImage(img, 0, 0, 100, 100);
        const data = ctx.getImageData(0, 0, 100, 100).data;
        const alphaMap = new Uint8Array(100 * 100);
        for (let i = 0; i < 100 * 100; i++) {
          alphaMap[i] = data[i * 4 + 3];
        }
        hitMaskCache.current[f] = alphaMap;
      };
    });
  }, []);

  // Precise pixel alpha check so clicks in empty air near the mascot pass through
  const isPixelOpaque = useCallback((framePath: string, u: number, v: number): boolean => {
    const filename = framePath.split('/').pop() || '';
    const alphaMap = hitMaskCache.current[filename];
    if (!alphaMap) {
      return u >= 0.24 && u <= 0.76 && v >= 0.15;
    }
    const x = Math.floor(Math.max(0, Math.min(99, u * 100)));
    const y = Math.floor(Math.max(0, Math.min(99, v * 100)));
    return alphaMap[y * 100 + x] > 35;
  }, []);

  // Natural Blinking Loop
  useEffect(() => {
    const blinkInterval = setInterval(() => {
      if (isReacting || isIntroRef.current) return;
      setCurrentFrame('/mascot/react_blink.png');
      setTimeout(() => {
        if (!isReacting && !isIntroRef.current) {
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

  // Poke Reaction Handler (Click on mascot directly)
  const handlePoke = useCallback(() => {
    setIsReacting(true);
    setIsPoked(true);
    playBoop(700 + Math.random() * 250);

    // Pick random reaction frame
    const randomFrame = REACTION_FRAMES[Math.floor(Math.random() * REACTION_FRAMES.length)];
    setCurrentFrame(`/mascot/${randomFrame}`);

    setTimeout(() => {
      setIsPoked(false);
      setIsReacting(false);
      setCurrentFrame(lastDirectionRef.current);
    }, 900);
  }, [playBoop]);

  // Real-Time 9-Direction Pointer (Mouse & Touch) Tracking and Hover Alpha Detection
  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      // Hover detection: only show pointer cursor when directly over opaque mascot pixels
      if (imgRef.current) {
        const rect = imgRef.current.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        if (x >= 0 && x <= rect.width && y >= 0 && y <= rect.height) {
          setIsHoveringMascot(isPixelOpaque(lastDirectionRef.current, x / rect.width, y / rect.height));
        } else {
          setIsHoveringMascot(false);
        }
      }

      if (isReacting || isIntroRef.current) return;

      const normX = e.clientX / window.innerWidth;
      const normY = e.clientY / window.innerHeight;

      const isPortrait = window.innerHeight > window.innerWidth;
      const topThreshold = isPortrait ? 0.44 : 0.38;
      const bottomThreshold = isPortrait ? 0.68 : 0.62;

      let frameName = 'dir_center.png';

      // 9 Direction calculation matching user's gaze / touch
      if (normY < topThreshold) {
        if (normX < 0.38) frameName = 'dir_top_left.png';
        else if (normX > 0.62) frameName = 'dir_top_right.png';
        else frameName = 'dir_top_center.png';
      } else if (normY > bottomThreshold) {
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

    window.addEventListener('pointermove', handlePointerMove);
    return () => window.removeEventListener('pointermove', handlePointerMove);
  }, [isReacting, isPixelOpaque]);

  // Pixel-accurate mascot poke listener: clicks in transparent air pass right through to InkBackground
  useEffect(() => {
    const handlePointerDown = (e: PointerEvent) => {
      if (isIntroRef.current || !imgRef.current) return;
      const rect = imgRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      if (x >= 0 && x <= rect.width && y >= 0 && y <= rect.height) {
        const u = x / rect.width;
        const v = y / rect.height;
        if (isPixelOpaque(lastDirectionRef.current, u, v)) {
          handlePoke();
          // Stop propagation so clicking the mascot doesn't stir the fluid or wash away the headline
          e.stopPropagation();
        }
      }
    };

    window.addEventListener('pointerdown', handlePointerDown, true);
    return () => window.removeEventListener('pointerdown', handlePointerDown, true);
  }, [isPixelOpaque, handlePoke, isIntro]);

  return (
    <main className={`fixed inset-0 h-[100dvh] w-[100dvw] overflow-hidden bg-[#07080c] flex flex-col justify-end items-center select-none touch-none font-sans ${
      isHoveringMascot ? 'cursor-pointer' : 'cursor-default'
    }`}>
      
      {/* KokonutUI Fluid Ink Background - Directly Behind the Mascot */}
      <div className="absolute inset-0 z-0">
        <InkBackground
          text="Sohail Akhtar"
          fontFamily="'Caveat', cursive"
          fontWeight={700}
          centerRatio={0.44}
          sizeScale={1.20}
          wordGap={210}
          offsetX={-28}
          className="h-full w-full bg-[#07080c]"
        />
      </div>

      {/* Soft Ambient Mascot Stage Glow */}
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[min(720px,100vw)] h-[min(350px,50vh)] bg-gradient-to-t from-indigo-500/15 via-blue-500/10 to-transparent rounded-full blur-[90px] sm:blur-[140px] pointer-events-none z-10 animate-fade-in" />

      {/* Mascot Layer Anchored Down at the Bottom - Pointer events pass through to canvas */}
      <div className="relative z-20 w-full flex flex-col items-center justify-end pb-0 pointer-events-none">

        {/* Mascot Figure with 9 Gaze Angles & Expressions */}
        <div className="relative flex flex-col items-center select-none pointer-events-none">

          {/* Sliced Sprite Display Anchored Down Responsively */}
          <div 
            className={`relative w-[min(300px,82vw)] h-[min(320px,46vh)] xs:w-[340px] xs:h-[360px] sm:w-[400px] sm:h-[420px] md:w-[460px] md:h-[480px] lg:w-[480px] lg:h-[500px] max-h-[48vh] landscape:max-h-[68vh] pointer-events-none ${
              isIntro ? 'animate-entrance' : isPoked ? 'animate-squish' : ''
            }`}
          >
            <img 
              ref={imgRef}
              key={currentFrame}
              src={currentFrame} 
              alt="Sohail Interactive Mascot" 
              className="w-full h-full object-contain object-bottom pointer-events-none"
            />
          </div>

        </div>

      </div>

    </main>
  );
}
