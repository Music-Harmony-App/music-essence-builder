import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const apiKey = Deno.env.get('YOUTUBE_API_KEY');
    if (!apiKey) {
      throw new Error('YOUTUBE_API_KEY not configured');
    }

    const url = new URL(req.url);
    const endpoint = url.searchParams.get('endpoint') || 'search';
    const query = url.searchParams.get('q') || '';
    const maxResults = url.searchParams.get('maxResults') || '20';
    const videoCategoryId = url.searchParams.get('videoCategoryId') || '10'; // 10 = Music category
    const chart = url.searchParams.get('chart') || '';
    const videoId = url.searchParams.get('videoId') || '';
    const playlistId = url.searchParams.get('playlistId') || '';

    let youtubeUrl: string;

    if (endpoint === 'search') {
      const params = new URLSearchParams({
        key: apiKey,
        part: 'snippet',
        type: 'video',
        videoCategoryId: '10', // Music
        maxResults,
        ...(query && { q: query }),
      });
      youtubeUrl = `${YOUTUBE_API_BASE}/search?${params}`;
    } else if (endpoint === 'videos') {
      const params = new URLSearchParams({
        key: apiKey,
        part: 'snippet,contentDetails,statistics',
        maxResults,
        ...(chart && { chart }),
        ...(videoCategoryId && { videoCategoryId }),
        ...(videoId && { id: videoId }),
      });
      youtubeUrl = `${YOUTUBE_API_BASE}/videos?${params}`;
    } else if (endpoint === 'trending') {
      const params = new URLSearchParams({
        key: apiKey,
        part: 'snippet,contentDetails,statistics',
        chart: 'mostPopular',
        videoCategoryId: '10', // Music
        maxResults,
        regionCode: 'US',
      });
      youtubeUrl = `${YOUTUBE_API_BASE}/videos?${params}`;
    } else if (endpoint === 'playlist') {
      // Fetch playlist items
      const params = new URLSearchParams({
        key: apiKey,
        part: 'snippet,contentDetails',
        maxResults,
        playlistId,
      });
      youtubeUrl = `${YOUTUBE_API_BASE}/playlistItems?${params}`;
    } else {
      throw new Error(`Unknown endpoint: ${endpoint}`);
    }

    console.log('Fetching from YouTube:', youtubeUrl.replace(apiKey, '***'));

    const response = await fetch(youtubeUrl);
    const data = await response.json();

    if (data.error) {
      console.error('YouTube API error:', data.error);
      throw new Error(data.error.message || 'YouTube API error');
    }

    return new Response(JSON.stringify(data), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('YouTube proxy error:', errorMessage);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
