import { useEffect, useState, useCallback } from 'react';
import { Search, UserPlus, UserMinus, Ban, Eye, Radio, Loader2, Music2 } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { socialApi } from '@/features/social/socialService';
import { useSocket } from '@/hooks/useSocket';
import { Button } from '@/components/ui/Button';
import { cn, formatRelativeTime } from '@/utils/format';
import type { UserProfile } from '@/types';

export function FriendsPage() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const { listeningActivities, onlineUsers } = useSocket();
  const [tab, setTab] = useState<'activity' | 'search' | 'following'>('activity');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<UserProfile[]>([]);
  const [following, setFollowing] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchFollowing = useCallback(async () => {
    if (!user) return;
    try {
      const users = await socialApi.getFollowing(user.id);
      setFollowing(users);
    } catch {
      // ignore
    }
  }, [user]);

  useEffect(() => {
    fetchFollowing();
  }, [fetchFollowing]);

  useEffect(() => {
    if (tab !== 'search' || !searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const results = await socialApi.searchUsers(searchQuery);
        setSearchResults(results);
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, tab]);

  const handleFollow = async (userId: string) => {
    setActionLoading(userId);
    try {
      await socialApi.follow(userId);
      await fetchFollowing();
      setSearchResults((prev) =>
        prev.map((u) => (u._id === userId ? { ...u, isFollowing: true } : u))
      );
    } catch {
      // ignore
    } finally {
      setActionLoading(null);
    }
  };

  const handleUnfollow = async (userId: string) => {
    setActionLoading(userId);
    try {
      await socialApi.unfollow(userId);
      await fetchFollowing();
      setSearchResults((prev) =>
        prev.map((u) => (u._id === userId ? { ...u, isFollowing: false } : u))
      );
    } catch {
      // ignore
    } finally {
      setActionLoading(null);
    }
  };

  const handleBlock = async (userId: string) => {
    setActionLoading(userId);
    try {
      await socialApi.block(userId);
      setSearchResults((prev) => prev.filter((u) => u._id !== userId));
    } catch {
      // ignore
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="px-4 py-6 max-w-7xl mx-auto animate-fade-in-up">
      <div className="mb-6">
        <h1 className="text-3xl font-display font-bold text-white tracking-tight mb-2">Friends</h1>
        <p className="text-sm text-gray-400">See what your friends are listening to, discover new people, and grow your network.</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 border-b border-white/5">
        {[
          { id: 'activity' as const, label: 'Live Activity' },
          { id: 'search' as const, label: 'Discover People' },
          { id: 'following' as const, label: 'Following' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              'px-4 py-2.5 text-sm font-medium transition-all relative',
              tab === t.id ? 'text-primary-400' : 'text-gray-400 hover:text-white'
            )}
          >
            {t.label}
            {tab === t.id && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary-500 rounded-full" />}
          </button>
        ))}
      </div>

      {/* Activity tab */}
      {tab === 'activity' && (
        <div>
          {listeningActivities.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <Radio size={40} className="text-gray-600 mb-4" />
              <p className="text-gray-400 text-sm mb-1">No one is listening right now.</p>
              <p className="text-gray-500 text-xs">Follow people to see their activity here, or start playing a song yourself.</p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {listeningActivities.map((activity) => {
                const isOnline = onlineUsers.includes(activity.userId);
                return (
                  <div
                    key={activity.userId}
                    className="group flex items-center gap-3 p-4 rounded-xl bg-surface-100/60 border border-white/5 hover:border-white/10 hover:bg-surface-100 transition-all"
                  >
                    <div className="relative shrink-0">
                      {activity.user.avatar ? (
                        <img src={activity.user.avatar} alt={activity.user.displayName} className="w-12 h-12 rounded-full object-cover" />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center text-white text-sm font-medium">
                          {activity.user.displayName?.charAt(0).toUpperCase() || '?'}
                        </div>
                      )}
                      {isOnline && <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-success-500 rounded-full border-2 border-surface-100" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-white truncate">{activity.user.displayName || activity.user.username}</p>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <Music2 size={11} className="text-primary-400 shrink-0" />
                        <p className="text-xs text-gray-400 truncate">{activity.song.title} — {activity.song.artist}</p>
                      </div>
                      <p className="text-2xs text-gray-500 mt-0.5">Started {formatRelativeTime(activity.startedAt)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Search tab */}
      {tab === 'search' && (
        <div>
          <div className="relative mb-6">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search for people by name or username..."
              className="w-full pl-12 pr-4 py-3 rounded-xl bg-surface-100 border border-white/5 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-primary-500/50 transition-colors"
            />
          </div>

          {loading && (
            <div className="flex justify-center py-12">
              <Loader2 size={24} className="animate-spin text-primary-400" />
            </div>
          )}

          {!loading && searchResults.length > 0 && (
            <div className="space-y-2">
              {searchResults.map((u) => (
                <UserRow
                  key={u._id}
                  user={u}
                  currentUserId={user?.id}
                  actionLoading={actionLoading}
                  onFollow={handleFollow}
                  onUnfollow={handleUnfollow}
                  onBlock={handleBlock}
                  isOnline={onlineUsers.includes(u._id)}
                />
              ))}
            </div>
          )}

          {!loading && searchQuery.trim() && searchResults.length === 0 && (
            <div className="text-center py-12">
              <p className="text-gray-400 text-sm">No users found for "{searchQuery}".</p>
            </div>
          )}

          {!loading && !searchQuery.trim() && (
            <div className="text-center py-12">
              <Search size={32} className="text-gray-600 mx-auto mb-3" />
              <p className="text-gray-400 text-sm">Start typing to discover people on TuneHub.</p>
            </div>
          )}
        </div>
      )}

      {/* Following tab */}
      {tab === 'following' && (
        <div>
          {following.length === 0 ? (
            <div className="text-center py-12">
              <UserPlus size={32} className="text-gray-600 mx-auto mb-3" />
              <p className="text-gray-400 text-sm mb-1">You're not following anyone yet.</p>
              <p className="text-gray-500 text-xs mb-4">Find people to follow in the Discover tab.</p>
              <Button variant="outline" size="sm" onClick={() => setTab('search')}>Discover People</Button>
            </div>
          ) : (
            <div className="space-y-2">
              {following.map((u) => (
                <UserRow
                  key={u._id}
                  user={u}
                  currentUserId={user?.id}
                  actionLoading={actionLoading}
                  onFollow={handleFollow}
                  onUnfollow={handleUnfollow}
                  onBlock={handleBlock}
                  isOnline={onlineUsers.includes(u._id)}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function UserRow({
  user,
  currentUserId,
  actionLoading,
  onFollow,
  onUnfollow,
  onBlock,
  isOnline,
}: {
  user: UserProfile;
  currentUserId?: string;
  actionLoading: string | null;
  onFollow: (id: string) => void;
  onUnfollow: (id: string) => void;
  onBlock: (id: string) => void;
  isOnline: boolean;
}) {
  const [showActions, setShowActions] = useState(false);
  const isSelf = user._id === currentUserId;

  if (isSelf) return null;

  return (
    <div className="group flex items-center gap-3 p-3 rounded-xl bg-surface-100/60 border border-white/5 hover:bg-surface-100 transition-all">
      <div className="relative shrink-0">
        {user.avatar ? (
          <img src={user.avatar} alt={user.displayName} className="w-11 h-11 rounded-full object-cover" />
        ) : (
          <div className="w-11 h-11 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white text-sm font-medium">
            {user.displayName?.charAt(0).toUpperCase() || '?'}
          </div>
        )}
        {isOnline && <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-success-500 rounded-full border-2 border-surface-100" />}
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-white truncate">{user.displayName || user.username}</p>
        <p className="text-xs text-gray-500 truncate">@{user.username}</p>
      </div>

      {user.bio && (
        <p className="hidden md:block text-xs text-gray-400 truncate max-w-[200px]">{user.bio}</p>
      )}

      <div className="flex items-center gap-2">
        {user.isFollowing ? (
          <Button
            variant="ghost"
            size="sm"
            disabled={actionLoading === user._id}
            onClick={() => onUnfollow(user._id)}
          >
            <UserMinus size={14} />
            <span className="hidden sm:inline">Following</span>
          </Button>
        ) : (
          <Button
            variant="secondary"
            size="sm"
            disabled={actionLoading === user._id}
            onClick={() => onFollow(user._id)}
          >
            <UserPlus size={14} />
            <span className="hidden sm:inline">Follow</span>
          </Button>
        )}

        <button
          onClick={() => setShowActions(!showActions)}
          className="p-1.5 rounded-md text-gray-400 hover:text-white hover:bg-white/10 transition-all"
        >
          <Eye size={16} />
        </button>

        {showActions && (
          <button
            onClick={() => onBlock(user._id)}
            disabled={actionLoading === user._id}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs text-error-400 hover:bg-error-500/10 transition-all"
          >
            <Ban size={12} />
            Block
          </button>
        )}
      </div>
    </div>
  );
}
