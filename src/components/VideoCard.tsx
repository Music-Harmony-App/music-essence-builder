import { Play, Eye } from 'lucide-react';
import { YouTubeVideo } from '@/hooks/useExploreData';
import { usePlayer } from '@/context/PlayerContext';
import { cn } from '@/lib/utils';

interface VideoCardProps {
  video: YouTubeVideo;
  variant?: 'horizontal' | 'vertical';
}

export function VideoCard({ video, variant = 'vertical' }: VideoCardProps) {
  const { playSong } = usePlayer();

  const handlePlay = () => {
    playSong({
      id: `yt-${video.id}`,
      title: video.title,
      artist: video.channelTitle,
      album: 'YouTube Music',
      duration: video.duration,
      albumArt: video.thumbnail,
      youtubeId: video.id,
    });
  };

  if (variant === 'horizontal') {
    return (
      <button
        onClick={handlePlay}
        className="group flex gap-3 p-2 rounded-xl hover:bg-secondary/50 transition-colors w-full text-left"
      >
        <div className="relative w-24 h-16 rounded-lg overflow-hidden bg-secondary flex-shrink-0">
          <img
            src={video.thumbnail}
            alt={video.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute bottom-1 right-1 bg-background/90 px-1 py-0.5 rounded text-[10px] font-medium">
            {video.duration}
          </div>
          <div className="absolute inset-0 bg-background/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <Play className="w-6 h-6 text-foreground" fill="currentColor" />
          </div>
        </div>
        
        <div className="flex-1 min-w-0 py-0.5">
          <p className="text-sm font-medium text-foreground line-clamp-2 leading-tight">
            {video.title}
          </p>
          <p className="text-xs text-muted-foreground mt-1 truncate">
            {video.channelTitle}
          </p>
          <div className="flex items-center gap-1 mt-0.5">
            <Eye className="w-3 h-3 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">{video.viewCount}</span>
          </div>
        </div>
      </button>
    );
  }

  return (
    <button
      onClick={handlePlay}
      className="group flex flex-col gap-2 card-hover min-w-[160px] max-w-[160px]"
    >
      <div className="relative aspect-video rounded-xl overflow-hidden bg-secondary">
        <img
          src={video.thumbnail}
          alt={video.title}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        
        {/* Duration badge */}
        <div className="absolute bottom-2 right-2 bg-background/90 px-1.5 py-0.5 rounded text-xs font-medium">
          {video.duration}
        </div>
        
        {/* Play overlay */}
        <div className="absolute inset-0 bg-background/40 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center">
          <div className="w-10 h-10 rounded-full bg-foreground flex items-center justify-center transform scale-90 group-hover:scale-100 transition-transform">
            <Play className="w-5 h-5 text-background ml-0.5" fill="currentColor" />
          </div>
        </div>
      </div>
      
      <div className="text-left px-1">
        <p className="text-sm font-medium text-foreground line-clamp-2 leading-tight">
          {video.title}
        </p>
        <p className="text-xs text-muted-foreground mt-1 truncate">
          {video.channelTitle}
        </p>
        <div className="flex items-center gap-1 mt-0.5">
          <Eye className="w-3 h-3 text-muted-foreground" />
          <span className="text-xs text-muted-foreground">{video.viewCount}</span>
        </div>
      </div>
    </button>
  );
}
