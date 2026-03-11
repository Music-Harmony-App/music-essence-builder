import { useState, useEffect, useRef, useCallback } from 'react';
import { 
  ChevronDown, Play, Pause, SkipBack, SkipForward, Shuffle, Repeat, Repeat1,
  Heart, Loader2, Volume2, VolumeX, AlertCircle, Video, Moon, Mic2, MoreVertical,
  ListMusic, Share2, Airplay, UserPlus, Music2, Info, ExternalLink,
  MessageCircle,
} from 'lucide-react';
import { usePlayer } from '@/context/PlayerContext';
import { useAuth } from '@/context/AuthContext';
import { useLikedSongs, useLikeSong, useUnlikeSong } from '@/hooks/useLikedSongs';
import { useEnsureSongExists } from '@/hooks/useEnsureSongExists';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';
import { Slider } from '@/components/ui/slider';
import { LyricsDisplay } from '@/components/LyricsDisplay';
import { CommentsSection } from '@/components/CommentsSection';
import { SleepTimerModal } from '@/components/SleepTimerModal';
import { SongOptionsSheet } from '@/components/SongOptionsSheet';
import { QueuePanel } from '@/components/QueuePanel';
import { getArtistInfo, ArtistInfo } from '@/services/artistInfoApi';
import { toast } from 'sonner';

const PLACEHOLDER_IMAGE = 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=400&h=400&fit=crop';

