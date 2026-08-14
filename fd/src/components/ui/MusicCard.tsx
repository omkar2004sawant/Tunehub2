import { Link } from 'react-router-dom';
import { Play, MoreHorizontal } from 'lucide-react';
import type { Song, Album } from '@/types';
import { cn } from '@/utils/cn';
import { formatCount } from '@/utils/format';

interface MusicCardProps {
  type: 'song' | 'album';
  data: Song | Album;
  onPlay?: () => void;
}

export function MusicCard({ type, data, onPlay }: MusicCardProps) {
  const isSong = type === 'song';
  const title = data.title;
  const artist = data.artist;
  const coverImage = (data as Song).coverImage || (data as Album).coverImage;
  const meta = isSong
    ? `${formatCount((data as Song).plays)} plays`
    : `${(data as Album).songs?.length || 0} songs`;

  return (
    <div
      className="group relative flex flex-col gap-3 p-3 rounded-xl bg-surface-100/60 border border-transparent transition-all duration-300 ease-smooth cursor-pointer hover:bg-surface-100 hover:border-white/5 hover:shadow-card-hover"
    >
      <div className="relative aspect-square w-full overflow-hidden rounded-lg">
        <img
          src={coverImage}
          alt={title}
          className="w-full h-full object-cover transition-transform duration-500 ease-smooth group-hover:scale-105"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

        {/* Play button overlay */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onPlay?.();
          }}
          className={cn(
            'absolute bottom-2 right-2 flex items-center justify-center w-11 h-11 rounded-full',
            'bg-primary-500 text-white shadow-glow transition-all duration-300 ease-bounce',
            'opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0',
            'hover:scale-110 active:scale-95'
          )}
        >
          <Play size={18} className="ml-0.5" fill="currentColor" />
        </button>
      </div>

      <div className="flex flex-col gap-0.5 min-w-0 px-1">
        <h3 className="text-sm font-medium text-white truncate group-hover:text-primary-400 transition-colors">
          {title}
        </h3>
        <p className="text-xs text-gray-400 truncate">{artist}</p>
        <p className="text-2xs text-gray-500 mt-0.5">{meta}</p>
      </div>

      <button className="absolute top-4 right-4 p-1.5 rounded-md text-gray-400 opacity-0 group-hover:opacity-100 hover:text-white hover:bg-white/10 transition-all duration-200">
        <MoreHorizontal size={16} />
      </button>
    </div>
  );
}
