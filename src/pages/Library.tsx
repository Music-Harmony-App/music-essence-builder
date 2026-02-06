import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Header } from '@/components/Header';
import { PlaylistCard } from '@/components/PlaylistCard';
import { SongRow } from '@/components/SongRow';
import { CreatePlaylistModal } from '@/components/CreatePlaylistModal';
import { PendingInvites } from '@/components/PendingInvites';
import { usePlaylists } from '@/hooks/usePlaylists';
import { useLikedSongs } from '@/hooks/useLikedSongs';
import { useListeningHistory } from '@/hooks/useListeningHistory';
import { useCollaborativePlaylists } from '@/hooks/usePlaylistCollaborators';
import { useAuth } from '@/context/AuthContext';
import { usePlayer } from '@/context/PlayerContext';
import { 
  LibraryCardSkeleton,
  PlaylistCardSkeleton,
  SongRowSkeleton,
} from '@/components/SkeletonLoaders';
import { 
  Download, 
  History, 
  Heart, 
  ListMusic, 
  Music, 
  Plus, 
  LogIn, 
  AlertTriangle, 
  Play, 
  Users,
  Grid3X3,
  List,
  ChevronRight,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Song } from '@/types/music';

export default function Library() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { playSong, setQueue } = usePlayer();
  const [showCreatePlaylist, setShowCreatePlaylist] = useState(false);
  const [activeFilter, setActiveFilter] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');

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
    refetch: refetchLiked,
  } = useLikedSongs();

  const {
    data: history,
    isLoading: historyLoading,
    refetch: refetchHistory,
  } = useListeningHistory();

  const { data: collaborativePlaylists = [] } = useCollaborativePlaylists();

  const isLoading = playlistsLoading || likedLoading || historyLoading;

  const filters = [
    { id: 'playlists', label: 'Playlists' },
    { id: 'songs', label: 'Songs' },
    { id: 'albums', label: 'Albums' },
    { id: 'artists', label: 'Artists' },
    { id: 'downloads', label: 'Downloads' },
  ];

  // Convert liked songs
  const likedSongsList: Song[] = likedSongs?.map(ls => {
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
    };
  }).filter(s => s.title !== 'Unknown') || [];

  const handlePlayAllLiked = () => {
    if (likedSongsList.length > 0) {
      setQueue(likedSongsList);
      playSong(likedSongsList[0]);
    }
  };

  // Not logged in state
  if (!user) {
    return (
      <div className="min-h-screen mini-player-safe">
        <Header title="Library" />
        <div className="flex flex-col items-center justify-center px-4 py-20 text-center">
          <div className="w-20 h-20 rounded-full bg-surface-container flex items-center justify-center mb-4">
            <Music className="w-10 h-10 text-muted-foreground" />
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
    <div className="min-h-screen mini-player-safe">
      <Header title="Library" showSettings />

      {/* Filter Chips */}
      <section className="px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex gap-2 overflow-x-auto scrollbar-hide flex-1">
            {filters.map((filter) => (
              <button
                key={filter.id}
                onClick={() => setActiveFilter(activeFilter === filter.id ? null : filter.id)}
                className={cn(
                  "chip whitespace-nowrap flex-shrink-0",
                  activeFilter === filter.id ? "chip-filled" : "chip-outlined"
                )}
              >
                {filter.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1 ml-2">
            <button
              onClick={() => setViewMode('list')}
              className={cn("icon-button w-9 h-9", viewMode === 'list' && "text-primary")}
            >
              <List className="w-5 h-5" />
            </button>
            <button
              onClick={() => setViewMode('grid')}
              className={cn("icon-button w-9 h-9", viewMode === 'grid' && "text-primary")}
            >
              <Grid3X3 className="w-5 h-5" />
            </button>
          </div>
        </div>
      </section>

      {isLoading ? (
        <div className="px-4 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            {Array.from({ length: 4 }).map((_, idx) => (
              <LibraryCardSkeleton key={idx} />
            ))}
          </div>
        </div>
      ) : (
        <>
          {/* Liked Songs Card */}
          <section className="px-4 py-2">
            <Link
              to="/library/liked"
              className="flex items-center gap-4 p-4 rounded-xl bg-gradient-to-r from-primary/20 to-primary/5 border border-primary/20"
            >
              <div className="w-14 h-14 rounded-lg bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center">
                <Heart className="w-7 h-7 text-primary-foreground" fill="currentColor" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-semibold">Liked Songs</h3>
                <p className="text-sm text-muted-foreground">{likedSongs?.length || 0} songs</p>
              </div>
              {likedSongsList.length > 0 && (
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    handlePlayAllLiked();
                  }}
                  className="icon-button-filled w-12 h-12"
                >
                  <Play className="w-5 h-5 ml-0.5" fill="currentColor" />
                </button>
              )}
            </Link>
          </section>

          {/* Library Items Grid */}
          <section className="px-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <Link
                to="/library/history"
                className="flex items-center gap-3 p-3 rounded-xl bg-surface-container"
              >
                <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
                  <History className="w-5 h-5 text-blue-500" />
                </div>
                <div className="text-left min-w-0">
                  <p className="text-sm font-medium truncate">History</p>
                  <p className="text-xs text-muted-foreground">{history?.length || 0} plays</p>
                </div>
              </Link>
              
              <button
                onClick={() => setShowCreatePlaylist(true)}
                className="flex items-center gap-3 p-3 rounded-xl bg-surface-container text-left"
              >
                <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center">
                  <Plus className="w-5 h-5 text-green-500" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">New Playlist</p>
                  <p className="text-xs text-muted-foreground">Create</p>
                </div>
              </button>
              
              <div className="flex items-center gap-3 p-3 rounded-xl bg-surface-container opacity-50">
                <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center">
                  <Download className="w-5 h-5 text-purple-500" />
                </div>
                <div className="text-left min-w-0">
                  <p className="text-sm font-medium truncate">Downloads</p>
                  <p className="text-xs text-muted-foreground">0 songs</p>
                </div>
              </div>
              
              <div className="flex items-center gap-3 p-3 rounded-xl bg-surface-container">
                <div className="w-10 h-10 rounded-lg bg-orange-500/20 flex items-center justify-center">
                  <ListMusic className="w-5 h-5 text-orange-500" />
                </div>
                <div className="text-left min-w-0">
                  <p className="text-sm font-medium truncate">Playlists</p>
                  <p className="text-xs text-muted-foreground">{playlists?.length || 0} playlists</p>
                </div>
              </div>
            </div>
          </section>

          {/* Pending Invites */}
          <section className="px-4 py-2">
            <PendingInvites />
          </section>

          {/* Your Playlists */}
          <section className="py-4">
            <div className="px-4 flex items-center justify-between mb-3">
              <h2 className="section-header">Your playlists</h2>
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
              viewMode === 'grid' ? (
                <div className="grid grid-cols-2 gap-3 px-4">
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
              )
            ) : (
              <div className="text-center py-8 mx-4">
                <div className="w-12 h-12 rounded-full bg-surface-container flex items-center justify-center mx-auto mb-3">
                  <ListMusic className="w-6 h-6 text-muted-foreground" />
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

          {/* Collaborative Playlists */}
          {collaborativePlaylists.length > 0 && (
            <section className="py-4">
              <div className="px-4 flex items-center gap-2 mb-3">
                <Users className="w-4 h-4 text-primary" />
                <h2 className="section-header">Shared with you</h2>
              </div>
              
              <div className="flex gap-3 overflow-x-auto scrollbar-hide px-4 pb-2">
                {collaborativePlaylists.map((collab: any, idx: number) => (
                  <div 
                    key={collab.id}
                    className="min-w-[140px] max-w-[140px] animate-fade-in opacity-0"
                    style={{ animationDelay: `${idx * 0.05}s` }}
                  >
                    <PlaylistCard playlist={{
                      id: collab.playlist?.id,
                      name: collab.playlist?.name || 'Playlist',
                      owner: collab.playlist?.owner?.username || 'Friend',
                      songCount: 0,
                      coverImages: collab.playlist?.cover_url ? [collab.playlist.cover_url] : [],
                    }} />
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Recently Played */}
          {recentlyPlayed.length > 0 && (
            <section className="py-4">
              <div className="px-4 flex items-center justify-between mb-3">
                <h2 className="section-header">Recently played</h2>
                <Link 
                  to="/library/history" 
                  className="text-sm text-primary font-medium flex items-center gap-1"
                >
                  See all
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
              
              <div className="px-2">
                {recentlyPlayed.slice(0, 5).map((song, idx) => (
                  <div 
                    key={`${song.id}-${idx}`}
                    className="animate-fade-in opacity-0"
                    style={{ animationDelay: `${idx * 0.05}s` }}
                  >
                    <SongRow song={song} />
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      <CreatePlaylistModal isOpen={showCreatePlaylist} onClose={() => setShowCreatePlaylist(false)} />
    </div>
  );
}
