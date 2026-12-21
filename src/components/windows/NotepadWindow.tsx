'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import XPWindow, { type WindowMenuEntry } from '../XPWindow';
import XPDialog from '../XPDialog';
import { ls, STORAGE_KEYS } from '@/utils/storage';
import { useWindows } from '@/context/WindowContext';

const DEFAULT_TEXT = `Welcome to Notepad!

You can use this notepad to jot down notes, copy portfolio details,
or draft a message before sending it via the Contact window.

Tip: Use File > Save As to download your notes as a .txt file.
The current document is saved automatically in this browser.
`;

interface NotepadDoc {
  text: string;
  fileName: string;
}

const MAX_HISTORY = 80;

export default function NotepadWindow() {
  const { closeWindow, openWindow } = useWindows();
  const [text, setText] = useState(DEFAULT_TEXT);
  const [fileName, setFileName] = useState('notes.txt');
  const [wordWrap, setWordWrap] = useState(true);
  const [modified, setModified] = useState(false);
  const [showFindBar, setShowFindBar] = useState(false);
  const [showReplace, setShowReplace] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [replaceQuery, setReplaceQuery] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [caretInfo, setCaretInfo] = useState({ line: 1, col: 1 });
  const [fontSize, setFontSize] = useState(13);
  const [saveDialog, setSaveDialog] = useState(false);
  const [saveName, setSaveName] = useState('notes.txt');
  const [confirmNew, setConfirmNew] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const findRef = useRef<HTMLInputElement>(null);
  const [history, setHistory] = useState<string[]>([DEFAULT_TEXT]);
  const [histIdx, setHistIdx] = useState(0);
  const lastSearchRef = useRef<{ q: string; from: number }>({ q: '', from: -1 });
  const statusTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flash = useCallback((msg: string) => {
    setStatusMsg(msg);
    if (statusTimer.current) clearTimeout(statusTimer.current);
    statusTimer.current = setTimeout(() => setStatusMsg(''), 2500);
  }, []);

  // Restore autosaved document once on mount (client only)
  useEffect(() => {
    const saved = ls.get<NotepadDoc | null>(STORAGE_KEYS.NOTEPAD_DOC, null);
    if (saved && typeof saved.text === 'string') {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setText(saved.text);
      if (saved.fileName) {
        setFileName(saved.fileName);
        setSaveName(saved.fileName);
      }
      setHistory([saved.text]);
      setHistIdx(0);
    }
  }, []);

  // Autosave document whenever it changes (debounced)
  useEffect(() => {
    const id = setTimeout(() => {
      ls.set<NotepadDoc>(STORAGE_KEYS.NOTEPAD_DOC, { text, fileName });
    }, 350);
    return () => clearTimeout(id);
  }, [text, fileName]);

  useEffect(() => () => { if (statusTimer.current) clearTimeout(statusTimer.current); }, []);

  const lineCount = text.split('\n').length;
  const charCount = text.length;

  const updateCaret = useCallback(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    const pos = ta.selectionStart;
    const before = ta.value.substring(0, pos);
    const lines = before.split('\n');
    setCaretInfo({ line: lines.length, col: lines[lines.length - 1].length + 1 });
  }, []);

  const pushHistory = useCallback((value: string) => {
    const next = history.slice(0, histIdx + 1);
    if (next[next.length - 1] === value) return;
    next.push(value);
    if (next.length > MAX_HISTORY) next.shift();
    setHistory(next);
    setHistIdx(next.length - 1);
  }, [history, histIdx]);

  const applyText = useCallback((value: string, markModified = true, recordHistory = true) => {
    setText(value);
    if (markModified) setModified(true);
    if (recordHistory) pushHistory(value);
  }, [pushHistory]);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    setText(value);
    setModified(true);
    pushHistory(value);
    updateCaret();
  };

  const undo = useCallback(() => {
    if (histIdx <= 0) { flash('Nothing to undo'); return; }
    setHistIdx(histIdx - 1);
    setText(history[histIdx - 1]);
    setModified(true);
    updateCaret();
    flash('Undo');
  }, [histIdx, history, flash, updateCaret]);

  const redo = useCallback(() => {
    if (histIdx >= history.length - 1) { flash('Nothing to redo'); return; }
    setHistIdx(histIdx + 1);
    setText(history[histIdx + 1]);
    setModified(true);
    updateCaret();
    flash('Redo');
  }, [histIdx, history, flash, updateCaret]);

  // ── File actions ─────────────────────────────────────────────────────────────
  const resetDocument = () => {
    setText('');
    setHistory(['']);
    setHistIdx(0);
    setModified(false);
    setFileName('Untitled');
    setSaveName('Untitled.txt');
    setConfirmNew(false);
    flash('New document');
  };

  const handleNew = () => {
    if (modified) setConfirmNew(true);
    else resetDocument();
  };

  const handleOpenFile = (file: File) => {
    if (!/\.(txt|md|log|csv|json|js|ts|tsx|py|html|css|xml|yml|yaml)$/i.test(file.name) && file.type && !file.type.startsWith('text/')) {
      setErrorMsg(`"${file.name}" is not a supported text document.`);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const value = String(reader.result ?? '');
      setText(value);
      setModified(false);
      setFileName(file.name);
      setSaveName(file.name);
      setHistory([value]);
      setHistIdx(0);
      flash(`Opened ${file.name}`);
      requestAnimationFrame(updateCaret);
    };
    reader.onerror = () => setErrorMsg(`Could not read "${file.name}".`);
    reader.readAsText(file);
  };

  const handleOpen = () => {
    if (modified) {
      if (!window.confirm('Discard unsaved changes and open another file?')) return;
    }
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.txt,.md,.log,.csv,.json,.js,.ts,.tsx,.py,.html,.css,.xml,.yml,.yaml,text/*';
    input.onchange = () => {
      const file = input.files?.[0];
      if (file) handleOpenFile(file);
    };
    input.click();
  };

  const downloadDocument = (name: string) => {
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveAs = () => {
    setSaveName(fileName === 'Untitled' ? 'Untitled.txt' : fileName);
    setSaveDialog(true);
  };

  const commitSave = (download: boolean) => {
    let name = saveName.trim() || 'notes.txt';
    if (!/\.(txt|md|log|csv|json|js|ts|tsx|py|html|css|xml|yml|yaml)$/i.test(name)) name += '.txt';
    if (/[\\/:*?"<>|]/.test(name)) {
      setErrorMsg('A file name cannot contain any of the following characters: \\ / : * ? " < > |');
      return;
    }
    if (download) downloadDocument(name);
    setFileName(name);
    setSaveName(name);
    setModified(false);
    ls.set<NotepadDoc>(STORAGE_KEYS.NOTEPAD_DOC, { text, fileName: name });
    setSaveDialog(false);
    flash(download ? `Saved as ${name}` : `Saved ${name}`);
  };

  const handleSave = () => {
    if (fileName === 'Untitled') {
      handleSaveAs();
      return;
    }
    commitSave(false);
  };

  // ── Edit actions ─────────────────────────────────────────────────────────────
  const getSelection = () => {
    const ta = textareaRef.current;
    if (!ta) return { start: 0, end: 0, selected: '' };
    return { start: ta.selectionStart, end: ta.selectionEnd, selected: ta.value.substring(ta.selectionStart, ta.selectionEnd) };
  };

  const handleSelectAll = () => {
    textareaRef.current?.focus();
    textareaRef.current?.select();
  };

  const handleCopy = async () => {
    const { selected } = getSelection();
    if (!selected) { flash('Nothing selected'); return; }
    try {
      await navigator.clipboard.writeText(selected);
      flash('Copied');
    } catch {
      document.execCommand('copy');
      flash('Copied');
    }
  };

  const handleCut = async () => {
    const ta = textareaRef.current;
    const { start, end, selected } = getSelection();
    if (!ta || !selected) { flash('Nothing selected'); return; }
    try {
      await navigator.clipboard.writeText(selected).catch(() => document.execCommand('copy'));
    } catch { /* ignore */ }
    const next = text.substring(0, start) + text.substring(end);
    applyText(next);
    requestAnimationFrame(() => {
      ta.focus();
      ta.setSelectionRange(start, start);
      updateCaret();
    });
    flash('Cut');
  };

  const handlePaste = async () => {
    const ta = textareaRef.current;
    if (!ta) return;
    let clip = '';
    try {
      clip = await navigator.clipboard.readText();
    } catch {
      flash('Clipboard access denied — press Ctrl+V instead');
      ta.focus();
      return;
    }
    if (!clip) { flash('Clipboard is empty'); return; }
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const next = text.substring(0, start) + clip + text.substring(end);
    applyText(next);
    const caret = start + clip.length;
    requestAnimationFrame(() => {
      ta.focus();
      ta.setSelectionRange(caret, caret);
      updateCaret();
    });
    flash('Pasted');
  };

  const handleDelete = () => {
    const ta = textareaRef.current;
    const { start, end } = getSelection();
    if (!ta || start === end) return;
    applyText(text.substring(0, start) + text.substring(end));
    requestAnimationFrame(() => {
      ta.focus();
      ta.setSelectionRange(start, start);
      updateCaret();
    });
  };

  const handleTimestamp = () => {
    const now = new Date();
    const ts = `${now.toLocaleTimeString()} ${now.toLocaleDateString()}`;
    const ta = textareaRef.current;
    if (!ta) return;
    const pos = ta.selectionStart;
    const next = text.substring(0, pos) + ts + text.substring(ta.selectionEnd);
    applyText(next);
    const caret = pos + ts.length;
    requestAnimationFrame(() => {
      ta.focus();
      ta.setSelectionRange(caret, caret);
      updateCaret();
    });
    flash('Time/Date inserted');
  };

  // ── Find / Replace ───────────────────────────────────────────────────────────
  const findNext = useCallback((fromOverride?: number) => {
    const q = findQuery;
    if (!q) { findRef.current?.focus(); return; }
    const lowerText = text.toLowerCase();
    const lowerQ = q.toLowerCase();
    const start = fromOverride ?? (() => {
      const ta = textareaRef.current;
      return ta ? ta.selectionEnd : 0;
    })();
    let idx = lowerText.indexOf(lowerQ, start);
    if (idx === -1) idx = lowerText.indexOf(lowerQ, 0);
    if (idx === -1) { flash(`Cannot find "${q}"`); return; }
    const ta = textareaRef.current;
    if (!ta) return;
    ta.focus();
    ta.setSelectionRange(idx, idx + q.length);
    lastSearchRef.current = { q, from: idx + q.length };
    updateCaret();
    flash(`Found at ${idx + 1}`);
  }, [findQuery, text, flash, updateCaret]);

  const replaceOne = () => {
    if (!findQuery) return;
    const ta = textareaRef.current;
    if (!ta) return;
    const { start, end, selected } = getSelection();
    if (selected.toLowerCase() === findQuery.toLowerCase()) {
      const next = text.substring(0, start) + replaceQuery + text.substring(end);
      applyText(next);
      const caret = start + replaceQuery.length;
      requestAnimationFrame(() => {
        ta.focus();
        ta.setSelectionRange(caret, caret);
        lastSearchRef.current = { q: findQuery, from: caret };
        findNext(caret);
      });
    } else {
      findNext();
    }
  };

  const replaceAll = () => {
    if (!findQuery) return;
    const escaped = findQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(escaped, 'gi');
    const matches = text.match(re);
    if (!matches || matches.length === 0) { flash(`Cannot find "${findQuery}"`); return; }
    applyText(text.replace(re, replaceQuery));
    flash(`Replaced ${matches.length} occurrence${matches.length !== 1 ? 's' : ''}`);
  };

  const openFind = (withReplace: boolean) => {
    setShowFindBar(true);
    setShowReplace(withReplace);
    requestAnimationFrame(() => findRef.current?.focus());
  };

  // ── Format / View ────────────────────────────────────────────────────────────
  const setFont = (size: number) => {
    setFontSize(size);
    flash(`Font size ${size}px`);
  };

  const onTextareaKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const mod = e.ctrlKey || e.metaKey;
    if (!mod) return;
    const key = e.key.toLowerCase();
    if (key === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
    else if (key === 'y' || (key === 'z' && e.shiftKey)) { e.preventDefault(); redo(); }
    else if (key === 's') { e.preventDefault(); handleSave(); }
    else if (key === 'f') { e.preventDefault(); openFind(false); }
    else if (key === 'h') { e.preventDefault(); openFind(true); }
    else if (key === 'a') { e.preventDefault(); handleSelectAll(); }
  };

  const menus: Record<string, WindowMenuEntry[]> = {
    File: [
      { label: 'New', action: handleNew },
      { label: 'Open…', action: handleOpen },
      { label: 'Save', shortcut: 'Ctrl+S', action: handleSave },
      { label: 'Save As…', action: handleSaveAs },
      '---',
      { label: 'Download Copy', action: () => downloadDocument(fileName) },
      { label: 'Print…', action: () => window.print() },
      '---',
      { label: 'Close', action: () => closeWindow('notepad') },
    ],
    Edit: [
      { label: 'Undo', shortcut: 'Ctrl+Z', disabled: histIdx <= 0, action: undo },
      { label: 'Redo', shortcut: 'Ctrl+Y', disabled: histIdx >= history.length - 1, action: redo },
      '---',
      { label: 'Cut', shortcut: 'Ctrl+X', action: () => { void handleCut(); } },
      { label: 'Copy', shortcut: 'Ctrl+C', action: () => { void handleCopy(); } },
      { label: 'Paste', shortcut: 'Ctrl+V', action: () => { void handlePaste(); } },
      { label: 'Delete', shortcut: 'Del', action: handleDelete },
      '---',
      { label: 'Find…', shortcut: 'Ctrl+F', action: () => openFind(false) },
      { label: 'Find Next', shortcut: 'F3', action: () => findNext() },
      { label: 'Replace…', shortcut: 'Ctrl+H', action: () => openFind(true) },
      '---',
      { label: 'Select All', shortcut: 'Ctrl+A', action: handleSelectAll },
      { label: 'Time/Date', shortcut: 'F5', action: handleTimestamp },
    ],
    Format: [
      { label: 'Word Wrap', action: () => { setWordWrap((p) => !p); flash(`Word Wrap ${wordWrap ? 'off' : 'on'}`); } },
      '---',
      { label: 'Font: Small (12px)', action: () => setFont(12) },
      { label: 'Font: Normal (13px)', action: () => setFont(13) },
      { label: 'Font: Medium (15px)', action: () => setFont(15) },
      { label: 'Font: Large (18px)', action: () => setFont(18) },
    ],
    View: [
      { label: showFindBar ? 'Hide Find Bar' : 'Find Bar', action: () => setShowFindBar((p) => !p) },
      { label: showReplace ? 'Hide Replace' : 'Replace Bar', action: () => { setShowFindBar(true); setShowReplace((p) => !p); } },
      '---',
      { label: 'Status Bar', action: () => flash(`${lineCount} lines · ${charCount} characters`) },
    ],
    Help: [
      { label: 'About Notepad', action: () => setErrorMsg('Notepad for NischalOS XP — autosaves your notes in this browser. Use File > Save As to download a copy.') },
      { label: 'Keyboard Shortcuts', action: () => openWindow('shortcuts') },
    ],
  };

  return (
    <XPWindow
      id="notepad"
      menuItems={['File', 'Edit', 'Format', 'View', 'Help']}
      menus={menus}
      noPadding
      statusText={`${statusMsg || `Ln ${caretInfo.line}, Col ${caretInfo.col}`} | ${lineCount} lines · ${charCount} chars${modified ? ' · Modified' : ''}`}
    >
      <div className="flex flex-col h-full" style={{ fontFamily: 'Tahoma, sans-serif', minHeight: 0 }}>
        {/* Find / Replace bar */}
        {showFindBar && (
          <div className="flex flex-col gap-1 px-2 py-1.5 bg-[#f0f0e8] border-b border-[#bbb] flex-shrink-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[12px] w-14">Find:</span>
              <input
                ref={findRef}
                className="border border-[#999] px-1.5 text-[12px] bg-white outline-none flex-1 h-[22px]"
                value={findQuery}
                onChange={(e) => setFindQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); findNext(); } if (e.key === 'Escape') setShowFindBar(false); }}
                placeholder="Search text…"
                aria-label="Find text"
              />
              <button className="text-[12px] px-2 border border-[#999] bg-[#d4d0c8] hover:bg-[#e0ddd5] h-[22px]" onClick={() => findNext()}>Find Next</button>
              {!showReplace && (
                <button className="text-[12px] px-2 border border-[#999] bg-[#d4d0c8] hover:bg-[#e0ddd5] h-[22px]" onClick={() => setShowReplace(true)}>Replace…</button>
              )}
              <button className="text-[12px] px-1.5 hover:opacity-70" onClick={() => setShowFindBar(false)} aria-label="Close find bar">✕</button>
            </div>
            {showReplace && (
              <div className="flex items-center gap-1.5">
                <span className="text-[12px] w-14">Replace:</span>
                <input
                  className="border border-[#999] px-1.5 text-[12px] bg-white outline-none flex-1 h-[22px]"
                  value={replaceQuery}
                  onChange={(e) => setReplaceQuery(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); replaceOne(); } if (e.key === 'Escape') setShowReplace(false); }}
                  placeholder="Replace with…"
                  aria-label="Replace text"
                />
                <button className="text-[12px] px-2 border border-[#999] bg-[#d4d0c8] hover:bg-[#e0ddd5] h-[22px]" onClick={replaceOne}>Replace</button>
                <button className="text-[12px] px-2 border border-[#999] bg-[#d4d0c8] hover:bg-[#e0ddd5] h-[22px]" onClick={replaceAll}>Replace All</button>
              </div>
            )}
          </div>
        )}

        {/* Textarea */}
        <textarea
          ref={textareaRef}
          className="flex-1 resize-none outline-none bg-white p-1.5"
          style={{
            fontFamily: 'Courier New, monospace',
            fontSize,
            lineHeight: 1.5,
            whiteSpace: wordWrap ? 'pre-wrap' : 'pre',
            overflowWrap: wordWrap ? 'break-word' : 'normal',
            overflowX: wordWrap ? 'hidden' : 'auto',
            minHeight: 0,
            border: 'none',
          }}
          value={text}
          onChange={handleChange}
          onKeyUp={updateCaret}
          onClick={updateCaret}
          onKeyDown={onTextareaKeyDown}
          onSelect={updateCaret}
          spellCheck={false}
          aria-label="Notepad document"
        />

        {/* Office-style status bar */}
        <div
          className="flex items-center justify-between px-2 flex-shrink-0 border-t border-[#b0ada0] gap-2"
          style={{ height: 24, background: '#ece9d8', fontSize: 12, color: '#555' }}
        >
          <span className="truncate">{statusMsg || `Ln ${caretInfo.line}, Col ${caretInfo.col}`}</span>
          <span className="flex items-center gap-2 whitespace-nowrap">
            <span className="hidden sm:inline">{fileName}{modified ? ' *' : ''}</span>
            <span>{lineCount} lines · {charCount} chars</span>
            <span className="hidden md:inline">{wordWrap ? 'Wrap' : 'No wrap'}</span>
          </span>
        </div>
      </div>

      {/* Save As dialog */}
      {saveDialog && (
        <XPDialog
          title="Save As"
          icon="💾"
          onClose={() => setSaveDialog(false)}
          zIndex={430}
          buttons={[
            { label: 'Save', primary: true, onClick: () => commitSave(false) },
            { label: 'Download', onClick: () => commitSave(true) },
            { label: 'Cancel', onClick: () => setSaveDialog(false) },
          ]}
        >
          <label className="block mb-1" htmlFor="notepad-save-name">File name:</label>
          <input
            id="notepad-save-name"
            autoFocus
            value={saveName}
            onChange={(e) => setSaveName(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); commitSave(false); } }}
            className="w-full text-[13px] px-2 py-1 border border-[#7f9db9] outline-none"
            style={{ background: '#fff' }}
          />
          <div className="mt-1 text-[12px] text-[#666]">Save as type: Text Documents (*.txt) · Saved in browser and optionally downloaded.</div>
        </XPDialog>
      )}

      {/* Discard confirmation */}
      {confirmNew && (
        <XPDialog
          title="Notepad"
          icon="⚠️"
          onClose={() => setConfirmNew(false)}
          zIndex={430}
          buttons={[
            { label: 'Save', primary: true, onClick: () => { setConfirmNew(false); handleSave(); } },
            { label: "Don't Save", onClick: resetDocument },
            { label: 'Cancel', onClick: () => setConfirmNew(false) },
          ]}
        >
          Do you want to save changes to <strong>{fileName}</strong>?
        </XPDialog>
      )}

      {/* Message dialog */}
      {errorMsg && (
        <XPDialog
          title="Notepad"
          icon="ℹ️"
          onClose={() => setErrorMsg(null)}
          zIndex={430}
          buttons={[{ label: 'OK', primary: true, autoFocus: true }]}
        >
          {errorMsg}
        </XPDialog>
      )}
    </XPWindow>
  );
}
