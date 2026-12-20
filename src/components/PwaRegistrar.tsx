'use client';

import { useEffect } from 'react';
import { ss, STORAGE_KEYS } from '@/utils/storage';

/**
 * Registers the service worker at /sw.js.
 * Renders nothing — purely a side-effect component.
 * Placed once in the root layout so it runs on every page.
 */
export default function PwaRegistrar() {
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

    let interval: ReturnType<typeof setInterval> | undefined;
    let cancelled = false;

    // If a new service worker takes over a page that was already controlled,
    // reload once so the visitor gets the matching HTML/JS for the new build.
    // (Guarded by sessionStorage so a broken update cannot cause a reload loop.)
    const hadController = Boolean(navigator.serviceWorker.controller);
    const onControllerChange = () => {
      if (cancelled) return;
      if (!hadController) return; // First-ever install: nothing stale to replace.
      if (ss.get<boolean>(STORAGE_KEYS.SW_RELOADED, false)) return;
      ss.set(STORAGE_KEYS.SW_RELOADED, true);
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);

    navigator.serviceWorker
      .register('/sw.js', { scope: '/', updateViaCache: 'none' })
      .then((reg) => {
        if (cancelled) return;
        // Check for a new SW version every hour
        interval = setInterval(() => {
          reg.update().catch(() => {});
        }, 60 * 60 * 1000);
      })
      .catch((err) => {
        // Non-fatal — portfolio works without SW
        console.warn('[SW] Registration failed:', err);
      });

    return () => {
      cancelled = true;
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
      if (interval) clearInterval(interval);
    };
  }, []);

  return null;
}
