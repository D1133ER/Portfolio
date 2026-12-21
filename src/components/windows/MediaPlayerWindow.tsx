'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import XPWindow, { type WindowMenuEntry } from '../XPWindow';
import XPDialog from '../XPDialog';
import { jobData } from '@/data/portfolio';
import { ls, STORAGE_KEYS } from '@/utils/storage';
import { useWindows } from '@/context/WindowContext';

// ── Playlist — portfolio career as album tracks ───────────────────────────────
interface Track {
  id:      number;
  title:   string;
  artist:  string;
  album:   string;
  year:    string;
  duration:string;
  desc:    string;
  icon:    string;
  notes:   number[];
}

const TRACKS: Track[] = [
  { id: 1, title: 'Infrastructure Blues',  artist: jobData.kaski.company,      album: 'The IT Years',       year: '2019', duration: '5:21', desc: 'Five years managing hospital IT — servers, networks, and everything in between.', icon: '🏥', notes: [220, 261.6, 329.6, 293.7, 261.6] },
  { id: 2, title: 'Angular Groove',        artist: jobData.searchable.company,  album: 'Frontend Stories',  year: '2021', duration: '3:14', desc: 'Building Angular web apps for a US startup. Clean code and great interfaces.', icon: '💻', notes: [329.6, 392, 493.9, 440, 392] },
  { id: 3, title: 'Bug Hunters Anthem',    artist: jobData.skybase.company,     album: 'Quality Assured',   year: '2024', duration: '2:58', desc: 'Finding the bugs others miss. QA is the unsung hero of software.', icon: '🔬', notes: [261.6, 311.1, 392, 349.2, 311.1] },
  { id: 4, title: 'Full Stack Odyssey',    artist: jobData.infomax.company,     album: 'Modern Stack',      year: '2024', duration: '4:42', desc: 'React + Node + PostgreSQL. From database to UI in one dev.', icon: '🌐', notes: [196, 246.9, 293.7, 392, 329.6] },
  { id: 5, title: 'Guten Morgen Waltz',    artist: jobData.ing.company,         album: 'Deutsch Lessons',   year: '2024', duration: '6:00', desc: 'Teaching German B1 to 20+ students. Sprache ist Macht.', icon: '🇩🇪', notes: [293.7, 349.2, 440, 392, 349.2] },
  { id: 6, title: 'Portfolio.exe Theme',   artist: 'Nischal Bhandari',          album: 'Windows XP Edition',year: '2026', duration: '2:26', desc: 'The soundtrack to this very portfolio. Next.js + Framer Motion + love.', icon: '💾', notes: [392, 493.9, 587.3, 523.3, 493.9] },
];

type VisualizerMode = 'bars' | 'wave' | 'dots';

// ── Animated visualizer ───────────────────────────────────────────────────────
function Visualizer({ playing, accentColor, mode }: { playing: boolean; accentColor: string; mode: VisualizerMode }) {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setTick((t) => t + 1), 120);
    return () => clearInterval(id);
  }, [playing]);

  if (mode === 'wave') {
    const points = Array.from({ length: 24 }, (_, i) => {
      const amp = playing ? 16 : 4;
      const y = 28 + Math.sin(i * 0.6 + tick * 0.4) * amp + Math.cos(i * 0.3 + tick * 0.22) * amp * 0.4;
      return `${(i / 23) * 100},${y}`;
    }).join(' ');
    return (
      <svg viewBox="0 0 100 56" preserveAspectRatio="none" className="w-full block" style={{ height: 56 }} aria-hidden="true">
        <polyline points={points} fill="none" stroke={accentColor} strokeWidth="1.6" strokeLinejoin="round" />
        <polyline points={points} fill="none" stroke={accentColor} strokeWidth="1.6" opacity="0.35" transform="translate(0, 8)" />
      </svg>
    );
  }

  if (mode === 'dots') {
    return (
      <div className="w-full grid gap-x-0.5 gap-y-0.5" style={{ gridTemplateColumns: 'repeat(24, 1fr)', height: 56, alignContent: 'end' }} aria-hidden="true">
        {Array.from({ length: 24 * 5 }, (_, i) => {
          const col = i % 24;
          const row = Math.floor(i / 24);
          const activeRows = playing ? 2 + Math.round(2.5 + Math.sin(col * 0.5 + tick * 0.3) * 1.6) : 1;
          const lit = row >= 5 - activeRows;
          return (
            <div key={i} className="rounded-full" style={{
              height: 6,
              background: lit ? accentColor : '#222',
              opacity: lit ? (playing ? 0.9 : 0.5) : 0.6,
              transition: 'background 0.15s ease, opacity 0.15s ease',
            }} />
          );
        })}
      </div>
    );
  }

  const BAR_COUNT = 28;
  return (
    <div className="flex items-end gap-px w-full" style={{ height: 56 }} aria-hidden="true">
      {Array.from({ length: BAR_COUNT }, (_, i) => {
        const h = playing
          ? 8 + Math.abs(Math.sin(i * 0.47 + tick * 0.25) * 30 + Math.cos(i * 0.31 + tick * 0.18) * 18)
          : 4 + (i % 4) * 2;
        return (
          <div key={i}
            style={{
              flex: 1,
              height: h,
              background: `linear-gradient(to top, ${accentColor}, ${accentColor}88)`,
              transition: playing ? 'height 0.12s ease' : 'height 0.5s ease',
              borderRadius: '1px 1px 0 0',
            }}
          />
        );
      })}
    </div>
  );
}

