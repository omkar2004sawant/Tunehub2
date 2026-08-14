import { useState, useEffect, useRef } from 'react';
import {
  Plus,
  Music,
  Upload,
  Trash2,
  Edit3,
  Eye,
  EyeOff,
  Star,
  StarOff,
  Loader2,
  X,
  Search,
  Play,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';
import { formatCount, formatDuration } from '@/utils/format';
import { useAppDispatch } from '@/app/hooks';
import { playSong } from '@/features/player/playerSlice';
import { adminSongsApi } from '@/features/music/musicService';
import { songsApi } from '@/features/music/musicService';
import type { Song, SongStatus } from '@/types';

export function AdminSongsPage() {
  const dispatch = useAppDispatch();
  const [songs, setSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingSong, setEditingSong] = useState<Song | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchSongs = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminSongsApi.list({
        page,
        status: statusFilter,
        q: searchQuery || undefined,
        limit: 20,
      });
      setSongs(data.songs);
      setTotalPages(data.pagination.pages);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSongs();
  }, [page, statusFilter]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchSongs();
  };

  const handleStatusToggle = async (song: Song) => {
    setActionLoading(song._id);
    try {
      const newStatus: SongStatus = song.status === 'published' ? 'draft' : 'published';
      const updated = await adminSongsApi.setStatus(song._id, newStatus);
      setSongs((prev) => prev.map((s) => (s._id === song._id ? updated : s)));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleFeatureToggle = async (song: Song) => {
    setActionLoading(song._id);
    try {
      const updated = song.isFeatured
        ? await adminSongsApi.unfeature(song._id)
        : await adminSongsApi.feature(song._id);
      setSongs((prev) => prev.map((s) => (s._id === song._id ? updated : s)));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (song: Song) => {
    if (!confirm(`Delete "${song.title}"? This permanently removes the song and its files.`)) return;
    setActionLoading(song._id);
    try {
      await adminSongsApi.delete(song._id);
      setSongs((prev) => prev.filter((s) => s._id !== song._id));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleEdit = (song: Song) => {
    setEditingSong(song);
    setShowModal(true);
  };

  const handlePlay = (song: Song) => {
    if (song.status === 'published' && song.audioUrl) {
      dispatch(playSong({ song, queue: songs.filter((s) => s.status === 'published') }));
    }
  };

  const handleModalClose = () => {
    setShowModal(false);
    setEditingSong(null);
    fetchSongs();
  };

  return (
    <div className="px-4 py-6 max-w-7xl mx-auto animate-fade-in-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-display font-bold text-white tracking-tight">Song Management</h1>
          <p className="text-sm text-gray-400 mt-1">Upload, edit, publish, and feature songs</p>
        </div>
        <Button onClick={() => setShowModal(true)}>
          <Plus size={18} />
          Upload Song
        </Button>
      </div>

      {error && (
        <div className="mb-4 px-4 py-3 rounded-lg bg-error-500/10 border border-error-500/20 text-error-300 text-sm">
          {error}
        </div>
      )}

      {/* Filters bar */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <form onSubmit={handleSearch} className="flex-1 relative">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search songs..."
            className="w-full h-10 pl-10 pr-4 rounded-lg bg-surface-100 border border-white/5 text-white placeholder-gray-500 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-colors outline-none text-sm"
          />
        </form>
        <div className="flex gap-1 p-1 rounded-lg bg-surface-100">
          {['all', 'published', 'draft'].map((tab) => (
            <button
              key={tab}
              onClick={() => { setStatusFilter(tab); setPage(1); }}
              className={cn(
                'px-4 py-1.5 rounded-md text-sm font-medium capitalize transition-all',
                statusFilter === tab
                  ? 'bg-surface-300 text-white'
                  : 'text-gray-400 hover:text-white'
              )}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Songs table */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={28} className="animate-spin text-primary-400" />
        </div>
      ) : songs.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-gray-500">
          <Music size={40} className="mb-3 opacity-50" />
          <p className="text-sm">No songs found. Upload your first song to get started.</p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl bg-surface-100/60 border border-white/5">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/5 text-left">
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-500">#</th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-500">Title</th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-500 hidden md:table-cell">Genre</th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-500 hidden lg:table-cell">Plays</th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-500 hidden lg:table-cell">Likes</th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-500">Status</th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-500 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {songs.map((song, idx) => (
                  <tr
                    key={song._id}
                    className="border-b border-white/5 last:border-0 hover:bg-white/5 transition-colors group"
                  >
                    <td className="px-4 py-3 text-sm text-gray-500">
                      <button
                        onClick={() => handlePlay(song)}
                        className={cn(
                          'transition-opacity',
                          song.status === 'published' && song.audioUrl
                            ? 'opacity-0 group-hover:opacity-100 text-primary-400'
                            : 'opacity-30 cursor-not-allowed'
                        )}
                      >
                        <Play size={16} fill="currentColor" />
                      </button>
                      <span className="hidden group-hover:hidden">{idx + 1 + (page - 1) * 20}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={song.coverImage}
                          alt={song.title}
                          className="w-10 h-10 rounded-md object-cover flex-shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-white truncate">{song.title}</p>
                          <p className="text-xs text-gray-400 truncate">{song.artist}</p>
                        </div>
                        {song.isFeatured && (
                          <Star size={14} className="text-warning-400 fill-warning-400 flex-shrink-0" />
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-400 capitalize hidden md:table-cell">{song.genre}</td>
                    <td className="px-4 py-3 text-sm text-gray-400 hidden lg:table-cell">{formatCount(song.plays)}</td>
                    <td className="px-4 py-3 text-sm text-gray-400 hidden lg:table-cell">{formatCount(song.likes)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium',
                          song.status === 'published'
                            ? 'bg-success-500/10 text-success-400'
                            : 'bg-gray-500/10 text-gray-400'
                        )}
                      >
                        {song.status === 'published' ? <Eye size={12} /> : <EyeOff size={12} />}
                        {song.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => handleFeatureToggle(song)}
                          disabled={actionLoading === song._id}
                          className={cn(
                            'p-1.5 rounded-md transition-all',
                            song.isFeatured
                              ? 'text-warning-400 hover:bg-warning-500/10'
                              : 'text-gray-400 hover:text-warning-400 hover:bg-white/5'
                          )}
                          title={song.isFeatured ? 'Unfeature' : 'Feature'}
                        >
                          {actionLoading === song._id ? (
                            <Loader2 size={16} className="animate-spin" />
                          ) : song.isFeatured ? (
                            <StarOff size={16} />
                          ) : (
                            <Star size={16} />
                          )}
                        </button>
                        <button
                          onClick={() => handleStatusToggle(song)}
                          disabled={actionLoading === song._id}
                          className="p-1.5 rounded-md text-gray-400 hover:text-primary-400 hover:bg-white/5 transition-all"
                          title={song.status === 'published' ? 'Unpublish' : 'Publish'}
                        >
                          {song.status === 'published' ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                        <button
                          onClick={() => handleEdit(song)}
                          className="p-1.5 rounded-md text-gray-400 hover:text-white hover:bg-white/5 transition-all"
                          title="Edit"
                        >
                          <Edit3 size={16} />
                        </button>
                        <button
                          onClick={() => handleDelete(song)}
                          className="p-1.5 rounded-md text-gray-400 hover:text-error-400 hover:bg-white/5 transition-all"
                          title="Delete"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-6">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                Previous
              </Button>
              <span className="text-sm text-gray-400 px-3">
                Page {page} of {totalPages}
              </span>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}

      {/* Create/Edit modal */}
      {showModal && (
        <SongFormModal
          song={editingSong}
          onClose={handleModalClose}
        />
      )}
    </div>
  );
}

// ---- Song Create/Edit Modal ----

interface SongFormModalProps {
  song: Song | null;
  onClose: () => void;
}

function SongFormModal({ song, onClose }: SongFormModalProps) {
  const isEdit = !!song;
  const [title, setTitle] = useState(song?.title || '');
  const [artist, setArtist] = useState(song?.artist || '');
  const [album, setAlbum] = useState(song?.album || 'Single');
  const [genre, setGenre] = useState(song?.genre || '');
  const [duration, setDuration] = useState(song?.duration?.toString() || '');
  const [lyrics, setLyrics] = useState(song?.lyrics || '');
  const [status, setStatus] = useState<SongStatus>(song?.status || 'draft');
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState(song?.coverImage || '');
  const [genres, setGenres] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    songsApi.genres().then(setGenres).catch(() => {});
  }, []);

  const handleCoverChange = (file: File | undefined) => {
    if (!file) return;
    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
  };

  const handleAudioChange = (file: File | undefined) => {
    if (!file) return;
    setAudioFile(file);
    // Try to get duration from the file
    const audio = new Audio(URL.createObjectURL(file));
    audio.addEventListener('loadedmetadata', () => {
      setDuration(Math.round(audio.duration).toString());
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title || !artist || !genre) {
      setError('Title, artist, and genre are required');
      return;
    }

    if (!isEdit && !audioFile) {
      setError('Audio file is required');
      return;
    }

    if (!isEdit && !coverFile) {
      setError('Cover image is required');
      return;
    }

    setSaving(true);

    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('artist', artist);
      formData.append('album', album);
      formData.append('genre', genre);
      formData.append('lyrics', lyrics);
      formData.append('status', status);
      if (duration) formData.append('duration', duration);

      if (audioFile) formData.append('audio', audioFile);
      if (coverFile) formData.append('coverImage', coverFile);

      if (isEdit && song) {
        await adminSongsApi.update(song._id, formData);
      } else {
        await adminSongsApi.create(formData);
      }

      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-surface-50 border border-white/10 shadow-card-hover">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/5 sticky top-0 bg-surface-50 z-10">
          <h2 className="text-lg font-display font-bold text-white">
            {isEdit ? 'Edit Song' : 'Upload New Song'}
          </h2>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-all"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="px-4 py-3 rounded-lg bg-error-500/10 border border-error-500/20 text-error-300 text-sm">
              {error}
            </div>
          )}

          {/* Cover + Audio uploads */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Cover */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Cover Image</label>
              <div
                onClick={() => coverInputRef.current?.click()}
                className="relative aspect-square rounded-xl bg-surface-100 border border-dashed border-white/10 hover:border-primary-500/50 transition-all cursor-pointer overflow-hidden group"
              >
                {coverPreview ? (
                  <>
                    <img src={coverPreview} alt="Cover preview" className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <span className="text-white text-sm">Change image</span>
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-gray-500">
                    <Upload size={24} className="mb-2" />
                    <span className="text-xs">Click to upload</span>
                  </div>
                )}
                <input
                  ref={coverInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleCoverChange(e.target.files?.[0])}
                />
              </div>
            </div>

            {/* Audio */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Audio File {!isEdit && <span className="text-error-400">*</span>}
              </label>
              <div
                onClick={() => audioInputRef.current?.click()}
                className="relative aspect-square rounded-xl bg-surface-100 border border-dashed border-white/10 hover:border-primary-500/50 transition-all cursor-pointer overflow-hidden group flex flex-col items-center justify-center text-gray-500"
              >
                {audioFile ? (
                  <>
                    <Music size={32} className="text-primary-400 mb-2" />
                    <p className="text-xs text-white text-center px-4 truncate max-w-full">{audioFile.name}</p>
                    {duration && (
                      <p className="text-xs text-gray-400 mt-1">{formatDuration(parseInt(duration))}</p>
                    )}
                  </>
                ) : song?.audioUrl && isEdit ? (
                  <>
                    <Music size={32} className="text-gray-400 mb-2" />
                    <p className="text-xs text-gray-400">Current audio (click to replace)</p>
                  </>
                ) : (
                  <>
                    <Upload size={24} className="mb-2" />
                    <span className="text-xs">Click to upload</span>
                    <span className="text-2xs text-gray-600 mt-1">MP3, WAV, OGG, M4A</span>
                  </>
                )}
                <input
                  ref={audioInputRef}
                  type="file"
                  accept="audio/*"
                  className="hidden"
                  onChange={(e) => handleAudioChange(e.target.files?.[0])}
                />
              </div>
            </div>
          </div>

          {/* Title + Artist */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Title *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Song title"
                className="w-full h-10 px-3 rounded-lg bg-surface-100 border border-white/5 text-white placeholder-gray-500 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-colors outline-none text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Artist *</label>
              <input
                type="text"
                required
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                placeholder="Artist name"
                className="w-full h-10 px-3 rounded-lg bg-surface-100 border border-white/5 text-white placeholder-gray-500 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-colors outline-none text-sm"
              />
            </div>
          </div>

          {/* Album + Genre */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Album</label>
              <input
                type="text"
                value={album}
                onChange={(e) => setAlbum(e.target.value)}
                placeholder="Album name (or 'Single')"
                className="w-full h-10 px-3 rounded-lg bg-surface-100 border border-white/5 text-white placeholder-gray-500 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-colors outline-none text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Genre *</label>
              <input
                type="text"
                required
                list="genres-list"
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                placeholder="e.g. Pop, Rock, Bollywood"
                className="w-full h-10 px-3 rounded-lg bg-surface-100 border border-white/5 text-white placeholder-gray-500 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-colors outline-none text-sm"
              />
              <datalist id="genres-list">
                {genres.map((g) => (
                  <option key={g} value={g} />
                ))}
              </datalist>
            </div>
          </div>

          {/* Duration + Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Duration (seconds)</label>
              <input
                type="number"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="Auto-detected from file"
                className="w-full h-10 px-3 rounded-lg bg-surface-100 border border-white/5 text-white placeholder-gray-500 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-colors outline-none text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Status</label>
              <div className="flex gap-1 p-1 rounded-lg bg-surface-100 h-10">
                {(['draft', 'published'] as SongStatus[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setStatus(s)}
                    className={cn(
                      'flex-1 rounded-md text-sm font-medium capitalize transition-all',
                      status === s
                        ? s === 'published'
                          ? 'bg-success-500/20 text-success-400'
                          : 'bg-surface-300 text-white'
                        : 'text-gray-400 hover:text-white'
                    )}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Lyrics */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">Lyrics (optional)</label>
            <textarea
              value={lyrics}
              onChange={(e) => setLyrics(e.target.value)}
              placeholder="Add lyrics..."
              rows={4}
              className="w-full px-3 py-2 rounded-lg bg-surface-100 border border-white/5 text-white placeholder-gray-500 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-colors outline-none text-sm resize-none"
            />
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  {isEdit ? 'Saving...' : 'Uploading...'}
                </>
              ) : (
                <>
                  <Upload size={18} />
                  {isEdit ? 'Save Changes' : 'Upload Song'}
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
