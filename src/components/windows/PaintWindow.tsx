'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import XPWindow, { type WindowMenuEntry } from '../XPWindow';
import XPDialog from '../XPDialog';
import { useWindows } from '@/context/WindowContext';

type Tool = 'pencil' | 'brush' | 'eraser' | 'line' | 'rect' | 'ellipse' | 'fill' | 'spray' | 'picker' | 'text';

const PALETTE = [
  '#000000','#808080','#800000','#808000','#008000','#008080','#000080','#800080',
  '#ffffff','#c0c0c0','#ff0000','#ffff00','#00ff00','#00ffff','#0000ff','#ff00ff',
];

const SIZES = [1, 3, 5, 10, 20];

const TOOL_ICONS: Record<Tool, string> = {
  pencil: '✏️',
  brush:  '🖌️',
  eraser: '🧽',
  line:   '╱',
  rect:   '▭',
  ellipse:'◯',
  fill:   '🪣',
  spray:  '💨',
  picker: '💧',
  text:   'T',
};

const TOOL_LABELS: Record<Tool, string> = {
  pencil: 'Pencil',
  brush: 'Brush',
  eraser: 'Eraser',
  line: 'Line',
  rect: 'Rectangle',
  ellipse: 'Ellipse',
  fill: 'Fill',
  spray: 'Spray',
  picker: 'Colour Picker',
  text: 'Text',
};

const CANVAS_W = 800;
const CANVAS_H = 500;
const MAX_HISTORY = 30;

/** Flood-fill using a scan-line stack algorithm */
function floodFill(ctx: CanvasRenderingContext2D, sx: number, sy: number, fillColor: string) {
  const imgData = ctx.getImageData(0, 0, CANVAS_W, CANVAS_H);
  const data    = imgData.data;
  const idx     = (x: number, y: number) => (y * CANVAS_W + x) * 4;

  const target = data.slice(idx(sx, sy), idx(sx, sy) + 4);
  const fill   = hexToRgba(fillColor);

  if (target[0] === fill[0] && target[1] === fill[1] && target[2] === fill[2]) return;

  const stack: [number, number][] = [[sx, sy]];
  const visited = new Uint8Array(CANVAS_W * CANVAS_H);

  while (stack.length) {
    const [x, y] = stack.pop()!;
    if (x < 0 || x >= CANVAS_W || y < 0 || y >= CANVAS_H) continue;
    const i = y * CANVAS_W + x;
    if (visited[i]) continue;
    const p = idx(x, y);
    if (!colorMatch(data, p, target)) continue;
    visited[i] = 1;
    data[p] = fill[0]; data[p+1] = fill[1]; data[p+2] = fill[2]; data[p+3] = 255;
    stack.push([x+1,y],[x-1,y],[x,y+1],[x,y-1]);
  }
  ctx.putImageData(imgData, 0, 0);
}

function colorMatch(data: Uint8ClampedArray, p: number, target: Uint8ClampedArray | number[]) {
  return data[p]===target[0] && data[p+1]===target[1] && data[p+2]===target[2];
}

function hexToRgba(hex: string): [number,number,number,number] {
  const r = parseInt(hex.slice(1,3),16);
  const g = parseInt(hex.slice(3,5),16);
  const b = parseInt(hex.slice(5,7),16);
  return [r,g,b,255];
}

