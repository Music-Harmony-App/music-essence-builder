import { useState, useEffect, useCallback } from 'react';
import { Header } from '@/components/Header';
import { CategoryCard, categories } from '@/components/CategoryCard';
import { GenreChip } from '@/components/GenreChip';
import { VideoCard } from '@/components/VideoCard';
import { SectionHeader } from '@/components/SectionHeader';
import { PullToRefresh } from '@/components/PullToRefresh';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import { useExploreData } from '@/hooks/useExploreData';
import { moodGenres } from '@/data/mockData';
import { Loader2, AlertCircle, RefreshCw, Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';

export default function Explore() {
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
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    clearSearch();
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
      <div className="min-h-screen pb-36">
        <Header />

        {/* Search Bar */}
        <section className="px-4 py-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search YouTube music..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-10 bg-secondary/60 border-border/20"
            />
            {searchQuery && (
              <button
                onClick={handleClearSearch}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-muted"
              >
                <X className="w-4 h-4 text-muted-foreground" />
              </button>
            )}
          </div>
        </section>

        {/* Categories */}
        <section className="px-4 py-2">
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

        {/* Search Results */}
        {showSearchResults && (
          <section className="px-4 py-4">
            <SectionHeader title={`Results for "${searchQuery}"`} />
            
            {isSearching ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              </div>
            ) : (
              <div className="mt-4 flex flex-col gap-1">
                {searchResults.map((video, idx) => (
                  <div 
                    key={video.id}
                    className="animate-fade-in opacity-0"
                    style={{ animationDelay: `${idx * 0.03}s` }}
                  >
                    <VideoCard video={video} variant="horizontal" />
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
              <button
                onClick={refresh}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground"
              >
                <RefreshCw className="w-4 h-4" />
                Try Again
              </button>
            </div>
          </section>
        )}

        {/* Loading State */}
        {isLoading && !error && !showSearchResults && (
          <section className="px-4 py-8">
            <div className="flex flex-col items-center justify-center gap-4">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
              <p className="text-muted-foreground">Loading trending music...</p>
            </div>
          </section>
        )}

        {/* Main Content - Hidden when search results are showing */}
        {!showSearchResults && (
          <>
            {/* Trending Section */}
            {!isLoading && !error && trending.length > 0 && (
              <section className="px-4 py-4">
                <SectionHeader title="Trending Now" />
                
                <div className="mt-4 flex gap-4 overflow-x-auto scrollbar-hide pb-2">
                  {trending.slice(0, 10).map((video, idx) => (
                    <div 
                      key={video.id}
                      className="animate-fade-in opacity-0"
                      style={{ animationDelay: `${idx * 0.05}s` }}
                    >
                      <VideoCard video={video} />
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Moods and Genres */}
            <section className="px-4 py-4">
              <div className="flex items-center justify-between">
                <SectionHeader title="Moods and genres" />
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
              
              <div className="mt-4 grid grid-cols-2 gap-3">
                {moodGenres.slice(0, 4).map((genre, idx) => (
                  <div 
                    key={genre.id}
                    className="animate-fade-in opacity-0"
                    style={{ animationDelay: `${idx * 0.05}s` }}
                  >
                    <GenreChip 
                      genre={genre} 
                      onClick={() => searchByGenre(genre.name)}
                      isSelected={selectedGenre === genre.name}
                    />
                  </div>
                ))}
              </div>
            </section>

            {/* Genre Results */}
            {showGenreResults && (
              <section className="px-4 py-4">
                <SectionHeader title={`${selectedGenre} Music`} />
                
                {isLoadingGenre ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin text-primary" />
                  </div>
                ) : (
                  <div className="mt-4 flex gap-4 overflow-x-auto scrollbar-hide pb-2">
                    {genreResults.map((video, idx) => (
                      <div 
                        key={video.id}
                        className="animate-fade-in opacity-0"
                        style={{ animationDelay: `${idx * 0.05}s` }}
                      >
                        <VideoCard video={video} />
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* New Releases Section */}
            {!isLoading && !error && newReleases.length > 0 && (
              <section className="px-4 py-4">
                <SectionHeader title="New Releases" />
                
                <div className="mt-4 flex gap-4 overflow-x-auto scrollbar-hide pb-2">
                  {newReleases.slice(0, 10).map((video, idx) => (
                    <div 
                      key={video.id}
                      className="animate-fade-in opacity-0"
                      style={{ animationDelay: `${idx * 0.05}s` }}
                    >
                      <VideoCard video={video} />
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* More Trending (list view) */}
            {!isLoading && !error && trending.length > 10 && (
              <section className="px-4 py-4">
                <SectionHeader title="More Trending" />
                
                <div className="mt-4 flex flex-col gap-1">
                  {trending.slice(10, 20).map((video, idx) => (
                    <div 
                      key={video.id}
                      className="animate-fade-in opacity-0"
                      style={{ animationDelay: `${idx * 0.03}s` }}
                    >
                      <VideoCard video={video} variant="horizontal" />
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Browse by Genre */}
            <section className="px-4 py-4">
              <SectionHeader title="Browse by genre" />
              
              <div className="mt-4 grid grid-cols-2 gap-3">
                {moodGenres.slice(4).map((genre, idx) => (
                  <div 
                    key={genre.id}
                    className="animate-fade-in opacity-0"
                    style={{ animationDelay: `${idx * 0.05}s` }}
                  >
                    <GenreChip 
                      genre={genre} 
                      onClick={() => searchByGenre(genre.name)}
                      isSelected={selectedGenre === genre.name}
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
