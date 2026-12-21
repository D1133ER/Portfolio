'use client';

import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { WindowId } from '@/types';
import { playClick } from '@/utils/sounds';

const COMMAND_MAP: Record<string, WindowId> = {
  notepad: 'notepad',
  'notepad.exe': 'notepad',
  calc: 'calculator',
  calculator: 'calculator',
  'calc.exe': 'calculator',
  mspaint: 'paint',
  paint: 'paint',
  cmd: 'terminal',
  command: 'terminal',
  'cmd.exe': 'terminal',
  'command.com': 'terminal',
  explorer: 'mycomputer',
  'explorer.exe': 'mycomputer',
  mycomputer: 'mycomputer',
  iexplore: 'ie',
  ie: 'ie',
  wmplayer: 'mediaplayer',
  mediaplayer: 'mediaplayer',
  taskmgr: 'taskmanager',
  'taskmgr.exe': 'taskmanager',
  control: 'controlpanel',
  controlpanel: 'controlpanel',
  winmine: 'minesweeper',
  minesweeper: 'minesweeper',
  help: 'shortcuts',
  about: 'about',
  projects: 'projects',
  contact: 'contact',
  skills: 'skills',
  experience: 'experience',
  education: 'education',
  certs: 'certs',
  ratecard: 'ratecard',
  snippets: 'snippets',
  quiz: 'quiz',
  radar: 'radar',
  timeline: 'timeline',
  shortcuts: 'shortcuts',
};

interface RunDialogProps {
  onClose: () => void;
  onRun: (windowId: WindowId) => void;
}

/** Windows XP–style Run dialog (Start → Run…). */
export default function RunDialog({ onClose, onRun }: RunDialogProps) {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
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

  const submit = () => {
    const raw = value.trim();
    if (!raw) return;
    playClick();
    const normalized = raw.toLowerCase().replace(/^["']|["']$/g, '');
    const mapped = COMMAND_MAP[normalized];
    if (mapped) {
      onRun(mapped);
      onClose();
      return;
    }
    // URLs open in a real browser tab so external links actually work.
    if (/^(https?:\/\/|www\.)/i.test(raw)) {
      const url = raw.startsWith('http') ? raw : `https://${raw}`;
      window.open(url, '_blank', 'noopener,noreferrer');
      onClose();
      return;
    }
    setError(`Windows cannot find '${raw}'. Make sure you typed the name correctly, and then try again.`);
  };

  return (
    <div
      className="fixed inset-0 z-[130] flex items-start justify-center pt-[16vh]"
      style={{ background: 'rgba(0,0,0,0.2)' }}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <motion.div
        role="dialog"
        aria-label="Run"
        className="overflow-hidden"
        style={{
          width: 'min(420px, 94vw)',
          background: '#ece9d8',
          border: '2px solid #0a246a',
          boxShadow: '4px 4px 18px rgba(0,0,0,0.5)',
          borderRadius: 5,
          fontFamily: 'Tahoma, sans-serif',
        }}
        initial={{ scale: 0.9, opacity: 0, y: 8 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 420, damping: 30 }}
      >
        <div
          className="h-[30px] flex items-center justify-between px-2"
          style={{ background: 'linear-gradient(180deg, #2c6fca 0%, #1244a8 100%)' }}
        >
          <span className="text-white text-[13px] font-bold" style={{ textShadow: '1px 1px 1px #0a2060' }}>
            Run
          </span>
          <button
            className="w-[22px] h-[22px] rounded-[3px] border text-white text-[12px] font-bold flex items-center justify-center"
            style={{ background: 'linear-gradient(180deg,#e86060 0%,#c03030 100%)', borderColor: '#901010' }}
            onClick={onClose}
            aria-label="Close Run dialog"
          >
            ✕
          </button>
        </div>

        <div className="p-4">
          <div className="flex items-start gap-3">
            <span className="text-[28px] leading-none flex-shrink-0" aria-hidden="true">🏃</span>
            <p className="text-[13px] text-[#222] leading-snug">
              Type the name of a program, folder, document, or Internet resource, and Windows will open it for you.
            </p>
          </div>

          <div className="mt-4 flex items-center gap-2">
            <label htmlFor="xp-run-input" className="text-[13px] text-[#222] flex-shrink-0">Open:</label>
            <input
              id="xp-run-input"
              ref={inputRef}
              type="text"
              list="xp-run-suggestions"
              value={value}
              onChange={(e) => { setValue(e.target.value); setError(null); }}
              onKeyDown={(e) => { if (e.key === 'Enter') submit(); }}
              className="flex-1 text-[13px] px-2 py-1 border border-[#7f9db9] outline-none"
              style={{ background: '#fff', minWidth: 0 }}
              autoComplete="off"
              aria-label="Open command"
            />
            <datalist id="xp-run-suggestions">
              {['notepad', 'calc', 'mspaint', 'cmd', 'explorer', 'iexplore', 'wmplayer', 'taskmgr', 'control', 'winmine'].map((cmd) => (
                <option key={cmd} value={cmd} />
              ))}
            </datalist>
          </div>

          {error && (
            <p role="alert" className="mt-3 text-[12px] leading-snug text-[#a40000]">
              {error}
            </p>
          )}

          <div className="mt-5 flex justify-end gap-2">
            <button
              className="text-[12px] px-4 py-1 border cursor-pointer"
              style={{
                background: 'linear-gradient(180deg,#ece9d8 0%,#d4d0c8 100%)',
                borderColor: '#0a246a',
                fontWeight: 'bold',
                boxShadow: '0 0 0 1px rgba(49,106,197,0.35)',
              }}
              onClick={submit}
            >
              OK
            </button>
            <button
              className="text-[12px] px-4 py-1 border border-[#888] cursor-pointer"
              style={{ background: 'linear-gradient(180deg,#ece9d8 0%,#d4d0c8 100%)' }}
              onClick={onClose}
            >
              Cancel
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
