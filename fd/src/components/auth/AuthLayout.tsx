import { Link } from 'react-router-dom';
import { Logo } from '@/components/ui/Logo';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer: React.ReactNode;
}

export function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-surface-0">
      {/* Left panel — branding (hidden on mobile) */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-gradient-to-br from-surface-50 via-surface-0 to-primary-950/20">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(239,68,68,0.15),transparent_50%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_80%,rgba(245,158,11,0.08),transparent_50%)]" />

        <div className="relative z-10 flex flex-col justify-between p-12 w-full">
          <Logo size="lg" />

          <div className="max-w-md">
            <h1 className="text-4xl font-display font-bold text-white leading-tight mb-4">
              Music that brings people together.
            </h1>
            <p className="text-gray-400 text-lg leading-relaxed">
              Stream your favorite tracks, discover new artists, create playlists with friends,
              and listen together in real-time rooms.
            </p>

            <div className="mt-8 flex items-center gap-6">
              {[
                { label: 'Songs', value: '10K+' },
                { label: 'Artists', value: '500+' },
                { label: 'Listeners', value: '2K+' },
              ].map((stat) => (
                <div key={stat.label}>
                  <p className="text-2xl font-display font-bold text-white">{stat.value}</p>
                  <p className="text-xs text-gray-500 uppercase tracking-wider">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>

          <p className="text-xs text-gray-600">
            © 2025 TuneHub. All rights reserved.
          </p>
        </div>
      </div>

      {/* Right panel — form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="lg:hidden mb-8">
            <Link to="/">
              <Logo size="md" />
            </Link>
          </div>

          <div className="mb-8">
            <h2 className="text-2xl font-display font-bold text-white tracking-tight">
              {title}
            </h2>
            <p className="text-gray-400 mt-2">{subtitle}</p>
          </div>

          {children}

          <div className="mt-6 text-center text-sm text-gray-400">
            {footer}
          </div>
        </div>
      </div>
    </div>
  );
}
