import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { useListeningHistory } from './useListeningHistory';
import { useLikedSongs } from './useLikedSongs';
import { searchTracks } from '@/services/youtubeApi';
import { getCombinedPopular } from '@/services/combinedMusicApi';
import { FormattedSong } from '@/services/youtubeApi';
import { isBlockedSong, useRecommendationFeedback } from './useRecommendationFeedback';

const EXCLUDED_ARTIST_TERMS = [
  't-series', 'zee music', 'saregama', 'sony music india', 'tips official',
  'yrf', 'speed records', 'desi music factory', 'gaana', 'wynk',
];

const BLOCKED_TITLE_TERMS = [
  'bollywood', 'punjabi mix', 'hindi', 'tamil', 'telugu', 'bhojpuri',
  'tollywood', 'kollywood', 'desi', 'naat', 'qawwali', 'ghazal',
];

export function useRecommendations(limit = 20) {
  const { user } = useAuth();
  const { data: history } = useListeningHistory(100);
  const { data: likedSongs } = useLikedSongs();
  const feedback = useRecommendationFeedback();
  const { topArtists, knownSongIds } = analyzeUserTaste(history, likedSongs);

  return useQuery({
    queryKey: ['recommendations', user?.id, topArtists.join(','), limit, feedback.blockedSongIds, feedback.blockedArtists],
    queryFn: async (): Promise<FormattedSong[]> => {
      if (topArtists.length === 0) {
        const popular = await getCombinedPopular(limit + 20);
        return popular.filter((song) => !isBlockedSong(song, feedback)).slice(0, limit);
      }

      const artistQueries = topArtists.slice(0, 4).flatMap((artist) => [
        `${artist} official music video`,
        `${artist} latest song`,
      ]).slice(0, 6);

      const results = await Promise.allSettled(
        artistQueries.map((query) => searchTracks(query, Math.ceil(limit / Math.max(artistQueries.length, 1)) + 3))
      );

      const songs: FormattedSong[] = [];
      const seenIds = new Set<string>(knownSongIds);

      for (const result of results) {
        if (result.status !== 'fulfilled') continue;
        for (const song of result.value) {
          if (seenIds.has(song.id)) continue;
          const artist = song.artist.toLowerCase();
          const title = song.title.toLowerCase();
          if (EXCLUDED_ARTIST_TERMS.some(term => artist.includes(term))) continue;
          if (BLOCKED_TITLE_TERMS.some(term => title.includes(term))) continue;
          if (isBlockedSong(song, feedback)) continue;
          seenIds.add(song.id);
          songs.push(song);
        }
      }

      const explore = await getCombinedPopular(limit + 10);
      for (const song of explore) {
        if (seenIds.has(song.id)) continue;
        if (isBlockedSong(song, feedback)) continue;
        seenIds.add(song.id);
        songs.push(song);
        if (songs.length >= limit + 6) break;
      }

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

  if (history) {
    for (const entry of history) {
      const artistName = (entry as any).songs?.artists?.name;
      const songId = entry.song_id;
      if (songId) knownSongIds.add(songId);
      if (!artistName) continue;

      const playedAt = new Date((entry as any).played_at).getTime();
      const ageHours = (now - playedAt) / (1000 * 60 * 60);
      let recencyWeight = 1;
      if (ageHours < 24) recencyWeight = 3;
      else if (ageHours < 168) recencyWeight = 2;

      const duration = (entry as any).play_duration_seconds || 0;
      const durationWeight = duration > 60 ? 2 : 1;
      artistCounts.set(artistName, (artistCounts.get(artistName) || 0) + recencyWeight * durationWeight);
    }
  }

  if (likedSongs) {
    for (const entry of likedSongs) {
      const artistName = (entry as any).songs?.artists?.name;
      const songId = (entry as any).song_id;
      if (songId) knownSongIds.add(songId);
      if (artistName) artistCounts.set(artistName, (artistCounts.get(artistName) || 0) + 5);
    }
  }

  const topArtists = Array.from(artistCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name]) => name)
    .filter((name) => !EXCLUDED_ARTIST_TERMS.some(term => name.toLowerCase().includes(term)));

  return { topArtists, knownSongIds };
}