// MusicBrainz API service for enriching music metadata
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://krwlevjyvjihuhkxpigl.supabase.co';
const PROXY_URL = `${SUPABASE_URL}/functions/v1/musicbrainz-proxy`;

export interface MBRecording {
  id: string;
  title: string;
  score: number;
  length?: number;
  'artist-credit'?: Array<{
    artist: { id: string; name: string; 'sort-name': string };
  }>;
  releases?: Array<{
    id: string;
    title: string;
    date?: string;
    'release-group'?: { id: string; 'primary-type'?: string };
  }>;
}

export interface MBArtist {
  id: string;
  name: string;
  'sort-name': string;
  type?: string;
  country?: string;
  'life-span'?: { begin?: string; end?: string; ended?: boolean };
  tags?: Array<{ name: string; count: number }>;
}

export interface MBRelease {
  id: string;
  title: string;
  date?: string;
  country?: string;
  'release-group'?: { id: string; 'primary-type'?: string };
  'artist-credit'?: Array<{ artist: { id: string; name: string } }>;
  _coverArt?: {
    images: Array<{
      front: boolean;
      thumbnails: { small: string; large: string; '250': string; '500': string; '1200': string };
      image: string;
    }>;
  };
}

async function fetchMB<T>(params: Record<string, string>): Promise<T> {
  const qs = new URLSearchParams(params);
  const response = await fetch(`${PROXY_URL}?${qs}`);

  if (!response.ok) {
    throw new Error(`MusicBrainz proxy failed (${response.status})`);
  }

  return (await response.json()) as T;
}

/** Search recordings by title and optionally artist */
export async function searchRecordings(title: string, artist?: string, limit = 5): Promise<MBRecording[]> {
  let query = `recording:"${title}"`;
  if (artist) query += ` AND artist:"${artist}"`;

  const data = await fetchMB<{ recordings: MBRecording[] }>({
    entity: 'recording',
    query,
    limit: limit.toString(),
  });

  return data.recordings || [];
}

/** Search artists by name */
export async function searchArtists(name: string, limit = 5): Promise<MBArtist[]> {
  const data = await fetchMB<{ artists: MBArtist[] }>({
    entity: 'artist',
    query: `artist:"${name}"`,
    limit: limit.toString(),
  });

  return data.artists || [];
}

/** Get release details including cover art */
export async function getRelease(mbid: string): Promise<MBRelease> {
  return fetchMB<MBRelease>({
    entity: 'release',
    mbid,
    inc: 'artist-credits',
  });
}

/** Get cover art URL for a release */
export async function getCoverArtUrl(releaseId: string): Promise<string | null> {
  try {
    const release = await getRelease(releaseId);
    if (release._coverArt?.images?.length) {
      const front = release._coverArt.images.find(img => img.front);
      const img = front || release._coverArt.images[0];
      return img.thumbnails?.['500'] || img.thumbnails?.large || img.image;
    }
  } catch {
    // Cover art not available
  }
  return null;
}

/** Enrich a track with MusicBrainz metadata (cover art, MBID, etc.) */
export async function enrichTrackMetadata(title: string, artist: string) {
  try {
    const recordings = await searchRecordings(title, artist, 1);
    if (recordings.length === 0) return null;

    const recording = recordings[0];
    const release = recording.releases?.[0];

    let coverArtUrl: string | null = null;
    if (release) {
      coverArtUrl = await getCoverArtUrl(release.id);
    }

    return {
      mbRecordingId: recording.id,
      mbReleaseId: release?.id,
      mbArtistId: recording['artist-credit']?.[0]?.artist?.id,
      coverArtUrl,
      releaseTitle: release?.title,
      releaseDate: release?.date,
    };
  } catch (error) {
    console.warn('MusicBrainz enrichment failed:', error);
    return null;
  }
}
