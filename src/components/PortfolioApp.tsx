'use client';

import { useState, useCallback, useEffect, useSyncExternalStore } from 'react';
import dynamic from 'next/dynamic';
import BootScreen from '@/components/BootScreen';
import LoginScreen from '@/components/LoginScreen';
import { WindowProvider } from '@/context/WindowContext';
import { ThemeProvider } from '@/context/ThemeContext';

import { ss, STORAGE_KEYS } from '@/utils/storage';

// Desktop and PowerScreen are only needed after the login interaction,
// so they are code-split to keep the initial payload small.
const Desktop = dynamic(() => import('@/components/Desktop'), { ssr: false });
const PowerScreen = dynamic(() => import('@/components/PowerScreen'), { ssr: false });
const Screensaver = dynamic(() => import('@/components/Screensaver'), { ssr: false });

export type Phase = 'boot' | 'login' | 'desktop' | 'logoff' | 'shutdown' | 'restart';

interface PortfolioAppProps {
  /**
   * Phase to start in. Used by `/desktop?enter=1`, which the static landing
   * shell navigates to after the visitor clicks "Log In", so the React app
   * opens straight on the desktop without replaying the boot/login screens.
   */
  initialPhase?: Phase;
}

const subscribeNoop = () => () => {};

export default function PortfolioApp({ initialPhase }: PortfolioAppProps) {
  // null = not yet explicitly chosen; falls back to storage/boot state
  const [phase, setPhase] = useState<Phase | null>(initialPhase ?? null);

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
  const handleLogin    = useCallback(() => setPhase('desktop'), []);
  const handleLogOff   = useCallback(() => setPhase('logoff'), []);
  const handleShutdown = useCallback(() => setPhase('shutdown'), []);
  const handleRestart  = useCallback(() => setPhase('restart'), []);
  const handleLoginAgain = useCallback(() => {
    ss.remove(STORAGE_KEYS.WINDOWS_STATE);
    setPhase('login');
  }, []);
  const handlePowerOn = useCallback(() => {
    ss.remove(STORAGE_KEYS.WINDOWS_STATE);
    ss.remove(STORAGE_KEYS.BALLOONS_SHOWN);
    setPhase('boot');
  }, []);

  return (
    <ThemeProvider>
      <WindowProvider>
      <div className="w-full h-[100dvh] relative overflow-hidden bg-black font-[Tahoma,Arial,sans-serif] text-[14px]">
        {currentPhase === 'boot' && <BootScreen key="boot" onComplete={handleBootComplete} />}
        {currentPhase === 'login' && <LoginScreen key="login" onLogin={handleLogin} />}
        {currentPhase === 'desktop' && (
          <Desktop
            key="desktop"
            onLogOff={handleLogOff}
            onShutdown={handleShutdown}
            onRestart={handleRestart}
          />
        )}
        {(currentPhase === 'logoff' || currentPhase === 'shutdown' || currentPhase === 'restart') && (
          <PowerScreen
            key={currentPhase}
            mode={currentPhase}
            onPowerOn={currentPhase === 'logoff' ? handleLoginAgain : handlePowerOn}
          />
        )}
        {/* Mounted at the app root so the idle screensaver and the post-logoff /
            post-shutdown screensaver work on every phase, not only on the desktop. */}
        <Screensaver />
      </div>
      </WindowProvider>
    </ThemeProvider>
  );
}
