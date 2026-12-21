'use client';

import { useState, useRef, useEffect, useCallback, KeyboardEvent } from 'react';
import XPWindow, { type WindowMenuEntry } from '../XPWindow';
import { useWindows } from '@/context/WindowContext';
import { WindowId } from '@/types';
import {
  jobData,
  technicalSkills,
  softSkills,
  languages,
  projects,
  profile,
  educationData,
} from '@/data/portfolio';

// ─── constants ────────────────────────────────────────────────────────────────
const BANNER = `Microsoft Windows XP [Version 5.1.2600]
(C) Copyright 1985-2001 Microsoft Corp.

Type 'help' to see available commands.`;

const COMMANDS = [
  'help', 'whoami', 'skills', 'softskills', 'languages', 'experience', 'exp',
  'projects', 'project', 'edu', 'education', 'sysinfo', 'contact', 'open', 'date',
  'time', 'matrix', 'cls', 'clear', 'exit', 'quit', 'ls', 'dir', 'cd', 'pwd', 'chdir',
  'mkdir', 'md', 'rmdir', 'rd', 'del', 'erase', 'copy', 'cp', 'move', 'mv', 'ren',
  'rename', 'type', 'cat', 'echo', 'tree', 'find', 'search', 'ping', 'ipconfig', 'ver',
  'color', 'neofetch', 'mines', 'minesweeper', 'notepad', 'calc', 'mspaint', 'explorer',
  'taskmgr', 'taskmanager', 'tasklist', 'taskkill', 'netstat', 'tracert', 'nslookup',
  'start', 'history', 'resume', 'cv', 'github', 'linkedin', 'logoff', 'shutdown',
  'restart', 'bsod', 'bluescreen', 'hello', 'hi', 'hire', 'sudo',
];

// ─── virtual filesystem ───────────────────────────────────────────────────────
interface VFSFile { kind: 'file'; content: string; modified: string }
interface VFSDir { kind: 'dir'; children: Record<string, VFSNode> }
type VFSNode = VFSFile | VFSDir;

function file(content: string, modified = '2026-05-14'): VFSFile {
  return { kind: 'file', content, modified };
}
function dir(children: Record<string, VFSNode> = {}): VFSDir {
  return { kind: 'dir', children };
}

function createInitialFS(): VFSDir {
  return dir({
    'Users': dir({
      'Nischal': dir({
        'Projects': dir({
          'Hospital Management System': dir({
            'README.md': file('# Hospital Management System\nAngular + Node.js patient, appointment and billing platform.\nRole-based access for doctors, receptionists and admins.'),
            'notes.txt': file('Backlog:\n- add lab report uploads\n- optimize appointment search\n- audit permissions'),
          }),
          'E-Commerce Platform': dir({
            'README.md': file('# E-Commerce Platform\nPostgreSQL + REST API + React storefront.\nCart, checkout, coupons and order tracking.'),
          }),
          'Network Monitoring Tool': dir({
            'README.md': file('# Network Monitoring Tool\nPython daemon that polls SNMP devices and alerts on outages.'),
            'config.ini': file('[poll]\ninterval_seconds=30\n[layer2]\nenabled=true'),
          }),
          'Portfolio Website': dir({
            'README.md': file('# Portfolio Website\nWindows XP themed personal portfolio. Next.js 16 + React 19 + Tailwind CSS v4.\nYou are looking at it right now!'),
          }),
        }),
        'Experience': dir({
          'kaski.txt': file(`${jobData.kaski.role} @ ${jobData.kaski.company} (${jobData.kaski.period})\n${jobData.kaski.duties.join('\n')}`),
          'searchable.txt': file(`${jobData.searchable.role} @ ${jobData.searchable.company} (${jobData.searchable.period})\n${jobData.searchable.duties.join('\n')}`),
          'skybase.txt': file(`${jobData.skybase.role} @ ${jobData.skybase.company} (${jobData.skybase.period})\n${jobData.skybase.duties.join('\n')}`),
          'infomax.txt': file(`${jobData.infomax.role} @ ${jobData.infomax.company} (${jobData.infomax.period})\n${jobData.infomax.duties.join('\n')}`),
          'ing.txt': file(`${jobData.ing.role} @ ${jobData.ing.company} (${jobData.ing.period})\n${jobData.ing.duties.join('\n')}`),
        }),
        'My Documents': dir({
          'resume.txt': file(`${profile.name}\n${profile.role}\n${profile.location}\n${profile.email}\n\nGitHub: ${profile.githubLabel}\nLinkedIn: ${profile.linkedinLabel}\n\nUse 'resume' to download the PDF version.`),
          'todo.txt': file('[x] Finish portfolio polish\n[ ] Reply to recruiter emails\n[ ] Practice German B1 vocabulary'),
          'readme.txt': file('Welcome to NischalOS XP terminal!\nTry: help, dir, cd Projects, tree, tasklist, neofetch, matrix.'),
        }),
        'Desktop': dir({
          'shortcuts.txt': file('My Computer\nRecycle Bin\nMy Portfolio\nCommand Prompt'),
        }),
        'resume.pdf': file('[Binary PDF placeholder — type "resume" to download the real file]'),
      }),
      'Public': dir({
        'shared.txt': file('Public share on NischalOS XP. Nothing sensitive here.'),
      }),
    }),
    'Windows': dir({
      'System32': dir({
        'cmd.exe': file('[Binary] Windows Command Processor'),
        'taskmgr.exe': file('[Binary] Task Manager'),
        'notepad.exe': file('[Binary] Notepad'),
        'mspaint.exe': file('[Binary] Paint'),
        'calc.exe': file('[Binary] Calculator'),
        'drivers': dir({
          'etc': dir({ 'hosts': file('127.0.0.1 localhost\n192.168.1.42 portfolio-xp') }),
        }),
      }),
      'Fonts': dir({
        'Tahoma.ttf': file('[Font] Tahoma'),
        'Arial.ttf': file('[Font] Arial'),
      }),
      'win.ini': file('[windows]\nload=\nrun=\n'),
    }),
    'Program Files': dir({
      'Internet Explorer': dir({ 'iexplore.exe': file('[Binary] iexplore.exe') }),
      'Windows Media Player': dir({ 'wmplayer.exe': file('[Binary] wmplayer.exe') }),
    }),
    'AUTOEXEC.BAT': file('@echo off\nrem NischalOS XP boot script\necho Welcome!'),
    'CONFIG.SYS': file('FILES=40\nBUFFERS=20'),
  });
}

