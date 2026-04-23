import { useState, useCallback, useMemo } from 'react';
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
  Sparkles, Clock, Headphones, Music, Plus, User as UserIcon,
} from 'lucide-react';
import { Song } from '@/types/music';
import { Skeleton } from '@/components/ui/skeleton';
import { CreatePlaylistModal } from '@/components/CreatePlaylistModal';
import { PullToRefresh } from '@/components/PullToRefresh';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import { hapticPress } from '@/utils/haptics';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

/* ────────────────────────────────────────────────────────────
   VibeStream Home — mobile spec layout
   Sections: Header • Mood chips • Quick Picks • Keep Listening
   • Focus & Relax (Jamendo) • Recommended Albums • Earnings card
   • New Releases • Browse by Genre
   ──────────────────────────────────────────────────────────── */

const MOODS = [
  { key: 'energize',   label: 'Energize',  query: 'upbeat pop' },
  { key: 'workout',    label: 'Workout',   query: 'workout hits' },
  { key: 'relax',      label: 'Relax',     query: 'chill acoustic' },
  { key: 'feelgood',   label: 'Feel good', query: 'feel good hits' },
  { key: 'commute',    label: 'Commute',   query: 'driving songs' },
  { key: 'focus',      label: 'Focus',     query: 'focus instrumental' },
  { key: 'study',      label: 'Study',     query: 'study lo-fi' },
  { key: 'sleep',      label: 'Sleep',     query: 'sleep ambient' },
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
  { name: 'Gospel',     gradient: 'linear-gradient(135deg, #8B5CF6, #06B6D4)' },
  { name: 'Country',    gradient: 'linear-gradient(135deg, #D97706, #92400E)' },
];

const greeting = () => {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
};

/* ════════════════════════════════════════════════════ */
/* Sub-components                                        */
/* ════════════════════════════════════════════════════ */

