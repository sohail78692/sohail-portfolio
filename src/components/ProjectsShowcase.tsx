import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from 'react';
import { Briefcase, ExternalLink } from 'lucide-react';
import { VISIBLE_PROJECTS, type Project } from '../lib/projects';
import { sounds } from '../lib/sounds';
import { GitHubLogo } from './ContactLinks';

/**
 * Work: a photographer's reel and print.
 * Right, every project is a frame on one long reel of film; the one you pick gets a grease-pencil ink loop.
 * Left, that frame comes back as an enlarged print with its notes and links.
 */

/** Where the mascot should look while Work is in play. */
export type ProjectsInterest = 'up' | 'hover' | null;

const SCRIPT = { fontFamily: "'Allura', cursive" } as const;
const CLOSE_MS = 300;
const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/30 dark:focus-visible:ring-white/40';

const total = VISIBLE_PROJECTS.length;
const wrap = (i: number) => ((i % total) + total) % total;

function readWide() {
  if (typeof window === 'undefined') return true;
  return window.innerWidth >= 1100 && window.innerHeight >= 620;
}

/** Side by side (print left, reel right) only when both fit beside the mascot. */
function useWideLayout() {
  const [wide, setWide] = useState(readWide);
  useEffect(() => {
    const onResize = () => setWide(readWide());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return wide;
}

/* ------------------------------------------------------------------ */
/* Ink marks, drawn in the same hand as the name and its arrows        */
/* ------------------------------------------------------------------ */

/** Grease-pencil loop around the picked frame: one stroke, sitting in the gutter, with a pen overshoot. */
function InkLoop({ small = false }: { small?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 200 130"
      preserveAspectRatio="none"
      className={`pointer-events-none absolute z-10 overflow-visible ${small ? '-inset-[7px] h-[calc(100%+14px)] w-[calc(100%+14px)]' : '-inset-[13px] h-[calc(100%+26px)] w-[calc(100%+26px)]'}`}
    >
      <path
        d="M16 3 C70 0.5 150 1 197 2.5 C199.5 40 199.5 92 198 127.5 C140 129.5 60 129.5 2.5 128 C0.5 92 0.5 40 2 3.5 C8 1.5 22 1 40 2"
        fill="none"
        stroke="#fafafa"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        pathLength={1}
        className="animate-ink-draw"
      />
    </svg>
  );
}

/** Little doodled star for featured work. */
function InkStar({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={`pointer-events-none ${className}`}>
      <path
        d="M12 2.8 L14.4 9.2 L21.2 9.4 L15.8 13.5 L17.8 20.3 L12 16.4 L6.3 20.4 L8.2 13.6 L2.8 9.5 L9.6 9.2 Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Ink underline under the print's title, like the one under the name. */
function InkUnderline() {
  return (
    <svg aria-hidden="true" viewBox="0 0 220 12" preserveAspectRatio="none" className="mt-1 h-[10px] w-[min(170px,80%)] overflow-visible">
      <path
        d="M2 8 C50 3 120 2 160 5 C185 7 205 6 218 3"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        pathLength={1}
        className="animate-ink-draw opacity-80"
      />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Picture: the screenshot, or an unexposed frame until there is one    */
/* ------------------------------------------------------------------ */

function Picture({ project, small }: { project: Project; small?: boolean }) {
  if (project.image) {
    return (
      <img
        src={project.image}
        alt=""
        decoding="async"
        draggable={false}
        className="absolute inset-0 h-full w-full object-cover object-top"
      />
    );
  }
  // Unexposed frame: a soft darkroom glow with the working title, until a screenshot is added
  return (
    <span className="absolute inset-0 flex items-center justify-center bg-[radial-gradient(90%_85%_at_50%_42%,#46464c_0%,#2d2d32_55%,#1f1f23_100%)] px-[8%] text-center">
      <span className={`leading-[1.05] text-white/80 ${small ? 'text-[14px]' : 'text-[clamp(22px,1.9vw,30px)]'}`} style={SCRIPT}>
        {project.title}
      </span>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Film: sprocket rows, edge print and frames                          */
/* ------------------------------------------------------------------ */

/** Evenly pitched 35mm perforations, seen on a lightbox. */
function Sprockets({ vertical = false }: { vertical?: boolean }) {
  const id = useId();
  return (
    <svg aria-hidden="true" className={vertical ? 'block w-[14px] shrink-0 self-stretch' : 'block h-[12px] w-full'}>
      <defs>
        {vertical ? (
          <pattern id={id} width="14" height="15" patternUnits="userSpaceOnUse">
            <rect x="4.25" y="4" width="5.5" height="7" rx="1.4" fill="#f4f2ec" fillOpacity="0.55" />
          </pattern>
        ) : (
          <pattern id={id} width="15" height="12" patternUnits="userSpaceOnUse">
            <rect x="4" y="3.25" width="7" height="5.5" rx="1.4" fill="#f4f2ec" fillOpacity="0.62" />
          </pattern>
        )}
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

const EDGE_INK = 'text-[#e3a857]/80';

function Frame({
  project,
  index,
  active,
  onSelect,
  small,
  innerRef,
}: {
  project: Project;
  index: number;
  active: boolean;
  onSelect: (i: number) => void;
  small?: boolean;
  innerRef?: (el: HTMLButtonElement | null) => void;
}) {
  return (
    <button
      ref={innerRef}
      type="button"
      data-index={index}
      onClick={() => onSelect(index)}
      aria-label={`${project.title}${project.featured ? ', featured' : ''}${project.draft ? ', draft' : ''}`}
      aria-current={active}
      // The picked frame's ink loop already marks it (and focus follows the pick), so only
      // unpicked frames get the focus ring; otherwise the loop and a square ring double up.
      className={`group relative block shrink-0 cursor-pointer rounded-[2px] text-left focus-visible:outline-none ${
        active ? '' : 'focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-4 focus-visible:ring-offset-[#0c0c0c]'
      } ${small ? 'w-[136px]' : 'w-full'}`}
    >
      <span className="relative block">
        <span
          className={`relative block aspect-[16/10] overflow-hidden rounded-[2px] transition-[filter] duration-300 ${
            active ? 'filter-none' : '[filter:grayscale(0.9)_brightness(0.62)] group-hover:[filter:grayscale(0.2)_brightness(0.92)]'
          }`}
        >
          <Picture project={project} small />
        </span>
        {active && <InkLoop key={project.id} small={small} />}
      </span>

      {/* caption, written under the frame (sits below the ink loop) */}
      <span className={`flex items-baseline gap-2 ${small ? 'mt-[15px]' : 'mt-[26px]'}`}>
        <span className={`shrink-0 font-medium tabular-nums ${EDGE_INK} ${small ? 'text-[9px]' : 'text-[11px]'}`}>{index + 1}</span>
        {/* the padding gives the script's swashes room inside the truncate clip (the d in Keyboard) */}
        <span
          className={`-my-[0.3em] -mr-[0.35em] min-w-0 truncate py-[0.3em] pr-[0.35em] leading-none text-white/85 ${small ? 'text-[15px]' : 'text-[23px]'}`}
          style={SCRIPT}
        >
          {project.title}
        </span>
        {project.featured && <InkStar className={`shrink-0 self-center text-[#e3a857] ${small ? 'h-[10px] w-[10px]' : 'h-[13px] w-[13px]'}`} />}
        {project.draft && <span className="shrink-0 text-[10px] text-white/40">draft</span>}
      </span>
    </button>
  );
}

/** One strip of film: perforations, a run of frames, perforations. */
function Strip({ children, className = '', style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div
      className={`rounded-[3px] bg-[#0c0c0c] shadow-[0_18px_36px_-18px_rgba(0,0,0,0.85),0_2px_4px_rgba(0,0,0,0.3)] ring-1 ring-white/[0.06] ${className}`}
      style={style}
    >
      <Sprockets />
      {children}
      <Sprockets />
    </div>
  );
}

/** Desktop: one long reel of film hanging down the right side, entering from above the screen. */
function Reel({ active, onSelect }: { active: number; onSelect: (i: number) => void }) {
  const frameRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    frameRefs.current[active]?.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'smooth' });
  }, [active]);

  return (
    <div
      className="h-full overflow-y-auto overscroll-contain px-6 [mask-image:linear-gradient(to_bottom,transparent_0,black_70px,black_calc(100%-90px),transparent)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      style={{ touchAction: 'pan-y' }}
    >
      <div className="ml-[4%] flex min-h-full w-[min(340px,100%)] rotate-[1.2deg] bg-[#0c0c0c] shadow-[0_30px_60px_-30px_rgba(0,0,0,0.9),0_0_0_1px_rgba(255,255,255,0.05)]">
        <Sprockets vertical />
        <div className="flex min-w-0 flex-1 flex-col gap-8 px-[22px] pb-[120px] pt-[130px]">
          {VISIBLE_PROJECTS.map((p, i) => (
            <Frame
              key={p.id}
              project={p}
              index={i}
              active={i === active}
              onSelect={onSelect}
              innerRef={(el) => {
                frameRefs.current[i] = el;
              }}
            />
          ))}
        </div>
        <Sprockets vertical />
      </div>
    </div>
  );
}

/** Phones: one strip of film you swipe through. */
function FilmStrip({ active, onSelect }: { active: number; onSelect: (i: number) => void }) {
  const frameRefs = useRef<(HTMLButtonElement | null)[]>([]);
  useEffect(() => {
    frameRefs.current[active]?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }, [active]);

  return (
    <Strip className="overflow-hidden">
      <div className="overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" style={{ touchAction: 'pan-x' }}>
        <div className="flex w-max gap-5 px-[18px] pb-[8px] pt-[14px]">
          {VISIBLE_PROJECTS.map((p, i) => (
            <Frame
              key={p.id}
              project={p}
              index={i}
              active={i === active}
              onSelect={onSelect}
              small
              innerRef={(el) => {
                frameRefs.current[i] = el;
              }}
            />
          ))}
        </div>
      </div>
    </Strip>
  );
}

/* ------------------------------------------------------------------ */
/* The enlarged print and its notes                                    */
/* ------------------------------------------------------------------ */

function LinkButton({
  href,
  solid,
  large,
  children,
  label,
}: {
  href?: string;
  solid?: boolean;
  large?: boolean;
  children: ReactNode;
  label: string;
}) {
  const base = `inline-flex items-center gap-1.5 rounded-full font-medium ${large ? 'px-5 py-2.5 text-[14px]' : 'px-3.5 py-1.5 text-[12.5px]'}`;
  const look = solid
    ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-950'
    : 'border border-zinc-900/15 text-zinc-800 dark:border-white/15 dark:text-zinc-100';

  if (!href) {
    return (
      <span role="link" aria-disabled="true" aria-label={`${label} (not available yet)`} title="Not available yet" className={`${base} ${look} cursor-not-allowed opacity-35`}>
        {children}
      </span>
    );
  }
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${label} (opens in a new tab)`}
      onClick={() => sounds.playTactileClick(0.45)}
      className={`${base} ${look} transition-[transform,background-color,border-color,opacity] duration-200 hover:opacity-85 active:scale-95 ${FOCUS_RING}`}
    >
      {children}
    </a>
  );
}

function PrintCard({ project, compact }: { project: Project; compact: boolean }) {
  const primary = project.links.live ?? project.links.code;
  const print = (
    <span className="block rounded-[3px] bg-[#f2f2f0] p-[5px] shadow-[0_22px_40px_-16px_rgba(0,0,0,0.75),0_2px_6px_rgba(0,0,0,0.25)]">
      <span className="relative block aspect-[16/10] overflow-hidden rounded-[1px] bg-zinc-900">
        <Picture project={project} />
      </span>
    </span>
  );

  return (
    <div className={`relative flex ${compact ? 'items-center gap-4' : 'flex-col gap-7'}`}>
      {/* the enlarged print */}
      <div className={`relative z-10 shrink-0 ${compact ? 'w-[46%] -rotate-[3deg]' : 'w-full -rotate-[1.5deg]'}`}>
        <div key={project.id} className="animate-print-in motion-reduce:animate-none">
          {primary ? (
            <a
              href={primary}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open ${project.title} (new tab)`}
              onClick={() => sounds.playTactileClick(0.4)}
              className={`block transition-transform duration-300 hover:-translate-y-1 hover:rotate-[1deg] ${FOCUS_RING}`}
            >
              {print}
            </a>
          ) : (
            print
          )}
          {project.featured && (
            <span className={`absolute flex items-center gap-1 text-zinc-900 dark:text-white ${compact ? '-left-3 -top-5 -rotate-[8deg]' : '-right-3 -top-9 rotate-[5deg]'}`}>
              <InkStar className="h-5 w-5" />
              <span className={`leading-none ${compact ? 'text-[22px]' : 'text-[30px]'}`} style={SCRIPT}>
                featured
              </span>
            </span>
          )}
        </div>
      </div>

      {/* the notes, written beside the print */}
      <div className="relative min-w-0 flex-1 text-zinc-900 dark:text-white">
        <div key={project.id} className="animate-detail-swap motion-reduce:animate-none">
          <h3 className={`leading-[1] ${compact ? 'text-[32px]' : 'text-[clamp(46px,4.2vw,72px)]'}`} style={SCRIPT}>
            {project.title}
          </h3>
          <InkUnderline />
          <p className={`mt-2 line-clamp-2 leading-snug text-zinc-600 dark:text-zinc-300 ${compact ? 'text-[12.5px]' : 'max-w-[46ch] text-[15.5px] [text-wrap:pretty]'}`}>
            {project.tagline}
          </p>

          {/* always both: live site and source. One that isn't added yet shows as unavailable. */}
          <div className={`flex flex-wrap items-center gap-2 ${compact ? 'mt-3.5' : 'mt-6'}`}>
            <LinkButton href={project.links.live} solid large={!compact} label={`${project.title} live site`}>
              <ExternalLink className="h-3.5 w-3.5" />
              Live
            </LinkButton>
            <LinkButton href={project.links.code} large={!compact} label={`${project.title} source on GitHub`}>
              <GitHubLogo className="h-3.5 w-3.5" />
              GitHub
            </LinkButton>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Work pill (sits beside About)                                       */
/* ------------------------------------------------------------------ */

export const WorkButton = forwardRef<
  HTMLButtonElement,
  { isOpen: boolean; onToggle: () => void; onHoverChange?: (hovering: boolean) => void; showDot?: boolean }
>(function WorkButton({ isOpen, onToggle, onHoverChange, showDot }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      data-work-keep=""
      onClick={onToggle}
      onMouseEnter={() => onHoverChange?.(true)}
      onMouseLeave={() => onHoverChange?.(false)}
      aria-expanded={isOpen}
      aria-label={isOpen ? 'Close projects' : `Open projects (${total})`}
      title={isOpen ? 'Close (Esc)' : 'Projects (Alt+W)'}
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
      <Briefcase className="w-3.5 h-3.5 opacity-70" strokeWidth={1.8} />
      <span>Work</span>
      {showDot && !isOpen && (
        // little status light: soft green glow that blinks now and then
        <span aria-hidden="true" className="relative -mr-0.5 ml-0.5 flex h-[7px] w-[7px]">
          <span className="absolute -inset-[3px] rounded-full bg-emerald-400/25 blur-[2px] animate-dot-glow motion-reduce:animate-none" />
          <span className="relative h-[7px] w-[7px] rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.85)] animate-dot-blink motion-reduce:animate-none" />
        </span>
      )}
    </button>
  );
});

/* ------------------------------------------------------------------ */
/* Showcase                                                            */
/* ------------------------------------------------------------------ */

interface ShowcaseProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onInterestChange?: (interest: ProjectsInterest) => void;
  /** The Work pill, so focus can return to it on close. */
  triggerRef: RefObject<HTMLButtonElement | null>;
}

export function ProjectsShowcase({ isOpen, onOpenChange, onInterestChange, triggerRef }: ShowcaseProps) {
  const wide = useWideLayout();
  const [rendered, setRendered] = useState(isOpen);
  const [closing, setClosing] = useState(false);
  const [active, setActive] = useState(0);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<number | null>(null);

  // Mount on open; let the panels slide back behind the mascot before unmounting
  useEffect(() => {
    if (closeTimerRef.current !== null) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = null;
    if (isOpen) {
      setRendered(true);
      setClosing(false);
      return;
    }
    setClosing(true);
    closeTimerRef.current = window.setTimeout(() => {
      setRendered(false);
      setClosing(false);
      closeTimerRef.current = null;
    }, CLOSE_MS);
  }, [isOpen]);

  useEffect(() => () => {
    if (closeTimerRef.current !== null) clearTimeout(closeTimerRef.current);
  }, []);

  // On phones the panels sit above him, so he looks up; on desktop he keeps following the cursor
  useEffect(() => {
    onInterestChange?.(isOpen && !wide ? 'up' : null);
  }, [isOpen, wide, onInterestChange]);

  // Keyboard users land on the picked frame, so arrows and Tab work straight away
  useEffect(() => {
    if (!isOpen || !rendered) return;
    panelRef.current?.querySelector<HTMLElement>('[aria-current="true"]')?.focus({ preventScroll: true });
  }, [isOpen, rendered, wide]);

  const select = useCallback((i: number) => {
    sounds.playTactileClick(0.42);
    setActive(wrap(i));
  }, []);

  const step = useCallback((dir: 1 | -1) => {
    sounds.playTactileClick(0.42);
    setActive((a) => wrap(a + dir));
  }, []);

  const close = useCallback(
    (returnFocus: boolean) => {
      sounds.playTactileClick(0.35);
      sounds.playCardWhoosh(false, 0.16);
      onOpenChange(false);
      if (returnFocus) triggerRef.current?.focus({ preventScroll: true });
    },
    [onOpenChange, triggerRef]
  );

  // Esc closes · ←/→ pick the next frame · Alt+W toggles · tapping empty space closes (the mascot and the panels don't)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyW' && e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.repeat) {
        e.preventDefault();
        if (isOpen) close(true);
        else {
          sounds.playMascotPop(0.55);
          sounds.playCardWhoosh(true, 0.18);
          onOpenChange(true);
        }
        return;
      }
      if (!isOpen) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        close(true);
      } else if (e.key === 'ArrowRight' && !e.altKey) {
        e.preventDefault();
        step(1);
      } else if (e.key === 'ArrowLeft' && !e.altKey) {
        e.preventDefault();
        step(-1);
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      if (!isOpen) return;
      const target = e.target as Element | null;
      if (target?.closest('[data-work-keep]')) return;
      close(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [isOpen, close, step, onOpenChange]);

  // Moving focus with the arrows keeps it on the picked frame
  useEffect(() => {
    if (!isOpen) return;
    const current = panelRef.current?.querySelector<HTMLElement>('[aria-current="true"]');
    if (current && panelRef.current?.contains(document.activeElement) && document.activeElement?.hasAttribute('data-index')) {
      current.focus({ preventScroll: true });
    }
  }, [active, isOpen]);

  if (total === 0) return null;
  const project = VISIBLE_PROJECTS[active];
  const edge = { '--edge': 'clamp(28px, 3.5vw, 64px)' } as CSSProperties;
  const column = 'pointer-events-auto absolute bottom-[96px] top-[104px] flex w-[min(620px,calc((100vw-400px)/2-var(--edge)))] items-center';

  return (
    <>
      {/* Work takes the stage: the ink name fades back so both sides can use the full height */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-[15] bg-[#f8f9fb] transition-opacity duration-500 motion-reduce:transition-none dark:bg-[#07080c] ${
          isOpen ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {rendered && (
    <section ref={panelRef} aria-label="Projects" className="pointer-events-none fixed inset-0 z-[19]">
      {wide ? (
        <>
          {/* Left: the enlarged print and its notes */}
          <div
            data-work-keep=""
            className={`${column} ${closing ? 'animate-retreat-left' : 'animate-emerge-left'} motion-reduce:animate-none`}
            style={{ ...edge, left: 'var(--edge)' }}
            aria-live="polite"
          >
            <div className="w-full max-w-[560px]">
              <PrintCard project={project} compact={false} />
            </div>
          </div>

          {/* Right: the reel, running down from above the screen */}
          <div
            data-work-keep=""
            className={`pointer-events-auto absolute bottom-[84px] top-0 w-[min(620px,calc((100vw-400px)/2-var(--edge)))] ${
              closing ? 'animate-retreat-right' : 'animate-emerge-right'
            } motion-reduce:animate-none`}
            style={{ ...edge, right: 'var(--edge)' }}
          >
            <Reel active={active} onSelect={select} />
          </div>
        </>
      ) : (
        <div
          data-work-keep=""
          className={`pointer-events-auto absolute inset-x-3 top-[max(80px,calc(50dvh-300px))] mx-auto flex max-w-[460px] flex-col gap-4 ${
            closing ? 'animate-retreat-up' : 'animate-emerge-up'
          } motion-reduce:animate-none`}
          aria-live="polite"
        >
          {/* on phones the print and notes sit together on one card */}
          <div className="rounded-[22px] border border-zinc-900/10 bg-white/90 p-3.5 backdrop-blur-xl dark:border-white/10 dark:bg-[#0b0c10]/90">
            <PrintCard project={project} compact />
          </div>
          <FilmStrip active={active} onSelect={select} />
        </div>
      )}
    </section>
      )}
    </>
  );
}
