import { useNavigate } from 'react-router-dom';
import { Header } from '@/components/Header';
import { SongCard } from '@/components/SongCard';
import { useListeningHistory, useClearHistory } from '@/hooks/useListeningHistory';
import { useAuth } from '@/context/AuthContext';
import { History, Loader2, ArrowLeft, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Song } from '@/types/music';
import { format } from 'date-fns';

export default function ListeningHistory() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: history, isLoading } = useListeningHistory();
  const clearHistoryMutation = useClearHistory();

  // Group history by date and convert to songs
  const groupedHistory: { [date: string]: Song[] } = {};
  
  history?.forEach(h => {
    const songData = (h as any).songs;
    if (!songData) return;
    
    const date = format(new Date(h.played_at), 'MMM d, yyyy');
    if (!groupedHistory[date]) {
      groupedHistory[date] = [];
    }
    
    groupedHistory[date].push({
      id: h.song_id,
      title: songData.title || 'Unknown',
      artist: songData.artists?.name || 'Unknown Artist',
      album: 'Album',
      duration: songData.duration_seconds 
        ? `${Math.floor(songData.duration_seconds / 60)}:${(songData.duration_seconds % 60).toString().padStart(2, '0')}` 
        : '0:00',
      albumArt: songData.album_art_url || 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=300&h=300&fit=crop',
      audioUrl: songData.audio_url || '',
    });
  });

  if (!user) {
    navigate('/auth');
    return null;
  }

  return (
    <div className="min-h-screen pb-36">
      <Header showLogo={false} />
      
      {/* Header section */}
      <div className="px-4 py-6">
        <button 
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-4"
        >
          <ArrowLeft className="w-5 h-5" />
          Back
        </button>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-xl bg-secondary flex items-center justify-center">
              <History className="w-8 h-8 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Listening History</h1>
              <p className="text-muted-foreground">{history?.length || 0} plays</p>
            </div>
          </div>
          
          {history && history.length > 0 && (
            <Button variant="destructive" size="sm" onClick={() => clearHistoryMutation.mutate()} className="gap-2">
              <Trash2 className="w-4 h-4" />
              Clear
            </Button>
          )}
        </div>
      </div>

      {/* History list */}
      <div className="px-4">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : Object.keys(groupedHistory).length > 0 ? (
          <div className="space-y-6">
            {Object.entries(groupedHistory).map(([date, songs]) => (
              <div key={date}>
                <h3 className="text-sm font-medium text-muted-foreground mb-2">{date}</h3>
                <div className="space-y-1">
                  {songs.map((song, idx) => (
                    <div
                      key={`${song.id}-${idx}`}
                      className="animate-fade-in opacity-0"
                      style={{ animationDelay: `${idx * 0.03}s` }}
                    >
                      <SongCard song={song} variant="list" />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <History className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
            <h2 className="text-xl font-semibold mb-2">No history yet</h2>
            <p className="text-muted-foreground">Start listening to build your history!</p>
          </div>
        )}
      </div>
    </div>
  );
}
