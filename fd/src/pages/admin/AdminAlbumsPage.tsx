import { useState, useEffect, useRef } from 'react';
import {
  Plus,
  Disc3,
  Upload,
  Trash2,
  Edit3,
  Star,
  StarOff,
  Loader2,
  X,
  Search,
  Music2,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';
import { formatCount } from '@/utils/format';
import { adminAlbumsApi } from '@/features/music/musicService';
import type { Album } from '@/types';

export function AdminAlbumsPage() {
  const [albums, setAlbums] = useState<Album[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingAlbum, setEditingAlbum] = useState<Album | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchAlbums = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminAlbumsApi.list({ page, q: searchQuery || undefined, limit: 20 });
      setAlbums(data.albums);
      setTotalPages(data.pagination.pages);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlbums();
  }, [page]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchAlbums();
  };

  const handleFeatureToggle = async (album: Album) => {
    setActionLoading(album._id);
    try {
      const updated = album.isFeatured
        ? await adminAlbumsApi.unfeature(album._id)
        : await adminAlbumsApi.feature(album._id);
      setAlbums((prev) => prev.map((a) => (a._id === album._id ? updated : a)));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (album: Album) => {
    if (!confirm(`Delete album "${album.title}"? Songs will be unlinked but not deleted.`)) return;
    setActionLoading(album._id);
    try {
      await adminAlbumsApi.delete(album._id);
      setAlbums((prev) => prev.filter((a) => a._id !== album._id));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleEdit = (album: Album) => {
    setEditingAlbum(album);
    setShowModal(true);
  };

  const handleModalClose = () => {
    setShowModal(false);
    setEditingAlbum(null);
    fetchAlbums();
  };

  return (
    <div className="px-4 py-6 max-w-7xl mx-auto animate-fade-in-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-display font-bold text-white tracking-tight">Album Management</h1>
          <p className="text-sm text-gray-400 mt-1">Create, edit, and feature albums</p>
        </div>
        <Button onClick={() => setShowModal(true)}>
          <Plus size={18} />
          New Album
        </Button>
      </div>

      {error && (
        <div className="mb-4 px-4 py-3 rounded-lg bg-error-500/10 border border-error-500/20 text-error-300 text-sm">
          {error}
        </div>
      )}

      {/* Search */}
      <form onSubmit={handleSearch} className="mb-6 relative max-w-md">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search albums..."
          className="w-full h-10 pl-10 pr-4 rounded-lg bg-surface-100 border border-white/5 text-white placeholder-gray-500 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-colors outline-none text-sm"
        />
      </form>

      {/* Albums grid */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={28} className="animate-spin text-primary-400" />
        </div>
      ) : albums.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-gray-500">
          <Disc3 size={40} className="mb-3 opacity-50" />
          <p className="text-sm">No albums found. Create your first album to get started.</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {albums.map((album) => (
              <div
                key={album._id}
                className="group relative p-3 rounded-xl bg-surface-100/60 border border-transparent hover:bg-surface-100 hover:border-white/5 hover:shadow-card-hover transition-all duration-300"
              >
                <div className="relative aspect-square w-full overflow-hidden rounded-lg mb-3">
                  <img
                    src={album.coverImage}
                    alt={album.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  {album.isFeatured && (
                    <div className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-warning-500/90 text-white text-xs font-medium flex items-center gap-1">
                      <Star size={10} fill="currentColor" />
                      Featured
                    </div>
                  )}
                </div>
                <h3 className="text-sm font-medium text-white truncate">{album.title}</h3>
                <p className="text-xs text-gray-400 truncate">{album.artist}</p>
                <p className="text-xs text-gray-500 mt-0.5">{album.songCount || 0} songs</p>

                {/* Action overlay */}
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity rounded-xl flex items-center justify-center gap-2">
                  <button
                    onClick={() => handleFeatureToggle(album)}
                    disabled={actionLoading === album._id}
                    className={cn(
                      'p-2.5 rounded-lg transition-all',
                      album.isFeatured
                        ? 'bg-warning-500/20 text-warning-400'
                        : 'bg-white/10 text-gray-300 hover:text-warning-400'
                    )}
                    title={album.isFeatured ? 'Unfeature' : 'Feature'}
                  >
                    {actionLoading === album._id ? (
                      <Loader2 size={18} className="animate-spin" />
                    ) : album.isFeatured ? (
                      <StarOff size={18} />
                    ) : (
                      <Star size={18} />
                    )}
                  </button>
                  <button
                    onClick={() => handleEdit(album)}
                    className="p-2.5 rounded-lg bg-white/10 text-gray-300 hover:text-white transition-all"
                    title="Edit"
                  >
                    <Edit3 size={18} />
                  </button>
                  <button
                    onClick={() => handleDelete(album)}
                    className="p-2.5 rounded-lg bg-white/10 text-gray-300 hover:text-error-400 transition-all"
                    title="Delete"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))}
          </div>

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
              <span className="text-sm text-gray-400 px-3">Page {page} of {totalPages}</span>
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

      {showModal && (
        <AlbumFormModal album={editingAlbum} onClose={handleModalClose} />
      )}
    </div>
  );
}

// ---- Album Create/Edit Modal ----

interface AlbumFormModalProps {
  album: Album | null;
  onClose: () => void;
}

function AlbumFormModal({ album, onClose }: AlbumFormModalProps) {
  const isEdit = !!album;
  const [title, setTitle] = useState(album?.title || '');
  const [artist, setArtist] = useState(album?.artist || '');
  const [releaseYear, setReleaseYear] = useState(
    album?.releaseYear?.toString() || new Date().getFullYear().toString()
  );
  const [genre, setGenre] = useState(album?.genre || '');
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState(album?.coverImage || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const handleCoverChange = (file: File | undefined) => {
    if (!file) return;
    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title || !artist || !releaseYear) {
      setError('Title, artist, and release year are required');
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
      formData.append('releaseYear', releaseYear);
      if (genre) formData.append('genre', genre);
      if (coverFile) formData.append('coverImage', coverFile);

      if (isEdit && album) {
        await adminAlbumsApi.update(album._id, formData);
      } else {
        await adminAlbumsApi.create(formData);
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
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-surface-50 border border-white/10 shadow-card-hover">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/5 sticky top-0 bg-surface-50 z-10">
          <h2 className="text-lg font-display font-bold text-white">
            {isEdit ? 'Edit Album' : 'Create New Album'}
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

          {/* Cover upload */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Cover Image {!isEdit && '*'}</label>
            <div
              onClick={() => coverInputRef.current?.click()}
              className="relative aspect-square w-full max-w-[200px] mx-auto rounded-xl bg-surface-100 border border-dashed border-white/10 hover:border-primary-500/50 transition-all cursor-pointer overflow-hidden group"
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
                  <Music2 size={28} className="mb-2" />
                  <span className="text-xs">Click to upload cover</span>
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

          {/* Title + Artist */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Title *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Album title"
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

          {/* Year + Genre */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Release Year *</label>
              <input
                type="number"
                required
                value={releaseYear}
                onChange={(e) => setReleaseYear(e.target.value)}
                min="1900"
                max={new Date().getFullYear() + 1}
                className="w-full h-10 px-3 rounded-lg bg-surface-100 border border-white/5 text-white placeholder-gray-500 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-colors outline-none text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Genre</label>
              <input
                type="text"
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                placeholder="e.g. Pop, Rock"
                className="w-full h-10 px-3 rounded-lg bg-surface-100 border border-white/5 text-white placeholder-gray-500 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-colors outline-none text-sm"
              />
            </div>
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
                  {isEdit ? 'Saving...' : 'Creating...'}
                </>
              ) : (
                <>
                  <Upload size={18} />
                  {isEdit ? 'Save Changes' : 'Create Album'}
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
