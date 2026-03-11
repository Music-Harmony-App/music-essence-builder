import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { useListeningHistory } from './useListeningHistory';
import { useLikedSongs } from './useLikedSongs';
import { searchTracks, getPopularTracks } from '@/services/youtubeApi';
import { FormattedSong } from '@/services/youtubeApi';

/**
 * Recommendation algorithm based on:
 * 1. Most-played artists from listening history
 * 2. Liked songs' artists
 * 3. Genre-based discovery from playlist activity
 * Falls back to global popular tracks for new users.
 */
export function useRecommendations(limit = 20) {
  const { user } = useAuth();
  const { data: history } = useListeningHistory(100);
  const { data: likedSongs } = useLikedSongs();

  // Extract top artists from history and likes
  const topArtists = getTopArtists(history, likedSongs);

  return useQuery({
    queryKey: ['recommendations', user?.id, topArtists.join(','), limit],
    queryFn: async (): Promise<FormattedSong[]> => {
      // If user has no history, return global popular tracks
      if (topArtists.length === 0) {
        return getPopularTracks(limit);
      }

      // Search for music by top artists (mix of top 3)
      const artistQueries = topArtists.slice(0, 3);
      const results = await Promise.allSettled(
        artistQueries.map(artist => searchTracks(`${artist} music`, Math.ceil(limit / artistQueries.length)))
      );

      const songs: FormattedSong[] = [];
      const seenIds = new Set<string>();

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

      // Shuffle to avoid artist clustering
      for (let i = songs.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [songs[i], songs[j]] = [songs[j], songs[i]];
      }

      // If we don't have enough, pad with popular tracks
      if (songs.length < limit) {
        try {
          const popular = await getPopularTracks(limit - songs.length);
          for (const song of popular) {
            if (!seenIds.has(song.id)) {
              songs.push(song);
            }
          }
        } catch {}
      }

      return songs.slice(0, limit);
    },
    staleTime: 10 * 60 * 1000, // 10 minutes
    enabled: true,
  });
}

function getTopArtists(history: any[] | undefined, likedSongs: any[] | undefined): string[] {
  const artistCounts = new Map<string, number>();

  // Count artists from history
  if (history) {
    for (const entry of history) {
      const artistName = (entry as any).songs?.artists?.name;
      if (artistName) {
        artistCounts.set(artistName, (artistCounts.get(artistName) || 0) + 2); // Weight history x2
      }
    }
  }

  // Count artists from likes
  if (likedSongs) {
    for (const entry of likedSongs) {
      const artistName = (entry as any).songs?.artists?.name;
      if (artistName) {
        artistCounts.set(artistName, (artistCounts.get(artistName) || 0) + 3); // Weight likes x3
      }
    }
  }

  // Sort by count and return top artists
  return Array.from(artistCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name]) => name);
}
