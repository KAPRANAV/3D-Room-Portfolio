import { useEffect, useRef, useState } from 'react';
import { FolderOpen, Pause, Play, SkipBack, SkipForward, Trash2, Volume2, VolumeX } from 'lucide-react';
import { soundEngine } from '../../../audio/soundEngine';

export interface MediaTrack {
  id: string;
  name: string;
  url: string;
  kind: 'audio' | 'video';
}

interface MediaPlayerProps {
  initialMode?: 'audio' | 'video';
  sharedTracks: MediaTrack[];
  activeTrackId: string | null;
  onAddTracks: (files: FileList, preferredMode?: 'audio' | 'video') => void;
  onSelectTrack: (id: string) => void;
  onRemoveTrack: (id: string) => void;
}

export function MediaPlayerApp({
  initialMode = 'video',
  sharedTracks,
  activeTrackId,
  onAddTracks,
  onSelectTrack,
  onRemoveTrack,
}: MediaPlayerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaElRef = useRef<HTMLVideoElement | HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const [muted, setMuted] = useState(false);
  const [modeFilter, setModeFilter] = useState<'all' | 'audio' | 'video'>(initialMode === 'audio' ? 'audio' : 'all');

  const activeTrack = sharedTracks.find((t) => t.id === activeTrackId) ?? sharedTracks[0] ?? null;

  useEffect(() => {
    const el = mediaElRef.current;
    if (!el) return;
    el.volume = muted ? 0 : volume;
  }, [volume, muted, activeTrack?.id]);

  useEffect(() => {
    const el = mediaElRef.current;
    if (!el || !activeTrack) return;
    el.play()
      .then(() => setPlaying(true))
      .catch(() => setPlaying(false));
  }, [activeTrack?.id]);

  const togglePlay = () => {
    const el = mediaElRef.current;
    if (!el || !activeTrack) {
      fileInputRef.current?.click();
      return;
    }
    soundEngine.playClick();
    if (el.paused) {
      el.play().then(() => setPlaying(true)).catch(() => {});
    } else {
      el.pause();
      setPlaying(false);
    }
  };

  const skipTrack = (delta: number) => {
    if (sharedTracks.length === 0) return;
    const idx = Math.max(0, sharedTracks.findIndex((t) => t.id === activeTrack?.id));
    const nextIdx = (idx + delta + sharedTracks.length) % sharedTracks.length;
    onSelectTrack(sharedTracks[nextIdx].id);
    soundEngine.playClick();
  };

  const formatTime = (sec: number) => {
    if (!Number.isFinite(sec) || sec < 0) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  const visibleTracks =
    modeFilter === 'all' ? sharedTracks : sharedTracks.filter((t) => t.kind === modeFilter);

  return (
    <div className="flex-1 flex flex-col min-h-0" style={{ background: 'var(--win-face)', color: 'var(--win-text)' }}>
      {/* Top classic menu toolbar */}
      <div className="flex items-center justify-between gap-2 px-2 py-1 border-b shrink-0 flex-wrap" style={{ borderColor: 'var(--win-shadow)' }}>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              fileInputRef.current?.click();
            }}
            className="win-btn px-2.5 py-0.5 text-[11px] font-semibold inline-flex items-center gap-1"
          >
            <FolderOpen size={12} /> Open Video / Music File...
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="video/*,audio/*"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files.length > 0) {
                onAddTracks(e.target.files);
                e.target.value = '';
              }
            }}
          />
        </div>

        <div className="flex items-center gap-1">
          {(['all', 'video', 'audio'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setModeFilter(f);
              }}
              className={`px-2 py-0.5 text-[10.5px] capitalize ${
                modeFilter === f ? 'win-btn win-btn-pressed font-bold' : 'win-btn'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Main split: Screen + Playlist */}
      <div className="flex-1 min-h-0 grid grid-cols-1 sm:grid-cols-[1fr_190px] gap-1.5 p-1.5">
        {/* Media screen area */}
        <div className="win-bevel-in bg-[#0b0e12] flex flex-col items-center justify-center relative overflow-hidden min-h-[180px]">
          {!activeTrack ? (
            <div className="text-center px-6 py-8 text-[#d3dae6] space-y-3">
              <div className="text-[15px] font-bold">Classic Media Player</div>
              <p className="text-[11.5px] text-[#9aa5b5] max-w-[260px] mx-auto">
                Select any local video (MP4, WebM, MOV) or audio file (MP3, WAV, OGG, FLAC) from your device to play it here.
              </p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="win-btn px-3.5 py-1.5 text-[11.5px] font-semibold inline-flex items-center gap-1.5"
              >
                <FolderOpen size={13} /> Choose File From System
              </button>
            </div>
          ) : activeTrack.kind === 'video' ? (
            <video
              key={activeTrack.id}
              ref={(el) => {
                mediaElRef.current = el;
              }}
              src={activeTrack.url}
              className="w-full h-full object-contain bg-black"
              onTimeUpdate={(e) => setProgress(e.currentTarget.currentTime)}
              onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              onEnded={() => skipTrack(1)}
              onClick={togglePlay}
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-white gap-4 bg-gradient-to-b from-[#10202e] to-[#0a0f14]">
              <div className="w-24 h-24 rounded-full bg-[#15171b] border-4 border-[#323842] flex items-center justify-center shadow-lg">
                <div
                  className="w-9 h-9 rounded-full bg-[#c26142] border-2 border-[#f2dfd4] flex items-center justify-center"
                >
                  <div className="w-2.5 h-2.5 rounded-full bg-black" />
                </div>
              </div>
              <div className="text-center max-w-full px-2">
                <div className="text-[13px] font-bold truncate">{activeTrack.name}</div>
                <div className="text-[10.5px] text-[#9cb0c4] mt-0.5">
                  {playing ? 'Now Playing — Local Audio' : 'Paused'}
                </div>
              </div>
              <div className="flex items-end gap-1 h-7">
                {Array.from({ length: 14 }).map((_, i) => (
                  <div
                    key={i}
                    className="w-2 bg-[#4cc9f0] transition-all duration-150"
                    style={{
                      height: playing ? `${25 + ((i * 37 + Math.floor(progress * 8) * 19) % 75)}%` : '18%',
                      opacity: playing ? 0.9 : 0.35,
                    }}
                  />
                ))}
              </div>
              <audio
                key={activeTrack.id}
                ref={(el) => {
                  mediaElRef.current = el;
                }}
                src={activeTrack.url}
                onTimeUpdate={(e) => setProgress(e.currentTarget.currentTime)}
                onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onEnded={() => skipTrack(1)}
              />
            </div>
          )}
        </div>

        {/* Playlist sidebar */}
        <div className="win-bevel-in flex flex-col min-h-0" style={{ background: 'var(--win-surface)', color: 'var(--win-text)' }}>
          <div className="px-2 py-1 text-[11px] font-bold border-b shrink-0" style={{ borderColor: 'var(--win-shadow)', background: 'var(--win-surface-alt)' }}>
            Playlist ({visibleTracks.length})
          </div>
          <div className="flex-1 overflow-y-auto win-scrollbar p-1 space-y-0.5">
            {visibleTracks.length === 0 ? (
              <div className="text-[10.5px] p-2 text-center" style={{ color: 'var(--win-text-muted)' }}>
                No files yet. Click Open above to add songs or videos.
              </div>
            ) : (
              visibleTracks.map((t) => {
                const isSel = activeTrack?.id === t.id;
                return (
                  <div
                    key={t.id}
                    className="flex items-center gap-1 px-1.5 py-1 text-[11px] cursor-pointer"
                    style={{
                      background: isSel ? 'var(--win-accent)' : 'transparent',
                      color: isSel ? 'var(--win-accent-text)' : 'var(--win-text)',
                    }}
                    onClick={() => {
                      soundEngine.playClick();
                      onSelectTrack(t.id);
                    }}
                  >
                    <span className="truncate flex-1" title={t.name}>
                      [{t.kind === 'video' ? 'VID' : 'AUD'}] {t.name}
                    </span>
                    <button
                      type="button"
                      title="Remove"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveTrack(t.id);
                      }}
                      className="opacity-70 hover:opacity-100 shrink-0 cursor-pointer"
                    >
                      <Trash2 size={11} />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Transport controls */}
      <div className="px-2.5 py-2 border-t space-y-1.5 shrink-0" style={{ borderColor: 'var(--win-shadow)' }}>
        <div className="flex items-center gap-2 text-[10.5px] font-mono tabular-nums">
          <span>{formatTime(progress)}</span>
          <input
            type="range"
            min={0}
            max={duration || 1}
            step={0.1}
            value={Math.min(progress, duration || 1)}
            onChange={(e) => {
              const v = Number(e.target.value);
              setProgress(v);
              if (mediaElRef.current) mediaElRef.current.currentTime = v;
            }}
            className="flex-1 accent-[#000080] cursor-pointer"
          />
          <span>{formatTime(duration)}</span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <button type="button" onClick={() => skipTrack(-1)} className="win-btn px-2 py-1" title="Previous">
              <SkipBack size={13} />
            </button>
            <button type="button" onClick={togglePlay} className="win-btn px-3 py-1 font-bold inline-flex items-center gap-1 text-[11px]">
              {playing ? <Pause size={13} /> : <Play size={13} />}
              <span>{playing ? 'Pause' : 'Play'}</span>
            </button>
            <button type="button" onClick={() => skipTrack(1)} className="win-btn px-2 py-1" title="Next">
              <SkipForward size={13} />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className="win-btn p-1"
              title="Mute"
            >
              {muted ? <VolumeX size={13} /> : <Volume2 size={13} />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              onChange={(e) => {
                setMuted(false);
                setVolume(Number(e.target.value));
              }}
              className="w-20 accent-[#000080] cursor-pointer"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
