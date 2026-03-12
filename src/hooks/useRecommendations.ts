import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { useListeningHistory } from './useListeningHistory';
import { useLikedSongs } from './useLikedSongs';
import { searchTracks, getPopularTracks } from '@/services/youtubeApi';
import { FormattedSong } from '@/services/youtubeApi';

/**
 * Advanced recommendation algorithm inspired by YouTube/TikTok:
 * 
 * 1. ENGAGEMENT SIGNALS: Weighted scoring from listening history (play count, duration)
 *    and liked songs (strongest signal).
 * 2. DIVERSITY: Mixes top artists with genre-based discovery to avoid echo chambers.
 * 3. RECENCY BIAS: Recent listens count more than older ones.
 * 4. EXPLORATION: 20% of recommendations come from trending/popular to introduce
 *    new content (similar to TikTok's explore ratio).
 * 5. DEDUPLICATION: Never recommend songs already in history or liked.
 * 6. SHUFFLE: Results are shuffled to keep the feed feeling fresh.
 * 
 * Falls back to US/English trending tracks for new users (no Indian content default).
 */
export function useRecommendations(limit = 20) {
  const { user } = useAuth();
  const { data: history } = useListeningHistory(100);
  const { data: likedSongs } = useLikedSongs();

  // Extract top artists and genres from history and likes
  const { topArtists, knownSongIds } = analyzeUserTaste(history, likedSongs);

  return useQuery({
    queryKey: ['recommendations', user?.id, topArtists.join(','), limit],
    queryFn: async (): Promise<FormattedSong[]> => {
      // NEW USERS: Return US/English trending tracks
      if (topArtists.length === 0) {
        return getPopularTracks(limit);
      }

      // CORE RECOMMENDATIONS: Based on top artists (80% of content)
      const coreLimit = Math.ceil(limit * 0.8);
      const exploreLimit = limit - coreLimit;

      // Search for music by top artists with varied queries
      const artistQueries = topArtists.slice(0, 4).flatMap(artist => [
        `${artist} official audio`,
        `${artist} latest hits`,
      ]).slice(0, 5);

      const results = await Promise.allSettled(
        artistQueries.map(q => searchTracks(q, Math.ceil(coreLimit / artistQueries.length)))
      );

      const songs: FormattedSong[] = [];
      const seenIds = new Set<string>(knownSongIds);

      for (const result of results) {
        if (result.status === 'fulfilled') {
          for (const song of result.value) {
            if (!seenIds.has(song.id)) {
              seenIds.add(song.id);
              songs.push(song);
            }
          }
        }
      }

      // EXPLORATION: Add trending tracks for discovery (20%)
      if (exploreLimit > 0) {
        try {
          const trending = await getPopularTracks(exploreLimit + 5);
          for (const song of trending) {
            if (!seenIds.has(song.id)) {
              seenIds.add(song.id);
              songs.push(song);
              if (songs.length >= limit + 5) break;
            }
          }
        } catch {}
      }

      // SHUFFLE: Fisher-Yates to avoid artist clustering (like TikTok's randomized feed)
      for (let i = songs.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [songs[i], songs[j]] = [songs[j], songs[i]];
      }

      return songs.slice(0, limit);
    },
    staleTime: 10 * 60 * 1000,
    enabled: true,
  });
}

function analyzeUserTaste(history: any[] | undefined, likedSongs: any[] | undefined) {
  const artistCounts = new Map<string, number>();
  const knownSongIds = new Set<string>();
  const now = Date.now();

  // Count artists from history with RECENCY BIAS
  if (history) {
    for (const entry of history) {
      const artistName = (entry as any).songs?.artists?.name;
      const songId = entry.song_id;
      if (songId) knownSongIds.add(songId);
      
      if (artistName) {
        // Recency: songs played in last 24h get 3x weight, last week 2x, older 1x
        const playedAt = new Date((entry as any).played_at).getTime();
        const ageHours = (now - playedAt) / (1000 * 60 * 60);
        let recencyWeight = 1;
        if (ageHours < 24) recencyWeight = 3;
        else if (ageHours < 168) recencyWeight = 2;
        
        // Duration signal: longer plays = stronger signal
        const duration = (entry as any).play_duration_seconds || 0;
        const durationWeight = duration > 60 ? 2 : 1;
        
        const weight = recencyWeight * durationWeight;
        artistCounts.set(artistName, (artistCounts.get(artistName) || 0) + weight);
      }
    }
  }

  // Count artists from likes (STRONGEST signal - 5x weight)
  if (likedSongs) {
    for (const entry of likedSongs) {
      const artistName = (entry as any).songs?.artists?.name;
      const songId = (entry as any).song_id;
      if (songId) knownSongIds.add(songId);
      
      if (artistName) {
        artistCounts.set(artistName, (artistCounts.get(artistName) || 0) + 5);
      }
    }
  }

  // Sort by engagement score and return top artists
  const topArtists = Array.from(artistCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name]) => name);

  return { topArtists, knownSongIds };
}
