import { useEffect, useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import { useAppDispatch } from '@/app/hooks';
import { playSong } from '@/features/player/playerSlice';
import { MusicCard } from '@/components/ui/MusicCard';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { PlayButton } from '@/components/ui/PlayButton';
import { songsApi, albumsApi } from '@/features/music/musicService';
import { useAppSelector } from '@/app/hooks';
import type { Song, Album } from '@/types';

export function HomePage() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const [featured, setFeatured] = useState<Song[]>([]);
  const [trending, setTrending] = useState<Song[]>([]);
  const [newReleases, setNewReleases] = useState<Song[]>([]);
  const [featuredAlbums, setFeaturedAlbums] = useState<Album[]>([]);
  const [forYou, setForYou] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(false);
      try {
        const [f, t, n, a, fy] = await Promise.all([
          songsApi.featured(),
          songsApi.trending(),
          songsApi.newReleases(),
          albumsApi.featured(),
          songsApi.forYou().catch(() => [] as Song[]),
        ]);
        if (cancelled) return;
        setFeatured(f);
        setTrending(t);
        setNewReleases(n);
        setFeaturedAlbums(a);
        setForYou(fy);
      } catch {
        if (!cancelled) setError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const handlePlay = (song: Song, queue: Song[]) => {
    dispatch(playSong({ song, queue }));
  };

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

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
          <p className="text-gray-400 text-sm mb-2">Couldn't load music right now.</p>
          <p className="text-gray-500 text-xs">Make sure the backend server is running and has published songs.</p>
        </div>
      </div>
    );
  }

  const quickLinks = [
    { title: 'Liked Songs', desc: 'Your favorites', to: '/liked', img: null, gradient: 'from-primary-500 to-primary-700' },
    { title: 'Recently Played', desc: 'Jump back in', to: '/history', img: null, gradient: 'from-accent-500 to-accent-700' },
    { title: 'Your Playlists', desc: 'Curated by you', to: '/playlists', img: null, gradient: 'from-blue-500 to-blue-700' },
    { title: 'Listening Rooms', desc: 'Listen together', to: '/rooms', img: null, gradient: 'from-emerald-500 to-emerald-700' },
  ];

  return (
    <div className="px-4 py-6 max-w-7xl mx-auto animate-fade-in-up">
      {/* Hero greeting */}
      <div className="mb-8">
        <p className="text-sm text-primary-400 font-medium mb-1">{greeting}</p>
        <h1 className="text-3xl sm:text-4xl font-display font-bold text-white tracking-tight">
          Welcome to TuneHub
        </h1>
      </div>

      {/* Quick access grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 mb-10">
        {quickLinks.map((item) => (
          <div
            key={item.title}
            className="group flex items-center gap-3 p-2 rounded-lg bg-surface-100/60 hover:bg-surface-100 transition-all duration-200 cursor-pointer overflow-hidden"
          >
            <div className={item.img ? '' : `flex items-center justify-center w-12 h-12 rounded-md bg-gradient-to-br ${item.gradient}`}>
              {item.img ? (
                <img src={item.img} alt={item.title} className="w-12 h-12 rounded-md object-cover" />
              ) : null}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-white truncate">{item.title}</p>
              <p className="text-xs text-gray-400 truncate">{item.desc}</p>
            </div>
            <div className="opacity-0 group-hover:opacity-100 transition-all duration-200">
              <PlayButton size="sm" />
            </div>
          </div>
        ))}
      </div>

      {/* For You recommendations */}
      {forYou.length > 0 && (
        <section className="mb-10">
          <SectionHeader
            title="For You"
            subtitle="Personalized recommendations based on your listening"
            linkTo="/browse"
          />
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
            {forYou.map((song) => (
              <MusicCard
                key={song._id}
                type="song"
                data={song}
                onPlay={() => handlePlay(song, forYou)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Featured songs */}
      {featured.length > 0 && (
        <section className="mb-10">
          <SectionHeader
            title="Featured"
            subtitle="Hand-picked by the TuneHub team"
            linkTo="/browse"
          />
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
            {featured.map((song) => (
              <MusicCard
                key={song._id}
                type="song"
                data={song}
                onPlay={() => handlePlay(song, featured)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Trending */}
      {trending.length > 0 && (
        <section className="mb-10">
          <SectionHeader
            title="Trending Now"
            subtitle="Rising on TuneHub right now"
            linkTo="/browse"
          />
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
            {trending.map((song) => (
              <MusicCard
                key={song._id}
                type="song"
                data={song}
                onPlay={() => handlePlay(song, trending)}
              />
            ))}
          </div>
        </section>
      )}

      {/* New Releases */}
      {newReleases.length > 0 && (
        <section className="mb-10">
          <SectionHeader title="New Releases" subtitle="Fresh tracks just dropped" linkTo="/browse" />
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
            {newReleases.map((song) => (
              <MusicCard
                key={song._id}
                type="song"
                data={song}
                onPlay={() => handlePlay(song, newReleases)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Featured Albums */}
      {featuredAlbums.length > 0 && (
        <section className="mb-10">
          <SectionHeader title="Featured Albums" subtitle="Curated collections worth exploring" linkTo="/browse" />
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
            {featuredAlbums.map((album) => (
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

      {/* Empty state if no content at all */}
      {featured.length === 0 && trending.length === 0 && newReleases.length === 0 && featuredAlbums.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-gray-500">
          <Sparkles size={40} className="mb-3 opacity-50" />
          <p className="text-sm">No music has been published yet. Check back soon!</p>
        </div>
      )}
    </div>
  );
}
