import { useEffect, useState, useCallback } from 'react';
import { Heart, Loader as Loader2, Play, Pause, Music2 } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { playSong, togglePlay } from '@/features/player/playerSlice';
import { songsApi } from '@/features/music/musicService';
import { MusicCard } from '@/components/ui/MusicCard';
import type { Song } from '@/types';

export function LikedSongsPage() {
  const dispatch = useAppDispatch();
  const { currentSong, isPlaying } = useAppSelector((s) => s.player);
  const [songs, setSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const fetchLiked = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const data = await songsApi.likedSongs();
      setSongs(data);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLiked();
  }, [fetchLiked]);

  const currentSongId = currentSong?._id;
  const isPlaylistPlaying = songs.some((s) => s._id === currentSongId) && isPlaying;

  const handlePlayAll = () => {
    if (songs.length === 0) return;
    if (isPlaylistPlaying) {
      dispatch(togglePlay());
    } else {
      dispatch(playSong({ song: songs[0], queue: songs }));
    }
  };

  const handlePlaySong = (song: Song) => {
    if (currentSongId === song._id) {
      dispatch(togglePlay());
    } else {
      dispatch(playSong({ song, queue: songs }));
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 size={28} className="animate-spin text-primary-400" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="px-4 py-6 max-w-7xl mx-auto">
        <div className="px-4 py-6 rounded-xl bg-surface-100 border border-white/5 text-center">
          <p className="text-gray-400 text-sm">Couldn't load your liked songs.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 py-6 max-w-7xl mx-auto animate-fade-in-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-6 mb-8">
        <div className="w-48 h-48 rounded-xl overflow-hidden shadow-card shrink-0 mx-auto sm:mx-0 flex items-center justify-center bg-gradient-to-br from-primary-500 to-primary-700">
          <Heart size={64} className="text-white" fill="currentColor" />
        </div>
        <div className="flex flex-col justify-end gap-3 flex-1 min-w-0 text-center sm:text-left">
          <span className="text-xs font-medium uppercase tracking-wider text-gray-400">Playlist</span>
          <h1 className="text-3xl sm:text-5xl font-display font-bold text-white tracking-tight">Liked Songs</h1>
          <p className="text-sm text-gray-400">{songs.length} {songs.length === 1 ? 'song' : 'songs'}</p>
          <div className="flex items-center justify-center sm:justify-start gap-2 mt-2">
            <button
              onClick={handlePlayAll}
              disabled={songs.length === 0}
              className="flex items-center justify-center w-12 h-12 rounded-full bg-primary-500 text-white shadow-glow hover:scale-105 active:scale-95 transition-transform disabled:opacity-40 disabled:pointer-events-none"
            >
              {isPlaylistPlaying ? <Pause size={22} fill="currentColor" /> : <Play size={22} className="ml-0.5" fill="currentColor" />}
            </button>
          </div>
        </div>
      </div>

      {/* Songs list */}
      {songs.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Music2 size={40} className="text-gray-600 mb-4" />
          <p className="text-gray-400 text-sm mb-1">You haven't liked any songs yet.</p>
          <p className="text-gray-500 text-xs">Tap the heart icon on any song to add it here.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
          {songs.map((song) => (
            <MusicCard
              key={song._id}
              type="song"
              data={song}
              onPlay={() => handlePlaySong(song)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
