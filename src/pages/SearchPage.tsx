import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, ArrowLeft, Clock, TrendingUp, Mic, Music2, User, Disc, Play, ListPlus, MoreVertical, AudioLines } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useSearchSongs, usePopularSongs } from '@/hooks/useSongs';
import { usePlayer } from '@/context/PlayerContext';
import { VoiceSearchButton } from '@/components/VoiceSearchButton';
// Unified song type for search - compatible with both YouTube and Jamendo APIs
interface FormattedSong {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: string;
  durationSeconds: number;
  albumArt: string;
  audioUrl?: string;
  jamendoId?: string;
  youtubeId?: string;
  plays?: string;
}
import { Skeleton } from '@/components/ui/skeleton';
import { SongOptionsSheet } from '@/components/SongOptionsSheet';
import { hapticPress, hapticSelection } from '@/utils/haptics';
import { cn } from '@/lib/utils';
import { Song } from '@/types/music';
import { toast } from 'sonner';

const RECENT_SEARCHES_KEY = 'music-app-recent-searches';

const TRENDING_SEARCHES = [
  'Taylor Swift', 'Bad Bunny', 'The Weeknd', 'Drake',
  'Dua Lipa', 'BTS', 'Ed Sheeran', 'Billie Eilish',
];

// Top Result Card - like YouTube Music
function TopResultCard({ song, onPlay, onSave }: { song: FormattedSong; onPlay: () => void; onSave: () => void }) {
  return (
    <div className="mb-4">
      <div className="flex items-start gap-3 mb-3">
        <img src={song.albumArt} alt={song.title} className="w-[88px] h-[88px] rounded-xl object-cover shadow-md" />
        <div className="flex-1 min-w-0 pt-1">
          <p className="font-bold text-base truncate text-foreground">{song.title}</p>
          <p className="text-sm text-muted-foreground truncate mt-0.5">Song • {song.artist} • {song.duration}</p>
          <div className="flex items-center gap-3 mt-3">
            <MoreVertical className="w-5 h-5 text-muted-foreground" />
          </div>
        </div>
      </div>
      <div className="flex gap-3">
        <Button onClick={onPlay} variant="outline" className="flex-1 rounded-full h-11 gap-2 font-semibold border-border">
          <Play className="w-4 h-4" fill="currentColor" />
          Play
        </Button>
        <Button onClick={onSave} variant="outline" className="flex-1 rounded-full h-11 gap-2 font-semibold border-border">
          <ListPlus className="w-4 h-4" />
          Save
        </Button>
      </div>
    </div>
  );
}

// Search Result Row - YouTube Music style
function SearchResultRow({ song, onClick, onMenuClick }: { song: FormattedSong; onClick: () => void; onMenuClick: () => void }) {
  return (
    <div className="flex items-center gap-3 py-2.5 w-full">
      <button onClick={onClick} className="flex items-center gap-3 flex-1 min-w-0 text-left">
        <img src={song.albumArt} alt={song.title} className="w-12 h-12 rounded-lg object-cover" />
        <div className="flex-1 min-w-0">
          <p className="font-medium text-sm truncate text-foreground">{song.title}</p>
          <p className="text-xs text-muted-foreground truncate">
            {song.artist ? `Song • ${song.artist}` : 'Song'} {song.duration ? `• ${song.duration}` : ''}
          </p>
        </div>
      </button>
      <button onClick={(e) => { e.stopPropagation(); onMenuClick(); }} className="p-2 rounded-full hover:bg-muted">
        <MoreVertical className="w-5 h-5 text-muted-foreground" />
      </button>
    </div>
  );
}

function RecentSearchItem({ query, onClick, onRemove }: { query: string; onClick: () => void; onRemove: () => void }) {
  return (
    <div className="flex items-center gap-3 py-3 hover:bg-muted/50 rounded-xl transition-colors group">
      <Clock className="w-5 h-5 text-muted-foreground flex-shrink-0" />
      <button onClick={() => { hapticPress(); onClick(); }} className="flex-1 text-left text-sm font-medium text-foreground">{query}</button>
      <button onClick={(e) => { e.stopPropagation(); hapticPress(); onRemove(); }} className="p-1.5 rounded-full hover:bg-muted opacity-0 group-hover:opacity-100 transition-opacity">
        <X className="w-4 h-4 text-muted-foreground" />
      </button>
    </div>
  );
}

function TrendingSearchItem({ query, rank, onClick }: { query: string; rank: number; onClick: () => void }) {
  return (
    <button onClick={() => { hapticPress(); onClick(); }} className="flex items-center gap-3 py-3 hover:bg-muted/50 active:bg-muted rounded-xl transition-colors w-full">
      <span className="w-6 text-center font-bold text-muted-foreground">{rank}</span>
      <TrendingUp className="w-4 h-4 text-primary" />
      <span className="flex-1 text-left text-sm font-medium text-foreground">{query}</span>
    </button>
  );
}

