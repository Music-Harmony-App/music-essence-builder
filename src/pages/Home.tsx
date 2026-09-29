import { useState, useCallback, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePopularSongs } from '@/hooks/useSongs';
import { useRecommendations } from '@/hooks/useRecommendations';
import { usePlaylists } from '@/hooks/usePlaylists';
import { useListeningHistory } from '@/hooks/useListeningHistory';
import { useUserEarnings } from '@/hooks/useEarnings';
import { useAuth } from '@/context/AuthContext';
import { usePlayer } from '@/context/PlayerContext';
import { searchTracks as searchTracksJamendo } from '@/services/jamendoApi';
import { useQuery } from '@tanstack/react-query';
import {
  Search, ChevronRight, Play, Pause, MoreVertical, DollarSign,
  Sparkles, Music, Plus, User as UserIcon, Bell, Cast, Brain,
} from 'lucide-react';
import { Song } from '@/types/music';
import { Skeleton } from '@/components/ui/skeleton';
import { CreatePlaylistModal } from '@/components/CreatePlaylistModal';
import { PullToRefresh } from '@/components/PullToRefresh';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import { hapticPress } from '@/utils/haptics';
import { useAIChat } from '@/context/AIChatContext';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { getCombinedByTag } from '@/services/combinedMusicApi';
import { IOSInstallButton } from '@/components/IOSInstallButton';

/* ════════════════════════════════════════════════════════════════
   VibeStream Home — YouTube-Music-inspired layout
   Sections: Header • Mood chips • Listen again • Quick picks (3-col)
   • Speed dial • Community playlists • Similar to • Focus & Relax
   • Earnings • New releases • Browse genres • Your playlists
   ════════════════════════════════════════════════════════════════ */

const MOODS = [
  { key: 'energize',   label: 'Energize',  query: 'upbeat pop' },
  { key: 'commute',    label: 'Commute',   query: 'driving songs' },
  { key: 'relax',      label: 'Relax',     query: 'chill acoustic' },
  { key: 'chill',      label: 'Chill',     query: 'chill downtempo' },
  { key: 'feelgood',   label: 'Feel good', query: 'feel good hits' },
  { key: 'focus',      label: 'Focus',     query: 'focus instrumental' },
  { key: 'workout',    label: 'Workout',   query: 'workout hits' },
  { key: 'party',      label: 'Party',     query: 'party hits' },
  { key: 'angry',      label: 'Angry',     query: 'angry metal hardcore punk' },
  { key: 'sad',        label: 'Sad',       query: 'sad emotional piano indie' },
  { key: 'late-night', label: 'Late night', query: 'late night r&b' },
  { key: 'euphoric',   label: 'Euphoric',  query: 'euphoric dance' },
];

const GENRES = [
  { name: 'Pop',        gradient: 'linear-gradient(135deg, #EC4899, #8B5CF6)' },
  { name: 'Hip-Hop',    gradient: 'linear-gradient(135deg, #F59E0B, #EF4444)' },
  { name: 'Electronic', gradient: 'linear-gradient(135deg, #06B6D4, #3B82F6)' },
  { name: 'Jazz',       gradient: 'linear-gradient(135deg, #10B981, #3B82F6)' },
  { name: 'R&B',        gradient: 'linear-gradient(135deg, #8B5CF6, #EC4899)' },
  { name: 'Rock',       gradient: 'linear-gradient(135deg, #EF4444, #F97316)' },
  { name: 'Classical',  gradient: 'linear-gradient(135deg, #6366F1, #8B5CF6)' },
  { name: 'Afrobeats',  gradient: 'linear-gradient(135deg, #F59E0B, #10B981)' },
];

const greeting = () => {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
};

/* ──────────── Sub-components ──────────── */

