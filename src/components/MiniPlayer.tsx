import { Play, Pause, Loader2, AlertCircle } from 'lucide-react';
import { usePlayer } from '@/context/PlayerContext';
import { cn } from '@/lib/utils';

const PLACEHOLDER_IMAGE = 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=100&h=100&fit=crop';

export function MiniPlayer() {
  const { currentSong, isPlaying, isLoading, playerError, togglePlay, expandPlayer, progress } = usePlayer();

  if (!currentSong) return null;

  const albumArt = currentSong.albumArt || PLACEHOLDER_IMAGE;

  return (
    <div 
      className="fixed bottom-16 left-0 right-0 z-30 px-2 pb-1"
      onClick={expandPlayer}
    >
      <div className="glass-strong rounded-xl overflow-hidden shadow-card cursor-pointer">
        {/* Progress bar */}
        <div className="h-0.5 bg-muted">
          <div 
            className={cn(
              "h-full transition-all duration-300",
              playerError ? "bg-destructive" : "bg-primary"
            )}
            style={{ width: `${progress}%` }}
          />
        </div>
        
        <div className="flex items-center gap-3 p-2">
          {/* Album art */}
          <div className="relative w-12 h-12 rounded-lg overflow-hidden flex-shrink-0">
            <img
              src={albumArt}
              alt={currentSong.title}
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).src = PLACEHOLDER_IMAGE;
              }}
            />
            {isPlaying && !playerError && (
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
            {playerError && (
              <div className="absolute inset-0 bg-destructive/20 flex items-center justify-center">
                <AlertCircle className="w-5 h-5 text-destructive" />
              </div>
            )}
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
