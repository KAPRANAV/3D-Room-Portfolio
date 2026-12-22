import { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../../../audio/soundEngine';

interface CarObstacle {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  speed: number;
  lane: number;
}

interface CoinItem {
  x: number;
  y: number;
  collected: boolean;
}

const HIGH_KEY = 'pranav_turbo_race_high_v1';

export function RacingGameApp() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [speedKmh, setSpeedKmh] = useState(90);
  const [coins, setCoins] = useState(0);
  const [lives, setLives] = useState(3);
  const [status, setStatus] = useState<'ready' | 'playing' | 'over'>('ready');
  const [highScore, setHighScore] = useState(() => {
    try {
      return Number(localStorage.getItem(HIGH_KEY) || 0);
    } catch {
      return 0;
    }
  });
  const [runKey, setRunKey] = useState(0);
  const keysRef = useRef<Record<string, boolean>>({});
  const stateRef = useRef({ status: 'ready' });
  stateRef.current.status = status;

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code)) {
        e.preventDefault();
      }
    };
    const up = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const W = 380;
    const H = 340;
    const roadX = 72;
    const roadW = 236;
    const lanes = [roadX + 34, roadX + 94, roadX + 154, roadX + 202];

    let playerX = W / 2;
    const playerY = H - 64;
    const playerW = 28;
    const playerH = 48;

    let roadOffset = 0;
    let gameSpeed = 3.6;
    let curScore = 0;
    let curCoins = 0;
    let curLives = 3;
    let spawnTimer = 0;
    let coinTimer = 0;
    let invuln = 0;
    let stopped = false;

    const enemies: CarObstacle[] = [];
    const coinList: CoinItem[] = [];
    const carColors = ['#3b82f6', '#eab308', '#f4f4f5', '#22c55e', '#a855f7'];

    const drawCar = (cx: number, cy: number, w: number, h: number, bodyColor: string, isPlayer = false) => {
      const x = cx - w / 2;
      const y = cy - h / 2;
      // Wheels
      ctx.fillStyle = '#111';
      ctx.fillRect(x - 3, y + 7, 4, 10);
      ctx.fillRect(x + w - 1, y + 7, 4, 10);
      ctx.fillRect(x - 3, y + h - 17, 4, 10);
      ctx.fillRect(x + w - 1, y + h - 17, 4, 10);
      // Chassis
      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 5);
      ctx.fill();
      // Windshield
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x + 4, y + (isPlayer ? 11 : h - 19), w - 8, 10);
      // Rear window
      ctx.fillRect(x + 5, y + (isPlayer ? h - 14 : 9), w - 10, 6);
      // Racing stripe for player
      if (isPlayer) {
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(cx - 2, y + 1, 4, h - 2);
        // Headlights
        ctx.fillStyle = '#fffde7';
        ctx.fillRect(x + 3, y, 5, 3);
        ctx.fillRect(x + w - 8, y, 5, 3);
        // Tail lights
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(x + 3, y + h - 3, 6, 3);
        ctx.fillRect(x + w - 9, y + h - 3, 6, 3);
      } else {
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(x + 3, y + h - 3, 5, 3);
        ctx.fillRect(x + w - 8, y + h - 3, 5, 3);
      }
    };

    let raf = 0;
    const loop = () => {
      if (stopped) return;
      const isPlaying = stateRef.current.status === 'playing';
      const keys = keysRef.current;

      if (isPlaying) {
        const steerLeft = keys['ArrowLeft'] || keys['KeyA'];
        const steerRight = keys['ArrowRight'] || keys['KeyD'];
        const boost = keys['ArrowUp'] || keys['KeyW'];
        const brake = keys['ArrowDown'] || keys['KeyS'];

        const targetSpeed = boost ? 7.4 : brake ? 2.4 : 4.2 + Math.min(3.5, curScore / 1800);
        gameSpeed += (targetSpeed - gameSpeed) * 0.08;
        setSpeedKmh(Math.round(gameSpeed * 26));

        const steerSpeed = 4.6;
        if (steerLeft) playerX -= steerSpeed;
        if (steerRight) playerX += steerSpeed;
        playerX = Math.max(roadX + 20, Math.min(roadX + roadW - 20, playerX));

        roadOffset = (roadOffset + gameSpeed * 1.65) % 44;
        curScore += gameSpeed * 0.35;
        setScore(Math.floor(curScore));

        spawnTimer -= 1;
        if (spawnTimer <= 0) {
          const lane = Math.floor(Math.random() * 4);
          enemies.push({
            x: lanes[lane],
            y: -40,
            w: 26,
            h: 44,
            color: carColors[Math.floor(Math.random() * carColors.length)],
            speed: 1.5 + Math.random() * 1.8,
            lane,
          });
          spawnTimer = Math.max(24, 58 - curScore / 120);
        }

        coinTimer -= 1;
        if (coinTimer <= 0) {
          const lane = Math.floor(Math.random() * 4);
          coinList.push({ x: lanes[lane], y: -20, collected: false });
          coinTimer = 75;
        }

        if (invuln > 0) invuln--;

        // Move enemies & collide
        for (let i = enemies.length - 1; i >= 0; i--) {
          const en = enemies[i];
          en.y += gameSpeed + en.speed * 0.45;
          if (en.y > H + 50) {
            enemies.splice(i, 1);
            continue;
          }
          if (
            invuln === 0 &&
            Math.abs(en.x - playerX) < (en.w + playerW) * 0.43 &&
            Math.abs(en.y - playerY) < (en.h + playerH) * 0.42
          ) {
            soundEngine.playBoom();
            curLives--;
            setLives(curLives);
            invuln = 65;
            enemies.splice(i, 1);
            if (curLives <= 0) {
              const finalScore = Math.floor(curScore);
              if (finalScore > highScore) {
                setHighScore(finalScore);
                try {
                  localStorage.setItem(HIGH_KEY, String(finalScore));
                } catch {
                  // ignore
                }
              }
              setStatus('over');
            }
          }
        }

        // Move coins & collect
        for (let i = coinList.length - 1; i >= 0; i--) {
          const cn = coinList[i];
          cn.y += gameSpeed * 1.25;
          if (cn.y > H + 20) {
            coinList.splice(i, 1);
            continue;
          }
          if (!cn.collected && Math.hypot(cn.x - playerX, cn.y - playerY) < 26) {
            cn.collected = true;
            curCoins++;
            curScore += 100;
            setCoins(curCoins);
            setScore(Math.floor(curScore));
            soundEngine.playGameBeep(880, 0.08, 'sine');
            coinList.splice(i, 1);
          }
        }
      } else {
        roadOffset = (roadOffset + 2.2) % 44;
      }

      // Draw grassy village countryside shoulders
      ctx.fillStyle = '#3f6e3a';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#355f31';
      for (let y = -44; y < H + 44; y += 44) {
        const ty = y + roadOffset;
        // Side trees scrolling past
        ctx.beginPath();
        ctx.arc(32, ty, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(W - 32, ty + 20, 14, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#4e8546';
      for (let y = -44; y < H + 44; y += 44) {
        const ty = y + roadOffset;
        ctx.beginPath();
        ctx.arc(28, ty - 3, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(W - 35, ty + 17, 9, 0, Math.PI * 2);
        ctx.fill();
      }

      // Asphalt highway
      ctx.fillStyle = '#2d3138';
      ctx.fillRect(roadX, 0, roadW, H);

      // Red & white rumble curbs
      for (let y = -44; y < H + 44; y += 22) {
        const stripe = Math.floor((y + roadOffset) / 22) % 2 === 0;
        ctx.fillStyle = stripe ? '#d6453a' : '#f1f1ef';
        ctx.fillRect(roadX - 6, y + (roadOffset % 22), 6, 22);
        ctx.fillRect(roadX + roadW, y + (roadOffset % 22), 6, 22);
      }

      // Dashed lane dividers
      ctx.fillStyle = 'rgba(255,255,255,0.68)';
      for (let i = 1; i < 4; i++) {
        const lx = roadX + (roadW / 4) * i;
        for (let y = -44; y < H + 44; y += 44) {
          ctx.fillRect(lx - 2, y + roadOffset, 4, 22);
        }
      }

      // Draw coins
      for (const cn of coinList) {
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(cn.x, cn.y, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Draw enemy traffic
      for (const en of enemies) {
        drawCar(en.x, en.y, en.w, en.h, en.color, false);
      }

      // Draw player car (subtle blink while invulnerable after hit)
      if (invuln === 0 || Math.floor(invuln / 5) % 2 === 0) {
        drawCar(playerX, playerY, playerW, playerH, '#dc2626', true);
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
    };
  }, [runKey, highScore]);

  const startRace = () => {
    soundEngine.playNotify();
    setScore(0);
    setCoins(0);
    setLives(3);
    setSpeedKmh(105);
    setStatus('playing');
    setRunKey((k) => k + 1);
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-2 p-2.5" style={{ background: 'var(--win-face)' }}>
      <div className="w-[380px] flex items-center justify-between text-[11px] font-bold tabular-nums px-1">
        <span>Score: {score}</span>
        <span>Coins: {coins}</span>
        <span>{speedKmh} km/h</span>
        <span>Lives: {'♥'.repeat(Math.max(0, lives))}</span>
      </div>

      <div className="relative win-bevel-in overflow-hidden">
        <canvas ref={canvasRef} width={380} height={340} className="block" />

        {status === 'ready' && (
          <div className="absolute inset-0 bg-black/55 flex flex-col items-center justify-center text-white gap-2.5 p-4 text-center">
            <div className="text-[22px] font-bold tracking-tight">Turbo Highway</div>
            <div className="text-[11.5px] text-[#e5e7eb]">
              Dodge traffic, grab gold coins, and set a high score.
              <br />
              Steer: A/D or Arrow keys · Boost: W/Up · Brake: S/Down
            </div>
            <button type="button" onClick={startRace} className="win-btn px-4 py-1.5 text-[12px] font-bold mt-1">
              Start Race
            </button>
          </div>
        )}

        {status === 'over' && (
          <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center text-white gap-2 p-4 text-center">
            <div className="text-[20px] font-bold">Crash! Game Over</div>
            <div className="text-[12.5px] tabular-nums">
              Final Score: <strong>{score}</strong> · Coins: <strong>{coins}</strong>
              <br />
              Best Score: <strong>{highScore}</strong>
            </div>
            <button type="button" onClick={startRace} className="win-btn px-4 py-1.5 text-[12px] font-bold mt-1">
              Race Again
            </button>
          </div>
        )}
      </div>

      <div className="w-[380px] flex justify-between text-[10.5px] px-1" style={{ color: 'var(--win-text-muted)' }}>
        <span>Best: {highScore}</span>
        <span>W/↑ Boost · S/↓ Brake · A/D/←/→ Steer</span>
      </div>
    </div>
  );
}
