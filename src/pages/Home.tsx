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
import { AlertTriangle, Plus, Sparkles } from 'lucide-react';
import { Song } from '@/types/music';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

export default function Home() {
  const [activeMood, setActiveMood] = useState<string | null>(null);
  const [showCreatePlaylist, setShowCreatePlaylist] = useState(false);
  const { data: songs, isLoading, isError, error, refetch } = usePopularSongs();
  const { data: playlists, isLoading: playlistsLoading, isError: playlistsIsError, error: playlistsError, refetch: refetchPlaylists } = usePlaylists();
  const { user } = useAuth();

  // Convert songs to our Song type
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
    <div className="min-h-screen pb-40">
      <Header />
      
      {/* Hero Section */}
      <section className="px-4 py-4">
        <div className="relative rounded-3xl overflow-hidden bg-gradient-hero p-6">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-transparent to-accent/10" />
          <div className="relative">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="w-5 h-5 text-primary" />
              <span className="text-sm font-medium text-primary">For You</span>
            </div>
            <h2 className="text-2xl font-bold text-foreground mb-1">Discover New Music</h2>
            <p className="text-sm text-muted-foreground mb-4">Curated just for your taste</p>
            <Button className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-full px-6 glow-sm">
              Start Listening
            </Button>
          </div>
        </div>
      </section>

      {/* Mood Chips */}
      <section className="px-4 py-2">
        <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-2">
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

      {/* Trending Now - Horizontal Scroll */}
      <section className="py-6">
        <div className="px-4">
          <SectionHeader
            subtitle="DISCOVER"
            title="Trending now"
          />
        </div>
        
        {isLoading ? (
          <div className="mt-4 flex gap-4 overflow-x-auto scrollbar-hide px-4 pb-2">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="min-w-[160px] space-y-3">
                <Skeleton className="aspect-square w-[160px] rounded-[20px]" />
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-3 w-20" />
              </div>
            ))}
          </div>
        ) : isError ? (
          <div className="mx-4 mt-4 rounded-2xl border border-border/40 bg-secondary/30 p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 text-primary" />
              <div className="flex-1">
                <p className="font-medium">Couldn't load songs</p>
                <p className="mt-1 text-sm text-muted-foreground">{error?.message || 'Please try again.'}</p>
                <Button variant="outline" className="mt-3 rounded-full" onClick={() => refetch()}>
                  Retry
                </Button>
              </div>
            </div>
          </div>
        ) : featuredSongs.length === 0 ? (
          <div className="mt-4 px-4 text-sm text-muted-foreground">No songs found.</div>
        ) : (
          <div className="mt-4 flex gap-4 overflow-x-auto scrollbar-hide px-4 pb-2">
            {featuredSongs.map((song, idx) => (
              <div 
                key={song.id} 
                className="min-w-[160px] animate-fade-in opacity-0"
                style={{ animationDelay: `${idx * 0.05}s` }}
              >
                <SongCard song={song} />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Quick Picks - List View */}
      <section className="px-4 py-4">
        <SectionHeader
          title="Quick picks"
          action="Play all"
          showArrow={false}
        />
        
        {isLoading ? (
          <div className="mt-4 space-y-2">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="flex items-center gap-4 p-3">
                <Skeleton className="h-14 w-14 rounded-full" />
                <div className="flex-1">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="mt-2 h-3 w-24" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-4 space-y-1">
            {quickPicks.slice(0, 4).map((song, idx) => (
              <div 
                key={song.id}
                className="animate-fade-in opacity-0"
                style={{ animationDelay: `${idx * 0.05}s` }}
              >
                <SongCard song={song} variant="list" showPlayCount />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Your Playlists */}
      {user && (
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

          {playlistsLoading ? (
            <div className="flex gap-4 overflow-x-auto scrollbar-hide px-4 pb-2">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div key={idx} className="min-w-[160px] space-y-3">
                  <Skeleton className="aspect-square w-[160px] rounded-[20px]" />
                  <Skeleton className="h-4 w-24" />
                </div>
              ))}
            </div>
          ) : playlistsIsError ? (
            <div className="mx-4 rounded-2xl border border-border/40 bg-secondary/30 p-4">
              <p className="text-sm text-muted-foreground">{playlistsError?.message || 'Could not load playlists.'}</p>
              <Button variant="outline" className="mt-3 rounded-full" onClick={() => refetchPlaylists()}>
                Retry
              </Button>
            </div>
          ) : playlists && playlists.length > 0 ? (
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
            <div className="px-4 text-sm text-muted-foreground">No playlists yet.</div>
          )}
        </section>
      )}

      {/* Listen Again */}
      <section className="py-4">
        <div className="px-4">
          <SectionHeader title="Listen again" />
        </div>
        
        <div className="mt-4 flex gap-4 overflow-x-auto scrollbar-hide px-4 pb-2">
          {listenAgain.map((song, idx) => (
            <div 
              key={song.id}
              className="min-w-[160px] animate-fade-in opacity-0"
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