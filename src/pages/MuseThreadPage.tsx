import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useAIChat } from '@/context/AIChatContext';

export default function MuseThreadPage() {
  const { threadId } = useParams<{ threadId: string }>();
  const { activeThreadId, openChat, selectThread } = useAIChat();

  useEffect(() => {
    if (threadId && threadId !== activeThreadId) selectThread(threadId);
    openChat();
  }, [activeThreadId, openChat, selectThread, threadId]);

  return <main className="min-h-screen bg-background" aria-label="The Muse" />;
}