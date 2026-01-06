import { Play } from 'lucide-react';
import { Album } from '@/data/mockData';
import { cn } from '@/lib/utils';

interface AlbumCardProps {
  album: Album;
  onClick?: () => void;
}

export function AlbumCard({ album, onClick }: AlbumCardProps) {
  return (
    <button
      onClick={onClick}
      className="group flex flex-col gap-2 card-hover min-w-[140px]"
    >
      <div className="relative aspect-square rounded-xl overflow-hidden bg-secondary">
        <img
          src={album.coverArt}
          alt={album.title}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        
        {/* Play overlay */}
        <div className="absolute inset-0 bg-background/40 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center">
          <div className="w-10 h-10 rounded-full bg-foreground flex items-center justify-center transform scale-90 group-hover:scale-100 transition-transform">
            <Play className="w-5 h-5 text-background ml-0.5" fill="currentColor" />
          </div>
        </div>
      </div>
      
      <div className="text-left px-1">
        <p className="text-sm font-medium text-foreground truncate">
          {album.title}
        </p>
        <p className="text-xs text-muted-foreground truncate">
          {album.type} • {album.artist}
        </p>
      </div>
    </button>
  );
}
