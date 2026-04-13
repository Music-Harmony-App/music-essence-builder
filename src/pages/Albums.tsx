import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, Play, Pause, Search, ChevronRight } from 'lucide-react';
import { usePlayer } from '@/context/PlayerContext';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { searchTracks, FormattedSong } from '@/services/youtubeApi';
import { Song } from '@/context/PlayerContext';

const GENRE_FILTERS = ['All', 'Pop', 'Hip-Hop', 'R&B', 'Rock', 'Electronic', 'Indie', 'Latin'];

const ALBUM_QUERIES: Record<string, string[]> = {
  All: ['best albums 2025 2026', 'new album releases 2026', 'top albums this week'],
  Pop: ['pop album 2025 2026 official', 'best pop album new release'],
  'Hip-Hop': ['hip hop album 2025 2026 official', 'rap album new release'],
  'R&B': ['r&b album 2025 2026 official', 'rnb album new release'],
  Rock: ['rock album 2025 2026 official', 'alternative rock album'],
  Electronic: ['electronic album 2025 official', 'edm album new release'],
  Indie: ['indie album 2025 2026 official', 'indie rock new album'],
  Latin: ['latin album 2025 2026 official', 'reggaeton album new release'],
};

export default function Albums() {
  const navigate = useNavigate();
  const { playSong, setQueue, currentSong, isPlaying } = usePlayer();
  const [activeGenre, setActiveGenre] = useState('All');
  const [albums, setAlbums] = useState<FormattedSong[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<FormattedSong[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);

  useEffect(() => {
    loadAlbums(activeGenre);
  }, [activeGenre]);

  useEffect(() => {
    if (!searchQuery.trim()) { setSearchResults([]); return; }
    const timer = setTimeout(async () => {
      setSearchLoading(true);
      try {
        const results = await searchTracks(`${searchQuery} album`, 20);
        setSearchResults(results);
      } catch {}
      setSearchLoading(false);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const loadAlbums = async (genre: string) => {
    setLoading(true);
    try {
      const queries = ALBUM_QUERIES[genre] || ALBUM_QUERIES.All;
      const results = await Promise.allSettled(
        queries.map(q => searchTracks(q, 15))
      );
      const all: FormattedSong[] = [];
      const seen = new Set<string>();
      for (const r of results) {
        if (r.status !== 'fulfilled') continue;
        for (const song of r.value) {
          if (seen.has(song.id)) continue;
          seen.add(song.id);
          all.push(song);
        }
      }
      setAlbums(all);
    } catch {}
    setLoading(false);
  };

  const handlePlay = (track: FormattedSong, list: FormattedSong[]) => {
    const song: Song = {
      id: track.id, title: track.title, artist: track.artist, album: track.album,
      duration: track.duration, albumArt: track.albumArt, audioUrl: track.audioUrl, youtubeId: track.youtubeId,
    };
    const queue = list.map(t => ({
      id: t.id, title: t.title, artist: t.artist, album: t.album,
      duration: t.duration, albumArt: t.albumArt, audioUrl: t.audioUrl, youtubeId: t.youtubeId,
    }));
    setQueue(queue);
    playSong(song);
  };

  const renderCard = (track: FormattedSong, list: FormattedSong[]) => {
    const active = currentSong?.id === track.id;
    return (
      <button key={track.id} onClick={() => handlePlay(track, list)}
        className="flex-shrink-0 group text-left active:scale-[0.97] transition-transform"
        style={{ width: '100%' }}>
        <div className="relative aspect-square rounded-xl overflow-hidden bg-muted mb-2">
          <img src={track.albumArt} alt={track.title} className="w-full h-full object-cover" loading="lazy" />
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 group-active:bg-black/20 transition-colors" />
          {active && isPlaying ? (
            <div className="absolute bottom-2 right-2 w-9 h-9 rounded-full bg-primary flex items-center justify-center shadow-lg">
              <Pause className="w-4 h-4 text-primary-foreground" fill="currentColor" />
            </div>
          ) : (
            <div className="absolute bottom-2 right-2 w-9 h-9 rounded-full bg-primary/90 flex items-center justify-center shadow-lg opacity-0 group-hover:opacity-100 transition-opacity">
              <Play className="w-4 h-4 text-primary-foreground ml-0.5" fill="currentColor" />
            </div>
          )}
          {track.duration && (
            <div className="absolute top-2 right-2 px-1.5 py-0.5 bg-black/60 rounded text-[10px] text-white font-medium">{track.duration}</div>
          )}
        </div>
        <p className={cn("text-[13px] font-semibold truncate leading-tight", active ? "text-primary" : "text-foreground")}>{track.title}</p>
        <p className="text-[11px] text-muted-foreground truncate mt-0.5">{track.artist}</p>
      </button>
    );
  };

  const displayList = searchQuery.trim() ? searchResults : albums;
  const showSearch = searchQuery.trim();

  return (
    <div className="min-h-screen bg-background pb-36">
      {/* Header */}
      <div className="px-4 pt-3 pb-1 safe-area-top">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-muted active:scale-95">
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <h1 className="text-[22px] font-extrabold text-foreground tracking-tight">Albums</h1>
        </div>
      </div>

      {/* Search */}
      <div className="px-4 py-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            type="text" placeholder="Search albums..."
            value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-10 bg-muted/50 border-0 rounded-xl text-sm"
          />
        </div>
      </div>

      {/* Genre chips */}
      {!showSearch && (
        <div className="flex gap-2 overflow-x-auto scrollbar-hide px-4 py-1.5">
          {GENRE_FILTERS.map((genre) => (
            <button key={genre} onClick={() => setActiveGenre(genre)}
              className={cn(
                "px-4 py-1.5 rounded-full text-[13px] font-medium whitespace-nowrap flex-shrink-0 transition-all border",
                activeGenre === genre
                  ? "bg-foreground text-background border-foreground"
                  : "bg-transparent border-border text-foreground"
              )}>
              {genre}
            </button>
          ))}
        </div>
      )}

      {/* Content */}
      {(loading && !showSearch) || (searchLoading && showSearch) ? (
        <div className="flex justify-center py-16"><Loader2 className="w-7 h-7 animate-spin text-primary" /></div>
      ) : displayList.length === 0 ? (
        <div className="text-center py-16 px-4">
          <p className="text-muted-foreground text-sm">{showSearch ? 'No results found' : 'No albums found'}</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 px-4 pt-3">
          {displayList.map((track) => renderCard(track, displayList))}
        </div>
      )}
    </div>
  );
}
