import { Suspense, lazy, useEffect, useRef, useState, type ReactNode } from 'react';
import { User, X, ArrowUpRight, Check, Mail, FileText } from 'lucide-react';
import { generateLanyardCardTextures } from '../lib/lanyardCardTextures';
import { PROFILE } from '../lib/profile';
import { sounds } from '../lib/sounds';

const Lanyard = lazy(() => import('./Lanyard'));

interface AboutModalProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onAboutInterestChange?: (active: boolean) => void;
  /** Extra pills rendered right beside the About button (e.g. Work). */
  children?: ReactNode;
}

export function AboutModal({
  isOpen,
  onOpenChange,
  onAboutInterestChange,
  children,
}: AboutModalProps) {
  const [textures, setTextures] = useState<{
    frontImage: string;
    backImage: string;
    strapImage: string;
  } | null>(null);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [lanyardReady, setLanyardReady] = useState(false);
  const [closing, setClosing] = useState(false);
  const [requested, setRequested] = useState(false);
  const [isHoveringTrigger, setIsHoveringTrigger] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const requestTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const wasOpenRef = useRef(false);
  const warmingStartedRef = useRef(false);

  // Warm card textures + lazy Three.js Lanyard chunk on user intent (hover/focus/pointerdown/open)
  // rather than on initial load so initial FCP/LCP/TBT stay fast.
  const warmLanyard = () => {
    if (!lanyardReady) setLanyardReady(true);
    if (warmingStartedRef.current) return;
    warmingStartedRef.current = true;
    generateLanyardCardTextures().then((res) => {
      setTextures(res);
    });
  };

  useEffect(() => {
    if (isOpen) {
      warmLanyard();
    }
  }, [isOpen]);

  // Track responsive breakpoint for anchor ('left' on laptop/desktop >=1024px, 'center' on mobile/tablet)
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = () => setIsDesktop(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Sync mascot happy state with hover or open state
  useEffect(() => {
    onAboutInterestChange?.(isOpen || isHoveringTrigger);
  }, [isOpen, isHoveringTrigger, onAboutInterestChange]);

  // Synchronous closing check prevents a 1-frame `invisible` flash before useEffect runs
  const isClosing = closing || (wasOpenRef.current && !isOpen);

  // Smooth upward retract animation when closing
  useEffect(() => {
    if (wasOpenRef.current && !isOpen) {
      setClosing(true);
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = window.setTimeout(() => {
        setClosing(false);
        setRequested(false);
      }, 430);
    } else if (!wasOpenRef.current && isOpen) {
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
      setClosing(false);
    }
    wasOpenRef.current = isOpen;
  }, [isOpen]);

  // Escape key dismissal + restore focus
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        sounds.playTactileClick(0.35);
        onOpenChange(false);
        triggerRef.current?.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onOpenChange]);

  useEffect(() => {
    return () => {
      if (requestTimerRef.current) window.clearTimeout(requestTimerRef.current);
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    };
  }, []);

  const toggleOpen = () => {
    sounds.playTactileClick(0.45);
    sounds.playCardWhoosh(!isOpen, 0.2);
    onOpenChange(!isOpen);
  };

  const handleResumeClick = async () => {
    sounds.playTactileClick(0.5);
    if (PROFILE.resumeUrl) {
      window.open(PROFILE.resumeUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      // Only claim "Email copied" when the copy actually succeeded
      setRequested(true);
      if (requestTimerRef.current) window.clearTimeout(requestTimerRef.current);
      requestTimerRef.current = window.setTimeout(() => setRequested(false), 3200);
    } catch {
      // Clipboard may be unavailable; mailto still opens
    }
    window.location.href = `mailto:${PROFILE.email}?subject=Resume%20Request%20%E2%80%94%20Sohail%20Akhtar`;
  };

  const visible = isOpen || isClosing;

  return (
    <>
      {/* Soft Backdrop: sits above background calligraphy (z-0) and below Mascot (z-20) */}
      <div
        aria-hidden="true"
        className={`fixed inset-0 z-[15] pointer-events-none bg-[#f8f9fb]/45 dark:bg-[#07080c]/50 backdrop-blur-[1.5px] transition-opacity duration-350 motion-reduce:transition-none ${
          isOpen ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* React Bits 3D Physics Lanyard Canvas (pre-warmed for zero-lag open, physical pull-up on close) */}
      {lanyardReady && (
        <div
          role="dialog"
          aria-modal="false"
          aria-hidden={!visible}
          aria-label="Sohail Akhtar interactive 3D studio lanyard pass"
          className={`fixed inset-0 z-30 ${
            isOpen
              ? 'opacity-100 visible pointer-events-auto transition-opacity duration-150 motion-reduce:transition-none'
              : isClosing
                ? 'visible pointer-events-none animate-lanyard-pull-up motion-reduce:animate-none'
                : 'opacity-0 invisible pointer-events-none'
          }`}
        >
          <Suspense fallback={null}>
            <Lanyard
              frontImage={textures?.frontImage}
              backImage={textures?.backImage}
              strapImage={textures?.strapImage}
              imageFit="cover"
              cardColor="#0c1018"
              orientation="portrait"
              finish="glossy"
              cornerRadius={0.3}
              size={isDesktop ? 0.56 : 0.44}
              anchor={isDesktop ? 'left' : 'center'}
              strapLength={isDesktop ? 0.36 : 0.32}
              strapColor="#272a32"
              strapWidth={0.75}
              metal="silver"
              gravity={isDesktop ? 1.3 : 1.25}
              damping={isDesktop ? 0.65 : 0.75}
              elasticity={0.5}
              breeze={0.45}
              interactive={isOpen}
              intro={isDesktop}
              active={visible}
            />
          </Suspense>
        </div>
      )}

      {/* Bottom-Left Trigger & Resume Action (stacked on mobile so Get in touch never overlaps) */}
      <div
        className="fixed bottom-5 left-5 sm:bottom-8 sm:left-8 z-40 flex flex-col-reverse items-start sm:flex-row sm:items-center gap-2"
      >
        <button
          ref={triggerRef}
          type="button"
          onPointerDown={warmLanyard}
          onFocus={warmLanyard}
          onMouseEnter={() => {
            setIsHoveringTrigger(true);
            warmLanyard();
          }}
          onMouseLeave={() => setIsHoveringTrigger(false)}
          onClick={toggleOpen}
          aria-expanded={isOpen}
          aria-label={isOpen ? 'Close about and resume' : 'Open about and resume'}
          className={`
            group relative flex items-center gap-2 px-4 py-2 rounded-full
            text-[13px] font-medium tracking-tight
            border transition-all duration-300 ease-out cursor-pointer
            backdrop-blur-md shadow-sm
            focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/30 dark:focus-visible:ring-white/35
            ${
              isOpen
                ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-white dark:text-zinc-950 dark:border-white shadow-md'
                : 'bg-white/80 text-zinc-800 border-zinc-900/10 hover:bg-white hover:border-zinc-900/20 hover:shadow-md dark:bg-zinc-900/80 dark:text-zinc-100 dark:border-white/10 dark:hover:bg-zinc-800/90 dark:hover:border-white/25'
            }
            active:scale-95
          `}
        >
          <User className="w-3.5 h-3.5 opacity-70" strokeWidth={1.8} />
          <span>{isOpen ? 'Close' : 'About'}</span>
          {isOpen && <X className="w-3.5 h-3.5 opacity-80" strokeWidth={2} />}
        </button>

        {children}

        {isOpen && (
          <button
            type="button"
            onClick={handleResumeClick}
            className="group flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[13px] font-medium tracking-tight border border-zinc-900/12 bg-white/90 text-zinc-900 hover:bg-white dark:border-white/15 dark:bg-zinc-900/90 dark:text-white dark:hover:bg-zinc-800 backdrop-blur-md shadow-sm transition-all duration-200 cursor-pointer active:scale-95"
          >
            {PROFILE.resumeUrl ? (
              <>
                <FileText className="w-3.5 h-3.5 opacity-75" strokeWidth={1.8} />
                <span>Resume</span>
                <ArrowUpRight className="w-3.5 h-3.5 opacity-70 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </>
            ) : requested ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" strokeWidth={2.2} />
                <span>Email copied</span>
              </>
            ) : (
              <>
                <Mail className="w-3.5 h-3.5 opacity-75" strokeWidth={1.8} />
                <span>Resume</span>
                <ArrowUpRight className="w-3.5 h-3.5 opacity-70 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </>
            )}
          </button>
        )}
      </div>
    </>
  );
}
