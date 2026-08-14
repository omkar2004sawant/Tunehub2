import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, Loader2 } from 'lucide-react';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { Button } from '@/components/ui/Button';
import { useAppDispatch } from '@/app/hooks';
import { setUser, setLoading, setError } from '@/features/auth/authSlice';
import { signIn } from '@/features/auth/authService';
import { cn } from '@/utils/cn';

export function SignInPage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [loading, setLocalLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setLocalLoading(true);
    dispatch(setLoading(true));

    const { user, error } = await signIn({ email, password });

    setLocalLoading(false);
    dispatch(setLoading(false));

    if (error) {
      setLocalError(error);
      dispatch(setError(error));
      return;
    }

    if (user) {
      dispatch(setUser(user));
      navigate('/');
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to continue listening to your favorite music."
      footer={
        <>
          Don't have an account?{' '}
          <Link to="/signup" className="text-primary-400 hover:text-primary-300 font-medium transition-colors">
            Sign up
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {localError && (
          <div className="px-4 py-3 rounded-lg bg-error-500/10 border border-error-500/20 text-error-300 text-sm animate-fade-in">
            {localError}
          </div>
        )}

        {/* Email */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1.5">
            Email
          </label>
          <div className="relative">
            <Mail size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className={cn(
                'w-full h-11 pl-10 pr-4 rounded-lg',
                'bg-surface-100 border border-white/5 text-white placeholder-gray-500',
                'focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-colors outline-none'
              )}
            />
          </div>
        </div>

        {/* Password */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1.5">
            Password
          </label>
          <div className="relative">
            <Lock size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
            <input
              type={showPassword ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className={cn(
                'w-full h-11 pl-10 pr-10 rounded-lg',
                'bg-surface-100 border border-white/5 text-white placeholder-gray-500',
                'focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-colors outline-none'
              )}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-sm text-gray-400 cursor-pointer">
            <input
              type="checkbox"
              className="w-4 h-4 rounded border-surface-500 bg-surface-200 text-primary-500 focus:ring-primary-500"
            />
            Remember me
          </label>
          <button
            type="button"
            className="text-sm text-primary-400 hover:text-primary-300 transition-colors"
          >
            Forgot password?
          </button>
        </div>

        <Button
          type="submit"
          size="lg"
          className="w-full"
          disabled={loading}
        >
          {loading ? (
            <>
              <Loader2 size={18} className="animate-spin" />
              Signing in...
            </>
          ) : (
            'Sign In'
          )}
        </Button>
      </form>
    </AuthLayout>
  );
}
