# Project Overview — Nischal Portfolio

An interactive Windows XP–themed portfolio for **Nischal Bhandari** built with Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, and Framer Motion. Instead of a conventional scrolling page, visitors move through a boot sequence and login screen into a desktop environment with 23 draggable windows, themes, wallpapers, sounds, and a PWA shell.

- **Live URL:** https://nischalbhandari9825.com.np
- **Primary goal:** present a full-stack / IT professional's work in a memorable, technically rich interface while keeping the contact and CV path reliable.

---

## 1. At a Glance

| Area | Current state |
| --- | --- |
| Framework | Next.js 16.1.7 (App Router, Turbopack builds) |
| UI | React 19, TypeScript 5 strict, Tailwind CSS v4, Framer Motion 12 |
| Windows | 23 |
| API routes | 5 (`contact`, `weather`, `og`, `icon`, `shell`) |
| Themes | 5 (Luna, Royale, Silver, Zune, Olive Green) |
| Wallpapers | 6 (Bliss, Luna, Azul, Autumn, Matrix, GuruCOOL) |
| PWA | Manifest + `public/sw.js` service worker + generated icons |
| Persistence | `localStorage` and `sessionStorage` via `src/utils/storage.ts` |
| Contact delivery | Resend HTTP API, fail-loud `503` when `RESEND_API_KEY` is missing |
| Tests / CI | Playwright smoke tests + GitHub Actions (lint, tsc, build, e2e) |
| Docs | This file and `README.md`, both aligned to current implementation |

---

## 2. User Experience Flow

The experience is split into two layers so the first paint never waits on the React framework:

- **Landing shell at `/`** — `src/app/api/shell/route.ts` returns a static HTML document (rewritten from `/` in `next.config.ts`) with inline CSS, SEO tags from `src/lib/seo.ts`, and a small vanilla-JS script. It renders the boot screen and login screen, animates the boot loader and glitch wordmarks, and reveals the login after the boot (immediately for returning visitors). `HAS_VISITED` is stored in `sessionStorage`; the login screen is kept `display:none` until revealed so the boot screen is the only thing laid out on first paint. The login wordmark and welcome line animate transform-only while staying fully opaque, so `"Guru Knows"` / `- GuruCOOL` render as soon as the login is revealed.
- **React app at `/desktop`** — `src/app/desktop/page.tsx` renders `PortfolioApp` (with `initialPhase={enter === '1' ? 'desktop' : undefined}`), so clicking Log In in the shell navigates to `/desktop?enter=1` and lands straight on the desktop. Direct visits to `/desktop` still run the React boot/login phases, and logoff/shutdown/restart stay inside the React app.

Inside the React app:

1. **Boot (`PortfolioApp` → `BootScreen.tsx`)** — XP boot animation with a CSS fade-out; first-time visitors see it once per browser session.
2. **Login (`PortfolioApp` → `LoginScreen.tsx`)** — XP welcome screen with avatar card and "Log In" button; clicking enters the desktop.
3. **Desktop (`Desktop.tsx`)** — wallpaper scene, desktop icons, taskbar, onboarding tips, Alt+Tab switcher, mobile navigation, balloon notifications, and dynamically loaded windows. The `Screensaver` is mounted at the `PortfolioApp` root so it also runs on login and power phases.
4. **On desktop load** — the About / System Properties window opens automatically after a short delay, and a startup chime plays (subject to mute preference).
5. **Log off / shut down / restart** — taskbar dialogs transition through the power phases with optional sounds. `BootScreen` and `PowerScreen` share `WindowsXpLogo` so the Microsoft Windows XP logo is identical on boot and every power transition. Logoff and shutdown hand off to the full-screen screensaver; waking from logoff returns to login, while waking from shutdown shows a minimal powered-off screen with a Power On button (no safe-to-turn-off prompt) that boots back through `BootScreen`. Restart returns straight to boot.

