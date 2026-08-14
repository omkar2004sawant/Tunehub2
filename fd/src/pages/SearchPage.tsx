import { Search as SearchIcon, X, Music, Disc3, Loader2 } from 'lucide-react';
import { useEffect, useRef, useState, useCallback } from 'react';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { closeSearch } from '@/features/ui/uiSlice';
import { playSong } from '@/features/player/playerSlice';
import { songsApi } from '@/features/music/musicService';
import { MusicCard } from '@/components/ui/MusicCard';
import { cn } from '@/utils/cn';
import { formatCount } from '@/utils/format';
import type { Song, Album } from '@/types';

export function SearchPage() {
  const dispatch = useAppDispatch();
  const isOpen = useAppSelector((s) => s.ui.searchOpen);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<{ songs: Song[]; albums: Album[] }>({ songs: [], albums: [] });
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
    if (!isOpen) {
      setQuery('');
      setResults({ songs: [], albums: [] });
    }
  }, [isOpen]);

  const performSearch = useCallback(async (q: string) => {
    if (q.trim().length < 1) {
      setResults({ songs: [], albums: [] });
      return;
    }
    setLoading(true);
    try {
      const data = await songsApi.search(q);
      setResults(data);
    } catch {
      setResults({ songs: [], albums: [] });
    } finally {
      setLoading(false);
    }
  }, []);

  const handleInputChange = (value: string) => {
    setQuery(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => performSearch(value), 350);
  };

  const handlePlay = (song: Song) => {
    dispatch(playSong({ song, queue: results.songs }));
  };

  if (!isOpen) {
    return (
      <div className="px-4 py-6 max-w-7xl mx-auto animate-fade-in">
        <h1 className="text-2xl font-display font-bold text-white mb-2">Search</h1>
        <p className="text-gray-400">Use the search bar above to find songs, artists, and albums.</p>
      </div>
    );
  }

  const hasResults = results.songs.length > 0 || results.albums.length > 0;

  return (
    <div className="fixed inset-0 z-50 bg-surface-0/90 backdrop-blur-xl animate-fade-in overflow-y-auto">
      <div className="max-w-3xl mx-auto pt-20 px-4 pb-20">
        {/* Search input */}
        <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-surface-100 border border-white/10 shadow-card">
          <SearchIcon size={22} className="text-primary-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => handleInputChange(e.target.value)}
            placeholder="Search for songs, artists, albums..."
            className="flex-1 bg-transparent text-white text-lg placeholder-gray-500 outline-none"
          />
          {loading && <Loader2 size={20} className="animate-spin text-gray-400" />}
          <button
            onClick={() => dispatch(closeSearch())}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-all"
          >
            <X size={20} />
          </button>
        </div>

        {/* Genre chips when no query */}
        {!query && (
          <div className="mt-4 flex flex-wrap gap-2">
            {['Bollywood', 'Pop', 'Rock', 'Hip-Hop', 'Electronic', 'Classical', 'Jazz', 'R&B'].map(
              (genre) => (
                <button
                  key={genre}
                  onClick={() => {
                    setQuery(genre);
                    performSearch(genre);
                  }}
                  className="px-3 py-1.5 rounded-full text-sm bg-surface-100 text-gray-300 hover:bg-surface-200 hover:text-white transition-all"
                >
                  {genre}
                </button>
              )
            )}
          </div>
        )}

        {/* Results */}
        {query && !loading && !hasResults && (
          <div className="mt-8 text-center text-gray-500">
            <SearchIcon size={32} className="mx-auto mb-3 opacity-40" />
            <p className="text-sm">No results found for "{query}"</p>
          </div>
        )}

        {hasResults && (
          <div className="mt-6 space-y-8">
            {/* Songs */}
            {results.songs.length > 0 && (
              <section>
                <h2 className="text-lg font-display font-bold text-white mb-3 flex items-center gap-2">
                  <Music size={18} className="text-primary-400" />
                  Songs
                </h2>
                <div className="space-y-1">
                  {results.songs.slice(0, 5).map((song) => (
                    <button
                      key={song._id}
                      onClick={() => handlePlay(song)}
                      className="flex items-center gap-3 w-full p-2 rounded-lg hover:bg-white/5 transition-all group text-left"
                    >
                      <img
                        src={song.coverImage}
                        alt={song.title}
                        className="w-12 h-12 rounded-md object-cover flex-shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-white truncate group-hover:text-primary-400 transition-colors">
                          {song.title}
                        </p>
                        <p className="text-xs text-gray-400 truncate">{song.artist}</p>
                      </div>
                      <span className="text-xs text-gray-500 hidden sm:block">
                        {formatCount(song.plays)} plays
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Albums */}
            {results.albums.length > 0 && (
              <section>
                <h2 className="text-lg font-display font-bold text-white mb-3 flex items-center gap-2">
                  <Disc3 size={18} className="text-primary-400" />
                  Albums
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                  {results.albums.slice(0, 6).map((album) => (
                    <MusicCard
                      key={album._id}
                      type="album"
                      data={album}
                      onPlay={() => {
                        if (album.songs.length > 0) {
                          dispatch(playSong({ song: album.songs[0], queue: album.songs }));
                        }
                      }}
                    />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