function SectionHead({
  eyebrow, title, action, onAction,
}: { eyebrow?: string; title: string; action?: string; onAction?: () => void }) {
  return (
    <div className="flex items-end justify-between px-5 mb-3">
      <div className="min-w-0">
        {eyebrow && <p className="section-eyebrow mb-1">{eyebrow}</p>}
        <h2 className="section-title truncate">{title}</h2>
      </div>
      {action && (
        <button
          onClick={onAction}
          className="text-[12px] font-bold text-text-secondary inline-flex items-center gap-0.5 press shrink-0 ml-3"
        >
          {action}
        </button>
      )}
    </div>
  );
}

/** Compact pick row used inside 3-column quick picks (YT Music style) */
function PickMini({ song, onPlay }: { song: Song; onPlay: () => void }) {
  const { currentSong, isPlaying } = usePlayer();
  const active = currentSong?.id === song.id;
  return (
    <button
      onClick={() => { hapticPress(); onPlay(); }}
      className="ytm-pick"
    >
      <div className="w-11 h-11 rounded-md overflow-hidden flex-shrink-0 bg-bg-card">
        {song.albumArt ? (
          <img src={song.albumArt} alt="" className="w-full h-full object-cover" loading="lazy" />
        ) : (
          <div className="w-full h-full flex items-center justify-center"><Music className="w-4 h-4 text-text-muted" /></div>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className={cn(
          'text-[13px] font-semibold truncate leading-tight',
          active ? 'text-primary' : 'text-text-primary'
        )}>{song.title}</p>
        <p className="text-[11px] text-text-secondary truncate mt-0.5">{song.artist}</p>
      </div>
      {active && isPlaying ? (
        <div className="flex items-end gap-[2px] h-3.5 mr-1">
          {[0,1,2].map(i => (
            <div key={i} className="w-[2.5px] bg-primary rounded-full animate-equalizer" style={{ animationDelay: `${i*150}ms` }} />
          ))}
        </div>
      ) : (
        <MoreVertical className="w-4 h-4 text-text-muted flex-shrink-0" />
      )}
    </button>
  );
}

/** Square card for horizontal carousels */
function SquareCard({ song, onPlay, size = 140 }: { song: Song; onPlay: () => void; size?: number }) {
  const { currentSong, isPlaying } = usePlayer();
  const active = currentSong?.id === song.id;
  return (
    <button
      onClick={() => { hapticPress(); onPlay(); }}
      className="flex-shrink-0 text-left press group"
      style={{ width: size }}
    >
      <div
        className="relative rounded-xl overflow-hidden bg-bg-card mb-2"
        style={{ width: size, height: size, boxShadow: 'var(--shadow-card)' }}
      >
        {song.albumArt ? (
          <img src={song.albumArt} alt="" className="w-full h-full object-cover" loading="lazy" />
        ) : (
          <div className="w-full h-full flex items-center justify-center"><Music className="w-8 h-8 text-text-muted" /></div>
        )}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className={cn(
            'w-11 h-11 rounded-full bg-black/70 backdrop-blur-sm flex items-center justify-center transition-opacity',
            active ? 'opacity-100' : 'opacity-0 group-active:opacity-100'
          )}>
            {active && isPlaying ? <Pause className="w-5 h-5 text-white" fill="white" /> : <Play className="w-5 h-5 text-white ml-0.5" fill="white" />}
          </div>
        </div>
      </div>
      <p className={cn('text-[13px] font-semibold truncate', active ? 'text-primary' : 'text-text-primary')}>
        {song.title}
      </p>
      <p className="text-[11px] text-text-secondary truncate mt-0.5">{song.artist}</p>
    </button>
  );
}

/** Round card (for "Speed dial" / mixes) */
function RoundCard({ song, onPlay, label }: { song: Song; onPlay: () => void; label?: string }) {
  return (
    <button
      onClick={() => { hapticPress(); onPlay(); }}
      className="flex-shrink-0 w-[120px] text-center press"
    >
      <div className="w-[120px] h-[120px] rounded-full overflow-hidden bg-bg-card mb-2 mx-auto" style={{ boxShadow: 'var(--shadow-card)' }}>
        {song.albumArt ? (
          <img src={song.albumArt} alt="" className="w-full h-full object-cover" loading="lazy" />
        ) : (
          <div className="w-full h-full flex items-center justify-center"><Music className="w-8 h-8 text-text-muted" /></div>
        )}
      </div>
      <p className="text-[12px] font-semibold truncate text-text-primary">{label || song.title}</p>
      <p className="text-[10px] text-text-secondary truncate mt-0.5">{song.artist}</p>
    </button>
  );
}

function GenrePill({ name, gradient, onClick }: { name: string; gradient: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="genre-pill w-full" style={{ background: gradient, height: 70 }}>
      <span className="relative z-10 text-[15px]">{name}</span>
    </button>
  );
}

/* ════════════════════════════════════════════════════ */
/* Main page                                             */
/* ════════════════════════════════════════════════════ */

export default function Home() {
  const [showCreatePlaylist, setShowCreatePlaylist] = useState(false);
  const [activeMood, setActiveMood] = useState<string | null>(null);
  const [moodSongs, setMoodSongs] = useState<Song[]>([]);
  const [isMoodLoading, setIsMoodLoading] = useState(false);
  const moodRequestRef = useRef(0);

  const { user } = useAuth();
  const navigate = useNavigate();
  const { playSong, setQueue } = usePlayer();
  const { openChat } = useAIChat();

  const { data: songs, refetch, isLoading: songsLoading } = usePopularSongs(30);
  const { data: recommended } = useRecommendations(20);
  const { data: playlists, refetch: refetchPlaylists } = usePlaylists();
  const { data: history } = useListeningHistory();
  const { data: earnings } = useUserEarnings();

  const { data: focusTracks } = useQuery({
    queryKey: ['jamendo', 'focus'],
    queryFn: () => searchTracksJamendo('instrumental ambient chill', 10),
    staleTime: 10 * 60 * 1000,
  });

  const handleRefresh = useCallback(async () => {
    await Promise.all([refetch(), refetchPlaylists()]);
    toast.success('Refreshed');
  }, [refetch, refetchPlaylists]);

  const { containerRef, pullDistance, isRefreshing, progress, shouldTrigger } =
    usePullToRefresh({ onRefresh: handleRefresh });

  const convert = (s: any): Song => ({
    id: s.id, title: s.title, artist: s.artist, album: s.album || 'Single',
    duration: s.duration, albumArt: s.albumArt, audioUrl: s.audioUrl, youtubeId: s.youtubeId,
  });

  const allSongs: Song[] = useMemo(() => songs?.map(convert) || [], [songs]);
  const forYou: Song[]   = useMemo(() => recommended?.map(convert) || [], [recommended]);
  const focusSongs: Song[] = useMemo(() =>
    focusTracks?.map((t: any) => ({
      id: t.id, title: t.title, artist: t.artist, album: t.album || 'Jamendo',
      duration: t.duration, albumArt: t.albumArt, audioUrl: t.audioUrl,
    })) || [], [focusTracks]);

  // Quick picks pool (used to fill 3 vertical columns of 4 each)
  const quickPicksPool = moodSongs.length > 0
    ? moodSongs
    : forYou.length > 0 ? forYou : allSongs;
  const quickPicksColumns = useMemo(() => {
    const cols: Song[][] = [[], [], []];
    quickPicksPool.slice(0, 12).forEach((s, i) => cols[i % 3].push(s));
    // ensure every column has at least one item to keep layout stable
    return cols.filter(c => c.length > 0);
  }, [quickPicksPool]);
  const quickPicksFlat = quickPicksPool.slice(0, 12);

  const recentlyPlayed: Song[] = useMemo(() =>
    history?.slice(0, 10).map(h => {
      const sd = (h as any).songs;
      return {
        id: h.song_id,
        title: sd?.title || 'Unknown',
        artist: sd?.artists?.name || 'Unknown Artist',
        album: sd?.albums?.title || 'Album',
        duration: sd?.duration_seconds
          ? `${Math.floor(sd.duration_seconds/60)}:${(sd.duration_seconds%60).toString().padStart(2,'0')}`
          : '0:00',
        albumArt: sd?.album_art_url || '',
        audioUrl: sd?.audio_url || '',
        youtubeId: sd?.youtube_id,
      };
    }).filter(s => s.title !== 'Unknown') || [], [history]);

  const newReleases       = allSongs.slice(10, 20);
  const speedDial         = allSongs.slice(0, 6);
  const communityCarousel = allSongs.slice(15, 23);
  const similarTo         = forYou.slice(0, 8).length ? forYou.slice(0, 8) : allSongs.slice(20, 28);
  const similarSeed       = recentlyPlayed[0]?.title || newReleases[0]?.title || 'today\'s top hit';

  const play = (song: Song, list: Song[]) => { playSong(song); setQueue(list); };

  const handleMoodTap = async (mood: typeof MOODS[0]) => {
    hapticPress();
    if (activeMood === mood.key) {
      moodRequestRef.current += 1;
      setActiveMood(null);
      setMoodSongs([]);
      setIsMoodLoading(false);
      return;
    }
    const requestId = ++moodRequestRef.current;
    setActiveMood(mood.key);
    setMoodSongs([]);
    setIsMoodLoading(true);
    try {
      const tracks = await getCombinedByTag(mood.query, 20);
      if (requestId !== moodRequestRef.current) return;
      const unique = new Map<string, Song>();
      tracks.forEach(track => unique.set(track.id, {
        id: track.id,
        title: track.title,
        artist: track.artist,
        album: track.album || 'Single',
        duration: track.duration,
        durationSeconds: track.durationSeconds,
        albumArt: track.albumArt,
        audioUrl: track.audioUrl,
        youtubeId: track.youtubeId,
      }));
      const list = [...unique.values()];
      if (!list.length) throw new Error('No tracks found');
      setMoodSongs(list);
    } catch {
      if (requestId !== moodRequestRef.current) return;
      setMoodSongs([]);
      toast.error(`Couldn’t load ${mood.label} tracks`);
    } finally {
      if (requestId === moodRequestRef.current) setIsMoodLoading(false);
    }
  };

  const totalEarningsDollars = ((earnings?.totalCents ?? 0) / 100).toFixed(2);
  const userInitial = user?.email?.charAt(0).toUpperCase();
  const usernameShort = user?.email ? user.email.split('@')[0] : 'Listener';

  return (
    <PullToRefresh
      ref={containerRef}
      pullDistance={pullDistance}
      isRefreshing={isRefreshing}
      progress={progress}
      shouldTrigger={shouldTrigger}
    >
      <div className="min-h-screen pb-44">

        {/* ─── A. Header (YT-Music style: logo left, icons right) ─── */}
        <header className="px-5 pt-5 pb-3 safe-area-top">
          <div className="flex items-center justify-between">
            <button
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="flex items-center gap-2 press"
            >
              <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center" style={{ boxShadow: 'var(--shadow-button)' }}>
                <Music className="w-4 h-4 text-primary-foreground" fill="currentColor" />
              </div>
              <span className="font-display text-[20px] font-extrabold text-text-primary tracking-tight">VibeStream</span>
            </button>
            <div className="flex items-center gap-1">
              <IOSInstallButton />
              <button
                onClick={() => toast.info('No cast device nearby')}
                aria-label="Cast"
                className="w-10 h-10 rounded-full flex items-center justify-center press hover:bg-white/5"
              >
                <Cast className="w-[20px] h-[20px] text-text-primary" />
              </button>
              <button
                onClick={() => navigate('/search')}
                aria-label="Search"
                className="w-10 h-10 rounded-full flex items-center justify-center press hover:bg-white/5"
              >
                <Search className="w-[22px] h-[22px] text-text-primary" />
              </button>
              <button
                onClick={() => navigate(user ? '/profile' : '/auth')}
                aria-label="Profile"
                className="press"
              >
                <div className="avatar-ring">
                  <div className="w-8 h-8 rounded-full bg-card flex items-center justify-center overflow-hidden">
                    {userInitial ? (
                      <span className="text-sm font-bold text-text-primary">{userInitial}</span>
                    ) : (
                      <UserIcon className="w-4 h-4 text-text-muted" />
                    )}
                  </div>
                </div>
              </button>
            </div>
          </div>
        </header>

        {/* ─── B. Mood chips ─── */}
        <div className="flex gap-2 overflow-x-auto scrollbar-hide px-5 pb-5">
          {MOODS.map(m => (
            <button
              key={m.key}
              onClick={() => handleMoodTap(m)}
              className={cn('chip flex-shrink-0', activeMood === m.key && 'chip-active')}
            >
              {m.label}
            </button>
          ))}
        </div>

        {/* ─── C. Listen again (recent history) ─── */}
        {recentlyPlayed.length > 0 && (
          <section className="mb-8">
            <div className="flex items-end justify-between px-5 mb-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="avatar-ring shrink-0">
                  <div className="w-10 h-10 rounded-full bg-card flex items-center justify-center">
                    {userInitial ? (
                      <span className="text-sm font-bold text-text-primary">{userInitial}</span>
                    ) : (
                      <UserIcon className="w-4 h-4 text-text-muted" />
                    )}
                  </div>
                </div>
                <div className="min-w-0">
                  <p className="section-eyebrow truncate">{usernameShort.toUpperCase()}</p>
                  <h2 className="section-title">Listen again</h2>
                </div>
              </div>
              <button
                onClick={() => navigate('/library/history')}
                className="text-[12px] font-bold text-text-secondary press shrink-0 ml-3"
              >
                More
              </button>
            </div>
            <div className="flex gap-3 overflow-x-auto scrollbar-hide px-5 pb-1">
              {recentlyPlayed.slice(0, 10).map(song => (
                <SquareCard key={`rp-${song.id}`} song={song} onPlay={() => play(song, recentlyPlayed)} />
              ))}
            </div>
          </section>
        )}

        {/* ─── D. Quick picks — YT-Music 3-column horizontal snap grid ─── */}
        <section className="mb-8">
          <SectionHead
            eyebrow="START RADIO FROM A SONG"
            title={activeMood ? `${MOODS.find(m => m.key === activeMood)?.label ?? 'Vibe'} picks` : 'Quick picks'}
            action={quickPicksFlat.length > 0 ? 'Play all' : undefined}
            onAction={() => quickPicksFlat.length > 0 && play(quickPicksFlat[0], quickPicksFlat)}
          />
          {(songsLoading || isMoodLoading) && quickPicksFlat.length === 0 ? (
            <div className="px-5 space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 py-1.5">
                  <Skeleton className="w-11 h-11 rounded-md" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-3 w-3/4" />
                    <Skeleton className="h-2.5 w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : isMoodLoading ? (
            <div className="px-5 space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 py-1.5">
                  <Skeleton className="w-11 h-11 rounded-md" />
                  <div className="flex-1 space-y-2"><Skeleton className="h-3 w-3/4" /><Skeleton className="h-2.5 w-1/2" /></div>
                </div>
              ))}
            </div>
          ) : quickPicksColumns.length > 0 ? (
            <div className="flex gap-3 overflow-x-auto scrollbar-hide px-5 snap-x snap-mandatory">
              {quickPicksColumns.map((col, ci) => (
                <div
                  key={ci}
                  className="flex-shrink-0 snap-start space-y-1"
                  style={{ width: 'calc(100vw - 56px)', maxWidth: 360 }}
                >
                  {col.map(song => (
                    <PickMini key={song.id} song={song} onPlay={() => play(song, quickPicksFlat)} />
                  ))}
                </div>
              ))}
            </div>
          ) : (
            <EmptyBlock label="Nothing here yet" cta="Refresh" onCta={handleRefresh} />
          )}
        </section>

        {/* ─── E. Speed dial (round mixes) ─── */}
        {speedDial.length > 0 && (
          <section className="mb-8">
            <div className="px-5 mb-3">
              <h2 className="section-title">Speed dial</h2>
            </div>
            <div className="flex gap-3 overflow-x-auto scrollbar-hide px-5 pb-1">
              {speedDial.map((song, i) => (
                <RoundCard key={`sd-${song.id}`} song={song} onPlay={() => play(song, speedDial)} label={i === 0 ? 'My Mix 1' : i === 1 ? 'My Mix 2' : song.title} />
              ))}
            </div>
          </section>
        )}

        {/* ─── F. From the community ─── */}
        {communityCarousel.length > 0 && (
          <section className="mb-8">
            <SectionHead
              eyebrow="FROM THE COMMUNITY"
              title="Community playlists"
              action="See all"
              onAction={() => navigate('/community')}
            />
            <div className="flex gap-3 overflow-x-auto scrollbar-hide px-5 pb-1">
              {communityCarousel.map(song => (
                <SquareCard key={`cm-${song.id}`} song={song} onPlay={() => play(song, communityCarousel)} size={150} />
              ))}
            </div>
          </section>
        )}

        {/* ─── G. AI playlists banner ─── */}
        <section className="px-5 mb-8">
          <button
            onClick={openChat}
            className="w-full rounded-2xl overflow-hidden relative text-left press"
            style={{ minHeight: 132, background: 'linear-gradient(135deg, hsl(258 90% 30%), hsl(258 90% 45%))' }}
          >
            <div className="relative p-5">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 rounded-full bg-white/20 backdrop-blur flex items-center justify-center">
                  <Brain className="w-4 h-4 text-white" />
                </div>
                <div className="px-2 py-0.5 rounded-full bg-white/20 backdrop-blur">
                  <span className="text-[10px] font-bold text-white inline-flex items-center gap-1">
                    <Sparkles className="w-3 h-3" /> AI Curated
                  </span>
                </div>
              </div>
              <p className="font-display text-[20px] font-extrabold text-white leading-tight">
                Build a playlist with AI
              </p>
              <p className="text-xs text-white/85 mt-1">
                Tell The Muse your mood — get a custom mix in seconds.
              </p>
            </div>
          </button>
        </section>

        {/* ─── H. Similar to ─── */}
        {similarTo.length > 0 && (
          <section className="mb-8">
            <SectionHead eyebrow="SIMILAR TO" title={similarSeed} />
            <div className="flex gap-3 overflow-x-auto scrollbar-hide px-5 pb-1">
              {similarTo.map(song => (
                <SquareCard key={`sim-${song.id}`} song={song} onPlay={() => play(song, similarTo)} />
              ))}
            </div>
          </section>
        )}

        {/* ─── I. Focus & Relax (Jamendo) ─── */}
        {focusSongs.length > 0 && (
          <section className="mb-8">
            <SectionHead eyebrow="INSTRUMENTAL" title="Focus & Relax" />
            <div className="flex gap-3 overflow-x-auto scrollbar-hide px-5 pb-1">
              {focusSongs.map(song => (
                <SquareCard key={`f-${song.id}`} song={song} onPlay={() => play(song, focusSongs)} />
              ))}
            </div>
          </section>
        )}

        {/* ─── J. Earnings highlight ─── */}
        {user && (
          <section className="px-5 mb-8">
            <button
              onClick={() => navigate('/earnings')}
              className="earnings-card w-full p-5 flex items-center gap-4 text-left press"
            >
              <div className="w-12 h-12 rounded-full bg-white/15 flex items-center justify-center flex-shrink-0">
                <DollarSign className="w-7 h-7 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-display font-bold text-md text-white leading-tight">
                  You've earned ${totalEarningsDollars}
                </p>
                <p className="text-xs text-white/85 mt-0.5">Tap to view earnings</p>
              </div>
              <ChevronRight className="w-5 h-5 text-white flex-shrink-0" />
            </button>
          </section>
        )}

        {/* ─── K. New releases ─── */}
        {newReleases.length > 0 && (
          <section className="mb-8">
            <SectionHead eyebrow="FRESH" title="New releases" />
            <div className="flex gap-3 overflow-x-auto scrollbar-hide px-5 pb-1">
              {newReleases.map(song => (
                <SquareCard key={`n-${song.id}`} song={song} onPlay={() => play(song, newReleases)} />
              ))}
            </div>
          </section>
        )}

        {/* ─── L. Browse by genre ─── */}
        <section className="mb-10 px-5">
          <h2 className="section-title mb-3">Browse by genre</h2>
          <div className="grid grid-cols-2 gap-3">
            {GENRES.map(g => (
              <GenrePill
                key={g.name}
                name={g.name}
                gradient={g.gradient}
                onClick={() => { hapticPress(); navigate(`/search?q=${encodeURIComponent(g.name)}`); }}
              />
            ))}
          </div>
        </section>

        {/* ─── M. Your playlists ─── */}
        {user && (
          <section className="mb-12">
            <div className="flex items-center justify-between px-5 mb-3">
              <h2 className="section-title">Your playlists</h2>
              <button
                onClick={() => setShowCreatePlaylist(true)}
                className="inline-flex items-center gap-1 text-[12px] font-bold text-primary press"
              >
                <Plus className="w-3.5 h-3.5" /> New
              </button>
            </div>
            {playlists && playlists.length > 0 ? (
              <div className="flex gap-3 overflow-x-auto scrollbar-hide px-5 pb-1">
                {playlists.map(pl => (
                  <button
                    key={pl.id}
                    onClick={() => navigate(`/playlist/${pl.id}`)}
                    className="flex-shrink-0 w-[140px] text-left press"
                  >
                    <div
                      className="w-[140px] h-[140px] rounded-xl bg-bg-card overflow-hidden mb-2 flex items-center justify-center"
                      style={{ boxShadow: 'var(--shadow-card)' }}
                    >
                      {pl.cover_url ? (
                        <img src={pl.cover_url} alt="" className="w-full h-full object-cover" loading="lazy" />
                      ) : (
                        <Music className="w-10 h-10 text-text-muted" />
                      )}
                    </div>
                    <p className="text-[13px] font-semibold text-text-primary truncate">{pl.name}</p>
                    <p className="text-[11px] text-text-secondary truncate">Playlist</p>
                  </button>
                ))}
              </div>
            ) : (
              <div className="px-5">
                <EmptyBlock
                  label="No playlists yet"
                  cta="Create one"
                  onCta={() => setShowCreatePlaylist(true)}
                />
              </div>
            )}
          </section>
        )}

      </div>

      <CreatePlaylistModal isOpen={showCreatePlaylist} onClose={() => setShowCreatePlaylist(false)} />
    </PullToRefresh>
  );
}

function EmptyBlock({ label, cta, onCta }: { label: string; cta?: string; onCta?: () => void }) {
  return (
    <div className="flex flex-col items-center text-center py-8 mx-5 rounded-2xl bg-bg-card border border-white/5">
      <div className="w-12 h-12 rounded-full bg-bg-elevated flex items-center justify-center mb-3">
        <Music className="w-6 h-6 text-text-muted" />
      </div>
      <p className="text-sm text-text-secondary">{label}</p>
      {cta && (
        <button
          onClick={onCta}
          className="mt-3 inline-flex items-center gap-1 px-4 py-2 rounded-full bg-primary text-primary-foreground text-xs font-bold press"
        >
          {cta}
        </button>
      )}
    </div>
  );
}