function SectionHeader({ title, action, onAction, icon: Icon }: {
  title: string; action?: string; onAction?: () => void; icon?: any;
}) {
  return (
    <div className="flex items-center justify-between px-4 mb-3">
      <h2 className="text-md font-bold text-text-primary inline-flex items-center gap-1.5">
        {Icon && <Icon className="w-4 h-4 text-primary" />}
        {title}
      </h2>
      {action && (
        <button onClick={onAction} className="text-xs font-semibold text-primary inline-flex items-center gap-0.5 press">
          {action} <ChevronRight className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}

function QuickPickRow({ song, onPlay }: { song: Song; onPlay: () => void }) {
  const { currentSong, isPlaying } = usePlayer();
  const active = currentSong?.id === song.id;
  return (
    <button
      onClick={() => { hapticPress(); onPlay(); }}
      className="quick-pick-row text-left w-full"
    >
      <div className="w-[52px] h-[52px] rounded-md overflow-hidden flex-shrink-0 bg-bg-card">
        <img src={song.albumArt} alt="" className="w-full h-full object-cover" loading="lazy" />
      </div>
      <div className="flex-1 min-w-0">
        <p className={cn('text-sm font-medium truncate leading-tight', active ? 'text-primary' : 'text-text-primary')}>
          {song.title}
        </p>
        <p className="text-xs text-text-secondary truncate mt-0.5">
          {song.artist} · {song.duration}
        </p>
      </div>
      {active && isPlaying ? (
        <div className="flex items-end gap-[3px] h-4 mr-1">
          {[0,1,2].map(i => (
            <div key={i} className="w-[3px] bg-primary rounded-full animate-equalizer" style={{ animationDelay: `${i*150}ms` }} />
          ))}
        </div>
      ) : (
        <MoreVertical className="w-5 h-5 text-text-muted flex-shrink-0" />
      )}
    </button>
  );
}

function SquareCard({ song, onPlay }: { song: Song; onPlay: () => void }) {
  const { currentSong, isPlaying } = usePlayer();
  const active = currentSong?.id === song.id;
  return (
    <button
      onClick={() => { hapticPress(); onPlay(); }}
      className="flex-shrink-0 w-[140px] text-left press group"
    >
      <div className="relative w-[140px] h-[140px] rounded-md overflow-hidden bg-bg-card mb-2" style={{ boxShadow: 'var(--shadow-card)' }}>
        <img src={song.albumArt} alt="" className="w-full h-full object-cover" loading="lazy" />
        <div className="absolute inset-0 flex items-center justify-center">
          <div className={cn(
            'w-12 h-12 rounded-full bg-black/70 backdrop-blur-sm flex items-center justify-center transition-opacity',
            active ? 'opacity-100' : 'opacity-0 group-active:opacity-100'
          )}>
            {active && isPlaying ? <Pause className="w-5 h-5 text-white" fill="white" /> : <Play className="w-5 h-5 text-white ml-0.5" fill="white" />}
          </div>
        </div>
      </div>
      <p className={cn('text-xs font-medium truncate', active ? 'text-primary' : 'text-text-primary')}>{song.title}</p>
      <p className="text-[11px] text-text-secondary truncate mt-0.5">{song.artist}</p>
    </button>
  );
}

function GenreCard({ name, gradient, onClick }: { name: string; gradient: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="genre-pill w-full" style={{ background: gradient }}>
      <span className="relative z-10">{name}</span>
    </button>
  );
}

/* ════════════════════════════════════════════════════ */
/* Main page                                             */
/* ════════════════════════════════════════════════════ */

export default function Home() {
  const [showCreatePlaylist, setShowCreatePlaylist] = useState(false);
  const [activeMood, setActiveMood] = useState<string | null>(null);

  const { user } = useAuth();
  const navigate = useNavigate();
  const { playSong, setQueue } = usePlayer();

  const { data: songs, refetch, isLoading: songsLoading } = usePopularSongs(30);
  const { data: recommended, isLoading: recsLoading } = useRecommendations(20);
  const { data: playlists, refetch: refetchPlaylists } = usePlaylists();
  const { data: history } = useListeningHistory();
  const { data: earnings } = useUserEarnings();

  // Jamendo focus & relax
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

  const allSongs: Song[]   = useMemo(() => songs?.map(convert) || [], [songs]);
  const forYou: Song[]     = useMemo(() => recommended?.map(convert) || [], [recommended]);
  const focusSongs: Song[] = useMemo(() =>
    focusTracks?.map((t: any) => ({
      id: t.id, title: t.title, artist: t.artist, album: t.album || 'Jamendo',
      duration: t.duration, albumArt: t.albumArt, audioUrl: t.audioUrl,
    })) || [], [focusTracks]);

  const quickPicks = forYou.length > 0 ? forYou.slice(0, 10) : allSongs.slice(0, 10);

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

  const newReleases = allSongs.slice(10, 20);
  const recommendedAlbums = allSongs.slice(20, 26);

  const play = (song: Song, list: Song[]) => { setQueue(list); playSong(song); };

  const handleMoodTap = (mood: typeof MOODS[0]) => {
    hapticPress();
    setActiveMood(mood.key);
    if (allSongs.length) {
      const list = [...allSongs].sort(() => 0.5 - Math.random());
      setQueue(list);
      playSong(list[0]);
      toast.success(`Playing ${mood.label}`);
    }
  };

  const totalEarningsDollars = ((earnings?.totalCents ?? 0) / 100).toFixed(2);

  return (
    <PullToRefresh
      ref={containerRef}
      pullDistance={pullDistance}
      isRefreshing={isRefreshing}
      progress={progress}
      shouldTrigger={shouldTrigger}
    >
      <div className="min-h-screen pb-40">

        {/* ─── A. Header ─── */}
        <header className="px-4 pt-4 pb-5 safe-area-top">
          <div className="flex items-center justify-between">
            <div className="min-w-0">
              <h1 className="font-display text-xl font-extrabold text-text-primary leading-tight">
                {greeting()}{user?.email ? `, ${user.email.split('@')[0]}` : ''}
              </h1>
              <p className="text-sm text-text-secondary mt-0.5">What do you want to listen to?</p>
            </div>
            <div className="flex items-center gap-1 ml-3">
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
                className="w-9 h-9 rounded-full bg-card flex items-center justify-center overflow-hidden press"
              >
                {user?.email ? (
                  <span className="text-sm font-bold text-muted-foreground">
                    {user.email.charAt(0).toUpperCase()}
                  </span>
                ) : (
                  <UserIcon className="w-4 h-4 text-muted-foreground" />
                )}
              </button>
            </div>
          </div>
        </header>

        {/* ─── B. Mood chips ─── */}
        <div className="flex gap-2 overflow-x-auto scrollbar-hide px-4 pb-6">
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

        {/* ─── C. Quick Picks (vertical list) ─── */}
        <section className="mb-8">
          <SectionHeader
            title="Quick picks"
            action={quickPicks.length > 0 ? 'Play all' : undefined}
            onAction={() => quickPicks.length > 0 && play(quickPicks[0], quickPicks)}
          />
          <div className="px-4">
            {songsLoading && quickPicks.length === 0 ? (
              <div className="space-y-1">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-3 py-2">
                    <Skeleton className="w-[52px] h-[52px] rounded-md" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-3.5 w-3/4" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : quickPicks.length > 0 ? (
              <div className="space-y-0.5">
                {quickPicks.map(song => (
                  <QuickPickRow key={song.id} song={song} onPlay={() => play(song, quickPicks)} />
                ))}
              </div>
            ) : (
              <EmptyBlock label="Nothing here yet" cta="Try refresh" onCta={handleRefresh} />
            )}
          </div>
        </section>

        {/* ─── D. Keep Listening ─── */}
        {recentlyPlayed.length > 0 && (
          <section className="mb-8">
            <SectionHeader
              title="Keep listening"
              icon={Clock}
              action="See all"
              onAction={() => navigate('/library/history')}
            />
            <div className="flex gap-3 overflow-x-auto scrollbar-hide px-4 pb-1">
              {recentlyPlayed.slice(0, 10).map(song => (
                <SquareCard key={`rp-${song.id}`} song={song} onPlay={() => play(song, recentlyPlayed)} />
              ))}
            </div>
          </section>
        )}

        {/* ─── E. Focus & Relax (Jamendo) ─── */}
        {focusSongs.length > 0 && (
          <section className="mb-8">
            <div className="flex items-center justify-between px-4 mb-1">
              <h2 className="text-md font-bold text-text-primary inline-flex items-center gap-1.5">
                <Headphones className="w-4 h-4 text-primary" /> Focus & Relax
              </h2>
            </div>
            <p className="text-xs text-text-secondary px-4 mb-3">Instrumental tracks for concentration</p>
            <div className="flex gap-3 overflow-x-auto scrollbar-hide px-4 pb-1">
              {focusSongs.map(song => (
                <SquareCard key={`f-${song.id}`} song={song} onPlay={() => play(song, focusSongs)} />
              ))}
            </div>
          </section>
        )}

        {/* ─── F. Recommended Albums (2-col grid) ─── */}
        {recommendedAlbums.length > 0 && (
          <section className="mb-8 px-4">
            <h2 className="text-md font-bold text-text-primary mb-3">Recommended albums</h2>
            <div className="grid grid-cols-2 gap-4">
              {recommendedAlbums.map(song => (
                <button
                  key={`a-${song.id}`}
                  onClick={() => play(song, recommendedAlbums)}
                  className="text-left press"
                >
                  <div className="aspect-square rounded-md overflow-hidden bg-bg-card mb-2" style={{ boxShadow: 'var(--shadow-card)' }}>
                    <img src={song.albumArt} alt="" className="w-full h-full object-cover" loading="lazy" />
                  </div>
                  <p className="text-xs font-medium text-text-primary truncate">{song.title}</p>
                  <p className="text-[11px] text-text-secondary truncate mt-0.5">{song.artist}</p>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* ─── G. Earnings highlight ─── */}
        <section className="px-4 mb-8">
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

        {/* ─── H. New Releases ─── */}
        {newReleases.length > 0 && (
          <section className="mb-8">
            <SectionHeader title="New releases" icon={Sparkles} />
            <div className="flex gap-3 overflow-x-auto scrollbar-hide px-4 pb-1">
              {newReleases.map(song => (
                <SquareCard key={`n-${song.id}`} song={song} onPlay={() => play(song, newReleases)} />
              ))}
            </div>
          </section>
        )}

        {/* ─── I. Browse by Genre ─── */}
        <section className="mb-10 px-4">
          <h2 className="text-md font-bold text-text-primary mb-3">Browse by genre</h2>
          <div className="grid grid-cols-2 gap-3">
            {GENRES.map(g => (
              <GenreCard
                key={g.name}
                name={g.name}
                gradient={g.gradient}
                onClick={() => { hapticPress(); navigate(`/search?q=${encodeURIComponent(g.name)}`); }}
              />
            ))}
          </div>
        </section>

        {/* Your playlists (kept under genres for owners) */}
        {user && (
          <section className="mb-10">
            <div className="flex items-center justify-between px-4 mb-3">
              <h2 className="text-md font-bold text-text-primary">Your playlists</h2>
              <button
                onClick={() => setShowCreatePlaylist(true)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary press"
              >
                <Plus className="w-3.5 h-3.5" /> New
              </button>
            </div>
            {playlists && playlists.length > 0 ? (
              <div className="flex gap-3 overflow-x-auto scrollbar-hide px-4 pb-1">
                {playlists.map(pl => (
                  <button
                    key={pl.id}
                    onClick={() => navigate(`/playlist/${pl.id}`)}
                    className="flex-shrink-0 w-[140px] text-left press"
                  >
                    <div className="w-[140px] h-[140px] rounded-md bg-bg-card overflow-hidden mb-2 flex items-center justify-center" style={{ boxShadow: 'var(--shadow-card)' }}>
                      {pl.cover_url ? (
                        <img src={pl.cover_url} alt="" className="w-full h-full object-cover" loading="lazy" />
                      ) : (
                        <Music className="w-10 h-10 text-text-muted" />
                      )}
                    </div>
                    <p className="text-xs font-medium text-text-primary truncate">{pl.name}</p>
                    <p className="text-[11px] text-text-secondary truncate">Playlist</p>
                  </button>
                ))}
              </div>
            ) : (
              <div className="px-4">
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
    <div className="flex flex-col items-center text-center py-8 rounded-2xl bg-bg-card border border-white/5">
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
