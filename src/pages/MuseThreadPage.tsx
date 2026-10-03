import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useAIChat } from '@/context/AIChatContext';

export default function MuseThreadPage() {
  const { threadId } = useParams<{ threadId: string }>();
  const { openChat, selectThread } = useAIChat();

  useEffect(() => {
    if (threadId) selectThread(threadId);
    openChat();
  }, [openChat, selectThread, threadId]);

  return <main className="min-h-screen bg-background" aria-label="The Muse" />;
}