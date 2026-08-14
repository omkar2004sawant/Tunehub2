import { useState } from 'react';
import { X, ListMusic, Lock, Globe, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { playlistsApi } from '@/features/music/musicService';
import { cn } from '@/utils/cn';

interface CreatePlaylistModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}

export function CreatePlaylistModal({ open, onClose, onCreated }: CreatePlaylistModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setLoading(true);
    setError(null);

    try {
      await playlistsApi.create({ name: name.trim(), description: description.trim(), isPublic });
      setName('');
      setDescription('');
      setIsPublic(false);
      onCreated();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create playlist');
    } finally {
      setLoading(false);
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
            <h2 className="text-lg font-display font-bold text-white">Create Playlist</h2>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-colors">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5">Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="My Awesome Playlist"
              maxLength={100}
              autoFocus
              className="w-full h-11 px-4 rounded-lg bg-surface-200 border border-white/5 text-white placeholder:text-gray-500 text-sm focus:outline-none focus:border-primary-500/50 focus:ring-1 focus:ring-primary-500/50 transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5">Description (optional)</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What's this playlist about?"
              maxLength={500}
              rows={3}
              className="w-full px-4 py-3 rounded-lg bg-surface-200 border border-white/5 text-white placeholder:text-gray-500 text-sm focus:outline-none focus:border-primary-500/50 focus:ring-1 focus:ring-primary-500/50 transition-colors resize-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5">Visibility</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setIsPublic(false)}
                className={cn(
                  'flex items-center gap-2 px-4 py-3 rounded-lg border text-sm transition-all',
                  !isPublic
                    ? 'border-primary-500 bg-primary-500/10 text-white'
                    : 'border-white/5 bg-surface-200 text-gray-400 hover:text-white'
                )}
              >
                <Lock size={16} />
                Private
              </button>
              <button
                type="button"
                onClick={() => setIsPublic(true)}
                className={cn(
                  'flex items-center gap-2 px-4 py-3 rounded-lg border text-sm transition-all',
                  isPublic
                    ? 'border-primary-500 bg-primary-500/10 text-white'
                    : 'border-white/5 bg-surface-200 text-gray-400 hover:text-white'
                )}
              >
                <Globe size={16} />
                Public
              </button>
            </div>
          </div>

          {error && (
            <p className="text-sm text-error-400">{error}</p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button variant="ghost" type="button" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading || !name.trim()}>
              {loading ? <Loader2 size={16} className="animate-spin" /> : 'Create'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
