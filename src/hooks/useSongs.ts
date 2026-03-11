import { useQuery } from '@tanstack/react-query';
import { searchTracks as ytSearch, getPopularTracks as ytPopular, getTracksByTag as ytByTag, getNewReleases as ytNew } from '@/services/youtubeApi';
import { searchTracks as jSearch, getPopularTracks as jPopular, getTracksByTag as jByTag, getNewReleases as jNew } from '@/services/jamendoApi';

// YouTube primary, Jamendo fallback
async function popularWithFallback(limit: number) {
  try { return await ytPopular(limit); } catch { return jPopular(limit); }
}
async function searchWithFallback(query: string, limit: number) {
  try { return await ytSearch(query, limit); } catch { return jSearch(query, limit); }
}
async function tagWithFallback(tag: string, limit: number) {
  try { return await ytByTag(tag, limit); } catch { return jByTag(tag, limit); }
}
async function newWithFallback(limit: number) {
  try { return await ytNew(limit); } catch { return jNew(limit); }
}

export function usePopularSongs(limit = 20) {
  return useQuery({
    queryKey: ['songs', 'popular', limit],
    queryFn: () => popularWithFallback(limit),
    staleTime: 5 * 60 * 1000,
  });
}

export function useSearchSongs(query: string, limit = 20) {
  return useQuery({
    queryKey: ['songs', 'search', query, limit],
    queryFn: () => searchWithFallback(query, limit),
    enabled: query.length > 0,
    staleTime: 2 * 60 * 1000,
  });
}

export function useSongsByTag(tag: string, limit = 20) {
  return useQuery({
    queryKey: ['songs', 'tag', tag, limit],
    queryFn: () => tagWithFallback(tag, limit),
    enabled: tag.length > 0,
    staleTime: 5 * 60 * 1000,
  });
}

export function useNewReleases(limit = 20) {
  return useQuery({
    queryKey: ['songs', 'new', limit],
    queryFn: () => newWithFallback(limit),
    staleTime: 5 * 60 * 1000,
  });
}
