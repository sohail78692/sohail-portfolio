import React, { useState, useRef } from "react";
import { sounds } from "../lib/sounds";

interface HangingLampProps {
  theme: "dark" | "light";
  onToggle: () => void;
  soundEnabled?: boolean;
}

export default function HangingLamp({
  theme,
  onToggle,
  soundEnabled = true,
}: HangingLampProps) {
  const [isPulling, setIsPulling] = useState(false);
  const [isSwaying, setIsSwaying] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);
  const isDraggingRef = useRef(false);
  const startYRef = useRef(0);

  const isLight = theme === "light";

  const triggerToggle = () => {
    sounds.unlock();
    if (soundEnabled) {
      sounds.playTactileClick(0.6);
    }
    onToggle();

    setIsPulling(true);
    setIsSwaying(true);

    setTimeout(() => {
      setIsPulling(false);
    }, 450);

    setTimeout(() => {
      setIsSwaying(false);
    }, 900);
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    isDraggingRef.current = true;
    startYRef.current = e.clientY;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDraggingRef.current) return;
    const deltaY = e.clientY - startYRef.current;
    if (deltaY > 0) {
      // Elastic resistance
      setDragOffset(Math.min(26, deltaY * 0.6));
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    (e.target as HTMLElement).releasePointerCapture?.(e.pointerId);

    const deltaY = e.clientY - startYRef.current;
    setDragOffset(0);

    // If dragged past threshold or simple click
    if (deltaY > 6 || Math.abs(deltaY) < 4) {
      triggerToggle();
    }
  };

  return (
    <div
      className="fixed top-0 right-4 sm:right-8 md:right-12 lg:right-16 z-40 flex flex-col items-center pointer-events-auto select-none group"
      style={{ filter: "drop-shadow(0 4px 16px rgba(0,0,0,0.18))" }}
    >
      {/* Ceiling Mount Rose */}
      <div className="w-5 h-2 rounded-b-md bg-zinc-700 dark:bg-zinc-800 border-b border-white/10 shadow-sm transition-colors duration-300" />

      {/* Main Braided Suspension Cord */}
      <div
        className={`w-[1.5px] h-10 sm:h-14 bg-zinc-500 dark:bg-zinc-600 transition-colors duration-300 origin-top ${
          isSwaying ? "animate-lamp-sway" : ""
        }`}
      />

      {/* Lamp Head & Interactive Pendant Fixture */}
      <div
        className={`relative flex flex-col items-center cursor-pointer origin-top transition-transform duration-300 ${
          isSwaying ? "animate-lamp-sway" : "hover:rotate-1"
        }`}
        title={isLight ? "Pull cord to turn OFF (Dark Mode)" : "Pull cord to turn ON (Light Mode)"}
        aria-label={isLight ? "Pull cord to turn OFF (Dark Mode)" : "Pull cord to turn ON (Light Mode)"}
      >
        {/* Top Brass Hardware Bushing */}
        <div className="w-3.5 h-1.5 rounded-t-sm bg-gradient-to-r from-amber-600 via-amber-400 to-amber-600 shadow-xs" />

        {/* Designer Pendant Lamp Shade (Architectural Bauhaus SVG) */}
        <div className="relative">
          <svg
            width="50"
            height="28"
            viewBox="0 0 50 28"
            fill="none"
            className="transition-all duration-500 drop-shadow-md"
          >
            {/* Lampshade Outer Shell */}
            <path
              d="M18 2 C18 1, 32 1, 32 2 L48 23 C49.5 25.5, 47.5 28, 44 28 L6 28 C2.5 28, 0.5 25.5, 2 23 Z"
              className={
                isLight
                  ? "fill-zinc-800 stroke-zinc-700"
                  : "fill-zinc-800 dark:fill-[#151722] stroke-white/10"
              }
              strokeWidth="1"
            />
            {/* Lampshade Inner Rim Bevel */}
            <ellipse
              cx="25"
              cy="27"
              rx="21"
              ry="2.8"
              className={
                isLight
                  ? "fill-amber-400/90 stroke-amber-300/80"
                  : "fill-zinc-700 dark:fill-zinc-800 stroke-white/5"
              }
              strokeWidth="0.75"
            />
          </svg>

          {/* Exposed Edison Bulb with Radiant Filament */}
          <div
            className={`absolute -bottom-2 left-1/2 -translate-x-1/2 w-4.5 h-4.5 rounded-full transition-all duration-500 flex items-center justify-center ${
              isLight
                ? "bg-amber-300 shadow-[0_0_20px_8px_rgba(251,191,36,0.7),0_0_45px_16px_rgba(245,158,11,0.4)]"
                : "bg-zinc-600/90 dark:bg-zinc-700 shadow-none border border-white/15"
            }`}
          >
            {/* Glowing Filament Core */}
            <div
              className={`w-1.5 h-1.5 rounded-full transition-colors duration-300 ${
                isLight ? "bg-white shadow-[0_0_6px_#fff]" : "bg-zinc-400/50"
              }`}
            />
          </div>
        </div>

        {/* Ambient Downward Light Cone (Visible when Light is ON) */}
        <div
          className={`absolute top-9 -left-16 -right-16 h-52 sm:h-64 pointer-events-none transition-opacity duration-700 ease-out ${
            isLight ? "opacity-100" : "opacity-0"
          }`}
          style={{
            background:
              "radial-gradient(ellipse at 50% 0%, rgba(251, 191, 36, 0.22) 0%, rgba(251, 191, 36, 0.08) 45%, transparent 75%)",
            clipPath: "polygon(36% 0%, 64% 0%, 100% 100%, 0% 100%)",
          }}
        />

        {/* Interactive Hanging Pull Chain with Physics Drag & Snap */}
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={{
            transform: `translateY(${dragOffset}px)`,
          }}
          className={`relative flex flex-col items-center pt-2.5 transition-transform touch-none cursor-grab active:cursor-grabbing ${
            isPulling ? "animate-pull-cord" : "group-hover:translate-y-0.5"
          }`}
        >
          {/* Beaded Brass Chain Link with Tactile Beads */}
          <div className="w-[1.5px] h-8 sm:h-10 bg-gradient-to-b from-amber-600 via-amber-300 to-amber-600 opacity-90 transition-all duration-300 shadow-xs" />

          {/* Acorn / Teardrop Weighted Brass Pull Handle */}
          <div
            className={`relative -mt-0.5 w-2.5 h-4.5 rounded-full bg-gradient-to-b from-amber-300 via-amber-400 to-amber-700 border border-amber-200/60 shadow-sm transition-transform duration-200 ${
              isLight ? "shadow-[0_0_10px_rgba(251,191,36,0.6)]" : ""
            } ${isPulling ? "scale-95" : "group-hover:scale-110"}`}
          >
            {/* Gloss highlight on brass knob */}
            <div className="absolute top-1 left-0.5 w-1 h-2 rounded-full bg-white/75" />
          </div>

          {/* Expanded Click / Touch Target */}
          <div className="absolute -inset-x-4 -bottom-4 top-0" />
        </div>
      </div>
    </div>
  );
}
