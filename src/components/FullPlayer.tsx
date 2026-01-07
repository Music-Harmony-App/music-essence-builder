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
  Volume2
} from 'lucide-react';
import { usePlayer } from '@/context/PlayerContext';
import { cn } from '@/lib/utils';
import { Slider } from '@/components/ui/slider';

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
    togglePlay,
    nextSong,
    prevSong,
    seek,
    setVolume,
    toggleShuffle,
    cycleRepeat,
    minimizePlayer,
    isPlayerExpanded,
  } = usePlayer();

  if (!isPlayerExpanded) return null;

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSeek = (value: number[]) => {
    const newTime = (value[0] / 100) * duration;
    seek(newTime);
  };

  return (
    <div 
      className="fixed inset-0 z-50 animate-slide-up"
      style={{
        background: `linear-gradient(180deg, hsl(220 30% 20%) 0%, hsl(220 25% 12%) 100%)`,
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4">
        <button 
          onClick={minimizePlayer}
          className="p-2 hover:bg-foreground/10 rounded-full transition-colors"
        >
          <ChevronDown className="w-6 h-6" />
        </button>
        
        <div className="flex items-center gap-2 px-4 py-1.5 bg-foreground/10 rounded-full">
          <span className="text-sm font-medium">Song</span>
          <span className="text-sm text-muted-foreground">Video</span>
        </div>
        
        <button className="p-2 hover:bg-foreground/10 rounded-full transition-colors">
          <MoreVertical className="w-6 h-6" />
        </button>
      </div>

      {/* Album Art */}
      <div className="flex-1 flex items-center justify-center px-8 py-6">
        <div className="relative w-full max-w-sm aspect-square rounded-2xl overflow-hidden shadow-2xl animate-scale-in">
          <img
            src={currentSong.albumArt}
            alt={currentSong.title}
            className="w-full h-full object-cover"
          />
          {/* Fullscreen button overlay */}
          <button className="absolute bottom-4 right-4 p-2 bg-background/50 backdrop-blur-sm rounded-lg">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
            </svg>
          </button>
        </div>
      </div>

      {/* Song Info */}
      <div className="px-6 pb-4">
        <h1 className="text-2xl font-bold text-foreground truncate">
          {currentSong.title}
        </h1>
        <p className="text-muted-foreground truncate mt-1">
          {currentSong.artist}
        </p>
      </div>

      {/* Actions Row */}
      <div className="flex items-center justify-between px-6 pb-4">
        <button className="flex items-center gap-1 bg-foreground/10 rounded-full px-4 py-2 hover:bg-foreground/20 transition-colors">
          <Heart className="w-5 h-5" />
          <span className="text-sm font-medium ml-1">Like</span>
        </button>
        
        <button className="flex items-center gap-2 bg-foreground/10 rounded-full px-4 py-2 hover:bg-foreground/20 transition-colors">
          <ListPlus className="w-5 h-5" />
          <span className="text-sm font-medium">Save</span>
        </button>
        
        <button className="flex items-center gap-2 bg-foreground/10 rounded-full px-4 py-2 hover:bg-foreground/20 transition-colors">
          <Share2 className="w-5 h-5" />
          <span className="text-sm font-medium">Share</span>
        </button>
      </div>

      {/* Progress Bar */}
      <div className="px-6 pb-2">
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

      {/* Volume */}
      <div className="flex items-center gap-3 px-6 pb-4">
        <Volume2 className="w-5 h-5 text-muted-foreground" />
        <Slider
          value={[volume * 100]}
          onValueChange={(value) => setVolume(value[0] / 100)}
          max={100}
          step={1}
          className="flex-1"
        />
      </div>

      {/* Controls */}
      <div className="flex items-center justify-center gap-6 px-6 pb-8">
        <button 
          onClick={toggleShuffle}
          className={cn(
            "p-3 transition-all duration-200",
            isShuffled ? "text-primary" : "text-muted-foreground hover:text-foreground"
          )}
        >
          <Shuffle className="w-6 h-6" />
        </button>
        
        <button 
          onClick={prevSong}
          className="p-3 text-foreground hover:text-foreground/80 transition-colors"
        >
          <SkipBack className="w-8 h-8" fill="currentColor" />
        </button>
        
        <button
          onClick={togglePlay}
          disabled={isLoading}
          className="w-16 h-16 flex items-center justify-center rounded-full bg-foreground text-background transition-all duration-200 hover:scale-105 active:scale-95 disabled:opacity-50"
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
          className="p-3 text-foreground hover:text-foreground/80 transition-colors"
        >
          <SkipForward className="w-8 h-8" fill="currentColor" />
        </button>
        
        <button 
          onClick={cycleRepeat}
          className={cn(
            "p-3 transition-all duration-200",
            repeatMode !== 'off' ? "text-primary" : "text-muted-foreground hover:text-foreground"
          )}
        >
          {repeatMode === 'one' ? (
            <Repeat1 className="w-6 h-6" />
          ) : (
            <Repeat className="w-6 h-6" />
          )}
        </button>
      </div>

      {/* Bottom Tabs */}
      <div className="flex items-center justify-center gap-8 pb-8 text-sm">
        <button className="font-semibold text-foreground">UP NEXT</button>
        <button className="text-muted-foreground hover:text-foreground transition-colors">LYRICS</button>
        <button className="text-muted-foreground hover:text-foreground transition-colors">RELATED</button>
      </div>
    </div>
  );
}
