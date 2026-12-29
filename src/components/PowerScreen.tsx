'use client';

import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import WindowsXpLogo from './WindowsXpLogo';

interface PowerScreenProps {
  mode: 'shutdown' | 'restart' | 'logoff';
  /** Called when the user powers the machine back on (shutdown), wakes from the post-logoff screensaver, or after restart. */
  onPowerOn: () => void;
}

type Stage = 'closing' | 'screensaver' | 'off';

/**
 * Full-screen Windows XP shutdown / restart / logoff sequence.
 * - restart: "Windows is restarting..." → boot screen
 * - logoff: "Logging off..." → screensaver → wake on input → login screen
 * - shutdown: "Windows is shutting down..." → screensaver → wake on input →
 *   powered-off screen with a Power On button
 */
export default function PowerScreen({ mode, onPowerOn }: PowerScreenProps) {
  const [stage, setStage] = useState<Stage>('closing');

  useEffect(() => {
    if (mode === 'restart') {
      const timer = setTimeout(onPowerOn, 1800);
      return () => clearTimeout(timer);
    }

    if (mode === 'logoff') {
      const wakeToLogin = () => onPowerOn();
      window.addEventListener('xp:screensaver-end', wakeToLogin);
      const timer = setTimeout(() => {
        setStage('screensaver');
        window.dispatchEvent(new Event('xp:screensaver-start'));
      }, 1200);
      return () => {
        clearTimeout(timer);
        window.removeEventListener('xp:screensaver-end', wakeToLogin);
      };
    }

    const timer = setTimeout(() => {
      setStage('off');
      window.dispatchEvent(new Event('xp:screensaver-start'));
    }, 2400);
    return () => clearTimeout(timer);
  }, [mode, onPowerOn]);

  if (stage === 'screensaver') {
    // Fallback beneath the global screensaver overlay: if it is unavailable,
    // the visitor can still continue to the login screen.
    return (
      <button
        type="button"
        className="absolute inset-0 z-[500] w-full cursor-pointer bg-black text-[13px] text-white"
        style={{ fontFamily: 'Tahoma, sans-serif' }}
        onClick={onPowerOn}
      >
        Continue to log in
      </button>
    );
  }

  if (stage === 'off') {
    return (
      <motion.div
        key="off"
        className="absolute inset-0 z-[500] flex flex-col items-center justify-center gap-8 bg-black select-none"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <WindowsXpLogo animated={false} />
        <button
          className="text-[13px] px-4 py-1.5 rounded-sm cursor-pointer"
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
      <WindowsXpLogo className="mb-8" />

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
