import { useState, useEffect, useRef, useCallback } from 'react';
import InkBackground from './components/InkBackground';
import { PullCordLamp } from './components/ui/pull-cord-lamp';
import { ContactLinks } from './components/ContactLinks';
import { AboutModal } from './components/AboutModal';
import { ProjectsShowcase, WorkButton, type ProjectsInterest } from './components/ProjectsShowcase';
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
  const [isContactThinking, setIsContactThinking] = useState(false);
  const [isAboutHappy, setIsAboutHappy] = useState(false);
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [isContactOpen, setIsContactOpen] = useState(false);
  const [isProjectsOpen, setIsProjectsOpen] = useState(false);
  const [projectsInterest, setProjectsInterest] = useState<ProjectsInterest>(null);
  const [workHover, setWorkHover] = useState(false);
  const [workSeen, setWorkSeen] = useState(false);
  const workTriggerRef = useRef<HTMLButtonElement | null>(null);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => !sounds.isMuted());
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('theme');
      if (saved === 'light' || saved === 'dark') return saved;
    }
    return 'dark';
  });
  const [showLampHint, setShowLampHint] = useState(false);
  const [showMascotHint, setShowMascotHint] = useState(false);
  const [mascotHintClosing, setMascotHintClosing] = useState(false);

  const isIntroRef = useRef(true);
  const isContactThinkingRef = useRef(false);
  const isAboutHappyRef = useRef(false);
  const projectsInterestRef = useRef<ProjectsInterest>(null);
  const introTimeoutsRef = useRef<number[]>([]);
  const lampTimeoutsRef = useRef<number[]>([]);
  const soundTimeoutsRef = useRef<number[]>([]);
  const lampHintTimerRef = useRef<number | null>(null);
  const lampInteractedRef = useRef(false);
  const mascotHintShowTimerRef = useRef<number | null>(null);
  const mascotHintFadeTimerRef = useRef<number | null>(null);
  const mascotHintHideTimerRef = useRef<number | null>(null);
  const mascotInteractedRef = useRef(false);
  const lastDirectionRef = useRef('/mascot/dir_center.webp');
  const imgRef = useRef<HTMLImageElement | null>(null);
  const motionRef = useRef<HTMLDivElement | null>(null);
  const isReactingRef = useRef(false);
  const pokeTimeoutRef = useRef<number | null>(null);
  const themeRef = useRef(theme);
  const soundEnabledRef = useRef(soundEnabled);

  const switchFrame = useCallback((nextFrame: string) => {
    setCurrentFrame(prev => (prev === nextFrame ? prev : nextFrame));
  }, []);

  // Keep a ref in sync so long-lived effects can read it without re-subscribing
  const setReacting = useCallback((value: boolean) => {
    isReactingRef.current = value;
    setIsReacting(value);
  }, []);

  // Frame to settle on when no reaction is playing: UI "interest" beats pointer gaze
  const hasInterest = () =>
    isContactThinkingRef.current || isAboutHappyRef.current || projectsInterestRef.current !== null;
  const restingFrame = useCallback(() => {
    if (isContactThinkingRef.current) return '/mascot/react_thinking.webp';
    // Work open on phones: the panels sit above him, so he looks up at them
    if (projectsInterestRef.current === 'up') return '/mascot/dir_top_center.webp';
    if (projectsInterestRef.current === 'hover') return '/mascot/react_shades.webp';
    if (isAboutHappyRef.current) return '/mascot/react_happy.webp';
    return lastDirectionRef.current;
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
    themeRef.current = theme;
    try {
      localStorage.setItem('theme', theme);
    } catch {
      // Ignore storage errors in private browsing
    }
  }, [theme]);

  // Show subtle lamp hint after 4.5s on initial load/reload if user hasn't interacted with the lamp yet
  useEffect(() => {
    lampInteractedRef.current = false;
    setShowLampHint(false);

    lampHintTimerRef.current = window.setTimeout(() => {
      if (!lampInteractedRef.current) {
        setShowLampHint(true);
      }
    }, 4500);

    return () => {
      lampTimeoutsRef.current.forEach(clearTimeout);
      soundTimeoutsRef.current.forEach(clearTimeout);
      if (lampHintTimerRef.current !== null) {
        clearTimeout(lampHintTimerRef.current);
      }
      if (pokeTimeoutRef.current !== null) {
        clearTimeout(pokeTimeoutRef.current);
      }
    };
  }, []);

  const dismissLampHint = useCallback(() => {
    lampInteractedRef.current = true;
    setShowLampHint(false);
    if (lampHintTimerRef.current !== null) {
      clearTimeout(lampHintTimerRef.current);
      lampHintTimerRef.current = null;
    }
  }, []);

  const dismissMascotHint = useCallback(() => {
    mascotInteractedRef.current = true;
    setShowMascotHint(false);
    setMascotHintClosing(false);
    if (mascotHintShowTimerRef.current !== null) {
      clearTimeout(mascotHintShowTimerRef.current);
      mascotHintShowTimerRef.current = null;
    }
    if (mascotHintFadeTimerRef.current !== null) {
      clearTimeout(mascotHintFadeTimerRef.current);
      mascotHintFadeTimerRef.current = null;
    }
    if (mascotHintHideTimerRef.current !== null) {
      clearTimeout(mascotHintHideTimerRef.current);
      mascotHintHideTimerRef.current = null;
    }
  }, []);

  // Show mascot tap hint at 2s on initial load/reload, stay visible for ~3.5s, then fade away
  useEffect(() => {
    mascotInteractedRef.current = false;
    setShowMascotHint(false);
    setMascotHintClosing(false);

    mascotHintShowTimerRef.current = window.setTimeout(() => {
      if (mascotInteractedRef.current) return;
      setShowMascotHint(true);

      mascotHintFadeTimerRef.current = window.setTimeout(() => {
        setMascotHintClosing(true);
      }, 3500);

      mascotHintHideTimerRef.current = window.setTimeout(() => {
        setShowMascotHint(false);
        setMascotHintClosing(false);
      }, 3950);
    }, 2500);

    return () => {
      if (mascotHintShowTimerRef.current !== null) clearTimeout(mascotHintShowTimerRef.current);
      if (mascotHintFadeTimerRef.current !== null) clearTimeout(mascotHintFadeTimerRef.current);
      if (mascotHintHideTimerRef.current !== null) clearTimeout(mascotHintHideTimerRef.current);
    };
  }, []);

  const handleToggleTheme = useCallback((forcedTheme?: 'dark' | 'light') => {
    sounds.unlock();
    dismissLampHint();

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

    const next = forcedTheme ?? (themeRef.current === 'dark' ? 'light' : 'dark');
    themeRef.current = next;
    setTheme(next);
    setReacting(true);

    // Look up at the lamp, then wink (light ON) or do a cozy blink (light OFF)
    switchFrame('/mascot/dir_top_right.webp');
    const t1 = window.setTimeout(() => {
      switchFrame(next === 'light' ? '/mascot/react_wink.webp' : '/mascot/react_blink.webp');
      const t2 = window.setTimeout(() => {
        setReacting(false);
        switchFrame(restingFrame());
      }, next === 'light' ? 950 : 700);
      lampTimeoutsRef.current.push(t2);
    }, 160);
    lampTimeoutsRef.current.push(t1);
  }, [dismissLampHint, restingFrame, setReacting, switchFrame]);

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

  // Preload & pre-decode remaining frames after initial load/intro so mobile LCP & TBT stay fast
  const preloadedImgsRef = useRef<HTMLImageElement[]>([]);
  useEffect(() => {
    let cancelled = false;
    let restStarted = false;
    const sizesAttr = '(max-width: 640px) 320px, 480px';

    const queuePreload = (file: string) => {
      const img = new Image();
      img.sizes = sizesAttr;
      img.srcset = `/mascot/560/${file} 560w, /mascot/${file} 720w`;
      img.src = `/mascot/${file}`;
      img.decode?.().catch(() => {});
      preloadedImgsRef.current.push(img);
    };

    const preloadCritical = () => {
      if (cancelled) return;
      for (const f of ['react_wink.webp', 'dir_center.webp']) {
        queuePreload(f);
      }
    };

    const preloadRemaining = () => {
      if (cancelled || restStarted) return;
      restStarted = true;
      const remaining = ALL_FRAMES.filter(
        (f) => f !== 'react_happy.webp' && f !== 'react_wink.webp' && f !== 'dir_center.webp'
      );
      let idx = 0;
      const step = () => {
        if (cancelled || idx >= remaining.length) return;
        queuePreload(remaining[idx++]);
        if (idx < remaining.length) {
          window.setTimeout(step, 140);
        }
      };
      step();
    };

    const criticalTimer = window.setTimeout(preloadCritical, 500);
    const restTimer = window.setTimeout(preloadRemaining, 10500);

    const onFirstInteraction = () => {
      preloadRemaining();
      cleanupListeners();
    };
    const cleanupListeners = () => {
      window.removeEventListener('pointermove', onFirstInteraction);
      window.removeEventListener('pointerdown', onFirstInteraction);
      window.removeEventListener('keydown', onFirstInteraction);
      window.removeEventListener('touchstart', onFirstInteraction);
    };
    window.addEventListener('pointermove', onFirstInteraction, { passive: true, once: true });
    window.addEventListener('pointerdown', onFirstInteraction, { passive: true, once: true });
    window.addEventListener('keydown', onFirstInteraction, { passive: true, once: true });
    window.addEventListener('touchstart', onFirstInteraction, { passive: true, once: true });

    return () => {
      cancelled = true;
      clearTimeout(criticalTimer);
      clearTimeout(restTimer);
      cleanupListeners();
    };
  }, []);

  // Sync mascot expression when user hovers/opens "Get in touch" (thinking) or "About" (happy)
  useEffect(() => {
    isContactThinkingRef.current = isContactThinking;
    isAboutHappyRef.current = isAboutHappy;
    projectsInterestRef.current = projectsInterest ?? (workHover ? 'hover' : null);
    if (isIntroRef.current || isReacting) return;
    switchFrame(restingFrame());
  }, [isContactThinking, isAboutHappy, projectsInterest, workHover, isReacting, restingFrame, switchFrame]);

  // Natural Blinking Loop (fresh random gap each blink; reads refs so it never restarts)
  useEffect(() => {
    const isBusy = () =>
      isReactingRef.current || isIntroRef.current || hasInterest();
    let blinkTimer = 0;
    let openTimer = 0;

    const scheduleBlink = () => {
      blinkTimer = window.setTimeout(() => {
        if (!isBusy()) {
          switchFrame('/mascot/react_blink.webp');
          openTimer = window.setTimeout(() => {
            if (!isBusy()) switchFrame(lastDirectionRef.current);
          }, 160);
        }
        scheduleBlink();
      }, 4000 + Math.random() * 2000);
    };
    scheduleBlink();

    return () => {
      clearTimeout(blinkTimer);
      clearTimeout(openTimer);
    };
  }, [switchFrame]);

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
    dismissMascotHint();

    // Cancel intro immediately so the mascot responds instantly on the very first touch
    if (isIntroRef.current) {
      introTimeoutsRef.current.forEach(clearTimeout);
      introTimeoutsRef.current = [];
      isIntroRef.current = false;
      setIsIntro(false);
    }

    setReacting(true);
    setIsPoked(true);
    if (soundEnabledRef.current) {
      sounds.playMascotPop();
    }

    // Pick random reaction frame
    const randomFrame = REACTION_FRAMES[Math.floor(Math.random() * REACTION_FRAMES.length)];
    switchFrame(`/mascot/${randomFrame}`);

    // Restart the reset timer so rapid pokes don't end the latest reaction early
    if (pokeTimeoutRef.current !== null) clearTimeout(pokeTimeoutRef.current);
    pokeTimeoutRef.current = window.setTimeout(() => {
      pokeTimeoutRef.current = null;
      setIsPoked(false);
      setReacting(false);
      switchFrame(restingFrame());
    }, 900);
  }, [restingFrame, setReacting, switchFrame, dismissMascotHint]);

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

      if (isReactingRef.current) return;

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
        if (!hasInterest()) {
          switchFrame(fullPath);
        }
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
    // Deliberately not keyed on isReacting: re-subscribing reset the spring to 0 and made the mascot jump
  }, [switchFrame]);

  const toggleSound = useCallback(() => {
    if (isIntroRef.current) {
      introTimeoutsRef.current.forEach(clearTimeout);
      introTimeoutsRef.current = [];
      isIntroRef.current = false;
      setIsIntro(false);
    }

    soundTimeoutsRef.current.forEach(clearTimeout);
    soundTimeoutsRef.current = [];

    const next = !soundEnabledRef.current;
    soundEnabledRef.current = next;
    setSoundEnabled(next);
    sounds.setMuted(!next);
    setReacting(true);
    setIsPoked(true);

    // Glance up-left at the turntable, then laugh happily (ON) or act surprised (Muted)
    switchFrame('/mascot/dir_top_left.webp');
    const tBounce = window.setTimeout(() => setIsPoked(false), 320);
    const t1 = window.setTimeout(() => {
      switchFrame(next ? '/mascot/react_laugh.webp' : '/mascot/react_surprised.webp');
      const t2 = window.setTimeout(() => {
        setReacting(false);
        switchFrame(restingFrame());
      }, 900);
      soundTimeoutsRef.current.push(t2);
    }, 150);
    soundTimeoutsRef.current.push(tBounce, t1);
  }, [restingFrame, setReacting, switchFrame]);

  // Keyboard shortcut: Alt+M toggles sound mute (modifier keeps it WCAG 2.1.4-safe for speech/AT users)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.altKey || e.metaKey || e.ctrlKey || e.shiftKey || e.repeat) return;
      if (e.code === 'KeyM') {
        e.preventDefault();
        toggleSound();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggleSound]);

  const handleProjectsOpenChange = (next: boolean) => {
    setIsProjectsOpen(next);
    if (next) {
      setWorkSeen(true);
      dismissLampHint();
      setIsAboutOpen(false);
      setIsContactOpen(false);
      dismissMascotHint();
    }
  };

  return (
    <main className="fixed inset-0 h-[100dvh] w-[100dvw] overflow-hidden bg-[#f8f9fb] dark:bg-[#07080c] flex flex-col justify-end items-center select-none touch-none font-sans cursor-default transition-colors duration-500">

      {/* Tactile Miniature Vinyl Turntable Sound Toggle (physical sibling to top-right Lamp) */}
      <button
        type="button"
        data-work-keep=""
        onClick={toggleSound}
        aria-pressed={!soundEnabled}
        aria-label={soundEnabled ? 'Mute sound effects' : 'Unmute sound effects'}
        title={soundEnabled ? 'Sound on (Alt+M) — click to mute' : 'Sound muted (Alt+M) — click to unmute'}
        className="group fixed top-5 left-5 sm:top-8 sm:left-8 z-40 flex items-center gap-2.5 cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/30 dark:focus-visible:ring-white/35 rounded-2xl active:scale-95 transition-transform duration-200"
      >
        <div
          className={`relative w-[56px] h-[56px] sm:w-[64px] sm:h-[64px] transition-opacity duration-300 ${
            soundEnabled ? 'opacity-100' : 'opacity-75 hover:opacity-95'
          }`}
        >
          {/* Machined Brushed-Metal Plinth Housing (Light: Anodized Silver / Dark: Gunmetal Obsidian) */}
          <div
            aria-hidden="true"
            className="
              absolute inset-0 rounded-[18px]
              bg-gradient-to-br from-white via-[#f1f3f7] to-[#e2e6ee]
              dark:from-[#1d2230] dark:via-[#141822] dark:to-[#0c0e15]
              border border-zinc-900/15 dark:border-white/15
              shadow-[0_12px_28px_-8px_rgba(0,0,0,0.2),inset_0_1px_1px_rgba(255,255,255,0.95)]
              dark:shadow-[0_14px_30px_-8px_rgba(0,0,0,0.85),inset_0_1px_1px_rgba(255,255,255,0.12)]
              transition-colors duration-500
            "
          />

          {/* Recessed Circular Platter Well + Strobe Rim */}
          <div
            aria-hidden="true"
            className="
              absolute inset-[5px] rounded-full
              bg-zinc-900/[0.06] dark:bg-black/55
              border border-zinc-900/12 dark:border-white/10
              shadow-[inset_0_2px_5px_rgba(0,0,0,0.22)]
              dark:shadow-[inset_0_2px_6px_rgba(0,0,0,0.9)]
            "
          />

          {/* Micro Recessed Status LED (bottom-left of plinth) */}
          <span
            aria-hidden="true"
            className={`absolute bottom-[6px] left-[6px] w-[5px] h-[5px] rounded-full ring-1 ring-black/15 dark:ring-black/60 transition-all duration-300 ${
              soundEnabled
                ? 'bg-emerald-500 dark:bg-emerald-400 shadow-[0_0_5px_rgba(52,211,153,0.85)]'
                : 'bg-zinc-400/70 dark:bg-zinc-600'
            }`}
          />

          {/* Spinning Vinyl Record on Machined Aluminum Platter */}
          <svg
            viewBox="0 0 64 64"
            fill="none"
            aria-hidden="true"
            className={`relative w-full h-full p-[3px] ${
              soundEnabled
                ? 'animate-[spin_5.5s_linear_infinite] motion-reduce:animate-none'
                : ''
            }`}
          >
            {/* Machined aluminum platter edge peeking beneath vinyl */}
            <circle
              cx="32"
              cy="32"
              r="24.2"
              className="stroke-zinc-400/60 dark:stroke-zinc-500/45"
              strokeWidth="1.1"
            />
            {/* Deep jet-black vinyl disc */}
            <circle cx="32" cy="32" r="23.2" fill="#090b10" />
            {/* Dense fine micro-grooves */}
            <circle cx="32" cy="32" r="21.4" stroke="white" strokeOpacity="0.08" strokeWidth="0.45" />
            <circle cx="32" cy="32" r="19.8" stroke="white" strokeOpacity="0.06" strokeWidth="0.45" />
            <circle cx="32" cy="32" r="18.2" stroke="white" strokeOpacity="0.1" strokeWidth="0.45" />
            <circle cx="32" cy="32" r="16.6" stroke="white" strokeOpacity="0.06" strokeWidth="0.45" />
            <circle cx="32" cy="32" r="15.0" stroke="white" strokeOpacity="0.09" strokeWidth="0.45" />
            <circle cx="32" cy="32" r="13.4" stroke="white" strokeOpacity="0.06" strokeWidth="0.45" />
            <circle cx="32" cy="32" r="11.8" stroke="white" strokeOpacity="0.1" strokeWidth="0.45" />
            {/* Lead-out groove ring */}
            <circle cx="32" cy="32" r="9.8" stroke="white" strokeOpacity="0.14" strokeWidth="0.5" />
            {/* Warm studio record label with rotation mark */}
            <circle
              cx="32"
              cy="32"
              r="7.8"
              className={`transition-colors duration-500 ${
                soundEnabled ? 'fill-[#ebe4d6]' : 'fill-[#b8b4ac]'
              }`}
            />
            <circle cx="32" cy="32" r="6.3" stroke="#18181b" strokeOpacity="0.22" strokeWidth="0.5" />
            {/* Tiny rotation index dash on label so spin is unmistakably visible */}
            <line
              x1="32"
              y1="26.5"
              x2="32"
              y2="28.3"
              stroke="#18181b"
              strokeOpacity="0.55"
              strokeWidth="0.9"
              strokeLinecap="round"
            />
            {/* Brushed chrome spindle */}
            <circle cx="32" cy="32" r="1.8" fill="#d4d4d8" stroke="#18181b" strokeWidth="0.5" />
          </svg>

          {/* Fixed Room-Light Bow-Tie Reflection Across Spinning Grooves */}
          <div
            aria-hidden="true"
            className="absolute inset-[7px] rounded-full pointer-events-none opacity-65 dark:opacity-55"
            style={{
              background:
                'conic-gradient(from 38deg, transparent 0deg, rgba(255,255,255,0.22) 22deg, transparent 50deg, transparent 180deg, rgba(255,255,255,0.16) 202deg, transparent 230deg)',
            }}
          />

          {/* Gimbaled Brushed-Chrome Tonearm with Counterweight & Angled Headshell */}
          <svg
            viewBox="0 0 64 64"
            fill="none"
            aria-hidden="true"
            className="absolute inset-0 w-full h-full p-[3px] pointer-events-none drop-shadow-[0_2px_3px_rgba(0,0,0,0.45)]"
          >
            {/* Gimbal housing ring */}
            <circle
              cx="53"
              cy="11"
              r="4.5"
              className="fill-zinc-300 dark:fill-zinc-600 stroke-zinc-900/25 dark:stroke-black/60 transition-colors duration-500"
              strokeWidth="0.9"
            />
            <circle cx="53" cy="11" r="2.2" className="fill-zinc-500 dark:fill-zinc-300" />
            <g
              style={{
                transformOrigin: '53px 11px',
                transform: soundEnabled ? 'rotate(0deg)' : 'rotate(-25deg)',
                transition: 'transform 400ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              {/* Machined counterweight cylinder */}
              <rect
                x="51.2"
                y="4.8"
                width="3.6"
                height="4.2"
                rx="0.9"
                transform="rotate(24 53 7)"
                className="fill-zinc-500 dark:fill-zinc-400 stroke-black/30"
                strokeWidth="0.5"
              />
              {/* Sleek S-curve tonearm tube */}
              <path
                d="M53 11 C50 22 48.5 29 42.5 38.5"
                className="stroke-zinc-600 dark:stroke-zinc-200 transition-colors duration-500"
                strokeWidth="1.65"
                strokeLinecap="round"
              />
              {/* Angled cartridge headshell + finger lift */}
              <rect
                x="39.4"
                y="37.2"
                width="3.6"
                height="5.6"
                rx="0.8"
                transform="rotate(32 41.2 40)"
                className="fill-zinc-900 dark:fill-white transition-colors duration-500"
              />
              <path
                d="M42.8 39.2 L44.8 40.4"
                className="stroke-zinc-700 dark:stroke-zinc-300"
                strokeWidth="0.9"
                strokeLinecap="round"
              />
            </g>
          </svg>
        </div>

        {/* Subtle Handwritten Whisper Label on Hover */}
        <span
          className="text-[20px] leading-none text-zinc-800/85 dark:text-white/85 opacity-0 -translate-x-1 group-hover:opacity-90 group-hover:translate-x-0 group-focus-visible:opacity-90 group-focus-visible:translate-x-0 transition-all duration-200"
          style={{ fontFamily: "'Allura', cursive" }}
        >
          {soundEnabled ? 'sound' : 'muted'}
        </span>
      </button>

      {/* 21st.dev / TactileUI Pull-Cord Pendant Lamp Theme Toggle */}
      <div
        data-work-keep=""
        onPointerDownCapture={dismissLampHint}
        className="fixed top-0 right-1 sm:right-2 md:right-2.5 lg:right-6 xl:right-10 z-40 pointer-events-auto select-none md:drop-shadow-md overflow-visible"
      >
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

      {/* Interactive Lamp Hint (shown once per load after 4.5s idle, dismissed permanently on first lamp interaction) */}
      {showLampHint && (
        <div
          aria-hidden="true"
          className="fixed top-[54px] sm:top-[64px] lg:top-[72px] right-[52px] sm:right-[86px] lg:right-[112px] xl:right-[132px] z-30 pointer-events-none select-none flex flex-col items-end animate-lamp-hint text-zinc-900/90 dark:text-white/95"
        >
          <p
            className="text-[22px] sm:text-[28px] lg:text-[32px] leading-[0.88] text-center -rotate-6 tracking-[-0.01em] drop-shadow-[0_2px_10px_rgba(255,255,255,0.16)]"
            style={{ fontFamily: "'Allura', cursive" }}
          >
            {theme === 'dark' ? (
              <>
                Turn
                <br />
                on the
                <br />
                light
              </>
            ) : (
              <>
                Turn
                <br />
                off the
                <br />
                light
              </>
            )}
          </p>
          {/* Hand-drawn curved arrow pointing toward the pull-cord knob */}
          <svg
            viewBox="0 0 80 28"
            fill="none"
            className="w-[50px] sm:w-[64px] lg:w-[74px] h-auto -mt-1 -mr-1.5 sm:-mr-2.5 animate-arrow-nudge"
          >
            <path
              d="M6 12C22 23 48 23 70 11"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M61 7.5L72.5 10.5L65 19.5"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      )}

      {/* KokonutUI Fluid Ink Background - Directly Behind the Mascot */}
      <div className="absolute inset-0 z-0">
        <InkBackground
          text="Sohail Akhtar"
          fontFamily="'Allura', cursive"
          fontWeight={400}
          centerRatio={0.46}
          sizeScale={1.34}
          wordGap={275}
          offsetX={0}
          className="h-full w-full bg-[#f8f9fb] dark:bg-[#07080c] transition-colors duration-500"
        />
      </div>

      {/* Soft Ambient Mascot Stage Glow */}
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[min(720px,100vw)] h-[min(350px,50vh)] bg-gradient-to-t from-blue-400/10 via-indigo-300/5 to-transparent dark:from-indigo-500/15 dark:via-blue-500/10 dark:to-transparent rounded-full blur-[90px] sm:blur-[140px] pointer-events-none z-10 transition-colors duration-500 animate-fade-in" />

      {/* Mascot Layer Anchored Down at the Bottom (12px bleed prevents gaps during tilt/bounce) */}
      <div className="relative z-20 w-full flex flex-col items-center justify-end -mb-3 pointer-events-none">

        {/* Mascot Figure with 9 Gaze Angles, Smooth Spring Lean & Expressions */}
        <div
          ref={motionRef}
          style={{ transformOrigin: 'bottom center', willChange: 'transform' }}
          className="relative flex flex-col items-center select-none pointer-events-none"
        >

          {/* Temporary Tap-Mascot Reaction Hint (appears at 2s, auto-hides after ~3.5s) */}
          {showMascotHint && !isContactOpen && !isAboutOpen && (
            <div
              aria-hidden="true"
              className={`absolute -top-9 sm:-top-11 md:-top-12 left-1/2 -translate-x-1/2 z-30 pointer-events-none select-none flex flex-col items-center transition-opacity duration-450 ${
                mascotHintClosing ? 'opacity-0' : 'opacity-100 animate-lamp-hint'
              } text-zinc-900/90 dark:text-white/95`}
            >
              <p
                className="text-[22px] sm:text-[26px] md:text-[28px] leading-[0.9] whitespace-nowrap -rotate-2 drop-shadow-[0_2px_10px_rgba(255,255,255,0.16)]"
                style={{ fontFamily: "'Allura', cursive" }}
              >
                Tap for a reaction
              </p>
              <svg
                viewBox="0 0 36 30"
                fill="none"
                className="w-[22px] sm:w-[26px] h-auto mt-0.5 animate-arrow-bob"
              >
                <path
                  d="M16 3C11 11 12 19 18 25"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <path
                  d="M12.5 22L18.5 26L21.5 19.5"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          )}

          {/* Interactive Mascot Display Anchored Down Responsively */}
          <div 
            role="button"
            tabIndex={0}
            aria-label="Poke Sohail for a reaction"
            data-work-keep=""
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handlePoke();
              }
            }}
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
            className={`relative w-[min(320px,82vw)] aspect-square xs:w-[360px] sm:w-[420px] md:w-[460px] lg:w-[480px] max-h-[48vh] landscape:max-h-[68vh] pointer-events-auto select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/50 rounded-2xl ${
              isIntro ? 'animate-entrance' : isPoked ? 'animate-squish' : ''
            }`}
            title="Click to poke Sohail!"
          >
            <img 
              ref={imgRef}
              src={currentFrame}
              srcSet={`${currentFrame.replace('/mascot/', '/mascot/560/')} 560w, ${currentFrame} 720w`}
              sizes="(max-width: 640px) 320px, 480px"
              alt="Sohail Interactive Mascot" 
              width={720}
              height={720}
              fetchPriority="high"
              decoding={isIntro ? 'sync' : 'async'}
              className="relative w-full h-full object-contain object-bottom pointer-events-none select-none"
              draggable={false}
            />
          </div>

        </div>

      </div>

      {/* Work: record crate (left) + project card (right), sliding out from behind the mascot */}
      <ProjectsShowcase
        isOpen={isProjectsOpen}
        onOpenChange={handleProjectsOpenChange}
        onInterestChange={setProjectsInterest}
        triggerRef={workTriggerRef}
      />

      {/* About + Resume Callouts (Bottom-Left Trigger + Radiating Arrows) */}
      <AboutModal
        isOpen={isAboutOpen}
        onOpenChange={(next) => {
          setIsAboutOpen(next);
          if (next) {
            setIsContactOpen(false);
            setIsProjectsOpen(false);
          }
        }}
        onAboutInterestChange={setIsAboutHappy}
      >
        <WorkButton
          ref={workTriggerRef}
          isOpen={isProjectsOpen}
          showDot={!workSeen}
          onHoverChange={setWorkHover}
          onToggle={() => {
            sounds.unlock();
            if (!isProjectsOpen) {
              sounds.playMascotPop(0.55);
              sounds.playCardWhoosh(true, 0.18);
            } else {
              sounds.playTactileClick(0.35);
              sounds.playCardWhoosh(false, 0.16);
            }
            handleProjectsOpenChange(!isProjectsOpen);
          }}
        />
      </AboutModal>

      {/* Minimalist Contact & Social Links (Bottom-Right Trigger + Radiating Arrows) */}
      <ContactLinks
        isOpen={isContactOpen}
        onOpenChange={(next) => {
          setIsContactOpen(next);
          if (next) {
            setIsAboutOpen(false);
            setIsProjectsOpen(false);
            dismissMascotHint();
          }
        }}
        onContactInterestChange={setIsContactThinking}
      />

    </main>
  );
}
