import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart, Share2, Plus, Play, Pause, Loader2 } from 'lucide-react';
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
  'official music video 2025 global',
  'trending pop music video worldwide',
  'new pop hits music video',
  'top global hits music video',
  'viral pop music 2025',
  'best english music video 2025',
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
     <div className="fixed inset-0 z-30 bg-black flex items-center justify-center" style={{ bottom: '56px' }}>
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 text-white animate-spin" />
          <p className="text-white/60 text-sm">Loading reels...</p>
        </div>
      </div>
    );
  }

  if (!currentReel) {
    return (
      <div className="fixed inset-0 z-30 bg-black flex items-center justify-center" style={{ bottom: '56px' }}>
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
        style={{ bottom: '56px' }}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onWheel={(e) => Math.abs(e.deltaY) > 30 && goToReel(e.deltaY > 0 ? 'up' : 'down')}
      >
        {/* Progress bar */}
        <div className="absolute top-0 left-0 right-0 z-20 safe-area-top">
          <div className="h-[2px] bg-white/10 mx-4 mt-3 rounded-full overflow-hidden">
            <div className="h-full bg-white/70 rounded-full transition-all duration-300" style={{ width: `${((currentIndex + 1) / reels.length) * 100}%` }} />
          </div>
        </div>

        {/* Background */}
        <div className="absolute inset-0">
          <img src={currentReel.albumArt} alt="" className="w-full h-full object-cover blur-3xl opacity-25 scale-150" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/30 to-black/70" />
        </div>

        {/* Center artwork */}
        <div className={cn(
          "absolute inset-0 flex items-center justify-center transition-all duration-300",
          slideDirection === 'up' && "animate-slide-up",
          slideDirection === 'down' && "animate-slide-down",
        )}>
          <div className="relative w-[280px] h-[280px] rounded-2xl overflow-hidden" style={{ boxShadow: '0 20px 60px rgba(0,0,0,0.5)' }}>
            <img src={currentReel.albumArt} alt={currentReel.title} className="w-full h-full object-cover" />
            <button onClick={() => { hapticPress(); togglePlay(); }}
              className="absolute inset-0 flex items-center justify-center">
              {!isPlaying && (
                <div className="w-16 h-16 rounded-full bg-white/15 backdrop-blur-sm flex items-center justify-center">
                  <Play className="w-8 h-8 text-white ml-1" fill="white" />
                </div>
              )}
            </button>
            {isPlaying && (
              <div className="absolute bottom-3 left-3 flex items-end gap-[3px] h-4">
                {[0,1,2,3].map(i => (
                  <div key={i} className="w-[3px] bg-white rounded-full animate-equalizer" style={{ animationDelay: `${i * 100}ms` }} />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right actions */}
        <div className="absolute right-3 bottom-28 flex flex-col items-center gap-5 z-10">
          <button onClick={handleLike} className="flex flex-col items-center gap-1">
            <div className={cn('w-11 h-11 rounded-full flex items-center justify-center', isCurrentLiked ? 'bg-primary' : 'bg-white/10 backdrop-blur-sm')}>
              <Heart className={cn('w-5 h-5', isCurrentLiked ? 'text-white fill-white' : 'text-white')} />
            </div>
            <span className="text-[10px] text-white/70 font-medium">Like</span>
          </button>
          <button onClick={() => setShowSave(true)} className="flex flex-col items-center gap-1">
            <div className="w-11 h-11 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center">
              <Plus className="w-5 h-5 text-white" />
            </div>
            <span className="text-[10px] text-white/70 font-medium">Save</span>
          </button>
          <button onClick={handleShare} className="flex flex-col items-center gap-1">
            <div className="w-11 h-11 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center">
              <Share2 className="w-5 h-5 text-white" />
            </div>
            <span className="text-[10px] text-white/70 font-medium">Share</span>
          </button>
        </div>

        {/* Song info */}
        <div className="absolute bottom-5 left-4 right-16 z-10">
          <h3 className="text-white text-base font-bold leading-tight line-clamp-2">{currentReel.title}</h3>
          <p className="text-white/60 text-sm mt-1">{currentReel.artist}</p>
          <span className="text-white/40 text-xs mt-1 inline-block">{currentReel.duration}</span>
        </div>

        {/* Close button */}
        <div className="absolute top-0 left-0 right-0 z-10 safe-area-top">
          <div className="flex items-center justify-between px-4 pt-5">
            <button onClick={handleClose} className="w-9 h-9 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center active:scale-95">
              <span className="text-white text-base font-bold">✕</span>
            </button>
            <p className="text-white/80 text-xs font-semibold">{currentIndex + 1} / {reels.length}</p>
            <div className="w-9" />
          </div>
        </div>
      </div>
      <AddToPlaylistModal isOpen={showSave} onClose={() => setShowSave(false)} song={currentSongForSave} />
    </>
  );
}
