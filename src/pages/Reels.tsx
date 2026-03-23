import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart, Share2, Plus, Volume2, VolumeX, Play, Pause, Loader2, ChevronUp, ChevronDown } from 'lucide-react';
import { usePlayer, Song } from '@/context/PlayerContext';
import { useAuth } from '@/context/AuthContext';
import { useLikedSongs, useLikeSong, useUnlikeSong } from '@/hooks/useLikedSongs';
import { useEnsureSongExists } from '@/hooks/useEnsureSongExists';
import { AddToPlaylistModal } from '@/components/AddToPlaylistModal';
import { searchTracks, FormattedSong } from '@/services/youtubeApi';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { hapticPress, hapticSuccess } from '@/utils/haptics';

const REEL_QUERIES = [
  'official music video 2025', 'trending music video', 'new music video official',
  'viral music 2025', 'top hits music video', 'best music video shorts',
];

export default function Reels() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { playSong, setQueue, currentSong, queue, isPlaying, togglePlay, pause } = usePlayer();
  const { data: likedSongs } = useLikedSongs();
  const likeMutation = useLikeSong();
  const unlikeMutation = useUnlikeSong();
  const ensureSong = useEnsureSongExists();

  const [reels, setReels] = useState<FormattedSong[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [showSave, setShowSave] = useState(false);
  const [slideDirection, setSlideDirection] = useState<'up' | 'down' | null>(null);
  const touchStartY = useRef(0);
  const isTransitioning = useRef(false);
  const previousSongRef = useRef<Song | null>(null);
  const previousQueueRef = useRef<Song[]>([]);
  const savedRef = useRef(false);

  useEffect(() => {
    if (!savedRef.current) {
      previousSongRef.current = currentSong;
      previousQueueRef.current = [...queue];
      savedRef.current = true;
    }
    loadReels();
  }, []);

  const loadReels = async () => {
    setLoading(true);
    try {
      const query = REEL_QUERIES[Math.floor(Math.random() * REEL_QUERIES.length)];
      const results = await searchTracks(query, 30);
      const shorts = results.filter((r) => r.durationSeconds > 20 && r.durationSeconds < 300);
      setReels(shorts.length > 0 ? shorts : results.slice(0, 20));
    } catch {
      toast.error('Failed to load reels');
    }
    setLoading(false);
  };

  const currentReel = reels[currentIndex];

  useEffect(() => {
    if (!currentReel) return;
    const song: Song = {
      id: currentReel.id, title: currentReel.title, artist: currentReel.artist,
      album: currentReel.album, duration: currentReel.duration, durationSeconds: currentReel.durationSeconds,
      albumArt: currentReel.albumArt, audioUrl: currentReel.audioUrl, youtubeId: currentReel.youtubeId,
    };
    const reelQueue = reels.map((r) => ({
      id: r.id, title: r.title, artist: r.artist, album: r.album, duration: r.duration,
      durationSeconds: r.durationSeconds, albumArt: r.albumArt, audioUrl: r.audioUrl, youtubeId: r.youtubeId,
    }));
    setQueue(reelQueue);
    playSong(song);
  }, [currentIndex, currentReel?.id]);

  const goToReel = useCallback((direction: 'up' | 'down') => {
    if (isTransitioning.current) return;
    isTransitioning.current = true;
    hapticPress();
    setSlideDirection(direction);
    if (direction === 'up' && currentIndex < reels.length - 1) setCurrentIndex((prev) => prev + 1);
    if (direction === 'down' && currentIndex > 0) setCurrentIndex((prev) => prev - 1);
    setTimeout(() => {
      isTransitioning.current = false;
      setSlideDirection(null);
    }, 400);
  }, [currentIndex, reels.length]);

  const handleTouchStart = (e: React.TouchEvent) => { touchStartY.current = e.touches[0].clientY; };
  const handleTouchEnd = (e: React.TouchEvent) => {
    const diff = touchStartY.current - e.changedTouches[0].clientY;
    if (Math.abs(diff) > 50) goToReel(diff > 0 ? 'up' : 'down');
  };

  const isCurrentLiked = currentReel && likedSongs?.some((ls: any) => {
    return ls.song_id === currentReel.id || ls.songs?.youtube_id === currentReel.youtubeId;
  });

  const handleLike = async () => {
    if (!user || !currentReel) return toast.error('Sign in to like');
    try {
      const dbSongId = await ensureSong.mutateAsync({
        id: currentReel.id, title: currentReel.title, artist: currentReel.artist,
        album: currentReel.album || 'YouTube Music', duration: currentReel.duration || '0:00',
        albumArt: currentReel.albumArt, audioUrl: currentReel.audioUrl, youtubeId: currentReel.youtubeId,
      });
      if (isCurrentLiked) await unlikeMutation.mutateAsync(dbSongId);
      else { await likeMutation.mutateAsync(dbSongId); hapticSuccess(); }
    } catch {}
  };

  const handleShare = async () => {
    if (!currentReel?.youtubeId) return;
    const url = `https://youtu.be/${currentReel.youtubeId}`;
    if (navigator.share) await navigator.share({ title: currentReel.title, url });
    else { await navigator.clipboard.writeText(url); toast.success('Link copied'); }
  };

  const handleClose = () => {
    pause();
    if (previousQueueRef.current.length > 0) setQueue(previousQueueRef.current);
    if (previousSongRef.current) setTimeout(() => playSong(previousSongRef.current as Song), 100);
    navigate(-1);
  };

  if (loading) {
    return (
      <div className="fixed inset-0 z-30 bg-black flex items-center justify-center" style={{ bottom: '66px' }}>
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 text-white animate-spin" />
          <p className="text-white/60 text-sm">Loading reels...</p>
        </div>
      </div>
    );
  }

  if (!currentReel) {
    return (
      <div className="fixed inset-0 z-30 bg-black flex items-center justify-center" style={{ bottom: '66px' }}>
        <div className="text-center">
          <p className="text-white text-lg font-bold mb-2">No reels available</p>
          <button onClick={handleClose} className="px-6 py-2 rounded-full bg-primary text-primary-foreground font-semibold">Go Back</button>
        </div>
      </div>
    );
  }

  const currentSongForSave: Song = {
    id: currentReel.id, title: currentReel.title, artist: currentReel.artist,
    album: currentReel.album, duration: currentReel.duration, durationSeconds: currentReel.durationSeconds,
    albumArt: currentReel.albumArt, audioUrl: currentReel.audioUrl, youtubeId: currentReel.youtubeId,
  };

  return (
    <>
      <div
        className="fixed inset-0 z-30 bg-black select-none overflow-hidden"
        style={{ bottom: '66px' }}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onWheel={(e) => Math.abs(e.deltaY) > 30 && goToReel(e.deltaY > 0 ? 'up' : 'down')}
      >
        {/* Background blur */}
        <div className="absolute inset-0">
          <img src={currentReel.albumArt} alt="" className="w-full h-full object-cover blur-3xl opacity-30 scale-125" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/50 to-black/80" />
        </div>

        {/* Main content with slide animation */}
        <div
          className={cn(
            "absolute inset-0 flex items-center justify-center transition-transform duration-300",
            slideDirection === 'up' && "animate-slide-up",
            slideDirection === 'down' && "animate-slide-down",
          )}
        >
          {/* Album art / video thumbnail */}
          <div className="relative w-72 h-72 rounded-3xl overflow-hidden shadow-2xl">
            <img src={currentReel.albumArt} alt={currentReel.title} className="w-full h-full object-cover" />
            <button
              onClick={() => { hapticPress(); togglePlay(); }}
              className="absolute inset-0 flex items-center justify-center bg-black/10 active:bg-black/30 transition-colors"
            >
              {!isPlaying && (
                <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center">
                  <Play className="w-8 h-8 text-white ml-1" fill="white" />
                </div>
              )}
            </button>

            {/* Playing indicator */}
            {isPlaying && (
              <div className="absolute bottom-3 left-3 flex items-end gap-0.5 h-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="w-1 bg-white rounded-full animate-equalizer" style={{ animationDelay: `${i * 100}ms` }} />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right side actions */}
        <div className="absolute right-4 bottom-32 flex flex-col items-center gap-5 z-10">
          <button onClick={handleLike} className="flex flex-col items-center gap-1">
            <div className={cn('w-12 h-12 rounded-full flex items-center justify-center backdrop-blur-md transition-all', isCurrentLiked ? 'bg-primary/80' : 'bg-white/10')}>
              <Heart className={cn('w-6 h-6', isCurrentLiked ? 'text-white fill-white' : 'text-white')} />
            </div>
            <span className="text-[10px] text-white/80 font-medium">Like</span>
          </button>
          <button onClick={() => setShowSave(true)} className="flex flex-col items-center gap-1">
            <div className="w-12 h-12 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center">
              <Plus className="w-6 h-6 text-white" />
            </div>
            <span className="text-[10px] text-white/80 font-medium">Save</span>
          </button>
          <button onClick={handleShare} className="flex flex-col items-center gap-1">
            <div className="w-12 h-12 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center">
              <Share2 className="w-6 h-6 text-white" />
            </div>
            <span className="text-[10px] text-white/80 font-medium">Share</span>
          </button>
          <button onClick={() => setIsMuted(!isMuted)} className="flex flex-col items-center gap-1">
            <div className="w-12 h-12 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center">
              {isMuted ? <VolumeX className="w-6 h-6 text-white" /> : <Volume2 className="w-6 h-6 text-white" />}
            </div>
            <span className="text-[10px] text-white/80 font-medium">{isMuted ? 'Unmute' : 'Mute'}</span>
          </button>
        </div>

        {/* Song info (bottom) */}
        <div className="absolute bottom-6 left-4 right-20 z-10">
          <h3 className="text-white text-lg font-bold leading-tight line-clamp-2">{currentReel.title}</h3>
          <p className="text-white/70 text-sm mt-1">{currentReel.artist}</p>
          <div className="flex items-center gap-2 mt-2">
            <span className="text-white/50 text-xs">{currentReel.duration}</span>
            {currentReel.plays && <span className="text-white/50 text-xs">• {currentReel.plays} views</span>}
          </div>
        </div>

        {/* Top bar */}
        <div className="absolute top-0 left-0 right-0 z-10 safe-area-top">
          <div className="flex items-center justify-between px-4 py-4">
            <button onClick={handleClose} className="w-10 h-10 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center active:scale-95 transition-transform">
              <span className="text-white text-lg font-bold">✕</span>
            </button>
            <p className="text-white text-sm font-bold">Reels</p>
            <div className="w-10 text-center">
              <span className="text-white/50 text-xs font-medium">{currentIndex + 1}/{reels.length}</span>
            </div>
          </div>
        </div>

        {/* Swipe hint arrows */}
        <div className="absolute left-1/2 -translate-x-1/2 top-20 z-10 flex flex-col items-center gap-1 opacity-30">
          {currentIndex > 0 && <ChevronUp className="w-5 h-5 text-white animate-bounce" />}
        </div>
        <div className="absolute left-1/2 -translate-x-1/2 bottom-2 z-10 flex flex-col items-center gap-1 opacity-30">
          {currentIndex < reels.length - 1 && <ChevronDown className="w-5 h-5 text-white animate-bounce" />}
        </div>
      </div>
      <AddToPlaylistModal isOpen={showSave} onClose={() => setShowSave(false)} song={currentSongForSave} />
    </>
  );
}
