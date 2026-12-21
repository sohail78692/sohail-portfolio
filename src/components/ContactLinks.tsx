import { useEffect, useState, useCallback, useRef } from 'react';
import { Mail, Copy, Check, X, ArrowUpRight } from 'lucide-react';
import { PROFILE, type SocialLink } from '../lib/profile';
import { sounds } from '../lib/sounds';

export function GitHubLogo({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
    </svg>
  );
}

function LinkedInLogo({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
    </svg>
  );
}

function XLogo({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function SocialIcon({ id, className = 'w-4 h-4' }: { id: SocialLink['id']; className?: string }) {
  if (id === 'github') return <GitHubLogo className={className} />;
  if (id === 'linkedin') return <LinkedInLogo className={className} />;
  return <XLogo className={className} />;
}

interface ContactLinksProps {
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onContactInterestChange?: (active: boolean) => void;
}

export function ContactLinks({
  isOpen,
  onOpenChange,
  onContactInterestChange,
}: ContactLinksProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = isOpen ?? internalOpen;
  const setOpen = useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      const resolved = typeof next === 'function' ? next(open) : next;
      if (isOpen === undefined) setInternalOpen(resolved);
      onOpenChange?.(resolved);
    },
    [isOpen, open, onOpenChange]
  );
  const [rendered, setRendered] = useState(false);
  const [closing, setClosing] = useState(false);
  const [hoverTrigger, setHoverTrigger] = useState(false);
  const [copied, setCopied] = useState(false);
  const [useTopLayout, setUseTopLayout] = useState(() => {
    if (typeof window === 'undefined') return false;
    const w = window.innerWidth;
    const h = window.innerHeight;
    return (h >= w && w < 960) || w < 560;
  });
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const updateLayout = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      setUseTopLayout((h >= w && w < 960) || w < 560);
    };
    window.addEventListener('resize', updateLayout);
    return () => window.removeEventListener('resize', updateLayout);
  }, []);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeTimerRef = useRef<number | null>(null);
  const copiedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    onContactInterestChange?.(open || hoverTrigger);
  }, [open, hoverTrigger, onContactInterestChange]);

  const openCallouts = useCallback(() => {
    if (closeTimerRef.current !== null) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    sounds.playMascotPop(0.55);
    setClosing(false);
    setRendered(true);
    setOpen(true);
  }, [setOpen]);

  const closeCallouts = useCallback(() => {
    if (!open) return;
    sounds.playTactileClick(0.35);
    setOpen(false);
    setClosing(true);
    if (closeTimerRef.current !== null) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = window.setTimeout(() => {
      setRendered(false);
      setClosing(false);
      closeTimerRef.current = null;
    }, 220);
  }, [open, setOpen]);

  // Sync rendered/closing when controlled isOpen flips false externally (e.g. About opened)
  useEffect(() => {
    if (isOpen === false && rendered && !closing) {
      setClosing(true);
      if (closeTimerRef.current !== null) clearTimeout(closeTimerRef.current);
      closeTimerRef.current = window.setTimeout(() => {
        setRendered(false);
        setClosing(false);
        closeTimerRef.current = null;
      }, 220);
    }
  }, [isOpen, rendered, closing]);

  const toggleOpen = useCallback(() => {
    if (open) closeCallouts();
    else openCallouts();
  }, [open, openCallouts, closeCallouts]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) clearTimeout(closeTimerRef.current);
      if (copiedTimerRef.current !== null) clearTimeout(copiedTimerRef.current);
    };
  }, []);

  const handleCopyEmail = useCallback(async () => {
    sounds.playChimeUp(0.35);
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      setCopied(true);
      if (copiedTimerRef.current !== null) clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = window.setTimeout(() => setCopied(false), 2200);
    } catch {
      window.location.href = `mailto:${PROFILE.email}`;
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;
      if (isEditable) return;

      if (e.key === 'Escape' && open) {
        e.preventDefault();
        closeCallouts();
        triggerRef.current?.focus();
      } else if (e.code === 'KeyC' && e.altKey && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.repeat) {
        // Alt+C (modifier keeps it WCAG 2.1.4-safe for speech/AT users)
        e.preventDefault();
        toggleOpen();
      }
    };

    const onPointerDownOutside = (e: PointerEvent) => {
      if (!open) return;
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        closeCallouts();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointerdown', onPointerDownOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerdown', onPointerDownOutside);
    };
  }, [open, toggleOpen, closeCallouts]);

  const [github, linkedin, xSocial] = PROFILE.socials;

  return (
    <div ref={containerRef} onPointerDown={(e) => e.stopPropagation()}>
      {/* Hand-Drawn Arrows Radiating From Sohail (Continuous Ink Draw-In + Smooth Exit) */}
      {rendered && (
        <div
          role="region"
          aria-label="Contact and social callouts"
          className={`fixed inset-0 z-30 pointer-events-none select-none text-zinc-900/95 dark:text-white/95 ${
            closing ? 'animate-callouts-exit motion-reduce:animate-none' : ''
          }`}
        >
          {!useTopLayout ? (
            <>
              {/* ============ SPLIT LAYOUT (Desktop / Landscape / Square): 4 Arrows Radiating Left & Right From Sohail ============ */}

              {/* 1. Top-Left Arrow -> GitHub */}
              <div className="flex items-center gap-1.5 sm:gap-2.5 fixed right-[calc(50%+115px)] sm:right-[calc(50%+136px)] lg:right-[calc(50%+152px)] bottom-[min(230px,33vh)] lg:bottom-[min(270px,36vh)] pointer-events-auto">
                <a
                  href={github.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => sounds.playTactileClick(0.45)}
                  style={{ animationDelay: '220ms' }}
                  className="group flex items-center gap-1.5 sm:gap-2 px-1.5 sm:px-2 py-1 rounded-full transition-all duration-200 hover:-translate-x-1 animate-callout-pop motion-reduce:animate-none"
                >
                  <GitHubLogo className="w-[16px] h-[16px] lg:w-[18px] lg:h-[18px] transition-transform duration-200 group-hover:scale-110" />
                  <span
                    className="text-[23px] sm:text-[26px] lg:text-[28px] leading-none pt-0.5"
                    style={{ fontFamily: "'Allura', cursive" }}
                  >
                    GitHub
                  </span>
                  <ArrowUpRight className="w-3 h-3 lg:w-3.5 lg:h-3.5 opacity-55 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                </a>
                <svg viewBox="0 0 74 30" fill="none" className="w-[42px] sm:w-[56px] lg:w-[74px] h-auto shrink-0 opacity-85">
                  <path
                    d="M70 22 C48 20 28 12 8 11"
                    stroke="currentColor"
                    strokeWidth="1.85"
                    strokeLinecap="round"
                    style={{ animationDelay: '0ms' }}
                    className="animate-arrow-draw motion-reduce:animate-none"
                  />
                  <path
                    d="M16 5.5 L6.5 11 L15.5 17.5"
                    stroke="currentColor"
                    strokeWidth="1.85"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ animationDelay: '180ms' }}
                    className="animate-arrowhead-draw motion-reduce:animate-none"
                  />
                </svg>
              </div>

              {/* 2. Bottom-Left Arrow -> LinkedIn */}
              <div className="flex items-center gap-1.5 sm:gap-2.5 fixed right-[calc(50%+135px)] sm:right-[calc(50%+162px)] lg:right-[calc(50%+185px)] bottom-[min(115px,17vh)] lg:bottom-[min(130px,18vh)] pointer-events-auto">
                <a
                  href={linkedin.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => sounds.playTactileClick(0.45)}
                  style={{ animationDelay: '280ms' }}
                  className="group flex items-center gap-1.5 sm:gap-2 px-1.5 sm:px-2 py-1 rounded-full transition-all duration-200 hover:-translate-x-1 animate-callout-pop motion-reduce:animate-none"
                >
                  <LinkedInLogo className="w-[16px] h-[16px] lg:w-[18px] lg:h-[18px] text-[#0A66C2] dark:text-[#60a5fa] transition-transform duration-200 group-hover:scale-110" />
                  <span
                    className="text-[23px] sm:text-[26px] lg:text-[28px] leading-none pt-0.5"
                    style={{ fontFamily: "'Allura', cursive" }}
                  >
                    LinkedIn
                  </span>
                  <ArrowUpRight className="w-3 h-3 lg:w-3.5 lg:h-3.5 opacity-55 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                </a>
                <svg viewBox="0 0 78 30" fill="none" className="w-[42px] sm:w-[58px] lg:w-[78px] h-auto shrink-0 opacity-85">
                  <path
                    d="M74 8 C52 10 30 18 8 20"
                    stroke="currentColor"
                    strokeWidth="1.85"
                    strokeLinecap="round"
                    style={{ animationDelay: '55ms' }}
                    className="animate-arrow-draw motion-reduce:animate-none"
                  />
                  <path
                    d="M16 14 L6.5 20 L16.5 25.5"
                    stroke="currentColor"
                    strokeWidth="1.85"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ animationDelay: '235ms' }}
                    className="animate-arrowhead-draw motion-reduce:animate-none"
                  />
                </svg>
              </div>

              {/* 3. Top-Right Arrow -> X / Twitter */}
              <div className="flex items-center gap-1.5 sm:gap-2.5 fixed left-[calc(50%+115px)] sm:left-[calc(50%+136px)] lg:left-[calc(50%+152px)] bottom-[min(230px,33vh)] lg:bottom-[min(270px,36vh)] pointer-events-auto">
                <svg viewBox="0 0 74 30" fill="none" className="w-[42px] sm:w-[56px] lg:w-[74px] h-auto shrink-0 opacity-85">
                  <path
                    d="M4 22 C26 20 46 12 66 11"
                    stroke="currentColor"
                    strokeWidth="1.85"
                    strokeLinecap="round"
                    style={{ animationDelay: '110ms' }}
                    className="animate-arrow-draw motion-reduce:animate-none"
                  />
                  <path
                    d="M58 5.5 L67.5 11 L58.5 17.5"
                    stroke="currentColor"
                    strokeWidth="1.85"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ animationDelay: '290ms' }}
                    className="animate-arrowhead-draw motion-reduce:animate-none"
                  />
                </svg>
                <a
                  href={xSocial.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => sounds.playTactileClick(0.45)}
                  style={{ animationDelay: '330ms' }}
                  className="group flex items-center gap-1.5 sm:gap-2 px-1.5 sm:px-2 py-1 rounded-full transition-all duration-200 hover:translate-x-1 animate-callout-pop motion-reduce:animate-none"
                >
                  <XLogo className="w-[15px] h-[15px] lg:w-[17px] lg:h-[17px] transition-transform duration-200 group-hover:scale-110" />
                  <span
                    className="text-[23px] sm:text-[26px] lg:text-[28px] leading-none pt-0.5"
                    style={{ fontFamily: "'Allura', cursive" }}
                  >
                    Twitter / X
                  </span>
                  <ArrowUpRight className="w-3 h-3 lg:w-3.5 lg:h-3.5 opacity-55 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                </a>
              </div>

              {/* 4. Bottom-Right Arrow -> Email (Copy + Send) */}
              <div className="flex items-center gap-1.5 sm:gap-2.5 fixed left-[calc(50%+135px)] sm:left-[calc(50%+162px)] lg:left-[calc(50%+185px)] bottom-[min(115px,17vh)] lg:bottom-[min(130px,18vh)] pointer-events-auto">
                <svg viewBox="0 0 74 30" fill="none" className="w-[42px] sm:w-[54px] lg:w-[74px] h-auto shrink-0 opacity-85">
                  <path
                    d="M4 8 C26 10 46 18 66 20"
                    stroke="currentColor"
                    strokeWidth="1.85"
                    strokeLinecap="round"
                    style={{ animationDelay: '165ms' }}
                    className="animate-arrow-draw motion-reduce:animate-none"
                  />
                  <path
                    d="M58 14 L67.5 20 L57.5 25.5"
                    stroke="currentColor"
                    strokeWidth="1.85"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ animationDelay: '345ms' }}
                    className="animate-arrowhead-draw motion-reduce:animate-none"
                  />
                </svg>
                <div
                  style={{ animationDelay: '380ms' }}
                  className="flex flex-col items-start animate-callout-pop motion-reduce:animate-none"
                >
                  <a
                    href={`mailto:${PROFILE.email}`}
                    onClick={() => sounds.playTactileClick(0.45)}
                    className="group flex items-center gap-1.5 sm:gap-2 px-1.5 sm:px-2 py-0.5 rounded-full transition-all duration-200 hover:translate-x-1"
                  >
                    <Mail className="w-[16px] h-[16px] lg:w-[18px] lg:h-[18px] transition-transform duration-200 group-hover:scale-110" strokeWidth={1.85} />
                    <span
                      className="text-[23px] sm:text-[26px] lg:text-[28px] leading-none pt-0.5"
                      style={{ fontFamily: "'Allura', cursive" }}
                    >
                      Email
                    </span>
                    <ArrowUpRight className="w-3 h-3 lg:w-3.5 lg:h-3.5 opacity-55 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    title={`Copy ${PROFILE.email}`}
                    className={`group/copy pl-1.5 sm:pl-2 inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] tracking-wide transition-colors cursor-pointer ${
                      copied
                        ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                        : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
                    }`}
                  >
                    <span>{copied ? 'Copied to clipboard' : PROFILE.email}</span>
                    {copied ? (
                      <Check className="w-3 h-3 text-emerald-500 animate-check-pop" />
                    ) : (
                      <Copy className="w-3 h-3 opacity-0 group-hover/copy:opacity-80 transition-opacity" />
                    )}
                  </button>
                </div>
              </div>
            </>
          ) : (
            /* ============ PORTRAIT / STACKED LAYOUT: Arrows Radiating Directly From Sohail's Head ============ */
            <div className="fixed inset-x-0 bottom-[min(42vh,292px)] xs:bottom-[min(43vh,328px)] sm:bottom-[min(44vh,382px)] md:bottom-[min(45vh,428px)] flex flex-col items-center px-4 pointer-events-auto">
            {/* Email Callout */}
            <div
              style={{ animationDelay: '220ms' }}
              className="flex flex-col items-center gap-1 mb-3 animate-callout-pop motion-reduce:animate-none"
            >
              <a
                href={`mailto:${PROFILE.email}`}
                onClick={() => sounds.playTactileClick(0.45)}
                className="flex items-center gap-1.5 text-[26px] leading-none hover:opacity-80 transition-opacity"
                style={{ fontFamily: "'Allura', cursive" }}
              >
                <Mail className="w-4 h-4 shrink-0" strokeWidth={1.85} />
                <span>Email</span>
                <ArrowUpRight className="w-3.5 h-3.5 opacity-60" />
              </a>
              <button
                type="button"
                onClick={handleCopyEmail}
                className={`inline-flex items-center gap-1.5 text-[11px] tracking-wide cursor-pointer transition-colors ${
                  copied
                    ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                    : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                <span>{copied ? 'Copied to clipboard' : PROFILE.email}</span>
                {copied ? (
                  <Check className="w-3 h-3 text-emerald-500 animate-check-pop" />
                ) : (
                  <Copy className="w-3 h-3 opacity-60" />
                )}
              </button>
            </div>

            {/* Social Links */}
            <div
              style={{ animationDelay: '280ms' }}
              className="flex items-center justify-center gap-5 sm:gap-7 mb-1.5 animate-callout-pop motion-reduce:animate-none"
            >
              {PROFILE.socials.map((item) => (
                <a
                  key={item.id}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => sounds.playTactileClick(0.45)}
                  className="flex items-center gap-1.5 text-[24px] sm:text-[26px] leading-none hover:opacity-80 transition-opacity"
                  style={{ fontFamily: "'Allura', cursive" }}
                >
                  <SocialIcon id={item.id} className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span>{item.id === 'x' ? 'Twitter' : item.label}</span>
                </a>
              ))}
            </div>

            {/* Curved Arrows Fanning Up Directly From Mascot's Head */}
            <svg viewBox="0 0 240 62" fill="none" className="w-[215px] sm:w-[245px] h-auto opacity-85 pointer-events-none">
              <path
                d="M120 58 C102 34 66 20 28 10"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                style={{ animationDelay: '0ms' }}
                className="animate-arrow-draw motion-reduce:animate-none"
              />
              <path
                d="M36 6 L26 9.5 L33 17"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ animationDelay: '180ms' }}
                className="animate-arrowhead-draw motion-reduce:animate-none"
              />
              <path
                d="M120 58 L120 10"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                style={{ animationDelay: '60ms' }}
                className="animate-arrow-draw motion-reduce:animate-none"
              />
              <path
                d="M114 16 L120 8 L126 16"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ animationDelay: '240ms' }}
                className="animate-arrowhead-draw motion-reduce:animate-none"
              />
              <path
                d="M120 58 C138 34 174 20 212 10"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                style={{ animationDelay: '110ms' }}
                className="animate-arrow-draw motion-reduce:animate-none"
              />
              <path
                d="M204 6 L214 9.5 L207 17"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ animationDelay: '290ms' }}
                className="animate-arrowhead-draw motion-reduce:animate-none"
              />
            </svg>
          </div>
          )}
        </div>
      )}

      {/* Bottom-Right "Get in touch" Trigger Pill */}
      <button
        ref={triggerRef}
        type="button"
        onClick={toggleOpen}
        onPointerEnter={() => setHoverTrigger(true)}
        onPointerLeave={() => setHoverTrigger(false)}
        aria-expanded={open}
        aria-label={open ? 'Close contact links' : 'Open contact links'}
        title={open ? 'Close (Esc)' : 'Get in touch (Alt+C)'}
        className={`group fixed bottom-4 right-4 sm:bottom-7 sm:right-7 z-30 flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-medium tracking-wide cursor-pointer backdrop-blur-xl border transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] animate-pill-enter motion-reduce:animate-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-zinc-900/30 dark:focus-visible:ring-white/30 ${
          open
            ? 'bg-[#0c0d12] text-white border-zinc-800 shadow-[0_10px_28px_-6px_rgba(0,0,0,0.4)] dark:bg-white/95 dark:text-[#0c0d12] dark:border-white dark:shadow-[0_0_24px_-4px_rgba(255,255,255,0.35)]'
            : 'bg-white/88 hover:bg-white text-zinc-800 hover:text-zinc-950 border-zinc-900/12 hover:border-zinc-900/25 shadow-[0_8px_24px_-6px_rgba(12,13,18,0.16)] hover:shadow-[0_10px_28px_-6px_rgba(12,13,18,0.22)] dark:bg-[#11141e]/88 dark:hover:bg-[#171c2b] dark:text-zinc-100 dark:hover:text-white dark:border-white/15 dark:hover:border-white/30 dark:shadow-[0_12px_32px_-6px_rgba(0,0,0,0.88)] dark:hover:shadow-[0_12px_30px_-6px_rgba(255,255,255,0.14)] hover:-translate-y-0.5 active:scale-95'
        }`}
      >
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
        </span>
        <span>{open ? 'Close' : 'Get in touch'}</span>
        {open ? (
          <X className="w-3.5 h-3.5 transition-transform duration-200 group-hover:rotate-90" />
        ) : (
          <ArrowUpRight className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-zinc-950 dark:group-hover:text-white" />
        )}
      </button>
    </div>
  );
}
