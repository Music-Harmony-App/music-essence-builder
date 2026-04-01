

## VibeStream Homepage Redesign & Bug Fix Plan

### Problem Summary

The homepage is cluttered with 13+ sections, promotional banners, and repetitive content. Indian songs still dominate trending. The layout doesn't resemble YouTube Music or Spotify — it looks like a marketing page, not a music app.

### What Changes

**1. Complete Homepage Redesign (Home.tsx)**

Strip the homepage down to a clean YouTube Music / Spotify-inspired layout:

```text
┌─────────────────────────────┐
│ VibeStream    🔔 🔍 [avatar]│  ← Clean header
├─────────────────────────────┤
│ [Energize] [Relax] [Focus]  │  ← Mood chips (keep)
├─────────────────────────────┤
│ ┌──────┐ ┌──────┐           │
│ │ 🎵   │ │ 🎵   │           │  ← Quick Picks: 2-col grid
│ │ Song │ │ Song │           │    (like YT Music top section)
│ ├──────┤ ├──────┤           │
│ │ 🎵   │ │ 🎵   │           │
│ │ Song │ │ Song │           │
│ └──────┘ └──────┘           │
├─────────────────────────────┤
│ ▶ For You                   │
│ [card] [card] [card] →      │  ← Horizontal scroll cards
├─────────────────────────────┤
│ Recently Played             │
│ 1. Song row                 │  ← Vertical list (5 items)
│ 2. Song row                 │
│ 3. Song row                 │
├─────────────────────────────┤
│ Trending Now                │
│ [card] [card] [card] →      │  ← Horizontal album-art cards
├─────────────────────────────┤
│ Your Playlists              │
│ [card] [card] [card] →      │  ← Horizontal
├─────────────────────────────┤
│ New Releases                │
│ 1. Song row                 │  ← Vertical list
│ 2. Song row                 │
├─────────────────────────────┤
│ Artists for You             │
│ (○) (○) (○) (○) →          │  ← Circular avatars, horizontal
├─────────────────────────────┤
│ Mood Mixes                  │
│ [gradient] [gradient] →     │  ← Horizontal mood cards
└─────────────────────────────┘
```

Key changes:
- Remove the Earnings/Artist Portal/Albums Hub banner section entirely from the homepage (move to Library/Profile)
- Remove duplicate sections (Top Picks duplicates Quick Picks, Explore More duplicates nav)
- Remove "Music Channels" hero banner, "Daily Discover" mixes, "Community & Social" cards
- Add a **2-column compact grid** at the top (like YouTube Music's "Listen again" section) — small rounded-rect cards with thumbnail + title + artist
- Alternate between horizontal carousels and vertical lists naturally
- Reduce total sections from 13 to ~7-8

**2. Fix Indian Song Recommendations**

- In `useRecommendations.ts` and `youtubeApi.ts`: strengthen the blocked terms filter
- Add post-fetch filtering that checks song titles and artist names against a blocklist of common non-English terms
- Ensure `regionCode: 'US'` and `relevanceLanguage: 'en'` are enforced on every YouTube API call
- Add seed queries like "top hits 2024", "billboard hot 100", "pop hits" instead of generic "popular music"

**3. Fix Albums = Real Music Albums**

- Update `/albums` page to show actual album collections (not a search page)
- Use YouTube search for "full album 2024", "new album release" to populate featured albums
- Display as large album art cards with artist name and track count
- Tapping an album navigates to `/album/:id` which shows the tracklist

**4. Clean UI/UX Polish**

- Remove the `ForYouSection` component's horizontal paging layout — replace with a simple horizontal scroll of square cards (like Spotify's "Made for You")
- Make the Quick Picks top grid use compact rows: small thumbnail (48px) + song title + artist, arranged in a 2-column grid
- Remove all emoji icons from section headers (💰, 🎵, 📀, etc.)
- Remove `BugReportButton`, `PersonalMixes`, and `MusicTunerDialog` from homepage (move to settings/profile)
- Ensure consistent spacing: 16px horizontal padding, 12px between sections

### Files to Modify

| File | Change |
|------|--------|
| `src/pages/Home.tsx` | Complete rewrite — clean YT Music layout |
| `src/components/ForYouSection.tsx` | Simplify to horizontal card scroll |
| `src/hooks/useRecommendations.ts` | Stronger English-content filtering |
| `src/services/youtubeApi.ts` | Better search queries, stricter region/language |
| `src/pages/Albums.tsx` | Real album discovery, not search |

### Technical Notes

- The 2-column Quick Picks grid uses `grid grid-cols-2 gap-2` with compact 56px-height rows (thumbnail + text side by side) — exactly like YouTube Music's "Listen again" section
- Horizontal carousels use `overflow-x-auto snap-x snap-mandatory` with `min-w-[140px]` cards
- Vertical lists use the existing `CompactSongRow` component
- No new dependencies needed

