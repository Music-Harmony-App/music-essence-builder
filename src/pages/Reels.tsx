import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart, Share2, Plus, Volume2, VolumeX, Play, Pause, Loader2 } from 'lucide-react';
import { usePlayer, Song } from '@/context/PlayerContext';
import { useAuth } from '@/context/AuthContext';
import { useLikedSongs, useLikeSong, useUnlikeSong } from '@/hooks/useLikedSongs';
import { useEnsureSongExists } from '@/hooks/useEnsureSongExists';
import { searchTracks, FormattedSong } from '@/services/youtubeApi';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { hapticPress, hapticSuccess } from '@/utils/haptics';

const REEL_QUERIES = [
  'music video shorts 2026',
  'trending music video',
  'new music video official',
  'viral music 2026',
  'top hits music video',
];

export default function Reels() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { playSong, setQueue, currentSong, isPlaying, togglePlay, pause } = usePlayer();
  const { data: likedSongs } = useLikedSongs();
  const likeMutation = useLikeSong();
  const unlikeMutation = useUnlikeSong();
  const ensureSong = useEnsureSongExists();

  const [reels, setReels] = useState<FormattedSong[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const touchStartY = useRef(0);
  const touchStartTime = useRef(0);
  const isTransitioning = useRef(false);

  // Save the song that was playing before entering Reels
  const previousSongRef = useRef<Song | null>(null);
  const previousQueueRef = useRef<Song[]>([]);

  useEffect(() => {
    // Capture current playback state on mount
    if (currentSong) {
      previousSongRef.current = currentSong;
    }
    loadReels();

    return () => {
      // On unmount, restore previous song if one was playing
      const prevSong = previousSongRef.current;
      if (prevSong) {
        // We can't call hooks here, but the state was saved
        // The parent will handle restoration via the refs
      }
    };
  }, []);

  const loadReels = async () => {
    setLoading(true);
    try {
      const query = REEL_QUERIES[Math.floor(Math.random() * REEL_QUERIES.length)];
      const results = await searchTracks(query, 30);
      const shorts = results.filter(r => r.durationSeconds > 30 && r.durationSeconds < 360);
      setReels(shorts.length > 0 ? shorts : results.slice(0, 20));
    } catch {
      toast.error('Failed to load reels');
    }
    setLoading(false);
  };

  const currentReel = reels[currentIndex];

  // Auto-play current reel
  useEffect(() => {
    if (!currentReel) return;
    const song: Song = {
      id: currentReel.id,
      title: currentReel.title,
      artist: currentReel.artist,
      album: currentReel.album,
      duration: currentReel.duration,
      durationSeconds: currentReel.durationSeconds,
      albumArt: currentReel.albumArt,
      audioUrl: currentReel.audioUrl,
      youtubeId: currentReel.youtubeId,
    };
    playSong(song);
    setQueue(reels.map(r => ({
      id: r.id, title: r.title, artist: r.artist, album: r.album,
      duration: r.duration, durationSeconds: r.durationSeconds,
      albumArt: r.albumArt, audioUrl: r.audioUrl, youtubeId: r.youtubeId,
    })));
  }, [currentIndex, reels.length > 0 ? reels[0]?.id : null]);

  const goToReel = useCallback((direction: 'up' | 'down') => {
    if (isTransitioning.current) return;
    isTransitioning.current = true;
    hapticPress();

    if (direction === 'up' && currentIndex < reels.length - 1) {
      setCurrentIndex(prev => prev + 1);
    } else if (direction === 'down' && currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
    }

    setTimeout(() => { isTransitioning.current = false; }, 400);
  }, [currentIndex, reels.length]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartY.current = e.touches[0].clientY;
    touchStartTime.current = Date.now();
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const diff = touchStartY.current - e.changedTouches[0].clientY;
    const elapsed = Date.now() - touchStartTime.current;
    const velocity = Math.abs(diff) / elapsed;

    if (Math.abs(diff) > 50 || velocity > 0.3) {
      goToReel(diff > 0 ? 'up' : 'down');
    }
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (Math.abs(e.deltaY) > 30) {
      goToReel(e.deltaY > 0 ? 'up' : 'down');
    }
  };

  const isCurrentLiked = currentReel && likedSongs?.some(ls => {
    const songId = (ls as any).song_id;
    return songId === currentReel.id || songId === currentReel.youtubeId;
  });

  const handleLike = async () => {
    if (!user || !currentReel) { toast.error('Sign in to like'); return; }
    hapticPress();
    try {
      await ensureSong.mutateAsync({
        id: currentReel.id,
        title: currentReel.title,
        artist: currentReel.artist,
        album: currentReel.album || 'YouTube Music',
        duration: currentReel.duration || '0:00',
        albumArt: currentReel.albumArt,
        audioUrl: currentReel.audioUrl,
        youtubeId: currentReel.youtubeId,
      });
      if (isCurrentLiked) {
        await unlikeMutation.mutateAsync(currentReel.id);
      } else {
        await likeMutation.mutateAsync(currentReel.id);
        hapticSuccess();
      }
    } catch {}
  };

  const handleShare = () => {
    hapticPress();
    if (currentReel?.youtubeId) {
      const url = `https://youtu.be/${currentReel.youtubeId}`;
      if (navigator.share) {
        navigator.share({ title: currentReel.title, text: `${currentReel.title} - ${currentReel.artist}`, url });
      } else {
        navigator.clipboard.writeText(url);
        toast.success('Link copied!');
      }
    }
  };

  const handleClose = () => {
    pause();
    // Restore previous song
    const prevSong = previousSongRef.current;
    if (prevSong) {
      setTimeout(() => playSong(prevSong), 100);
    }
    navigate(-1);
  };

  if (loading) {
    return (
      <div className="fixed inset-0 z-40 bg-black flex items-center justify-center" style={{ bottom: '66px' }}>
        <Loader2 className="w-8 h-8 text-white animate-spin" />
      </div>
    );
  }

  if (!currentReel) {
    return (
      <div className="fixed inset-0 z-40 bg-black flex items-center justify-center" style={{ bottom: '66px' }}>
        <p className="text-white">No reels available</p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-30 bg-black select-none"
      style={{ bottom: '66px' }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onWheel={handleWheel}
    >
      {/* Background album art (blurred) */}
      <div className="absolute inset-0">
        <img
          src={currentReel.albumArt}
          alt=""
          className="w-full h-full object-cover blur-3xl opacity-40 scale-110"
        />
        <div className="absolute inset-0 bg-black/60" />
      </div>

      {/* Center content */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="relative w-64 h-64 rounded-2xl overflow-hidden shadow-2xl">
          <img
            src={currentReel.albumArt}
            alt={currentReel.title}
            className="w-full h-full object-cover"
          />
          <button
            onClick={() => { hapticPress(); togglePlay(); }}
            className="absolute inset-0 flex items-center justify-center bg-black/20 opacity-0 active:opacity-100 transition-opacity"
          >
            {isPlaying ? (
              <Pause className="w-12 h-12 text-white" fill="white" />
            ) : (
              <Play className="w-12 h-12 text-white ml-1" fill="white" />
            )}
          </button>
          {isPlaying && (
            <div className="absolute -bottom-1 -right-1 w-10 h-10 rounded-full border-2 border-white/30 animate-spin" style={{ animationDuration: '3s' }}>
              <div className="w-2 h-2 bg-white rounded-full absolute top-1 left-1" />
            </div>
          )}
        </div>
      </div>

      {/* Right side actions */}
      <div className="absolute right-4 bottom-24 flex flex-col items-center gap-6 z-10">
        <button onClick={handleLike} className="flex flex-col items-center gap-1">
          <div className={cn(
            "w-11 h-11 rounded-full flex items-center justify-center backdrop-blur-md transition-all",
            isCurrentLiked ? "bg-primary/80" : "bg-white/10"
          )}>
            <Heart className={cn("w-5 h-5", isCurrentLiked ? "text-white fill-white" : "text-white")} />
          </div>
          <span className="text-[10px] text-white/80 font-medium">Like</span>
        </button>

        <button onClick={handleShare} className="flex flex-col items-center gap-1">
          <div className="w-11 h-11 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center">
            <Share2 className="w-5 h-5 text-white" />
          </div>
          <span className="text-[10px] text-white/80 font-medium">Share</span>
        </button>

        <button
          onClick={() => { hapticPress(); setIsMuted(!isMuted); }}
          className="flex flex-col items-center gap-1"
        >
          <div className="w-11 h-11 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center">
            {isMuted ? <VolumeX className="w-5 h-5 text-white" /> : <Volume2 className="w-5 h-5 text-white" />}
          </div>
          <span className="text-[10px] text-white/80 font-medium">{isMuted ? 'Unmute' : 'Mute'}</span>
        </button>
      </div>

      {/* Bottom info */}
      <div className="absolute bottom-8 left-4 right-20 z-10">
        <h3 className="text-white text-lg font-bold leading-tight line-clamp-2">{currentReel.title}</h3>
        <p className="text-white/70 text-sm mt-1">{currentReel.artist}</p>
        <p className="text-white/50 text-xs mt-1">{currentReel.plays ? `${currentReel.plays} views` : ''} • {currentReel.duration}</p>
      </div>

      {/* Top bar */}
      <div className="absolute top-0 left-0 right-0 z-10 safe-area-top">
        <div className="flex items-center justify-between px-4 py-4">
          <button
            onClick={handleClose}
            className="w-10 h-10 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center"
          >
            <span className="text-white text-lg font-bold">✕</span>
          </button>
          <p className="text-white text-sm font-bold">Reels</p>
          <div className="w-10" />
        </div>
      </div>

      {/* Reel counter */}
      <div className="absolute top-20 right-4 z-10">
        <span className="text-white/50 text-xs font-medium">{currentIndex + 1}/{reels.length}</span>
      </div>

      {/* Swipe hint */}
      {currentIndex === 0 && (
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 text-white/40 text-xs animate-bounce">
          Swipe up for next
        </div>
      )}
    </div>
  );
}