The React phase state lives in `src/components/PortfolioApp.tsx`. A persisted theme preference is read through a `useSyncExternalStore` store in `ThemeContext.tsx` to avoid hydration mismatch.

---

## 3. Windows (23)

All windows live in `src/components/windows/` and are lazy-loaded via `next/dynamic` in `Desktop.tsx` (mounted only after first open). Shared chrome, dragging, resizing, menus, status bar, and accessibility attributes come from `XPWindow.tsx`.

| # | Window ID | Title | Purpose |
| --- | --- | --- | --- |
| 1 | `about` | System Properties | Profile summary, avatar, system facts, CV download |
| 2 | `experience` | My Experience | Work history cards |
| 3 | `skills` | My Skills | Technical / soft skills |
| 4 | `education` | Education — Academic Records | Degrees from `educationData` |
| 5 | `projects` | My Projects — File Manager | Project cards with tech and links |
| 6 | `contact` | New Message | Contact form + GitHub/LinkedIn |
| 7 | `terminal` | Command Prompt | Commands, easter eggs, Matrix effect, BSOD |
| 8 | `quiz` | German Quiz | Vocabulary quiz, badges, high scores |
| 9 | `radar` | Skill Radar | SVG radar charts for skill groups |
| 10 | `timeline` | Career Timeline | Career + tech evolution timeline |
| 11 | `certs` | Credentials Wall | Certification flip cards + filters |
| 12 | `ratecard` | Services & Rates | Service pricing + contact copy-to-clipboard |
| 13 | `snippets` | Code Snippets | Code sample viewer |
| 14 | `shortcuts` | Keyboard Shortcuts | Accurate list of implemented shortcuts |
| 15 | `minesweeper` | Minesweeper | Playable game + best times |
| 16 | `notepad` | Notepad | Editor with menus, find, save/download |
| 17 | `taskmanager` | Windows Task Manager | Process list + performance graphs |
| 18 | `paint` | Paint | Canvas drawing app |
| 19 | `calculator` | Calculator | Keyboard-accessible calculator |
| 20 | `controlpanel` | Control Panel | Themes, wallpapers, sounds, programs, account |
| 21 | `mycomputer` | My Computer | File/app browser |
| 22 | `ie` | Internet Explorer | Simulated browser with in-window pages |
| 23 | `mediaplayer` | Windows Media Player | Simulated player |

### Window management (`src/context/WindowContext.tsx`)

- Reducer actions: `OPEN`, `CLOSE`, `MINIMIZE`, `MAXIMIZE`, `RESTORE`, `FOCUS`, `MOVE`, `RESIZE`, `RESIZE_POSITION`, `MINIMIZE_ALL`, `CLOSE_ALL`, `HYDRATE`
- Z-index ordering tracked in state; active state determined by highest z-index
- Windows open maximized automatically on narrow screens (`window.innerWidth < 768`)
- State persisted to `sessionStorage` (`nischal-portfolio-windows`) after hydration; validated on load
- Recycle Bin keeps closed window IDs for restore / empty actions
- `Alt+Tab` / `Ctrl+Tab` handled by `AltTabSwitcher.tsx`

---

## 4. Shell Components

