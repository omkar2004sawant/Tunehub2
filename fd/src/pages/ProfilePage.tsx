import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft, UserPlus, UserMinus, Ban, Loader2, Music2,
  BarChart3, Clock, Disc3, Users,
} from 'lucide-react';
import { useAppSelector } from '@/app/hooks';
import { socialApi } from '@/features/social/socialService';
import { analyticsApi } from '@/features/analytics/analyticsService';
import { Button } from '@/components/ui/Button';
import { cn, formatCount, formatDuration, formatRelativeTime } from '@/utils/format';
import type { UserProfile, UserStats } from '@/types';

export function ProfilePage() {
  const { id } = useParams<{ id: string }>();
  const currentUser = useAppSelector((s) => s.auth.user);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [stats, setStats] = useState<UserStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [tab, setTab] = useState<'stats' | 'following' | 'followers'>('stats');
  const [followList, setFollowList] = useState<UserProfile[]>([]);
  const [listLoading, setListLoading] = useState(false);

  const isSelf = profile?._id === currentUser?.id;

  const fetchProfile = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const user = await socialApi.getProfile(id);
      setProfile(user);
      if (isSelf) {
        const s = await analyticsApi.myStats();
        setStats(s);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [id, isSelf]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  useEffect(() => {
    if (tab === 'stats' || !profile) return;
    setListLoading(true);
    const fetchFn = tab === 'following' ? socialApi.getFollowing : socialApi.getFollowers;
    fetchFn(profile._id)
      .then(setFollowList)
      .catch(() => setFollowList([]))
      .finally(() => setListLoading(false));
  }, [tab, profile]);

  const handleFollow = async () => {
    if (!profile) return;
    setActionLoading(true);
    try {
      const isFollowing = await socialApi.follow(profile._id);
      setProfile({ ...profile, isFollowing });
    } catch {
      // ignore
    } finally {
      setActionLoading(false);
    }
  };

  const handleUnfollow = async () => {
    if (!profile) return;
    setActionLoading(true);
    try {
      const isFollowing = await socialApi.unfollow(profile._id);
      setProfile({ ...profile, isFollowing });
    } catch {
      // ignore
    } finally {
      setActionLoading(false);
    }
  };

  const handleBlock = async () => {
    if (!profile) return;
    setActionLoading(true);
    try {
      await socialApi.block(profile._id);
      setProfile({ ...profile, isBlocked: true });
    } catch {
      // ignore
    } finally {
      setActionLoading(false);
    }
  };

  const handleUnblock = async () => {
    if (!profile) return;
    setActionLoading(true);
    try {
      await socialApi.unblock(profile._id);
      setProfile({ ...profile, isBlocked: false });
    } catch {
      // ignore
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 size={28} className="animate-spin text-primary-400" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="px-4 py-6 max-w-3xl mx-auto">
        <div className="px-4 py-6 rounded-xl bg-surface-100 border border-white/5 text-center">
          <p className="text-gray-400 text-sm mb-2">User not found.</p>
          <Link to="/friends">
            <Button variant="outline" size="sm">Back to Friends</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 py-6 max-w-4xl mx-auto animate-fade-in-up">
      <Link to="/friends" className="inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-white transition-colors mb-6">
        <ArrowLeft size={16} />
        Back to Friends
      </Link>

      {/* Profile header */}
      <div className="flex flex-col sm:flex-row gap-6 mb-8">
        <div className="w-32 h-32 rounded-full overflow-hidden shrink-0 mx-auto sm:mx-0 shadow-card">
          {profile.avatar ? (
            <img src={profile.avatar} alt={profile.displayName} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary-500 to-primary-700">
              <span className="text-4xl font-display font-bold text-white">
                {profile.displayName?.charAt(0).toUpperCase() || profile.username.charAt(0).toUpperCase()}
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-col justify-center gap-3 flex-1 min-w-0 text-center sm:text-left">
          <div className="flex items-center justify-center sm:justify-start gap-2">
            <h1 className="text-3xl font-display font-bold text-white tracking-tight">
              {profile.displayName || profile.username}
            </h1>
            {profile.isVerified && (
              <span className="flex items-center justify-center w-5 h-5 rounded-full bg-primary-500 text-white text-xs">
                ✓
              </span>
            )}
          </div>
          <p className="text-sm text-gray-400">@{profile.username}</p>
          {profile.bio && <p className="text-sm text-gray-300 max-w-md">{profile.bio}</p>}

          <div className="flex items-center justify-center sm:justify-start gap-4 text-sm">
            <span className="text-gray-400"><span className="font-semibold text-white">{profile.followersCount}</span> followers</span>
            <span className="text-gray-400"><span className="font-semibold text-white">{profile.followingCount}</span> following</span>
          </div>

          {!isSelf && (
            <div className="flex items-center justify-center sm:justify-start gap-2 mt-2">
              {profile.isBlocked ? (
                <Button variant="outline" size="sm" onClick={handleUnblock} disabled={actionLoading}>
                  <Ban size={14} />
                  Unblocked
                </Button>
              ) : profile.isFollowing ? (
                <Button variant="ghost" size="sm" onClick={handleUnfollow} disabled={actionLoading}>
                  <UserMinus size={14} />
                  Following
                </Button>
              ) : (
                <Button size="sm" onClick={handleFollow} disabled={actionLoading}>
                  <UserPlus size={14} />
                  Follow
                </Button>
              )}
              {!profile.isBlocked && (
                <Button variant="ghost" size="sm" onClick={handleBlock} disabled={actionLoading}>
                  <Ban size={14} />
                  <span className="hidden sm:inline">Block</span>
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 border-b border-white/5">
        {[
          { id: 'stats' as const, label: 'Statistics', icon: BarChart3 },
          { id: 'following' as const, label: 'Following', icon: UserPlus },
          { id: 'followers' as const, label: 'Followers', icon: Users },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              'flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium transition-all relative',
              tab === t.id ? 'text-primary-400' : 'text-gray-400 hover:text-white'
            )}
          >
            <t.icon size={14} />
            {t.label}
            {tab === t.id && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary-500 rounded-full" />}
          </button>
        ))}
      </div>

      {/* Stats tab */}
      {tab === 'stats' && (
        <div>
          {stats ? (
            <div className="space-y-6">
              {/* Overview cards */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <StatCard icon={Music2} label="Total Plays" value={formatCount(stats.totalPlays)} />
                <StatCard icon={Clock} label="Listening Time" value={formatDuration(stats.totalListeningTime)} />
                <StatCard icon={Disc3} label="Unique Songs" value={formatCount(stats.topSongs.length)} />
              </div>

              {/* Top songs */}
              {stats.topSongs.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-white mb-3">Top Songs</h3>
                  <div className="space-y-2">
                    {stats.topSongs.slice(0, 10).map((song, i) => (
                      <div key={song._id} className="flex items-center gap-3 p-2.5 rounded-lg bg-surface-100/60 border border-white/5">
                        <span className="text-xs text-gray-500 w-5 text-center">{i + 1}</span>
                        <img src={song.coverImage} alt="" className="w-10 h-10 rounded-md object-cover" />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-white truncate">{song.title}</p>
                          <p className="text-xs text-gray-400 truncate">{song.artist}</p>
                        </div>
                        <span className="text-xs text-gray-500">{formatCount(song.playCount)} plays</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Top artists */}
              {stats.topArtists.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-white mb-3">Top Artists</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {stats.topArtists.slice(0, 10).map((artist, i) => (
                      <div key={artist.artist} className="flex items-center gap-3 p-2.5 rounded-lg bg-surface-100/60 border border-white/5">
                        <span className="text-xs text-gray-500 w-5 text-center">{i + 1}</span>
                        <div className="flex items-center justify-center w-10 h-10 rounded-md bg-gradient-to-br from-surface-200 to-surface-300">
                          <Disc3 size={18} className="text-gray-400" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-white truncate">{artist.artist}</p>
                          <p className="text-xs text-gray-500">{formatCount(artist.playCount)} plays</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Monthly data */}
              {stats.monthlyData.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-white mb-3">Monthly Activity</h3>
                  <div className="flex items-end gap-2 h-32 p-4 rounded-xl bg-surface-100/60 border border-white/5">
                    {stats.monthlyData.slice(-12).map((month, i) => {
                      const maxPlays = Math.max(...stats.monthlyData.map((m) => m.playCount), 1);
                      const height = (month.playCount / maxPlays) * 100;
                      return (
                        <div key={i} className="flex-1 flex flex-col items-center gap-1">
                          <div
                            className="w-full rounded-t bg-gradient-to-t from-primary-600 to-primary-400 transition-all hover:opacity-80"
                            style={{ height: `${Math.max(height, 2)}%` }}
                            title={`${month.month}: ${month.playCount} plays`}
                          />
                          <span className="text-2xs text-gray-500">{month.month}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-12">
              <BarChart3 size={32} className="text-gray-600 mx-auto mb-3" />
              <p className="text-gray-400 text-sm">Statistics are only visible on your own profile.</p>
            </div>
          )}
        </div>
      )}

      {/* Following / Followers tabs */}
      {(tab === 'following' || tab === 'followers') && (
        <div>
          {listLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 size={20} className="animate-spin text-primary-400" />
            </div>
          ) : followList.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-400 text-sm">No {tab} yet.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {followList.map((u) => (
                <Link
                  key={u._id}
                  to={`/profile/${u._id}`}
                  className="flex items-center gap-3 p-3 rounded-xl bg-surface-100/60 border border-white/5 hover:bg-surface-100 transition-all"
                >
                  {u.avatar ? (
                    <img src={u.avatar} alt="" className="w-10 h-10 rounded-full object-cover" />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white text-sm font-medium">
                      {u.displayName?.charAt(0).toUpperCase() || '?'}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-white truncate">{u.displayName || u.username}</p>
                    <p className="text-xs text-gray-500 truncate">@{u.username}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function StatCard({ icon: Icon, label, value }: { icon: typeof Music2; label: string; value: string }) {
  return (
    <div className="p-4 rounded-xl bg-surface-100/60 border border-white/5">
      <div className="flex items-center gap-2 mb-2">
        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary-500/10 text-primary-400">
          <Icon size={16} />
        </div>
      </div>
      <p className="text-2xl font-display font-bold text-white">{value}</p>
      <p className="text-xs text-gray-500 mt-0.5">{label}</p>
    </div>
  );
}
