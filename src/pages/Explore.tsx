import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { GenreMoodCard, genreGradients } from '@/components/GenreMoodCard';
import { SongRow } from '@/components/SongRow';
import { PullToRefresh } from '@/components/PullToRefresh';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import { useExploreData } from '@/hooks/useExploreData';
import { usePlayer } from '@/context/PlayerContext';
import { SongCardSkeleton, SongRowSkeleton } from '@/components/SkeletonLoaders';
import {
  Loader2, AlertCircle, RefreshCw, Search, X, Mic, TrendingUp, Disc, Play, ChevronRight,
  Sparkles, Zap, Heart, Headphones, Radio, Music, Palette, Video, Brain, Wand2, Tag, Users,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Song } from '@/types/music';
import { toast } from 'sonner';
import { getRadioStations, getRadioTracks } from '@/services/jamendoRadioApi';
import { useAIChat } from '@/context/AIChatContext';
import exploreAiPicks from '@/assets/ai-recommendations.jpg';
import moodChill from '@/assets/mood-chill.jpg';
import moodWorkout from '@/assets/mood-workout.jpg';
import moodLatenight from '@/assets/mood-latenight.jpg';
import moodMorning from '@/assets/mood-morning.jpg';
import moodFeelgood from '@/assets/mood-feelgood.jpg';
import moodFocus from '@/assets/mood-focus.jpg';
import exploreTrending from '@/assets/explore-trending.jpg';
import moodParty from '@/assets/mood-party.jpg';
import moodRomance from '@/assets/mood-romance.jpg';
import moodSad from '@/assets/mood-sad.jpg';
import moodHiphop from '@/assets/mood-hiphop.jpg';
import moodRnb from '@/assets/mood-rnb.jpg';
import moodPop from '@/assets/mood-pop.jpg';
import moodRock from '@/assets/mood-rock.jpg';
import moodBreakup from '@/assets/mood-breakup.jpg';
import moodRap from '@/assets/mood-rap.jpg';

function ExploreCard({ video, onPlay }: { video: any; onPlay: () => void }) {
  const { currentSong, isPlaying } = usePlayer();
  const isCurrentSong = currentSong?.id === video.id || currentSong?.id === `yt-${video.id}`;

  return (
    <button onClick={onPlay} className="min-w-[150px] max-w-[150px] group text-left">
      <div className="relative aspect-square rounded-2xl overflow-hidden mb-2 bg-muted">
        <img src={video.thumbnail} alt={video.title} className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" loading="lazy" />
        <div className={cn(
          "absolute inset-0 bg-black/30 flex items-center justify-center transition-opacity",
          isCurrentSong && isPlaying ? "opacity-100" : "opacity-0 group-hover:opacity-100"
        )}>
          <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center" style={{ boxShadow: '0 4px 12px hsla(351, 100%, 59%, 0.4)' }}>
            <Play className="w-4 h-4 text-primary-foreground ml-0.5" fill="currentColor" />
          </div>
        </div>
        <div className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 bg-black/60 rounded text-[10px] text-white font-medium">{video.duration}</div>
      </div>
      <p className={cn("text-sm font-semibold truncate leading-tight", isCurrentSong ? "text-primary" : "text-foreground")}>{video.title}</p>
      <p className="text-xs text-muted-foreground truncate mt-0.5">{video.channelTitle}</p>
    </button>
  );
}

function TrendingRow({ video, rank, onPlay }: { video: any; rank: number; onPlay: () => void }) {
  const { currentSong, isPlaying } = usePlayer();
  const isCurrentSong = currentSong?.id === video.id || currentSong?.id === `yt-${video.id}`;

  return (
    <div onClick={onPlay} className="flex items-center gap-3 p-3 rounded-2xl transition-colors hover:bg-muted/50 cursor-pointer active:scale-[0.99]">
      <span className={cn("w-6 text-center text-base font-bold", isCurrentSong ? "text-primary" : "text-muted-foreground")}>{rank}</span>
      <div className="w-12 h-12 rounded-xl overflow-hidden shadow-sm flex-shrink-0">
        <img src={video.thumbnail} alt={video.title} className="w-full h-full object-cover" loading="lazy" />
      </div>
      <div className="flex-1 min-w-0">
        <p className={cn("text-sm font-semibold truncate", isCurrentSong ? "text-primary" : "text-foreground")}>{video.title}</p>
        <p className="text-xs text-muted-foreground truncate">{video.channelTitle}</p>
      </div>
      <span className="text-xs text-muted-foreground">{video.duration}</span>
    </div>
  );
}

