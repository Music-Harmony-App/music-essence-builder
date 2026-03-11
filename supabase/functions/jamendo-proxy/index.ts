import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const JAMENDO_API_BASE = 'https://api.jamendo.com/v3.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const clientId = Deno.env.get('JAMENDO_CLIENT_ID') || 'fba73b41';

    const url = new URL(req.url);
    const endpoint = url.searchParams.get('endpoint') || 'tracks';
    const limit = url.searchParams.get('limit') || '20';
    const order = url.searchParams.get('order') || 'popularity_week';
    const search = url.searchParams.get('search') || '';
    const tags = url.searchParams.get('tags') || '';
    const id = url.searchParams.get('id') || '';
    const offset = url.searchParams.get('offset') || '0';

    const params = new URLSearchParams({
      client_id: clientId,
      format: 'json',
      limit,
      order,
      offset,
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
