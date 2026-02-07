import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, ArrowLeft, Clock, TrendingUp, Mic, Music2, User, Disc } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useSearchSongs, usePopularSongs } from '@/hooks/useSongs';
import { usePlayer } from '@/context/PlayerContext';
import { FormattedSong } from '@/services/youtubeApi';
import { Skeleton } from '@/components/ui/skeleton';
import { hapticPress, hapticSelection } from '@/utils/haptics';
import { cn } from '@/lib/utils';

const RECENT_SEARCHES_KEY = 'music-app-recent-searches';

// Trending searches - simulated
const TRENDING_SEARCHES = [
  'Taylor Swift',
  'Bad Bunny',
  'The Weeknd',
  'Drake',
  'Dua Lipa',
  'BTS',
  'Ed Sheeran',
  'Billie Eilish',
];

// Search Result Item Component
function SearchResultItem({ 
  song, 
  onClick,
  index 
}: { 
  song: FormattedSong; 
  onClick: () => void;
  index: number;
}) {
  return (
    <button
      onClick={() => {
        hapticPress();
        onClick();
      }}
      className="flex items-center gap-3 p-3 w-full hover:bg-muted/50 active:bg-muted rounded-xl transition-all duration-200 animate-fade-in"
      style={{ animationDelay: `${index * 30}ms` }}
    >
      <img
        src={song.albumArt}
        alt={song.title}
        className="w-12 h-12 rounded-lg object-cover shadow-sm"
      />
      <div className="flex-1 min-w-0 text-left">
        <p className="font-medium text-sm truncate text-foreground">{song.title}</p>
        <p className="text-xs text-muted-foreground truncate flex items-center gap-1">
          <Music2 className="w-3 h-3" />
          {song.artist}
        </p>
      </div>
      <span className="text-xs text-muted-foreground">{song.duration}</span>
    </button>
  );
}

// Recent Search Item
function RecentSearchItem({ 
  query, 
  onClick, 
  onRemove 
}: { 
  query: string; 
  onClick: () => void; 
  onRemove: () => void;
}) {
  return (
    <div className="flex items-center gap-3 p-3 hover:bg-muted/50 rounded-xl transition-colors group">
      <Clock className="w-5 h-5 text-muted-foreground flex-shrink-0" />
      <button 
        onClick={() => {
          hapticPress();
          onClick();
        }}
        className="flex-1 text-left text-sm font-medium text-foreground"
      >
        {query}
      </button>
      <button
        onClick={(e) => {
          e.stopPropagation();
          hapticPress();
          onRemove();
        }}
        className="p-1.5 rounded-full hover:bg-muted opacity-0 group-hover:opacity-100 transition-opacity"
      >
        <X className="w-4 h-4 text-muted-foreground" />
      </button>
    </div>
  );
}

// Trending Search Item
function TrendingSearchItem({ 
  query, 
  rank, 
  onClick 
}: { 
  query: string; 
  rank: number;
  onClick: () => void;
}) {
  return (
    <button
      onClick={() => {
        hapticPress();
        onClick();
      }}
      className="flex items-center gap-3 p-3 hover:bg-muted/50 active:bg-muted rounded-xl transition-colors w-full"
    >
      <span className="w-6 text-center font-bold text-muted-foreground">{rank}</span>
      <TrendingUp className="w-4 h-4 text-primary" />
      <span className="flex-1 text-left text-sm font-medium text-foreground">{query}</span>
    </button>
  );
}

// Category Chip
function CategoryChip({ 
  label, 
  icon: Icon, 
  active, 
  onClick 
}: { 
  label: string; 
  icon: React.ComponentType<{ className?: string }>;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={() => {
        hapticSelection();
        onClick();
      }}
      className={cn(
        "flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-medium transition-all whitespace-nowrap",
        active 
          ? "bg-primary text-primary-foreground" 
          : "bg-muted text-muted-foreground hover:bg-muted/80"
      )}
    >
      <Icon className="w-4 h-4" />
      {label}
    </button>
  );
}

// Skeleton for search results
function SearchResultSkeleton() {
  return (
    <div className="flex items-center gap-3 p-3">
      <Skeleton className="w-12 h-12 rounded-lg" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
      </div>
    </div>
  );
}

