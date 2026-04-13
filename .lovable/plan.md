

## VibeStream Complete UI/UX Overhaul

### Problems Identified

1. **Homepage is broken** — Quick Picks show only skeleton loaders (data not loading or rendering), most sections are empty, Mood Mixes are at the top with nothing below
2. **Design feels amateur** — generic cards, no visual hierarchy, no immersive feel, doesn't resemble YouTube Music or Spotify
3. **Albums page shows individual songs**, not real album collections with tracklists
4. **Library page is over-engineered** — too many dropdowns, view modes, and options cluttering a simple screen
5. **Reels page uses album art thumbnails** instead of feeling like a real short-form video experience
6. **Font and spacing** need refinement for a native mobile app feel

### Plan

#### 1. Fix Homepage — Make It Actually Work and Look Premium

**Rewrite `src/pages/Home.tsx`** with a YouTube Music-inspired layout:

- **Header**: Simplified — just "VibeStream" logo + search icon + avatar. Remove bell icon
- **Quick Picks**: Fix the data loading issue (the `isLoading` check gates rendering but `filteredSongs` may be empty even when loaded). Show a 2-column grid of compact rows (album art + title + artist) — 6 items max
- **For You**: Large horizontal scroll cards (160px wide) with rounded corners and subtle shadow
- **Recently Played**: Compact vertical list, max 4 items
- **Trending**: Horizontal scroll, different card size from For You (wider, landscape ratio like YouTube Music)
- **Mood Mixes**: Move below trending, use gradient cards with subtle text
- **Remove**: Mood filter chips from the top (they add clutter and don't match YT Music/Spotify). Keep mood as a section instead
- **Add loading fallback**: When no data loads, show a retry button instead of empty space

**Key fix**: The homepage appears empty because `usePopularSongs` / `useRecommendations` may be failing silently. Add proper error states and ensure the `filteredSongs` array has a fallback.

#### 2. Redesign Albums Page — Real Album Collections

**Rewrite `src/pages/Albums.tsx`**:

- Fetch curated album queries: "top albums 2025", "best new albums", "classic albums"
- Group results