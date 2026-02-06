

# Complete Music Streaming App Frontend Redesign Prompt

## IMPORTANT INSTRUCTIONS FOR LOVABLE

You are tasked with completely redesigning the frontend UI/UX of an existing music streaming app called "VibeStream". The goal is to create a premium, polished, mobile-first music streaming experience that rivals the best apps in the industry. **Delete all existing UI components and rebuild from scratch** using the specifications below. Keep all existing backend integrations, hooks, and API connections intact.

---

## PART 1: GLOBAL DESIGN SYSTEM

### Color Palette (Dark Theme - Primary)
- **Background Primary**: `#0f0f0f` (deep black)
- **Background Secondary**: `#1a1a1a` (elevated surfaces)
- **Background Tertiary**: `#282828` (cards, chips)
- **Accent Color**: User-configurable (default: `#FF3B5C` red accent)
- **Text Primary**: `#FFFFFF`
- **Text Secondary**: `#A0A0A0`
- **Text Tertiary**: `#666666`
- **Border/Divider**: `#333333`
- **Success**: `#1ED760`
- **Error**: `#FF4444`

### Typography
- **App Title**: 24px, Bold, -0.5 letter-spacing
- **Section Headers**: 20px, Bold
- **Card Titles**: 14px, Semibold, single line truncate
- **Subtitles/Artists**: 12px, Regular, `text-secondary`
- **Chips/Buttons**: 13px, Medium
- **Timestamps**: 11px, Regular, `text-tertiary`

### Spacing & Sizing
- **Screen Padding**: 16px horizontal
- **Section Gap**: 24px vertical
- **Card Gap**: 12px
- **Touch Targets**: Minimum 44px × 44px
- **Border Radius**: 
  - Buttons/Chips: 20px (pill shape)
  - Cards: 8px
  - Album Art: 4px
  - Artist Images: 50% (circular)

### Shadows & Elevation
- **Mini-player**: `box-shadow: 0 -4px 20px rgba(0,0,0,0.5)`
- **Modals**: `box-shadow: 0 8px 32px rgba(0,0,0,0.6)`
- **FAB**: `box-shadow: 0 4px 12px rgba(accent,0.4)`

---

## PART 2: NAVIGATION ARCHITECTURE

### Bottom Navigation Bar
**Position**: Fixed bottom, 64px height, `background: #0f0f0f` with subtle top border

**Tabs (5 items, equal width)**:
1. **Home** - House icon (filled when active)
2. **Explore** - Compass icon
3. **Library** - Library/bookmark icon
4. **Upgrade** - Sparkle/premium icon (or hide if premium)
5. **Profile** - User avatar circle (24px)

**Active State**: Icon fills, accent color tint, slight scale (1.05)
**Inactive State**: Outline icon, `text-secondary`

**Behavior**:
- Hide when full-screen player is open
- Slide up animation on scroll up, hide on scroll down (optional)
- 56px safe area above for mini-player

### Top Header Bar
**Height**: 56px
**Layout**: 
- Left: App logo (custom SVG, ~32px) OR back arrow on detail pages
- Center: Page title (only on detail pages)
- Right: Cast icon (24px) + Settings gear (24px) + 16px spacing between

**Behavior**:
- Transparent with blur on scroll for home page
- Solid background on other pages
- Collapse/expand on scroll in detail pages

---

## PART 3: HOME PAGE (Complete Rebuild)

### Structure (Top to Bottom)

#### A. Greeting Header
```
Good morning, [Username]
```
- Dynamic time-based greeting (morning/afternoon/evening/night)
- 24px bold, white text
- Below app header, 16px padding top

#### B. Mood/Filter Chips (Horizontal Scroll)
**Position**: Below greeting, full-width horizontal scroll
**Chip Design**: 
- Height: 36px
- Padding: 0 16px
- Background: `#282828` (inactive), accent color (active)
- Border-radius: 18px (pill)
- Font: 13px medium

**Chips to include**:
```
[Relax] [Energize] [Workout] [Focus] [Commute] [Party] [Sleep] [Romance] [Sad]
```

**Behavior**: Single select, tapping active chip deselects (shows all)

