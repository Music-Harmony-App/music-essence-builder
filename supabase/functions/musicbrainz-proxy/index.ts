import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const MB_API_BASE = 'https://musicbrainz.org/ws/2';
const USER_AGENT = 'MetrolistMusic/1.0.0 (lovable-app)';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const entity = url.searchParams.get('entity') || 'recording';
    const query = url.searchParams.get('query') || '';
    const mbid = url.searchParams.get('mbid') || '';
    const limit = url.searchParams.get('limit') || '10';
    const inc = url.searchParams.get('inc') || '';

    let mbUrl: string;

    if (mbid) {
      const params = new URLSearchParams({ fmt: 'json' });
      if (inc) params.append('inc', inc);
      mbUrl = `${MB_API_BASE}/${entity}/${mbid}?${params}`;
    } else if (query) {
      const params = new URLSearchParams({ fmt: 'json', query, limit });
      mbUrl = `${MB_API_BASE}/${entity}?${params}`;
    } else {
      throw new Error('Either query or mbid parameter is required');
    }

    console.log('Fetching from MusicBrainz:', mbUrl);

    const response = await fetch(mbUrl, {
      headers: { 'User-Agent': USER_AGENT },
    });

    if (!response.ok) {
      const text = await response.text();
      console.error('MusicBrainz error:', response.status, text);
      throw new Error(`MusicBrainz API error: ${response.status}`);
    }

    const data = await response.json();

    if ((entity === 'release' || entity === 'release-group') && mbid) {
      try {
        const coverUrl = `https://coverartarchive.org/${entity}/${mbid}`;
        const coverRes = await fetch(coverUrl, {
          headers: { 'User-Agent': USER_AGENT },
        });
        if (coverRes.ok) {
          const coverData = await coverRes.json();
          data._coverArt = coverData;
        }
      } catch {
        // Cover art not available
      }
    }

    return new Response(JSON.stringify(data), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('MusicBrainz proxy error:', errorMessage);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
