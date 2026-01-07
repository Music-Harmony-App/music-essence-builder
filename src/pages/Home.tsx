import { useState } from 'react';
import { Header } from '@/components/Header';
import { MoodChip } from '@/components/MoodChip';
import { SongCard } from '@/components/SongCard';
import { SectionHeader } from '@/components/SectionHeader';
import { PlaylistCard } from '@/components/PlaylistCard';
import { useSongs } from '@/hooks/useSongs';
import { usePlaylists } from '@/hooks/usePlaylists';
import { useAuth } from '@/context/AuthContext';
import { moods } from '@/data/mockData';
import { MoreVertical, Loader2 } from 'lucide-react';
import { Song } from '@/types/music';

export default function Home() {
  const [activeMood, setActiveMood] = useState<string | null>(null);
  const { songs, isLoading } = useSongs();
  const { playlists } = usePlaylists();
  const { user } = useAuth();

  // Convert Jamendo songs to our Song type
  const featuredSongs: Song[] = songs?.slice(0, 6).map(s => ({
    id: s.id,
    title: s.name,
    artist: s.artist_name,
    album: s.album_name || 'Single',
    duration: formatDuration(s.duration),
    albumArt: s.image || s.album_image || 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=300&h=300&fit=crop',
    audioUrl: s.audio,
    plays: `${Math.floor(Math.random() * 1000)}K`,
  })) || [];

  const quickPicks: Song[] = songs?.slice(6, 12).map(s => ({
    id: s.id,
    title: s.name,
    artist: s.artist_name,
    album: s.album_name || 'Single',
    duration: formatDuration(s.duration),
    albumArt: s.image || s.album_image || 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=300&h=300&fit=crop',
    audioUrl: s.audio,
    plays: `${Math.floor(Math.random() * 500)}K`,
  })) || [];

  const listenAgain: Song[] = songs?.slice(12, 16).map(s => ({
    id: s.id,
    title: s.name,
    artist: s.artist_name,
    album: s.album_name || 'Single',
    duration: formatDuration(s.duration),
    albumArt: s.image || s.album_image || 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=300&h=300&fit=crop',
    audioUrl: s.audio,
  })) || [];

  function formatDuration(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }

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
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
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
      </section>

      {/* Your Playlists - only show if user is logged in */}
      {user && playlists && playlists.length > 0 && (
        <section className="px-4 py-4">
          <SectionHeader title="Your playlists" />
          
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
    </div>
  );
}
