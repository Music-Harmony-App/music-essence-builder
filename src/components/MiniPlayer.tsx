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
    currentSong, isPlaying, isLoading, playerError, togglePlay, expandPlayer, progress, nextSong, prevSong,
  } = usePlayer();
  
  const { user } = useAuth();
  const { data: likedSongs } = useLikedSongs();
  const likeSongMutation = useLikeSong();
  const unlikeSongMutation = useUnlikeSong();
  const ensureSongMutation = useEnsureSongExists();
  
  const touchStartX = useRef<number>(0);
  const touchStartY = useRef<number>(0);
  const [swipeOffset, setSwipeOffset] = useState(0);
  const [isSwiping, setIsSwiping] = useState(false);

  const songYoutubeId = currentSong?.youtubeId || (currentSong?.id.startsWith('yt-') ? currentSong.id.replace('yt-', '') : null);
  const isLiked = currentSong && likedSongs?.some(ls => {
    if (ls.song_id === currentSong.id) return true;
    if (songYoutubeId && ls.songs) return (ls.songs as any).youtube_id === songYoutubeId;
    return false;
  });

  const handleDoubleTap = useCallback(async () => {
    if (!user || !currentSong) { toast.error('Sign in to like songs'); return; }
    try {
      hapticSuccess();
      const dbSongId = await ensureSongMutation.mutateAsync(currentSong);
      if (isLiked) { unlikeSongMutation.mutate(dbSongId); toast.success('Removed from liked songs'); }
      else { likeSongMutation.mutate(dbSongId); toast.success('Added to liked songs'); }
    } catch { toast.error('Failed to update'); }
  }, [user, currentSong, isLiked, ensureSongMutation, likeSongMutation, unlikeSongMutation]);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
    setIsSwiping(true);
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!isSwiping) return;
    const deltaX = e.touches[0].clientX - touchStartX.current;
    const deltaY = Math.abs(e.touches[0].clientY - touchStartY.current);
    if (deltaY > 30) { setIsSwiping(false); setSwipeOffset(0); return; }
    setSwipeOffset(deltaX);
  }, [isSwiping]);

  const handleTouchEnd = useCallback(() => {
    if (!isSwiping) return;
    if (swipeOffset > 80) { hapticPress(); prevSong(); }
    else if (swipeOffset < -80) { hapticPress(); nextSong(); }
    setSwipeOffset(0);
    setIsSwiping(false);
  }, [swipeOffset, isSwiping, nextSong, prevSong]);

  if (!currentSong) return null;

  const albumArt = currentSong.albumArt || PLACEHOLDER_IMAGE;

  return (
    <div className="fixed bottom-[70px] left-0 right-0 z-30 px-3 pb-1">
      <div 
        className="bg-card rounded-2xl overflow-hidden border border-border/50"
        style={{
          transform: `translateX(${swipeOffset * 0.3}px)`,
          transition: isSwiping ? 'none' : 'transform 0.3s ease-out',
          boxShadow: '0 -2px 16px hsla(0, 0%, 0%, 0.06), 0 2px 8px hsla(0, 0%, 0%, 0.04)',
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* Progress bar */}
        <div className="h-[2px] bg-border">
          <div className="h-full bg-primary rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
        </div>
        
        <div 
          className="flex items-center gap-3 px-3 py-2.5"
          onClick={(e) => { if ((e.target as HTMLElement).closest('button')) return; expandPlayer(); }}
        >
          <div className="relative w-11 h-11 flex-shrink-0 rounded-xl overflow-hidden shadow-sm" onDoubleClick={handleDoubleTap}>
            <img src={albumArt} alt={currentSong.title} className="w-full h-full object-cover"
              onError={(e) => { (e.target as HTMLImageElement).src = PLACEHOLDER_IMAGE; }} />
          </div>

          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-foreground truncate">{currentSong.title}</p>
            <p className="text-xs text-muted-foreground truncate">
              {playerError ? <span className="text-destructive">Playback error</span> : currentSong.artist}
            </p>
          </div>

          {/* Like button */}
          <button
            onClick={(e) => { e.stopPropagation(); handleDoubleTap(); }}
            className={cn("p-1.5 rounded-full transition-colors", isLiked ? "text-primary" : "text-muted-foreground")}
          >
            <Heart className={cn("w-4 h-4", isLiked && "fill-current")} />
          </button>

          {/* Play/Pause */}
          <button
            onClick={(e) => { e.stopPropagation(); hapticPress(); togglePlay(); }}
            disabled={isLoading}
            className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center disabled:opacity-50 active:scale-95 transition-all"
            style={{ boxShadow: '0 4px 12px hsla(351, 100%, 59%, 0.3)' }}
          >
            {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : isPlaying ? <Pause className="w-4 h-4" fill="currentColor" /> : <Play className="w-4 h-4 ml-0.5" fill="currentColor" />}
          </button>
        </div>
      </div>
    </div>
  );
}
