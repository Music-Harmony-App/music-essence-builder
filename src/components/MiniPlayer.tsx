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
      className="fixed bottom-24 left-4 right-4 z-30"
      onClick={expandPlayer}
    >
      <div className="glass-purple rounded-2xl overflow-hidden shadow-lg cursor-pointer hover:scale-[1.01] transition-transform">
        {/* Progress bar at top */}
        <div className="h-1 bg-muted/30">
          <div 
            className={cn(
              "h-full transition-all duration-300",
              playerError ? "bg-destructive" : "bg-primary"
            )}
            style={{ width: `${progress}%` }}
          />
        </div>
        
        <div className="flex items-center gap-4 p-3">
          {/* Circular album art */}
          <div className={cn(
            "relative w-12 h-12 rounded-full overflow-hidden flex-shrink-0",
            "ring-2",
            isPlaying && !playerError ? "ring-primary glow-sm" : "ring-border/30"
          )}>
            <img
              src={albumArt}
              alt={currentSong.title}
              className={cn(
                "w-full h-full object-cover",
                isPlaying && !playerError && "animate-spin-slow"
              )}
              onError={(e) => {
                (e.target as HTMLImageElement).src = PLACEHOLDER_IMAGE;
              }}
            />
            {playerError && (
              <div className="absolute inset-0 bg-destructive/30 flex items-center justify-center">
                <AlertCircle className="w-5 h-5 text-destructive" />
              </div>
            )}
          </div>

          {/* Song info */}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-foreground truncate">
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
              "w-12 h-12 flex items-center justify-center rounded-full",
              "bg-primary text-primary-foreground",
              "transition-all duration-300 hover:scale-105 active:scale-95",
              "disabled:opacity-50 glow-sm"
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