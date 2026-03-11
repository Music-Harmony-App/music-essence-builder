import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { genres, moods, artistVariety, discovery, prompt, userId, autoGenerate } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const JAMENDO_CLIENT_ID = Deno.env.get("JAMENDO_CLIENT_ID");

    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const sb = createClient(supabaseUrl, supabaseKey);

    // Fetch user's listening history for context
    let historyContext = "";
    if (userId) {
      const { data: history } = await sb
        .from("listening_history")
        .select("song_id, play_duration_seconds, songs(title, artists(name))")
        .eq("user_id", userId)
        .order("played_at", { ascending: false })
        .limit(20);

      if (history?.length) {
        historyContext = `User's recent listening: ${history.map((h: any) =>
          `${h.songs?.title || 'Unknown'} by ${h.songs?.artists?.name || 'Unknown'}`
        ).join(', ')}`;
      }
    }

    // Use AI to determine search tags for Jamendo
    const aiPrompt = autoGenerate
      ? `Based on this listening history, generate 3 different themed mixes. ${historyContext}. Return JSON with: { "mixes": [{ "name": "Mix Name", "description": "short desc", "tags": ["jamendo_tag1", "tag2"], "moods": ["mood1"] }] }`
      : `Based on these preferences: genres=${(genres || []).join(',')}, moods=${(moods || []).join(',')}, artist_variety=${artistVariety || 50}%, discovery=${discovery || 50}%, user_prompt="${prompt || ''}", ${historyContext}. Suggest Jamendo search tags. Return JSON: { "tags": ["tag1", "tag2"], "boost_tags": ["tag3"] }`;

    const aiResp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          {
            role: "system",
            content: "You are a music recommendation AI. Return ONLY valid JSON, no markdown. Use real Jamendo tags like: pop, rock, hiphop, jazz, electronic, classical, reggae, country, ambient, rnb, soul, afrobeat, latin, metal, punk, folk, blues, dance, lounge, world."
          },
          { role: "user", content: aiPrompt },
        ],
      }),
    });

    if (!aiResp.ok) {
      const status = aiResp.status;
      if (status === 429) {
        return new Response(JSON.stringify({ error: "Rate limited, try again later" }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted" }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      throw new Error(`AI error: ${status}`);
    }

    const aiData = await aiResp.json();
    let parsed: any;
    try {
      const content = aiData.choices?.[0]?.message?.content || "";
      const jsonStr = content.replace(/```json?\n?/g, "").replace(/```/g, "").trim();
      parsed = JSON.parse(jsonStr);
    } catch {
      parsed = { tags: ["pop", "electronic"] };
    }

    // Fetch songs from Jamendo
    const fetchJamendoSongs = async (tags: string[], limit = 15) => {
      if (!JAMENDO_CLIENT_ID) return [];
      const tagStr = tags.slice(0, 3).join("+");
      const url = `https://api.jamendo.com/v3.0/tracks/?client_id=${JAMENDO_CLIENT_ID}&format=json&limit=${limit}&tags=${tagStr}&include=musicinfo&order=popularity_total`;
      const resp = await fetch(url);
      if (!resp.ok) return [];
      const data = await resp.json();
      return (data.results || []).map((t: any) => ({
        id: t.id,
        title: t.name,
        artist: t.artist_name,
        album: t.album_name || "Unknown",
        duration: `${Math.floor(t.duration / 60)}:${String(t.duration % 60).padStart(2, "0")}`,
        durationSeconds: t.duration,
        albumArt: t.album_image || t.image,
        audioUrl: t.audio,
      }));
    };

    if (autoGenerate && parsed.mixes) {
      const mixes = await Promise.all(
        parsed.mixes.map(async (mix: any) => ({
          id: crypto.randomUUID(),
          name: mix.name,
          description: mix.description,
          songs: await fetchJamendoSongs([...(mix.tags || []), ...(mix.moods || [])]),
        }))
      );
      return new Response(JSON.stringify({ mixes }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const songs = await fetchJamendoSongs(parsed.tags || ["pop"]);

    return new Response(JSON.stringify({ songs }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("music-tuner error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
