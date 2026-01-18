import { useState, useCallback } from 'react';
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
import { useAuth } from '@/context/AuthContext';
import { moods } from '@/data/mockData';
import { AlertTriangle, Plus, RefreshCw } from 'lucide-react';
import { Song } from '@/types/music';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';

export default function Home() {
  const [activeMood, setActiveMood] = useState<string | null>(null);
  const [showCreatePlaylist, setShowCreatePlaylist] = useState(false);
  const { data: songs, isLoading, isError, error, refetch, isFetching } = usePopularSongs();
  const { data: playlists, isLoading: playlistsLoading, isError: playlistsIsError, error: playlistsError, refetch: refetchPlaylists } = usePlaylists();
  const { user } = useAuth();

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
  })) || [];

  const forgottenFavorites: Song[] = songs?.slice(6, 12).map(s => ({
    id: s.id,
    title: s.title,
    artist: s.artist,
    album: s.album || 'Single',
    duration: s.duration,
    albumArt: s.albumArt,
    audioUrl: s.audioUrl,
  })) || [];

  const similarRecommendations: Song[] = songs?.slice(12, 18).map(s => ({
    id: s.id,
    title: s.title,
    artist: s.artist,
    album: s.album || 'Single',
    duration: s.duration,
    albumArt: s.albumArt,
    audioUrl: s.audioUrl,
  })) || [];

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

        {/* Quick Picks - Horizontal Grid */}
        <section className="py-4">
          <div className="px-4">
            <SectionHeader
              title="Quick picks"
            />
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
          ) : quickPicks.length === 0 ? (
            <div className="mt-3 px-4 text-sm text-muted-foreground">No songs found.</div>
          ) : (
            <div className="mt-3 flex gap-3 overflow-x-auto scrollbar-hide px-4">
              {quickPicks.map((song, idx) => (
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

        {/* Forgotten Favorites - List View */}
        <section className="px-4 py-4">
          <SectionHeader
            title="Forgotten favorites"
          />
          
          {isLoading ? (
            <div className="mt-3 space-y-2">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="flex items-center gap-3 p-3">
                  <Skeleton className="h-12 w-12 rounded-lg" />
                  <div className="flex-1">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="mt-2 h-3 w-20" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-3 space-y-1">
              {forgottenFavorites.slice(0, 4).map((song, idx) => (
                <div 
                  key={song.id}
                  className="animate-fade-in opacity-0"
                  style={{ animationDelay: `${idx * 0.05}s` }}
                >
                  <SongCard song={song} variant="list" />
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
        <section className="py-4">
          <div className="px-4">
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

        <CreatePlaylistModal isOpen={showCreatePlaylist} onClose={() => setShowCreatePlaylist(false)} />
      </div>
    </PullToRefresh>
  );
}
