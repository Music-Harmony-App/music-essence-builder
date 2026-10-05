import { useState, useEffect, useRef, useCallback } from 'react';
import {
  ChevronDown, Play, Pause, SkipBack, SkipForward, Shuffle, Repeat, Repeat1,
  Heart, Loader2, Volume2, VolumeX, AlertCircle, Video, Moon, Mic2, MoreVertical,
  ListMusic, Share2, UserPlus, Music2, Info, ExternalLink, MessageCircle, Plus,
} from 'lucide-react';
import { usePlayer } from '@/context/PlayerContext';
import { useAuth } from '@/context/AuthContext';
import { useLikedSongs, useLikeSong, useUnlikeSong } from '@/hooks/useLikedSongs';
import { useEnsureSongExists } from '@/hooks/useEnsureSongExists';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { LyricsDisplay } from '@/components/LyricsDisplay';
import { CommentsSection } from '@/components/CommentsSection';
import { SleepTimerModal } from '@/components/SleepTimerModal';
import { SongOptionsSheet } from '@/components/SongOptionsSheet';
import { QueuePanel } from '@/components/QueuePanel';
import { AddToPlaylistModal } from '@/components/AddToPlaylistModal';
import { getArtistInfo, ArtistInfo } from '@/services/artistInfoApi';
import { toast } from 'sonner';

const PLACEHOLDER_IMAGE = 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=600&h=600&fit=crop';

/**
 * VibeStream Now Playing — full-screen modal.
 * Per spec: radial album-color glow background, 280px rotating album art,
 * progress, controls, action buttons, lyrics + queue toggles.
 * Bottom nav stays visible (player closes nav itself only when Reels page).
 */
