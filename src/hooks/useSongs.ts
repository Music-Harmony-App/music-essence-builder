import { useQuery } from '@tanstack/react-query';
import {
  searchCombined,
  getCombinedPopular,
  getCombinedByTag,
  getCombinedNewReleases,
} from '@/services/combinedMusicApi';

export function usePopularSongs(limit = 20) {
  return useQuery({
    queryKey: ['songs', 'popular', limit],
    queryFn: () => getCombinedPopular(limit),
    staleTime: 5 * 60 * 1000,
  });
}

export function useSearchSongs(query: string, limit = 20) {
  return useQuery({
    queryKey: ['songs', 'search', query, limit],
    queryFn: () => searchCombined(query, limit),
    enabled: query.length > 0,
    staleTime: 2 * 60 * 1000,
  });
}

export function useSongsByTag(tag: string, limit = 20) {
  return useQuery({
    queryKey: ['songs', 'tag', tag, limit],
    queryFn: () => getCombinedByTag(tag, limit),
    enabled: tag.length > 0,
    staleTime: 5 * 60 * 1000,
  });
}

export function useNewReleases(limit = 20) {
  return useQuery({
    queryKey: ['songs', 'new', limit],
    queryFn: () => getCombinedNewReleases(limit),
    staleTime: 5 * 60 * 1000,
  });
}