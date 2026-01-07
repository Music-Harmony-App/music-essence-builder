// Jamendo API service for fetching free, legal music
// Use Supabase edge function as proxy to avoid CORS issues
const SUPABASE_URL = 'https://krwlevjyvjihuhkxpigl.supabase.co';
const PROXY_URL = `${SUPABASE_URL}/functions/v1/jamendo-proxy`;

export interface JamendoTrack {
  id: string;
  name: string;
  duration: number;
  artist_id: string;
  artist_name: string;
  artist_idstr: string;
  album_name: string;
  album_id: string;
  license_ccurl: string;
  position: number;
  releasedate: string;
  album_image: string;
  audio: string;
  audiodownload: string;
  prourl: string;
  shorturl: string;
  shareurl: string;
  waveform: string;
  image: string;
}

export interface JamendoResponse<T> {
  headers: {
    status: string;
    code: number;
    error_message: string;
    warnings: string;
    results_count: number;
  };
  results: T[];
}

export interface FormattedSong {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: string;
  durationSeconds: number;
  albumArt: string;
  audioUrl: string;
  jamendoId: string;
  artistId: string;
  albumId: string;
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function formatTrack(track: JamendoTrack): FormattedSong {
  return {
    id: `jamendo-${track.id}`,
    title: track.name,
    artist: track.artist_name,
    album: track.album_name,
    duration: formatDuration(track.duration),
    durationSeconds: track.duration,
    albumArt: track.album_image || track.image || 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=300&h=300&fit=crop',
    audioUrl: track.audio,
    jamendoId: track.id,
    artistId: track.artist_id,
    albumId: track.album_id,
  };
}

export async function searchTracks(query: string, limit = 20): Promise<FormattedSong[]> {
  try {
    const params = new URLSearchParams({
      endpoint: 'tracks',
      limit: limit.toString(),
      search: query,
    });

    const response = await fetch(`${PROXY_URL}?${params}`);
    const data: JamendoResponse<JamendoTrack> = await response.json();

    if (data.headers?.code !== 0) {
      console.error('Jamendo API error:', data.headers?.error_message);
      return [];
    }

    return data.results.map(formatTrack);
  } catch (error) {
    console.error('Failed to search tracks:', error);
    return [];
  }
}

export async function getPopularTracks(limit = 20): Promise<FormattedSong[]> {
  try {
    const params = new URLSearchParams({
      endpoint: 'tracks',
      limit: limit.toString(),
      order: 'popularity_week',
    });

    const response = await fetch(`${PROXY_URL}?${params}`);
    const data: JamendoResponse<JamendoTrack> = await response.json();

    if (data.headers?.code !== 0) {
      console.error('Jamendo API error:', data.headers?.error_message);
      return [];
    }

    return data.results.map(formatTrack);
  } catch (error) {
    console.error('Failed to fetch popular tracks:', error);
    return [];
  }
}

export async function getTracksByTag(tag: string, limit = 20): Promise<FormattedSong[]> {
  try {
    const params = new URLSearchParams({
      endpoint: 'tracks',
      limit: limit.toString(),
      tags: tag,
      order: 'popularity_week',
    });

    const response = await fetch(`${PROXY_URL}?${params}`);
    const data: JamendoResponse<JamendoTrack> = await response.json();

    if (data.headers?.code !== 0) {
      console.error('Jamendo API error:', data.headers?.error_message);
      return [];
    }

    return data.results.map(formatTrack);
  } catch (error) {
    console.error('Failed to fetch tracks by tag:', error);
    return [];
  }
}

export async function getNewReleases(limit = 20): Promise<FormattedSong[]> {
  try {
    const params = new URLSearchParams({
      endpoint: 'tracks',
      limit: limit.toString(),
      order: 'releasedate_desc',
    });

    const response = await fetch(`${PROXY_URL}?${params}`);
    const data: JamendoResponse<JamendoTrack> = await response.json();

    if (data.headers?.code !== 0) {
      console.error('Jamendo API error:', data.headers?.error_message);
      return [];
    }

    return data.results.map(formatTrack);
  } catch (error) {
    console.error('Failed to fetch new releases:', error);
    return [];
  }
}

export async function getTrackById(trackId: string): Promise<FormattedSong | null> {
  try {
    const params = new URLSearchParams({
      endpoint: 'tracks',
      id: trackId,
    });

    const response = await fetch(`${PROXY_URL}?${params}`);
    const data: JamendoResponse<JamendoTrack> = await response.json();

    if (data.headers?.code !== 0 || data.results.length === 0) {
      return null;
    }

    return formatTrack(data.results[0]);
  } catch (error) {
    console.error('Failed to fetch track:', error);
    return null;
  }
}
