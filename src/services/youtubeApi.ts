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

function parseDuration(duration: string): { formatted: string; seconds: number } {
  // Parse ISO 8601 duration (PT4M13S -> 4:13)
  const match = duration?.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return { formatted: '0:00', seconds: 0 };
  
  const hours = parseInt(match[1] || '0');
  const minutes = parseInt(match[2] || '0');
  const seconds = parseInt(match[3] || '0');
  
  const totalSeconds = hours * 3600 + minutes * 60 + seconds;
  
  if (hours > 0) {
    return { 
      formatted: `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`,
      seconds: totalSeconds 
    };
  }
  return { 
    formatted: `${minutes}:${seconds.toString().padStart(2, '0')}`,
    seconds: totalSeconds 
  };
}

function formatViewCount(count: string): string {
  const num = parseInt(count || '0');
  if (num >= 1000000000) return `${(num / 1000000000).toFixed(1)}B`;
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
  return count;
}

// Clean up song titles by removing common YouTube suffixes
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
    /\s*ft\.\s*/gi,
    /\s*feat\.\s*/gi,
  ];
  
  let cleaned = title;
  for (const pattern of patterns) {
    cleaned = cleaned.replace(pattern, ' ');
  }
  
  // Clean up extra spaces
  return cleaned.replace(/\s+/g, ' ').trim();
}

// Clean up artist name
function cleanArtistName(channelTitle: string): string {
  return channelTitle
    .replace(/ - Topic$/, '')
    .replace(/VEVO$/i, '')
    .replace(/Official$/i, '')
    .trim();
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
  if (data.error) {
    throw new Error(data.error);
  }

  return data;
}

export async function searchTracks(query: string, limit = 20): Promise<FormattedSong[]> {
  try {
    // Prioritize official music videos by appending keywords
    const enhancedQuery = query.toLowerCase().includes('official') || query.toLowerCase().includes('music video')
      ? query
      : `${query} official audio`;

    const data = await fetchYouTube({
      endpoint: 'search',
      q: enhancedQuery,
      maxResults: limit.toString(),
    });

    const videoIds = data.items?.map((item: any) => item.id.videoId).filter(Boolean).join(',');
    if (!videoIds) {
      const { getFallbackSearch } = await import('./fallbackData');
      return getFallbackSearch(query, limit);
    }

    const details = await fetchYouTube({
      endpoint: 'videos',
      videoId: videoIds,
    });

    return details.items?.map(formatVideo) || [];
  } catch {
    const { getFallbackSearch } = await import('./fallbackData');
    return getFallbackSearch(query, limit);
  }
}

export async function getPopularTracks(limit = 20): Promise<FormattedSong[]> {
  try {
    const data = await fetchYouTube({
      endpoint: 'trending',
      maxResults: limit.toString(),
    });
    return data.items?.map(formatVideo) || [];
  } catch {
    const { getFallbackPopular } = await import('./fallbackData');
    return getFallbackPopular(limit);
  }
}

export async function getTracksByTag(tag: string, limit = 20): Promise<FormattedSong[]> {
  return searchTracks(tag + ' music', limit);
}

export async function getNewReleases(limit = 20): Promise<FormattedSong[]> {
  return searchTracks('new music 2026 official', limit);
}

export async function getTrackById(trackId: string): Promise<FormattedSong | null> {
  const youtubeId = trackId.replace('yt-', '');
  const data = await fetchYouTube({
    endpoint: 'videos',
    videoId: youtubeId,
  });

  if (!data.items?.length) return null;
  return formatVideo(data.items[0]);
}
