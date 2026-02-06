import { useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Header } from '@/components/Header';
import { MoodChipSection } from '@/components/MoodChipSection';
import { QuickPickCard } from '@/components/QuickPickCard';
import { DailyMixCard, mixGradients } from '@/components/DailyMixCard';
import { SongRow } from '@/components/SongRow';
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
import { 
  QuickPickSkeleton, 
  SongCardSkeleton, 
  DailyMixSkeleton,
  SongRowSkeleton,
  PlaylistCardSkeleton,
} from '@/components/SkeletonLoaders';
import { 
  AlertTriangle, 
  Plus, 
  RefreshCw, 
  Play, 
  Heart, 
  Flame, 
  Clock,
  Music,
  ChevronRight,
} from 'lucide-react';
import { Song } from '@/types/music';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

// Section Header Component
function SectionHeader({ 
  title, 
  icon, 
  actionLabel, 
  onAction,
  className 
}: { 
  title: string; 
  icon?: React.ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center justify-between", className)}>
      <div className="flex items-center gap-2">
        {icon}
        <h2 className="section-header">{title}</h2>
      </div>
      {actionLabel && onAction && (
        <button 
          onClick={onAction}
          className="text-sm font-medium text-primary flex items-center gap-1 hover:underline"
        >
          {actionLabel}
          <ChevronRight className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}

// Quick Access Card for Library shortcuts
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
      className="quick-pick-card w-full group transition-all duration-200"
    >
      <div className={cn(
        "w-14 h-14 flex items-center justify-center overflow-hidden flex-shrink-0",
        gradient || "bg-muted"
      )}>
        {imageUrl ? (
          <img src={imageUrl} alt={title} className="w-full h-full object-cover" />
        ) : Icon ? (
          <Icon className="w-6 h-6 text-primary-foreground" />
        ) : null}
      </div>
      <div className="flex-1 min-w-0 px-3 py-2 text-left">
        <p className="text-sm font-semibold truncate">{title}</p>
        <p className="text-xs text-muted-foreground truncate">{subtitle}</p>
      </div>
    </button>
  );
}

// Horizontal scroll song card
function HorizontalSongCard({ song, onClick }: { song: Song; onClick: () => void }) {
  const { currentSong, isPlaying } = usePlayer();
  const isCurrentSong = currentSong?.id === song.id;
  
  return (
    <button
      onClick={onClick}
      className="min-w-[140px] max-w-[140px] group text-left"
    >
      <div className="relative aspect-square rounded-lg overflow-hidden mb-2">
        <img
          src={song.albumArt || 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=140&h=140&fit=crop'}
          alt={song.title}
          className="w-full h-full object-cover"
        />
        <div className={cn(
          "absolute inset-0 bg-black/40 flex items-center justify-center transition-opacity",
          isCurrentSong && isPlaying ? "opacity-100" : "opacity-0 group-hover:opacity-100"
        )}>
          {isCurrentSong && isPlaying ? (
            <div className="flex items-end gap-0.5 h-5">
              <div className="w-1 bg-primary animate-equalizer" style={{ animationDelay: '0ms' }} />
              <div className="w-1 bg-primary animate-equalizer" style={{ animationDelay: '150ms' }} />
              <div className="w-1 bg-primary animate-equalizer" style={{ animationDelay: '300ms' }} />
            </div>
          ) : (
            <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center">
              <Play className="w-4 h-4 text-primary-foreground ml-0.5" fill="currentColor" />
            </div>
          )}
        </div>
      </div>
      <p className={cn(
        "text-sm font-semibold truncate-2 leading-tight",
        isCurrentSong ? "text-primary" : "text-foreground"
      )}>
        {song.title}
      </p>
      <p className="text-xs text-muted-foreground truncate mt-0.5">
        {song.artist}
      </p>
    </button>
  );
}

export default function Home() {
  const [activeMood, setActiveMood] = useState<string | null>(null);
  const [showCreatePlaylist, setShowCreatePlaylist] = useState(false);
  const { data: songs, isLoading, isError, error, refetch, isFetching } = usePopularSongs();
  const { data: playlists, isLoading: playlistsLoading, refetch: refetchPlaylists } = usePlaylists();
  const { data: likedSongs } = useLikedSongs();
  const { data: history } = useListeningHistory();
  const { user } = useAuth();
  const { playSong, setQueue } = usePlayer();

  // Pull to refresh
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

  // Convert songs to Song type
  const convertSong = (s: any): Song => ({
    id: s.id,
    title: s.title,
    artist: s.artist,
    album: s.album || 'Single',
    duration: s.duration,
    albumArt: s.albumArt,
    audioUrl: s.audioUrl,
    youtubeId: s.youtubeId,
  });

  const quickPicks: Song[] = songs?.slice(0, 6).map(convertSong) || [];
  const trendingNow: Song[] = songs?.slice(6, 16).map(convertSong) || [];
  const quickPicksList: Song[] = songs?.slice(16, 20).map(convertSong) || [];
  const moreRecommendations: Song[] = songs?.slice(20, 30).map(convertSong) || [];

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
  const recentlyPlayed: Song[] = history?.slice(0, 10).map(h => {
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
    { title: 'Daily Mix 1', description: 'Pop, Dance, Electronic', gradient: mixGradients[0] },
    { title: 'Daily Mix 2', description: 'Rock, Alternative, Indie', gradient: mixGradients[1] },
    { title: 'Daily Mix 3', description: 'Hip-Hop, R&B, Soul', gradient: mixGradients[2] },
    { title: 'Daily Mix 4', description: 'Chill, Lo-fi, Ambient', gradient: mixGradients[3] },
    { title: 'Discover Weekly', description: 'New music for you', gradient: mixGradients[4] },
    { title: 'Release Radar', description: 'Fresh releases', gradient: mixGradients[5] },
  ];

  return (
    <PullToRefresh
      ref={containerRef}
      pullDistance={pullDistance}
      isRefreshing={isRefreshing}
      progress={progress}
      shouldTrigger={shouldTrigger}
    >
      <div className="min-h-screen mini-player-safe">
        <Header showSettings showCast />
        
        {/* Mood Filter Chips */}
        <section className="py-3">
          <MoodChipSection 
            activeMood={activeMood} 
            onMoodChange={setActiveMood} 
          />
        </section>

        {/* Quick Access Grid - For logged in users */}
        {user && (recentlyPlayed.length > 0 || recentLiked.length > 0) && (
          <section className="px-4 pb-4">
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
                  subtitle="Jump back in"
                  imageUrl={recentlyPlayed[0]?.albumArt}
                  onClick={() => handlePlayAll(recentlyPlayed)}
                />
              )}
              {playlists && playlists.length > 0 && (
                <>
                  {playlists.slice(0, 2).map(playlist => (
                    <QuickAccessCard
                      key={playlist.id}
                      title={playlist.name}
                      subtitle="Playlist"
                      imageUrl={playlist.cover_url || undefined}
                      onClick={() => window.location.href = `/playlist/${playlist.id}`}
                    />
                  ))}
                </>
              )}
            </div>
          </section>
        )}

        {/* Quick Picks Grid - 2 column */}
        {isLoading ? (
          <section className="px-4 pb-6">
            <div className="grid grid-cols-2 gap-2">
              {Array.from({ length: 6 }).map((_, idx) => (
                <QuickPickSkeleton key={idx} />
              ))}
            </div>
          </section>
        ) : quickPicks.length > 0 && (
          <section className="px-4 pb-6">
            <div className="grid grid-cols-2 gap-2">
              {quickPicks.map((song, idx) => (
                <div
                  key={song.id}
                  className="animate-fade-in opacity-0"
                  style={{ animationDelay: `${idx * 0.05}s` }}
                >
                  <QuickPickCard song={song} />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Mixed for You - Daily Mixes */}
        <section className="py-4">
          <SectionHeader 
            title="Mixed for you" 
            className="px-4 mb-3"
          />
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

        {/* Listen Again / Recently Played */}
        {recentlyPlayed.length > 0 && (
          <section className="py-4">
            <SectionHeader 
              title="Listen again"
              icon={<Clock className="w-5 h-5 text-primary" />}
              actionLabel="Play all"
              onAction={() => handlePlayAll(recentlyPlayed)}
              className="px-4 mb-3"
            />
            <div className="flex gap-3 overflow-x-auto scrollbar-hide px-4 pb-2">
              {recentlyPlayed.map((song, idx) => (
                <div 
                  key={`${song.id}-${idx}`}
                  className="animate-fade-in opacity-0"
                  style={{ animationDelay: `${idx * 0.05}s` }}
                >
                  <HorizontalSongCard 
                    song={song} 
                    onClick={() => playSong(song)} 
                  />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Trending Now */}
        <section className="py-4">
          <SectionHeader 
            title="Trending" 
            icon={<Flame className="w-5 h-5 text-orange-500" />}
            actionLabel="Play all"
            onAction={() => handlePlayAll(trendingNow)}
            className="px-4 mb-3"
          />
          
          {isLoading ? (
            <div className="flex gap-3 overflow-x-auto scrollbar-hide px-4">
              {Array.from({ length: 4 }).map((_, idx) => (
                <SongCardSkeleton key={idx} />
              ))}
            </div>
          ) : isError ? (
            <div className="mx-4 rounded-xl border border-border bg-surface-container p-4">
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
                    {isFetching && <RefreshCw className="w-4 h-4 animate-spin mr-2" />}
                    Retry
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex gap-3 overflow-x-auto scrollbar-hide px-4 pb-2">
              {trendingNow.map((song, idx) => (
                <div 
                  key={song.id}
                  className="animate-fade-in opacity-0"
                  style={{ animationDelay: `${idx * 0.05}s` }}
                >
                  <HorizontalSongCard 
                    song={song} 
                    onClick={() => playSong(song)} 
                  />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Quick Picks - List View */}
        {quickPicksList.length > 0 && (
          <section className="py-4">
            <SectionHeader 
              title="Quick picks" 
              actionLabel="Play all"
              onAction={() => handlePlayAll(quickPicksList)}
              className="px-4 mb-2"
            />
            <div className="px-2">
              {quickPicksList.map((song, idx) => (
                <div 
                  key={song.id}
                  className="animate-fade-in opacity-0"
                  style={{ animationDelay: `${idx * 0.05}s` }}
                >
                  <SongRow song={song} index={idx + 1} showIndex />
                </div>
              ))}
            </div>
          </section>
        )}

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
                  <PlaylistCardSkeleton key={idx} />
                ))}
              </div>
            ) : playlists && playlists.length > 0 ? (
              <div className="flex gap-3 overflow-x-auto scrollbar-hide px-4 pb-2">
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
              <div className="text-center py-8 mx-4">
                <div className="w-12 h-12 rounded-full bg-surface-container flex items-center justify-center mx-auto mb-3">
                  <Music className="w-6 h-6 text-muted-foreground" />
                </div>
                <p className="text-sm text-muted-foreground">No playlists yet</p>
                <Button 
                  size="sm" 
                  className="mt-3 rounded-full gap-2" 
                  onClick={() => setShowCreatePlaylist(true)}
                >
                  <Plus className="w-4 h-4" />
                  Create playlist
                </Button>
              </div>
            )}
          </section>
        )}

        {/* More Recommendations */}
        {moreRecommendations.length > 0 && (
          <section className="py-4">
            <SectionHeader 
              title="Recommended for you" 
              className="px-4 mb-3"
            />
            <div className="flex gap-3 overflow-x-auto scrollbar-hide px-4 pb-4">
              {moreRecommendations.map((song, idx) => (
                <div 
                  key={song.id}
                  className="animate-fade-in opacity-0"
                  style={{ animationDelay: `${idx * 0.05}s` }}
                >
                  <HorizontalSongCard 
                    song={song} 
                    onClick={() => playSong(song)} 
                  />
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      <CreatePlaylistModal isOpen={showCreatePlaylist} onClose={() => setShowCreatePlaylist(false)} />
    </PullToRefresh>
  );
}
