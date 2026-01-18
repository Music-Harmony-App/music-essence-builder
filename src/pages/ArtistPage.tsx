import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Play, Shuffle, Heart, MoreVertical } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { SongCard } from '@/components/SongCard';
import { SectionHeader } from '@/components/SectionHeader';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { usePlayer } from '@/context/PlayerContext';
import { Song } from '@/types/music';

export default function ArtistPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { playSong, setQueue } = usePlayer();

  // Fetch artist details
  const { data: artist, isLoading: artistLoading } = useQuery({
    queryKey: ['artist', id],
    queryFn: async () => {
      if (!id) return null;
      const { data, error } = await supabase
        .from('artists')
        .select('*')
        .eq('id', id)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });

  // Fetch artist's songs
  const { data: songs, isLoading: songsLoading } = useQuery({
    queryKey: ['artistSongs', id],
    queryFn: async () => {
      if (!id) return [];
      const { data, error } = await supabase
        .from('songs')
        .select(`
          id,
          title,
          audio_url,
          album_art_url,
          duration_seconds,
          youtube_id,
          albums (title)
        `)
        .eq('artist_id', id)
        .limit(20);
      if (error) throw error;
      return data || [];
    },
    enabled: !!id,
  });

  // Fetch artist's albums
  const { data: albums, isLoading: albumsLoading } = useQuery({
    queryKey: ['artistAlbums', id],
    queryFn: async () => {
      if (!id) return [];
      const { data, error } = await supabase
        .from('albums')
        .select('*')
        .eq('artist_id', id)
        .order('release_date', { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!id,
  });

  // Convert to Song type
  const formattedSongs: Song[] = songs?.map(s => ({
    id: s.id,
    title: s.title,
    artist: artist?.name || 'Unknown Artist',
    album: (s.albums as any)?.title || 'Single',
    duration: s.duration_seconds 
      ? `${Math.floor(s.duration_seconds / 60)}:${(s.duration_seconds % 60).toString().padStart(2, '0')}` 
      : '0:00',
    durationSeconds: s.duration_seconds,
    albumArt: s.album_art_url || 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=300&h=300&fit=crop',
    audioUrl: s.audio_url,
    youtubeId: s.youtube_id || undefined,
  })) || [];

  const handlePlayAll = () => {
    if (formattedSongs.length > 0) {
      setQueue(formattedSongs);
      playSong(formattedSongs[0]);
    }
  };

  const handleShufflePlay = () => {
    if (formattedSongs.length > 0) {
      const shuffled = [...formattedSongs].sort(() => Math.random() - 0.5);
      setQueue(shuffled);
      playSong(shuffled[0]);
    }
  };

  const isLoading = artistLoading || songsLoading;

  return (
    <div className="min-h-screen pb-32 bg-background">
      {/* Header with gradient */}
      <div className="relative">
        {/* Background image */}
        <div className="absolute inset-0 h-64">
          {artist?.image_url ? (
            <img 
              src={artist.image_url} 
              alt={artist.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-b from-primary/30 to-background" />
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-background/60 to-background" />
        </div>

        {/* Back button */}
        <header className="relative z-10 flex items-center gap-4 px-4 py-4">
          <button 
            onClick={() => navigate(-1)}
            className="icon-button bg-background/50 backdrop-blur-sm"
          >
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
        </header>

        {/* Artist info */}
        <div className="relative z-10 px-4 pt-20 pb-6">
          {isLoading ? (
            <>
              <Skeleton className="h-8 w-48 mb-2" />
              <Skeleton className="h-4 w-32" />
            </>
          ) : (
            <>
              <h1 className="text-3xl font-bold mb-1">{artist?.name}</h1>
              <p className="text-muted-foreground text-sm">
                {formattedSongs.length} songs • {albums?.length || 0} albums
              </p>
            </>
          )}

          {/* Action buttons */}
          <div className="flex items-center gap-3 mt-6">
            <Button 
              onClick={handlePlayAll}
              className="rounded-full gap-2"
              disabled={formattedSongs.length === 0}
            >
              <Play className="w-4 h-4" fill="currentColor" />
              Play
            </Button>
            <Button 
              variant="outline" 
              onClick={handleShufflePlay}
              className="rounded-full gap-2"
              disabled={formattedSongs.length === 0}
            >
              <Shuffle className="w-4 h-4" />
              Shuffle
            </Button>
            <button className="icon-button">
              <Heart className="w-5 h-5" />
            </button>
            <button className="icon-button">
              <MoreVertical className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Top Songs */}
      <section className="px-4 py-4">
        <SectionHeader title="Top songs" />
        {songsLoading ? (
          <div className="mt-3 space-y-2">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className="flex items-center gap-3 p-3">
                <Skeleton className="h-12 w-12 rounded-lg" />
                <div className="flex-1">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="mt-2 h-3 w-20" />
                </div>
              </div>
            ))}
          </div>
        ) : formattedSongs.length > 0 ? (
          <div className="mt-3 space-y-1">
            {formattedSongs.slice(0, 5).map((song, idx) => (
              <div 
                key={song.id}
                className="animate-fade-in opacity-0"
                style={{ animationDelay: `${idx * 0.05}s` }}
              >
                <SongCard song={song} variant="list" showIndex={idx + 1} />
              </div>
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground text-sm mt-3">No songs available.</p>
        )}
      </section>

      {/* Albums */}
      {albums && albums.length > 0 && (
        <section className="py-4">
          <div className="px-4">
            <SectionHeader title="Albums" />
          </div>
          <div className="mt-3 flex gap-3 overflow-x-auto scrollbar-hide px-4 pb-2">
            {albums.map((album, idx) => (
              <div 
                key={album.id}
                className="min-w-[140px] max-w-[140px] animate-fade-in opacity-0"
                style={{ animationDelay: `${idx * 0.05}s` }}
              >
                <div className="aspect-square rounded-xl overflow-hidden bg-secondary mb-2">
                  {album.cover_art_url ? (
                    <img 
                      src={album.cover_art_url} 
                      alt={album.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-primary/20 to-primary/5" />
                  )}
                </div>
                <p className="text-sm font-medium truncate">{album.title}</p>
                {album.release_date && (
                  <p className="text-xs text-muted-foreground">
                    {new Date(album.release_date).getFullYear()}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* All Songs */}
      {formattedSongs.length > 5 && (
        <section className="px-4 py-4">
          <SectionHeader title="All songs" />
          <div className="mt-3 space-y-1">
            {formattedSongs.slice(5).map((song, idx) => (
              <div 
                key={song.id}
                className="animate-fade-in opacity-0"
                style={{ animationDelay: `${idx * 0.05}s` }}
              >
                <SongCard song={song} variant="list" />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
