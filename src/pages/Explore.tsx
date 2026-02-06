import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from '@/components/Header';
import { GenreMoodCard, genreGradients } from '@/components/GenreMoodCard';
import { SongRow } from '@/components/SongRow';
import { PullToRefresh } from '@/components/PullToRefresh';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import { useExploreData } from '@/hooks/useExploreData';
import { usePlayer } from '@/context/PlayerContext';
import { 
  SongCardSkeleton, 
  GenreCardSkeleton,
  SongRowSkeleton,
  ChipSkeleton,
} from '@/components/SkeletonLoaders';
import { 
  Loader2, 
  AlertCircle, 
  RefreshCw, 
  Search, 
  X, 
  Mic,
  TrendingUp,
  Disc,
  Music2,
  Radio,
  Headphones,
  Play,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Song } from '@/types/music';
import { toast } from 'sonner';

// Category button component
function CategoryButton({ 
  icon: Icon, 
  label, 
  onClick,
  className 
}: { 
  icon: React.ComponentType<{ className?: string }>; 
  label: string; 
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex flex-col items-center justify-center gap-2 p-4 rounded-xl",
        "bg-surface-container hover:bg-surface-container-high transition-colors",
        "min-w-[100px] active:scale-95",
        className
      )}
    >
      <Icon className="w-6 h-6 text-primary" />
      <span className="text-xs font-medium text-foreground">{label}</span>
    </button>
  );
}

// Video/Song card for horizontal scroll
function ExploreCard({ 
  video, 
  onPlay 
}: { 
  video: any; 
  onPlay: () => void;
}) {
  const { currentSong, isPlaying } = usePlayer();
  const isCurrentSong = currentSong?.id === video.id || currentSong?.id === `yt-${video.id}`;

  return (
    <button
      onClick={onPlay}
      className="min-w-[160px] max-w-[160px] group text-left"
    >
      <div className="relative aspect-video rounded-lg overflow-hidden mb-2">
        <img
          src={video.thumbnail}
          alt={video.title}
          className="w-full h-full object-cover"
        />
        <div className={cn(
          "absolute inset-0 bg-black/40 flex items-center justify-center transition-opacity",
          isCurrentSong && isPlaying ? "opacity-100" : "opacity-0 group-hover:opacity-100"
        )}>
          {isCurrentSong && isPlaying ? (
            <div className="flex items-end gap-0.5 h-5">
              <div className="w-1 bg-primary animate-equalizer" style={{ animationDelay: '0ms' }} />
              <div className="w-1 bg-primary animate-equalizer" style={{ animationDelay: '150ms' }} />
              <div className="w-1 bg-primary animate-equalizer" style={{ animationDelay: '300ms' }} />
            </div>
          ) : (
            <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center">
              <Play className="w-4 h-4 text-primary-foreground ml-0.5" fill="currentColor" />
            </div>
          )}
        </div>
        {/* Duration badge */}
        <div className="absolute bottom-1 right-1 px-1.5 py-0.5 bg-black/70 rounded text-[10px] text-white font-medium">
          {video.duration}
        </div>
      </div>
      <p className={cn(
        "text-sm font-medium truncate-2 leading-tight",
        isCurrentSong ? "text-primary" : "text-foreground"
      )}>
        {video.title}
      </p>
      <p className="text-xs text-muted-foreground truncate mt-0.5">
        {video.channelTitle}
      </p>
    </button>
  );
}

// Trending row with rank number
function TrendingRow({ 
  video, 
  rank, 
  onPlay 
}: { 
  video: any; 
  rank: number;
  onPlay: () => void;
}) {
  const { currentSong, isPlaying } = usePlayer();
  const isCurrentSong = currentSong?.id === video.id || currentSong?.id === `yt-${video.id}`;

  return (
    <div
      onClick={onPlay}
      className="song-row group cursor-pointer"
    >
      {/* Rank number */}
      <div className="w-8 flex-shrink-0 flex items-center justify-center">
        {isCurrentSong && isPlaying ? (
          <div className="flex items-end gap-0.5 h-4">
            <div className="w-0.5 bg-primary animate-equalizer" style={{ animationDelay: '0ms' }} />
            <div className="w-0.5 bg-primary animate-equalizer" style={{ animationDelay: '150ms' }} />
            <div className="w-0.5 bg-primary animate-equalizer" style={{ animationDelay: '300ms' }} />
          </div>
        ) : (
          <span className={cn(
            "text-lg font-bold",
            isCurrentSong ? "text-primary" : "text-muted-foreground"
          )}>
            {rank}
          </span>
        )}
      </div>

      {/* Thumbnail */}
      <div className="w-12 h-12 flex-shrink-0 rounded overflow-hidden relative">
        <img
          src={video.thumbnail}
          alt={video.title}
          className="w-full h-full object-cover"
        />
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className={cn(
          "text-sm font-medium truncate",
          isCurrentSong ? "text-primary" : "text-foreground"
        )}>
          {video.title}
        </p>
        <p className="text-xs text-muted-foreground truncate">
          {video.channelTitle}
        </p>
      </div>

      {/* Duration */}
      <span className="text-xs text-muted-foreground flex-shrink-0">
        {video.duration}
      </span>
    </div>
  );
}

