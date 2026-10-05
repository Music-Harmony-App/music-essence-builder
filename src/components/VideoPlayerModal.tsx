import { ChevronDown, Volume2, VolumeX, Play, Pause, SkipBack, SkipForward } from 'lucide-react';
import { usePlayer } from '@/context/PlayerContext';
import { Slider } from '@/components/ui/slider';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';

export function VideoPlayerModal() {
  const {
    currentSong, isVideoMode, isPlaying, progress, currentTime, duration,
    volume, activeEngine, canToggleVideo, toggleVideoMode, togglePlay, seek, setVolume, nextSong, prevSong,
  } = usePlayer();

  const [isMuted, setIsMuted] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [previousVolume, setPreviousVolume] = useState(volume);
  const controlsTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isVideoMode) return;
    const hideControls = () => { if (isPlaying) setShowControls(false); };
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    controlsTimeoutRef.current = window.setTimeout(hideControls, 3000);
    return () => { if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current); };
  }, [isVideoMode, isPlaying, showControls]);

  useEffect(() => {
    if (!isVideoMode) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isVideoMode]);

  const handleInteraction = () => setShowControls(true);

  const handleSeek = (value: number[]) => {
    const newTime = (value[0] / 100) * duration;
    seek(newTime);
  };

  const toggleMute = () => {
    if (isMuted) { setVolume(previousVolume || 80); setIsMuted(false); }
    else { setPreviousVolume(volume); setVolume(0); setIsMuted(true); }
  };

  const handleClose = () => {
    toggleVideoMode();
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const youtubeId = currentSong?.youtubeId || (currentSong?.id.startsWith('yt-') ? currentSong.id.replace('yt-', '') : null);
  const isYouTubeTrack = activeEngine === 'youtube' && !!youtubeId;

  if (!isVideoMode || !currentSong) return null;

  return (
    <div
      className="fixed inset-0 z-[120] flex flex-col bg-transparent"
      onMouseMove={handleInteraction}
      onTouchStart={handleInteraction}
    >
      <div className="flex-1" aria-hidden="true" />

      {/* Overlay controls */}
      <div className={`absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/40 transition-opacity duration-300 ${showControls ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
        {/* One reliable exit control */}
        <div className="absolute top-0 left-0 right-0 p-4 flex items-center justify-between safe-area-top">
          <Button onClick={handleClose} size="icon" variant="secondary" className="rounded-full bg-background/80 backdrop-blur-xl" aria-label="Return to song">
            <ChevronDown className="w-5 h-5" />
          </Button>
          <div className="text-center flex-1 mx-4">
            <p className="text-primary-foreground text-sm font-medium truncate">{currentSong.title}</p>
            <p className="text-primary-foreground/70 text-xs truncate">{currentSong.artist}</p>
          </div>
          <div className="w-10" aria-hidden="true" />
        </div>

        {canToggleVideo && (
          <div className="absolute top-20 left-1/2 -translate-x-1/2 flex items-center rounded-full bg-background/80 p-1 backdrop-blur-xl">
            <Button type="button" variant="ghost" size="sm" onClick={toggleVideoMode} className="h-8 rounded-full px-4 text-xs">Song</Button>
            <Button type="button" size="sm" className="h-8 rounded-full px-4 text-xs">Video</Button>
          </div>
        )}

        {/* Center play/pause */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="flex items-center gap-8">
            <Button onClick={prevSong} size="icon" variant="secondary" className="rounded-full bg-background/50" aria-label="Previous"><SkipBack className="w-6 h-6" fill="currentColor" /></Button>
            <Button onClick={togglePlay} size="icon" className="w-16 h-16 rounded-full bg-primary-foreground/90 text-background" aria-label={isPlaying ? 'Pause' : 'Play'}>
              {isPlaying ? <Pause className="w-8 h-8" fill="currentColor" /> : <Play className="w-8 h-8 ml-1" fill="currentColor" />}
            </Button>
            <Button onClick={nextSong} size="icon" variant="secondary" className="rounded-full bg-background/50" aria-label="Next"><SkipForward className="w-6 h-6" fill="currentColor" /></Button>
          </div>
        </div>

        {/* Bottom controls */}
        <div className="absolute bottom-0 left-0 right-0 p-4 space-y-3 safe-area-bottom">
          <div className="flex items-center gap-3">
            <span className="text-white/70 text-xs w-10 text-right">{formatTime(currentTime)}</span>
            <Slider value={[progress]} onValueChange={handleSeek} max={100} step={0.1} className="flex-1" />
            <span className="text-white/70 text-xs w-10">{formatTime(duration)}</span>
          </div>
          <div className="mx-auto flex w-full max-w-xs items-center gap-3 rounded-full bg-background/70 px-3 py-2 backdrop-blur-xl">
              <Button onClick={toggleMute} size="icon" variant="ghost" className="h-8 w-8 rounded-full" aria-label={isMuted || volume === 0 ? 'Unmute' : 'Mute'}>
                {isMuted || volume === 0 ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
              </Button>
              <Slider
                value={[isMuted ? 0 : volume]}
                onValueChange={(value) => { setVolume(value[0]); setIsMuted(value[0] === 0); }}
                max={100} step={1} className="flex-1 [&_[role=slider]]:opacity-100"
                aria-label="Volume"
              />
          </div>
        </div>
      </div>
    </div>
  );
}
