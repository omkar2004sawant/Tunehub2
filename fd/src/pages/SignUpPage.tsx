import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, User, Eye, EyeOff, Loader2, Check } from 'lucide-react';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { Button } from '@/components/ui/Button';
import { useAppDispatch } from '@/app/hooks';
import { setUser, setLoading, setError } from '@/features/auth/authSlice';
import { signUp } from '@/features/auth/authService';
import { cn } from '@/utils/cn';

export function SignUpPage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [loading, setLocalLoading] = useState(false);
  const [signedUp, setSignedUp] = useState(false);

  const passwordChecks = {
    length: password.length >= 8,
    hasLetter: /[a-zA-Z]/.test(password),
    hasNumber: /[0-9]/.test(password),
  };

  const isPasswordValid =
    passwordChecks.length && passwordChecks.hasLetter && passwordChecks.hasNumber;

  const isFormValid =
    username.length >= 3 &&
    /^[a-zA-Z0-9_]+$/.test(username) &&
    /\S+@\S+\.\S+/.test(email) &&
    isPasswordValid;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid) return;

    setLocalError(null);
    setLocalLoading(true);
    dispatch(setLoading(true));

    const { user, error } = await signUp({
      email,
      password,
      username,
      displayName: username,
    });

    setLocalLoading(false);
    dispatch(setLoading(false));

    if (error) {
      setLocalError(error);
      dispatch(setError(error));
      return;
    }

    if (user) {
      dispatch(setUser(user));
      setSignedUp(true);
    }
  };

  if (signedUp) {
    return (
      <AuthLayout
        title="Check your email"
        subtitle="We sent you a verification link to activate your account."
        footer={
          <>
            Already verified?{' '}
            <Link to="/signin" className="text-primary-400 hover:text-primary-300 font-medium transition-colors">
              Sign in
            </Link>
          </>
        }
      >
        <div className="text-center py-6">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-success-500/10 mb-4">
            <Mail size={28} className="text-success-400" />
          </div>
          <p className="text-gray-300 mb-2">
            We sent a verification email to <span className="text-white font-medium">{email}</span>
          </p>
          <p className="text-sm text-gray-500 mb-6">
            Click the link in the email to activate your account. You can sign in after verifying.
          </p>
          <Button onClick={() => navigate('/signin')} variant="secondary" className="w-full">
            Go to Sign In
          </Button>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Join TuneHub and start streaming music with friends."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/signin" className="text-primary-400 hover:text-primary-300 font-medium transition-colors">
            Sign in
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

        {/* Username */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1.5">
            Username
          </label>
          <div className="relative">
            <User size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
            <input
              type="text"
              required
              minLength={3}
              maxLength={30}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Choose a unique username"
              className={cn(
                'w-full h-11 pl-10 pr-4 rounded-lg',
                'bg-surface-100 border border-white/5 text-white placeholder-gray-500',
                'focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-colors outline-none'
              )}
            />
          </div>
          <p className="mt-1 text-xs text-gray-500">
            3-30 characters. Letters, numbers, and underscores only.
          </p>
        </div>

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
              placeholder="Create a strong password"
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

          {/* Password strength indicators */}
          {password.length > 0 && (
            <div className="mt-2 space-y-1">
              {[
                { check: passwordChecks.length, label: 'At least 8 characters' },
                { check: passwordChecks.hasLetter, label: 'Contains a letter' },
                { check: passwordChecks.hasNumber, label: 'Contains a number' },
              ].map((item) => (
                <div
                  key={item.label}
                  className={cn(
                    'flex items-center gap-1.5 text-xs transition-colors',
                    item.check ? 'text-success-400' : 'text-gray-500'
                  )}
                >
                  <Check size={12} className={item.check ? 'opacity-100' : 'opacity-30'} />
                  {item.label}
                </div>
              ))}
            </div>
          )}
        </div>

        <Button
          type="submit"
          size="lg"
          className="w-full"
          disabled={loading || !isFormValid}
        >
          {loading ? (
            <>
              <Loader2 size={18} className="animate-spin" />
              Creating account...
            </>
          ) : (
            'Create Account'
          )}
        </Button>

        <p className="text-xs text-gray-500 text-center">
          By signing up, you agree to TuneHub's Terms of Service and Privacy Policy.
        </p>
      </form>
    </AuthLayout>
  );
}
