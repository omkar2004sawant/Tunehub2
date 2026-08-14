import { useEffect, useState } from 'react';
import {
  Music2, Disc3, Users, BarChart3, TrendingUp, Loader2,
  Megaphone, Send, Activity,
} from 'lucide-react';
import { adminStatsApi, analyticsApi } from '@/features/analytics/analyticsService';
import { adminApi } from '@/features/admin/adminService';
import { Button } from '@/components/ui/Button';
import { cn, formatCount } from '@/utils/format';
import type { AdminStats, AnalyticsOverview } from '@/types';

export function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [overview, setOverview] = useState<AnalyticsOverview | null>(null);
  const [popular, setPopular] = useState<{
    songs: Array<{ _id: string; title: string; artist: string; plays: number; likes: number; coverImage: string }>;
    artists: Array<{ artist: string; totalPlays: number }>;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [announcement, setAnnouncement] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    Promise.all([
      adminStatsApi.get(),
      analyticsApi.overview().catch(() => null),
      analyticsApi.popular().catch(() => null),
    ])
      .then(([s, o, p]) => {
        setStats(s);
        if (o) setOverview(o);
        if (p) setPopular(p);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSendAnnouncement = async () => {
    if (!announcement.trim()) return;
    setSending(true);
    try {
      await adminApi.sendAnnouncement(announcement.trim());
      setSent(true);
      setAnnouncement('');
      setTimeout(() => setSent(false), 3000);
    } catch {
      // ignore
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 size={28} className="animate-spin text-primary-400" />
      </div>
    );
  }

  const cards = [
    { label: 'Total Users', value: stats?.totalUsers || 0, icon: Users, color: 'text-blue-400', bg: 'bg-blue-500/10' },
    { label: 'Total Songs', value: stats?.totalSongs || 0, icon: Music2, color: 'text-primary-400', bg: 'bg-primary-500/10' },
    { label: 'Published', value: stats?.publishedSongs || 0, icon: Disc3, color: 'text-success-400', bg: 'bg-success-500/10' },
    { label: 'Drafts', value: stats?.draftSongs || 0, icon: Disc3, color: 'text-warning-400', bg: 'bg-warning-500/10' },
    { label: 'Total Albums', value: stats?.totalAlbums || 0, icon: Disc3, color: 'text-accent-400', bg: 'bg-accent-500/10' },
    { label: 'Total Plays', value: formatCount(stats?.totalPlays || 0), icon: Activity, color: 'text-primary-400', bg: 'bg-primary-500/10' },
  ];

  return (
    <div className="px-4 py-6 max-w-7xl mx-auto animate-fade-in-up">
      <div className="mb-6">
        <h1 className="text-3xl font-display font-bold text-white tracking-tight mb-1">Dashboard</h1>
        <p className="text-sm text-gray-400">Platform overview and quick actions.</p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-8">
        {cards.map((card) => (
          <div key={card.label} className="p-4 rounded-xl bg-surface-100/60 border border-white/5">
            <div className={cn('flex items-center justify-center w-9 h-9 rounded-lg mb-3', card.bg, card.color)}>
              <card.icon size={18} />
            </div>
            <p className="text-2xl font-display font-bold text-white">{card.value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{card.label}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6 mb-8">
        {/* Announcement composer */}
        <div className="p-5 rounded-xl bg-surface-100/60 border border-white/5">
          <div className="flex items-center gap-2 mb-4">
            <Megaphone size={20} className="text-accent-400" />
            <h2 className="text-lg font-display font-semibold text-white">Send Announcement</h2>
          </div>
          <textarea
            value={announcement}
            onChange={(e) => setAnnouncement(e.target.value)}
            maxLength={500}
            rows={3}
            placeholder="Write an announcement to all users..."
            className="w-full px-3 py-2.5 rounded-lg bg-surface-200 border border-white/5 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-primary-500/50 resize-none mb-3"
          />
          <Button onClick={handleSendAnnouncement} disabled={!announcement.trim() || sending}>
            {sending ? <Loader2 size={16} className="animate-spin" /> : sent ? 'Sent!' : <Send size={16} />}
            {sending ? 'Sending...' : sent ? 'Sent!' : 'Send to All Users'}
          </Button>
        </div>

        {/* Overview */}
        {overview && (
          <div className="p-5 rounded-xl bg-surface-100/60 border border-white/5">
            <div className="flex items-center gap-2 mb-4">
              <BarChart3 size={20} className="text-primary-400" />
              <h2 className="text-lg font-display font-semibold text-white">Analytics Overview</h2>
            </div>
            <div className="space-y-3">
              <OverviewRow label="Active Users" value={overview.activeUsers} />
              <OverviewRow label="Total Likes" value={overview.totalLikes} />
              <OverviewRow label="Total Plays" value={overview.totalPlays} />
            </div>
          </div>
        )}
      </div>

      {/* Popular content */}
      {popular && (
        <div className="grid lg:grid-cols-2 gap-6">
          {popular.songs.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
                <TrendingUp size={16} className="text-primary-400" />
                Popular Songs
              </h2>
              <div className="space-y-2">
                {popular.songs.slice(0, 5).map((song, i) => (
                  <div key={song._id} className="flex items-center gap-3 p-2.5 rounded-lg bg-surface-100/60 border border-white/5">
                    <span className="text-xs text-gray-500 w-5">{i + 1}</span>
                    <img src={song.coverImage} alt="" className="w-10 h-10 rounded-md object-cover" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-white truncate">{song.title}</p>
                      <p className="text-xs text-gray-400 truncate">{song.artist}</p>
                    </div>
                    <span className="text-xs text-gray-500">{formatCount(song.plays)} plays</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          {popular.artists.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
                <TrendingUp size={16} className="text-primary-400" />
                Popular Artists
              </h2>
              <div className="space-y-2">
                {popular.artists.slice(0, 5).map((artist, i) => (
                  <div key={artist.artist} className="flex items-center gap-3 p-2.5 rounded-lg bg-surface-100/60 border border-white/5">
                    <span className="text-xs text-gray-500 w-5">{i + 1}</span>
                    <div className="flex items-center justify-center w-10 h-10 rounded-md bg-gradient-to-br from-surface-200 to-surface-300">
                      <Disc3 size={18} className="text-gray-400" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-white truncate">{artist.artist}</p>
                      <p className="text-xs text-gray-500">{formatCount(artist.totalPlays)} plays</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function OverviewRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-gray-400">{label}</span>
      <span className="text-sm font-semibold text-white">{formatCount(value)}</span>
    </div>
  );
}
