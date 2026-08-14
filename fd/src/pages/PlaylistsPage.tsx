import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ListMusic, Plus, Trash2, Loader2, Globe, Lock, Music2 } from 'lucide-react';
import { useAppDispatch } from '@/app/hooks';
import { playSong } from '@/features/player/playerSlice';
import { Button } from '@/components/ui/Button';
import { CreatePlaylistModal } from '@/components/ui/CreatePlaylistModal';
import { playlistsApi } from '@/features/music/musicService';
import { cn } from '@/utils/cn';
import type { Playlist } from '@/types';

export function PlaylistsPage() {
  const dispatch = useAppDispatch();
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const fetchPlaylists = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const list = await playlistsApi.mine();
      setPlaylists(list);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPlaylists();
  }, [fetchPlaylists]);

  const handleDelete = async (id: string) => {
    try {
      await playlistsApi.delete(id);
      setPlaylists((prev) => prev.filter((p) => p._id !== id));
    } catch {
      // ignore
    }
    setDeleteId(null);
  };

  const handlePlayPlaylist = async (pl: Playlist) => {
    const detail = await playlistsApi.getById(pl._id);
    if (detail.songs && detail.songs.length > 0) {
      dispatch(playSong({ song: detail.songs[0], queue: detail.songs, source: 'playlist' }));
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
          <p className="text-gray-400 text-sm mb-2">Couldn't load your playlists.</p>
          <Button variant="outline" size="sm" onClick={fetchPlaylists}>Try again</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 py-6 max-w-7xl mx-auto animate-fade-in-up relative">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-display font-bold text-white tracking-tight">Your Playlists</h1>
          <p className="text-sm text-gray-400 mt-1">
            {playlists.length} {playlists.length === 1 ? 'playlist' : 'playlists'}
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus size={18} />
          Create Playlist
        </Button>
      </div>

      {playlists.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="flex items-center justify-center w-20 h-20 rounded-2xl bg-surface-100 mb-5">
            <ListMusic size={36} className="text-gray-600" />
          </div>
          <h2 className="text-lg font-display font-semibold text-white mb-2">No playlists yet</h2>
          <p className="text-sm text-gray-400 max-w-sm mb-6">
            Create your first playlist to organize your favorite songs and share them with friends.
          </p>
          <Button onClick={() => setCreateOpen(true)}>
            <Plus size={18} />
            Create Your First Playlist
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {playlists.map((pl) => (
            <div
              key={pl._id}
              className="group relative flex flex-col gap-3 p-3 rounded-xl bg-surface-100/60 border border-transparent transition-all duration-300 ease-smooth hover:bg-surface-100 hover:border-white/5 hover:shadow-card-hover"
            >
              <Link to={`/playlists/${pl._id}`} className="relative aspect-square w-full overflow-hidden rounded-lg">
                {pl.coverImage ? (
                  <img
                    src={pl.coverImage}
                    alt={pl.name}
                    className="w-full h-full object-cover transition-transform duration-500 ease-smooth group-hover:scale-105"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-surface-200 to-surface-300">
                    <ListMusic size={32} className="text-gray-500" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    handlePlayPlaylist(pl);
                  }}
                  className={cn(
                    'absolute bottom-2 right-2 flex items-center justify-center w-11 h-11 rounded-full',
                    'bg-primary-500 text-white shadow-glow transition-all duration-300 ease-bounce',
                    'opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0',
                    'hover:scale-110 active:scale-95'
                  )}
                >
                  <Music2 size={18} className="ml-0.5" fill="currentColor" />
                </button>
              </Link>

              <div className="flex flex-col gap-0.5 min-w-0 px-1">
                <Link to={`/playlists/${pl._id}`}>
                  <h3 className="text-sm font-medium text-white truncate group-hover:text-primary-400 transition-colors">
                    {pl.name}
                  </h3>
                </Link>
                <div className="flex items-center gap-1.5">
                  <p className="text-xs text-gray-400 truncate">
                    {pl.songCount ?? 0} songs
                  </p>
                  {pl.isPublic ? (
                    <Globe size={11} className="text-gray-500" />
                  ) : (
                    <Lock size={11} className="text-gray-500" />
                  )}
                </div>
              </div>

              {/* Delete button */}
              <button
                onClick={(e) => {
                  e.preventDefault();
                  setDeleteId(pl._id);
                }}
                className="absolute top-3 right-3 p-1.5 rounded-md text-gray-400 opacity-0 group-hover:opacity-100 hover:text-error-400 hover:bg-error-500/10 transition-all duration-200"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      <CreatePlaylistModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={fetchPlaylists}
      />

      {/* Delete confirmation */}
      {deleteId && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setDeleteId(null)} />
          <div className="relative w-full max-w-sm rounded-2xl bg-surface-100 border border-white/10 shadow-2xl p-6">
            <h2 className="text-lg font-display font-bold text-white mb-2">Delete playlist?</h2>
            <p className="text-sm text-gray-400 mb-6">This action cannot be undone. The playlist and its songs will be removed.</p>
            <div className="flex items-center justify-end gap-3">
              <Button variant="ghost" onClick={() => setDeleteId(null)}>Cancel</Button>
              <Button variant="danger" onClick={() => handleDelete(deleteId)}>
                <Trash2 size={16} />
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
