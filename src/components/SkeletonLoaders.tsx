import { cn } from '@/lib/utils';

// Quick Pick Card Skeleton
export function QuickPickSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("quick-pick-card w-full", className)}>
      <div className="w-14 h-14 flex-shrink-0 animate-shimmer" />
      <div className="flex-1 min-w-0 px-3 py-2 space-y-2">
        <div className="h-4 w-3/4 rounded animate-shimmer" />
        <div className="h-3 w-1/2 rounded animate-shimmer" />
      </div>
    </div>
  );
}

// Song Card Skeleton (for horizontal scroll)
export function SongCardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("min-w-[140px] space-y-2", className)}>
      <div className="aspect-square w-[140px] rounded-lg animate-shimmer" />
      <div className="h-4 w-3/4 rounded animate-shimmer" />
      <div className="h-3 w-1/2 rounded animate-shimmer" />
    </div>
  );
}

// Daily Mix Skeleton
export function DailyMixSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("min-w-[156px]", className)}>
      <div className="aspect-square rounded-lg animate-shimmer" />
    </div>
  );
}

// Song Row Skeleton
export function SongRowSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-3 p-2", className)}>
      <div className="w-12 h-12 rounded animate-shimmer flex-shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="h-4 w-3/4 rounded animate-shimmer" />
        <div className="h-3 w-1/2 rounded animate-shimmer" />
      </div>
      <div className="w-10 h-4 rounded animate-shimmer" />
    </div>
  );
}

// Chip Skeleton
export function ChipSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("h-9 w-20 rounded-full animate-shimmer flex-shrink-0", className)} />
  );
}

// Section Header Skeleton
export function SectionHeaderSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("h-6 w-32 rounded animate-shimmer", className)} />
  );
}

// Library Card Skeleton
export function LibraryCardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-3 p-4 rounded-xl bg-surface-container", className)}>
      <div className="w-10 h-10 rounded-xl animate-shimmer" />
      <div className="flex-1 space-y-2">
        <div className="h-4 w-20 rounded animate-shimmer" />
        <div className="h-3 w-12 rounded animate-shimmer" />
      </div>
    </div>
  );
}

// Genre Card Skeleton
export function GenreCardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("aspect-video rounded-lg animate-shimmer", className)} />
  );
}

// Search Result Skeleton
export function SearchResultSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-3 p-3", className)}>
      <div className="w-14 h-14 rounded animate-shimmer flex-shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="h-4 w-2/3 rounded animate-shimmer" />
        <div className="h-3 w-1/3 rounded animate-shimmer" />
      </div>
    </div>
  );
}

// Playlist Card Skeleton  
export function PlaylistCardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("min-w-[140px] space-y-2", className)}>
      <div className="aspect-square w-[140px] rounded-lg animate-shimmer" />
      <div className="h-4 w-3/4 rounded animate-shimmer" />
      <div className="h-3 w-1/2 rounded animate-shimmer" />
    </div>
  );
}

// Full page loading skeleton
export function PageLoadingSkeleton() {
  return (
    <div className="space-y-6 p-4">
      {/* Chips */}
      <div className="flex gap-2 overflow-hidden">
        {Array.from({ length: 6 }).map((_, i) => (
          <ChipSkeleton key={i} />
        ))}
      </div>
      
      {/* Quick picks grid */}
      <div className="grid grid-cols-2 gap-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <QuickPickSkeleton key={i} />
        ))}
      </div>
      
      {/* Section */}
      <div className="space-y-3">
        <SectionHeaderSkeleton />
        <div className="flex gap-3 overflow-hidden">
          {Array.from({ length: 4 }).map((_, i) => (
            <SongCardSkeleton key={i} />
          ))}
        </div>
      </div>
      
      {/* Another section */}
      <div className="space-y-3">
        <SectionHeaderSkeleton />
        <div className="space-y-1">
          {Array.from({ length: 4 }).map((_, i) => (
            <SongRowSkeleton key={i} />
          ))}
        </div>
      </div>
    </div>
  );
}
