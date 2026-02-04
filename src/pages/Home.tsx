import { useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Header } from '@/components/Header';
import { MoodChip } from '@/components/MoodChip';
import { SongCard } from '@/components/SongCard';
import { SectionHeader } from '@/components/SectionHeader';
import { PlaylistCard } from '@/components/PlaylistCard';
import { CreatePlaylistModal } from '@/components/CreatePlaylistModal';
import { PullToRefresh } from '@/components/PullToRefresh';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import { usePopularSongs } from '@/hooks/useSongs';
import { usePlaylists } from '@/hooks/usePlaylists';
import { useLikedSongs } from '@/hooks/useLikedSongs';
import { useListeningHistory } from '@/hooks/useListeningHistory';
import { useAuth } from '@/context/AuthContext';
import { usePlayer } from '@/context/PlayerContext';
import { moods } from '@/data/mockData';
import { AlertTriangle, Plus, RefreshCw, Play, Heart, Sparkles, TrendingUp, Flame, Clock, Disc } from 'lucide-react';
import { Song } from '@/types/music';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

// Quick Access Card Component
function QuickAccessCard({ 
  title, 
  subtitle, 
  imageUrl, 
  onClick,
  icon: Icon,
  gradient 
}: { 
  title: string; 
  subtitle: string; 
  imageUrl?: string; 
  onClick: () => void;
  icon?: React.ComponentType<{ className?: string }>;
  gradient?: string;
}) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-3 bg-secondary/50 hover:bg-secondary/80 rounded-xl p-3 transition-all active:scale-[0.98]"
    >
      <div className={cn(
        "w-12 h-12 rounded-lg flex items-center justify-center overflow-hidden flex-shrink-0",
        gradient || "bg-primary/20"
      )}>
        {imageUrl ? (
          <img src={imageUrl} alt={title} className="w-full h-full object-cover" />
        ) : Icon ? (
          <Icon className="w-5 h-5 text-primary-foreground" />
        ) : null}
      </div>
      <div className="flex-1 min-w-0 text-left">
        <p className="text-sm font-medium truncate">{title}</p>
        <p className="text-xs text-muted-foreground truncate">{subtitle}</p>
      </div>
    </button>
  );
}

// Daily Mix Card Component
function DailyMixCard({ 
  title, 
  description, 
  gradient,
  onClick 
}: { 
  title: string; 
  description: string; 
  gradient: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="min-w-[140px] max-w-[140px] group"
    >
      <div className={cn(
        "aspect-square rounded-xl overflow-hidden relative",
        gradient
      )}>
        <div className="absolute inset-0 bg-black/20" />
        <div className="absolute inset-0 flex flex-col items-center justify-center p-3 text-white">
          <Sparkles className="w-8 h-8 mb-2 opacity-80" />
          <p className="text-sm font-bold text-center">{title}</p>
        </div>
        <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="w-12 h-12 rounded-full bg-primary flex items-center justify-center">
            <Play className="w-5 h-5 text-primary-foreground ml-0.5" fill="currentColor" />
          </div>
        </div>
      </div>
      <p className="mt-2 text-xs text-muted-foreground text-center line-clamp-2">{description}</p>
    </button>
  );
}

