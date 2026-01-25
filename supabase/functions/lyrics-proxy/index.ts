import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const artist = url.searchParams.get('artist') || '';
    const title = url.searchParams.get('title') || '';

    if (!artist || !title) {
      throw new Error('Artist and title are required');
    }

    // Clean up the title and artist for better matching
    const cleanTitle = cleanSearchTerm(title);
    const cleanArtist = cleanSearchTerm(artist);

    // Try lyrics.ovh (free, no API key needed)
    const lyricsOvhUrl = `https://api.lyrics.ovh/v1/${encodeURIComponent(cleanArtist)}/${encodeURIComponent(cleanTitle)}`;
    
    console.log(`Fetching lyrics for: ${cleanArtist} - ${cleanTitle}`);
    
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

    // If lyrics.ovh fails, try lrclib (for synced lyrics)
    const lrclibUrl = `https://lrclib.net/api/search?artist_name=${encodeURIComponent(cleanArtist)}&track_name=${encodeURIComponent(cleanTitle)}`;
    
    const lrclibResponse = await fetch(lrclibUrl);
    
    if (lrclibResponse.ok) {
      const lrclibData = await lrclibResponse.json();
      
      if (lrclibData.length > 0) {
        const bestMatch = lrclibData[0];
        
        // Prefer synced lyrics if available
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

// Clean search terms by removing common suffixes like "(Official Video)", etc.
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

// Format lyrics for display
function formatLyrics(lyrics: string): string {
  return lyrics
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

// Parse synced lyrics to plain text
function parseSyncedLyrics(synced: string): string {
  return synced
    .split('\n')
    .map(line => line.replace(/\[\d{2}:\d{2}.\d{2,3}\]/g, ''))
    .filter(line => line.trim())
    .join('\n');
}

// Parse synced lyrics to array with timestamps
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
      
      if (text) {
        result.push({ time, text });
      }
    }
  }

  return result;
}