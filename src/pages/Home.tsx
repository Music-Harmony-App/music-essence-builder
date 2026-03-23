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
  SongCardSkeleton,
  PlaylistCardSkeleton,
} from '@/components/SkeletonLoaders';
import {
  AlertTriangle, Plus, RefreshCw, Play, Pause, Clock,
  Music, ChevronRight, Search, Bell, MoreVertical, Flame,
  Users, Sparkles, Radio, Heart, Headphones, Zap, Mic2,
  TrendingUp, Disc, Star, Globe, Award, DollarSign, Upload,
  Wallet, Video,
} from 'lucide-react';
import { Song } from '@/types/music';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import dailyMix1 from '@/assets/daily-mix-1.jpg';
import dailyMix2 from '@/assets/daily-mix-2.jpg';
import dailyMix3 from '@/assets/daily-mix-3.jpg';
import musicChannelHero from '@/assets/music-channel-hero.jpg';
import communityPlaylist from '@/assets/community-playlist.jpg';
import blendMix from '@/assets/blend-mix.jpg';
import { MusicTunerDialog } from '@/components/MusicTunerDialog';
import { PersonalMixes } from '@/components/PersonalMixes';
import { ForYouSection } from '@/components/ForYouSection';
import { BugReportButton } from '@/components/BugReportDialog';

function SourceBadge({ songId }: { songId: string }) {
  if (songId.startsWith('jamendo-')) return <span className="badge-jamendo">J</span>;
  if (songId.startsWith('yt-')) return <span className="badge-yt">YT</span>;
  return null;
}