const scenarioPlaylists = [
  { name: 'Breakup Vibes', query: 'sad breakup songs', image: moodBreakup, tagColor: 'hsl(280, 60%, 50%)' },
  { name: 'Feel Good', query: 'feel good happy music', image: moodFeelgood, tagColor: 'hsl(40, 80%, 50%)' },
  { name: 'Deep Focus', query: 'focus concentration music', image: moodFocus, tagColor: 'hsl(210, 70%, 50%)' },
  { name: 'Rap Energy', query: 'best rap songs', image: moodRap, tagColor: 'hsl(10, 80%, 50%)' },
  { name: 'Late Night', query: 'late night vibes chill', image: moodLatenight, tagColor: 'hsl(250, 60%, 50%)' },
  { name: 'Morning Coffee', query: 'morning acoustic chill', image: moodMorning, tagColor: 'hsl(35, 70%, 50%)' },
];

const moodGenres = [
  { name: 'Chill', gradient: genreGradients['Chill'], image: moodChill },
  { name: 'Workout', gradient: genreGradients['Workout'], image: moodWorkout },
  { name: 'Party', gradient: genreGradients['Party'], image: moodParty },
  { name: 'Focus', gradient: genreGradients['Focus'], image: moodFocus },
  { name: 'Sleep', gradient: genreGradients['Sleep'], image: moodLatenight },
  { name: 'Romance', gradient: genreGradients['Romance'], image: moodRomance },
  { name: 'Happy', gradient: genreGradients['Happy'], image: moodFeelgood },
  { name: 'Sad', gradient: genreGradients['Sad'], image: moodSad },
  { name: 'Hip-Hop', gradient: genreGradients['Hip-Hop'], image: moodHiphop },
  { name: 'R&B', gradient: genreGradients['R&B'], image: moodRnb },
  { name: 'Pop', gradient: genreGradients['Pop'], image: moodPop },
  { name: 'Rock', gradient: genreGradients['Rock'], image: moodRock },
];

