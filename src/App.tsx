import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Crosshair,
  Disc3,
  DoorOpen,
  FolderOpen,
  Home,
  Lamp,
  Monitor,
  Pause,
  Play,
  RotateCcw,
  Shield,
  SkipBack,
  SkipForward,
  Sparkles,
  Volume2,
  VolumeX,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { RoomCanvas, type HoverTarget, type PlayerZone, type SuitTelemetry } from './components/RoomCanvas';
import { VirtualDesktop } from './components/windows/VirtualDesktop';
import type { MediaTrack } from './components/windows/apps/MediaPlayerApp';
import type { InteractiveAction } from './scene/buildBedroom';
import { ARMOR_SUITS } from './scene/buildSuits';
import type { LightingMood } from './scene/textures';
import type { OsThemeId, WallpaperId } from './data/portfolio';
import { soundEngine } from './audio/soundEngine';

const WALLPAPER_KEY = 'pranav_room_wallpaper_v1';
const THEME_KEY = 'pranav_room_theme_v1';

export default function App() {
  const [isSeated, setIsSeated] = useState(false);
  const [pcOn, setPcOn] = useState(true);
  const mood: LightingMood = 'sunset';
  const [roomLightOn, setRoomLightOn] = useState(true);
  const [deskLampOn, setDeskLampOn] = useState(true);
  const [nightLampOn, setNightLampOn] = useState(true);
  const [curtainsClosed, setCurtainsClosed] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [loadProgress, setLoadProgress] = useState(8);
  const [loaderDone, setLoaderDone] = useState(false);
  const [muted, setMuted] = useState(false);
  const [dockOpen, setDockOpen] = useState(true);
  const [hoverTarget, setHoverTarget] = useState<HoverTarget | null>(null);
  const [pointerLocked, setPointerLocked] = useState(false);

  // Sci-Fi Armor Lab, Openable Doors, Flight & Special Powers State
  const [doorOpen, setDoorOpen] = useState(false);
  const [trainingDoorOpen, setTrainingDoorOpen] = useState(false);
  const [equippedSuitId, setEquippedSuitId] = useState<string | null>(null);
  const [suitUpSuitId, setSuitUpSuitId] = useState<string | null>(null);
  const [skipSuitUpSignal, setSkipSuitUpSignal] = useState(0);
  const [playerZone, setPlayerZone] = useState<PlayerZone>('bedroom');
  const [resetDronesSignal, setResetDronesSignal] = useState(0);
  const [specialSignal, setSpecialSignal] = useState(0);
  const [techniqueSignal, setTechniqueSignal] = useState(0);
  const [overdriveSignal, setOverdriveSignal] = useState(0);
  const [flightSignal, setFlightSignal] = useState(0);
  const [teleportTarget, setTeleportTarget] = useState<{ zone: PlayerZone; seq: number } | null>(null);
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
  const anyLightOn = roomLightOn || deskLampOn || nightLampOn;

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
      const saved = localStorage.getItem(WALLPAPER_KEY) as WallpaperId | null;
      if (saved) return saved;
    } catch {
      // ignore
    }
    return 'teal';
  });

  const [themeId, setThemeId] = useState<OsThemeId>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY) as OsThemeId | null;
      if (saved) return saved;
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
      if (e.key === 'h' || e.key === 'H') {
        setDockOpen((o) => !o);
      } else if (e.key === 'u' || e.key === 'U') {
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
            return next;
          });
          break;
        case 'training-door':
          setTrainingDoorOpen((prev) => {
            const next = !prev;
            soundEngine.playBlastDoor(next);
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
              setEquippedSuitId(null);
              setSuitUpSuitId(id);
            }
          }
          break;
      }
    },
    [handleSitDown, equippedSuitId]
  );

  const handleSuitUpComplete = useCallback((suitId: string) => {
    setHoverTarget(null);
    setSuitUpSuitId(null);
    setEquippedSuitId(suitId);
  }, []);

  const handleTeleport = useCallback((zone: PlayerZone) => {
    soundEngine.unlock();
    soundEngine.playSwitchClick();
    setHoverTarget(null);
    if (zone !== 'bedroom') setDoorOpen(true);
    if (zone === 'arena') setTrainingDoorOpen(true);
    setMusicOpen(false);
    setTeleportTarget((prev) => ({ zone, seq: (prev?.seq ?? 0) + 1 }));
  }, []);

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
        suitUpSuitId={suitUpSuitId}
        skipSuitUpSignal={skipSuitUpSignal}
        resetDronesSignal={resetDronesSignal}
        specialSignal={specialSignal}
        techniqueSignal={techniqueSignal}
        overdriveSignal={overdriveSignal}
        flightSignal={flightSignal}
        teleportTarget={teleportTarget}
        onAction={handleAction}
        onHoverChange={setHoverTarget}
        onPointerLockChange={setPointerLocked}
        onZoneChange={setPlayerZone}
        onTelemetryChange={setTelemetry}
        onSuitUpComplete={handleSuitUpComplete}
        onReady={() => setSceneReady(true)}
        onLoadProgress={setLoadProgress}
      />

      {!loaderDone && (
        <div
          className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0f0e0c] text-[#f5f2eb] transition-opacity duration-700 ${
            sceneReady ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
          style={{
            backgroundImage:
              'radial-gradient(circle at 50% 46%, rgba(233, 196, 140, 0.08) 0%, rgba(15, 14, 12, 0.98) 58%)',
          }}
        >
          <div className="w-72 sm:w-80 space-y-5 text-center px-4">
            <div className="space-y-1.5">
              <div className="text-[36px] sm:text-[44px] font-bold tracking-tight leading-none text-[#faf7f0] drop-shadow-[0_4px_24px_rgba(233,196,140,0.18)]">
                K A Pranav
              </div>
              <div className="text-[12px] sm:text-[13px] font-mono uppercase tracking-[0.42em] text-[#cbb89d]">
                Portfolio
              </div>
            </div>
            <div className="space-y-2">
              <div className="w-full h-[2px] bg-white/10 overflow-hidden rounded-full">
                <div
                  className="h-full bg-[#e9c48c] transition-all duration-300 ease-out shadow-[0_0_12px_rgba(233,196,140,0.55)]"
                  style={{ width: `${sceneReady ? 100 : loadProgress}%` }}
                />
              </div>
              <div className="text-[10.5px] font-mono tracking-widest text-[#7f796e]">
                {sceneReady ? '100%' : `${loadProgress}%`}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Suit-Up Cutscene Overlay */}
      {!isSeated && suitUpSuitId && (
        <div className="fixed inset-x-0 bottom-8 z-30 flex flex-col items-center gap-2 pointer-events-none">
          <div
            className="px-4 py-2 rounded-lg text-center pointer-events-auto flex items-center gap-4"
            style={{ background: 'rgba(10, 14, 22, 0.86)', border: '1px solid rgba(94, 234, 255, 0.35)' }}
          >
            <div className="text-left">
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#8fe2ff]">
                Deploying Armor
              </div>
              <div className="text-[13px] font-semibold text-white">
                {ARMOR_SUITS.find((s) => s.id === suitUpSuitId)?.mark} · {ARMOR_SUITS.find((s) => s.id === suitUpSuitId)?.name}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSkipSuitUpSignal((n) => n + 1)}
              className="px-3 py-1 rounded bg-white/15 hover:bg-white/25 text-[11px] font-mono text-white cursor-pointer"
            >
              Skip
            </button>
          </div>
        </div>
      )}

      {/* First-Person Room HUD */}
      {!isSeated && !suitUpSuitId && (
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

          <div
            className="fixed top-4 left-4 z-10 px-3.5 py-2 rounded-lg pointer-events-none max-w-[340px]"
            style={{ background: 'rgba(12, 16, 22, 0.82)', border: '1px solid rgba(255,255,255,0.12)' }}
          >
            <div className="text-[14px] font-semibold tracking-tight text-[#f6f3ed] leading-tight">
              {equippedSuit
                ? `${equippedSuit.mark} · ${equippedSuit.name}`
                : playerZone === 'lab'
                  ? 'Hall of Armor — Sci-Fi Lab'
                  : playerZone === 'arena'
                    ? 'Test Bay 04 (160m Dome)'
                    : 'K A Pranav'}
            </div>
            <div className="text-[10.5px] text-[#c7c0b4] leading-snug mt-0.5">
              {equippedSuit
                ? 'LMB beam · F flight · Q power · X tech · V surge'
                : 'WASD move · Drag/click look · E interact'}
            </div>
            {equippedSuit && (
              <div className="mt-1.5 space-y-1">
                <div className="text-[9.5px] font-mono text-[#8ecae6] truncate">
                  {equippedSuit.techSkills[0]} · {equippedSuit.techSkills[1]}
                </div>
                {(
                  [
                    ['Q', equippedSuit.abilityName, telemetry.abilityReady, telemetry.abilityCooldownPct, `#${equippedSuit.reactor.toString(16).padStart(6, '0')}`],
                    ['X', equippedSuit.techniqueName, telemetry.techniqueReady, telemetry.techniqueCooldownPct, '#7ed8ff'],
                    ['V', telemetry.overdriveActive ? `${equippedSuit.overdriveName} (ON)` : equippedSuit.overdriveName, telemetry.overdriveReady, telemetry.overdriveCooldownPct, '#ffbe5c'],
                  ] as const
                ).map(([key, name, ready, pct, color]) => (
                  <div key={key} className="flex items-center gap-2">
                    <span className="w-3.5 text-[9px] font-mono font-bold text-[#e5eef6]">{key}</span>
                    <div className="w-20 h-1.5 rounded-full bg-white/15 overflow-hidden shrink-0">
                      <div
                        className="h-full transition-all duration-100"
                        style={{
                          width: `${Math.round((1 - pct) * 100)}%`,
                          background: ready || (key === 'V' && telemetry.overdriveActive) ? color : '#7a8796',
                        }}
                      />
                    </div>
                    <span className="text-[9.5px] font-mono text-[#c5dceb] truncate">{name}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Live Combat + Flight Telemetry Panel */}
          {(equippedSuit || playerZone !== 'bedroom') && (
            <div
              className="fixed top-4 right-4 z-10 px-3.5 py-2 rounded-lg text-right pointer-events-none font-mono"
              style={{
                background: 'rgba(10, 14, 22, 0.84)',
                border: `1px solid ${equippedSuit ? `#${equippedSuit.reactor.toString(16).padStart(6, '0')}55` : 'rgba(94,230,255,0.28)'}`,
              }}
            >
              <div className="text-[10px] tracking-widest uppercase text-[#8fc9e3]">
                Wave {telemetry.wave} · {telemetry.robotsAlive}/{telemetry.totalRobots} Mechs · {telemetry.dronesAlive}/{telemetry.totalDrones} Drones
              </div>
              <div className="text-[16px] font-bold text-[#f4f8fc] leading-tight">
                {telemetry.score} <span className="text-[10px] font-normal text-[#9fb2c7]">PTS</span>
              </div>
              {equippedSuit && (
                <div className="text-[10px] text-[#9de2ff] mt-0.5">
                  {telemetry.flying ? 'FLIGHT' : 'GROUND'} · ALT {telemetry.altitude.toFixed(1)}m · {telemetry.speed.toFixed(1)} m/s
                </div>
              )}
              {pointerLocked && (
                <div className="text-[9.5px] text-[#98a8ba] mt-0.5">Esc unlock cursor</div>
              )}
            </div>
          )}

          {/* Crisp Flight Hoop / Power Notice Banner */}
          {telemetry.boostNotice && (
            <div
              className="fixed top-16 left-1/2 -translate-x-1/2 z-10 px-4 py-1.5 rounded-md font-mono text-[11.5px] font-semibold tracking-wider text-[#f4fbff] pointer-events-none uppercase"
              style={{
                background: 'rgba(10, 16, 26, 0.88)',
                border: `1px solid ${equippedSuit ? `#${equippedSuit.reactor.toString(16).padStart(6, '0')}` : '#5eeaff'}`,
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

          {hoverTarget && !musicOpen && (
            <div
              className="fixed left-1/2 -translate-x-1/2 z-10 px-3.5 py-1.5 rounded-md text-[12px] font-medium text-[#f8f5ef] whitespace-nowrap pointer-events-none"
              style={{
                bottom: dockOpen ? '86px' : '54px',
                background: 'rgba(20, 18, 15, 0.86)',
                border: '1px solid rgba(255,220,170,0.28)',
              }}
            >
              Press <span className="font-mono font-semibold text-[#f4c98c]">E</span> or click · {hoverTarget.label}
            </div>
          )}

          {pointerLocked && !equippedSuit && playerZone === 'bedroom' && (
            <div
              className="fixed top-4 right-4 z-10 px-3 py-1.5 rounded-md text-[11px] text-[#d6d0c4] pointer-events-none"
              style={{ background: 'rgba(18, 16, 14, 0.72)', border: '1px solid rgba(255,255,255,0.1)' }}
            >
              Press Esc to unlock cursor
            </div>
          )}

          {/* Room Music Player Drawer (Choose local songs from system or play ambient vinyl) */}
          {musicOpen && (
            <div
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-30 w-[340px] max-w-[92vw] rounded-xl p-4 text-[#f5f2eb] shadow-2xl space-y-3"
              style={{ background: 'rgba(22, 19, 16, 0.94)', border: '1px solid rgba(255,255,255,0.16)' }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-semibold text-[14px]">
                  <Disc3 size={17} className="text-[#e9c48c]" />
                  <span>Room Music Player</span>
                </div>
                <button
                  type="button"
                  onClick={() => setMusicOpen(false)}
                  className="p-1 text-[#b8b0a3] hover:text-white cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              <button
                type="button"
                onClick={() => musicPickerRef.current?.click()}
                className="w-full py-2 px-3 rounded-lg bg-[#e9c48c] hover:bg-[#f0d1a0] text-[#171411] text-[12px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <FolderOpen size={14} /> Select Music From System
              </button>

              {activeAudioTrack ? (
                <div className="rounded-lg p-3 space-y-2.5" style={{ background: 'rgba(255,255,255,0.06)' }}>
                  <div className="text-[12px] font-medium truncate">{activeAudioTrack.name}</div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <button type="button" onClick={() => skipRoomTrack(-1)} className="p-1.5 rounded bg-white/10 hover:bg-white/20 cursor-pointer">
                        <SkipBack size={13} />
                      </button>
                      <button type="button" onClick={toggleLocalRoomPlay} className="p-1.5 px-3 rounded bg-white/20 hover:bg-white/30 cursor-pointer inline-flex items-center gap-1 text-[11.5px] font-medium">
                        {localPlaying ? <Pause size={13} /> : <Play size={13} />}
                        <span>{localPlaying ? 'Pause' : 'Play'}</span>
                      </button>
                      <button type="button" onClick={() => skipRoomTrack(1)} className="p-1.5 rounded bg-white/10 hover:bg-white/20 cursor-pointer">
                        <SkipForward size={13} />
                      </button>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={musicVolume}
                      onChange={(e) => setMusicVolume(Number(e.target.value))}
                      className="w-20 accent-[#e9c48c] cursor-pointer"
                    />
                  </div>
                  {audioTracks.length > 1 && (
                    <div className="max-h-24 overflow-y-auto space-y-1 pt-1 border-t border-white/10">
                      {audioTracks.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => handleSelectTrack(t.id)}
                          className={`w-full text-left px-2 py-1 rounded text-[11px] truncate cursor-pointer ${
                            t.id === activeAudioTrack.id ? 'bg-[#e9c48c]/25 text-[#f7dca8]' : 'hover:bg-white/10 text-[#d0c9bd]'
                          }`}
                        >
                          {t.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-[11.5px] text-[#b8b0a3] leading-relaxed">
                  Pick any MP3, WAV, OGG, or M4A song from your device — it spins the turntable and also appears in your Gaming PC’s Media Player.
                </p>
              )}

              <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[11.5px]">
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
                  className={`px-2.5 py-1 rounded cursor-pointer font-medium ${
                    vinylSynthOn ? 'bg-[#e9c48c]/25 text-[#f7dca8]' : 'bg-white/10 text-[#e0d9ce] hover:bg-white/20'
                  }`}
                >
                  {vinylSynthOn ? 'Stop Synth' : 'Play Synth'}
                </button>
              </div>
            </div>
          )}

          {/* Collapsible Unified Bottom Control Dock */}
          <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center max-w-[94vw]">
            <button
              type="button"
              onClick={() => setDockOpen((o) => !o)}
              className="px-3 py-1 rounded-t-md text-[11px] font-medium text-[#e0d9ce] inline-flex items-center gap-1 cursor-pointer hover:text-white"
              style={{
                background: 'rgba(20, 18, 16, 0.84)',
                border: '1px solid rgba(255,255,255,0.12)',
                borderBottom: dockOpen ? 'none' : undefined,
              }}
            >
              {dockOpen ? <ChevronDown size={12} /> : <ChevronUp size={12} />}
              <span>{dockOpen ? 'Hide Controls' : 'Show Controls'}</span>
            </button>

            {dockOpen && (
              <div
                className="flex items-center gap-1.5 sm:gap-2 px-2.5 py-2 rounded-lg overflow-x-auto max-w-full"
                style={{
                  background: 'rgba(18, 16, 14, 0.86)',
                  border: '1px solid rgba(255,255,255,0.14)',
                }}
              >
                <button
                  type="button"
                  onClick={handleSitDown}
                  className="px-3 py-1.5 rounded-md text-[12px] font-semibold text-[#161311] bg-[#e9c48c] hover:bg-[#f0d1a0] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                >
                  <Monitor size={14} /> PC
                </button>

                {playerZone === 'bedroom' ? (
                  <button
                    type="button"
                    onClick={() => handleTeleport('lab')}
                    className="px-2.5 py-1.5 rounded-md text-[11.5px] font-semibold text-[#0b131c] bg-[#5ed9ff] hover:bg-[#82e2ff] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                  >
                    <Shield size={13} /> Armor Lab
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => handleTeleport('bedroom')}
                      className="px-2.5 py-1.5 rounded-md text-[11.5px] font-medium text-[#d6d0c4] hover:text-white hover:bg-white/10 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Home size={13} /> Bedroom
                    </button>
                    {playerZone === 'lab' ? (
                      <button
                        type="button"
                        onClick={() => handleTeleport('arena')}
                        className="px-2.5 py-1.5 rounded-md text-[11.5px] font-semibold text-[#140e07] bg-[#ffaa52] hover:bg-[#ffbe78] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Crosshair size={13} /> Training
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playNotify();
                          setResetDronesSignal((n) => n + 1);
                        }}
                        className="px-2.5 py-1.5 rounded-md text-[11.5px] font-medium text-[#ffd09a] hover:bg-white/10 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <RotateCcw size={13} /> Targets
                      </button>
                    )}
                  </>
                )}

                <button
                  type="button"
                  onClick={() => handleAction('door-toggle')}
                  className={`px-2 py-1.5 rounded-md text-[11.5px] font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                    doorOpen ? 'text-[#84e3ff] bg-white/10' : 'text-[#c2bbb0] hover:text-white hover:bg-white/10'
                  }`}
                >
                  <DoorOpen size={13} /> {doorOpen ? 'Close Lab' : 'Open Lab'}
                </button>

                {playerZone !== 'bedroom' && (
                  <button
                    type="button"
                    onClick={() => handleAction('training-door')}
                    className={`px-2 py-1.5 rounded-md text-[11.5px] font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                      trainingDoorOpen ? 'text-[#5eeaff] bg-white/10' : 'text-[#ffb961] hover:bg-white/10'
                    }`}
                  >
                    <DoorOpen size={13} /> {trainingDoorOpen ? 'Seal Dome' : 'Open Dome'}
                  </button>
                )}

                {equippedSuit && (
                  <>
                    <button
                      type="button"
                      onClick={() => setFlightSignal((n) => n + 1)}
                      className={`px-2.5 py-1.5 rounded-md text-[11.5px] font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                        telemetry.flying ? 'bg-[#5eeaff] text-[#09131c]' : 'bg-white/15 text-[#9ee8ff] hover:bg-white/25'
                      }`}
                    >
                      <Wind size={13} /> {telemetry.flying ? 'Land [F]' : 'Fly [F]'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSpecialSignal((n) => n + 1)}
                      disabled={!telemetry.abilityReady}
                      className={`px-2.5 py-1.5 rounded-md text-[11.5px] font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                        telemetry.abilityReady
                          ? 'bg-[#ffaa4d] text-[#171007] hover:bg-[#ffc073] cursor-pointer'
                          : 'bg-white/10 text-[#89929e] cursor-not-allowed'
                      }`}
                      title={equippedSuit.abilityDesc}
                    >
                      <Zap size={13} /> Power [Q]
                    </button>
                    <button
                      type="button"
                      onClick={() => setTechniqueSignal((n) => n + 1)}
                      disabled={!telemetry.techniqueReady}
                      className={`px-2.5 py-1.5 rounded-md text-[11.5px] font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                        telemetry.techniqueReady
                          ? 'bg-[#6bd8ff] text-[#091520] hover:bg-[#93e4ff] cursor-pointer'
                          : 'bg-white/10 text-[#89929e] cursor-not-allowed'
                      }`}
                      title={equippedSuit.techniqueDesc}
                    >
                      <Crosshair size={13} /> Tech [X]
                    </button>
                    <button
                      type="button"
                      onClick={() => setOverdriveSignal((n) => n + 1)}
                      disabled={!telemetry.overdriveReady}
                      className={`px-2.5 py-1.5 rounded-md text-[11.5px] font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                        telemetry.overdriveActive
                          ? 'bg-[#ffe17a] text-[#1a1306] cursor-pointer'
                          : telemetry.overdriveReady
                            ? 'bg-white/15 text-[#ffe17a] hover:bg-white/25 cursor-pointer'
                            : 'bg-white/10 text-[#89929e] cursor-not-allowed'
                      }`}
                      title={`${equippedSuit.overdriveName}: +45% speed, +80% beam power, faster cooldowns`}
                    >
                      <Sparkles size={13} /> Surge [V]
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playSuitRemove();
                        setEquippedSuitId(null);
                      }}
                      className="px-2 py-1.5 rounded-md text-[11.5px] font-medium text-[#ffd9a0] bg-white/10 hover:bg-white/20 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <X size={12} /> Exit Suit
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => {
                    if (document.pointerLockElement) document.exitPointerLock?.();
                    setMusicOpen((o) => !o);
                  }}
                  className={`px-2.5 py-1.5 rounded-md text-[11.5px] font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                    vinylActive ? 'text-[#f2d6a8] bg-white/15' : 'text-[#d6d0c4] hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Disc3 size={13} /> Music
                </button>

                <div className="w-[1px] h-5 bg-white/15 shrink-0" />

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playSwitchClick();
                    const nextOn = !anyLightOn;
                    setRoomLightOn(nextOn);
                    setDeskLampOn(nextOn);
                    setNightLampOn(nextOn);
                  }}
                  className={`px-2.5 py-1.5 rounded-md text-[11.5px] font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                    anyLightOn ? 'text-[#f2d6a8] bg-white/10' : 'text-[#9e988e] hover:text-white'
                  }`}
                  title="Toggle all bedroom lights"
                >
                  <Lamp size={13} /> {anyLightOn ? 'Lights On' : 'Lights Off'}
                </button>

                <button
                  type="button"
                  onClick={handleToggleMute}
                  className="px-2 py-1.5 rounded-md text-[11.5px] font-medium text-[#d6d0c4] hover:text-white hover:bg-white/10 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                  title="Toggle sound"
                >
                  {muted ? <VolumeX size={13} /> : <Volume2 size={13} />}
                </button>
              </div>
            )}
          </div>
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
