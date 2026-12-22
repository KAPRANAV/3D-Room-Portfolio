import { useEffect, useRef, useState } from 'react';
import { OS_THEMES, WALLPAPERS, type OsThemeId, type WallpaperId } from '../../../data/portfolio';
import { DesktopWallpaper } from '../DesktopWallpaper';
import { soundEngine } from '../../../audio/soundEngine';

/* ======================== MINESWEEPER ======================== */
interface Cell {
  mine: boolean;
  revealed: boolean;
  flagged: boolean;
  adj: number;
}

function createBoard(rows: number, cols: number, mines: number): Cell[][] {
  const board: Cell[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ({ mine: false, revealed: false, flagged: false, adj: 0 }))
  );
  let placed = 0;
  while (placed < mines) {
    const r = Math.floor(Math.random() * rows);
    const c = Math.floor(Math.random() * cols);
    if (!board[r][c].mine) {
      board[r][c].mine = true;
      placed++;
    }
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let count = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && board[nr][nc].mine) count++;
        }
      }
      board[r][c].adj = count;
    }
  }
  return board;
}

const NUM_COLORS = ['', '#0000ff', '#008000', '#ff0000', '#000080', '#800000', '#008080', '#000000', '#808080'];

export function MinesweeperApp() {
  const ROWS = 9;
  const COLS = 9;
  const MINES = 10;
  const [board, setBoard] = useState<Cell[][]>(() => createBoard(ROWS, COLS, MINES));
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing');
  const [time, setTime] = useState(0);

  useEffect(() => {
    if (status !== 'playing') return;
    const id = window.setInterval(() => setTime((t) => Math.min(999, t + 1)), 1000);
    return () => window.clearInterval(id);
  }, [status]);

  const reset = () => {
    soundEngine.playClick();
    setBoard(createBoard(ROWS, COLS, MINES));
    setStatus('playing');
    setTime(0);
  };

  const reveal = (r: number, c: number) => {
    if (status !== 'playing') return;
    const next = board.map((row) => row.map((cell) => ({ ...cell })));
    const target = next[r][c];
    if (target.revealed || target.flagged) return;

    if (target.mine) {
      soundEngine.playBoom();
      for (let i = 0; i < ROWS; i++) {
        for (let j = 0; j < COLS; j++) {
          if (next[i][j].mine) next[i][j].revealed = true;
        }
      }
      setBoard(next);
      setStatus('lost');
      return;
    }

    soundEngine.playGameBeep(520, 0.04, 'triangle');
    const stack = [[r, c]];
    while (stack.length) {
      const [cr, cc] = stack.pop()!;
      const cell = next[cr][cc];
      if (cell.revealed || cell.flagged) continue;
      cell.revealed = true;
      if (cell.adj === 0) {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = cr + dr;
            const nc = cc + dc;
            if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && !next[nr][nc].revealed) {
              stack.push([nr, nc]);
            }
          }
        }
      }
    }

    const unrevealedSafe = next.flat().filter((cell) => !cell.revealed && !cell.mine).length;
    setBoard(next);
    if (unrevealedSafe === 0) {
      soundEngine.playNotify();
      setStatus('won');
    }
  };

  const toggleFlag = (e: React.MouseEvent, r: number, c: number) => {
    e.preventDefault();
    if (status !== 'playing' || board[r][c].revealed) return;
    soundEngine.playClick();
    const next = board.map((row) => row.map((cell) => ({ ...cell })));
    next[r][c].flagged = !next[r][c].flagged;
    setBoard(next);
  };

  const flagsLeft = MINES - board.flat().filter((c) => c.flagged).length;

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-3 gap-2.5" style={{ background: 'var(--win-face)' }}>
      <div className="win-bevel-in px-2.5 py-1.5 flex items-center justify-between w-[240px]">
        <div className="bg-black text-[#ff2b2b] font-mono text-[16px] font-bold px-1.5 leading-tight tabular-nums">
          {String(Math.max(0, flagsLeft)).padStart(3, '0')}
        </div>
        <button type="button" onClick={reset} className="win-btn w-8 h-7 text-[15px] flex items-center justify-center">
          {status === 'lost' ? '😵' : status === 'won' ? '😎' : '🙂'}
        </button>
        <div className="bg-black text-[#ff2b2b] font-mono text-[16px] font-bold px-1.5 leading-tight tabular-nums">
          {String(time).padStart(3, '0')}
        </div>
      </div>

      <div className="win-bevel-in p-1 grid grid-cols-9 gap-[1px] bg-[#808080]">
        {board.map((row, r) =>
          row.map((cell, c) => (
            <button
              key={`${r}-${c}`}
              type="button"
              onClick={() => reveal(r, c)}
              onContextMenu={(e) => toggleFlag(e, r, c)}
              className={`w-[25px] h-[25px] flex items-center justify-center text-[12px] font-bold leading-none ${
                cell.revealed ? 'bg-[#d0d0d0]' : 'win-btn'
              }`}
              style={{
                color: cell.revealed && !cell.mine ? NUM_COLORS[cell.adj] : '#000',
              }}
            >
              {cell.revealed ? (cell.mine ? '●' : cell.adj > 0 ? cell.adj : '') : cell.flagged ? '⚑' : ''}
            </button>
          ))
        )}
      </div>
      <div className="text-[10.5px]" style={{ color: 'var(--win-text-muted)' }}>
        {status === 'won'
          ? 'You cleared the field!'
          : status === 'lost'
            ? 'Hit a mine — click smiley to retry.'
            : 'Left-click reveal · Right-click flag'}
      </div>
    </div>
  );
}

