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
  const [activeTab, setActiveTab] = useState('all');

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

  const tabs = [
    { id: 'all', label: 'All' },
    { id: 'liked', label: 'Liked Songs' },
    { id: 'playlists', label: 'Playlists' },
    { id: 'downloads', label: 'Downloads' },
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
      <div className="min-h-screen pb-40">
        <Header />
        <div className="flex flex-col items-center justify-center px-4 py-20 text-center">
          <div className="w-20 h-20 rounded-full bg-secondary/50 flex items-center justify-center mb-6">
            <Music className="w-10 h-10 text-muted-foreground" />
          </div>
          <h2 className="text-2xl font-bold mb-2">Your Library</h2>
          <p className="text-muted-foreground mb-6 max-w-xs">
            Sign in to see your playlists, liked songs, and listening history.
          </p>
          <Button onClick={() => navigate('/auth')} className="gap-2 rounded-full px-6 glow-sm">
            <LogIn className="w-4 h-4" />
            Sign In
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-40">
      <Header />

      {/* Tabs */}
      <section className="px-4 py-2">
        <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-2">
          {tabs.map((tab, idx) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "px-5 py-2.5 rounded-full text-sm font-medium whitespace-nowrap transition-all duration-300",
                activeTab === tab.id 
                  ? "bg-primary text-primary-foreground glow-sm" 
                  : idx === 0 && activeTab === 'all'
                    ? "bg-primary text-primary-foreground glow-sm"
                    : "bg-secondary/60 text-secondary-foreground border border-border/30 hover:bg-secondary"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </section>

      {hasError ? (
        <div className="px-4 py-10">
          <div className="rounded-2xl border border-border/40 bg-secondary/30 p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 text-primary" />
              <div className="flex-1">
                <p className="font-medium">We couldn't load your library</p>
                <p className="mt-1 text-sm text-muted-foreground">{errorMessage}</p>
                <div className="mt-4 flex gap-2">
                  <Button
                    variant="outline"
                    className="rounded-full"
                    onClick={() => {
                      refetchPlaylists();
                      refetchLiked();
                      refetchHistory();
                    }}
                  >
                    Retry
                  </Button>
                  <Button className="rounded-full" onClick={() => navigate('/auth')}>Re-authenticate</Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : isLoading ? (
        <div className="px-4 py-4 space-y-6">
          <section className="grid grid-cols-2 gap-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="rounded-2xl border border-border/30 bg-secondary/50 p-4">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-10 w-10 rounded-xl" />
                  <div className="flex-1">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="mt-2 h-3 w-16" />
                  </div>
                </div>
              </div>
            ))}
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
                      "flex items-center gap-4 p-4 rounded-2xl",
                      "bg-secondary/40 border border-border/20",
                      "transition-all duration-300 hover:bg-secondary/60 hover:border-primary/20",
                      "animate-fade-in opacity-0"
                    )}
                    style={{ animationDelay: `${idx * 0.05}s` }}
                  >
                    <div className="w-10 h-10 rounded-xl bg-primary/15 flex items-center justify-center">
                      <Icon className="w-5 h-5 text-primary" strokeWidth={1.5} />
                    </div>
                    <div className="text-left">
                      <p className="text-sm font-semibold text-foreground">{item.label}</p>
                      <p className="text-xs text-muted-foreground">{item.count} items</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* Your Playlists */}
          <section className="py-4">
            <div className="px-4 flex items-center justify-between mb-4">
              <SectionHeader title="Your playlists" />
              <Button 
                variant="ghost" 
                size="sm" 
                className="gap-1 text-primary hover:text-primary/80" 
                onClick={() => setShowCreatePlaylist(true)}
              >
                <Plus className="w-4 h-4" />
                New
              </Button>
            </div>
            
            {playlists && playlists.length > 0 ? (
              <div className="flex gap-4 overflow-x-auto scrollbar-hide px-4 pb-2">
                {playlists.map((playlist, idx) => (
                  <div 
                    key={playlist.id}
                    className="min-w-[160px] animate-fade-in opacity-0"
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
                <div className="w-16 h-16 rounded-full bg-secondary/50 flex items-center justify-center mx-auto mb-3">
                  <ListMusic className="w-8 h-8 text-muted-foreground" />
                </div>
                <p className="text-muted-foreground">No playlists yet</p>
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