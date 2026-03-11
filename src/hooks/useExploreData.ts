import { useState, useEffect, useCallback } from 'react';
import { searchTracks as ytSearch, getPopularTracks as ytPopular, getNewReleases as ytNewReleases, FormattedSong as YTSong } from '@/services/youtubeApi';
import { searchTracks as jSearch, getPopularTracks as jPopular, getNewReleases as jNewReleases, FormattedSong as JSong } from '@/services/jamendoApi';

export type YouTubeVideo = ExploreTrack; // backward compat alias

export interface ExploreTrack {
  id: string;
  title: string;
  channelTitle: string;
  thumbnail: string;
  viewCount: string;
  duration: string;
  publishedAt: string;
  audioUrl?: string;
  source: 'youtube' | 'jamendo';
}

function ytToExplore(song: YTSong): ExploreTrack {
  return {
    id: song.youtubeId || song.id.replace('yt-', ''),
    title: song.title,
    channelTitle: song.artist,
    thumbnail: song.albumArt,
    viewCount: song.plays || '',
    duration: song.duration,
    publishedAt: '',
    audioUrl: song.audioUrl,
    source: 'youtube',
  };
}

function jToExplore(song: JSong): ExploreTrack {
  return {
    id: song.jamendoId || song.id,
    title: song.title,
    channelTitle: song.artist,
    thumbnail: song.albumArt,
    viewCount: '',
    duration: song.duration,
    publishedAt: '',
    audioUrl: song.audioUrl,
    source: 'jamendo',
  };
}

export function useExploreData() {
  const [trending, setTrending] = useState<ExploreTrack[]>([]);
  const [newReleases, setNewReleases] = useState<ExploreTrack[]>([]);
  const [searchResults, setSearchResults] = useState<ExploreTrack[]>([]);
  const [genreResults, setGenreResults] = useState<ExploreTrack[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSearching, setIsSearching] = useState(false);
  const [isLoadingGenre, setIsLoadingGenre] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedGenre, setSelectedGenre] = useState<string | null>(null);

  const fetchExploreData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      // YouTube primary, Jamendo fallback
      const [popular, latest] = await Promise.allSettled([
        ytPopular(20).catch(() => jPopular(20).then(r => r.map(s => ({ ...s, source: 'jamendo' as const })))),
        ytNewReleases(15).catch(() => jNewReleases(15).then(r => r.map(s => ({ ...s, source: 'jamendo' as const })))),
      ]);

      if (popular.status === 'fulfilled') {
        const tracks = popular.value as any[];
        setTrending(tracks.map(t => t.source === 'jamendo' ? jToExplore(t) : ytToExplore(t)));
      }
      if (latest.status === 'fulfilled') {
        const tracks = latest.value as any[];
        setNewReleases(tracks.map(t => t.source === 'jamendo' ? jToExplore(t) : ytToExplore(t)));
      }
      if (popular.status === 'rejected' && latest.status === 'rejected') {
        throw new Error('Failed to load music');
      }
    } catch (err) {
      console.error('Explore data error:', err);
      setError(err instanceof Error ? err.message : 'Failed to load explore data');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { fetchExploreData(); }, [fetchExploreData]);

  const searchYouTube = useCallback(async (query: string) => {
    if (!query.trim()) { setSearchResults([]); return; }
    setIsSearching(true);
    try {
      // YouTube primary
      let results: ExploreTrack[] = [];
      try {
        const ytResults = await ytSearch(query, 20);
        results = ytResults.map(ytToExplore);
      } catch {
        const jResults = await jSearch(query, 20);
        results = jResults.map(jToExplore);
      }
      setSearchResults(results);
    } catch (err) {
      console.error('Search error:', err);
    } finally {
      setIsSearching(false);
    }
  }, []);

  const searchByGenre = useCallback(async (genre: string) => {
    if (selectedGenre === genre) { setSelectedGenre(null); setGenreResults([]); return; }
    setSelectedGenre(genre);
    setIsLoadingGenre(true);

    const tagMap: Record<string, string> = {
      'Chill': 'chillout', 'Workout': 'workout', 'Party': 'party', 'Focus': 'ambient',
      'Sleep': 'relaxation', 'Romance': 'romantic', 'Happy': 'happy', 'Sad': 'sad',
      'Hip-Hop': 'hiphop', 'R&B': 'rnb', 'Pop': 'pop', 'Rock': 'rock',
    };

    const tag = tagMap[genre] || genre.toLowerCase().replace(/[^a-z]/g, '');
    try {
      // YouTube primary for genre search
      const ytResults = await ytSearch(`${genre} music`, 15);
      setGenreResults(ytResults.map(ytToExplore));
    } catch {
      // Jamendo fallback
      try {
        const { getTracksByTag } = await import('@/services/jamendoApi');
        const results = await getTracksByTag(tag, 15);
        setGenreResults(results.map(jToExplore));
      } catch {
        console.error('Genre search error');
      }
    } finally {
      setIsLoadingGenre(false);
    }
  }, [selectedGenre]);

  const clearSearch = useCallback(() => { setSearchResults([]); }, []);
  const clearGenre = useCallback(() => { setSelectedGenre(null); setGenreResults([]); }, []);

  return {
    trending, newReleases, searchResults, genreResults,
    isLoading, isSearching, isLoadingGenre, error, selectedGenre,
    refresh: fetchExploreData, searchYouTube, searchByGenre, clearSearch, clearGenre,
  };
}
