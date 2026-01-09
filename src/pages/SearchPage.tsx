import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, ArrowLeft } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { SongCard } from '@/components/SongCard';
import { useSearchSongs, usePopularSongs } from '@/hooks/useSongs';
import { usePlayer } from '@/context/PlayerContext';
import { FormattedSong } from '@/services/youtubeApi';
import { Skeleton } from '@/components/ui/skeleton';

const RECENT_SEARCHES_KEY = 'music-app-recent-searches';

export default function SearchPage() {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const navigate = useNavigate();
  const { playFromJamendo, setQueue } = usePlayer();

  // Load recent searches from localStorage
  useEffect(() => {
    const saved = localStorage.getItem(RECENT_SEARCHES_KEY);
    if (saved) {
      setRecentSearches(JSON.parse(saved));
    }
  }, []);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const { data: searchResults, isLoading: isSearching } = useSearchSongs(debouncedQuery, 30);
  const { data: popularSongs, isLoading: isLoadingPopular } = usePopularSongs(20);

  const saveSearch = useCallback((searchTerm: string) => {
    if (!searchTerm.trim()) return;
    
    const updated = [searchTerm, ...recentSearches.filter(s => s !== searchTerm)].slice(0, 10);
    setRecentSearches(updated);
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
  }, [recentSearches]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      saveSearch(query.trim());
    }
  };

  const handleRecentClick = (searchTerm: string) => {
    setQuery(searchTerm);
    setDebouncedQuery(searchTerm);
  };

  const clearRecentSearches = () => {
    setRecentSearches([]);
    localStorage.removeItem(RECENT_SEARCHES_KEY);
  };

  const handlePlaySong = (song: FormattedSong, allSongs: FormattedSong[]) => {
    playFromJamendo(song);
    // Set queue to all songs in the current view
    setQueue(allSongs.map(s => ({
      id: s.id,
      title: s.title,
      artist: s.artist,
      album: s.album,
      duration: s.duration,
      durationSeconds: s.durationSeconds,
      albumArt: s.albumArt,
      audioUrl: s.audioUrl,
    })));
  };

  const displaySongs = debouncedQuery ? searchResults : popularSongs;
  const isLoading = debouncedQuery ? isSearching : isLoadingPopular;

  return (
    <div className="min-h-screen bg-background pb-40">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-background/95 backdrop-blur-lg border-b border-border px-4 py-4">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(-1)}
            className="shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          
          <form onSubmit={handleSearch} className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search songs, artists, albums..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-10 pr-10 bg-muted border-border"
              autoFocus
            />
            {query && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8"
                onClick={() => {
                  setQuery('');
                  setDebouncedQuery('');
                }}
              >
                <X className="w-4 h-4" />
              </Button>
            )}
          </form>
        </div>
      </div>

      <div className="p-4">
        {/* Recent searches */}
        {!debouncedQuery && recentSearches.length > 0 && (
          <div className="mb-6 animate-fade-in">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-semibold">Recent searches</h2>
              <Button variant="ghost" size="sm" onClick={clearRecentSearches}>
                Clear all
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {recentSearches.map((search, index) => (
                <button
                  key={index}
                  onClick={() => handleRecentClick(search)}
                  className="px-4 py-2 bg-muted rounded-full text-sm hover:bg-muted/80 transition-colors"
                >
                  {search}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Results */}
        <div className="animate-fade-in">
          <h2 className="text-lg font-semibold mb-4">
            {debouncedQuery ? `Results for "${debouncedQuery}"` : 'Popular right now'}
          </h2>

          {isLoading ? (
            <div className="space-y-4">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="flex items-center gap-3">
                  <Skeleton className="w-14 h-14 rounded-lg" />
                  <div className="flex-1">
                    <Skeleton className="h-4 w-32 mb-2" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                </div>
              ))}
            </div>
          ) : displaySongs && displaySongs.length > 0 ? (
            <div className="space-y-2">
              {displaySongs.map((song, index) => (
                <div
                  key={song.id}
                  className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors cursor-pointer animate-fade-in"
                  style={{ animationDelay: `${index * 0.03}s` }}
                  onClick={() => handlePlaySong(song, displaySongs)}
                >
                  <img
                    src={song.albumArt}
                    alt={song.title}
                    className="w-14 h-14 rounded-lg object-cover"
                  />
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium truncate">{song.title}</h3>
                    <p className="text-sm text-muted-foreground truncate">{song.artist}</p>
                  </div>
                  <span className="text-sm text-muted-foreground">{song.duration}</span>
                </div>
              ))}
            </div>
          ) : debouncedQuery ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">No results found for "{debouncedQuery}"</p>
              <p className="text-sm text-muted-foreground mt-1">Try different keywords</p>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
