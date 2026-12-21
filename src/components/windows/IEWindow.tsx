'use client';

import { useState, useCallback, useRef, useEffect, type KeyboardEvent, type ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import XPWindow, { type WindowMenuEntry } from '../XPWindow';
import XPContextMenu, { type XPContextMenuItem } from '../XPContextMenu';
import { useWindows } from '@/context/WindowContext';
import { showBalloon } from '../BalloonNotification';

// ── Fake pages ────────────────────────────────────────────────────────────────
interface PageContext {
  navigate: (url: string) => void;
}

interface Page {
  title: string;
  render: (ctx: PageContext) => ReactNode;
}

function pageShell(title: string, body: ReactNode) {
  return (
    <div style={{ fontFamily: 'Times New Roman, serif', fontSize: 14, padding: 14, background: '#fff', height: '100%', overflow: 'auto', color: '#111' }}>
      <div style={{ background: 'linear-gradient(180deg,#2c6fca,#1244a8)', padding: '8px 12px', margin: '-14px -14px 14px', color: '#fff', display: 'flex', alignItems: 'baseline', gap: 8 }}>
        <span style={{ fontSize: 18, fontWeight: 'bold' }}>🪟 Microsoft Windows XP</span>
        <span style={{ fontSize: 13, opacity: 0.8 }}>Internet Explorer 6.0</span>
        <span style={{ marginLeft: 'auto', fontSize: 13 }}>{title}</span>
      </div>
      {body}
    </div>
  );
}

function HomeContent({ navigate }: PageContext) {
  return pageShell('Home', (
    <>
      <table width="100%" cellPadding={8} style={{ borderCollapse: 'collapse' }}>
        <tbody>
          <tr>
            <td width="60%" valign="top">
              <h2 style={{ color: '#1244a8', borderBottom: '2px solid #1244a8', paddingBottom: 4 }}>
                Welcome to Nischal&apos;s Portfolio
              </h2>
              <p style={{ lineHeight: 1.6 }}>
                Nischal Bhandari is an <strong>IT Graduate &amp; Full-Stack Developer</strong> from Pokhara, Nepal.
                With 3+ years of experience across IT infrastructure, web development, and language instruction.
              </p>
              <p style={{ lineHeight: 1.6 }}>
                Navigate this portfolio using the desktop icons, or type an address in the bar above.
              </p>
              <h3 style={{ color: '#1244a8' }}>Quick Links</h3>
              <ul style={{ lineHeight: 2 }}>
                {[
                  ['portfolio://about',    '👤 About Me'],
                  ['portfolio://projects', '📂 My Projects'],
                  ['portfolio://contact',  '✉️ Contact'],
                  ['portfolio://skills',   '⚙️ Skills & Technologies'],
                ].map(([href, label]) => (
                  <li key={href}>
                    <a
                      href={href}
                      style={{ color: '#0000cc' }}
                      onClick={(e) => { e.preventDefault(); navigate(href); }}
                    >
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </td>
            <td width="40%" valign="top" style={{ borderLeft: '1px solid #ccc', paddingLeft: 12 }}>
              <h3 style={{ color: '#1244a8', marginTop: 0 }}>Tech Stack</h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                {['JavaScript','Angular','React','Node.js','Python','TypeScript','Next.js','PostgreSQL'].map((t) => (
                  <span key={t} style={{ background: '#dde4f0', border: '1px solid #b8b5a8', padding: '1px 6px', fontSize: 13 }}>{t}</span>
                ))}
              </div>
              <h3 style={{ color: '#1244a8' }}>Fast Facts</h3>
              <table style={{ fontSize: 13, width: '100%' }}>
                <tbody>
                  {[['Location', '🌏 Pokhara, Nepal'], ['Experience', '3+ years'], ['Languages', '4 spoken'], ['Status', '✅ Open to hire']].map(([k,v]) => (
                    <tr key={k}><td style={{ color: '#888', paddingRight: 8 }}>{k}:</td><td><strong>{v}</strong></td></tr>
                  ))}
                </tbody>
              </table>
            </td>
          </tr>
        </tbody>
      </table>
      <hr style={{ borderColor: '#ccc', margin: '12px 0' }} />
      <p style={{ fontSize: 13, color: '#888', textAlign: 'center' }}>
        © 2026 Nischal Bhandari · Pokhara, Nepal · nischalbhandari9825.com.np
      </p>
    </>
  ));
}

function AboutContent({ navigate }: PageContext) {
  return pageShell('About Me', (
    <>
      <h2 style={{ color: '#1244a8', borderBottom: '2px solid #1244a8', paddingBottom: 4 }}>About Nischal Bhandari</h2>
      <p style={{ lineHeight: 1.7 }}>
        I&apos;m an IT graduate and full-stack developer based in Pokhara, Nepal, with 3+ years of experience
        spanning IT infrastructure, web development and language instruction. I enjoy building practical,
        reliable software and keeping systems secure and well documented.
      </p>
      <h3 style={{ color: '#1244a8' }}>What I do</h3>
      <ul style={{ lineHeight: 1.9 }}>
        <li>Full-stack web development (React, Next.js, Angular, Node.js, PostgreSQL)</li>
        <li>IT support, networking and system administration</li>
        <li>Technical documentation and language instruction (English / German)</li>
      </ul>
      <p><a href="portfolio://contact" style={{ color: '#0000cc' }} onClick={(e) => { e.preventDefault(); navigate('portfolio://contact'); }}>→ Get in touch</a></p>
    </>
  ));
}

function ProjectsContent({ navigate }: PageContext) {
  const projects = [
    ['Hospital Management System', 'Role-based patient, appointment and billing management built with Angular and Node.js.'],
    ['E-Commerce Platform', 'Product catalogue, cart and checkout flow with PostgreSQL and a REST API.'],
    ['Network Monitoring Tool', 'Python utility that polls network devices and alerts on outages.'],
    ['Portfolio Website', 'This Windows XP themed portfolio built with Next.js and Tailwind CSS.'],
  ];
  return pageShell('Projects', (
    <>
      <h2 style={{ color: '#1244a8', borderBottom: '2px solid #1244a8', paddingBottom: 4 }}>My Projects</h2>
      {projects.map(([name, desc]) => (
        <div key={name} style={{ marginBottom: 12 }}>
          <h3 style={{ color: '#1244a8', margin: '8px 0 2px' }}>{name}</h3>
          <p style={{ margin: 0, lineHeight: 1.6 }}>{desc}</p>
        </div>
      ))}
      <p style={{ fontSize: 13 }}>See the Projects window for full case studies. <a href="portfolio://contact" style={{ color: '#0000cc' }} onClick={(e) => { e.preventDefault(); navigate('portfolio://contact'); }}>Contact me</a></p>
    </>
  ));
}

function SkillsContent({ navigate }: PageContext) {
  const groups: [string, string[]][] = [
    ['Frontend', ['JavaScript', 'TypeScript', 'React', 'Next.js', 'Angular', 'Tailwind CSS', 'HTML/CSS']],
    ['Backend', ['Node.js', 'Python', 'PostgreSQL', 'REST APIs', 'Express']],
    ['Systems', ['Windows / Linux', 'Networking', 'IT Support', 'Bash', 'Git']],
  ];
  return pageShell('Skills', (
    <>
      <h2 style={{ color: '#1244a8', borderBottom: '2px solid #1244a8', paddingBottom: 4 }}>Skills &amp; Technologies</h2>
      {groups.map(([title, items]) => (
        <div key={title} style={{ marginBottom: 14 }}>
          <h3 style={{ color: '#1244a8', marginBottom: 4 }}>{title}</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
            {items.map((item) => <span key={item} style={{ background: '#dde4f0', border: '1px solid #b8b5a8', padding: '2px 8px', fontSize: 13 }}>{item}</span>)}
          </div>
        </div>
      ))}
      <p><a href="portfolio://projects" style={{ color: '#0000cc' }} onClick={(e) => { e.preventDefault(); navigate('portfolio://projects'); }}>→ View projects</a></p>
    </>
  ));
}

function ContactContent({ navigate }: PageContext) {
  return pageShell('Contact', (
    <>
      <h2 style={{ color: '#1244a8', borderBottom: '2px solid #1244a8', paddingBottom: 4 }}>Contact</h2>
      <p style={{ lineHeight: 1.7 }}>
        Have a project or role in mind? Send a message through the Contact window on the desktop,
        or connect via GitHub / LinkedIn from the Favorites menu.
      </p>
      <table style={{ fontSize: 14, borderCollapse: 'collapse' }}>
        <tbody>
          {[['Location', 'Pokhara, Nepal'], ['Email', 'hello@nischalbhandari9825.com.np'], ['Status', 'Open to opportunities']].map(([k, v]) => (
            <tr key={k}><td style={{ color: '#888', padding: '4px 14px 4px 0' }}>{k}</td><td><strong>{v}</strong></td></tr>
          ))}
        </tbody>
      </table>
      <p><a href="portfolio://home" style={{ color: '#0000cc' }} onClick={(e) => { e.preventDefault(); navigate('portfolio://home'); }}>← Back to home</a></p>
    </>
  ));
}

function BlankContent() {
  return <div style={{ background: '#fff', height: '100%' }} />;
}

function ErrorContent({ url }: { url: string }) {
  return (
    <div style={{ fontFamily: 'Tahoma,Arial,sans-serif', fontSize: 14, padding: 20, background: '#fff', height: '100%' }}>
      <h1 style={{ color: '#c00', fontSize: 18 }}>The page cannot be displayed</h1>
      <hr style={{ borderColor: '#c00' }} />
      <p>The page you are looking for is currently unavailable. The Web site might be experiencing technical difficulties, or you may need to adjust your browser settings.</p>
      <p><strong>URL:</strong> {url}</p>
      <details>
        <summary style={{ color: '#0000cc', cursor: 'pointer' }}>More information</summary>
        <p style={{ fontSize: 13, color: '#555' }}>
          HTTP Error 404 · Page Not Found<br />
          Technical Information: The server returned status code 404.
        </p>
      </details>
    </div>
  );
}

const HOME_URL = 'nischalbhandari9825.com.np';

const PAGES: Record<string, Page> = {
  'nischalbhandari9825.com.np':          { title: 'Nischal Bhandari — Portfolio', render: HomeContent },
  'www.nischalbhandari9825.com.np':      { title: 'Nischal Bhandari — Portfolio', render: HomeContent },
  'portfolio://home':                    { title: 'Nischal Bhandari — Portfolio', render: HomeContent },
  'about:home':                          { title: 'MSN — Your personal internet', render: HomeContent },
  'about:blank':                         { title: 'about:blank', render: BlankContent },
  'portfolio://about':                   { title: 'About Me — Nischal Bhandari', render: AboutContent },
  'portfolio://projects':                { title: 'Projects — Nischal Bhandari', render: ProjectsContent },
  'portfolio://skills':                  { title: 'Skills — Nischal Bhandari', render: SkillsContent },
  'portfolio://contact':                 { title: 'Contact — Nischal Bhandari', render: ContactContent },
};

const FAVORITES: { label: string; url: string }[] = [
  { label: '🏠 Portfolio Home', url: HOME_URL },
  { label: '👤 About Me',       url: 'portfolio://about' },
  { label: '📂 Projects',       url: 'portfolio://projects' },
  { label: '⚙️ Skills',         url: 'portfolio://skills' },
  { label: '✉️ Contact',        url: 'portfolio://contact' },
  { label: 'GitHub Profile',    url: 'https://github.com/nischalbhandari' },
  { label: 'LinkedIn Profile',  url: 'https://linkedin.com/in/nischalbhandari' },
];

const EXTERNAL_PREFIXES = [
  'https://github.com',
  'https://www.github.com',
  'https://linkedin.com',
  'https://www.linkedin.com',
  'https://resend.com',
  'https://vercel.com',
];

interface TabState {
  id: number;
  url: string;
  title: string;
  history: string[];
  histIdx: number;
}

function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return 'about:blank';
  if (/^(about|portfolio):/i.test(trimmed) || /^nischalbhandari9825\.com\.np$/i.test(trimmed)) {
    return trimmed.toLowerCase().startsWith('portfolio:') ? trimmed.toLowerCase() : trimmed.toLowerCase();
  }
  return trimmed.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
}

function titleFor(url: string): string {
  const page = PAGES[url] ?? PAGES[url.toLowerCase()];
  return page ? page.title : `${url} - Error`;
}

// ── Component ─────────────────────────────────────────────────────────────────
export default function IEWindow() {
  const { openWindow, closeWindow } = useWindows();
  const nextTabId = useRef(1);
  const [tabs, setTabs] = useState<TabState[]>([
    { id: 0, url: HOME_URL, title: 'Nischal Bhandari — Portfolio', history: [HOME_URL], histIdx: 0 },
  ]);
  const [activeTab, setActiveTab] = useState(0);
  const [addressInput, setAddressInput] = useState(HOME_URL);
  const [loading, setLoading] = useState(false);
  const [favoritesOpen, setFavoritesOpen] = useState(false);
  const [ctxMenu, setCtxMenu] = useState<{ x: number; y: number } | null>(null);
  const loadTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const tab = tabs.find((t) => t.id === activeTab) ?? tabs[0];
  const currentUrl = tab?.url ?? HOME_URL;
  const histIdx = tab?.histIdx ?? 0;
  const history = tab?.history ?? [HOME_URL];

  useEffect(() => () => { if (loadTimer.current) clearTimeout(loadTimer.current); }, []);

  const updateTab = useCallback((id: number, updater: (t: TabState) => TabState) => {
    setTabs((prev) => prev.map((t) => (t.id === id ? updater(t) : t)));
  }, []);

  const navigateTo = useCallback((rawUrl: string, tabId?: number) => {
    const targetId = tabId ?? activeTab;
    const canonical = rawUrl.trim();
    if (EXTERNAL_PREFIXES.some((p) => canonical.toLowerCase().startsWith(p))) {
      window.open(canonical, '_blank', 'noopener,noreferrer');
      return;
    }
    const url = normalizeUrl(canonical);
    setLoading(true);
    if (loadTimer.current) clearTimeout(loadTimer.current);
    loadTimer.current = setTimeout(() => {
      setLoading(false);
      const title = titleFor(url);
      updateTab(targetId, (t) => {
        const nextHistory = [...t.history.slice(0, t.histIdx + 1), url];
        return { ...t, url, title, history: nextHistory, histIdx: nextHistory.length - 1 };
      });
      if (targetId === activeTab) setAddressInput(url);
    }, 300 + Math.random() * 300);
  }, [activeTab, updateTab, setAddressInput]);

  const goBack = () => {
    if (!tab || histIdx <= 0) return;
    const idx = histIdx - 1;
    const url = history[idx];
    updateTab(tab.id, (t) => ({ ...t, url, histIdx: idx, title: titleFor(url) }));
    setAddressInput(url);
  };

  const goForward = () => {
    if (!tab || histIdx >= history.length - 1) return;
    const idx = histIdx + 1;
    const url = history[idx];
    updateTab(tab.id, (t) => ({ ...t, url, histIdx: idx, title: titleFor(url) }));
    setAddressInput(url);
  };

  const goHome = () => navigateTo(HOME_URL);
  const refresh = () => navigateTo(currentUrl);
  const stop = () => {
    if (loadTimer.current) clearTimeout(loadTimer.current);
    setLoading(false);
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') navigateTo(addressInput);
    if (e.key === 'Escape') { setAddressInput(currentUrl); e.currentTarget.blur(); }
  };

  const addTab = (url = 'about:blank') => {
    const id = nextTabId.current++;
    const title = titleFor(url);
    setTabs((prev) => [...prev, { id, url, title, history: [url], histIdx: 0 }]);
    setActiveTab(id);
    setAddressInput(url);
    setLoading(false);
  };

  const closeTab = (id: number) => {
    setTabs((prev) => {
      const idx = prev.findIndex((t) => t.id === id);
      const remaining = prev.filter((t) => t.id !== id);
      if (remaining.length === 0) {
        const freshId = nextTabId.current++;
        const fresh: TabState = { id: freshId, url: HOME_URL, title: titleFor(HOME_URL), history: [HOME_URL], histIdx: 0 };
        setActiveTab(freshId);
        setAddressInput(HOME_URL);
        return [fresh];
      }
      if (id === activeTab) {
        const nextTab = remaining[Math.max(0, idx - 1)];
        setActiveTab(nextTab.id);
        setAddressInput(nextTab.url);
      }
      return remaining;
    });
  };

  const selectTab = (t: TabState) => {
    setActiveTab(t.id);
    setAddressInput(t.url);
    setLoading(false);
    if (loadTimer.current) clearTimeout(loadTimer.current);
  };

  const clearHistory = () => {
    updateTab(activeTab, (t) => ({ ...t, history: [t.url], histIdx: 0 }));
    showBalloon({ icon: '🌐', title: 'Internet Explorer', message: 'Browsing history has been cleared.' });
  };

  const page = PAGES[currentUrl] ?? PAGES[currentUrl.toLowerCase()];

  const menus: Record<string, WindowMenuEntry[]> = {
    File: [
      { label: 'New Tab', shortcut: 'Ctrl+T', action: () => addTab() },
      { label: 'Close Tab', action: () => closeTab(activeTab) },
      '---',
      { label: 'Open Home Page', action: goHome },
      { label: 'Print…', action: () => window.print() },
      '---',
      { label: 'Close', action: () => closeWindow('ie') },
    ],
    Edit: [
      { label: 'Copy Address', action: () => { navigator.clipboard?.writeText(currentUrl).catch(() => {}); } },
      { label: 'Select Address', action: () => { const el = document.querySelector<HTMLInputElement>('input[aria-label="Address bar"]'); el?.focus(); el?.select(); } },
    ],
    View: [
      { label: 'Back', disabled: histIdx <= 0, action: goBack },
      { label: 'Forward', disabled: histIdx >= history.length - 1, action: goForward },
      { label: 'Stop', disabled: !loading, action: stop },
      { label: 'Refresh', action: refresh },
      { label: 'Home', action: goHome },
      '---',
      { label: 'History', action: () => showBalloon({
        icon: '🕘',
        title: 'Browsing History',
        message: history.slice(0, -1).reverse().slice(0, 3).join(' · ') || 'No earlier pages in this tab.',
      }) },
    ],
    Favorites: [
      ...FAVORITES.map<WindowMenuEntry>((fav) => ({ label: fav.label, action: () => navigateTo(fav.url) })),
      '---',
      { label: 'Add to Favorites', action: () => showBalloon({ icon: '⭐', title: 'Add to Favorites', message: `${titleFor(currentUrl)} was added to your favorites.` }) },
    ],
    Tools: [
      { label: 'Internet Options…', action: () => openWindow('controlpanel') },
      { label: 'Clear Browsing History', action: clearHistory },
      '---',
      { label: 'Windows Update', disabled: true },
    ],
    Help: [
      { label: 'About Internet Explorer', action: () => showBalloon({ icon: '🌐', title: 'About Internet Explorer', message: 'Version 6.0 · Cipher Strength 128-bit · NischalOS XP' }) },
      { label: 'Keyboard Shortcuts', action: () => openWindow('shortcuts') },
    ],
  };

  const pageMenuItems: XPContextMenuItem[] = [
    { label: 'Back', icon: '◀', disabled: histIdx <= 0, action: goBack },
    { label: 'Forward', icon: '▶', disabled: histIdx >= history.length - 1, action: goForward },
    { label: 'Refresh', icon: '🔄', action: refresh },
    { separator: true },
    { label: 'Add to Favorites', icon: '⭐', action: () => showBalloon({ icon: '⭐', title: 'Add to Favorites', message: `${titleFor(currentUrl)} was added to your favorites.` }) },
    { label: 'Properties', icon: 'ℹ️', action: () => showBalloon({ icon: 'ℹ️', title: 'Page Properties', message: `${titleFor(currentUrl)} · ${currentUrl}` }) },
  ];

  const toolbar = (
    <div>
      {/* Tab bar */}
      <div className="flex items-end gap-0.5 px-1 pt-0.5 overflow-x-auto" style={{ background: '#d4d0c8', borderBottom: '1px solid #aaa' }}>
        {tabs.map((t) => (
          <div key={t.id}
            className="flex items-center gap-1 px-2.5 py-1 text-[12px] cursor-pointer border-t border-x max-w-[130px] flex-shrink-0"
            style={{
              background: t.id === activeTab ? '#ece9d8' : '#c0bdb0',
              borderColor: '#999',
              borderBottomColor: t.id === activeTab ? '#ece9d8' : '#999',
              marginBottom: t.id === activeTab ? -1 : 0,
              zIndex: t.id === activeTab ? 1 : 0,
              position: 'relative',
            }}
            onClick={() => selectTab(t)}
            onAuxClick={(e) => { if (e.button === 1) { e.preventDefault(); closeTab(t.id); } }}
            title={t.title}
          >
            <span className="text-[12px]">{PAGES[t.url] ? '🌐' : '⚠️'}</span>
            <span className="truncate">{t.title.split(' — ')[0]}</span>
            <button
              className="text-[12px] text-[#888] hover:text-red-600 ml-0.5 leading-none"
              aria-label={`Close tab ${t.title}`}
              onClick={(e) => { e.stopPropagation(); closeTab(t.id); }}
            >✕</button>
          </div>
        ))}
        <button onClick={() => addTab()} className="px-2 py-1 text-[14px] text-[#555] hover:text-black flex-shrink-0" title="New Tab" aria-label="New tab">+</button>
      </div>

      {/* Navigation bar */}
      <div className="bg-[#ece9d8] border-b border-[#aaa] px-2 py-1 flex items-center gap-1.5 flex-wrap sm:flex-nowrap">
        <div className="flex gap-0.5 flex-shrink-0">
          <button onClick={goBack} disabled={histIdx <= 0} title="Back" aria-label="Back"
            className="text-[12px] px-1.5 py-0.5 bg-[#d4d0c8] border border-[#999] hover:bg-[#e0ddd5] disabled:opacity-40">◀</button>
          <button onClick={goForward} disabled={histIdx >= history.length - 1} title="Forward" aria-label="Forward"
            className="text-[12px] px-1.5 py-0.5 bg-[#d4d0c8] border border-[#999] hover:bg-[#e0ddd5] disabled:opacity-40">▶</button>
          <button onClick={stop} disabled={!loading} title="Stop" aria-label="Stop"
            className="text-[12px] px-1.5 py-0.5 bg-[#d4d0c8] border border-[#999] hover:bg-[#e0ddd5] disabled:opacity-40">✕</button>
          <button onClick={refresh} title="Refresh" aria-label="Refresh"
            className="text-[12px] px-1.5 py-0.5 bg-[#d4d0c8] border border-[#999] hover:bg-[#e0ddd5]">🔄</button>
          <button onClick={goHome} title="Home" aria-label="Home"
            className="text-[12px] px-1.5 py-0.5 bg-[#d4d0c8] border border-[#999] hover:bg-[#e0ddd5]">🏠</button>
        </div>
        <div className="text-[12px] text-[#555] flex-shrink-0">Address</div>
        <div className="flex-1 flex items-center bg-white border border-[#999] px-1 py-0.5 gap-1 min-w-[120px]">
          <span className="text-[12px] text-[#555]">🌐</span>
          <input
            className="flex-1 text-[12px] outline-none bg-transparent min-w-0"
            value={addressInput}
            onChange={(e) => setAddressInput(e.target.value)}
            onKeyDown={onKey}
            aria-label="Address bar"
            spellCheck={false}
          />
        </div>
        <button onClick={() => navigateTo(addressInput)}
          className="text-[12px] px-2 py-0.5 bg-[#d4d0c8] border border-[#999] hover:bg-[#e0ddd5] flex-shrink-0">
          Go
        </button>
      </div>

      {/* Links bar */}
      <div className="flex items-center gap-1 px-2 py-0.5 bg-[#ece9d8] border-b border-[#aaa] text-[12px] overflow-x-auto flex-shrink-0" style={{ background: '#f3f1e8' }}>
        <button
          className="flex items-center gap-1 px-1.5 py-0.5 border border-transparent hover:border-[#999] hover:bg-white cursor-pointer flex-shrink-0"
          onClick={() => setFavoritesOpen((v) => !v)}
          aria-expanded={favoritesOpen}
        >
          ⭐ Favorites ▾
        </button>
        <div className="w-px h-3.5 bg-[#bbb] flex-shrink-0" />
        {FAVORITES.slice(0, 5).map((fav) => (
          <button
            key={fav.url}
            className="px-1.5 py-0.5 border border-transparent hover:border-[#999] hover:bg-white cursor-pointer whitespace-nowrap flex-shrink-0"
            onClick={() => navigateTo(fav.url)}
            title={fav.url}
          >
            {fav.label}
          </button>
        ))}
      </div>
      {favoritesOpen && (
        <div className="absolute left-2 top-[88px] z-40 min-w-[210px] py-1 shadow-lg" style={{ background: '#ece9d8', border: '1px solid #7f9db9' }}>
          <div className="px-2 py-0.5 text-[12px] font-bold text-[#555] border-b border-[#c0bdb0]">Favorites</div>
          {FAVORITES.map((fav) => (
            <button
              key={fav.url}
              className="block w-full text-left px-3 py-1 text-[12px] hover:bg-[#316ac5] hover:text-white"
              onClick={() => { setFavoritesOpen(false); navigateTo(fav.url); }}
            >
              {fav.label}
            </button>
          ))}
          <div className="border-t border-[#c0bdb0] my-0.5" />
          <button
            className="block w-full text-left px-3 py-1 text-[12px] hover:bg-[#316ac5] hover:text-white"
            onClick={() => { setFavoritesOpen(false); showBalloon({ icon: '⭐', title: 'Add to Favorites', message: `${titleFor(currentUrl)} was added to your favorites.` }); }}
          >
            ➕ Add to Favorites…
          </button>
        </div>
      )}

      {/* Loading bar */}
      <AnimatePresence>
        {loading && (
          <motion.div className="h-0.5 bg-[#316ac5] origin-left"
            initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.8 }} />
        )}
      </AnimatePresence>
    </div>
  );

  const navigateCallback = useCallback((url: string) => navigateTo(url), [navigateTo]);

  return (
    <XPWindow
      id="ie"
      menuItems={['File', 'Edit', 'View', 'Favorites', 'Tools', 'Help']}
      menus={menus}
      statusText={loading ? 'Opening page…' : `Done | ${tabs.length} tab${tabs.length !== 1 ? 's' : ''} | Internet | Protected Mode: Off`}
      toolbar={toolbar}
      noPadding
    >
      <div
        className="w-full h-full overflow-auto relative"
        style={{ background: '#fff' }}
        onContextMenu={(e) => {
          e.preventDefault();
          setCtxMenu({ x: e.clientX, y: e.clientY });
        }}
      >
        {loading ? (
          <div className="flex items-center justify-center h-full text-[#555] text-[13px]">
            <div className="text-center">
              <div className="text-3xl mb-3">🌐</div>
              <div>Opening {currentUrl}…</div>
            </div>
          </div>
        ) : page ? (
          <div key={`${currentUrl}-${tab?.id}`} className="h-full">
            {/* eslint-disable-next-line react-hooks/refs */}
            {page.render({ navigate: navigateCallback })}
          </div>
        ) : (
          <ErrorContent url={currentUrl} />
        )}
      </div>

      {ctxMenu && (
        <XPContextMenu
          x={ctxMenu.x}
          y={ctxMenu.y}
          items={pageMenuItems}
          onClose={() => setCtxMenu(null)}
          zIndex={300}
        />
      )}
    </XPWindow>
  );
}
