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
  const [hoverTarget, setHoverTarget] = useState<HoverTarget | null>(null);
  const [callouts, setCallouts] = useState<ProximityCallout[]>([]);
  const [pointerLocked, setPointerLocked] = useState(false);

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
              setEquippedSuitId(null);
              setSuitUpSuitId(id);
            }
          }
          break;
      }
    },
    [handleSitDown, equippedSuitId, labNoteSeen, pushGameNotice]
  );

  const handleSuitUpComplete = useCallback(
    (suitId: string) => {
      setHoverTarget(null);
      setSuitUpSuitId(null);
      setEquippedSuitId(suitId);
      const spec = ARMOR_SUITS.find((s) => s.id === suitId);
      if (spec) {
        pushGameNotice(
          `${spec.mark} · ${spec.name}`,
          'Press F to fly, left click to fire, and Q / X / V for powers. Press U to remove.',
          5200
        );
      }
    },
    [pushGameNotice]
  );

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
        onCalloutsChange={setCallouts}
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

          <div className="fixed top-4 left-4 z-10 pointer-events-none max-w-[300px]">
            <div
              className="px-3.5 py-2 rounded-lg"
              style={{ background: 'rgba(12, 16, 22, 0.78)', border: '1px solid rgba(255,255,255,0.12)' }}
            >
              <div className="text-[14px] font-semibold tracking-tight text-[#f6f3ed] leading-tight">
                Portfolio
              </div>
              {equippedSuit && (
                <div className="mt-1.5 space-y-1">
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
          </div>

          {/* Right-side irregular white paper control tips note */}
          {showTips && (
          <div className="fixed right-4 top-1/2 -translate-y-1/2 z-10 pointer-events-none paper-note-wrap">
            <div
              className="paper-tape w-12 h-3.5 rounded-[2px] absolute -top-2 left-1/2 -translate-x-1/2 z-20"
              aria-hidden="true"
            />
            <div className="paper-note px-4 py-3.5 min-w-[186px] text-[#1f1c17]">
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

          {/* Quiet toast notification */}
          {showTips && gameNotice && !telemetry.boostNotice && !musicOpen && (
            <div
              key={gameNotice.id}
              className="animate-game-toast fixed top-4 left-1/2 -translate-x-1/2 z-20 px-3.5 py-2 rounded pointer-events-none max-w-[380px] text-center shadow-lg"
              style={{
                background: 'rgba(18, 18, 20, 0.86)',
                border: '1px solid rgba(255,255,255,0.14)',
              }}
            >
              <div className="text-[12px] font-medium text-[#f5f3ee] leading-snug">
                {gameNotice.title}
              </div>
              <div className="text-[11px] text-[#c7c3ba] mt-0.5 leading-snug">
                {gameNotice.body}
              </div>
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
                      className="absolute -translate-y-1/2 px-2 py-1 rounded text-left pointer-events-auto cursor-pointer whitespace-nowrap shadow-md"
                      style={{
                        left: isRight ? dx : undefined,
                        right: isRight ? undefined : -dx,
                        top: dy,
                        background: 'rgba(18, 18, 20, 0.86)',
                        border: '1px solid rgba(255,255,255,0.18)',
                      }}
                    >
                      <div className="text-[11px] font-medium text-[#f5f2eb] leading-tight">{c.title}</div>
                      <div className="text-[10px] text-[#c7c2b8] leading-tight">{c.hint}</div>
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {!musicOpen && (hoverTarget || showTips) && (
            <div
              className="fixed bottom-5 left-1/2 -translate-x-1/2 z-10 px-3 py-1.5 rounded text-[11.5px] text-[#eae7e0] whitespace-nowrap pointer-events-none"
              style={{
                background: 'rgba(18, 18, 20, 0.82)',
                border: '1px solid rgba(255,255,255,0.14)',
              }}
            >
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
            onClick={() => setShowTips((v) => !v)}
            className="fixed bottom-4 right-4 z-30 h-9 px-3 rounded flex items-center gap-2 text-[12px] text-[#eceae4] hover:text-white cursor-pointer shadow-md"
            style={{
              background: 'rgba(18, 18, 20, 0.84)',
              border: '1px solid rgba(255,255,255,0.16)',
            }}
          >
            {showTips ? <EyeOff size={15} /> : <Eye size={15} />}
            <span>{showTips ? 'Hide tips' : 'Show tips'}</span>
          </button>

          {/* Non-blocking Armor Lab Guide Card (doors keep animating smoothly with zero freeze/blur) */}
          {showTips && labNoteOpen && (
            <div className="fixed bottom-4 left-4 z-20 pointer-events-none max-w-[330px] w-[calc(100vw-2rem)]">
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
                  <div
                    className="pointer-events-auto rounded-md p-3.5 text-[#eceae4] shadow-lg space-y-2"
                    style={{
                      background: 'rgba(18, 18, 20, 0.9)',
                      border: '1px solid rgba(255, 255, 255, 0.14)',
                    }}
                  >
                    <div className="space-y-0.5">
                      <div className="text-[10.5px] text-[#a9a49a]">
                        {labNoteStep + 1} / {notes.length}
                      </div>
                      <h3 className="text-[13px] font-medium text-[#f5f3ee]">
                        {current.title}
                      </h3>
                    </div>

                    <p className="text-[11.5px] leading-relaxed text-[#cac6bd]">
                      {current.body}
                    </p>

                    <div className="flex items-center justify-end gap-1.5 pt-1.5 border-t border-white/10">
                      <button
                        type="button"
                        onClick={() => setLabNoteOpen(false)}
                        className="px-2.5 py-1 rounded text-[11px] text-[#d6d3cb] hover:text-white bg-white/10 hover:bg-white/15 cursor-pointer"
                      >
                        Close
                      </button>
                      {!isLast && (
                        <button
                          type="button"
                          onClick={() => setLabNoteStep((s) => Math.min(notes.length - 1, s + 1))}
                          className="px-2.5 py-1 rounded text-[11px] font-medium text-[#151517] bg-[#f0ede6] hover:bg-white cursor-pointer"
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
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Room Music Player"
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
                  aria-label="Close music player"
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
                      <button type="button" aria-label="Previous track" onClick={() => skipRoomTrack(-1)} className="p-1.5 rounded bg-white/10 hover:bg-white/20 cursor-pointer">
                        <SkipBack size={13} />
                      </button>
                      <button type="button" onClick={toggleLocalRoomPlay} className="p-1.5 px-3 rounded bg-white/20 hover:bg-white/30 cursor-pointer inline-flex items-center gap-1 text-[11.5px] font-medium">
                        {localPlaying ? <Pause size={13} /> : <Play size={13} />}
                        <span>{localPlaying ? 'Pause' : 'Play'}</span>
                      </button>
                      <button type="button" aria-label="Next track" onClick={() => skipRoomTrack(1)} className="p-1.5 rounded bg-white/10 hover:bg-white/20 cursor-pointer">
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
