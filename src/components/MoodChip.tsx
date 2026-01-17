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
        "chip whitespace-nowrap flex-shrink-0",
        isActive ? "chip-filled" : "chip-outlined"
      )}
    >
      {name}
    </button>
  );
}
