'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';

export interface XPContextMenuItem {
  /** Optional leading glyph. */
  icon?: string;
  label?: string;
  /** Right-aligned hint such as `Ctrl+C`. */
  shortcut?: string;
  /** Render as a checked item (e.g. Align to Grid). */
  checked?: boolean;
  disabled?: boolean;
  /** Red text for destructive actions. */
  danger?: boolean;
  /** Nested flyout. */
  submenu?: XPContextMenuItem[];
  action?: () => void;
  /** Draw a divider instead of an item. */
  separator?: boolean;
}

interface XPContextMenuProps {
  x: number;
  y: number;
  items: XPContextMenuItem[];
  onClose: () => void;
  minWidth?: number;
  zIndex?: number;
}

const MENU_BG = '#ece9d8';
const MENU_BORDER = '#888';
const HOVER_BG = '#316ac5';

/**
 * Windows XP–style context menu with nested flyouts, check marks and
 * viewport-aware positioning. Used by the desktop, icons and Explorer.
 */
export default function XPContextMenu({
  x,
  y,
  items,
  onClose,
  minWidth = 176,
  zIndex = 120,
}: XPContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const [openSub, setOpenSub] = useState<number | null>(null);

  useLayoutEffect(() => {
    const el = menuRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const margin = 6;
    const left = Math.max(margin, Math.min(x, window.innerWidth - rect.width - margin));
    const top = Math.max(margin, Math.min(y, window.innerHeight - rect.height - margin));
    setPos({ left, top });
  }, [x, y, items]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const run = useCallback((item: XPContextMenuItem) => {
    if (item.disabled || item.submenu) return;
    onClose();
    item.action?.();
  }, [onClose]);

  if (typeof document === 'undefined') return null;
  const baseZ = zIndex + 9000;

  return createPortal(
    <>
      <div
        className="fixed inset-0"
        style={{ zIndex: baseZ }}
        onClick={onClose}
        onContextMenu={(e) => { e.preventDefault(); onClose(); }}
      />
      <motion.div
        ref={menuRef}
        role="menu"
        className="fixed select-none"
        style={{
          left: pos?.left ?? x,
          top: pos?.top ?? y,
          minWidth,
          visibility: pos ? 'visible' : 'hidden',
          background: MENU_BG,
          border: `1px solid ${MENU_BORDER}`,
          boxShadow: '3px 3px 10px rgba(0,0,0,0.45)',
          fontFamily: 'Tahoma, sans-serif',
          zIndex: baseZ + 1,
          padding: '2px',
        }}
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.08 }}
      >
        {items.map((item, i) => {
          if (item.separator) {
            return <div key={`sep-${i}`} className="h-px bg-[#b0ada0] mx-1 my-1" />;
          }
          const hasSub = Boolean(item.submenu?.length);
          return (
            <div key={`${item.label}-${i}`} className="relative">
              <div
                role="menuitem"
                aria-disabled={item.disabled || undefined}
                aria-haspopup={hasSub || undefined}
                className="flex items-center gap-2 px-2 py-[3px] text-[13px] leading-[18px]"
                style={{
                  color: openSub === i && hasSub
                    ? '#fff'
                    : item.disabled ? '#9a9a92' : item.danger ? '#a40000' : '#111',
                  cursor: item.disabled ? 'default' : 'pointer',
                  background: openSub === i && hasSub ? HOVER_BG : undefined,
                }}
                onMouseEnter={(e) => {
                  setOpenSub(hasSub ? i : null);
                  if (!item.disabled && !hasSub) e.currentTarget.style.background = HOVER_BG;
                  if (!item.disabled && !hasSub) e.currentTarget.style.color = '#fff';
                }}
                onMouseLeave={(e) => {
                  if (!item.disabled && !hasSub) e.currentTarget.style.background = 'transparent';
                  if (!item.disabled && !hasSub) e.currentTarget.style.color = item.danger ? '#a40000' : '#111';
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  run(item);
                }}
              >
                <span className="w-4 text-center flex-shrink-0 text-[12px]" aria-hidden="true">
                  {item.checked ? '✓' : item.icon ?? ''}
                </span>
                <span className="flex-1 whitespace-nowrap">{item.label}</span>
                {item.shortcut && (
                  <span className="text-[12px] opacity-70 ml-4 whitespace-nowrap">{item.shortcut}</span>
                )}
                {hasSub && <span className="text-[12px] ml-2">▸</span>}
              </div>

              {hasSub && openSub === i && (
                <div
                  className="absolute left-full top-[-2px] pl-0.5"
                  onMouseEnter={() => setOpenSub(i)}
                >
                  <div
                    style={{
                      background: MENU_BG,
                      border: `1px solid ${MENU_BORDER}`,
                      boxShadow: '3px 3px 10px rgba(0,0,0,0.45)',
                      minWidth: minWidth - 12,
                      padding: '2px',
                    }}
                  >
                    {item.submenu!.map((sub, si) => (
                      <div key={`${sub.label}-${si}`}>
                        {sub.separator ? (
                          <div className="h-px bg-[#b0ada0] mx-1 my-1" />
                        ) : (
                          <div
                            role="menuitem"
                            aria-disabled={sub.disabled || undefined}
                            className="flex items-center gap-2 px-2 py-[3px] text-[13px] leading-[18px]"
                            style={{
                              color: sub.disabled ? '#9a9a92' : sub.danger ? '#a40000' : '#111',
                              cursor: sub.disabled ? 'default' : 'pointer',
                            }}
                            onMouseEnter={(e) => {
                              if (sub.disabled) return;
                              e.currentTarget.style.background = HOVER_BG;
                              e.currentTarget.style.color = '#fff';
                            }}
                            onMouseLeave={(e) => {
                              if (sub.disabled) return;
                              e.currentTarget.style.background = 'transparent';
                              e.currentTarget.style.color = sub.danger ? '#a40000' : '#111';
                            }}
                            onClick={(e) => {
                              e.stopPropagation();
                              run(sub);
                            }}
                          >
                            <span className="w-4 text-center flex-shrink-0 text-[12px]" aria-hidden="true">
                              {sub.checked ? '✓' : sub.icon ?? ''}
                            </span>
                            <span className="flex-1 whitespace-nowrap">{sub.label}</span>
                            {sub.shortcut && (
                              <span className="text-[12px] opacity-70 ml-4 whitespace-nowrap">{sub.shortcut}</span>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </motion.div>
    </>,
    document.body,
  );
}
