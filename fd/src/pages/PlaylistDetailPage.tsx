import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Play,
  Pause,
  ListMusic,
  Trash2,
  MoreVertical,
  Globe,
  Lock,
  Loader2,
  Link2,
  Check,
  Plus,
  GripVertical,
  Pencil,
  X,
  Music2,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { playSong, togglePlay } from '@/features/player/playerSlice';
import { Button } from '@/components/ui/Button';
import { playlistsApi, songsApi } from '@/features/music/musicService';
import { formatDuration, cn } from '@/utils/format';
import type { Playlist, Song } from '@/types';

export function PlaylistDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { currentSong, isPlaying } = useAppSelector((s) => s.player);
  const user = useAppSelector((s) => s.auth.user);

  const [playlist, setPlaylist] = useState<Playlist | null>(null);
  const [songs, setSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [menuOpenFor, setMenuOpenFor] = useState<string | null>(null);
  const [shareCopied, setShareCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editPublic, setEditPublic] = useState(false);
  const [addSongOpen, setAddSongOpen] = useState(false);
  const [browseSongs, setBrowseSongs] = useState<Song[]>([]);
  const [reordering, setReordering] = useState(false);

  const fetchPlaylist = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(false);
    try {
      const pl = await playlistsApi.getById(id);
      setPlaylist(pl);
      setSongs(pl.songs || []);
      setEditName(pl.name);
      setEditDesc(pl.description || '');
      setEditPublic(pl.isPublic);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchPlaylist();
  }, [fetchPlaylist]);

  useEffect(() => {
    songsApi.browse({ limit: 100 }).then((res) => setBrowseSongs(res.songs)).catch(() => {});
  }, []);

  // Close menus when clicking outside
  useEffect(() => {
    if (!menuOpenFor) return;
    const handler = () => setMenuOpenFor(null);
    window.addEventListener('click', handler);
    return () => window.removeEventListener('click', handler);
  }, [menuOpenFor]);

  const isOwner =
    playlist && user && (typeof playlist.owner === 'object' ? playlist.owner._id : playlist.owner) === user.id;

  const currentSongId = currentSong?._id;
  const isPlaylistPlaying = songs.length > 0 && currentSongId && songs.some((s) => s._id === currentSongId) && isPlaying;

  const handlePlayAll = () => {
    if (songs.length === 0) return;
    if (isPlaylistPlaying) {
      dispatch(togglePlay());
    } else {
      dispatch(playSong({ song: songs[0], queue: songs, source: 'playlist' }));
    }
  };

  const handlePlaySong = (song: Song) => {
    if (currentSongId === song._id) {
      dispatch(togglePlay());
    } else {
      dispatch(playSong({ song, queue: songs, source: 'playlist' }));
    }
  };

  const handleRemoveSong = async (songId: string) => {
    try {
      await playlistsApi.removeSong(id!, songId);
      setSongs((prev) => prev.filter((s) => s._id !== songId));
      setPlaylist((prev) => prev ? { ...prev, songCount: (prev.songCount ?? 0) - 1 } : prev);
    } catch {
      // ignore
    }
    setMenuOpenFor(null);
  };

  const handleReorder = async (from: number, to: number) => {
    if (from === to) return;
    setReordering(true);
    // Optimistic update
    const newSongs = [...songs];
    const [moved] = newSongs.splice(from, 1);
    newSongs.splice(to, 0, moved);
    setSongs(newSongs);
    try {
      await playlistsApi.reorder(id!, from, to);
    } catch {
      // Revert on failure
      fetchPlaylist();
    } finally {
      setReordering(false);
    }
  };

  const handleShare = async () => {
    if (!playlist) return;
    try {
      const shareId = await playlistsApi.share(playlist._id);
      const url = `${window.location.origin}/playlists/${playlist._id}`;
      await navigator.clipboard.writeText(url);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleSaveEdit = async () => {
    try {
      const updated = await playlistsApi.update(id!, {
        name: editName.trim(),
        description: editDesc.trim(),
        isPublic: editPublic,
      });
      setPlaylist(updated);
      setEditing(false);
    } catch {
      // ignore
    }
  };

  const handleDeletePlaylist = async () => {
    try {
      await playlistsApi.delete(id!);
      navigate('/playlists');
    } catch {
      // ignore
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 size={28} className="animate-spin text-primary-400" />
      </div>
    );
  }

  if (error || !playlist) {
    return (
      <div className="px-4 py-6 max-w-7xl mx-auto">
        <div className="px-4 py-6 rounded-xl bg-surface-100 border border-white/5 text-center">
          <p className="text-gray-400 text-sm mb-2">Playlist not found.</p>
          <Link to="/playlists">
            <Button variant="outline" size="sm">Back to Playlists</Button>
          </Link>
        </div>
      </div>
    );
  }

  const ownerName = typeof playlist.owner === 'object' ? playlist.owner.displayName || playlist.owner.username : 'Unknown';

  return (
    <div className="px-4 py-6 max-w-7xl mx-auto animate-fade-in-up">
      {/* Back link */}
      <Link
        to="/playlists"
        className="inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-white transition-colors mb-6"
      >
        <ArrowLeft size={16} />
        Back to Playlists
      </Link>

      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-6 mb-8">
        <div className="w-48 h-48 rounded-xl overflow-hidden shadow-card shrink-0 mx-auto sm:mx-0">
          {playlist.coverImage ? (
            <img src={playlist.coverImage} alt={playlist.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-surface-200 to-surface-300">
              <ListMusic size={48} className="text-gray-500" />
            </div>
          )}
        </div>

        <div className="flex flex-col justify-end gap-3 flex-1 min-w-0">
          <div className="flex items-center gap-2">
            {playlist.isPublic ? <Globe size={14} className="text-gray-400" /> : <Lock size={14} className="text-gray-400" />}
            <span className="text-xs font-medium uppercase tracking-wider text-gray-400">
              {playlist.isPublic ? 'Public Playlist' : 'Private Playlist'}
            </span>
          </div>

          {editing ? (
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              maxLength={100}
              className="text-3xl sm:text-5xl font-display font-bold text-white bg-transparent border-b border-white/10 focus:outline-none focus:border-primary-500 transition-colors"
              autoFocus
            />
          ) : (
            <h1 className="text-3xl sm:text-5xl font-display font-bold text-white tracking-tight">
              {playlist.name}
            </h1>
          )}

          {editing ? (
            <textarea
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              maxLength={500}
              rows={2}
              placeholder="Add a description..."
              className="text-sm text-gray-300 bg-surface-200 rounded-lg px-3 py-2 border border-white/5 focus:outline-none focus:border-primary-500/50 transition-colors resize-none"
            />
          ) : (
            playlist.description && (
              <p className="text-sm text-gray-400">{playlist.description}</p>
            )
          )}

          <div className="flex items-center gap-2 text-sm text-gray-400">
            <span className="font-medium text-white">{ownerName}</span>
            <span>•</span>
            <span>{songs.length} {songs.length === 1 ? 'song' : 'songs'}</span>
          </div>

          {/* Action bar */}
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            <Button onClick={handlePlayAll} disabled={songs.length === 0} size="md">
              {isPlaylistPlaying ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
              {isPlaylistPlaying ? 'Pause' : 'Play All'}
            </Button>

            {isOwner && (
              <Button variant="secondary" onClick={() => setAddSongOpen(true)}>
                <Plus size={18} />
                Add Songs
              </Button>
            )}

            <Button variant="ghost" onClick={handleShare} size="md">
              {shareCopied ? <Check size={18} className="text-success-400" /> : <Link2 size={18} />}
              {shareCopied ? 'Copied!' : 'Share'}
            </Button>

            {isOwner && (
              <>
                <Button variant="ghost" onClick={() => setEditing(!editing)} size="md">
                  {editing ? <X size={18} /> : <Pencil size={18} />}
                  {editing ? 'Cancel' : 'Edit'}
                </Button>

                {editing && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setEditPublic(!editPublic)}
                      className={cn(
                        'flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm transition-all',
                        editPublic
                          ? 'bg-primary-500/10 text-primary-400 border border-primary-500/30'
                          : 'bg-surface-200 text-gray-400 border border-white/5'
                      )}
                    >
                      {editPublic ? <Globe size={14} /> : <Lock size={14} />}
                      {editPublic ? 'Public' : 'Private'}
                    </button>
                    <Button size="sm" onClick={handleSaveEdit}>Save</Button>
                  </div>
                )}

                <Button variant="ghost" onClick={handleDeletePlaylist} size="md" className="text-error-400 hover:text-error-300">
                  <Trash2 size={18} />
                </Button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Songs list */}
      {songs.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Music2 size={40} className="text-gray-600 mb-4" />
          <p className="text-gray-400 text-sm mb-1">No songs in this playlist yet.</p>
          {isOwner && (
            <Button variant="outline" size="sm" onClick={() => setAddSongOpen(true)} className="mt-4">
              <Plus size={16} />
              Add Your First Song
            </Button>
          )}
        </div>
      ) : (
        <div className="rounded-xl overflow-hidden">
          {/* Column headers */}
          <div className="grid grid-cols-[40px_1fr_80px_40px] sm:grid-cols-[40px_1fr_120px_80px_40px] gap-3 px-4 py-2 text-2xs font-semibold uppercase tracking-wider text-gray-500 border-b border-white/5">
            <span>#</span>
            <span>Title</span>
            <span className="hidden sm:block">Album</span>
            <span className="text-right">
              <Plus size={14} className="inline" />
            </span>
            <span></span>
          </div>

          {/* Song rows */}
          <div className="divide-y divide-white/5">
            {songs.map((song, index) => {
              const isCurrent = currentSongId === song._id;
              const isPlayingThis = isCurrent && isPlaying;

              return (
                <div
                  key={song._id}
                  className={cn(
                    'group grid grid-cols-[40px_1fr_80px_40px] sm:grid-cols-[40px_1fr_120px_80px_40px] gap-3 px-4 py-2.5 items-center transition-colors',
                    isCurrent ? 'bg-white/5' : 'hover:bg-white/5'
                  )}
                >
                  {/* Index / play button */}
                  <div className="flex items-center justify-center w-8">
                    {isOwner && (
                      <button
                        onClick={() => {
                          if (index > 0) handleReorder(index, index - 1);
                        }}
                        disabled={index === 0 || reordering}
                        className="opacity-0 group-hover:opacity-100 text-gray-500 hover:text-white transition-all mr-1 disabled:opacity-30"
                        title="Move up"
                      >
                        <GripVertical size={14} />
                      </button>
                    )}
                    <button
                      onClick={() => handlePlaySong(song)}
                      className="relative w-6 flex items-center justify-center"
                    >
                      {isPlayingThis ? (
                        <Pause size={14} className="text-primary-400" fill="currentColor" />
                      ) : (
                        <>
                          <span className={cn('text-sm group-hover:hidden', isCurrent ? 'text-primary-400' : 'text-gray-500')}>
                            {index + 1}
                          </span>
                          <Play size={14} className="hidden group-hover:block text-white" fill="currentColor" />
                        </>
                      )}
                    </button>
                  </div>

                  {/* Title + artist */}
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={song.coverImage}
                      alt={song.title}
                      className="w-10 h-10 rounded-md object-cover shrink-0"
                      loading="lazy"
                    />
                    <div className="min-w-0">
                      <p className={cn('text-sm font-medium truncate', isCurrent ? 'text-primary-400' : 'text-white')}>
                        {song.title}
                      </p>
                      <p className="text-xs text-gray-400 truncate">{song.artist}</p>
                    </div>
                  </div>

                  {/* Album (hidden on mobile) */}
                  <div className="hidden sm:block min-w-0">
                    <p className="text-xs text-gray-400 truncate">{song.album}</p>
                  </div>

                  {/* Duration */}
                  <div className="text-right">
                    <span className="text-xs text-gray-500 tabular-nums">{formatDuration(song.duration)}</span>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-end relative">
                    {isOwner && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setMenuOpenFor(menuOpenFor === song._id ? null : song._id);
                        }}
                        className="p-1.5 rounded-md text-gray-400 opacity-0 group-hover:opacity-100 hover:text-white hover:bg-white/10 transition-all"
                      >
                        <MoreVertical size={16} />
                      </button>
                    )}

                    {menuOpenFor === song._id && (
                      <div className="absolute right-0 top-full mt-1 z-20 w-40 rounded-lg bg-surface-100 border border-white/10 shadow-xl py-1">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveSong(song._id);
                          }}
                          className="flex items-center gap-2 w-full px-3 py-2 text-sm text-error-400 hover:bg-error-500/10 transition-colors"
                        >
                          <Trash2 size={14} />
                          Remove song
                        </button>
                        {index > 0 && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleReorder(index, index - 1);
                              setMenuOpenFor(null);
                            }}
                            disabled={reordering}
                            className="flex items-center gap-2 w-full px-3 py-2 text-sm text-gray-300 hover:bg-white/5 transition-colors"
                          >
                            <ArrowLeft size={14} />
                            Move up
                          </button>
                        )}
                        {index < songs.length - 1 && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleReorder(index, index + 1);
                              setMenuOpenFor(null);
                            }}
                            disabled={reordering}
                            className="flex items-center gap-2 w-full px-3 py-2 text-sm text-gray-300 hover:bg-white/5 transition-colors"
                          >
                            <ArrowLeft size={14} className="rotate-180" />
                            Move down
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Browse songs panel for adding */}
      {addSongOpen && (
        <div className="fixed inset-0 z-[55] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setAddSongOpen(false)} />

          <div className="relative w-full max-w-2xl rounded-2xl bg-surface-100 border border-white/10 shadow-2xl p-6 animate-fade-in-up max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-display font-bold text-white">Add Songs to "{playlist.name}"</h2>
                <p className="text-xs text-gray-400 mt-0.5">Browse and add songs from TuneHub's library</p>
              </div>
              <button onClick={() => setAddSongOpen(false)} className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-colors">
                <X size={18} />
              </button>
            </div>

            <div className="overflow-y-auto space-y-1.5 flex-1 -mx-2 px-2">
              {browseSongs.map((song) => {
                const alreadyAdded = songs.some((s) => s._id === song._id);
                return (
                  <div
                    key={song._id}
                    className="group flex items-center gap-3 p-2.5 rounded-lg hover:bg-white/5 transition-colors"
                  >
                    <img src={song.coverImage} alt={song.title} className="w-10 h-10 rounded-md object-cover shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-white truncate">{song.title}</p>
                      <p className="text-xs text-gray-400 truncate">{song.artist}</p>
                    </div>
                    <span className="text-xs text-gray-500 tabular-nums hidden sm:block">{formatDuration(song.duration)}</span>
                    <button
                      onClick={async () => {
                        if (alreadyAdded) return;
                        await playlistsApi.addSong(id!, song._id);
                        setSongs((prev) => [...prev, song]);
                        setPlaylist((prev) => prev ? { ...prev, songCount: (prev.songCount ?? 0) + 1 } : prev);
                      }}
                      disabled={alreadyAdded}
                      className={cn(
                        'flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-all',
                        alreadyAdded
                          ? 'bg-success-500/10 text-success-400 cursor-default'
                          : 'bg-primary-500/10 text-primary-400 hover:bg-primary-500/20'
                      )}
                    >
                      {alreadyAdded ? <Check size={14} /> : <Plus size={14} />}
                      {alreadyAdded ? 'Added' : 'Add'}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end pt-4 mt-2 border-t border-white/5">
              <Button variant="ghost" onClick={() => setAddSongOpen(false)}>Done</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
