export function RetroIcon({ id, size = 32 }: { id: string; size?: number }) {
  const s = size;
  switch (id) {
    case 'about':
      return (
        <svg width={s} height={s} viewBox="0 0 32 32" fill="none">
          <rect x="4" y="4" width="24" height="19" rx="1" fill="#dfdfdf" stroke="#111" strokeWidth="1.5" />
          <rect x="7" y="7" width="18" height="13" fill="#008080" stroke="#111" strokeWidth="1" />
          <circle cx="16" cy="11.5" r="2.6" fill="#f7d7b5" />
          <path d="M11 18.5C11 15.8 13.2 14.5 16 14.5C18.8 14.5 21 15.8 21 18.5" fill="#2c4f8a" />
          <rect x="11" y="23" width="10" height="3" fill="#999" stroke="#111" strokeWidth="1" />
          <rect x="7" y="26" width="18" height="2.5" fill="#c0c0c0" stroke="#111" strokeWidth="1" />
        </svg>
      );
    case 'projects':
    case 'folder':
      return (
        <svg width={s} height={s} viewBox="0 0 32 32" fill="none">
          <path d="M3 9H13L15.5 6H29V26H3V9Z" fill="#e5b84b" stroke="#111" strokeWidth="1.5" />
          <path d="M3 10.5H29V26H3V10.5Z" fill="#f4d06f" stroke="#111" strokeWidth="1.2" />
          <path d="M5 13H27" stroke="#fff4cc" strokeWidth="1.2" />
        </svg>
      );
    case 'skills':
      return (
        <svg width={s} height={s} viewBox="0 0 32 32" fill="none">
          <rect x="8" y="8" width="16" height="16" fill="#2b3a42" stroke="#111" strokeWidth="1.5" />
          <rect x="11" y="11" width="10" height="10" fill="#4f839c" stroke="#d0e8f2" strokeWidth="1" />
          {[11, 16, 21].map((p) => (
            <g key={p}>
              <line x1={p} y1="3" x2={p} y2="8" stroke="#c9a35b" strokeWidth="2" />
              <line x1={p} y1="24" x2={p} y2="29" stroke="#c9a35b" strokeWidth="2" />
              <line x1="3" y1={p} x2="8" y2={p} stroke="#c9a35b" strokeWidth="2" />
              <line x1="24" y1={p} x2="29" y2={p} stroke="#c9a35b" strokeWidth="2" />
            </g>
          ))}
        </svg>
      );
    case 'experience':
      return (
        <svg width={s} height={s} viewBox="0 0 32 32" fill="none">
          <rect x="4" y="9" width="24" height="18" rx="1" fill="#8b5a3c" stroke="#111" strokeWidth="1.5" />
          <path d="M11 9V6H21V9" stroke="#111" strokeWidth="1.8" fill="none" />
          <rect x="4" y="15" width="24" height="3" fill="#6b4027" />
          <rect x="13.5" y="14" width="5" height="5" fill="#e5c165" stroke="#111" strokeWidth="1" />
        </svg>
      );
    case 'contact':
      return (
        <svg width={s} height={s} viewBox="0 0 32 32" fill="none">
          <rect x="3" y="7" width="26" height="18" fill="#faf7ee" stroke="#111" strokeWidth="1.5" />
          <path d="M3 8L16 18L29 8" stroke="#111" strokeWidth="1.5" fill="#efe7d3" />
          <circle cx="24" cy="21" r="4" fill="#c85c3c" stroke="#111" strokeWidth="1" />
        </svg>
      );
    case 'explorer':
      return (
        <svg width={s} height={s} viewBox="0 0 32 32" fill="none">
          <path d="M3 8H12L14.5 5H27V24H3V8Z" fill="#d9aa3f" stroke="#111" strokeWidth="1.5" />
          <rect x="6" y="12" width="22" height="14" fill="#f7da7c" stroke="#111" strokeWidth="1.5" />
          <circle cx="22" cy="19" r="5" fill="#7fc8e8" stroke="#111" strokeWidth="1.2" />
          <line x1="25.5" y1="22.5" x2="29" y2="26" stroke="#111" strokeWidth="2.2" />
        </svg>
      );
    case 'browser':
      return (
        <svg width={s} height={s} viewBox="0 0 32 32" fill="none">
          <circle cx="16" cy="16" r="11" fill="#2c7ec4" stroke="#111" strokeWidth="1.5" />
          <ellipse cx="16" cy="16" rx="5" ry="11" stroke="#c8ecff" strokeWidth="1.2" fill="none" />
          <line x1="5" y1="16" x2="27" y2="16" stroke="#c8ecff" strokeWidth="1.2" />
          <path d="M7 11H25M7 21H25" stroke="#c8ecff" strokeWidth="1" />
          <path d="M4 21C10 25 22 14 29 9" stroke="#f4c542" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'terminal':
      return (
        <svg width={s} height={s} viewBox="0 0 32 32" fill="none">
          <rect x="3" y="5" width="26" height="22" fill="#c0c0c0" stroke="#111" strokeWidth="1.5" />
          <rect x="5" y="7" width="22" height="4" fill="#000080" />
          <rect x="5" y="12" width="22" height="13" fill="#0d0f12" />
          <path d="M8 16L12 18.5L8 21" stroke="#4ade80" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="14" y1="21" x2="20" y2="21" stroke="#4ade80" strokeWidth="1.8" />
        </svg>
      );
    case 'display':
      return (
        <svg width={s} height={s} viewBox="0 0 32 32" fill="none">
          <rect x="4" y="4" width="24" height="19" fill="#d8d8d8" stroke="#111" strokeWidth="1.5" />
          <rect x="7" y="7" width="18" height="13" fill="#3a7ab8" />
          <circle cx="12" cy="12" r="2.2" fill="#f7d560" />
          <path d="M7 19L12 14L16 17.5L20 13L25 19Z" fill="#4f9954" />
          <rect x="11" y="23" width="10" height="4" fill="#aaa" stroke="#111" strokeWidth="1" />
        </svg>
      );
    case 'minesweeper':
      return (
        <svg width={s} height={s} viewBox="0 0 32 32" fill="none">
          <circle cx="16" cy="17" r="8" fill="#1a1a1a" stroke="#000" strokeWidth="1" />
          <path d="M16 5V29M4 17H28M8 9L24 25M24 9L8 25" stroke="#1a1a1a" strokeWidth="2.4" />
          <circle cx="13.5" cy="14.5" r="2.2" fill="#ffffff" />
          <circle cx="24" cy="7" r="2.5" fill="#e53935" />
        </svg>
      );
    case 'snake':
      return (
        <svg width={s} height={s} viewBox="0 0 32 32" fill="none">
          <rect x="4" y="4" width="24" height="24" fill="#1b3022" stroke="#111" strokeWidth="1.5" />
          <path d="M8 22H16V15H23V9" stroke="#6ee777" strokeWidth="4" strokeLinecap="square" />
          <rect x="21" y="20" width="4" height="4" fill="#ef4444" />
        </svg>
      );
    case 'breakout':
      return (
        <svg width={s} height={s} viewBox="0 0 32 32" fill="none">
          <rect x="4" y="4" width="24" height="24" fill="#171e2b" stroke="#111" strokeWidth="1.5" />
          <rect x="6" y="7" width="6" height="3" fill="#e06c75" />
          <rect x="13" y="7" width="6" height="3" fill="#e5c07b" />
          <rect x="20" y="7" width="6" height="3" fill="#61afef" />
          <rect x="6" y="11" width="6" height="3" fill="#98c379" />
          <rect x="20" y="11" width="6" height="3" fill="#c678dd" />
          <circle cx="17" cy="19" r="2.3" fill="#fff" />
          <rect x="10" y="24" width="12" height="2.6" rx="1" fill="#dfdfdf" />
        </svg>
      );
    case 'games':
      return (
        <svg width={s} height={s} viewBox="0 0 32 32" fill="none">
          <rect x="4" y="10" width="24" height="14" rx="4" fill="#c8ccd4" stroke="#111" strokeWidth="1.5" />
          <path d="M10 14V20M7 17H13" stroke="#222" strokeWidth="2.2" />
          <circle cx="20.5" cy="18" r="1.8" fill="#c83e3b" />
          <circle cx="23.5" cy="15.5" r="1.8" fill="#2c6eb5" />
        </svg>
      );
    case 'notepad':
    case 'file':
      return (
        <svg width={s} height={s} viewBox="0 0 32 32" fill="none">
          <path d="M6 4H21L26 9V28H6V4Z" fill="#ffffff" stroke="#111" strokeWidth="1.5" />
          <path d="M21 4V9H26" fill="#dcdcdc" stroke="#111" strokeWidth="1.2" />
          <rect x="6" y="4" width="15" height="4" fill="#3a7ca5" />
          <line x1="9" y1="13" x2="23" y2="13" stroke="#444" strokeWidth="1.3" />
          <line x1="9" y1="17" x2="23" y2="17" stroke="#444" strokeWidth="1.3" />
          <line x1="9" y1="21" x2="18" y2="21" stroke="#444" strokeWidth="1.3" />
        </svg>
      );
    case 'media':
      return (
        <svg width={s} height={s} viewBox="0 0 32 32" fill="none">
          <rect x="3" y="5" width="26" height="22" rx="2" fill="#2c3e50" stroke="#111" strokeWidth="1.5" />
          <rect x="6" y="8" width="20" height="12" fill="#101820" />
          <polygon points="13,10.5 21,14 13,17.5" fill="#4cc9f0" />
          <rect x="6" y="22.5" width="20" height="2" fill="#94a3b8" />
          <rect x="6" y="22.5" width="9" height="2" fill="#f59e0b" />
        </svg>
      );
    case 'music':
      return (
        <svg width={s} height={s} viewBox="0 0 32 32" fill="none">
          <circle cx="16" cy="16" r="12" fill="#181a1f" stroke="#111" strokeWidth="1.5" />
          <circle cx="16" cy="16" r="8" stroke="#363c47" strokeWidth="1" fill="none" />
          <circle cx="16" cy="16" r="4.5" fill="#c26142" stroke="#f0dfd5" strokeWidth="1" />
          <circle cx="16" cy="16" r="1.4" fill="#000" />
        </svg>
      );
    case 'racing':
      return (
        <svg width={s} height={s} viewBox="0 0 32 32" fill="none">
          <rect x="4" y="4" width="24" height="24" rx="2" fill="#3f6e3a" stroke="#111" strokeWidth="1.5" />
          <rect x="9" y="4" width="14" height="24" fill="#2d3138" />
          <line x1="16" y1="6" x2="16" y2="26" stroke="#fff" strokeWidth="1.2" strokeDasharray="3 3" />
          <rect x="12" y="13" width="8" height="12" rx="2" fill="#dc2626" stroke="#111" strokeWidth="0.9" />
          <rect x="13.5" y="16" width="5" height="3" fill="#1e293b" />
        </svg>
      );
    case 'recycle':
      return (
        <svg width={s} height={s} viewBox="0 0 32 32" fill="none">
          <path d="M9 8H23L21.5 27H10.5L9 8Z" fill="#d9e4ea" stroke="#111" strokeWidth="1.5" />
          <rect x="7" y="6" width="18" height="3" fill="#b4c4cf" stroke="#111" strokeWidth="1.2" />
          <line x1="13" y1="11" x2="13.5" y2="24" stroke="#5b7282" strokeWidth="1.3" />
          <line x1="16" y1="11" x2="16" y2="24" stroke="#5b7282" strokeWidth="1.3" />
          <line x1="19" y1="11" x2="18.5" y2="24" stroke="#5b7282" strokeWidth="1.3" />
        </svg>
      );
    default:
      return (
        <svg width={s} height={s} viewBox="0 0 32 32" fill="none">
          <rect x="6" y="6" width="20" height="20" fill="#c0c0c0" stroke="#111" strokeWidth="1.5" />
        </svg>
      );
  }
}
