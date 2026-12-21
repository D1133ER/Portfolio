'use client';

import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

interface PowerScreenProps {
  mode: 'shutdown' | 'restart' | 'logoff';
  /** Called when the user powers the machine back on (shutdown) or after restart/logoff. */
  onPowerOn: () => void;
}

/**
 * Full-screen Windows XP shutdown / restart sequence.
 * - restart: "Windows is restarting..." → boot screen
 * - shutdown: "Windows is shutting down..." → "It's now safe to turn off your computer."
 */
export default function PowerScreen({ mode, onPowerOn }: PowerScreenProps) {
  const [stage, setStage] = useState<'closing' | 'safe'>('closing');

  useEffect(() => {
    const timer = setTimeout(() => {
      if (mode === 'restart' || mode === 'logoff') onPowerOn();
      else setStage('safe');
    }, mode === 'restart' ? 1800 : mode === 'logoff' ? 1200 : 2400);
    return () => clearTimeout(timer);
  }, [mode, onPowerOn]);

  if (stage === 'safe') {
    return (
      <motion.div
        key="safe-off"
        className="absolute inset-0 z-[500] flex flex-col items-center justify-center bg-black select-none"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <div
          className="text-center px-6"
          style={{
            color: '#f2a900',
            fontFamily: 'Tahoma, Arial, sans-serif',
            fontSize: 'clamp(18px, 3vw, 30px)',
            fontWeight: 700,
            textShadow: '0 0 12px rgba(242,169,0,0.45)',
            letterSpacing: '0.02em',
          }}
        >
          It&apos;s now safe to turn off
          <br />
          your computer.
        </div>
        <button
          className="mt-8 text-[13px] px-4 py-1.5 rounded-sm cursor-pointer"
          style={{
            background: 'linear-gradient(180deg,#3b87d4 0%,#1a4a8d 100%)',
            color: '#fff',
            border: '1px solid #0a246a',
            fontFamily: 'Tahoma, sans-serif',
          }}
          onClick={onPowerOn}
        >
          ⏻ Power On
        </button>
      </motion.div>
    );
  }

  return (
    <motion.div
      key="closing"
      className="absolute inset-0 z-[500] flex flex-col items-center justify-center select-none"
      style={{ background: 'linear-gradient(160deg, #0a2a6a 0%, #1d57b8 45%, #3a7fd4 100%)' }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      {mode !== 'logoff' && (
        <div className="flex items-center gap-3 mb-8">
          <div className="grid grid-cols-2 gap-[3px] w-8 h-8" aria-hidden="true">
            <div className="rounded-[2px] bg-[#f25022]" />
            <div className="rounded-[2px] bg-[#7fba00]" />
            <div className="rounded-[2px] bg-[#00a4ef]" />
            <div className="rounded-[2px] bg-[#ffb900]" />
          </div>
          <span className="text-white text-[26px] font-light tracking-wide" style={{ fontFamily: 'Tahoma, sans-serif' }}>
            Windows<span className="align-super text-[12px] font-bold ml-0.5">xp</span>
          </span>
        </div>
      )}

      <div className="text-white text-[16px] mb-4" style={{ fontFamily: 'Tahoma, sans-serif' }}>
        {mode === 'restart'
          ? 'Windows is restarting...'
          : mode === 'logoff'
            ? 'Logging off...'
            : 'Windows is shutting down...'}
      </div>

      <div className="w-[260px] h-[14px] rounded-full overflow-hidden border border-white/40" style={{ background: 'rgba(0,0,0,0.25)' }}>
        <motion.div
          className="h-full rounded-full"
          style={{ background: 'linear-gradient(90deg, #42a5f5, #90caf9)' }}
          initial={{ width: '10%' }}
          animate={{ width: '100%' }}
          transition={{ duration: mode === 'logoff' ? 1.1 : mode === 'restart' ? 1.7 : 2.2, ease: 'easeInOut' }}
        />
      </div>

      {mode !== 'logoff' && (
        <div className="mt-6 text-[12px] text-blue-200/80" style={{ fontFamily: 'Tahoma, sans-serif' }}>
          Saving your session…
        </div>
      )}
    </motion.div>
  );
}
