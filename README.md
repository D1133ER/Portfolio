# Nischal Portfolio

An interactive Windows XP–style portfolio for **Nischal Bhandari**, built with Next.js 16, React 19, TypeScript, Tailwind CSS v4, and Framer Motion.

Visitors go through an XP-style boot and login flow, then land on a desktop with draggable windows, themes, wallpapers, sounds, a taskbar with Start menu and system tray, a PWA manifest, and 23 mini-apps that present portfolio content.

Live site: [nischalbhandari9825.com.np](https://nischalbhandari9825.com.np)

## Features

- **XP desktop flow** — boot screen, login screen, desktop, taskbar, Start menu, context menus, system tray weather and clock
- **Zero-JS landing shell** — `/` is a static HTML page (inline CSS + tiny vanilla JS) for the boot/login screens, so first paint needs no React framework; clicking Log In hands over to the React desktop at `/desktop` (`noindex`, canonical stays `/`)
- **23 interactive windows** — see the full list below
- **Window manager** — open, close, focus, drag, resize, minimize, maximize, restore, session restoration, Alt+Tab / Ctrl+Tab switcher, Recycle Bin / undo close
- **Theming** — 5 XP colour schemes (Luna, Royale, Silver, Zune, Olive Green) and 6 wallpapers (Bliss, Luna, Azul, Autumn, Matrix, GuruCOOL)
- **PWA** — web app manifest, generated icons via `/api/icon`, service worker with network-first navigations, cache-first hashed assets, and automatic stale-tab recovery after new deployments
- **Contact form** — validated `POST /api/contact` powered by Resend, with three in-memory rate-limit layers and fail-loud configuration checks
- **Generated media** — dynamic Open Graph image (`/api/og`) and app icons (`/api/icon`), weather proxy (`/api/weather`), downloadable CV PDF, local avatar
- **Desktop extras** — onboarding tips, screensaver, Konami code easter egg, sound effects with mute toggle, mobile nav / FAB
- **Accessibility & polish** — larger readable font scale, keyboard shortcuts, focus-visible rings, reduced-motion support, touch-friendly targets
- **Quality gates** — ESLint, TypeScript strict typecheck, production build, and Playwright smoke tests in GitHub Actions
- **Shell enhancements** — desktop icon multi-select with drag-to-rearrange, auto-arrange, Align to Grid; My Computer virtual filesystem with folder navigation, breadcrumb address bar, history back/forward/up; context menus with Refresh, Properties, New, Sort; Paint tools (pencil, brush, eraser, line, rect, ellipse, fill, spray, picker, text) with undo/redo; Notepad with full menus, find/replace, word wrap, font sizes, autosave; Internet Explorer with tab history, favorites, quick links; Media Player with playlist, volume persistence, visualizer modes; expanded Command Prompt with filesystem commands; taskbar grouping with middle-click close and right-click context menus; power sequence (logoff/shutdown/restart with shared Microsoft Windows XP logo, post-logoff/post-shutdown screensaver, and Power On boot); balloon tips and screensaver triggers.

## Included Windows (23)

| Window | What it shows |
| --- | --- |
| System Properties / About | Profile overview, avatar, quick facts, CV download |
| My Experience | Work history with role details |
| My Skills | Technical and soft skills |
| Education | Academic records |
| My Projects | Project cards with tech stack and links |
| New Message (Contact) | Contact form plus GitHub / LinkedIn links |
| Command Prompt | Interactive terminal with portfolio commands and easter eggs |
| German Quiz | Vocabulary quiz with high scores and badges |
| Skill Radar | SVG radar charts for technical and domain skills |
| Career Timeline | Career and technology evolution timeline |
| Credentials Wall | Certifications with flip cards and category filters |
| Services & Rates | Freelance service rates and contact info |
| Code Snippets | Syntax-styled code samples |
| Keyboard Shortcuts | Live reference of implemented shortcuts |
| Minesweeper | Playable minesweeper with best times |
| Notepad | Editable notes with menus, find, and download |
| Task Manager | Fake processes and live performance graphs |
| Paint | Canvas drawing app |
| Calculator | Keyboard-accessible calculator |
| Control Panel | Themes, wallpapers, sound settings, program list |
| My Computer | Desktop-style file and app browser |
| Internet Explorer | Simulated browser with portfolio pages |
| Windows Media Player | Simulated music player |

## Tech Stack

- Next.js 16.1.7 (App Router, Turbopack production builds)
- React 19
- TypeScript 5 (strict)
- Tailwind CSS v4
- Framer Motion 12
- Web Audio API for generated sounds
- Playwright for end-to-end smoke tests

## Getting Started

### Prerequisites

- Node.js 20 or newer recommended
- npm

### Install and run

```bash
npm install
npm run dev
```

The dev server binds to `0.0.0.0`. Open `http://localhost:3000`.

### Scripts

```bash
npm run dev       # start development server (webpack)
npm run build     # production build
npm run start     # run production server
npm run lint      # ESLint (clean)
npm run test:e2e  # Playwright smoke tests
```

`npm run test:e2e` starts the dev server automatically if one is not running. In CI it expects a prior `npm run build` and runs `npm run start`.

## Environment Variables

The site builds and runs without environment variables, with one important exception: **the contact form requires `RESEND_API_KEY`** and returns `503` with a direct-email fallback message when it is missing.

| Variable | Required | Purpose |
| --- | --- | --- |
| `RESEND_API_KEY` | For contact form | Resend API key used by `POST /api/contact` |
| `CONTACT_TO_EMAIL` | No | Destination inbox; defaults to `nischalbhandari11@gmail.com` |
| `RESEND_FROM_DOMAIN` | No | Sender domain for Resend; defaults to `onboarding@resend.dev` |

Create `.env.local` (or `.env`) locally:

```bash
RESEND_API_KEY=re_xxxxxxxxx
CONTACT_TO_EMAIL=you@example.com
RESEND_FROM_DOMAIN=your-verified-domain.com
```

`.env*` files are gitignored.

## Keyboard Shortcuts

These shortcuts are implemented and also listed in the Keyboard Shortcuts window:

| Shortcut | Action |
| --- | --- |
| `Alt + Tab` / `Ctrl + Tab` | Switch between open windows |
| `Alt + F4` | Close the active window |
| `Ctrl + D` | Show desktop (minimize all) |
| `Ctrl + Esc` | Open / close the Start menu |
| `Ctrl + Alt + Delete` | Open Task Manager |
| `Ctrl + Alt + A` | Open About / System Properties |
| `Ctrl + Alt + E` | Open Experience |
| `Ctrl + Alt + S` | Open Skills |
| `Ctrl + Alt + P` | Open Projects |
| `Ctrl + Alt + C` | Open Contact |
| `Ctrl + Alt + T` | Open Command Prompt |
| `Ctrl + Alt + Q` | Open German Quiz |
| `Ctrl + Alt + R` | Open Skill Radar |
| `Ctrl + Alt + L` | Open Career Timeline |
| `Ctrl + Alt + G` | Open Credentials |
| `Ctrl + Alt + W` | Open Services & Rates |
| `Ctrl + Alt + I` | Open Code Snippets |
| `Ctrl + Alt + K` | Open Keyboard Shortcuts |

Terminal-specific: `Tab` autocompletes, `↑` / `↓` navigate history, `Enter` runs a command, `Ctrl + C` cancels input, `Ctrl + L` clears the screen, and `Esc` exits the Matrix effect. The Konami code (`↑↑↓↓←→←→ba`) triggers a hidden easter egg.

## API Routes

| Route | Method | Notes |
| --- | --- | --- |
| `/api/contact` | `POST` | Validates input, rate-limits (global, per-IP, per-email), sends via Resend. Returns `503` when `RESEND_API_KEY` is not configured; never logs message PII |
| `/api/weather` | `GET` | Open-Meteo proxy for Pokhara, Nepal; revalidates every 30 minutes; returns `503` fallback payload on failure |
| `/api/og` | `GET` | Dynamic 1200×630 Open Graph image via `next/og`; long-lived cache |
| `/api/icon` | `GET` | Dynamic PNG icon with safe `?size=` parsing (default 192, clamped 16–1024) and cache headers |
| `/api/shell` | `GET` | Static landing shell HTML for `/` (rewritten from `/` via `next.config.ts`), with inline CSS/JS and long-lived CDN cache |

### Contact form notes

- Validation happens before rate-limit tokens are consumed.
- Limits per warm server instance: 30 requests / 5 min global, 3 / 60 min per IP, 2 / 24 h per normalised sender email.
- State is in-memory and resets per instance. For multi-instance deployments, replace it with a shared store such as Redis / Vercel KV.

## Persistence

All storage keys live in `src/utils/storage.ts`:

- `localStorage`: wallpaper, mute preference, XP theme, quiz high scores, Minesweeper best times, onboarding completion, desktop icon layout/custom items, recent apps, taskbar grouping, media volume, screensaver wait, Notepad document
- `sessionStorage`: open window state/positions, whether the boot screen was already seen in this tab, balloon tips shown, and a one-time service-worker reload guard

Window state is hydrated after mount to avoid SSR mismatches. Theme and mute preferences use `useSyncExternalStore` stores.

## Project Structure

```text
src/
  app/
    api/
      contact/route.ts    # POST contact form (Resend)
      icon/route.tsx      # generated PNG icons
      og/route.tsx        # generated OG image
      shell/route.ts      # static zero-JS boot/login HTML shell served at /
      weather/route.ts    # Open-Meteo proxy
    desktop/page.tsx      # React desktop app (/desktop, noindex)
    layout.tsx            # metadata, JSON-LD, viewport, PWA registrar
    globals.css           # Tailwind v4 + XP theme tokens
    manifest.ts           # PWA manifest
    robots.ts / sitemap.ts
  components/
    PortfolioApp.tsx      # boot -> login -> desktop phase state machine
    Desktop.tsx           # wallpapers, context menu, window mounting, Konami
    Taskbar.tsx           # Start menu, taskbar buttons, tray, clock, weather
    XPWindow.tsx          # shared window chrome + resize/menu logic
    windows/              # 23 window implementations
    BootScreen.tsx        # React boot screen (used on /desktop)
    LoginScreen.tsx       # React login screen (used on /desktop)
    ...
  lib/
    seo.ts                # shared metadata constants for layout + static shell
  context/
    WindowContext.tsx     # window manager + persistence
    ThemeContext.tsx      # 5 XP themes
  data/portfolio.ts       # single source of truth for profile, links, education, jobs, skills, projects, certifications, quiz words, snippets, quotes
  utils/
    sounds.ts             # Web Audio effects + mute store
    storage.ts            # typed storage helpers + key registry
public/
  avatar.jpg
  nischal-bhandari-cv.pdf
  icon.svg
  sw.js                   # network-first navigations, cache-first hashed assets
  wallpapers/gurucool-logic-imagination.webp
tests/e2e/smoke.spec.ts   # Playwright smoke tests
.github/workflows/ci.yml  # lint, typecheck, build, smoke tests
```

## Editing Content

Most content changes happen in `src/data/portfolio.ts`:

- `profile` — name, role, location, email, site URL, GitHub/LinkedIn URLs, CV path, availability
- `educationData`, `jobData`, `technicalSkills`, `softSkills`, `languages`
- `projects`, `certifications`, `techEvolution`, `germanWords`, `codeSnippets`, `devQuotes`

Profile, contact links, terminal identity/commands, education, contact API defaults, metadata, manifest, sitemap, and robots all read from `profile` / `educationData`, so there is one place to update them.

## Security

Security headers are configured in `next.config.ts`:

- `Content-Security-Policy` (strict `connect-src 'self'`, `frame-ancestors 'none'`)
- `Strict-Transport-Security`
- `X-Content-Type-Options`
- `X-Frame-Options`
- `Referrer-Policy`
- `Permissions-Policy`
- `poweredByHeader: false` and compression enabled

## Testing & CI

`.github/workflows/ci.yml` runs on pushes to `main` and pull requests:

1. `npm ci`
2. `npm run lint` (0 problems expected)
3. `npx tsc --noEmit`
4. `npm run build`
5. Install Playwright Chromium
6. `npm run test:e2e` — landing static-shell checks (no framework JS, fresh-boot visibility, keyboard login card), login flow, keyboard shortcuts, Start menu shortcut, contact validation, icon route headers/size handling, malformed contact rejection, and missing-email-config `503` check

## Deployment

Suitable for Vercel or any Node.js host that runs Next.js.

```bash
npm run build
npm run start
```

Notes:

- Serve over HTTPS in production (HSTS enabled).
- Ensure `RESEND_API_KEY` is set in the deployment environment if the contact form should send email.
- Weather calls are proxied through `/api/weather` to keep CSP `connect-src 'self'`.
- Rate limiting is in-memory per instance; use a shared store for multi-instance production setups.

## Known Limitations

- Contact rate limiting is process-local and resets on cold starts / restarts.
- Contact delivery depends on Resend; without `RESEND_API_KEY` the API intentionally fails with `503` rather than pretending success.
- Weather depends on the external Open-Meteo API; a `503` fallback payload is returned if it is unreachable.
- The service worker provides offline fallback for the shell and cached assets, but the app is primarily designed for online use.
- `/` is a static HTML shell and `/desktop` hosts the React app (`noindex`, `follow`) — deep links should point at `/`.
- Some retro UI interactions are intentionally mouse/touch-oriented; keyboard support covers the documented shortcuts and form controls.

## Author

Nischal Bhandari

- GitHub: [Nischal00](https://github.com/Nischal00)
- LinkedIn: [nischal-bhandari-708b712a3](https://www.linkedin.com/in/nischal-bhandari-708b712a3/)
- Site: [nischalbhandari9825.com.np](https://nischalbhandari9825.com.np)
