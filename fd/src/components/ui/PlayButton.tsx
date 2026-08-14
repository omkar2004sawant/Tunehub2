import { Play } from 'lucide-react';
import { cn } from '@/utils/cn';

interface PlayButtonProps {
  size?: 'sm' | 'md' | 'lg';
  onClick?: () => void;
  className?: string;
}

const sizeMap = {
  sm: 'w-9 h-9',
  md: 'w-11 h-11',
  lg: 'w-14 h-14',
};

export function PlayButton({ size = 'md', onClick, className }: PlayButtonProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex items-center justify-center rounded-full bg-primary-500 text-white',
        'shadow-glow-sm hover:bg-primary-400 hover:shadow-glow hover:scale-105 active:scale-95',
        'transition-all duration-200 ease-bounce',
        sizeMap[size],
        className
      )}
    >
      <Play size={size === 'lg' ? 22 : 18} className="ml-0.5" fill="currentColor" />
    </button>
  );
}
