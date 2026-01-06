import { cn } from '@/lib/utils';
import { MoodGenre } from '@/data/mockData';

interface GenreChipProps {
  genre: MoodGenre;
  onClick?: () => void;
}

export function GenreChip({ genre, onClick }: GenreChipProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex items-center gap-2 px-4 py-3 rounded-lg",
        "bg-secondary/60 border border-border/20",
        "transition-all duration-200 hover:bg-secondary",
        "min-w-[140px]"
      )}
    >
      <div className={cn("w-1 h-8 rounded-full", genre.color)} />
      <span className="text-sm font-medium text-foreground">{genre.name}</span>
    </button>
  );
}
