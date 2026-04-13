import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { PlaylistCard } from '@/components/PlaylistCard';
import { CreatePlaylistModal } from '@/components/CreatePlaylistModal';
import { PullToRefresh } from '@/components/PullToRefresh';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import { usePopularSongs, useSongsByTag } from '@/hooks/useSongs';
import { useRecommendations } from '@/hooks/useRecommendations';
import { usePlaylists } from '@/hooks/usePlaylists';
import { useLikedSongs } from '@/hooks/useLikedSongs';
import { useListeningHistory } from '@/hooks/useListeningHistory';
import { useAuth } from '@/context/AuthContext';
import { usePlayer } from '@/context/PlayerContext';
import {
  Plus, Play, Pause, Clock, Music, ChevronRight, Search,
  MoreVertical, Flame, Sparkles, Heart,
} from 'lucide-react';
import { Song } from '@/types/music';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';

/* ─── Quick Pick compact row (2-col grid) ─── */
function QuickPickRow({ song, onClick }: { song: Song; onClick: () => void }) {
  const { currentSong, isPlaying } = usePlayer();
  const active = currentSong?.id === song.id;
  return (
    <button onClick={onClick}
      className="flex items-center gap-0 rounded-lg bg-card overflow-hidden h-[56px] transition-all active:scale-[0.97]"
      style={{ boxShadow: 'var(--shadow-xs)' }}>
      <img src={song.albumArt} alt={song.title} className="w-[56px] h-[56px] object-cover flex-shrink-0" loading="lazy" />
      <div className="flex-1 min-w-0 px-2.5">
        <p className={cn("text-[13px] font-semibold truncate leading-tight", active ? "text-primary" : "text-foreground")}>{song.title}</p>
        <p className="text-[11px] text-muted-foreground truncate mt-0.5">{song.artist}</p>
      </div>
      {active && isPlaying && (
        <div className="flex items-end gap-[3px] h-3 mr-2.5">
          <div className="w-[3px] bg-primary animate-equalizer rounded-full" style={{ animationDelay: '0ms' }} />
          <div className="w-[3px] bg-primary animate-equalizer rounded-full" style={{ animationDelay: '150ms' }} />
          <div className="w-[3px] bg-primary animate-equalizer rounded-full" style={{ animationDelay: '300ms' }} />
        </div>
      )}
    </button>
  );
}

/* ─── Horizontal scroll card ─── */
function HScrollCard({ song, onClick, wide }: { song: Song; onClick: () => void; wide?: boolean }) {
  const { currentSong, isPlaying } = usePlayer();
  const active = currentSong?.id === song.id;
  return (
    <button onClick={onClick} className={cn("flex-shrink-0 group text-left", wide ? "min-w-[160px] max-w-[160px]" : "min-w-[140px] max-w-[140px]")}>
      <div className={cn("relative overflow-hidden mb-2 bg-muted", wide ? "aspect-[16/10] rounded-xl" : "aspect-square rounded-xl")}>
        <img src={song.albumArt} alt={song.title} className="w-full h-full object-cover" loading="lazy" />
        <div className="absolute inset-0 bg-black/0 group-active:bg-black/20 transition-colors flex items-center justify-center">
          {active && isPlaying && (
            <div className="w-9 h-9 rounded-full bg-primary flex items-center justify-center shadow-lg">
              <Pause className="w-4 h-4 text-primary-foreground" fill="currentColor" />
            </div>
          )}
        </div>
      </div>
      <p className={cn("text-[13px] font-semibold truncate leading-tight", active ? "text-primary" : "text-foreground")}>{song.title}</p>
      <p className="text-[11px] text-muted-foreground truncate mt-0.5">{song.artist}</p>
    </button>
  );
}

