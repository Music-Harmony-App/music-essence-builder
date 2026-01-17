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
import { Download, History, Heart, ListMusic, Music, Plus, LogIn, AlertTriangle } from 'lucide-react';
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
    { icon: Heart, label: 'Liked songs', count: likedSongs?.length || 0, path: '/library/liked' },
    { icon: History, label: 'History', count: history?.length || 0, path: '/library/history' },
    { icon: ListMusic, label: 'Playlists', count: playlists?.length || 0, path: '/library' },
    { icon: Download, label: 'Downloads', count: 0, path: '/library' },
  ];

  const tabs = [
    { id: 'all', label: 'All' },
    { id: 'liked', label: 'Liked' },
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
      <div className="min-h-screen pb-32">
        <Header />
        <div className="flex flex-col items-center justify-center px-4 py-20 text-center">
          <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center mb-4">
            <Music className="w-8 h-8 text-muted-foreground" />
          </div>
          <h2 className="text-xl font-bold mb-2">Your Library</h2>
          <p className="text-sm text-muted-foreground mb-6 max-w-xs">
            Sign in to see your playlists, liked songs, and listening history.
          </p>
          <Button onClick={() => navigate('/auth')} className="gap-2 rounded-full">
            <LogIn className="w-4 h-4" />
            Sign In
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-32">
      <Header />

      {/* Tabs */}
      <section className="px-4 py-3">
        <div className="flex gap-2 overflow-x-auto scrollbar-hide">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "chip whitespace-nowrap flex-shrink-0",
                activeTab === tab.id ? "chip-filled" : "chip-outlined"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </section>

      {hasError ? (
        <div className="px-4 py-8">
          <div className="rounded-xl border border-border bg-secondary/50 p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 text-primary" />
              <div className="flex-1">
                <p className="font-medium text-sm">Couldn't load your library</p>
                <p className="mt-1 text-xs text-muted-foreground">{errorMessage}</p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3 rounded-full"
                  onClick={() => {
                    refetchPlaylists();
                    refetchLiked();
                    refetchHistory();
                  }}
                >
                  Retry
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : isLoading ? (
        <div className="px-4 py-4 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="rounded-xl bg-secondary/50 p-4">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-10 w-10 rounded-xl" />
                  <div className="flex-1">
                    <Skeleton className="h-4 w-20" />
                    <Skeleton className="mt-1 h-3 w-12" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <>
          {/* Library Grid */}
          <section className="px-4 py-3">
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
                      "transition-colors hover:bg-secondary",
                      "animate-fade-in opacity-0"
                    )}
                    style={{ animationDelay: `${idx * 0.05}s` }}
                  >
                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                      <Icon className="w-5 h-5 text-primary" />
                    </div>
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
            
            {playlists && playlists.length > 0 ? (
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
              <div className="text-center py-8 mx-4">
                <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center mx-auto mb-3">
                  <ListMusic className="w-6 h-6 text-muted-foreground" />
                </div>
                <p className="text-sm text-muted-foreground">No playlists yet</p>
              </div>
            )}
          </section>

          {/* Recently Played */}
          {recentlyPlayed.length > 0 && (
            <section className="px-4 py-4">
              <SectionHeader title="Recently played" />
              
              <div className="mt-3 space-y-1">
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