#### C. Quick Picks Section (2-Column Grid)
**Header**: None - this is the immediate content area
**Layout**: 2 columns, 8px gap
**Card Design**:
- Height: 56px
- Background: `#282828`
- Border-radius: 4px
- Left: 56px × 56px album art (no border-radius on left side, 4px on right)
- Right: Song title (14px semibold, truncate) + Artist (12px, `text-secondary`)
- Entire card is tappable (plays song)

**Show**: 6 cards (3 rows × 2 columns) - Recently played + Liked Songs mixed

#### D. "Listen Again" Section
**Header**: "Listen again" (20px bold) + "Play all" text button (right aligned, accent color)
**Layout**: Horizontal scroll, 140px wide cards
**Card Design**:
- Square album art (140px × 140px, 4px border-radius)
- Title below art (14px, semibold, 2 lines max, truncate)
- Artist below title (12px, `text-secondary`, 1 line)
- Hover/tap: Play button overlay (centered, 48px circle, accent bg, white play icon)

**Content**: Last 10 played songs

#### E. "Quick Picks" Section (List View)
**Header**: "Quick picks" + "Play all" button
**Layout**: Vertical list, song rows
**Row Design** (each 64px height):
- Left: Album art (48px × 48px, 4px radius)
- Middle: Title (14px) + Artist • Album (12px secondary)
- Right: Three-dot menu icon (24px)
- Full row tap plays song

**Show**: 4 songs, "Show more" link below

#### F. "Mixed for You" Section (Daily Mixes)
**Header**: "Mixed for you"
**Layout**: Horizontal scroll, 156px wide cards
**Card Design**:
- 156px × 156px gradient background (unique per mix)
- Overlay text: "Mix 1", "Mix 2", etc. (centered, 24px bold)
- Subtitle: Genre description (12px, bottom-left, inside card)
- On tap: Opens playlist view

**Mixes to generate**:
- Mix 1-6 with different genre combinations from listening history

#### G. "Similar to [Artist Name]" Section
**Header**: "Similar to [Most Played Artist]"
**Layout**: Horizontal scroll, 140px cards
**Card Design**: Same as Listen Again cards

#### H. "Trending" Section
**Header**: "Trending" + Fire emoji 🔥
**Layout**: Horizontal scroll
**Card Design**: Same as Listen Again

#### I. "New Releases" Section
**Header**: "New releases"
**Layout**: Horizontal scroll
**Card Variant**: Show "NEW" badge (top-right, red pill, small)

#### J. "Your Playlists" Section (If logged in)
**Header**: "Your playlists" + "+ New" button
**Layout**: Horizontal scroll
**Card Design**: Playlist cards with mosaic cover or custom cover

#### K. Mood Playlists Grid
**Header**: "Moods & moments"
**Layout**: 2-column grid, 4 items visible
**Card Design**:
- 100% width, 80px height
- Gradient background matching mood (purple for chill, orange for energy, etc.)
- Mood name (16px bold, white, bottom-left with padding)
- Tap opens mood-based playlist

---

## PART 4: EXPLORE PAGE (Complete Rebuild)

### Structure

#### A. Search Bar (Sticky Top)
**Design**:
- Full width (minus 32px padding)
- Height: 48px
- Background: `#282828`
- Border-radius: 8px
- Left icon: Search magnifier (20px, `text-secondary`)
- Placeholder: "Search songs, artists, albums..."
- Right icons: 
  - Microphone (voice search, 24px)
  - Waveform icon (hum/sing to search, 24px)

**Tap behavior**: Expands to dedicated search page

#### B. Category Pills (Horizontal Scroll)
**Position**: Below search bar
**Pills**:
```
[New releases] [Charts] [Moods & genres] [Podcasts] [Live] [Videos]
```
**Design**: Same as home mood chips

#### C. "New Albums & Singles" Section
**Header**: "New albums & singles"
**Layout**: Horizontal scroll
**Card Design**: Album cards with release date badge

#### D. "Trending Songs" Section
**Header**: "Trending"
**Layout**: Numbered list (1-20)
**Row Design**:
- Left: Rank number (20px bold, `text-secondary`)
- Album art (48px)
- Title + Artist
- Duration (right)
- Three-dot menu

#### E. "Charts" Section
**Header**: "Charts"
**Layout**: Horizontal scroll of chart cards
**Cards**:
- "Top 100: Global"
- "Top 100: [User's Country]"
- "Viral 50"
- "Top Music Videos"