export default function SearchPage() {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { playFromJamendo, setQueue } = usePlayer();

  // Load recent searches from localStorage
  useEffect(() => {
    const saved = localStorage.getItem(RECENT_SEARCHES_KEY);
    if (saved) {
      setRecentSearches(JSON.parse(saved));
    }
    // Auto-focus input on mount
    inputRef.current?.focus();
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
    
    const updated = [searchTerm, ...recentSearches.filter(s => s.toLowerCase() !== searchTerm.toLowerCase())].slice(0, 10);
    setRecentSearches(updated);
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
  }, [recentSearches]);

  const removeRecentSearch = useCallback((searchTerm: string) => {
    const updated = recentSearches.filter(s => s !== searchTerm);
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
    saveSearch(searchTerm);
  };

  const clearAllRecent = () => {
    hapticPress();
    setRecentSearches([]);
    localStorage.removeItem(RECENT_SEARCHES_KEY);
  };

  const handlePlaySong = (song: FormattedSong, allSongs: FormattedSong[]) => {
    playFromJamendo(song);
    saveSearch(query.trim());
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

  const categories = [
    { id: 'all', label: 'All', icon: Search },
    { id: 'songs', label: 'Songs', icon: Music2 },
    { id: 'artists', label: 'Artists', icon: User },
    { id: 'albums', label: 'Albums', icon: Disc },
  ];

  return (
    <div className="min-h-screen bg-background pb-40">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-background/95 backdrop-blur-xl border-b border-border/50 px-4 py-3 safe-area-top">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              hapticPress();
              navigate(-1);
            }}
            className="shrink-0 rounded-full h-10 w-10"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          
          <form onSubmit={handleSearch} className="flex-1 relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground pointer-events-none" />
            <Input
              ref={inputRef}
              type="text"
              placeholder="Artists, songs, podcasts..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setTimeout(() => setIsFocused(false), 200)}
              className="pl-11 pr-20 h-11 bg-muted border-0 rounded-full text-sm placeholder:text-muted-foreground"
            />
            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
              {query && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 rounded-full"
                  onClick={() => {
                    hapticPress();
                    setQuery('');
                    setDebouncedQuery('');
                    inputRef.current?.focus();
                  }}
                >
                  <X className="w-4 h-4" />
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-full"
                onClick={() => {
                  hapticPress();
                  // Voice search would go here
                }}
              >
                <Mic className="w-4 h-4 text-muted-foreground" />
              </Button>
            </div>
          </form>
        </div>

        {/* Category Filters */}
        {debouncedQuery && (
          <div className="flex gap-2 overflow-x-auto scrollbar-hide mt-3 -mx-4 px-4 pb-1">
            {categories.map(cat => (
              <CategoryChip
                key={cat.id}
                label={cat.label}
                icon={cat.icon}
                active={activeCategory === cat.id}
                onClick={() => setActiveCategory(cat.id)}
              />
            ))}
          </div>
        )}
      </div>

      <div className="p-4">
        {/* Recent Searches - Show when no query and has history */}
        {!debouncedQuery && recentSearches.length > 0 && (
          <section className="mb-6 animate-fade-in">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-lg font-bold text-foreground">Recent</h2>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={clearAllRecent}
                className="text-primary text-sm font-medium h-8"
              >
                Clear all
              </Button>
            </div>
            <div className="space-y-1">
              {recentSearches.slice(0, 5).map((search, index) => (
                <RecentSearchItem
                  key={index}
                  query={search}
                  onClick={() => handleRecentClick(search)}
                  onRemove={() => removeRecentSearch(search)}
                />
              ))}
            </div>
          </section>
        )}

        {/* Trending Searches - Show when no query */}
        {!debouncedQuery && (
          <section className="mb-6 animate-fade-in" style={{ animationDelay: '100ms' }}>
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              <h2 className="text-lg font-bold text-foreground">Trending searches</h2>
            </div>
            <div className="space-y-1">
              {TRENDING_SEARCHES.slice(0, 8).map((search, index) => (
                <TrendingSearchItem
                  key={search}
                  query={search}
                  rank={index + 1}
                  onClick={() => handleRecentClick(search)}
                />
              ))}
            </div>
          </section>
        )}

        {/* Search Results / Popular Songs */}
        {(debouncedQuery || (!debouncedQuery && !recentSearches.length)) && (
          <section className="animate-fade-in">
            <h2 className="text-lg font-bold text-foreground mb-3">
              {debouncedQuery ? `Results for "${debouncedQuery}"` : 'Popular right now'}
            </h2>

            {isLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 8 }).map((_, i) => (
                  <SearchResultSkeleton key={i} />
                ))}
              </div>
            ) : displaySongs && displaySongs.length > 0 ? (
              <div className="space-y-1">
                {displaySongs.map((song, index) => (
                  <SearchResultItem
                    key={song.id}
                    song={song}
                    index={index}
                    onClick={() => handlePlaySong(song, displaySongs)}
                  />
                ))}
              </div>
            ) : debouncedQuery ? (
              <div className="text-center py-16">
                <Search className="w-16 h-16 mx-auto text-muted-foreground/30 mb-4" />
                <p className="text-foreground font-medium">No results found</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Try searching for something else
                </p>
              </div>
            ) : null}
          </section>
        )}
      </div>
    </div>
  );
}
