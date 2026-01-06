import { cn } from '@/lib/utils';

interface MoodChipProps {
  name: string;
  isActive?: boolean;
  onClick?: () => void;
}

export function MoodChip({ name, isActive, onClick }: MoodChipProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap",
        "transition-all duration-200",
        isActive 
          ? "bg-foreground/15 text-foreground border border-foreground/20" 
          : "bg-secondary/50 text-secondary-foreground/80 border border-transparent hover:bg-secondary hover:border-border/30"
      )}
    >
      {name}
    </button>
  );
}
