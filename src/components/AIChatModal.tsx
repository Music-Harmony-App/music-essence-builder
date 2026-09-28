import { useState, useRef, useEffect } from 'react';
import { X, Send, Loader2, Sparkles, Trash2, Music2 } from 'lucide-react';
import { useAIChat } from '@/context/AIChatContext';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import ReactMarkdown from 'react-markdown';

const quickPrompts = [
  { label: '🎧 Recommend songs', prompt: 'Recommend some songs based on my taste' },
  { label: '🎉 Party playlist', prompt: 'Create a party playlist for me' },
  { label: '😌 Chill vibes', prompt: 'I need some chill music to relax' },
  { label: '💪 Workout music', prompt: 'Suggest some high-energy workout songs' },
  { label: '🇳🇬 Afrobeats', prompt: 'Recommend the best Afrobeats songs right now' },
];

export function AIChatModal() {
  const { messages, isOpen, isLoading, sendMessage, closeChat, clearMessages } = useAIChat();
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (isOpen) setTimeout(() => inputRef.current?.focus(), 100);
  }, [isOpen]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;
    const message = input;
    setInput('');
    await sendMessage(message);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (!isOpen) return null;

  return (
      <div className="fixed inset-0 z-[200] bg-background animate-slide-up flex flex-col">
      <header className="flex items-center justify-between px-4 py-3 border-b border-border bg-background/95 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="font-semibold">VibeStream AI</h1>
            <p className="text-xs text-muted-foreground">Your music assistant</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={clearMessages} className="icon-button" title="Clear chat">
            <Trash2 className="w-5 h-5 text-muted-foreground" />
          </button>
          <button onClick={closeChat} className="icon-button" aria-label="Close assistant">
            <X className="w-6 h-6" />
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {messages.map((message) => (
          <div
            key={message.id}
            className={cn(
              "flex animate-fade-in",
              message.role === 'user' ? 'justify-end' : 'justify-start'
            )}
          >
            <div
              className={cn(
                "max-w-[85%] rounded-2xl px-4 py-3",
                message.role === 'user'
                  ? 'bg-primary text-primary-foreground rounded-br-md'
                  : 'bg-secondary text-foreground rounded-bl-md'
              )}
            >
              {message.role === 'assistant' ? (
                <div className="text-sm prose prose-sm dark:prose-invert max-w-none [&>p]:mb-2 [&>ul]:mb-2 [&>ol]:mb-2">
                  <ReactMarkdown>{message.content}</ReactMarkdown>
                </div>
              ) : (
                <p className="text-sm whitespace-pre-wrap">{message.content}</p>
              )}
              <p className="text-[10px] opacity-60 mt-1">
                {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
          </div>
        ))}
        
        {isLoading && messages[messages.length - 1]?.role !== 'assistant' && (
          <div className="flex justify-start">
            <div className="bg-secondary rounded-2xl rounded-bl-md px-4 py-3">
              <div className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-primary" />
                <span className="text-sm text-muted-foreground">Thinking...</span>
              </div>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {messages.length <= 2 && (
        <div className="px-4 pb-3">
          <p className="text-xs text-muted-foreground mb-2">Quick prompts</p>
          <div className="flex flex-wrap gap-2">
            {quickPrompts.map((prompt) => (
              <button
                key={prompt.label}
                onClick={() => sendMessage(prompt.prompt)}
                disabled={isLoading}
                className="chip chip-outlined text-xs py-1.5 hover:bg-secondary disabled:opacity-50"
              >
                {prompt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="p-4 border-t border-border bg-background safe-area-bottom">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Music2 className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about music..."
              disabled={isLoading}
              className="pl-10 pr-4 bg-secondary/60 border-border/20 rounded-full"
            />
          </div>
          <Button
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            size="icon"
            className="rounded-full w-11 h-11 flex-shrink-0"
          >
            {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function AIChatFAB() {
  const { toggleChat, isOpen, messages } = useAIChat();
  if (isOpen) return null;
  const hasUnread = messages.length > 1 && messages[messages.length - 1].role === 'assistant';

  return (
    <button
      onClick={toggleChat}
      className={cn(
        "fixed right-4 bottom-36 z-40 w-14 h-14 rounded-full",
        "bg-gradient-to-br from-primary to-primary/80 text-primary-foreground",
        "shadow-lg shadow-primary/25",
        "flex items-center justify-center",
        "transition-transform hover:scale-105 active:scale-95",
        "animate-fade-in"
      )}
      title="Chat with AI"
    >
      <Sparkles className="w-6 h-6" />
      {hasUnread && (
        <span className="absolute top-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-background" />
      )}
    </button>
  );
}
