import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Play, Shuffle, Heart, MoreHorizontal, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { usePlayer } from '@/context/PlayerContext';
import { supabase } from '@/integrations/supabase/client';

interface AlbumTrack {
  id: string;
  title: string;
  artist: string;
  duration: string;
  thumbnail: string;
  youtubeId?: string;
}

interface AlbumData {
  id: string;
  title: string;
  artist: string;
  coverArt: string;
  releaseDate?: string;
  trackCount: number;
  tracks: AlbumTrack[];
}

export default function AlbumPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { playSong } = usePlayer();
  const [album, setAlbum] = useState<AlbumData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchAlbum() {
      if (!id) return;
      
      setIsLoading(true);
      setError(null);

      try {
        // Try to fetch from Supabase first
        const { data: albumData, error: albumError } = await supabase
          .from('albums')
          .select(`
            *,
            artists (name, image_url),
            songs (id, title, duration_seconds, album_art_url, youtube_id, artists (name))
          `)
          .eq('id', id)
          .single();

        if (albumData) {
          const tracks: AlbumTrack[] = (albumData.songs || []).map((song: any) => ({
            id: song.id,
            title: song.title,
            artist: song.artists?.name || albumData.artists?.name || 'Unknown Artist',
            duration: formatDuration(song.duration_seconds),
            thumbnail: song.album_art_url || albumData.cover_art_url || '',
            youtubeId: song.youtube_id,
          }));

          setAlbum({
            id: albumData.id,
            title: albumData.title,
            artist: albumData.artists?.name || 'Unknown Artist',
            coverArt: albumData.cover_art_url || '',
            releaseDate: albumData.release_date,
            trackCount: tracks.length,
            tracks,
          });
        } else {
          // If not in Supabase, try YouTube playlist
          const response = await fetch(
            `https://krwlevjyvjihuhkxpigl.supabase.co/functions/v1/youtube-proxy?endpoint=playlist&playlistId=${id}&maxResults=50`,
            {
              headers: {
                'Authorization': `Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imtyd2xldmp5dmppaHVoa3hwaWdsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njc3NDc5ODksImV4cCI6MjA4MzMyMzk4OX0.0_BW1ybO95L09cqZdB2T4ESqZqnMn-5vAHJ6wzCZhWk`,
              },
            }
          );

          if (response.ok) {
            const data = await response.json();
            
            if (data.items && data.items.length > 0) {
              const tracks: AlbumTrack[] = data.items.map((item: any) => ({
                id: item.snippet?.resourceId?.videoId || item.id,
                title: item.snippet?.title || 'Unknown Track',
                artist: item.snippet?.videoOwnerChannelTitle || 'Unknown Artist',
                duration: '0:00',
                thumbnail: item.snippet?.thumbnails?.high?.url || item.snippet?.thumbnails?.default?.url || '',
                youtubeId: item.snippet?.resourceId?.videoId,
              }));

              setAlbum({
                id: id,
                title: data.items[0]?.snippet?.playlistTitle || 'Playlist',
                artist: data.items[0]?.snippet?.videoOwnerChannelTitle || 'Various Artists',
                coverArt: data.items[0]?.snippet?.thumbnails?.high?.url || '',
                trackCount: tracks.length,
                tracks,
              });
            } else {
              setError('Album not found');
            }
          } else {
            setError('Failed to load album');
          }
        }
      } catch (err) {
        console.error('Error fetching album:', err);
        setError('Failed to load album');
      } finally {
        setIsLoading(false);
      }
    }

    fetchAlbum();
  }, [id]);

  function formatDuration(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }

  const handlePlayTrack = (track: AlbumTrack) => {
    playSong({
      id: track.id,
      title: track.title,
      artist: track.artist,
      album: album?.title || '',
      duration: track.duration,
      albumArt: track.thumbnail,
      youtubeId: track.youtubeId,
    });
  };

  const handlePlayAll = () => {
    if (album && album.tracks.length > 0) {
      handlePlayTrack(album.tracks[0]);
    }
  };

  const handleShuffle = () => {
    if (album && album.tracks.length > 0) {
      const randomIndex = Math.floor(Math.random() * album.tracks.length);
      handlePlayTrack(album.tracks[randomIndex]);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !album) {
    return (
      <div className="min-h-screen bg-background">
        <div className="sticky top-0 z-10 bg-background/80 backdrop-blur-lg">
          <div className="flex items-center gap-4 px-4 py-4">
            <button onClick={() => navigate(-1)} className="p-2 -ml-2">
              <ArrowLeft className="w-6 h-6" />
            </button>
            <h1 className="text-lg font-semibold">Album</h1>
          </div>
        </div>
        <div className="flex flex-col items-center justify-center py-20 gap-4">
          <p className="text-muted-foreground">{error || 'Album not found'}</p>
          <button
            onClick={() => navigate(-1)}
            className="px-4 py-2 rounded-lg bg-primary text-primary-foreground"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-36">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background/80 backdrop-blur-lg">
        <div className="flex items-center justify-between px-4 py-4">
          <button onClick={() => navigate(-1)} className="p-2 -ml-2">
            <ArrowLeft className="w-6 h-6" />
          </button>
          <button className="p-2 -mr-2">
            <MoreHorizontal className="w-6 h-6" />
          </button>
        </div>
      </div>

      {/* Album Cover & Info */}
      <div className="px-4 py-4">
        <div className="flex flex-col items-center gap-4">
          <img
            src={album.coverArt}
            alt={album.title}
            className="w-48 h-48 rounded-lg shadow-xl object-cover"
          />
          <div className="text-center">
            <h1 className="text-xl font-bold">{album.title}</h1>
            <p className="text-muted-foreground">{album.artist}</p>
            <p className="text-sm text-muted-foreground mt-1">
              {album.trackCount} tracks
              {album.releaseDate && ` • ${new Date(album.releaseDate).getFullYear()}`}
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-center gap-4 mt-6">
          <button className="p-3 rounded-full bg-secondary">
            <Heart className="w-6 h-6" />
          </button>
          <button 
            onClick={handlePlayAll}
            className="flex items-center gap-2 px-8 py-3 rounded-full bg-primary text-primary-foreground"
          >
            <Play className="w-5 h-5 fill-current" />
            Play
          </button>
          <button 
            onClick={handleShuffle}
            className="p-3 rounded-full bg-secondary"
          >
            <Shuffle className="w-6 h-6" />
          </button>
        </div>
      </div>

      {/* Track List */}
      <div className="px-4 py-4">
        <h2 className="text-lg font-semibold mb-4">Tracks</h2>
        <div className="flex flex-col gap-1">
          {album.tracks.map((track, index) => (
            <button
              key={track.id}
              onClick={() => handlePlayTrack(track)}
              className="flex items-center gap-3 p-3 rounded-lg hover:bg-secondary/60 transition-colors"
            >
              <span className="w-6 text-center text-sm text-muted-foreground">
                {index + 1}
              </span>
              <img
                src={track.thumbnail}
                alt={track.title}
                className="w-12 h-12 rounded object-cover"
              />
              <div className="flex-1 min-w-0 text-left">
                <p className="font-medium truncate">{track.title}</p>
                <p className="text-sm text-muted-foreground truncate">{track.artist}</p>
              </div>
              <span className="text-sm text-muted-foreground">{track.duration}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
