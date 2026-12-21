'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useState, useEffect, useSyncExternalStore, useCallback, useRef } from 'react';
import { useWindows } from '@/context/WindowContext';
import { WindowId, WindowState } from '@/types';
import { ls, STORAGE_KEYS } from '@/utils/storage';
import { profile } from '@/data/portfolio';
import {
  getMuted,
  subscribeMute,
  setMuted,
  playLogoff,
  playShutdown,
  playLogoffConfirm,
  playShutdownConfirm,
} from '@/utils/sounds';
import GlitchText from './GlitchText';
import XPContextMenu, { type XPContextMenuItem } from './XPContextMenu';
import { showBalloon } from './BalloonNotification';
import RunDialog from './RunDialog';

interface TaskbarProps {
  onLogOff: () => void;
  onShutdown: () => void;
  onRestart: () => void;
}

interface StartMenuItem {
  id: WindowId;
  icon: string;
  label: string;
  category: 'Portfolio' | 'Accessories' | 'System';
  keywords?: string;
}

const START_MENU_ITEMS: StartMenuItem[] = [
  { id: 'about',        icon: '🖥️', label: 'My Portfolio',      category: 'Portfolio', keywords: 'about me system properties' },
  { id: 'experience',   icon: '📁', label: 'My Experience',     category: 'Portfolio', keywords: 'work history job career' },
  { id: 'skills',       icon: '⚙️', label: 'My Skills',         category: 'Portfolio', keywords: 'tech stack abilities' },
  { id: 'education',    icon: '🎓', label: 'Education',         category: 'Portfolio', keywords: 'academic degree college' },
  { id: 'projects',     icon: '📂', label: 'My Projects',       category: 'Portfolio', keywords: 'my documents portfolio work' },
  { id: 'contact',      icon: '✉️', label: 'Contact Me',        category: 'Portfolio', keywords: 'email message hire' },
  { id: 'quiz',         icon: '🇩🇪', label: 'Deutsch Quiz',     category: 'Portfolio', keywords: 'german language game' },
  { id: 'radar',        icon: '📊', label: 'Skill Radar',       category: 'Portfolio', keywords: 'stats chart' },
  { id: 'timeline',     icon: '📅', label: 'Career Timeline',   category: 'Portfolio', keywords: 'history log' },
  { id: 'certs',        icon: '🏆', label: 'Credentials',       category: 'Portfolio', keywords: 'certificates awards' },
  { id: 'ratecard',     icon: '💼', label: 'Services',          category: 'Portfolio', keywords: 'rates pricing freelance' },
  { id: 'snippets',     icon: '📝', label: 'Code Snippets',     category: 'Portfolio', keywords: 'code examples' },
  { id: 'shortcuts',    icon: '⌨️', label: 'Shortcuts',         category: 'Portfolio', keywords: 'keyboard help' },
  { id: 'notepad',      icon: '🗒️', label: 'Notepad',           category: 'Accessories', keywords: 'text editor notes' },
  { id: 'paint',        icon: '🎨', label: 'Paint',             category: 'Accessories', keywords: 'draw canvas mspaint' },
  { id: 'calculator',   icon: '🔢', label: 'Calculator',        category: 'Accessories', keywords: 'calc math' },
  { id: 'minesweeper',  icon: '💣', label: 'Minesweeper',       category: 'Accessories', keywords: 'game winmine' },
  { id: 'mediaplayer',  icon: '▶️', label: 'Media Player',      category: 'Accessories', keywords: 'music wmplayer' },
  { id: 'terminal',     icon: '💻', label: 'Command Prompt',    category: 'System', keywords: 'cmd terminal console' },
  { id: 'taskmanager',  icon: '📋', label: 'Task Manager',      category: 'System', keywords: 'process taskmgr' },
  { id: 'controlpanel', icon: '⚙️', label: 'Control Panel',     category: 'System', keywords: 'settings display sound' },
  { id: 'mycomputer',   icon: '💻', label: 'My Computer',       category: 'System', keywords: 'explorer files' },
  { id: 'ie',           icon: '🌐', label: 'Internet Explorer', category: 'System', keywords: 'browser internet web' },
];

const PINNED_IDS: WindowId[] = ['about', 'projects', 'terminal', 'ie', 'notepad', 'mediaplayer'];

const CATEGORY_ORDER: StartMenuItem['category'][] = ['Portfolio', 'Accessories', 'System'];

const GROUP_CATEGORY: Record<WindowId, string> = {
  about: 'Portfolio', experience: 'Portfolio', skills: 'Portfolio', education: 'Portfolio',
  projects: 'Portfolio', contact: 'Portfolio', quiz: 'Portfolio', radar: 'Portfolio',
  timeline: 'Portfolio', certs: 'Portfolio', ratecard: 'Portfolio', snippets: 'Portfolio',
  shortcuts: 'Portfolio',
  notepad: 'Accessories', paint: 'Accessories', calculator: 'Accessories',
  minesweeper: 'Accessories', mediaplayer: 'Accessories',
  terminal: 'System', taskmanager: 'System', controlpanel: 'System', mycomputer: 'System', ie: 'System',
};

const GROUP_ICON: Record<string, string> = {
  Portfolio: '📁',
  Accessories: '🧰',
  System: '🖥️',
};

type TaskbarMenu =
  | { type: 'taskbar'; x: number; y: number }
  | { type: 'window'; id: WindowId; x: number; y: number }
  | { type: 'group'; key: string; ids: WindowId[]; x: number; y: number }
  | { type: 'start'; x: number; y: number };

type PowerDialog = 'logoff' | 'shutdown' | null;