function fmtTime(s: number) {
  if (!Number.isFinite(s) || s < 0) return '0:00';
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, '0')}`;
}

function parseDuration(d: string) {
  const [m, s] = d.split(':').map(Number);
  return (m || 0) * 60 + (s || 0);
}

// ── Component ─────────────────────────────────────────────────────────────────
export default function MediaPlayerWindow() {
  const { openWindow, closeWindow } = useWindows();
  const [playing,     setPlaying]     = useState(false);
  const [trackIdx,    setTrackIdx]    = useState(0);
  const [elapsed,     setElapsed]     = useState(0);
  const [volume,      setVolumeState] = useState(() => ls.get<number>(STORAGE_KEYS.MEDIA_VOLUME, 80));
  const [muted,       setMuted]       = useState(false);
  const [shuffle,     setShuffle]     = useState(false);
  const [repeat,      setRepeat]      = useState(false);
  const [infoOpen,    setInfoOpen]    = useState(false);
  const [vizMode,     setVizMode]     = useState<VisualizerMode>('bars');
  const [localFile,   setLocalFile]   = useState<{ name: string; url: string } | null>(null);
  const [localElapsed, setLocalElapsed] = useState(0);
  const [localDuration, setLocalDuration] = useState(0);
  const [errorMsg,    setErrorMsg]    = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const synthTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const noteIdxRef = useRef(0);

  const track = TRACKS[trackIdx];
  const totalSecs = localFile ? localDuration : parseDuration(track.duration);
  const currentElapsed = localFile ? localElapsed : elapsed;

  const setVolume = useCallback((v: number) => {
    const next = Math.max(0, Math.min(100, v));
    setVolumeState(next);
    ls.set(STORAGE_KEYS.MEDIA_VOLUME, next);
  }, []);

  // ── Playback timer for built-in tracks ──────────────────────────────────────
  useEffect(() => {
    if (playing && !localFile) {
      timerRef.current = setInterval(() => {
        setElapsed((e) => {
          if (e >= totalSecs) {
            if (repeat) return 0;
            setTrackIdx((i) => (shuffle ? Math.floor(Math.random() * TRACKS.length) : (i + 1) % TRACKS.length));
            return 0;
          }
          return e + 1;
        });
      }, 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [playing, totalSecs, repeat, shuffle, localFile]);

  // ── Web Audio synth for built-in tracks ─────────────────────────────────────
  const stopSynth = useCallback(() => {
    if (synthTimerRef.current) {
      clearInterval(synthTimerRef.current);
      synthTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (playing && !localFile) {
      const AudioContextCtor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioContextCtor) {
        if (!audioCtxRef.current) {
          audioCtxRef.current = new AudioContextCtor();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') void ctx.resume();
        if (!masterGainRef.current) {
          const gain = ctx.createGain();
          gain.connect(ctx.destination);
          masterGainRef.current = gain;
        }
      }
      const notes = track.notes;
      const playNote = () => {
        const ctx = audioCtxRef.current;
        const master = masterGainRef.current;
        if (!ctx || !master) return;
        const freq = notes[noteIdxRef.current % notes.length];
        noteIdxRef.current += 1;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.9, ctx.currentTime + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.55);
        osc.connect(gain);
        gain.connect(master);
        osc.start();
        osc.stop(ctx.currentTime + 0.6);
      };
      playNote();
      synthTimerRef.current = setInterval(playNote, 480);
    } else {
      stopSynth();
    }
    return () => stopSynth();
  }, [playing, localFile, track, stopSynth]);

  // Apply volume/mute to synth master gain
  useEffect(() => {
    const master = masterGainRef.current;
    if (master) {
      master.gain.value = muted ? 0 : (volume / 100) * 0.12;
    }
  }, [volume, muted, playing, localFile]);

  // Apply volume/mute to local audio element
  useEffect(() => {
    const el = audioRef.current;
    if (el) {
      el.volume = muted ? 0 : volume / 100;
      el.muted = muted;
    }
  }, [volume, muted, localFile]);

  // Cleanup audio resources on unmount; revoke local object URL when it changes
  useEffect(() => () => {
    stopSynth();
    if (timerRef.current) clearInterval(timerRef.current);
    audioCtxRef.current?.close().catch(() => {});
  }, [stopSynth]);

  useEffect(() => () => {
    if (localFile) URL.revokeObjectURL(localFile.url);
  }, [localFile]);

  const playPause = useCallback(() => {
    setPlaying((p) => {
      const next = !p;
      if (localFile && audioRef.current) {
        if (next) void audioRef.current.play().catch(() => setPlaying(false));
        else audioRef.current.pause();
      }
      return next;
    });
  }, [localFile]);

  const stop = useCallback(() => {
    setPlaying(false);
    if (localFile && audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setLocalElapsed(0);
    } else {
      setElapsed(0);
    }
  }, [localFile]);

  const goToTrack = useCallback((i: number) => {
    if (localFile && audioRef.current) audioRef.current.pause();
    setLocalFile(null);
    setLocalElapsed(0);
    setLocalDuration(0);
    setTrackIdx(i);
    setElapsed(0);
  }, [localFile]);

  const prev = useCallback(() => {
    const prevIdx = (trackIdx - 1 + TRACKS.length) % TRACKS.length;
    goToTrack(prevIdx);
  }, [trackIdx, goToTrack]);

  const next = useCallback(() => {
    const nextIdx = shuffle ? Math.floor(Math.random() * TRACKS.length) : (trackIdx + 1) % TRACKS.length;
    goToTrack(nextIdx);
  }, [shuffle, trackIdx, goToTrack]);

  const selectTrack = (i: number) => {
    goToTrack(i);
    setPlaying(true);
  };

  const seekTo = (ratio: number) => {
    const clamped = Math.max(0, Math.min(1, ratio));
    if (localFile && audioRef.current) {
      const t = clamped * localDuration;
      audioRef.current.currentTime = t;
      setLocalElapsed(t);
    } else {
      setElapsed(Math.round(clamped * totalSecs));
    }
  };

  const handleOpenAudio = (file: File) => {
    if (!file.type.startsWith('audio/') && !/\.(mp3|wav|ogg|m4a|aac|flac)$/i.test(file.name)) {
      setErrorMsg(`"${file.name}" is not a supported audio file.`);
      return;
    }
    if (localFile) URL.revokeObjectURL(localFile.url);
    if (audioRef.current) audioRef.current.pause();
    const url = URL.createObjectURL(file);
    setLocalFile({ name: file.name, url });
    setLocalElapsed(0);
    setLocalDuration(0);
    setPlaying(false);
  };

  const cycleVisualizer = () => {
    const order: VisualizerMode[] = ['bars', 'wave', 'dots'];
    setVizMode((m) => order[(order.indexOf(m) + 1) % order.length]);
  };

  const progress = totalSecs > 0 ? Math.min(100, (currentElapsed / totalSecs) * 100) : 0;
  const accentColors = ['#00c8ff', '#00ff8c', '#ff6b35', '#c86bff', '#ff3b6b', '#ffcc00'];
  const accent = accentColors[trackIdx % accentColors.length];

  // Keyboard shortcuts (space toggles when not typing)
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.code === 'Space') { e.preventDefault(); playPause(); }
      else if (e.key === 'ArrowRight' && localFile && audioRef.current) {
        audioRef.current.currentTime = Math.min(localDuration, audioRef.current.currentTime + 5);
      } else if (e.key === 'ArrowLeft' && localFile && audioRef.current) {
        audioRef.current.currentTime = Math.max(0, audioRef.current.currentTime - 5);
      } else if (e.key.toLowerCase() === 'm') {
        setMuted((m) => !m);
      } else if (e.key.toLowerCase() === 'n') {
        next();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [playPause, localFile, localDuration, next]);

  const menus: Record<string, WindowMenuEntry[]> = {
    File: [
      { label: 'Open Audio File…', shortcut: 'Ctrl+O', action: () => fileInputRef.current?.click() },
      { label: 'Close Local File', disabled: !localFile, action: () => { if (audioRef.current) audioRef.current.pause(); setLocalFile(null); setPlaying(false); setLocalElapsed(0); setLocalDuration(0); } },
      '---',
      { label: 'Exit', action: () => closeWindow('mediaplayer') },
    ],
    View: [
      { label: 'Visualizer: Bars', action: () => setVizMode('bars') },
      { label: 'Visualizer: Wave', action: () => setVizMode('wave') },
      { label: 'Visualizer: Dots', action: () => setVizMode('dots') },
      '---',
      { label: infoOpen ? 'Hide Track Info' : 'Show Track Info', action: () => setInfoOpen((p) => !p) },
    ],
    Play: [
      { label: playing ? 'Pause' : 'Play', shortcut: 'Space', action: playPause },
      { label: 'Stop', action: stop },
      { label: 'Previous', action: prev },
      { label: 'Next', action: next },
      '---',
      { label: 'Shuffle', action: () => setShuffle((p) => !p) },
      { label: 'Repeat', action: () => setRepeat((p) => !p) },
    ],
    Tools: [
      { label: 'Volume Up', action: () => setVolume(volume + 10) },
      { label: 'Volume Down', action: () => setVolume(volume - 10) },
      { label: muted ? 'Unmute' : 'Mute', action: () => setMuted((m) => !m) },
      '---',
      { label: 'Options…', action: () => openWindow('controlpanel') },
    ],
    Help: [
      { label: 'About Windows Media Player', action: () => setErrorMsg('Windows Media Player for NischalOS XP — built-in tracks play a generated synth melody. Use File > Open Audio File to play your own local audio.') },
      { label: 'Keyboard Shortcuts', action: () => openWindow('shortcuts') },
    ],
  };

  return (
    <XPWindow
      id="mediaplayer"
      menuItems={['File', 'View', 'Play', 'Tools', 'Help']}
      menus={menus}
      statusText={`${playing ? '▶ Playing' : '⏸ Paused'} · ${localFile ? localFile.name : track.title} · ${localFile ? 'Local file' : track.artist}`}
      noPadding
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*"
        className="hidden"
        aria-label="Open audio file"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleOpenAudio(file);
          e.target.value = '';
        }}
      />
      {localFile && (
        <audio
          ref={audioRef}
          src={localFile.url}
          onLoadedMetadata={(e) => setLocalDuration(e.currentTarget.duration || 0)}
          onTimeUpdate={(e) => setLocalElapsed(e.currentTarget.currentTime)}
          onEnded={() => { if (repeat) { if (audioRef.current) { audioRef.current.currentTime = 0; void audioRef.current.play(); } } else { setPlaying(false); setLocalElapsed(0); } }}
          onError={() => { setErrorMsg(`Could not play "${localFile.name}".`); setPlaying(false); }}
        />
      )}

      <div className="flex h-full min-h-0" style={{ background: '#1e1e1e', color: '#fff', fontFamily: 'Tahoma,sans-serif' }}>

        {/* ── Left: Now Playing ── */}
        <div className="flex flex-col w-[220px] flex-shrink-0 border-r border-[#333]">
          {/* Album art / visualizer */}
          <div className="relative flex-shrink-0 overflow-hidden" style={{ height: 140, background: '#111' }}>
            <div className="absolute inset-0 flex items-center justify-center text-6xl opacity-20">
              {localFile ? '🎵' : track.icon}
            </div>
            <div className="absolute bottom-0 left-0 right-0 px-2 pb-1">
              <Visualizer playing={playing} accentColor={accent} mode={vizMode} />
            </div>
            <motion.div className="absolute top-3 right-3 text-3xl"
              animate={playing ? { scale: [1, 1.05, 1] } : { scale: 1 }}
              transition={{ repeat: Infinity, duration: 2 }}>
              {localFile ? '🎵' : track.icon}
            </motion.div>
            <button
              onClick={cycleVisualizer}
              title="Change visualizer"
              aria-label="Change visualizer"
              className="absolute top-2 left-2 text-[12px] px-1.5 py-0.5 rounded-sm bg-black/50 hover:bg-black/80 text-[#ccc]"
            >
              {vizMode === 'bars' ? '▥ Bars' : vizMode === 'wave' ? '〰 Wave' : '⁙ Dots'}
            </button>
          </div>

          {/* Track info */}
          <div className="px-3 py-2 flex-1 min-h-0 overflow-y-auto">
            <div className="text-[13px] font-bold truncate" style={{ color: accent }}>{localFile ? localFile.name : track.title}</div>
            <div className="text-[12px] text-[#aaa] truncate">{localFile ? 'Local audio file' : track.artist}</div>
            <div className="text-[12px] text-[#666] mt-0.5">{localFile ? 'Windows Media Player' : `${track.album} · ${track.year}`}</div>

            <button onClick={() => setInfoOpen((p) => !p)}
              className="text-[12px] text-[#555] hover:text-[#aaa] mt-1 flex items-center gap-0.5">
              {infoOpen ? '▲ Hide info' : '▼ Track info'}
            </button>

            <AnimatePresence>
              {infoOpen && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                  <p className="text-[12px] text-[#888] mt-1 leading-relaxed">
                    {localFile ? 'Playing from your computer. Use the transport controls or Space to pause.' : track.desc}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Progress bar */}
          <div className="px-3 pb-1 flex-shrink-0">
            <div className="h-1.5 bg-[#333] rounded-full overflow-hidden cursor-pointer"
              role="slider"
              aria-label="Seek"
              aria-valuemin={0}
              aria-valuemax={Math.round(totalSecs)}
              aria-valuenow={Math.round(currentElapsed)}
              onClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                seekTo((e.clientX - r.left) / r.width);
              }}>
              <div className="h-full rounded-full" style={{ background: accent, width: `${progress}%`, transition: 'width 0.4s linear' }} />
            </div>
            <div className="flex justify-between text-[12px] text-[#666] mt-0.5">
              <span>{fmtTime(currentElapsed)}</span>
              <span>{totalSecs > 0 ? fmtTime(totalSecs) : '--:--'}</span>
            </div>
          </div>

          {/* Transport controls */}
          <div className="px-3 pb-2 flex items-center justify-center gap-2 flex-shrink-0">
            <motion.button onClick={prev} title="Prev" aria-label="Prev"
              className="w-8 h-8 rounded-full flex items-center justify-center text-sm"
              style={{ background: '#333', color: '#fff' }}
              whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
              ⏮
            </motion.button>
            <motion.button onClick={playPause} title={playing?'Pause':'Play'} aria-label={playing?'Pause':'Play'}
              className="w-8 h-8 rounded-full flex items-center justify-center text-sm"
              style={{ background: playing ? accent : '#333', color: playing ? '#000' : '#fff' }}
              whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
              {playing ? '⏸' : '▶'}
            </motion.button>
            <motion.button onClick={stop} title="Stop" aria-label="Stop"
              className="w-8 h-8 rounded-full flex items-center justify-center text-sm"
              style={{ background: '#333', color: '#fff' }}
              whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
              ⏹
            </motion.button>
            <motion.button onClick={next} title="Next" aria-label="Next"
              className="w-8 h-8 rounded-full flex items-center justify-center text-sm"
              style={{ background: '#333', color: '#fff' }}
              whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
              ⏭
            </motion.button>
          </div>

          {/* Volume + extras */}
          <div className="px-3 pb-2 flex items-center gap-2 flex-shrink-0">
            <button onClick={() => setMuted((m) => !m)} className="text-sm" title={muted ? 'Unmute (M)' : 'Mute (M)'} aria-label={muted ? 'Unmute' : 'Mute'}>
              {muted ? '🔇' : '🔊'}
            </button>
            <input type="range" min={0} max={100} value={muted ? 0 : volume}
              aria-label="Volume"
              onChange={(e) => { setVolume(+e.target.value); setMuted(false); }}
              className="flex-1 h-1 accent-current"
              style={{ accentColor: accent }} />
            <span className="text-[12px] text-[#666] w-7 text-right">{muted ? 0 : volume}</span>
            <button onClick={() => setShuffle((p) => !p)} className="text-[12px] px-1"
              style={{ color: shuffle ? accent : '#555' }} title="Shuffle" aria-pressed={shuffle}>🔀</button>
            <button onClick={() => setRepeat((p) => !p)} className="text-[12px] px-1"
              style={{ color: repeat ? accent : '#555' }} title="Repeat" aria-pressed={repeat}>🔁</button>
          </div>
        </div>

        {/* ── Right: Playlist ── */}
        <div className="flex-1 flex flex-col min-w-0">
          <div className="px-3 py-2 text-[12px] font-bold border-b border-[#333] flex items-center justify-between" style={{ color: accent }}>
            <span>Now Playing — {TRACKS.length} tracks</span>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="text-[12px] px-2 py-0.5 rounded-sm bg-[#333] hover:bg-[#444] text-[#ddd]"
              title="Open a local audio file"
            >
              📂 Open file
            </button>
          </div>
          <div className="flex-1 overflow-y-auto">
            {localFile && (
              <div
                className="flex items-center gap-2 px-3 py-2 cursor-pointer border-b border-[#2a2a2a]"
                style={{ background: '#2e2e3e' }}
                onClick={() => { if (audioRef.current) { if (playing) { audioRef.current.pause(); setPlaying(false); } else { void audioRef.current.play().then(() => setPlaying(true)).catch(() => {}); } } }}
              >
                <div className="w-5 flex-shrink-0 text-center text-[12px]" style={{ color: accent }}>{playing ? '♪' : '■'}</div>
                <span className="text-lg flex-shrink-0">🎵</span>
                <div className="flex-1 min-w-0">
                  <div className="text-[12px] font-bold truncate" style={{ color: accent }}>{localFile.name}</div>
                  <div className="text-[12px] text-[#666] truncate">Local audio file</div>
                </div>
                <div className="text-[12px] text-[#555] flex-shrink-0">Local</div>
              </div>
            )}
            {TRACKS.map((t, i) => {
              const active = i === trackIdx && !localFile;
              return (
                <motion.div key={t.id}
                  className="flex items-center gap-2 px-3 py-2 cursor-pointer border-b border-[#2a2a2a]"
                  style={{ background: active ? '#2e2e3e' : 'transparent' }}
                  whileHover={{ background: '#2a2a2a' }}
                  onClick={() => selectTrack(i)}>
                  <div className="w-5 flex-shrink-0 text-center text-[12px]" style={{ color: active ? accent : '#555' }}>
                    {active && playing ? '♪' : i + 1}
                  </div>
                  <span className="text-lg flex-shrink-0">{t.icon}</span>
                  <div className="flex-1 min-w-0">
                    <div className="text-[12px] font-bold truncate" style={{ color: active ? accent : '#ccc' }}>{t.title}</div>
                    <div className="text-[12px] text-[#666] truncate">{t.artist} · {t.year}</div>
                  </div>
                  <div className="text-[12px] text-[#555] flex-shrink-0">{t.duration}</div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>

      {errorMsg && (
        <XPDialog
          title="Windows Media Player"
          icon="⚠️"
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
