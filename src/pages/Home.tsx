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
import { SongCardSkeleton, PlaylistCardSkeleton } from '@/components/SkeletonLoaders';
import {
  Plus, Play, Pause, Clock, Music, ChevronRight, Search, Bell,
  MoreVertical, Flame, Sparkles, Heart, Headphones, Zap, Mic2,
} from 'lucide-react';
import { Song } from '@/types/music';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';

/* ─── Mood filter chips ─── */
const moodFilters = [
  { label: 'Energize', tag: 'energetic workout music', icon: Zap },
  { label: 'Relax', tag: 'relaxing chill music', icon: Headphones },
  { label: 'Focus', tag: 'focus study concentration music', icon: Sparkles },
  { label: 'Workout', tag: 'gym workout motivation music', icon: Flame },
  { label: 'Sad', tag: 'sad emotional music', icon: Heart },
  { label: 'Party', tag: 'party dance music hits', icon: Mic2 },
];

/* ─── 2-col compact "Quick Pick" row ─── */
function QuickPickRow({ song, onClick }: { song: Song; onClick: () => void }) {
  const { currentSong, isPlaying } = usePlayer();
  const active = currentSong?.id === song.id;
  return (
    <button onClick={onClick}
      className="flex items-center gap-2.5 rounded-xl bg-muted/40 overflow-hidden h-14 transition-all active:scale-[0.97] hover:bg-muted/60">
      <img src={song.albumArt} alt={song.title} className="w-14 h-14 object-cover flex-shrink-0" loading="lazy" />
      <div className="flex-1 min-w-0 pr-2">
        <p className={cn("text-[13px] font-semibold truncate leading-tight", active ? "text-primary" : "text-foreground")}>{song.title}</p>
        <p className="text-[11px] text-muted-foreground truncate">{song.artist}</p>
      </div>
      {active && isPlaying && (
        <div className="flex items-end gap-0.5 h-3 mr-3">
          <div className="w-0.5 bg-primary animate-equalizer rounded-full" style={{ animationDelay: '0ms' }} />
          <div className="w-0.5 bg-primary animate-equalizer rounded-full" style={{ animationDelay: '150ms' }} />
          <div className="w-0.5 bg-primary animate-equalizer rounded-full" style={{ animationDelay: '300ms' }} />
        </div>
      )}
    </button>
  );
}

/* ─── Horizontal scroll card ─── */
function HScrollCard({ song, onClick }: { song: Song; onClick: () => void }) {
  const { currentSong, isPlaying } = usePlayer();
  const active = currentSong?.id === song.id;
  return (
    <button onClick={onClick} className="min-w-[130px] max-w-[130px] flex-shrink-0 group text-left">
      <div className="relative aspect-square rounded-xl overflow-hidden mb-1.5 bg-muted">
        <img src={song.albumArt} alt={song.title} className="w-full h-full object-cover" loading="lazy" />
        <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          <div className="w-10 h-10 rounded-full bg-primary/90 flex items-center justify-center">
            {active && isPlaying ? <Pause className="w-4 h-4 text-primary-foreground" fill="currentColor" /> : <Play className="w-4 h-4 text-primary-foreground ml-0.5" fill="currentColor" />}
          </div>
        </div>
        {active && isPlaying && (
          <div className="absolute bottom-1.5 right-1.5 flex items-end gap-0.5 h-3">
            <div className="w-0.5 bg-primary animate-equalizer rounded-full" style={{ animationDelay: '0ms' }} />
            <div className="w-0.5 bg-primary animate-equalizer rounded-full" style={{ animationDelay: '150ms' }} />
            <div className="w-0.5 bg-primary animate-equalizer rounded-full" style={{ animationDelay: '300ms' }} />
          </div>
        )}
      </div>
      <p className={cn("text-xs font-semibold truncate", active ? "text-primary" : "text-foreground")}>{song.title}</p>
      <p className="text-[10px] text-muted-foreground truncate">{song.artist}</p>
    </button>
  );
}

