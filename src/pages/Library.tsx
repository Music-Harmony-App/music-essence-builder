import { Header } from '@/components/Header';
import { PlaylistCard } from '@/components/PlaylistCard';
import { SongCard } from '@/components/SongCard';
import { SectionHeader } from '@/components/SectionHeader';
import { playlists, featuredSongs } from '@/data/mockData';
import { Download, History, Heart, ListMusic, Podcast, Music } from 'lucide-react';
import { cn } from '@/lib/utils';

const libraryItems = [
  { icon: History, label: 'History', count: 156 },
  { icon: Download, label: 'Downloads', count: 24 },
  { icon: Heart, label: 'Liked songs', count: 89 },
  { icon: ListMusic, label: 'Playlists', count: 12 },
  { icon: Podcast, label: 'Podcasts', count: 5 },
  { icon: Music, label: 'Albums', count: 34 },
];

export default function Library() {
  return (
    <div className="min-h-screen pb-36">
      <Header />

      {/* Library Grid */}
      <section className="px-4 py-4">
        <div className="grid grid-cols-2 gap-3">
          {libraryItems.map((item, idx) => {
            const Icon = item.icon;
            return (
              <button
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
              </button>
            );
          })}
        </div>
      </section>

      {/* Your Playlists */}
      <section className="px-4 py-4">
        <SectionHeader title="Your playlists" />
        
        <div className="mt-4 grid grid-cols-2 gap-4">
          {playlists.map((playlist, idx) => (
            <div 
              key={playlist.id}
              className="animate-fade-in opacity-0"
              style={{ animationDelay: `${idx * 0.05}s` }}
            >
              <PlaylistCard playlist={playlist} />
            </div>
          ))}
        </div>
      </section>

      {/* Recently Played */}
      <section className="px-4 py-4">
        <SectionHeader title="Recently played" />
        
        <div className="mt-4 space-y-1">
          {featuredSongs.slice(0, 4).map((song, idx) => (
            <div 
              key={song.id}
              className="animate-fade-in opacity-0"
              style={{ animationDelay: `${idx * 0.05}s` }}
            >
              <SongCard song={song} variant="list" />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