export default function Explore() {
  const navigate = useNavigate();
  const { playSong, setQueue } = usePlayer();
  const { openChat } = useAIChat();
  const { trending, newReleases, searchResults, genreResults, isLoading, isSearching, isLoadingGenre, error, selectedGenre, refresh, searchYouTube, searchByGenre, clearSearch, clearGenre } = useExploreData();
  const [searchQuery, setSearchQuery] = useState('');
  const radioStations = getRadioStations();
  const [loadingRadio, setLoadingRadio] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery.trim()) searchYouTube(searchQuery);
      else clearSearch();
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, searchYouTube, clearSearch]);

  const handleRefresh = async () => { await refresh(); toast.success('Content refreshed!'); };
  const handleClearSearch = () => { setSearchQuery(''); clearSearch(); };

  const handlePlayVideo = (video: any) => {
    const song: Song = {
      id: `yt-${video.id}`,
      title: video.title,
      artist: video.channelTitle,
      album: 'YouTube Music',
      duration: video.duration,
      albumArt: video.thumbnail,
      youtubeId: video.id,
      audioUrl: `https://www.youtube.com/watch?v=${video.id}`,
    };
    playSong(song);
  };

  const handleWatchVideo = (video: any) => {
    handlePlayVideo(video);
  };

  const handlePlayRadio = async (station: typeof radioStations[0]) => {
    setLoadingRadio(station.id);
    try {
      const tracks = await getRadioTracks(station.genre, 30);
      if (tracks.length > 0) {
        const songs: Song[] = tracks.map(t => ({
          id: t.id, title: t.title, artist: t.artist, album: t.album,
          duration: t.duration, durationSeconds: t.durationSeconds, albumArt: t.albumArt, audioUrl: t.audioUrl,
        }));
        setQueue(songs);
        playSong(songs[0]);
        toast.success(`🎵 Now playing ${station.displayName}`);
      } else {
        toast.error('No tracks found for this station');
      }
    } catch {
      toast.error('Failed to load radio station');
    } finally {
      setLoadingRadio(null);
    }
  };

  const { containerRef, pullDistance, isRefreshing, progress, shouldTrigger } = usePullToRefresh({ onRefresh: handleRefresh });
  const showSearchResults = searchResults.length > 0 || isSearching;

  return (
    <PullToRefresh ref={containerRef} pullDistance={pullDistance} isRefreshing={isRefreshing} progress={progress} shouldTrigger={shouldTrigger}>
      <div className="min-h-screen" style={{ paddingBottom: '220px' }}>
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-5 pb-2 safe-area-top">
          <h1 className="text-xl font-extrabold text-foreground tracking-tight">Explore</h1>
          <div className="flex items-center gap-2">
            <button
              onClick={openChat}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-primary/20 to-primary/10 border border-primary/20 transition-all active:scale-95"
            >
              <Sparkles className="w-3.5 h-3.5 text-primary" />
              <span className="text-[11px] font-bold text-primary">Ask AI</span>
            </button>
          </div>
        </div>

        {/* Search */}
        <section className="px-5 py-3">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search songs, artists, videos..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-16 h-12 bg-muted/50 border-border/50 rounded-2xl text-sm"
            />
            <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1">
              {searchQuery && <button onClick={handleClearSearch} className="p-1.5 rounded-full hover:bg-card"><X className="w-4 h-4 text-muted-foreground" /></button>}
              <button className="p-1.5 rounded-full hover:bg-card"><Mic className="w-4 h-4 text-muted-foreground" /></button>
            </div>
          </div>
        </section>

        {/* Search Results */}
        {showSearchResults && (
          <section className="px-5 py-3">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-bold">Results</h2>
              <button onClick={handleClearSearch} className="text-sm text-primary font-semibold">Clear</button>
            </div>
            {isSearching ? (
              <div className="space-y-1">{Array.from({ length: 5 }).map((_, i) => <SongRowSkeleton key={i} />)}</div>
            ) : (
              <div>
                {searchResults.map((v, i) => (
                  <div key={v.id} className="flex items-center gap-1">
                    <div className="flex-1">
                      <TrendingRow video={v} rank={i + 1} onPlay={() => handlePlayVideo(v)} />
                    </div>
                    <button
                      onClick={() => handleWatchVideo(v)}
                      className="p-2 rounded-full hover:bg-muted transition-colors flex-shrink-0"
                      title="Watch video"
                    >
                      <Video className="w-4 h-4 text-muted-foreground" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {error && !showSearchResults && (
          <section className="px-5 py-8 text-center">
            <AlertCircle className="w-10 h-10 text-destructive mx-auto mb-3" />
            <p className="text-muted-foreground mb-3">{error}</p>
            <Button onClick={refresh} className="rounded-full gap-2"><RefreshCw className="w-4 h-4" />Try Again</Button>
          </section>
        )}

        {!showSearchResults && (
          <>
            {/* Community Link */}
            <section className="px-5 py-2">
              <button
                onClick={() => navigate('/community')}
                className="w-full rounded-2xl p-4 bg-gradient-to-r from-accent/20 to-primary/10 border border-primary/20 flex items-center gap-3 transition-all active:scale-[0.98]"
              >
                <Users className="w-6 h-6 text-primary" />
                <div className="text-left flex-1">
                  <p className="text-sm font-bold text-foreground">Community Mixes</p>
                  <p className="text-xs text-muted-foreground">Browse public playlists from other users</p>
                </div>
                <ChevronRight className="w-5 h-5 text-muted-foreground" />
              </button>
            </section>

            {/* AI Recommendations Hero Banner */}
            <section className="px-5 py-2">
              <div onClick={openChat} className="rounded-2xl overflow-hidden relative cursor-pointer transition-transform active:scale-[0.98]" style={{ minHeight: '140px' }}>
                <img src={exploreAiPicks} alt="AI Recommendations" className="absolute inset-0 w-full h-full object-cover" loading="lazy" />
                <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/40 to-transparent" />
                <div className="relative p-5 flex flex-col justify-center h-full" style={{ minHeight: '140px' }}>
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-8 h-8 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
                      <Brain className="w-4 h-4 text-white" />
                    </div>
                    <div className="px-2 py-0.5 rounded-full bg-white/20 backdrop-blur-sm">
                      <span className="text-[10px] font-bold text-white flex items-center gap-1">
                        <Wand2 className="w-3 h-3" /> AI Curated
                      </span>
                    </div>
                  </div>
                  <p className="text-lg font-extrabold text-white leading-tight">Chat with AI</p>
                  <p className="text-xs text-white/70 mt-1">Get personalized recommendations & create playlists</p>
                </div>
              </div>
            </section>

            {/* Music Videos Section */}
            {trending.length > 0 && (
              <section className="py-3">
                <div className="flex items-center justify-between px-5 mb-3">
                  <div className="flex items-center gap-2">
                    <Video className="w-5 h-5 text-primary" />
                    <h2 className="text-base font-bold">Music Videos</h2>
                  </div>
                  <button className="text-sm text-primary font-semibold flex items-center gap-1">
                    See all <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex gap-3 overflow-x-auto scrollbar-hide px-5 pb-2">
                  {trending.slice(0, 8).map((v) => (
                    <button
                      key={v.id}
                      onClick={() => handleWatchVideo(v)}
                      className="min-w-[200px] max-w-[200px] group text-left flex-shrink-0"
                    >
                      <div className="relative aspect-video rounded-2xl overflow-hidden mb-2 bg-muted">
                        <img src={v.thumbnail} alt={v.title} className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" loading="lazy" />
                        <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <div className="w-12 h-12 rounded-full bg-white/30 backdrop-blur-sm flex items-center justify-center">
                            <Play className="w-5 h-5 text-white ml-0.5" fill="currentColor" />
                          </div>
                        </div>
                        <div className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 bg-black/60 rounded text-[10px] text-white font-medium">{v.duration}</div>
                        <div className="absolute top-1.5 left-1.5 p-1 bg-black/50 rounded-full">
                          <Video className="w-3 h-3 text-white" />
                        </div>
                      </div>
                      <p className="text-sm font-semibold truncate text-foreground">{v.title}</p>
                      <p className="text-xs text-muted-foreground truncate mt-0.5">{v.channelTitle}</p>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Trending Songs */}
            {trending.length > 0 && (
              <section className="py-3">
                <div className="flex items-center gap-2 px-5 mb-3">
                  <div className="relative">
                    <img src={exploreTrending} alt="" className="w-8 h-8 rounded-lg object-cover" />
                    <TrendingUp className="w-3.5 h-3.5 text-white absolute bottom-0 right-0 bg-primary rounded-full p-0.5" />
                  </div>
                  <h2 className="text-base font-bold">Trending Now</h2>
                </div>
                <div className="flex gap-3 overflow-x-auto scrollbar-hide px-5 pb-2">
                  {trending.slice(0, 10).map((v) => <ExploreCard key={v.id} video={v} onPlay={() => handlePlayVideo(v)} />)}
                </div>
              </section>
            )}

            {/* Moods & Genres - VERTICAL GRID */}
            <section className="py-3">
              <div className="flex items-center justify-between px-5 mb-3">
                <div className="flex items-center gap-2">
                  <Palette className="w-5 h-5 text-primary" />
                  <h2 className="text-base font-bold">Moods & Genres</h2>
                </div>
                <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-muted">
                  <Tag className="w-3 h-3 text-muted-foreground" />
                  <span className="text-[10px] font-medium text-muted-foreground">{moodGenres.length} genres</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 px-5">
                {moodGenres.map((mood) => (
                  <button
                    key={mood.name}
                    onClick={() => searchByGenre(`${mood.name} music`)}
                    className={cn(
                      "relative rounded-2xl overflow-hidden text-left transition-all active:scale-95",
                      selectedGenre === `${mood.name} music` && "ring-2 ring-primary"
                    )}
                    style={{ minHeight: '90px' }}
                  >
                    {mood.image ? (
                      <>
                        <img src={mood.image} alt={mood.name} className="absolute inset-0 w-full h-full object-cover" loading="lazy" />
                        <div className="absolute inset-0 bg-black/40" />
                      </>
                    ) : (
                      <div className={cn("absolute inset-0", mood.gradient)} />
                    )}
                    <div className="relative p-3 flex flex-col justify-end h-full" style={{ minHeight: '90px' }}>
                      <h3 className="text-sm font-bold text-white drop-shadow-lg">{mood.name}</h3>
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {/* For Every Mood - VERTICAL GRID */}
            <section className="py-3">
              <div className="flex items-center gap-2 px-5 mb-3">
                <Sparkles className="w-5 h-5 text-primary" />
                <h2 className="text-base font-bold">For every mood</h2>
              </div>
              <div className="grid grid-cols-2 gap-3 px-5">
                {scenarioPlaylists.map((scenario) => (
                  <button
                    key={scenario.name}
                    onClick={() => searchByGenre(scenario.query)}
                    className={cn(
                      "rounded-2xl overflow-hidden text-left transition-all active:scale-95 relative",
                      selectedGenre === scenario.query && "ring-2 ring-primary"
                    )}
                    style={{ minHeight: '80px' }}
                  >
                    <img src={scenario.image} alt={scenario.name} className="absolute inset-0 w-full h-full object-cover" loading="lazy" />
                    <div className="absolute inset-0 bg-black/30" />
                    <div className="relative p-3 flex flex-col justify-end h-full" style={{ minHeight: '80px' }}>
                      <div className="flex items-center gap-1.5 mb-1">
                        <div className="px-2 py-0.5 rounded-full" style={{ backgroundColor: `${scenario.tagColor}60` }}>
                          <span className="text-[10px] font-bold text-white">{scenario.name}</span>
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {/* Radio Stations */}
            <section className="px-5 py-3">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Radio className="w-5 h-5 text-primary" />
                  <h2 className="text-base font-bold">Radio Stations</h2>
                </div>
                <span className="text-[10px] font-medium text-muted-foreground px-2 py-1 rounded-full bg-muted">
                  {radioStations.length} stations
                </span>
              </div>
              <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-2">
                {radioStations.map((station) => (
                  <button
                    key={station.id}
                    onClick={() => handlePlayRadio(station)}
                    disabled={loadingRadio === station.id}
                    className="min-w-[120px] max-w-[120px] flex-shrink-0 rounded-2xl overflow-hidden relative transition-all active:scale-95"
                    style={{ minHeight: '100px' }}
                  >
                    <div className="absolute inset-0" style={{ background: `linear-gradient(135deg, ${station.color}, ${station.color}80)` }} />
                    <div className="relative p-3 flex flex-col items-center justify-center h-full gap-2" style={{ minHeight: '100px' }}>
                      {loadingRadio === station.id ? (
                        <Loader2 className="w-6 h-6 text-white animate-spin" />
                      ) : (
                        <Radio className="w-6 h-6 text-white" />
                      )}
                      <span className="text-xs font-bold text-white text-center leading-tight">{station.displayName}</span>
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {isLoadingGenre && (
              <section className="px-5 py-3">
                <div className="space-y-1">{Array.from({ length: 5 }).map((_, i) => <SongRowSkeleton key={i} />)}</div>
              </section>
            )}

            {genreResults.length > 0 && !isLoadingGenre && (
              <section className="px-5 py-3">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-base font-bold">{selectedGenre || 'Results'}</h2>
                  <button onClick={clearGenre} className="text-sm text-primary font-semibold">Clear</button>
                </div>
                {genreResults.map((v, i) => (
                  <div key={v.id} className="flex items-center gap-1">
                    <div className="flex-1">
                      <TrendingRow video={v} rank={i + 1} onPlay={() => handlePlayVideo(v)} />
                    </div>
                    <button
                      onClick={() => handleWatchVideo(v)}
                      className="p-2 rounded-full hover:bg-muted transition-colors flex-shrink-0"
                      title="Watch video"
                    >
                      <Video className="w-4 h-4 text-muted-foreground" />
                    </button>
                  </div>
                ))}
              </section>
            )}

            {/* New Releases */}
            {newReleases.length > 0 && (
              <section className="py-3">
                <div className="flex items-center gap-2 px-5 mb-3">
                  <Disc className="w-5 h-5 text-primary" />
                  <h2 className="text-base font-bold">New releases</h2>
                </div>
                <div className="flex gap-3 overflow-x-auto scrollbar-hide px-5 pb-2">
                  {newReleases.slice(0, 10).map((v) => <ExploreCard key={v.id} video={v} onPlay={() => handlePlayVideo(v)} />)}
                </div>
              </section>
            )}

            {/* Top Charts */}
            {trending.length > 5 && (
              <section className="py-3">
                <div className="flex items-center gap-2 px-5 mb-3">
                  <TrendingUp className="w-5 h-5 text-primary" />
                  <h2 className="text-base font-bold">Top Charts</h2>
                </div>
                <div className="flex gap-3 overflow-x-auto scrollbar-hide px-5 pb-2">
                  {trending.slice(0, 10).map((v) => <ExploreCard key={`chart-${v.id}`} video={v} onPlay={() => handlePlayVideo(v)} />)}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </PullToRefresh>
  );
}
