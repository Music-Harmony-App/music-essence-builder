import { Header } from '@/components/Header';
import { CategoryCard, categories } from '@/components/CategoryCard';
import { AlbumCard } from '@/components/AlbumCard';
import { GenreChip } from '@/components/GenreChip';
import { SectionHeader } from '@/components/SectionHeader';
import { newAlbums, moodGenres } from '@/data/mockData';

export default function Explore() {
  return (
    <div className="min-h-screen pb-36">
      <Header />

      {/* Categories */}
      <section className="px-4 py-4">
        <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-2">
          {categories.map((cat, idx) => (
            <div 
              key={cat.title}
              className="animate-fade-in opacity-0"
              style={{ animationDelay: `${idx * 0.05}s` }}
            >
              <CategoryCard icon={cat.icon} title={cat.title} />
            </div>
          ))}
        </div>
      </section>

      {/* New Albums and Singles */}
      <section className="px-4 py-4">
        <SectionHeader title="New albums and singles" />
        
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

      {/* Moods and Genres */}
      <section className="px-4 py-4">
        <SectionHeader title="Moods and genres" />
        
        <div className="mt-4 grid grid-cols-2 gap-3">
          {moodGenres.slice(0, 4).map((genre, idx) => (
            <div 
              key={genre.id}
              className="animate-fade-in opacity-0"
              style={{ animationDelay: `${idx * 0.05}s` }}
            >
              <GenreChip genre={genre} />
            </div>
          ))}
        </div>
      </section>

      {/* Trending */}
      <section className="px-4 py-4">
        <SectionHeader title="Trending" />
        
        <div className="mt-4 flex gap-4 overflow-x-auto scrollbar-hide pb-2">
          {newAlbums.slice().reverse().map((album, idx) => (
            <div 
              key={album.id + '-trending'}
              className="animate-fade-in opacity-0"
              style={{ animationDelay: `${idx * 0.05}s` }}
            >
              <AlbumCard album={album} />
            </div>
          ))}
        </div>
      </section>

      {/* More Genres */}
      <section className="px-4 py-4">
        <SectionHeader title="Browse by genre" />
        
        <div className="mt-4 grid grid-cols-2 gap-3">
          {moodGenres.slice(4).map((genre, idx) => (
            <div 
              key={genre.id}
              className="animate-fade-in opacity-0"
              style={{ animationDelay: `${idx * 0.05}s` }}
            >
              <GenreChip genre={genre} />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