function splitPathArg(arg: string): string[] {
  return arg.split(/[\\/]+/).filter(Boolean);
}

function resolvePath(cwd: string[], raw: string): string[] {
  let arg = raw.trim();
  if (!arg) return [...cwd];
  arg = arg.replace(/^[A-Za-z]:/, '');
  const absolute = arg.startsWith('\\') || arg.startsWith('/');
  const base = absolute ? [] : [...cwd];
  for (const part of splitPathArg(arg)) {
    if (part === '.') continue;
    if (part === '..') base.pop();
    else base.push(part);
  }
  return base;
}

function findKey(children: Record<string, VFSNode>, name: string): string | undefined {
  if (Object.prototype.hasOwnProperty.call(children, name)) return name;
  const lower = name.toLowerCase();
  return Object.keys(children).find((k) => k.toLowerCase() === lower);
}

function getNode(root: VFSDir, path: string[]): VFSNode | null {
  let current: VFSNode = root;
  for (const segment of path) {
    if (current.kind !== 'dir') return null;
    const key = findKey(current.children, segment);
    if (!key) return null;
    current = current.children[key];
  }
  return current;
}

function updateDir(root: VFSDir, path: string[], updater: (target: VFSDir) => VFSDir): VFSDir {
  if (path.length === 0) return updater(root);
  const [head, ...rest] = path;
  const key = findKey(root.children, head);
  if (!key) return root;
  const child = root.children[key];
  if (child.kind !== 'dir') return root;
  return {
    ...root,
    children: {
      ...root.children,
      [key]: updateDir(child, rest, updater),
    },
  };
}

function pathString(path: string[]): string {
  return `C:\\${path.join('\\')}`;
}

