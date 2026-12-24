import { useRef, type ReactNode } from 'react';
import { RetroIcon } from './RetroIcons';
import { soundEngine } from '../../audio/soundEngine';

export interface WindowState {
  id: string;
  appId: string;
  title: string;
  icon: string;
  x: number;
  y: number;
  width: number;
  height: number;
  minimized: boolean;
  maximized: boolean;
  zIndex: number;
  payload?: Record<string, string>;
}

interface WindowFrameProps {
  win: WindowState;
  active: boolean;
  boundsWidth: number;
  boundsHeight: number;
  onFocus: (id: string) => void;
  onMove: (id: string, x: number, y: number) => void;
  onMinimize: (id: string) => void;
  onToggleMaximize: (id: string) => void;
  onClose: (id: string) => void;
  children: ReactNode;
}

export function WindowFrame({
  win,
  active,
  boundsWidth,
  boundsHeight,
  onFocus,
  onMove,
  onMinimize,
  onToggleMaximize,
  onClose,
  children,
}: WindowFrameProps) {
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);

  if (win.minimized) return null;

  const handleTitlePointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    onFocus(win.id);
    if (win.maximized) return;
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: win.x,
      origY: win.y,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handleTitlePointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    const maxX = Math.max(0, boundsWidth - 160);
    const maxY = Math.max(0, boundsHeight - 68);
    const nx = Math.max(-win.width + 160, Math.min(maxX, dragRef.current.origX + dx));
    const ny = Math.max(0, Math.min(maxY, dragRef.current.origY + dy));
    onMove(win.id, nx, ny);
  };

  const handleTitlePointerUp = () => {
    dragRef.current = null;
  };

  const clampedWidth = Math.min(win.width, Math.max(260, boundsWidth - 12));
  const clampedHeight = Math.min(win.height, Math.max(200, boundsHeight - 44));
  const clampedLeft = Math.max(4, Math.min(win.x, Math.max(4, boundsWidth - clampedWidth - 4)));
  const clampedTop = Math.max(4, Math.min(win.y, Math.max(4, boundsHeight - clampedHeight - 38)));

  const style: React.CSSProperties = win.maximized
    ? { left: 0, top: 0, width: '100%', height: 'calc(100% - 34px)', zIndex: win.zIndex }
    : {
        left: `${clampedLeft}px`,
        top: `${clampedTop}px`,
        width: `${clampedWidth}px`,
        height: `${clampedHeight}px`,
        zIndex: win.zIndex,
      };

  return (
    <div
      style={style}
      onMouseDown={() => onFocus(win.id)}
      className="absolute win-window flex flex-col p-[3px] animate-fade-in"
    >
      {/* Title bar */}
      <div
        onPointerDown={handleTitlePointerDown}
        onPointerMove={handleTitlePointerMove}
        onPointerUp={handleTitlePointerUp}
        onDoubleClick={() => {
          soundEngine.playClick();
          onToggleMaximize(win.id);
        }}
        className={`flex items-center justify-between gap-2 px-1.5 py-[3px] select-none shrink-0 cursor-move ${
          active ? 'win-titlebar-active' : 'win-titlebar-inactive'
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="shrink-0 flex items-center">
            <RetroIcon id={win.icon} size={15} />
          </span>
          <span className="text-[12px] font-bold tracking-[0.01em] truncate">{win.title}</span>
        </div>

        <div className="flex items-center gap-[3px] shrink-0">
          <button
            type="button"
            title="Minimize"
            onClick={(e) => {
              e.stopPropagation();
              soundEngine.playClick();
              onMinimize(win.id);
            }}
            className="win-btn w-[18px] h-[16px] flex items-end justify-center pb-[3px] font-bold text-[10px] leading-none"
          >
            _
          </button>
          <button
            type="button"
            title={win.maximized ? 'Restore' : 'Maximize'}
            onClick={(e) => {
              e.stopPropagation();
              soundEngine.playClick();
              onToggleMaximize(win.id);
            }}
            className="win-btn w-[18px] h-[16px] flex items-center justify-center text-[10px] leading-none"
          >
            {win.maximized ? '❐' : '□'}
          </button>
          <button
            type="button"
            title="Close"
            onClick={(e) => {
              e.stopPropagation();
              soundEngine.playClick();
              onClose(win.id);
            }}
            className="win-btn w-[18px] h-[16px] flex items-center justify-center font-bold text-[11px] leading-none ml-[1px]"
          >
            ×
          </button>
        </div>
      </div>

      {/* Content body */}
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden mt-[2px]">{children}</div>
    </div>
  );
}