/* ─── Compact song row ─── */
function CompactSongRow({ song, onClick, rank }: { song: Song; onClick: () => void; rank?: number }) {
  const { currentSong, isPlaying } = usePlayer();
  const active = currentSong?.id === song.id;
  return (
    <button onClick={onClick} className="flex items-center gap-3 w-full py-2 px-1 text-left active:bg-muted/30 rounded-xl transition-colors">
      {rank && <span className={cn("w-5 text-center text-sm font-bold", active ? "text-primary" : "text-muted-foreground")}>{rank}</span>}
      <div className="w-11 h-11 rounded-lg overflow-hidden flex-shrink-0 bg-muted">
        <img src={song.albumArt} alt={song.title} className="w-full h-full object-cover" loading="lazy" />
      </div>
      <div className="flex-1 min-w-0">
        <p className={cn("text-sm font-medium truncate", active ? "text-primary" : "text-foreground")}>{song.title}</p>
        <p className="text-xs text-muted-foreground truncate">{song.artist} • {song.duration}</p>
      </div>
      {active && isPlaying && (
        <div className="flex items-end gap-0.5 h-3 mr-1">
          <div className="w-0.5 bg-primary animate-equalizer" style={{ animationDelay: '0ms' }} />
          <div className="w-0.5 bg-primary animate-equalizer" style={{ animationDelay: '150ms' }} />
          <div className="w-0.5 bg-primary animate-equalizer" style={{ animationDelay: '300ms' }} />
        </div>
      )}
      <MoreVertical className="w-4 h-4 text-muted-foreground flex-shrink-0" />
    </button>
  );
}

/* ─── Artist circle ─── */
function ArtistCircle({ song, onPlay }: { song: Song; onPlay: () => void }) {
  return (
    <button onClick={onPlay} className="min-w-[80px] max-w-[80px] flex-shrink-0 text-center">
      <div className="w-[72px] h-[72px] mx-auto rounded-full overflow-hidden mb-1 bg-muted ring-2 ring-border">
        <img src={song.albumArt} alt={song.artist} className="w-full h-full object-cover" loading="lazy" />
      </div>
      <p className="text-[11px] font-medium truncate text-foreground">{song.artist}</p>
    </button>
  );
}

