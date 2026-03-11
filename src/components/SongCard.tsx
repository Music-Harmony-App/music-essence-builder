import { useState } from 'react';
import { Play, Heart, MoreVertical, Pause, Loader2 } from 'lucide-react';
import { Song } from '@/types/music';
import { usePlayer } from '@/context/PlayerContext';
import { useAuth } from '@/context/AuthContext';
import { useLikedSongs, useLikeSong, useUnlikeSong } from '@/hooks/useLikedSongs';
import { useEnsureSongExists } from '@/hooks/useEnsureSongExists';
import { SongOptionsSheet } from '@/components/SongOptionsSheet';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

const PLACEHOLDER_IMAGE = 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=300&h=300&fit=crop';

interface SongCardProps {
  song: Song;
  showPlayCount?: boolean;
  variant?: 'grid' | 'list';
  showIndex?: number;
}

export function SongCard({ song, showPlayCount, variant = 'grid', showIndex }: SongCardProps) {
  const { playSong, currentSong, isPlaying, togglePlay } = usePlayer();
  const { user } = useAuth();
  const { data: likedSongs } = useLikedSongs();
  const likeSongMutation = useLikeSong();
  const unlikeSongMutation = useUnlikeSong();
  const ensureSongMutation = useEnsureSongExists();
  const [showOptionsSheet, setShowOptionsSheet] = useState(false);
  const [isLiking, setIsLiking] = useState(false);
  
  const isCurrentSong = currentSong?.id === song.id;
  // Check if liked by comparing song_id or YouTube ID
  const songYoutubeId = song.youtubeId || (song.id.startsWith('yt-') ? song.id.replace('yt-', '') : null);
  const isLiked = likedSongs?.some(ls => {
    if (ls.song_id === song.id) return true;
    if (songYoutubeId && ls.songs) {
      return (ls.songs as any).youtube_id === songYoutubeId;
    }
    return false;
  });
  const albumArt = song.albumArt || PLACEHOLDER_IMAGE;

  const handleLike = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user) {
      toast.error('Sign in to like songs');
      return;
    }
    
    setIsLiking(true);
    try {
      // First ensure the song exists in the database
      const dbSongId = await ensureSongMutation.mutateAsync(song);
      
      if (isLiked) {
        unlikeSongMutation.mutate(dbSongId);
      } else {
        likeSongMutation.mutate(dbSongId);
      }
    } catch (error) {
      console.error('Failed to like song:', error);
      toast.error('Failed to like song');
    } finally {
      setIsLiking(false);
    }
  };

  const handleOpenOptions = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowOptionsSheet(true);
  };

  // List variant - like Metrolist's song list items
  if (variant === 'list') {
    return (
      <>
        <button
          onClick={() => playSong(song)}
          className={cn(
            "flex items-center gap-3 w-full p-3 rounded-xl transition-colors",
            "hover:bg-secondary/60 active:scale-[0.99]",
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
                <div className="flex gap-0.5 items-end h-4">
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
            <p className="text-xs text-muted-foreground truncate mt-0.5 flex items-center gap-1">
              {song.id.startsWith('jamendo-') && <span className="badge-jamendo">J</span>}
              {(song.id.startsWith('yt-') || song.youtubeId) && <span className="badge-yt">YT</span>}
              {song.artist}
            </p>
          </div>

          <span className="text-xs text-muted-foreground">
            {song.duration}
          </span>

          {/* More menu */}
          <button 
            onClick={handleOpenOptions}
            className="icon-button p-2 hover:bg-secondary rounded-full transition-colors"
          >
            <MoreVertical className="w-4 h-4 text-muted-foreground" />
          </button>
        </button>

        <SongOptionsSheet
          song={song}
          isOpen={showOptionsSheet}
          onClose={() => setShowOptionsSheet(false)}
        />
      </>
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
            <div className="w-12 h-12 rounded-full flex items-center justify-center bg-primary text-primary-foreground shadow-lg">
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
              disabled={isLiking}
              className={cn(
                "absolute top-2 right-2 p-2 rounded-full",
                "bg-background/70 backdrop-blur-sm",
                "opacity-0 group-hover:opacity-100 transition-opacity",
                isLiking && "opacity-100"
              )}
            >
              {isLiking ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Heart className={cn(
                  "w-4 h-4",
                  isLiked ? "fill-primary text-primary" : "text-foreground"
                )} />
              )}
            </button>
          )}

          {/* More options button */}
          <button
            onClick={handleOpenOptions}
            className={cn(
              "absolute bottom-2 right-2 p-2 rounded-full",
              "bg-background/70 backdrop-blur-sm",
              "opacity-0 group-hover:opacity-100 transition-opacity"
            )}
          >
            <MoreVertical className="w-4 h-4 text-foreground" />
          </button>
        </div>
        
        <div className="text-left">
          <p className={cn(
            "text-sm font-medium truncate",
            isCurrentSong ? "text-primary" : "text-foreground"
          )}>
            {song.title}
          </p>
          <p className="text-xs text-muted-foreground truncate mt-0.5 flex items-center gap-1">
            {song.id.startsWith('jamendo-') && <span className="badge-jamendo">J</span>}
            {(song.id.startsWith('yt-') || song.youtubeId) && <span className="badge-yt">YT</span>}
            {song.artist}
          </p>
        </div>
      </button>

      <SongOptionsSheet
        song={song}
        isOpen={showOptionsSheet}
        onClose={() => setShowOptionsSheet(false)}
      />
    </>
  );
}