| Component | Responsibility |
| --- | --- |
| `XPWindow.tsx` | Title bar, window buttons, menu bar/dropdowns, status bar, resize handles, drag/touch handling, error boundary |
| `Taskbar.tsx` | Start button/menu + search, quick launch, open-window buttons, taskbar context menu, tray (network, weather, mute, power), clock, logoff/shutdown dialog |
| `Desktop.tsx` | Wallpaper definitions/rendering, desktop context menu, onboarding tips, Konami code, personalization picker, lazy window mounting |
| `DesktopIcons.tsx` | Desktop shortcuts, selection, sorting modes, Recycle Bin window |
| `MobileNav.tsx` | Mobile FAB dock + open-window drawer |
| `PortfolioApp.tsx` | React phase state machine for `/desktop` (`boot`, `login`, `desktop`, `logoff`, `shutdown`, `restart`) |
| `BootScreen.tsx` | Boot progress animation, hands off to login (ref-mutated loading bar segments, pure CSS entrance animations) |
| `WindowsXpLogo.tsx` | Shared Microsoft Windows XP flag + wordmark used by boot and power screens |
| `PowerScreen.tsx` | Logoff / shutdown / restart sequences with shared XP logo, screensaver handoff, and Power On screen |
| `LoginScreen.tsx` | XP login card + bottom bar (React version used on `/desktop`) |
| `Screensaver.tsx` | Idle + post-logoff/post-shutdown screensaver canvas, terminal, bouncing box, and Guru Knows wordmark |
| `AltTabSwitcher.tsx` | Alt/Ctrl+Tab window switcher overlay |
| `BalloonNotification.tsx` | Tray balloon notifications |
| `ErrorBoundary.tsx` | Per-window render error fallback |
| `GlitchText.tsx` | Decorative text effect |
| `PwaRegistrar.tsx` | Registers `/sw.js` with `updateViaCache: 'none'`, re-checks hourly, reloads once when a new SW takes over |
| `src/app/error.tsx` / `global-error.tsx` | XP-style fallback screens with Reload / Try again actions for client errors |
| `src/app/not-found.tsx` | XP-style 404 page |

---

## 5. Theming & Wallpapers

### Themes (`src/context/ThemeContext.tsx`)

Five themes defined in `THEMES`, each overriding CSS custom properties (title bar gradient, taskbar gradient, Start button, accent, window background, border):

1. **Luna** (default)
2. **Royale**
3. **Silver**
4. **Zune**
5. **Olive Green**

The selected theme is persisted under `nischal-xp-theme` and read through `useSyncExternalStore` to avoid a flash/hydration mismatch. `ControlPanelWindow` and the Personalize dialog expose theme changes.

### Wallpapers (`src/components/Desktop.tsx`)

Six options persisted under `nischal-wallpaper` (default `bliss`):

1. **Bliss** — warm XP-inspired dusk gradient scene
2. **Luna** — blue sky with animated clouds
3. **Azul** — deep evening blues
4. **Autumn** — orange/amber tones
5. **Matrix** — dark monochrome green
6. **GuruCOOL** — uploaded artwork (`public/wallpapers/gurucool-logic-imagination.webp`), optimized from 4.1 MB PNG to ~350 KB WebP (2560×1615)

### Typography

The project-wide font scale was raised for readability: arbitrary Tailwind sizes now bottom out at 12px, base app text is 13px, and shell heights (taskbar, title bars, menu/status bars, dialogs) were adjusted accordingly.

---

## 6. API Routes (5)

### `GET /api/shell` — `src/app/api/shell/route.ts`

- Static (`dynamic = 'force-static'`) HTML document returned for `/` via a `beforeFiles` rewrite in `next.config.ts`
- Boot + login screens rendered without React; inline CSS (~8 KB) and a small vanilla script drive the boot progress bar, glitch wordmark canvas, login navigation to `/desktop?enter=1`, and reduced-motion handling
- Emits title/description/Open Graph/Twitter/canonical/robots/JSON-LD itself from the shared constants in `src/lib/seo.ts`, because it bypasses `layout.tsx`
- `Cache-Control: public, max-age=0, s-maxage=31536000, must-revalidate`
- The login screen is `display:none` until `xp-revealed` is set, keeping the first layout to the boot screen only

### `POST /api/contact` — `src/app/api/contact/route.ts`

- Runtime: Node.js
- Fails fast with `503` and a direct-email fallback message when `RESEND_API_KEY` is missing (no PII logged, no fake success)
- Parses and validates JSON **before** consuming rate-limit tokens:
  - name required, ≤ 200 chars
  - valid email, ≤ 320 chars
  - message string, ≥ 10 chars, ≤ 5000 chars
