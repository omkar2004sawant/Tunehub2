import { useRef, useEffect, useState, useCallback } from 'react';
import { Play, Pause, SkipBack, SkipForward, Shuffle, Repeat, Repeat1, Volume2, VolumeX, Volume1, Heart, ListMusic, Mic as Mic2 } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import {
  togglePlay,
  nextSong,
  prevSong,
  setCurrentTime,
  setDuration,
  setVolume,
  toggleMute,
  toggleShuffle,
  cycleRepeat,
} from '@/features/player/playerSlice';
import { toggleQueuePanel } from '@/features/ui/uiSlice';
import { songsApi } from '@/features/music/musicService';
import { useSocket } from '@/hooks/useSocket';
import { formatDuration } from '@/utils/format';
import { cn } from '@/utils/cn';

export function PlayerBar() {
  const dispatch = useAppDispatch();
  const audioRef = useRef<HTMLAudioElement>(null);
  const {
    currentSong,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    isShuffle,
    repeatMode,
  } = useAppSelector((s) => s.player);
  const queuePanelOpen = useAppSelector((s) => s.ui.queuePanelOpen);
  const { emitListening, stopListening } = useSocket();
  const [isLiked, setIsLiked] = useState(false);
  const [likeLoading, setLikeLoading] = useState(false);
  const lastEmittedSongRef = useRef<string | null>(null);

  // Sync audio element with play/pause state
  useEffect(() => {
    if (!audioRef.current || !currentSong) return;
    if (isPlaying) {
      audioRef.current.play().catch(() => {});
    } else {
      audioRef.current.pause();
    }
  }, [isPlaying, currentSong]);

  // Sync volume
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  // Emit live listening activity when song changes or playback starts/stops
  useEffect(() => {
    if (!currentSong) {
      stopListening();
      lastEmittedSongRef.current = null;
      return;
    }

    if (isPlaying) {
      if (lastEmittedSongRef.current !== currentSong._id) {
        emitListening({
          songId: currentSong._id,
          songTitle: currentSong.title,
          artist: currentSong.artist,
          coverImage: currentSong.coverImage,
        });
        lastEmittedSongRef.current = currentSong._id;
      }
    } else {
      stopListening();
      lastEmittedSongRef.current = null;
    }
  }, [currentSong, isPlaying, emitListening, stopListening]);

  // Stop listening activity on unmount
  useEffect(() => {
    return () => {
      stopListening();
    };
  }, [stopListening]);

  // Track liked state from current song
  useEffect(() => {
    if (currentSong) {
      setIsLiked(currentSong.likedBy?.includes(currentSong._id) || false);
    } else {
      setIsLiked(false);
    }
  }, [currentSong]);

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      dispatch(setCurrentTime(audioRef.current.currentTime));
    }
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      dispatch(setDuration(audioRef.current.duration));
    }
  };

  const handleEnded = () => {
    if (repeatMode === 'one') {
      if (audioRef.current) {
        audioRef.current.currentTime = 0;
        audioRef.current.play();
      }
    } else {
      dispatch(nextSong());
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTime = parseFloat(e.target.value);
    if (audioRef.current) {
      audioRef.current.currentTime = newTime;
    }
    dispatch(setCurrentTime(newTime));
  };

  const handleLike = useCallback(async () => {
    if (!currentSong || likeLoading) return;
    setLikeLoading(true);
    const prevLiked = isLiked;
    setIsLiked(!prevLiked);
    try {
      await songsApi.like(currentSong._id);
    } catch {
      setIsLiked(prevLiked);
    } finally {
      setLikeLoading(false);
    }
  }, [currentSong, isLiked, likeLoading]);

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;
  const VolumeIcon = isMuted || volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;

  return (
    <>
      {/* Hidden audio element */}
      <audio
        ref={audioRef}
        src={currentSong?.audioUrl}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onEnded={handleEnded}
      />

      <div className="fixed bottom-0 left-0 right-0 z-30 bg-surface-50/95 backdrop-blur-xl border-t border-white/5">
        <div className="grid grid-cols-3 items-center gap-4 px-4 h-20">
          {/* Left: current song info */}
          <div className="flex items-center gap-3 min-w-0">
            {currentSong ? (
              <>
                <img
                  src={currentSong.coverImage}
                  alt={currentSong.title}
                  className="w-12 h-12 rounded-md object-cover shadow-card"
                />
                <div className="min-w-0 hidden sm:block">
                  <p className="text-sm font-medium text-white truncate">
                    {currentSong.title}
                  </p>
                  <p className="text-xs text-gray-400 truncate">
                    {currentSong.artist}
                  </p>
                </div>
                <button
                  onClick={handleLike}
                  disabled={likeLoading}
                  className={cn(
                    'hidden sm:flex p-2 transition-colors',
                    isLiked ? 'text-primary-400' : 'text-gray-400 hover:text-primary-400'
                  )}
                >
                  <Heart size={16} fill={isLiked ? 'currentColor' : 'none'} />
                </button>
              </>
            ) : (
              <div className="flex items-center gap-3 text-gray-500">
                <div className="w-12 h-12 rounded-md bg-surface-200 flex items-center justify-center">
                  <Mic2 size={20} />
                </div>
                <p className="text-sm hidden sm:block">Not playing</p>
              </div>
            )}
          </div>

          {/* Center: player controls */}
          <div className="flex flex-col items-center gap-1.5">
            <div className="flex items-center gap-3 sm:gap-4">
              <button
                onClick={() => dispatch(toggleShuffle())}
                className={cn(
                  'p-1 transition-colors hidden sm:block',
                  isShuffle ? 'text-primary-400' : 'text-gray-400 hover:text-white'
                )}
              >
                <Shuffle size={16} />
              </button>

              <button
                onClick={() => dispatch(prevSong())}
                className="p-1 text-gray-300 hover:text-white transition-colors"
              >
                <SkipBack size={20} fill="currentColor" />
              </button>

              <button
                onClick={() => dispatch(togglePlay())}
                disabled={!currentSong}
                className={cn(
                  'flex items-center justify-center w-9 h-9 rounded-full',
                  'bg-white text-surface-0 hover:scale-105 active:scale-95 transition-transform',
                  'disabled:opacity-40 disabled:pointer-events-none'
                )}
              >
                {isPlaying ? (
                  <Pause size={18} fill="currentColor" />
                ) : (
                  <Play size={18} className="ml-0.5" fill="currentColor" />
                )}
              </button>

              <button
                onClick={() => dispatch(nextSong())}
                className="p-1 text-gray-300 hover:text-white transition-colors"
              >
                <SkipForward size={20} fill="currentColor" />
              </button>

              <button
                onClick={() => dispatch(cycleRepeat())}
                className={cn(
                  'p-1 transition-colors hidden sm:block',
                  repeatMode !== 'off'
                    ? 'text-primary-400'
                    : 'text-gray-400 hover:text-white'
                )}
              >
                {repeatMode === 'one' ? <Repeat1 size={16} /> : <Repeat size={16} />}
              </button>
            </div>

            {/* Progress bar */}
            <div className="flex items-center gap-2 w-full max-w-md">
              <span className="text-2xs text-gray-500 w-10 text-right tabular-nums">
                {formatDuration(currentTime)}
              </span>
              <input
                type="range"
                min={0}
                max={duration || 0}
                value={currentTime}
                onChange={handleSeek}
                className="flex-1 player-range"
                style={
                  {
                    '--progress': `${progress}%`,
                  } as React.CSSProperties
                }
              />
              <span className="text-2xs text-gray-500 w-10 tabular-nums">
                {formatDuration(duration)}
              </span>
            </div>
          </div>

          {/* Right: volume + queue */}
          <div className="flex items-center justify-end gap-2">
            <button
              onClick={() => dispatch(toggleQueuePanel())}
              className={cn(
                'p-2 rounded-lg transition-colors hidden sm:block',
                queuePanelOpen
                  ? 'text-primary-400'
                  : 'text-gray-400 hover:text-white'
              )}
            >
              <ListMusic size={18} />
            </button>

            <div className="flex items-center gap-2">
              <button
                onClick={() => dispatch(toggleMute())}
                className="p-2 text-gray-400 hover:text-white transition-colors"
              >
                <VolumeIcon size={18} />
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={isMuted ? 0 : volume}
                onChange={(e) => dispatch(setVolume(parseFloat(e.target.value)))}
                className="w-20 player-range"
                style={
                  {
                    '--progress': `${(isMuted ? 0 : volume) * 100}%`,
                  } as React.CSSProperties
                }
              />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