**Card Design**: 
- 160px × 160px
- Collage of top 4 song covers (2×2 grid)
- Chart name overlay (bottom, gradient fade)

#### F. "Moods & Genres" Grid
**Header**: "Moods & genres"
**Layout**: 2-column grid
**Card Design**:
- Aspect ratio: 16:9
- Gradient background (unique per genre)
- Genre image (right side, artistic)
- Genre name (24px bold, left side)

**Genres to include**:
```
Pop, Hip-Hop, R&B, Rock, Electronic, Jazz, Classical, Country, 
Latin, K-Pop, Indie, Metal, Folk, Reggae, Blues, Workout, Chill, 
Party, Focus, Sleep, Romance, Happy, Sad
```

#### G. "Live & Upcoming" Section
**Header**: "Live & upcoming"
**Layout**: Horizontal scroll
**Card Design**: Live event cards with date/time badges

---

## PART 5: SEARCH PAGE (Dedicated View)

### Default State (No Query)

#### A. Recent Searches
**Header**: "Recent" + "Clear" button (right)
**Layout**: Vertical list
**Row Design**:
- Clock icon (left)
- Search query text
- X button to remove (right)

#### B. Trending Searches
**Header**: "Trending searches"
**Layout**: Vertical list with rank numbers
**Show trending queries with fire icon**

### Active Search State

#### A. Real-time Suggestions
**Layout**: Full-screen overlay
**Sections**:
- "Top result" (large card)
- "Songs" (up to 4 results)
- "Artists" (horizontal scroll of circles)
- "Albums" (horizontal scroll)
- "Playlists" (horizontal scroll)

#### B. Filter Tabs (After Search)
**Tabs**: `[All] [Songs] [Videos] [Artists] [Albums] [Playlists] [Community]`

#### C. Voice Search Modal
**Trigger**: Tap microphone icon
**Design**: 
- Full-screen dark overlay
- Large pulsing microphone icon (center)
- "Listening..." text below
- Waveform animation
- Cancel button (bottom)

#### D. Hum/Sing Search
**Trigger**: Tap waveform icon
**Design**:
- "Play, hum, or sing" instruction
- Recording waveform visualization
- Results show matched songs with confidence %

---

## PART 6: LIBRARY PAGE (Complete Rebuild)

### Top Section

#### A. Filter Chips
```
[Playlists] [Songs] [Albums] [Artists] [Downloads]
```
**Behavior**: Multi-select filtering

#### B. Sort Options (Right Aligned)
**Button**: Grid/List toggle + Sort dropdown
**Sort options**: Recent, A-Z, Artist, Custom

### Main Content (Default: All)

#### A. "Liked Songs" Card (Pinned Top)
**Design**:
- Full width
- Height: 72px
- Gradient background (purple to blue)
- Left: Heart icon (large)
- Right: Song count + Shuffle play button
- Tap: Opens Liked Songs page

#### B. "Downloads" Card
**Design**: Similar to Liked Songs, with download icon

#### C. "Your Playlists" Section
**Layout**: List view (default) or Grid view (toggle)
**Row Design**:
- Playlist cover (56px)
- Playlist name + Song count
- Pin icon (if pinned)
- Downloaded indicator

#### D. "Artists You Follow" Section
**Layout**: Horizontal scroll of artist circles
**Card**: 
- Circular image (80px)
- Artist name below
- Verified badge if applicable

#### E. "Albums in Library" Section
**Layout**: Grid (2 columns)
**Card**: Album art + Title + Artist

---

## PART 7: NOW PLAYING PAGE (Full-Screen Player)

### Entry Animation
**Gesture**: Tap mini-player or swipe up
**Animation**: Slide up from bottom (300ms ease-out)

### Layout

#### A. Top Bar
- Down arrow (left) - minimizes player
- Song origin (center, e.g., "Playing from: Trending")
- Three-dot menu (right)

#### B. Album Art Section
**Size**: Full width minus 48px padding, square
**Position**: Centered, top third of screen
**Features**:
- High-res album art
- Subtle shadow
- Swipe left/right to skip tracks (with animation)
- Double-tap to like
- Long-press for song menu

#### C. Song Info Section
**Layout**: Below album art, left-aligned
- Song title (22px, bold, white)
- Artist name (16px, `text-secondary`, tappable → artist page)
- Album name (14px, `text-tertiary`, tappable → album page)

