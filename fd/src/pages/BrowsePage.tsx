import { useState, useEffect, useCallback } from 'react';
import { Loader2, Music, Disc3 } from 'lucide-react';
import { MusicCard } from '@/components/ui/MusicCard';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { cn } from '@/utils/cn';
import { useAppDispatch } from '@/app/hooks';
import { playSong } from '@/features/player/playerSlice';
import { songsApi, albumsApi } from '@/features/music/musicService';
import type { Song, Album } from '@/types';

type Tab = 'songs' | 'albums';
type SortOption = 'newest' | 'trending' | 'popular' | 'oldest' | 'title';

export function BrowsePage() {
  const dispatch = useAppDispatch();
  const [tab, setTab] = useState<Tab>('songs');
  const [songs, setSongs] = useState<Song[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [genres, setGenres] = useState<string[]>([]);
  const [selectedGenre, setSelectedGenre] = useState('all');
  const [sort, setSort] = useState<SortOption>('newest');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (tab === 'songs') {
        const data = await songsApi.browse({
          genre: selectedGenre,
          sort: sort === 'popular' ? 'trending' : sort,
          limit: 24,
        });
        setSongs(data.songs);
      } else {
        const data = await albumsApi.browse({
          genre: selectedGenre,
          sort: sort === 'trending' || sort === 'popular' ? 'year' : sort,
          limit: 24,
        });
        setAlbums(data.albums);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [tab, selectedGenre, sort]);

  useEffect(() => {
    songsApi.genres().then(setGenres).catch(() => {});
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handlePlay = (song: Song) => {
    dispatch(playSong({ song, queue: songs }));
  };

  return (
    <div className="px-4 py-6 max-w-7xl mx-auto animate-fade-in-up">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-display font-bold text-white tracking-tight mb-1">Browse</h1>
        <p className="text-sm text-gray-400">Explore all songs and albums on TuneHub</p>
      </div>

      {/* Tab switcher */}
      <div className="flex items-center gap-2 mb-6">
        <div className="flex gap-1 p-1 rounded-lg bg-surface-100">
          <button
            onClick={() => setTab('songs')}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all',
              tab === 'songs' ? 'bg-surface-300 text-white' : 'text-gray-400 hover:text-white'
            )}
          >
            <Music size={16} />
            Songs
          </button>
          <button
            onClick={() => setTab('albums')}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all',
              tab === 'albums' ? 'bg-surface-300 text-white' : 'text-gray-400 hover:text-white'
            )}
          >
            <Disc3 size={16} />
            Albums
          </button>
        </div>
      </div>

      {/* Genre filter */}
      <div className="flex flex-wrap gap-2 mb-6">
        <button
          onClick={() => setSelectedGenre('all')}
          className={cn(
            'px-3 py-1.5 rounded-full text-sm capitalize transition-all',
            selectedGenre === 'all'
              ? 'bg-primary-500 text-white'
              : 'bg-surface-100 text-gray-300 hover:bg-surface-200 hover:text-white'
          )}
        >
          All Genres
        </button>
        {genres.map((g) => (
          <button
            key={g}
            onClick={() => setSelectedGenre(g)}
            className={cn(
              'px-3 py-1.5 rounded-full text-sm capitalize transition-all',
              selectedGenre === g
                ? 'bg-primary-500 text-white'
                : 'bg-surface-100 text-gray-300 hover:bg-surface-200 hover:text-white'
            )}
          >
            {g}
          </button>
        ))}
      </div>

      {/* Sort options */}
      <div className="flex items-center gap-2 mb-6">
        <span className="text-xs text-gray-500">Sort by:</span>
        {(['newest', 'trending', 'oldest', 'title'] as SortOption[]).map((s) => (
          <button
            key={s}
            onClick={() => setSort(s)}
            className={cn(
              'text-xs font-medium capitalize transition-all',
              sort === s ? 'text-primary-400' : 'text-gray-400 hover:text-white'
            )}
          >
            {s}
          </button>
        ))}
      </div>

      {error && (
        <div className="mb-4 px-4 py-3 rounded-lg bg-error-500/10 border border-error-500/20 text-error-300 text-sm">
          {error}
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={28} className="animate-spin text-primary-400" />
        </div>
      ) : tab === 'songs' ? (
        songs.length === 0 ? (
          <EmptyState icon={Music} message="No songs found. Try a different genre or check back later." />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
            {songs.map((song) => (
              <MusicCard
                key={song._id}
                type="song"
                data={song}
                onPlay={() => handlePlay(song)}
              />
            ))}
          </div>
        )
      ) : (
        albums.length === 0 ? (
          <EmptyState icon={Disc3} message="No albums found. Try a different genre or check back later." />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
            {albums.map((album) => (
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
        )
      )}
    </div>
  );
}

function EmptyState({ icon: Icon, message }: { icon: typeof Music; message: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-gray-500">
      <Icon size={40} className="mb-3 opacity-50" />
      <p className="text-sm">{message}</p>
    </div>
  );
}
