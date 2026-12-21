import { ls, STORAGE_KEYS } from './storage';

export interface DesktopPoint {
  x: number;
  y: number;
}

export type DesktopSortMode = 'name' | 'type' | null;

export interface DesktopLayout {
  /** Free-form icon positions, keyed by desktop item id. */
  positions: Record<string, DesktopPoint>;
  /** When enabled, icons are laid out by the current sort order and drags snap back. */
  autoArrange: boolean;
  /** Snap dropped icons to the nearest grid cell. */
  alignGrid: boolean;
  /** Current desktop sort order; null keeps the authored order. */
  sortMode: DesktopSortMode;
}

export interface CustomDesktopItem {
  id: string;
  label: string;
  icon: string;
  kind: 'folder' | 'text';
  createdAt: string;
}

export const DESKTOP_CELL = {
  width: 80,
  height: 84,
  padX: 8,
  padY: 8,
} as const;

export const DEFAULT_DESKTOP_LAYOUT: DesktopLayout = {
  positions: {},
  autoArrange: false,
  alignGrid: true,
  sortMode: null,
};

function isPoint(value: unknown): value is DesktopPoint {
  if (!value || typeof value !== 'object') return false;
  const point = value as DesktopPoint;
  return Number.isFinite(point.x) && Number.isFinite(point.y);
}

export function getDesktopLayout(): DesktopLayout {
  const raw = ls.get<Partial<DesktopLayout> | null>(STORAGE_KEYS.DESKTOP_LAYOUT, null);
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_DESKTOP_LAYOUT };

  const positions: Record<string, DesktopPoint> = {};
  if (raw.positions && typeof raw.positions === 'object') {
    Object.entries(raw.positions).forEach(([id, point]) => {
      if (isPoint(point)) positions[id] = { x: point.x, y: point.y };
    });
  }

  return {
    positions,
    autoArrange: raw.autoArrange === true,
    alignGrid: raw.alignGrid !== false,
    sortMode: raw.sortMode === 'name' || raw.sortMode === 'type' ? raw.sortMode : null,
  };
}

export function saveDesktopLayout(layout: DesktopLayout, notify = true): void {
  ls.set(STORAGE_KEYS.DESKTOP_LAYOUT, layout);
  if (notify && typeof window !== 'undefined') {
    window.dispatchEvent(new Event('xp:desktop-layout'));
  }
}

export function getCustomDesktopItems(): CustomDesktopItem[] {
  const raw = ls.get<unknown>(STORAGE_KEYS.DESKTOP_ITEMS, []);
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is CustomDesktopItem => {
    if (!item || typeof item !== 'object') return false;
    const candidate = item as CustomDesktopItem;
    return typeof candidate.id === 'string'
      && typeof candidate.label === 'string'
      && (candidate.kind === 'folder' || candidate.kind === 'text');
  });
}

export function saveCustomDesktopItems(items: CustomDesktopItem[]): void {
  ls.set(STORAGE_KEYS.DESKTOP_ITEMS, items);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('xp:desktop-items'));
  }
}

export function addCustomDesktopItem(kind: 'folder' | 'text'): CustomDesktopItem {
  const items = getCustomDesktopItems();
  const base = kind === 'folder' ? 'New Folder' : 'New Text Document';
  const existing = new Set(items.map((item) => item.label));
  let label = kind === 'folder' ? base : `${base}.txt`;
  let n = 2;
  while (existing.has(label)) {
    label = kind === 'folder' ? `${base} (${n})` : `${base} (${n}).txt`;
    n += 1;
  }

  const item: CustomDesktopItem = {
    id: `${kind}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    label,
    icon: kind === 'folder' ? '📁' : '📄',
    kind,
    createdAt: new Date().toISOString(),
  };
  saveCustomDesktopItems([...items, item]);
  return item;
}

export function removeCustomDesktopItem(id: string): void {
  const items = getCustomDesktopItems().filter((item) => item.id !== id);
  saveCustomDesktopItems(items);

  const layout = getDesktopLayout();
  if (layout.positions[id]) {
    delete layout.positions[id];
    saveDesktopLayout(layout);
  }
}

export function snapToGrid(point: DesktopPoint): DesktopPoint {
  return {
    x: DESKTOP_CELL.padX + Math.round((point.x - DESKTOP_CELL.padX) / DESKTOP_CELL.width) * DESKTOP_CELL.width,
    y: DESKTOP_CELL.padY + Math.round((point.y - DESKTOP_CELL.padY) / DESKTOP_CELL.height) * DESKTOP_CELL.height,
  };
}

/** Default icon position for a column-major desktop grid. */
export function gridPosition(index: number, viewportHeight: number): DesktopPoint {
  const usableHeight = Math.max(DESKTOP_CELL.height, viewportHeight - 52);
  const rows = Math.max(1, Math.floor((usableHeight - DESKTOP_CELL.padY) / DESKTOP_CELL.height));
  const column = Math.floor(index / rows);
  const row = index % rows;
  return {
    x: DESKTOP_CELL.padX + column * DESKTOP_CELL.width,
    y: DESKTOP_CELL.padY + row * DESKTOP_CELL.height,
  };
}
