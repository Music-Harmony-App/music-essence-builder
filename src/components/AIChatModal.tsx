import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AudioWaveform, History, ListMusic, Loader2, Plus, Trash2, X } from 'lucide-react';
import { useAIChat } from '@/context/AIChatContext';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Message, MessageContent, MessageResponse } from '@/components/ai-elements/message';
import { PromptInput, PromptInputFooter, PromptInputSubmit, PromptInputTextarea } from '@/components/ai-elements/prompt-input';

const quickPrompts = [
  { label: 'Angry workout', prompt: 'Build an angry workout playlist' },
  { label: 'Late night', prompt: 'Make a late night chill mix' },
  { label: 'Discover', prompt: 'Recommend songs based on my taste' },
];

export function AIChatModal() {
  const navigate = useNavigate();
  const { messages, threads, activeThreadId, isOpen, isLoading, error, sendMessage, newThread, selectThread, playPlaylist, closeChat, clearMessages } = useAIChat();
  const [input, setInput] = useState('');
  const [showThreads, setShowThreads] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);
  useEffect(() => { if (isOpen) window.setTimeout(() => inputRef.current?.focus(), 100); }, [isOpen, activeThreadId, isLoading]);

  const close = () => {
    closeChat();
    if (window.location.pathname.startsWith('/muse/')) navigate('/');
  };

  const submit = async () => {
    if (!input.trim() || isLoading) return;
    const value = input;
    setInput('');
    await sendMessage(value);
  };

  const chooseThread = async (threadId: string) => {
    await selectThread(threadId);
    navigate(`/muse/${threadId}`);
    setShowThreads(false);
  };

  const openPlaylist = (playlistId: string) => {
    closeChat();
    navigate(`/playlist/${playlistId}`);
  };

  const startPlaylist = (tracks: Parameters<typeof playPlaylist>[0]) => {
    playPlaylist(tracks);
    closeChat();
    if (window.location.pathname.startsWith('/muse/')) navigate('/');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] flex bg-background animate-slide-up">
      <aside className={cn('absolute inset-y-0 left-0 z-20 w-[82%] max-w-xs border-r border-border bg-background p-3 transition-transform md:relative md:translate-x-0', showThreads ? 'translate-x-0' : '-translate-x-full')}>
        <div className="flex items-center justify-between px-2 py-2">
          <p className="text-sm font-semibold">Conversations</p>
          <div className="flex items-center gap-1">
            <Button size="icon" variant="ghost" aria-label="New conversation" onClick={() => { newThread(); setShowThreads(false); }}><Plus /></Button>
            <Button size="icon" variant="ghost" className="md:hidden" aria-label="Close conversation history" onClick={() => setShowThreads(false)}><X /></Button>
          </div>
        </div>
        <div className="space-y-1 overflow-y-auto">
          {threads.map((thread) => (
            <Button key={thread.id} variant={thread.id === activeThreadId ? 'secondary' : 'ghost'} onClick={() => chooseThread(thread.id)} className="h-auto w-full justify-start px-3 py-3 text-left">
              <span className="truncate">{thread.title}</span>
            </Button>
          ))}
          {!threads.length && <p className="px-3 py-6 text-xs text-muted-foreground">Your conversations will appear here.</p>}
        </div>
      </aside>

      <section className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-border bg-background/90 px-3 py-3 backdrop-blur-xl">
          <div className="flex items-center gap-2">
            <Button size="icon" variant="ghost" className="md:hidden" onClick={() => setShowThreads((value) => !value)} aria-label="Conversation history"><History /></Button>
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground"><AudioWaveform className="h-5 w-5" /></div>
            <div><h1 className="font-semibold">The Muse</h1><p className="text-xs text-muted-foreground">Your music intelligence</p></div>
          </div>
          <div className="flex items-center gap-1">
            <Button size="icon" variant="ghost" onClick={clearMessages} aria-label="Clear conversation"><Trash2 /></Button>
            <Button size="icon" variant="ghost" onClick={close} aria-label="Close assistant"><X /></Button>
          </div>
        </header>

        <div className="flex-1 space-y-5 overflow-y-auto px-4 py-5">
          {messages.map((message) => (
            <Message from={message.role} key={message.id}>
              <MessageContent className={cn(message.role === 'user' && 'rounded-2xl rounded-br-md bg-primary px-4 py-3 text-primary-foreground')}>
                {message.role === 'assistant' ? <MessageResponse>{message.content}</MessageResponse> : <p className="whitespace-pre-wrap">{message.content}</p>}
                {message.playlist && (
                  <div className="mt-3 overflow-hidden rounded-lg border border-border bg-card">
                    <div className="flex items-center gap-3 p-3">
                      {message.playlist.tracks[0]?.albumArt ? <img src={message.playlist.tracks[0].albumArt} alt="" className="h-14 w-14 rounded-md object-cover" /> : <div className="flex h-14 w-14 items-center justify-center rounded-md bg-secondary"><ListMusic /></div>}
                      <div className="min-w-0 flex-1"><p className="truncate font-semibold">{message.playlist.name}</p><p className="text-xs text-muted-foreground">{message.playlist.tracks.length} tracks · Saved to Library</p></div>
                    </div>
                    <div className="flex gap-2 border-t border-border p-2">
                      <Button className="flex-1" onClick={() => startPlaylist(message.playlist?.tracks || [])}>Play Playlist</Button>
                      <Button variant="secondary" onClick={() => { if (message.playlist) openPlaylist(message.playlist.id); }}>Open</Button>
                    </div>
                  </div>
                )}
                <p className="mt-1 text-[10px] opacity-60">{message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
              </MessageContent>
            </Message>
          ))}
          {isLoading && <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin text-primary" />The Muse is listening…</div>}
          {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
          <div ref={messagesEndRef} />
        </div>

        {messages.length <= 1 && <div className="flex gap-2 overflow-x-auto px-4 pb-3">{quickPrompts.map((prompt) => <Button key={prompt.label} variant="outline" size="sm" className="shrink-0 rounded-full" onClick={() => sendMessage(prompt.prompt)} disabled={isLoading}>{prompt.label}</Button>)}</div>}

        <div className="border-t border-border bg-background p-3 safe-area-bottom">
          <PromptInput onSubmit={(event) => { event.preventDefault(); submit(); }}>
            <PromptInputTextarea ref={inputRef} value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); submit(); } }} placeholder="Ask for a mood, meaning, or playlist…" disabled={isLoading} />
            <PromptInputFooter><PromptInputSubmit loading={isLoading} disabled={!input.trim() || isLoading} aria-label="Send message" /></PromptInputFooter>
          </PromptInput>
        </div>
      </section>
    </div>
  );
}

export function AIChatFAB() {
  const { toggleChat, isOpen, messages } = useAIChat();
  if (isOpen) return null;
  const hasUnread = messages.length > 1 && messages[messages.length - 1].role === 'assistant';
  return <Button onClick={toggleChat} size="icon" className="fixed bottom-36 right-4 z-40 h-14 w-14 rounded-full shadow-lg animate-fade-in" aria-label="Open The Muse"><AudioWaveform className="h-6 w-6" />{hasUnread && <span className="absolute right-0 top-0 h-3 w-3 rounded-full border-2 border-background bg-primary" />}</Button>;
}