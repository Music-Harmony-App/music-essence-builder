import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const JAMENDO_API_BASE = 'https://api.jamendo.com/v3.0';
const CLIENT_ID = 'b6747d04';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const endpoint = url.searchParams.get('endpoint') || 'tracks';
    const limit = url.searchParams.get('limit') || '20';
    const order = url.searchParams.get('order') || 'popularity_week';
    const search = url.searchParams.get('search') || '';
    const tags = url.searchParams.get('tags') || '';
    const id = url.searchParams.get('id') || '';

    const params = new URLSearchParams({
      client_id: CLIENT_ID,
      format: 'json',
      limit,
      order,
      include: 'musicinfo',
      audioformat: 'mp32',
    });

    if (search) params.append('search', search);
    if (tags) params.append('tags', tags);
    if (id) params.append('id', id);

    const jamendoUrl = `${JAMENDO_API_BASE}/${endpoint}/?${params}`;
    console.log('Fetching from Jamendo:', jamendoUrl);

    const response = await fetch(jamendoUrl);
    const data = await response.json();

    return new Response(JSON.stringify(data), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Jamendo proxy error:', errorMessage);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