#### D. Progress Bar
**Design**:
- Full width
- Height: 4px (expands to 8px on touch)
- Background: `#333333`
- Progress: Accent color
- Thumb: 12px circle (hidden until touched)
- Below bar: Current time (left) + Total duration (right)

**Gestures**:
- Drag to seek
- Tap anywhere to jump

#### E. Main Controls Row
**Layout**: Horizontal, evenly spaced, 64px height
**Controls** (left to right):
1. **Shuffle**: Icon toggles active state (accent color when on)
2. **Previous**: Skip to previous (double-tap) / Restart song (single tap)
3. **Play/Pause**: Large circle (64px), accent background, white icon
4. **Next**: Skip to next
5. **Repeat**: Off → All → One (icon changes)

**Gestures**:
- All buttons have scale animation on press

#### F. Secondary Controls Row
**Layout**: Below main controls, smaller icons (24px)
**Controls**:
- Download button
- Like/heart button (toggles)
- Add to playlist button
- Lyrics button
- Cast/Airplay button
- Timer/Sleep button

#### G. Queue Preview (Bottom)
**Design**: 
- "Up next" label
- Next song row (album art + title + artist)
- Tap opens full queue view
- Swipe up gesture opens queue

### Lyrics View (Overlay)
**Trigger**: Tap lyrics button or swipe up from bottom
**Design**:
- Dark overlay background
- Synced lyrics (current line highlighted, large)
- Past lines (dimmed, smaller)
- Future lines (medium opacity)
- Auto-scroll with playback
- Tap line to seek to that point
- Pull down to dismiss

### Queue View (Sheet)
**Trigger**: Swipe up on "Up next" or tap queue button
**Design**:
- Sheet slides up 70% of screen
- Header: "Queue" + "Clear" button
- Current song (highlighted)
- Drag handles for reordering
- Swipe left to remove

---

## PART 8: MINI-PLAYER

### Position
- Fixed above bottom nav
- Height: 64px
- Full width

### Layout (Left to Right)
1. **Album Art**: 48px × 48px, 4px radius
2. **Song Info** (flex grow):
   - Title: 14px, semibold, truncate
   - Artist: 12px, `text-secondary`, truncate
3. **Play/Pause**: 40px circle, accent bg
4. **Next**: 32px icon button

### Progress Indicator
- Thin line (2px) at very top of mini-player
- Shows playback progress
- Accent color

### Gestures
- Tap anywhere (except buttons): Open full player
- Swipe up: Open full player
- Swipe down: Dismiss (stop playback confirmation)
- Swipe left/right on album art: Skip tracks

---

## PART 9: DETAIL PAGES

### Artist Page
**Header**: 
- Large hero image (parallax scroll)
- Artist name overlay (large, bold)
- Verified badge
- Play button + Follow button

**Sections**:
1. Popular songs (top 5, numbered)
2. Albums (horizontal scroll)
3. Singles (horizontal scroll)
4. Featuring (songs they appear on)
5. Similar artists
6. About (expandable bio)

### Album Page
**Header**:
- Album art (large, top)
- Album title
- Artist name (link)
- Year • Song count • Duration
- Play + Shuffle buttons
- Like + Download + Share buttons

**Content**:
- Numbered track list
- Credits section (expandable)
- More by this artist

### Playlist Page
**Header**:
- Playlist cover (large or 4-image grid)
- Playlist name
- Creator name + Avatar
- Song count • Duration
- Play + Shuffle buttons
- Three-dot menu

**Content**:
- Song list (draggable if owner)
- "Add songs" button (if owner)
- Recommended songs section

---

## PART 10: GESTURES & INTERACTIONS

### Global Gestures
| Gesture | Action |
|---------|--------|
| Pull down (at top) | Refresh content |
| Swipe mini-player up | Open full player |
| Swipe player down | Minimize to mini-player |
| Swipe album art left/right | Skip tracks |
| Double-tap album art | Like/unlike song |
| Long-press any song | Open quick actions menu |
| Swipe song row left | Add to queue |
| Swipe song row right | Add to library |

### Haptic Feedback
- Light tap on button press
- Medium tap on successful action (like, add to playlist)
- Selection changed tap on switches

### Animations
- Page transitions: Slide left/right (200ms)
- Modal open: Scale + fade (200ms)
- List items: Stagger fade in (50ms per item)
- Button press: Scale to 0.95 (100ms)
- Skeleton loaders: Shimmer animation
- Pull to refresh: Spin icon, elastic bounce

