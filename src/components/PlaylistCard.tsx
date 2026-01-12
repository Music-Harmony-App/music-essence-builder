import { Play } from 'lucide-react';
import { Playlist } from '@/data/mockData';
import { cn } from '@/lib/utils';

const PLACEHOLDER_IMAGE = 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=300&h=300&fit=crop';

interface PlaylistCardProps {
  playlist: Playlist;
  onClick?: () => void;
}

export function PlaylistCard({ playlist, onClick }: PlaylistCardProps) {
  const coverImage = playlist.coverImages?.[0] || PLACEHOLDER_IMAGE;
  
  return (
    <button
      onClick={onClick}
      className="group flex flex-col gap-3 card-hover"
    >
      {/* Single cover image with glass overlay */}
      <div className="relative aspect-square rounded-[20px] overflow-hidden bg-secondary">
        <img
          src={coverImage}
          alt={playlist.name}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
          onError={(e) => {
            (e.target as HTMLImageElement).src = PLACEHOLDER_IMAGE;
          }}
        />
        
        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-background/20 to-transparent" />
        
        {/* Play button */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <div className={cn(
            "w-14 h-14 rounded-full flex items-center justify-center",
            "bg-primary text-primary-foreground",
            "transform scale-75 group-hover:scale-100 transition-transform duration-300",
            "glow-primary"
          )}>
            <Play className="w-6 h-6 ml-1" fill="currentColor" />
          </div>
        </div>

        {/* Song count badge */}
        <div className="absolute top-3 right-3 px-2 py-1 rounded-full bg-background/60 backdrop-blur-sm">
          <span className="text-xs font-medium text-foreground">{playlist.songCount} songs</span>
        </div>
        
        {/* Title at bottom */}
        <div className="absolute bottom-0 left-0 right-0 p-4">
          <p className="text-sm font-bold text-foreground truncate">
            {playlist.name}
          </p>
        </div>
      </div>
    </button>
  );
}