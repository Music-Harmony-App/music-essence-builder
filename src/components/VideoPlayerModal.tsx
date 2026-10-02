import { X, Minimize2, Maximize2, Volume2, VolumeX, Play, Pause, SkipBack, SkipForward, Music, ExternalLink } from 'lucide-react';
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
  const [isFullscreen, setIsFullscreen] = useState(false);
  const controlsTimeoutRef = useRef<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isVideoMode) return;
    const hideControls = () => { if (isPlaying) setShowControls(false); };
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    controlsTimeoutRef.current = window.setTimeout(hideControls, 3000);
    return () => { if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current); };
  }, [isVideoMode, isPlaying, showControls]);

  useEffect(() => {
    const handleFSChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handleFSChange);
    return () => document.removeEventListener('fullscreenchange', handleFSChange);
  }, []);

  // ESC key to close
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

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  const handleClose = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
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
      ref={containerRef}
      className={`fixed inset-0 z-[100] flex flex-col ${isYouTubeTrack ? 'bg-transparent' : 'bg-black'}`}
      onMouseMove={handleInteraction}
      onTouchStart={handleInteraction}
    >
      {/* Video/Art container */}
      <div className={`flex-1 relative flex items-center justify-center ${isYouTubeTrack ? 'bg-transparent' : 'bg-black'}`}>
        {!isYouTubeTrack && (
          <div className="flex flex-col items-center gap-6">
            <div className="w-64 h-64 rounded-3xl overflow-hidden shadow-2xl">
              <img src={currentSong.albumArt} alt={currentSong.title} className="w-full h-full object-cover" />
            </div>
            {isPlaying && (
              <div className="flex items-end gap-1 h-8">
                {Array.from({ length: 12 }).map((_, i) => (
                  <div key={i} className="w-1.5 bg-primary rounded-full animate-equalizer" style={{ animationDelay: `${i * 80}ms`, animationDuration: `${600 + Math.random() * 400}ms` }} />
                ))}
              </div>
            )}
            {!isPlaying && (
              <div className="flex flex-col items-center gap-2 text-white/60">
                <Music className="w-8 h-8" />
                <p className="text-sm">Audio playback mode</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Overlay controls */}
      <div className={`absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/40 transition-opacity duration-300 ${showControls ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
        {/* Top bar with prominent close buttons */}
        <div className="absolute top-0 left-0 right-0 p-4 flex items-center justify-between safe-area-top">
          <button onClick={handleClose} className="p-3 rounded-full bg-black/50 hover:bg-black/70 transition-colors active:scale-95">
            <Minimize2 className="w-5 h-5 text-white" />
          </button>
          <div className="text-center flex-1 mx-4">
            <p className="text-white text-sm font-medium truncate">{currentSong.title}</p>
            <p className="text-white/70 text-xs truncate">{currentSong.artist}</p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={toggleFullscreen} className="p-2.5 rounded-full bg-black/50 hover:bg-black/70 transition-colors active:scale-95">
              <Maximize2 className="w-5 h-5 text-white" />
            </button>
            {isYouTubeTrack && (
              <a href={`https://www.youtube.com/watch?v=${youtubeId}`} target="_blank" rel="noopener noreferrer" className="p-2.5 rounded-full bg-black/50 hover:bg-black/70 transition-colors">
                <ExternalLink className="w-5 h-5 text-white" />
              </a>
            )}
            <button onClick={handleClose} className="p-3 rounded-full bg-red-500/80 hover:bg-red-500 transition-colors active:scale-95">
              <X className="w-5 h-5 text-white" />
            </button>
          </div>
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
            <button onClick={prevSong} className="p-3 rounded-full bg-black/30 hover:bg-black/50 transition-colors active:scale-95">
              <SkipBack className="w-6 h-6 text-white" fill="currentColor" />
            </button>
            <button onClick={togglePlay} className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center hover:bg-white/30 transition-colors active:scale-95">
              {isPlaying ? <Pause className="w-8 h-8 text-white" fill="currentColor" /> : <Play className="w-8 h-8 text-white ml-1" fill="currentColor" />}
            </button>
            <button onClick={nextSong} className="p-3 rounded-full bg-black/30 hover:bg-black/50 transition-colors active:scale-95">
              <SkipForward className="w-6 h-6 text-white" fill="currentColor" />
            </button>
          </div>
        </div>

        {/* Bottom controls */}
        <div className="absolute bottom-0 left-0 right-0 p-4 space-y-3 safe-area-bottom">
          <div className="flex items-center gap-3">
            <span className="text-white/70 text-xs w-10 text-right">{formatTime(currentTime)}</span>
            <Slider value={[progress]} onValueChange={handleSeek} max={100} step={0.1} className="flex-1" />
            <span className="text-white/70 text-xs w-10">{formatTime(duration)}</span>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button onClick={toggleMute} className="p-2 rounded-full hover:bg-white/10 transition-colors">
                {isMuted || volume === 0 ? <VolumeX className="w-5 h-5 text-white" /> : <Volume2 className="w-5 h-5 text-white" />}
              </button>
              <Slider
                value={[isMuted ? 0 : volume]}
                onValueChange={(value) => { setVolume(value[0]); setIsMuted(value[0] === 0); }}
                max={100} step={1} className="w-24"
              />
            </div>
            <button onClick={handleClose} className="px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-colors active:scale-95">
              Exit Video
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
