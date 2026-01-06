import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  showArrow?: boolean;
  action?: string;
  onAction?: () => void;
  className?: string;
}

export function SectionHeader({ 
  title, 
  subtitle, 
  showArrow = true, 
  action,
  onAction,
  className 
}: SectionHeaderProps) {
  return (
    <div className={cn("flex items-center justify-between", className)}>
      <div className="flex items-center gap-3">
        {subtitle && (
          <div className="w-8 h-8 rounded-full bg-secondary overflow-hidden">
            <img 
              src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&h=100&fit=crop"
              alt=""
              className="w-full h-full object-cover"
            />
          </div>
        )}
        <div>
          {subtitle && (
            <p className="text-xs text-muted-foreground uppercase tracking-wide">
              {subtitle}
            </p>
          )}
          <h2 className="text-lg font-semibold text-foreground">{title}</h2>
        </div>
      </div>
      
      {(showArrow || action) && (
        <button 
          onClick={onAction}
          className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          {action && <span>{action}</span>}
          {showArrow && <ChevronRight className="w-5 h-5" />}
        </button>
      )}
    </div>
  );
}