function QuickPickCard({ song, onClick }: { song: Song; onClick: () => void }) {
  const { currentSong, isPlaying } = usePlayer();
  const isCurrentSong = currentSong?.id === song.id;
  return (
    <button onClick={onClick} className="min-w-[140px] max-w-[140px] flex-shrink-0 group text-left">
      <div className="relative aspect-square rounded-2xl overflow-hidden mb-1.5 bg-muted hover-lift">
        <img src={song.albumArt} alt={song.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" loading="lazy" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300">
          <div className="w-11 h-11 rounded-full bg-primary/90 backdrop-blur-sm flex items-center justify-center shadow-lg transform scale-90 group-hover:scale-100 transition-transform">
            {isCurrentSong && isPlaying ? <Pause className="w-4 h-4 text-primary-foreground" fill="currentColor" /> : <Play className="w-4 h-4 text-primary-foreground ml-0.5" fill="currentColor" />}
          </div>
        </div>
        {isCurrentSong && isPlaying && (
          <div className="absolute bottom-1.5 right-1.5 flex items-end gap-0.5 h-3">
            <div className="w-0.5 bg-primary animate-equalizer rounded-full" style={{ animationDelay: '0ms' }} />
            <div className="w-0.5 bg-primary animate-equalizer rounded-full" style={{ animationDelay: '150ms' }} />
            <div className="w-0.5 bg-primary animate-equalizer rounded-full" style={{ animationDelay: '300ms' }} />
          </div>
        )}
      </div>
      <p className={cn("text-xs font-semibold truncate", isCurrentSong ? "text-primary" : "text-foreground")}>{song.title}</p>
      <p className="text-[10px] text-muted-foreground truncate flex items-center gap-1"><SourceBadge songId={song.id} />{song.artist}</p>
    </button>
  );
}

function CompactSongRow({ song, onClick, rank }: { song: Song; onClick: () => void; rank?: number }) {
  const { currentSong, isPlaying } = usePlayer();
  const isCurrentSong = currentSong?.id === song.id;
  return (
    <button onClick={onClick} className="flex items-center gap-3 w-full py-2.5 px-1 text-left active:bg-muted/30 rounded-xl transition-all duration-200 hover:bg-muted/40">
      {rank && <span className={cn("w-6 text-center text-sm font-bold", isCurrentSong ? "text-primary" : "text-muted-foreground")}>{rank}</span>}
      <div className="w-12 h-12 rounded-xl overflow-hidden flex-shrink-0 bg-muted shadow-sm">
        <img src={song.albumArt} alt={song.title} className="w-full h-full object-cover" loading="lazy" />
      </div>
      <div className="flex-1 min-w-0">
        <p className={cn("text-sm font-semibold truncate", isCurrentSong ? "text-primary" : "text-foreground")}>{song.title}</p>
        <p className="text-xs text-muted-foreground truncate flex items-center gap-1"><SourceBadge songId={song.id} />{song.artist} • {song.duration}</p>
      </div>
      {isCurrentSong && isPlaying && (
        <div className="flex items-end gap-0.5 h-4 mr-1">
          <div className="w-0.5 bg-primary animate-equalizer" style={{ animationDelay: '0ms' }} />
          <div className="w-0.5 bg-primary animate-equalizer" style={{ animationDelay: '150ms' }} />
          <div className="w-0.5 bg-primary animate-equalizer" style={{ animationDelay: '300ms' }} />
        </div>
      )}
      <MoreVertical className="w-5 h-5 text-muted-foreground flex-shrink-0" />
    </button>
  );
}

function ArtistFollowCard({ song, idx, onPlay }: { song: Song; idx: number; onPlay: () => void }) {
  const [followed, setFollowed] = useState(false);
  return (
    <div className="min-w-[90px] max-w-[90px] flex-shrink-0 text-center animate-fade-in opacity-0" style={{ animationDelay: `${idx * 0.04}s` }}>
      <button onClick={onPlay}>
        <div className="w-[76px] h-[76px] mx-auto rounded-full overflow-hidden mb-1.5 bg-muted ring-2 ring-primary/20 hover:ring-primary/50 transition-all">
          <img src={song.albumArt} alt={song.artist} className="w-full h-full object-cover" loading="lazy" />
        </div>
        <p className="text-[11px] font-semibold truncate text-foreground">{song.artist}</p>
      </button>
      <button
        onClick={() => { setFollowed(!followed); toast.success(followed ? 'Unfollowed' : 'Following!'); }}
        className={cn("mt-1 px-3 py-1 rounded-full text-[10px] font-bold transition-all", followed ? "bg-muted text-muted-foreground" : "bg-primary/10 text-primary hover:bg-primary/20")}
      >{followed ? 'Following' : 'Follow'}</button>
    </div>
  );
}

const moodFilters = [
  { label: 'Energize', tag: 'energetic workout music', icon: Zap },
  { label: 'Relax', tag: 'relaxing chill music', icon: Headphones },
  { label: 'Focus', tag: 'focus study concentration music', icon: Sparkles },
  { label: 'Workout', tag: 'gym workout motivation music', icon: Flame },
  { label: 'Sad', tag: 'sad emotional music', icon: Heart },
  { label: 'Romance', tag: 'romantic love songs', icon: Heart },
  { label: 'Party', tag: 'party dance music hits', icon: Mic2 },
];

export default function Home() {
  const [activeMood, setActiveMood] = useState<string | null>(null);
  const [showCreatePlaylist, setShowCreatePlaylist] = useState(false);
  const { data: songs, isLoading, isError, error, refetch, isFetching } = usePopularSongs();
  const { data: recommendedSongs, isLoading: recsLoading } = useRecommendations(20);
  const activeTag = moodFilters.find(m => m.label === activeMood)?.tag || '';
  const { data: moodSongs, isLoading: moodLoading } = useSongsByTag(activeTag, 20);
  const { data: playlists, isLoading: playlistsLoading, refetch: refetchPlaylists } = usePlaylists();
  const { data: likedSongs } = useLikedSongs();
  const { data: history } = useListeningHistory();
  const { user } = useAuth();
  const { playSong, setQueue, currentSong, isPlaying } = usePlayer();
  const navigate = useNavigate();

  const handleRefresh = useCallback(async () => {
    await Promise.all([refetch(), refetchPlaylists()]);
    toast.success('Content refreshed!');
  }, [refetch, refetchPlaylists]);

  const { containerRef, pullDistance, isRefreshing, progress, shouldTrigger } = usePullToRefresh({ onRefresh: handleRefresh });

  const convertSong = (s: any): Song => ({
    id: s.id, title: s.title, artist: s.artist, album: s.album || 'Single',
    duration: s.duration, albumArt: s.albumArt, audioUrl: s.audioUrl, youtubeId: s.youtubeId,
  });

  const allSongs: Song[] = songs?.map(convertSong) || [];
  const personalizedSongs: Song[] = recommendedSongs?.map(convertSong) || allSongs;
  const filteredSongs: Song[] = activeMood && moodSongs ? moodSongs.map(convertSong) : personalizedSongs;
  const quickPicks = filteredSongs.slice(0, 12);
  const trendingNow = allSongs.slice(0, 10);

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

  const handlePlayAll = (songList: Song[]) => {
    if (songList.length > 0) { setQueue(songList); playSong(songList[0]); }
  };

  const handleMoodClick = (mood: string) => setActiveMood(activeMood === mood ? null : mood);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <PullToRefresh ref={containerRef} pullDistance={pullDistance} isRefreshing={isRefreshing} progress={progress} shouldTrigger={shouldTrigger}>
      <div className="pb-40" style={{ minHeight: '100vh', overflowY: 'visible' }}>
        {/* Gradient Header */}
        <div className="gradient-header">
          <div className="flex items-center justify-between px-4 pt-4 pb-1 safe-area-top">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shadow-lg" style={{ boxShadow: 'var(--shadow-button)' }}>
                <Play className="w-4 h-4 text-primary-foreground ml-0.5" fill="currentColor" />
              </div>
              <div>
                <span className="text-lg font-extrabold text-foreground tracking-tight">VibeStream</span>
                <p className="text-[10px] text-muted-foreground font-medium -mt-0.5">{getGreeting()}</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button className="relative p-2.5 rounded-full hover:bg-muted/60 transition-all duration-200 active:scale-95">
                <Bell className="w-5 h-5 text-foreground" />
                <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-primary text-[9px] text-primary-foreground font-bold flex items-center justify-center">6</span>
              </button>
              <button onClick={() => navigate('/search')} className="p-2.5 rounded-full hover:bg-muted/60 transition-all duration-200 active:scale-95">
                <Search className="w-5 h-5 text-foreground" />
              </button>
              <button onClick={() => navigate('/profile')} className="ml-0.5">
                <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center ring-2 ring-primary/20 overflow-hidden transition-all hover:ring-primary/40">
                  <span className="text-xs font-bold text-muted-foreground">{user?.email?.charAt(0).toUpperCase() || 'G'}</span>
                </div>
              </button>
            </div>
          </div>

          {/* Mood Filter Chips */}
          <section className="py-3">
            <div className="flex gap-2 overflow-x-auto scrollbar-hide px-4">
              {moodFilters.map((mood) => {
                const Icon = mood.icon;
                return (
                  <button key={mood.label} onClick={() => handleMoodClick(mood.label)}
                    className={cn("px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-all duration-300 flex-shrink-0 flex items-center gap-1.5",
                      activeMood === mood.label ? "bg-primary text-primary-foreground shadow-lg" : "bg-muted/60 text-foreground hover:bg-muted border border-border/50"
                    )} style={activeMood === mood.label ? { boxShadow: 'var(--shadow-button)' } : undefined}>
                    <Icon className="w-3.5 h-3.5" />{mood.label}
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* ===== EARNINGS & ARTIST PORTAL BANNER ===== */}
        <section className="px-4 py-2">
          <div className="flex gap-3 overflow-x-auto scrollbar-hide">
            <button onClick={() => navigate('/earnings')}
              className="min-w-[200px] flex-shrink-0 rounded-2xl p-4 bg-gradient-to-br from-green-500/15 via-emerald-500/10 to-background border border-green-500/20 text-left transition-all active:scale-[0.98]">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-9 h-9 rounded-xl bg-green-500/20 flex items-center justify-center">
                  <Wallet className="w-5 h-5 text-green-500" />
                </div>
                <div className="px-2 py-0.5 rounded-full bg-green-500/10">
                  <span className="text-[10px] font-bold text-green-500">💰 EARN</span>
                </div>
              </div>
              <p className="text-sm font-bold text-foreground">My Earnings</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">Listen & earn rewards in USD</p>
            </button>
            <button onClick={() => navigate('/artist-portal')}
              className="min-w-[200px] flex-shrink-0 rounded-2xl p-4 bg-gradient-to-br from-purple-500/15 via-violet-500/10 to-background border border-purple-500/20 text-left transition-all active:scale-[0.98]">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-9 h-9 rounded-xl bg-purple-500/20 flex items-center justify-center">
                  <Upload className="w-5 h-5 text-purple-500" />
                </div>
                <div className="px-2 py-0.5 rounded-full bg-purple-500/10">
                  <span className="text-[10px] font-bold text-purple-500">🎵 ARTIST</span>
                </div>
              </div>
              <p className="text-sm font-bold text-foreground">Artist Portal</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">Upload music & get paid</p>
            </button>
            <button onClick={() => navigate('/albums')}
              className="min-w-[200px] flex-shrink-0 rounded-2xl p-4 bg-gradient-to-br from-primary/15 via-primary/10 to-background border border-primary/20 text-left transition-all active:scale-[0.98]">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-9 h-9 rounded-xl bg-primary/20 flex items-center justify-center">
                  <Disc className="w-5 h-5 text-primary" />
                </div>
                <div className="px-2 py-0.5 rounded-full bg-primary/10">
                  <span className="text-[10px] font-bold text-primary">📀 ALBUMS</span>
                </div>
              </div>
              <p className="text-sm font-bold text-foreground">Albums Hub</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">Discover featured releases</p>
            </button>
          </div>
        </section>

        {/* ===== SECTION 1 (VERTICAL): Trending Songs ===== */}
        {trendingNow.length > 0 && (
          <section className="py-3">
            <div className="flex items-center justify-between px-4 mb-2">
              <div className="flex items-center gap-2">
                <Flame className="w-5 h-5 text-orange-500" />
                <h2 className="text-lg font-extrabold text-foreground">Trending</h2>
              </div>
              <button onClick={() => handlePlayAll(trendingNow)} className="text-sm font-bold text-primary flex items-center gap-1 active:scale-95 transition-transform">
                Play all <ChevronRight className="w-4 h-4" />
              </button>
            </div>
            <div className="px-4">
              {trendingNow.slice(0, 5).map((song, idx) => (
                <CompactSongRow key={song.id} song={song} rank={idx + 1} onClick={() => { setQueue(trendingNow); playSong(song); }} />
              ))}
            </div>
          </section>
        )}

        {/* ===== FOR YOU SECTION ===== */}
        <ForYouSection />

        <div className="section-divider my-1" />

        {/* ===== SECTION 2 (HORIZONTAL): Quick Picks Carousel ===== */}
        <section className="py-3">
          <div className="flex items-center justify-between px-4 mb-2">
            <div className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-primary" />
              <h2 className="text-lg font-extrabold text-foreground">Quick Picks</h2>
            </div>
          </div>
          {!isLoading && (
            <div className="flex gap-3 overflow-x-auto scrollbar-hide px-4 pb-2">
              {quickPicks.map((song) => (
                <QuickPickCard key={song.id} song={song} onClick={() => { setQueue(quickPicks); playSong(song); }} />
              ))}
            </div>
          )}
        </section>

        {/* ===== SECTION 3 (VERTICAL): Top Picks ===== */}
        <section className="py-3">
          <div className="flex items-center justify-between px-4 mb-2">
            <div className="flex items-center gap-2">
              <Star className="w-5 h-5 text-yellow-500" />
              <h2 className="text-lg font-extrabold text-foreground">{activeMood ? `${activeMood} picks` : 'Top Picks for You'}</h2>
            </div>
            <button onClick={() => handlePlayAll(quickPicks)} className="px-4 py-1.5 rounded-full bg-primary/10 text-xs font-bold text-primary hover:bg-primary/20 transition-all active:scale-95">Play all</button>
          </div>
          {(isLoading || moodLoading) ? (
            <div className="px-4 space-y-1">{Array.from({ length: 4 }).map((_, i) => <SongCardSkeleton key={i} />)}</div>
          ) : isError ? (
            <div className="mx-4 glass-card p-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 text-primary" />
                <div className="flex-1">
                  <p className="font-medium text-sm">Couldn't load songs</p>
                  <p className="mt-1 text-xs text-muted-foreground">{error?.message || 'Please try again.'}</p>
                  <Button variant="outline" size="sm" className="mt-3 rounded-full" onClick={() => refetch()} disabled={isFetching}>
                    {isFetching && <RefreshCw className="w-4 h-4 animate-spin mr-2" />}Retry
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div className="px-4">
              {quickPicks.slice(0, 6).map((song, idx) => (
                <CompactSongRow key={song.id} song={song} rank={idx + 1} onClick={() => { setQueue(quickPicks); playSong(song); }} />
              ))}
            </div>
          )}
        </section>

        <div className="section-divider my-1" />

        {/* ===== SECTION 4 (HORIZONTAL): Music Channels Hero ===== */}
        <section className="px-4 py-2">
          <div className="relative rounded-2xl overflow-hidden cursor-pointer hover-lift" onClick={() => navigate('/explore')}>
            <img src={musicChannelHero} alt="Music Channels" className="w-full h-[130px] object-cover" loading="lazy" />
            <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/30 to-transparent" />
            <div className="absolute inset-0 p-4 flex flex-col justify-center">
              <div className="flex items-center gap-2 mb-1">
                <Radio className="w-4 h-4 text-white" />
                <span className="floating-label !bg-white/20 !text-white">Live</span>
              </div>
              <p className="text-white text-lg font-extrabold">Music Channels</p>
              <p className="text-white/70 text-xs mt-0.5">Curated radio stations for every mood</p>
            </div>
          </div>
        </section>

        {/* ===== SECTION 5 (HORIZONTAL): Recently Played ===== */}
        {recentlyPlayed.length > 0 && (
          <section className="py-3">
            <div className="flex items-center justify-between px-4 mb-2">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-primary" />
                <h2 className="text-lg font-extrabold text-foreground">Recently played</h2>
              </div>
              <button onClick={() => navigate('/library/history')} className="text-sm font-bold text-primary flex items-center gap-1 active:scale-95 transition-transform">
                See all <ChevronRight className="w-4 h-4" />
              </button>
            </div>
            <div className="flex gap-3 overflow-x-auto scrollbar-hide px-4 pb-2">
              {recentlyPlayed.slice(0, 8).map((song, idx) => (
                <QuickPickCard key={`${song.id}-${idx}`} song={song} onClick={() => playSong(song)} />
              ))}
            </div>
          </section>
        )}

        <div className="section-divider my-1" />

        {/* ===== SECTION 6 (HORIZONTAL): Your Playlists ===== */}
        {user && (
          <section className="py-3">
            <div className="px-4 flex items-center justify-between mb-2">
              <h2 className="text-lg font-extrabold text-foreground">Your playlists</h2>
              <Button variant="ghost" size="sm" className="gap-1 text-primary hover:text-primary/80 h-8 rounded-full" onClick={() => setShowCreatePlaylist(true)}>
                <Plus className="w-4 h-4" />New
              </Button>
            </div>
            {playlistsLoading ? (
              <div className="flex gap-3 overflow-x-auto scrollbar-hide px-4">{Array.from({ length: 3 }).map((_, idx) => <PlaylistCardSkeleton key={idx} />)}</div>
            ) : playlists && playlists.length > 0 ? (
              <div className="flex gap-3 overflow-x-auto scrollbar-hide px-4 pb-2">
                {playlists.map((playlist, idx) => (
                  <div key={playlist.id} className="min-w-[140px] max-w-[140px] animate-fade-in opacity-0" style={{ animationDelay: `${idx * 0.05}s` }}>
                    <PlaylistCard playlist={{ id: playlist.id, name: playlist.name, owner: 'You', songCount: 0, coverImages: playlist.cover_url ? [playlist.cover_url] : [] }} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 mx-4">
                <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mx-auto mb-3"><Music className="w-6 h-6 text-muted-foreground" /></div>
                <p className="text-sm text-muted-foreground">No playlists yet</p>
                <Button size="sm" className="mt-3 rounded-full gap-2" onClick={() => setShowCreatePlaylist(true)}><Plus className="w-4 h-4" />Create playlist</Button>
              </div>
            )}
          </section>
        )}

        {/* ===== SECTION 7 (DYNAMIC): Your Daily Discover ===== */}
        <section className="py-3">
          <div className="flex items-center justify-between px-4 mb-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" />
              <h2 className="text-lg font-extrabold text-foreground">Your Daily Discover</h2>
            </div>
          </div>
          <div className="flex gap-3 overflow-x-auto scrollbar-hide px-4 pb-2">
            {[
              { title: 'Daily Mix 1', sub: 'Based on your likes', image: dailyMix1 },
              { title: 'Daily Mix 2', sub: 'Fresh discoveries', image: dailyMix2 },
              { title: 'Daily Mix 3', sub: 'Throwback vibes', image: dailyMix3 },
            ].map((mix) => (
              <button key={mix.title} onClick={() => handlePlayAll(allSongs)}
                className="min-w-[180px] rounded-2xl overflow-hidden text-left hover-lift flex-shrink-0 relative" style={{ minHeight: '120px' }}>
                <img src={mix.image} alt={mix.title} className="absolute inset-0 w-full h-full object-cover" loading="lazy" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                <div className="relative p-4 flex flex-col justify-end h-full" style={{ minHeight: '120px' }}>
                  <p className="text-white text-base font-extrabold leading-tight">{mix.title}</p>
                  <p className="text-white/70 text-xs mt-1">{mix.sub}</p>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* ===== SECTION 8 (VERTICAL): New This Week ===== */}
        {allSongs.length > 10 && (
          <section className="py-3">
            <div className="flex items-center justify-between px-4 mb-2">
              <div className="flex items-center gap-2">
                <Disc className="w-5 h-5 text-primary" />
                <h2 className="text-lg font-extrabold text-foreground">New This Week</h2>
              </div>
            </div>
            <div className="px-4">
              {allSongs.slice(10, 15).map((song, idx) => (
                <CompactSongRow key={`new-${song.id}`} song={song} rank={idx + 1} onClick={() => { setQueue(allSongs.slice(10, 20)); playSong(song); }} />
              ))}
            </div>
          </section>
        )}

        <div className="section-divider my-1" />

        {/* ===== SECTION 9 (HORIZONTAL): Community & Social ===== */}
        <section className="py-3">
          <div className="flex items-center justify-between px-4 mb-2">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-primary" />
              <h2 className="text-lg font-extrabold text-foreground">Community & Social</h2>
            </div>
          </div>
          <div className="flex gap-3 overflow-x-auto scrollbar-hide px-4 pb-2">
            <button onClick={() => navigate('/community')}
              className="min-w-[160px] max-w-[160px] rounded-2xl overflow-hidden text-left hover-lift flex-shrink-0 relative" style={{ minHeight: '110px' }}>
              <img src={communityPlaylist} alt="Community Playlists" className="absolute inset-0 w-full h-full object-cover" loading="lazy" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
              <div className="relative p-3 flex flex-col justify-end h-full" style={{ minHeight: '110px' }}>
                <Users className="w-4 h-4 text-white mb-1" />
                <p className="text-white text-sm font-bold">Community Playlists</p>
                <p className="text-white/60 text-[10px]">Discover what's popular</p>
              </div>
            </button>
            <button onClick={() => toast.info('Blend: Coming soon!')}
              className="min-w-[160px] max-w-[160px] rounded-2xl overflow-hidden text-left hover-lift flex-shrink-0 relative" style={{ minHeight: '110px' }}>
              <img src={blendMix} alt="Blend" className="absolute inset-0 w-full h-full object-cover" loading="lazy" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
              <div className="relative p-3 flex flex-col justify-end h-full" style={{ minHeight: '110px' }}>
                <Heart className="w-4 h-4 text-white mb-1" />
                <p className="text-white text-sm font-bold">Blend</p>
                <p className="text-white/60 text-[10px]">Mix favorites with friends</p>
              </div>
            </button>
            <button onClick={() => setShowCreatePlaylist(true)}
              className="min-w-[160px] max-w-[160px] rounded-2xl overflow-hidden text-left hover-lift flex-shrink-0 glass-card flex flex-col items-center justify-center gap-2" style={{ minHeight: '110px' }}>
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center"><Plus className="w-5 h-5 text-primary" /></div>
              <p className="text-sm font-bold text-foreground">Create a Mix</p>
              <p className="text-[10px] text-muted-foreground">Your unique playlist</p>
            </button>
          </div>
        </section>

        <div className="section-divider my-1" />

        {/* ===== SECTION 10: Liked Songs ===== */}
        {likedSongs && likedSongs.length > 0 && (
          <section className="py-3">
            <div className="flex items-center justify-between px-4 mb-2">
              <div className="flex items-center gap-2">
                <Heart className="w-5 h-5 text-primary fill-primary" />
                <h2 className="text-lg font-extrabold text-foreground">Your Liked Songs</h2>
              </div>
              <button onClick={() => navigate('/library/liked')} className="text-sm font-bold text-primary flex items-center gap-1 active:scale-95 transition-transform">See all <ChevronRight className="w-4 h-4" /></button>
            </div>
            <div className="px-4">
              <button onClick={() => navigate('/library/liked')}
                className="w-full rounded-2xl p-4 bg-gradient-to-r from-primary/10 to-primary/5 border border-primary/20 flex items-center gap-3 transition-all active:scale-[0.98]">
                <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center"><Heart className="w-6 h-6 text-primary fill-primary" /></div>
                <div className="text-left flex-1">
                  <p className="text-sm font-bold text-foreground">Liked Songs</p>
                  <p className="text-xs text-muted-foreground">{likedSongs.length} songs</p>
                </div>
                <Play className="w-5 h-5 text-primary" fill="currentColor" />
              </button>
            </div>
          </section>
        )}

        {/* ===== SECTION 11 (HORIZONTAL): Artists to Follow ===== */}
        {allSongs.length > 0 && (
          <section className="py-3">
            <div className="flex items-center justify-between px-4 mb-2"><h2 className="text-lg font-extrabold text-foreground">Artists to follow</h2></div>
            <div className="flex gap-4 overflow-x-auto scrollbar-hide px-4 pb-2">
              {allSongs.slice(0, 8).map((song, idx) => (
                <ArtistFollowCard key={`artist-${song.id}`} song={song} idx={idx} onPlay={() => playSong(song)} />
              ))}
            </div>
          </section>
        )}

        <div className="section-divider my-1" />

        {/* ===== SECTION 12: For Every Mood ===== */}
        <section className="py-3 pb-6">
          <div className="flex items-center justify-between px-4 mb-3"><h2 className="text-lg font-extrabold text-foreground">For every mood</h2></div>
          <div className="flex gap-2.5 overflow-x-auto scrollbar-hide px-4 pb-2">
            {[
              { label: "I'm Feeling Happy", gradient: 'linear-gradient(135deg, hsl(45, 90%, 55%), hsl(30, 85%, 50%))', icon: '😊' },
              { label: "I'm Feeling Sad", gradient: 'linear-gradient(135deg, hsl(220, 70%, 50%), hsl(240, 60%, 45%))', icon: '😢' },
              { label: 'Focus Mode', gradient: 'linear-gradient(135deg, hsl(170, 60%, 45%), hsl(190, 70%, 40%))', icon: '🎯' },
              { label: 'Breakup Vibes', gradient: 'linear-gradient(135deg, hsl(340, 70%, 50%), hsl(300, 60%, 45%))', icon: '💔' },
              { label: 'Workout Energy', gradient: 'linear-gradient(135deg, hsl(10, 85%, 55%), hsl(350, 80%, 50%))', icon: '💪' },
              { label: 'Chill & Relax', gradient: 'linear-gradient(135deg, hsl(260, 60%, 55%), hsl(280, 50%, 50%))', icon: '🌙' },
            ].map((mood) => (
              <button key={mood.label} onClick={() => handlePlayAll(allSongs)}
                className="min-w-[130px] max-w-[130px] flex-shrink-0 rounded-2xl p-4 text-left text-white transition-all active:scale-[0.97] hover-lift relative overflow-hidden"
                style={{ background: mood.gradient, minHeight: '70px' }}>
                <span className="text-lg absolute top-3 right-3 opacity-60">{mood.icon}</span>
                <p className="text-xs font-bold leading-snug pr-6">{mood.label}</p>
              </button>
            ))}
          </div>
        </section>

        {/* ===== SECTION 13: Explore More ===== */}
        <section className="py-3">
          <div className="flex items-center justify-between px-4 mb-3">
            <div className="flex items-center gap-2">
              <Globe className="w-5 h-5 text-primary" />
              <h2 className="text-lg font-extrabold text-foreground">Explore More</h2>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 px-4">
            <button onClick={() => navigate('/explore')} className="rounded-2xl p-4 bg-gradient-to-br from-primary/10 to-primary/5 border border-border/50 text-left transition-all active:scale-95">
              <TrendingUp className="w-6 h-6 text-primary mb-2" />
              <p className="text-sm font-bold text-foreground">Charts</p>
              <p className="text-[10px] text-muted-foreground">Top songs worldwide</p>
            </button>
            <button onClick={() => navigate('/reels')} className="rounded-2xl p-4 bg-gradient-to-br from-accent/10 to-accent/5 border border-border/50 text-left transition-all active:scale-95">
              <Video className="w-6 h-6 text-accent-foreground mb-2" />
              <p className="text-sm font-bold text-foreground">Reels</p>
              <p className="text-[10px] text-muted-foreground">Music video shorts</p>
            </button>
            <button onClick={() => navigate('/earnings')} className="rounded-2xl p-4 bg-gradient-to-br from-green-500/10 to-green-500/5 border border-border/50 text-left transition-all active:scale-95">
              <DollarSign className="w-6 h-6 text-green-500 mb-2" />
              <p className="text-sm font-bold text-foreground">Earnings</p>
              <p className="text-[10px] text-muted-foreground">Listen & earn rewards</p>
            </button>
            <button onClick={() => navigate('/artist-portal')} className="rounded-2xl p-4 bg-gradient-to-br from-purple-500/10 to-purple-500/5 border border-border/50 text-left transition-all active:scale-95">
              <Mic2 className="w-6 h-6 text-purple-500 mb-2" />
              <p className="text-sm font-bold text-foreground">Artist Portal</p>
              <p className="text-[10px] text-muted-foreground">Upload & get paid</p>
            </button>
          </div>
        </section>

        <div className="px-4 py-4"><PersonalMixes /></div>
        <div className="px-4 pb-6 flex justify-center"><MusicTunerDialog /></div>
        <BugReportButton />
        <CreatePlaylistModal isOpen={showCreatePlaylist} onClose={() => setShowCreatePlaylist(false)} />
      </div>
    </PullToRefresh>
  );
}
