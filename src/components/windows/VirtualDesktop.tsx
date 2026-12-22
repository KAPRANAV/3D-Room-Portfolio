import { useEffect, useRef, useState } from 'react';
import { Maximize2, Minimize2, Power, Volume2, VolumeX } from 'lucide-react';
import { createInitialFilesystem, type VfsNode } from '../../data/filesystem';
import { OS_THEMES, type OsThemeId, type WallpaperId } from '../../data/portfolio';
import { soundEngine } from '../../audio/soundEngine';
import { DesktopWallpaper } from './DesktopWallpaper';
import { RetroIcon } from './RetroIcons';
import { WindowFrame, type WindowState } from './WindowFrame';
import { AboutApp, ContactApp, ExperienceApp, ProjectsApp, SkillsApp } from './apps/PortfolioApps';
import { ExplorerApp, NotepadApp, RecycleBinApp } from './apps/ExplorerAndNotepad';
import { BrowserApp } from './apps/BrowserApp';
import { TerminalApp } from './apps/TerminalApp';
import { BreakoutApp, DisplayPropertiesApp, MinesweeperApp, SnakeApp } from './apps/GamesAndDisplay';
import { MediaPlayerApp, type MediaTrack } from './apps/MediaPlayerApp';
import { RacingGameApp } from './apps/RacingGameApp';

interface VirtualDesktopProps {
  pcOn: boolean;
  wallpaper: WallpaperId;
  themeId: OsThemeId;
  muted: boolean;
  mediaTracks: MediaTrack[];
  activeTrackId: string | null;
  onAddMediaFiles: (files: FileList) => void;
  onSelectTrack: (id: string) => void;
  onRemoveTrack: (id: string) => void;
  onPowerToggle: (on: boolean) => void;
  onChangeWallpaper: (id: WallpaperId) => void;
  onChangeTheme: (id: OsThemeId) => void;
  onToggleMute: () => void;
  onStandUp: () => void;
}

const DESKTOP_ICONS = [
  { id: 'about', label: 'About Me' },
  { id: 'projects', label: 'Projects' },
  { id: 'skills', label: 'Skills' },
  { id: 'experience', label: 'Experience' },
  { id: 'contact', label: 'Contact' },
  { id: 'explorer', label: 'File Manager' },
  { id: 'browser', label: 'Browser' },
  { id: 'terminal', label: 'Terminal' },
  { id: 'media', label: 'Media Player' },
  { id: 'racing', label: 'Turbo Racing' },
  { id: 'display', label: 'Wallpapers' },
  { id: 'minesweeper', label: 'Minesweeper' },
  { id: 'snake', label: 'Snake' },
  { id: 'breakout', label: 'Brick Breaker' },
  { id: 'notepad', label: 'Notepad' },
  { id: 'recycle', label: 'Recycle Bin' },
];

const APP_CONFIG: Record<string, { title: string; icon: string; w: number; h: number }> = {
  about: { title: 'About Me — K A Pranav', icon: 'about', w: 620, h: 480 },
  projects: { title: 'My Projects — Portfolio', icon: 'projects', w: 680, h: 500 },
  skills: { title: 'Skills & Technical Stack', icon: 'skills', w: 620, h: 470 },
  experience: { title: 'Experience — Path So Far', icon: 'experience', w: 600, h: 470 },
  contact: { title: 'Contact K A Pranav', icon: 'contact', w: 560, h: 455 },
  explorer: { title: 'Windows Explorer — C:\\', icon: 'explorer', w: 660, h: 440 },
  browser: { title: 'PranavNet Explorer', icon: 'browser', w: 740, h: 500 },
  terminal: { title: 'MS-DOS Prompt', icon: 'terminal', w: 620, h: 400 },
  media: { title: 'Classic Media Player (Video & Music)', icon: 'media', w: 660, h: 455 },
  music: { title: 'Music Player', icon: 'music', w: 600, h: 430 },
  racing: { title: 'Turbo Highway Racing', icon: 'racing', w: 420, h: 445 },
  display: { title: 'Display Properties', icon: 'display', w: 560, h: 485 },
  minesweeper: { title: 'Minesweeper', icon: 'minesweeper', w: 295, h: 365 },
  snake: { title: 'Snake', icon: 'snake', w: 325, h: 365 },
  breakout: { title: 'Brick Breaker', icon: 'breakout', w: 390, h: 365 },
  notepad: { title: 'Notepad', icon: 'notepad', w: 540, h: 390 },
  recycle: { title: 'Recycle Bin', icon: 'recycle', w: 460, h: 360 },
};