---

## PART 11: MODALS & SHEETS

### Song Actions Sheet (Long-press/Three-dot)
**Design**: Bottom sheet, slides up
**Actions**:
- Play next
- Add to queue
- Add to playlist (opens sub-sheet)
- Download
- Like/Unlike
- Go to artist
- Go to album
- Share
- Don't recommend

### Add to Playlist Sheet
**Design**: Full-screen modal
**Content**:
- Search playlists
- "Create new playlist" button (top)
- List of user's playlists
- Recently added playlists pinned

### Create Playlist Modal
**Fields**:
- Playlist name input
- Description (optional)
- Cover image upload/generate
- Privacy toggle (Public/Private)

### Sleep Timer Modal
**Options**: 5min, 10min, 15min, 30min, 45min, 1hr, End of track
**Display**: Countdown badge on mini-player when active

---

## PART 12: EMPTY STATES & LOADING

### Empty States (Per Section)
**Design**: 
- Relevant illustration (simple line art)
- Heading text (16px bold)
- Subtext (14px `text-secondary`)
- CTA button (if applicable)

**Examples**:
- Library empty: "Start building your library"
- Search no results: "No results for '[query]'"
- Playlist empty: "Add songs to get started"

### Loading States
**Skeleton Design**:
- Album art: Gray rounded rectangle
- Text: Gray rectangles (100% width for title, 60% for subtitle)
- Shimmer animation (left to right gradient sweep)

**Show skeletons for**:
- 3-4 items per section during load
- Match exact layout of final content

---

## PART 13: PROFILE PAGE

### Layout
**Header**:
- Avatar (80px, circular)
- Username
- Email (or "View profile" link)
- Edit profile button

**Sections**:
- Listening stats (hours this week/month)
- Recent activity
- Public playlists
- Settings shortcuts

---

## PART 14: SETTINGS PAGE

### Sections
1. **Account**: Profile, Email, Password, Sign out
2. **Playback**: 
   - Audio quality (Low/Normal/High/Auto)
   - Crossfade toggle + duration slider
   - Gapless playback toggle
   - Normalize volume toggle
3. **Downloads**:
   - Download quality
   - Download on Wi-Fi only
   - Storage used + Clear button
4. **Appearance**:
   - Theme (Light/Dark/System)
   - Accent color picker (8 preset colors)
5. **Privacy**:
   - Listening activity sharing
   - Clear listening history
6. **About**: 
   - Version
   - Terms of Service (link)
   - Privacy Policy (link)
   - Licenses

---

## PART 15: RESPONSIVE BEHAVIOR

### Mobile (Default: 320px - 428px)
- Single column layouts
- Full-width cards in lists
- 2-column grids where specified

### Tablet (768px+)
- 3-column grids
- Wider horizontal scroll cards
- Side-by-side layout for player (art + controls)

### Desktop (1024px+)
- Sidebar navigation (left, fixed)
- Main content area with max-width
- Full player on right side panel

---

## IMPLEMENTATION NOTES FOR LOVABLE

1. **Keep all existing hooks and API integrations** - only replace UI components
2. **Preserve authentication flow** - update styling only
3. **Maintain all Supabase database connections**
4. **Keep PlayerContext functionality** - update UI that consumes it
5. **Preserve all existing routes** - update page components
6. **Use existing component library** (shadcn/ui) as base, customize styling
7. **Implement all gestures using native touch events** (no additional libraries needed)
8. **Use CSS animations and transitions** (avoid heavy animation libraries)
9. **Test thoroughly on mobile viewport** (375px width as primary)
10. **Ensure proper z-index stacking**: Modals (50) > Player (40) > Nav (30) > Content (0)

---

## FILES TO COMPLETELY REBUILD

| File | Action |
|------|--------|
| `src/pages/Home.tsx` | Complete rebuild per spec |
| `src/pages/Explore.tsx` | Complete rebuild per spec |
| `src/pages/Library.tsx` | Complete rebuild per spec |
| `src/pages/SearchPage.tsx` | Complete rebuild per spec |
| `src/pages/Profile.tsx` | Complete rebuild per spec |
| `src/pages/Settings.tsx` | Complete rebuild per spec |
| `src/components/BottomNav.tsx` | Rebuild with new design |
| `src/components/Header.tsx` | Rebuild with new design |
| `src/components/MiniPlayer.tsx` | Rebuild with gestures |
| `src/components/FullPlayer.tsx` | Rebuild with all features |
| `src/components/SongCard.tsx` | Rebuild with variants |
| `src/components/QueuePanel.tsx` | Rebuild with new design |
| `src/index.css` | Update with new design tokens |

