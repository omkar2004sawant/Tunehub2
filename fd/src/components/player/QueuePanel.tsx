import { X, Play, Trash2, ListMusic } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { removeFromQueue } from '@/features/player/playerSlice';
import { toggleQueuePanel } from '@/features/ui/uiSlice';
import { formatDuration } from '@/utils/format';
import { cn } from '@/utils/cn';

export function QueuePanel() {
  const dispatch = useAppDispatch();
  const isOpen = useAppSelector((s) => s.ui.queuePanelOpen);
  const { queue, queueIndex, currentSong } = useAppSelector((s) => s.player);

  return (
    <>
      {/* Backdrop on mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={() => dispatch(toggleQueuePanel())}
        />
      )}

      <aside
        className={cn(
          'fixed lg:sticky bottom-20 lg:bottom-0 right-0 top-0 lg:top-0 z-40',
          'w-80 h-screen lg:h-[calc(100vh-0px)] flex flex-col',
          'bg-surface-50 border-l border-white/5',
          'transition-transform duration-300 ease-smooth',
          isOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-full lg:w-0 lg:overflow-hidden'
        )}
      >
        <div className="flex items-center justify-between px-4 py-4 border-b border-white/5">
          <div className="flex items-center gap-2">
            <ListMusic size={18} className="text-primary-400" />
            <h3 className="font-display font-semibold text-white">Queue</h3>
          </div>
          <button
            onClick={() => dispatch(toggleQueuePanel())}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-all"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          {queue.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-500 gap-2">
              <ListMusic size={32} />
              <p className="text-sm">Your queue is empty</p>
            </div>
          ) : (
            <>
              {/* Now playing */}
              {currentSong && (
                <div className="mb-3">
                  <p className="px-2 py-1 text-2xs font-semibold uppercase tracking-wider text-gray-500">
                    Now Playing
                  </p>
                  <QueueItem
                    song={currentSong}
                    isActive
                    index={queueIndex}
                  />
                </div>
              )}

              {/* Up next */}
              <div>
                <p className="px-2 py-1 text-2xs font-semibold uppercase tracking-wider text-gray-500">
                  Next Up
                </p>
                {queue.map((song, i) => {
                  if (i <= queueIndex) return null;
                  return (
                    <QueueItem
                      key={song._id + i}
                      song={song}
                      index={i}
                      onRemove={() => dispatch(removeFromQueue(i))}
                    />
                  );
                })}
              </div>
            </>
          )}
        </div>
      </aside>
    </>
  );
}

function QueueItem({
  song,
  isActive,
  index,
  onRemove,
}: {
  song: { _id: string; title: string; artist: string; coverImage: string; duration: number };
  isActive?: boolean;
  index: number;
  onRemove?: () => void;
}) {
  return (
    <div
      className={cn(
        'group flex items-center gap-3 p-2 rounded-lg transition-all cursor-pointer',
        isActive
          ? 'bg-primary-500/10'
          : 'hover:bg-white/5'
      )}
    >
      <img
        src={song.coverImage}
        alt={song.title}
        className="w-10 h-10 rounded-md object-cover flex-shrink-0"
      />
      <div className="min-w-0 flex-1">
        <p
          className={cn(
            'text-sm font-medium truncate',
            isActive ? 'text-primary-400' : 'text-white'
          )}
        >
          {song.title}
        </p>
        <p className="text-xs text-gray-400 truncate">{song.artist}</p>
      </div>
      <span className="text-2xs text-gray-500 tabular-nums">
        {formatDuration(song.duration)}
      </span>
      {onRemove && (
        <button
          onClick={onRemove}
          className="p-1 text-gray-500 opacity-0 group-hover:opacity-100 hover:text-error-400 transition-all"
        >
          <Trash2 size={14} />
        </button>
      )}
    </div>
  );
}