function formatSize(content: string): string {
  const bytes = content.length;
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function buildTree(node: VFSDir, prefix = '', depth = 0): string[] {
  const keys = Object.keys(node.children);
  const lines: string[] = [];
  keys.forEach((key, i) => {
    const child = node.children[key];
    const last = i === keys.length - 1;
    const branch = last ? '└── ' : '├── ';
    const suffix = child.kind === 'dir' ? '\\' : `  (${formatSize(child.content)})`;
    lines.push(`${prefix}${depth === 0 ? '' : branch}${key}${suffix}`);
    if (child.kind === 'dir' && depth < 5) {
      const nextPrefix = depth === 0 ? '' : prefix + (last ? '    ' : '│   ');
      lines.push(...buildTree(child, nextPrefix, depth + 1));
    }
  });
  return lines;
}

// ─── helpers ──────────────────────────────────────────────────────────────────
function bar(level: number, width = 10) {
  const filled = Math.round((level / 100) * width);
  return `[${'█'.repeat(filled)}${'░'.repeat(width - filled)}]`;
}

function pad(s: string, n: number) {
  return s + ' '.repeat(Math.max(0, n - s.length));
}

function hr(n = 44) {
  return '─'.repeat(n);
}

// ─── command output builders ──────────────────────────────────────────────────
function buildHelp() {
  return `
Available commands:
  Portfolio
    whoami            About Nischal Bhandari
    skills            List all technical skills
    softskills        List soft skills
    languages         Language proficiencies
    experience        Full work history
    exp <key>         Detail for one job (keys: kaski searchable skybase infomax ing dmu)
    projects          All projects
    project <n>       Detail for one project (n = 1-${projects.length})
    edu               Academic background
    contact           Open Contact window
    resume / cv       Download CV PDF
    github / linkedin Open profile in browser

  Files & folders
    dir / ls [path]   List directory contents
    cd [path]         Change directory (cd .., cd \\, cd Projects)
    pwd               Print working directory
    mkdir / md <dir>  Create a directory
    rmdir / rd <dir>  Remove an empty directory (rd /s to force)
    del / erase <f>   Delete a file
    copy / cp <a> <b> Copy a file
    move / mv <a> <b> Move/rename a file or directory
    ren / rename <a> <b> Rename an item
    type / cat <file> Show file contents
    echo <text>       Print text (use  > file  or  >> file  to write)
    tree [path]       Show folder tree
    find <text>       Search file contents in current folder

  System & apps
    open <win>        Open any window (about | projects | terminal | ie | ...)
    start <app|url>   Launch an app or website (e.g. start calc, start notepad)
    calc / mspaint / notepad / explorer / taskmgr / mines
    tasklist          List running tasks (open windows)
    taskkill /im <app>  Close a task by window id/name
    sysinfo           System information
    neofetch          System overview
    ipconfig / ping / netstat / tracert / nslookup
    history           Command history
    date / time       Current date & time
    logoff / shutdown / restart
    matrix            ???
    bsod              ??? (just try it)
    cls               Clear the screen
    exit              Close this window
`.trim();
}

function buildWhoami() {
  return `
${profile.name}
${hr()}
Role       : ${profile.role}
Location   : ${profile.location}
Status     : ${profile.availability}
Email      : ${profile.email}
GitHub     : ${profile.githubLabel}
LinkedIn   : ${profile.linkedinLabel}
${hr()}
3+ years of hands-on experience spanning IT infrastructure,
full-stack web development, software testing, and language
instruction. Passionate about clean code and continuous growth.
`.trim();
}

function buildNeofetch() {
  const now = new Date();
  const upHours = String(now.getHours()).padStart(2, '0');
  const upMins = String(now.getMinutes()).padStart(2, '0');
  return `
       .xXXXXXXx.       nischal@PORTFOLIO-XP
      xXXXXXXXXXXx      ${hr(19)}
     xXXXXXXXXXXXXx     OS:        Windows XP Pro SP3 (Portfolio Ed.)
    xXXXXX  XXXXXXXx    Host:      ${profile.siteLabel}
   xXXX       XXXXXXx   Kernel:    Next.js 16.1.7 + React 19
  xXXX   ███░  XXXXXx   Shell:     cmd.exe v2.0
 xXXXX   ░░░   XXXXXXx  Resolution: ${typeof window !== 'undefined' ? window.screen.width : 1920}x${typeof window !== 'undefined' ? window.screen.height : 1080}
xXXXXXXXXXXXXXXXXXXXXx  Terminal:  Custom CmdWindow.exe
 XXXXXXXXXXXXXXXXXXXX   CPU:       Full-Stack Dev @ 100%
  XXXXXXXXXXXXXXXXXX    Memory:    10 Skills / 10 Skills used
   XXXXXXXXXXXXXXXX     Uptime:    ${upHours}h ${upMins}m
    XXXXXXXXXXXX        Packages:  23+ windows, 60+ cmds
     XXXXXXXXXX
      XXXXXXXX          Skills:    JS • Angular • Python • Node
       XXXXXX           Projects:  ${projects.length} · Certs: 9 · Langs: 4
        XXXX            Contact:   ${profile.email}
         XX
`.trim();
}

function buildSkills() {
  const lines = technicalSkills.map(
    (s) => `  ${pad(s.name, 20)} ${bar(s.level)}  ${s.level}%`,
  );
  return `Technical Skills\n${hr()}\n${lines.join('\n')}\n${hr()}`;
}

function buildSoftSkills() {
  const items = softSkills.map((s, i) => `  ${i + 1}. ${s}`).join('\n');
  return `Soft Skills\n${hr()}\n${items}\n${hr()}`;
}

function buildLanguages() {
  const lines = languages.map((l) => `  ${pad(l.name, 12)}  ${l.level}`);
  return `Language Proficiencies\n${hr()}\n${lines.join('\n')}\n${hr()}`;
}

function buildExperience() {
  const entries = Object.values(jobData).map(
    (j) => `  ${j.icon}  ${pad(j.role, 38)} ${j.company}\n     Period: ${j.period}`,
  );
  return `Work History\n${hr()}\n${entries.join('\n\n')}\n${hr()}\nTip: type  exp <key>  for full details`;
}

function buildExpDetail(key: string) {
  const j = jobData[key];
  if (!j) {
    const keys = Object.keys(jobData).join(', ');
    return `Unknown key '${key}'. Valid keys: ${keys}`;
  }
  const duties = j.duties.map((d, i) => `  ${i + 1}. ${d}`).join('\n');
  return `${j.icon}  ${j.role}\n${hr()}\nCompany : ${j.company}\nPeriod  : ${j.period}\n\nResponsibilities:\n${duties}\n${hr()}`;
}

function buildProjects() {
  const lines = projects.map(
    (p, i) => `  ${p.icon} [${i + 1}] ${p.name}\n      Tech: ${p.tech.join(', ')}`,
  );
  return `My Projects\n${hr()}\n${lines.join('\n\n')}\n${hr()}\nTip: type  project <n>  for full description`;
}

function buildProjectDetail(n: number) {
  const p = projects[n - 1];
  if (!p) return `No project #${n}. Use 'projects' to see the list.`;
  const links: string[] = [];
  if (p.github) links.push(`GitHub : ${p.github}`);
  if (p.live) links.push(`Live   : ${p.live}`);
  const linksSection = links.length > 0
    ? `\n\nLinks:\n${links.map((l) => `  ${l}`).join('\n')}`
    : '';
  return `${p.icon}  ${p.name}\n${hr()}\nDescription:\n  ${p.description}\n\nTechnologies:\n  ${p.tech.join(' • ')}${linksSection}\n${hr()}`;
}

function buildEdu() {
  const entries = educationData.map(
    (e) => `  ${e.icon}  ${e.degree}\n      ${e.institution}  |  ${e.year}`,
  ).join('\n\n');
  return `Academic Background\n${hr()}\n${entries}\n${hr()}`;
}

function buildSysInfo() {
  return `
System Information
${hr()}
  OS          : Nischal OS v2026.0 (Professional Edition)
  Processor   : Problem-Solver™ @ Unlimited GHz
  RAM         : ${technicalSkills.length} Skills Loaded  |  ${softSkills.length} Soft Skills
  Storage     : ${projects.length} Projects Shipped
  Languages   : ${languages.length} Human Languages + Several Computer Ones
  Location    : Pokhara, Nepal  🌏
  Uptime      : 3+ Years Professional Experience
  Status      : ✅ Available & Ready to Deploy
${hr()}
  `;
}

// ─── types ────────────────────────────────────────────────────────────────────
interface Line {
  kind: 'prompt' | 'output' | 'error' | 'success';
  text: string;
}

const APP_ALIASES: Record<string, WindowId> = {
  notepad: 'notepad', paint: 'paint', mspaint: 'paint', calc: 'calculator',
  calculator: 'calculator', explorer: 'mycomputer', mycomputer: 'mycomputer',
  ie: 'ie', iexplore: 'ie', mediaplayer: 'mediaplayer', wmplayer: 'mediaplayer',
  cmd: 'terminal', terminal: 'terminal', taskmgr: 'taskmanager', taskmanager: 'taskmanager',
  controlpanel: 'controlpanel', mines: 'minesweeper', minesweeper: 'minesweeper',
  about: 'about', contact: 'contact', projects: 'projects', skills: 'skills',
  experience: 'experience', education: 'education', quiz: 'quiz', radar: 'radar',
  timeline: 'timeline', certs: 'certs', ratecard: 'ratecard', snippets: 'snippets',
  shortcuts: 'shortcuts',
};

const VALID_WINDOWS: WindowId[] = [
  'about', 'experience', 'skills', 'education', 'projects', 'contact',
  'terminal', 'quiz', 'radar', 'timeline', 'certs', 'ratecard',
  'snippets', 'shortcuts', 'minesweeper', 'notepad', 'taskmanager',
  'paint', 'calculator', 'controlpanel', 'mycomputer', 'ie', 'mediaplayer',
];

// ─── component ────────────────────────────────────────────────────────────────
export default function CmdWindow() {
  const { getWindow, openWindow, closeWindow, windows } = useWindows();
  const win = getWindow('terminal');

  const [lines,   setLines]   = useState<Line[]>([{ kind: 'output', text: BANNER }]);
  const [input,   setInput]   = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [histIdx, setHistIdx] = useState(-1);
  const [matrix,  setMatrix]  = useState(false);
  const [bsod,    setBsod]    = useState(false);
  const [cwd,     setCwd]     = useState<string[]>(['Users', 'Nischal']);
  const [fs,      setFs]      = useState<VFSDir>(() => createInitialFS());

  const bottomRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inputRef  = useRef<HTMLInputElement>(null);
  const rafRef    = useRef<number | undefined>(undefined);

  const prompt = `${pathString(cwd)}>`;

  // Auto-scroll on new output
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [lines]);

  // Matrix rain
  useEffect(() => {
    if (!matrix || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx    = canvas.getContext('2d')!;
    canvas.width  = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;

    const cols  = Math.floor(canvas.width / 14);
    const drops = Array<number>(cols).fill(1);

    const draw = () => {
      ctx.fillStyle = 'rgba(0,0,0,0.05)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#00ff41';
      ctx.font      = '14px monospace';
      drops.forEach((y, i) => {
        const char = String.fromCharCode(0x30a0 + Math.floor(Math.random() * 96));
        ctx.fillText(char, i * 14, y * 14);
        if (y * 14 > canvas.height && Math.random() > 0.975) drops[i] = 0;
        drops[i]++;
      });
      rafRef.current = requestAnimationFrame(draw);
    };

    rafRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafRef.current!);
  }, [matrix]);

  const push = useCallback((kind: Line['kind'], text: string) => {
    setLines((prev) => [...prev, { kind, text }]);
  }, []);

  const writeFile = useCallback((targetPath: string[], content: string, append: boolean): string | null => {
    if (targetPath.length === 0) return 'Access is denied.';
    const parent = targetPath.slice(0, -1);
    const name = targetPath[targetPath.length - 1];
    const parentNode = getNode(fs, parent);
    if (!parentNode || parentNode.kind !== 'dir') return `The system cannot find the path specified.`;
    const existingKey = findKey(parentNode.children, name);
    if (existingKey) {
      const existing = parentNode.children[existingKey];
      if (existing.kind === 'dir') return `Access is denied.`;
      const nextContent = append ? existing.content + content : content;
      setFs(updateDir(fs, parent, (d) => ({
        ...d,
        children: { ...d.children, [existingKey]: file(nextContent, new Date().toISOString().slice(0, 10)) },
      })));
    } else {
      setFs(updateDir(fs, parent, (d) => ({
        ...d,
        children: { ...d.children, [name]: file(content, new Date().toISOString().slice(0, 10)) },
      })));
    }
    return null;
  }, [fs]);

  const runCommand = useCallback((raw: string) => {
    const trimmed = raw.trim();
    const lower   = trimmed.toLowerCase();
    const parts   = trimmed.split(/\s+/);
    const cmd     = parts[0]?.toLowerCase() ?? '';
    const arg     = parts.slice(1).join(' ');

    setLines((prev) => [...prev, { kind: 'prompt', text: `${prompt} ${raw}` }]);

    if (!cmd) return;

    switch (cmd) {
      case 'help':
      case '?':
        push('output', buildHelp());
        break;

      case 'whoami':
      case 'about':
        push('output', buildWhoami());
        break;

      case 'skills':
        push('output', buildSkills());
        break;

      case 'softskills':
      case 'soft':
        push('output', buildSoftSkills());
        break;

      case 'languages':
      case 'lang':
        push('output', buildLanguages());
        break;

      case 'experience':
      case 'exp':
        if (arg) push('output', buildExpDetail(arg.toLowerCase()));
        else push('output', buildExperience());
        break;

      case 'projects':
        push('output', buildProjects());
        break;

      case 'project': {
        const n = parseInt(arg, 10);
        if (!arg || isNaN(n)) push('error', `Usage: project <number>  (1 – ${projects.length})`);
        else push('output', buildProjectDetail(n));
        break;
      }

      case 'edu':
      case 'education':
        push('output', buildEdu());
        break;

      case 'sysinfo':
      case 'systeminfo':
        push('output', buildSysInfo());
        break;

      case 'contact':
        openWindow('contact');
        push('success', 'Opening Contact window...');
        break;

      case 'open': {
        const target = arg.toLowerCase() as WindowId;
        if (VALID_WINDOWS.includes(target)) {
          openWindow(target);
          push('success', `Opening '${target}' window...`);
        } else {
          push('error', `Unknown window '${arg}'. Type 'help' to see all available windows.`);
        }
        break;
      }

      case 'start': {
        if (!arg) { push('error', 'Usage: start <app|url>'); break; }
        const target = arg.toLowerCase();
        if (APP_ALIASES[target]) {
          openWindow(APP_ALIASES[target]);
          push('success', `Starting ${arg}...`);
        } else if (/^https?:\/\//i.test(arg)) {
          window.open(arg, '_blank', 'noopener,noreferrer');
          push('success', `Opening ${arg} in your browser...`);
        } else {
          push('error', `Windows cannot find '${arg}'. Check the spelling and try again.`);
        }
        break;
      }

      case 'calc':
        openWindow('calculator');
        push('success', 'Starting Calculator...');
        break;

      case 'mspaint':
      case 'paint':
        openWindow('paint');
        push('success', 'Starting Paint...');
        break;

      case 'explorer':
      case 'mycomputer':
        openWindow('mycomputer');
        push('success', 'Opening My Computer...');
        break;

      case 'date':
      case 'time':
        push('output', `Current Date/Time: ${new Date().toLocaleString()}`);
        break;

      case 'matrix':
        push('success', 'Initiating matrix protocol...\n(Click anywhere or press Esc to exit)');
        setMatrix(true);
        break;

      case 'bsod':
      case 'bluescreen':
        push('error', '*** STOP: 0xNISCHAL_XP_EASTER_EGG *** Initiating...');
        setTimeout(() => setBsod(true), 600);
        break;

      case 'cls':
      case 'clear':
        setLines([]);
        return;

      case 'exit':
      case 'quit':
        closeWindow('terminal');
        return;

      // ── Filesystem commands ─────────────────────────────────────────────────
      case 'pwd': {
        push('output', pathString(cwd));
        break;
      }

      case 'cd':
      case 'chdir': {
        if (!arg) { push('output', pathString(cwd)); break; }
        const targetPath = resolvePath(cwd, arg);
        const node = getNode(fs, targetPath);
        if (!node) { push('error', `The system cannot find the path specified.`); break; }
        if (node.kind !== 'dir') { push('error', `The directory name is invalid.`); break; }
        setCwd(targetPath);
        break;
      }

      case 'dir':
      case 'ls': {
        const targetPath = arg ? resolvePath(cwd, arg) : cwd;
        const node = getNode(fs, targetPath);
        if (!node) { push('error', `The system cannot find the path specified.`); break; }
        if (node.kind === 'file') {
          const name = targetPath[targetPath.length - 1] ?? '';
          push('output', `${pad(name, 38)} ${pad(formatSize(node.content), 10)} ${node.modified}`);
          break;
        }
        const keys = Object.keys(node.children);
        const totalFiles = keys.filter((k) => node.children[k].kind === 'file').length;
        const totalDirs = keys.length - totalFiles;
        const rows = keys.map((name) => {
          const child = node.children[name];
          const isDir = child.kind === 'dir';
          const when = isDir ? '2026-05-14' : child.modified;
          return `  ${isDir ? '📁' : '📄'}  ${pad(name, 34)} ${pad(isDir ? '<DIR>' : formatSize(child.content), 10)} ${when}`;
        });
        const header = [
          ` Volume in drive C has no label.`,
          ` Volume Serial Number is 0N1C-HAL0`,
          ``,
          ` Directory of ${pathString(targetPath)}`,
          ``,
        ];
        const footer = [
          ``,
          `              ${totalFiles} File(s)`,
          `              ${totalDirs} Dir(s)   68.4 GB free`,
        ];
        push('output', [...header, ...rows, ...footer].join('\n'));
        break;
      }

      case 'mkdir':
      case 'md': {
        if (!arg) { push('error', 'The syntax of the command is incorrect.'); break; }
        const targetPath = resolvePath(cwd, arg);
        const name = targetPath[targetPath.length - 1];
        const parent = targetPath.slice(0, -1);
        const parentNode = getNode(fs, parent);
        if (!parentNode || parentNode.kind !== 'dir') { push('error', 'The system cannot find the path specified.'); break; }
        if (findKey(parentNode.children, name)) { push('error', `A subdirectory or file ${name} already exists.`); break; }
        setFs(updateDir(fs, parent, (d) => ({ ...d, children: { ...d.children, [name]: dir() } })));
        push('success', `Created directory ${name}`);
        break;
      }

      case 'rmdir':
      case 'rd': {
        const force = /\/s/i.test(arg);
        const cleanArg = arg.replace(/\/[sq]/gi, '').trim();
        if (!cleanArg) { push('error', 'The syntax of the command is incorrect.'); break; }
        const targetPath = resolvePath(cwd, cleanArg);
        if (targetPath.length === 0) { push('error', 'Access is denied.'); break; }
        const node = getNode(fs, targetPath);
        if (!node) { push('error', 'The system cannot find the file specified.'); break; }
        if (node.kind !== 'dir') { push('error', 'The directory name is invalid.'); break; }
        if (!force && Object.keys(node.children).length > 0) {
          push('error', `The directory is not empty. Use 'rd /s ${cleanArg}' to remove it and its contents.`);
          break;
        }
        const parent = targetPath.slice(0, -1);
        const name = targetPath[targetPath.length - 1];
        setFs(updateDir(fs, parent, (d) => {
          const next = { ...d.children };
          const key = findKey(next, name);
          if (key) delete next[key];
          return { ...d, children: next };
        }));
        if (cwd.length >= targetPath.length && targetPath.every((seg, i) => cwd[i]?.toLowerCase() === seg.toLowerCase())) {
          setCwd(parent);
        }
        push('success', `Removed directory ${name}`);
        break;
      }

      case 'del':
      case 'erase': {
        const cleanArg = arg.replace(/\/[fqsp]/gi, '').trim();
        if (!cleanArg) { push('error', 'The syntax of the command is incorrect.'); break; }
        const targetPath = resolvePath(cwd, cleanArg);
        const node = getNode(fs, targetPath);
        if (!node) { push('error', `Could Not Find ${pathString(targetPath)}`); break; }
        if (node.kind === 'dir') { push('error', `Access is denied. Use 'rd' for directories.`); break; }
        const parent = targetPath.slice(0, -1);
        const name = targetPath[targetPath.length - 1];
        setFs(updateDir(fs, parent, (d) => {
          const next = { ...d.children };
          const key = findKey(next, name);
          if (key) delete next[key];
          return { ...d, children: next };
        }));
        push('success', `Deleted ${name}`);
        break;
      }

      case 'copy':
      case 'cp':
      case 'move':
      case 'mv': {
        const match = arg.match(/^(?:"([^"]+)"|(\S+))\s+(?:"([^"]+)"|(\S+))$/);
        if (!match) { push('error', `Usage: ${cmd} <source> <destination>`); break; }
        const srcArg = match[1] ?? match[2];
        const dstArg = match[3] ?? match[4];
        const srcPath = resolvePath(cwd, srcArg);
        const dstPathRaw = resolvePath(cwd, dstArg);
        const srcNode = getNode(fs, srcPath);
        if (!srcNode) { push('error', `The system cannot find the file specified: ${srcArg}`); break; }
        const srcParent = srcPath.slice(0, -1);
        const srcName = srcPath[srcPath.length - 1];
        let dstPath = dstPathRaw;
        let dstName = dstPath[dstPath.length - 1];
        const dstNode = getNode(fs, dstPathRaw);
        if (dstNode && dstNode.kind === 'dir') {
          dstPath = [...dstPathRaw, srcName];
          dstName = srcName;
        }
        if (srcPath.join('\\').toLowerCase() === dstPath.join('\\').toLowerCase()) {
          push('error', 'The source and destination are the same.');
          break;
        }
        const dstParent = dstPath.slice(0, -1);
        const dstParentNode = getNode(fs, dstParent);
        if (!dstParentNode || dstParentNode.kind !== 'dir') { push('error', 'The system cannot find the path specified.'); break; }
        // clone helper via structuredClone-like JSON
        const cloneNode = (n: VFSNode): VFSNode => JSON.parse(JSON.stringify(n)) as VFSNode;
        let nextFs = updateDir(fs, dstParent, (d) => ({ ...d, children: { ...d.children, [dstName]: cloneNode(srcNode) } }));
        if (cmd === 'move' || cmd === 'mv') {
          nextFs = updateDir(nextFs, srcParent, (d) => {
            const next = { ...d.children };
            const key = findKey(next, srcName);
            if (key) delete next[key];
            return { ...d, children: next };
          });
        }
        setFs(nextFs);
        push('success', `${cmd === 'move' || cmd === 'mv' ? 'Moved' : 'Copied'} ${srcName} → ${pathString(dstPath)}`);
        break;
      }

      case 'ren':
      case 'rename': {
        const match = arg.match(/^(?:"([^"]+)"|(\S+))\s+("([^"]+)"|(\S+))$/);
        if (!match) { push('error', 'The syntax of the command is incorrect.'); break; }
        const oldArg = match[1] ?? match[2];
        const newArg = match[4] ?? match[5] ?? match[3].replace(/^"|"$/g, '');
        const oldPath = resolvePath(cwd, oldArg);
        const parent = oldPath.slice(0, -1);
        const parentNode = getNode(fs, parent);
        if (!parentNode || parentNode.kind !== 'dir') { push('error', 'The system cannot find the path specified.'); break; }
        const oldKey = findKey(parentNode.children, oldPath[oldPath.length - 1]);
        if (!oldKey) { push('error', `The system cannot find the file specified: ${oldArg}`); break; }
        const cleanNew = newArg.replace(/^"|"$/g, '').split(/[\\/]/).pop() ?? '';
        if (!cleanNew || /[\\/:*?"<>|]/.test(cleanNew)) { push('error', 'A filename cannot contain any of the following characters: \\ / : * ? " < > |'); break; }
        if (findKey(parentNode.children, cleanNew)) { push('error', `A duplicate file name exists, or the file cannot be found.`); break; }
        setFs(updateDir(fs, parent, (d) => {
          const next = { ...d.children };
          const node = next[oldKey];
          delete next[oldKey];
          next[cleanNew] = node;
          return { ...d, children: next };
        }));
        push('success', `Renamed ${oldKey} → ${cleanNew}`);
        break;
      }

      case 'type':
      case 'cat': {
        if (!arg) { push('error', `The syntax of the command is incorrect.`); break; }
        const targetPath = resolvePath(cwd, arg.replace(/^"|"$/g, ''));
        const node = getNode(fs, targetPath);
        if (!node) { push('error', `The system cannot find the file specified: ${arg}`); break; }
        if (node.kind === 'dir') { push('error', `Access is denied.`); break; }
        if (arg.toLowerCase().includes('resume.pdf')) push('output', buildWhoami());
        else push('output', node.content);
        break;
      }

      case 'echo': {
        // Handle redirection: echo text > file  /  >> file
        const redirect = arg.match(/^(.*?)\s*(>>?)\s*(.+)$/);
        if (redirect) {
          const text = redirect[1].replace(/^"|"$/g, '');
          const append = redirect[2] === '>>';
          const targetPath = resolvePath(cwd, redirect[3].replace(/^"|"$/g, ''));
          const err = writeFile(targetPath, append ? text + '\n' : text + '\n', append);
          if (err) push('error', err);
          else push('success', `Wrote ${pathString(targetPath)}`);
        } else {
          push('output', arg || '');
        }
        break;
      }

      case 'tree': {
        const targetPath = arg ? resolvePath(cwd, arg) : cwd;
        const node = getNode(fs, targetPath);
        if (!node) { push('error', 'The system cannot find the path specified.'); break; }
        if (node.kind !== 'dir') { push('error', 'The directory name is invalid.'); break; }
        push('output', [`Folder PATH listing for volume C`, `Volume serial number is 0N1C-HAL0`, pathString(targetPath)].concat(buildTree(node)).join('\n'));
        break;
      }

      case 'find':
      case 'search': {
        const query = arg.replace(/^"|"$/g, '').trim();
        if (!query) { push('error', `Usage: find <text>`); break; }
        const node = getNode(fs, cwd);
        if (!node || node.kind !== 'dir') { push('error', 'Cannot search this location.'); break; }
        const q = query.toLowerCase();
        const hits: string[] = [];
        const walk = (d: VFSDir, base: string) => {
          Object.keys(d.children).forEach((name) => {
            const child = d.children[name];
            const full = base ? `${base}\\${name}` : name;
            if (child.kind === 'dir') walk(child, full);
            else if (child.content.toLowerCase().includes(q) || name.toLowerCase().includes(q)) {
              const line = child.content.split('\n').find((l) => l.toLowerCase().includes(q)) ?? '';
              hits.push(`  ${full}${line ? `\n      ${line.trim().slice(0, 90)}` : ''}`);
            }
          });
        };
        walk(node, '');
        push('output', hits.length ? `Search results for "${query}":\n${hr()}\n${hits.join('\n')}` : `No files found containing "${query}".`);
        break;
      }

      case 'ping':
        push('output', `Pinging ${arg || 'nischalbhandari9825.com.np'} ...\nReply: bytes=32 time=1ms TTL=128\nReply: bytes=32 time=1ms TTL=128\nReply: bytes=32 time=1ms TTL=128\n\nPing statistics: 3 packets sent, 3 received, 0% loss.`);
        break;

      case 'ipconfig':
        push('output', 'Windows IP Configuration\n\nEthernet adapter Local Area Connection:\n  IPv4 Address. . . . . : 192.168.1.42\n  Subnet Mask . . . . . : 255.255.255.0\n  Default Gateway . . . : 192.168.1.1\n\n(This is fictional, obviously 😉)');
        break;

      case 'netstat':
        push('output', [
          'Active Connections',
          '',
          '  Proto  Local Address          Foreign Address        State',
          '  TCP    portfolio-xp:80       0.0.0.0:0              LISTENING',
          '  TCP    portfolio-xp:443      0.0.0.0:0              LISTENING',
          '  TCP    portfolio-xp:49812    142.250.4.100:443      ESTABLISHED',
          '  TCP    portfolio-xp:49830    20.205.243.166:443     ESTABLISHED',
          '  UDP    portfolio-xp:123      *:*                    ',
        ].join('\n'));
        break;

      case 'tracert': {
        const host = arg || 'nischalbhandari9825.com.np';
        push('output', [
          `Tracing route to ${host} over a maximum of 30 hops:`,
          '',
          '  1     1 ms     1 ms     1 ms  192.168.1.1',
          '  2     6 ms     5 ms     7 ms  pokhara-gw.np',
          '  3    18 ms    19 ms    18 ms  kathmandu-core.np',
          '  4   142 ms   140 ms   141 ms  singapore-edge.net',
          `  5   144 ms   143 ms   144 ms  ${host} [203.0.113.42]`,
          '',
          'Trace complete.',
        ].join('\n'));
        break;
      }

      case 'nslookup': {
        const host = arg || 'nischalbhandari9825.com.np';
        push('output', [
          'Server:  UnKnown',
          'Address:  192.168.1.1',
          '',
          `Non-authoritative answer:`,
          `Name:    ${host}`,
          `Address:  203.0.113.42`,
        ].join('\n'));
        break;
      }

      case 'ver':
        push('output', 'Microsoft Windows XP [Version 5.1.2600] — Nischal Portfolio Edition');
        break;

      case 'color':
        push('output', `Color command noted. (Try 'matrix' for a real visual effect!)`);
        break;

      case 'neofetch':
        push('success', buildNeofetch());
        break;

      case 'mines':
      case 'minesweeper':
        push('success', 'Launching Minesweeper...');
        openWindow('minesweeper');
        break;

      case 'notepad':
        push('success', 'Opening Notepad...');
        openWindow('notepad');
        break;

      case 'taskmgr':
      case 'taskmanager':
        push('success', 'Opening Task Manager... (or press Ctrl+Alt+Delete)');
        openWindow('taskmanager');
        break;

      case 'tasklist': {
        const visible = windows.filter((w) => w.isOpen && w.id !== 'terminal');
        const rows = visible.map((w) => `  ${pad(w.id, 16)} ${pad(String(w.isMinimized ? 0 : (w.zIndex % 5000) + 120), 10)} ${w.title.split('—')[0].trim()}`);
        push('output', [
          'Image Name       PID       Window Title',
          hr(60),
          `  ${pad('terminal', 16)} ${pad(String((win?.zIndex ?? 1) % 5000 + 200), 10)} Command Prompt`,
          ...rows,
          hr(60),
          `${visible.length + 1} task(s) running.`,
        ].join('\n'));
        break;
      }

      case 'taskkill': {
        const imMatch = arg.match(/\/im\s+("?[\w-]+"?)/i);
        const pidMatch = arg.match(/\/pid\s+(\S+)/i);
        const target = (imMatch?.[1] ?? pidMatch?.[1] ?? '').replace(/^"|"$/g, '').toLowerCase();
        if (!target) { push('error', 'Usage: taskkill /im <window-id>  or  taskkill /pid <window-id>'); break; }
        const byId = VALID_WINDOWS.find((id) => id === target || APP_ALIASES[target] === id);
        if (!byId) { push('error', `ERROR: The process "${target}" not found.`); break; }
        if (byId === 'terminal') { push('error', 'ERROR: Cannot terminate the current process. Use exit.'); break; }
        const w = windows.find((x) => x.id === byId && x.isOpen);
        if (!w) { push('error', `ERROR: The process "${byId}" is not running.`); break; }
        closeWindow(byId);
        push('success', `SUCCESS: Sent termination signal to ${byId}.`);
        break;
      }

      case 'history':
        push('output', history.length ? history.slice().reverse().map((h, i) => `  ${pad(String(i + 1), 4)} ${h}`).join('\n') : '(no commands in history yet)');
        break;

      case 'logoff':
      case 'shutdown':
      case 'restart': {
        const mode = cmd === 'logoff' ? 'logoff' : cmd === 'restart' ? 'restart' : 'shutdown';
        push('success', `Initiating ${mode}...`);
        setTimeout(() => {
          window.dispatchEvent(new CustomEvent('xp:power-request', { detail: mode }));
        }, 400);
        break;
      }

      case 'resume':
      case 'cv': {
        push('success', 'Opening CV for download...');
        const link = document.createElement('a');
        link.href     = profile.cvPath;
        link.download = 'Nischal-Bhandari-CV.pdf';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        break;
      }

      case 'github':
        push('success', 'Opening GitHub profile...');
        window.open(profile.github, '_blank', 'noopener,noreferrer');
        break;

      case 'linkedin':
        push('success', 'Opening LinkedIn profile...');
        window.open(profile.linkedin, '_blank', 'noopener,noreferrer');
        break;

      // Easter eggs
      case 'hello':
      case 'hi':
        push('output', `Hello there! 👋  Try 'whoami' or 'help'.`);
        break;

      case 'hire':
        push('success', '✅ Good choice! Opening Contact window so you can reach out...');
        openWindow('contact');
        break;

      case 'sudo':
        push('error', `Nice try. This machine runs on merit, not root access. 😄`);
        break;

      default: {
        const similar = COMMANDS.filter((c) => c.startsWith(lower.slice(0, 3)) && c !== cmd).slice(0, 5);
        const hint = similar.length > 0 ? `\nDid you mean: ${similar.join(', ')} ?` : '';
        push('error', `'${cmd}' is not recognized as an internal or external command.${hint}\nType 'help' for available commands.`);
      }
    }
  }, [cwd, fs, history, openWindow, closeWindow, prompt, push, windows, win, writeFile]);

  const completeInput = useCallback((value: string) => {
    const parts = value.split(' ');
    if (parts.length === 1) {
      const prefix = parts[0].toLowerCase();
      const matches = COMMANDS.filter((c) => c.startsWith(prefix));
      if (matches.length === 1) return matches[0] + ' ';
      if (matches.length > 1) {
        // find longest common prefix
        let common = matches[0];
        for (const m of matches) {
          while (!m.startsWith(common)) common = common.slice(0, -1);
        }
        if (common.length > prefix.length) return common;
      }
      return value;
    }
    const last = parts[parts.length - 1];
    const dirMatch = last.match(/^(.*[\\/])([^\\/]*)$/);
    const dirPrefix = dirMatch?.[1] ?? '';
    const namePrefix = (dirMatch?.[2] ?? last).toLowerCase();
    const targetPath = dirPrefix ? resolvePath(cwd, dirPrefix) : cwd;
    const node = getNode(fs, targetPath);
    if (!node || node.kind !== 'dir') return value;
    const matches = Object.keys(node.children).filter((k) => k.toLowerCase().startsWith(namePrefix));
    if (matches.length === 0) return value;
    const pick = matches.length === 1 ? matches[0] : matches.reduce((a, b) => (a.length <= b.length ? a : b));
    parts[parts.length - 1] = dirPrefix + pick;
    return parts.join(' ');
  }, [cwd, fs]);

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.ctrlKey && e.key.toLowerCase() === 'l') {
      e.preventDefault();
      setLines([]);
      return;
    }
    if (e.ctrlKey && e.key.toLowerCase() === 'c' && !matrix) {
      e.preventDefault();
      push('output', '^C');
      setInput('');
      return;
    }
    if (e.ctrlKey && e.key.toLowerCase() === 'v') return; // allow native paste
    if (e.key === 'Enter') {
      const cmd = input;
      setHistory((h) => [cmd, ...h].slice(0, 100));
      setHistIdx(-1);
      setInput('');
      runCommand(cmd);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const idx = Math.min(histIdx + 1, history.length - 1);
      setHistIdx(idx);
      setInput(history[idx] ?? '');
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const idx = Math.max(histIdx - 1, -1);
      setHistIdx(idx);
      setInput(idx === -1 ? '' : (history[idx] ?? ''));
    } else if (e.key === 'Escape' && matrix) {
      setMatrix(false);
    } else if (e.key === 'Tab') {
      e.preventDefault();
      setInput((current) => completeInput(current));
    }
  };

  const menus: Record<string, WindowMenuEntry[]> = {
    File: [
      { label: 'Close', action: () => closeWindow('terminal') },
    ],
    Edit: [
      { label: 'Copy Output', action: () => { navigator.clipboard?.writeText(lines.map((l) => l.text).join('\n')).catch(() => {}); } },
      { label: 'Clear Screen', shortcut: 'Ctrl+L', action: () => setLines([]) },
    ],
    View: [
      { label: 'Matrix Rain', action: () => setMatrix(true) },
      { label: 'Blue Screen', action: () => setBsod(true) },
    ],
    Help: [
      { label: 'Show Help', action: () => push('output', buildHelp()) },
      { label: 'Keyboard Shortcuts', action: () => openWindow('shortcuts') },
    ],
  };

  const lineColor: Record<Line['kind'], string> = {
    output:  'text-[#b0b0b0]',
    prompt:  'text-white',
    error:   'text-[#ff6b6b]',
    success: 'text-[#50fa7b]',
  };

  if (!win?.isOpen) return null;

  const BSOD_TEXT = `A problem has been detected and Windows has been shut down to
prevent damage to your computer.

NISCHAL_XP_EASTER_EGG_FOUND

If this is the first time you've seen this Stop error screen,
restart your computer. If this screen appears again:

  Check your portfolio thoroughly.
  Open the Terminal and type 'hire'.
  Contact Nischal immediately.

Technical information:

*** STOP: 0x0000HIRE (0xNISCHAL00, 0x4A4F424F, 0x46464552, 0x21212121)

Beginning dump of physical memory...
Physical memory dump complete.

Contact ${profile.email} or your nearest recruiter.`;

  return (
    <>
      {/* ── BSOD overlay (covers entire viewport) ── */}
      {bsod && (
        <div
          className="fixed inset-0 z-[9999] flex flex-col p-8 cursor-pointer select-none"
          style={{ background: '#0000aa', color: '#fff', fontFamily: 'Courier New, monospace', fontSize: 13, lineHeight: 1.6 }}
          onClick={() => setBsod(false)}
        >
          <div className="inline-block px-2 mb-4" style={{ background: '#aaa', color: '#0000aa', fontWeight: 'bold', fontSize: 13 }}>
            Windows
          </div>
          <pre className="whitespace-pre-wrap">{BSOD_TEXT}</pre>
          <div className="mt-6 text-[13px] opacity-70">(Click anywhere to dismiss)</div>
        </div>
      )}

      <XPWindow
        id="terminal"
        menuItems={['File', 'Edit', 'View', 'Help']}
        menus={menus}
        statusText={`${pathString(cwd)}  |  type 'help' for commands  |  Tab to autocomplete`}
        noPadding
      >
        {matrix ? (
          <div
            className="relative w-full h-full bg-black cursor-pointer"
            onClick={() => setMatrix(false)}
          >
            <canvas ref={canvasRef} className="w-full h-full" />
            <div className="absolute top-2 right-3 text-green-400 text-[12px] opacity-50 font-mono">
              Click or Esc to exit
            </div>
          </div>
        ) : (
          <div
            className="w-full h-full bg-black text-[#c0c0c0] font-mono text-[13px] flex flex-col overflow-y-auto p-2"
            style={{ cursor: 'text' }}
            onClick={() => inputRef.current?.focus()}
          >
            {lines.map((line, i) => (
              <pre
                key={i}
                className={`whitespace-pre-wrap leading-snug mb-0.5 ${lineColor[line.kind]}`}
              >
                {line.text}
              </pre>
            ))}

            {/* Input row */}
            <div className="flex items-center gap-1 mt-1">
              <span className="text-[#50fa7b] flex-shrink-0 select-none">{prompt}</span>
              <input
                ref={inputRef}
                className="flex-1 bg-transparent text-white outline-none border-none font-mono text-[13px] caret-white"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                autoFocus
                spellCheck={false}
                autoComplete="off"
                autoCorrect="off"
                aria-label="Command input"
              />
            </div>
            <div ref={bottomRef} />
          </div>
        )}
      </XPWindow>
    </>
  );
}
