import React, { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { usePlayer } from './PlayerContext';
import { useAuth } from './AuthContext';
import { useLikedSongs } from '@/hooks/useLikedSongs';
import { useListeningHistory } from '@/hooks/useListeningHistory';
import { useEnsureSongExists } from '@/hooks/useEnsureSongExists';
import { useRecommendationFeedback } from '@/hooks/useRecommendationFeedback';
import { searchCombined } from '@/services/combinedMusicApi';
import { supabase } from '@/integrations/supabase/client';
import type { Song } from '@/types/music';

export interface AIThread { id: string; title: string; updatedAt: Date }
export interface AIMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  playlist?: { id: string; name: string; tracks: Song[] };
}

interface AIChatContextType {
  messages: AIMessage[];
  threads: AIThread[];
  activeThreadId: string | null;
  isOpen: boolean;
  isLoading: boolean;
  error: string | null;
  sendMessage: (content: string) => Promise<void>;
  newThread: () => Promise<void>;
  selectThread: (threadId: string) => Promise<void>;
  playPlaylist: (tracks: Song[]) => void;
  openChat: () => void;
  closeChat: () => void;
  toggleChat: () => void;
  clearMessages: () => Promise<void>;
}

const AIChatContext = createContext<AIChatContextType | undefined>(undefined);
const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-chat`;
const welcome = (): AIMessage => ({ id: 'welcome', role: 'assistant', content: "I'm The Muse. Tell me how you feel and I'll shape the soundtrack.", timestamp: new Date() });

function toSong(track: Awaited<ReturnType<typeof searchCombined>>[number]): Song {
  return { id: track.id, title: track.title, artist: track.artist, album: track.album, duration: track.duration, durationSeconds: track.durationSeconds, albumArt: track.albumArt, audioUrl: track.audioUrl, youtubeId: track.youtubeId };
}

function playlistTitle(request: string) {
  return request.replace(/\b(create|build|make|me|a|an|playlist|mix|for)\b/gi, ' ').replace(/\s+/g, ' ').trim().slice(0, 48) || 'Muse Mix';
}

export function AIChatProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, session } = useAuth();
  const { currentSong, queue, setQueue, playSong } = usePlayer();
  const { data: likedSongs } = useLikedSongs();
  const { data: listeningHistory } = useListeningHistory(20);
  const ensureSong = useEnsureSongExists();
  const feedback = useRecommendationFeedback();
  const [messages, setMessages] = useState<AIMessage[]>([welcome()]);
  const [threads, setThreads] = useState<AIThread[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadThreads = useCallback(async () => {
    if (!user) { setThreads([]); return; }
    const { data } = await supabase.from('ai_chat_threads').select('id,title,updated_at').eq('user_id', user.id).order('updated_at', { ascending: false });
    setThreads((data || []).map((thread) => ({ id: thread.id, title: thread.title, updatedAt: new Date(thread.updated_at) })));
  }, [user]);

  useEffect(() => { loadThreads(); }, [loadThreads]);

  const selectThread = useCallback(async (threadId: string) => {
    if (!user) return;
    setActiveThreadId(threadId);
    const { data, error: loadError } = await supabase
      .from('ai_chat_messages')
      .select('id,role,content,playlist_id,created_at,playlists(id,name,playlist_songs(position,songs(id,title,audio_url,album_art_url,duration_seconds,youtube_id,artists(name),albums(title))))')
      .eq('thread_id', threadId).eq('user_id', user.id).order('created_at');
    if (loadError) { setError(loadError.message); return; }
    const loaded: AIMessage[] = (data || []).map((row: any) => ({
      id: row.id,
      role: row.role === 'user' ? 'user' : 'assistant',
      content: row.content,
      timestamp: new Date(row.created_at),
      playlist: row.playlists ? {
        id: row.playlists.id,
        name: row.playlists.name,
        tracks: (row.playlists.playlist_songs || []).sort((a: any, b: any) => a.position - b.position).map((item: any) => ({
          id: item.songs.id, title: item.songs.title, artist: item.songs.artists?.name || 'Unknown artist', album: item.songs.albums?.title || 'Single',
          duration: `${Math.floor(item.songs.duration_seconds / 60)}:${String(item.songs.duration_seconds % 60).padStart(2, '0')}`,
          durationSeconds: item.songs.duration_seconds, albumArt: item.songs.album_art_url || '', audioUrl: item.songs.audio_url, youtubeId: item.songs.youtube_id || undefined,
        })),
      } : undefined,
    }));
    setMessages(loaded.length ? loaded : [welcome()]);
  }, [user]);

  const newThread = useCallback(async () => {
    if (!user) { setMessages([welcome()]); setActiveThreadId(null); return; }
    const { data, error: createError } = await supabase.from('ai_chat_threads').insert({ user_id: user.id }).select('id,title,updated_at').single();
    if (createError) { setError(createError.message); return; }
    setThreads((prev) => [{ id: data.id, title: data.title, updatedAt: new Date(data.updated_at) }, ...prev]);
    setActiveThreadId(data.id);
    setMessages([welcome()]);
    navigate(`/muse/${data.id}`);
  }, [navigate, user]);

  const persistMessage = useCallback(async (threadId: string, message: AIMessage, playlistId?: string) => {
    if (!user || message.id === 'welcome') return;
    const { error: persistError } = await supabase.from('ai_chat_messages').insert({ thread_id: threadId, user_id: user.id, role: message.role, content: message.content, playlist_id: playlistId || null });
    if (persistError) throw persistError;
  }, [user]);

  const createPlaylist = useCallback(async (request: string, threadId: string) => {
    if (!user) throw new Error('Sign in to let The Muse save playlists to your Library.');
    const title = playlistTitle(request);
    const candidates = await searchCombined(`${title} music`, 20);
    const unique = Array.from(new Map(candidates.map((track) => [track.id, track])).values()).slice(0, 12).map(toSong);
    if (!unique.length) throw new Error('No playable tracks matched that vibe. Try a more specific mood.');
    const songIds = await Promise.all(unique.map((song) => ensureSong.mutateAsync(song)));
    const { data: playlist, error: playlistError } = await supabase.from('playlists').insert({ name: title, description: `Created by The Muse from: ${request}`, user_id: user.id, is_public: false, cover_url: unique[0]?.albumArt || null }).select('id,name').single();
    if (playlistError) throw playlistError;
    const { error: songsError } = await supabase.from('playlist_songs').insert(songIds.map((songId, position) => ({ playlist_id: playlist.id, song_id: songId, position })));
    if (songsError) {
      await supabase.from('playlists').delete().eq('id', playlist.id).eq('user_id', user.id);
      throw songsError;
    }
    const assistant: AIMessage = { id: `assistant-${Date.now()}`, role: 'assistant', content: `I built **${playlist.name}** with ${unique.length} tracks and saved it privately to your Library.`, timestamp: new Date(), playlist: { id: playlist.id, name: playlist.name, tracks: unique } };
    setMessages((prev) => [...prev, assistant]);
    await persistMessage(threadId, assistant, playlist.id);
    await supabase.from('ai_chat_threads').update({ title: title }).eq('id', threadId).eq('user_id', user.id);
    queryClient.invalidateQueries({ queryKey: ['playlists'] });
    await loadThreads();
  }, [ensureSong, loadThreads, persistMessage, queryClient, user]);

  const sendMessage = useCallback(async (content: string) => {
    const trimmed = content.trim();
    if (!trimmed || isLoading) return;
    if (!user || !session) { setError('Sign in to use account-synced Muse conversations.'); return; }
    let threadId = activeThreadId;
    if (!threadId) {
      const { data, error: threadError } = await supabase.from('ai_chat_threads').insert({ user_id: user.id, title: trimmed.slice(0, 48) }).select('id').single();
      if (threadError) { setError(threadError.message); return; }
      threadId = data.id;
      setActiveThreadId(threadId);
      navigate(`/muse/${threadId}`);
    }
    const userMessage: AIMessage = { id: `user-${Date.now()}`, role: 'user', content: trimmed, timestamp: new Date() };
    const priorMessages = messages.filter((message) => message.id !== 'welcome');
    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);
    setError(null);
    try {
      await persistMessage(threadId, userMessage);
      if (detectIntent(trimmed) === 'playlist') { await createPlaylist(trimmed, threadId); return; }
      const context = {
        currentSong: currentSong ? { title: currentSong.title, artist: currentSong.artist } : undefined,
        recentHistory: listeningHistory?.slice(0, 10).map((entry: any) => entry.songs ? `${entry.songs.title} by ${entry.songs.artists?.name || 'Unknown artist'}` : null).filter(Boolean),
        likedSongs: likedSongs?.slice(0, 20).map((entry: any) => entry.songs ? `${entry.songs.title} by ${entry.songs.artists?.name || 'Unknown artist'}` : null).filter(Boolean),
        currentQueue: queue.slice(0, 20).map((song) => `${song.title} by ${song.artist}`),
        blockedArtists: feedback.blockedArtists,
        blockedSongIds: feedback.blockedSongIds,
      };
      const resp = await fetch(CHAT_URL, { method: 'POST', headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: [...priorMessages, userMessage].map(({ role, content }) => ({ role, content })), intent: detectIntent(trimmed), context, stream: true }) });
      if (!resp.ok) { const body = await resp.json().catch(() => ({})); throw new Error(body.message || body.error || `Request failed (${resp.status})`); }
      if (!resp.body) throw new Error('The Muse returned no response.');
      const assistant: AIMessage = { id: `assistant-${Date.now()}`, role: 'assistant', content: '', timestamp: new Date() };
      setMessages((prev) => [...prev, assistant]);
      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let finalText = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n'); buffer = lines.pop() || '';
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const payload = line.slice(6).trim();
          if (payload === '[DONE]') continue;
          try { const delta = JSON.parse(payload).choices?.[0]?.delta?.content; if (delta) { finalText += delta; setMessages((prev) => prev.map((message) => message.id === assistant.id ? { ...message, content: finalText } : message)); } } catch { /* incomplete event */ }
        }
      }
      if (!finalText) throw new Error('The Muse could not complete that response.');
      await persistMessage(threadId, { ...assistant, content: finalText });
      await loadThreads();
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : 'The Muse is unavailable right now.';
      setError(message);
      setMessages((prev) => [...prev, { id: `error-${Date.now()}`, role: 'assistant', content: message, timestamp: new Date() }]);
    } finally { setIsLoading(false); }
  }, [activeThreadId, createPlaylist, currentSong, feedback, isLoading, likedSongs, listeningHistory, loadThreads, messages, navigate, persistMessage, queue, session, user]);

  const playPlaylist = useCallback((tracks: Song[]) => { if (!tracks.length) return; setQueue(tracks); playSong(tracks[0]); }, [playSong, setQueue]);
  const clearMessages = useCallback(async () => { if (activeThreadId && user) await supabase.from('ai_chat_messages').delete().eq('thread_id', activeThreadId).eq('user_id', user.id); setMessages([welcome()]); }, [activeThreadId, user]);
  const openChat = useCallback(() => setIsOpen(true), []);
  const closeChat = useCallback(() => setIsOpen(false), []);
  const toggleChat = useCallback(() => setIsOpen((open) => !open), []);

  return <AIChatContext.Provider value={{ messages, threads, activeThreadId, isOpen, isLoading, error, sendMessage, newThread, selectThread, playPlaylist, openChat, closeChat, toggleChat, clearMessages }}>{children}</AIChatContext.Provider>;
}

function detectIntent(message: string): 'recommend' | 'playlist' | 'chat' | 'generate_cover' {
  const lower = message.toLowerCase();
  if (/\b(playlist|mix)\b/.test(lower) && /\b(create|build|make|save)\b/.test(lower)) return 'playlist';
  if (lower.includes('recommend') || lower.includes('suggest') || lower.includes('mood') || lower.includes('vibe')) return 'recommend';
  if (lower.includes('cover') || lower.includes('artwork') || lower.includes('image')) return 'generate_cover';
  return 'chat';
}

export function useAIChat() {
  const value = useContext(AIChatContext);
  if (!value) throw new Error('useAIChat must be used within an AIChatProvider');
  return value;
}