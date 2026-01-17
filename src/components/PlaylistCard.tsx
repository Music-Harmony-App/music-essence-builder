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
      className="group flex flex-col gap-2 w-full"
    >
      {/* Cover image */}
      <div className="relative aspect-square rounded-xl overflow-hidden bg-secondary">
        <img
          src={coverImage}
          alt={playlist.name}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          onError={(e) => {
            (e.target as HTMLImageElement).src = PLACEHOLDER_IMAGE;
          }}
        />
        
        {/* Play button on hover */}
        <div className="absolute inset-0 flex items-center justify-center bg-background/40 opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="w-12 h-12 rounded-full flex items-center justify-center bg-primary text-primary-foreground">
            <Play className="w-5 h-5 ml-0.5" fill="currentColor" />
          </div>
        </div>
      </div>
      
      {/* Info */}
      <div className="text-left">
        <p className="text-sm font-medium text-foreground truncate">
          {playlist.name}
        </p>
        <p className="text-xs text-muted-foreground">
          {playlist.songCount} songs
        </p>
      </div>
    </button>
  );
}
