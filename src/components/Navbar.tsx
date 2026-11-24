import { useState, useEffect, useRef } from "react";
import { Volume2, VolumeX, ArrowUpRight, Clock, MapPin, CheckCircle2 } from "lucide-react";
import { sounds } from "../lib/sounds";

interface NavbarProps {
  activeTab?: string;
  theme?: "dark" | "light";
  soundEnabled?: boolean;
  onToggleSound?: () => void;
  onNavigate?: (section: string) => void;
  onPlayClick?: () => void;
}

export default function Navbar({
  activeTab = "work",
  theme = "dark",
  soundEnabled = true,
  onToggleSound,
  onNavigate,
  onPlayClick,
}: NavbarProps) {
  const [currentTab, setCurrentTab] = useState<string>(activeTab);
  const [showStatusCard, setShowStatusCard] = useState(false);
  const [timeStr, setTimeStr] = useState<string>("");
  const [mousePos, setMousePos] = useState<{ x: number; y: number; visible: boolean }>({
    x: 0,
    y: 0,
    visible: false,
  });

  const [pillStyle, setPillStyle] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  const tabsContainerRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const statusRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setCurrentTab(activeTab);
  }, [activeTab]);

  // Live IST Clock update
  useEffect(() => {
    const updateTime = () => {
      try {
        const now = new Date();
        const formatted = now.toLocaleTimeString("en-US", {
          timeZone: "Asia/Kolkata",
          hour: "numeric",
          minute: "2-digit",
          hour12: true,
        });
        setTimeStr(formatted);
      } catch {
        setTimeStr("IST");
      }
    };
    updateTime();
    const interval = setInterval(updateTime, 10000);
    return () => clearInterval(interval);
  }, []);

  // Update sliding indicator pill position
  const updatePill = (tabId: string) => {
    const container = tabsContainerRef.current;
    const tabEl = tabRefs.current[tabId];
    if (container && tabEl) {
      const containerRect = container.getBoundingClientRect();
      const tabRect = tabEl.getBoundingClientRect();
      setPillStyle({
        left: tabRect.left - containerRect.left,
        width: tabRect.width,
        ready: true,
      });
    }
  };

  useEffect(() => {
    updatePill(currentTab);
    const handleResize = () => updatePill(currentTab);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [currentTab]);

  // Close status card on click outside
  useEffect(() => {
    const handlePointerDown = (e: MouseEvent) => {
      if (statusRef.current && !statusRef.current.contains(e.target as Node)) {
        setShowStatusCard(false);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  const navItems = [
    { id: "work", label: "Work", mobile: true },
    { id: "about", label: "About", mobile: true },
    { id: "skills", label: "Skills", mobile: true },
    { id: "contact", label: "Contact", mobile: true },
  ];

  const handleTabClick = (id: string) => {
    sounds.unlock();
    setCurrentTab(id);
    onNavigate?.(id);
    updatePill(id);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setMousePos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      visible: true,
    });
  };

  const handleMouseLeave = () => {
    setMousePos((prev) => ({ ...prev, visible: false }));
  };

  return (
    <header className="fixed top-2 sm:top-5 left-1 sm:left-0 right-[56px] sm:right-0 z-30 flex justify-center px-1 sm:px-6 pointer-events-none animate-navbar select-none">
      {/* Floating Dynamic Island Capsule */}
      <nav
        aria-label="Primary Navigation"
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className="relative pointer-events-auto flex items-center gap-1 sm:gap-1.5 md:gap-2 px-1.5 sm:px-2.5 md:px-3 py-1 sm:py-1.5 rounded-full bg-white/80 dark:bg-[#0d0e15]/85 backdrop-blur-2xl border border-black/[0.08] dark:border-white/[0.09] shadow-[0_12px_36px_rgba(0,0,0,0.06),inset_0_1px_1px_rgba(255,255,255,0.9)] dark:shadow-[0_16px_40px_rgba(0,0,0,0.65),inset_0_1px_1px_rgba(255,255,255,0.08)] transition-all duration-300 hover:border-black/[0.14] dark:hover:border-white/[0.18] max-w-full"
      >
        {/* Dynamic Cursor Spotlight Reflection */}
        {mousePos.visible && (
          <div
            className="absolute inset-0 rounded-full pointer-events-none transition-opacity duration-300"
            style={{
              background: `radial-gradient(130px circle at ${mousePos.x}px ${mousePos.y}px, ${theme === "dark" ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.04)"}, transparent 75%)`,
            }}
          />
        )}

        {/* Status Indicator Pill with Interactive Popover */}
        <div ref={statusRef} className="relative shrink-0">
          <button
            type="button"
            onPointerDown={() => sounds.unlock()}
            onClick={() => {
              onPlayClick?.();
              setShowStatusCard((prev) => !prev);
            }}
            title="Current availability & local time"
            className="flex items-center gap-1.5 sm:gap-2 pl-1 sm:pl-2 pr-1 sm:pr-2 py-0.5 text-xs text-zinc-700 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white rounded-full transition-colors cursor-pointer"
          >
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
            </span>
            <span className="max-lg:hidden font-medium tracking-tight text-zinc-700 dark:text-zinc-300 text-xs">
              Available for work
            </span>
            <span className="hidden sm:inline lg:hidden font-medium tracking-tight text-zinc-700 dark:text-zinc-300 text-xs">
              Available
            </span>
          </button>

          {/* Interactive Floating Status Card */}
          {showStatusCard && (
            <div className="absolute left-0 sm:left-1/2 -translate-x-4 sm:-translate-x-1/2 top-full mt-3 w-64 p-3.5 rounded-2xl bg-white/95 dark:bg-[#0e101a]/95 backdrop-blur-2xl border border-black/[0.08] dark:border-white/[0.14] shadow-[0_20px_50px_rgba(0,0,0,0.12),inset_0_1px_0_rgba(255,255,255,1)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.1)] text-zinc-700 dark:text-zinc-200 z-50 animate-fade-in pointer-events-auto">
              <div className="flex items-center gap-2 pb-2.5 border-b border-black/[0.06] dark:border-white/[0.08]">
                <div className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.9)]" />
                <span className="text-xs font-semibold text-zinc-950 dark:text-white">Status: Available</span>
              </div>

              <div className="py-2.5 space-y-2 text-xs">
                <div className="flex items-center gap-2 text-zinc-500 dark:text-zinc-400">
                  <MapPin className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400 shrink-0" />
                  <span>New Delhi, India (IST)</span>
                </div>
                <div className="flex items-center gap-2 text-zinc-500 dark:text-zinc-400">
                  <Clock className="w-3.5 h-3.5 text-cyan-500 dark:text-cyan-400 shrink-0" />
                  <span className="font-mono text-zinc-800 dark:text-zinc-300">{timeStr} IST (UTC+5:30)</span>
                </div>
                <div className="flex items-start gap-2 text-zinc-500 dark:text-zinc-400 pt-0.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span className="text-[11px] leading-tight text-zinc-700 dark:text-zinc-300">
                    Open for full-time roles & high-impact contracts
                  </span>
                </div>
              </div>

              <a
                href="mailto:sohail786akh@gmail.com"
                onClick={() => setShowStatusCard(false)}
                className="block w-full mt-1 py-1.5 px-3 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 font-semibold text-xs text-center hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors cursor-pointer shadow-sm"
              >
                Say Hello ↗
              </a>
            </div>
          )}
        </div>

        {/* Subtle Vertical Divider */}
        <div className="h-3.5 sm:h-4 w-[1px] bg-black/[0.08] dark:bg-white/[0.1] mx-0.5 shrink-0" />

        {/* Sliding Pill Navigation Container */}
        <div ref={tabsContainerRef} className="relative flex items-center p-0.5 shrink-0">
          {/* Animated Gliding Pill Background */}
          {pillStyle.ready && (
            <div
              className="absolute top-0.5 bottom-0.5 rounded-full bg-black/[0.06] dark:bg-white/[0.12] border border-black/[0.04] dark:border-white/[0.08] shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_2px_8px_rgba(0,0,0,0.3)] transition-all duration-300 ease-out pointer-events-none"
              style={{
                left: `${pillStyle.left}px`,
                width: `${pillStyle.width}px`,
              }}
            />
          )}

          {navItems.map((item) => {
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                ref={(el) => {
                  tabRefs.current[item.id] = el;
                }}
                type="button"
                onPointerDown={() => sounds.unlock()}
                onClick={() => handleTabClick(item.id)}
                className={`relative z-10 px-2 sm:px-2.5 md:px-3 py-0.5 sm:py-1 text-xs sm:text-sm font-medium rounded-full transition-colors duration-200 cursor-pointer ${
                  !item.mobile ? "hidden sm:inline-block" : ""
                } ${
                  isActive
                    ? "text-zinc-950 dark:text-white font-semibold"
                    : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Subtle Vertical Divider */}
        <div className="h-3.5 sm:h-4 w-[1px] bg-black/[0.08] dark:bg-white/[0.1] mx-0.5 shrink-0" />

        {/* Action Group: Sound Toggle, Resume */}
        <div className="flex items-center gap-1 sm:gap-1.5 md:gap-2 pl-0.5 shrink-0">
          
          {/* Audio Mute/Unmute Toggle */}
          {onToggleSound && (
            <button
              type="button"
              onPointerDown={() => sounds.unlock()}
              onClick={() => {
                onToggleSound();
              }}
              title={soundEnabled ? "Mute mascot audio" : "Enable mascot audio"}
              aria-label={soundEnabled ? "Mute mascot audio" : "Enable mascot audio"}
              className="p-1 sm:p-1.5 rounded-full text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors cursor-pointer shrink-0"
            >
              {soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-500 dark:text-emerald-400" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-zinc-400 dark:text-zinc-500" />
              )}
            </button>
          )}

          {/* Resume CTA Button */}
          <a
            href="#resume"
            onPointerDown={() => sounds.unlock()}
            onClick={() => {
              onPlayClick?.();
            }}
            className="flex items-center gap-1 px-2 sm:px-2.5 md:px-3 py-0.5 sm:py-1 text-xs sm:text-sm font-medium text-zinc-900 dark:text-white bg-black/[0.05] hover:bg-black/[0.1] dark:bg-white/[0.1] dark:hover:bg-white/[0.18] rounded-full border border-black/[0.08] dark:border-white/[0.12] shadow-[0_2px_6px_rgba(0,0,0,0.04)] dark:shadow-[0_2px_8px_rgba(0,0,0,0.25)] transition-all duration-200 cursor-pointer active:scale-95 shrink-0"
          >
            <span className="max-sm:hidden">Resume</span>
            <span className="sm:hidden">CV</span>
            <ArrowUpRight className="w-3 h-3 text-zinc-600 dark:text-zinc-300" />
          </a>
        </div>
      </nav>
    </header>
  );
}
