import { Play, Pause, Loader2, Heart } from 'lucide-react';
import { useState, useRef, useCallback } from 'react';
import { usePlayer } from '@/context/PlayerContext';
import { useAuth } from '@/context/AuthContext';
import { useLikedSongs, useLikeSong, useUnlikeSong } from '@/hooks/useLikedSongs';
import { useEnsureSongExists } from '@/hooks/useEnsureSongExists';
import { hapticPress, hapticSuccess } from '@/utils/haptics';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

const PLACEHOLDER = 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=120&h=120&fit=crop';

/**
 * VibeStream Persistent Player Bar (mobile spec).
 * - Sits ABOVE BottomNav (which is 70px tall).
 * - 72px tall, glass background, mini progress line on top.
 * - Album art rotates while playing (20s linear infinite).
 * - Tap surface (excluding play/like) → expand full player.
 */
export function MiniPlayer() {
  const {
    currentSong, isPlaying, isLoading, playerError,
    togglePlay, expandPlayer, progress,
    nextSong, prevSong,
  } = usePlayer();

  const { user } = useAuth();
  const { data: likedSongs } = useLikedSongs();
  const likeMutation = useLikeSong();
  const unlikeMutation = useUnlikeSong();
  const ensureSongMutation = useEnsureSongExists();

  const touchStartX = useRef<number>(0);
  const touchStartY = useRef<number>(0);
  const [swipeOffset, setSwipeOffset] = useState(0);
  const [isSwiping, setIsSwiping] = useState(false);
  const [pop, setPop] = useState(false);

  const songYoutubeId =
    currentSong?.youtubeId ||
    (currentSong?.id.startsWith('yt-') ? currentSong.id.replace('yt-', '') : null);

  const isLiked = !!(currentSong && likedSongs?.some(ls => {
    if (ls.song_id === currentSong.id) return true;
    if (songYoutubeId && ls.songs) return (ls.songs as any).youtube_id === songYoutubeId;
    return false;
  }));

  const handleLikeToggle = useCallback(async () => {
    if (!user || !currentSong) { toast.error('Sign in to like songs'); return; }
    try {
      hapticSuccess();
      setPop(true);
      setTimeout(() => setPop(false), 260);
      const dbSongId = await ensureSongMutation.mutateAsync(currentSong);
      if (isLiked) { unlikeMutation.mutate(dbSongId); }
      else { likeMutation.mutate(dbSongId); }
    } catch { toast.error('Failed to update'); }
  }, [user, currentSong, isLiked, ensureSongMutation, likeMutation, unlikeMutation]);

  const onTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
    setIsSwiping(true);
  }, []);
  const onTouchMove = useCallback((e: React.TouchEvent) => {
    if (!isSwiping) return;
    const dx = e.touches[0].clientX - touchStartX.current;
    const dy = Math.abs(e.touches[0].clientY - touchStartY.current);
    if (dy > 30) { setIsSwiping(false); setSwipeOffset(0); return; }
    setSwipeOffset(dx);
  }, [isSwiping]);
  const onTouchEnd = useCallback(() => {
    if (!isSwiping) return;
    if (swipeOffset > 80)  { hapticPress(); prevSong(); }
    else if (swipeOffset < -80) { hapticPress(); nextSong(); }
    setSwipeOffset(0);
    setIsSwiping(false);
  }, [swipeOffset, isSwiping, nextSong, prevSong]);

  if (!currentSong) return null;
  const albumArt = currentSong.albumArt || PLACEHOLDER;

  return (
    <div
      className="fixed left-0 right-0 z-[90] px-2 md:left-64"
      style={{
        bottom: 'calc(70px + env(safe-area-inset-bottom, 0))',
      }}
    >
      <div
        className="relative max-w-2xl mx-auto rounded-2xl overflow-hidden player-float"
        style={{
          transform: `translateX(${swipeOffset * 0.25}px)`,
          transition: isSwiping ? 'none' : 'transform 0.3s ease-out',
          boxShadow: 'var(--shadow-player)',
        }}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
      >
        {/* Mini progress line (top) */}
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-white/10">
          <div
            className="h-full bg-primary"
            style={{ width: `${Math.max(0, Math.min(100, progress))}%`, transition: 'width 200ms linear' }}
          />
        </div>

        <button
          type="button"
          aria-label="Open now playing"
          onClick={(e) => {
            if ((e.target as HTMLElement).closest('[data-noexpand]')) return;
            expandPlayer();
          }}
          className="w-full flex items-center gap-3 pl-2 pr-2 py-2 text-left"
        >
          {/* Rotating album art */}
          <div
            className={cn(
              'w-14 h-14 flex-shrink-0 rounded-full overflow-hidden bg-bg-card',
              'animate-spin-art', isPlaying ? '' : 'is-paused'
            )}
            style={{ boxShadow: 'inset 0 0 0 2px hsla(0,0%,100%,0.06)' }}
          >
            <img
              src={albumArt}
              alt=""
              className="w-full h-full object-cover"
              onError={(e) => { (e.target as HTMLImageElement).src = PLACEHOLDER; }}
              draggable={false}
            />
          </div>

          {/* Song info */}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-text-primary truncate leading-tight">
              {currentSong.title}
            </p>
            <p className="text-xs text-text-secondary truncate mt-0.5">
              {playerError
                ? <span className="text-destructive">Playback error</span>
                : currentSong.artist}
            </p>
          </div>

          {/* Like */}
          <button
            data-noexpand
            type="button"
            onClick={(e) => { e.stopPropagation(); handleLikeToggle(); }}
            aria-label={isLiked ? 'Unlike' : 'Like'}
            className={cn(
              'w-9 h-9 rounded-full flex items-center justify-center transition-colors press',
              isLiked ? 'text-primary' : 'text-text-secondary'
            )}
          >
            <Heart className={cn('w-[18px] h-[18px]', isLiked && 'fill-current', pop && 'animate-heart-pop')} />
          </button>

          {/* Play / Pause */}
          <button
            data-noexpand
            type="button"
            onClick={(e) => { e.stopPropagation(); hapticPress(); togglePlay(); }}
            disabled={isLoading}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="w-11 h-11 rounded-full bg-primary text-primary-foreground flex items-center justify-center disabled:opacity-50 press"
            style={{ boxShadow: 'var(--shadow-button)' }}
          >
            {isLoading
              ? <Loader2 className="w-5 h-5 animate-spin" />
              : isPlaying
                ? <Pause className="w-5 h-5" fill="currentColor" />
                : <Play className="w-5 h-5 ml-0.5" fill="currentColor" />}
          </button>
        </button>
      </div>
    </div>
  );
}
