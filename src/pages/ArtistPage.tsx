import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Play, Shuffle, Heart, Share2, MoreVertical, Globe, Music, Users } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { SongCard } from '@/components/SongCard';
import { SectionHeader } from '@/components/SectionHeader';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ShareSheet } from '@/components/ShareSheet';
import { usePlayer } from '@/context/PlayerContext';
import { useAuth } from '@/context/AuthContext';
import { getArtistInfo, ArtistInfo } from '@/services/artistInfoApi';
import { searchTracks, FormattedSong } from '@/services/youtubeApi';
import { Song } from '@/types/music';
import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

export default function ArtistPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { playSong, setQueue } = usePlayer();
  const [artistInfo, setArtistInfo] = useState<ArtistInfo | null>(null);
  const [showShare, setShowShare] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followerCount, setFollowerCount] = useState(0);
  const [relatedSongs, setRelatedSongs] = useState<FormattedSong[]>([]);

  // Fetch artist details from DB
  const { data: artist, isLoading: artistLoading } = useQuery({
    queryKey: ['artist', id],
    queryFn: async () => {
      if (!id) return null;
      const { data, error } = await supabase.from('artists').select('*').eq('id', id).single();
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });

  // Fetch artist's songs from DB
  const { data: songs, isLoading: songsLoading } = useQuery({
    queryKey: ['artistSongs', id],
    queryFn: async () => {
      if (!id) return [];
      const { data, error } = await supabase.from('songs')
        .select('id, title, audio_url, album_art_url, duration_seconds, youtube_id, albums (title)')
        .eq('artist_id', id).limit(20);
      if (error) throw error;
      return data || [];
    },
    enabled: !!id,
  });

  // Fetch albums
  const { data: albums } = useQuery({
    queryKey: ['artistAlbums', id],
    queryFn: async () => {
      if (!id) return [];
      const { data, error } = await supabase.from('albums').select('*')
        .eq('artist_id', id).order('release_date', { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!id,
  });

  // Load artist bio and related artists from external API
  useEffect(() => {
    if (!artist?.name) return;
    getArtistInfo(artist.name).then(info => {
      if (info) setArtistInfo(info);
    });
    // Load related tracks from YouTube
    searchTracks(`${artist.name} best songs`, 10).then(setRelatedSongs).catch(() => {});
  }, [artist?.name]);

  // Check follow status
  useEffect(() => {
    if (!user || !artist?.name) return;
    supabase.from('artist_follows')
      .select('id')
      .eq('user_id', user.id)
      .eq('artist_name', artist.name)
      .maybeSingle()
      .then(({ data }) => setIsFollowing(!!data));
    supabase.from('artist_follows')
      .select('id', { count: 'exact' })
      .eq('artist_name', artist.name)
      .then(({ count }) => setFollowerCount(count || 0));
  }, [user, artist?.name]);

  const handleFollow = async () => {
    if (!user || !artist?.name) { toast.error('Sign in to follow'); return; }
    if (isFollowing) {
      await supabase.from('artist_follows').delete().eq('user_id', user.id).eq('artist_name', artist.name);
      setIsFollowing(false);
      setFollowerCount(prev => prev - 1);
    } else {
      await supabase.from('artist_follows').insert({ user_id: user.id, artist_name: artist.name });
      setIsFollowing(true);
      setFollowerCount(prev => prev + 1);
      toast.success(`Following ${artist.name}!`);
    }
  };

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

  // Merge DB songs with YouTube related songs
  const allSongs: Song[] = [
    ...formattedSongs,
    ...relatedSongs.map(s => ({
      id: s.id, title: s.title, artist: s.artist, album: s.album,
      duration: s.duration, durationSeconds: s.durationSeconds,
      albumArt: s.albumArt, audioUrl: s.audioUrl, youtubeId: s.youtubeId,
    })),
  ];

  const handlePlayAll = () => {
    if (allSongs.length > 0) { setQueue(allSongs); playSong(allSongs[0]); }
  };
  const handleShufflePlay = () => {
    if (allSongs.length > 0) {
      const shuffled = [...allSongs].sort(() => Math.random() - 0.5);
      setQueue(shuffled); playSong(shuffled[0]);
    }
  };

  const isLoading = artistLoading || songsLoading;
  const artistImage = artist?.image_url || artistInfo?.image;
  const bio = artistInfo?.bio;

  return (
    <div className="min-h-screen pb-32 bg-background">
      {/* Hero Header */}
      <div className="relative">
        <div className="absolute inset-0 h-72">
          {artistImage ? (
            <img src={artistImage} alt={artist?.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full bg-gradient-to-b from-primary/30 to-background" />
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-background/60 to-background" />
        </div>

        <header className="relative z-10 flex items-center justify-between px-4 py-4 safe-area-top">
          <button onClick={() => navigate(-1)} className="w-10 h-10 rounded-full bg-background/50 backdrop-blur-sm flex items-center justify-center">
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <div className="flex gap-2">
            <button onClick={() => setShowShare(true)} className="w-10 h-10 rounded-full bg-background/50 backdrop-blur-sm flex items-center justify-center">
              <Share2 className="w-5 h-5 text-foreground" />
            </button>
          </div>
        </header>

        <div className="relative z-10 px-4 pt-24 pb-6">
          {isLoading ? (
            <>
              <Skeleton className="h-8 w-48 mb-2" />
              <Skeleton className="h-4 w-32" />
            </>
          ) : (
            <>
              <h1 className="text-3xl font-bold mb-1 text-foreground">{artist?.name}</h1>
              <div className="flex items-center gap-3 text-muted-foreground text-sm">
                <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5" /> {followerCount} followers</span>
                <span>•</span>
                <span>{allSongs.length} songs</span>
                {albums && albums.length > 0 && <><span>•</span><span>{albums.length} albums</span></>}
              </div>
              {artistInfo?.genre && (
                <p className="text-xs text-primary font-semibold mt-1">{artistInfo.genre}</p>
              )}
            </>
          )}

          <div className="flex items-center gap-3 mt-4">
            <Button onClick={handlePlayAll} className="rounded-full gap-2" disabled={allSongs.length === 0}>
              <Play className="w-4 h-4" fill="currentColor" /> Play
            </Button>
            <Button variant="outline" onClick={handleShufflePlay} className="rounded-full gap-2" disabled={allSongs.length === 0}>
              <Shuffle className="w-4 h-4" /> Shuffle
            </Button>
            <Button
              variant={isFollowing ? "secondary" : "outline"}
              onClick={handleFollow}
              className="rounded-full gap-2"
            >
              <Heart className={cn("w-4 h-4", isFollowing && "fill-current")} />
              {isFollowing ? 'Following' : 'Follow'}
            </Button>
          </div>
        </div>
      </div>

      {/* Artist Bio */}
      {bio && (
        <section className="px-4 py-4">
          <SectionHeader title="About" />
          <p className="text-sm text-muted-foreground mt-2 leading-relaxed line-clamp-4">{bio}</p>
          {artistInfo?.country && (
            <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1">
              <Globe className="w-3 h-3" /> {artistInfo.country}
              {artistInfo.formedYear && ` • Active since ${artistInfo.formedYear}`}
            </p>
          )}
        </section>
      )}

      {/* Top Songs */}
      <section className="px-4 py-4">
        <SectionHeader title="Top songs" />
        {songsLoading ? (
          <div className="mt-3 space-y-2">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className="flex items-center gap-3 p-3">
                <Skeleton className="h-12 w-12 rounded-lg" />
                <div className="flex-1"><Skeleton className="h-4 w-32" /><Skeleton className="mt-2 h-3 w-20" /></div>
              </div>
            ))}
          </div>
        ) : allSongs.length > 0 ? (
          <div className="mt-3 space-y-1">
            {allSongs.slice(0, 8).map((song, idx) => (
              <div key={song.id} className="animate-fade-in opacity-0" style={{ animationDelay: `${idx * 0.05}s` }}>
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
          <div className="px-4"><SectionHeader title="Albums" /></div>
          <div className="mt-3 flex gap-3 overflow-x-auto scrollbar-hide px-4 pb-2">
            {albums.map((album, idx) => (
              <div key={album.id} className="min-w-[140px] max-w-[140px] animate-fade-in opacity-0" style={{ animationDelay: `${idx * 0.05}s` }}>
                <div className="aspect-square rounded-xl overflow-hidden bg-secondary mb-2">
                  {album.cover_art_url ? (
                    <img src={album.cover_art_url} alt={album.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                      <Music className="w-8 h-8 text-primary/30" />
                    </div>
                  )}
                </div>
                <p className="text-sm font-medium truncate">{album.title}</p>
                {album.release_date && <p className="text-xs text-muted-foreground">{new Date(album.release_date).getFullYear()}</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Related songs from YouTube */}
      {relatedSongs.length > 0 && (
        <section className="px-4 py-4">
          <SectionHeader title="You might also like" />
          <div className="mt-3 space-y-1">
            {relatedSongs.slice(0, 5).map((song, idx) => {
              const s: Song = {
                id: song.id, title: song.title, artist: song.artist, album: song.album,
                duration: song.duration, albumArt: song.albumArt, audioUrl: song.audioUrl, youtubeId: song.youtubeId,
              };
              return (
                <div key={song.id} className="animate-fade-in opacity-0" style={{ animationDelay: `${idx * 0.05}s` }}>
                  <SongCard song={s} variant="list" />
                </div>
              );
            })}
          </div>
        </section>
      )}

      <ShareSheet
        isOpen={showShare}
        onClose={() => setShowShare(false)}
        title={artist?.name || ''}
        type="song"
      />
    </div>
  );
}
