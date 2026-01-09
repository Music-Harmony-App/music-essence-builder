import { useQuery } from '@tanstack/react-query';
import { getPopularTracks, searchTracks, getTracksByTag, getNewReleases } from '@/services/youtubeApi';

export function usePopularSongs(limit = 20) {
  return useQuery({
    queryKey: ['songs', 'popular', limit],
    queryFn: () => getPopularTracks(limit),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

export function useSearchSongs(query: string, limit = 20) {
  return useQuery({
    queryKey: ['songs', 'search', query, limit],
    queryFn: () => searchTracks(query, limit),
    enabled: query.length > 0,
    staleTime: 2 * 60 * 1000, // 2 minutes
  });
}

export function useSongsByTag(tag: string, limit = 20) {
  return useQuery({
    queryKey: ['songs', 'tag', tag, limit],
    queryFn: () => getTracksByTag(tag, limit),
    enabled: tag.length > 0,
    staleTime: 5 * 60 * 1000,
  });
}

export function useNewReleases(limit = 20) {
  return useQuery({
    queryKey: ['songs', 'new', limit],
    queryFn: () => getNewReleases(limit),
    staleTime: 5 * 60 * 1000,
  });
}