function rgbToHex(r: number, g: number, b: number): string {
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

export default function PaintWindow() {
  const { closeWindow } = useWindows();
  const canvasRef  = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [tool,    setTool]    = useState<Tool>('pencil');
  const [color,   setColor]   = useState('#000000');
  const [size,    setSize]    = useState(3);
  const [shapeFill, setShapeFill] = useState(false);
  const [statusMsg, setStatus] = useState('Ready');
  const [histVersion, setHistVersion] = useState(0);
  const [textDialog, setTextDialog] = useState<{ x: number; y: number } | null>(null);
  const [textValue, setTextValue] = useState('');
  const [saveDialog, setSaveDialog] = useState(false);
  const [saveName, setSaveName] = useState('paint-nischal.png');
  const [colorDialog, setColorDialog] = useState<string | null>(null);
  const [errorDialog, setErrorDialog] = useState<string | null>(null);

  const [history, setHistory] = useState<ImageData[]>([]);
  const [histIdx, setHistIdx] = useState(-1);
  const isDrawing = useRef(false);
  const startPos = useRef({ x: 0, y: 0 });
  const lastPos = useRef({ x: 0, y: 0 });
  const snapData = useRef<ImageData | null>(null); // snapshot for shape preview

  const canUndo = histIdx > 0;
  const canRedo = histIdx >= 0 && histIdx < history.length - 1;
  void histVersion;

  // ── Init canvas ──────────────────────────────────────────────────────────────
  useEffect(() => {
    const cvs = canvasRef.current;
    if (!cvs) return;
    const ctx = cvs.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    const initial = ctx.getImageData(0, 0, CANVAS_W, CANVAS_H);
    setHistory([initial]);
    setHistIdx(0);
    setHistVersion((v) => v + 1);
  }, []);

  // ── History helpers ───────────────────────────────────────────────────────────
  const saveSnapshot = useCallback(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const snap = ctx.getImageData(0, 0, CANVAS_W, CANVAS_H);
    const trimmed = history.slice(0, histIdx + 1);
    trimmed.push(snap);
    if (trimmed.length > MAX_HISTORY) trimmed.shift();
    setHistory(trimmed);
    setHistIdx(trimmed.length - 1);
    setHistVersion((v) => v + 1);
  }, [history, histIdx]);

  const undo = useCallback(() => {
    if (histIdx <= 0) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    setHistIdx(histIdx - 1);
    ctx.putImageData(history[histIdx - 1], 0, 0);
    setHistVersion((v) => v + 1);
    setStatus('Undo');
  }, [histIdx, history]);

  const redo = useCallback(() => {
    if (histIdx >= history.length - 1) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    setHistIdx(histIdx + 1);
    ctx.putImageData(history[histIdx + 1], 0, 0);
    setHistVersion((v) => v + 1);
    setStatus('Redo');
  }, [histIdx, history]);

  // ── Coordinate helper ─────────────────────────────────────────────────────────
  function getPos(e: React.MouseEvent | React.TouchEvent) {
    const cvs = canvasRef.current!;
    const rect = cvs.getBoundingClientRect();
    const scaleX = CANVAS_W / rect.width;
    const scaleY = CANVAS_H / rect.height;
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    return {
      x: Math.max(0, Math.min(CANVAS_W - 1, Math.round((clientX - rect.left) * scaleX))),
      y: Math.max(0, Math.min(CANVAS_H - 1, Math.round((clientY - rect.top)  * scaleY))),
    };
  }

  function drawShape(ctx: CanvasRenderingContext2D, toolType: Tool, from: {x:number;y:number}, to: {x:number;y:number}) {
    ctx.lineWidth   = size;
    ctx.strokeStyle = color;
    ctx.fillStyle   = color;
    if (toolType === 'line') {
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
    } else if (toolType === 'rect') {
      const w = to.x - from.x;
      const h = to.y - from.y;
      ctx.beginPath();
      ctx.rect(from.x, from.y, w, h);
      if (shapeFill) ctx.fill(); else ctx.stroke();
    } else if (toolType === 'ellipse') {
      const cx = (from.x + to.x) / 2;
      const cy = (from.y + to.y) / 2;
      const rx = Math.abs(to.x - from.x) / 2;
      const ry = Math.abs(to.y - from.y) / 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      if (shapeFill) ctx.fill(); else ctx.stroke();
    }
  }

  // ── Drawing ───────────────────────────────────────────────────────────────────
  const onDown = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    const pos = getPos(e);
    const ctx  = canvasRef.current?.getContext('2d');
    if (!ctx) return;

    if (tool === 'picker') {
      const pixel = ctx.getImageData(pos.x, pos.y, 1, 1).data;
      const picked = rgbToHex(pixel[0], pixel[1], pixel[2]);
      setColor(picked);
      setStatus(`Picked ${picked}`);
      return;
    }

    if (tool === 'text') {
      startPos.current = pos;
      setTextValue('');
      setTextDialog({ x: pos.x, y: pos.y });
      return;
    }

    isDrawing.current = true;
    startPos.current  = pos;
    lastPos.current   = pos;

    if (tool === 'fill') {
      floodFill(ctx, pos.x, pos.y, color);
      saveSnapshot();
      setStatus(`Filled at (${pos.x}, ${pos.y})`);
      isDrawing.current = false;
      return;
    }

    if (tool === 'spray') {
      ctx.fillStyle = color;
      for (let i = 0; i < 14; i++) {
        const angle = Math.random() * Math.PI * 2;
        const r = Math.random() * size * 2.6;
        const sx = Math.round(pos.x + Math.cos(angle) * r);
        const sy = Math.round(pos.y + Math.sin(angle) * r);
        ctx.fillRect(sx, sy, 1, 1);
      }
      return;
    }

    if (tool === 'line' || tool === 'rect' || tool === 'ellipse') {
      snapData.current = ctx.getImageData(0, 0, CANVAS_W, CANVAS_H);
    }

    if (tool === 'pencil' || tool === 'brush' || tool === 'eraser') {
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
      // Draw a dot for single click
      const w = tool === 'eraser' ? size * 3 : tool === 'brush' ? size * 2.25 : size;
      ctx.lineWidth = w;
      ctx.strokeStyle = tool === 'eraser' ? '#ffffff' : color;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineTo(pos.x + 0.01, pos.y);
      ctx.stroke();
    }
  };

  const onMove = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    const pos = getPos(e);
    setStatus(`${pos.x}, ${pos.y}`);
    if (!isDrawing.current) return;
    const ctx  = canvasRef.current?.getContext('2d');
    if (!ctx) return;

    if (tool === 'pencil' || tool === 'brush' || tool === 'eraser') {
      ctx.lineWidth   = tool === 'eraser' ? size * 3 : tool === 'brush' ? size * 2.25 : size;
      ctx.strokeStyle = tool === 'eraser' ? '#ffffff' : color;
      ctx.lineCap     = 'round';
      ctx.lineJoin    = 'round';
      ctx.beginPath();
      ctx.moveTo(lastPos.current.x, lastPos.current.y);
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
    } else if (tool === 'spray') {
      ctx.fillStyle = color;
      for (let i = 0; i < 10; i++) {
        const angle = Math.random() * Math.PI * 2;
        const r = Math.random() * size * 2.6;
        ctx.fillRect(
          Math.round(pos.x + Math.cos(angle) * r),
          Math.round(pos.y + Math.sin(angle) * r),
          1, 1,
        );
      }
    } else if ((tool === 'line' || tool === 'rect' || tool === 'ellipse') && snapData.current) {
      ctx.putImageData(snapData.current, 0, 0);
      drawShape(ctx, tool, startPos.current, pos);
    }
    lastPos.current = pos;
  };

  const onUp = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing.current) return;
    isDrawing.current = false;
    const pos = getPos(e);
    const ctx  = canvasRef.current?.getContext('2d');
    if (!ctx) return;

    if (tool === 'line' || tool === 'rect' || tool === 'ellipse') {
      if (snapData.current) ctx.putImageData(snapData.current, 0, 0);
      drawShape(ctx, tool, startPos.current, pos);
      snapData.current = null;
    }
    saveSnapshot();
    setStatus('Ready');
  };

  // ── Text tool ────────────────────────────────────────────────────────────────
  const commitText = () => {
    if (!textDialog) return;
    const cvs = canvasRef.current;
    const ctx = cvs?.getContext('2d');
    if (!ctx) return;
    const value = textValue.trim();
    if (value) {
      ctx.fillStyle = color;
      const fontPx = Math.max(14, size * 4 + 10);
      ctx.font = `${fontPx}px Tahoma, Arial, sans-serif`;
      ctx.textBaseline = 'top';
      value.split('\n').forEach((line, i) => {
        ctx.fillText(line, textDialog.x, textDialog.y + i * fontPx * 1.2);
      });
      saveSnapshot();
      setStatus('Text added');
    }
    setTextDialog(null);
  };

  // ── Open / Save / Clear / Transform ─────────────────────────────────────────
  const handleSave = () => {
    const cvs = canvasRef.current;
    if (!cvs) return;
    const a = document.createElement('a');
    a.href     = cvs.toDataURL('image/png');
    a.download = saveName.trim() || 'paint-nischal.png';
    if (!/\.png$/i.test(a.download)) a.download += '.png';
    a.click();
    setSaveDialog(false);
    setStatus(`Saved ${a.download}`);
  };

  const handleOpenFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const ctx = canvasRef.current?.getContext('2d');
        if (!ctx) return;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
        const scale = Math.min(CANVAS_W / img.width, CANVAS_H / img.height, 1);
        const w = img.width * scale;
        const h = img.height * scale;
        ctx.drawImage(img, (CANVAS_W - w) / 2, (CANVAS_H - h) / 2, w, h);
        saveSnapshot();
        setStatus(`Opened ${file.name}`);
      };
      img.onerror = () => setErrorDialog(`"${file.name}" is not a valid image file.`);
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleClear = () => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    saveSnapshot();
    setStatus('Canvas cleared');
  };

  const transformImage = (kind: 'flipH' | 'flipV' | 'invert') => {
    const cvs = canvasRef.current;
    const ctx = cvs?.getContext('2d');
    if (!cvs || !ctx) return;
    const snap = ctx.getImageData(0, 0, CANVAS_W, CANVAS_H);
    if (kind === 'invert') {
      const data = snap.data;
      for (let i = 0; i < data.length; i += 4) {
        data[i] = 255 - data[i];
        data[i + 1] = 255 - data[i + 1];
        data[i + 2] = 255 - data[i + 2];
      }
      ctx.putImageData(snap, 0, 0);
    } else {
      const temp = document.createElement('canvas');
      temp.width = CANVAS_W;
      temp.height = CANVAS_H;
      temp.getContext('2d')?.putImageData(snap, 0, 0);
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      if (kind === 'flipH') {
        ctx.translate(CANVAS_W, 0);
        ctx.scale(-1, 1);
      } else {
        ctx.translate(0, CANVAS_H);
        ctx.scale(1, -1);
      }
      ctx.drawImage(temp, 0, 0);
      ctx.restore();
    }
    saveSnapshot();
    setStatus(kind === 'invert' ? 'Colours inverted' : kind === 'flipH' ? 'Flipped horizontally' : 'Flipped vertically');
  };

  // ── Keyboard shortcuts ────────────────────────────────────────────────────────
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing = Boolean(target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable));
      if (typing) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo(); else undo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        setSaveDialog(true);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'o') {
        e.preventDefault();
        fileInputRef.current?.click();
        return;
      }
      if (!e.ctrlKey && !e.altKey && !e.metaKey) {
        const shortcutMap: Record<string, Tool> = {
          p: 'pencil', b: 'brush', e: 'eraser', l: 'line', r: 'rect', o: 'ellipse',
          f: 'fill', s: 'spray', i: 'picker', t: 'text',
        };
        const nextTool = shortcutMap[e.key.toLowerCase()];
        if (nextTool) setTool(nextTool);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [undo, redo]);

  const menus: Record<string, WindowMenuEntry[]> = {
    File: [
      { label: 'New (Clear)', action: handleClear },
      { label: 'Open…', action: () => fileInputRef.current?.click() },
      { label: 'Save As…', action: () => setSaveDialog(true) },
      '---',
      { label: 'Print Preview', action: () => setStatus('Printing is not available in the browser build') },
      { label: 'Exit', action: () => closeWindow('paint') },
    ],
    Edit: [
      { label: 'Undo', disabled: !canUndo, action: undo },
      { label: 'Redo', disabled: !canRedo, action: redo },
      '---',
      { label: 'Clear Image', action: handleClear },
    ],
    Image: [
      { label: 'Flip Horizontal', action: () => transformImage('flipH') },
      { label: 'Flip Vertical', action: () => transformImage('flipV') },
      { label: 'Invert Colours', action: () => transformImage('invert') },
      { label: 'Clear Image', action: handleClear },
    ],
    Colors: [
      { label: 'Black', action: () => setColor('#000000') },
      { label: 'White', action: () => setColor('#ffffff') },
      { label: 'Red', action: () => setColor('#ff0000') },
      { label: 'Blue', action: () => setColor('#0000ff') },
      '---',
      { label: 'Edit Colours…', action: () => setColorDialog(color) },
    ],
  };

  return (
    <XPWindow id="paint" menuItems={['File', 'Edit', 'Image', 'Colors', 'Help']} menus={menus}
      noPadding
      statusText={`${statusMsg} | ${tool} | ${color} | size: ${size}px`}>
      <div className="flex flex-col h-full" style={{ fontFamily: 'Tahoma, sans-serif' }}>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleOpenFile(file);
            e.target.value = '';
          }}
          aria-label="Open image file"
        />

        {/* ── Tool / action bar ── */}
        <div className="flex items-center gap-1 px-1.5 py-1 flex-shrink-0 flex-wrap"
          style={{ background: '#d4d0c8', borderBottom: '1px solid #aaa' }}>

          {/* Tools */}
          <div className="flex gap-0.5 flex-shrink-0 border border-[#999] p-0.5 flex-wrap" style={{ background: '#c0c0c0' }}>
            {(Object.keys(TOOL_ICONS) as Tool[]).map((t) => (
              <button key={t} onClick={() => setTool(t)}
                title={`${TOOL_LABELS[t]} (${t === 'picker' ? 'I' : t.charAt(0).toUpperCase()})`}
                aria-label={TOOL_LABELS[t]}
                aria-pressed={tool === t}
                className="w-8 h-8 flex items-center justify-center text-sm border"
                style={{
                  background: tool === t ? '#808080' : '#c0c0c0',
                  borderColor: tool === t ? '#555 #ddd #ddd #555' : '#ddd #555 #555 #ddd',
                  fontSize: t === 'line' || t === 'rect' || t === 'text' ? 13 : 14,
                  boxShadow: tool === t ? 'inset 1px 1px 2px rgba(0,0,0,0.4)' : undefined,
                }}>
                {TOOL_ICONS[t]}
              </button>
            ))}
          </div>

          <div className="h-7 w-px bg-[#888] mx-0.5 flex-shrink-0" />

          {/* Brush sizes */}
          <div className="flex gap-0.5 flex-shrink-0 items-center border border-[#999] px-1 py-0.5" style={{ background: '#c0c0c0' }}>
            {SIZES.map((s) => (
              <button key={s} onClick={() => setSize(s)} title={`${s}px`} aria-label={`${s}px brush`}
                className="flex items-center justify-center"
                style={{
                  width: 20, height: 20,
                  background: size === s ? '#808080' : '#c0c0c0',
                  border: `1px solid ${size === s ? '#555' : '#aaa'}`,
                }}>
                <div className="rounded-full"
                  style={{ width: Math.min(s * 1.5, 14), height: Math.min(s * 1.5, 14), background: '#000' }} />
              </button>
            ))}
          </div>

          <label className="flex items-center gap-1 text-[12px] flex-shrink-0 select-none cursor-pointer">
            <input
              type="checkbox"
              checked={shapeFill}
              onChange={(e) => setShapeFill(e.target.checked)}
              aria-label="Fill shapes"
            />
            Fill shapes
          </label>

          <div className="h-7 w-px bg-[#888] mx-0.5 flex-shrink-0" />

          {/* Action buttons */}
          <div className="flex gap-1 flex-shrink-0">
            <button onClick={undo} disabled={!canUndo} title="Undo (Ctrl+Z)"
              className="text-[12px] px-2 py-0.5 border border-[#999] disabled:opacity-40"
              style={{ background: 'linear-gradient(180deg,#ece9d8 0%,#d4d0c8 100%)' }}>
              ↩ Undo
            </button>
            <button onClick={redo} disabled={!canRedo} title="Redo (Ctrl+Y)"
              className="text-[12px] px-2 py-0.5 border border-[#999] disabled:opacity-40"
              style={{ background: 'linear-gradient(180deg,#ece9d8 0%,#d4d0c8 100%)' }}>
              ↪ Redo
            </button>
            <button onClick={handleClear}
              className="text-[12px] px-2 py-0.5 border border-[#999]"
              style={{ background: 'linear-gradient(180deg,#ece9d8 0%,#d4d0c8 100%)' }}>
              🗑 Clear
            </button>
            <button onClick={() => fileInputRef.current?.click()}
              className="text-[12px] px-2 py-0.5 border border-[#999]"
              style={{ background: 'linear-gradient(180deg,#ece9d8 0%,#d4d0c8 100%)' }}>
              📂 Open
            </button>
            <button onClick={() => setSaveDialog(true)}
              className="text-[12px] px-2 py-0.5 border border-[#999]"
              style={{ background: 'linear-gradient(180deg,#ece9d8 0%,#d4d0c8 100%)' }}>
              💾 Save
            </button>
          </div>
        </div>

        {/* ── Canvas area ── */}
        <div className="flex-1 overflow-auto" style={{ background: '#808080', padding: 6 }}>
          <div style={{ position: 'relative', display: 'inline-block', cursor: tool === 'picker' ? 'copy' : tool === 'text' ? 'text' : 'crosshair' }}>
            <canvas
              ref={canvasRef}
              width={CANVAS_W}
              height={CANVAS_H}
              style={{ display: 'block', maxWidth: '100%', background: '#fff' }}
              onMouseDown={onDown}
              onMouseMove={onMove}
              onMouseUp={onUp}
              onMouseLeave={(e) => { if (isDrawing.current) onUp(e); }}
              onTouchStart={onDown}
              onTouchMove={onMove}
              onTouchEnd={onUp}
            />
          </div>
        </div>

        {/* ── Colour palette ── */}
        <div className="flex items-center gap-2 px-2 py-1 flex-shrink-0 flex-wrap"
          style={{ background: '#d4d0c8', borderTop: '1px solid #aaa' }}>
          {/* Current colour swatch */}
          <div className="flex-shrink-0 flex items-center gap-1">
            <div className="w-7 h-7 border-2 border-[#555]" style={{ background: color }} title={`Current: ${color}`} />
            <span className="text-[12px] text-[#333]">{color}</span>
          </div>
          <div className="h-6 w-px bg-[#888] flex-shrink-0" />
          {/* Palette swatches */}
          <div className="flex flex-wrap gap-0.5">
            {PALETTE.map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                className="w-5 h-5 flex-shrink-0 border"
                style={{
                  background: c,
                  borderColor: color === c ? '#000' : '#888',
                  borderWidth: color === c ? 2 : 1,
                  boxShadow: color === c ? '0 0 0 1px #fff inset' : undefined,
                }}
                title={c}
                aria-label={`Select colour ${c}`}
              />
            ))}
          </div>
          {/* Custom colour input */}
          <div className="flex items-center gap-1 flex-shrink-0 ml-auto">
            <span className="text-[12px] text-[#555]">Custom:</span>
            <input type="color" value={color} onChange={(e) => setColor(e.target.value)}
              className="w-7 h-6 cursor-pointer border-0 p-0"
              style={{ background: 'none' }} aria-label="Custom colour picker" />
          </div>
        </div>
      </div>

      {/* ── Text tool dialog ── */}
      {textDialog && (
        <XPDialog
          title="Draw Text"
          icon="T"
          onClose={() => setTextDialog(null)}
          zIndex={430}
          buttons={[
            { label: 'OK', primary: true, onClick: commitText },
            { label: 'Cancel', onClick: () => setTextDialog(null) },
          ]}
        >
          <label className="block mb-1" htmlFor="paint-text">Text (Shift+Enter for a new line):</label>
          <textarea
            id="paint-text"
            autoFocus
            rows={3}
            value={textValue}
            onChange={(e) => setTextValue(e.target.value)}
            className="w-full text-[13px] px-2 py-1 border border-[#7f9db9] outline-none"
            style={{ background: '#fff', resize: 'vertical' }}
          />
          <div className="mt-1 text-[12px] text-[#666]">Font size: {Math.max(14, size * 4 + 10)}px · Colour: {color}</div>
        </XPDialog>
      )}

      {/* ── Save As dialog ── */}
      {saveDialog && (
        <XPDialog
          title="Save As"
          icon="💾"
          onClose={() => setSaveDialog(false)}
          zIndex={430}
          buttons={[
            { label: 'Save', primary: true, onClick: handleSave },
            { label: 'Cancel', onClick: () => setSaveDialog(false) },
          ]}
        >
          <label className="block mb-1" htmlFor="paint-save-name">File name:</label>
          <input
            id="paint-save-name"
            autoFocus
            value={saveName}
            onChange={(e) => setSaveName(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleSave(); } }}
            className="w-full text-[13px] px-2 py-1 border border-[#7f9db9] outline-none"
            style={{ background: '#fff' }}
          />
          <div className="mt-1 text-[12px] text-[#666]">Save as type: PNG Image (*.png)</div>
        </XPDialog>
      )}

      {/* ── Edit Colours dialog ── */}
      {colorDialog !== null && (
        <XPDialog
          title="Edit Colours"
          icon="🎨"
          onClose={() => setColorDialog(null)}
          zIndex={430}
          buttons={[
            {
              label: 'OK',
              primary: true,
              onClick: () => {
                if (/^#[0-9a-fA-F]{6}$/.test(colorDialog)) setColor(colorDialog);
                setColorDialog(null);
              },
            },
            { label: 'Cancel', onClick: () => setColorDialog(null) },
          ]}
        >
          <label className="block mb-2" htmlFor="paint-edit-color">Choose a colour (hex):</label>
          <div className="flex items-center gap-2">
            <input
              id="paint-edit-color"
              type="color"
              value={/^#[0-9a-fA-F]{6}$/.test(colorDialog) ? colorDialog : color}
              onChange={(e) => setColorDialog(e.target.value)}
              className="w-12 h-9 cursor-pointer border border-[#7f9db9] p-0.5 bg-white"
            />
            <input
              type="text"
              value={colorDialog}
              onChange={(e) => setColorDialog(e.target.value)}
              className="flex-1 text-[13px] px-2 py-1 border border-[#7f9db9] outline-none"
              style={{ background: '#fff' }}
              aria-label="Colour hex value"
            />
          </div>
        </XPDialog>
      )}

      {/* ── Error dialog ── */}
      {errorDialog && (
        <XPDialog
          title="Paint"
          icon="⚠️"
          onClose={() => setErrorDialog(null)}
          zIndex={430}
          buttons={[{ label: 'OK', primary: true, autoFocus: true }]}
        >
          {errorDialog}
        </XPDialog>
      )}
    </XPWindow>
  );
}