// Genre/Mood data
const genres = [
  { name: 'Pop', gradient: genreGradients['Pop'] },
  { name: 'Hip-Hop', gradient: genreGradients['Hip-Hop'] },
  { name: 'R&B', gradient: genreGradients['R&B'] },
  { name: 'Rock', gradient: genreGradients['Rock'] },
  { name: 'Electronic', gradient: genreGradients['Electronic'] },
  { name: 'Jazz', gradient: genreGradients['Jazz'] },
  { name: 'Classical', gradient: genreGradients['Classical'] },
  { name: 'Country', gradient: genreGradients['Country'] },
];

const moods = [
  { name: 'Chill', gradient: genreGradients['Chill'] },
  { name: 'Workout', gradient: genreGradients['Workout'] },
  { name: 'Party', gradient: genreGradients['Party'] },
  { name: 'Focus', gradient: genreGradients['Focus'] },
  { name: 'Sleep', gradient: genreGradients['Sleep'] },
  { name: 'Romance', gradient: genreGradients['Romance'] },
  { name: 'Happy', gradient: genreGradients['Happy'] },
  { name: 'Sad', gradient: genreGradients['Sad'] },
];

export default function Explore() {
  const navigate = useNavigate();
  const { playSong } = usePlayer();
  const { 
    trending, 
    newReleases, 
    searchResults,
    genreResults,
    isLoading, 
    isSearching,
    isLoadingGenre,
    error, 
    selectedGenre,
    refresh,
    searchYouTube,
    searchByGenre,
    clearSearch,
    clearGenre,
  } = useExploreData();

  const [searchQuery, setSearchQuery] = useState('');

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery.trim()) {
        searchYouTube(searchQuery);
      } else {
        clearSearch();
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, searchYouTube, clearSearch]);

  const handleRefresh = async () => {
    await refresh();
    toast.success('Content refreshed!');
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    clearSearch();
  };

  const handlePlayVideo = (video: any) => {
    const song: Song = {
      id: `yt-${video.id}`,
      title: video.title,
      artist: video.channelTitle,
      album: 'YouTube',
      duration: video.duration,
      albumArt: video.thumbnail,
      youtubeId: video.id,
    };
    playSong(song);
  };

  const {
    containerRef,
    pullDistance,
    isRefreshing,
    progress,
    shouldTrigger,
  } = usePullToRefresh({ onRefresh: handleRefresh });

  const showSearchResults = searchResults.length > 0 || isSearching;
  const showGenreResults = genreResults.length > 0 || isLoadingGenre;

  return (
    <PullToRefresh
      ref={containerRef}
      pullDistance={pullDistance}
      isRefreshing={isRefreshing}
      progress={progress}
      shouldTrigger={shouldTrigger}
    >
      <div className="min-h-screen mini-player-safe">
        <Header title="Explore" showSettings />

        {/* Search Bar */}
        <section className="px-4 py-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search songs, artists, albums..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-20 h-12 bg-surface-container border-0 rounded-lg text-sm"
            />
            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
              {searchQuery && (
                <button
                  onClick={handleClearSearch}
                  className="p-2 rounded-full hover:bg-muted"
                >
                  <X className="w-4 h-4 text-muted-foreground" />
                </button>
              )}
              <button className="p-2 rounded-full hover:bg-muted">
                <Mic className="w-5 h-5 text-muted-foreground" />
              </button>
            </div>
          </div>
        </section>

        {/* Category Buttons */}
        <section className="px-4 py-2">
          <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-2">
            <CategoryButton 
              icon={Disc} 
              label="New releases" 
              onClick={() => searchByGenre('new music 2024')} 
            />
            <CategoryButton 
              icon={TrendingUp} 
              label="Charts" 
              onClick={() => searchByGenre('top hits 2024')} 
            />
            <CategoryButton 
              icon={Music2} 
              label="Moods" 
              onClick={() => {}} 
            />
            <CategoryButton 
              icon={Headphones} 
              label="Podcasts" 
              onClick={() => searchByGenre('podcasts')} 
            />
            <CategoryButton 
              icon={Radio} 
              label="Live" 
              onClick={() => searchByGenre('live music')} 
            />
          </div>
        </section>

        {/* Search Results */}
        {showSearchResults && (
          <section className="px-4 py-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="section-header">Results for "{searchQuery}"</h2>
              <button
                onClick={handleClearSearch}
                className="text-sm text-primary"
              >
                Clear
              </button>
            </div>
            
            {isSearching ? (
              <div className="space-y-1">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <SongRowSkeleton key={idx} />
                ))}
              </div>
            ) : (
              <div className="space-y-1">
                {searchResults.map((video, idx) => (
                  <div 
                    key={video.id}
                    className="animate-fade-in opacity-0"
                    style={{ animationDelay: `${idx * 0.03}s` }}
                  >
                    <TrendingRow 
                      video={video} 
                      rank={idx + 1} 
                      onPlay={() => handlePlayVideo(video)} 
                    />
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Error State */}
        {error && !showSearchResults && (
          <section className="px-4 py-8">
            <div className="flex flex-col items-center justify-center gap-4 text-center">
              <AlertCircle className="w-12 h-12 text-destructive" />
              <p className="text-muted-foreground">{error}</p>
              <Button onClick={refresh} className="gap-2 rounded-full">
                <RefreshCw className="w-4 h-4" />
                Try Again
              </Button>
            </div>
          </section>
        )}

        {/* Main Content - Hidden when search results are showing */}
        {!showSearchResults && (
          <>
            {/* Trending Section */}
            {isLoading ? (
              <section className="px-4 py-4">
                <h2 className="section-header mb-3">Trending</h2>
                <div className="flex gap-3 overflow-x-auto scrollbar-hide">
                  {Array.from({ length: 4 }).map((_, idx) => (
                    <SongCardSkeleton key={idx} className="min-w-[160px]" />
                  ))}
                </div>
              </section>
            ) : trending.length > 0 && (
              <section className="px-4 py-4">
                <div className="flex items-center gap-2 mb-3">
                  <TrendingUp className="w-5 h-5 text-primary" />
                  <h2 className="section-header">Trending</h2>
                </div>
                
                <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-2">
                  {trending.slice(0, 10).map((video, idx) => (
                    <div 
                      key={video.id}
                      className="animate-fade-in opacity-0"
                      style={{ animationDelay: `${idx * 0.05}s` }}
                    >
                      <ExploreCard 
                        video={video} 
                        onPlay={() => handlePlayVideo(video)} 
                      />
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Moods & Genres */}
            <section className="px-4 py-4">
              <div className="flex items-center justify-between mb-3">
                <h2 className="section-header">Moods & genres</h2>
                {selectedGenre && (
                  <button
                    onClick={clearGenre}
                    className="text-sm text-primary flex items-center gap-1"
                  >
                    <X className="w-4 h-4" />
                    Clear
                  </button>
                )}
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                {moods.slice(0, 4).map((mood, idx) => (
                  <div 
                    key={mood.name}
                    className="animate-fade-in opacity-0"
                    style={{ animationDelay: `${idx * 0.05}s` }}
                  >
                    <GenreMoodCard 
                      name={mood.name}
                      gradient={mood.gradient}
                      onClick={() => searchByGenre(`${mood.name} music`)}
                    />
                  </div>
                ))}
              </div>
            </section>

            {/* Genre Results */}
            {showGenreResults && (
              <section className="px-4 py-4">
                <h2 className="section-header mb-3">{selectedGenre} Music</h2>
                
                {isLoadingGenre ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin text-primary" />
                  </div>
                ) : (
                  <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-2">
                    {genreResults.map((video, idx) => (
                      <div 
                        key={video.id}
                        className="animate-fade-in opacity-0"
                        style={{ animationDelay: `${idx * 0.05}s` }}
                      >
                        <ExploreCard 
                          video={video} 
                          onPlay={() => handlePlayVideo(video)} 
                        />
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* New Releases */}
            {!isLoading && newReleases.length > 0 && (
              <section className="px-4 py-4">
                <div className="flex items-center gap-2 mb-3">
                  <Disc className="w-5 h-5 text-primary" />
                  <h2 className="section-header">New releases</h2>
                </div>
                
                <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-2">
                  {newReleases.slice(0, 10).map((video, idx) => (
                    <div 
                      key={video.id}
                      className="animate-fade-in opacity-0"
                      style={{ animationDelay: `${idx * 0.05}s` }}
                    >
                      <ExploreCard 
                        video={video} 
                        onPlay={() => handlePlayVideo(video)} 
                      />
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Top Charts - List View */}
            {!isLoading && trending.length > 10 && (
              <section className="px-4 py-4">
                <h2 className="section-header mb-3">Top Charts</h2>
                
                <div className="space-y-1">
                  {trending.slice(0, 20).map((video, idx) => (
                    <div 
                      key={video.id}
                      className="animate-fade-in opacity-0"
                      style={{ animationDelay: `${idx * 0.03}s` }}
                    >
                      <TrendingRow 
                        video={video} 
                        rank={idx + 1}
                        onPlay={() => handlePlayVideo(video)} 
                      />
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Browse by Genre */}
            <section className="px-4 py-4 pb-8">
              <h2 className="section-header mb-3">Browse by genre</h2>
              
              <div className="grid grid-cols-2 gap-3">
                {genres.map((genre, idx) => (
                  <div 
                    key={genre.name}
                    className="animate-fade-in opacity-0"
                    style={{ animationDelay: `${idx * 0.05}s` }}
                  >
                    <GenreMoodCard 
                      name={genre.name}
                      gradient={genre.gradient}
                      onClick={() => searchByGenre(`${genre.name} music`)}
                    />
                  </div>
                ))}
              </div>
            </section>
          </>
        )}
      </div>
    </PullToRefresh>
  );
}
