import { useLayoutEffect, useRef, useState } from 'react';
import './water.css';

const count = 50;

export function WaterCapsules({ ratio }: { ratio: number }) {
  const strip = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ width: 0, scale: 1 });

  useLayoutEffect(() => {
    const element = strip.current!;
    const measure = () => {
      const scale = window.devicePixelRatio || 1;
      const width = Math.floor(element.getBoundingClientRect().width * scale);
      setSize((prev) => prev.width === width && prev.scale === scale ? prev : { width, scale });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  // Round positions independently in device pixels so only the gaps absorb remainders.
  const thickness = Math.round(3 * size.scale);
  const width = thickness / size.scale;
  const filled = Math.min(1, Math.max(0, ratio)) * count;

  return (
    <svg ref={strip} className="water-capsules" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => {
        const x = Math.round(index * (size.width - thickness) / (count - 1)) / size.scale;
        const fraction = Math.min(1, Math.max(0, filled - index));
        const bar = { x, width, height: 20, rx: width / 2 };
        return (
          <g key={index}>
            <rect {...bar} fill={fraction === 1 ? 'var(--hydration-accent)' : 'var(--progress-track)'} />
            {fraction > 0 && fraction < 1 && (
              <rect
                {...bar}
                fill="var(--hydration-accent)"
                clipPath={`inset(${(1 - fraction) * 100}% 0 0)`}
              />
            )}
          </g>
        );
      })}
    </svg>
  );
}
