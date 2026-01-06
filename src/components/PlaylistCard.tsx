import { Play } from 'lucide-react';
import { Playlist } from '@/data/mockData';
import { cn } from '@/lib/utils';

interface PlaylistCardProps {
  playlist: Playlist;
  onClick?: () => void;
}

export function PlaylistCard({ playlist, onClick }: PlaylistCardProps) {
  return (
    <button
      onClick={onClick}
      className="group flex flex-col gap-2 card-hover"
    >
      {/* 2x2 Grid of album arts */}
      <div className="relative aspect-square rounded-xl overflow-hidden bg-secondary">
        <div className="grid grid-cols-2 w-full h-full">
          {playlist.coverImages.slice(0, 4).map((img, idx) => (
            <div key={idx} className="relative overflow-hidden">
              <img
                src={img}
                alt=""
                className="w-full h-full object-cover"
              />
            </div>
          ))}
        </div>
        
        {/* Play overlay */}
        <div className="absolute inset-0 bg-background/40 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center">
          <div className="w-12 h-12 rounded-full bg-foreground flex items-center justify-center transform scale-90 group-hover:scale-100 transition-transform">
            <Play className="w-6 h-6 text-background ml-0.5" fill="currentColor" />
          </div>
        </div>
      </div>
      
      <div className="text-left px-1">
        <p className="text-sm font-medium text-foreground truncate">
          {playlist.name}
        </p>
        <p className="text-xs text-muted-foreground truncate">
          {playlist.songCount} songs
        </p>
      </div>
    </button>
  );
}
