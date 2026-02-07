import { Play, Pause, Loader2, SkipForward, Heart } from 'lucide-react';
import { useState, useRef, useCallback } from 'react';
import { usePlayer } from '@/context/PlayerContext';
import { useAuth } from '@/context/AuthContext';
import { useLikedSongs, useLikeSong, useUnlikeSong } from '@/hooks/useLikedSongs';
import { useEnsureSongExists } from '@/hooks/useEnsureSongExists';
import { hapticPress, hapticSuccess } from '@/utils/haptics';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

const PLACEHOLDER_IMAGE = 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=100&h=100&fit=crop';

export function MiniPlayer() {
  const { 
    currentSong, 
    isPlaying, 
    isLoading, 
    playerError, 
    togglePlay, 
    expandPlayer, 
    progress,
    nextSong,
    prevSong,
  } = usePlayer();
  
  const { user } = useAuth();
  const { data: likedSongs } = useLikedSongs();
  const likeSongMutation = useLikeSong();
  const unlikeSongMutation = useUnlikeSong();
  const ensureSongMutation = useEnsureSongExists();
  
  // Swipe gesture state
  const touchStartX = useRef<number>(0);
  const touchStartY = useRef<number>(0);
  const [swipeOffset, setSwipeOffset] = useState(0);
  const [isSwiping, setIsSwiping] = useState(false);

  // Check if liked
  const songYoutubeId = currentSong?.youtubeId || (currentSong?.id.startsWith('yt-') ? currentSong.id.replace('yt-', '') : null);
  const isLiked = currentSong && likedSongs?.some(ls => {
    if (ls.song_id === currentSong.id) return true;
    if (songYoutubeId && ls.songs) {
      return (ls.songs as any).youtube_id === songYoutubeId;
    }
    return false;
  });

  const handleDoubleTap = useCallback(async () => {
    if (!user || !currentSong) {
      toast.error('Sign in to like songs');
      return;
    }
    
    try {
      hapticSuccess();
      const dbSongId = await ensureSongMutation.mutateAsync(currentSong);
      if (isLiked) {
        unlikeSongMutation.mutate(dbSongId);
        toast.success('Removed from liked songs');
      } else {
        likeSongMutation.mutate(dbSongId);
        toast.success('Added to liked songs');
      }
    } catch (error) {
      toast.error('Failed to update');
    }
  }, [user, currentSong, isLiked, ensureSongMutation, likeSongMutation, unlikeSongMutation]);

  // Touch handlers for swipe gestures
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
    setIsSwiping(true);
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!isSwiping) return;
    const deltaX = e.touches[0].clientX - touchStartX.current;
    const deltaY = Math.abs(e.touches[0].clientY - touchStartY.current);
    
    // Only horizontal swipe
    if (deltaY > 30) {
      setIsSwiping(false);
      setSwipeOffset(0);
      return;
    }
    
    setSwipeOffset(deltaX);
  }, [isSwiping]);

  const handleTouchEnd = useCallback(() => {
    if (!isSwiping) return;
    
    const threshold = 80;
    if (swipeOffset > threshold) {
      hapticPress();
      prevSong();
    } else if (swipeOffset < -threshold) {
      hapticPress();
      nextSong();
    }
    
    setSwipeOffset(0);
    setIsSwiping(false);
  }, [swipeOffset, isSwiping, nextSong, prevSong]);

  if (!currentSong) return null;

  const albumArt = currentSong.albumArt || PLACEHOLDER_IMAGE;

  return (
    <div className="fixed bottom-16 left-0 right-0 z-30 px-3 pb-2 safe-area-bottom">
      <div 
        className="bg-card rounded-2xl shadow-lg border border-border overflow-hidden"
        style={{
          transform: `translateX(${swipeOffset * 0.3}px)`,
          transition: isSwiping ? 'none' : 'transform 0.3s ease-out',
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* Progress bar on top */}
        <div className="h-1 bg-muted">
          <div 
            className="h-full bg-primary transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
        
        <div 
          className="flex items-center gap-3 p-2.5 pr-3"
          onClick={(e) => {
            if ((e.target as HTMLElement).closest('button')) return;
            expandPlayer();
          }}
        >
          {/* Album art */}
          <div 
            className="relative w-12 h-12 flex-shrink-0 rounded-lg overflow-hidden shadow-sm"
            onDoubleClick={handleDoubleTap}
          >
            <img
              src={albumArt}
              alt={currentSong.title}
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).src = PLACEHOLDER_IMAGE;
              }}
            />
            {isLiked && (
              <div className="absolute bottom-0.5 right-0.5 bg-background/80 rounded-full p-0.5">
                <Heart className="w-2.5 h-2.5 text-primary fill-primary" />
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
              hapticPress();
              togglePlay();
            }}
            disabled={isLoading}
            className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-md disabled:opacity-50 active:scale-95 transition-transform"
          >
            {isLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : isPlaying ? (
              <Pause className="w-5 h-5" fill="currentColor" />
            ) : (
              <Play className="w-5 h-5 ml-0.5" fill="currentColor" />
            )}
          </button>

          {/* Next button */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              hapticPress();
              nextSong();
            }}
            className="w-9 h-9 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground active:scale-95 transition-all"
          >
            <SkipForward className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