/* ─── Compact song row for vertical lists ─── */
function SongListRow({ song, onClick, rank }: { song: Song; onClick: () => void; rank?: number }) {
  const { currentSong, isPlaying } = usePlayer();
  const active = currentSong?.id === song.id;
  return (
    <button onClick={onClick} className="flex items-center gap-3 w-full py-2 text-left active:bg-muted/30 rounded-lg transition-colors">
      {rank !== undefined && <span className={cn("w-5 text-center text-sm font-bold tabular-nums", active ? "text-primary" : "text-muted-foreground")}>{rank}</span>}
      <div className="w-11 h-11 rounded-lg overflow-hidden flex-shrink-0 bg-muted">
        <img src={song.albumArt} alt={song.title} className="w-full h-full object-cover" loading="lazy" />
      </div>
      <div className="flex-1 min-w-0">
        <p className={cn("text-[13px] font-medium truncate", active ? "text-primary" : "text-foreground")}>{song.title}</p>
        <p className="text-[11px] text-muted-foreground truncate">{song.artist} · {song.duration}</p>
      </div>
      {active && isPlaying ? (
        <div className="flex items-end gap-[3px] h-3 mr-1">
          <div className="w-[3px] bg-primary animate-equalizer rounded-full" style={{ animationDelay: '0ms' }} />
          <div className="w-[3px] bg-primary animate-equalizer rounded-full" style={{ animationDelay: '150ms' }} />
          <div className="w-[3px] bg-primary animate-equalizer rounded-full" style={{ animationDelay: '300ms' }} />
        </div>
      ) : (
        <MoreVertical className="w-4 h-4 text-muted-foreground/50 flex-shrink-0" />
      )}
    </button>
  );
}

