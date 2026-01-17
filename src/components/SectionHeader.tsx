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
  showArrow = false, 
  action,
  onAction,
  className 
}: SectionHeaderProps) {
  return (
    <div className={cn("flex items-center justify-between", className)}>
      <div>
        {subtitle && (
          <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">
            {subtitle}
          </p>
        )}
        <h2 className="text-lg font-semibold text-foreground">{title}</h2>
      </div>
      
      {(showArrow || action) && (
        <button 
          onClick={onAction}
          className="flex items-center gap-1 text-sm text-primary font-medium"
        >
          {action && <span>{action}</span>}
          {showArrow && <ChevronRight className="w-4 h-4" />}
        </button>
      )}
    </div>
  );
}
