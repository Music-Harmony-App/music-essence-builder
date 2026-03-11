import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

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
    const artist = url.searchParams.get('artist') || '';
    const type = url.searchParams.get('type') || 'info'; // 'info' | 'similar' | 'toptracks'

    if (!artist) {
      throw new Error('Artist name is required');
    }

    const results: Record<string, any> = {};

    // 1. Try TheAudioDB (free, no key needed for basic lookups)
    const audioDbUrl = `https://www.theaudiodb.com/api/v1/json/2/search.php?s=${encodeURIComponent(artist)}`;
    try {
      const audioDbRes = await fetch(audioDbUrl, {
        headers: { 'User-Agent': 'MetrolistMusic/1.0.0' },
      });
      if (audioDbRes.ok) {
        const audioDbData = await audioDbRes.json();
        if (audioDbData.artists && audioDbData.artists.length > 0) {
          const a = audioDbData.artists[0];
          results.name = a.strArtist;
          results.bio = a.strBiographyEN || a.strBiographyES || null;
          results.image = a.strArtistThumb || a.strArtistFanart || a.strArtistBanner || null;
          results.genre = a.strGenre || null;
          results.country = a.strCountry || null;
          results.style = a.strStyle || null;
          results.mood = a.strMood || null;
          results.website = a.strWebsite || null;
          results.facebook = a.strFacebook || null;
          results.twitter = a.strTwitter || null;
          results.formedYear = a.intFormedYear || null;
          results.source = 'audiodb';
        }
      }
    } catch (e) {
      console.warn('AudioDB fetch failed:', e);
    }

    // 2. If no bio from AudioDB, try MusicBrainz for additional info
    if (!results.bio) {
      try {
        const mbUrl = `https://musicbrainz.org/ws/2/artist?query=${encodeURIComponent(artist)}&limit=1&fmt=json`;
        const mbRes = await fetch(mbUrl, {
          headers: { 'User-Agent': 'MetrolistMusic/1.0.0 (lovable-app)' },
        });
        if (mbRes.ok) {
          const mbData = await mbRes.json();
          if (mbData.artists && mbData.artists.length > 0) {
            const mbArtist = mbData.artists[0];
            if (!results.name) results.name = mbArtist.name;
            if (!results.genre && mbArtist.tags && mbArtist.tags.length > 0) {
              results.genre = mbArtist.tags.slice(0, 3).map((t: any) => t.name).join(', ');
            }
            if (!results.country && mbArtist.country) results.country = mbArtist.country;
            results.mbid = mbArtist.id;
            if (!results.source) results.source = 'musicbrainz';
          }
        }
      } catch (e) {
        console.warn('MusicBrainz fetch failed:', e);
      }
    }

    // 3. Similar artists from TheAudioDB
    if (type === 'similar' && results.name) {
      try {
        const similarUrl = `https://www.theaudiodb.com/api/v1/json/2/searchalbum.php?s=${encodeURIComponent(results.name || artist)}`;
        const simRes = await fetch(similarUrl);
        if (simRes.ok) {
          const simData = await simRes.json();
          if (simData.album) {
            results.albums = simData.album.slice(0, 5).map((al: any) => ({
              name: al.strAlbum,
              year: al.intYearReleased,
              image: al.strAlbumThumb,
            }));
          }
        }
      } catch (e) {
        console.warn('Similar fetch failed:', e);
      }
    }

    return new Response(JSON.stringify(results), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('lastfm-proxy error:', errorMessage);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
