import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Header } from '@/components/Header';
import { PlaylistCard } from '@/components/PlaylistCard';
import { SongCard } from '@/components/SongCard';
import { SectionHeader } from '@/components/SectionHeader';
import { CreatePlaylistModal } from '@/components/CreatePlaylistModal';
import { usePlaylists } from '@/hooks/usePlaylists';
import { useLikedSongs } from '@/hooks/useLikedSongs';
import { useListeningHistory } from '@/hooks/useListeningHistory';
import { useAuth } from '@/context/AuthContext';
import { Download, History, Heart, ListMusic, Podcast, Music, Plus, LogIn, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Song } from '@/types/music';

export default function Library() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [showCreatePlaylist, setShowCreatePlaylist] = useState(false);

  const {
    data: playlists,
    isLoading: playlistsLoading,
    isError: playlistsIsError,
    error: playlistsError,
    refetch: refetchPlaylists,
  } = usePlaylists();

  const {
    data: likedSongs,
    isLoading: likedLoading,
    isError: likedIsError,
    error: likedError,
    refetch: refetchLiked,
  } = useLikedSongs();

  const {
    data: history,
    isLoading: historyLoading,
    isError: historyIsError,
    error: historyError,
    refetch: refetchHistory,
  } = useListeningHistory();

  const isLoading = playlistsLoading || likedLoading || historyLoading;
  const hasError = playlistsIsError || likedIsError || historyIsError;
  const errorMessage = (playlistsError || likedError || historyError)?.message || 'Failed to load your library data.';

  const libraryItems = [
    { icon: History, label: 'History', count: history?.length || 0, path: '/library/history' },
    { icon: Download, label: 'Downloads', count: 0, path: '/library' },
    { icon: Heart, label: 'Liked songs', count: likedSongs?.length || 0, path: '/library/liked' },
    { icon: ListMusic, label: 'Playlists', count: playlists?.length || 0, path: '/library' },
    { icon: Podcast, label: 'Podcasts', count: 0, path: '/library' },
    { icon: Music, label: 'Albums', count: 0, path: '/library' },
  ];

  // Convert history items to displayable songs
  const recentlyPlayed: Song[] = history?.slice(0, 4).map(h => ({
    id: h.song_id,
    title: (h as any).songs?.title || 'Unknown',
    artist: (h as any).songs?.artists?.name || 'Unknown Artist',
    album: 'Album',
    duration: '0:00',
    albumArt: (h as any).songs?.album_art_url || 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=300&h=300&fit=crop',
    audioUrl: (h as any).songs?.audio_url || '',
  })).filter(s => s.title !== 'Unknown') || [];

  if (!user) {
    return (
      <div className="min-h-screen pb-36">
        <Header />
        <div className="flex flex-col items-center justify-center px-4 py-20 text-center">
          <Music className="w-16 h-16 text-muted-foreground mb-4" />
          <h2 className="text-xl font-bold mb-2">Your Library</h2>
          <p className="text-muted-foreground mb-6">
            Sign in to see your playlists, liked songs, and listening history.
          </p>
          <Button onClick={() => navigate('/auth')} className="gap-2">
            <LogIn className="w-4 h-4" />
            Sign In
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-36">
      <Header />

      {hasError ? (
        <div className="px-4 py-10">
          <div className="rounded-xl border border-border/40 bg-secondary/30 p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 text-primary" />
              <div className="flex-1">
                <p className="font-medium">We couldn’t load your library</p>
                <p className="mt-1 text-sm text-muted-foreground">{errorMessage}</p>
                <div className="mt-4 flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => {
                      refetchPlaylists();
                      refetchLiked();
                      refetchHistory();
                    }}
                  >
                    Retry
                  </Button>
                  <Button onClick={() => navigate('/auth')}>Re-authenticate</Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : isLoading ? (
        <div className="px-4 py-4 space-y-6">
          <section className="grid grid-cols-2 gap-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="rounded-xl border border-border/30 bg-secondary/50 p-4">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-6 w-6 rounded-md" />
                  <div className="flex-1">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="mt-2 h-3 w-16" />
                  </div>
                </div>
              </div>
            ))}
          </section>

          <section>
            <Skeleton className="h-5 w-32" />
            <div className="mt-4 grid grid-cols-2 gap-4">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="space-y-2">
                  <Skeleton className="aspect-square w-full rounded-2xl" />
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-3 w-16" />
                </div>
              ))}
            </div>
          </section>
        </div>
      ) : (
        <>
          {/* Library Grid */}
          <section className="px-4 py-4">
            <div className="grid grid-cols-2 gap-3">
              {libraryItems.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <Link
                    to={item.path}
                    key={item.label}
                    className={cn(
                      "flex items-center gap-3 p-4 rounded-xl",
                      "bg-secondary/50 border border-border/30",
                      "transition-all duration-200 hover:bg-secondary",
                      "animate-fade-in opacity-0"
                    )}
                    style={{ animationDelay: `${idx * 0.05}s` }}
                  >
                    <Icon className="w-6 h-6 text-primary" strokeWidth={1.5} />
                    <div className="text-left">
                      <p className="text-sm font-medium text-foreground">{item.label}</p>
                      <p className="text-xs text-muted-foreground">{item.count} items</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* Your Playlists */}
          <section className="px-4 py-4">
            <div className="flex items-center justify-between mb-4">
              <SectionHeader title="Your playlists" />
              <Button variant="ghost" size="sm" className="gap-1" onClick={() => setShowCreatePlaylist(true)}>
                <Plus className="w-4 h-4" />
                New
              </Button>
            </div>
            
            {playlists && playlists.length > 0 ? (
              <div className="grid grid-cols-2 gap-4">
                {playlists.map((playlist, idx) => (
                  <div 
                    key={playlist.id}
                    className="animate-fade-in opacity-0"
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
              <div className="text-center py-8 text-muted-foreground">
                <ListMusic className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>No playlists yet</p>
              </div>
            )}
          </section>

          {/* Recently Played */}
          {recentlyPlayed.length > 0 && (
            <section className="px-4 py-4">
              <SectionHeader title="Recently played" />
              
              <div className="mt-4 space-y-1">
                {recentlyPlayed.map((song, idx) => (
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
        </>
      )}
    </div>
  );
}
