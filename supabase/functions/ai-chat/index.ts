import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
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
    const claudeApiKey = Deno.env.get('CLAUDE_API_KEY');
    const geminiApiKey = Deno.env.get('GEMINI_API_KEY');

    if (!claudeApiKey && !geminiApiKey) {
      throw new Error('No AI API keys configured. Please add CLAUDE_API_KEY or GEMINI_API_KEY.');
    }

    const { messages, intent, context }: ChatRequest = await req.json();

    // Build system prompt based on intent
    const systemPrompt = buildSystemPrompt(intent, context);

    // Route to appropriate AI based on intent
    let response: string;

    if (intent === 'generate_cover' && geminiApiKey) {
      // Use Gemini for image generation prompts
      response = await callGemini(geminiApiKey, messages, systemPrompt);
    } else if (claudeApiKey) {
      // Use Claude for conversational tasks
      response = await callClaude(claudeApiKey, messages, systemPrompt);
    } else if (geminiApiKey) {
      // Fallback to Gemini
      response = await callGemini(geminiApiKey, messages, systemPrompt);
    } else {
      throw new Error('No AI API available');
    }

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
- If asked to create a playlist, suggest 10-15 songs with brief reasoning`;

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

async function callClaude(apiKey: string, messages: Message[], systemPrompt: string): Promise<string> {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-3-haiku-20240307',
      max_tokens: 1024,
      system: systemPrompt,
      messages: messages.map(m => ({
        role: m.role,
        content: m.content,
      })),
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    console.error('Claude API error:', error);
    throw new Error('Failed to get response from Claude');
  }

  const data = await response.json();
  return data.content[0]?.text || 'I apologize, but I couldn\'t generate a response.';
}

async function callGemini(apiKey: string, messages: Message[], systemPrompt: string): Promise<string> {
  const lastMessage = messages[messages.length - 1];
  
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: `${systemPrompt}\n\nUser: ${lastMessage.content}` }
          ]
        }
      ],
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 1024,
      }
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    console.error('Gemini API error:', error);
    throw new Error('Failed to get response from Gemini');
  }

  const data = await response.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || 'I apologize, but I couldn\'t generate a response.';
}