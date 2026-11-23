import { useEffect, useId, useState, useMemo } from 'react';

interface AnimatedGridPatternProps {
  width?: number;
  height?: number;
  numSquares?: number;
  maxOpacity?: number;
  duration?: number;
  strokeColor?: string;
  mousePos?: { x: number; y: number } | null;
  enableSpotlight?: boolean;
  className?: string;
}

interface Square {
  id: number;
  col: number;
  row: number;
  delay: number;
  duration: number;
  opacity: number;
}

export function AnimatedGridPattern({
  width = 44,
  height = 44,
  numSquares = 40,
  maxOpacity = 0.35,
  duration = 4,
  strokeColor = 'rgba(255, 255, 255, 0.07)',
  mousePos = null,
  enableSpotlight = true,
  className = '',
}: AnimatedGridPatternProps) {
  const patternId = useId();
  const [dimensions, setDimensions] = useState({
    cols: 40,
    rows: 25,
  });

  // Calculate grid dimensions based on viewport
  useEffect(() => {
    const updateSize = () => {
      const cols = Math.ceil(window.innerWidth / width) + 2;
      const rows = Math.ceil(window.innerHeight / height) + 2;
      setDimensions({ cols, rows });
    };

    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, [width, height]);

  // Generate random animated glowing squares on the grid
  const squares = useMemo<Square[]>(() => {
    const list: Square[] = [];
    const used = new Set<string>();

    for (let i = 0; i < numSquares; i++) {
      let col = Math.floor(Math.random() * dimensions.cols);
      let row = Math.floor(Math.random() * dimensions.rows);
      let key = `${col}-${row}`;
      
      // Avoid duplicate squares
      let attempts = 0;
      while (used.has(key) && attempts < 10) {
        col = Math.floor(Math.random() * dimensions.cols);
        row = Math.floor(Math.random() * dimensions.rows);
        key = `${col}-${row}`;
        attempts++;
      }
      used.add(key);

      list.push({
        id: i,
        col,
        row,
        delay: Math.random() * duration,
        duration: duration * (0.75 + Math.random() * 0.5),
        opacity: (0.15 + Math.random() * 0.25) * (maxOpacity / 0.35),
      });
    }

    return list;
  }, [dimensions, numSquares, duration, maxOpacity]);

  return (
    <div 
      className={`pointer-events-none absolute inset-0 h-full w-full overflow-hidden ${className}`}
      style={{
        maskImage: enableSpotlight && mousePos
          ? `radial-gradient(circle 450px at ${mousePos.x}px ${mousePos.y}px, black 15%, rgba(0,0,0,0.4) 60%, transparent 100%), radial-gradient(circle 700px at 50% 65%, black 20%, transparent 80%)`
          : `radial-gradient(circle 800px at 50% 55%, black 25%, transparent 85%)`,
        WebkitMaskImage: enableSpotlight && mousePos
          ? `radial-gradient(circle 450px at ${mousePos.x}px ${mousePos.y}px, black 15%, rgba(0,0,0,0.4) 60%, transparent 100%), radial-gradient(circle 700px at 50% 65%, black 20%, transparent 80%)`
          : `radial-gradient(circle 800px at 50% 55%, black 25%, transparent 85%)`,
      }}
    >
      <svg
        aria-hidden="true"
        className="absolute inset-0 h-full w-full"
        style={{
          stroke: strokeColor,
        }}
      >
        <defs>
          <pattern
            id={patternId}
            width={width}
            height={height}
            patternUnits="userSpaceOnUse"
            x={-1}
            y={-1}
          >
            <path
              d={`M.5 ${height}V.5H${width}`}
              fill="none"
              strokeWidth="1"
            />
          </pattern>
        </defs>

        {/* Base Grid Lines */}
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />

        {/* Pulsing Animated Highlight Squares */}
        <svg x={-1} y={-1} className="overflow-visible">
          {squares.map((sq) => (
            <rect
              key={sq.id}
              width={width - 1}
              height={height - 1}
              x={sq.col * width + 1}
              y={sq.row * height + 1}
              fill="currentColor"
              className="text-amber-400/30"
              style={{
                animation: `gridSquarePulse ${sq.duration}s ease-in-out infinite`,
                animationDelay: `${sq.delay}s`,
                '--target-opacity': sq.opacity,
              } as React.CSSProperties}
            />
          ))}
        </svg>
      </svg>
    </div>
  );
}
