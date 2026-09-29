import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const apiKey = Deno.env.get('YOUTUBE_API_KEY');
    if (!apiKey) {
      console.error('YOUTUBE_API_KEY is not set in secrets');
      return new Response(
        JSON.stringify({ error: 'YOUTUBE_API_KEY not configured. Please add it in Supabase Edge Function secrets.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate YouTube Data API v3 key format (39 chars, starts with AIza)
    if (!apiKey.startsWith('AIza') || apiKey.length !== 39) {
      let hint = 'Invalid format.';
      if (apiKey.startsWith('ya29.') || apiKey.startsWith('AQ.')) {
        hint = 'This looks like an OAuth token or Firebase credential, not a YouTube Data API v3 key.';
      }
      console.error('Invalid YOUTUBE_API_KEY format:', { length: apiKey.length, prefix: apiKey.substring(0, 6), hint });
      return new Response(
        JSON.stringify({ 
          error: `Invalid YOUTUBE_API_KEY: ${hint} A valid key starts with "AIza" and is 39 characters long. Get one from Google Cloud Console → Credentials.` 
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('API Key validated, prefix:', apiKey.substring(0, 6));

    const url = new URL(req.url);
    const endpoint = url.searchParams.get('endpoint') || 'search';
    const query = url.searchParams.get('q') || '';
    const maxResults = url.searchParams.get('maxResults') || '20';
    const videoCategoryId = url.searchParams.get('videoCategoryId') || '10';
    const chart = url.searchParams.get('chart') || '';
    const videoId = url.searchParams.get('videoId') || '';
    const playlistId = url.searchParams.get('playlistId') || '';

    let youtubeUrl: string;

    if (endpoint === 'search') {
      const params = new URLSearchParams({
        key: apiKey,
        part: 'snippet',
        type: 'video',
        videoCategoryId: '10',
        maxResults,
        regionCode: 'US',
        relevanceLanguage: 'en',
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
        part: 'snippet',
        type: 'video',
        videoCategoryId: '10',
        maxResults,
        order: 'viewCount',
        publishedAfter: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
        regionCode: 'US',
        q: 'music',
      });
      youtubeUrl = `${YOUTUBE_API_BASE}/search?${params}`;
    } else if (endpoint === 'albums') {
      const params = new URLSearchParams({
        key: apiKey,
        part: 'snippet',
        type: 'playlist',
        maxResults,
        regionCode: 'US',
        relevanceLanguage: 'en',
        ...(query && { q: query }),
      });
      youtubeUrl = `${YOUTUBE_API_BASE}/search?${params}`;
    } else if (endpoint === 'album-details') {
      const params = new URLSearchParams({
        key: apiKey,
        part: 'snippet,contentDetails',
        id: playlistId,
      });
      youtubeUrl = `${YOUTUBE_API_BASE}/playlists?${params}`;
    } else if (endpoint === 'playlist') {
      const params = new URLSearchParams({
        key: apiKey,
        part: 'snippet,contentDetails',
        maxResults,
        playlistId,
      });
      youtubeUrl = `${YOUTUBE_API_BASE}/playlistItems?${params}`;
    } else {
      return new Response(
        JSON.stringify({ error: `Unknown endpoint: ${endpoint}` }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Fetching from YouTube:', youtubeUrl.replace(apiKey, '***'));

    const response = await fetch(youtubeUrl);
    const data = await response.json();

    if (data.error) {
      console.error('YouTube API error:', JSON.stringify(data.error));
      return new Response(
        JSON.stringify({ error: data.error.message || 'YouTube API error', details: data.error }),
        { status: response.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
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
