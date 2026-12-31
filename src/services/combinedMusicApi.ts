// Combined music API service - YouTube + Jamendo
// YouTube for music videos, Jamendo for free streaming tracks
import { FormattedSong } from './youtubeApi';
import { searchTracks as searchJamendo, getPopularTracks as getJamendoPopular, getTracksByTag as getJamendoByTag, getNewReleases as getJamendoNew } from './jamendoApi';

export interface CombinedSong extends FormattedSong {
  source: 'youtube' | 'jamendo';
  jamendoAudioUrl?: string;
}

function normalizeTrackPart(value: string | undefined) {
  return (value || '').toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/\s+/g, ' ');
}

export function dedupeCombinedTracks<T extends Pick<FormattedSong, 'title' | 'artist'>>(primary: T[], secondary: T[]) {
  const seen = new Set(primary.map((song) => `${normalizeTrackPart(song.title)}::${normalizeTrackPart(song.artist)}`));
  return secondary.filter((song) => {
    const key = `${normalizeTrackPart(song.title)}::${normalizeTrackPart(song.artist)}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/**
 * Get popular tracks from both YouTube and Jamendo
 * YouTube provides the music videos, Jamendo provides free streamable audio
 */
export async function getCombinedPopular(limit = 20): Promise<CombinedSong[]> {
  const [ytSongs, jamendoSongs] = await Promise.allSettled([
    import('./youtubeApi').then(m => m.getPopularTracks(limit)),
    getJamendoPopular(limit),
  ]);

  const results: CombinedSong[] = [];

  // Add YouTube songs first
  if (ytSongs.status === 'fulfilled') {
    results.push(...ytSongs.value.map(s => ({ ...s, source: 'youtube' as const })));
  }

  // Add Jamendo songs that don't duplicate YouTube results
  if (jamendoSongs.status === 'fulfilled') {
    for (const s of dedupeCombinedTracks(results, jamendoSongs.value)) {
      {
        results.push({
          ...s,
          source: 'jamendo' as const,
          jamendoAudioUrl: s.audioUrl,
        });
      }
    }
  }

  return results.slice(0, limit);
}

/**
 * Search tracks across both platforms
 */
export async function searchCombined(query: string, limit = 20): Promise<CombinedSong[]> {
  const [ytSongs, jamendoSongs] = await Promise.allSettled([
    import('./youtubeApi').then(m => m.searchTracks(query, limit)),
    searchJamendo(query, limit),
  ]);

  const results: CombinedSong[] = [];

  if (ytSongs.status === 'fulfilled') {
    results.push(...ytSongs.value.map(s => ({ ...s, source: 'youtube' as const })));
  }

  if (jamendoSongs.status === 'fulfilled') {
    for (const s of dedupeCombinedTracks(results, jamendoSongs.value)) {
      {
        results.push({
          ...s,
          source: 'jamendo' as const,
          jamendoAudioUrl: s.audioUrl,
        });
      }
    }
  }

  return results.slice(0, limit);
}

/**
 * Get tracks by mood/tag from both platforms
 */
export async function getCombinedByTag(tag: string, limit = 20): Promise<CombinedSong[]> {
  const [ytSongs, jamendoSongs] = await Promise.allSettled([
    import('./youtubeApi').then(m => m.getTracksByTag(tag, limit)),
    getJamendoByTag(tag, limit),
  ]);

  const results: CombinedSong[] = [];

  if (ytSongs.status === 'fulfilled') {
    results.push(...ytSongs.value.map(s => ({ ...s, source: 'youtube' as const })));
  }

  if (jamendoSongs.status === 'fulfilled') {
    for (const s of dedupeCombinedTracks(results, jamendoSongs.value)) {
      {
        results.push({
          ...s,
          source: 'jamendo' as const,
          jamendoAudioUrl: s.audioUrl,
        });
      }
    }
  }

  return results.slice(0, limit);
}

/**
 * Get new releases from both platforms
 */
export async function getCombinedNewReleases(limit = 20): Promise<CombinedSong[]> {
  const [ytSongs, jamendoSongs] = await Promise.allSettled([
    import('./youtubeApi').then(m => m.getNewReleases(limit)),
    getJamendoNew(limit),
  ]);

  const results: CombinedSong[] = [];

  if (ytSongs.status === 'fulfilled') {
    results.push(...ytSongs.value.map(s => ({ ...s, source: 'youtube' as const })));
  }

  if (jamendoSongs.status === 'fulfilled') {
    for (const s of dedupeCombinedTracks(results, jamendoSongs.value)) {
      {
        results.push({
          ...s,
          source: 'jamendo' as const,
          jamendoAudioUrl: s.audioUrl,
        });
      }
    }
  }

  return results.slice(0, limit);
}