**Create new components**:
- `src/components/QuickPickCard.tsx`
- `src/components/MoodChipSection.tsx`
- `src/components/DailyMixCard.tsx`
- `src/components/ArtistCircle.tsx`
- `src/components/ChartCard.tsx`
- `src/components/GenreMoodCard.tsx`
- `src/components/SkeletonLoaders.tsx`
- `src/components/EmptyStates.tsx`

---

This prompt provides a complete specification for rebuilding the music streaming app frontend with a premium, polished design that incorporates all modern UX patterns including gestures, animations, and responsive layouts. The design maintains the existing app name "VibeStream" and creates a unique visual identity while implementing familiar music streaming interactions users expect also implement the following front end changes Into the web appLovable Project Edit Prompt: YouTube Music CloneProject Goal: To recreate a perfect, fully functional replica of the YouTube Music application, targeting mobile devices, by cloning its entire frontend and backend features. This includes every page, section, button, menu, audio playback feature, and gesture, effectively replacing the existing UI/UX.Frontend Cloning Requirements1. Global UI Elements and Navigation1.1. Sidebar (App Drawer):•Behavior: Must be persistent on desktop views and collapsible on mobile devices. It should slide in/out smoothly with appropriate animations.•Content:•Logo: Display the YouTube Music logo prominently at the top.•Navigation Links: Implement functional links for "Home," "Explore," and "Library."•Sign-in Promotion: Include a section prompting users to sign in to create playlists, get personalized recommendations, etc., with a clear "Sign In" button.1.2. Top Header:•Layout: A consistent top header across all pages.•Elements:•Logo: YouTube Music logo (left-aligned).•Search Bar: A central search input field with the placeholder text "Search songs, albums, artists, podcasts." This should be a functional search bar that initiates a search upon typing and pressing Enter, or clicking a search icon.•Icons (Right-aligned):•Cast Icon: For connecting to external devices.•Settings Icon (Three Dots): Opens a dropdown menu with options (e.g., "Settings," "Terms & privacy," "Help," "Send feedback").•Sign In Button: A prominent button for user authentication.1.3. Player Bar (Persistent Bottom Bar):•Visibility: Always visible at the bottom of the screen when a song is playing.•Controls (Left):•Previous Button: Skips to the previous track.•Play/Pause Button: Toggles playback state.•Next Button: Skips to the next track.•Current Song Information (Center):•Thumbnail: Album art or video thumbnail of the current track.•Title: Name of the current song.•Artist: Name of the artist(s).•Metadata: Display views and likes for the track.•Additional Controls (Right):•Volume/Mute Icon: Controls audio volume and mutes/unmutes playback.•Repeat Button: Toggles repeat modes (off, repeat one, repeat all).•Shuffle Button: Toggles shuffle mode.•Open Player Page Button: Navigates to the full player view.•Progress Bar: A thin, interactive progress bar above the player bar, allowing users to seek within the track.2. Page-Specific UI/UX2.1. Home Page:•Dynamic Content Sections: Implement carousels and grids for various content categories.•"Quick picks": A grid of individual songs, displaying album art, title, and artist. Play buttons should appear on hover/tap.•"Today's biggest hits": Horizontal scrolling carousels featuring curated playlists, showing playlist cover, title, and a brief description (e.g., artists included).•"Tell us which artists you like": An interactive onboarding section to personalize recommendations, potentially with a "Let's go" button.•Themed Carousels: Implement additional horizontal scrolling carousels for categories like "Feeling happy," "New & trending songs," and "Throwback jams," each with relevant content.•Filter Chips: A horizontal, scrollable list of filter chips at the top (e.g., "Podcasts," "Energize," "Feel good," "Workout," "Relax," "Party," "Commute," "Sad," "Romance," "Focus," "Sleep"). These chips should filter the content displayed on the home page dynamically.2.2. Explore Page:•Navigation Buttons: Prominent, clickable buttons for key exploration categories:•"New releases"•"Charts"•"Moods & genres"•"Podcasts"•Content Sections:•"New albums & singles": A grid layout displaying new album and single releases, with cover art, title, and artist.•"Moods & genres": A comprehensive, categorized list of musical moods and genres, each clickable to filter content.•"Popular episodes": A section dedicated to popular podcast episodes, displaying episode title, podcast name, and duration.•"Trending": A list or carousel of currently trending artists and songs.2.3. Library Page:•Authentication Requirement: This page should clearly indicate that signing in is required to access personalized content like playlists, liked songs, and history.•Content (Post-Authentication):•Playlists: Display user-created and saved playlists.•Liked Songs: A collection of songs the user has liked.•History: A list of recently played tracks.2.4. Player Page (Full Screen):•Main Display Area:•Album Art/Video Player: Dominant display of the current track's album art or music video.•Song Details: Clearly visible song title and artist(s), both clickable to navigate to artist/album pages.•Interaction Buttons: Large, accessible Like and Dislike buttons.•Right Sidebar (Tabbed Interface):•"Up Next" Tab: Displays the current playback queue. Includes an "Autoplay" toggle to automatically add similar content.•"Lyrics" Tab: Shows the lyrics of the current song. If lyrics are time-synced, this functionality should be replicated.•"Related" Tab: Provides recommendations for songs, playlists, and other performances based on the current track.3. Interactions and Gestures (Mobile-First Focus)•Hover Effects (Desktop): Implement visual feedback on hover for interactive elements like song cards, buttons, and navigation links (e.g., play buttons appearing, text underlining).•Action Menus (Three Dots): Clicking the three-dot menu icon next to any song or album should open a context-sensitive menu with options such as:•"Start radio"•"Play next"•"Add to queue"•"Add to playlist"•"Go to album"•"Go to artist"•"Share"•Mobile Gestures (Critical for Mobile Replica):•Swipe Down on Player: Swiping down on the full-screen player should minimize it to the mini-player at the bottom.•Swipe Left/Right on Mini-Player: Swiping left or right on the mini-player should navigate to the previous or next track in the queue.•Long Press on Content: Long-pressing on song cards, album covers, or playlist entries should bring up a quick action menu (similar to the three-dot menu).•Pull-to-Refresh: Implement pull-to-refresh functionality on content feeds (e.g., Home, Explore) to load new content.Backend Cloning Requirements•User Authentication: Implement a robust user authentication system (sign-up, login, session management).•Search Engine: A powerful search backend capable of real-time suggestions and accurate results across songs, albums, artists, and podcasts.•Audio Streaming Service:•Secure and efficient audio file storage and delivery.•Playback control (play, pause, skip, seek).•Buffering management for smooth playback.•Support for different audio qualities.•User Library Management:•Database for storing user-created playlists.•System for tracking liked songs.•Playback history tracking.•Recommendation Engine: A sophisticated algorithm to generate personalized recommendations (e.g., "Up Next" mixes, "Related" content) based on user listening habits and preferences.•Content Management System: A system to manage and categorize music, albums, artists, podcasts, and playlists.•API Integration: If external APIs are used for content (e.g., lyrics, artist bios), these integrations must be replicated or replaced with equivalent functionality.Technical Considerations•Mobile-First Design: The entire application must be designed and developed with a mobile-first approach, ensuring optimal performance and user experience on smartphones and tablets.•Responsiveness: The UI must be fully responsive and adapt seamlessly to various screen sizes and orientations (portrait/landscape).•Performance Optimization: The application should be highly optimized for fast loading times, smooth animations, and efficient resource usage.•Accessibility: Adhere to accessibility best practices to ensure the application is usable by individuals with disabilities.•Cross-Browser/Platform Compatibility: Ensure compatibility across major mobile browsers and potentially as a progressive web app (PWA).This prompt aims to provide a comprehensive guide for cloning YouTube Music. Every visual element, interaction, and underlying functionality observed on the live site should be meticulously replicated to achieve a perfect, fully functional replica.    Add all these gestures into the app YouTube Music features several intuitive gestures to help you navigate and control your music without hunting for tiny buttons. 
Playback & Song Navigation
Swipe Left or Right (Album Art): Seamlessly skip to the next song (swipe left) or return to the previous song (swipe right) directly from the "Now Playing" screen.
Double-Tap (Center of Album Art): Instantly "Like" a song, which adds it to your Liked Songs playlist.
Swipe Up (Player Bar): Expands the "Now Playing" screen if you are currently in the mini-player view.
Swipe Down (Now Playing Screen): Minimizes the current song into the mini-player at the bottom so you can browse the app while listening.
Swipe Down (Mini-Player): Dismisses the current queue and stops playback entirely. 
Visuals & Video Mode
Double-Tap (Left/Right Side): When watching a music video, double-tapping the left side rewinds 10 seconds, and the right side skips forward 10 seconds.
Swipe Up (On Video): Quickly enters full-screen mode (landscape).
Swipe Down (On Full-Screen Video): Exits full-screen and returns to the standard player page.
Pinch-to-Zoom: In video mode, use two fingers to zoom in or fill the screen.
Long Press (Anywhere on Video): Activates 2x playback speed until you release your finger. 
Queue & Lyrics
Swipe Up (From Bottom of Player): Opens your Up Next queue and song lyrics.
Tap on Lyrics: In the Timed Lyrics view, tapping a specific line will jump playback directly to that part of the song. 
Would you like to know how to customize the double-tap skip duration or see the keyboard shortcuts for the desktop version?



