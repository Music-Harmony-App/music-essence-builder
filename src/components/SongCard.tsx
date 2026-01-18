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
  showIndex?: number;
}

export function SongCard({ song, showPlayCount, variant = 'grid', showIndex }: SongCardProps) {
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

  // List variant - like Metrolist's song list items
  if (variant === 'list') {
    return (
      <button
        onClick={() => playSong(song)}
        className={cn(
          "flex items-center gap-3 w-full p-3 rounded-xl transition-colors",
          "hover:bg-secondary/60",
          isCurrentSong && "bg-primary/10"
        )}
      >
        {/* Track number */}
        {showIndex !== undefined && (
          <span className="w-6 text-center text-sm text-muted-foreground font-medium">
            {showIndex}
          </span>
        )}
        
        {/* Album art - rounded corners like Metrolist */}
        <div className="relative w-12 h-12 rounded-lg overflow-hidden flex-shrink-0">
          <img
            src={albumArt}
            alt={song.title}
            className="w-full h-full object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).src = PLACEHOLDER_IMAGE;
            }}
          />
          {isCurrentSong && isPlaying && (
            <div className="absolute inset-0 bg-background/60 flex items-center justify-center">
              <div className="flex gap-0.5 items-end">
                {[...Array(3)].map((_, i) => (
                  <div
                    key={i}
                    className="w-0.5 bg-primary rounded-full animate-equalizer"
                    style={{ animationDelay: `${i * 0.15}s` }}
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
          <p className="text-xs text-muted-foreground truncate mt-0.5">
            {song.artist}
          </p>
        </div>

        <span className="text-xs text-muted-foreground">
          {song.duration}
        </span>

        {/* More menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
            <button className="icon-button p-2">
              <MoreVertical className="w-4 h-4 text-muted-foreground" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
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

  // Grid variant - like Metrolist's horizontal carousels
  return (
    <>
      <button
        onClick={() => playSong(song)}
        className="group flex flex-col gap-2 w-full"
      >
        <div className={cn(
          "relative aspect-square rounded-xl overflow-hidden bg-secondary",
          isCurrentSong && "ring-2 ring-primary"
        )}>
          <img
            src={albumArt}
            alt={song.title}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            onError={(e) => {
              (e.target as HTMLImageElement).src = PLACEHOLDER_IMAGE;
            }}
          />
          
          {/* Play overlay on hover */}
          <div className="absolute inset-0 flex items-center justify-center bg-background/40 opacity-0 group-hover:opacity-100 transition-opacity">
            <div className="w-12 h-12 rounded-full flex items-center justify-center bg-primary text-primary-foreground">
              {isCurrentSong && isPlaying ? (
                <Pause className="w-5 h-5" fill="currentColor" />
              ) : (
                <Play className="w-5 h-5 ml-0.5" fill="currentColor" />
              )}
            </div>
          </div>

          {/* Like button */}
          {user && (
            <button
              onClick={handleLike}
              className={cn(
                "absolute top-2 right-2 p-2 rounded-full",
                "bg-background/70 backdrop-blur-sm",
                "opacity-0 group-hover:opacity-100 transition-opacity"
              )}
            >
              <Heart className={cn(
                "w-4 h-4",
                isLiked ? "fill-primary text-primary" : "text-foreground"
              )} />
            </button>
          )}
        </div>
        
        <div className="text-left">
          <p className={cn(
            "text-sm font-medium truncate",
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