- Three in-memory sliding-window limiters:
  - Global: 30 requests / 5 minutes
  - Per-IP: 3 requests / 60 minutes (from `x-forwarded-for` / `x-real-ip`)
  - Per-email: 2 requests / 24 hours (Gmail dots and `+tags` normalised)
- Sends an HTML + plain-text email via Resend REST API; `reply_to` is the visitor's email
- Rate-limit responses return `429` with `Retry-After` and `X-RateLimit-*` headers
- In-memory state is per warm instance; use Redis/KV for multi-instance deployments

Environment variables:

| Variable | Default | Purpose |
| --- | --- | --- |
| `RESEND_API_KEY` | — (required for delivery) | Resend API key |
| `CONTACT_TO_EMAIL` | `profile.email` | Recipient inbox |
| `RESEND_FROM_DOMAIN` | `onboarding@resend.dev` | Sender domain |

### `GET /api/weather` — `src/app/api/weather/route.ts`

- Proxies Open-Meteo for Pokhara, Nepal (28.2096°N, 83.9856°E) so CSP can keep `connect-src 'self'`
- `revalidate = 1800` (30 minutes) plus `fetch(..., { next: { revalidate: 1800 } })`
- Maps WMO weather codes to label + emoji; returns `{ temp, label, icon, wind, city, country }`
- Returns `{ temp: null, label: 'Unavailable', ... }` with status `503` on failure

### `GET /api/og` — `src/app/api/og/route.tsx`

- Node.js runtime, `revalidate = 86400`
- Renders a 1200×630 Open Graph/Twitter card with `next/og` `ImageResponse`
- Embeds `public/avatar.jpg` as a base64 data URL when available; falls back to initials
- Uses `profile` for site URL/label

### `GET /api/icon` — `src/app/api/icon/route.tsx`

- Node.js runtime, `revalidate = 86400`
- Renders a square PNG icon with the Windows-style four-colour logo and "NB"
- `?size=` parsed with `Number.parseInt`; non-numeric/NaN falls back to `192`, clamped to `16–1024`
- Sets `Cache-Control: public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800`
- Referenced by the PWA manifest (`192` and `512` maskable)

---

## 7. Data & Single Source of Truth

`src/data/portfolio.ts` is the canonical content module:

- `profile` — name, role, location, email, site URL/label, GitHub/LinkedIn URLs and labels, CV path, availability
- `educationData` — academic records (used by Education window and terminal `edu`)
- `jobData` — work history (Experience, Timeline, terminal)
- `technicalSkills`, `softSkills`, `languages` — Skills, Radar, terminal
- `projects` — Projects window and terminal
- `certifications` — Credentials Wall
- `techEvolution` — Career Timeline
- `germanWords` — German Quiz
- `codeSnippets` — Code Snippets window
- `devQuotes` — rotating desktop quotes

Identity, links, education, contact API defaults, email template, terminal output/commands, metadata, JSON-LD, manifest, robots, sitemap, OG image, Contact/About/RateCard windows, and 404 page all read from `profile` / `educationData` so links and claims cannot drift apart.

`src/utils/storage.ts` is the single registry for storage keys plus typed helpers:

- Local: `nischal-wallpaper`, `nischal-portfolio-muted`, `nischal-xp-theme`, `nischal-quiz-scores`, `nischal-mines-times`, `nischal-onboarding-v1`, `nischal-desktop-layout`, `nischal-desktop-items`, `nischal-recent-apps`, `nischal-taskbar-group`, `nischal-media-volume`, `nischal-screensaver-wait`, `nischal-notepad-doc`
- Session: `nischal-portfolio-windows`, `nischal-portfolio-visited`, `nischal-portfolio-sw-reloaded`, `nischal-balloon-shown`
- Typed helpers: quiz high scores, Minesweeper best times; SSR-safe reads/writes with try/catch guards

