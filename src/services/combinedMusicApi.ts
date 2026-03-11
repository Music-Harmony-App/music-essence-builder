// Combined music API service - YouTube + Jamendo
// YouTube for music videos, Jamendo for free streaming tracks
import { FormattedSong } from './youtubeApi';
import { searchTracks as searchJamendo, getPopularTracks as getJamendoPopular, getTracksByTag as getJamendoByTag, getNewReleases as getJamendoNew } from './jamendoApi';

export interface CombinedSong extends FormattedSong {
  source: 'youtube' | 'jamendo';
  jamendoAudioUrl?: string;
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
    const existingTitles = new Set(results.map(s => s.title.toLowerCase()));
    for (const s of jamendoSongs.value) {
      if (!existingTitles.has(s.title.toLowerCase())) {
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
    const existingTitles = new Set(results.map(s => s.title.toLowerCase()));
    for (const s of jamendoSongs.value) {
      if (!existingTitles.has(s.title.toLowerCase())) {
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
    const existingTitles = new Set(results.map(s => s.title.toLowerCase()));
    for (const s of jamendoSongs.value) {
      if (!existingTitles.has(s.title.toLowerCase())) {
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
    const existingTitles = new Set(results.map(s => s.title.toLowerCase()));
    for (const s of jamendoSongs.value) {
      if (!existingTitles.has(s.title.toLowerCase())) {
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
