import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Disc3,
  Eye,
  EyeOff,
  FolderOpen,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  X,
} from 'lucide-react';
import {
  RoomCanvas,
  type HoverTarget,
  type PlayerZone,
  type ProximityCallout,
  type SuitTelemetry,
} from './components/RoomCanvas';
import { VirtualDesktop } from './components/windows/VirtualDesktop';
import type { MediaTrack } from './components/windows/apps/MediaPlayerApp';
import type { InteractiveAction } from './scene/buildBedroom';
import { ARMOR_SUITS } from './scene/buildSuits';
import type { LightingMood } from './scene/textures';
import { OS_THEMES, WALLPAPERS, type OsThemeId, type WallpaperId } from './data/portfolio';
import { soundEngine } from './audio/soundEngine';

const WALLPAPER_KEY = 'pranav_room_wallpaper_v1';
const THEME_KEY = 'pranav_room_theme_v1';

export default function App() {
  const [isSeated, setIsSeated] = useState(false);
  const [pcOn, setPcOn] = useState(true);
  const mood: LightingMood = 'sunset';
  const [roomLightOn, setRoomLightOn] = useState(false);
  const [deskLampOn, setDeskLampOn] = useState(true);
  const [nightLampOn, setNightLampOn] = useState(false);
  const [curtainsClosed, setCurtainsClosed] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [loadProgress, setLoadProgress] = useState(8);
  const [loaderDone, setLoaderDone] = useState(false);
  const [muted, setMuted] = useState(false);
  const [hoverTarget, setHoverTarget] = useState<HoverTarget | null>(null);
  const [callouts, setCallouts] = useState<ProximityCallout[]>([]);

  // Sci-Fi Armor Lab, Openable Doors, Flight & Special Powers State
  const [doorOpen, setDoorOpen] = useState(false);
  const [trainingDoorOpen, setTrainingDoorOpen] = useState(false);
  const [labNoteOpen, setLabNoteOpen] = useState(false);
  const [labNoteStep, setLabNoteStep] = useState(0);
  const [labNoteSeen, setLabNoteSeen] = useState(false);
  const [showTips, setShowTips] = useState(true);
  const [gameNotice, setGameNotice] = useState<{
    id: number;
    title: string;
    body: string;
  } | null>(null);
  const noticeTimerRef = useRef<number | null>(null);
  const prevZoneRef = useRef<PlayerZone>('bedroom');
  const welcomeShownRef = useRef(false);
  const [equippedSuitId, setEquippedSuitId] = useState<string | null>(null);
  const [playerZone, setPlayerZone] = useState<PlayerZone>('bedroom');
  const [telemetry, setTelemetry] = useState<SuitTelemetry>({
    score: 0,
    hits: 0,
    dronesAlive: 12,
    totalDrones: 12,
    robotsAlive: 6,
    totalRobots: 6,
    wave: 1,
    flying: false,
    altitude: 0,
    speed: 0,
    beamActive: false,
    abilityReady: true,
    abilityCooldownPct: 0,
    abilityActiveLabel: null,
    techniqueReady: true,
    techniqueCooldownPct: 0,
    overdriveActive: false,
    overdriveReady: true,
    overdriveCooldownPct: 0,
    boostNotice: null,
  });
  const equippedSuit = equippedSuitId ? ARMOR_SUITS.find((s) => s.id === equippedSuitId) ?? null : null;

  // Room Vinyl Music Player & shared PC media tracks
  const [musicOpen, setMusicOpen] = useState(false);
  const [vinylSynthOn, setVinylSynthOn] = useState(false);
  const [localPlaying, setLocalPlaying] = useState(false);
  const [mediaTracks, setMediaTracks] = useState<MediaTrack[]>([]);
  const [activeTrackId, setActiveTrackId] = useState<string | null>(null);
  const [musicVolume, setMusicVolume] = useState(0.75);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const musicPickerRef = useRef<HTMLInputElement | null>(null);

  const [wallpaper, setWallpaper] = useState<WallpaperId>(() => {
    try {
      const saved = localStorage.getItem(WALLPAPER_KEY);
      if (saved && WALLPAPERS.some((w) => w.id === saved)) return saved as WallpaperId;
    } catch {
      // ignore
    }
    return 'teal';
  });

  const [themeId, setThemeId] = useState<OsThemeId>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved && OS_THEMES.some((t) => t.id === saved)) return saved as OsThemeId;
    } catch {
      // ignore
    }
    return 'classic';
  });

  const audioTracks = mediaTracks.filter((t) => t.kind === 'audio');
  const activeAudioTrack =
    audioTracks.find((t) => t.id === activeTrackId) ?? audioTracks[0] ?? null;

  useEffect(() => {
    if (!sceneReady) return;
    const t = window.setTimeout(() => setLoaderDone(true), 700);
    return () => window.clearTimeout(t);
  }, [sceneReady]);

  const pushGameNotice = useCallback(
    (title: string, body: string, durationMs = 4600) => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
      setGameNotice({ id: Date.now() + Math.random(), title, body });
      noticeTimerRef.current = window.setTimeout(() => {
        setGameNotice(null);
        noticeTimerRef.current = null;
      }, durationMs);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!loaderDone || welcomeShownRef.current) return;
    welcomeShownRef.current = true;
    pushGameNotice(
      'Explore the Room',
      'Use W / A / S / D to walk, click to look around, and press E on markers like the PC, Audio, or Door.',
      5800
    );
  }, [loaderDone, pushGameNotice]);

  useEffect(() => {
    if (prevZoneRef.current === playerZone) return;
    prevZoneRef.current = playerZone;
    if (playerZone === 'lab') {
      pushGameNotice(
        'Armor Lab',
        equippedSuitId
          ? 'Head to the Training Gate ahead and press E to open it.'
          : 'Walk up to any suit bay and press E (or click) to suit up.',
        4500
      );
    } else if (playerZone === 'arena') {
      pushGameNotice(
        'Training Dome',
        equippedSuitId
          ? 'Defeat the Mechs & Drones. Press F to fly, left click to fire, and Q / X / V for powers.'
          : 'Head back to the Armor Lab to equip a suit first.',
        4800
      );
    } else {
      pushGameNotice(
        'Bedroom',
        'Click the PC to open the portfolio or Audio for music.',
        3600
      );
    }
  }, [playerZone, equippedSuitId, pushGameNotice]);

  useEffect(() => {
    soundEngine.setPcFan(pcOn);
  }, [pcOn]);

  // Sync audio element volume/mute
  useEffect(() => {
    if (audioElRef.current) {
      audioElRef.current.volume = muted ? 0 : musicVolume;
    }
  }, [muted, musicVolume]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isSeated) return;
      if (e.key === 'u' || e.key === 'U') {
        setEquippedSuitId((prev) => {
          if (prev) soundEngine.playSuitRemove();
          return null;
        });
      } else if (e.key === 'Escape' && musicOpen) {
        setMusicOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isSeated, musicOpen]);

  const handleAddMediaFiles = useCallback((files: FileList) => {
    const added: MediaTrack[] = [];
    Array.from(files).forEach((file) => {
      const url = URL.createObjectURL(file);
      const kind: 'audio' | 'video' = file.type.startsWith('video') ? 'video' : 'audio';
      added.push({
        id: `media-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: file.name,
        url,
        kind,
      });
    });
    if (added.length > 0) {
      setMediaTracks((prev) => [...prev, ...added]);
      setActiveTrackId(added[0].id);
      if (added[0].kind === 'audio') {
        soundEngine.stopVinyl();
        setVinylSynthOn(false);
        setLocalPlaying(true);
        window.setTimeout(() => {
          audioElRef.current?.play().catch(() => {});
        }, 60);
      }
    }
  }, []);

  const handleRemoveTrack = useCallback((id: string) => {
    setMediaTracks((prev) => {
      const target = prev.find((t) => t.id === id);
      if (target) URL.revokeObjectURL(target.url);
      return prev.filter((t) => t.id !== id);
    });
    setActiveTrackId((cur) => (cur === id ? null : cur));
  }, []);

  const handleSelectTrack = useCallback((id: string) => {
    setActiveTrackId(id);
    const track = mediaTracks.find((t) => t.id === id);
    if (track?.kind === 'audio') {
      soundEngine.stopVinyl();
      setVinylSynthOn(false);
      setLocalPlaying(true);
      window.setTimeout(() => {
        audioElRef.current?.play().catch(() => {});
      }, 60);
    }
  }, [mediaTracks]);

  const toggleLocalRoomPlay = () => {
    if (!activeAudioTrack) {
      // Fallback to picking file
      musicPickerRef.current?.click();
      return;
    }
    const el = audioElRef.current;
    if (!el) return;
    if (el.paused) {
      soundEngine.stopVinyl();
      setVinylSynthOn(false);
      el.play().then(() => setLocalPlaying(true)).catch(() => {});
    } else {
      el.pause();
      setLocalPlaying(false);
    }
  };

  const skipRoomTrack = (delta: number) => {
    if (audioTracks.length === 0) return;
    const idx = Math.max(0, audioTracks.findIndex((t) => t.id === activeAudioTrack?.id));
    const next = audioTracks[(idx + delta + audioTracks.length) % audioTracks.length];
    handleSelectTrack(next.id);
  };

  const handleChangeWallpaper = useCallback((id: WallpaperId) => {
    setWallpaper(id);
    try {
      localStorage.setItem(WALLPAPER_KEY, id);
    } catch {
      // ignore
    }
  }, []);

  const handleChangeTheme = useCallback((id: OsThemeId) => {
    setThemeId(id);
    try {
      localStorage.setItem(THEME_KEY, id);
    } catch {
      // ignore
    }
  }, []);

  const handleToggleMute = useCallback(() => {
    const next = soundEngine.toggleMute();
    setMuted(next);
  }, []);

  const handleSitDown = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playChairGlide();
    setIsSeated(true);
    setMusicOpen(false);
    setHoverTarget(null);
  }, []);

  const handleStandUp = useCallback(() => {
    soundEngine.playChairGlide();
    setIsSeated(false);
  }, []);

  const handlePowerToggle = useCallback((on: boolean) => {
    soundEngine.unlock();
    soundEngine.playSwitchClick();
    setPcOn(on);
  }, []);

  const handleAction = useCallback(
    (action: InteractiveAction) => {
      switch (action) {
        case 'pc-sit':
          handleSitDown();
          break;
        case 'pc-power':
          setPcOn((prev) => {
            const next = !prev;
            soundEngine.playSwitchClick();
            if (next) soundEngine.playBootChime();
            else soundEngine.playShutdownChime();
            return next;
          });
          break;
        case 'desk-lamp':
          soundEngine.playSwitchClick();
          setDeskLampOn((v) => !v);
          break;
        case 'night-lamp':
          soundEngine.playSwitchClick();
          setNightLampOn((v) => !v);
          break;
        case 'ceiling-light':
          soundEngine.playSwitchClick();
          setRoomLightOn((v) => !v);
          break;
        case 'curtain-toggle':
          soundEngine.playSwitchClick();
          setCurtainsClosed((v) => !v);
          break;
        case 'vinyl':
          soundEngine.playSwitchClick();
          if (document.pointerLockElement) document.exitPointerLock?.();
          setMusicOpen(true);
          break;
        case 'door-toggle':
          setDoorOpen((prev) => {
            const next = !prev;
            soundEngine.playDoorOpen(next);
            if (next) {
              pushGameNotice(
                'Armor Lab Open',
                'Walk through the doorway to inspect and equip a suit.',
                4200
              );
              if (!labNoteSeen) {
                setLabNoteSeen(true);
                setLabNoteStep(0);
                setLabNoteOpen(true);
              }
            } else {
              pushGameNotice('Armor Lab Closed', 'Press E anytime to open it again.', 2400);
            }
            return next;
          });
          break;
        case 'training-door':
          setTrainingDoorOpen((prev) => {
            const next = !prev;
            soundEngine.playBlastDoor(next);
            pushGameNotice(
              next ? 'Training Dome Open' : 'Training Dome Closed',
              next
                ? 'Step inside to test your suit against Mechs and Drones.'
                : 'Press E at the gate to reopen the arena.',
              3600
            );
            return next;
          });
          break;
        default:
          if (action.startsWith('suit:')) {
            const id = action.slice(5);
            setHoverTarget(null);
            if (equippedSuitId === id) {
              soundEngine.playSuitRemove();
              setEquippedSuitId(null);
            } else {
              soundEngine.playSuitEquip();
              setEquippedSuitId(id);
              const spec = ARMOR_SUITS.find((s) => s.id === id);
              if (spec) {
                pushGameNotice(
                  `${spec.mark} · ${spec.name}`,
                  'Press F to fly, left click to fire, and Q / X / V for powers. Press U to remove.',
                  5200
                );
              }
            }
          }
          break;
      }
    },
    [handleSitDown, equippedSuitId, labNoteSeen, pushGameNotice]
  );

  const vinylActive = vinylSynthOn || localPlaying;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#161311]">
      {/* Hidden shared audio player element so room music keeps playing while walking or using PC */}
      {activeAudioTrack && (
        <audio
          key={activeAudioTrack.id}
          ref={audioElRef}
          src={activeAudioTrack.url}
          onPlay={() => setLocalPlaying(true)}
          onPause={() => setLocalPlaying(false)}
          onEnded={() => skipRoomTrack(1)}
        />
      )}
      <input
        ref={musicPickerRef}
        type="file"
        accept="audio/*"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            handleAddMediaFiles(e.target.files);
            e.target.value = '';
          }
        }}
      />

      {/* Dedicated WebGL 3D Bedroom + Nature Village + Sci-Fi Lab + 160m Test Bay Dome */}
      <RoomCanvas
        isSeated={isSeated}
        paused={false}
        pcOn={pcOn}
        wallpaper={wallpaper}
        mood={mood}
        roomLightOn={roomLightOn}
        deskLampOn={deskLampOn}
        nightLampOn={nightLampOn}
        curtainsClosed={curtainsClosed}
        vinylPlaying={vinylActive}
        doorOpen={doorOpen}
        trainingDoorOpen={trainingDoorOpen}
        equippedSuitId={equippedSuitId}
        resetDronesSignal={0}
        specialSignal={0}
        techniqueSignal={0}
        overdriveSignal={0}
        flightSignal={0}
        teleportTarget={null}
        onAction={handleAction}
        onHoverChange={setHoverTarget}
        onZoneChange={setPlayerZone}
        onTelemetryChange={setTelemetry}
        onCalloutsChange={setCallouts}
        onReady={() => setSceneReady(true)}
        onLoadProgress={setLoadProgress}
      />

      {!loaderDone && (
        <div
          className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#100f0d] text-[#f5f1ea] transition-opacity duration-700 ${
            sceneReady ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          <div className="w-72 sm:w-80 space-y-6 text-center px-5">
            <div className="space-y-2">
              <div className="text-[36px] sm:text-[42px] font-semibold tracking-[-0.03em] leading-none text-[#f7f3ec]">
                K A Pranav
              </div>
              <div className="text-[11px] font-mono uppercase tracking-[0.38em] text-[#d9b47a]">
                Portfolio
              </div>
            </div>
            <div className="space-y-2.5">
              <div className="w-full h-[2px] bg-[#f5f1ea]/12 overflow-hidden">
                <div
                  className="h-full bg-[#d9b47a] transition-all duration-300 ease-out"
                  style={{ width: `${sceneReady ? 100 : loadProgress}%` }}
                />
              </div>
              <div className="text-[10.5px] font-mono tabular-nums tracking-[0.2em] text-[#9b9488]">
                {sceneReady ? '100%' : `${loadProgress}%`}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* First-Person Room HUD */}
      {!isSeated && (
        <>
          {/* Subtle Metallic Suit Visor Corner Brackets (only when wearing a suit) */}
          {equippedSuit && (
            <div className="fixed inset-0 pointer-events-none z-10">
              <div
                className="absolute top-3 left-3 w-14 h-14 border-t-2 border-l-2 opacity-70"
                style={{ borderColor: `#${equippedSuit.reactor.toString(16).padStart(6, '0')}` }}
              />
              <div
                className="absolute top-3 right-3 w-14 h-14 border-t-2 border-r-2 opacity-70"
                style={{ borderColor: `#${equippedSuit.reactor.toString(16).padStart(6, '0')}` }}
              />
              <div
                className="absolute bottom-3 left-3 w-14 h-14 border-b-2 border-l-2 opacity-50"
                style={{ borderColor: `#${equippedSuit.reactor.toString(16).padStart(6, '0')}` }}
              />
              <div
                className="absolute bottom-3 right-3 w-14 h-14 border-b-2 border-r-2 opacity-50"
                style={{ borderColor: `#${equippedSuit.reactor.toString(16).padStart(6, '0')}` }}
              />
            </div>
          )}

          <div className="fixed top-4 left-4 z-10 pointer-events-none max-w-[300px]">
            <div className="hud-surface px-3.5 py-2 rounded-lg">
              <div className="flex items-center gap-2 text-[13px] font-semibold tracking-[-0.01em] text-[#f5f1ea] leading-tight">
                <span className="w-1.5 h-1.5 rounded-full bg-[#d9b47a] shrink-0" aria-hidden="true" />
                <span>Portfolio</span>
              </div>
              {equippedSuit && (
                <div className="mt-2 pt-2 border-t border-[#f5f1ea]/10 space-y-1.5">
                  {(
                    [
                      ['Q', equippedSuit.abilityName, telemetry.abilityReady, telemetry.abilityCooldownPct, `#${equippedSuit.reactor.toString(16).padStart(6, '0')}`],
                      ['X', equippedSuit.techniqueName, telemetry.techniqueReady, telemetry.techniqueCooldownPct, '#d9b47a'],
                      ['V', telemetry.overdriveActive ? `${equippedSuit.overdriveName} (ON)` : equippedSuit.overdriveName, telemetry.overdriveReady, telemetry.overdriveCooldownPct, '#e9c48c'],
                    ] as const
                  ).map(([key, name, ready, pct, color]) => (
                    <div key={key} className="flex items-center gap-2">
                      <span className="w-3.5 text-[9.5px] font-mono font-semibold text-[#f5f1ea]">{key}</span>
                      <div className="w-20 h-1 rounded-full bg-[#f5f1ea]/14 overflow-hidden shrink-0">
                        <div
                          className="h-full transition-all duration-100"
                          style={{
                            width: `${Math.round((1 - pct) * 100)}%`,
                            background: ready || (key === 'V' && telemetry.overdriveActive) ? color : '#706a60',
                          }}
                        />
                      </div>
                      <span className="text-[10px] font-mono text-[#c9c1b5] truncate">{name}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right-side irregular white paper control tips note — anchored top-right so desk stays clear */}
          {showTips && (
          <div className="hidden lg:block fixed right-4 top-4 z-10 pointer-events-none paper-note-wrap">
            <div
              className="paper-tape w-12 h-3.5 rounded-[2px] absolute -top-2 left-1/2 -translate-x-1/2 z-20"
              aria-hidden="true"
            />
            <div className="paper-note px-3.5 py-2.5 min-w-[168px] text-[#1f1c17]">
              <div className="flex items-center justify-between gap-2 pb-1.5 mb-2 border-b border-[#8b7e66]/25">
                <span className="text-[10px] font-mono font-bold uppercase tracking-[0.18em] text-[#6d5f47]">
                  Controls
                </span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#c96f32]/80" aria-hidden="true" />
              </div>

              <div className="flex flex-col gap-1.5">
                {(
                  [
                    ['W', 'Move forward'],
                    ['S', 'Backward'],
                    ['A', 'Left'],
                    ['D', 'Right'],
                    ['Click', 'Look around'],
                    ['E', 'Interact'],
                    ['ESC', 'Free cursor'],
                    ...(equippedSuit
                      ? ([
                          ['F', telemetry.flying ? 'Land' : 'Fly'],
                          ['LMB', 'Shoot beam'],
                          ['Q', 'Power'],
                          ['X', 'Tech'],
                          ['V', 'Surge'],
                          ['U', 'Remove suit'],
                        ] as const)
                      : []),
                  ] as const
                ).map(([k, desc]) => (
                  <div key={k} className="flex items-center justify-between gap-3 text-[11px] leading-none">
                    <kbd
                      className="px-1.5 py-1 rounded-[4px] font-mono text-[10px] font-bold text-[#1b1814] min-w-[40px] text-center shadow-[0_1px_0_rgba(0,0,0,0.22)]"
                      style={{
                        background: '#ffffff',
                        border: '1px solid rgba(40, 34, 24, 0.28)',
                      }}
                    >
                      {k}
                    </kbd>
                    <span className="text-[#2f2a22] font-medium tracking-tight text-right">{desc}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          )}

          {/* Quiet toast notification — sits cleanly below top-left ability panel when suit is active on narrow screens */}
          {showTips && gameNotice && !telemetry.boostNotice && !musicOpen && (
            <div
              key={gameNotice.id}
              className={`animate-game-toast hud-surface fixed left-1/2 -translate-x-1/2 z-20 px-4 py-2 rounded-lg pointer-events-none max-w-[340px] text-center ${
                equippedSuit ? 'top-[126px] lg:top-4' : 'top-4'
              }`}
            >
              <div className="text-[12px] font-semibold tracking-[-0.01em] text-[#f5f1ea] leading-snug">
                {gameNotice.title}
              </div>
              <div className="text-[11px] text-[#beb7ab] mt-0.5 leading-snug">
                {gameNotice.body}
              </div>
            </div>
          )}

          {/* Crisp Flight Hoop / Power Notice Banner */}
          {telemetry.boostNotice && (
            <div
              className="hud-surface fixed top-16 left-1/2 -translate-x-1/2 z-10 px-4 py-1.5 rounded-md font-mono text-[11px] font-semibold tracking-[0.16em] text-[#f7f3ec] pointer-events-none uppercase"
              style={{
                borderColor: equippedSuit ? `#${equippedSuit.reactor.toString(16).padStart(6, '0')}` : '#d9b47a',
              }}
            >
              {telemetry.boostNotice}
            </div>
          )}

          {/* Crosshair (switches to Repulsor Targeting Reticle when wearing a suit) */}
          <div className="fixed inset-0 flex items-center justify-center pointer-events-none z-10">
            {equippedSuit ? (
              <div
                className="relative flex items-center justify-center transition-transform duration-75"
                style={{ transform: telemetry.beamActive ? 'scale(1.38)' : 'scale(1)' }}
              >
                <div
                  className="w-8 h-8 rounded-full border-2"
                  style={{
                    borderColor: `#${equippedSuit.reactor.toString(16).padStart(6, '0')}`,
                    boxShadow: `0 0 10px #${equippedSuit.reactor.toString(16).padStart(6, '0')}99`,
                  }}
                />
                <div className="absolute w-1.5 h-1.5 rounded-full bg-white" />
              </div>
            ) : (
              <div
                className="rounded-full transition-all duration-150"
                style={{
                  width: hoverTarget ? '10px' : '5px',
                  height: hoverTarget ? '10px' : '5px',
                  background: hoverTarget ? 'rgba(255, 224, 178, 0.95)' : 'rgba(255, 255, 255, 0.55)',
                  boxShadow: '0 0 0 1px rgba(0,0,0,0.45)',
                }}
              />
            )}
          </div>

          {/* 3D object pointer callouts (computer, audio, door, curtains, lamps, suits, training gate) */}
          {showTips && !musicOpen && callouts.length > 0 && (
            <div className="fixed inset-0 pointer-events-none z-10 overflow-hidden">
              {callouts.map((c) => {
                const isRight = c.side === 'right';
                const dx = isRight ? 46 : -46;
                const dy = -22;
                return (
                  <div key={c.id} className="absolute" style={{ left: c.x, top: c.y }}>
                    {/* Small anchor dot on the 3D object */}
                    <div
                      className="absolute -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full"
                      style={{
                        background: '#f5efe2',
                        boxShadow: '0 0 0 2px rgba(15,15,15,0.55)',
                      }}
                    />
                    {/* Simple leader line */}
                    <svg
                      className="absolute overflow-visible pointer-events-none"
                      style={{ left: 0, top: 0 }}
                      width="1"
                      height="1"
                    >
                      <polyline
                        points={`0,0 ${dx * 0.5},${dy} ${dx},${dy}`}
                        fill="none"
                        stroke="rgba(245,239,226,0.78)"
                        strokeWidth="1.25"
                      />
                    </svg>
                    {/* Compact label at the other end of the pointer */}
                    <button
                      type="button"
                      onClick={() => handleAction(c.action)}
                      className="hud-surface absolute -translate-y-1/2 px-2.5 py-1.5 rounded-md text-left pointer-events-auto cursor-pointer whitespace-nowrap transition-colors duration-150 hover:border-[#d9b47a]/60"
                      style={{
                        left: isRight ? dx : undefined,
                        right: isRight ? undefined : -dx,
                        top: dy,
                      }}
                    >
                      <div className="text-[11px] font-semibold tracking-[-0.01em] text-[#f5f1ea] leading-tight">{c.title}</div>
                      <div className="text-[10px] text-[#beb7ab] leading-tight mt-0.5">{c.hint}</div>
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {!musicOpen && (hoverTarget || showTips) && (
            <div className="hud-surface fixed bottom-16 md:bottom-5 left-1/2 -translate-x-1/2 z-10 px-3.5 py-1.5 rounded-md text-[11.5px] font-medium text-[#efeae1] max-w-[calc(100vw-2rem)] text-center md:whitespace-nowrap pointer-events-none">
              {hoverTarget ? (
                <>Press E or click · {hoverTarget.label}</>
              ) : playerZone === 'bedroom' ? (
                <>Click the PC for the portfolio, Audio for music, or press E on the door</>
              ) : playerZone === 'lab' ? (
                <>Press E near any suit to equip · Training gate is straight ahead</>
              ) : (
                <>F fly · Left click fire · Q / X / V powers</>
              )}
            </div>
          )}

          {/* Hide / Show tips button */}
          <button
            type="button"
            aria-pressed={!showTips}
            aria-label={showTips ? 'Hide interface tips' : 'Show interface tips'}
            onClick={() => setShowTips((v) => !v)}
            className="hud-surface fixed bottom-4 right-4 z-30 h-9 px-3 rounded-md flex items-center gap-2 text-[12px] font-medium text-[#efeae1] hover:text-white hover:border-[#d9b47a]/45 cursor-pointer transition-colors duration-150"
          >
            {showTips ? <EyeOff size={14} /> : <Eye size={14} />}
            <span>{showTips ? 'Hide tips' : 'Show tips'}</span>
          </button>

          {/* Non-blocking Armor Lab Guide Card (doors keep animating smoothly with zero freeze/blur) */}
          {showTips && labNoteOpen && (
            <div className="fixed bottom-16 left-4 z-20 pointer-events-none max-w-[320px] w-[calc(100vw-2rem)]">
              {(() => {
                const notes = [
                  {
                    tag: 'Tip 1 of 3 · Armor Lab',
                    title: 'Select & Equip a Suit',
                    body: 'Walk into the suit room ahead, approach any armor bay, and press E (or click the suit) to equip it.',
                  },
                  {
                    tag: 'Tip 2 of 3 · Training Ground',
                    title: 'Enter the Training Dome',
                    body: 'Walk to the blast gate at the far end of the lab and press E to open the 160m arena.',
                  },
                  {
                    tag: 'Tip 3 of 3 · Suit Controls',
                    title: 'Fly & Use Suit Powers',
                    body: 'Press F to fly, hold Left Click for beams, and press Q (Power), X (Tech), or V (Surge). Press U to remove.',
                  },
                ];
                const current = notes[labNoteStep];
                const isLast = labNoteStep === notes.length - 1;
                return (
                  <div className="hud-surface-strong pointer-events-auto rounded-lg p-4 text-[#f0ebe2] space-y-2.5">
                    <div className="space-y-1">
                      <div className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#d9b47a]">
                        {labNoteStep + 1} / {notes.length}
                      </div>
                      <h3 className="text-[13.5px] font-semibold tracking-[-0.01em] text-[#f7f3ec]">
                        {current.title}
                      </h3>
                    </div>

                    <p className="text-[11.5px] leading-relaxed text-[#c6bfb3]">
                      {current.body}
                    </p>

                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#f5f1ea]/10">
                      <button
                        type="button"
                        onClick={() => setLabNoteOpen(false)}
                        className="hud-ghost-btn px-3 py-1 rounded-md text-[11px] font-medium cursor-pointer"
                      >
                        Close
                      </button>
                      {!isLast && (
                        <button
                          type="button"
                          onClick={() => setLabNoteStep((s) => Math.min(notes.length - 1, s + 1))}
                          className="hud-accent-btn px-3 py-1 rounded-md text-[11px] font-semibold cursor-pointer"
                        >
                          Next
                        </button>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* Room Music Player Drawer (Choose local songs from system or play ambient vinyl) */}
          {musicOpen && (
            <>
              <div
                className="fixed inset-0 z-20 bg-black/35"
                aria-hidden="true"
                onClick={() => setMusicOpen(false)}
              />
              <div
                role="dialog"
                aria-modal="true"
                aria-label="Room Music Player"
                className="hud-surface-strong fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-30 w-[340px] max-w-[92vw] rounded-xl p-4 text-[#f5f1ea] space-y-3.5"
              >
              <div className="flex items-center justify-between pb-2 border-b border-[#f5f1ea]/10">
                <div className="flex items-center gap-2 font-semibold tracking-[-0.01em] text-[14px]">
                  <Disc3 size={16} className="text-[#d9b47a]" />
                  <span>Room Music Player</span>
                </div>
                <button
                  type="button"
                  aria-label="Close music player"
                  onClick={() => setMusicOpen(false)}
                  className="p-1 rounded-md text-[#b8b0a3] hover:text-white hover:bg-[#f5f1ea]/10 transition-colors cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              <button
                type="button"
                onClick={() => musicPickerRef.current?.click()}
                className="hud-accent-btn w-full py-2 px-3 rounded-lg text-[12px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <FolderOpen size={14} /> Select Music From System
              </button>

              {activeAudioTrack ? (
                <div className="rounded-lg p-3 space-y-2.5 bg-[#f5f1ea]/[0.05] border border-[#f5f1ea]/10">
                  <div className="text-[12px] font-medium truncate text-[#f5f1ea]">{activeAudioTrack.name}</div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <button type="button" aria-label="Previous track" onClick={() => skipRoomTrack(-1)} className="hud-ghost-btn p-1.5 rounded-md cursor-pointer">
                        <SkipBack size={13} />
                      </button>
                      <button type="button" onClick={toggleLocalRoomPlay} className="hud-ghost-btn p-1.5 px-3 rounded-md cursor-pointer inline-flex items-center gap-1 text-[11.5px] font-medium">
                        {localPlaying ? <Pause size={13} /> : <Play size={13} />}
                        <span>{localPlaying ? 'Pause' : 'Play'}</span>
                      </button>
                      <button type="button" aria-label="Next track" onClick={() => skipRoomTrack(1)} className="hud-ghost-btn p-1.5 rounded-md cursor-pointer">
                        <SkipForward size={13} />
                      </button>
                    </div>
                    <input
                      type="range"
                      aria-label="Music volume"
                      min={0}
                      max={1}
                      step={0.05}
                      value={musicVolume}
                      onChange={(e) => setMusicVolume(Number(e.target.value))}
                      className="w-20 accent-[#d9b47a] cursor-pointer"
                    />
                  </div>
                  {audioTracks.length > 1 && (
                    <div className="max-h-24 overflow-y-auto space-y-1 pt-1.5 border-t border-[#f5f1ea]/10">
                      {audioTracks.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => handleSelectTrack(t.id)}
                          className={`w-full text-left px-2 py-1 rounded-md text-[11px] truncate cursor-pointer transition-colors ${
                            t.id === activeAudioTrack.id ? 'bg-[#d9b47a]/22 text-[#f0d5a4]' : 'hover:bg-[#f5f1ea]/10 text-[#d0c9bd]'
                          }`}
                        >
                          {t.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-[11.5px] text-[#beb7ab] leading-relaxed">
                  Pick any MP3, WAV, OGG, or M4A song from your device — it spins the turntable and also appears in your Gaming PC’s Media Player.
                </p>
              )}

              <div className="pt-2.5 border-t border-[#f5f1ea]/10 flex items-center justify-between text-[11.5px]">
                <span className="text-[#c7c0b4]">Built-in Ambient Vinyl Chords</span>
                <button
                  type="button"
                  onClick={() => {
                    if (localPlaying && audioElRef.current) {
                      audioElRef.current.pause();
                      setLocalPlaying(false);
                    }
                    const playing = soundEngine.toggleVinyl();
                    setVinylSynthOn(playing);
                  }}
                  className={`px-2.5 py-1 rounded-md cursor-pointer font-medium transition-colors ${
                    vinylSynthOn ? 'bg-[#d9b47a]/22 text-[#f0d5a4] border border-[#d9b47a]/40' : 'hud-ghost-btn'
                  }`}
                >
                  {vinylSynthOn ? 'Stop Synth' : 'Play Synth'}
                </button>
              </div>
              </div>
            </>
          )}

        </>
      )}

      {/* Seated Retro Windows OS Virtual Desktop */}
      {isSeated && (
        <VirtualDesktop
          pcOn={pcOn}
          wallpaper={wallpaper}
          themeId={themeId}
          muted={muted}
          mediaTracks={mediaTracks}
          activeTrackId={activeTrackId}
          onAddMediaFiles={handleAddMediaFiles}
          onSelectTrack={handleSelectTrack}
          onRemoveTrack={handleRemoveTrack}
          onPowerToggle={handlePowerToggle}
          onChangeWallpaper={handleChangeWallpaper}
          onChangeTheme={handleChangeTheme}
          onToggleMute={handleToggleMute}
          onStandUp={handleStandUp}
        />
      )}
    </div>
  );
}
