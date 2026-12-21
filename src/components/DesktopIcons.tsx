'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useState, useCallback, useRef, useMemo, useEffect, type PointerEvent as ReactPointerEvent } from 'react';
import { useWindows } from '@/context/WindowContext';
import { WindowId } from '@/types';
import XPDialog from './XPDialog';
import {
  DESKTOP_CELL,
  getCustomDesktopItems,
  getDesktopLayout,
  gridPosition,
  removeCustomDesktopItem,
  saveDesktopLayout,
  snapToGrid,
  type CustomDesktopItem,
  type DesktopLayout,
  type DesktopPoint,
  type DesktopSortMode,
} from '@/utils/desktop';

export type IconSortMode = DesktopSortMode;

interface DesktopEntry {
  id: string;
  icon: string;
  label: string;
  kind: 'app' | 'recycle' | 'folder' | 'text';
  windowId?: WindowId;
  createdAt?: string;
}

const desktopIcons: { id: WindowId | '__recycle__'; icon: string; label: string }[] = [
  { id: 'about',       icon: '🖥️', label: 'My Portfolio'  },
  { id: 'projects',    icon: '📂', label: 'My Projects'   },
  { id: 'skills',      icon: '⚙️', label: 'My Skills'     },
  { id: 'terminal',    icon: '💻', label: 'cmd.exe'       },
  { id: 'quiz',        icon: '🇩🇪', label: 'Deutsch Quiz' },
  { id: 'radar',       icon: '📊', label: 'Skill Radar'  },
  { id: 'timeline',    icon: '📅', label: 'Timeline'      },
  { id: 'certs',       icon: '🏆', label: 'Credentials'  },
  { id: 'ratecard',    icon: '💼', label: 'Services'      },
  { id: 'snippets',    icon: '📝', label: 'Code Snippets'},
  { id: 'shortcuts',   icon: '⌨️', label: 'Shortcuts'    },
  { id: 'minesweeper', icon: '💣', label: 'Minesweeper'  },
  { id: 'notepad',     icon: '🗒️', label: 'Notepad'      },
  { id: 'taskmanager', icon: '📋', label: 'Task Mgr'     },
  { id: 'paint',       icon: '🎨', label: 'Paint'       },
  { id: 'calculator',  icon: '🔢', label: 'Calculator'  },
  { id: 'controlpanel',icon: '⚙️', label: 'Control Panel'},
  { id: 'mycomputer',  icon: '💻', label: 'My Computer' },
  { id: 'ie',          icon: '🌐', label: 'Internet Exp.'},
  { id: 'mediaplayer', icon: '▶️', label: 'Media Player'},
  { id: '__recycle__', icon: '🗑️', label: 'Recycle Bin'  },
];

// Map WindowId → display title for the Recycle Bin dialog and Properties
const windowTitles: Record<WindowId, string> = {
  about:      'My Portfolio',
  experience: 'My Experience',
  skills:     'My Skills',
  education:  'Education',
  contact:    'Contact Me',
  projects:   'My Projects',
  terminal:   'Command Prompt',
  quiz:       'Deutsch Quiz',
  radar:      'Skill Radar',
  timeline:   'Career Timeline',
  certs:      'Credentials',
  ratecard:   'Services',
  snippets:   'Code Snippets',
  shortcuts:  'Shortcuts',
  minesweeper: 'Minesweeper',
  notepad:    'Notepad',
  taskmanager: 'Task Manager',
  paint:       'Paint',
  calculator:  'Calculator',
  controlpanel:'Control Panel',
  mycomputer:  'My Computer',
  ie:          'Internet Explorer',
  mediaplayer: 'Media Player',
};

const windowIcons: Record<WindowId, string> = {
  about: '🖥️', experience: '📁', skills: '⚙️', education: '🎓',
  contact: '✉️', projects: '📂', terminal: '💻', quiz: '🇩🇪',
  radar: '📊', timeline: '📅', certs: '🏆', ratecard: '💼',
  snippets: '📝', shortcuts: '⌨️',
  minesweeper: '💣', notepad: '🗒️', taskmanager: '📋', paint: '🎨',
  calculator: '🔢', controlpanel: '⚙️', mycomputer: '💻', ie: '🌐', mediaplayer: '▶️',
};

