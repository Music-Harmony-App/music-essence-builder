import { useState } from 'react';
import { Header } from '@/components/Header';
import { MoodChip } from '@/components/MoodChip';
import { SongCard } from '@/components/SongCard';
import { SectionHeader } from '@/components/SectionHeader';
import { PlaylistCard } from '@/components/PlaylistCard';
import { CreatePlaylistModal } from '@/components/CreatePlaylistModal';
import { usePopularSongs } from '@/hooks/useSongs';
import { usePlaylists } from '@/hooks/usePlaylists';
import { useAuth } from '@/context/AuthContext';
import { moods } from '@/data/mockData';
import { AlertTriangle, Plus } from 'lucide-react';
import { Song } from '@/types/music';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

export default function Home() {
  const [activeMood, setActiveMood] = useState<string | null>(null);
  const [showCreatePlaylist, setShowCreatePlaylist] = useState(false);
  const { data: songs, isLoading, isError, error, refetch } = usePopularSongs();
  const { data: playlists, isLoading: playlistsLoading, isError: playlistsIsError, error: playlistsError, refetch: refetchPlaylists } = usePlaylists();
  const { user } = useAuth();

  // Convert Jamendo songs to our Song type
  const featuredSongs: Song[] = songs?.slice(0, 6).map(s => ({
    id: s.id,
    title: s.title,
    artist: s.artist,
    album: s.album || 'Single',
    duration: s.duration,
    albumArt: s.albumArt,
    audioUrl: s.audioUrl,
    plays: `${Math.floor(Math.random() * 1000)}K`,
  })) || [];

  const quickPicks: Song[] = songs?.slice(6, 12).map(s => ({
    id: s.id,
    title: s.title,
    artist: s.artist,
    album: s.album || 'Single',
    duration: s.duration,
    albumArt: s.albumArt,
    audioUrl: s.audioUrl,
    plays: `${Math.floor(Math.random() * 500)}K`,
  })) || [];

  const listenAgain: Song[] = songs?.slice(12, 16).map(s => ({
    id: s.id,
    title: s.title,
    artist: s.artist,
    album: s.album || 'Single',
    duration: s.duration,
    albumArt: s.albumArt,
    audioUrl: s.audioUrl,
  })) || [];


  return (
    <div className="min-h-screen pb-36">
      <Header />
      
      {/* Mood Chips */}
      <section className="px-4 py-3">
        <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-2">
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

      {/* Speed Dial / Featured Playlist */}
      <section className="px-4 py-4">
        <SectionHeader
          subtitle="DISCOVER"
          title="Trending now"
        />
        
        {isLoading ? (
          <div className="mt-4 grid grid-cols-3 gap-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="space-y-2">
                <Skeleton className="aspect-square w-full rounded-2xl" />
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-3 w-14" />
              </div>
            ))}
          </div>
        ) : isError ? (
          <div className="mt-4 rounded-xl border border-border/40 bg-secondary/30 p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 text-primary" />
              <div className="flex-1">
                <p className="font-medium">Couldn’t load songs</p>
                <p className="mt-1 text-sm text-muted-foreground">{error?.message || 'Please try again.'}</p>
                <Button variant="outline" className="mt-3" onClick={() => refetch()}>
                  Retry
                </Button>
              </div>
            </div>
          </div>
        ) : featuredSongs.length === 0 ? (
          <div className="mt-4 text-sm text-muted-foreground">No songs found.</div>
        ) : (
          <div className="mt-4 grid grid-cols-3 gap-3">
            {featuredSongs.map((song, idx) => (
              <div 
                key={song.id} 
                className="animate-fade-in opacity-0"
                style={{ animationDelay: `${idx * 0.05}s` }}
              >
                <SongCard song={song} />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Quick Picks */}
      <section className="px-4 py-4">
        <SectionHeader
          title="Quick picks"
          action="Play all"
          showArrow={false}
        />
        
        {isLoading ? (
          <div className="mt-4 space-y-2">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="flex items-center gap-3">
                <Skeleton className="h-12 w-12 rounded-lg" />
                <div className="flex-1">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="mt-2 h-3 w-24" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-4 space-y-1">
            {quickPicks.map((song, idx) => (
              <div 
                key={song.id}
                className="flex items-center animate-fade-in opacity-0"
                style={{ animationDelay: `${idx * 0.05}s` }}
              >
                <div className="flex-1">
                  <SongCard song={song} variant="list" showPlayCount />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Your Playlists */}
      {user && (
        <section className="px-4 py-4">
          <div className="flex items-center justify-between mb-4">
            <SectionHeader title="Your playlists" />
            <Button variant="ghost" size="sm" className="gap-1" onClick={() => setShowCreatePlaylist(true)}>
              <Plus className="w-4 h-4" />
              New
            </Button>
          </div>

          {playlistsLoading ? (
            <div className="mt-4 flex gap-4 overflow-x-auto scrollbar-hide pb-2">
              {Array.from({ length: 5 }).map((_, idx) => (
                <div key={idx} className="min-w-[140px] space-y-2">
                  <Skeleton className="aspect-square w-[140px] rounded-2xl" />
                  <Skeleton className="h-3 w-24" />
                </div>
              ))}
            </div>
          ) : playlistsIsError ? (
            <div className="mt-4 rounded-xl border border-border/40 bg-secondary/30 p-4">
              <p className="text-sm text-muted-foreground">{playlistsError?.message || 'Could not load playlists.'}</p>
              <Button variant="outline" className="mt-3" onClick={() => refetchPlaylists()}>
                Retry
              </Button>
            </div>
          ) : playlists && playlists.length > 0 ? (
            <div className="mt-4 flex gap-4 overflow-x-auto scrollbar-hide pb-2">
              {playlists.map((playlist, idx) => (
                <div 
                  key={playlist.id}
                  className="min-w-[140px] animate-fade-in opacity-0"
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
            <div className="mt-4 text-sm text-muted-foreground">No playlists yet.</div>
          )}
        </section>
      )}


      {/* Listen Again */}
      <section className="px-4 py-4">
        <SectionHeader title="Listen again" />
        
        <div className="mt-4 flex gap-4 overflow-x-auto scrollbar-hide pb-2">
          {listenAgain.map((song, idx) => (
            <div 
              key={song.id}
              className="min-w-[140px] animate-fade-in opacity-0"
              style={{ animationDelay: `${idx * 0.05}s` }}
            >
              <SongCard song={song} />
            </div>
          ))}
        </div>
      </section>

      <CreatePlaylistModal isOpen={showCreatePlaylist} onClose={() => setShowCreatePlaylist(false)} />
    </div>
  );
}
