const SUPABASE_URL = 'https://krwlevjyvjihuhkxpigl.supabase.co';
const PROXY_URL = `${SUPABASE_URL}/functions/v1/lastfm-proxy`;

export interface ArtistInfo {
  name?: string;
  bio?: string;
  image?: string;
  genre?: string;
  country?: string;
  style?: string;
  mood?: string;
  website?: string;
  facebook?: string;
  twitter?: string;
  formedYear?: string;
  mbid?: string;
  albums?: Array<{ name: string; year: string; image: string }>;
  source?: string;
}

const cache = new Map<string, { data: ArtistInfo; ts: number }>();
const CACHE_TTL = 10 * 60 * 1000; // 10 minutes

export async function getArtistInfo(artistName: string): Promise<ArtistInfo | null> {
  if (!artistName?.trim()) return null;

  const key = artistName.toLowerCase().trim();
  const cached = cache.get(key);
  if (cached && Date.now() - cached.ts < CACHE_TTL) return cached.data;

  try {
    const params = new URLSearchParams({ artist: artistName, type: 'info' });
    const res = await fetch(`${PROXY_URL}?${params}`);
    if (!res.ok) return null;
    const data: ArtistInfo = await res.json();
    if (Object.keys(data).length === 0) return null;
    cache.set(key, { data, ts: Date.now() });
    return data;
  } catch (err) {
    console.error('getArtistInfo error:', err);
    return null;
  }
}
