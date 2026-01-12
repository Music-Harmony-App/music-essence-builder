import { 
  ChevronDown, 
  MoreVertical, 
  Play, 
  Pause, 
  SkipBack, 
  SkipForward,
  Shuffle,
  Repeat,
  Repeat1,
  Heart,
  Share2,
  ListPlus,
  Loader2,
  Volume2,
  AlertCircle,
  Video,
  Music
} from 'lucide-react';
import { usePlayer } from '@/context/PlayerContext';
import { cn } from '@/lib/utils';
import { Slider } from '@/components/ui/slider';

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
    isVideoMode,
    playerError,
    togglePlay,
    nextSong,
    prevSong,
    seek,
    setVolume,
    toggleShuffle,
    cycleRepeat,
    minimizePlayer,
    isPlayerExpanded,
    toggleVideoMode,
    clearError,
  } = usePlayer();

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
    <div 
      className="fixed inset-0 z-50 animate-slide-up overflow-y-auto"
      style={{
        background: `linear-gradient(180deg, hsl(270 40% 18%) 0%, hsl(270 30% 4%) 50%)`,
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4">
        <button 
          onClick={minimizePlayer}
          className="p-3 hover:bg-foreground/10 rounded-full transition-colors"
        >
          <ChevronDown className="w-6 h-6" />
        </button>
        
        <button 
          onClick={toggleVideoMode}
          className={cn(
            "flex items-center gap-2 px-4 py-2 rounded-full transition-all",
            isVideoMode 
              ? "bg-primary/20 border border-primary/30" 
              : "bg-foreground/10"
          )}
        >
          {isVideoMode ? (
            <>
              <Video className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium text-primary">Video</span>
            </>
          ) : (
            <>
              <Music className="w-4 h-4" />
              <span className="text-sm font-medium">Song</span>
            </>
          )}
        </button>
        
        <button className="p-3 hover:bg-foreground/10 rounded-full transition-colors">
          <MoreVertical className="w-6 h-6" />
        </button>
      </div>

      {/* Error Banner */}
      {playerError && (
        <div className="mx-6 mb-4 p-4 bg-destructive/20 border border-destructive/30 rounded-2xl flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0" />
          <p className="text-sm text-destructive flex-1">{playerError}</p>
          <button 
            onClick={clearError}
            className="text-xs text-destructive hover:text-destructive/80 underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Circular Album Art with Glow Ring */}
      <div className="flex-1 flex items-center justify-center px-8 py-8">
        <div className={cn(
          "relative w-72 h-72 rounded-full overflow-hidden",
          "ring-4 ring-primary/30",
          isPlaying && "animate-ring-pulse"
        )}>
          {/* Glow background */}
          <div className="absolute -inset-4 bg-primary/20 blur-2xl rounded-full" />
          
          <img
            src={albumArt}
            alt={currentSong.title}
            className={cn(
              "relative w-full h-full object-cover rounded-full",
              isPlaying && "animate-spin-slow"
            )}
            onError={(e) => {
              (e.target as HTMLImageElement).src = PLACEHOLDER_IMAGE;
            }}
          />
        </div>
      </div>

      {/* Song Info - Centered */}
      <div className="px-6 pb-6 text-center">
        <h1 className="text-2xl font-bold text-foreground truncate">
          {currentSong.title}
        </h1>
        <p className="text-muted-foreground truncate mt-1">
          {currentSong.artist}
        </p>
      </div>

      {/* Actions Row */}
      <div className="flex items-center justify-center gap-4 px-6 pb-6">
        <button className="flex items-center gap-2 bg-foreground/10 rounded-full px-5 py-2.5 hover:bg-foreground/20 transition-colors">
          <Heart className="w-5 h-5" />
          <span className="text-sm font-medium">Like</span>
        </button>
        
        <button className="flex items-center gap-2 bg-foreground/10 rounded-full px-5 py-2.5 hover:bg-foreground/20 transition-colors">
          <ListPlus className="w-5 h-5" />
          <span className="text-sm font-medium">Save</span>
        </button>
        
        <button className="flex items-center gap-2 bg-foreground/10 rounded-full px-5 py-2.5 hover:bg-foreground/20 transition-colors">
          <Share2 className="w-5 h-5" />
          <span className="text-sm font-medium">Share</span>
        </button>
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
      <div className="flex items-center justify-center gap-6 px-6 pb-6">
        <button 
          onClick={toggleShuffle}
          className={cn(
            "p-3 rounded-full transition-all duration-200",
            isShuffled 
              ? "text-primary bg-primary/15" 
              : "text-muted-foreground hover:text-foreground hover:bg-foreground/10"
          )}
        >
          <Shuffle className="w-5 h-5" />
        </button>
        
        <button 
          onClick={prevSong}
          className="p-3 text-foreground hover:bg-foreground/10 rounded-full transition-colors"
        >
          <SkipBack className="w-7 h-7" fill="currentColor" />
        </button>
        
        <button
          onClick={togglePlay}
          disabled={isLoading}
          className={cn(
            "w-18 h-18 flex items-center justify-center rounded-full",
            "bg-primary text-primary-foreground",
            "transition-all duration-200 hover:scale-105 active:scale-95",
            "disabled:opacity-50 glow-neon"
          )}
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
          className="p-3 text-foreground hover:bg-foreground/10 rounded-full transition-colors"
        >
          <SkipForward className="w-7 h-7" fill="currentColor" />
        </button>
        
        <button 
          onClick={cycleRepeat}
          className={cn(
            "p-3 rounded-full transition-all duration-200",
            repeatMode !== 'off' 
              ? "text-primary bg-primary/15" 
              : "text-muted-foreground hover:text-foreground hover:bg-foreground/10"
          )}
        >
          {repeatMode === 'one' ? (
            <Repeat1 className="w-5 h-5" />
          ) : (
            <Repeat className="w-5 h-5" />
          )}
        </button>
      </div>

      {/* Volume */}
      <div className="flex items-center gap-3 px-6 pb-6">
        <Volume2 className="w-5 h-5 text-muted-foreground" />
        <Slider
          value={[volume]}
          onValueChange={(value) => setVolume(value[0])}
          max={100}
          step={1}
          className="flex-1"
        />
      </div>

      {/* Bottom Tabs */}
      <div className="flex items-center justify-center gap-8 pb-8 text-sm">
        <button className="font-bold text-primary border-b-2 border-primary pb-1">UP NEXT</button>
        <button className="text-muted-foreground hover:text-foreground transition-colors">LYRICS</button>
        <button className="text-muted-foreground hover:text-foreground transition-colors">RELATED</button>
      </div>
    </div>
  );
}