import { cn } from '@/lib/utils';
import { MoodGenre } from '@/data/mockData';

interface GenreChipProps {
  genre: MoodGenre;
  onClick?: () => void;
  isSelected?: boolean;
}

export function GenreChip({ genre, onClick, isSelected }: GenreChipProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex items-center gap-2 px-4 py-3 rounded-lg",
        "transition-all duration-200",
        "min-w-[140px]",
        isSelected 
          ? "bg-primary/20 border-2 border-primary" 
          : "bg-secondary/60 border border-border/20 hover:bg-secondary"
      )}
    >
      <div className={cn("w-1 h-8 rounded-full", genre.color)} />
      <span className={cn(
        "text-sm font-medium",
        isSelected ? "text-primary" : "text-foreground"
      )}>
        {genre.name}
      </span>
    </button>
  );
}
