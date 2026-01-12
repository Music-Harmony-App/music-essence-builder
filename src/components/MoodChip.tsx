import { cn } from '@/lib/utils';

interface MoodChipProps {
  name: string;
  isActive?: boolean;
  onClick?: () => void;
  isFirst?: boolean;
}

export function MoodChip({ name, isActive, onClick, isFirst }: MoodChipProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "px-5 py-2.5 rounded-full text-sm font-medium whitespace-nowrap",
        "transition-all duration-300",
        isActive 
          ? "bg-primary text-primary-foreground glow-sm" 
          : isFirst 
            ? "bg-primary/20 text-primary border border-primary/30 hover:bg-primary/30" 
            : "bg-secondary/60 text-secondary-foreground border border-border/30 hover:bg-secondary hover:border-border/50"
      )}
    >
      {name}
    </button>
  );
}