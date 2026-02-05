import { ReactNode, forwardRef } from 'react';
import { Loader2, ArrowDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PullToRefreshProps {
  children: ReactNode;
  pullDistance: number;
  isRefreshing: boolean;
  progress: number;
  shouldTrigger: boolean;
}

export const PullToRefresh = forwardRef<HTMLDivElement, PullToRefreshProps>(
  ({ children, pullDistance, isRefreshing, progress, shouldTrigger }, ref) => {
    return (
       <div ref={ref} className="relative overflow-auto h-full overscroll-y-contain">
        {/* Pull indicator */}
        <div 
          className={cn(
            "absolute left-0 right-0 flex items-center justify-center transition-opacity z-10",
            pullDistance > 0 || isRefreshing ? "opacity-100" : "opacity-0"
          )}
          style={{ 
            top: -60 + pullDistance,
            height: 60,
          }}
        >
          <div 
            className={cn(
              "w-10 h-10 rounded-full bg-secondary border border-border flex items-center justify-center transition-all",
              shouldTrigger && !isRefreshing ? "bg-primary text-primary-foreground" : ""
            )}
            style={{
              transform: `rotate(${progress * 180}deg)`,
            }}
          >
            {isRefreshing ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <ArrowDown 
                className={cn(
                  "w-5 h-5 transition-transform",
                  shouldTrigger ? "rotate-180" : ""
                )} 
              />
            )}
          </div>
        </div>

        {/* Content with transform */}
        <div 
          className="transition-transform duration-150"
          style={{ 
            transform: `translateY(${pullDistance}px)`,
          }}
        >
          {children}
        </div>
      </div>
    );
  }
);

PullToRefresh.displayName = 'PullToRefresh';
