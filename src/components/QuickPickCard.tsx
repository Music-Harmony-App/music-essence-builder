import { Play } from 'lucide-react';
import { Song } from '@/types/music';
import { usePlayer } from '@/context/PlayerContext';
import { cn } from '@/lib/utils';

const PLACEHOLDER_IMAGE = 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=100&h=100&fit=crop';

interface QuickPickCardProps {
  song: Song;
  className?: string;
}

export function QuickPickCard({ song, className }: QuickPickCardProps) {
  const { playSong, currentSong, isPlaying } = usePlayer();
  const isCurrentSong = currentSong?.id === song.id;
  
  const handlePlay = () => {
    playSong(song);
  };

  return (
    <button
      onClick={handlePlay}
      className={cn(
        "quick-pick-card w-full group transition-all duration-200",
        isCurrentSong && "ring-1 ring-primary",
        className
      )}
    >
      {/* Album art - left side with no radius */}
      <div className="w-14 h-14 flex-shrink-0 relative overflow-hidden">
        <img
          src={song.albumArt || PLACEHOLDER_IMAGE}
          alt={song.title}
          className="w-full h-full object-cover"
          onError={(e) => {
            (e.target as HTMLImageElement).src = PLACEHOLDER_IMAGE;
          }}
        />
        {/* Play overlay on hover */}
        <div className={cn(
          "absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity",
          isCurrentSong && isPlaying && "opacity-100"
        )}>
          {isCurrentSong && isPlaying ? (
            <div className="flex items-end gap-0.5 h-4">
              <div className="w-1 bg-primary animate-equalizer" style={{ animationDelay: '0ms' }} />
              <div className="w-1 bg-primary animate-equalizer" style={{ animationDelay: '150ms' }} />
              <div className="w-1 bg-primary animate-equalizer" style={{ animationDelay: '300ms' }} />
            </div>
          ) : (
            <Play className="w-5 h-5 text-white" fill="currentColor" />
          )}
        </div>
      </div>
      
      {/* Song info - right side */}
      <div className="flex-1 min-w-0 px-3 py-2 text-left">
        <p className={cn(
          "text-sm font-semibold truncate",
          isCurrentSong ? "text-primary" : "text-foreground"
        )}>
          {song.title}
        </p>
        <p className="text-xs text-muted-foreground truncate">
          {song.artist}
        </p>
      </div>
    </button>
  );
}
