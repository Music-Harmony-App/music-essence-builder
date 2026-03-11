import { useState, useCallback, useRef, useEffect } from 'react';

interface UsePullToRefreshOptions {
  onRefresh: () => Promise<void>;
  threshold?: number;
  maxPull?: number;
  deadZone?: number;
}

export function usePullToRefresh({
  onRefresh,
  threshold = 130,
  maxPull = 160,
  deadZone = 20,
}: UsePullToRefreshOptions) {
  const [isPulling, setIsPulling] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [pullDistance, setPullDistance] = useState(0);
  
  const startY = useRef(0);
  const currentY = useRef(0);
  const containerRef = useRef<HTMLDivElement>(null);
   const wasAtTopOnStart = useRef(false);

  const handleTouchStart = useCallback((e: TouchEvent) => {
     const container = containerRef.current;
     if (!container) return;
     
     // Only allow pull-to-refresh if truly at the top (with small tolerance)
     const isAtTop = container.scrollTop <= 2;
     wasAtTopOnStart.current = isAtTop;
     
     if (isAtTop) {
      startY.current = e.touches[0].clientY;
      setIsPulling(true);
    }
  }, []);

  const handleTouchMove = useCallback((e: TouchEvent) => {
    if (!isPulling || isRefreshing) return;
    
     const container = containerRef.current;
     if (!container) return;
     
    currentY.current = e.touches[0].clientY;
    const diff = currentY.current - startY.current;
    
      // Key fix: Only intercept if:
      // 1. User is pulling down (diff > 0)
      // 2. Was at top when touch started
      // 3. Container is still at top
      // 4. Past the dead zone
      if (diff > deadZone && wasAtTopOnStart.current && container.scrollTop <= 2) {
       // Apply resistance to the pull
       const resistance = 0.4;
       const distance = Math.min((diff - deadZone) * resistance, maxPull);
       setPullDistance(distance);
       
        // Only prevent default after a meaningful pull threshold
        if (distance > 15) {
         e.preventDefault();
       }
      } else if (diff <= deadZone && wasAtTopOnStart.current) {
        // In dead zone, do nothing - allow normal scroll behavior
      } else {
        // User is scrolling normally or trying to scroll up, cancel pull gesture
        setIsPulling(false);
        setPullDistance(0);
     }
  }, [isPulling, isRefreshing, maxPull, deadZone]);

  const handleTouchEnd = useCallback(async () => {
    if (!isPulling) return;
    
    if (pullDistance >= threshold && !isRefreshing) {
      setIsRefreshing(true);
      setPullDistance(60); // Keep showing the spinner
      
      try {
        await onRefresh();
      } finally {
        setIsRefreshing(false);
        setPullDistance(0);
      }
    } else {
      setPullDistance(0);
    }
    
    setIsPulling(false);
     wasAtTopOnStart.current = false;
  }, [isPulling, pullDistance, threshold, isRefreshing, onRefresh]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    container.addEventListener('touchstart', handleTouchStart, { passive: true });
    container.addEventListener('touchmove', handleTouchMove, { passive: false });
    container.addEventListener('touchend', handleTouchEnd);

    return () => {
      container.removeEventListener('touchstart', handleTouchStart);
      container.removeEventListener('touchmove', handleTouchMove);
      container.removeEventListener('touchend', handleTouchEnd);
    };
  }, [handleTouchStart, handleTouchMove, handleTouchEnd]);

  const progress = Math.min(pullDistance / threshold, 1);
  const shouldTrigger = pullDistance >= threshold;

  return {
    containerRef,
    pullDistance,
    isRefreshing,
    progress,
    shouldTrigger,
  };
}