---

## 8. PWA & Service Worker

- `src/app/manifest.ts` — installable manifest: standalone display, theme `#1244a8`, generated icons from `/api/icon`, screenshot from `/api/og`
- `src/components/PwaRegistrar.tsx` — registers `/sw.js`, updates hourly, uses `updateViaCache: 'none'`, and reloads once on `controllerchange` when an existing controller is replaced
- `public/sw.js` cache strategy (v3):
  - **API routes** → network-only, `503` JSON fallback offline
  - **Hashed `/_next/static/*`** → cache-first
  - **Navigations / HTML** → network-first, fallback to cached shell `/` then offline HTML message
  - **Other same-origin GET** (images, PDF, manifest, fonts) → network-first with cache fallback
  - Precache: `/`, `/desktop?enter=1`, `/nischal-bhandari-cv.pdf`, `/avatar.jpg`, `/wallpapers/gurucool-logic-imagination.webp`
  - Old cache versions are deleted on activate; install precache is best-effort so one missing asset cannot block installation
  - On activation after an older cache existed (new deployment), open tabs are navigated once to fresh content; navigations are not awaited inside `waitUntil` to avoid deadlocking activation
  - Any client-side error is shown via `error.tsx` / `global-error.tsx` with Reload and Try again buttons instead of the generic Next.js error text

---

## 9. Keyboard Shortcuts

Implemented in `Desktop.tsx`, `AltTabSwitcher.tsx`, `Taskbar.tsx`, `NotepadWindow.tsx`, `PaintWindow.tsx`, `MediaPlayerWindow.tsx`, and `CmdWindow.tsx`, and documented in `ShortcutsWindow.tsx`:

- `Alt + Tab` / `Ctrl + Tab` — switch/cycle open windows (release Alt/Ctrl to commit)
- `Alt + F4` — close topmost active window
- `Ctrl + D` — toggle Show Desktop (minimize all / restore all)
- `Ctrl + Esc` — toggle Start menu; `Esc` closes Start menu and taskbar menu
- `Ctrl + Alt + Delete` — open Task Manager
- `Ctrl + Alt + A/E/S/P/C/T/Q/R/L/G/W/I/K` — open specific windows
- Notepad: `Ctrl+Z/Y` undo/redo, `Ctrl+S` save, `Ctrl+F/H` find/replace, `Ctrl+A` select all, `F5` time/date
- Paint: tool letter keys (P=pencil, B=brush, E=eraser, L=line, R=rect, O=ellipse, F=fill, S=spray, C=picker, T=text), `Ctrl+Z/Y` undo/redo, `Ctrl+S` save
- Media Player: `Space` play/pause, `M` mute, `N` next track, arrow keys seek
- Terminal: `Tab` autocomplete, `↑`/`↓` history, `Enter` run, `Ctrl + C` cancel input, `Ctrl + L` clear, `Esc` exit Matrix rain
- Konami sequence `↑↑↓↓←→←→ba` — triggers secret overlay
- `F5` — refresh desktop icons

---

## 10. Security

`next.config.ts` sets on all routes:

