import { useState, useEffect, useRef } from 'react';
import { usePlayer } from '@/context/PlayerContext';
import { Loader2, Music2, AlertCircle, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SyncedLine {
  time: number;
  text: string;
}

interface LyricsData {
  lyrics: string | null;
  syncedLyrics?: SyncedLine[];
  source?: string;
  error?: string;
}

const SUPABASE_URL = 'https://krwlevjyvjihuhkxpigl.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imtyd2xldmp5dmppaHVoa3hwaWdsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njc3NDc5ODksImV4cCI6MjA4MzMyMzk4OX0.0_BW1ybO95L09cqZdB2T4ESqZqnMn-5vAHJ6wzCZhWk';

interface LyricsDisplayProps {
  isVisible: boolean;
  onClose: () => void;
}

export function LyricsDisplay({ isVisible, onClose }: LyricsDisplayProps) {
  const { currentSong, currentTime, isPlaying } = usePlayer();
  const [lyricsData, setLyricsData] = useState<LyricsData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [activeLineIndex, setActiveLineIndex] = useState(-1);
  const lyricsContainerRef = useRef<HTMLDivElement>(null);
  const activeLineRef = useRef<HTMLDivElement>(null);

  // Fetch lyrics when song changes
  useEffect(() => {
    if (!currentSong) {
      setLyricsData(null);
      return;
    }

    const fetchLyrics = async () => {
      setIsLoading(true);
      setLyricsData(null);

      try {
        const response = await fetch(
          `${SUPABASE_URL}/functions/v1/lyrics-proxy?artist=${encodeURIComponent(currentSong.artist)}&title=${encodeURIComponent(currentSong.title)}`,
          {
            headers: {
              'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error('Failed to fetch lyrics');
        }

        const data = await response.json();
        setLyricsData(data);
      } catch (error) {
        console.error('Lyrics fetch error:', error);
        setLyricsData({ lyrics: null, error: 'Failed to load lyrics' });
      } finally {
        setIsLoading(false);
      }
    };

    fetchLyrics();
  }, [currentSong?.id]);

  // Update active line for synced lyrics
  useEffect(() => {
    if (!lyricsData?.syncedLyrics || !isPlaying) return;

    const syncedLyrics = lyricsData.syncedLyrics;
    let newActiveIndex = -1;

    for (let i = syncedLyrics.length - 1; i >= 0; i--) {
      if (currentTime >= syncedLyrics[i].time) {
        newActiveIndex = i;
        break;
      }
    }

    if (newActiveIndex !== activeLineIndex) {
      setActiveLineIndex(newActiveIndex);
    }
  }, [currentTime, lyricsData?.syncedLyrics, isPlaying, activeLineIndex]);

  // Auto-scroll to active line
  useEffect(() => {
    if (activeLineRef.current && lyricsContainerRef.current) {
      activeLineRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
  }, [activeLineIndex]);

  if (!isVisible) return null;

  const hasSyncedLyrics = lyricsData?.syncedLyrics && lyricsData.syncedLyrics.length > 0;
  const plainLyrics = lyricsData?.lyrics?.split('\n') || [];

  return (
    <div 
      className="fixed inset-0 z-50 bg-background/95 backdrop-blur-lg animate-fade-in"
    >
      {/* Close Button */}
      <button
        onClick={onClose}
        className="absolute top-4 right-4 z-50 p-2.5 rounded-full bg-secondary hover:bg-secondary/80 transition-colors safe-area-top"
      >
        <X className="w-5 h-5 text-foreground" />
      </button>

      <div 
        className="h-full overflow-y-auto px-6 py-20 scrollbar-hide"
        ref={lyricsContainerRef}
      >
        {/* Header */}
        <div className="text-center mb-8">
          <h2 className="text-lg font-semibold text-foreground">{currentSong?.title}</h2>
          <p className="text-sm text-muted-foreground">{currentSong?.artist}</p>
          {lyricsData?.source && (
            <p className="text-xs text-muted-foreground/60 mt-1">via {lyricsData.source}</p>
          )}
        </div>

        {/* Loading */}
        {isLoading && (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-primary mb-4" />
            <p className="text-muted-foreground">Finding lyrics...</p>
          </div>
        )}

        {/* Error / No Lyrics */}
        {!isLoading && (!lyricsData?.lyrics || lyricsData.error) && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center mb-4">
              <Music2 className="w-8 h-8 text-muted-foreground" />
            </div>
            <p className="text-muted-foreground mb-2">No lyrics available</p>
            <p className="text-sm text-muted-foreground/60">
              We couldn't find lyrics for this song
            </p>
          </div>
        )}

        {/* Synced Lyrics */}
        {!isLoading && hasSyncedLyrics && (
          <div className="space-y-4 max-w-lg mx-auto">
            {lyricsData.syncedLyrics!.map((line, index) => (
              <div
                key={index}
                ref={index === activeLineIndex ? activeLineRef : null}
                className={cn(
                  "text-center py-2 transition-all duration-300",
                  index === activeLineIndex
                    ? "text-2xl font-bold text-primary scale-105"
                    : index < activeLineIndex
                    ? "text-lg text-muted-foreground/40"
                    : "text-lg text-muted-foreground/70"
                )}
              >
                {line.text}
              </div>
            ))}
          </div>
        )}

        {/* Plain Lyrics */}
        {!isLoading && !hasSyncedLyrics && plainLyrics.length > 0 && (
          <div className="space-y-3 max-w-lg mx-auto">
            {plainLyrics.map((line, index) => (
              <p
                key={index}
                className={cn(
                  "text-center text-lg",
                  line.trim() === '' ? 'h-4' : 'text-foreground/80'
                )}
              >
                {line}
              </p>
            ))}
          </div>
        )}

        {/* Tap to close hint */}
        <div className="fixed bottom-8 left-0 right-0 text-center">
          <button onClick={onClose} className="mx-auto px-6 py-2 rounded-full bg-secondary text-foreground text-sm font-medium hover:bg-secondary/80 transition-colors">
            Close Lyrics
          </button>
        </div>
      </div>
    </div>
  );
}