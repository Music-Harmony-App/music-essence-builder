import { MoreVertical, Play } from 'lucide-react';
import { Song } from '@/types/music';
import { usePlayer } from '@/context/PlayerContext';
import { cn } from '@/lib/utils';
import { useState } from 'react';
import { SongOptionsSheet } from '@/components/SongOptionsSheet';

const PLACEHOLDER_IMAGE = 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=100&h=100&fit=crop';

interface SongRowProps {
  song: Song;
  index?: number;
  showIndex?: boolean;
  showDuration?: boolean;
  showMenu?: boolean;
  className?: string;
}

export function SongRow({ 
  song, 
  index,
  showIndex = false,
  showDuration = true,
  showMenu = true,
  className 
}: SongRowProps) {
  const { playSong, currentSong, isPlaying } = usePlayer();
  const [showOptions, setShowOptions] = useState(false);
  const isCurrentSong = currentSong?.id === song.id;
  
  const handlePlay = () => {
    playSong(song);
  };

  const handleMenuClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowOptions(true);
  };

  return (
    <>
      <div
        onClick={handlePlay}
        className={cn(
          "song-row group cursor-pointer",
          isCurrentSong && "bg-surface-container",
          className
        )}
      >
        {/* Index number */}
        {showIndex && index !== undefined && (
          <div className="w-6 flex-shrink-0 flex items-center justify-center">
            {isCurrentSong && isPlaying ? (
              <div className="flex items-end gap-0.5 h-4">
                <div className="w-0.5 bg-primary animate-equalizer" style={{ animationDelay: '0ms' }} />
                <div className="w-0.5 bg-primary animate-equalizer" style={{ animationDelay: '150ms' }} />
                <div className="w-0.5 bg-primary animate-equalizer" style={{ animationDelay: '300ms' }} />
              </div>
            ) : (
              <span className={cn(
                "text-sm font-medium",
                isCurrentSong ? "text-primary" : "text-muted-foreground"
              )}>
                {index}
              </span>
            )}
          </div>
        )}

        {/* Album art */}
        <div className="w-12 h-12 flex-shrink-0 rounded overflow-hidden relative group">
          <img
            src={song.albumArt || PLACEHOLDER_IMAGE}
            alt={song.title}
            className="w-full h-full object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).src = PLACEHOLDER_IMAGE;
            }}
          />
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
            <Play className="w-5 h-5 text-white" fill="currentColor" />
          </div>
        </div>

        {/* Song info */}
        <div className="flex-1 min-w-0">
          <p className={cn(
            "text-sm font-medium truncate",
            isCurrentSong ? "text-primary" : "text-foreground"
          )}>
            {song.title}
          </p>
          <p className="text-xs text-muted-foreground truncate flex items-center gap-1">
            {song.id.startsWith('jamendo-') && (
              <span className="badge-jamendo">J</span>
            )}
            {(song.id.startsWith('yt-') || song.youtubeId) && (
              <span className="badge-yt">YT</span>
            )}
            {song.artist}
            {song.album && ` • ${song.album}`}
          </p>
        </div>

        {/* Duration */}
        {showDuration && (
          <span className="text-xs text-muted-foreground flex-shrink-0">
            {song.duration}
          </span>
        )}

        {/* Menu button */}
        {showMenu && (
          <button
            onClick={handleMenuClick}
            className="icon-button w-10 h-10"
          >
            <MoreVertical className="w-5 h-5" />
          </button>
        )}
      </div>

      <SongOptionsSheet
        song={song}
        isOpen={showOptions}
        onClose={() => setShowOptions(false)}
      />
    </>
  );
}
