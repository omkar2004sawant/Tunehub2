import { useEffect, useState, useCallback } from 'react';
import { Factory as History, Loader as Loader2, Play, Clock } from 'lucide-react';
import { useAppDispatch } from '@/app/hooks';
import { playSong } from '@/features/player/playerSlice';
import { songsApi } from '@/features/music/musicService';
import { formatDuration, formatRelativeTime } from '@/utils/format';
import type { Song } from '@/types';

type HistoryEntry = {
  _id: string;
  song: Song;
  playedAt: string;
  source: string;
  listenedDuration: number;
  completionPercentage: number;
};

export function HistoryPage() {
  const dispatch = useAppDispatch();
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const data = await songsApi.history({ limit: 50 });
      setHistory(data.history);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const handlePlay = (song: Song) => {
    dispatch(playSong({ song, queue: history.map((h) => h.song) }));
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
          <p className="text-gray-400 text-sm">Couldn't load your listening history.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 py-6 max-w-7xl mx-auto animate-fade-in-up">
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold text-white tracking-tight mb-1">Recently Played</h1>
        <p className="text-sm text-gray-400">Your complete listening history.</p>
      </div>

      {history.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <History size={40} className="text-gray-600 mb-4" />
          <p className="text-gray-400 text-sm mb-1">No listening history yet.</p>
          <p className="text-gray-500 text-xs">Start playing songs to build your history.</p>
        </div>
      ) : (
        <div className="rounded-xl overflow-hidden bg-surface-100/60 border border-white/5">
          <div className="grid grid-cols-[40px_1fr_120px_80px] gap-3 px-4 py-2 text-2xs font-semibold uppercase tracking-wider text-gray-500 border-b border-white/5">
            <span>#</span>
            <span>Title</span>
            <span className="hidden sm:block">Played</span>
            <span className="text-right">Duration</span>
          </div>
          <div className="divide-y divide-white/5">
            {history.map((entry, index) => (
              <div
                key={entry._id}
                className="group grid grid-cols-[40px_1fr_120px_80px] gap-3 px-4 py-2.5 items-center hover:bg-white/5 transition-colors"
              >
                <div className="flex items-center justify-center w-8">
                  <button
                    onClick={() => handlePlay(entry.song)}
                    className="relative w-6 flex items-center justify-center"
                  >
                    <span className="text-sm text-gray-500 group-hover:hidden">{index + 1}</span>
                    <Play size={14} className="hidden group-hover:block text-white" fill="currentColor" />
                  </button>
                </div>
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={entry.song.coverImage}
                    alt={entry.song.title}
                    className="w-10 h-10 rounded-md object-cover shrink-0"
                    loading="lazy"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">{entry.song.title}</p>
                    <p className="text-xs text-gray-400 truncate">{entry.song.artist}</p>
                  </div>
                </div>
                <div className="hidden sm:block min-w-0">
                  <p className="text-xs text-gray-500 truncate">{formatRelativeTime(entry.playedAt)}</p>
                </div>
                <div className="text-right">
                  <span className="text-xs text-gray-500 tabular-nums">{formatDuration(entry.song.duration)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
