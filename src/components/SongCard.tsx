import { useState } from 'react';
import { Play, Heart, MoreVertical, ListPlus, Pause } from 'lucide-react';
import { Song } from '@/types/music';
import { usePlayer } from '@/context/PlayerContext';
import { useAuth } from '@/context/AuthContext';
import { useLikedSongs, useLikeSong, useUnlikeSong } from '@/hooks/useLikedSongs';
import { AddToPlaylistModal } from '@/components/AddToPlaylistModal';
import { cn } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const PLACEHOLDER_IMAGE = 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=300&h=300&fit=crop';

interface SongCardProps {
  song: Song;
  showPlayCount?: boolean;
  variant?: 'grid' | 'list';
}

export function SongCard({ song, showPlayCount, variant = 'grid' }: SongCardProps) {
  const { playSong, currentSong, isPlaying, progress, togglePlay } = usePlayer();
  const { user } = useAuth();
  const { data: likedSongs } = useLikedSongs();
  const likeSongMutation = useLikeSong();
  const unlikeSongMutation = useUnlikeSong();
  const [showPlaylistModal, setShowPlaylistModal] = useState(false);
  
  const isCurrentSong = currentSong?.id === song.id;
  const isLiked = likedSongs?.some(ls => ls.song_id === song.id);
  const albumArt = song.albumArt || PLACEHOLDER_IMAGE;

  const handleLike = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user) return;
    
    if (isLiked) {
      unlikeSongMutation.mutate(song.id);
    } else {
      likeSongMutation.mutate(song.id);
    }
  };

  const handleAddToPlaylist = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowPlaylistModal(true);
  };

  const handlePlayPause = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isCurrentSong) {
      togglePlay();
    } else {
      playSong(song);
    }
  };

  if (variant === 'list') {
    return (
      <button
        onClick={() => playSong(song)}
        className={cn(
          "flex items-center gap-4 w-full p-3 rounded-2xl transition-all duration-300",
          "hover:bg-secondary/50 group",
          isCurrentSong && "bg-primary/10 border border-primary/20"
        )}
      >
        {/* Circular album art */}
        <div className="relative w-14 h-14 rounded-full overflow-hidden flex-shrink-0 ring-2 ring-border/30">
          <img
            src={albumArt}
            alt={song.title}
            className="w-full h-full object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).src = PLACEHOLDER_IMAGE;
            }}
          />
          {isCurrentSong && isPlaying && (
            <div className="absolute inset-0 bg-background/40 flex items-center justify-center">
              <div className="flex gap-0.5 items-end">
                {[...Array(3)].map((_, i) => (
                  <div
                    key={i}
                    className="w-0.5 bg-primary rounded-full animate-equalizer"
                    style={{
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
            "text-sm font-semibold truncate",
            isCurrentSong ? "text-primary" : "text-foreground"
          )}>
            {song.title}
          </p>
          <p className="text-xs text-muted-foreground truncate mt-0.5">
            {song.artist} • {song.duration}
          </p>
        </div>

        {showPlayCount && (
          <span className="text-xs text-muted-foreground mr-2">
            {song.plays}
          </span>
        )}

        {/* Play button */}
        <button
          onClick={handlePlayPause}
          className={cn(
            "w-10 h-10 rounded-full flex items-center justify-center transition-all",
            "bg-primary text-primary-foreground",
            "opacity-0 group-hover:opacity-100",
            isCurrentSong && "opacity-100"
          )}
        >
          {isCurrentSong && isPlaying ? (
            <Pause className="w-4 h-4" fill="currentColor" />
          ) : (
            <Play className="w-4 h-4 ml-0.5" fill="currentColor" />
          )}
        </button>

        {/* Actions menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
            <button className="p-2 opacity-0 group-hover:opacity-100 hover:bg-secondary rounded-full transition-all">
              <MoreVertical className="w-4 h-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="glass-strong">
            <DropdownMenuItem onClick={handleLike}>
              <Heart className={cn("w-4 h-4 mr-2", isLiked && "fill-primary text-primary")} />
              {isLiked ? 'Unlike' : 'Like'}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleAddToPlaylist}>
              <ListPlus className="w-4 h-4 mr-2" />
              Add to playlist
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <AddToPlaylistModal
          isOpen={showPlaylistModal}
          onClose={() => setShowPlaylistModal(false)}
          song={song}
        />
      </button>
    );
  }

  return (
    <>
      <button
        onClick={() => playSong(song)}
        className="group flex flex-col gap-3 card-hover relative"
      >
        <div className={cn(
          "relative aspect-square rounded-[20px] overflow-hidden bg-secondary",
          isCurrentSong && "ring-2 ring-primary glow-sm"
        )}>
          <img
            src={albumArt}
            alt={song.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
            onError={(e) => {
              (e.target as HTMLImageElement).src = PLACEHOLDER_IMAGE;
            }}
          />
          
          {/* Gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-background/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          
          {/* Play overlay */}
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            <div className={cn(
              "w-14 h-14 rounded-full flex items-center justify-center",
              "bg-primary text-primary-foreground",
              "transform scale-75 group-hover:scale-100 transition-transform duration-300",
              "glow-primary"
            )}>
              {isCurrentSong && isPlaying ? (
                <Pause className="w-6 h-6" fill="currentColor" />
              ) : (
                <Play className="w-6 h-6 ml-1" fill="currentColor" />
              )}
            </div>
          </div>

          {/* Like button */}
          {user && (
            <button
              onClick={handleLike}
              className={cn(
                "absolute top-3 right-3 p-2 rounded-full",
                "bg-background/60 backdrop-blur-sm",
                "opacity-0 group-hover:opacity-100 transition-all duration-300",
                "hover:scale-110 hover:bg-background/80"
              )}
            >
              <Heart className={cn(
                "w-4 h-4",
                isLiked ? "fill-primary text-primary" : "text-foreground"
              )} />
            </button>
          )}

          {/* Progress indicator for current song */}
          {isCurrentSong && (
            <div className="absolute bottom-0 left-0 right-0 h-1 bg-background/30">
              <div 
                className="h-full bg-primary transition-all duration-300" 
                style={{ width: `${progress}%` }}
              />
            </div>
          )}
        </div>
        
        <div className="text-left px-1">
          <p className={cn(
            "text-sm font-semibold truncate",
            isCurrentSong ? "text-primary" : "text-foreground"
          )}>
            {song.title}
          </p>
          <p className="text-xs text-muted-foreground truncate mt-0.5">
            {song.artist}
          </p>
        </div>
      </button>

      <AddToPlaylistModal
        isOpen={showPlaylistModal}
        onClose={() => setShowPlaylistModal(false)}
        song={song}
      />
    </>
  );
}