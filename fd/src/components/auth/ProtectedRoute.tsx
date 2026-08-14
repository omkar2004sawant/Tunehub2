import { Navigate } from 'react-router-dom';
import { useAppSelector } from '@/app/hooks';
import { Loader2 } from 'lucide-react';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { isAuthenticated, isInitializing } = useAppSelector((s) => s.auth);

  if (isInitializing) {
    return (
      <div className="flex items-center justify-center h-screen bg-surface-0">
        <Loader2 size={32} className="animate-spin text-primary-500" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/signin" replace />;
  }

  return <>{children}</>;
}
