import { useRecommendations } from '@/hooks/useRecommendations';
import { usePlayer } from '@/context/PlayerContext';
import { Play, Pause, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Song } from '@/types/music';
import { Skeleton } from '@/components/ui/skeleton';

export function ForYouSection() {
  const { data: recommendations, isLoading } = useRecommendations(10);
  const { playSong, setQueue, currentSong, isPlaying } = usePlayer();

  const songs: Song[] = recommendations?.map((s: any) => ({
    id: s.id, title: s.title, artist: s.artist, album: s.album || 'Single',
    duration: s.duration, albumArt: s.albumArt, audioUrl: s.audioUrl, youtubeId: s.youtubeId,
  })) || [];

  if (isLoading) {
    return (
      <section className="pt-4 pb-1">
        <div className="flex items-center gap-1.5 px-4 mb-2">
          <Sparkles className="w-4 h-4 text-primary" />
          <h2 className="text-base font-bold text-foreground">For You</h2>
        </div>
        <div className="flex gap-3 overflow-x-auto scrollbar-hide px-4 pb-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="min-w-[130px]">
              <Skeleton className="aspect-square rounded-xl mb-1.5" />
              <Skeleton className="h-3 w-3/4" />
              <Skeleton className="h-2.5 w-1/2 mt-1" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (!songs.length) return null;

  const handlePlay = (song: Song) => { setQueue(songs); playSong(song); };

  return (
    <section className="pt-4 pb-1">
      <div className="flex items-center justify-between px-4 mb-2">
        <div className="flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-primary" />
          <h2 className="text-base font-bold text-foreground">For You</h2>
        </div>
      </div>
      <div className="flex gap-3 overflow-x-auto scrollbar-hide px-4 pb-2">
        {songs.map((song) => {
          const active = currentSong?.id === song.id;
          return (
            <button key={song.id} onClick={() => handlePlay(song)} className="min-w-[130px] max-w-[130px] flex-shrink-0 group text-left">
              <div className="relative aspect-square rounded-xl overflow-hidden mb-1.5 bg-muted">
                <img src={song.albumArt} alt={song.title} className="w-full h-full object-cover" loading="lazy" />
                <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <div className="w-10 h-10 rounded-full bg-primary/90 flex items-center justify-center">
                    {active && isPlaying ? <Pause className="w-4 h-4 text-primary-foreground" fill="currentColor" /> : <Play className="w-4 h-4 text-primary-foreground ml-0.5" fill="currentColor" />}
                  </div>
                </div>
              </div>
              <p className={cn("text-xs font-semibold truncate", active ? "text-primary" : "text-foreground")}>{song.title}</p>
              <p className="text-[10px] text-muted-foreground truncate">{song.artist}</p>
            </button>
          );
        })}
      </div>
    </section>
  );
}