/* ======================== SNAKE ======================== */
export function SnakeApp() {
  const GRID = 18;
  const [snake, setSnake] = useState<[number, number][]>([
    [8, 9],
    [7, 9],
    [6, 9],
  ]);
  const [food, setFood] = useState<[number, number]>([13, 9]);
  const [running, setRunning] = useState(true);
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(() => {
    try {
      return Number(localStorage.getItem('pranav_snake_high') || 0);
    } catch {
      return 0;
    }
  });
  const dirRef = useRef<[number, number]>([1, 0]);
  const pendingDirRef = useRef<[number, number]>([1, 0]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const [dx, dy] = dirRef.current;
      if ((e.key === 'ArrowUp' || e.key === 'w') && dy === 0) pendingDirRef.current = [0, -1];
      if ((e.key === 'ArrowDown' || e.key === 's') && dy === 0) pendingDirRef.current = [0, 1];
      if ((e.key === 'ArrowLeft' || e.key === 'a') && dx === 0) pendingDirRef.current = [-1, 0];
      if ((e.key === 'ArrowRight' || e.key === 'd') && dx === 0) pendingDirRef.current = [1, 0];
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!running || gameOver) return;
    const id = window.setInterval(() => {
      dirRef.current = pendingDirRef.current;
      setSnake((prev) => {
        const [hx, hy] = prev[0];
        const nx = hx + dirRef.current[0];
        const ny = hy + dirRef.current[1];
        if (nx < 0 || ny < 0 || nx >= GRID || ny >= GRID || prev.some(([x, y]) => x === nx && y === ny)) {
          soundEngine.playBoom();
          setGameOver(true);
          setRunning(false);
          return prev;
        }
        const ate = nx === food[0] && ny === food[1];
        const next = [[nx, ny] as [number, number], ...(ate ? prev : prev.slice(0, -1))];
        if (ate) {
          soundEngine.playGameBeep(740, 0.08, 'square');
          setScore((s) => {
            const ns = s + 10;
            if (ns > highScore) {
              setHighScore(ns);
              try {
                localStorage.setItem('pranav_snake_high', String(ns));
              } catch {
                // ignore
              }
            }
            return ns;
          });
          setFood([Math.floor(Math.random() * GRID), Math.floor(Math.random() * GRID)]);
        }
        return next;
      });
    }, 120);
    return () => window.clearInterval(id);
  }, [running, gameOver, food, highScore]);

  const reset = () => {
    dirRef.current = [1, 0];
    pendingDirRef.current = [1, 0];
    setSnake([
      [8, 9],
      [7, 9],
      [6, 9],
    ]);
    setFood([13, 9]);
    setScore(0);
    setGameOver(false);
    setRunning(true);
    soundEngine.playClick();
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-2.5 p-3" style={{ background: 'var(--win-face)' }}>
      <div className="flex items-center justify-between w-[270px] text-[11.5px] font-bold tabular-nums">
        <span>Score: {score}</span>
        <span>Best: {highScore}</span>
        <button type="button" onClick={gameOver ? reset : () => setRunning((r) => !r)} className="win-btn px-2.5 py-0.5 text-[11px]">
          {gameOver ? 'Restart' : running ? 'Pause' : 'Resume'}
        </button>
      </div>
      <div
        className="win-bevel-in bg-[#16281c] relative"
        style={{ width: `${GRID * 15}px`, height: `${GRID * 15}px` }}
      >
        {snake.map(([x, y], i) => (
          <div
            key={`${x}-${y}-${i}`}
            className="absolute"
            style={{
              left: `${x * 15 + 1}px`,
              top: `${y * 15 + 1}px`,
              width: '13px',
              height: '13px',
              background: i === 0 ? '#9fffa8' : '#4cd160',
            }}
          />
        ))}
        <div
          className="absolute rounded-full bg-[#ef4444]"
          style={{ left: `${food[0] * 15 + 2}px`, top: `${food[1] * 15 + 2}px`, width: '11px', height: '11px' }}
        />
        {gameOver && (
          <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center text-white gap-2">
            <div className="text-[16px] font-bold">Game Over</div>
            <button type="button" onClick={reset} className="win-btn px-3 py-1 text-[11px] font-bold">
              Play Again
            </button>
          </div>
        )}
      </div>
      <div className="text-[10.5px]" style={{ color: 'var(--win-text-muted)' }}>
        Use Arrow keys or WASD to steer
      </div>
    </div>
  );
}

