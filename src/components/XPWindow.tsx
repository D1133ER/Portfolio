'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useRef, useState, ReactNode, useEffect } from 'react';
import { useWindows } from '@/context/WindowContext';
import { WindowId } from '@/types';
import { playWindowOpen, playWindowClose, playClick } from '@/utils/sounds';
import ErrorBoundary from './ErrorBoundary';

export type WindowMenuEntry = { label: string; action?: () => void; disabled?: boolean; shortcut?: string } | '---';

interface XPWindowProps {
  id: WindowId;
  children: ReactNode;
  menuItems?: string[];
  /** Per-window menu entries keyed by menu label (overrides the generic menus). */
  menus?: Record<string, WindowMenuEntry[]>;
  statusText?: string;
  toolbar?: ReactNode;
  /** Remove default padding so child can own its own layout */
  noPadding?: boolean;
}

export default function XPWindow({
  id,
  children,
  menuItems = ['File', 'Help'],
  menus,
  statusText,
  toolbar,
  noPadding = false,
}: XPWindowProps) {
  const {
    openWindow,
    windows,
    getWindow,
    closeWindow,
    minimizeWindow,
    maximizeWindow,
    restoreWindow,
    focusWindow,
    moveWindow,
    resizePositionWindow,
  } = useWindows();

  const dragRef  = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const resizeRef = useRef<{ startX: number; startY: number; origW: number; origH: number; origX: number; origY: number; dir: string } | null>(null);
  const windowRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef(0);

  const win = getWindow(id);

  // Play sound when the window opens
  const prevOpenRef = useRef(false);
  useEffect(() => {
    if (win?.isOpen && !prevOpenRef.current) playWindowOpen();
    prevOpenRef.current = win?.isOpen ?? false;
  }, [win?.isOpen]);

  const lastTapRef = useRef<number>(0);
  // System menu (title-bar right-click / icon click)
  const [sysMenu, setSysMenu] = useState<{ x: number; y: number } | null>(null);
  // Keyboard Move / Size mode from the system menu
  const [transformMode, setTransformMode] = useState<'move' | 'size' | null>(null);
  // Menu bar dropdown
  const [menuOpen, setMenuOpen] = useState<string | null>(null);
  const menuBarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handler = (e: MouseEvent) => {
      if (!menuBarRef.current?.contains(e.target as Node)) setMenuOpen(null);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [menuOpen]);

  // Keyboard Move / Size mode (arrow keys nudge, Shift = larger step, Enter/Esc finishes)
  useEffect(() => {
    if (!transformMode || !win) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter') {
        e.preventDefault();
        setTransformMode(null);
        return;
      }
      const step = e.shiftKey ? 48 : 16;
      let dx = 0;
      let dy = 0;
      if (e.key === 'ArrowLeft')  dx = -step;
      if (e.key === 'ArrowRight') dx =  step;
      if (e.key === 'ArrowUp')    dy = -step;
      if (e.key === 'ArrowDown')  dy =  step;
      if (dx === 0 && dy === 0) return;
      e.preventDefault();
      if (transformMode === 'move') {
        moveWindow(id, { x: Math.max(0, win.position.x + dx), y: Math.max(0, win.position.y + dy) });
      } else {
        resizePositionWindow(id, win.position, {
          width: Math.max(260, win.size.width + dx),
          height: Math.max(160, win.size.height + dy),
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [transformMode, win, id, moveWindow, resizePositionWindow]);

  if (!win || !win.isOpen) return null;

  // Determine active window (highest zIndex among open, non-minimized)
  const maxZ = Math.max(
    ...windows.filter((w) => w.isOpen && !w.isMinimized).map((w) => w.zIndex),
    0
  );
  const isActive = win.zIndex === maxZ && !win.isMinimized;

  // ── Title bar drag ──────────────────────────────────────────────────────────
  const handleTitleMouseDown = (e: React.MouseEvent) => {
    if (win.isMaximized) return;
    e.preventDefault();
    focusWindow(id);
    const parent = windowRef.current?.parentElement?.getBoundingClientRect();
    if (!parent) return;
    dragRef.current = { startX: e.clientX, startY: e.clientY, origX: win.position.x, origY: win.position.y };
    document.body.classList.add('xp-grabbing');

    const onMove = (ev: MouseEvent) => {
      if (!dragRef.current) return;
      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        if (!dragRef.current) return;
        const nx = Math.max(0, Math.min(dragRef.current.origX + ev.clientX - dragRef.current.startX, parent.width  - 60));
        const ny = Math.max(0, Math.min(dragRef.current.origY + ev.clientY - dragRef.current.startY, parent.height - 30));
        moveWindow(id, { x: nx, y: ny });
      });
    };
    const onUp = () => {
      dragRef.current = null;
      cancelAnimationFrame(rafRef.current);
      document.body.classList.remove('xp-grabbing');
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  };

  // ── Resize handle drag ──────────────────────────────────────────────────────
  const handleResizeMouseDown = (e: React.MouseEvent, dir: string) => {
    e.stopPropagation();
    e.preventDefault();
    resizeRef.current = { startX: e.clientX, startY: e.clientY, origW: win.size.width, origH: win.size.height, origX: win.position.x, origY: win.position.y, dir };

    const onMove = (ev: MouseEvent) => {
      if (!resizeRef.current) return;
      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        if (!resizeRef.current) return;
        const { startX, startY, origW, origH, origX, origY, dir: d } = resizeRef.current;
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;
        let newW = origW, newH = origH, newX = origX, newY = origY;
        if (d.includes('e')) newW = Math.max(260, origW + dx);
        if (d.includes('s')) newH = Math.max(160, origH + dy);
        if (d.includes('w')) { newW = Math.max(260, origW - dx); newX = origX + (origW - newW); }
        if (d.includes('n')) { newH = Math.max(160, origH - dy); newY = origY + (origH - newH); }
        resizePositionWindow(id, { x: newX, y: newY }, { width: newW, height: newH });
      });
    };
    const onUp = () => {
      resizeRef.current = null;
      cancelAnimationFrame(rafRef.current);
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  };

  // ── Title bar double-click toggle maximize ──────────────────────────────────
  const handleTitleDoubleClick = () => {
    if (win.isMaximized) restoreWindow(id); else maximizeWindow(id);
  };

  // ── System menu ──────────────────────────────────────────────────────────────
  const handleTitleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setSysMenu({ x: e.clientX, y: e.clientY });
  };

  const handleIconClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (sysMenu) { setSysMenu(null); return; }
    const rect = windowRef.current?.getBoundingClientRect();
    setSysMenu({ x: rect ? rect.left : e.clientX, y: rect ? rect.top + 26 : e.clientY });
  };

  const sysMenuItems: { label: string; action: () => void; disabled?: boolean }[] = [
    { label: 'Restore',  action: () => { restoreWindow(id);  setSysMenu(null); }, disabled: !win.isMinimized && !win.isMaximized },
    { label: 'Move',     action: () => { setSysMenu(null); setTransformMode('move'); }, disabled: win.isMaximized },
    { label: 'Size',     action: () => { setSysMenu(null); setTransformMode('size'); }, disabled: win.isMaximized },
    { label: 'Minimize', action: () => { minimizeWindow(id); setSysMenu(null); }, disabled: win.isMinimized },
    { label: 'Maximize', action: () => { maximizeWindow(id); setSysMenu(null); }, disabled: win.isMaximized },
    { label: '──', action: () => {}, disabled: true },
    { label: 'Close  Alt+F4', action: () => { playWindowClose(); closeWindow(id); setSysMenu(null); } },
  ];

  // ── Menu bar dropdown definitions ────────────────────────────────────────────
  const menuDropdowns: Record<string, WindowMenuEntry[]> = {
    File: [
      { label: 'Close', action: () => { playWindowClose(); closeWindow(id); setMenuOpen(null); } },
    ],
    Edit: [
      { label: 'Select All', action: () => { window.dispatchEvent(new Event('xp:select-all')); setMenuOpen(null); } },
    ],
    View: [
      { label: 'Refresh', action: () => { setMenuOpen(null); window.dispatchEvent(new Event('xp:refresh')); } },
    ],
    Favorites: [
      { label: 'Add to Favorites', action: () => setMenuOpen(null), disabled: true },
    ],
    Tools: [
      { label: 'Internet Options', action: () => { openWindow('controlpanel'); setMenuOpen(null); } },
    ],
    Help: [
      { label: 'Keyboard Shortcuts', action: () => { openWindow('shortcuts'); setMenuOpen(null); } },
      '---',
      { label: 'About Portfolio',    action: () => { openWindow('about');     setMenuOpen(null); } },
    ],
  };

  // ── Title bar touch drag ─────────────────────────────────────────────────────
  const handleTitleTouchStart = (e: React.TouchEvent) => {
    if (win.isMaximized) return;
    e.preventDefault();
    focusWindow(id);
    const parent = windowRef.current?.parentElement?.getBoundingClientRect();
    if (!parent) return;
    const touch = e.touches[0];
    dragRef.current = { startX: touch.clientX, startY: touch.clientY, origX: win.position.x, origY: win.position.y };
    const onMove = (ev: TouchEvent) => {
      if (!dragRef.current) return;
      ev.preventDefault();
      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        if (!dragRef.current) return;
        const t = ev.touches[0];
        const nx = Math.max(0, Math.min(dragRef.current.origX + t.clientX - dragRef.current.startX, parent.width  - 60));
        const ny = Math.max(0, Math.min(dragRef.current.origY + t.clientY - dragRef.current.startY, parent.height - 30));
        moveWindow(id, { x: nx, y: ny });
      });
    };
    const onUp = () => {
      dragRef.current = null;
      cancelAnimationFrame(rafRef.current);
      document.removeEventListener('touchmove', onMove);
      document.removeEventListener('touchend', onUp);
    };
    document.addEventListener('touchmove', onMove, { passive: false });
    document.addEventListener('touchend', onUp);
  };

  const handleTitleTouchEnd = () => {
    const now = Date.now();
    if (now - lastTapRef.current < 300) {
      if (win.isMaximized) restoreWindow(id); else maximizeWindow(id);
      lastTapRef.current = 0;
    } else {
      lastTapRef.current = now;
    }
  };

  // ── Styles ──────────────────────────────────────────────────────────────────
  const posStyle = win.isMaximized
    ? ({ position: 'absolute' as const, top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: 'calc(100% - 36px - env(safe-area-inset-bottom, 0px))' })
    : ({ position: 'absolute' as const, top: win.position.y, left: win.position.x, width: win.size.width, height: win.size.height,
         maxWidth: 'calc(100vw - 4px)', maxHeight: 'calc(100dvh - 42px)' });

  const titleGrad = isActive
    ? 'linear-gradient(180deg, var(--tb-from) 0%, var(--tb-mid) 50%, var(--tb-to) 100%)'
    : 'linear-gradient(180deg, var(--tb-ia-from) 0%, var(--tb-ia-to) 100%)';

  return (
    <motion.div
      ref={windowRef}
      role="dialog"
      aria-modal={win.isOpen && !win.isMinimized}
      aria-label={win.title}
      className="flex flex-col border border-[#0a246a] rounded-t-md select-none"
      style={{
        ...posStyle,
        zIndex: win.zIndex,
        background: 'var(--win-bg)',
        boxShadow: isActive ? '6px 6px 22px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.08)' : '2px 2px 8px rgba(0,0,0,0.3)',
        pointerEvents: win.isMinimized ? 'none' : 'auto',
        overflow: 'hidden',
        transition: 'box-shadow 0.15s ease',
      }}
      animate={
        win.isMinimized
          ? { scale: 0.15, opacity: 0, y: 120, transition: { duration: 0.18, ease: 'easeIn' } }
          : { scale: 1,    opacity: 1, y: 0,   transition: { type: 'spring', stiffness: 320, damping: 28 } }
      }
      initial={{ scale: 0.3, opacity: 0, y: 60 }}
      exit={{ scale: 0.2, opacity: 0, y: 80, transition: { duration: 0.15 } }}
      onMouseDown={() => focusWindow(id)}
    >
      {/* ── Title Bar ── */}
      <div
        className="xp-titlebar flex items-center gap-1.5 px-1.5 flex-shrink-0 rounded-t-[5px] relative"
        style={{ background: titleGrad, cursor: win.isMaximized ? 'default' : 'grab' }}
        onMouseDown={handleTitleMouseDown}
        onDoubleClick={handleTitleDoubleClick}
        onTouchStart={handleTitleTouchStart}
        onTouchEnd={handleTitleTouchEnd}
        onContextMenu={handleTitleContextMenu}
      >
        <span
          className="text-sm leading-none flex-shrink-0 cursor-pointer"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={handleIconClick}
        >{win.icon}</span>
        <span className="flex-1 text-white text-[13px] font-bold truncate" style={{ textShadow: '1px 1px 1px #0a2060' }}>
          {win.title}
        </span>
        {/* Drag grip — only visible on touch (via CSS) */}
        {!win.isMaximized && (
          <div className="xp-drag-grip absolute left-1/2 -translate-x-1/2 items-center gap-[3px] pointer-events-none">
            {[0,1,2].map(i => (
              <div key={i} className="w-[3px] h-[14px] rounded-full bg-white/40" />
            ))}
          </div>
        )}
        <div className="flex gap-0.5 flex-shrink-0">
          {/* Minimize */}
          <motion.button
            className="w-[24px] h-[24px] rounded-[3px] border flex items-center justify-center text-white text-[13px] font-bold"
            style={{ background: 'linear-gradient(180deg, #4fa0e8 0%, #2878c8 100%)', borderColor: '#1a4a90' }}
            whileHover={{ filter: 'brightness(1.3)' }} whileTap={{ scale: 0.88 }}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => { e.stopPropagation(); playClick(); minimizeWindow(id); }}
            aria-label={`Minimize ${win.title}`}
          >
            <span style={{ marginTop: 5, display: 'block', lineHeight: 1 }} aria-hidden="true">_</span>
          </motion.button>
          {/* Maximize / Restore */}
          <motion.button
            className="w-[24px] h-[24px] rounded-[3px] border flex items-center justify-center text-white text-[12px] font-bold"
            style={{ background: 'linear-gradient(180deg, #4fa0e8 0%, #2878c8 100%)', borderColor: '#1a4a90' }}
            whileHover={{ filter: 'brightness(1.3)' }} whileTap={{ scale: 0.88 }}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              playClick();
              if (win.isMaximized) restoreWindow(id);
              else maximizeWindow(id);
            }}
            title={win.isMaximized ? 'Restore' : 'Maximize'}
            aria-label={win.isMaximized ? `Restore ${win.title}` : `Maximize ${win.title}`}
          >
            <span aria-hidden="true">{win.isMaximized ? '❐' : '□'}</span>
          </motion.button>
          {/* Close */}
          <motion.button
            className="w-[24px] h-[24px] rounded-[3px] border flex items-center justify-center text-white text-[13px] font-bold"
            style={{ background: 'linear-gradient(180deg, #e86060 0%, #c03030 100%)', borderColor: '#901010' }}
            whileHover={{ filter: 'brightness(1.3)' }} whileTap={{ scale: 0.88 }}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => { e.stopPropagation(); playWindowClose(); closeWindow(id); }}
            aria-label={`Close ${win.title}`}
          >
            <span aria-hidden="true">✕</span>
          </motion.button>
        </div>
      </div>

      {/* ── Menu Bar ── */}
      <div
        ref={menuBarRef}
        className="h-[26px] bg-[#ece9d8] border-b border-[#aaa] flex items-center px-1 flex-shrink-0 relative z-[205]"
      >
        {menuItems.map((item) => {
          const isOpen = menuOpen === item;
          const entries: WindowMenuEntry[] = menus?.[item] ?? menuDropdowns[item] ?? [];
          return (
            <div key={item} className="relative">
              <motion.span
                className={`px-2 py-0.5 text-[13px] cursor-pointer rounded-sm inline-block select-none ${
                  isOpen ? 'bg-[#316ac5] text-white' : ''
                }`}
                whileHover={{ backgroundColor: '#316ac5', color: '#fff' }}
                onClick={(e) => { e.stopPropagation(); setMenuOpen(isOpen ? null : item); }}
              >
                {item}
              </motion.span>

              <AnimatePresence>
                {isOpen && entries.length > 0 && (
                  <motion.div
                    className="absolute left-0 top-[26px] min-w-[170px]"
                    style={{
                      background: '#ece9d8',
                      border: '1px solid #888',
                      boxShadow: '3px 3px 10px rgba(0,0,0,0.45)',
                      fontFamily: 'Tahoma, sans-serif',
                      zIndex: 9999,
                    }}
                    initial={{ opacity: 0, scaleY: 0.85, originY: 0 }}
                    animate={{ opacity: 1, scaleY: 1 }}
                    exit={{    opacity: 0, scaleY: 0.85 }}
                    transition={{ duration: 0.1 }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    {entries.map((entry, idx) =>
                      entry === '---' ? (
                        <div key={idx} className="h-px bg-[#b0ada0] mx-1 my-0.5" />
                      ) : (
                        <div
                          key={idx}
                          className={`px-4 py-[3px] text-[13px] whitespace-nowrap flex items-center justify-between gap-6 ${
                            entry.disabled
                              ? 'text-[#aaa] cursor-default'
                              : 'cursor-pointer hover:bg-[#316ac5] hover:text-white'
                          }`}
                          onClick={() => { if (!entry.disabled) { playClick(); entry.action?.(); setMenuOpen(null); } }}
                        >
                          <span>{entry.label}</span>
                          {entry.shortcut && <span className="text-[12px] opacity-60 ml-4">{entry.shortcut}</span>}
                        </div>
                      )
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>

      {/* ── Toolbar (optional) ── */}
      {toolbar}

      {/* ── Content ── */}
      <div className={`flex-1 min-h-0 relative${noPadding ? ' overflow-hidden' : ' overflow-y-auto overflow-x-hidden p-2.5'}`}>
        <ErrorBoundary>
          {children}
        </ErrorBoundary>
      </div>

      {/* ── Status Bar ── */}
      {statusText && (
        <div className="h-[24px] bg-[#ece9d8] border-t border-[#aaa] flex items-center px-2 text-[12px] text-[#444] gap-2 flex-shrink-0">
          {statusText.split('|').map((part, idx) => (
            <span key={idx} className={idx > 0 ? 'border-l border-[#aaa] pl-2' : ''}>
              {part.trim()}
            </span>
          ))}
        </div>
      )}

      {transformMode && (
        <div
          className="absolute bottom-[30px] left-1/2 -translate-x-1/2 z-[300] px-3 py-1 text-[12px] whitespace-nowrap"
          style={{
            background: '#ffffe1',
            border: '1px solid #888',
            boxShadow: '2px 2px 8px rgba(0,0,0,0.35)',
            fontFamily: 'Tahoma, sans-serif',
          }}
        >
          {transformMode === 'move' ? 'Move' : 'Size'}: arrow keys move·resize (Shift = larger step) — Enter to finish
        </div>
      )}

      {/* ── System Menu ── */}
      <AnimatePresence>
        {sysMenu && (
          <>
            <div
              className="fixed inset-0 z-[200]"
              onClick={() => setSysMenu(null)}
              onContextMenu={(e) => { e.preventDefault(); setSysMenu(null); }}
            />
            <motion.div
              className="fixed z-[201] min-w-[160px]"
              style={{
                left: Math.min(sysMenu.x, (typeof window !== 'undefined' ? window.innerWidth : 800) - 168),
                top:  Math.min(sysMenu.y, (typeof window !== 'undefined' ? window.innerHeight : 600) - sysMenuItems.length * 24 - 8),
                background: '#ece9d8',
                border: '1px solid #888',
                boxShadow: '3px 3px 10px rgba(0,0,0,0.45)',
                fontFamily: 'Tahoma, sans-serif',
              }}
              initial={{ opacity: 0, scale: 0.92, y: -4 }}
              animate={{ opacity: 1, scale: 1,    y: 0 }}
              exit={{    opacity: 0, scale: 0.92, y: -4 }}
              transition={{ duration: 0.1 }}
            >
              {sysMenuItems.map((item, i) =>
                item.label.startsWith('─') ? (
                  <div key={i} className="h-px bg-[#b0ada0] mx-1 my-0.5" />
                ) : (
                  <div
                    key={i}
                    className={`px-4 py-[3px] text-[13px] cursor-pointer ${
                      item.disabled ? 'text-[#aaa]' : 'hover:bg-[#316ac5] hover:text-white'
                    }`}
                    onClick={(e) => { e.stopPropagation(); if (!item.disabled) item.action(); }}
                  >
                    {item.label}
                  </div>
                )
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ── Resize handles (not when maximized) ── */}
      {!win.isMaximized && (
        <>
          {/* Corners */}
          <div className="xp-resize-corner absolute top-0 left-0 w-3 h-3 cursor-nw-resize z-10" onMouseDown={(e) => handleResizeMouseDown(e, 'nw')} />
          <div className="xp-resize-corner absolute top-0 right-0 w-3 h-3 cursor-ne-resize z-10" onMouseDown={(e) => handleResizeMouseDown(e, 'ne')} />
          <div className="xp-resize-corner absolute bottom-0 left-0 w-3 h-3 cursor-sw-resize z-10" onMouseDown={(e) => handleResizeMouseDown(e, 'sw')} />
          {/* Bottom-right corner gripper */}
          <div
            className="xp-resize-corner absolute bottom-0 right-0 w-4 h-4 cursor-se-resize z-10 flex items-end justify-end pb-0.5 pr-0.5"
            onMouseDown={(e) => handleResizeMouseDown(e, 'se')}
          >
            <svg width="10" height="10" viewBox="0 0 10 10" className="opacity-40">
              <circle cx="8" cy="8" r="1.2" fill="#555"/>
              <circle cx="4.5" cy="8" r="1.2" fill="#555"/>
              <circle cx="8" cy="4.5" r="1.2" fill="#555"/>
            </svg>
          </div>
          {/* Edges */}
          <div className="xp-resize-edge-h absolute top-0 left-3 right-3 h-1 cursor-n-resize" onMouseDown={(e) => handleResizeMouseDown(e, 'n')} />
          <div className="xp-resize-edge-h absolute bottom-0 left-3 right-4 h-1 cursor-s-resize" onMouseDown={(e) => handleResizeMouseDown(e, 's')} />
          <div className="xp-resize-edge-v absolute left-0 top-3 bottom-3 w-1 cursor-w-resize" onMouseDown={(e) => handleResizeMouseDown(e, 'w')} />
          <div className="xp-resize-edge-v absolute right-0 top-3 bottom-3 w-1 cursor-e-resize" onMouseDown={(e) => handleResizeMouseDown(e, 'e')} />
        </>
      )}
    </motion.div>
  );
}
