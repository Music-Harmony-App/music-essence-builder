import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { usePlayer } from './PlayerContext';
import { useLikedSongs } from '@/hooks/useLikedSongs';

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

const SUPABASE_URL = 'https://krwlevjyvjihuhkxpigl.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imtyd2xldmp5dmppaHVoa3hwaWdsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njc3NDc5ODksImV4cCI6MjA4MzMyMzk4OX0.0_BW1ybO95L09cqZdB2T4ESqZqnMn-5vAHJ6wzCZhWk';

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
      // Build context from current state
      const context = {
        currentSong: currentSong ? {
          title: currentSong.title,
          artist: currentSong.artist,
        } : undefined,
        recentHistory: queue.slice(0, 10).map(s => `${s.title} by ${s.artist}`),
        likedGenres: [], // Could be derived from liked songs
      };

      // Detect intent from message
      const intent = detectIntent(content);

      // Prepare messages for API (last 10 messages for context)
      const chatHistory = [...messages.slice(-9), userMessage].map(m => ({
        role: m.role,
        content: m.content,
      }));

      const response = await fetch(`${SUPABASE_URL}/functions/v1/ai-chat`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: chatHistory,
          intent,
          context,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to get response');
      }

      const data = await response.json();

      if (data.error) {
        throw new Error(data.error);
      }

      const assistantMessage: Message = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: data.response,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (err) {
      console.error('AI Chat error:', err);
      setError(err instanceof Error ? err.message : 'Something went wrong');
      
      const errorMessage: Message = {
        id: `error-${Date.now()}`,
        role: 'assistant',
        content: "Sorry, I'm having trouble connecting right now. Please try again in a moment! 🎵",
        timestamp: new Date(),
      };
      
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  }, [messages, currentSong, queue]);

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
        messages,
        isOpen,
        isLoading,
        error,
        sendMessage,
        openChat,
        closeChat,
        toggleChat,
        clearMessages,
      }}
    >
      {children}
    </AIChatContext.Provider>
  );
}

function detectIntent(message: string): 'recommend' | 'playlist' | 'chat' | 'generate_cover' {
  const lower = message.toLowerCase();
  
  if (lower.includes('playlist') || lower.includes('create') || lower.includes('make me a')) {
    return 'playlist';
  }
  
  if (lower.includes('recommend') || lower.includes('suggest') || lower.includes('similar') || 
      lower.includes('like this') || lower.includes('mood') || lower.includes('vibe')) {
    return 'recommend';
  }
  
  if (lower.includes('cover') || lower.includes('artwork') || lower.includes('image')) {
    return 'generate_cover';
  }
  
  return 'chat';
}

export function useAIChat() {
  const context = useContext(AIChatContext);
  if (context === undefined) {
    throw new Error('useAIChat must be used within an AIChatProvider');
  }
  return context;
}