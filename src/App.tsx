import { useState, useEffect, useRef, useCallback } from 'react';
import InkBackground from './components/InkBackground';
import Navbar from './components/Navbar';
import { PullCordLamp } from './components/ui/pull-cord-lamp';
import { sounds } from './lib/sounds';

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
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('theme');
      if (saved === 'light' || saved === 'dark') return saved;
    }
    return 'dark';
  });
  const [activeTab, setActiveTab] = useState('work');

  const isIntroRef = useRef(true);
  const introTimeoutsRef = useRef<number[]>([]);
  const lastDirectionRef = useRef('/mascot/dir_center.png');
  const imgRef = useRef<HTMLImageElement | null>(null);

  // Synchronize dark/light theme class on document.documentElement
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.add('light');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  const handleToggleTheme = useCallback((forcedTheme?: 'dark' | 'light') => {
    setTheme(prev => {
      const next = forcedTheme ?? (prev === 'dark' ? 'light' : 'dark');
      return next;
    });
  }, []);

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

    introTimeoutsRef.current = [t1, t2];

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  // Preload all 18 frames into memory for seamless, zero-flicker gaze tracking
  useEffect(() => {
    ALL_FRAMES.forEach(f => {
      const img = new Image();
      img.src = `/mascot/${f}`;
    });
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

  const handleToggleSound = useCallback(() => {
    setSoundEnabled(prev => {
      const next = !prev;
      if (next) {
        sounds.playChimeUp();
      } else {
        sounds.playMuteThud();
      }
      return next;
    });
  }, []);

  // Poke Reaction Handler (Click on mascot directly)
  const handlePoke = useCallback(() => {
    sounds.unlock();

    // Cancel intro immediately so the mascot responds instantly on the very first touch
    if (isIntroRef.current) {
      introTimeoutsRef.current.forEach(clearTimeout);
      introTimeoutsRef.current = [];
      isIntroRef.current = false;
      setIsIntro(false);
    }

    setIsReacting(true);
    setIsPoked(true);
    if (soundEnabled) {
      sounds.playMascotPop();
    }

    // Pick random reaction frame
    const randomFrame = REACTION_FRAMES[Math.floor(Math.random() * REACTION_FRAMES.length)];
    setCurrentFrame(`/mascot/${randomFrame}`);

    setTimeout(() => {
      setIsPoked(false);
      setIsReacting(false);
      setCurrentFrame(lastDirectionRef.current);
    }, 900);
  }, [soundEnabled]);

  // Luxury mechanical switch click for tabs & buttons
  const handlePlayClick = useCallback(() => {
    if (soundEnabled) {
      sounds.playTactileClick();
    }
  }, [soundEnabled]);

  const handleNavigate = useCallback((section: string) => {
    setActiveTab(section);
    if (soundEnabled) {
      sounds.playTactileClick();
    }
  }, [soundEnabled]);

  // Real-Time 9-Direction Pointer (Mouse & Touch) Tracking
  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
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
  }, [isReacting]);

  return (
    <main className="fixed inset-0 h-[100dvh] w-[100dvw] overflow-hidden bg-[#f8f9fb] dark:bg-[#07080c] flex flex-col justify-end items-center select-none touch-none font-sans cursor-default transition-colors duration-500">
      
      {/* Floating Dynamic Island Top Navbar */}
      <Navbar
        activeTab={activeTab}
        theme={theme}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        onNavigate={handleNavigate}
        onPlayClick={handlePlayClick}
      />

      {/* 21st.dev / TactileUI Pull-Cord Pendant Lamp Theme Toggle */}
      <div className="fixed top-0 right-1 sm:right-2 md:right-2.5 lg:right-6 xl:right-10 z-40 pointer-events-auto select-none drop-shadow-md overflow-visible">
        <div className="w-[50px] h-[130px] sm:w-[82px] sm:h-[155px] lg:w-[92px] lg:h-[165px] overflow-visible">
          <PullCordLamp
            size="fill"
            shade="dome"
            bulb="clear"
            warmth={2700}
            sound={soundEnabled}
            on={theme === 'light'}
            onChange={(isLit) => {
              handleToggleTheme(isLit ? 'light' : 'dark');
            }}
            label={theme === 'light' ? 'Turn off lamp (Dark Mode)' : 'Turn on lamp (Light Mode)'}
          />
        </div>
      </div>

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
          className="h-full w-full bg-[#f8f9fb] dark:bg-[#07080c] transition-colors duration-500"
        />
      </div>

      {/* Soft Ambient Mascot Stage Glow */}
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[min(720px,100vw)] h-[min(350px,50vh)] bg-gradient-to-t from-blue-400/10 via-indigo-300/5 to-transparent dark:from-indigo-500/15 dark:via-blue-500/10 dark:to-transparent rounded-full blur-[90px] sm:blur-[140px] pointer-events-none z-10 transition-colors duration-500 animate-fade-in" />

      {/* Mascot Layer Anchored Down at the Bottom - Pointer events pass through to canvas */}
      <div className="relative z-20 w-full flex flex-col items-center justify-end pb-0 pointer-events-none">

        {/* Mascot Figure with 9 Gaze Angles & Expressions */}
        <div className="relative flex flex-col items-center select-none pointer-events-none">

          {/* Interactive Mascot Display Anchored Down Responsively */}
          <div 
            onPointerDown={(e) => {
              e.stopPropagation();
              handlePoke();
            }}
            onClick={(e) => {
              e.stopPropagation();
            }}
            className={`relative w-[min(320px,82vw)] aspect-square xs:w-[360px] sm:w-[420px] md:w-[460px] lg:w-[480px] max-h-[48vh] landscape:max-h-[68vh] pointer-events-auto cursor-pointer select-none ${
              isIntro ? 'animate-entrance' : isPoked ? 'animate-squish' : ''
            }`}
            title="Click to poke Sohail!"
          >
            <img 
              ref={imgRef}
              src={currentFrame} 
              alt="Sohail Interactive Mascot" 
              className="w-full h-full object-contain object-bottom pointer-events-none select-none"
              draggable={false}
            />
          </div>

        </div>

      </div>

    </main>
  );
}
