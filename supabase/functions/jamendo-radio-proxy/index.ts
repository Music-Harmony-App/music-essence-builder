import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const JAMENDO_API_BASE = 'https://api.jamendo.com/v3.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const clientId = Deno.env.get('JAMENDO_CLIENT_ID') || 'fba73b41';
    const url = new URL(req.url);
    const type = url.searchParams.get('type') || 'list'; // list or stream
    const id = url.searchParams.get('id') || '';
    const limit = url.searchParams.get('limit') || '20';

    let jamendoUrl: string;

    if (type === 'stream' && id) {
      // Get the stream URL for a specific radio
      const params = new URLSearchParams({
        client_id: clientId,
        format: 'json',
        id,
      });
      jamendoUrl = `${JAMENDO_API_BASE}/radios/stream/?${params}`;
    } else {
      // List available radios
      const params = new URLSearchParams({
        client_id: clientId,
        format: 'json',
        limit,
      });
      jamendoUrl = `${JAMENDO_API_BASE}/radios/?${params}`;
    }

    console.log('Fetching Jamendo radios:', jamendoUrl);

    const response = await fetch(jamendoUrl);
    const data = await response.json();

    return new Response(JSON.stringify(data), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Jamendo radio proxy error:', errorMessage);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
