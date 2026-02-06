import { useState, useEffect, useRef, useCallback } from 'react';
import { 
  ChevronDown, 
  Play, 
  Pause, 
  SkipBack, 
  SkipForward,
  Shuffle,
  Repeat,
  Repeat1,
  Heart,
  Loader2,
  Volume2,
  VolumeX,
  AlertCircle,
  Video,
  Moon,
  Mic2,
  MoreVertical,
  ListMusic,
  Share2,
} from 'lucide-react';
import { usePlayer } from '@/context/PlayerContext';
import { useAuth } from '@/context/AuthContext';
import { useLikedSongs, useLikeSong, useUnlikeSong } from '@/hooks/useLikedSongs';
import { useEnsureSongExists } from '@/hooks/useEnsureSongExists';
import { cn } from '@/lib/utils';
import { Slider } from '@/components/ui/slider';
import { LyricsDisplay } from '@/components/LyricsDisplay';
import { SleepTimerModal } from '@/components/SleepTimerModal';
import { SongOptionsSheet } from '@/components/SongOptionsSheet';
import { QueuePanel } from '@/components/QueuePanel';
import { toast } from 'sonner';

const PLACEHOLDER_IMAGE = 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=400&h=400&fit=crop';

export function FullPlayer() {
  const {
    currentSong,
    isPlaying,
    progress,
    isShuffled,
    repeatMode,
    isLoading,
    currentTime,
    duration,
    volume,
    playerError,
    sleepTimerEnd,
    queue,
    togglePlay,
    nextSong,
    prevSong,
    seek,
    setVolume,
    toggleShuffle,
    cycleRepeat,
    minimizePlayer,
    isPlayerExpanded,
    clearError,
    toggleVideoMode,
    setSleepTimer,
  } = usePlayer();

  const { user } = useAuth();
  const { data: likedSongs } = useLikedSongs();
  const likeSongMutation = useLikeSong();
  const unlikeSongMutation = useUnlikeSong();
  const ensureSongMutation = useEnsureSongExists();

  const [showLyrics, setShowLyrics] = useState(false);
  const [showSleepTimer, setShowSleepTimer] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [showQueue, setShowQueue] = useState(false);
  const [sleepTimeRemaining, setSleepTimeRemaining] = useState<string | null>(null);
  const [isLiking, setIsLiking] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  
  // Swipe gesture state for album art
  const touchStartX = useRef<number>(0);
  const touchStartY = useRef<number>(0);
  const [swipeOffset, setSwipeOffset] = useState(0);
  const [isSwiping, setIsSwiping] = useState(false);
  
  // Double tap detection
  const lastTapTime = useRef<number>(0);

  // Check if liked
  const songYoutubeId = currentSong?.youtubeId || (currentSong?.id.startsWith('yt-') ? currentSong.id.replace('yt-', '') : null);
  const isLiked = currentSong && likedSongs?.some(ls => {
    if (ls.song_id === currentSong.id) return true;
    if (songYoutubeId && ls.songs) {
      return (ls.songs as any).youtube_id === songYoutubeId;
    }
    return false;
  });

  // Update sleep timer display
  useEffect(() => {
    if (!sleepTimerEnd) {
      setSleepTimeRemaining(null);
      return;
    }

    const updateRemaining = () => {
      const remaining = sleepTimerEnd - Date.now();
      if (remaining <= 0) {
        setSleepTimeRemaining(null);
        return;
      }
      const minutes = Math.floor(remaining / 60000);
      const seconds = Math.floor((remaining % 60000) / 1000);
      setSleepTimeRemaining(`${minutes}:${seconds.toString().padStart(2, '0')}`);
    };

    updateRemaining();
    const interval = setInterval(updateRemaining, 1000);
    return () => clearInterval(interval);
  }, [sleepTimerEnd]);

  const handleLike = async () => {
    if (!user || !currentSong) {
      toast.error('Please sign in to like songs');
      return;
    }
    
    setIsLiking(true);
    try {
      const dbSongId = await ensureSongMutation.mutateAsync(currentSong);
      
      if (isLiked) {
        unlikeSongMutation.mutate(dbSongId);
        toast.success('Removed from liked songs');
      } else {
        likeSongMutation.mutate(dbSongId);
        toast.success('Added to liked songs');
      }
    } catch (error) {
      console.error('Failed to like song:', error);
      toast.error('Failed to like song');
    } finally {
      setIsLiking(false);
    }
  };

  // Double-tap to like on album art
  const handleAlbumArtTap = () => {
    const now = Date.now();
    if (now - lastTapTime.current < 300) {
      handleLike();
      lastTapTime.current = 0;
    } else {
      lastTapTime.current = now;
    }
  };

  // Swipe handlers for album art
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
    if (deltaY > 50) {
      setIsSwiping(false);
      setSwipeOffset(0);
      return;
    }
    
    setSwipeOffset(deltaX);
  }, [isSwiping]);

  const handleTouchEnd = useCallback(() => {
    if (!isSwiping) return;
    
    const threshold = 100;
    if (swipeOffset > threshold) {
      prevSong();
    } else if (swipeOffset < -threshold) {
      nextSong();
    }
    
    setSwipeOffset(0);
    setIsSwiping(false);
  }, [swipeOffset, isSwiping, nextSong, prevSong]);

  // Swipe down to minimize
  const handlePlayerTouchStart = useRef<{ y: number; time: number } | null>(null);
  
  const handlePlayerSwipeStart = useCallback((e: React.TouchEvent) => {
    handlePlayerTouchStart.current = {
      y: e.touches[0].clientY,
      time: Date.now(),
    };
  }, []);

  const handlePlayerSwipeEnd = useCallback((e: React.TouchEvent) => {
    if (!handlePlayerTouchStart.current) return;
    
    const deltaY = e.changedTouches[0].clientY - handlePlayerTouchStart.current.y;
    const deltaTime = Date.now() - handlePlayerTouchStart.current.time;
    const velocity = deltaY / deltaTime;
    
    // Fast swipe down or large movement
    if (velocity > 0.5 || deltaY > 150) {
      minimizePlayer();
    }
    
    handlePlayerTouchStart.current = null;
  }, [minimizePlayer]);

  const handleMuteToggle = () => {
    if (isMuted) {
      setVolume(80);
      setIsMuted(false);
    } else {
      setVolume(0);
      setIsMuted(true);
    }
  };

  const handleShare = async () => {
    if (navigator.share && currentSong) {
      try {
        await navigator.share({
          title: currentSong.title,
          text: `Listen to ${currentSong.title} by ${currentSong.artist}`,
          url: currentSong.youtubeId 
            ? `https://www.youtube.com/watch?v=${currentSong.youtubeId}`
            : window.location.href,
        });
      } catch (error) {
        // User cancelled or share failed
      }
    } else {
      toast.success('Link copied to clipboard');
    }
  };

  if (!isPlayerExpanded || !currentSong) return null;

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSeek = (value: number[]) => {
    const newTime = (value[0] / 100) * duration;
    seek(newTime);
  };

  const albumArt = currentSong.albumArt || PLACEHOLDER_IMAGE;

  // Get next song in queue
  const currentIndex = queue.findIndex(s => s.id === currentSong?.id);
  const nextInQueue = currentIndex >= 0 && currentIndex < queue.length - 1 
    ? queue[currentIndex + 1] 
    : null;

  return (
    <>
      <div 
        className="fixed inset-0 z-50 bg-background animate-slide-up flex flex-col"
        onTouchStart={handlePlayerSwipeStart}
        onTouchEnd={handlePlayerSwipeEnd}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 safe-area-top">
          <button 
            onClick={minimizePlayer}
            className="icon-button"
          >
            <ChevronDown className="w-6 h-6" />
          </button>
          
          <div className="text-center flex-1">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">Now Playing</p>
            {sleepTimeRemaining && (
              <p className="text-xs text-primary font-medium flex items-center justify-center gap-1 mt-0.5">
                <Moon className="w-3 h-3" />
                {sleepTimeRemaining}
              </p>
            )}
          </div>
          
          <button 
            onClick={() => setShowOptions(true)}
            className="icon-button"
          >
            <MoreVertical className="w-5 h-5" />
          </button>
        </div>

        {/* Error Banner */}
        {playerError && (
          <div className="mx-4 mb-4 p-3 bg-destructive/10 border border-destructive/20 rounded-xl flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0" />
            <p className="text-sm text-destructive flex-1">{playerError}</p>
            <button 
              onClick={clearError}
              className="text-xs text-destructive hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Album Art with swipe gestures */}
        <div className="flex-1 flex items-center justify-center px-6 py-4">
          <div 
            className={cn(
              "w-full max-w-[320px] aspect-square rounded-xl overflow-hidden shadow-2xl relative",
              "transition-transform duration-300 ease-out touch-none"
            )}
            style={{
              transform: `translateX(${swipeOffset * 0.5}px) scale(${1 - Math.abs(swipeOffset) / 1000})`,
            }}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onClick={handleAlbumArtTap}
          >
            <img
              src={albumArt}
              alt={currentSong.title}
              className={cn(
                "w-full h-full object-cover transition-transform duration-700",
                isPlaying && "scale-105"
              )}
              onError={(e) => {
                (e.target as HTMLImageElement).src = PLACEHOLDER_IMAGE;
              }}
              draggable={false}
            />
            
            {/* Like animation overlay */}
            {isLiked && (
              <div className="absolute bottom-3 right-3">
                <Heart className="w-6 h-6 text-primary fill-primary" />
              </div>
            )}
          </div>
        </div>

        {/* Song Info */}
        <div className="px-6 py-2">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0 flex-1">
              <h1 className="text-xl font-bold text-foreground truncate">
                {currentSong.title}
              </h1>
              <p className="text-muted-foreground truncate mt-0.5">
                {currentSong.artist}
              </p>
            </div>
            <button 
              onClick={handleLike}
              disabled={isLiking}
              className={cn("icon-button", isLiked && "text-primary")}
            >
              {isLiking ? (
                <Loader2 className="w-6 h-6 animate-spin" />
              ) : (
                <Heart className={cn("w-6 h-6", isLiked && "fill-current")} />
              )}
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="px-6 py-3">
          <Slider
            value={[progress]}
            onValueChange={handleSeek}
            max={100}
            step={0.1}
            className="cursor-pointer"
          />
          <div className="flex justify-between text-xs text-muted-foreground mt-2">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* Main Controls */}
        <div className="flex items-center justify-between gap-2 px-6 py-2">
          <button 
            onClick={toggleShuffle}
            className={cn(
              "icon-button w-12 h-12",
              isShuffled && "text-primary"
            )}
          >
            <Shuffle className="w-5 h-5" />
          </button>
          
          <button 
            onClick={prevSong}
            className="icon-button w-14 h-14"
          >
            <SkipBack className="w-7 h-7" fill="currentColor" />
          </button>
          
          <button
            onClick={togglePlay}
            disabled={isLoading}
            className="icon-button-filled w-16 h-16 disabled:opacity-50"
          >
            {isLoading ? (
              <Loader2 className="w-8 h-8 animate-spin" />
            ) : isPlaying ? (
              <Pause className="w-8 h-8" fill="currentColor" />
            ) : (
              <Play className="w-8 h-8 ml-1" fill="currentColor" />
            )}
          </button>
          
          <button 
            onClick={nextSong}
            className="icon-button w-14 h-14"
          >
            <SkipForward className="w-7 h-7" fill="currentColor" />
          </button>
          
          <button 
            onClick={cycleRepeat}
            className={cn(
              "icon-button w-12 h-12",
              repeatMode !== 'off' && "text-primary"
            )}
          >
            {repeatMode === 'one' ? (
              <Repeat1 className="w-5 h-5" />
            ) : (
              <Repeat className="w-5 h-5" />
            )}
          </button>
        </div>

        {/* Secondary Controls */}
        <div className="flex items-center justify-between gap-2 px-6 py-3">
          <button 
            onClick={() => setShowLyrics(true)}
            className="icon-button w-10 h-10"
            title="Lyrics"
          >
            <Mic2 className="w-5 h-5" />
          </button>
          
          <button 
            onClick={() => setShowSleepTimer(true)}
            className={cn(
              "icon-button w-10 h-10",
              sleepTimerEnd && "text-primary"
            )}
            title="Sleep timer"
          >
            <Moon className="w-5 h-5" />
          </button>
          
          <button
            onClick={handleMuteToggle}
            className="icon-button w-10 h-10"
          >
            {isMuted || volume === 0 ? (
              <VolumeX className="w-5 h-5" />
            ) : (
              <Volume2 className="w-5 h-5" />
            )}
          </button>
          
          <div className="flex-1 max-w-[120px]">
            <Slider
              value={[volume]}
              onValueChange={(value) => setVolume(value[0])}
              max={100}
              step={1}
            />
          </div>
          
          <button 
            onClick={toggleVideoMode}
            className="icon-button w-10 h-10"
            title="Watch video"
          >
            <Video className="w-5 h-5" />
          </button>
          
          <button 
            onClick={handleShare}
            className="icon-button w-10 h-10"
            title="Share"
          >
            <Share2 className="w-5 h-5" />
          </button>
        </div>

        {/* Up Next Preview */}
        {nextInQueue && (
          <button
            onClick={() => setShowQueue(true)}
            className="mx-4 mb-4 p-3 rounded-xl bg-surface-container flex items-center gap-3"
          >
            <ListMusic className="w-5 h-5 text-muted-foreground" />
            <div className="flex-1 min-w-0 text-left">
              <p className="text-xs text-muted-foreground">Up next</p>
              <p className="text-sm font-medium truncate">{nextInQueue.title}</p>
            </div>
            <div className="w-10 h-10 rounded overflow-hidden">
              <img 
                src={nextInQueue.albumArt || PLACEHOLDER_IMAGE} 
                alt={nextInQueue.title}
                className="w-full h-full object-cover"
              />
            </div>
          </button>
        )}

        {/* Safe area bottom */}
        <div className="safe-area-bottom" />
      </div>

      {/* Modals */}
      <LyricsDisplay 
        isVisible={showLyrics} 
        onClose={() => setShowLyrics(false)} 
      />

      <SleepTimerModal
        isOpen={showSleepTimer}
        onClose={() => setShowSleepTimer(false)}
        sleepTimerEnd={sleepTimerEnd}
        onSetTimer={setSleepTimer}
      />

      <SongOptionsSheet
        song={currentSong}
        isOpen={showOptions}
        onClose={() => setShowOptions(false)}
      />

      <QueuePanel
        isOpen={showQueue}
        onClose={() => setShowQueue(false)}
      />
    </>
  );
}