export default function Home() {
  const [activeMood, setActiveMood] = useState<string | null>(null);
  const [showCreatePlaylist, setShowCreatePlaylist] = useState(false);
  const { data: songs, isLoading, isError, error, refetch, isFetching } = usePopularSongs();
  const { data: playlists, isLoading: playlistsLoading, isError: playlistsIsError, error: playlistsError, refetch: refetchPlaylists } = usePlaylists();
  const { data: likedSongs } = useLikedSongs();
  const { data: history } = useListeningHistory();
  const { user } = useAuth();
  const { playSong, setQueue } = usePlayer();

  // Pull to refresh handler
  const handleRefresh = useCallback(async () => {
    await Promise.all([refetch(), refetchPlaylists()]);
    toast.success('Content refreshed!');
  }, [refetch, refetchPlaylists]);

  const {
    containerRef,
    pullDistance,
    isRefreshing,
    progress,
    shouldTrigger,
  } = usePullToRefresh({ onRefresh: handleRefresh });

  // Convert songs to our Song type
  const quickPicks: Song[] = songs?.slice(0, 6).map(s => ({
    id: s.id,
    title: s.title,
    artist: s.artist,
    album: s.album || 'Single',
    duration: s.duration,
    albumArt: s.albumArt,
    audioUrl: s.audioUrl,
    youtubeId: s.youtubeId,
  })) || [];

  const trendingNow: Song[] = songs?.slice(6, 16).map(s => ({
    id: s.id,
    title: s.title,
    artist: s.artist,
    album: s.album || 'Single',
    duration: s.duration,
    albumArt: s.albumArt,
    audioUrl: s.audioUrl,
    youtubeId: s.youtubeId,
  })) || [];

  const similarRecommendations: Song[] = songs?.slice(16, 26).map(s => ({
    id: s.id,
    title: s.title,
    artist: s.artist,
    album: s.album || 'Single',
    duration: s.duration,
    albumArt: s.albumArt,
    audioUrl: s.audioUrl,
    youtubeId: s.youtubeId,
  })) || [];

  // Convert liked songs
  const recentLiked: Song[] = likedSongs?.slice(0, 6).map(ls => {
    const songData = (ls as any).songs;
    return {
      id: ls.song_id,
      title: songData?.title || 'Unknown',
      artist: songData?.artists?.name || 'Unknown Artist',
      album: songData?.albums?.title || 'Album',
      duration: songData?.duration_seconds 
        ? `${Math.floor(songData.duration_seconds / 60)}:${(songData.duration_seconds % 60).toString().padStart(2, '0')}` 
        : '0:00',
      albumArt: songData?.album_art_url || 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=300&h=300&fit=crop',
      audioUrl: songData?.audio_url || '',
      youtubeId: songData?.youtube_id,
    };
  }).filter(s => s.title !== 'Unknown') || [];

  // Convert history
  const recentlyPlayed: Song[] = history?.slice(0, 6).map(h => {
    const songData = (h as any).songs;
    return {
      id: h.song_id,
      title: songData?.title || 'Unknown',
      artist: songData?.artists?.name || 'Unknown Artist',
      album: songData?.albums?.title || 'Album',
      duration: songData?.duration_seconds 
        ? `${Math.floor(songData.duration_seconds / 60)}:${(songData.duration_seconds % 60).toString().padStart(2, '0')}` 
        : '0:00',
      albumArt: songData?.album_art_url || 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=300&h=300&fit=crop',
      audioUrl: songData?.audio_url || '',
      youtubeId: songData?.youtube_id,
    };
  }).filter(s => s.title !== 'Unknown') || [];

  const handlePlayAll = (songList: Song[]) => {
    if (songList.length > 0) {
      setQueue(songList);
      playSong(songList[0]);
    }
  };

  const dailyMixes = [
    { title: 'Daily Mix 1', description: 'Pop, Dance, Electronic', gradient: 'bg-gradient-to-br from-purple-500 to-pink-500' },
    { title: 'Daily Mix 2', description: 'Rock, Alternative, Indie', gradient: 'bg-gradient-to-br from-orange-500 to-red-500' },
    { title: 'Daily Mix 3', description: 'Hip-Hop, R&B, Soul', gradient: 'bg-gradient-to-br from-green-500 to-teal-500' },
    { title: 'Daily Mix 4', description: 'Chill, Lo-fi, Ambient', gradient: 'bg-gradient-to-br from-blue-500 to-cyan-500' },
    { title: 'Discover Weekly', description: 'New music for you', gradient: 'bg-gradient-to-br from-indigo-500 to-purple-500' },
    { title: 'Release Radar', description: 'New from artists you follow', gradient: 'bg-gradient-to-br from-emerald-500 to-lime-500' },
  ];

  return (
    <PullToRefresh
      ref={containerRef}
      pullDistance={pullDistance}
      isRefreshing={isRefreshing}
      progress={progress}
      shouldTrigger={shouldTrigger}
    >
      <div className="min-h-screen pb-32">
        <Header showSettings />
        
        {/* Mood Chips */}
        <section className="px-4 py-3">
          <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
            <MoodChip
              name="All"
              isActive={activeMood === null}
              onClick={() => setActiveMood(null)}
              isFirst
            />
            {moods.map((mood) => (
              <MoodChip
                key={mood.id}
                name={mood.name}
                isActive={activeMood === mood.id}
                onClick={() => setActiveMood(activeMood === mood.id ? null : mood.id)}
              />
            ))}
          </div>
        </section>

        {/* Quick Access Grid - For logged in users */}
        {user && (recentlyPlayed.length > 0 || recentLiked.length > 0) && (
          <section className="px-4 py-3">
            <div className="grid grid-cols-2 gap-2">
              {likedSongs && likedSongs.length > 0 && (
                <QuickAccessCard
                  title="Liked Songs"
                  subtitle={`${likedSongs.length} songs`}
                  icon={Heart}
                  gradient="bg-gradient-to-br from-primary to-primary/70"
                  onClick={() => handlePlayAll(recentLiked)}
                />
              )}
              {recentlyPlayed.length > 0 && (
                <QuickAccessCard
                  title="Recently Played"
                  subtitle="Continue listening"
                  imageUrl={recentlyPlayed[0]?.albumArt}
                  onClick={() => handlePlayAll(recentlyPlayed)}
                />
              )}
              {playlists && playlists.length > 0 && (
                <>
                  <QuickAccessCard
                    title={playlists[0].name}
                    subtitle="Playlist"
                    imageUrl={playlists[0].cover_url || undefined}
                    onClick={() => window.location.href = `/playlist/${playlists[0].id}`}
                  />
                  {playlists[1] && (
                    <QuickAccessCard
                      title={playlists[1].name}
                      subtitle="Playlist"
                      imageUrl={playlists[1].cover_url || undefined}
                      onClick={() => window.location.href = `/playlist/${playlists[1].id}`}
                    />
                  )}
                </>
              )}
            </div>
          </section>
        )}

        {/* Made For You - Daily Mixes */}
        <section className="py-4">
          <div className="px-4 flex items-center gap-2 mb-3">
            <Sparkles className="w-5 h-5 text-primary" />
            <SectionHeader title="Made for you" />
          </div>
          
          <div className="flex gap-3 overflow-x-auto scrollbar-hide px-4 pb-2">
            {dailyMixes.map((mix, idx) => (
              <div 
                key={mix.title}
                className="animate-fade-in opacity-0"
                style={{ animationDelay: `${idx * 0.05}s` }}
              >
                <DailyMixCard
                  title={mix.title}
                  description={mix.description}
                  gradient={mix.gradient}
                  onClick={() => {
                    if (quickPicks.length > 0) {
                      handlePlayAll(quickPicks);
                      toast.success(`Playing ${mix.title}`);
                    }
                  }}
                />
              </div>
            ))}
          </div>
        </section>

        {/* Trending Now */}
        <section className="py-4">
          <div className="px-4 flex items-center gap-2">
            <Flame className="w-5 h-5 text-orange-500" />
            <SectionHeader title="Trending Now" />
          </div>
          
          {isLoading ? (
            <div className="mt-3 flex gap-3 overflow-x-auto scrollbar-hide px-4">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="min-w-[140px] space-y-2">
                  <Skeleton className="aspect-square w-[140px] rounded-xl" />
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-3 w-16" />
                </div>
              ))}
            </div>
          ) : isError ? (
            <div className="mx-4 mt-3 rounded-xl border border-border bg-secondary/50 p-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 text-primary" />
                <div className="flex-1">
                  <p className="font-medium text-sm">Couldn't load songs</p>
                  <p className="mt-1 text-xs text-muted-foreground">{error?.message || 'Please try again.'}</p>
                  <Button 
                    variant="outline" 
                    size="sm"
                    className="mt-3 rounded-full" 
                    onClick={() => refetch()}
                    disabled={isFetching}
                  >
                    {isFetching ? <RefreshCw className="w-4 h-4 animate-spin mr-2" /> : null}
                    Retry
                  </Button>
                </div>
              </div>
            </div>
          ) : trendingNow.length === 0 ? (
            <div className="mt-3 px-4 text-sm text-muted-foreground">No trending songs found.</div>
          ) : (
            <div className="mt-3 flex gap-3 overflow-x-auto scrollbar-hide px-4">
              {trendingNow.map((song, idx) => (
                <div 
                  key={song.id} 
                  className="min-w-[140px] max-w-[140px] animate-fade-in opacity-0"
                  style={{ animationDelay: `${idx * 0.05}s` }}
                >
                  <SongCard song={song} />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Quick Picks */}
        <section className="py-4">
          <div className="px-4">
            <SectionHeader title="Quick picks" />
          </div>
          
          {!isLoading && quickPicks.length > 0 && (
            <div className="mt-3 px-4 space-y-1">
              {quickPicks.slice(0, 4).map((song, idx) => (
                <div 
                  key={song.id}
                  className="animate-fade-in opacity-0"
                  style={{ animationDelay: `${idx * 0.05}s` }}
                >
                  <SongCard song={song} variant="list" showIndex={idx + 1} />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Your Playlists */}
        {user && (
          <section className="py-4">
            <div className="px-4 flex items-center justify-between mb-3">
              <SectionHeader title="Your playlists" />
              <Button 
                variant="ghost" 
                size="sm" 
                className="gap-1 text-primary hover:text-primary/80 h-8" 
                onClick={() => setShowCreatePlaylist(true)}
              >
                <Plus className="w-4 h-4" />
                New
              </Button>
            </div>

            {playlistsLoading ? (
              <div className="flex gap-3 overflow-x-auto scrollbar-hide px-4">
                {Array.from({ length: 3 }).map((_, idx) => (
                  <div key={idx} className="min-w-[140px] space-y-2">
                    <Skeleton className="aspect-square w-[140px] rounded-xl" />
                    <Skeleton className="h-4 w-20" />
                  </div>
                ))}
              </div>
            ) : playlistsIsError ? (
              <div className="mx-4 rounded-xl border border-border bg-secondary/50 p-4">
                <p className="text-sm text-muted-foreground">{playlistsError?.message || 'Could not load playlists.'}</p>
                <Button variant="outline" size="sm" className="mt-3 rounded-full" onClick={() => refetchPlaylists()}>
                  Retry
                </Button>
              </div>
            ) : playlists && playlists.length > 0 ? (
              <div className="flex gap-3 overflow-x-auto scrollbar-hide px-4">
                {playlists.map((playlist, idx) => (
                  <div 
                    key={playlist.id}
                    className="min-w-[140px] max-w-[140px] animate-fade-in opacity-0"
                    style={{ animationDelay: `${idx * 0.05}s` }}
                  >
                    <PlaylistCard playlist={{
                      id: playlist.id,
                      name: playlist.name,
                      owner: 'You',
                      songCount: 0,
                      coverImages: playlist.cover_url ? [playlist.cover_url] : [],
                    }} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="px-4 text-sm text-muted-foreground">No playlists yet. Create one!</div>
            )}
          </section>
        )}

        {/* Similar to your listening */}
        {similarRecommendations.length > 0 && (
          <section className="py-4">
            <div className="px-4 flex items-center gap-2">
              <Disc className="w-5 h-5 text-primary" />
              <SectionHeader title="Similar to your listening" />
            </div>
            
            <div className="mt-3 flex gap-3 overflow-x-auto scrollbar-hide px-4 pb-4">
              {similarRecommendations.map((song, idx) => (
                <div 
                  key={song.id}
                  className="min-w-[140px] max-w-[140px] animate-fade-in opacity-0"
                  style={{ animationDelay: `${idx * 0.05}s` }}
                >
                  <SongCard song={song} />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Recently Played - For logged in users */}
        {user && recentlyPlayed.length > 0 && (
          <section className="py-4">
            <div className="px-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-blue-500" />
                <SectionHeader title="Jump back in" />
              </div>
              <Link to="/library/history" className="text-sm text-primary font-medium">
                See all
              </Link>
            </div>
            
            <div className="mt-3 px-4 space-y-1">
              {recentlyPlayed.slice(0, 4).map((song, idx) => (
                <div 
                  key={`${song.id}-${idx}`}
                  className="animate-fade-in opacity-0"
                  style={{ animationDelay: `${idx * 0.05}s` }}
                >
                  <SongCard song={song} variant="list" />
                </div>
              ))}
            </div>
          </section>
        )}

        <CreatePlaylistModal isOpen={showCreatePlaylist} onClose={() => setShowCreatePlaylist(false)} />
      </div>
    </PullToRefresh>
  );
}
