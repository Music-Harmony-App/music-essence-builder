import { useRecommendations } from '@/hooks/useRecommendations';
import { usePlayer } from '@/context/PlayerContext';
import { Play, Pause, Sparkles, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Song } from '@/types/music';
import { Skeleton } from '@/components/ui/skeleton';

function ForYouCard({ song, onClick }: { song: Song; onClick: () => void }) {
  const { currentSong, isPlaying } = usePlayer();
  const isCurrentSong = currentSong?.id === song.id;

  return (
    <button onClick={onClick} className="flex items-center gap-3 w-full text-left py-2 transition-colors rounded-xl hover:bg-muted/40 active:bg-muted/60 px-2">
      <div className="relative w-14 h-14 flex-shrink-0 rounded-xl overflow-hidden bg-muted shadow-sm">
        <img src={song.albumArt} alt={song.title} className="w-full h-full object-cover" loading="lazy" />
        {isCurrentSong && isPlaying && (
          <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
            <div className="flex items-end gap-0.5 h-4">
              <div className="w-0.5 bg-primary-foreground animate-equalizer rounded-full" style={{ animationDelay: '0ms' }} />
              <div className="w-0.5 bg-primary-foreground animate-equalizer rounded-full" style={{ animationDelay: '150ms' }} />
              <div className="w-0.5 bg-primary-foreground animate-equalizer rounded-full" style={{ animationDelay: '300ms' }} />
            </div>
          </div>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className={cn("text-sm font-semibold truncate", isCurrentSong ? "text-primary" : "text-foreground")}>{song.title}</p>
        <p className="text-xs text-muted-foreground truncate">{song.artist}</p>
      </div>
      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
        {isCurrentSong && isPlaying ? (
          <Pause className="w-3.5 h-3.5 text-primary" fill="currentColor" />
        ) : (
          <Play className="w-3.5 h-3.5 text-primary ml-0.5" fill="currentColor" />
        )}
      </div>
    </button>
  );
}

export function ForYouSection() {
  const { data: recommendations, isLoading } = useRecommendations(12);
  const { playSong, setQueue } = usePlayer();

  const songs: Song[] = recommendations?.map((s: any) => ({
    id: s.id, title: s.title, artist: s.artist, album: s.album || 'Single',
    duration: s.duration, albumArt: s.albumArt, audioUrl: s.audioUrl, youtubeId: s.youtubeId,
  })) || [];

  if (isLoading) {
    return (
      <section className="py-3">
        <div className="flex items-center gap-2 px-4 mb-3">
          <Sparkles className="w-5 h-5 text-primary" />
          <h2 className="text-lg font-extrabold text-foreground">For You</h2>
        </div>
        <div className="flex gap-4 overflow-x-auto scrollbar-hide px-4 pb-2">
          {[0, 1].map(page => (
            <div key={page} className="min-w-[calc(100vw-48px)] space-y-1">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 py-2 px-2">
                  <Skeleton className="w-14 h-14 rounded-xl" />
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (songs.length === 0) return null;

  // Group into pages of 4
  const pages: Song[][] = [];
  for (let i = 0; i < songs.length; i += 4) {
    pages.push(songs.slice(i, i + 4));
  }

  const handlePlay = (song: Song) => {
    setQueue(songs);
    playSong(song);
  };

  const handlePlayAll = () => {
    if (songs.length > 0) {
      setQueue(songs);
      playSong(songs[0]);
    }
  };

  return (
    <section className="py-3">
      <div className="flex items-center justify-between px-4 mb-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-primary" />
          <h2 className="text-lg font-extrabold text-foreground">For You</h2>
        </div>
        <button
          onClick={handlePlayAll}
          className="px-4 py-1.5 rounded-full bg-primary/10 text-xs font-bold text-primary hover:bg-primary/20 transition-all active:scale-95"
        >
          Play all
        </button>
      </div>

      <div className="flex gap-4 overflow-x-auto scrollbar-hide px-4 pb-2 snap-x snap-mandatory">
        {pages.map((page, pageIdx) => (
          <div key={pageIdx} className="min-w-[calc(100vw-48px)] snap-start">
            {page.map((song) => (
              <ForYouCard key={song.id} song={song} onClick={() => handlePlay(song)} />
            ))}
          </div>
        ))}
      </div>

      {/* Page indicators */}
      {pages.length > 1 && (
        <div className="flex items-center justify-center gap-1.5 mt-2">
          {pages.map((_, i) => (
            <div key={i} className={cn("w-1.5 h-1.5 rounded-full transition-colors", i === 0 ? "bg-primary" : "bg-muted-foreground/30")} />
          ))}
        </div>
      )}
    </section>
  );
}
