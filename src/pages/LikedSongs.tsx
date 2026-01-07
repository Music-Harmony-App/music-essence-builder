import { useNavigate } from 'react-router-dom';
import { Header } from '@/components/Header';
import { SongCard } from '@/components/SongCard';
import { useLikedSongs } from '@/hooks/useLikedSongs';
import { useAuth } from '@/context/AuthContext';
import { Heart, Loader2, ArrowLeft, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { usePlayer } from '@/context/PlayerContext';
import { Song } from '@/types/music';

export default function LikedSongs() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: likedSongs, isLoading } = useLikedSongs();
  const { playSong } = usePlayer();

  // Convert liked songs to displayable format
  const songs: Song[] = likedSongs?.map(ls => {
    const songData = (ls as any).songs;
    return {
      id: ls.song_id,
      title: songData?.title || 'Unknown',
      artist: songData?.artists?.name || 'Unknown Artist',
      album: 'Album',
      duration: songData?.duration_seconds ? `${Math.floor(songData.duration_seconds / 60)}:${(songData.duration_seconds % 60).toString().padStart(2, '0')}` : '0:00',
      albumArt: songData?.album_art_url || 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=300&h=300&fit=crop',
      audioUrl: songData?.audio_url || '',
    };
  }).filter(s => s.title !== 'Unknown') || [];

  const handlePlayAll = () => {
    if (songs.length > 0) {
      playSong(songs[0]);
    }
  };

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

        <div className="flex items-end gap-4">
          <div className="w-32 h-32 rounded-xl bg-gradient-to-br from-primary to-primary/50 flex items-center justify-center">
            <Heart className="w-16 h-16 text-primary-foreground" fill="currentColor" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground uppercase">Playlist</p>
            <h1 className="text-2xl font-bold">Liked Songs</h1>
            <p className="text-muted-foreground">{songs.length} songs</p>
          </div>
        </div>

        {songs.length > 0 && (
          <Button onClick={handlePlayAll} className="mt-4 gap-2">
            <Play className="w-4 h-4" fill="currentColor" />
            Play All
          </Button>
        )}
      </div>

      {/* Songs list */}
      <div className="px-4">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : songs.length > 0 ? (
          <div className="space-y-1">
            {songs.map((song, idx) => (
              <div
                key={song.id}
                className="animate-fade-in opacity-0"
                style={{ animationDelay: `${idx * 0.03}s` }}
              >
                <SongCard song={song} variant="list" />
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <Heart className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
            <h2 className="text-xl font-semibold mb-2">No liked songs yet</h2>
            <p className="text-muted-foreground">Start liking songs to build your collection!</p>
          </div>
        )}
      </div>
    </div>
  );
}
