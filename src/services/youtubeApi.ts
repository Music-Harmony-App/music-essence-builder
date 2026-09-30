// YouTube Music API service using YouTube Data API v3
const SUPABASE_URL = 'https://krwlevjyvjihuhkxpigl.supabase.co';
const PROXY_URL = `${SUPABASE_URL}/functions/v1/youtube-proxy`;

export interface YouTubeVideo {
  id: string;
  snippet: {
    title: string;
    channelTitle: string;
    thumbnails: {
      default: { url: string };
      medium: { url: string };
      high: { url: string };
    };
    publishedAt: string;
  };
  contentDetails?: {
    duration: string;
  };
  statistics?: {
    viewCount: string;
  };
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
  youtubeId?: string;
  plays?: string;
}

export interface FormattedAlbum {
  id: string;
  title: string;
  artist: string;
  albumArt: string;
  releaseDate?: string;
  trackCount?: number;
}

const BLOCKED_TERMS = [
  'bollywood', 'punjabi', 'hindi', 'tamil', 'telugu', 'kollywood', 'tollywood',
  'indian idol', 'desi', 'bhojpuri', 'naat', 'qawwali', 'ghazal',
  'zee music', 't-series', 'saregama', 'tips official', 'yrf',
  'speed records', 'desi music factory',
];

function parseDuration(duration: string): { formatted: string; seconds: number } {
  const match = duration?.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return { formatted: '0:00', seconds: 0 };

  const hours = parseInt(match[1] || '0');
  const minutes = parseInt(match[2] || '0');
  const seconds = parseInt(match[3] || '0');
  const totalSeconds = hours * 3600 + minutes * 60 + seconds;

  if (hours > 0) {
    return {
      formatted: `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`,
      seconds: totalSeconds,
    };
  }

  return {
    formatted: `${minutes}:${seconds.toString().padStart(2, '0')}`,
    seconds: totalSeconds,
  };
}

function formatViewCount(count: string): string {
  const num = parseInt(count || '0');
  if (num >= 1000000000) return `${(num / 1000000000).toFixed(1)}B`;
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
  return count;
}

function cleanSongTitle(title: string): string {
  const patterns = [
    /\s*\(Official\s*(Music\s*)?Video\)/gi,
    /\s*\[Official\s*(Music\s*)?Video\]/gi,
    /\s*\(Official\s*Audio\)/gi,
    /\s*\[Official\s*Audio\]/gi,
    /\s*\(Lyric\s*Video\)/gi,
    /\s*\[Lyric\s*Video\]/gi,
    /\s*\(Lyrics\)/gi,
    /\s*\[Lyrics\]/gi,
    /\s*\(Visualizer\)/gi,
    /\s*\[Visualizer\]/gi,
    /\s*\(Audio\)/gi,
    /\s*\[Audio\]/gi,
    /\s*\(HD\)/gi,
    /\s*\[HD\]/gi,
    /\s*\(HQ\)/gi,
    /\s*\[HQ\]/gi,
    /\s*\(4K\)/gi,
    /\s*\[4K\]/gi,
    /\s*\|\s*Official\s*(Music\s*)?Video/gi,
    /\s*-\s*Official\s*(Music\s*)?Video/gi,
  ];

  let cleaned = title;
  for (const pattern of patterns) cleaned = cleaned.replace(pattern, ' ');
  return cleaned.replace(/\s+/g, ' ').trim();
}

function cleanArtistName(channelTitle: string): string {
  return channelTitle
    .replace(/ - Topic$/, '')
    .replace(/VEVO$/i, '')
    .replace(/Official$/i, '')
    .trim();
}

function shouldKeepVideo(video: YouTubeVideo, originalQuery = ''): boolean {
  const haystack = `${video.snippet.title} ${video.snippet.channelTitle}`.toLowerCase();
  const query = originalQuery.toLowerCase();
  const queryTargetsIndia = BLOCKED_TERMS.some(term => query.includes(term));
  if (queryTargetsIndia) return true;
  return !BLOCKED_TERMS.some(term => haystack.includes(term));
}

function formatVideo(video: YouTubeVideo): FormattedSong {
  const videoId = typeof video.id === 'string' ? video.id : (video.id as any)?.videoId || '';
  const duration = parseDuration(video.contentDetails?.duration || '');

  return {
    id: `yt-${videoId}`,
    title: cleanSongTitle(video.snippet.title),
    artist: cleanArtistName(video.snippet.channelTitle),
    album: 'YouTube Music',
    duration: duration.formatted,
    durationSeconds: duration.seconds,
    albumArt: video.snippet.thumbnails.high?.url || video.snippet.thumbnails.medium?.url || video.snippet.thumbnails.default.url,
    audioUrl: `https://www.youtube.com/watch?v=${videoId}`,
    youtubeId: videoId,
    plays: video.statistics ? formatViewCount(video.statistics.viewCount) : undefined,
  };
}

async function fetchYouTube(params: Record<string, string>): Promise<any> {
  const qs = new URLSearchParams(params);
  const response = await fetch(`${PROXY_URL}?${qs}`);

  if (!response.ok) {
    throw new Error(`YouTube proxy failed (${response.status})`);
  }

  const data = await response.json();
  if (data.error) throw new Error(data.error);
  return data;
}

