import { useState } from 'react';
import { Header } from '@/components/Header';
import { MoodChip } from '@/components/MoodChip';
import { SongCard } from '@/components/SongCard';
import { SectionHeader } from '@/components/SectionHeader';
import { moods, featuredSongs, quickPicks, playlists } from '@/data/mockData';
import { PlaylistCard } from '@/components/PlaylistCard';
import { MoreVertical } from 'lucide-react';

export default function Home() {
  const [activeMood, setActiveMood] = useState<string | null>(null);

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
          subtitle="AYODEJI OMONIYI"
          title="Speed dial"
        />
        
        <div className="mt-4 grid grid-cols-3 gap-3">
          {featuredSongs.slice(0, 6).map((song, idx) => (
            <div 
              key={song.id} 
              className="animate-fade-in opacity-0"
              style={{ animationDelay: `${idx * 0.05}s` }}
            >
              <SongCard song={song} />
            </div>
          ))}
        </div>

        {/* Pagination dots */}
        <div className="flex justify-center gap-1.5 mt-4">
          <div className="w-2 h-2 rounded-full bg-foreground" />
          <div className="w-2 h-2 rounded-full bg-foreground/30" />
          <div className="w-2 h-2 rounded-full bg-foreground/30" />
        </div>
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
              <button className="p-2 text-muted-foreground hover:text-foreground">
                <MoreVertical className="w-5 h-5" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Your Playlists */}
      <section className="px-4 py-4">
        <SectionHeader title="Your playlists" />
        
        <div className="mt-4 flex gap-4 overflow-x-auto scrollbar-hide pb-2">
          {playlists.map((playlist, idx) => (
            <div 
              key={playlist.id}
              className="min-w-[140px] animate-fade-in opacity-0"
              style={{ animationDelay: `${idx * 0.05}s` }}
            >
              <PlaylistCard playlist={playlist} />
            </div>
          ))}
        </div>
      </section>

      {/* Listen Again */}
      <section className="px-4 py-4">
        <SectionHeader title="Listen again" />
        
        <div className="mt-4 flex gap-4 overflow-x-auto scrollbar-hide pb-2">
          {featuredSongs.slice(0, 4).reverse().map((song, idx) => (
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
