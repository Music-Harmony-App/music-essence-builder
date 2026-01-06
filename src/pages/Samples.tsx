import { Header } from '@/components/Header';
import { SectionHeader } from '@/components/SectionHeader';
import { AlbumCard } from '@/components/AlbumCard';
import { newAlbums, featuredSongs } from '@/data/mockData';
import { Play } from 'lucide-react';

export default function Samples() {
  return (
    <div className="min-h-screen pb-36">
      <Header />

      {/* Hero Section */}
      <section className="px-4 py-6">
        <div className="relative rounded-2xl overflow-hidden bg-gradient-to-br from-primary/20 to-accent/20 p-6">
          <div className="relative z-10">
            <h1 className="text-2xl font-bold text-foreground mb-2">
              Discover Samples
            </h1>
            <p className="text-sm text-muted-foreground mb-4">
              Short clips to help you discover new music
            </p>
            <button className="flex items-center gap-2 bg-foreground text-background px-4 py-2 rounded-full font-medium text-sm hover:opacity-90 transition-opacity">
              <Play className="w-4 h-4" fill="currentColor" />
              Start Listening
            </button>
          </div>
          <div className="absolute right-0 top-0 bottom-0 w-1/2 opacity-30">
            <div className="absolute inset-0 bg-gradient-to-l from-transparent to-background" />
          </div>
        </div>
      </section>

      {/* Trending Samples */}
      <section className="px-4 py-4">
        <SectionHeader title="Trending samples" />
        
        <div className="mt-4 flex gap-4 overflow-x-auto scrollbar-hide pb-2">
          {newAlbums.map((album, idx) => (
            <div 
              key={album.id}
              className="animate-fade-in opacity-0"
              style={{ animationDelay: `${idx * 0.05}s` }}
            >
              <AlbumCard album={album} />
            </div>
          ))}
        </div>
      </section>

      {/* Sample Cards - Vertical Feed Style */}
      <section className="px-4 py-4">
        <SectionHeader title="For you" showArrow={false} />
        
        <div className="mt-4 space-y-4">
          {featuredSongs.slice(0, 3).map((song, idx) => (
            <div 
              key={song.id}
              className="relative aspect-[4/5] rounded-2xl overflow-hidden animate-fade-in opacity-0"
              style={{ animationDelay: `${idx * 0.1}s` }}
            >
              <img
                src={song.albumArt}
                alt={song.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-background via-background/20 to-transparent" />
              
              <div className="absolute bottom-0 left-0 right-0 p-4">
                <h3 className="text-lg font-bold text-foreground">{song.title}</h3>
                <p className="text-sm text-muted-foreground">{song.artist}</p>
                
                <div className="flex items-center gap-4 mt-3">
                  <button className="flex-1 bg-foreground text-background py-2 rounded-full font-medium text-sm flex items-center justify-center gap-2">
                    <Play className="w-4 h-4" fill="currentColor" />
                    Play Sample
                  </button>
                  <button className="px-4 py-2 border border-foreground/30 rounded-full text-sm font-medium hover:bg-foreground/10 transition-colors">
                    Save
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
