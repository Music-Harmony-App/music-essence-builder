import { Play, Pause, Loader2 } from 'lucide-react';
import { usePlayer } from '@/context/PlayerContext';
import { cn } from '@/lib/utils';

export function MiniPlayer() {
  const { currentSong, isPlaying, isLoading, togglePlay, expandPlayer, progress } = usePlayer();

  if (!currentSong) return null;

  return (
    <div 
      className="fixed bottom-16 left-0 right-0 z-30 px-2 pb-1"
      onClick={expandPlayer}
    >
      <div className="glass-strong rounded-xl overflow-hidden shadow-card cursor-pointer">
        {/* Progress bar */}
        <div className="h-0.5 bg-muted">
          <div 
            className="h-full bg-primary transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
        
        <div className="flex items-center gap-3 p-2">
          {/* Album art */}
          <div className="relative w-12 h-12 rounded-lg overflow-hidden flex-shrink-0">
            <img
              src={currentSong.albumArt}
              alt={currentSong.title}
              className="w-full h-full object-cover"
            />
            {isPlaying && (
              <div className="absolute inset-0 bg-background/20 flex items-center justify-center">
                <div className="flex gap-0.5">
                  {[...Array(3)].map((_, i) => (
                    <div
                      key={i}
                      className="w-0.5 bg-primary rounded-full animate-pulse"
                      style={{
                        height: `${8 + Math.random() * 8}px`,
                        animationDelay: `${i * 0.15}s`,
                      }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Song info */}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-foreground truncate">
              {currentSong.title}
            </p>
            <p className="text-xs text-muted-foreground truncate">
              {currentSong.artist}
            </p>
          </div>

          {/* Play/Pause button */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              togglePlay();
            }}
            disabled={isLoading}
            className={cn(
              "w-10 h-10 flex items-center justify-center rounded-full",
              "bg-foreground text-background",
              "transition-all duration-200 hover:scale-105 active:scale-95",
              "disabled:opacity-50"
            )}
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
    </div>
  );
}
