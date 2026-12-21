'use client';

import { useState, useCallback, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import XPWindow, { type WindowMenuEntry } from '../XPWindow';
import XPContextMenu, { type XPContextMenuItem } from '../XPContextMenu';
import XPDialog from '../XPDialog';
import { useWindows } from '@/context/WindowContext';
import { WindowId } from '@/types';
import { profile } from '@/data/portfolio';

// ── Virtual filesystem ────────────────────────────────────────────────────────
type NodeKind = 'drive' | 'folder' | 'file' | 'shortcut';

interface FSNode {
  name:      string;
  kind:      NodeKind;
  icon:      string;
  size?:     string;
  modified?: string;
  children?: FSNode[];
  action?:   () => void;         // for files: what happens on double-click
  windowId?: WindowId;           // for shortcuts
}

type NotifyFn = (title: string, message: string) => void;

function buildFS(
  openWindow: (id: WindowId) => void,
  downloadCV: () => void,
  notify: NotifyFn,
): FSNode[] {
  return [
    {
      name: 'Local Disk (C:)', kind: 'drive', icon: '💽', size: '68.4 GB free / 120 GB',
      children: [
        {
          name: 'My Documents', kind: 'folder', icon: '📁', modified: '2026-05-14',
          children: [
            { name: 'README.txt',            kind: 'file',     icon: '📄', size: '2 KB',  modified: '2024-06-01', action: () => openWindow('notepad') },
            { name: 'Nischal-CV-2026.pdf',   kind: 'file',     icon: '📋', size: '86 KB', modified: '2026-05-14', action: downloadCV },
            { name: 'Projects',              kind: 'folder',   icon: '📂', modified: '2024-12-01', children: [
              { name: 'Hospital Management System', kind: 'shortcut', icon: '🏥', windowId: 'projects' },
              { name: 'E-Commerce Platform',        kind: 'shortcut', icon: '🛒', windowId: 'projects' },
              { name: 'Network Monitoring Tool',    kind: 'shortcut', icon: '📡', windowId: 'projects' },
              { name: 'Portfolio Website',          kind: 'shortcut', icon: '💾', windowId: 'projects' },
            ]},
            { name: 'Certificates', kind: 'folder', icon: '🏆', modified: '2024-06-01', children: [
              { name: 'CompTIA A+.cert',           kind: 'file', icon: '📜', size: '1 KB', action: () => openWindow('certs') },
              { name: 'CEH - Ethical Hacking.cert',kind: 'file', icon: '📜', size: '1 KB', action: () => openWindow('certs') },
              { name: 'IELTS 7.0 Academic.cert',   kind: 'file', icon: '📜', size: '1 KB', action: () => openWindow('certs') },
            ]},
            { name: 'German Vocab.txt', kind: 'file', icon: '🇩🇪', size: '4 KB', action: () => openWindow('quiz') },
          ],
        },
        {
          name: 'Program Files', kind: 'folder', icon: '📁', modified: '2001-10-25',
          children: [
            { name: 'Internet Explorer', kind: 'folder', icon: '📁', children: [
              { name: 'iexplore.exe', kind: 'shortcut', icon: '🌐', windowId: 'ie' },
            ]},
            { name: 'Windows Media Player', kind: 'folder', icon: '📁', children: [
              { name: 'wmplayer.exe', kind: 'shortcut', icon: '▶️', windowId: 'mediaplayer' },
            ]},
            { name: 'Accessories', kind: 'folder', icon: '📁', children: [
              { name: 'notepad.exe',    kind: 'shortcut', icon: '🗒️', windowId: 'notepad'     },
              { name: 'mspaint.exe',   kind: 'shortcut', icon: '🎨', windowId: 'paint'        },
              { name: 'calc.exe',      kind: 'shortcut', icon: '🔢', windowId: 'calculator'   },
              { name: 'solitaire.exe', kind: 'file',     icon: '🃏', size: '52 KB', action: () => openWindow('minesweeper') },
            ]},
          ],
        },
        {
          name: 'Windows', kind: 'folder', icon: '📁', modified: '2001-10-25',
          children: [
            { name: 'System32', kind: 'folder', icon: '📁', children: [
              { name: 'cmd.exe',      kind: 'shortcut', icon: '💻', windowId: 'terminal' },
              { name: 'taskmgr.exe', kind: 'shortcut', icon: '📋', windowId: 'taskmanager' },
              { name: 'minesweeper.exe', kind: 'shortcut', icon: '💣', windowId: 'minesweeper' },
            ]},
            { name: 'Fonts',   kind: 'folder', icon: '📁', children: [
              { name: 'Tahoma.ttf',  kind: 'file', icon: '🔤', size: '128 KB', modified: '2001-10-25' },
              { name: 'Arial.ttf',   kind: 'file', icon: '🔤', size: '192 KB', modified: '2001-10-25' },
              { name: 'Courier.ttf', kind: 'file', icon: '🔤', size: '96 KB',  modified: '2001-10-25' },
            ]},
          ],
        },
        {
          name: 'Users', kind: 'folder', icon: '📁', modified: '2024-01-01',
          children: [
            { name: 'Nischal', kind: 'folder', icon: '👤', children: [
              { name: 'Desktop.lnk',  kind: 'shortcut', icon: '🖥️', windowId: 'about'   },
              { name: 'portfolio.url', kind: 'shortcut', icon: '🌐', windowId: 'ie'      },
            ]},
          ],
        },
      ],
    },
    { name: '3½ Floppy (A:)', kind: 'drive', icon: '💾', size: 'Not ready', children: [] },
    { name: 'CD-ROM Drive (D:)', kind: 'drive', icon: '📀', size: '650 MB', children: [
      {
        name: 'WinXP_SP3_Setup.exe', kind: 'file', icon: '📦', size: '600 MB', modified: '2008-04-14',
        action: () => notify('Windows XP Setup', "Windows XP is already installed. You're using it right now!"),
      },
    ]},
    { name: 'Portfolio Share (Z:)', kind: 'drive', icon: '🌐', size: 'Network', children: [
      { name: 'github.com', kind: 'shortcut', icon: '✳', windowId: 'snippets' },
      { name: 'linkedin.com', kind: 'shortcut', icon: '💼', windowId: 'contact' },
    ]},
  ];
}

// ── Tree helpers ──────────────────────────────────────────────────────────────
function resolvePath(root: FSNode[], path: string[]): FSNode | null {
  if (path.length === 0) return null;
  let children: FSNode[] | undefined = root;
  let node: FSNode | undefined;
  for (const segment of path) {
    node = children?.find((n) => n.name === segment);
    if (!node) return null;
    children = node.children;
  }
  return node ?? null;
}

function getChildren(root: FSNode[], path: string[]): FSNode[] {
  if (path.length === 0) return root;
  const node = resolvePath(root, path);
  return node?.children ?? [];
}

function updateChildren(
  root: FSNode[],
  path: string[],
  updater: (children: FSNode[]) => FSNode[],
): FSNode[] {
  if (path.length === 0) return updater(root);
  const [head, ...rest] = path;
  return root.map((node) => {
    if (node.name !== head) return node;
    const children = node.children ?? [];
    return { ...node, children: updateChildren(children, rest, updater) };
  });
}

function uniqueName(items: FSNode[], base: string, ext = ''): string {
  const existing = new Set(items.map((item) => item.name.toLowerCase()));
  let candidate = `${base}${ext}`;
  let n = 2;
  while (existing.has(candidate.toLowerCase())) {
    candidate = `${base} (${n})${ext}`;
    n += 1;
  }
  return candidate;
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

const INVALID_NAME = /[\\/:*?"<>|]/;

function kindLabel(kind: NodeKind): string {
  switch (kind) {
    case 'drive': return 'Local Disk';
    case 'folder': return 'File Folder';
    case 'shortcut': return 'Shortcut';
    default: return 'File';
  }
}

function parseSize(size?: string): number {
  if (!size) return -1;
  const match = size.match(/([\d.]+)\s*(KB|MB|GB)?/i);
  if (!match) return -1;
  const value = parseFloat(match[1]);
  const unit = (match[2] ?? '').toUpperCase();
  if (unit === 'GB') return value * 1024 ** 3;
  if (unit === 'MB') return value * 1024 ** 2;
  if (unit === 'KB') return value * 1024;
  return value;
}

// ── Folder tree node ──────────────────────────────────────────────────────────
function TreeNode({
  node,
  nodePath,
  currentPath,
  onNavigate,
}: {
  node: FSNode;
  nodePath: string[];
  currentPath: string[];
  onNavigate: (path: string[]) => void;
}) {
  const [expanded, setExpanded] = useState(node.kind === 'drive' && nodePath[0] === 'Local Disk (C:)');
  const isContainer = (node.kind === 'folder' || node.kind === 'drive') && (node.children?.length ?? 0) > 0;
  const isCurrent = nodePath.length === currentPath.length && nodePath.every((seg, i) => seg === currentPath[i]);

  return (
    <div>
      <div
        className="flex items-center gap-0.5 py-0.5 pr-1 text-[12px] cursor-pointer"
        style={{
          paddingLeft: 4 + (nodePath.length - 1) * 12,
          background: isCurrent ? '#316ac5' : 'transparent',
          color: isCurrent ? '#fff' : '#222',
        }}
        onClick={() => onNavigate(nodePath)}
      >
        <button
          className="w-4 h-4 flex items-center justify-center text-[12px] flex-shrink-0"
          style={{ color: 'inherit', visibility: isContainer ? 'visible' : 'hidden' }}
          onClick={(e) => { e.stopPropagation(); setExpanded((v) => !v); }}
          aria-label={expanded ? `Collapse ${node.name}` : `Expand ${node.name}`}
        >
          {expanded ? '▾' : '▸'}
        </button>
        <span className="flex-shrink-0">{node.icon}</span>
        <span className="truncate">{node.name}</span>
      </div>
      {isContainer && expanded && (
        <div>
          {node.children!.filter((c) => c.kind === 'folder' || c.kind === 'drive').map((child) => (
            <TreeNode
              key={`${nodePath.join('/')}/${child.name}`}
              node={child}
              nodePath={[...nodePath, child.name]}
              currentPath={currentPath}
              onNavigate={onNavigate}
            />
          ))}
        </div>
      )}
    </div>
  );
}

type SortKey = 'name' | 'type' | 'size' | 'modified';

type DialogState =
  | { type: 'rename'; item: FSNode }
  | { type: 'delete'; item: FSNode }
  | { type: 'new'; kind: 'folder' | 'text' }
  | { type: 'props'; item: FSNode }
  | { type: 'message'; title: string; message: string }
  | null;

export default function MyComputerWindow() {
  const { openWindow, closeWindow } = useWindows();
  const [path, setPath]       = useState<string[]>([]);
  const [history, setHistory] = useState<string[][]>([[]]);
  const [histIdx, setHistIdx] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [view, setView]         = useState<'icons' | 'list'>('icons');
  const [sideMode, setSideMode] = useState<'tasks' | 'folders'>('tasks');
  const [sortKey, setSortKey]   = useState<SortKey>('name');
  const [sortDir, setSortDir]   = useState<'asc' | 'desc'>('asc');
  const [search, setSearch]     = useState('');
  const [fsState, setFsState]   = useState<FSNode[] | null>(null);
  const [ctxMenu, setCtxMenu]   = useState<{ x: number; y: number; item: FSNode | null } | null>(null);
  const [dialog, setDialog]     = useState<DialogState>(null);
  const [nameInput, setNameInput] = useState('');
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const searchRef = useRef<HTMLInputElement>(null);

  const notify = useCallback<NotifyFn>((title, message) => {
    setDialog({ type: 'message', title, message });
  }, []);

  const downloadCV = useCallback(() => {
    const a = document.createElement('a');
    a.href = profile.cvPath;
    a.download = 'Nischal-Bhandari-CV.pdf';
    a.click();
  }, []);

  const baseFs = useMemo(() => buildFS(openWindow, downloadCV, notify), [openWindow, downloadCV, notify]);
  const fs = fsState ?? baseFs;

  const rawItems = getChildren(fs, path);
  const items = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = q ? rawItems.filter((item) => item.name.toLowerCase().includes(q)) : rawItems;
    const dir = sortDir === 'asc' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      let result = 0;
      if (sortKey === 'name') result = a.name.localeCompare(b.name);
      else if (sortKey === 'type') result = a.kind.localeCompare(b.kind) || a.name.localeCompare(b.name);
      else if (sortKey === 'size') result = parseSize(a.size) - parseSize(b.size) || a.name.localeCompare(b.name);
      else result = (a.modified ?? '').localeCompare(b.modified ?? '') || a.name.localeCompare(b.name);
      return result * dir;
    });
  }, [rawItems, search, sortKey, sortDir]);

  const selectedItem = rawItems.find((item) => item.name === selected) ?? null;
  const currentNode = resolvePath(fs, path);

  const navigate = useCallback((newPath: string[]) => {
    setPath(newPath);
    setHistory((h) => [...h.slice(0, histIdx + 1), newPath]);
    setHistIdx((i) => i + 1);
    setSelected(null);
    setSearch('');
    setCtxMenu(null);
  }, [histIdx]);

  const goBack    = () => { if (histIdx > 0) { const p = history[histIdx - 1]; setPath(p); setHistIdx((i) => i - 1); setSelected(null); setSearch(''); } };
  const goForward = () => { if (histIdx < history.length - 1) { const p = history[histIdx + 1]; setPath(p); setHistIdx((i) => i + 1); setSelected(null); setSearch(''); } };
  const goUp      = () => { if (path.length > 0) navigate(path.slice(0, -1)); };

  const handleDoubleClick = (item: FSNode) => {
    if ((item.kind === 'folder' || item.kind === 'drive') && item.children !== undefined) {
      navigate([...path, item.name]);
    } else if (item.kind === 'shortcut' && item.windowId) {
      openWindow(item.windowId);
    } else if (item.kind === 'file' && item.action) {
      item.action();
    } else if (item.kind === 'file') {
      notify('Windows cannot open this file', `Windows cannot find a program to open "${item.name}".`);
    }
  };

  // ── Filesystem mutations ────────────────────────────────────────────────────
  const applyToCurrent = useCallback((updater: (children: FSNode[]) => FSNode[]) => {
    setFsState((prev) => updateChildren(prev ?? baseFs, path, updater));
  }, [baseFs, path]);

  const openNewDialog = (kind: 'folder' | 'text') => {
    const suggestion = uniqueName(rawItems, kind === 'folder' ? 'New Folder' : 'New Text Document', kind === 'folder' ? '' : '.txt');
    setNameInput(suggestion);
    setDialogError(null);
    setDialog({ type: 'new', kind });
  };

  const openRenameDialog = (item: FSNode) => {
    setNameInput(item.name);
    setDialogError(null);
    setDialog({ type: 'rename', item });
  };

  const commitNew = () => {
    if (!dialog || dialog.type !== 'new') return;
    const name = nameInput.trim();
    if (!name) { setDialogError('Please type a name.'); return; }
    if (INVALID_NAME.test(name)) { setDialogError('A file name cannot contain any of the following characters: \\ / : * ? " < > |'); return; }
    if (rawItems.some((item) => item.name.toLowerCase() === name.toLowerCase())) {
      setDialogError('A file or folder with that name already exists.');
      return;
    }
    const newItem: FSNode = dialog.kind === 'folder'
      ? { name, kind: 'folder', icon: '📁', modified: todayISO(), children: [] }
      : { name, kind: 'file', icon: '📄', size: '0 KB', modified: todayISO(), action: () => openWindow('notepad') };
    applyToCurrent((children) => [...children, newItem]);
    setDialog(null);
    setSelected(name);
    setRefreshKey((k) => k + 1);
  };

  const commitRename = () => {
    if (!dialog || dialog.type !== 'rename') return;
    const oldName = dialog.item.name;
    const name = nameInput.trim();
    if (!name) { setDialogError('Please type a name.'); return; }
    if (name === oldName) { setDialog(null); return; }
    if (INVALID_NAME.test(name)) { setDialogError('A file name cannot contain any of the following characters: \\ / : * ? " < > |'); return; }
    if (rawItems.some((item) => item.name.toLowerCase() === name.toLowerCase())) {
      setDialogError('A file or folder with that name already exists.');
      return;
    }
    applyToCurrent((children) => children.map((item) => (item.name === oldName ? { ...item, name } : item)));
    setSelected(name);
    setDialog(null);
  };

  const commitDelete = () => {
    if (!dialog || dialog.type !== 'delete') return;
    const target = dialog.item;
    applyToCurrent((children) => children.filter((item) => item.name !== target.name));
    if (selected === target.name) setSelected(null);
    setDialog(null);
  };

  const addressText = path.length === 0
    ? 'My Computer'
    : (() => {
        const driveMatch = path[0].match(/\(([A-Z]:)\)/);
        if (driveMatch) return `${driveMatch[1]}\\${path.slice(1).join('\\')}`;
        return path.join('\\');
      })();

  const driveBar = path.length > 0 && path[0].match(/\(([A-Z]:)\)/) && (
    <div className="flex items-center gap-2 px-2 py-1 text-[12px] border-b border-[#c0bdb0]" style={{ background: '#dde4f0' }}>
      <span className="text-[#555] truncate">{path[0]}</span>
      {path[0].includes('(C:)') ? (
        <>
          <div className="flex-1 h-2 bg-[#c0bdb0] border border-[#999] overflow-hidden min-w-[60px]">
            <div className="h-full bg-[#316ac5]" style={{ width: '43%' }} />
          </div>
          <span className="text-[#555] whitespace-nowrap">68.4 GB free of 120 GB</span>
        </>
      ) : (
        <span className="text-[#555] truncate">{currentNode?.size ?? resolvePath(fs, [path[0]])?.size ?? ''}</span>
      )}
    </div>
  );

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else { setSortKey(key); setSortDir('asc'); }
  };

  const sortItem = (key: SortKey, label: string): XPContextMenuItem => ({
    label,
    checked: sortKey === key,
    action: () => { setSortKey(key); setSortDir('asc'); },
  });

  const itemMenuItems = (item: FSNode): XPContextMenuItem[] => {
    const container = item.kind === 'folder' || item.kind === 'drive';
    return [
      { icon: '📂', label: 'Open', action: () => handleDoubleClick(item) },
      ...(container
        ? [{ icon: '🧭', label: 'Explore', action: () => navigate([...path, item.name]) }]
        : []),
      { separator: true },
      ...(container
        ? [{
            icon: '✨',
            label: 'New',
            submenu: [
              { icon: '📁', label: 'Folder', action: () => openNewDialog('folder') },
              { icon: '📄', label: 'Text Document', action: () => openNewDialog('text') },
            ],
          }]
        : []),
      { icon: '✏️', label: 'Rename', disabled: item.kind === 'drive', action: () => openRenameDialog(item) },
      { icon: '🗑️', label: 'Delete', danger: true, disabled: item.kind === 'drive', action: () => { setDialogError(null); setDialog({ type: 'delete', item }); } },
      { separator: true },
      { icon: 'ℹ️', label: 'Properties', action: () => setDialog({ type: 'props', item }) },
    ];
  };

  const emptyMenuItems: XPContextMenuItem[] = [
    {
      icon: '👁️',
      label: 'View',
      submenu: [
        { label: 'Icons', checked: view === 'icons', action: () => setView('icons') },
        { label: 'Details', checked: view === 'list', action: () => setView('list') },
      ],
    },
    {
      icon: '🔃',
      label: 'Sort By',
      submenu: [
        sortItem('name', 'Name'),
        sortItem('type', 'Type'),
        sortItem('size', 'Size'),
        sortItem('modified', 'Modified'),
      ],
    },
    { icon: '🔄', label: 'Refresh', action: () => setRefreshKey((k) => k + 1) },
    { separator: true },
    {
      icon: '✨',
      label: 'New',
      submenu: [
        { icon: '📁', label: 'Folder', action: () => openNewDialog('folder') },
        { icon: '📄', label: 'Text Document', action: () => openNewDialog('text') },
      ],
    },
    { separator: true },
    {
      icon: 'ℹ️',
      label: 'Properties',
      action: () => {
        if (currentNode) setDialog({ type: 'props', item: currentNode });
        else notify('My Computer Properties', 'System: NischalOS XP · 23 installed programs · Network: Connected');
      },
    },
  ];

  const menus: Record<string, WindowMenuEntry[]> = {
    File: [
      { label: 'New Folder', action: () => openNewDialog('folder') },
      { label: 'New Text Document', action: () => openNewDialog('text') },
      '---',
      { label: 'Open Selected', disabled: !selectedItem, action: () => { if (selectedItem) handleDoubleClick(selectedItem); } },
      { label: 'Rename', disabled: !selectedItem || selectedItem.kind === 'drive', action: () => { if (selectedItem) openRenameDialog(selectedItem); } },
      { label: 'Delete', disabled: !selectedItem || selectedItem.kind === 'drive', action: () => { if (selectedItem) { setDialogError(null); setDialog({ type: 'delete', item: selectedItem }); } } },
      '---',
      { label: 'Close', action: () => closeWindow('mycomputer') },
    ],
    Edit: [
      { label: 'Copy Address', action: () => { navigator.clipboard?.writeText(addressText).catch(() => {}); } },
    ],
    View: [
      { label: 'Icons', action: () => setView('icons') },
      { label: 'Details', action: () => setView('list') },
      '---',
      { label: 'Refresh', action: () => setRefreshKey((k) => k + 1) },
      '---',
      { label: sideMode === 'folders' ? 'Hide Folders Pane' : 'Show Folders Pane', action: () => setSideMode((m) => (m === 'folders' ? 'tasks' : 'folders')) },
    ],
    Favorites: [
      { label: 'My Documents', action: () => navigate(['Local Disk (C:)', 'My Documents']) },
      { label: 'My Computer', action: () => navigate([]) },
      { label: 'Portfolio Site', action: () => openWindow('ie') },
    ],
    Tools: [
      { label: 'System Properties', action: () => openWindow('about') },
      { label: 'Control Panel', action: () => openWindow('controlpanel') },
    ],
    Help: [
      { label: 'Keyboard Shortcuts', action: () => openWindow('shortcuts') },
      '---',
      { label: 'About Portfolio', action: () => openWindow('about') },
    ],
  };

  const toolbar = (
    <div className="bg-[#ece9d8] border-b border-[#aaa] px-2 py-1 flex items-center gap-1.5 flex-wrap">
      <div className="flex gap-0.5">
        <button onClick={goBack}    disabled={histIdx <= 0} title="Back" aria-label="Back"
          className="text-[12px] px-2 py-0.5 bg-[#d4d0c8] border border-[#999] disabled:opacity-40 hover:bg-[#e0ddd5]">◀</button>
        <button onClick={goForward} disabled={histIdx >= history.length - 1} title="Forward" aria-label="Forward"
          className="text-[12px] px-2 py-0.5 bg-[#d4d0c8] border border-[#999] disabled:opacity-40 hover:bg-[#e0ddd5]">▶</button>
        <button onClick={goUp}      disabled={path.length === 0} title="Up One Level" aria-label="Up"
          className="text-[12px] px-2 py-0.5 bg-[#d4d0c8] border border-[#999] disabled:opacity-40 hover:bg-[#e0ddd5]">▲</button>
      </div>
      <div className="flex-1 flex items-center bg-white border border-[#999] px-2 py-0.5 text-[12px] gap-1 min-w-[120px]">
        <span>🖥️</span>
        <span className="text-[#0a246a] truncate">{addressText}</span>
      </div>
      <div className="flex items-center gap-1 bg-white border border-[#999] px-1.5 py-0.5">
        <span className="text-[12px] text-[#888]">🔍</span>
        <input
          ref={searchRef}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search"
          aria-label="Search files"
          className="text-[12px] outline-none w-[92px] bg-transparent"
        />
        {search && (
          <button className="text-[12px] text-[#888] hover:text-black" onClick={() => setSearch('')} aria-label="Clear search">✕</button>
        )}
      </div>
      <div className="flex gap-0.5">
        <button onClick={() => setView('icons')} title="Icons" aria-label="Icons view"
          className={`text-[12px] px-1.5 py-0.5 border border-[#999] ${view === 'icons' ? 'bg-[#c0bdb0]' : 'bg-[#d4d0c8] hover:bg-[#e0ddd5]'}`}>⊞</button>
        <button onClick={() => setView('list')} title="Details" aria-label="Details view"
          className={`text-[12px] px-1.5 py-0.5 border border-[#999] ${view === 'list' ? 'bg-[#c0bdb0]' : 'bg-[#d4d0c8] hover:bg-[#e0ddd5]'}`}>≡</button>
        <button onClick={() => setSideMode((m) => (m === 'folders' ? 'tasks' : 'folders'))} title="Folders" aria-label="Toggle folders pane"
          className={`text-[12px] px-1.5 py-0.5 border border-[#999] ${sideMode === 'folders' ? 'bg-[#c0bdb0]' : 'bg-[#d4d0c8] hover:bg-[#e0ddd5]'}`}>🗂️</button>
      </div>
    </div>
  );

  return (
    <XPWindow
      id="mycomputer"
      menuItems={['File', 'Edit', 'View', 'Favorites', 'Tools', 'Help']}
      menus={menus}
      noPadding
      statusText={`${items.length} object${items.length !== 1 ? 's' : ''}${search ? ' (filtered)' : ''}${selected ? ` · ${selected} selected` : ''}`}
      toolbar={toolbar}
    >
      <div className="flex h-full min-h-0 flex-col text-[12px]">
        {driveBar}
        {/* Breadcrumbs */}
        <div className="flex items-center gap-0.5 px-2 py-0.5 text-[12px] text-[#777] border-b border-[#e0ddd5] flex-wrap flex-shrink-0">
          <button className="hover:underline text-[#0a246a]" onClick={() => navigate([])}>My Computer</button>
          {path.map((p, i) => (
            <span key={i} className="flex items-center gap-0.5">
              <span>›</span>
              <button className="hover:underline text-[#0a246a]" onClick={() => navigate(path.slice(0, i + 1))}>{p}</button>
            </span>
          ))}
        </div>

        {/* Body: task pane + file area */}
        <div className="flex flex-1 min-h-0">
          {/* Left pane */}
          <div className="w-[162px] flex-shrink-0 border-r border-[#c0bdb0] overflow-y-auto hidden sm:block"
            style={{ background: 'linear-gradient(180deg, #7ba3e0 0%, #6a93d6 100%)' }}>
            {sideMode === 'folders' ? (
              <div className="h-full bg-white/95 border-r border-[#aaa] py-1 overflow-auto">
                <div className="px-2 py-1 text-[12px] font-bold text-[#0a246a] border-b border-[#ddd] mb-1">Folders</div>
                {fs.map((node) => (
                  <TreeNode
                    key={node.name}
                    node={node}
                    nodePath={[node.name]}
                    currentPath={path}
                    onNavigate={navigate}
                  />
                ))}
              </div>
            ) : (
              <div className="p-2 space-y-2">
                <div className="rounded-sm overflow-hidden" style={{ background: '#f4f7fd', border: '1px solid #a7bfe8' }}>
                  <div className="px-2 py-1 text-[12px] font-bold text-white" style={{ background: 'linear-gradient(180deg,#3a7fd4,#1a4a8d)' }}>
                    {path.length === 0 ? 'System Tasks' : 'File and Folder Tasks'}
                  </div>
                  <div className="p-1.5 space-y-1">
                    {path.length > 0 && (
                      <>
                        <button className="block text-left text-[12px] text-[#0a246a] hover:underline" onClick={() => openNewDialog('folder')}>✨ Make a new folder</button>
                        <button className="block text-left text-[12px] text-[#0a246a] hover:underline" onClick={() => openNewDialog('text')}>📄 Create a new text document</button>
                      </>
                    )}
                    <button className="block text-left text-[12px] text-[#0a246a] hover:underline" onClick={() => openWindow('about')}>ℹ️ View system information</button>
                    <button className="block text-left text-[12px] text-[#0a246a] hover:underline" onClick={() => openWindow('controlpanel')}>⚙️ Change a setting</button>
                  </div>
                </div>

                <div className="rounded-sm overflow-hidden" style={{ background: '#f4f7fd', border: '1px solid #a7bfe8' }}>
                  <div className="px-2 py-1 text-[12px] font-bold text-white" style={{ background: 'linear-gradient(180deg,#3a7fd4,#1a4a8d)' }}>
                    Other Places
                  </div>
                  <div className="p-1.5 space-y-1">
                    <button className="block text-left text-[12px] text-[#0a246a] hover:underline" onClick={() => navigate(['Local Disk (C:)', 'My Documents'])}>📁 My Documents</button>
                    <button className="block text-left text-[12px] text-[#0a246a] hover:underline" onClick={() => navigate([])}>💻 My Computer</button>
                    <button className="block text-left text-[12px] text-[#0a246a] hover:underline" onClick={() => openWindow('controlpanel')}>⚙️ Control Panel</button>
                    <button className="block text-left text-[12px] text-[#0a246a] hover:underline" onClick={() => openWindow('ie')}>🌐 My Network Places</button>
                  </div>
                </div>

                <div className="rounded-sm overflow-hidden" style={{ background: '#f4f7fd', border: '1px solid #a7bfe8' }}>
                  <div className="px-2 py-1 text-[12px] font-bold text-white" style={{ background: 'linear-gradient(180deg,#3a7fd4,#1a4a8d)' }}>
                    Details
                  </div>
                  <div className="p-1.5 text-[12px] text-[#333]">
                    {selectedItem ? (
                      <>
                        <div className="flex items-center gap-1.5 font-bold mb-1">
                          <span>{selectedItem.icon}</span>
                          <span className="truncate">{selectedItem.name}</span>
                        </div>
                        <div className="text-[#555]">Type: {kindLabel(selectedItem.kind)}</div>
                        {selectedItem.size && <div className="text-[#555]">Size: {selectedItem.size}</div>}
                        {selectedItem.modified && <div className="text-[#555]">Modified: {selectedItem.modified}</div>}
                      </>
                    ) : (
                      <>
                        <div className="font-bold mb-1">{path.length === 0 ? 'My Computer' : currentNode?.name ?? path[path.length - 1]}</div>
                        <div className="text-[#555]">{items.length} object{items.length !== 1 ? 's' : ''}</div>
                        <div className="text-[#555] mt-1">Select an item to see details.</div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* File area */}
          <div
            className="flex-1 overflow-auto p-2 min-h-0 bg-white"
            onContextMenu={(e) => {
              if (e.target === e.currentTarget) {
                e.preventDefault();
                e.stopPropagation();
                setCtxMenu({ x: e.clientX, y: e.clientY, item: null });
              }
            }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelected(null);
            }}
          >
            {view === 'icons' ? (
              <AnimatePresence mode="wait">
                <motion.div key={`${path.join('/')}-${refreshKey}`}
                  className="grid gap-2"
                  style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(76px, 1fr))' }}
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  transition={{ duration: 0.1 }}
                  onContextMenu={(e) => {
                    if (e.target === e.currentTarget) {
                      e.preventDefault();
                      e.stopPropagation();
                      setCtxMenu({ x: e.clientX, y: e.clientY, item: null });
                    }
                  }}
                >
                  {items.map((item) => (
                    <motion.div
                      key={item.name}
                      tabIndex={0}
                      role="button"
                      aria-label={item.name}
                      className="flex flex-col items-center gap-1 p-1.5 rounded cursor-pointer text-center outline-none"
                      style={{
                        background: selected === item.name ? 'rgba(49,106,197,0.3)' : 'transparent',
                        outline: selected === item.name ? '1px dotted #316ac5' : 'none',
                      }}
                      whileHover={{ background: 'rgba(49,106,197,0.15)' }}
                      onClick={() => setSelected(item.name)}
                      onDoubleClick={() => handleDoubleClick(item)}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setSelected(item.name);
                        setCtxMenu({ x: e.clientX, y: e.clientY, item });
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') { e.preventDefault(); handleDoubleClick(item); }
                        if (e.key === 'F2' && item.kind !== 'drive') { e.preventDefault(); openRenameDialog(item); }
                        if (e.key === 'Delete' && item.kind !== 'drive') { e.preventDefault(); setDialogError(null); setDialog({ type: 'delete', item }); }
                      }}
                    >
                      <span className="text-3xl">{item.icon}</span>
                      <span className="text-[12px] leading-tight text-[#0a246a] break-words w-full">{item.name}</span>
                    </motion.div>
                  ))}
                  {items.length === 0 && (
                    <div className="col-span-full text-[12px] text-[#888] text-center py-8">
                      {search ? `No files match "${search}".` : 'This folder is empty.'}
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            ) : (
              <AnimatePresence mode="wait">
                <motion.div key={`${path.join('/')}-${refreshKey}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.1 }}>
                  <div className="grid text-[12px] font-bold px-2 py-0.5 border-b border-[#aaa] select-none"
                    style={{ gridTemplateColumns: '1fr 70px 88px 88px', background: '#d4d0c8' }}>
                    <button className="text-left cursor-pointer" onClick={() => toggleSort('name')}>Name {sortKey === 'name' ? (sortDir === 'asc' ? '▲' : '▼') : ''}</button>
                    <button className="text-left cursor-pointer" onClick={() => toggleSort('type')}>Type {sortKey === 'type' ? (sortDir === 'asc' ? '▲' : '▼') : ''}</button>
                    <button className="text-right cursor-pointer" onClick={() => toggleSort('size')}>Size {sortKey === 'size' ? (sortDir === 'asc' ? '▲' : '▼') : ''}</button>
                    <button className="text-right cursor-pointer" onClick={() => toggleSort('modified')}>Modified {sortKey === 'modified' ? (sortDir === 'asc' ? '▲' : '▼') : ''}</button>
                  </div>
                  {items.map((item) => (
                    <div key={item.name}
                      tabIndex={0}
                      className="grid items-center px-2 py-1 hover:bg-[#316ac5] hover:text-white cursor-pointer border-b border-[#eee] group outline-none"
                      style={{ gridTemplateColumns: '1fr 70px 88px 88px', background: selected === item.name ? '#c8d8f5' : 'transparent' }}
                      onClick={() => setSelected(item.name)}
                      onDoubleClick={() => handleDoubleClick(item)}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setSelected(item.name);
                        setCtxMenu({ x: e.clientX, y: e.clientY, item });
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') { e.preventDefault(); handleDoubleClick(item); }
                        if (e.key === 'F2' && item.kind !== 'drive') { e.preventDefault(); openRenameDialog(item); }
                        if (e.key === 'Delete' && item.kind !== 'drive') { e.preventDefault(); setDialogError(null); setDialog({ type: 'delete', item }); }
                      }}>
                      <span className="flex items-center gap-1.5 text-[12px]"><span>{item.icon}</span><span className="truncate">{item.name}</span></span>
                      <span className="text-[12px] text-[#666] group-hover:text-white/80">{kindLabel(item.kind)}</span>
                      <span className="text-[12px] text-[#666] group-hover:text-white/80 text-right">{item.size ?? '—'}</span>
                      <span className="text-[12px] text-[#666] group-hover:text-white/80 text-right">{item.modified ?? '—'}</span>
                    </div>
                  ))}
                  {items.length === 0 && (
                    <div className="text-[12px] text-[#888] text-center py-8">
                      {search ? `No files match "${search}".` : 'This folder is empty.'}
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            )}
          </div>
        </div>
      </div>

      {/* ── Context menu ── */}
      {ctxMenu && (
        <XPContextMenu
          x={ctxMenu.x}
          y={ctxMenu.y}
          items={ctxMenu.item ? itemMenuItems(ctxMenu.item) : emptyMenuItems}
          onClose={() => setCtxMenu(null)}
          zIndex={300}
        />
      )}

      {/* ── Dialogs ── */}
      {dialog && dialog.type === 'message' && (
        <XPDialog
          title={dialog.title}
          icon="⚠️"
          onClose={() => setDialog(null)}
          buttons={[{ label: 'OK', primary: true, autoFocus: true }]}
          zIndex={420}
        >
          {dialog.message}
        </XPDialog>
      )}

      {dialog && dialog.type === 'props' && (
        <XPDialog
          title={`${dialog.item.name} Properties`}
          icon={dialog.item.icon}
          onClose={() => setDialog(null)}
          buttons={[{ label: 'OK', primary: true, autoFocus: true }]}
          zIndex={420}
        >
          <div className="space-y-1">
            <div><span className="text-[#666] inline-block w-20">Name:</span> {dialog.item.name}</div>
            <div><span className="text-[#666] inline-block w-20">Type:</span> {kindLabel(dialog.item.kind)}</div>
            <div><span className="text-[#666] inline-block w-20">Location:</span> {path.length === 0 ? 'My Computer' : addressText}</div>
            {dialog.item.size && <div><span className="text-[#666] inline-block w-20">Size:</span> {dialog.item.size}</div>}
            {dialog.item.modified && <div><span className="text-[#666] inline-block w-20">Modified:</span> {dialog.item.modified}</div>}
            {dialog.item.children && <div><span className="text-[#666] inline-block w-20">Contains:</span> {dialog.item.children.length} item{dialog.item.children.length !== 1 ? 's' : ''}</div>}
          </div>
        </XPDialog>
      )}

      {dialog && dialog.type === 'rename' && (
        <XPDialog
          title={`Rename ${dialog.item.kind === 'folder' ? 'Folder' : 'File'}`}
          icon="✏️"
          onClose={() => setDialog(null)}
          zIndex={420}
          buttons={[
            { label: 'OK', primary: true, onClick: commitRename },
            { label: 'Cancel', onClick: () => setDialog(null) },
          ]}
        >
          <label className="block mb-1" htmlFor="mc-rename">New name:</label>
          <input
            id="mc-rename"
            autoFocus
            value={nameInput}
            onChange={(e) => { setNameInput(e.target.value); setDialogError(null); }}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); commitRename(); } }}
            className="w-full text-[13px] px-2 py-1 border border-[#7f9db9] outline-none"
            style={{ background: '#fff' }}
          />
          {dialogError && <div className="mt-2 text-[12px] text-[#a40000]">{dialogError}</div>}
        </XPDialog>
      )}

      {dialog && dialog.type === 'new' && (
        <XPDialog
          title={dialog.kind === 'folder' ? 'New Folder' : 'New Text Document'}
          icon={dialog.kind === 'folder' ? '📁' : '📄'}
          onClose={() => setDialog(null)}
          zIndex={420}
          buttons={[
            { label: 'OK', primary: true, onClick: commitNew },
            { label: 'Cancel', onClick: () => setDialog(null) },
          ]}
        >
          <label className="block mb-1" htmlFor="mc-new-name">Name:</label>
          <input
            id="mc-new-name"
            autoFocus
            value={nameInput}
            onChange={(e) => { setNameInput(e.target.value); setDialogError(null); }}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); commitNew(); } }}
            className="w-full text-[13px] px-2 py-1 border border-[#7f9db9] outline-none"
            style={{ background: '#fff' }}
          />
          {dialogError && <div className="mt-2 text-[12px] text-[#a40000]">{dialogError}</div>}
        </XPDialog>
      )}

      {dialog && dialog.type === 'delete' && (
        <XPDialog
          title="Confirm File Delete"
          icon="🗑️"
          onClose={() => setDialog(null)}
          zIndex={420}
          buttons={[
            { label: 'Yes', onClick: commitDelete },
            { label: 'No', primary: true, autoFocus: true, onClick: () => setDialog(null) },
          ]}
        >
          Are you sure you want to delete <strong>{dialog.item.name}</strong>?
        </XPDialog>
      )}
    </XPWindow>
  );
}
