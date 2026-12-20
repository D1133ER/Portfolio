'use client';

import { useState, useCallback, useEffect, useSyncExternalStore } from 'react';
import { AnimatePresence } from 'framer-motion';
import BootScreen from '@/components/BootScreen';
import LoginScreen from '@/components/LoginScreen';
import Desktop from '@/components/Desktop';
import { WindowProvider } from '@/context/WindowContext';
import { ThemeProvider } from '@/context/ThemeContext';

import { ss, STORAGE_KEYS } from '@/utils/storage';

type Phase = 'boot' | 'login' | 'desktop';

const subscribeNoop = () => () => {};

export default function Home() {
  // null = not yet explicitly chosen; falls back to storage/boot state
  const [phase, setPhase] = useState<Phase | null>(null);

  const hasVisited = useSyncExternalStore(
    subscribeNoop,
    () => ss.get<string>(STORAGE_KEYS.HAS_VISITED, '') === '1',
    () => false,
  );

  useEffect(() => {
    ss.set(STORAGE_KEYS.HAS_VISITED, '1');
  }, []);

  const currentPhase: Phase = phase ?? (hasVisited ? 'login' : 'boot');

  const handleBootComplete = useCallback(() => {
    ss.set(STORAGE_KEYS.HAS_VISITED, '1');
    setPhase('login');
  }, []);
  const handleLogin   = useCallback(() => setPhase('desktop'), []);
  const handleLogOff  = useCallback(() => setPhase('login'), []);

  return (
    <ThemeProvider>
      <WindowProvider>
      <div className="w-full h-[100dvh] relative overflow-hidden bg-black font-[Tahoma,Arial,sans-serif] text-[14px]">
        <AnimatePresence mode="wait">
          {currentPhase === 'boot' && <BootScreen key="boot" onComplete={handleBootComplete} />}
          {currentPhase === 'login' && <LoginScreen key="login" onLogin={handleLogin} />}
          {currentPhase === 'desktop' && <Desktop key="desktop" onLogOff={handleLogOff} />}
        </AnimatePresence>
      </div>
      </WindowProvider>
    </ThemeProvider>
  );
}
