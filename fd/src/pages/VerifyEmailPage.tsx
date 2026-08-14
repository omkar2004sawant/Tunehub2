import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { MailCheck, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { Button } from '@/components/ui/Button';
import { verifyEmail } from '@/features/auth/authService';

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token');

  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('No verification token provided. Check your email for the correct link.');
      return;
    }

    (async () => {
      const { error } = await verifyEmail(token);
      if (error) {
        setStatus('error');
        setMessage(error);
      } else {
        setStatus('success');
        setMessage('Your email has been verified! You can now sign in to your account.');
      }
    })();
  }, [token]);

  return (
    <AuthLayout
      title="Email Verification"
      subtitle="Confirming your email address..."
      footer={
        <Link to="/signin" className="text-primary-400 hover:text-primary-300 font-medium transition-colors">
          Back to sign in
        </Link>
      }
    >
      <div className="text-center py-8">
        {status === 'loading' && (
          <>
            <Loader2 size={40} className="animate-spin text-primary-400 mx-auto mb-4" />
            <p className="text-gray-400">Verifying your email...</p>
          </>
        )}

        {status === 'success' && (
          <>
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-success-500/10 mb-4">
              <CheckCircle2 size={32} className="text-success-400" />
            </div>
            <p className="text-white font-medium mb-2">Email Verified!</p>
            <p className="text-sm text-gray-400 mb-6">{message}</p>
            <Button onClick={() => navigate('/signin')} className="w-full">
              Continue to Sign In
            </Button>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-error-500/10 mb-4">
              <AlertCircle size={32} className="text-error-400" />
            </div>
            <p className="text-white font-medium mb-2">Verification Failed</p>
            <p className="text-sm text-gray-400 mb-6">{message}</p>
            <Button onClick={() => navigate('/signup')} variant="secondary" className="w-full">
              Back to Sign Up
            </Button>
          </>
        )}
      </div>
    </AuthLayout>
  );
}
