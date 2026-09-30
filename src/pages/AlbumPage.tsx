import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Play, Shuffle, Heart, MoreVertical, Loader2, Info, Download, Share2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { usePlayer } from '@/context/PlayerContext';
import { supabase } from '@/integrations/supabase/client';
import { getYouTubeAlbum } from '@/services/youtubeApi';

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
  const { playSong, setQueue, currentSong, isPlaying } = usePlayer();
  const [album, setAlbum] = useState<AlbumData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchAlbum() {
      if (!id) return;
      const albumId = decodeURIComponent(id);
      setIsLoading(true);
      setError(null);
      try {
        const { data: albumData } = await supabase
          .from('albums')
          .select(`*, artists (name, image_url), songs (id, title, duration_seconds, album_art_url, youtube_id, artists (name))`)
          .eq('id', albumId)
          .single();

        if (albumData) {
          const tracks: AlbumTrack[] = (albumData.songs || []).map((song: any) => ({
            id: song.id, title: song.title,
            artist: song.artists?.name || albumData.artists?.name || 'Unknown Artist',
            duration: formatDuration(song.duration_seconds),
            thumbnail: song.album_art_url || albumData.cover_art_url || '',
            youtubeId: song.youtube_id,
          }));
          setAlbum({ id: albumData.id, title: albumData.title, artist: albumData.artists?.name || 'Unknown Artist',
            coverArt: albumData.cover_art_url || '', releaseDate: albumData.release_date, trackCount: tracks.length, tracks });
        } else {
          const result = await getYouTubeAlbum(albumId);
          if (result?.tracks.length) {
            const tracks: AlbumTrack[] = result.tracks.map(track => ({
              id: track.id,
              title: track.title,
              artist: track.artist,
              duration: track.duration,
              thumbnail: track.albumArt,
              youtubeId: track.youtubeId,
            }));
            setAlbum({
              id: result.album.id,
              title: result.album.title,
              artist: result.album.artist,
              coverArt: result.album.albumArt,
              releaseDate: result.album.releaseDate,
              trackCount: result.album.trackCount ?? tracks.length,
              tracks,
            });
            return;
          }
          setError('Album not found');
          return;
          const response = await fetch(
            `https://krwlevjyvjihuhkxpigl.supabase.co/functions/v1/youtube-proxy?endpoint=playlist&playlistId=${id}&maxResults=50`,
            { headers: { 'Authorization': `Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imtyd2xldmp5dmppaHVoa3hwaWdsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njc3NDc5ODksImV4cCI6MjA4MzMyMzk4OX0.0_BW1ybO95L09cqZdB2T4ESqZqnMn-5vAHJ6wzCZhWk` } }
          );
          if (response.ok) {
            const data = await response.json();
            if (data.items?.length > 0) {
              const tracks: AlbumTrack[] = data.items.map((item: any) => ({
                id: item.snippet?.resourceId?.videoId || item.id, title: item.snippet?.title || 'Unknown Track',
                artist: item.snippet?.videoOwnerChannelTitle || 'Unknown Artist', duration: '0:00',
                thumbnail: item.snippet?.thumbnails?.high?.url || '', youtubeId: item.snippet?.resourceId?.videoId,
              }));
              setAlbum({ id, title: data.items[0]?.snippet?.playlistTitle || 'Playlist',
                artist: data.items[0]?.snippet?.videoOwnerChannelTitle || 'Various Artists',
                coverArt: data.items[0]?.snippet?.thumbnails?.high?.url || '', trackCount: tracks.length, tracks });
            } else setError('Album not found');
          } else setError('Failed to load album');
        }
      } catch { setError('Failed to load album'); }
      finally { setIsLoading(false); }
    }
    fetchAlbum();
  }, [id]);

  function formatDuration(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }

  const toPlayerSong = (track: AlbumTrack) => ({
    id: track.id,
    title: track.title,
    artist: track.artist,
    album: album?.title || '',
    duration: track.duration,
    albumArt: track.thumbnail,
    youtubeId: track.youtubeId,
  });

  const handlePlayTrack = (track: AlbumTrack) => {
    if (album) setQueue(album.tracks.map(toPlayerSong));
    playSong(toPlayerSong(track));
  };

  const handlePlayAll = () => {
    if (!album?.tracks.length) return;
    const songs = album.tracks.map(toPlayerSong);
    setQueue(songs);
    playSong(songs[0]);
  };
  const handleShuffle = () => {
    if (!album?.tracks.length) return;
    const songs = [...album.tracks].sort(() => Math.random() - 0.5).map(toPlayerSong);
    setQueue(songs);
    playSong(songs[0]);
  };

  if (isLoading) return <div className="min-h-screen bg-background flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;

  if (error || !album) return (
    <div className="min-h-screen bg-background">
      <div className="flex items-center gap-4 px-5 py-4">
        <button onClick={() => navigate(-1)} className="p-2 -ml-2 rounded-full hover:bg-muted"><ArrowLeft className="w-5 h-5" /></button>
      </div>
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <p className="text-muted-foreground">{error || 'Album not found'}</p>
        <button onClick={() => navigate(-1)} className="px-6 py-2.5 rounded-full bg-primary text-primary-foreground font-semibold">Go Back</button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background pb-[200px] relative">
      {/* Hero gradient backdrop using album art */}
      <div className="absolute inset-x-0 top-0 h-[420px] overflow-hidden pointer-events-none">
        <img src={album.coverArt} alt="" className="w-full h-full object-cover blur-3xl opacity-40 scale-150" />
        <div className="absolute inset-0 bg-gradient-to-b from-background/40 via-background/70 to-background" />
      </div>

      {/* Header */}
      <div className="relative flex items-center justify-between px-5 py-4 safe-area-top">
        <button onClick={() => navigate(-1)} className="w-10 h-10 -ml-2 rounded-full hover:bg-white/5 flex items-center justify-center"><ArrowLeft className="w-5 h-5" /></button>
        <button className="w-10 h-10 -mr-2 rounded-full hover:bg-white/5 flex items-center justify-center"><MoreVertical className="w-5 h-5" /></button>
      </div>

      {/* Album Cover & Info */}
      <div className="relative flex flex-col items-center px-5 pb-6">
        <img
          src={album.coverArt}
          alt={album.title}
          className="w-52 h-52 rounded-2xl object-cover mb-5"
          style={{ boxShadow: '0 24px 60px rgba(0,0,0,0.55), 0 0 32px hsla(258, 90%, 66%, 0.25)' }}
        />
        <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground mb-1.5 font-semibold">Album</p>
        <h1 className="font-display text-2xl font-extrabold text-center leading-tight tracking-tight">{album.title}</h1>
        <p className="text-muted-foreground text-sm mt-1.5">{album.artist}</p>
        {album.releaseDate && <p className="text-muted-foreground text-xs mt-0.5">{new Date(album.releaseDate).getFullYear()} · {album.trackCount} songs</p>}
      </div>

      {/* Action Buttons — Play & Shuffle */}
      <div className="relative flex items-center justify-center gap-3 px-5 mb-4">
        <button
          onClick={handlePlayAll}
          className="flex items-center gap-2 px-8 py-3.5 rounded-full bg-primary text-primary-foreground font-bold text-sm press"
          style={{ boxShadow: 'var(--shadow-button)' }}
        >
          <Play className="w-5 h-5" fill="currentColor" />
          Play
        </button>
        <button
          onClick={handleShuffle}
          className="flex items-center gap-2 px-8 py-3.5 rounded-full bg-card border border-white/10 text-foreground font-bold text-sm press"
        >
          <Shuffle className="w-5 h-5" />
          Shuffle
        </button>
      </div>

      {/* Quick Actions */}
      <div className="flex items-center justify-center gap-6 px-5 mb-6">
        <button className="flex flex-col items-center gap-1 text-muted-foreground">
          <Heart className="w-5 h-5" />
          <span className="text-[10px] font-medium">Favorite</span>
        </button>
        <button className="flex flex-col items-center gap-1 text-muted-foreground">
          <Info className="w-5 h-5" />
          <span className="text-[10px] font-medium">Album Info</span>
        </button>
        <button className="flex flex-col items-center gap-1 text-muted-foreground">
          <Download className="w-5 h-5" />
          <span className="text-[10px] font-medium">Download</span>
        </button>
        <button className="flex flex-col items-center gap-1 text-muted-foreground">
          <Share2 className="w-5 h-5" />
          <span className="text-[10px] font-medium">Share</span>
        </button>
      </div>

      {/* Track List */}
      <div className="relative px-3">
        {album.tracks.map((track, index) => {
          const isCurrentTrack = currentSong?.id === track.id;
          return (
            <button
              key={track.id}
              onClick={() => handlePlayTrack(track)}
              className={cn(
                "flex items-center gap-3 w-full p-3 rounded-xl transition-colors text-left",
                isCurrentTrack ? "bg-primary/10" : "hover:bg-white/5"
              )}
            >
              <span className={cn("w-6 text-center text-xs font-mono font-semibold", isCurrentTrack ? "text-primary" : "text-muted-foreground")}>
                {isCurrentTrack && isPlaying ? '♪' : (index + 1).toString().padStart(2, '0')}
              </span>
              <div className="flex-1 min-w-0">
                <p className={cn("font-semibold text-sm truncate", isCurrentTrack && "text-primary")}>{track.title}</p>
                <p className="text-xs text-muted-foreground truncate">{track.artist}</p>
              </div>
              <span className="text-[11px] font-mono text-muted-foreground">{track.duration}</span>
              <button className="p-1.5 rounded-full hover:bg-white/10" onClick={(e) => e.stopPropagation()}>
                <MoreVertical className="w-4 h-4 text-muted-foreground" />
              </button>
            </button>
          );
        })}
      </div>
    </div>
  );
}
