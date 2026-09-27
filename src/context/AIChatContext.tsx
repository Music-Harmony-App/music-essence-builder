import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { usePlayer } from './PlayerContext';
import { useLikedSongs } from '@/hooks/useLikedSongs';
import { useListeningHistory } from '@/hooks/useListeningHistory';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface AIChatContextType {
  messages: Message[];
  isOpen: boolean;
  isLoading: boolean;
  error: string | null;
  sendMessage: (content: string) => Promise<void>;
  openChat: () => void;
  closeChat: () => void;
  toggleChat: () => void;
  clearMessages: () => void;
}

const AIChatContext = createContext<AIChatContextType | undefined>(undefined);

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-chat`;

export function AIChatProvider({ children }: { children: ReactNode }) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: "Hey! 👋 I'm your VibeStream AI assistant. I can help you discover new music, create playlists, or just chat about your favorite songs. What are you in the mood for?",
      timestamp: new Date(),
    }
  ]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { currentSong, queue } = usePlayer();
  const { data: likedSongs } = useLikedSongs();
  const { data: listeningHistory } = useListeningHistory(20);

  const sendMessage = useCallback(async (content: string) => {
    if (!content.trim()) return;

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: content.trim(),
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);
    setError(null);

    try {
      const context = {
        currentSong: currentSong ? {
          title: currentSong.title,
          artist: currentSong.artist,
        } : undefined,
        recentHistory: listeningHistory?.slice(0, 10).map(entry => {
          const song = (entry as any).songs;
          return song ? `${song.title} by ${song.artists?.name || 'Unknown artist'}` : null;
        }).filter(Boolean),
        likedSongs: likedSongs?.slice(0, 20).map(entry => {
          const song = (entry as any).songs;
          return song ? `${song.title} by ${song.artists?.name || 'Unknown artist'}` : null;
        }).filter(Boolean),
        currentQueue: queue.slice(0, 20).map(song => `${song.title} by ${song.artist}`),
      };

      const intent = detectIntent(content);

      const chatHistory = [...messages.slice(-9), userMessage].map(m => ({
        role: m.role,
        content: m.content,
      }));

      // Use SSE streaming
      const resp = await fetch(CHAT_URL, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: chatHistory,
          intent,
          context,
          stream: true,
        }),
      });

      if (!resp.ok) {
        const errData = await resp.json().catch(() => ({}));
        throw new Error(errData.error || `Request failed (${resp.status})`);
      }

      if (!resp.body) throw new Error('No response body');

      // Stream tokens
      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let textBuffer = '';
      let assistantContent = '';
      const assistantId = `assistant-${Date.now()}`;

      // Add empty assistant message
      setMessages(prev => [...prev, {
        id: assistantId,
        role: 'assistant',
        content: '',
        timestamp: new Date(),
      }]);

      let streamDone = false;
      while (!streamDone) {
        const { done, value } = await reader.read();
        if (done) break;
        textBuffer += decoder.decode(value, { stream: true });

        let newlineIndex: number;
        while ((newlineIndex = textBuffer.indexOf('\n')) !== -1) {
          let line = textBuffer.slice(0, newlineIndex);
          textBuffer = textBuffer.slice(newlineIndex + 1);

          if (line.endsWith('\r')) line = line.slice(0, -1);
          if (line.startsWith(':') || line.trim() === '') continue;
          if (!line.startsWith('data: ')) continue;

          const jsonStr = line.slice(6).trim();
          if (jsonStr === '[DONE]') {
            streamDone = true;
            break;
          }

          try {
            const parsed = JSON.parse(jsonStr);
            const delta = parsed.choices?.[0]?.delta?.content as string | undefined;
            if (delta) {
              assistantContent += delta;
              const finalContent = assistantContent;
              setMessages(prev =>
                prev.map(m => m.id === assistantId ? { ...m, content: finalContent } : m)
              );
            }
          } catch {
            textBuffer = line + '\n' + textBuffer;
            break;
          }
        }
      }

      // Final flush
      if (textBuffer.trim()) {
        for (let raw of textBuffer.split('\n')) {
          if (!raw) continue;
          if (raw.endsWith('\r')) raw = raw.slice(0, -1);
          if (raw.startsWith(':') || raw.trim() === '') continue;
          if (!raw.startsWith('data: ')) continue;
          const jsonStr = raw.slice(6).trim();
          if (jsonStr === '[DONE]') continue;
          try {
            const parsed = JSON.parse(jsonStr);
            const delta = parsed.choices?.[0]?.delta?.content as string | undefined;
            if (delta) {
              assistantContent += delta;
              const finalContent = assistantContent;
              setMessages(prev =>
                prev.map(m => m.id === assistantId ? { ...m, content: finalContent } : m)
              );
            }
          } catch { /* ignore */ }
        }
      }

    } catch (err) {
      console.error('AI Chat error:', err);
      setError(err instanceof Error ? err.message : 'Something went wrong');
      
      setMessages(prev => [...prev, {
        id: `error-${Date.now()}`,
        role: 'assistant',
        content: "Sorry, I'm having trouble connecting right now. Please try again in a moment! 🎵",
        timestamp: new Date(),
      }]);
    } finally {
      setIsLoading(false);
    }
  }, [messages, currentSong, queue, listeningHistory, likedSongs]);

  const openChat = useCallback(() => setIsOpen(true), []);
  const closeChat = useCallback(() => setIsOpen(false), []);
  const toggleChat = useCallback(() => setIsOpen(prev => !prev), []);
  
  const clearMessages = useCallback(() => {
    setMessages([{
      id: 'welcome',
      role: 'assistant',
      content: "Chat cleared! What would you like to talk about? 🎵",
      timestamp: new Date(),
    }]);
  }, []);

  return (
    <AIChatContext.Provider
      value={{
        messages, isOpen, isLoading, error,
        sendMessage, openChat, closeChat, toggleChat, clearMessages,
      }}
    >
      {children}
    </AIChatContext.Provider>
  );
}

function detectIntent(message: string): 'recommend' | 'playlist' | 'chat' | 'generate_cover' {
  const lower = message.toLowerCase();
  if (lower.includes('playlist') || lower.includes('create') || lower.includes('make me a')) return 'playlist';
  if (lower.includes('recommend') || lower.includes('suggest') || lower.includes('similar') || 
      lower.includes('like this') || lower.includes('mood') || lower.includes('vibe')) return 'recommend';
  if (lower.includes('cover') || lower.includes('artwork') || lower.includes('image')) return 'generate_cover';
  return 'chat';
}

export function useAIChat() {
  const context = useContext(AIChatContext);
  if (context === undefined) throw new Error('useAIChat must be used within an AIChatProvider');
  return context;
}