/* ======================== BRICK BREAKER ======================== */
export function BreakoutApp() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing');
  const [runKey, setRunKey] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const W = 340;
    const H = 260;

    let paddleX = W / 2 - 34;
    const paddleW = 68;
    const paddleH = 9;
    let bx = W / 2;
    let by = H - 40;
    let vx = 2.4;
    let vy = -2.6;
    let curScore = 0;
    let curLives = 3;
    let stopped = false;

    const colors = ['#e06c75', '#e5c07b', '#98c379', '#61afef'];
    const bricks: { x: number; y: number; w: number; h: number; alive: boolean; color: string }[] = [];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 7; c++) {
        bricks.push({ x: 16 + c * 45, y: 24 + r * 18, w: 40, h: 12, alive: true, color: colors[r] });
      }
    }

    const onMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      paddleX = Math.max(0, Math.min(W - paddleW, mx - paddleW / 2));
    };
    canvas.addEventListener('mousemove', onMove);

    let raf = 0;
    const loop = () => {
      if (stopped) return;
      ctx.fillStyle = '#121824';
      ctx.fillRect(0, 0, W, H);

      bx += vx;
      by += vy;
      if (bx < 6 || bx > W - 6) {
        vx = -vx;
        soundEngine.playGameBeep(420, 0.04, 'triangle');
      }
      if (by < 6) {
        vy = -vy;
        soundEngine.playGameBeep(480, 0.04, 'triangle');
      }
      if (by >= H - 22 && by <= H - 12 && bx >= paddleX - 4 && bx <= paddleX + paddleW + 4 && vy > 0) {
        vy = -Math.abs(vy);
        vx = ((bx - (paddleX + paddleW / 2)) / (paddleW / 2)) * 3.1;
        soundEngine.playGameBeep(540, 0.05, 'triangle');
      }
      if (by > H) {
        curLives--;
        setLives(curLives);
        if (curLives <= 0) {
          soundEngine.playBoom();
          setStatus('lost');
          stopped = true;
          return;
        }
        bx = W / 2;
        by = H - 40;
        vx = 2.4;
        vy = -2.6;
      }

      let aliveCount = 0;
      for (const b of bricks) {
        if (!b.alive) continue;
        aliveCount++;
        if (bx >= b.x - 4 && bx <= b.x + b.w + 4 && by >= b.y - 4 && by <= b.y + b.h + 4) {
          b.alive = false;
          vy = -vy;
          curScore += 20;
          setScore(curScore);
          soundEngine.playGameBeep(680, 0.06, 'square');
        }
        if (b.alive) {
          ctx.fillStyle = b.color;
          ctx.fillRect(b.x, b.y, b.w, b.h);
        }
      }
      if (aliveCount === 0) {
        soundEngine.playNotify();
        setStatus('won');
        stopped = true;
        return;
      }

      // Paddle & ball
      ctx.fillStyle = '#e6eaf0';
      ctx.fillRect(paddleX, H - 18, paddleW, paddleH);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(bx, by, 5, 0, Math.PI * 2);
      ctx.fill();

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      canvas.removeEventListener('mousemove', onMove);
    };
  }, [runKey]);

  const restart = () => {
    setScore(0);
    setLives(3);
    setStatus('playing');
    setRunKey((k) => k + 1);
    soundEngine.playClick();
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-2 p-3" style={{ background: 'var(--win-face)' }}>
      <div className="flex items-center justify-between w-[340px] text-[11.5px] font-bold tabular-nums">
        <span>Score: {score}</span>
        <span>Lives: {lives}</span>
        <button type="button" onClick={restart} className="win-btn px-2.5 py-0.5 text-[11px]">
          Restart
        </button>
      </div>
      <div className="relative win-bevel-in">
        <canvas ref={canvasRef} width={340} height={260} className="block cursor-crosshair" />
        {status !== 'playing' && (
          <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center text-white gap-2">
            <div className="text-[16px] font-bold">{status === 'won' ? 'All Bricks Cleared!' : 'Out of Lives'}</div>
            <button type="button" onClick={restart} className="win-btn px-3 py-1 text-[11px] font-bold">
              Play Again
            </button>
          </div>
        )}
      </div>
      <div className="text-[10.5px]" style={{ color: 'var(--win-text-muted)' }}>
        Move mouse left/right inside the screen to bounce the ball
      </div>
    </div>
  );
}

