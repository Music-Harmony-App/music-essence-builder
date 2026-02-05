
# Queue Management Panel & Pull-to-Refresh Fix

## Overview
This plan addresses two issues:
1. **New Feature**: A full-featured queue management panel with drag-and-drop reordering
2. **Bug Fix**: Pull-to-refresh blocking normal scroll-up behavior on the homepage

---

## Part 1: Queue Management Panel

### New Component: `QueuePanel.tsx`

A slide-up drawer/sheet that displays the current playback queue with full management capabilities.

| Feature | Description |
|---------|-------------|
| View Queue | See all songs in the current queue with "Now Playing" highlighted |
| Drag to Reorder | Touch-friendly drag handles for reordering songs |
| Remove Songs | Swipe-to-delete or tap X to remove individual songs |
| Clear Queue | Button to clear entire queue (with confirmation) |
| Save as Playlist | Option to save current queue as a new playlist |
| Play Next | Indicator showing which song plays next |

### Visual Layout

```text
+------------------------------------------+
|  ← Queue                    Clear All    |
+------------------------------------------+
| NOW PLAYING                              |
| ┌────────────────────────────────────┐   |
| │ ▶ 🎵 Song Title                    │   |
| │     Artist Name        3:45    ≡   │   |
| └────────────────────────────────────┘   |
+------------------------------------------+
| NEXT IN QUEUE (5)                        |
| ┌────────────────────────────────────┐   |
| │ 2  🎵 Next Song                    │   |
| │     Artist            4:12    ✕ ≡  │   |
| └────────────────────────────────────┘   |
| ┌────────────────────────────────────┐   |
| │ 3  🎵 Another Song                 │   |
| │     Artist            3:30    ✕ ≡  │   |
| └────────────────────────────────────┘   |
|           ... more songs ...             |
+------------------------------------------+
| [+ Add Songs]        [Save as Playlist]  |
+------------------------------------------+
```

### Implementation Details

**New File: `src/components/QueuePanel.tsx`**
- Uses Vaul drawer (already installed) for the slide-up sheet
- Implements native HTML5 drag-and-drop for reordering (touch-optimized)
- Integrates with PlayerContext for queue state
- Smooth animations for reordering and removal

**PlayerContext Updates**
- Add `moveInQueue(fromIndex: number, toIndex: number)` method
- Add `playFromQueue(index: number)` method to jump to specific song

**Access Points**
1. Add queue button to MiniPlayer (list icon)
2. Add queue button to FullPlayer bottom row
3. Accessible via song options menu ("View Queue")

### Drag-and-Drop Approach

Using native HTML5 drag-and-drop with touch event fallback:
- **Desktop**: Standard drag events with visual feedback
- **Mobile**: Touch events with position tracking
- Visual indicators: Dragging item lifts with shadow, drop zone shows insertion line

---

## Part 2: Pull-to-Refresh Scroll Fix

### Problem Analysis

Current issue in `usePullToRefresh.ts`:
```javascript
// Line 23: Only checks scrollTop === 0
if (containerRef.current && containerRef.current.scrollTop === 0) {
  startY.current = e.touches[0].clientY;
  setIsPulling(true);  // This triggers even when scrolling UP
}
```

When scrolling up from the bottom of the page, the moment `scrollTop` reaches 0, the pull-to-refresh activates and prevents further scroll momentum. The user then can't scroll back up because any upward touch is interpreted as a pull-to-refresh gesture.

### Solution

Add debouncing and velocity detection:

1. **Scroll Position Buffer**: Only activate pull-to-refresh if already at top AND staying at top for a brief moment
2. **Touch Direction Detection**: Only activate if the touch starts while at rest at the top (not during scroll momentum)
3. **Overscroll Guard**: Add a small deadzone at the top where normal scrolling takes priority

**Updated Logic:**
```javascript
const handleTouchStart = useCallback((e: TouchEvent) => {
  const container = containerRef.current;
  if (!container) return;
  
  // Only allow pull-to-refresh if:
  // 1. Already at top (scrollTop <= 2 for tolerance)
  // 2. Not currently scrolling (velocity near zero)
  const isAtTop = container.scrollTop <= 2;
  
  if (isAtTop) {
    startY.current = e.touches[0].clientY;
    touchStartScrollTop.current = container.scrollTop;
    setIsPulling(true);
  }
}, []);

const handleTouchMove = useCallback((e: TouchEvent) => {
  if (!isPulling || isRefreshing) return;
  
  const container = containerRef.current;
  const diff = e.touches[0].clientY - startY.current;
  
  // Key fix: If user is trying to scroll DOWN (diff < 0), let them
  // Only intercept if pulling DOWN (diff > 0) AND truly at top
  if (diff > 0 && container?.scrollTop === 0) {
    const distance = Math.min(diff * 0.5, maxPull);
    setPullDistance(distance);
    if (distance > 10) {
      e.preventDefault(); // Only prevent default after threshold
    }
  } else {
    // User is scrolling normally, cancel pull gesture
    setIsPulling(false);
    setPullDistance(0);
  }
}, [isPulling, isRefreshing, maxPull]);
```

### Additional Safeguard

Add CSS `overscroll-behavior-y: contain` to prevent browser-level overscroll interference:
```css
.pull-to-refresh-container {
  overscroll-behavior-y: contain;
}
```

---

## Files to Create/Modify

| File | Action | Purpose |
|------|--------|---------|
| `src/components/QueuePanel.tsx` | Create | New queue management UI |
| `src/context/PlayerContext.tsx` | Modify | Add `moveInQueue`, `playFromQueue` methods |
| `src/components/MiniPlayer.tsx` | Modify | Add queue button |
| `src/components/FullPlayer.tsx` | Modify | Add queue button |
| `src/hooks/usePullToRefresh.ts` | Modify | Fix scroll blocking issue |
| `src/components/PullToRefresh.tsx` | Modify | Add CSS safeguards |
| `src/index.css` | Modify | Add overscroll CSS rules |

---

## Technical Notes

1. **No New Dependencies**: Using native drag-and-drop APIs instead of installing additional libraries to keep bundle size small
2. **Touch Optimization**: All drag interactions will be tested for mobile touch screens with appropriate hit targets (44px+)
3. **Performance**: Queue list will use virtualization if > 50 items to maintain smooth scrolling
4. **Accessibility**: Keyboard support for reordering (arrow keys when focused on drag handle)

---

## Testing Checklist

- [ ] Queue panel opens/closes smoothly
- [ ] Drag-and-drop works on mobile and desktop
- [ ] Removing songs updates queue correctly
- [ ] "Clear All" shows confirmation before clearing
- [ ] "Save as Playlist" creates new playlist with queue contents
- [ ] Pull-to-refresh only triggers when intentionally pulling from top
- [ ] Normal scrolling up/down works without interference
- [ ] Queue persists across page navigation
