import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface YouTubeVideo {
  id: string;
  title: string;
  channelTitle: string;
  thumbnail: string;
  viewCount: string;
  duration: string;
  publishedAt: string;
}

export interface ExploreData {
  trending: YouTubeVideo[];
  newReleases: YouTubeVideo[];
  isLoading: boolean;
  error: string | null;
}

// Parse YouTube ISO 8601 duration to readable format
function parseDuration(duration: string): string {
  const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return '0:00';
  
  const hours = parseInt(match[1] || '0');
  const minutes = parseInt(match[2] || '0');
  const seconds = parseInt(match[3] || '0');
  
  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

// Format view count
function formatViewCount(count: string): string {
  const num = parseInt(count);
  if (num >= 1000000000) return `${(num / 1000000000).toFixed(1)}B`;
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
  return count;
}

// Transform YouTube API response to our format
function transformVideos(items: any[]): YouTubeVideo[] {
  return items.map(item => {
    const videoId = item.id?.videoId || item.id;
    const snippet = item.snippet;
    const stats = item.statistics || {};
    const contentDetails = item.contentDetails || {};
    
    return {
      id: videoId,
      title: snippet?.title || 'Unknown Title',
      channelTitle: snippet?.channelTitle || 'Unknown Artist',
      thumbnail: snippet?.thumbnails?.high?.url || snippet?.thumbnails?.medium?.url || snippet?.thumbnails?.default?.url || '',
      viewCount: formatViewCount(stats?.viewCount || '0'),
      duration: parseDuration(contentDetails?.duration || 'PT0S'),
      publishedAt: snippet?.publishedAt || '',
    };
  });
}

export function useExploreData() {
  const [trending, setTrending] = useState<YouTubeVideo[]>([]);
  const [newReleases, setNewReleases] = useState<YouTubeVideo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchExploreData = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      // Fetch trending music videos
      const { data: trendingData, error: trendingError } = await supabase.functions.invoke('youtube-proxy', {
        body: null,
        method: 'GET',
      });

      // Build the URL with query params for trending
      const trendingUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/youtube-proxy?endpoint=trending&maxResults=20`;
      const trendingResponse = await fetch(trendingUrl, {
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
      });

      if (!trendingResponse.ok) {
        throw new Error('Failed to fetch trending videos');
      }

      const trendingJson = await trendingResponse.json();
      
      if (trendingJson.error) {
        throw new Error(trendingJson.error);
      }

      const trendingVideos = transformVideos(trendingJson.items || []);
      setTrending(trendingVideos);

      // Fetch new music releases (search for "new music" with recent upload date)
      const newReleasesUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/youtube-proxy?endpoint=search&q=new%20music%202024%20official&maxResults=15`;
      const newReleasesResponse = await fetch(newReleasesUrl, {
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
      });

      if (!newReleasesResponse.ok) {
        throw new Error('Failed to fetch new releases');
      }

      const newReleasesJson = await newReleasesResponse.json();
      
      if (newReleasesJson.error) {
        throw new Error(newReleasesJson.error);
      }

      // For search results, we need to fetch video details to get duration and stats
      const videoIds = (newReleasesJson.items || []).map((item: any) => item.id?.videoId).filter(Boolean).join(',');
      
      if (videoIds) {
        const detailsUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/youtube-proxy?endpoint=videos&videoId=${videoIds}&maxResults=15`;
        const detailsResponse = await fetch(detailsUrl, {
          headers: {
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
        });

        if (detailsResponse.ok) {
          const detailsJson = await detailsResponse.json();
          const newReleasesVideos = transformVideos(detailsJson.items || []);
          setNewReleases(newReleasesVideos);
        } else {
          // Fall back to search results without duration/stats
          const newReleasesVideos = transformVideos(newReleasesJson.items || []);
          setNewReleases(newReleasesVideos);
        }
      }

    } catch (err) {
      console.error('Error fetching explore data:', err);
      setError(err instanceof Error ? err.message : 'Failed to load explore data');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchExploreData();
  }, [fetchExploreData]);

  return {
    trending,
    newReleases,
    isLoading,
    error,
    refresh: fetchExploreData,
  };
}
