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
    const apiKey = Deno.env.get('LOVABLE_API_KEY');
    if (!apiKey) throw new Error('LOVABLE_API_KEY is not configured');

    const { messages, intent, context, stream } = await req.json();
    const systemPrompt = buildSystemPrompt(intent, context);

    const allMessages = [
      { role: 'system', content: systemPrompt },
      ...messages.map((m: any) => ({ role: m.role, content: m.content })),
    ];

    // Streaming mode
    if (stream) {
      const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'google/gemini-3-flash-preview',
          messages: allMessages,
          max_tokens: 1024,
          temperature: 0.7,
          stream: true,
        }),
      });

      if (!response.ok) {
        if (response.status === 429) {
          return new Response(JSON.stringify({ error: "Rate limited. Try again shortly." }), {
            status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
        if (response.status === 402) {
          return new Response(JSON.stringify({ error: "AI credits exhausted." }), {
            status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
        const t = await response.text();
        console.error('AI error:', response.status, t);
        throw new Error('AI gateway error');
      }

      return new Response(response.body, {
        headers: { ...corsHeaders, 'Content-Type': 'text/event-stream' },
      });
    }

    // Non-streaming mode (backward compatible)
    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'google/gemini-3-flash-preview',
        messages: allMessages,
        max_tokens: 1024,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limited. Try again shortly." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errorText = await response.text();
      console.error('AI error:', errorText);
      throw new Error('Failed to get response from AI');
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || 'I apologize, but I couldn\'t generate a response.';

    return new Response(
      JSON.stringify({ response: content, intent }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('AI Chat error:', errorMessage);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

function buildSystemPrompt(intent?: string, context?: any): string {
  const basePrompt = `You are VibeStream AI, a friendly and knowledgeable music assistant. You help users discover new music, create playlists, and learn about artists and songs.

Your personality:
- Enthusiastic about music across all genres
- Conversational and friendly
- Knowledgeable about music history, artists, and trends
- You can recommend songs, create playlist concepts, and discuss music
- You're aware of Nigerian music (Afrobeats, Afropop, Highlife) and global genres

Current context:
${context?.currentSong ? `Currently playing: "${context.currentSong.title}" by ${context.currentSong.artist}` : 'No song currently playing'}
${context?.likedSongs?.length ? `Songs the user explicitly liked: ${context.likedSongs.slice(0, 12).join('; ')}` : ''}
${context?.recentHistory?.length ? `Recent listening history: ${context.recentHistory.slice(0, 10).join('; ')}` : ''}
${context?.currentQueue?.length ? `Current queue: ${context.currentQueue.slice(0, 12).join('; ')}` : ''}

Response guidelines:
- Keep responses concise but helpful (under 200 words)
- When recommending songs, include artist names
- Be enthusiastic but not overwhelming
- If asked to create a playlist, suggest 10-15 songs with brief reasoning
- Treat likes as stronger evidence than a single recent play; do not claim to know the user's personality or emotional state from listening data.
- Treat unfamiliar genres or countries as experiments, not permanent preferences; ask whether the user wants more before assuming.
- Be transparent that recommendations are based only on the listening and liked-song context supplied above.
- Use emojis sparingly to add personality
- Format lists and recommendations clearly with markdown`;

  switch (intent) {
    case 'recommend':
      return basePrompt + '\n\nFocus on providing music recommendations based on the user\'s taste and current context.';
    case 'playlist':
      return basePrompt + '\n\nFocus on helping create themed playlists. Suggest songs that flow well together.';
    case 'generate_cover':
      return `You are an AI that generates creative image prompts for playlist covers. Given a playlist theme or mood, create a detailed, artistic image description suitable for AI image generation. Keep the prompt under 100 words.`;
    default:
      return basePrompt;
  }
}
