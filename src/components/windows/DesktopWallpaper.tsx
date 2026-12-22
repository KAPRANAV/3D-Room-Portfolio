import type { WallpaperId } from '../../data/portfolio';

export function DesktopWallpaper({ id }: { id: WallpaperId }) {
  if (id === 'teal') {
    return <div className="absolute inset-0 bg-[#008080]" />;
  }

  if (id === 'bliss') {
    return (
      <div className="absolute inset-0 overflow-hidden bg-gradient-to-b from-[#256ec2] via-[#7eb8e8] to-[#c9e4f5]">
        <svg viewBox="0 0 1200 720" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
          <ellipse cx="260" cy="140" rx="140" ry="34" fill="rgba(255,255,255,0.72)" />
          <ellipse cx="340" cy="128" rx="95" ry="26" fill="rgba(255,255,255,0.82)" />
          <ellipse cx="890" cy="170" rx="170" ry="38" fill="rgba(255,255,255,0.62)" />
          <path d="M0 430 Q300 320 660 440 T1200 390 L1200 720 L0 720 Z" fill="#6ab04c" />
          <path d="M0 490 Q420 390 880 510 T1200 470 L1200 720 L0 720 Z" fill="#4f9636" />
          <path d="M0 570 Q540 500 1200 590 L1200 720 L0 720 Z" fill="#3a7527" />
        </svg>
      </div>
    );
  }

  if (id === 'sunset') {
    return (
      <div className="absolute inset-0 overflow-hidden bg-gradient-to-b from-[#1f1c33] via-[#7f4651] to-[#e69b56]">
        <svg viewBox="0 0 1200 720" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
          <defs>
            <linearGradient id="sunG" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fff0b8" />
              <stop offset="100%" stopColor="#e87a4a" />
            </linearGradient>
          </defs>
          <circle cx="600" cy="400" r="145" fill="url(#sunG)" opacity="0.92" />
          <rect x="0" y="425" width="1200" height="295" fill="#231a2c" opacity="0.88" />
          {Array.from({ length: 12 }).map((_, i) => (
            <line
              key={`h-${i}`}
              x1="0"
              y1={425 + i * i * 2.4}
              x2="1200"
              y2={425 + i * i * 2.4}
              stroke="rgba(244,178,106,0.42)"
              strokeWidth="1.5"
            />
          ))}
          {Array.from({ length: 19 }).map((_, i) => (
            <line
              key={`v-${i}`}
              x1="600"
              y1="425"
              x2={-420 + i * 115}
              y2="720"
              stroke="rgba(244,178,106,0.34)"
              strokeWidth="1.5"
            />
          ))}
        </svg>
      </div>
    );
  }

  if (id === 'starfield') {
    const stars = Array.from({ length: 95 }).map((_, i) => ({
      x: (i * 137.5) % 100,
      y: (i * 73.1) % 100,
      r: (i % 3) * 0.65 + 0.75,
      o: 0.35 + ((i * 19) % 60) / 100,
    }));
    return (
      <div className="absolute inset-0 overflow-hidden bg-gradient-to-br from-[#070b17] via-[#101c38] to-[#081020]">
        <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
          <circle cx="72" cy="28" r="18" fill="rgba(78,118,196,0.14)" />
          <circle cx="28" cy="68" r="22" fill="rgba(162,110,180,0.09)" />
          {stars.map((st, idx) => (
            <circle key={idx} cx={st.x} cy={st.y} r={st.r * 0.22} fill="#eef5ff" opacity={st.o} />
          ))}
        </svg>
      </div>
    );
  }

  if (id === 'blueprint') {
    return (
      <div
        className="absolute inset-0 bg-[#183b66]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.12) 1px, transparent 1px), linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)',
          backgroundSize: '80px 80px, 80px 80px, 16px 16px, 16px 16px',
        }}
      >
        <div className="absolute bottom-14 right-8 text-white/35 font-mono text-[11px] text-right leading-relaxed">
          <div>WORKSTATION 98 · ARCH REV 2.6</div>
          <div>SCALE 1:1 · 1024 × 768</div>
        </div>
      </div>
    );
  }

  // Matrix Phosphor
  const cols = Array.from({ length: 24 });
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#061209] font-mono text-[12px] text-[#35c45d]/45 select-none">
      <div className="grid grid-cols-12 md:grid-cols-24 h-full px-2">
        {cols.map((_, i) => (
          <div
            key={i}
            className="flex flex-col items-center leading-5"
            style={{ paddingTop: `${(i * 37) % 160}px`, opacity: 0.25 + ((i * 17) % 60) / 100 }}
          >
            {'01PRANAVDEV0110WORK77'.split('').map((ch, j) => (
              <span key={j} className={j === 15 ? 'text-[#c9ffd4]' : ''}>
                {ch}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
