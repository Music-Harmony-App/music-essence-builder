import { Play, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

interface DailyMixCardProps {
  title: string;
  description: string;
  gradient: string;
  icon?: React.ReactNode;
  onClick: () => void;
  className?: string;
}

export function DailyMixCard({ 
  title, 
  description, 
  gradient,
  icon,
  onClick,
  className 
}: DailyMixCardProps) {
  return (
    <button
      onClick={onClick}
      className={cn("min-w-[156px] max-w-[156px] group", className)}
    >
      <div className={cn(
        "aspect-square rounded-lg overflow-hidden relative",
        gradient
      )}>
        {/* Dark overlay */}
        <div className="absolute inset-0 bg-black/20" />
        
        {/* Content */}
        <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-white">
          {icon || <Sparkles className="w-8 h-8 mb-2 opacity-80" />}
          <p className="text-base font-bold text-center leading-tight">{title}</p>
        </div>
        
        {/* Play overlay on hover */}
        <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="w-12 h-12 rounded-full bg-primary flex items-center justify-center">
            <Play className="w-5 h-5 text-primary-foreground ml-0.5" fill="currentColor" />
          </div>
        </div>
        
        {/* Description at bottom */}
        <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/60 to-transparent">
          <p className="text-[11px] text-white/80 text-center line-clamp-1">{description}</p>
        </div>
      </div>
    </button>
  );
}

// Predefined gradients for daily mixes
export const mixGradients = [
  'bg-gradient-to-br from-purple-600 to-pink-500',
  'bg-gradient-to-br from-orange-500 to-red-500',
  'bg-gradient-to-br from-green-500 to-teal-500',
  'bg-gradient-to-br from-blue-500 to-cyan-500',
  'bg-gradient-to-br from-indigo-500 to-purple-500',
  'bg-gradient-to-br from-emerald-500 to-lime-500',
  'bg-gradient-to-br from-rose-500 to-orange-400',
  'bg-gradient-to-br from-violet-600 to-indigo-500',
];