function SearchResultSkeleton() {
  return (
    <div className="flex items-center gap-3 py-2.5">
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
  const [activeTab, setActiveTab] = useState<'yt_music' | 'library'>('yt_music');
  const [activeFilter, setActiveFilter] = useState<string>('all');
  const [isFocused, setIsFocused] = useState(false);
  const [selectedSong, setSelectedSong] = useState<Song | null>(null);
  const [showOptions, setShowOptions] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { playFromJamendo, setQueue } = usePlayer();

  useEffect(() => {
    const saved = localStorage.getItem(RECENT_SEARCHES_KEY);
    if (saved) setRecentSearches(JSON.parse(saved));
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), 300);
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
    if (query.trim()) saveSearch(query.trim());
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
    const songObj = {
      id: song.id, title: song.title, artist: song.artist, album: song.album,
      duration: song.duration, albumArt: song.albumArt, audioUrl: song.audioUrl,
      youtubeId: song.youtubeId,
    };
    playFromJamendo(songObj as any);
    saveSearch(query.trim());
    setQueue(allSongs.map(s => ({
      id: s.id, title: s.title, artist: s.artist, album: s.album,
      duration: s.duration, albumArt: s.albumArt, audioUrl: s.audioUrl,
      youtubeId: s.youtubeId,
    })));
  };

  const handleSongMenu = (song: FormattedSong) => {
    setSelectedSong({
      id: song.id, title: song.title, artist: song.artist, album: song.album,
      duration: song.duration, albumArt: song.albumArt, audioUrl: song.audioUrl,
    });
    setShowOptions(true);
  };

  // Filter results based on active filter
  const filteredResults = (() => {
    const songs = debouncedQuery ? searchResults : popularSongs;
    if (!songs) return songs;
    
    if (activeFilter === 'all' || activeFilter === 'songs') return songs;
    
    if (activeFilter === 'artists') {
      // Deduplicate by artist name, show one entry per artist
      const seen = new Set<string>();
      return songs.filter(s => {
        const key = s.artist.toLowerCase().trim();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    }
    
    if (activeFilter === 'albums') {
      // Deduplicate by album+artist combination
      const seen = new Set<string>();
      return songs.filter(s => {
        const key = `${s.artist}-${s.album}`.toLowerCase().trim();
        if (seen.has(key) || s.album === 'YouTube Music') return false;
        seen.add(key);
        return true;
      });
    }
    
    if (activeFilter === 'community') {
      // Show only songs with high view counts (popular community content)
      return songs.filter(s => s.plays && (s.plays.includes('M') || s.plays.includes('B')));
    }
    
    return songs;
  })();
  const displaySongs = filteredResults;
  const isLoading = debouncedQuery ? isSearching : isLoadingPopular;

  const filters = [
    { id: 'all', label: 'Videos' },
    { id: 'songs', label: 'Songs' },
    { id: 'artists', label: 'Artists' },
    { id: 'albums', label: 'Albums' },
    { id: 'community', label: 'Community' },
  ];

  const topResult = displaySongs?.[0];
  const restResults = displaySongs?.slice(1) || [];

  return (
    <div className="min-h-screen bg-background pb-40">
      {/* Sticky Header */}
      <div className="sticky top-0 z-20 bg-background/95 backdrop-blur-xl safe-area-top">
        {/* Search Bar */}
        <div className="flex items-center gap-2 px-3 py-2">
          <Button variant="ghost" size="icon" onClick={() => { hapticPress(); navigate(-1); }} className="shrink-0 rounded-full h-10 w-10">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <form onSubmit={handleSearch} className="flex-1 relative">
            <Input
              ref={inputRef}
              type="text"
              placeholder="Search songs, artists..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setTimeout(() => setIsFocused(false), 200)}
              className="pl-4 pr-16 h-10 bg-muted border-0 rounded-full text-sm"
            />
            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
              {query && (
                <Button type="button" variant="ghost" size="icon" className="h-7 w-7 rounded-full"
                  onClick={() => { hapticPress(); setQuery(''); setDebouncedQuery(''); inputRef.current?.focus(); }}>
                  <X className="w-4 h-4" />
                </Button>
              )}
              <VoiceSearchButton onResult={(text) => { setQuery(text); setDebouncedQuery(text); saveSearch(text); }} />
              <Button type="button" variant="ghost" size="icon" className="h-8 w-8 rounded-full">
                <AudioLines className="w-4 h-4 text-muted-foreground" />
              </Button>
            </div>
          </form>
        </div>

        {/* YT MUSIC / LIBRARY Tabs */}
        <div className="flex border-b border-border">
          <button
            onClick={() => { hapticSelection(); setActiveTab('yt_music'); }}
            className={cn(
              "flex-1 py-3 text-sm font-bold text-center relative transition-colors",
              activeTab === 'yt_music' ? 'text-foreground' : 'text-muted-foreground'
            )}
          >
            YT MUSIC
            {activeTab === 'yt_music' && <div className="absolute bottom-0 left-1/4 right-1/4 h-[3px] bg-foreground rounded-full" />}
          </button>
          <button
            onClick={() => { hapticSelection(); setActiveTab('library'); }}
            className={cn(
              "flex-1 py-3 text-sm font-bold text-center relative transition-colors",
              activeTab === 'library' ? 'text-foreground' : 'text-muted-foreground'
            )}
          >
            LIBRARY
            {activeTab === 'library' && <div className="absolute bottom-0 left-1/4 right-1/4 h-[3px] bg-foreground rounded-full" />}
          </button>
        </div>

        {/* Filter Chips */}
        {debouncedQuery && (
          <div className="flex gap-2 overflow-x-auto scrollbar-hide px-4 py-2.5">
            {filters.map(f => (
              <button
                key={f.id}
                onClick={() => { hapticSelection(); setActiveFilter(f.id); }}
                className={cn(
                  "px-4 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-all border",
                  activeFilter === f.id
                    ? "bg-foreground text-background border-foreground"
                    : "bg-transparent border-border text-foreground hover:border-foreground/40"
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="px-4 pt-2">
        {/* No query state */}
        {!debouncedQuery && (
          <>
            {recentSearches.length > 0 && (
              <section className="mb-5">
                <div className="flex items-center justify-between mb-1">
                  <h2 className="text-base font-bold text-foreground">Recent</h2>
                  <Button variant="ghost" size="sm" onClick={clearAllRecent} className="text-primary text-sm font-medium h-8">Clear all</Button>
                </div>
                {recentSearches.slice(0, 5).map((search, index) => (
                  <RecentSearchItem key={index} query={search} onClick={() => handleRecentClick(search)} onRemove={() => removeRecentSearch(search)} />
                ))}
              </section>
            )}

            <section className="mb-5">
              <div className="flex items-center gap-2 mb-1">
                <TrendingUp className="w-5 h-5 text-primary" />
                <h2 className="text-base font-bold text-foreground">Trending searches</h2>
              </div>
              {TRENDING_SEARCHES.slice(0, 8).map((search, index) => (
                <TrendingSearchItem key={search} query={search} rank={index + 1} onClick={() => handleRecentClick(search)} />
              ))}
            </section>
          </>
        )}

        {/* Search Results */}
        {debouncedQuery && (
          <section>
            {isLoading ? (
              <div className="space-y-1">
                <div className="flex items-start gap-3 mb-4">
                  <Skeleton className="w-[88px] h-[88px] rounded-xl" />
                  <div className="flex-1 space-y-2 pt-1">
                    <Skeleton className="h-5 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                    <div className="flex gap-3 mt-3"><Skeleton className="h-11 flex-1 rounded-full" /><Skeleton className="h-11 flex-1 rounded-full" /></div>
                  </div>
                </div>
                {Array.from({ length: 6 }).map((_, i) => <SearchResultSkeleton key={i} />)}
              </div>
            ) : displaySongs && displaySongs.length > 0 ? (
              <>
                {/* Top Result */}
                {topResult && (
                  <TopResultCard
                    song={topResult}
                    onPlay={() => handlePlaySong(topResult, displaySongs)}
                    onSave={() => handleSongMenu(topResult)}
                  />
                )}

                {/* MORE RESULTS section */}
                {restResults.length > 0 && (
                  <div>
                    <p className="text-xs font-bold text-muted-foreground tracking-wider mb-2 mt-2">MORE RESULTS</p>
                    <div className="divide-y divide-border/30">
                      {restResults.map((song) => (
                        <SearchResultRow
                          key={song.id}
                          song={song}
                          onClick={() => handlePlaySong(song, displaySongs)}
                          onMenuClick={() => handleSongMenu(song)}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-16">
                <Search className="w-16 h-16 mx-auto text-muted-foreground/30 mb-4" />
                <p className="text-foreground font-medium">No results found</p>
                <p className="text-sm text-muted-foreground mt-1">Try searching for something else</p>
              </div>
            )}
          </section>
        )}

        {/* Popular right now - when no query and no recent searches */}
        {!debouncedQuery && !recentSearches.length && (
          <section>
            <h2 className="text-base font-bold text-foreground mb-3">Popular right now</h2>
            {isLoadingPopular ? (
              <div className="space-y-1">{Array.from({ length: 8 }).map((_, i) => <SearchResultSkeleton key={i} />)}</div>
            ) : popularSongs && popularSongs.length > 0 ? (
              <div className="divide-y divide-border/30">
                {popularSongs.map((song) => (
                  <SearchResultRow key={song.id} song={song} onClick={() => handlePlaySong(song, popularSongs)} onMenuClick={() => handleSongMenu(song)} />
                ))}
              </div>
            ) : null}
          </section>
        )}
      </div>

      <SongOptionsSheet song={selectedSong} isOpen={showOptions} onClose={() => setShowOptions(false)} />
    </div>
  );
}