export default function Taskbar({ onLogOff, onShutdown, onRestart }: TaskbarProps) {
  const {
    windows,
    openWindow,
    focusWindow,
    minimizeWindow,
    maximizeWindow,
    restoreWindow,
    closeWindow,
    toggleShowDesktop,
    resizePositionWindow,
  } = useWindows();
  const [time, setTime]     = useState('');
  const [date, setDate]     = useState('');
  const [startOpen, setStartOpen] = useState(false);
  const [showAllPrograms, setShowAllPrograms] = useState(false);
  const [powerDialog, setPowerDialog] = useState<PowerDialog>(null);
  const muted = useSyncExternalStore(subscribeMute, getMuted, () => false);
  const [taskbarMenu, setTaskbarMenu] = useState<TaskbarMenu | null>(null);
  const [startSearch, setStartSearch] = useState('');
  const [runOpen, setRunOpen] = useState(false);
  const [recentIds, setRecentIds] = useState<WindowId[]>([]);
  const [groupSimilar, setGroupSimilar] = useState(() => ls.get<boolean>(STORAGE_KEYS.TASKBAR_GROUP, false));
  const [weather, setWeather] = useState<{ temp: number | null; icon: string; label: string } | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  // Fetch Pokhara weather once on mount
  useEffect(() => {
    fetch('/api/weather')
      .then((r) => r.json())
      .then((d) => setWeather({ temp: d.temp, icon: d.icon, label: d.label }))
      .catch(() => {}); // silent fail — weather is non-critical
  }, []);

  const syncRecent = useCallback(() => {
    const stored = ls.get<WindowId[]>(STORAGE_KEYS.RECENT_APPS, []);
    const valid = new Set(START_MENU_ITEMS.map((i) => i.id));
    setRecentIds(
      (Array.isArray(stored) ? stored : []).filter((id): id is WindowId => valid.has(id)).slice(0, 5),
    );
  }, []);

  useEffect(() => {
    window.addEventListener('xp:recent-apps', syncRecent);
    return () => window.removeEventListener('xp:recent-apps', syncRecent);
  }, [syncRecent]);

  const toggleMute = () => {
    setMuted(!muted);
  };

  // Ctrl+Esc toggles the Start Menu, Esc closes menus/dialogs (matching Windows conventions)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === 'Escape') {
        e.preventDefault();
        setStartOpen((open) => !open);
      } else if (e.key === 'Escape') {
        setStartOpen(false);
        setTaskbarMenu(null);
        setPowerDialog(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const update = () => {
      const now  = new Date();
      let h      = now.getHours();
      const m    = now.getMinutes();
      const ampm = h >= 12 ? 'PM' : 'AM';
      h = h % 12 || 12;
      const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
      setTime(`${h}:${m < 10 ? '0' + m : m} ${ampm}`);
      setDate(`${months[now.getMonth()]} ${now.getDate()}`);
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, []);

  const openWindowsList = windows.filter((w) => w.isOpen);

  // Active = highest zIndex among visible (non-minimized) windows
  const maxZ     = Math.max(...windows.filter((w) => w.isOpen && !w.isMinimized).map((w) => w.zIndex), 0);
  const activeId = windows.find((w) => w.isOpen && !w.isMinimized && w.zIndex === maxZ)?.id ?? null;

  // Taskbar button click: toggle minimize / restore+focus
  const handleTaskbarClick = (id: WindowId) => {
    const win = windows.find((w) => w.id === id);
    if (!win) return;
    if (win.isMinimized) {
      focusWindow(id);
    } else if (id === activeId) {
      minimizeWindow(id);
    } else {
      focusWindow(id);
    }
  };

  const closeStart = () => {
    setStartOpen(false);
    setStartSearch('');
    setShowAllPrograms(false);
  };

  const openFromStart = (id: WindowId) => {
    openWindow(id);
    closeStart();
  };

  const focusStartSearch = () => {
    setShowAllPrograms(false);
    requestAnimationFrame(() => searchRef.current?.focus());
  };

  const startItemById = useCallback((id: WindowId) => START_MENU_ITEMS.find((item) => item.id === id), []);

  const query = startSearch.trim().toLowerCase();
  const filteredMenuItems = query
    ? START_MENU_ITEMS.filter((item) =>
        item.label.toLowerCase().includes(query)
        || item.keywords?.includes(query),
      )
    : START_MENU_ITEMS;

  const pinnedItems = PINNED_IDS
    .map((id) => startItemById(id))
    .filter((item): item is StartMenuItem => Boolean(item));

  const recentItems = recentIds
    .map((id) => startItemById(id))
    .filter((item): item is StartMenuItem => Boolean(item));

  // ── Taskbar grouping ───────────────────────────────────────────────────────
  const groupedWindows = (() => {
    if (!groupSimilar) {
      return openWindowsList.map((w) => ({
        key: w.id,
        label: w.title.split('—')[0].trim(),
        icon: w.icon,
        items: [w],
      }));
    }
    const map = new Map<string, WindowState[]>();
    openWindowsList.forEach((w) => {
      const cat = GROUP_CATEGORY[w.id];
      const list = map.get(cat) ?? [];
      list.push(w);
      map.set(cat, list);
    });
    return [...map.entries()].map(([cat, items]) => ({
      key: items.length > 1 ? `group-${cat}` : items[0].id,
      label: items.length > 1 ? cat : items[0].title.split('—')[0].trim(),
      icon: items.length > 1 ? GROUP_ICON[cat] ?? '📁' : items[0].icon,
      items,
    }));
  })();

  // ── Window arrangement (taskbar context menu) ─────────────────────────────
  const visibleWindows = windows.filter((w) => w.isOpen && !w.isMinimized);

  const cascadeWindows = () => {
    if (visibleWindows.length === 0) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight - 40;
    const width = Math.min(540, Math.max(320, vw - 140));
    const height = Math.min(380, Math.max(240, vh - 140));
    visibleWindows.forEach((win, i) => {
      if (win.isMaximized) restoreWindow(win.id);
      const x = Math.max(0, Math.min(20 + i * 26, vw - width));
      const y = Math.max(0, Math.min(12 + i * 26, vh - height));
      resizePositionWindow(win.id, { x, y }, { width, height });
      focusWindow(win.id);
    });
  };

  const tileWindows = (direction: 'horizontal' | 'vertical') => {
    if (visibleWindows.length === 0) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight - 40;
    const count = visibleWindows.length;
    visibleWindows.forEach((win, i) => {
      if (win.isMaximized) restoreWindow(win.id);
      if (direction === 'vertical') {
        const w = Math.floor(vw / count);
        resizePositionWindow(win.id, { x: i * w, y: 0 }, { width: w, height: vh });
      } else {
        const h = Math.floor(vh / count);
        resizePositionWindow(win.id, { x: 0, y: i * h }, { width: vw, height: h });
      }
    });
  };

  const toggleGroupSimilar = () => {
    setGroupSimilar((prev) => {
      const next = !prev;
      ls.set(STORAGE_KEYS.TASKBAR_GROUP, next);
      return next;
    });
  };

  const requestPower = (mode: Exclude<PowerDialog, null>) => {
    setStartOpen(false);
    if (mode === 'logoff') playLogoff();
    else playShutdown();
    setPowerDialog(mode);
  };

  const runCommand = (id: WindowId) => {
    openWindow(id);
  };

  // ── Context menu definitions ───────────────────────────────────────────────
  const taskbarMenuItems: XPContextMenuItem[] = [
    { icon: '🗂️', label: 'Cascade Windows', disabled: visibleWindows.length === 0, action: cascadeWindows },
    { icon: '⬌', label: 'Tile Windows Horizontally', disabled: visibleWindows.length === 0, action: () => tileWindows('horizontal') },
    { icon: '⬍', label: 'Tile Windows Vertically', disabled: visibleWindows.length === 0, action: () => tileWindows('vertical') },
    { icon: '🖥️', label: 'Show Desktop', action: toggleShowDesktop },
    { separator: true },
    { icon: '🚀', label: 'Task Manager', action: () => openWindow('taskmanager') },
    { separator: true },
    { label: 'Group Similar Taskbar Buttons', checked: groupSimilar, action: toggleGroupSimilar },
    { separator: true },
    { icon: '🎨', label: 'Properties', action: () => openWindow('controlpanel') },
  ];

  const startMenuItems: XPContextMenuItem[] = [
    { icon: '📂', label: 'Open', action: () => { setTaskbarMenu(null); setStartOpen(true); } },
    { icon: '🧭', label: 'Explore', action: () => { setTaskbarMenu(null); openWindow('mycomputer'); } },
    { icon: '🔍', label: 'Search…', action: () => { setTaskbarMenu(null); setStartOpen(true); setTimeout(() => searchRef.current?.focus(), 60); } },
    { separator: true },
    { label: 'Group Similar Taskbar Buttons', checked: groupSimilar, action: () => { toggleGroupSimilar(); setTaskbarMenu(null); } },
    { separator: true },
    { icon: '🎨', label: 'Properties', action: () => { setTaskbarMenu(null); openWindow('controlpanel'); } },
  ];

  const initials = profile.name
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const currentMenuWindow = taskbarMenu?.type === 'window'
    ? windows.find((w) => w.id === taskbarMenu.id)
    : null;

  const windowMenuItems: XPContextMenuItem[] = currentMenuWindow
    ? [
        { label: 'Restore', disabled: !currentMenuWindow.isMinimized && !currentMenuWindow.isMaximized, action: () => restoreWindow(currentMenuWindow.id) },
        { label: 'Minimize', disabled: currentMenuWindow.isMinimized, action: () => minimizeWindow(currentMenuWindow.id) },
        { label: 'Maximize', disabled: currentMenuWindow.isMaximized, action: () => maximizeWindow(currentMenuWindow.id) },
        { separator: true },
        { label: 'Close', shortcut: 'Alt+F4', action: () => closeWindow(currentMenuWindow.id) },
      ]
    : [];

  const groupMenuItems: XPContextMenuItem[] = taskbarMenu?.type === 'group'
    ? [
        ...taskbarMenu.ids.map<XPContextMenuItem>((id) => {
          const win = windows.find((w) => w.id === id);
          return {
            icon: win?.icon,
            label: win?.title.split('—')[0].trim() || id,
            action: () => focusWindow(id),
          };
        }),
        { separator: true },
        {
          icon: '➖',
          label: 'Minimize Group',
          action: () => taskbarMenu.ids.forEach((id) => minimizeWindow(id)),
        },
        {
          icon: '❌',
          label: 'Close Group',
          danger: true,
          action: () => taskbarMenu.ids.forEach((id) => closeWindow(id)),
        },
      ]
    : [];

  return (
    <>
      {/* ── Run dialog ── */}
      {runOpen && (
        <RunDialog
          onClose={() => setRunOpen(false)}
          onRun={runCommand}
        />
      )}

      {/* ── Log Off / Turn Off Computer dialog ── */}
      <AnimatePresence>
        {powerDialog && (
          <motion.div
            className="absolute inset-0 z-[100] flex items-center justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            style={{ backdropFilter: 'blur(6px)', background: 'rgba(0,0,0,0.55)' }}
          >
            {[...Array(12)].map((_, i) => (
              <motion.div
                key={i}
                className="absolute rounded-full pointer-events-none"
                style={{
                  width:  8 + (i % 4) * 6,
                  height: 8 + (i % 4) * 6,
                  background: powerDialog === 'logoff' ? `rgba(49,106,197,${0.15 + (i % 3) * 0.12})` : `rgba(180,20,20,${0.15 + (i % 3) * 0.12})`,
                  left: `${10 + (i * 7) % 80}%`,
                  top:  `${15 + (i * 11) % 70}%`,
                }}
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: [0, 1.2, 1], opacity: [0, 0.8, 0.4], y: [0, -20 - i * 3] }}
                transition={{ delay: i * 0.07, duration: 1.2, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' }}
              />
            ))}

            <motion.div
              key={powerDialog}
              role="dialog"
              aria-label={powerDialog === 'logoff' ? 'Log Off Windows' : 'Turn Off Computer'}
              className="w-[calc(100vw-2rem)] max-w-[420px] overflow-hidden relative"
              style={{
                background: powerDialog === 'logoff'
                  ? 'linear-gradient(160deg, #e8f0ff 0%, #dde4f0 60%, #c8d8f5 100%)'
                  : 'linear-gradient(160deg, #fff0f0 0%, #f5dede 60%, #edd8d8 100%)',
                border: `2px solid ${powerDialog === 'logoff' ? '#0a246a' : '#8b0000'}`,
                boxShadow: powerDialog === 'logoff'
                  ? '0 0 0 1px #316ac5, 0 8px 40px rgba(10,36,106,0.55), 0 2px 8px rgba(0,0,0,0.3)'
                  : '0 0 0 1px #c62828, 0 8px 40px rgba(139,0,0,0.55), 0 2px 8px rgba(0,0,0,0.3)',
              }}
              initial={{ scale: 0.7, opacity: 0, y: -40 }}
              animate={{ scale: 1,   opacity: 1, y: 0 }}
              exit={{    scale: 0.7, opacity: 0, y: 40 }}
              transition={{ type: 'spring', stiffness: 340, damping: 24 }}
            >
              <motion.div
                className="absolute top-0 left-0 right-0 h-[3px] pointer-events-none"
                style={{
                  background: powerDialog === 'logoff'
                    ? 'linear-gradient(90deg, #1244a8, #42a5f5, #1244a8)'
                    : 'linear-gradient(90deg, #8b0000, #ef5350, #8b0000)',
                  backgroundSize: '200% 100%',
                }}
                animate={{ backgroundPosition: ['0% 0%', '100% 0%', '0% 0%'] }}
                transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
              />

              <div
                className="h-[30px] flex items-center gap-2 px-3"
                style={{
                  background: powerDialog === 'logoff'
                    ? 'linear-gradient(180deg, #3a7fd4 0%, #1244a8 60%, #0a246a 100%)'
                    : 'linear-gradient(180deg, #e05252 0%, #b71c1c 60%, #8b0000 100%)',
                }}
              >
                <div className="flex flex-wrap w-3 h-3 gap-[1px]">
                  <div className="rounded-[1px] bg-red-300   w-[5px] h-[5px]" />
                  <div className="rounded-[1px] bg-green-300 w-[5px] h-[5px]" />
                  <div className="rounded-[1px] bg-blue-300  w-[5px] h-[5px]" />
                  <div className="rounded-[1px] bg-yellow-200 w-[5px] h-[5px]" />
                </div>
                <GlitchText
                  text={powerDialog === 'logoff' ? 'Log Off Windows' : 'Turn Off Computer'}
                  duration={900}
                  className="text-white text-[13px] font-bold tracking-wide"
                />
              </div>

              <div className="px-6 py-6">
                <div className="flex items-center gap-4 mb-5">
                  <motion.div
                    initial={{ scale: 0, rotate: -20 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ delay: 0.15, type: 'spring', stiffness: 300, damping: 18 }}
                    className="relative flex-shrink-0"
                  >
                    <motion.div
                      className="absolute inset-0 rounded-full"
                      style={{
                        background: powerDialog === 'logoff' ? 'rgba(49,106,197,0.25)' : 'rgba(198,40,40,0.25)',
                        filter: 'blur(8px)',
                      }}
                      animate={{ scale: [1, 1.4, 1], opacity: [0.6, 1, 0.6] }}
                      transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                    />
                    <span className="text-[48px] leading-none relative z-10">
                      {powerDialog === 'logoff' ? '🔒' : '⚡'}
                    </span>
                  </motion.div>

                  <div>
                    <motion.p
                      className="text-[15px] font-bold mb-1"
                      style={{ color: powerDialog === 'logoff' ? '#0a246a' : '#7f0000' }}
                    >
                      {powerDialog === 'logoff' ? 'Log Off Windows' : 'Turn Off Computer'}
                    </motion.p>
                    <motion.p className="text-[13px] text-[#444] leading-relaxed">
                      {powerDialog === 'logoff'
                        ? 'Are you sure you want to log off? Unsaved changes in open windows will be lost.'
                        : 'What do you want the computer to do?'}
                    </motion.p>
                  </div>
                </div>

                <div
                  className="h-px mb-5"
                  style={{ background: powerDialog === 'logoff' ? 'linear-gradient(90deg, transparent, #316ac5, transparent)' : 'linear-gradient(90deg, transparent, #c62828, transparent)' }}
                />

                {powerDialog === 'logoff' ? (
                  <div className="flex justify-center gap-3">
                    <button
                      className="px-6 py-2 text-[13px] border cursor-pointer font-bold text-white"
                      style={{
                        background: 'linear-gradient(180deg, #3a7fd4 0%, #1244a8 100%)',
                        borderColor: '#0a246a',
                        minWidth: 100,
                      }}
                      onClick={() => {
                        playLogoffConfirm();
                        setPowerDialog(null);
                        onLogOff();
                      }}
                    >
                      🔒 Log Off
                    </button>
                    <button
                      className="px-6 py-2 text-[13px] border border-[#888] cursor-pointer text-[#333]"
                      style={{ background: 'linear-gradient(180deg, #ece9d8 0%, #d4d0c8 100%)', minWidth: 100 }}
                      onClick={() => setPowerDialog(null)}
                      autoFocus
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-wrap justify-center gap-3">
                    <button
                      className="px-4 py-2 text-[13px] border cursor-pointer text-white"
                      style={{
                        background: 'linear-gradient(180deg, #f0a030 0%, #c97a10 100%)',
                        borderColor: '#8a5200',
                        minWidth: 92,
                      }}
                      onClick={() => {
                        setPowerDialog(null);
                        window.dispatchEvent(new Event('xp:screensaver-start'));
                      }}
                    >
                      🌙 Stand By
                    </button>
                    <button
                      className="px-4 py-2 text-[13px] border cursor-pointer font-bold text-white"
                      style={{
                        background: 'linear-gradient(180deg, #e05252 0%, #b71c1c 100%)',
                        borderColor: '#8b0000',
                        minWidth: 92,
                      }}
                      onClick={() => {
                        playShutdownConfirm();
                        setPowerDialog(null);
                        onShutdown();
                      }}
                    >
                      ⚡ Turn Off
                    </button>
                    <button
                      className="px-4 py-2 text-[13px] border cursor-pointer font-bold text-white"
                      style={{
                        background: 'linear-gradient(180deg, #3a7fd4 0%, #1244a8 100%)',
                        borderColor: '#0a246a',
                        minWidth: 92,
                      }}
                      onClick={() => {
                        playShutdownConfirm();
                        setPowerDialog(null);
                        onRestart();
                      }}
                    >
                      🔄 Restart
                    </button>
                    <button
                      className="px-4 py-2 text-[13px] border border-[#888] cursor-pointer text-[#333]"
                      style={{ background: 'linear-gradient(180deg, #ece9d8 0%, #d4d0c8 100%)', minWidth: 92 }}
                      onClick={() => setPowerDialog(null)}
                      autoFocus
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Start Menu ── */}
      <AnimatePresence>
        {startOpen && (
          <>
            <motion.div
              className="absolute inset-0 z-[48]"
              onClick={closeStart}
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            />
            <motion.div
              className="absolute left-0 z-[49] rounded-t-lg overflow-hidden flex flex-col"
              style={{ bottom: 'calc(36px + env(safe-area-inset-bottom, 0px))', background: '#ece9d8', border: '2px solid #0a246a', boxShadow: '4px -4px 18px rgba(0,0,0,0.5)', width: 'min(320px, 100vw)', maxHeight: 'calc(100dvh - 40px)' }}
              initial={{ y: 20, opacity: 0, scaleY: 0.8 }}
              animate={{ y: 0,  opacity: 1, scaleY: 1   }}
              exit={{    y: 20, opacity: 0, scaleY: 0.8 }}
              transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            >
              {/* Header */}
              <div className="flex items-center gap-3 px-3 py-2.5"
                style={{ background: 'linear-gradient(180deg, #2c6fca 0%, #1244a8 100%)' }}>
                <div className="w-10 h-10 rounded-full border-2 border-white flex items-center justify-center text-white font-bold flex-shrink-0 text-[13px]"
                  style={{ background: 'linear-gradient(135deg, #f90, #ff6600)' }}>
                  {initials}
                </div>
                <div className="min-w-0">
                  <div className="text-white font-bold text-[13px] truncate">{profile.name}</div>
                  <div className="text-blue-200 text-[12px] truncate">{profile.role}</div>
                </div>
              </div>
              <div className="h-[2px] bg-gradient-to-r from-orange-400 via-orange-300 to-transparent" />

              {/* Search bar */}
              <div className="px-2 py-1.5 border-b border-[#c0bdb0]" style={{ background: '#dde4f0' }}>
                <div className="flex items-center gap-1 bg-white border border-[#999] px-2 py-0.5">
                  <span className="text-[12px] text-[#888]">🔍</span>
                  <input
                    ref={searchRef}
                    type="text"
                    placeholder="Search apps..."
                    value={startSearch}
                    onChange={(e) => { setStartSearch(e.target.value); setShowAllPrograms(false); }}
                    className="flex-1 text-[12px] outline-none bg-transparent"
                    autoComplete="off"
                    aria-label="Search start menu"
                  />
                  {startSearch && (
                    <button onClick={() => setStartSearch('')} className="text-[12px] text-[#888] hover:text-black" aria-label="Clear search">✕</button>
                  )}
                </div>
              </div>

              {/* Left / Right panels */}
              <div className="flex flex-1 overflow-hidden min-h-0">
                {/* Left panel */}
                <div className="flex-1 border-r border-[#c0bdb0] py-1 overflow-y-auto max-h-[340px]">
                  {query ? (
                    <>
                      <div className="text-[12px] font-bold uppercase px-3 py-1 text-[#555]">
                        Results ({filteredMenuItems.length})
                      </div>
                      {filteredMenuItems.length === 0 && (
                        <div className="px-3 py-2 text-[12px] text-[#888] italic">No apps found</div>
                      )}
                      {filteredMenuItems.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center gap-3 px-3 py-1.5 cursor-pointer text-[13px] hover:bg-[#316ac5] hover:text-white transition-colors"
                          onClick={() => openFromStart(item.id)}
                        >
                          <span className="text-base w-5 text-center">{item.icon}</span>
                          <span>{item.label}</span>
                        </div>
                      ))}
                    </>
                  ) : showAllPrograms ? (
                    <>
                      <div className="flex items-center gap-2 px-2 py-1 border-b border-[#d4d0c8] mb-1">
                        <button
                          className="text-[12px] text-[#0a246a] hover:underline cursor-pointer"
                          onClick={() => setShowAllPrograms(false)}
                        >
                          ◀ Back
                        </button>
                        <span className="text-[12px] font-bold text-[#555]">All Programs</span>
                      </div>
                      {CATEGORY_ORDER.map((cat) => {
                        const items = START_MENU_ITEMS.filter((i) => i.category === cat);
                        return (
                          <div key={cat} className="mb-1">
                            <div className="flex items-center gap-1.5 text-[12px] font-bold uppercase px-3 py-1 text-[#555]">
                              <span>{GROUP_ICON[cat]}</span><span>{cat}</span>
                            </div>
                            {items.map((item) => (
                              <div
                                key={item.id}
                                className="flex items-center gap-3 px-4 py-1.5 cursor-pointer text-[13px] hover:bg-[#316ac5] hover:text-white transition-colors"
                                onClick={() => openFromStart(item.id)}
                              >
                                <span className="text-base w-5 text-center">{item.icon}</span>
                                <span>{item.label}</span>
                              </div>
                            ))}
                          </div>
                        );
                      })}
                    </>
                  ) : (
                    <>
                      {recentItems.length > 0 && (
                        <>
                          <div className="text-[12px] font-bold uppercase px-3 py-1 text-[#555]">Recent</div>
                          {recentItems.map((item) => (
                            <div
                              key={`recent-${item.id}`}
                              className="flex items-center gap-3 px-3 py-1.5 cursor-pointer text-[13px] hover:bg-[#316ac5] hover:text-white transition-colors"
                              onClick={() => openFromStart(item.id)}
                            >
                              <span className="text-base w-5 text-center">{item.icon}</span>
                              <span className="truncate">{item.label}</span>
                            </div>
                          ))}
                          <div className="h-px bg-[#d4d0c8] mx-2 my-1" />
                        </>
                      )}
                      <div className="text-[12px] font-bold uppercase px-3 py-1 text-[#555]">Pinned</div>
                      {pinnedItems.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center gap-3 px-3 py-1.5 cursor-pointer text-[13px] hover:bg-[#316ac5] hover:text-white transition-colors"
                          onClick={() => openFromStart(item.id)}
                        >
                          <span className="text-base w-5 text-center">{item.icon}</span>
                          <span className="truncate">{item.label}</span>
                        </div>
                      ))}
                    </>
                  )}
                </div>

                {/* Right - system places */}
                <div className="w-[124px] py-1 bg-[#dde4f0] flex-shrink-0">
                  <div className="text-[12px] font-bold uppercase px-2 py-1 text-[#555]">System</div>
                  <div
                    className="px-2 py-1.5 text-[12px] cursor-pointer hover:bg-[#316ac5] hover:text-white transition-colors truncate"
                    onClick={() => openFromStart('projects')}
                  >
                    📁 My Documents
                  </div>
                  <div
                    className="px-2 py-1.5 text-[12px] cursor-pointer hover:bg-[#316ac5] hover:text-white transition-colors truncate"
                    onClick={() => openFromStart('mycomputer')}
                  >
                    💻 My Computer
                  </div>
                  <div
                    className="px-2 py-1.5 text-[12px] cursor-pointer hover:bg-[#316ac5] hover:text-white transition-colors truncate"
                    onClick={() => openFromStart('controlpanel')}
                  >
                    ⚙️ Control Panel
                  </div>
                  <div
                    className="px-2 py-1.5 text-[12px] cursor-pointer hover:bg-[#316ac5] hover:text-white transition-colors truncate"
                    onClick={focusStartSearch}
                  >
                    🔍 Search
                  </div>
                  <div
                    className="px-2 py-1.5 text-[12px] cursor-pointer hover:bg-[#316ac5] hover:text-white transition-colors truncate"
                    onClick={() => { closeStart(); setRunOpen(true); }}
                  >
                    🏃 Run…
                  </div>
                  <div className="h-px bg-[#c0bdb0] mx-1 my-1" />
                  <a
                    href={profile.cvPath}
                    download="Nischal-Bhandari-CV.pdf"
                    className="flex items-center gap-1 px-2 py-1.5 text-[12px] cursor-pointer hover:bg-[#316ac5] hover:text-white transition-colors no-underline"
                    style={{ color: 'inherit' }}
                    onClick={closeStart}
                    aria-label="Download CV PDF"
                  >
                    📄 Download CV
                  </a>
                </div>
              </div>

              {/* Footer */}
              <div className="h-[2px] bg-gradient-to-r from-gray-400 to-transparent" />
              <div className="flex justify-between items-center px-3 py-1.5 text-[12px]"
                style={{ background: 'linear-gradient(180deg, #3b87d4 0%, #1a4a8d 100%)' }}>
                <button
                  className="text-blue-100 cursor-pointer hover:underline hover:text-white bg-transparent border-none p-0 text-[12px]"
                  onClick={() => {
                    if (query) setStartSearch('');
                    setShowAllPrograms((v) => !v);
                  }}
                >
                  {showAllPrograms ? '◀ Back' : '📄 All Programs ▶'}
                </button>
                <div className="flex gap-3">
                  <button
                    className="text-blue-100 cursor-pointer hover:text-white bg-transparent border-none p-0 text-[12px]"
                    onClick={() => requestPower('shutdown')}
                    title="Turn Off Computer"
                  >
                    🔴 Turn Off
                  </button>
                  <button
                    className="text-blue-100 cursor-pointer hover:text-white bg-transparent border-none p-0 text-[12px]"
                    onClick={() => requestPower('logoff')}
                    title="Log Off Windows"
                  >
                    🔒 Log Off
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ── Taskbar ── */}
      <motion.div
        className="absolute bottom-0 left-0 right-0 flex items-center z-[50] border-t border-[#4a84d8] xp-taskbar"
        style={{ background: 'linear-gradient(180deg, var(--tk-from) 0%, var(--tk-to) 100%)', minHeight: 36 }}
        initial={{ y: 36 }} animate={{ y: 0 }}
        transition={{ delay: 0.2, type: 'spring', stiffness: 120 }}
        onContextMenu={(e) => {
          if (e.target === e.currentTarget || (e.target as HTMLElement).closest('[data-taskbar-empty]')) {
            e.preventDefault();
            setTaskbarMenu({ type: 'taskbar', x: e.clientX, y: e.clientY });
          }
        }}
      >
        {/* START button */}
        <motion.div
          className="h-full flex items-center gap-1.5 px-4 cursor-pointer text-white text-xs font-bold rounded-r-2xl border-r border-green-900 flex-shrink-0"
          style={{
            background: startOpen
              ? 'linear-gradient(180deg, var(--st-active-from) 0%, var(--st-active-to) 100%)'
              : 'linear-gradient(180deg, var(--st-from) 0%, var(--st-to) 100%)',
            boxShadow: startOpen
              ? 'inset 2px 2px 4px rgba(0,0,0,0.5)'
              : 'inset 0 1px 2px rgba(255,255,255,0.3)',
          }}
          onClick={() => { setStartOpen(!startOpen); setShowAllPrograms(false); if (startOpen) setStartSearch(''); }}
          onContextMenu={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setTaskbarMenu({ type: 'start', x: e.clientX, y: e.clientY });
          }}
          whileHover={{ filter: 'brightness(1.15)' }}
          whileTap={{ filter: 'brightness(0.9)' }}
          role="button"
          aria-label="Start menu"
          aria-expanded={startOpen}
          aria-haspopup="menu"
        >
          <div className="flex flex-wrap w-3 h-3 gap-[1px] flex-shrink-0" aria-hidden="true">
            <div className="rounded-[1px] bg-red-400   w-[5px] h-[5px]" />
            <div className="rounded-[1px] bg-green-400 w-[5px] h-[5px]" />
            <div className="rounded-[1px] bg-blue-400  w-[5px] h-[5px]" />
            <div className="rounded-[1px] bg-yellow-300 w-[5px] h-[5px]" />
          </div>
          <span className="uppercase tracking-wider text-[13px]">START</span>
        </motion.div>

        {/* Separator */}
        <div className="h-5 w-px bg-white/20 mx-1 flex-shrink-0" />

        {/* Quick Launch */}
        <div className="flex items-center gap-0.5 flex-shrink-0 pr-1">
          <motion.button
            className="w-[26px] h-[26px] flex items-center justify-center rounded-sm cursor-pointer text-[14px]"
            style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.15)' }}
            title="Show Desktop (Ctrl+D)"
            aria-label="Show Desktop"
            onClick={toggleShowDesktop}
            onContextMenu={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setTaskbarMenu({ type: 'taskbar', x: e.clientX, y: e.clientY });
            }}
            whileHover={{ background: 'rgba(255,255,255,0.25)' }}
            whileTap={{ scale: 0.88 }}
          >
            🖥️
          </motion.button>
          <motion.button
            className="w-[26px] h-[26px] hidden sm:flex items-center justify-center rounded-sm cursor-pointer text-[14px]"
            style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.15)' }}
            title="Internet Explorer"
            aria-label="Launch Internet Explorer"
            onClick={() => openWindow('ie')}
            whileHover={{ background: 'rgba(255,255,255,0.25)' }}
            whileTap={{ scale: 0.88 }}
          >
            🌐
          </motion.button>
          <motion.button
            className="w-[26px] h-[26px] hidden sm:flex items-center justify-center rounded-sm cursor-pointer text-[14px]"
            style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.15)' }}
            title="Show Desktop"
            aria-label="Show Desktop shortcut"
            onClick={() => window.dispatchEvent(new Event('xp:screensaver-start'))}
            whileHover={{ background: 'rgba(255,255,255,0.25)' }}
            whileTap={{ scale: 0.88 }}
          >
            🌀
          </motion.button>
        </div>

        {/* Quick Launch separator */}
        <div className="h-5 w-px bg-white/20 mx-1 flex-shrink-0" />

        {/* Open window buttons */}
        <div
          className="flex gap-0.5 flex-1 overflow-hidden min-w-0 h-full items-center"
          data-taskbar-empty
          onContextMenu={(e) => {
            if (e.target === e.currentTarget) {
              e.preventDefault();
              setTaskbarMenu({ type: 'taskbar', x: e.clientX, y: e.clientY });
            }
          }}
          onClick={() => setTaskbarMenu(null)}
        >
          <AnimatePresence>
            {groupedWindows.map((group) => {
              const single = group.items.length === 1;
              const first = group.items[0];
              const isActive = group.items.some((w) => w.id === activeId && !w.isMinimized);
              const allMinimized = group.items.every((w) => w.isMinimized);
              return (
                <motion.button
                  key={group.key}
                  className="h-[28px] flex items-center gap-1 rounded-sm px-1.5 cursor-pointer text-white text-[12px] whitespace-nowrap max-w-[150px] min-w-[50px] overflow-hidden relative flex-shrink-0"
                  style={{
                    background: isActive
                      ? 'rgba(0,0,0,0.35)'
                      : allMinimized
                        ? 'rgba(0,0,0,0.15)'
                        : 'rgba(255,255,255,0.15)',
                    border: isActive ? '1px inset rgba(0,0,0,0.4)' : '1px solid rgba(255,255,255,0.2)',
                    boxShadow: isActive ? 'inset 1px 1px 3px rgba(0,0,0,0.4)' : 'none',
                  }}
                  title={!single ? `${group.items.length} windows` : first.title}
                  onClick={(e) => {
                    e.stopPropagation();
                    setTaskbarMenu(null);
                    if (single) {
                      handleTaskbarClick(first.id);
                    } else {
                      const rect = e.currentTarget.getBoundingClientRect();
                      setTaskbarMenu({
                        type: 'group',
                        key: group.key,
                        ids: group.items.map((w) => w.id),
                        x: rect.left,
                        y: rect.top - 8,
                      });
                    }
                  }}
                  onMouseDown={(e) => {
                    // Middle-click closes the window (or the whole group).
                    if (e.button === 1) {
                      e.preventDefault();
                      group.items.forEach((w) => closeWindow(w.id));
                    }
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (single) {
                      setTaskbarMenu({ type: 'window', id: first.id, x: e.clientX, y: e.clientY });
                    } else {
                      setTaskbarMenu({
                        type: 'group',
                        key: group.key,
                        ids: group.items.map((w) => w.id),
                        x: e.clientX,
                        y: e.clientY,
                      });
                    }
                  }}
                  initial={{ width: 0, opacity: 0 }}
                  animate={{ width: 'auto', opacity: 1 }}
                  exit={{ width: 0, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 25 }}
                  whileHover={{ backgroundColor: 'rgba(255,255,255,0.25)' }}
                >
                  <span className="flex-shrink-0">{group.icon}</span>
                  <span className="truncate text-[12px]">{group.label}</span>
                  {!single && (
                    <span className="ml-0.5 px-1 rounded-full bg-white/25 text-[12px] leading-[16px] flex-shrink-0">
                      {group.items.length}
                    </span>
                  )}
                </motion.button>
              );
            })}
          </AnimatePresence>
        </div>

        {/* System tray + clock */}
        <div className="flex items-center h-full flex-shrink-0">
          <div className="flex items-center gap-1.5 px-2 h-full border-l border-white/20"
            style={{ background: 'rgba(0,0,0,0.18)' }}>
            <button
              type="button"
              className="text-[13px] opacity-75 hover:opacity-100 cursor-pointer bg-transparent border-none p-0 leading-none"
              title="Local Area Connection"
              aria-label="Network status"
              onClick={() => showBalloon({
                icon: '📶',
                title: 'Local Area Connection',
                message: 'Connected at 100.0 Mbps · Pokhara, Nepal',
              })}
            >
              📶
            </button>
            {weather?.temp !== null && weather && (
              <button
                type="button"
                className="text-[12px] opacity-85 hover:opacity-100 cursor-pointer leading-none bg-transparent border-none p-0"
                title={`${weather.label} · Pokhara, Nepal`}
                aria-label={`Weather: ${weather.label}, ${weather.temp}°C`}
                onClick={() => showBalloon({
                  icon: weather.icon,
                  title: 'Weather · Pokhara',
                  message: `${weather.label}, ${weather.temp}°C outside.`,
                })}
              >
                {weather.icon} {weather.temp}°
              </button>
            )}
            <motion.button
              className="text-[13px] opacity-75 cursor-pointer bg-transparent border-none p-0 leading-none"
              title={muted ? 'Unmute sounds' : 'Mute sounds'}
              aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
              onClick={toggleMute}
              whileHover={{ opacity: 1 }}
              whileTap={{ scale: 0.85 }}
            >
              {muted ? '🔇' : '🔊'}
            </motion.button>
            <button
              type="button"
              className="text-[13px] opacity-75 hover:opacity-100 cursor-pointer bg-transparent border-none p-0 leading-none"
              title="Turn Off Computer"
              aria-label="Power"
              onClick={() => requestPower('shutdown')}
            >
              ⚡
            </button>
          </div>
          <button
            type="button"
            className="flex flex-col items-center justify-center px-3 h-full text-white text-[12px] leading-tight border-l border-white/20 cursor-default bg-transparent"
            style={{ background: 'rgba(0,0,0,0.12)', minWidth: 58 }}
            title={new Date().toLocaleDateString()}
            onClick={() => {
              const now = new Date();
              showBalloon({
                icon: '🕒',
                title: now.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
                message: now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }),
              });
            }}
          >
            <span className="font-bold">{time}</span>
            <span className="opacity-70">{date}</span>
          </button>
        </div>
      </motion.div>

      {/* ── Taskbar / window / group / start context menus ── */}
      {taskbarMenu && (
        <XPContextMenu
          key="taskbar-ctx"
          x={taskbarMenu.x}
          y={taskbarMenu.y}
          items={
            taskbarMenu.type === 'taskbar'
              ? taskbarMenuItems
              : taskbarMenu.type === 'start'
                ? startMenuItems
                : taskbarMenu.type === 'window'
                  ? windowMenuItems
                  : groupMenuItems
          }
          onClose={() => setTaskbarMenu(null)}
          zIndex={115}
        />
      )}
    </>
  );
}