/* ═════════════════════ MAIN HOME ═════════════════════ */
export default function Home() {
  const [showCreatePlaylist, setShowCreatePlaylist] = useState(false);
  const { data: songs, isLoading, refetch, isFetching } = usePopularSongs();
  const { data: recommendedSongs } = useRecommendations(20);
  const { data: playlists, isLoading: playlistsLoading, refetch: refetchPlaylists } = usePlaylists();
  const { data: likedSongs } = useLikedSongs();
  const { data: history } = useListeningHistory();
  const { user } = useAuth();
  const { playSong, setQueue } = usePlayer();
  const navigate = useNavigate();

  const handleRefresh = useCallback(async () => {
    await Promise.all([refetch(), refetchPlaylists()]);
    toast.success('Refreshed');
  }, [refetch, refetchPlaylists]);

  const { containerRef, pullDistance, isRefreshing, progress, shouldTrigger } = usePullToRefresh({ onRefresh: handleRefresh });

  const convertSong = (s: any): Song => ({
    id: s.id, title: s.title, artist: s.artist, album: s.album || 'Single',
    duration: s.duration, albumArt: s.albumArt, audioUrl: s.audioUrl, youtubeId: s.youtubeId,
  });

  const allSongs: Song[] = songs?.map(convertSong) || [];
  const forYou: Song[] = recommendedSongs?.map(convertSong) || [];
  // Use forYou if available, fallback to allSongs
  const quickPicks = forYou.length > 0 ? forYou : allSongs;

  const recentlyPlayed: Song[] = history?.slice(0, 10).map(h => {
    const songData = (h as any).songs;
    return {
      id: h.song_id, title: songData?.title || 'Unknown',
      artist: songData?.artists?.name || 'Unknown Artist',
      album: songData?.albums?.title || 'Album',
      duration: songData?.duration_seconds ? `${Math.floor(songData.duration_seconds / 60)}:${(songData.duration_seconds % 60).toString().padStart(2, '0')}` : '0:00',
      albumArt: songData?.album_art_url || '', audioUrl: songData?.audio_url || '', youtubeId: songData?.youtube_id,
    };
  }).filter(s => s.title !== 'Unknown') || [];

  const play = (song: Song, list: Song[]) => { setQueue(list); playSong(song); };

  const getGreeting = () => {
    const h = new Date().getHours();
    return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  };

  const dataReady = !isLoading || quickPicks.length > 0;

  return (
    <PullToRefresh ref={containerRef} pullDistance={pullDistance} isRefreshing={isRefreshing} progress={progress} shouldTrigger={shouldTrigger}>
      <div className="pb-36 min-h-screen">

        {/* ── Header ── */}
        <div className="px-4 pt-3 pb-1 safe-area-top">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[22px] font-extrabold text-foreground tracking-tight leading-none">VibeStream</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">{getGreeting()}</p>
            </div>
            <div className="flex items-center gap-0.5">
              <button onClick={() => navigate('/search')} className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-muted/60 active:scale-95 transition-transform">
                <Search className="w-[22px] h-[22px] text-foreground" />
              </button>
              <button onClick={() => navigate('/profile')} className="w-9 h-9 rounded-full bg-muted flex items-center justify-center overflow-hidden">
                <span className="text-xs font-bold text-muted-foreground">{user?.email?.charAt(0).toUpperCase() || 'G'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* ── Quick Picks ── */}
        <section className="px-4 pt-3">
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-[15px] font-bold text-foreground">Quick Picks</h2>
            {quickPicks.length > 0 && (
              <button onClick={() => play(quickPicks[0], quickPicks)} className="text-xs font-semibold text-primary">Play all</button>
            )}
          </div>
          {!dataReady ? (
            <div className="grid grid-cols-2 gap-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="flex items-center gap-0 rounded-lg bg-card h-[56px] overflow-hidden">
                  <Skeleton className="w-[56px] h-[56px] rounded-none" />
                  <div className="flex-1 space-y-1.5 px-2.5"><Skeleton className="h-3 w-3/4" /><Skeleton className="h-2.5 w-1/2" /></div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {quickPicks.slice(0, 8).map((song) => (
                <QuickPickRow key={song.id} song={song} onClick={() => play(song, quickPicks)} />
              ))}
            </div>
          )}
        </section>

        {/* ── For You ── */}
        {forYou.length > 0 && (
          <section className="pt-5">
            <div className="flex items-center justify-between px-4 mb-2.5">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-primary" />
                <h2 className="text-[15px] font-bold text-foreground">For You</h2>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </div>
            <div className="flex gap-3 overflow-x-auto scrollbar-hide px-4 pb-1">
              {forYou.slice(0, 10).map((song) => (
                <HScrollCard key={song.id} song={song} onClick={() => play(song, forYou)} />
              ))}
            </div>
          </section>
        )}

        {/* ── Recently Played ── */}
        {recentlyPlayed.length > 0 && (
          <section className="pt-5">
            <div className="flex items-center justify-between px-4 mb-1">
              <div className="flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-muted-foreground" />
                <h2 className="text-[15px] font-bold text-foreground">Recently Played</h2>
              </div>
              <button onClick={() => navigate('/library/history')} className="text-xs font-semibold text-primary flex items-center gap-0.5">
                See all <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="px-4">
              {recentlyPlayed.slice(0, 4).map((song, idx) => (
                <SongListRow key={`r-${song.id}-${idx}`} song={song} onClick={() => play(song, recentlyPlayed)} />
              ))}
            </div>
          </section>
        )}

        {/* ── Trending Now ── */}
        {allSongs.length > 0 && (
          <section className="pt-5">
            <div className="flex items-center justify-between px-4 mb-2.5">
              <div className="flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-orange-500" />
                <h2 className="text-[15px] font-bold text-foreground">Trending</h2>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </div>
            <div className="flex gap-3 overflow-x-auto scrollbar-hide px-4 pb-1">
              {allSongs.slice(0, 10).map((song) => (
                <HScrollCard key={`t-${song.id}`} song={song} wide onClick={() => play(song, allSongs)} />
              ))}
            </div>
          </section>
        )}

        {/* ── Your Playlists ── */}
        {user && (
          <section className="pt-5">
            <div className="flex items-center justify-between px-4 mb-2.5">
              <h2 className="text-[15px] font-bold text-foreground">Your Playlists</h2>
              <Button variant="ghost" size="sm" className="gap-1 text-primary h-7 rounded-full text-xs px-2" onClick={() => setShowCreatePlaylist(true)}>
                <Plus className="w-3.5 h-3.5" />New
              </Button>
            </div>
            {playlistsLoading ? (
              <div className="flex gap-3 overflow-x-auto scrollbar-hide px-4">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="min-w-[130px]"><Skeleton className="aspect-square rounded-xl mb-1.5" /><Skeleton className="h-3 w-3/4" /></div>
                ))}
              </div>
            ) : playlists && playlists.length > 0 ? (
              <div className="flex gap-3 overflow-x-auto scrollbar-hide px-4 pb-1">
                {playlists.map((pl) => (
                  <div key={pl.id} className="min-w-[130px] max-w-[130px]">
                    <PlaylistCard playlist={{ id: pl.id, name: pl.name, owner: 'You', songCount: 0, coverImages: pl.cover_url ? [pl.cover_url] : [] }} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6 mx-4">
                <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center mx-auto mb-2"><Music className="w-5 h-5 text-muted-foreground" /></div>
                <p className="text-xs text-muted-foreground">No playlists yet</p>
                <Button size="sm" className="mt-2 rounded-full gap-1.5 text-xs" onClick={() => setShowCreatePlaylist(true)}><Plus className="w-3.5 h-3.5" />Create</Button>
              </div>
            )}
          </section>
        )}

        {/* ── New Releases ── */}
        {allSongs.length > 10 && (
          <section className="pt-5">
            <div className="px-4 mb-1">
              <h2 className="text-[15px] font-bold text-foreground">New Releases</h2>
            </div>
            <div className="px-4">
              {allSongs.slice(10, 15).map((song, idx) => (
                <SongListRow key={`n-${song.id}`} song={song} rank={idx + 1} onClick={() => play(song, allSongs.slice(10))} />
              ))}
            </div>
          </section>
        )}

        {/* ── Artists for You ── */}
        {allSongs.length > 0 && (
          <section className="pt-5">
            <div className="px-4 mb-2.5">
              <h2 className="text-[15px] font-bold text-foreground">Artists for You</h2>
            </div>
            <div className="flex gap-4 overflow-x-auto scrollbar-hide px-4 pb-1">
              {allSongs.reduce<Song[]>((acc, s) => {
                if (!acc.find(a => a.artist === s.artist)) acc.push(s);
                return acc;
              }, []).slice(0, 10).map((song) => (
                <button key={`art-${song.id}`} onClick={() => play(song, allSongs)} className="min-w-[72px] max-w-[72px] flex-shrink-0 text-center">
                  <div className="w-[68px] h-[68px] mx-auto rounded-full overflow-hidden bg-muted">
                    <img src={song.albumArt} alt={song.artist} className="w-full h-full object-cover" loading="lazy" />
                  </div>
                  <p className="text-[11px] font-medium truncate text-foreground mt-1.5">{song.artist}</p>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* ── Mood Mixes ── */}
        <section className="pt-5 pb-2">
          <div className="px-4 mb-2.5">
            <h2 className="text-[15px] font-bold text-foreground">Mood Mixes</h2>
          </div>
          <div className="flex gap-2.5 overflow-x-auto scrollbar-hide px-4 pb-1">
            {[
              { label: 'Happy Vibes', colors: 'from-amber-400 to-orange-500' },
              { label: 'Chill', colors: 'from-sky-400 to-cyan-500' },
              { label: 'Focus', colors: 'from-emerald-400 to-teal-500' },
              { label: 'Workout', colors: 'from-rose-400 to-pink-500' },
              { label: 'Sleep', colors: 'from-indigo-400 to-violet-500' },
            ].map((m) => (
              <button key={m.label} onClick={() => { if (allSongs.length) { setQueue(allSongs); playSong(allSongs[0]); } }}
                className={cn("min-w-[110px] flex-shrink-0 rounded-2xl p-4 text-left active:scale-[0.97] bg-gradient-to-br", m.colors)}
                style={{ minHeight: '64px' }}>
                <p className="text-[13px] font-bold text-white leading-snug">{m.label}</p>
              </button>
            ))}
          </div>
        </section>

        {/* ── Liked Songs ── */}
        {likedSongs && likedSongs.length > 0 && (
          <section className="px-4 pt-3 pb-1">
            <button onClick={() => navigate('/library/liked')}
              className="w-full rounded-xl p-3 bg-primary/5 border border-primary/10 flex items-center gap-3 active:scale-[0.98] transition-transform">
              <div className="w-10 h-10 rounded-lg bg-primary/15 flex items-center justify-center">
                <Heart className="w-5 h-5 text-primary fill-primary" />
              </div>
              <div className="text-left flex-1">
                <p className="text-sm font-semibold text-foreground">Liked Songs</p>
                <p className="text-xs text-muted-foreground">{likedSongs.length} songs</p>
              </div>
              <Play className="w-4 h-4 text-primary" fill="currentColor" />
            </button>
          </section>
        )}

        <div className="h-4" />
        <CreatePlaylistModal isOpen={showCreatePlaylist} onClose={() => setShowCreatePlaylist(false)} />
      </div>
    </PullToRefresh>
  );
}