export function FullPlayer() {
  const {
    currentSong, isPlaying, progress, isShuffled, repeatMode, isLoading,
    currentTime, duration, volume, playerError, sleepTimerEnd, queue, isVideoMode, canToggleVideo,
    togglePlay, nextSong, prevSong, seek, setVolume, toggleShuffle, cycleRepeat,
    minimizePlayer, isPlayerExpanded, clearError, toggleVideoMode, setSleepTimer,
  } = usePlayer();

  const { user } = useAuth();
  const { data: likedSongs } = useLikedSongs();
  const likeMutation = useLikeSong();
  const unlikeMutation = useUnlikeSong();
  const ensureSongMutation = useEnsureSongExists();

  const [showLyrics, setShowLyrics] = useState(false);
  const [showSleepTimer, setShowSleepTimer] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [showQueue, setShowQueue] = useState(false);
  const [showAddToPlaylist, setShowAddToPlaylist] = useState(false);
  const [sleepTimeRemaining, setSleepTimeRemaining] = useState<string | null>(null);
  const [isLiking, setIsLiking] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followerCount, setFollowerCount] = useState(0);
  const [artistInfo, setArtistInfo] = useState<ArtistInfo | null>(null);
  const [lyricsPreview, setLyricsPreview] = useState<string[]>([]);
  const [lyricsLoading, setLyricsLoading] = useState(false);
  const [heartPop, setHeartPop] = useState(false);
  const previousVolumeRef = useRef(volume || 80);

  const touchStartX = useRef(0);
  const touchStartY = useRef(0);
  const [swipeOffset, setSwipeOffset] = useState(0);
  const [isSwiping, setIsSwiping] = useState(false);
  const lastTapTime = useRef(0);

  const songYoutubeId = currentSong?.youtubeId || (currentSong?.id.startsWith('yt-') ? currentSong.id.replace('yt-', '') : null);
  const isLiked = !!(currentSong && likedSongs?.some(ls => {
    if (ls.song_id === currentSong.id) return true;
    if (songYoutubeId && ls.songs) return (ls.songs as any).youtube_id === songYoutubeId;
    return false;
  }));

  // ── Artist data ─────────────────────────────────────────
  useEffect(() => {
    if (!currentSong?.artist) return;
    const artistName = currentSong.artist;
    setArtistInfo(null);
    getArtistInfo(artistName).then(info => { if (info) setArtistInfo(info); });
    supabase.from('artist_follows').select('id', { count: 'exact', head: true }).eq('artist_name', artistName)
      .then(({ count }) => setFollowerCount(count || 0));
    if (user) {
      supabase.from('artist_follows').select('id').eq('user_id', user.id).eq('artist_name', artistName).maybeSingle()
        .then(({ data }) => setIsFollowing(!!data));
    }
  }, [currentSong?.artist, user]);

  // ── Lyrics preview ──────────────────────────────────────
  useEffect(() => {
    if (!currentSong) { setLyricsPreview([]); return; }
    setLyricsLoading(true);
    (async () => {
      try {
        const { data, error } = await supabase.functions.invoke('lyrics-proxy', {
          body: { title: currentSong.title, artist: currentSong.artist },
        });
        if (!error && data?.lyrics) {
          const lines = data.lyrics.split('\n').filter((l: string) => l.trim().length > 0);
          setLyricsPreview(lines.slice(0, 4));
        } else { setLyricsPreview([]); }
      } catch { setLyricsPreview([]); }
      setLyricsLoading(false);
    })();
  }, [currentSong?.id]);

  // ── Sleep timer countdown ───────────────────────────────
  useEffect(() => {
    if (!sleepTimerEnd) { setSleepTimeRemaining(null); return; }
    const update = () => {
      const remaining = sleepTimerEnd - Date.now();
      if (remaining <= 0) { setSleepTimeRemaining(null); return; }
      const mins = Math.floor(remaining / 60000);
      const secs = Math.floor((remaining % 60000) / 1000);
      setSleepTimeRemaining(`${mins}:${secs.toString().padStart(2, '0')}`);
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [sleepTimerEnd]);

  // ── Like ────────────────────────────────────────────────
  const handleLike = async () => {
    if (!user || !currentSong) { toast.error('Please sign in to like songs'); return; }
    setIsLiking(true);
    setHeartPop(true);
    setTimeout(() => setHeartPop(false), 280);
    try {
      const dbSongId = await ensureSongMutation.mutateAsync(currentSong);
      if (isLiked) { unlikeMutation.mutate(dbSongId); toast.success('Removed from Liked'); }
      else { likeMutation.mutate(dbSongId); toast.success('Added to Liked'); }
    } catch { toast.error('Failed to like song'); }
    finally { setIsLiking(false); }
  };

  // ── Album-art tap → double-tap = like ───────────────────
  const handleAlbumArtTap = () => {
    const now = Date.now();
    if (now - lastTapTime.current < 300) { handleLike(); lastTapTime.current = 0; }
    else { lastTapTime.current = now; }
  };

  // ── Horizontal swipe (album art) → prev/next ────────────
  const onArtTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
    setIsSwiping(true);
  }, []);
  const onArtTouchMove = useCallback((e: React.TouchEvent) => {
    if (!isSwiping) return;
    const dx = e.touches[0].clientX - touchStartX.current;
    const dy = Math.abs(e.touches[0].clientY - touchStartY.current);
    if (dy > 50) { setIsSwiping(false); setSwipeOffset(0); return; }
    setSwipeOffset(dx);
  }, [isSwiping]);
  const onArtTouchEnd = useCallback(() => {
    if (!isSwiping) return;
    if (swipeOffset > 100) prevSong();
    else if (swipeOffset < -100) nextSong();
    setSwipeOffset(0);
    setIsSwiping(false);
  }, [swipeOffset, isSwiping, nextSong, prevSong]);

  // ── Swipe down on header → minimize ─────────────────────
  const headerTouch = useRef<{ y: number; time: number } | null>(null);
  const onHeaderTouchStart = useCallback((e: React.TouchEvent) => {
    headerTouch.current = { y: e.touches[0].clientY, time: Date.now() };
  }, []);
  const onHeaderTouchEnd = useCallback((e: React.TouchEvent) => {
    if (!headerTouch.current) return;
    const dy = e.changedTouches[0].clientY - headerTouch.current.y;
    const dt = Date.now() - headerTouch.current.time;
    if (dy / dt > 0.5 || dy > 150) minimizePlayer();
    headerTouch.current = null;
  }, [minimizePlayer]);

  const handleMuteToggle = () => {
    if (isMuted || volume === 0) {
      setVolume(previousVolumeRef.current);
      setIsMuted(false);
    } else {
      previousVolumeRef.current = volume;
      setVolume(0);
      setIsMuted(true);
    }
  };

  const handleShare = async () => {
    if (!currentSong) return;
    const url = currentSong.youtubeId
      ? `https://www.youtube.com/watch?v=${currentSong.youtubeId}`
      : window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: currentSong.title, text: `Listen to ${currentSong.title} by ${currentSong.artist}`, url });
      } catch {}
    } else {
      try { await navigator.clipboard.writeText(url); toast.success('Link copied'); }
      catch { toast.error('Could not copy link'); }
    }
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

  if (!isPlayerExpanded || !currentSong || isVideoMode) return null;

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const ss = Math.floor(s % 60);
    return `${m}:${ss.toString().padStart(2, '0')}`;
  };
  const handleSeek = (v: number[]) => seek((v[0] / 100) * duration);
  const albumArt = currentSong.albumArt || PLACEHOLDER_IMAGE;
  const currentIndex = queue.findIndex(s => s.id === currentSong?.id);
  const nextInQueue = currentIndex >= 0 && currentIndex < queue.length - 1 ? queue[currentIndex + 1] : null;
  const formatFollowers = (n: number) => n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : n >= 1000 ? `${(n / 1000).toFixed(1)}K` : n.toString();

  return (
    <>
      <div
        className="fixed inset-0 z-[110] animate-slide-up flex flex-col overflow-y-auto overflow-x-hidden nowplaying-bg"
      >
        {/* ─── Top bar (swipe down to minimize) ─── */}
        <div
          className="flex items-center justify-between px-5 py-4 safe-area-top sticky top-0 z-10 glass"
          onTouchStart={onHeaderTouchStart}
          onTouchEnd={onHeaderTouchEnd}
        >
          <button
            onClick={minimizePlayer}
            aria-label="Minimize player"
            className="w-10 h-10 rounded-full flex items-center justify-center press hover:bg-white/5"
          >
            <ChevronDown className="w-6 h-6 text-text-primary" />
          </button>
          <div className="text-center flex-1 min-w-0 px-3">
            <p className="text-[11px] text-text-secondary font-medium uppercase tracking-wider">Now Playing</p>
            <p className="text-xs font-semibold text-text-primary mt-0.5 truncate">
              {currentSong.album || 'Single'}
            </p>
            {sleepTimeRemaining && (
              <p className="text-[11px] text-primary font-mono flex items-center justify-center gap-1 mt-0.5">
                <Moon className="w-3 h-3" /> {sleepTimeRemaining}
              </p>
            )}
          </div>
          <button
            onClick={() => setShowOptions(true)}
            aria-label="More options"
            className="w-10 h-10 rounded-full flex items-center justify-center press hover:bg-white/5"
          >
            <MoreVertical className="w-5 h-5 text-text-primary" />
          </button>
        </div>

        {canToggleVideo && (
          <div className="mx-auto mt-1 flex h-9 items-center rounded-full border border-border/50 bg-secondary/70 p-1" aria-label="Playback mode">
            <Button
              type="button"
              variant={!isVideoMode ? 'default' : 'ghost'}
              size="sm"
              onClick={isVideoMode ? toggleVideoMode : undefined}
              className="h-7 rounded-full px-4 text-xs"
            >
              Song
            </Button>
            <Button
              type="button"
              variant={isVideoMode ? 'default' : 'ghost'}
              size="sm"
              onClick={!isVideoMode ? toggleVideoMode : undefined}
              className="h-7 rounded-full px-4 text-xs"
            >
              Video
            </Button>
          </div>
        )}

        {/* ─── Error banner ─── */}
        {playerError && (
          <div className="mx-5 mb-3 p-3 bg-destructive/10 border border-destructive/20 rounded-xl flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0" />
            <p className="text-sm text-destructive flex-1">{playerError}</p>
            <button onClick={clearError} className="text-xs text-destructive font-semibold hover:underline">Dismiss</button>
          </div>
        )}

        {/* ─── Album art (rotating, glow shadow) ─── */}
        <div className="flex items-center justify-center px-6 pt-6 pb-4">
          <div
            className={cn(
              'relative w-[280px] h-[280px] rounded-full overflow-hidden bg-bg-card touch-none',
              'animate-spin-art', isPlaying ? '' : 'is-paused'
            )}
            style={{
              boxShadow: 'var(--shadow-album)',
              transform: `translateX(${swipeOffset * 0.3}px) scale(${1 - Math.abs(swipeOffset) / 1400})`,
              transition: isSwiping ? 'none' : 'transform 0.35s cubic-bezier(0.16, 1, 0.3, 1)',
            }}
            onTouchStart={onArtTouchStart}
            onTouchMove={onArtTouchMove}
            onTouchEnd={onArtTouchEnd}
            onClick={handleAlbumArtTap}
          >
            <img
              src={albumArt}
              alt={currentSong.title}
              className="w-full h-full object-cover"
              onError={(e) => { (e.target as HTMLImageElement).src = PLACEHOLDER_IMAGE; }}
              draggable={false}
            />
            {/* Center spindle dot for record feel */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-bg-primary border border-white/10" />
          </div>
        </div>

        {/* ─── Song info ─── */}
        <div className="px-6 text-center mt-2 mb-1">
          <h1 className="font-display text-[22px] font-extrabold text-text-primary truncate">
            {currentSong.title}
          </h1>
          <p className="text-text-secondary truncate mt-1 text-sm">
            {currentSong.artist}
          </p>
        </div>

        {/* ─── Progress bar ─── */}
        <div className="px-6 pt-5 pb-2">
          <Slider value={[progress]} onValueChange={handleSeek} max={100} step={0.1} className="cursor-pointer" />
          <div className="flex justify-between text-[11px] text-text-muted mt-2 font-mono">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* ─── Main controls ─── */}
        <div className="flex items-center justify-center gap-6 px-6 py-3">
          <button
            onClick={toggleShuffle}
            aria-label="Shuffle"
            className={cn('w-10 h-10 rounded-full flex items-center justify-center press', isShuffled ? 'text-primary' : 'text-text-muted')}
          >
            <Shuffle className="w-5 h-5" />
          </button>
          <button onClick={prevSong} aria-label="Previous" className="w-12 h-12 rounded-full flex items-center justify-center text-text-primary press hover:bg-white/5">
            <SkipBack className="w-7 h-7" fill="currentColor" />
          </button>
          <button
            onClick={togglePlay}
            disabled={isLoading}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="w-16 h-16 rounded-full bg-primary text-primary-foreground flex items-center justify-center disabled:opacity-50 press"
            style={{ boxShadow: 'var(--shadow-accent)' }}
          >
            {isLoading
              ? <Loader2 className="w-8 h-8 animate-spin" />
              : isPlaying
                ? <Pause className="w-8 h-8" fill="currentColor" />
                : <Play className="w-8 h-8 ml-1" fill="currentColor" />}
          </button>
          <button onClick={nextSong} aria-label="Next" className="w-12 h-12 rounded-full flex items-center justify-center text-text-primary press hover:bg-white/5">
            <SkipForward className="w-7 h-7" fill="currentColor" />
          </button>
          <button
            onClick={cycleRepeat}
            aria-label="Repeat"
            className={cn('w-10 h-10 rounded-full flex items-center justify-center press', repeatMode !== 'off' ? 'text-primary' : 'text-text-muted')}
          >
            {repeatMode === 'one' ? <Repeat1 className="w-5 h-5" /> : <Repeat className="w-5 h-5" />}
          </button>
        </div>

        {/* ─── Action row: Like / Add / Share ─── */}
        <div className="flex items-center justify-center gap-8 px-6 py-3">
          <button onClick={handleLike} disabled={isLiking} aria-label={isLiked ? 'Unlike' : 'Like'} className="w-10 h-10 rounded-full flex items-center justify-center press">
            {isLiking
              ? <Loader2 className="w-6 h-6 animate-spin text-text-muted" />
              : <Heart className={cn('w-6 h-6 transition-colors', isLiked ? 'text-primary fill-primary' : 'text-text-secondary', heartPop && 'animate-heart-pop')} />}
          </button>
          <button onClick={() => setShowAddToPlaylist(true)} aria-label="Add to playlist" className="w-10 h-10 rounded-full flex items-center justify-center text-text-secondary press">
            <Plus className="w-6 h-6" />
          </button>
          <button onClick={handleShare} aria-label="Share" className="w-10 h-10 rounded-full flex items-center justify-center text-text-secondary press">
            <Share2 className="w-6 h-6" />
          </button>
        </div>

        {/* ─── Toggle row: Lyrics / Queue / Sleep ─── */}
        <div className="flex items-center justify-center gap-3 px-6 pt-2 pb-4 flex-wrap">
          <button
            onClick={() => setShowLyrics(true)}
            className={cn(
              'inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold press transition-colors',
              'bg-bg-card text-text-secondary'
            )}
          >
            <Mic2 className="w-4 h-4" /> Lyrics
          </button>
          <button
            onClick={() => setShowQueue(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold bg-bg-card text-text-secondary press"
          >
            <ListMusic className="w-4 h-4" /> Queue
          </button>
          <button
            onClick={() => setShowSleepTimer(true)}
            aria-label="Sleep timer"
            className={cn('w-10 h-10 rounded-full flex items-center justify-center bg-bg-card press', sleepTimerEnd ? 'text-primary' : 'text-text-secondary')}
          >
            <Moon className="w-5 h-5" />
          </button>
        </div>

        <div className="mx-auto mb-4 flex w-[min(20rem,calc(100%-3rem))] items-center gap-3 rounded-full bg-bg-card px-3 py-2">
          <Button onClick={handleMuteToggle} size="icon" variant="ghost" className="h-8 w-8 rounded-full text-text-secondary" aria-label={isMuted || volume === 0 ? 'Unmute' : 'Mute'}>
            {isMuted || volume === 0 ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </Button>
          <Slider
            value={[isMuted ? 0 : volume]}
            onValueChange={(value) => {
              setVolume(value[0]);
              setIsMuted(value[0] === 0);
              if (value[0] > 0) previousVolumeRef.current = value[0];
            }}
            max={100}
            step={1}
            aria-label="Volume"
            className="flex-1 [&_[role=slider]]:opacity-100"
          />
        </div>

        {/* ─── Up Next preview ─── */}
        {nextInQueue && (
          <button
            onClick={() => setShowQueue(true)}
            className="mx-5 mb-3 p-3 rounded-2xl bg-bg-card border border-white/5 flex items-center gap-3 press hover:bg-white/[0.04]"
          >
            <ListMusic className="w-4 h-4 text-text-muted" />
            <div className="flex-1 min-w-0 text-left">
              <p className="text-[11px] text-text-muted">Up next</p>
              <p className="text-sm font-semibold truncate text-text-primary">{nextInQueue.title}</p>
              <p className="text-[11px] text-text-secondary truncate">{nextInQueue.artist}</p>
            </div>
            <div className="w-10 h-10 rounded-md overflow-hidden flex-shrink-0">
              <img src={nextInQueue.albumArt || PLACEHOLDER_IMAGE} alt="" className="w-full h-full object-cover" />
            </div>
          </button>
        )}

        {/* ─── Lyrics preview card ─── */}
        <section className="px-5 pt-2 pb-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Mic2 className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-bold text-text-primary">Lyrics</h3>
            </div>
            <button onClick={() => setShowLyrics(true)} className="text-xs text-primary font-semibold">View full</button>
          </div>
          <button
            onClick={() => setShowLyrics(true)}
            className="w-full text-left rounded-2xl p-4 space-y-1.5"
            style={{ background: 'linear-gradient(135deg, hsl(var(--primary) / 0.10), hsl(var(--primary) / 0.03))' }}
          >
            {lyricsLoading ? (
              <p className="text-sm text-text-muted animate-pulse">Loading lyrics…</p>
            ) : lyricsPreview.length > 0 ? lyricsPreview.map((line, i) => (
              <p key={i} className={cn('text-sm', i === 0 ? 'text-text-primary font-semibold' : 'text-text-secondary')}>
                {line}
              </p>
            )) : (
              <p className="text-sm text-text-muted">No lyrics found for this track</p>
            )}
            <p className="text-[11px] text-text-muted/70 mt-2">Tap to see full lyrics</p>
          </button>
        </section>

        {/* ─── Artist info ─── */}
        <section className="px-5 py-3">
          <div className="flex items-center gap-2 mb-2">
            <Info className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-bold text-text-primary">About the artist</h3>
          </div>
          <div className="rounded-2xl bg-bg-card p-4 border border-white/5">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full overflow-hidden bg-muted flex-shrink-0">
                <img
                  src={artistInfo?.image || albumArt}
                  alt={currentSong.artist}
                  className="w-full h-full object-cover"
                  onError={(e) => { (e.target as HTMLImageElement).src = PLACEHOLDER_IMAGE; }}
                />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-base font-bold text-text-primary truncate">{currentSong.artist}</h4>
                {artistInfo?.genre && <p className="text-[10px] text-primary font-medium mt-0.5 truncate">{artistInfo.genre}</p>}
                <p className="text-xs text-text-muted mt-0.5">{formatFollowers(followerCount)} followers</p>
              </div>
              <button
                onClick={handleFollow}
                className={cn(
                  'inline-flex items-center gap-1 px-4 py-2 rounded-full text-xs font-bold press transition-colors',
                  isFollowing ? 'bg-bg-elevated text-text-primary border border-white/10' : 'bg-primary text-primary-foreground'
                )}
                style={!isFollowing ? { boxShadow: 'var(--shadow-button)' } : undefined}
              >
                {!isFollowing && <UserPlus className="w-3.5 h-3.5" />}
                {isFollowing ? 'Following' : 'Follow'}
              </button>
            </div>
            <p className="text-xs text-text-secondary mt-3 leading-relaxed line-clamp-3">
              {artistInfo?.bio || `${currentSong.artist} is a talented musician. Follow to get notified when they release new music.`}
            </p>
          </div>
        </section>

        {/* ─── Credits ─── */}
        <section className="px-5 py-3">
          <div className="flex items-center gap-2 mb-2">
            <Music2 className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-bold text-text-primary">Credits</h3>
          </div>
          <div className="rounded-2xl bg-bg-card p-4 space-y-3 border border-white/5">
            <Row label="Performed by" value={currentSong.artist} />
            <Row label="Album" value={currentSong.album || 'Single'} />
            <Row label="Duration" value={currentSong.duration} mono />
            {songYoutubeId && (
              <a
                href={`https://www.youtube.com/watch?v=${songYoutubeId}`}
                target="_blank" rel="noopener noreferrer"
                className="flex items-center justify-between text-primary pt-1 border-t border-white/5"
              >
                <span className="text-xs font-semibold">View on YouTube</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </section>

        {/* ─── Comments toggle ─── */}
        <section className="px-5 py-3 pb-8">
          <button onClick={() => setShowComments(!showComments)} className="flex items-center gap-2 mb-3 w-full">
            <MessageCircle className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-bold text-text-primary">Comments</h3>
            <span className="text-xs text-text-muted ml-auto">{showComments ? 'Hide' : 'Show'}</span>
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
      <AddToPlaylistModal isOpen={showAddToPlaylist} onClose={() => setShowAddToPlaylist(false)} song={currentSong} />
    </>
  );
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex justify-between items-center">
      <span className="text-xs text-text-muted">{label}</span>
      <span className={cn('text-xs font-semibold text-text-primary', mono && 'font-mono')}>{value}</span>
    </div>
  );
}