- `Content-Security-Policy` — `default-src 'self'`, inline styles/scripts allowed for Next/Framer, `connect-src 'self'`, `worker-src 'self'`, `frame-ancestors 'none'`
- `Strict-Transport-Security` (1 year, includeSubDomains)
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy` — camera, microphone, geolocation disabled
- `poweredByHeader: false`, compression enabled

Additional practices:

- Contact API escapes HTML in email body, validates input, never logs PII, and fails closed when unconfigured
- Weather API is proxied server-side to keep CSP strict
- External links use `rel="noopener noreferrer"` where opened in new tabs

---

## 11. Performance

- Landing shell at `/` ships zero framework JavaScript (no React/Next hydration on first load); the React desktop app loads only after "Log In" navigates to `/desktop?enter=1`
- Shell CSS keeps the login screen out of the initial layout (`display:none` until revealed), cutting the first Layout task roughly in half under mobile CPU emulation
- Boot/login entrance animations are transform/opacity-only CSS keyframes; text-bearing elements never animate opacity from 0, so First Contentful Paint fires on the first paint
- Boot loading-bar segments are updated via DOM refs (`el.style.opacity`) rather than React state, avoiding re-render churn during load tracing
- `experimental.inlineCss` was evaluated and removed: inlining the full stylesheet grew the HTML ~26 KB → ~119 KB and added parse/style cost under mobile throttling with no FCP benefit (rationale comment in `next.config.ts`)
- Framer Motion is not part of the boot/login critical path; `optimizePackageImports` keeps it tree-shaken for later windows
- All 23 windows are lazy-loaded with `next/dynamic` (`ssr: false`) and mounted only when opened
- Shared SEO constants live in `src/lib/seo.ts` so the static shell and `layout.tsx` stay in sync
- GuruCOOL wallpaper converted to WebP at 2560×1615 (~349 KB vs 4.1 MB PNG)
- Unreferenced duplicate avatar image removed from `public/`
- API routes set explicit caching (`/api/icon`, `/api/og`, `/api/weather`, `/api/shell`)
- `{ passive: true }` listeners for scroll/touch where used; `requestAnimationFrame` for drag updates
- Font sizes increased without adding external font bundles (uses system/Tahoma stack)

---

## 12. Testing & CI

- `tests/e2e/smoke.spec.ts` (Playwright):
  1. Landing `/` is a static HTML shell (200, CSP + cache headers, canonical, no `/_next/static/` or `__next_f` payload)
  2. First-time visitor sees the boot screen while the login screen is hidden
  3. Returning visitor logs in via the user card with the keyboard and lands on `/desktop?enter=1` with the auto-opened About window
  4. Login → desktop → auto-opened About window → keyboard opens Contact/Terminal → empty contact validation → `Ctrl+Esc` Start menu open/close
  5. `/api/icon?size=not-a-number` returns 200 PNG with cache headers and non-trivial body
  6. `/api/contact` rejects malformed submission with 400
  7. CI-only (`EXPECT_NO_MAIL_CONFIG=1`): valid contact submission returns `503` when Resend is unconfigured
- `playwright.config.ts` uses `npm run dev` locally and `npm run start` in CI, Chromium project, trace on failure
- `.github/workflows/ci.yml` on `push` to `main` and all PRs: `npm ci` → `npm run lint` → `npx tsc --noEmit` → `npm run build` → install Chromium → `npm run test:e2e`

---

## 13. Environment & Deployment

- Node.js 20+ recommended
- Development: `npm run dev` (webpack, binds `0.0.0.0`)
- Production: `npm run build` then `npm run start`
- Vercel or any Node.js host; serve behind HTTPS (HSTS enabled)
- Required for live contact delivery: `RESEND_API_KEY`; optional `CONTACT_TO_EMAIL`, `RESEND_FROM_DOMAIN`
- `.env*` is gitignored; no secrets are committed
- For contact rate limiting across multiple server instances, swap the in-memory limiter for Redis / Vercel KV

---

## 14. Known Limitations

- Contact rate limit state is per warm server instance and resets on cold starts
- Contact form intentionally returns `503` (with direct email fallback) when `RESEND_API_KEY` is missing
- Weather depends on external Open-Meteo availability; UI handles `503` fallback data
- PWA provides offline shell fallback, not full offline functionality for dynamic interactions
- `/` is the static boot/login shell and `/desktop` hosts the React app (`noindex`, `follow`); deep links should point at `/`
- Some retro interactions are mouse/touch-first; keyboard support covers documented shortcuts and form controls
- In-memory fake processes/graphs in Task Manager are illustrative, not real browser metrics