function customToEntry(item: CustomDesktopItem): DesktopEntry {
  return {
    id: item.id,
    icon: item.icon,
    label: item.label,
    kind: item.kind,
    createdAt: item.createdAt,
  };
}

function kindRank(entry: DesktopEntry) {
  if (entry.kind === 'app') return 0;
  if (entry.kind === 'folder') return 1;
  return 2;
}

export default function DesktopIcons({
  refreshKey = 0,
}: {
  refreshKey?: number;
}) {
  const { openWindow, recycledIds, restoreFromRecycle, emptyRecycleBin } = useWindows();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [customItems, setCustomItems] = useState<CustomDesktopItem[]>(() => getCustomDesktopItems());
  const [layout, setLayout] = useState<DesktopLayout>(() => getDesktopLayout());
  const [viewport, setViewport] = useState(() => ({
    width: typeof window === 'undefined' ? 1280 : window.innerWidth,
    height: typeof window === 'undefined' ? 720 : window.innerHeight,
  }));
  const [showRecycleBin, setShowRecycleBin] = useState(false);
  const [iconMenu, setIconMenu] = useState<{ id: string; x: number; y: number } | null>(null);
  const [propertiesItem, setPropertiesItem] = useState<DesktopEntry | null>(null);
  const [deleteItem, setDeleteItem] = useState<DesktopEntry | null>(null);
  const [folderDialog, setFolderDialog] = useState<DesktopEntry | null>(null);
  const [recycleBinPos, setRecycleBinPos] = useState<DesktopPoint | null>(null);

  const anchorRef = useRef<string | null>(null);
  const layoutRef = useRef(layout);
  const dragRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    lastX: number;
    lastY: number;
    moved: boolean;
    pointerType: string;
  } | null>(null);
  const dragRafRef = useRef(0);
  const recycleDragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const recycleDialogRef = useRef<HTMLDivElement>(null);
  const recycleRafRef = useRef(0);

  useEffect(() => {
    layoutRef.current = layout;
  }, [layout]);

  // Re-read shared desktop state when the context menu changes it.
  useEffect(() => {
    const reloadLayout = () => setLayout(getDesktopLayout());
    const reloadItems = () => setCustomItems(getCustomDesktopItems());
    window.addEventListener('xp:desktop-layout', reloadLayout);
    window.addEventListener('xp:desktop-items', reloadItems);
    return () => {
      window.removeEventListener('xp:desktop-layout', reloadLayout);
      window.removeEventListener('xp:desktop-items', reloadItems);
    };
  }, []);

  useEffect(() => {
    const update = () => setViewport({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  const entries = useMemo(() => {
    const recycle = desktopIcons.filter((item) => item.id === '__recycle__');
    const apps = desktopIcons
      .filter((item) => item.id !== '__recycle__')
      .map<DesktopEntry>((item) => ({
        id: item.id,
        icon: item.icon,
        label: item.label,
        kind: 'app',
        windowId: item.id as WindowId,
      }));
    const combined = [...apps, ...customItems.map(customToEntry)];

    if (layout.sortMode === 'name') {
      combined.sort((a, b) => a.label.localeCompare(b.label));
    } else if (layout.sortMode === 'type') {
      combined.sort((a, b) => kindRank(a) - kindRank(b) || a.label.localeCompare(b.label));
    }

    return [
      ...combined,
      ...recycle.map<DesktopEntry>((item) => ({
        id: item.id,
        icon: item.icon,
        label: item.label,
        kind: 'recycle',
      })),
    ];
  }, [customItems, layout.sortMode]);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const positions = useMemo(() => {
    const map = new Map<string, DesktopPoint>();
    const maxX = Math.max(0, viewport.width - DESKTOP_CELL.width - 4);
    const maxY = Math.max(0, viewport.height - 44 - DESKTOP_CELL.height);

    entries.forEach((entry, index) => {
      const fallback = gridPosition(index, viewport.height);
      const saved = layout.autoArrange ? undefined : layout.positions[entry.id];
      const point = saved ?? fallback;
      map.set(entry.id, {
        x: Math.max(0, Math.min(point.x, maxX)),
        y: Math.max(0, Math.min(point.y, maxY)),
      });
    });
    return map;
  }, [entries, layout, viewport]);

  const selectIcon = useCallback((id: string, e: ReactPointerEvent | React.MouseEvent) => {
    const orderedIds = entries.map((entry) => entry.id);
    if (e.shiftKey && anchorRef.current) {
      const from = orderedIds.indexOf(anchorRef.current);
      const to = orderedIds.indexOf(id);
      if (from >= 0 && to >= 0) {
        const [start, end] = from <= to ? [from, to] : [to, from];
        setSelectedIds(orderedIds.slice(start, end + 1));
        return;
      }
    }

    if (e.ctrlKey || e.metaKey) {
      setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
      anchorRef.current = id;
      return;
    }

    setSelectedIds([id]);
    anchorRef.current = id;
  }, [entries]);

  const openEntry = useCallback((entry: DesktopEntry) => {
    if (entry.kind === 'recycle') {
      setRecycleBinPos(null);
      setShowRecycleBin(true);
      return;
    }
    if (entry.kind === 'folder') {
      setFolderDialog(entry);
      return;
    }
    if (entry.kind === 'text') {
      openWindow('notepad');
      return;
    }
    if (entry.windowId) openWindow(entry.windowId);
  }, [openWindow]);

  const handlePointerDown = useCallback((e: ReactPointerEvent, entry: DesktopEntry) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    setIconMenu(null);
    selectIcon(entry.id, e);

    const current = positions.get(entry.id) ?? gridPosition(0, viewport.height);
    dragRef.current = {
      id: entry.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: current.x,
      origY: current.y,
      lastX: current.x,
      lastY: current.y,
      moved: false,
      pointerType: e.pointerType,
    };

    const maxX = Math.max(0, viewport.width - DESKTOP_CELL.width - 4);
    const maxY = Math.max(0, viewport.height - 44 - DESKTOP_CELL.height);

    const onMove = (ev: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag) return;
      const dx = ev.clientX - drag.startX;
      const dy = ev.clientY - drag.startY;
      if (!drag.moved && Math.hypot(dx, dy) < 5) return;
      drag.moved = true;
      drag.lastX = Math.max(0, Math.min(drag.origX + dx, maxX));
      drag.lastY = Math.max(0, Math.min(drag.origY + dy, maxY));

      cancelAnimationFrame(dragRafRef.current);
      dragRafRef.current = requestAnimationFrame(() => {
        const active = dragRef.current;
        if (!active) return;
        setLayout((prev) => ({
          ...prev,
          positions: { ...prev.positions, [active.id]: { x: active.lastX, y: active.lastY } },
        }));
      });
    };

    const onUp = (ev: PointerEvent) => {
      const drag = dragRef.current;
      dragRef.current = null;
      cancelAnimationFrame(dragRafRef.current);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      if (!drag) return;

      if (drag.moved) {
        const currentLayout = layoutRef.current;
        const next: DesktopLayout = {
          ...currentLayout,
          positions: { ...currentLayout.positions },
        };
        if (currentLayout.autoArrange) {
          delete next.positions[drag.id];
        } else {
          const point = currentLayout.alignGrid
            ? snapToGrid({ x: drag.lastX, y: drag.lastY })
            : { x: drag.lastX, y: drag.lastY };
          next.positions[drag.id] = point;
        }
        saveDesktopLayout(next, false);
        setLayout(next);
      } else if (drag.pointerType === 'touch' || drag.pointerType === 'pen') {
        // Touch screens don't have a reliable double-click — single tap opens.
        openEntry(entry);
      } else if (ev.type === 'pointercancel') {
        setLayout((prev) => ({ ...prev }));
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  }, [openEntry, positions, selectIcon, viewport]);

  const handleIconContextMenu = useCallback((entry: DesktopEntry, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!selectedSet.has(entry.id)) {
      setSelectedIds([entry.id]);
      anchorRef.current = entry.id;
    }
    setIconMenu({ id: entry.id, x: e.clientX, y: e.clientY });
  }, [selectedSet]);

  // ── Recycle Bin dragging ────────────────────────────────────────────────────
  const handleRecycleDragStart = useCallback((clientX: number, clientY: number) => {
    const el = recycleDialogRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pos = recycleBinPos ?? { x: rect.left, y: rect.top };
    recycleDragRef.current = { startX: clientX, startY: clientY, origX: pos.x, origY: pos.y };

    const onMove = (cx: number, cy: number) => {
      if (!recycleDragRef.current) return;
      cancelAnimationFrame(recycleRafRef.current);
      recycleRafRef.current = requestAnimationFrame(() => {
        if (!recycleDragRef.current) return;
        const nx = recycleDragRef.current.origX + cx - recycleDragRef.current.startX;
        const ny = Math.max(0, recycleDragRef.current.origY + cy - recycleDragRef.current.startY);
        setRecycleBinPos({ x: nx, y: ny });
      });
    };
    const onMouseMove = (ev: MouseEvent) => onMove(ev.clientX, ev.clientY);
    const onTouchMove = (ev: TouchEvent) => { ev.preventDefault(); onMove(ev.touches[0].clientX, ev.touches[0].clientY); };
    const onUp = () => {
      recycleDragRef.current = null;
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onUp);
      document.removeEventListener('touchmove', onTouchMove);
      document.removeEventListener('touchend', onUp);
    };
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onUp);
    document.addEventListener('touchmove', onTouchMove, { passive: false });
    document.addEventListener('touchend', onUp);
  }, [recycleBinPos]);

  const menuEntry = iconMenu ? entries.find((entry) => entry.id === iconMenu.id) : null;

  return (
    <div
      className="absolute top-0 left-0 z-[5] xp-desktop-icons"
      style={{ width: '100%', height: 'calc(100dvh - 36px - env(safe-area-inset-bottom, 0px))' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          setSelectedIds([]);
          anchorRef.current = null;
          setIconMenu(null);
        }
      }}
      onContextMenu={(e) => {
        if (e.target === e.currentTarget) {
          setSelectedIds([]);
          anchorRef.current = null;
          setIconMenu(null);
        }
      }}
    >
      {entries.map((entry, i) => {
        const isSelected = selectedSet.has(entry.id);
        const isRecycle = entry.kind === 'recycle';
        const point = positions.get(entry.id) ?? gridPosition(i, viewport.height);
        return (
          <motion.div
            key={`${entry.id}-${refreshKey}`}
            className="absolute flex flex-col items-center gap-0.5 cursor-pointer w-[64px] sm:w-[72px] p-1 rounded-sm"
            role="button"
            tabIndex={0}
            aria-label={`Open ${entry.label}`}
            aria-pressed={isSelected}
            style={{
              left: point.x,
              top: point.y,
              backgroundColor: isSelected ? 'rgba(49,106,197,0.55)' : 'transparent',
              outline: isSelected ? '1px dotted rgba(255,255,255,0.7)' : 'none',
              touchAction: 'none',
              userSelect: 'none',
            }}
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.025, duration: 0.18, ease: 'easeOut' }}
            whileHover={{ backgroundColor: isSelected ? 'rgba(49,106,197,0.55)' : 'rgba(49,106,197,0.3)' }}
            whileTap={{ scale: 0.94 }}
            onPointerDown={(e) => handlePointerDown(e, entry)}
            onDoubleClick={() => openEntry(entry)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                openEntry(entry);
              }
            }}
            onContextMenu={(e) => handleIconContextMenu(entry, e)}
          >
            <motion.span
              className="text-[28px] sm:text-[34px] leading-none select-none relative pointer-events-none"
              whileHover={{ scale: 1.1 }}
            >
              {entry.icon}
              {isRecycle && recycledIds.length > 0 && (
                <span
                  className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-white text-[12px] font-bold flex items-center justify-center leading-none"
                  style={{ lineHeight: 1 }}
                >
                  {recycledIds.length}
                </span>
              )}
            </motion.span>
            <span
              className="text-white text-[12px] text-center leading-tight select-none w-full break-words pointer-events-none"
              style={{ textShadow: '1px 1px 2px #000, 0 0 4px #000' }}
            >
              {entry.label}
            </span>
          </motion.div>
        );
      })}

      {/* ── Per-icon context menu ── */}
      <AnimatePresence>
        {iconMenu && menuEntry && (
          <>
            <div className="fixed inset-0 z-[92]" onClick={() => setIconMenu(null)}
              onContextMenu={(e) => { e.preventDefault(); setIconMenu(null); }} />
            <motion.div
              className="fixed z-[93] min-w-[168px]"
              style={{
                left: Math.min(iconMenu.x, (typeof window !== 'undefined' ? window.innerWidth : 800) - 176),
                top: Math.min(iconMenu.y, (typeof window !== 'undefined' ? window.innerHeight : 600) - 120),
                background: '#ece9d8',
                border: '1px solid #888',
                boxShadow: '3px 3px 10px rgba(0,0,0,0.45)',
                fontFamily: 'Tahoma, sans-serif',
              }}
              initial={{ opacity: 0, scale: 0.92, y: -4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: -4 }}
              transition={{ duration: 0.1 }}
            >
              {[
                { label: '📂 Open', action: () => { openEntry(menuEntry); setIconMenu(null); } },
                null,
                { label: 'ℹ️ Properties', action: () => { setPropertiesItem(menuEntry); setIconMenu(null); } },
                ...(menuEntry.kind === 'folder' || menuEntry.kind === 'text'
                  ? [{ label: '🗑️ Delete', action: () => { setDeleteItem(menuEntry); setIconMenu(null); } }]
                  : []),
              ].map((item, i) =>
                item === null ? (
                  <div key={i} className="h-px bg-[#b0ada0] mx-1 my-0.5" />
                ) : (
                  <div key={i}
                    className="px-3 py-1 text-[13px] cursor-pointer hover:bg-[#316ac5] hover:text-white"
                    onClick={(e) => { e.stopPropagation(); item.action(); }}>
                    {item.label}
                  </div>
                )
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ── Recycle Bin Dialog ── */}
      <AnimatePresence>
        {showRecycleBin && (
          <>
            <div className="fixed inset-0 z-[95]" onClick={() => setShowRecycleBin(false)} />
            <motion.div
              ref={recycleDialogRef}
              className="fixed z-[96] flex flex-col"
              style={{
                ...(recycleBinPos
                  ? { top: recycleBinPos.y, left: recycleBinPos.x }
                  : { top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }),
                width: 'min(340px, 95vw)',
                background: '#ece9d8',
                border: '2px solid #0a246a',
                boxShadow: '4px 4px 18px rgba(0,0,0,0.6)',
                fontFamily: 'Tahoma, sans-serif',
              }}
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 400, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Title bar — draggable */}
              <div
                className="h-[32px] flex items-center justify-between px-2 flex-shrink-0 cursor-move select-none"
                style={{ background: 'linear-gradient(180deg, #2c6fca 0%, #1244a8 100%)' }}
                onMouseDown={(e) => { e.preventDefault(); handleRecycleDragStart(e.clientX, e.clientY); }}
                onTouchStart={(e) => { e.preventDefault(); handleRecycleDragStart(e.touches[0].clientX, e.touches[0].clientY); }}
              >
                <div className="flex items-center gap-1.5">
                  <span className="text-sm">🗑️</span>
                  <span className="text-white text-[13px] font-bold">Recycle Bin</span>
                </div>
                <button
                  className="w-[22px] h-[22px] rounded-[2px] border text-white text-[12px] font-bold flex items-center justify-center"
                  style={{ background: 'linear-gradient(180deg, #e86060 0%, #c03030 100%)', borderColor: '#901010' }}
                  onClick={() => setShowRecycleBin(false)}
                  aria-label="Close Recycle Bin"
                >
                  ✕
                </button>
              </div>

              {/* Menu bar */}
              <div className="h-[24px] bg-[#ece9d8] border-b border-[#aaa] flex items-center px-1">
                {['File', 'Edit', 'View', 'Help'].map((m) => (
                  <span key={m} className="px-2 text-[13px] cursor-default rounded-sm hover:bg-[#316ac5] hover:text-white py-0.5">
                    {m}
                  </span>
                ))}
              </div>

              {/* Content */}
              <div className="p-3 min-h-[120px]">
                {recycledIds.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-2 py-8 opacity-50">
                    <span className="text-4xl">🗑️</span>
                    <p className="text-[13px] text-[#555]">Recycle Bin is Empty</p>
                  </div>
                ) : (
                  <div className="space-y-1">
                    {recycledIds.map((id) => (
                      <div
                        key={id}
                        className="flex items-center justify-between px-2 py-1.5 hover:bg-[#d4d0c8] rounded-sm group"
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-base">{windowIcons[id]}</span>
                          <span className="text-[13px] text-[#333]">{windowTitles[id]}</span>
                        </div>
                        <button
                          className="text-[12px] px-2 py-0.5 border border-[#999] bg-[#d4d0c8] hover:bg-[#e0ddd5] text-[#0a246a] opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                          onClick={() => { restoreFromRecycle(id); setShowRecycleBin(false); }}
                        >
                          Restore
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Footer */}
              {recycledIds.length > 0 && (
                <div className="px-3 pb-3 flex justify-between items-center border-t border-[#c0bdb0] pt-2">
                  <span className="text-[12px] text-[#777]">{recycledIds.length} item{recycledIds.length > 1 ? 's' : ''}</span>
                  <div className="flex gap-2">
                    <button
                      className="text-[12px] px-3 py-1 border border-[#999] hover:bg-[#d4d0c8]"
                      style={{ background: 'linear-gradient(180deg, #ece9d8 0%, #d4d0c8 100%)' }}
                      onClick={() => { recycledIds.forEach((id) => restoreFromRecycle(id)); setShowRecycleBin(false); }}
                    >
                      Restore All
                    </button>
                    <button
                      className="text-[12px] px-3 py-1 border border-[#999] hover:bg-[#fdd] text-red-700"
                      style={{ background: 'linear-gradient(180deg, #ece9d8 0%, #d4d0c8 100%)' }}
                      onClick={() => { emptyRecycleBin(); }}
                    >
                      Empty Bin
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ── Properties dialog ── */}
      {propertiesItem && (
        <XPDialog
          title={`${propertiesItem.label} Properties`}
          icon={propertiesItem.icon}
          onClose={() => setPropertiesItem(null)}
          buttons={[{ label: 'OK', primary: true, autoFocus: true }]}
        >
          <div className="space-y-1">
            <div><span className="text-[#666] inline-block w-24">Name:</span> {propertiesItem.label}</div>
            <div>
              <span className="text-[#666] inline-block w-24">Type:</span>{' '}
              {propertiesItem.kind === 'app'
                ? 'Application shortcut'
                : propertiesItem.kind === 'recycle'
                  ? 'System folder'
                  : propertiesItem.kind === 'folder'
                    ? 'File folder'
                    : 'Text document'}
            </div>
            <div><span className="text-[#666] inline-block w-24">Location:</span> Desktop</div>
            {propertiesItem.windowId && (
              <div><span className="text-[#666] inline-block w-24">Target:</span> {windowTitles[propertiesItem.windowId]}</div>
            )}
            {propertiesItem.createdAt && (
              <div>
                <span className="text-[#666] inline-block w-24">Created:</span>{' '}
                {new Date(propertiesItem.createdAt).toLocaleString()}
              </div>
            )}
            <div><span className="text-[#666] inline-block w-24">Size:</span> —</div>
          </div>
        </XPDialog>
      )}

      {/* ── Delete confirmation ── */}
      {deleteItem && (
        <XPDialog
          title="Confirm File Delete"
          icon="🗑️"
          onClose={() => setDeleteItem(null)}
          buttons={[
            { label: 'Yes', onClick: () => { removeCustomDesktopItem(deleteItem.id); setDeleteItem(null); } },
            { label: 'No', primary: true, autoFocus: true, onClick: () => setDeleteItem(null) },
          ]}
        >
          Are you sure you want to delete <strong>{deleteItem.label}</strong>? This item will be removed from the desktop.
        </XPDialog>
      )}

      {/* ── Empty folder dialog ── */}
      {folderDialog && (
        <XPDialog
          title={folderDialog.label}
          icon="📁"
          onClose={() => setFolderDialog(null)}
          buttons={[{ label: 'OK', primary: true, autoFocus: true }]}
        >
          This folder is empty.
        </XPDialog>
      )}
    </div>
  );
}
