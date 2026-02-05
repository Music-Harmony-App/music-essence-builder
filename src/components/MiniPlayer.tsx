import { Play, Pause, Loader2, AlertCircle, Video } from 'lucide-react';
 import { ListMusic } from 'lucide-react';
 import { useState } from 'react';
import { usePlayer } from '@/context/PlayerContext';
import { cn } from '@/lib/utils';
 import { QueuePanel } from '@/components/QueuePanel';

const PLACEHOLDER_IMAGE = 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=100&h=100&fit=crop';

export function MiniPlayer() {
   const { currentSong, isPlaying, isLoading, playerError, togglePlay, expandPlayer, progress, toggleVideoMode, queue } = usePlayer();
   const [showQueue, setShowQueue] = useState(false);

  if (!currentSong) return null;

  const albumArt = currentSong.albumArt || PLACEHOLDER_IMAGE;

  return (
    <div className="fixed bottom-16 left-0 right-0 z-30 px-3 pb-2">
      <div 
        className="mini-player-container shadow-lg cursor-pointer"
        onClick={expandPlayer}
      >
        <div className="flex items-center gap-3 p-2 pr-3">
          {/* Play button with progress ring */}
          <div className="relative w-12 h-12 flex-shrink-0">
            {/* Progress ring */}
            <svg className="absolute inset-0 w-12 h-12 -rotate-90">
              <circle
                cx="24"
                cy="24"
                r="22"
                fill="none"
                stroke="hsl(var(--outline-variant))"
                strokeWidth="2"
              />
              <circle
                cx="24"
                cy="24"
                r="22"
                fill="none"
                stroke="hsl(var(--primary))"
                strokeWidth="2"
                strokeLinecap="round"
                strokeDasharray={`${2 * Math.PI * 22}`}
                strokeDashoffset={`${2 * Math.PI * 22 * (1 - progress / 100)}`}
                className="transition-all duration-300"
              />
            </svg>
            
            {/* Album art inside */}
            <div className="absolute inset-1 rounded-full overflow-hidden">
              <img
                src={albumArt}
                alt={currentSong.title}
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = PLACEHOLDER_IMAGE;
                }}
              />
              {playerError && (
                <div className="absolute inset-0 bg-destructive/40 flex items-center justify-center">
                  <AlertCircle className="w-4 h-4 text-destructive" />
                </div>
              )}
            </div>
          </div>

          {/* Song info */}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-foreground truncate">
              {currentSong.title}
            </p>
            <p className="text-xs text-muted-foreground truncate">
              {playerError ? (
                <span className="text-destructive">Playback error</span>
              ) : (
                currentSong.artist
              )}
            </p>
          </div>

           {/* Queue button */}
           <button
             onClick={(e) => {
               e.stopPropagation();
               setShowQueue(true);
             }}
             className="icon-button w-10 h-10 flex items-center justify-center relative"
             title="View queue"
           >
             <ListMusic className="w-5 h-5" />
             {queue.length > 1 && (
               <span className="absolute -top-1 -right-1 w-4 h-4 bg-primary text-primary-foreground text-[10px] rounded-full flex items-center justify-center">
                 {queue.length}
               </span>
             )}
           </button>
 
          {/* Video button */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              toggleVideoMode();
            }}
            className="icon-button w-10 h-10 flex items-center justify-center"
            title="Watch video"
          >
            <Video className="w-5 h-5" />
          </button>

          {/* Play/Pause button */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              togglePlay();
            }}
            disabled={isLoading}
            className="icon-button-filled w-10 h-10 flex items-center justify-center disabled:opacity-50"
          >
            {isLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : isPlaying ? (
              <Pause className="w-5 h-5" fill="currentColor" />
            ) : (
              <Play className="w-5 h-5 ml-0.5" fill="currentColor" />
            )}
          </button>
        </div>
      </div>
       
       <QueuePanel isOpen={showQueue} onClose={() => setShowQueue(false)} />
    </div>
  );
}
