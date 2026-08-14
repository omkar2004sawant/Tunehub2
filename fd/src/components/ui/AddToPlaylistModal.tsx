import { useState } from 'react';
import { X, Check, Loader2, ListMusic } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';
import { playlistsApi } from '@/features/music/musicService';
import type { Playlist } from '@/types';

interface AddToPlaylistModalProps {
  open: boolean;
  onClose: () => void;
  songId: string;
  playlists: Playlist[];
}

export function AddToPlaylistModal({ open, onClose, songId, playlists }: AddToPlaylistModalProps) {
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [addedId, setAddedId] = useState<string | null>(null);

  if (!open) return null;

  const handleAdd = async (playlistId: string) => {
    setLoadingId(playlistId);
    try {
      await playlistsApi.addSong(playlistId, songId);
      setAddedId(playlistId);
      setTimeout(() => setAddedId(null), 1500);
    } catch {
      // ignore — user can retry
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />

      <div className="relative w-full max-w-md rounded-2xl bg-surface-100 border border-white/10 shadow-2xl p-6 animate-fade-in-up">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-primary-500/10 text-primary-400">
              <ListMusic size={18} />
            </div>
            <h2 className="text-lg font-display font-bold text-white">Add to Playlist</h2>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-colors">
            <X size={18} />
          </button>
        </div>

        {playlists.length === 0 ? (
          <div className="py-8 text-center">
            <ListMusic size={32} className="mx-auto text-gray-600 mb-3" />
            <p className="text-sm text-gray-400">You don't have any playlists yet.</p>
            <p className="text-xs text-gray-500 mt-1">Create one from the Playlists page.</p>
          </div>
        ) : (
          <div className="space-y-1.5 max-h-80 overflow-y-auto">
            {playlists.map((pl) => (
              <button
                key={pl._id}
                onClick={() => handleAdd(pl._id)}
                disabled={loadingId === pl._id}
                className={cn(
                  'flex items-center gap-3 w-full p-3 rounded-lg text-left transition-all',
                  'hover:bg-white/5 disabled:opacity-60',
                  addedId === pl._id && 'bg-success-500/10'
                )}
              >
                <div className="flex items-center justify-center w-10 h-10 rounded-md bg-surface-200 text-gray-500 shrink-0 overflow-hidden">
                  {pl.coverImage ? (
                    <img src={pl.coverImage} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <ListMusic size={18} />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-white truncate">{pl.name}</p>
                  <p className="text-xs text-gray-500">{pl.songCount ?? 0} songs</p>
                </div>
                {addedId === pl._id ? (
                  <Check size={18} className="text-success-400 shrink-0" />
                ) : loadingId === pl._id ? (
                  <Loader2 size={18} className="animate-spin text-gray-400 shrink-0" />
                ) : (
                  <span className="text-xs text-primary-400 opacity-0 group-hover:opacity-100 shrink-0">Add</span>
                )}
              </button>
            ))}
          </div>
        )}

        <div className="flex justify-end pt-4 mt-2 border-t border-white/5">
          <Button variant="ghost" onClick={onClose}>Done</Button>
        </div>
      </div>
    </div>
  );
}
