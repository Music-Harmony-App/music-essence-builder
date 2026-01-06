import { Play } from 'lucide-react';
import { Song } from '@/data/mockData';
import { usePlayer } from '@/context/PlayerContext';
import { cn } from '@/lib/utils';

interface SongCardProps {
  song: Song;
  showPlayCount?: boolean;
  variant?: 'grid' | 'list';
}

export function SongCard({ song, showPlayCount, variant = 'grid' }: SongCardProps) {
  const { playSong, currentSong, isPlaying } = usePlayer();
  const isCurrentSong = currentSong.id === song.id;

  if (variant === 'list') {
    return (
      <button
        onClick={() => playSong(song)}
        className={cn(
          "flex items-center gap-3 w-full p-2 rounded-xl transition-all duration-200",
          "hover:bg-secondary/50 group",
          isCurrentSong && "bg-secondary/70"
        )}
      >
        <div className="relative w-12 h-12 rounded-lg overflow-hidden flex-shrink-0">
          <img
            src={song.albumArt}
            alt={song.title}
            className="w-full h-full object-cover"
          />
          {isCurrentSong && isPlaying && (
            <div className="absolute inset-0 bg-background/40 flex items-center justify-center">
              <div className="flex gap-0.5">
                {[...Array(3)].map((_, i) => (
                  <div
                    key={i}
                    className="w-0.5 bg-primary rounded-full animate-pulse"
                    style={{
                      height: `${6 + Math.random() * 6}px`,
                      animationDelay: `${i * 0.15}s`,
                    }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
        
        <div className="flex-1 min-w-0 text-left">
          <p className={cn(
            "text-sm font-medium truncate",
            isCurrentSong ? "text-primary" : "text-foreground"
          )}>
            {song.title}
          </p>
          <p className="text-xs text-muted-foreground truncate">
            {song.artist} • {song.duration}
          </p>
        </div>

        {showPlayCount && (
          <span className="text-xs text-muted-foreground mr-2">
            {song.plays}
          </span>
        )}
      </button>
    );
  }

  return (
    <button
      onClick={() => playSong(song)}
      className="group flex flex-col gap-2 card-hover"
    >
      <div className="relative aspect-square rounded-xl overflow-hidden bg-secondary">
        <img
          src={song.albumArt}
          alt={song.title}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        
        {/* Play overlay */}
        <div className="absolute inset-0 bg-background/40 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center">
          <div className="w-12 h-12 rounded-full bg-foreground flex items-center justify-center transform scale-90 group-hover:scale-100 transition-transform">
            <Play className="w-6 h-6 text-background ml-0.5" fill="currentColor" />
          </div>
        </div>

        {/* Progress indicator for current song */}
        {isCurrentSong && (
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-background/30">
            <div className="h-full bg-primary w-1/3" />
          </div>
        )}
      </div>
      
      <div className="text-left px-1">
        <p className={cn(
          "text-sm font-medium truncate",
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