export function VirtualDesktop({
  pcOn,
  wallpaper,
  themeId,
  muted,
  mediaTracks,
  activeTrackId,
  onAddMediaFiles,
  onSelectTrack,
  onRemoveTrack,
  onPowerToggle,
  onChangeWallpaper,
  onChangeTheme,
  onToggleMute,
  onStandUp,
}: VirtualDesktopProps) {
  const [bootPhase, setBootPhase] = useState<'off' | 'bios' | 'splash' | 'ready'>(pcOn ? 'ready' : 'off');
  const [fullscreen, setFullscreen] = useState(false);
  const [selectedIcon, setSelectedIcon] = useState<string | null>(null);
  const [startOpen, setStartOpen] = useState(false);
  const [clockText, setClockText] = useState('');
  const [vfsNodes, setVfsNodes] = useState<VfsNode[]>(() => createInitialFilesystem());
  const [windows, setWindows] = useState<WindowState[]>([
    {
      id: 'win-welcome',
      appId: 'about',
      title: 'About Me — K A Pranav',
      icon: 'about',
      x: 262,
      y: 28,
      width: 620,
      height: 455,
      minimized: false,
      maximized: false,
      zIndex: 2,
    },
  ]);
  const [activeWinId, setActiveWinId] = useState<string | null>('win-welcome');
  const zCounter = useRef(5);
  const desktopRef = useRef<HTMLDivElement | null>(null);
  const [bounds, setBounds] = useState({ w: 1120, h: 660 });
  const prevPcOn = useRef(pcOn);

  // Boot animation & classic startup sound when PC turns on
  useEffect(() => {
    let t1 = 0;
    let t2 = 0;
    if (pcOn && !prevPcOn.current) {
      setBootPhase('bios');
      soundEngine.playSwitchClick();
      t1 = window.setTimeout(() => {
        setBootPhase('splash');
        soundEngine.playBootChime();
      }, 900);
      t2 = window.setTimeout(() => {
        setBootPhase('ready');
      }, 2400);
    } else if (!pcOn && prevPcOn.current) {
      setBootPhase('off');
      setStartOpen(false);
    }
    prevPcOn.current = pcOn;
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [pcOn]);

  // Measure desktop bounds for clamping windows
  useEffect(() => {
    const update = () => {
      if (desktopRef.current) {
        setBounds({
          w: desktopRef.current.clientWidth || 1000,
          h: desktopRef.current.clientHeight || 600,
        });
      }
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [fullscreen, bootPhase]);

  // Live taskbar clock
  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setClockText(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    };
    updateClock();
    const id = window.setInterval(updateClock, 10000);
    return () => window.clearInterval(id);
  }, []);

  // Esc key stands up from PC
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (startOpen) setStartOpen(false);
        else onStandUp();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [startOpen, onStandUp]);

  const openApp = (appId: string, payload?: Record<string, string>, customTitle?: string) => {
    const cfg = APP_CONFIG[appId];
    if (!cfg) return;
    setStartOpen(false);
    soundEngine.playWindowOpen();

    // Reuse existing non-file window if same app (unless notepad opening different file)
    const existing =
      appId !== 'notepad' ? windows.find((w) => w.appId === appId) : undefined;
    if (existing) {
      zCounter.current += 1;
      setWindows((prev) =>
        prev.map((w) =>
          w.id === existing.id ? { ...w, minimized: false, zIndex: zCounter.current } : w
        )
      );
      setActiveWinId(existing.id);
      return;
    }

    zCounter.current += 1;
    const offset = (windows.length % 6) * 26;
    const newWin: WindowState = {
      id: `win-${appId}-${Date.now()}`,
      appId,
      title: customTitle ?? cfg.title,
      icon: cfg.icon,
      x: 96 + offset,
      y: 26 + offset,
      width: cfg.w,
      height: cfg.h,
      minimized: false,
      maximized: false,
      zIndex: zCounter.current,
      payload,
    };
    setWindows((prev) => [...prev, newWin]);
    setActiveWinId(newWin.id);
  };

  const focusWin = (id: string) => {
    zCounter.current += 1;
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, zIndex: zCounter.current } : w)));
    setActiveWinId(id);
  };

  const moveWin = (id: string, x: number, y: number) => {
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, x, y } : w)));
  };

  const minimizeWin = (id: string) => {
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, minimized: true } : w)));
    if (activeWinId === id) setActiveWinId(null);
  };

  const toggleMaximizeWin = (id: string) => {
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, maximized: !w.maximized } : w)));
    focusWin(id);
  };

  const closeWin = (id: string) => {
    setWindows((prev) => prev.filter((w) => w.id !== id));
    if (activeWinId === id) setActiveWinId(null);
  };

  const handleTaskbarClick = (win: WindowState) => {
    soundEngine.playClick();
    if (win.minimized || activeWinId !== win.id) {
      zCounter.current += 1;
      setWindows((prev) =>
        prev.map((w) => (w.id === win.id ? { ...w, minimized: false, zIndex: zCounter.current } : w))
      );
      setActiveWinId(win.id);
    } else {
      minimizeWin(win.id);
    }
  };

  // Virtual Filesystem mutators
  const createVfsNode = (parentId: string, type: 'folder' | 'file', name: string) => {
    const newNode: VfsNode = {
      id: `node-${Date.now()}`,
      name,
      type,
      parentId,
      content: type === 'file' ? '' : undefined,
      sizeLabel: type === 'file' ? '0.1 KB' : undefined,
      modified: new Date().toISOString().slice(0, 10),
    };
    setVfsNodes((prev) => [...prev, newNode]);
  };

  const deleteVfsNode = (id: string) => {
    setVfsNodes((prev) => prev.map((n) => (n.id === id ? { ...n, deleted: true } : n)));
  };

  const restoreVfsNode = (id: string) => {
    setVfsNodes((prev) => prev.map((n) => (n.id === id ? { ...n, deleted: false } : n)));
  };

  const emptyRecycleBin = () => {
    setVfsNodes((prev) => prev.filter((n) => !n.deleted));
  };

  const saveVfsFile = (id: string, content: string) => {
    setVfsNodes((prev) =>
      prev.map((n) =>
        n.id === id
          ? { ...n, content, sizeLabel: `${Math.max(0.1, content.length / 1024).toFixed(1)} KB` }
          : n
      )
    );
  };

  const openVfsFile = (node: VfsNode) => {
    openApp('notepad', { fileId: node.id }, `${node.name} — Notepad`);
  };

  // Apply chosen OS theme variables
  const activeTheme = OS_THEMES.find((t) => t.id === themeId) ?? OS_THEMES[0];
  const themeStyle = activeTheme.vars as React.CSSProperties;

  const renderAppContent = (win: WindowState) => {
    switch (win.appId) {
      case 'about':
        return <AboutApp onOpenApp={(id) => openApp(id)} />;
      case 'projects':
        return <ProjectsApp />;
      case 'skills':
        return <SkillsApp />;
      case 'experience':
        return <ExperienceApp />;
      case 'contact':
        return <ContactApp />;
      case 'explorer':
        return (
          <ExplorerApp
            nodes={vfsNodes}
            onCreateNode={createVfsNode}
            onDeleteNode={deleteVfsNode}
            onOpenFile={openVfsFile}
            onOpenApp={(id) => openApp(id)}
          />
        );
      case 'browser':
        return <BrowserApp onOpenApp={(id) => openApp(id)} />;
      case 'terminal':
        return (
          <TerminalApp
            nodes={vfsNodes}
            onOpenApp={(id) => openApp(id)}
            onCloseSelf={() => closeWin(win.id)}
          />
        );
      case 'media':
        return (
          <MediaPlayerApp
            initialMode="video"
            sharedTracks={mediaTracks}
            activeTrackId={activeTrackId}
            onAddTracks={onAddMediaFiles}
            onSelectTrack={onSelectTrack}
            onRemoveTrack={onRemoveTrack}
          />
        );
      case 'music':
        return (
          <MediaPlayerApp
            initialMode="audio"
            sharedTracks={mediaTracks}
            activeTrackId={activeTrackId}
            onAddTracks={onAddMediaFiles}
            onSelectTrack={onSelectTrack}
            onRemoveTrack={onRemoveTrack}
          />
        );
      case 'racing':
        return <RacingGameApp />;
      case 'display':
        return (
          <DisplayPropertiesApp
            wallpaper={wallpaper}
            themeId={themeId}
            onChangeWallpaper={onChangeWallpaper}
            onChangeTheme={onChangeTheme}
          />
        );
      case 'minesweeper':
        return <MinesweeperApp />;
      case 'snake':
        return <SnakeApp />;
      case 'breakout':
        return <BreakoutApp />;
      case 'notepad': {
        const fileNode = win.payload?.fileId
          ? vfsNodes.find((n) => n.id === win.payload!.fileId) ?? null
          : null;
        return <NotepadApp fileNode={fileNode} onSaveFile={saveVfsFile} />;
      }
      case 'recycle':
        return (
          <RecycleBinApp
            nodes={vfsNodes}
            onRestore={restoreVfsNode}
            onEmpty={emptyRecycleBin}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div
      className={`fixed inset-0 z-30 flex items-center justify-center transition-opacity duration-300 ${
        fullscreen ? 'p-0 bg-[#0b0c0e]' : 'p-2 sm:p-5 md:p-7 bg-black/55'
      }`}
    >
      {/* Realistic Monitor Bezel Frame */}
      <div
        className={`relative flex flex-col bg-[#1b1d22] transition-all ${
          fullscreen
            ? 'w-full h-full border-0'
            : 'w-full h-full max-w-[1360px] max-h-[860px] rounded-[12px] p-2.5 sm:p-3.5 shadow-[0_30px_90px_rgba(0,0,0,0.8)] border border-[#32363e]'
        }`}
      >
        {/* Top subtle monitor bezel bar */}
        {!fullscreen && (
          <div className="flex items-center justify-between px-1 pb-2 text-[#c8cdd6] text-[11px]">
            <div className="flex items-center gap-3">
              <span className="font-semibold tracking-wide">Workstation 98</span>
              <span className="text-[#8a92a0]">· 32" Curved Display</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setFullscreen(true)}
                className="px-2 py-1 text-[11px] bg-[#2a2e36] hover:bg-[#363b45] text-[#e6eaf0] rounded inline-flex items-center gap-1 cursor-pointer"
              >
                <Maximize2 size={11} /> Fullscreen
              </button>
              <button
                type="button"
                onClick={onStandUp}
                className="px-2.5 py-1 text-[11px] bg-[#2a2e36] hover:bg-[#363b45] text-[#e6eaf0] rounded cursor-pointer font-medium"
              >
                Stand Up (Esc)
              </button>
            </div>
          </div>
        )}

        {/* Active Screen Viewport */}
        <div
          ref={desktopRef}
          style={themeStyle}
          className="win-root flex-1 relative overflow-hidden bg-[#07090d] rounded-[4px] border border-black"
        >
          {bootPhase === 'off' && (
            <div className="w-full h-full flex flex-col items-center justify-center bg-[#090c11] text-[#d7dce5] gap-4">
              <div className="text-[14px] text-[#8f98a8]">Display Standby — PC Powered Off</div>
              <button
                type="button"
                onClick={() => onPowerToggle(true)}
                className="px-5 py-2.5 bg-[#202630] hover:bg-[#2c3442] border border-[#465063] rounded-md inline-flex items-center gap-2 text-[13px] font-semibold text-white cursor-pointer"
              >
                <Power size={15} /> Power On PC
              </button>
              <button
                type="button"
                onClick={onStandUp}
                className="text-[11.5px] text-[#8f98a8] hover:text-white underline cursor-pointer"
              >
                Return to bedroom
              </button>
            </div>
          )}

          {bootPhase === 'bios' && (
            <div className="w-full h-full bg-black text-[#d4d4d4] font-mono text-[13px] p-8 leading-7 animate-crt-on">
              <div>American Workstation BIOS v4.10 — Energy Star</div>
              <div className="mt-2">CPU: Core X9 16-Core @ 5.20GHz</div>
              <div>Memory Test: 65536MB OK</div>
              <div>GPU: RTX 4090 Founders Edition (Initialized)</div>
              <div>Primary Drive: Pranav_Portfolio_NVMe (Mounted)</div>
              <div className="mt-4 text-white">Starting Workstation 98...</div>
            </div>
          )}

          {bootPhase === 'splash' && (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-[#0b1f3a] via-[#133b6e] to-[#081529] text-white gap-5 animate-fade-in">
              <div className="text-center">
                <div className="text-[36px] font-bold tracking-tight">Workstation 98</div>
                <div className="text-[13px] text-[#b4d2f2] mt-1">K A Pranav · Portfolio OS</div>
              </div>
              <div className="w-56 h-3.5 bg-black/50 border border-[#5e8abf] p-[2px] flex gap-[3px] overflow-hidden">
                {Array.from({ length: 10 }).map((_, idx) => (
                  <div key={idx} className="h-full flex-1 bg-[#5caeff]" style={{ opacity: idx < 7 ? 1 : 0.25 }} />
                ))}
              </div>
            </div>
          )}

          {bootPhase === 'ready' && (
            <div
              className="w-full h-full relative overflow-hidden"
              onMouseDown={(e) => {
                if (e.target === e.currentTarget) {
                  setSelectedIcon(null);
                  setStartOpen(false);
                }
              }}
            >
              {/* Customizable Live Wallpaper */}
              <DesktopWallpaper id={wallpaper} />

              {/* Desktop Icons Grid */}
              <div className="absolute top-3 left-3 bottom-12 grid grid-flow-col grid-rows-6 gap-x-2 gap-y-2.5 content-start items-start z-0">
                {DESKTOP_ICONS.map((item) => {
                  const sel = selectedIcon === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        soundEngine.playClick();
                        setSelectedIcon(item.id);
                      }}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        openApp(item.id);
                      }}
                      className="w-[74px] py-1 px-1 flex flex-col items-center gap-1 cursor-pointer focus:outline-none"
                      style={{
                        background: sel ? 'rgba(0, 0, 128, 0.55)' : 'transparent',
                        outline: sel ? '1px dotted rgba(255,255,255,0.7)' : 'none',
                      }}
                    >
                      <RetroIcon id={item.id} size={32} />
                      <span className="text-[11px] leading-tight text-white text-center win-desktop-icon-label break-words">
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Open Windows */}
              {windows.map((win) => (
                <WindowFrame
                  key={win.id}
                  win={win}
                  active={activeWinId === win.id && !win.minimized}
                  boundsWidth={bounds.w}
                  boundsHeight={bounds.h}
                  onFocus={focusWin}
                  onMove={moveWin}
                  onMinimize={minimizeWin}
                  onToggleMaximize={toggleMaximizeWin}
                  onClose={closeWin}
                >
                  {renderAppContent(win)}
                </WindowFrame>
              ))}

              {/* Start Menu */}
              {startOpen && (
                <div
                  className="absolute left-0.5 bottom-[34px] w-[228px] win-window flex z-[9999] animate-fade-in"
                  onMouseDown={(e) => e.stopPropagation()}
                >
                  {/* Classic vertical blue sidebar strip */}
                  <div
                    className="w-7 flex items-end justify-center pb-2 text-white font-bold tracking-wider shrink-0"
                    style={{
                      background: 'linear-gradient(180deg, var(--win-title-active-a), var(--win-title-active-b))',
                      writingMode: 'vertical-rl',
                      transform: 'rotate(180deg)',
                      fontSize: '12px',
                    }}
                  >
                    Workstation 98
                  </div>

                  <div className="flex-1 py-1 text-[12px]">
                    {[
                      { id: 'about', label: 'About Me' },
                      { id: 'projects', label: 'Projects' },
                      { id: 'skills', label: 'Skills & Stack' },
                      { id: 'experience', label: 'Experience' },
                      { id: 'contact', label: 'Contact' },
                    ].map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => openApp(item.id)}
                        className="w-full px-2.5 py-1.5 flex items-center gap-2 text-left hover:bg-[var(--win-accent)] hover:text-[var(--win-accent-text)] cursor-pointer"
                      >
                        <RetroIcon id={item.id} size={18} />
                        <span>{item.label}</span>
                      </button>
                    ))}
                    <div className="my-1 border-t" style={{ borderColor: 'var(--win-shadow)' }} />
                    {[
                      { id: 'browser', label: 'PranavNet Browser' },
                      { id: 'media', label: 'Media Player (Video)' },
                      { id: 'racing', label: 'Turbo Highway Racing' },
                      { id: 'explorer', label: 'File Manager' },
                      { id: 'terminal', label: 'Command Prompt' },
                      { id: 'display', label: 'Wallpapers & Themes' },
                    ].map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => openApp(item.id)}
                        className="w-full px-2.5 py-1.5 flex items-center gap-2 text-left hover:bg-[var(--win-accent)] hover:text-[var(--win-accent-text)] cursor-pointer"
                      >
                        <RetroIcon id={item.id} size={18} />
                        <span>{item.label}</span>
                      </button>
                    ))}
                    <div className="my-1 border-t" style={{ borderColor: 'var(--win-shadow)' }} />
                    <button
                      type="button"
                      onClick={() => {
                        setStartOpen(false);
                        onStandUp();
                      }}
                      className="w-full px-2.5 py-1.5 flex items-center gap-2 text-left hover:bg-[var(--win-accent)] hover:text-[var(--win-accent-text)] cursor-pointer"
                    >
                      <span>↩</span>
                      <span>Stand Up to Room</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setStartOpen(false);
                        soundEngine.playShutdownChime();
                        onPowerToggle(false);
                      }}
                      className="w-full px-2.5 py-1.5 flex items-center gap-2 text-left hover:bg-[var(--win-accent)] hover:text-[var(--win-accent-text)] cursor-pointer"
                    >
                      <Power size={14} />
                      <span>Shut Down PC...</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Taskbar */}
              <div
                className="absolute left-0 right-0 bottom-0 h-[34px] win-bevel-out flex items-center gap-1 px-1 z-[9990]"
                style={{ background: 'var(--win-face)' }}
              >
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setStartOpen((o) => !o);
                  }}
                  className={`win-btn h-[26px] px-2.5 flex items-center gap-1.5 font-bold text-[12px] shrink-0 ${
                    startOpen ? 'win-btn-pressed' : ''
                  }`}
                >
                  <RetroIcon id="about" size={16} />
                  <span>Start</span>
                </button>

                <div className="h-[20px] w-[2px] border-l border-[#808080] border-r border-white mx-0.5 shrink-0" />

                {/* Open window taskbar buttons */}
                <div className="flex-1 flex items-center gap-1 overflow-x-auto min-w-0">
                  {windows.map((win) => {
                    const isActive = activeWinId === win.id && !win.minimized;
                    return (
                      <button
                        key={win.id}
                        type="button"
                        onClick={() => handleTaskbarClick(win)}
                        className={`h-[26px] px-2 max-w-[160px] flex items-center gap-1.5 text-[11px] truncate shrink-0 ${
                          isActive ? 'win-btn win-btn-pressed font-bold' : 'win-btn'
                        }`}
                      >
                        <span className="shrink-0">
                          <RetroIcon id={win.icon} size={14} />
                        </span>
                        <span className="truncate">{win.title}</span>
                      </button>
                    );
                  })}
                </div>

                {/* System tray */}
                <div className="h-[26px] win-bevel-panel px-2 flex items-center gap-2 shrink-0 text-[11px]">
                  <button
                    type="button"
                    title={muted ? 'Unmute Sound' : 'Mute Sound'}
                    onClick={onToggleMute}
                    className="cursor-pointer hover:opacity-75 flex items-center"
                  >
                    {muted ? <VolumeX size={13} /> : <Volume2 size={13} />}
                  </button>
                  {fullscreen && (
                    <button
                      type="button"
                      title="Exit Fullscreen"
                      onClick={() => setFullscreen(false)}
                      className="cursor-pointer hover:opacity-75 flex items-center"
                    >
                      <Minimize2 size={12} />
                    </button>
                  )}
                  <span className="tabular-nums font-medium">{clockText}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom monitor chin with power button */}
        {!fullscreen && (
          <div className="flex items-center justify-between pt-2 px-1 text-[10.5px] text-[#8d96a6]">
            <span>Drag windows · Double-click icons · Try Terminal ("neofetch", "matrix")</span>
            <button
              type="button"
              onClick={() => {
                if (pcOn) soundEngine.playShutdownChime();
                onPowerToggle(!pcOn);
              }}
              className="inline-flex items-center gap-1.5 hover:text-white cursor-pointer"
              title="Monitor / PC Power"
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{ background: pcOn ? '#4ade80' : '#d99b26' }}
              />
              <span>{pcOn ? 'Power On' : 'Standby'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
