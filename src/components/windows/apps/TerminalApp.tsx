import { useEffect, useRef, useState } from 'react';
import { getNodePath, type VfsNode } from '../../../data/filesystem';
import { PORTFOLIO_EXPERIENCE, PORTFOLIO_PROFILE, PORTFOLIO_PROJECTS, PORTFOLIO_SKILLS } from '../../../data/portfolio';
import { soundEngine } from '../../../audio/soundEngine';

interface TerminalProps {
  nodes: VfsNode[];
  onOpenApp: (appId: string) => void;
  onCloseSelf: () => void;
}

interface TermLine {
  id: number;
  text: string;
  tone?: 'normal' | 'accent' | 'muted' | 'error';
}

export function TerminalApp({ nodes, onOpenApp, onCloseSelf }: TerminalProps) {
  const [cwdId, setCwdId] = useState('dir-root');
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [histPtr, setHistPtr] = useState<number>(-1);
  const [matrixMode, setMatrixMode] = useState(false);
  const [lines, setLines] = useState<TermLine[]>([
    { id: 1, text: 'Workstation 98 Command Prompt [Version 4.10.2222]', tone: 'accent' },
    { id: 2, text: 'Type "help" for available commands, or "neofetch" for system info.', tone: 'muted' },
    { id: 3, text: '' },
  ]);
  const nextId = useRef(10);
  const endRef = useRef<HTMLDivElement | null>(null);
  const matrixCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [lines]);

  // Animated Matrix rain overlay when user types `matrix`
  useEffect(() => {
    if (!matrixMode) return;
    const canvas = matrixCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = (canvas.width = canvas.clientWidth || 560);
    const h = (canvas.height = canvas.clientHeight || 300);
    const cols = Math.floor(w / 14);
    const drops = Array(cols).fill(1);
    const chars = '01PRANAVDEV@#$%&*';

    const timer = window.setInterval(() => {
      ctx.fillStyle = 'rgba(0, 12, 4, 0.14)';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#38d964';
      ctx.font = '13px monospace';
      drops.forEach((y, i) => {
        const ch = chars[Math.floor(Math.random() * chars.length)];
        ctx.fillText(ch, i * 14, y * 14);
        if (y * 14 > h && Math.random() > 0.96) drops[i] = 0;
        drops[i]++;
      });
    }, 55);

    return () => window.clearInterval(timer);
  }, [matrixMode]);

  const append = (entries: (string | { text: string; tone?: TermLine['tone'] })[]) => {
    setLines((prev) => [
      ...prev,
      ...entries.map((e) =>
        typeof e === 'string'
          ? { id: nextId.current++, text: e, tone: 'normal' as const }
          : { id: nextId.current++, text: e.text, tone: e.tone ?? 'normal' }
      ),
    ]);
  };

  const runCommand = (raw: string) => {
    const trimmed = raw.trim();
    const promptPath = getNodePath(nodes, cwdId);
    append([{ text: `${promptPath}> ${trimmed}`, tone: 'accent' }]);
    if (!trimmed) return;

    setHistory((h) => [trimmed, ...h].slice(0, 30));
    setHistPtr(-1);
    soundEngine.playClick();

    const parts = trimmed.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const arg = parts.slice(1).join(' ');

    switch (cmd) {
      case 'help':
        append([
          'Available commands:',
          '  help              Show this help summary',
          '  dir / ls          List files in current directory',
          '  cd <folder>       Change directory (use .. to go up)',
          '  type / cat <file> Read contents of a file',
          '  pwd               Print working path',
          '  whoami            Display developer profile',
          '  about             Show bio summary',
          '  projects          List featured projects',
          '  skills            Display skill categories',
          '  experience        Print career timeline',
          '  contact           Show contact info',
          '  open <app>        Launch app (projects, browser, snake, minesweeper, display...)',
          '  neofetch          Show system specs',
          '  tree              Display directory structure',
          '  matrix            Enter falling code screensaver (click to exit)',
          '  calc <expr>       Quick arithmetic evaluator',
          '  date              Current date & time',
          '  cls / clear       Clear terminal output',
          '  exit              Close Command Prompt',
        ]);
        break;
      case 'cls':
      case 'clear':
        setLines([]);
        break;
      case 'pwd':
        append([promptPath]);
        break;
      case 'date':
        append([new Date().toString()]);
        break;
      case 'whoami':
        append([`${PORTFOLIO_PROFILE.name} — ${PORTFOLIO_PROFILE.title} (${PORTFOLIO_PROFILE.location})`]);
        break;
      case 'about':
        append(PORTFOLIO_PROFILE.bioParagraphs);
        break;
      case 'projects':
        append(
          PORTFOLIO_PROJECTS.map((p) => `  [${p.year}] ${p.title.padEnd(24)} ${p.category} · ${p.metrics[0].value}`)
        );
        break;
      case 'skills':
        append(
          PORTFOLIO_SKILLS.map((g) => `  ${g.category}: ${g.skills.map((s) => s.name).join(', ')}`)
        );
        break;
      case 'experience':
        append(
          PORTFOLIO_EXPERIENCE.map((e) => `  ${e.period.padEnd(15)} ${e.role} @ ${e.company}`)
        );
        break;
      case 'contact':
        append([
          `  Email:    ${PORTFOLIO_PROFILE.email}`,
          `  GitHub:   ${PORTFOLIO_PROFILE.github}`,
          `  LinkedIn: ${PORTFOLIO_PROFILE.linkedin}`,
          `  Location: ${PORTFOLIO_PROFILE.location}`,
        ]);
        break;
      case 'dir':
      case 'ls': {
        const children = nodes.filter((n) => n.parentId === cwdId && !n.deleted);
        if (children.length === 0) append(['  (empty directory)']);
        else {
          append(
            children.map((n) =>
              n.type === 'folder' ? `  <DIR>     ${n.name}` : `  ${(n.sizeLabel ?? '1 KB').padEnd(9)} ${n.name}`
            )
          );
        }
        break;
      }
      case 'cd': {
        if (!arg || arg === '\\' || arg === '/') {
          setCwdId('dir-root');
        } else if (arg === '..') {
          const cur = nodes.find((n) => n.id === cwdId);
          if (cur?.parentId) setCwdId(cur.parentId);
        } else {
          const target = nodes.find(
            (n) =>
              n.parentId === cwdId &&
              n.type === 'folder' &&
              !n.deleted &&
              n.name.toLowerCase() === arg.toLowerCase()
          );
          if (target) setCwdId(target.id);
          else append([{ text: `Directory not found: ${arg}`, tone: 'error' }]);
        }
        break;
      }
      case 'cat':
      case 'type': {
        const file = nodes.find(
          (n) =>
            n.parentId === cwdId &&
            n.type === 'file' &&
            !n.deleted &&
            n.name.toLowerCase() === arg.toLowerCase()
        );
        if (!file) append([{ text: `File not found: ${arg}`, tone: 'error' }]);
        else append((file.content ?? '').split('\n'));
        break;
      }
      case 'tree': {
        const printBranch = (pid: string, prefix: string): string[] => {
          const kids = nodes.filter((n) => n.parentId === pid && !n.deleted);
          return kids.flatMap((k, i) => {
            const last = i === kids.length - 1;
            const line = `${prefix}${last ? '└─ ' : '├─ '}${k.name}${k.type === 'folder' ? '\\' : ''}`;
            return k.type === 'folder' ? [line, ...printBranch(k.id, prefix + (last ? '   ' : '│  '))] : [line];
          });
        };
        append(['C:\\', ...printBranch('dir-root', '')]);
        break;
      }
      case 'neofetch':
        append([
          { text: '   ▄██████▄    pranav@dev-pc', tone: 'accent' },
          '  █  ■  ■  █   ------------------',
          '  █  ▀▀▀▀  █   OS: Workstation 98 SE',
          '   ▀██████▀    Role: Full Stack Developer',
          '    ██  ██     Stack: MERN & Python',
          '  ▄████████▄   Location: Trivandrum, IN',
          '               Shell: PranavDOS v1.0',
          '               Display: 32" Curved IPS 165Hz',
        ]);
        break;
      case 'open': {
        const allowed = [
          'about',
          'projects',
          'skills',
          'experience',
          'contact',
          'explorer',
          'browser',
          'media',
          'music',
          'racing',
          'display',
          'minesweeper',
          'snake',
          'breakout',
          'notepad',
          'recycle',
        ];
        const key = arg.toLowerCase();
        if (allowed.includes(key)) {
          onOpenApp(key);
          append([`Launching ${key}...`]);
        } else {
          append([{ text: `Unknown app "${arg}". Try: ${allowed.join(', ')}`, tone: 'error' }]);
        }
        break;
      }
      case 'matrix':
        setMatrixMode(true);
        append(['Matrix rain active. Click anywhere on the canvas to exit.']);
        break;
      case 'calc': {
        try {
          if (!/^[\d\s+\-*/().%]+$/.test(arg)) throw new Error('Invalid chars');
          // Safe restricted arithmetic evaluator
          const res = Function(`"use strict"; return (${arg})`)();
          append([`= ${String(res)}`]);
        } catch {
          append([{ text: 'Usage: calc 12 * (4 + 3)', tone: 'error' }]);
        }
        break;
      }
      case 'echo':
        append([arg]);
        break;
      case 'exit':
        onCloseSelf();
        break;
      default:
        append([{ text: `'${cmd}' is not recognized. Type "help" for commands.`, tone: 'error' }]);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length > 0 && histPtr < history.length - 1) {
        const next = histPtr + 1;
        setHistPtr(next);
        setInput(history[next]);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (histPtr > 0) {
        const next = histPtr - 1;
        setHistPtr(next);
        setInput(history[next]);
      } else {
        setHistPtr(-1);
        setInput('');
      }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const cmds = ['help', 'dir', 'cd', 'cat', 'whoami', 'projects', 'skills', 'experience', 'contact', 'neofetch', 'tree', 'matrix', 'open', 'clear', 'exit'];
      const match = cmds.find((c) => c.startsWith(input.toLowerCase()));
      if (match) setInput(match);
    }
  };

  return (
    <div className="flex-1 relative win-bevel-in bg-[#0b0f0c] text-[#b7f5c4] font-mono text-[12px] leading-[1.45] flex flex-col overflow-hidden crt-scanlines">
      {matrixMode && (
        <canvas
          ref={matrixCanvasRef}
          onClick={() => setMatrixMode(false)}
          className="absolute inset-0 w-full h-full z-20 cursor-pointer"
          title="Click to exit Matrix mode"
        />
      )}

      <div className="flex-1 overflow-y-auto p-2.5 space-y-0.5 win-scrollbar">
        {lines.map((line) => (
          <pre
            key={line.id}
            className="whitespace-pre-wrap break-words font-mono m-0"
            style={{
              color:
                line.tone === 'accent'
                  ? '#ffffff'
                  : line.tone === 'muted'
                    ? '#7bbf8a'
                    : line.tone === 'error'
                      ? '#f28b82'
                      : '#b7f5c4',
            }}
          >
            {line.text}
          </pre>
        ))}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          runCommand(input);
          setInput('');
        }}
        className="flex items-center gap-1.5 px-2.5 py-1.5 bg-[#080b09] border-t border-[#1e3322] shrink-0"
      >
        <span className="text-white shrink-0">{getNodePath(nodes, cwdId)}&gt;</span>
        <input
          autoFocus
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          className="flex-1 bg-transparent text-[#d7ffe0] outline-none font-mono text-[12px]"
        />
      </form>
    </div>
  );
}
