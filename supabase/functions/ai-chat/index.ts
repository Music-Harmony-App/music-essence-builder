import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

interface ChatRequest {
  messages: Message[];
  intent?: 'recommend' | 'playlist' | 'chat' | 'generate_cover';
  context?: {
    currentSong?: { title: string; artist: string };
    likedGenres?: string[];
    recentHistory?: string[];
  };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const apiKey = Deno.env.get('LOVABLE_API_KEY');

    if (!apiKey) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }

    const { messages, intent, context }: ChatRequest = await req.json();

    // Build system prompt based on intent
    const systemPrompt = buildSystemPrompt(intent, context);

    // Use Lovable AI Gateway
    const response = await callLovableAI(apiKey, messages, systemPrompt);

    return new Response(
      JSON.stringify({ response, intent }),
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

function buildSystemPrompt(intent?: string, context?: ChatRequest['context']): string {
  const basePrompt = `You are VibeStream AI, a friendly and knowledgeable music assistant. You help users discover new music, create playlists, and learn about artists and songs.

Your personality:
- Enthusiastic about music across all genres
- Conversational and friendly
- Knowledgeable about music history, artists, and trends
- You can recommend songs, create playlist concepts, and discuss music

Current context:
${context?.currentSong ? `Currently playing: "${context.currentSong.title}" by ${context.currentSong.artist}` : 'No song currently playing'}
${context?.likedGenres?.length ? `User's favorite genres: ${context.likedGenres.join(', ')}` : ''}
${context?.recentHistory?.length ? `Recently listened to: ${context.recentHistory.slice(0, 5).join(', ')}` : ''}

Response guidelines:
- Keep responses concise but helpful (under 200 words for most responses)
- When recommending songs, include artist names
- Be enthusiastic but not overwhelming
- If asked to create a playlist, suggest 10-15 songs with brief reasoning
- Use emojis sparingly to add personality`;

  switch (intent) {
    case 'recommend':
      return basePrompt + '\n\nFocus on providing music recommendations based on the user\'s taste and current context.';
    case 'playlist':
      return basePrompt + '\n\nFocus on helping create themed playlists. Suggest songs that flow well together.';
    case 'generate_cover':
      return `You are an AI that generates creative image prompts for playlist covers. Given a playlist theme or mood, create a detailed, artistic image description suitable for AI image generation. Focus on:
- Mood and atmosphere
- Color palette suggestions
- Abstract or conceptual imagery
- Musical symbolism

Keep the prompt under 100 words and make it suitable for generating album/playlist artwork.`;
    default:
      return basePrompt;
  }
}

async function callLovableAI(apiKey: string, messages: Message[], systemPrompt: string): Promise<string> {
  const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'google/gemini-3-flash-preview',
      messages: [
        { role: 'system', content: systemPrompt },
        ...messages.map(m => ({
          role: m.role,
          content: m.content,
        })),
      ],
      max_tokens: 1024,
      temperature: 0.7,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('Lovable AI error:', errorText);
    throw new Error('Failed to get response from AI');
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content || 'I apologize, but I couldn\'t generate a response.';
}
