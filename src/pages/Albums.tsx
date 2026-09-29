import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Disc3, Loader2, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { FormattedAlbum, searchAlbums } from '@/services/youtubeApi';

const GENRES = ['All', 'Pop', 'Hip-Hop', 'R&B', 'Rock', 'Electronic', 'Indie', 'Latin'];
const GENRE_QUERIES: Record<string, string> = {
  All: 'official full album music',
  Pop: 'pop full album official',
  'Hip-Hop': 'hip hop full album official',
  'R&B': 'r&b full album official',
  Rock: 'rock full album official',
  Electronic: 'electronic full album official',
  Indie: 'indie full album official',
  Latin: 'latin full album official',
};

export default function Albums() {
  const navigate = useNavigate();
  const [genre, setGenre] = useState('All');
  const [albums, setAlbums] = useState<FormattedAlbum[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');

  useEffect(() => {
    let cancelled = false;
    const search = query.trim() || GENRE_QUERIES[genre] || GENRE_QUERIES.All;
    setLoading(true);
    searchAlbums(search, 24)
      .then(results => { if (!cancelled) setAlbums(results); })
      .catch(() => { if (!cancelled) setAlbums([]); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [genre, query]);

  return (
    <div className="min-h-screen bg-background pb-36">
      <header className="px-5 pt-5 pb-2 safe-area-top">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} aria-label="Go back" className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-muted press">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <p className="section-eyebrow">DISCOVER</p>
            <h1 className="section-title">Albums</h1>
          </div>
        </div>
      </header>

      <div className="px-5 py-3">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search albums and artists"
            value={query}
            onChange={event => setQuery(event.target.value)}
            className="pl-10 h-11 bg-muted/50 border-0 rounded-2xl text-sm"
          />
        </div>
      </div>

      {!query.trim() && (
        <div className="flex gap-2 overflow-x-auto scrollbar-hide px-5 py-2">
          {GENRES.map(item => (
            <button key={item} onClick={() => setGenre(item)} className={cn('chip flex-shrink-0', genre === item && 'chip-active')}>
              {item}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-7 h-7 animate-spin text-primary" /></div>
      ) : albums.length === 0 ? (
        <div className="flex flex-col items-center gap-2 text-center py-16 px-6">
          <Disc3 className="w-8 h-8 text-muted-foreground" />
          <p className="text-muted-foreground text-sm">No albums found. Try another search.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-3 gap-y-5 px-4 pt-3">
          {albums.map(album => (
            <button key={album.id} onClick={() => navigate(`/album/${encodeURIComponent(album.id)}`)} className="min-w-0 text-left active:scale-[0.98] transition-transform">
              <div className="aspect-square overflow-hidden rounded-lg bg-muted mb-2">
                {album.albumArt ? <img src={album.albumArt} alt={`${album.title} cover`} className="w-full h-full object-cover" loading="lazy" /> : <div className="w-full h-full flex items-center justify-center"><Disc3 className="w-10 h-10 text-muted-foreground" /></div>}
              </div>
              <p className="text-[13px] font-semibold truncate">{album.title}</p>
              <p className="text-[11px] text-muted-foreground truncate mt-0.5">{album.artist}{album.releaseDate ? ` · ${new Date(album.releaseDate).getFullYear()}` : ''}</p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}