'use client';

import { useRef, useState, useEffect } from 'react';

interface BootScreenProps {
  onComplete: () => void;
}

/**
 * Windows XP boot screen.
 *
 * Animations are pure CSS (no framer-motion) so the library stays out of the
 * critical path — it only loads later with the Desktop after login.
 */
export default function BootScreen({ onComplete }: BootScreenProps) {
  const [phase, setPhase] = useState<'boot' | 'done'>('boot');
  const segRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    if (phase !== 'boot') return;
    let segIndex = 0;
    let loops = 0;
    const maxLoops = 3;

    // Segments are mutated directly in the DOM instead of via setState:
    // a re-render every 220ms churns style/layout work during the load
    // trace, which Lighthouse scales into long tasks (mobile TBT).
    const light = (i: number) => {
      const el = segRefs.current[i];
      if (el) el.style.opacity = '1';
    };
    const reset = () => {
      for (const el of segRefs.current) {
        if (el) el.style.opacity = '0';
      }
    };

    const interval = setInterval(() => {
      if (segIndex < 8) {
        light(segIndex);
        segIndex++;
      } else {
        segIndex = 0;
        reset();
        loops += 1;
        if (loops >= maxLoops) {
          clearInterval(interval);
          setPhase('done');
          // Hand off once the CSS fade-out (800ms) has finished.
          setTimeout(onComplete, 800);
        }
      }
    }, 220);

    return () => clearInterval(interval);
  }, [phase, onComplete]);

  const fadingOut = phase === 'done';

  return (
    <div
      className={`absolute inset-0 bg-black flex flex-col items-center justify-center z-[100] transition-opacity duration-[800ms] ${
        fadingOut ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* CRT Scanline overlay — single element, gradient replaces 100 divs */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          opacity: 0.03,
          background:
            'repeating-linear-gradient(to bottom, #fff 0 2px, transparent 2px 4px)',
        }}
      />

      <div className="flex flex-col items-center gap-3 xp-boot-content">
        {/* Windows Flag */}
        <div className="flex gap-[2px] mb-1 xp-boot-flag">
          <div className="w-[22px] h-[22px] rounded-tl-full bg-red-500" />
          <div className="w-[22px] h-[22px] rounded-tr-full bg-green-500" />
          <div className="w-[22px] h-[22px] rounded-bl-full bg-blue-500" />
          <div className="w-[22px] h-[22px] rounded-br-full bg-orange-400" />
        </div>

        <div className="xp-boot-title">
          <span className="text-white text-[22px] sm:text-[28px] tracking-wide">
            Microsoft{' '}
            <span className="text-orange-400 italic font-bold">Windows XP</span>
          </span>
        </div>

        <div className="text-gray-400 text-[13px] -mt-1 xp-boot-sub">
          Professional
        </div>

        {/* Loading bar */}
        <div className="w-[160px] h-[14px] border border-gray-600 mt-8 overflow-hidden xp-boot-bar">
          <div className="flex gap-[2px] p-[2px] h-full">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                ref={(el) => {
                  segRefs.current[i] = el;
                }}
                className="w-[14px] h-full rounded-[1px]"
                style={{
                  background: '#3a78c9',
                  opacity: 0,
                  transition: 'opacity 0.15s ease',
                }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Floating particles */}
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className="absolute w-1 h-1 bg-blue-400 rounded-full xp-boot-particle"
          style={{
            left: `${20 + i * 12}%`,
            top: `${70 + (i % 3) * 8}%`,
            animationDuration: `${2 + i * 0.3}s`,
            animationDelay: `${i * 0.2}s`,
          }}
        />
      ))}
    </div>
  );
}