Navigate YouTube Like Never Before: With These Gestures

YouTube·Jimmy is Promo

7:41
15 Android Gestures Everyone Seems to Have Forgotten!

YouTube·Sillycorns

5:01
YouTube app gestures that make life easy. #apple #iphone #youtubeapp

YouTube·Tech By Thaz

1:00
Show all
Also implement this Frontend design as well YouTube Music UI/UX Documentation1. Global Layout & Navigation•Sidebar (App Drawer):•Persistent on desktop, collapsible on mobile.•Links: Home, Explore, Library.•Sign-in promo section.•Top Header:•Logo (YouTube Music).•Search Bar: Centered, with "Search songs, albums, artists, podcasts" placeholder.•Icons: Cast, Settings (three dots), Sign In button.•Player Bar (Bottom):•Persistent at the bottom when music is playing.•Left: Previous, Play/Pause, Next controls.•Center: Current song info (Thumbnail, Title, Artist, Views, Likes).•Right: Volume/Mute, Repeat, Shuffle, Open Player Page.•Progress Bar: Thin line above the player bar with a seek knob.2. Home Page•Sections:•"Quick picks": Grid of songs with play buttons on hover.•"Today's biggest hits": Horizontal scrolling carousels of playlists.•"Tell us which artists you like": Interactive onboarding section.•"Feeling happy", "New & trending songs", "Throwback jams": Themed carousels.•Chips (Filter Cloud):•Top of the page: Podcasts, Energize, Feel good, Workout, Relax, Party, etc.3. Explore Page•Navigation Buttons:•Large buttons for: New releases, Charts, Moods & genres, Podcasts.•Content Sections:•"New albums & singles": Grid layout.•"Moods & genres": Categorized list of genres.•"Popular episodes": Podcast focus.•"Trending": List of trending artists/songs.4. Player Page (Watch Page)•Main Area:•Large Album Art / Video Player.•Song Title and Artist (clickable).•Like/Dislike buttons.•Right Sidebar (Tabs):•Up Next: Queue of upcoming songs, Autoplay toggle.•Lyrics: Static or time-synced lyrics (if available).•Related: Recommended songs, playlists, and other performances.5. Interactions & Gestures•Hover Effects: Play buttons appear on album art; titles underline.•Action Menus (Three Dots):•Options: Start radio, Play next, Add to queue, Add to playlist, Go to album, Go to artist, Share.•Mobile Gestures (Simulated):•Swipe down on player to minimize to mini-player.•Swipe left/right on mini-player to skip tracks.•Long press on songs for quick action menu.6. Backend Features (Functional Requirements)•Search Engine: Real-time search with suggestions.•Audio Streaming: Playback control, buffering, quality switching.•User Library: Playlists, Liked songs, History (requires Auth).•Recommendation Algorithm: "Mixes" based on current song (Related tab).•Responsive Design: Seamless transition between mobile, tablet, and desktop views.  Delete old Keep the theme and colour scheme and buttons and sections and page style like the profile page style is beautiful I like it So just add to it don't make any dramatic changes but change all the other pages you can delete them start from scratch 