/* ======================== DISPLAY PROPERTIES (WALLPAPERS & THEMES) ======================== */
interface DisplayProps {
  wallpaper: WallpaperId;
  themeId: OsThemeId;
  onChangeWallpaper: (id: WallpaperId) => void;
  onChangeTheme: (id: OsThemeId) => void;
}

export function DisplayPropertiesApp({
  wallpaper,
  themeId,
  onChangeWallpaper,
  onChangeTheme,
}: DisplayProps) {
  return (
    <div className="flex-1 p-3.5 overflow-y-auto win-scrollbar space-y-4" style={{ background: 'var(--win-face)', color: 'var(--win-text)' }}>
      {/* Live CRT Preview */}
      <div className="flex flex-col items-center">
        <div className="w-[216px] h-[142px] bg-[#b5b5b5] win-bevel-out p-2.5 flex flex-col">
          <div className="flex-1 relative win-bevel-in overflow-hidden">
            <DesktopWallpaper id={wallpaper} />
            <div className="absolute right-4 bottom-4 w-24 h-16 win-window p-0.5 flex flex-col">
              <div className="h-3 win-titlebar-active text-[7px] px-1 flex items-center">Preview</div>
              <div className="flex-1" style={{ background: 'var(--win-surface)' }} />
            </div>
          </div>
        </div>
        <div className="w-20 h-2.5 bg-[#999]" />
        <div className="w-36 h-2.5 bg-[#b5b5b5] win-bevel-out" />
      </div>

      {/* Wallpaper selector */}
      <div>
        <h3 className="text-[12px] font-bold mb-1.5">Desktop Wallpaper</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {WALLPAPERS.map((wp) => {
            const active = wallpaper === wp.id;
            return (
              <button
                key={wp.id}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onChangeWallpaper(wp.id);
                }}
                className={`p-1 text-left cursor-pointer ${active ? 'win-btn win-btn-pressed' : 'win-btn'}`}
              >
                <div className="h-10 w-full relative overflow-hidden win-bevel-in mb-1">
                  <DesktopWallpaper id={wp.id} />
                </div>
                <div className="text-[11px] font-bold truncate">{wp.name}</div>
                <div className="text-[9.5px] truncate" style={{ color: 'var(--win-text-muted)' }}>
                  {wp.description}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Theme selector */}
      <div>
        <h3 className="text-[12px] font-bold mb-1.5">Window Color Scheme</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {OS_THEMES.map((t) => {
            const active = themeId === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onChangeTheme(t.id);
                }}
                className={`px-2 py-1.5 flex items-center gap-2 text-left cursor-pointer ${
                  active ? 'win-btn win-btn-pressed font-bold' : 'win-btn'
                }`}
              >
                <span className="w-4 h-4 shrink-0 border border-black" style={{ background: t.preview }} />
                <span className="text-[11px] truncate">{t.name}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
