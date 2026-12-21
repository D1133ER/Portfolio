'use client';

import { useEffect, useId, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { playClick } from '@/utils/sounds';

export interface XPDialogButton {
  label: string;
  onClick?: () => void;
  primary?: boolean;
  autoFocus?: boolean;
}

interface XPDialogProps {
  title: string;
  icon?: string;
  children: ReactNode;
  buttons?: XPDialogButton[];
  onClose?: () => void;
  width?: number;
  zIndex?: number;
}

/**
 * Reusable Windows XP–style modal dialog for errors, warnings and properties.
 * Rendered with `position: fixed` so it can be used from inside a window or the desktop.
 */
export default function XPDialog({
  title,
  icon = 'ℹ️',
  children,
  buttons,
  onClose,
  width = 360,
  zIndex = 400,
}: XPDialogProps) {
  const titleId = useId();

  useEffect(() => {
    if (!onClose) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  const resolvedButtons: XPDialogButton[] = buttons && buttons.length > 0
    ? buttons
    : [{ label: 'OK', primary: true, autoFocus: true }];

  if (typeof document === 'undefined') return null;
  const overlayZ = zIndex + 9000;

  return createPortal(
    <div
      className="fixed inset-0 flex items-center justify-center p-3"
      style={{ zIndex: overlayZ, background: 'rgba(0,0,0,0.25)' }}
      onMouseDown={(e) => { if (e.target === e.currentTarget && onClose) onClose(); }}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="flex flex-col overflow-hidden"
        style={{
          width: `min(${width}px, 94vw)`,
          background: 'var(--win-bg, #ece9d8)',
          border: '2px solid var(--win-border, #0a246a)',
          boxShadow: '4px 4px 18px rgba(0,0,0,0.55)',
          fontFamily: 'Tahoma, sans-serif',
          borderRadius: 5,
        }}
        initial={{ scale: 0.9, opacity: 0, y: 8 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 420, damping: 30 }}
      >
        {/* Title bar */}
        <div
          className="h-[30px] flex items-center justify-between gap-2 px-2 flex-shrink-0"
          style={{ background: 'linear-gradient(180deg, var(--tb-from, #2c6fca) 0%, var(--tb-to, #1244a8) 100%)' }}
        >
          <span id={titleId} className="text-white text-[13px] font-bold truncate" style={{ textShadow: '1px 1px 1px #0a2060' }}>
            {title}
          </span>
          {onClose && (
            <button
              className="w-[22px] h-[22px] rounded-[3px] border text-white text-[12px] font-bold flex items-center justify-center flex-shrink-0"
              style={{ background: 'linear-gradient(180deg,#e86060 0%,#c03030 100%)', borderColor: '#901010' }}
              onClick={onClose}
              aria-label={`Close ${title}`}
            >
              ✕
            </button>
          )}
        </div>

        {/* Body */}
        <div className="flex items-start gap-3 px-4 py-4 text-[13px] text-[#222] leading-relaxed">
          <span className="text-[28px] leading-none flex-shrink-0 mt-0.5" aria-hidden="true">{icon}</span>
          <div className="flex-1 min-w-0 break-words">{children}</div>
        </div>

        {/* Footer buttons */}
        <div
          className="flex justify-end gap-2 px-4 py-2.5 border-t border-[#c0bdb0] flex-shrink-0"
          style={{ background: 'linear-gradient(180deg, #f2efe5 0%, #e2ded3 100%)' }}
        >
          {resolvedButtons.map((b, i) => (
            <button
              key={`${b.label}-${i}`}
              autoFocus={b.autoFocus}
              className="text-[12px] px-4 py-1 border min-w-[72px] cursor-pointer"
              style={{
                background: 'linear-gradient(180deg,#ece9d8 0%,#d4d0c8 100%)',
                borderColor: b.primary ? '#0a246a' : '#888',
                boxShadow: b.primary ? '0 0 0 1px rgba(49,106,197,0.35)' : undefined,
                fontWeight: b.primary ? 'bold' : 'normal',
              }}
              onClick={() => {
                playClick();
                if (b.onClick) b.onClick();
                else onClose?.();
              }}
            >
              {b.label}
            </button>
          ))}
        </div>
      </motion.div>
    </div>,
    document.body,
  );
}
