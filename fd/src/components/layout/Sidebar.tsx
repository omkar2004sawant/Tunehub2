import { NavLink, useNavigate } from 'react-router-dom';
import {
  Home,
  Search,
  Library,
  Heart,
  Radio,
  Users,
  Bell,
  ListMusic,
  History,
  Plus,
  Shield,
  Music,
  Disc3,
  MessageSquare,
  BarChart3,
  Flag,
  LayoutDashboard,
} from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { cn } from '@/utils/cn';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { closeMobileSidebar } from '@/features/ui/uiSlice';

const navItems = [
  { to: '/', icon: Home, label: 'Home' },
  { to: '/search', icon: Search, label: 'Search' },
  { to: '/library', icon: Library, label: 'Your Library' },
];

const libraryItems = [
  { to: '/liked', icon: Heart, label: 'Liked Songs' },
  { to: '/history', icon: History, label: 'Recently Played' },
  { to: '/playlists', icon: ListMusic, label: 'Playlists' },
];

const socialItems = [
  { to: '/rooms', icon: Radio, label: 'Listening Rooms' },
  { to: '/friends', icon: Users, label: 'Friends' },
  { to: '/messages', icon: MessageSquare, label: 'Messages' },
  { to: '/notifications', icon: Bell, label: 'Notifications' },
];

export function Sidebar() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const mobileOpen = useAppSelector((s) => s.ui.mobileSidebarOpen);
  const user = useAppSelector((s) => s.auth.user);

  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => dispatch(closeMobileSidebar())}
        />
      )}

      <aside
        className={cn(
          'fixed lg:sticky top-0 left-0 z-50 lg:z-auto',
          'h-screen w-64 flex flex-col gap-2 p-2',
          'bg-surface-50 border-r border-white/5',
          'transition-transform duration-300 ease-smooth',
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
      >
        {/* Logo */}
        <div className="flex items-center justify-between px-3 py-4">
          <Logo size="md" />
        </div>

        {/* Main nav */}
        <nav className="flex flex-col gap-1 px-2">
          {navItems.map((item) => (
            <SidebarLink key={item.to} {...item} dispatch={dispatch} />
          ))}
        </nav>

        <div className="h-px bg-white/5 mx-3" />

        {/* Library section */}
        <div className="flex flex-col gap-1 px-2 overflow-y-auto no-scrollbar">
          <p className="px-3 py-2 text-2xs font-semibold uppercase tracking-wider text-gray-500">
            Your Music
          </p>
          {libraryItems.map((item) => (
            <SidebarLink key={item.to} {...item} dispatch={dispatch} />
          ))}
        </div>

        <div className="h-px bg-white/5 mx-3" />

        {/* Social section */}
        <div className="flex flex-col gap-1 px-2">
          <p className="px-3 py-2 text-2xs font-semibold uppercase tracking-wider text-gray-500">
            Social
          </p>
          {socialItems.map((item) => (
            <SidebarLink key={item.to} {...item} dispatch={dispatch} />
          ))}
        </div>

        {/* Admin section — only visible to admins */}
        {user?.role === 'admin' && (
          <>
            <div className="h-px bg-white/5 mx-3" />
            <div className="flex flex-col gap-1 px-2">
              <p className="px-3 py-2 text-2xs font-semibold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
                <Shield size={12} />
                Admin
              </p>
              <SidebarLink to="/admin" icon={LayoutDashboard} label="Dashboard" dispatch={dispatch} />
              <SidebarLink to="/admin/songs" icon={Music} label="Manage Songs" dispatch={dispatch} />
              <SidebarLink to="/admin/albums" icon={Disc3} label="Manage Albums" dispatch={dispatch} />
              <SidebarLink to="/admin/users" icon={Users} label="Manage Users" dispatch={dispatch} />
              <SidebarLink to="/admin/reports" icon={Flag} label="Reports" dispatch={dispatch} />
            </div>
          </>
        )}

        {/* Create playlist + user profile */}
        <div className="mt-auto p-2 space-y-1">
          <button
            onClick={() => {
              dispatch(closeMobileSidebar());
              navigate('/playlists');
            }}
            className={cn(
              'flex items-center gap-3 w-full px-3 py-2.5 rounded-lg',
              'text-sm text-gray-300 hover:text-white hover:bg-white/5 transition-all duration-200'
            )}
          >
            <div className="flex items-center justify-center w-8 h-8 rounded bg-primary-500/10 text-primary-400">
              <Plus size={16} />
            </div>
            Create Playlist
          </button>

          {user && (
            <button
              onClick={() => {
                dispatch(closeMobileSidebar());
                navigate(`/profile/${user.id}`);
              }}
              className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg hover:bg-white/5 transition-all"
            >
              {user.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.displayName || user.username}
                  className="w-8 h-8 rounded-full object-cover"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center text-white text-xs font-medium">
                  {(user.displayName || user.username).charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-white truncate">
                  {user.displayName || user.username}
                </p>
                <p className="text-xs text-gray-500 truncate">@{user.username}</p>
              </div>
            </button>
          )}
        </div>
      </aside>
    </>
  );
}

function SidebarLink({
  to,
  icon: Icon,
  label,
  dispatch,
}: {
  to: string;
  icon: typeof Home;
  label: string;
  dispatch: ReturnType<typeof useAppDispatch>;
}) {
  return (
    <NavLink
      to={to}
      end={to === '/'}
      onClick={() => dispatch(closeMobileSidebar())}
      className={({ isActive }) =>
        cn(
          'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200',
          isActive
            ? 'bg-white/10 text-white'
            : 'text-gray-400 hover:text-white hover:bg-white/5'
        )
      }
    >
      {({ isActive }) => (
        <>
          <Icon
            size={20}
            className={cn(
              'transition-colors',
              isActive ? 'text-primary-400' : 'text-gray-500'
            )}
          />
          {label}
        </>
      )}
    </NavLink>
  );
}