/* ════════════════════ MAIN HOME ════════════════════ */
export default function Home() {
  const [activeMood, setActiveMood] = useState<string | null>(null);
  const [showCreatePlaylist, setShowCreatePlaylist] = useState(false);
  const { data: songs, isLoading, refetch, isFetching } = usePopularSongs();
  const { data: recommendedSongs } = useRecommendations(20);
  const activeTag = moodFilters.find(m => m.label === activeMood)?.tag || '';
  const { data: moodSongs } = useSongsByTag(activeTag, 20);
  const { data: playlists, isLoading: playlistsLoading, refetch: refetchPlaylists } = usePlaylists();
  const { data: likedSongs } = useLikedSongs();
  const { data: history } = useListeningHistory();
  const { user } = useAuth();
  const { playSong, setQueue } = usePlayer();
  const navigate = useNavigate();

  const handleRefresh = useCallback(async () => {
    await Promise.all([refetch(), refetchPlaylists()]);
    toast.success('Refreshed!');
  }, [refetch, refetchPlaylists]);

  const { containerRef, pullDistance, isRefreshing, progress, shouldTrigger } = usePullToRefresh({ onRefresh: handleRefresh });

  const convertSong = (s: any): Song => ({
    id: s.id, title: s.title, artist: s.artist, album: s.album || 'Single',
    duration: s.duration, albumArt: s.albumArt, audioUrl: s.audioUrl, youtubeId: s.youtubeId,
  });

  const allSongs: Song[] = songs?.map(convertSong) || [];
  const personalizedSongs: Song[] = recommendedSongs?.map(convertSong) || allSongs;
  const filteredSongs: Song[] = activeMood && moodSongs ? moodSongs.map(convertSong) : personalizedSongs;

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

  const playList = (list: Song[]) => { if (list.length) { setQueue(list); playSong(list[0]); } };

  const getGreeting = () => {
    const h = new Date().getHours();
    return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  };

  return (
    <PullToRefresh ref={containerRef} pullDistance={pullDistance} isRefreshing={isRefreshing} progress={progress} shouldTrigger={shouldTrigger}>
      <div className="pb-40" style={{ minHeight: '100vh', overflowY: 'visible' }}>

        {/* ── Header ── */}
        <div className="px-4 pt-4 pb-2 safe-area-top">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                <Play className="w-3.5 h-3.5 text-primary-foreground ml-0.5" fill="currentColor" />
              </div>
              <div>
                <span className="text-lg font-bold text-foreground tracking-tight">VibeStream</span>
                <p className="text-[10px] text-muted-foreground -mt-0.5">{getGreeting()}</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button className="p-2 rounded-full hover:bg-muted/60 active:scale-95"><Bell className="w-5 h-5 text-foreground" /></button>
              <button onClick={() => navigate('/search')} className="p-2 rounded-full hover:bg-muted/60 active:scale-95"><Search className="w-5 h-5 text-foreground" /></button>
              <button onClick={() => navigate('/profile')} className="ml-0.5">
                <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center ring-2 ring-border overflow-hidden">
                  <span className="text-xs font-bold text-muted-foreground">{user?.email?.charAt(0).toUpperCase() || 'G'}</span>
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* ── Mood chips ── */}
        <div className="flex gap-2 overflow-x-auto scrollbar-hide px-4 py-2">
          {moodFilters.map((mood) => {
            const Icon = mood.icon;
            return (
              <button key={mood.label} onClick={() => setActiveMood(activeMood === mood.label ? null : mood.label)}
                className={cn("px-3.5 py-1.5 rounded-full text-[13px] font-medium whitespace-nowrap flex-shrink-0 flex items-center gap-1.5 transition-all",
                  activeMood === mood.label ? "bg-primary text-primary-foreground" : "bg-muted/60 text-foreground border border-border/50"
                )}>
                <Icon className="w-3.5 h-3.5" />{mood.label}
              </button>
            );
          })}
        </div>

        {/* ══ SECTION 1: Quick Picks — 2-col compact grid ══ */}
        <section className="px-4 pt-3 pb-1">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-base font-bold text-foreground">{activeMood ? `${activeMood} Picks` : 'Quick Picks'}</h2>
            <button onClick={() => playList(filteredSongs)} className="text-xs font-semibold text-primary active:scale-95">Play all</button>
          </div>
          {isLoading ? (
            <div className="grid grid-cols-2 gap-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center gap-2 rounded-xl bg-muted/40 h-14">
                  <Skeleton className="w-14 h-14 rounded-none rounded-l-xl" />
                  <div className="flex-1 space-y-1 pr-2"><Skeleton className="h-3 w-3/4" /><Skeleton className="h-2.5 w-1/2" /></div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {filteredSongs.slice(0, 8).map((song) => (
                <QuickPickRow key={song.id} song={song} onClick={() => { setQueue(filteredSongs); playSong(song); }} />
              ))}
            </div>
          )}
        </section>

        {/* ══ SECTION 2: For You — horizontal cards ══ */}
        {personalizedSongs.length > 0 && (
          <section className="pt-4 pb-1">
            <div className="flex items-center justify-between px-4 mb-2">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-primary" />
                <h2 className="text-base font-bold text-foreground">For You</h2>
              </div>
              <button onClick={() => playList(personalizedSongs)} className="text-xs font-semibold text-primary active:scale-95 flex items-center gap-0.5">
                Play all <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex gap-3 overflow-x-auto scrollbar-hide px-4 pb-2">
              {personalizedSongs.slice(0, 10).map((song) => (
                <HScrollCard key={song.id} song={song} onClick={() => { setQueue(personalizedSongs); playSong(song); }} />
              ))}
            </div>
          </section>
        )}

        {/* ══ SECTION 3: Recently Played — vertical list ══ */}
        {recentlyPlayed.length > 0 && (
          <section className="pt-3 pb-1">
            <div className="flex items-center justify-between px-4 mb-1">
              <div className="flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-muted-foreground" />
                <h2 className="text-base font-bold text-foreground">Recently Played</h2>
              </div>
              <button onClick={() => navigate('/library/history')} className="text-xs font-semibold text-primary flex items-center gap-0.5 active:scale-95">
                See all <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="px-4">
              {recentlyPlayed.slice(0, 5).map((song, idx) => (
                <CompactSongRow key={`recent-${song.id}-${idx}`} song={song} onClick={() => { setQueue(recentlyPlayed); playSong(song); }} />
              ))}
            </div>
          </section>
        )}

        {/* ══ SECTION 4: Trending Now — horizontal cards ══ */}
        {allSongs.length > 0 && (
          <section className="pt-4 pb-1">
            <div className="flex items-center justify-between px-4 mb-2">
              <div className="flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-orange-500" />
                <h2 className="text-base font-bold text-foreground">Trending Now</h2>
              </div>
              <button onClick={() => playList(allSongs)} className="text-xs font-semibold text-primary active:scale-95 flex items-center gap-0.5">
                Play all <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex gap-3 overflow-x-auto scrollbar-hide px-4 pb-2">
              {allSongs.slice(0, 10).map((song) => (
                <HScrollCard key={`trend-${song.id}`} song={song} onClick={() => { setQueue(allSongs); playSong(song); }} />
              ))}
            </div>
          </section>
        )}

        {/* ══ SECTION 5: Your Playlists — horizontal ══ */}
        {user && (
          <section className="pt-3 pb-1">
            <div className="flex items-center justify-between px-4 mb-2">
              <h2 className="text-base font-bold text-foreground">Your Playlists</h2>
              <Button variant="ghost" size="sm" className="gap-1 text-primary h-7 rounded-full text-xs" onClick={() => setShowCreatePlaylist(true)}>
                <Plus className="w-3.5 h-3.5" />New
              </Button>
            </div>
            {playlistsLoading ? (
              <div className="flex gap-3 overflow-x-auto scrollbar-hide px-4">{Array.from({ length: 3 }).map((_, i) => <PlaylistCardSkeleton key={i} />)}</div>
            ) : playlists && playlists.length > 0 ? (
              <div className="flex gap-3 overflow-x-auto scrollbar-hide px-4 pb-2">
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

        {/* ══ SECTION 6: New Releases — vertical list ══ */}
        {allSongs.length > 10 && (
          <section className="pt-3 pb-1">
            <div className="flex items-center justify-between px-4 mb-1">
              <h2 className="text-base font-bold text-foreground">New Releases</h2>
            </div>
            <div className="px-4">
              {allSongs.slice(10, 15).map((song, idx) => (
                <CompactSongRow key={`new-${song.id}`} song={song} rank={idx + 1} onClick={() => { setQueue(allSongs.slice(10)); playSong(song); }} />
              ))}
            </div>
          </section>
        )}

        {/* ══ SECTION 7: Artists for You — circular avatars ══ */}
        {allSongs.length > 0 && (
          <section className="pt-4 pb-1">
            <div className="px-4 mb-2">
              <h2 className="text-base font-bold text-foreground">Artists for You</h2>
            </div>
            <div className="flex gap-3 overflow-x-auto scrollbar-hide px-4 pb-2">
              {/* dedupe artists */}
              {allSongs.reduce<Song[]>((acc, s) => {
                if (!acc.find(a => a.artist === s.artist)) acc.push(s);
                return acc;
              }, []).slice(0, 10).map((song) => (
                <ArtistCircle key={`art-${song.id}`} song={song} onPlay={() => playSong(song)} />
              ))}
            </div>
          </section>
        )}

        {/* ══ SECTION 8: Mood Mixes — gradient cards ══ */}
        <section className="pt-3 pb-1">
          <div className="px-4 mb-2">
            <h2 className="text-base font-bold text-foreground">Mood Mixes</h2>
          </div>
          <div className="flex gap-2.5 overflow-x-auto scrollbar-hide px-4 pb-2">
            {[
              { label: 'Happy Vibes', gradient: 'from-yellow-400/80 to-orange-500/80' },
              { label: 'Chill', gradient: 'from-blue-400/80 to-cyan-500/80' },
              { label: 'Focus', gradient: 'from-emerald-400/80 to-teal-500/80' },
              { label: 'Workout', gradient: 'from-red-400/80 to-pink-500/80' },
              { label: 'Sleep', gradient: 'from-indigo-400/80 to-purple-500/80' },
            ].map((m) => (
              <button key={m.label} onClick={() => playList(allSongs)}
                className={cn("min-w-[120px] max-w-[120px] flex-shrink-0 rounded-2xl p-4 text-left text-white active:scale-[0.97] bg-gradient-to-br", m.gradient)}
                style={{ minHeight: '70px' }}>
                <p className="text-xs font-bold leading-snug">{m.label}</p>
              </button>
            ))}
          </div>
        </section>

        {/* ══ Liked Songs banner ══ */}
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

        <div className="h-6" />
        <CreatePlaylistModal isOpen={showCreatePlaylist} onClose={() => setShowCreatePlaylist(false)} />
      </div>
    </PullToRefresh>
  );
}
