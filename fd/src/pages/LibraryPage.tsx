import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Library, Loader2, ListMusic, Heart, Disc3, Play } from 'lucide-react';
import { useAppDispatch } from '@/app/hooks';
import { playSong } from '@/features/player/playerSlice';
import { playlistsApi, songsApi, albumsApi } from '@/features/music/musicService';
import { cn } from '@/utils/cn';
import type { Playlist, Song, Album } from '@/types';

export function LibraryPage() {
  const dispatch = useAppDispatch();
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [likedSongs, setLikedSongs] = useState<Song[]>([]);
  const [featuredAlbums, setFeaturedAlbums] = useState<Album[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [pls, liked, albums] = await Promise.all([
        playlistsApi.mine().catch(() => [] as Playlist[]),
        songsApi.likedSongs().catch(() => [] as Song[]),
        albumsApi.featured().catch(() => [] as Album[]),
      ]);
      setPlaylists(pls);
      setLikedSongs(liked);
      setFeaturedAlbums(albums);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 size={28} className="animate-spin text-primary-400" />
      </div>
    );
  }

  const hasContent = playlists.length > 0 || likedSongs.length > 0 || featuredAlbums.length > 0;

  return (
    <div className="px-4 py-6 max-w-7xl mx-auto animate-fade-in-up">
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold text-white tracking-tight mb-1">Your Library</h1>
        <p className="text-sm text-gray-400">Your playlists, liked songs, and albums — all in one place.</p>
      </div>

      {!hasContent ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Library size={40} className="text-gray-600 mb-4" />
          <p className="text-gray-400 text-sm mb-1">Your library is empty.</p>
          <p className="text-gray-500 text-xs">Create playlists, like songs, and explore albums to fill it up.</p>
        </div>
      ) : (
        <div className="space-y-10">
          {/* Playlists */}
          {playlists.length > 0 && (
            <section>
              <div className="flex items-center gap-2 mb-4">
                <ListMusic size={18} className="text-primary-400" />
                <h2 className="text-lg font-display font-bold text-white">Your Playlists</h2>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                {playlists.map((pl) => (
                  <Link
                    key={pl._id}
                    to={`/playlists/${pl._id}`}
                    className="group flex flex-col gap-3 p-3 rounded-xl bg-surface-100/60 border border-transparent hover:bg-surface-100 hover:border-white/5 hover:shadow-card-hover transition-all duration-300"
                  >
                    <div className="relative aspect-square w-full overflow-hidden rounded-lg">
                      {pl.coverImage ? (
                        <img src={pl.coverImage} alt={pl.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-surface-200 to-surface-300">
                          <ListMusic size={32} className="text-gray-500" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 px-1">
                      <h3 className="text-sm font-medium text-white truncate group-hover:text-primary-400 transition-colors">{pl.name}</h3>
                      <p className="text-xs text-gray-400">{pl.songCount ?? 0} songs</p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Liked Songs */}
          {likedSongs.length > 0 && (
            <section>
              <div className="flex items-center gap-2 mb-4">
                <Heart size={18} className="text-primary-400" fill="currentColor" />
                <h2 className="text-lg font-display font-bold text-white">Liked Songs</h2>
                <Link to="/liked" className="ml-auto text-xs text-gray-400 hover:text-primary-400 transition-colors">Show all</Link>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
                {likedSongs.slice(0, 6).map((song) => (
                  <div
                    key={song._id}
                    className="group relative flex flex-col gap-3 p-3 rounded-xl bg-surface-100/60 border border-transparent hover:bg-surface-100 hover:border-white/5 transition-all duration-300 cursor-pointer"
                    onClick={() => dispatch(playSong({ song, queue: likedSongs }))}
                  >
                    <div className="relative aspect-square w-full overflow-hidden rounded-lg">
                      <img src={song.coverImage} alt={song.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" />
                      <button className={cn(
                        'absolute bottom-2 right-2 flex items-center justify-center w-11 h-11 rounded-full',
                        'bg-primary-500 text-white shadow-glow transition-all duration-300',
                        'opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0',
                        'hover:scale-110 active:scale-95'
                      )}>
                        <Play size={18} className="ml-0.5" fill="currentColor" />
                      </button>
                    </div>
                    <div className="min-w-0 px-1">
                      <h3 className="text-sm font-medium text-white truncate">{song.title}</h3>
                      <p className="text-xs text-gray-400 truncate">{song.artist}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Featured Albums */}
          {featuredAlbums.length > 0 && (
            <section>
              <div className="flex items-center gap-2 mb-4">
                <Disc3 size={18} className="text-primary-400" />
                <h2 className="text-lg font-display font-bold text-white">Featured Albums</h2>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
                {featuredAlbums.map((album) => (
                  <div
                    key={album._id}
                    className="group flex flex-col gap-3 p-3 rounded-xl bg-surface-100/60 border border-transparent hover:bg-surface-100 hover:border-white/5 transition-all duration-300 cursor-pointer"
                    onClick={() => {
                      if (album.songs.length > 0) {
                        dispatch(playSong({ song: album.songs[0], queue: album.songs }));
                      }
                    }}
                  >
                    <div className="relative aspect-square w-full overflow-hidden rounded-lg">
                      <img src={album.coverImage} alt={album.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" />
                      <button className={cn(
                        'absolute bottom-2 right-2 flex items-center justify-center w-11 h-11 rounded-full',
                        'bg-primary-500 text-white shadow-glow transition-all duration-300',
                        'opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0',
                        'hover:scale-110 active:scale-95'
                      )}>
                        <Play size={18} className="ml-0.5" fill="currentColor" />
                      </button>
                    </div>
                    <div className="min-w-0 px-1">
                      <h3 className="text-sm font-medium text-white truncate">{album.title}</h3>
                      <p className="text-xs text-gray-400 truncate">{album.artist}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
