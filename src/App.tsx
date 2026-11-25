import { useState, useEffect, useRef, useCallback } from 'react';
import InkBackground from './components/InkBackground';
import Navbar from './components/Navbar';
import { PullCordLamp } from './components/ui/pull-cord-lamp';
import { sounds } from './lib/sounds';

const REACTION_FRAMES = [
  'react_happy.webp',
  'react_wink.webp',
  'react_shades.webp',
  'react_laugh.webp',
  'react_thinking.webp',
  'react_smirk.webp',
  'react_surprised.webp',
];

const ALL_FRAMES = [
  'dir_top_left.webp', 'dir_top_center.webp', 'dir_top_right.webp',
  'dir_mid_left.webp', 'dir_center.webp', 'dir_mid_right.webp',
  'dir_bottom_left.webp', 'dir_bottom_center.webp', 'dir_bottom_right.webp',
  'react_blink.webp', 'react_happy.webp', 'react_wink.webp',
  'react_surprised.webp', 'react_laugh.webp', 'react_smirk.webp',
  'react_shades.webp', 'react_thinking.webp'
];

export default function App() {
  const [currentFrame, setCurrentFrame] = useState('/mascot/react_happy.webp');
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
  const lampTimeoutsRef = useRef<number[]>([]);
  const lastDirectionRef = useRef('/mascot/dir_center.webp');
  const imgRef = useRef<HTMLImageElement | null>(null);
  const motionRef = useRef<HTMLDivElement | null>(null);

  const switchFrame = useCallback((nextFrame: string) => {
    setCurrentFrame(prev => (prev === nextFrame ? prev : nextFrame));
  }, []);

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

  // Clean up lamp reaction timeouts on unmount
  useEffect(() => {
    return () => {
      lampTimeoutsRef.current.forEach(clearTimeout);
    };
  }, []);

  const handleToggleTheme = useCallback((forcedTheme?: 'dark' | 'light') => {
    sounds.unlock();

    // Cancel any intro if it's currently running so mascot responds immediately
    if (isIntroRef.current) {
      introTimeoutsRef.current.forEach(clearTimeout);
      introTimeoutsRef.current = [];
      isIntroRef.current = false;
      setIsIntro(false);
    }

    // Cancel any previous lamp reaction timeouts
    lampTimeoutsRef.current.forEach(clearTimeout);
    lampTimeoutsRef.current = [];

    setTheme(prev => {
      const next = forcedTheme ?? (prev === 'dark' ? 'light' : 'dark');

      setIsReacting(true);

      if (next === 'light') {
        // Turning light ON: Look up at lamp, then give a welcoming cheerful wink
        switchFrame('/mascot/dir_top_right.webp');
        const t1 = window.setTimeout(() => {
          switchFrame('/mascot/react_wink.webp');
          const t2 = window.setTimeout(() => {
            setIsReacting(false);
            switchFrame(lastDirectionRef.current);
          }, 950);
          lampTimeoutsRef.current.push(t2);
        }, 160);
        lampTimeoutsRef.current.push(t1);
      } else {
        // Turning light OFF: Look up at lamp, then do a cozy peaceful blink
        switchFrame('/mascot/dir_top_right.webp');
        const t1 = window.setTimeout(() => {
          switchFrame('/mascot/react_blink.webp');
          const t2 = window.setTimeout(() => {
            setIsReacting(false);
            switchFrame(lastDirectionRef.current);
          }, 700);
          lampTimeoutsRef.current.push(t2);
        }, 160);
        lampTimeoutsRef.current.push(t1);
      }

      return next;
    });
  }, []);

  // Entrance animation on mount / page reload - Snappy, choreographed 1.55s sequence
  useEffect(() => {
    isIntroRef.current = true;
    setIsIntro(true);

    // 1. Starts with a warm cheerful smile as he glides smoothly into place
    switchFrame('/mascot/react_happy.webp');

    // 2. Right as the ink signature finishes writing (~950ms), gives a welcoming wink
    const t1 = setTimeout(() => {
      switchFrame('/mascot/react_wink.webp');
    }, 950);

    // 3. Settles into centered gaze and hands off cleanly to 60fps tracking (~1.55s)
    const t2 = setTimeout(() => {
      switchFrame('/mascot/dir_center.webp');
      lastDirectionRef.current = '/mascot/dir_center.webp';
      isIntroRef.current = false;
      setIsIntro(false);
    }, 1550);

    introTimeoutsRef.current = [t1, t2];

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [switchFrame]);

  // Preload & pre-decode remaining frames during idle time so swaps never flicker or blank
  const preloadedImgsRef = useRef<HTMLImageElement[]>([]);
  useEffect(() => {
    let cancelled = false;
    const preloadRemaining = () => {
      if (cancelled) return;
      preloadedImgsRef.current = ALL_FRAMES.filter(f => f !== 'react_happy.webp').map(f => {
        const img = new Image();
        img.src = `/mascot/${f}`;
        img.decode?.().catch(() => {});
        return img;
      });
    };

    const timer = window.setTimeout(() => {
      if ('requestIdleCallback' in window) {
        (window as Window & { requestIdleCallback: (cb: () => void) => number }).requestIdleCallback(preloadRemaining);
      } else {
        preloadRemaining();
      }
    }, 700);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);

  // Natural Blinking Loop
  useEffect(() => {
    const blinkInterval = setInterval(() => {
      if (isReacting || isIntroRef.current) return;
      switchFrame('/mascot/react_blink.webp');
      setTimeout(() => {
        if (!isReacting && !isIntroRef.current) {
          switchFrame(lastDirectionRef.current);
        }
      }, 160);
    }, 4000 + Math.random() * 2000);

    return () => clearInterval(blinkInterval);
  }, [isReacting, switchFrame]);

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

  const hitMaskRef = useRef<{ size: number; data: Uint8ClampedArray } | null>(null);

  // Build a lightweight 90x90 alpha mask once so pointermove hit-testing has zero GPU readbacks
  const buildHitMask = useCallback((img: HTMLImageElement) => {
    if (hitMaskRef.current || !img.naturalWidth || !img.naturalHeight) return;
    const size = 90;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    try {
      ctx.drawImage(img, 0, 0, size, size);
      const imgData = ctx.getImageData(0, 0, size, size).data;
      const alpha = new Uint8ClampedArray(size * size);
      for (let i = 0; i < size * size; i++) {
        alpha[i] = imgData[i * 4 + 3];
      }
      hitMaskRef.current = { size, data: alpha };
    } catch {
      // Ignore tainted canvas errors if any
    }
  }, []);

  // O(1) pixel-alpha check using cached mask so hovering never stalls the main thread
  const checkMascotHit = useCallback((clientX: number, clientY: number) => {
    const img = imgRef.current;
    if (!img || !img.naturalWidth || !img.naturalHeight) return true;

    if (!hitMaskRef.current) {
      buildHitMask(img);
    }

    const rect = img.getBoundingClientRect();
    const clickX = clientX - rect.left;
    const clickY = clientY - rect.top;

    const imgAspect = img.naturalWidth / img.naturalHeight;
    const boxAspect = rect.width / rect.height;

    let renderW = rect.width;
    let renderH = rect.height;
    let offsetX = 0;
    let offsetY = 0;

    if (boxAspect > imgAspect) {
      renderH = rect.height;
      renderW = renderH * imgAspect;
      offsetX = (rect.width - renderW) / 2;
      offsetY = rect.height - renderH;
    } else {
      renderW = rect.width;
      renderH = renderW / imgAspect;
      offsetX = 0;
      offsetY = rect.height - renderH;
    }

    const relX = clickX - offsetX;
    const relY = clickY - offsetY;

    if (relX < 0 || relY < 0 || relX >= renderW || relY >= renderH) {
      return false;
    }

    const mask = hitMaskRef.current;
    if (!mask) return true;

    const mx = Math.min(mask.size - 1, Math.max(0, Math.floor((relX / renderW) * mask.size)));
    const my = Math.min(mask.size - 1, Math.max(0, Math.floor((relY / renderH) * mask.size)));
    return mask.data[my * mask.size + mx] > 30;
  }, [buildHitMask]);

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
    switchFrame(`/mascot/${randomFrame}`);

    setTimeout(() => {
      setIsPoked(false);
      setIsReacting(false);
      switchFrame(lastDirectionRef.current);
    }, 900);
  }, [soundEnabled, switchFrame]);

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

  // Real-Time 9-Direction Pointer Tracking + Smooth GPU Spring Follow
  useEffect(() => {
    let targetX = 0;
    let targetY = 0;
    let targetRot = 0;
    let curX = 0;
    let curY = 0;
    let curRot = 0;
    let rafId = 0;

    const tick = () => {
      rafId = 0;
      const ease = 0.14;
      curX += (targetX - curX) * ease;
      curY += (targetY - curY) * ease;
      curRot += (targetRot - curRot) * ease;

      if (motionRef.current) {
        motionRef.current.style.transform = `translate3d(${curX.toFixed(2)}px, ${curY.toFixed(2)}px, 0) rotate(${curRot.toFixed(2)}deg)`;
      }

      if (
        Math.abs(targetX - curX) > 0.03 ||
        Math.abs(targetY - curY) > 0.03 ||
        Math.abs(targetRot - curRot) > 0.01
      ) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const scheduleTick = () => {
      if (!rafId) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (isIntroRef.current) return;

      const normX = e.clientX / window.innerWidth;
      const normY = e.clientY / window.innerHeight;

      // Smooth continuous spring lean toward cursor (grounded at bottom)
      targetX = (normX - 0.5) * 16;
      targetY = Math.max(-3, (normY - 0.5) * 6);
      targetRot = (normX - 0.5) * 2.6;
      scheduleTick();

      if (isReacting) return;

      const isPortrait = window.innerHeight > window.innerWidth;
      const topThreshold = isPortrait ? 0.44 : 0.38;
      const bottomThreshold = isPortrait ? 0.68 : 0.62;

      let frameName = 'dir_center.webp';

      // 9 Direction calculation matching user's gaze / touch
      if (normY < topThreshold) {
        if (normX < 0.38) frameName = 'dir_top_left.webp';
        else if (normX > 0.62) frameName = 'dir_top_right.webp';
        else frameName = 'dir_top_center.webp';
      } else if (normY > bottomThreshold) {
        if (normX < 0.38) frameName = 'dir_bottom_left.webp';
        else if (normX > 0.62) frameName = 'dir_bottom_right.webp';
        else frameName = 'dir_bottom_center.webp';
      } else {
        if (normX < 0.38) frameName = 'dir_mid_left.webp';
        else if (normX > 0.62) frameName = 'dir_mid_right.webp';
        else frameName = 'dir_center.webp';
      }

      const fullPath = `/mascot/${frameName}`;
      if (lastDirectionRef.current !== fullPath) {
        lastDirectionRef.current = fullPath;
        switchFrame(fullPath);
      }
    };

    const handlePointerLeave = () => {
      targetX = 0;
      targetY = 0;
      targetRot = 0;
      scheduleTick();
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', handlePointerLeave);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      document.documentElement.removeEventListener('pointerleave', handlePointerLeave);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [isReacting, switchFrame]);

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
            warmth={3400}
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

        {/* Mascot Figure with 9 Gaze Angles, Smooth Spring Lean & Expressions */}
        <div
          ref={motionRef}
          style={{ transformOrigin: 'bottom center', willChange: 'transform' }}
          className="relative flex flex-col items-center select-none pointer-events-none"
        >

          {/* Interactive Mascot Display Anchored Down Responsively */}
          <div 
            onPointerDown={(e) => {
              if (!checkMascotHit(e.clientX, e.clientY)) {
                // Clicked on transparent empty space around mascot — forward to fluid ink background
                const elements = document.elementsFromPoint(e.clientX, e.clientY);
                const bg = elements.find(el => el !== e.currentTarget && !e.currentTarget.contains(el));
                if (bg) {
                  bg.dispatchEvent(new PointerEvent(e.type, e.nativeEvent));
                }
                return;
              }
              e.stopPropagation();
              handlePoke();
            }}
            onPointerMove={(e) => {
              const isHit = checkMascotHit(e.clientX, e.clientY);
              if (e.currentTarget.style.cursor !== (isHit ? 'pointer' : 'default')) {
                e.currentTarget.style.cursor = isHit ? 'pointer' : 'default';
              }
            }}
            onClick={(e) => {
              if (!checkMascotHit(e.clientX, e.clientY)) {
                return;
              }
              e.stopPropagation();
            }}
            className={`relative w-[min(320px,82vw)] aspect-square xs:w-[360px] sm:w-[420px] md:w-[460px] lg:w-[480px] max-h-[48vh] landscape:max-h-[68vh] pointer-events-auto select-none ${
              isIntro ? 'animate-entrance' : isPoked ? 'animate-squish' : ''
            }`}
            title="Click to poke Sohail!"
          >
            <img 
              ref={imgRef}
              src={currentFrame} 
              alt="Sohail Interactive Mascot" 
              width={900}
              height={900}
              fetchPriority="high"
              decoding="sync"
              className="relative w-full h-full object-contain object-bottom pointer-events-none select-none"
              draggable={false}
            />
          </div>

        </div>

      </div>

    </main>
  );
}
