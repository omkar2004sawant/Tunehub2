import { useNavigate } from 'react-router-dom';
import { Search, Bell, ChevronLeft, ChevronRight, Menu, LogOut, User as UserIcon, Shield, Music, Disc3 } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { toggleMobileSidebar, toggleSearch } from '@/features/ui/uiSlice';
import { clearUser } from '@/features/auth/authSlice';
import { signOut } from '@/features/auth/authService';
import { cn } from '@/utils/cn';

export function TopBar() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { isAuthenticated, user } = useAppSelector((s) => s.auth);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSignOut = async () => {
    await signOut();
    dispatch(clearUser());
    navigate('/signin');
  };

  const avatarUrl = user?.avatar;
  const displayName = user?.displayName || user?.username || 'User';

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-4 px-4 py-3 bg-surface-0/80 backdrop-blur-xl border-b border-white/5">
      {/* Left: navigation + mobile menu */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => dispatch(toggleMobileSidebar())}
          className="lg:hidden p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-all"
        >
          <Menu size={20} />
        </button>

        <div className="hidden sm:flex items-center gap-1">
          <button
            onClick={() => navigate(-1)}
            className="p-2 rounded-full bg-surface-200 text-gray-400 hover:text-white hover:bg-surface-300 transition-all"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            onClick={() => navigate(1)}
            className="p-2 rounded-full bg-surface-200 text-gray-400 hover:text-white hover:bg-surface-300 transition-all"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      {/* Center: search trigger */}
      <button
        onClick={() => dispatch(toggleSearch())}
        className="flex-1 max-w-md flex items-center gap-2 px-4 py-2 rounded-full bg-surface-200 text-gray-400 hover:bg-surface-300 hover:text-gray-300 transition-all group"
      >
        <Search size={18} className="text-gray-500 group-hover:text-primary-400 transition-colors" />
        <span className="text-sm">What do you want to listen to?</span>
      </button>

      {/* Right: notifications + auth */}
      <div className="flex items-center gap-2">
        <button className="relative p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-all">
          <Bell size={20} />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-primary-500 ring-2 ring-surface-0" />
        </button>

        {isAuthenticated ? (
          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="flex items-center gap-2 px-2 py-1.5 rounded-full hover:bg-white/5 transition-all"
            >
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={displayName}
                  className="w-8 h-8 rounded-full object-cover"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center text-white text-sm font-medium">
                  {displayName.charAt(0).toUpperCase()}
                </div>
              )}
            </button>

            {menuOpen && (
              <div className="absolute right-0 top-full mt-2 w-56 rounded-xl bg-surface-100 border border-white/10 shadow-card-hover overflow-hidden animate-scale-in origin-top-right">
                <div className="px-4 py-3 border-b border-white/5">
                  <p className="text-sm font-medium text-white truncate">{displayName}</p>
                  <p className="text-xs text-gray-400 truncate">{user?.email}</p>
                </div>
                <div className="p-1">
                  <button className="flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm text-gray-300 hover:text-white hover:bg-white/5 transition-all">
                    <UserIcon size={16} />
                    Profile
                  </button>
                  {user?.role === 'admin' && (
                    <>
                      <div className="h-px bg-white/5 my-1" />
                      <button
                        onClick={() => { navigate('/admin/songs'); setMenuOpen(false); }}
                        className="flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm text-gray-300 hover:text-white hover:bg-white/5 transition-all"
                      >
                        <Music size={16} />
                        Manage Songs
                      </button>
                      <button
                        onClick={() => { navigate('/admin/albums'); setMenuOpen(false); }}
                        className="flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm text-gray-300 hover:text-white hover:bg-white/5 transition-all"
                      >
                        <Disc3 size={16} />
                        Manage Albums
                      </button>
                    </>
                  )}
                  <div className="h-px bg-white/5 my-1" />
                  <button
                    onClick={handleSignOut}
                    className="flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm text-gray-300 hover:text-error-400 hover:bg-white/5 transition-all"
                  >
                    <LogOut size={16} />
                    Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate('/signin')}
              className="px-4 py-2 text-sm font-medium text-gray-300 hover:text-white transition-colors"
            >
              Sign In
            </button>
            <button
              onClick={() => navigate('/signup')}
              className="px-4 py-2 text-sm font-bold text-surface-0 bg-white rounded-full hover:scale-105 transition-transform"
            >
              Sign Up
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
