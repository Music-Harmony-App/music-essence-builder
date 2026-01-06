import { cn } from '@/lib/utils';
import { LucideIcon, Disc3, TrendingUp, Smile } from 'lucide-react';

interface CategoryCardProps {
  icon: LucideIcon;
  title: string;
  onClick?: () => void;
}

export function CategoryCard({ icon: Icon, title, onClick }: CategoryCardProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex flex-col items-start gap-3 p-4 rounded-xl",
        "bg-secondary/50 border border-border/30",
        "transition-all duration-200 hover:bg-secondary hover:border-border/50",
        "min-w-[110px]"
      )}
    >
      <Icon className="w-6 h-6 text-foreground" strokeWidth={1.5} />
      <span className="text-sm font-medium text-foreground">{title}</span>
    </button>
  );
}

export const categories = [
  { icon: Disc3, title: 'New releases' },
  { icon: TrendingUp, title: 'Charts' },
  { icon: Smile, title: 'Moods and genres' },
];
