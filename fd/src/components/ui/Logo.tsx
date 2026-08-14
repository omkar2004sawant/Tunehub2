import { Music2 } from 'lucide-react';
import { cn } from '@/utils/cn';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  className?: string;
}

const sizeMap = {
  sm: { icon: 24, text: 'text-lg' },
  md: { icon: 32, text: 'text-xl' },
  lg: { icon: 40, text: 'text-2xl' },
};

export function Logo({ size = 'md', showText = true, className }: LogoProps) {
  const s = sizeMap[size];
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <div className="relative flex items-center justify-center">
        <div className="absolute inset-0 bg-primary-500/20 blur-lg rounded-full" />
        <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 shadow-glow-sm">
          <Music2 className="text-white" size={s.icon > 28 ? 20 : 18} />
        </div>
      </div>
      {showText && (
        <span className={`font-display font-bold tracking-tight ${s.text} text-white`}>
          Tune<span className="text-primary-400">Hub</span>
        </span>
      )}
    </div>
  );
}
