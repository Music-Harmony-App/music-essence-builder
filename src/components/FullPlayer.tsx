import { useState, useEffect } from 'react';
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
  AlertCircle,
  Video,
  Moon,
  Mic2,
  MoreVertical,
   ListMusic,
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

  // Check if liked by comparing against YouTube ID or song ID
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

  return (
    <>
      <div 
        className="fixed inset-0 z-50 bg-background animate-slide-up flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4">
          <button 
            onClick={minimizePlayer}
            className="icon-button"
          >
            <ChevronDown className="w-6 h-6" />
          </button>
          
          <div className="text-center">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">Now Playing</p>
            {sleepTimeRemaining && (
              <p className="text-xs text-primary font-medium flex items-center justify-center gap-1 mt-1">
                <Moon className="w-3 h-3" />
                {sleepTimeRemaining}
              </p>
            )}
          </div>
          
          <div className="flex items-center gap-1">
            <button 
              onClick={() => setShowLyrics(true)}
              className="icon-button"
              title="Show lyrics"
            >
              <Mic2 className="w-5 h-5" />
            </button>
            <button 
              onClick={() => setShowOptions(true)}
              className="icon-button"
              title="More options"
            >
              <MoreVertical className="w-5 h-5" />
            </button>
          </div>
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

        {/* Album Art */}
        <div className="flex-1 flex items-center justify-center px-8">
          <div className={cn(
            "w-full max-w-sm aspect-square rounded-2xl overflow-hidden shadow-2xl",
            "transition-transform duration-500",
            isPlaying && "animate-pulse-slow"
          )}>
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
            />
          </div>
        </div>

        {/* Song Info */}
        <div className="px-6 py-4">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0 flex-1">
              <h1 className="text-xl font-bold text-foreground truncate">
                {currentSong.title}
              </h1>
              <p className="text-muted-foreground truncate mt-1">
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
        <div className="px-6 pb-4">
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

        {/* Controls */}
        <div className="flex items-center justify-center gap-4 px-6 pb-6">
          <button 
            onClick={toggleShuffle}
            className={cn(
              "icon-button",
              isShuffled && "text-primary"
            )}
          >
            <Shuffle className="w-5 h-5" />
          </button>
          
          <button 
            onClick={prevSong}
            className="icon-button"
          >
            <SkipBack className="w-8 h-8" fill="currentColor" />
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
            className="icon-button"
          >
            <SkipForward className="w-8 h-8" fill="currentColor" />
          </button>
          
          <button 
            onClick={cycleRepeat}
            className={cn(
              "icon-button",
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

        {/* Bottom Row - Volume and Actions */}
        <div className="flex items-center gap-3 px-6 pb-8">
           <button 
             onClick={() => setShowQueue(true)}
             className="icon-button p-2"
             title="View queue"
           >
             <ListMusic className="w-5 h-5" />
           </button>
          <button 
            onClick={() => setShowSleepTimer(true)}
            className={cn(
              "icon-button p-2",
              sleepTimerEnd && "text-primary"
            )}
            title="Sleep timer"
          >
            <Moon className="w-5 h-5" />
          </button>
          <Volume2 className="w-5 h-5 text-muted-foreground" />
          <Slider
            value={[volume]}
            onValueChange={(value) => setVolume(value[0])}
            max={100}
            step={1}
            className="flex-1"
          />
          <button 
            onClick={toggleVideoMode}
            className="icon-button p-2"
            title="Watch video"
          >
            <Video className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Lyrics Overlay */}
      <LyricsDisplay 
        isVisible={showLyrics} 
        onClose={() => setShowLyrics(false)} 
      />

      {/* Sleep Timer Modal */}
      <SleepTimerModal
        isOpen={showSleepTimer}
        onClose={() => setShowSleepTimer(false)}
        sleepTimerEnd={sleepTimerEnd}
        onSetTimer={setSleepTimer}
      />

      {/* Song Options Sheet */}
      <SongOptionsSheet
        song={currentSong}
        isOpen={showOptions}
        onClose={() => setShowOptions(false)}
      />
 
       {/* Queue Panel */}
       <QueuePanel
         isOpen={showQueue}
         onClose={() => setShowQueue(false)}
       />
    </>
  );
}
