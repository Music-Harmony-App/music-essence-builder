import { X, Minimize2, Volume2, VolumeX } from 'lucide-react';
import { usePlayer } from '@/context/PlayerContext';
import { Slider } from '@/components/ui/slider';
import { useEffect, useRef, useState } from 'react';

export function VideoPlayerModal() {
  const {
    currentSong,
    isVideoMode,
    isPlaying,
    progress,
    currentTime,
    duration,
    volume,
    toggleVideoMode,
    togglePlay,
    seek,
    setVolume,
  } = usePlayer();

  const [isMuted, setIsMuted] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [previousVolume, setPreviousVolume] = useState(volume);
  const controlsTimeoutRef = useRef<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Auto-hide controls after 3 seconds of no interaction
  useEffect(() => {
    if (!isVideoMode) return;

    const hideControls = () => {
      if (isPlaying) {
        setShowControls(false);
      }
    };

    if (controlsTimeoutRef.current) {
      clearTimeout(controlsTimeoutRef.current);
    }

    controlsTimeoutRef.current = window.setTimeout(hideControls, 3000);

    return () => {
      if (controlsTimeoutRef.current) {
        clearTimeout(controlsTimeoutRef.current);
      }
    };
  }, [isVideoMode, isPlaying, showControls]);

  const handleInteraction = () => {
    setShowControls(true);
  };

  const handleSeek = (value: number[]) => {
    const newTime = (value[0] / 100) * duration;
    seek(newTime);
  };

  const toggleMute = () => {
    if (isMuted) {
      setVolume(previousVolume || 80);
      setIsMuted(false);
    } else {
      setPreviousVolume(volume);
      setVolume(0);
      setIsMuted(true);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Move YouTube player into modal when video mode is active
  useEffect(() => {
    const playerContainer = document.getElementById('youtube-player-container');
    const modalContainer = document.getElementById('video-modal-player-slot');
    
    if (isVideoMode && playerContainer && modalContainer) {
      // Show and move player into modal
      playerContainer.style.cssText = 'position: relative; width: 100%; height: 100%; overflow: hidden;';
      modalContainer.appendChild(playerContainer);
      
      // Resize the iframe to fill the container
      const iframe = playerContainer.querySelector('iframe');
      if (iframe) {
        iframe.style.cssText = 'width: 100%; height: 100%; position: absolute; top: 0; left: 0;';
      }
    } else if (!isVideoMode && playerContainer) {
      // Hide and move player back to body
      playerContainer.style.cssText = 'position: fixed; bottom: -9999px; left: -9999px; width: 1px; height: 1px; overflow: hidden;';
      document.body.appendChild(playerContainer);
      
      // Reset iframe size
      const iframe = playerContainer.querySelector('iframe');
      if (iframe) {
        iframe.style.cssText = 'width: 1px; height: 1px;';
      }
    }
  }, [isVideoMode]);

  if (!isVideoMode || !currentSong) return null;

  return (
    <div 
      ref={containerRef}
      className="fixed inset-0 z-[100] bg-black flex flex-col"
      onMouseMove={handleInteraction}
      onTouchStart={handleInteraction}
      onClick={() => {
        if (showControls) {
          togglePlay();
        }
        handleInteraction();
      }}
    >
      {/* Video container */}
      <div 
        id="video-modal-player-slot" 
        className="flex-1 relative bg-black"
      />

      {/* Overlay controls */}
      <div 
        className={`absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/40 transition-opacity duration-300 ${
          showControls ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="absolute top-0 left-0 right-0 p-4 flex items-center justify-between">
          <button 
            onClick={toggleVideoMode}
            className="p-2 rounded-full bg-black/40 hover:bg-black/60 transition-colors"
          >
            <Minimize2 className="w-5 h-5 text-white" />
          </button>
          
          <div className="text-center flex-1 mx-4">
            <p className="text-white text-sm font-medium truncate">{currentSong.title}</p>
            <p className="text-white/70 text-xs truncate">{currentSong.artist}</p>
          </div>
          
          <button 
            onClick={toggleVideoMode}
            className="p-2 rounded-full bg-black/40 hover:bg-black/60 transition-colors"
          >
            <X className="w-5 h-5 text-white" />
          </button>
        </div>

        {/* Bottom controls */}
        <div className="absolute bottom-0 left-0 right-0 p-4 space-y-3">
          {/* Progress bar */}
          <div className="flex items-center gap-3">
            <span className="text-white/70 text-xs w-10 text-right">
              {formatTime(currentTime)}
            </span>
            <Slider
              value={[progress]}
              onValueChange={handleSeek}
              max={100}
              step={0.1}
              className="flex-1"
            />
            <span className="text-white/70 text-xs w-10">
              {formatTime(duration)}
            </span>
          </div>

          {/* Volume control */}
          <div className="flex items-center gap-3">
            <button 
              onClick={toggleMute}
              className="p-2 rounded-full hover:bg-white/10 transition-colors"
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-5 h-5 text-white" />
              ) : (
                <Volume2 className="w-5 h-5 text-white" />
              )}
            </button>
            <Slider
              value={[isMuted ? 0 : volume]}
              onValueChange={(value) => {
                setVolume(value[0]);
                setIsMuted(value[0] === 0);
              }}
              max={100}
              step={1}
              className="w-24"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