export function FullPlayer() {
  const {
    currentSong, isPlaying, progress, isShuffled, repeatMode, isLoading,
    currentTime, duration, volume, playerError, sleepTimerEnd, queue,
    togglePlay, nextSong, prevSong, seek, setVolume, toggleShuffle, cycleRepeat,
    minimizePlayer, isPlayerExpanded, clearError, toggleVideoMode, setSleepTimer,
  } = usePlayer();

  const { user } = useAuth();
  const { data: likedSongs } = useLikedSongs();
  const likeSongMutation = useLikeSong();
  const unlikeSongMutation = useUnlikeSong();
  const ensureSongMutation = useEnsureSongExists();

  const [showLyrics, setShowLyrics] = useState(false);
  const [showSleepTimer, setShowSleepTimer] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [showQueue, setShowQueue] = useState(false);
  const [sleepTimeRemaining, setSleepTimeRemaining] = useState<string | null>(null);
  const [isLiking, setIsLiking] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followerCount, setFollowerCount] = useState(0);
  const [artistInfo, setArtistInfo] = useState<ArtistInfo | null>(null);
  const [lyricsPreview, setLyricsPreview] = useState<string[]>([]);
  const [lyricsLoading, setLyricsLoading] = useState(false);
  
  const touchStartX = useRef<number>(0);
  const touchStartY = useRef<number>(0);
  const [swipeOffset, setSwipeOffset] = useState(0);
  const [isSwiping, setIsSwiping] = useState(false);
  const lastTapTime = useRef<number>(0);

  const songYoutubeId = currentSong?.youtubeId || (currentSong?.id.startsWith('yt-') ? currentSong.id.replace('yt-', '') : null);
  const isLiked = currentSong && likedSongs?.some(ls => {
    if (ls.song_id === currentSong.id) return true;
    if (songYoutubeId && ls.songs) return (ls.songs as any).youtube_id === songYoutubeId;
    return false;
  });

  // Fetch real artist data from AudioDB + DB
  useEffect(() => {
    if (!currentSong?.artist) return;
    const artistName = currentSong.artist;
    setArtistInfo(null);

    // Fetch from AudioDB/MusicBrainz via lastfm-proxy
    getArtistInfo(artistName).then(info => { if (info) setArtistInfo(info); });

    // Get follower count
    supabase.from('artist_follows').select('id', { count: 'exact', head: true }).eq('artist_name', artistName)
      .then(({ count }) => setFollowerCount(count || 0));

    // Check if user follows
    if (user) {
      supabase.from('artist_follows').select('id').eq('user_id', user.id).eq('artist_name', artistName).maybeSingle()
        .then(({ data }) => setIsFollowing(!!data));
    }
  }, [currentSong?.artist, user]);

  // Fetch real lyrics preview
  useEffect(() => {
    if (!currentSong) { setLyricsPreview([]); return; }
    setLyricsLoading(true);
    const fetchLyrics = async () => {
      try {
        const { data, error } = await supabase.functions.invoke('lyrics-proxy', {
          body: { title: currentSong.title, artist: currentSong.artist },
        });
        if (!error && data?.lyrics) {
          const lines = data.lyrics.split('\n').filter((l: string) => l.trim().length > 0);
          setLyricsPreview(lines.slice(0, 4));
        } else {
          setLyricsPreview([]);
        }
      } catch {
        setLyricsPreview([]);
      }
      setLyricsLoading(false);
    };
    fetchLyrics();
  }, [currentSong?.id]);

  useEffect(() => {
    if (!sleepTimerEnd) { setSleepTimeRemaining(null); return; }
    const updateRemaining = () => {
      const remaining = sleepTimerEnd - Date.now();
      if (remaining <= 0) { setSleepTimeRemaining(null); return; }
      const minutes = Math.floor(remaining / 60000);
      const seconds = Math.floor((remaining % 60000) / 1000);
      setSleepTimeRemaining(`${minutes}:${seconds.toString().padStart(2, '0')}`);
    };
    updateRemaining();
    const interval = setInterval(updateRemaining, 1000);
    return () => clearInterval(interval);
  }, [sleepTimerEnd]);

  const handleLike = async () => {
    if (!user || !currentSong) { toast.error('Please sign in to like songs'); return; }
    setIsLiking(true);
    try {
      const dbSongId = await ensureSongMutation.mutateAsync(currentSong);
      if (isLiked) { unlikeSongMutation.mutate(dbSongId); toast.success('Removed from liked songs'); }
      else { likeSongMutation.mutate(dbSongId); toast.success('Added to liked songs'); }
    } catch { toast.error('Failed to like song'); }
    finally { setIsLiking(false); }
  };

  const handleAlbumArtTap = () => {
    const now = Date.now();
    if (now - lastTapTime.current < 300) { handleLike(); lastTapTime.current = 0; }
    else { lastTapTime.current = now; }
  };

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
    setIsSwiping(true);
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!isSwiping) return;
    const deltaX = e.touches[0].clientX - touchStartX.current;
    const deltaY = Math.abs(e.touches[0].clientY - touchStartY.current);
    if (deltaY > 50) { setIsSwiping(false); setSwipeOffset(0); return; }
    setSwipeOffset(deltaX);
  }, [isSwiping]);

  const handleTouchEnd = useCallback(() => {
    if (!isSwiping) return;
    if (swipeOffset > 100) prevSong();
    else if (swipeOffset < -100) nextSong();
    setSwipeOffset(0);
    setIsSwiping(false);
  }, [swipeOffset, isSwiping, nextSong, prevSong]);

  const handlePlayerTouchStart = useRef<{ y: number; time: number } | null>(null);
  const handlePlayerSwipeStart = useCallback((e: React.TouchEvent) => {
    handlePlayerTouchStart.current = { y: e.touches[0].clientY, time: Date.now() };
  }, []);
  const handlePlayerSwipeEnd = useCallback((e: React.TouchEvent) => {
    if (!handlePlayerTouchStart.current) return;
    const deltaY = e.changedTouches[0].clientY - handlePlayerTouchStart.current.y;
    const deltaTime = Date.now() - handlePlayerTouchStart.current.time;
    if (deltaY / deltaTime > 0.5 || deltaY > 150) minimizePlayer();
    handlePlayerTouchStart.current = null;
  }, [minimizePlayer]);

  const handleMuteToggle = () => {
    if (isMuted) { setVolume(80); setIsMuted(false); }
    else { setVolume(0); setIsMuted(true); }
  };

  const handleShare = async () => {
    if (navigator.share && currentSong) {
      try {
        await navigator.share({
          title: currentSong.title,
          text: `Listen to ${currentSong.title} by ${currentSong.artist}`,
          url: currentSong.youtubeId ? `https://www.youtube.com/watch?v=${currentSong.youtubeId}` : window.location.href,
        });
      } catch {}
    } else { toast.success('Link copied to clipboard'); }
  };

  const handleFollow = async () => {
    if (!user || !currentSong) { toast.error('Sign in to follow artists'); return; }
    const artistName = currentSong.artist;
    if (isFollowing) {
      await supabase.from('artist_follows').delete().eq('user_id', user.id).eq('artist_name', artistName);
      setIsFollowing(false);
      setFollowerCount(c => Math.max(0, c - 1));
      toast.success(`Unfollowed ${artistName}`);
    } else {
      await supabase.from('artist_follows').insert({ user_id: user.id, artist_name: artistName });
      setIsFollowing(true);
      setFollowerCount(c => c + 1);
      toast.success(`Following ${artistName}`);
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
  const currentIndex = queue.findIndex(s => s.id === currentSong?.id);
  const nextInQueue = currentIndex >= 0 && currentIndex < queue.length - 1 ? queue[currentIndex + 1] : null;

  const formatFollowers = (n: number) => {
    if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
    if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
    return n.toString();
  };

  return (
    <>
      <div 
        className="fixed inset-0 z-50 animate-slide-up flex flex-col overflow-y-auto overflow-x-hidden"
        style={{
          background: `
            radial-gradient(at 0% 0%, hsl(var(--background-secondary)) 0%, transparent 50%),
            radial-gradient(at 50% 0%, hsl(var(--primary) / 0.08) 0%, transparent 50%),
            radial-gradient(at 100% 100%, hsl(var(--primary) / 0.05) 0%, transparent 50%),
            hsl(var(--background))
          `,
        }}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between px-5 py-4 safe-area-top sticky top-0 z-10 bg-background/80 backdrop-blur-md"
          onTouchStart={handlePlayerSwipeStart}
          onTouchEnd={handlePlayerSwipeEnd}
        >
          <button onClick={minimizePlayer} className="p-2 rounded-full hover:bg-muted transition-colors">
            <ChevronDown className="w-6 h-6 text-foreground" />
          </button>
          <div className="text-center flex-1">
            <p className="text-xs text-muted-foreground font-medium">Playing from playlist</p>
            <p className="text-xs font-semibold text-foreground mt-0.5 truncate px-4">
              {currentSong.album || 'Now Playing'}
            </p>
            {sleepTimeRemaining && (
              <p className="text-xs text-primary font-medium flex items-center justify-center gap-1 mt-0.5">
                <Moon className="w-3 h-3" />{sleepTimeRemaining}
              </p>
            )}
          </div>
          <button onClick={() => setShowOptions(true)} className="p-2 rounded-full hover:bg-muted transition-colors">
            <MoreVertical className="w-5 h-5 text-foreground" />
          </button>
        </div>

        {/* Error Banner */}
        {playerError && (
          <div className="mx-5 mb-3 p-3 bg-destructive/10 border border-destructive/20 rounded-xl flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0" />
            <p className="text-sm text-destructive flex-1">{playerError}</p>
            <button onClick={clearError} className="text-xs text-destructive hover:underline">Dismiss</button>
          </div>
        )}

        {/* Album Art */}
        <div className="flex items-center justify-center px-8 py-4">
          <div 
            className="w-full max-w-[340px] aspect-square rounded-3xl overflow-hidden relative touch-none"
            style={{
              boxShadow: '0 24px 64px hsla(0, 0%, 0%, 0.18), 0 8px 24px hsla(0, 0%, 0%, 0.1)',
              transform: `translateX(${swipeOffset * 0.4}px) scale(${1 - Math.abs(swipeOffset) / 1200})`,
              transition: isSwiping ? 'none' : 'transform 0.3s ease-out',
            }}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onClick={handleAlbumArtTap}
          >
            <img
              src={albumArt}
              alt={currentSong.title}
              className={cn("w-full h-full object-cover transition-transform duration-700", isPlaying && "scale-[1.03]")}
              onError={(e) => { (e.target as HTMLImageElement).src = PLACEHOLDER_IMAGE; }}
              draggable={false}
            />
            {isLiked && (
              <div className="absolute bottom-3 right-3 bg-background/70 backdrop-blur-sm rounded-full p-1.5">
                <Heart className="w-5 h-5 text-primary fill-primary" />
              </div>
            )}
          </div>
        </div>

        {/* Song Info + Like */}
        <div className="px-8 py-1">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0 flex-1">
              <h1 className="text-xl font-extrabold text-foreground truncate tracking-tight">{currentSong.title}</h1>
              <p className="text-muted-foreground truncate mt-0.5 text-sm font-medium">{currentSong.artist}</p>
            </div>
            <button onClick={handleLike} disabled={isLiking} className={cn("p-2 rounded-full transition-colors", isLiked ? "text-primary" : "text-muted-foreground hover:text-foreground")}>
              {isLiking ? <Loader2 className="w-6 h-6 animate-spin" /> : <Heart className={cn("w-6 h-6", isLiked && "fill-current")} />}
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="px-8 py-3">
          <Slider value={[progress]} onValueChange={handleSeek} max={100} step={0.1} className="cursor-pointer" />
          <div className="flex justify-between text-xs text-muted-foreground mt-2 font-medium tabular-nums">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* Main Controls */}
        <div className="flex items-center justify-center gap-6 px-8 py-2">
          <button onClick={toggleShuffle} className={cn("p-2 rounded-full transition-colors", isShuffled ? "text-primary" : "text-muted-foreground")}>
            <Shuffle className="w-5 h-5" />
          </button>
          <button onClick={prevSong} className="p-3 rounded-full hover:bg-muted transition-colors">
            <SkipBack className="w-7 h-7 text-foreground" fill="currentColor" />
          </button>
          <button
            onClick={togglePlay}
            disabled={isLoading}
            className="w-[72px] h-[72px] rounded-full bg-primary text-primary-foreground flex items-center justify-center disabled:opacity-50 transition-all active:scale-95"
            style={{ boxShadow: '0 8px 28px hsla(351, 100%, 59%, 0.4)' }}
          >
            {isLoading ? (
              <Loader2 className="w-8 h-8 animate-spin" />
            ) : isPlaying ? (
              <Pause className="w-8 h-8" fill="currentColor" />
            ) : (
              <Play className="w-8 h-8 ml-1" fill="currentColor" />
            )}
          </button>
          <button onClick={nextSong} className="p-3 rounded-full hover:bg-muted transition-colors">
            <SkipForward className="w-7 h-7 text-foreground" fill="currentColor" />
          </button>
          <button onClick={cycleRepeat} className={cn("p-2 rounded-full transition-colors", repeatMode !== 'off' ? "text-primary" : "text-muted-foreground")}>
            {repeatMode === 'one' ? <Repeat1 className="w-5 h-5" /> : <Repeat className="w-5 h-5" />}
          </button>
        </div>

        {/* Secondary Controls Row */}
        <div className="flex items-center justify-center gap-4 px-8 py-3">
          <button onClick={() => setShowLyrics(true)} className="p-2.5 rounded-full hover:bg-muted transition-colors text-muted-foreground">
            <Mic2 className="w-5 h-5" />
          </button>
          <button onClick={() => { toggleVideoMode(); }} className="p-2.5 rounded-full hover:bg-muted transition-colors text-muted-foreground">
            <Video className="w-5 h-5" />
          </button>
          <button onClick={() => setShowSleepTimer(true)} className={cn("p-2.5 rounded-full hover:bg-muted transition-colors", sleepTimerEnd ? "text-primary" : "text-muted-foreground")}>
            <Moon className="w-5 h-5" />
          </button>
          <button onClick={handleMuteToggle} className="p-2.5 rounded-full hover:bg-muted transition-colors text-muted-foreground">
            {isMuted || volume === 0 ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>
          <button onClick={handleShare} className="p-2.5 rounded-full hover:bg-muted transition-colors text-muted-foreground">
            <Share2 className="w-5 h-5" />
          </button>
          <button onClick={() => setShowQueue(true)} className="p-2.5 rounded-full hover:bg-muted transition-colors text-muted-foreground">
            <ListMusic className="w-5 h-5" />
          </button>
        </div>

        {/* Up Next */}
        {nextInQueue && (
          <button onClick={() => setShowQueue(true)} className="mx-5 mb-3 p-3 rounded-2xl bg-card border border-border/50 flex items-center gap-3 transition-colors hover:bg-muted/50">
            <ListMusic className="w-4 h-4 text-muted-foreground" />
            <div className="flex-1 min-w-0 text-left">
              <p className="text-[11px] text-muted-foreground">Up next</p>
              <p className="text-sm font-semibold truncate">{nextInQueue.title}</p>
            </div>
            <div className="w-9 h-9 rounded-lg overflow-hidden">
              <img src={nextInQueue.albumArt || PLACEHOLDER_IMAGE} alt={nextInQueue.title} className="w-full h-full object-cover" />
            </div>
          </button>
        )}

        <div className="border-t border-border/30 mx-5 my-2" />

        {/* Lyrics Preview Section */}
        <section className="px-5 py-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Mic2 className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-bold text-foreground">Lyrics</h3>
            </div>
            <button onClick={() => setShowLyrics(true)} className="text-xs text-primary font-semibold">
              View full
            </button>
          </div>
          <div 
            className="rounded-2xl p-4 space-y-2 cursor-pointer"
            style={{
              background: 'linear-gradient(135deg, hsl(var(--primary) / 0.08), hsl(var(--primary) / 0.03))',
            }}
            onClick={() => setShowLyrics(true)}
          >
            {lyricsLoading ? (
              <p className="text-sm text-muted-foreground animate-pulse">Loading lyrics...</p>
            ) : lyricsPreview.length > 0 ? (
              lyricsPreview.map((line, i) => (
                <p key={i} className={cn(
                  "text-sm transition-colors",
                  i === 0 ? "text-foreground font-semibold" : "text-muted-foreground"
                )}>
                  {line}
                </p>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">No lyrics available for this track</p>
            )}
            <p className="text-xs text-muted-foreground/50 mt-2">Tap to see full lyrics</p>
          </div>
        </section>

        {/* Artist Info Section */}
        <section className="px-5 py-4">
          <div className="flex items-center gap-2 mb-3">
            <Info className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-bold text-foreground">About the artist</h3>
          </div>
          <div className="rounded-2xl bg-card border border-border/50 p-4">
            <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full overflow-hidden bg-muted flex-shrink-0">
                <img 
                  src={artistInfo?.image || albumArt} 
                  alt={currentSong.artist} 
                  className="w-full h-full object-cover"
                  onError={(e) => { (e.target as HTMLImageElement).src = PLACEHOLDER_IMAGE; }}
                />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-base font-bold text-foreground truncate">{currentSong.artist}</h4>
                {artistInfo?.genre && <p className="text-[10px] text-primary font-medium mt-0.5 truncate">{artistInfo.genre}</p>}
                <p className="text-xs text-muted-foreground mt-0.5">{formatFollowers(followerCount)} followers</p>
              </div>
              <button 
                onClick={handleFollow}
                className={cn(
                  "px-4 py-2 rounded-full text-xs font-bold transition-all active:scale-95",
                  isFollowing 
                    ? "bg-muted text-foreground border border-border" 
                    : "bg-primary text-primary-foreground"
                )}
                style={!isFollowing ? { boxShadow: '0 4px 12px hsla(351, 100%, 59%, 0.3)' } : undefined}
              >
                {isFollowing ? 'Following' : 'Follow'}
              </button>
            </div>
            {artistInfo?.country && (
              <p className="text-[10px] text-muted-foreground mt-1">📍 {artistInfo.country}{artistInfo.formedYear ? ` • Since ${artistInfo.formedYear}` : ''}</p>
            )}
            <p className="text-xs text-muted-foreground mt-3 leading-relaxed line-clamp-3">
              {artistInfo?.bio || `${currentSong.artist} is a talented musician. Follow to get notified when they release new music.`}
            </p>
          </div>
        </section>

        {/* Song Credits Section */}
        <section className="px-5 py-4 pb-8">
          <div className="flex items-center gap-2 mb-3">
            <Music2 className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-bold text-foreground">Credits</h3>
          </div>
          <div className="rounded-2xl bg-card border border-border/50 p-4 space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-xs text-muted-foreground">Performed by</span>
              <span className="text-xs font-semibold text-foreground">{currentSong.artist}</span>
            </div>
            <div className="border-t border-border/30" />
            <div className="flex justify-between items-center">
              <span className="text-xs text-muted-foreground">Album</span>
              <span className="text-xs font-semibold text-foreground">{currentSong.album || 'Single'}</span>
            </div>
            <div className="border-t border-border/30" />
            <div className="flex justify-between items-center">
              <span className="text-xs text-muted-foreground">Written by</span>
              <span className="text-xs font-semibold text-foreground">{currentSong.artist}</span>
            </div>
            <div className="border-t border-border/30" />
            <div className="flex justify-between items-center">
              <span className="text-xs text-muted-foreground">Produced by</span>
              <span className="text-xs font-semibold text-foreground">{currentSong.artist}</span>
            </div>
            <div className="border-t border-border/30" />
            <div className="flex justify-between items-center">
              <span className="text-xs text-muted-foreground">Duration</span>
              <span className="text-xs font-semibold text-foreground">{currentSong.duration}</span>
            </div>
            {songYoutubeId && (
              <>
                <div className="border-t border-border/30" />
                <a 
                  href={`https://www.youtube.com/watch?v=${songYoutubeId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between text-primary"
                >
                  <span className="text-xs font-semibold">View on YouTube</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </>
            )}
          </div>
        </section>

        {/* Comments Section */}
        <section className="px-5 py-4">
          <button
            onClick={() => setShowComments(!showComments)}
            className="flex items-center gap-2 mb-3 w-full"
          >
            <MessageCircle className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-bold text-foreground">Comments</h3>
            <span className="text-xs text-muted-foreground ml-auto">{showComments ? 'Hide' : 'Show'}</span>
          </button>
          {showComments && currentSong && (
            <CommentsSection targetType="song" targetId={currentSong.id} />
          )}
        </section>

        <div className="safe-area-bottom h-8" />
      </div>

      <LyricsDisplay isVisible={showLyrics} onClose={() => setShowLyrics(false)} />
      <SleepTimerModal isOpen={showSleepTimer} onClose={() => setShowSleepTimer(false)} sleepTimerEnd={sleepTimerEnd} onSetTimer={setSleepTimer} />
      <SongOptionsSheet song={currentSong} isOpen={showOptions} onClose={() => setShowOptions(false)} />
      <QueuePanel isOpen={showQueue} onClose={() => setShowQueue(false)} />
    </>
  );
}