async function getVideoDetails(videoIds: string[]): Promise<YouTubeVideo[]> {
  if (!videoIds.length) return [];
  const details = await fetchYouTube({ endpoint: 'videos', videoId: videoIds.join(','), maxResults: '50' });
  return details.items || [];
}

export async function searchTracks(query: string, limit = 20): Promise<FormattedSong[]> {
  try {
    const enhancedQuery = query.toLowerCase().includes('official') || query.toLowerCase().includes('music video')
      ? query
      : `${query} official music video`;

    const data = await fetchYouTube({
      endpoint: 'search',
      q: enhancedQuery,
      maxResults: Math.max(limit * 2, 20).toString(),
      regionCode: 'US',
      relevanceLanguage: 'en',
    });

    const videoIds = (data.items || []).map((item: any) => item.id.videoId).filter(Boolean);
    if (!videoIds.length) {
      const { getFallbackSearch } = await import('./fallbackData');
      return getFallbackSearch(query, limit);
    }

    const detailed = await getVideoDetails(videoIds);
    const filtered = detailed.filter(video => shouldKeepVideo(video, query)).map(formatVideo).filter(song => song.durationSeconds > 0);
    return filtered.slice(0, limit);
  } catch {
    const { getFallbackSearch } = await import('./fallbackData');
    return getFallbackSearch(query, limit);
  }
}

export async function getPopularTracks(limit = 20): Promise<FormattedSong[]> {
  try {
    // Use curated English-language queries instead of generic trending
    const queries = ['top hits 2025 2026 popular', 'billboard hot 100 hits', 'pop hits english official'];
    const query = queries[Math.floor(Math.random() * queries.length)];

    const data = await fetchYouTube({
      endpoint: 'search',
      q: query,
      maxResults: Math.max(limit * 2, 20).toString(),
      regionCode: 'US',
      relevanceLanguage: 'en',
    });

    const videoIds = (data.items || []).map((item: any) => item.id?.videoId || item.id).filter(Boolean);
    if (!videoIds.length) {
      const { getFallbackPopular } = await import('./fallbackData');
      return getFallbackPopular(limit);
    }
    const detailed = await getVideoDetails(videoIds);
    return detailed.filter(video => shouldKeepVideo(video)).map(formatVideo).filter(s => s.durationSeconds > 0).slice(0, limit);
  } catch {
    const { getFallbackPopular } = await import('./fallbackData');
    return getFallbackPopular(limit);
  }
}

export async function getTracksByTag(tag: string, limit = 20): Promise<FormattedSong[]> {
  return searchTracks(`${tag} music`, limit);
}

export async function searchAlbums(query: string, limit = 20): Promise<FormattedAlbum[]> {
  const data = await fetchYouTube({
    endpoint: 'albums',
    q: query,
    maxResults: Math.min(limit, 50).toString(),
  });

  const seen = new Set<string>();
  return (data.items || []).flatMap((item: any) => {
    const playlistId = item.id?.playlistId;
    const snippet = item.snippet;
    if (!playlistId || !snippet || seen.has(playlistId)) return [];
    seen.add(playlistId);
    return [{
      id: playlistId,
      title: snippet.title || 'Untitled album',
      artist: snippet.channelTitle || 'Various Artists',
      albumArt: snippet.thumbnails?.high?.url || snippet.thumbnails?.medium?.url || snippet.thumbnails?.default?.url || '',
      releaseDate: snippet.publishedAt,
    } satisfies FormattedAlbum];
  });
}

export async function getYouTubeAlbum(playlistId: string): Promise<{ album: FormattedAlbum; tracks: FormattedSong[] } | null> {
  const [albumResponse, tracksResponse] = await Promise.all([
    fetchYouTube({ endpoint: 'album-details', playlistId }),
    fetchYouTube({ endpoint: 'playlist', playlistId, maxResults: '50' }),
  ]);
  const playlist = albumResponse.items?.[0];
  const items = tracksResponse.items || [];
  if (!playlist || items.length === 0) return null;

  const ids = items
    .map((item: any) => item.contentDetails?.videoId || item.snippet?.resourceId?.videoId)
    .filter((id: unknown): id is string => typeof id === 'string' && id.length > 0);
  const details = await getVideoDetails(ids);
  const detailsById = new Map(details.map(video => [video.id, video]));
  const tracks = ids.flatMap((id: string) => {
    const video = detailsById.get(id);
    return video && shouldKeepVideo(video) ? [formatVideo(video)] : [];
  });
  const snippet = playlist.snippet;
  return {
    album: {
      id: playlistId,
      title: snippet.title || 'Untitled album',
      artist: snippet.channelTitle || 'Various Artists',
      albumArt: snippet.thumbnails?.high?.url || snippet.thumbnails?.medium?.url || snippet.thumbnails?.default?.url || '',
      releaseDate: snippet.publishedAt,
      trackCount: playlist.contentDetails?.itemCount ?? tracks.length,
    },
    tracks,
  };
}

export async function getNewReleases(limit = 20): Promise<FormattedSong[]> {
  return searchTracks('new english music 2026 official', limit);
}

export async function getTrackById(trackId: string): Promise<FormattedSong | null> {
  const youtubeId = trackId.replace('yt-', '');
  const data = await fetchYouTube({ endpoint: 'videos', videoId: youtubeId });
  if (!data.items?.length) return null;
  return formatVideo(data.items[0]);
}