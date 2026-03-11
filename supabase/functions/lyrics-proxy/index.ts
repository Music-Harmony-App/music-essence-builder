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
    const title = url.searchParams.get('title') || '';

    // Support both query params and JSON body
    let finalArtist = artist;
    let finalTitle = title;
    if (!artist || !title) {
      try {
        const body = await req.json();
        finalArtist = body.artist || artist;
        finalTitle = body.title || title;
      } catch {}
    }

    if (!finalArtist || !finalTitle) {
      throw new Error('Artist and title are required');
    }

    const cleanTitle = cleanSearchTerm(finalTitle);
    const cleanArtist = cleanSearchTerm(finalArtist);

    console.log(`Fetching lyrics for: ${cleanArtist} - ${cleanTitle}`);

    // 1. Try Musixmatch first (best coverage for popular songs)
    const musixmatchKey = Deno.env.get('MUSIXMATCH_API_KEY');
    if (musixmatchKey) {
      try {
        const mmUrl = `https://api.musixmatch.com/ws/1.1/matcher.lyrics.get?q_track=${encodeURIComponent(cleanTitle)}&q_artist=${encodeURIComponent(cleanArtist)}&apikey=${musixmatchKey}`;
        const mmRes = await fetch(mmUrl);
        if (mmRes.ok) {
          const mmData = await mmRes.json();
          const lyricsBody = mmData?.message?.body?.lyrics;
          if (lyricsBody?.lyrics_body) {
            // Musixmatch free tier truncates lyrics with a copyright notice
            const rawLyrics = lyricsBody.lyrics_body;
            return new Response(
              JSON.stringify({
                lyrics: formatLyrics(rawLyrics),
                source: 'musixmatch',
                artist: cleanArtist,
                title: cleanTitle,
                copyright: lyricsBody.lyrics_copyright,
              }),
              { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
            );
          }
        }
      } catch (e) {
        console.warn('Musixmatch failed:', e);
      }
    }

    // 2. Try lrclib (synced lyrics, great coverage)
    const lrclibUrl = `https://lrclib.net/api/search?artist_name=${encodeURIComponent(cleanArtist)}&track_name=${encodeURIComponent(cleanTitle)}`;
    try {
      const lrclibResponse = await fetch(lrclibUrl);
      if (lrclibResponse.ok) {
        const lrclibData = await lrclibResponse.json();
        if (lrclibData.length > 0) {
          const bestMatch = lrclibData[0];
          if (bestMatch.syncedLyrics) {
            return new Response(
              JSON.stringify({
                lyrics: bestMatch.plainLyrics || parseSyncedLyrics(bestMatch.syncedLyrics),
                syncedLyrics: parseSyncedToArray(bestMatch.syncedLyrics),
                source: 'lrclib',
                artist: bestMatch.artistName,
                title: bestMatch.trackName,
                duration: bestMatch.duration,
              }),
              { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
            );
          } else if (bestMatch.plainLyrics) {
            return new Response(
              JSON.stringify({
                lyrics: formatLyrics(bestMatch.plainLyrics),
                source: 'lrclib',
                artist: bestMatch.artistName,
                title: bestMatch.trackName,
              }),
              { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
            );
          }
        }
      }
    } catch (e) {
      console.warn('lrclib failed:', e);
    }

    // 3. Fallback: lyrics.ovh
    const lyricsOvhUrl = `https://api.lyrics.ovh/v1/${encodeURIComponent(cleanArtist)}/${encodeURIComponent(cleanTitle)}`;
    try {
      const response = await fetch(lyricsOvhUrl);
      if (response.ok) {
        const data = await response.json();
        if (data.lyrics) {
          return new Response(
            JSON.stringify({
              lyrics: formatLyrics(data.lyrics),
              source: 'lyrics.ovh',
              artist: cleanArtist,
              title: cleanTitle,
            }),
            { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
      }
    } catch (e) {
      console.warn('lyrics.ovh failed:', e);
    }

    // No lyrics found
    return new Response(
      JSON.stringify({
        lyrics: null,
        error: 'Lyrics not found',
        artist: cleanArtist,
        title: cleanTitle,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Lyrics proxy error:', errorMessage);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

function cleanSearchTerm(term: string): string {
  return term
    .replace(/\(Official.*?\)/gi, '')
    .replace(/\(Lyrics.*?\)/gi, '')
    .replace(/\(Audio.*?\)/gi, '')
    .replace(/\(Video.*?\)/gi, '')
    .replace(/\(feat\..*?\)/gi, '')
    .replace(/\(ft\..*?\)/gi, '')
    .replace(/\[.*?\]/g, '')
    .replace(/【.*?】/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatLyrics(lyrics: string): string {
  return lyrics
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function parseSyncedLyrics(synced: string): string {
  return synced
    .split('\n')
    .map(line => line.replace(/\[\d{2}:\d{2}.\d{2,3}\]/g, ''))
    .filter(line => line.trim())
    .join('\n');
}

function parseSyncedToArray(synced: string): Array<{ time: number; text: string }> {
  const lines = synced.split('\n');
  const result: Array<{ time: number; text: string }> = [];
  for (const line of lines) {
    const match = line.match(/\[(\d{2}):(\d{2})\.(\d{2,3})\](.*)/);
    if (match) {
      const minutes = parseInt(match[1]);
      const seconds = parseInt(match[2]);
      const milliseconds = parseInt(match[3].padEnd(3, '0'));
      const time = minutes * 60 + seconds + milliseconds / 1000;
      const text = match[4].trim();
      if (text) result.push({ time, text });
    }
  }
  return result;
}
