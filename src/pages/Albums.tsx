import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Disc, Loader2, Play, Search, Music } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { usePlayer } from '@/context/PlayerContext';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { searchTracks, FormattedSong } from '@/services/youtubeApi';
import { Song } from '@/context/PlayerContext';
import { toast } from 'sonner';

interface AlbumRow {
  id: string;
  title: string;
  cover_art_url: string | null;
  release_date: string | null;
  artist_name: string;
}

export default function Albums() {
  const navigate = useNavigate();
  const { playSong, setQueue } = usePlayer();
  const [albums, setAlbums] = useState<AlbumRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [ytAlbums, setYtAlbums] = useState<FormattedSong[]>([]);
  const [ytLoading, setYtLoading] = useState(false);

  useEffect(() => {
    loadAlbums();
  }, []);

  useEffect(() => {
    if (!searchQuery.trim()) { setYtAlbums([]); return; }
    const timer = setTimeout(async () => {
      setYtLoading(true);
      try {
        const results = await searchTracks(`${searchQuery} full album`, 20);
        setYtAlbums(results);
      } catch { /* silently fail */ }
      setYtLoading(false);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const loadAlbums = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('albums')
      .select('id, title, cover_art_url, release_date, artists(name)')
      .order('created_at', { ascending: false })
      .limit(50);

    if (data) {
      setAlbums(data.map((a: any) => ({
        id: a.id,
        title: a.title,
        cover_art_url: a.cover_art_url,
        release_date: a.release_date,
        artist_name: a.artists?.name || 'Unknown Artist',
      })));
    }
    setLoading(false);
  };

  const handlePlayYt = (track: FormattedSong) => {
    const song: Song = {
      id: track.id, title: track.title, artist: track.artist, album: track.album,
      duration: track.duration, albumArt: track.albumArt, audioUrl: track.audioUrl, youtubeId: track.youtubeId,
    };
    playSong(song);
  };

  // Featured album queries for discovery
  const [featured, setFeatured] = useState<FormattedSong[]>([]);
  const [featuredLoading, setFeaturedLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const results = await searchTracks('best albums 2025 2026 new releases', 16);
        setFeatured(results);
      } catch {}
      setFeaturedLoading(false);
    })();
  }, []);

  return (
    <div className="min-h-screen bg-background pb-40">
      <header className="sticky top-0 z-20 bg-background/95 backdrop-blur-sm border-b border-border">
        <div className="flex items-center gap-4 px-4 py-4 safe-area-top">
          <button onClick={() => navigate(-1)} className="p-2 rounded-full hover:bg-muted">
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <div className="flex items-center gap-2">
            <Disc className="w-5 h-5 text-primary" />
            <h1 className="text-lg font-bold text-foreground">Albums</h1>
          </div>
        </div>
      </header>

      {/* Search */}
      <section className="px-4 py-3">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            type="text" placeholder="Search albums..."
            value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 h-11 bg-muted/50 border-border/50 rounded-2xl text-sm"
          />
        </div>
      </section>

      {/* Search Results */}
      {searchQuery.trim() && (
        <section className="px-4 py-2">
          <h2 className="text-base font-bold text-foreground mb-3">Search Results</h2>
          {ytLoading ? (
            <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
          ) : ytAlbums.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No results found</p>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {ytAlbums.map((track) => (
                <button key={track.id} onClick={() => handlePlayYt(track)} className="group text-left rounded-2xl overflow-hidden bg-card border border-border transition-all active:scale-[0.97]">
                  <div className="relative aspect-square bg-muted">
                    <img src={track.albumArt} alt={track.title} className="w-full h-full object-cover" loading="lazy" />
                    <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center"><Play className="w-4 h-4 text-primary-foreground ml-0.5" fill="currentColor" /></div>
                    </div>
                  </div>
                  <div className="p-3">
                    <p className="text-sm font-semibold text-foreground truncate">{track.title}</p>
                    <p className="text-xs text-muted-foreground truncate">{track.artist}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* DB Albums */}
      {!searchQuery.trim() && (
        <>
          {albums.length > 0 && (
            <section className="px-4 py-2">
              <h2 className="text-base font-bold text-foreground mb-3">Your Library Albums</h2>
              <div className="grid grid-cols-2 gap-3">
                {albums.map((album) => (
                  <button key={album.id} onClick={() => navigate(`/album/${album.id}`)}
                    className="group text-left rounded-2xl overflow-hidden bg-card border border-border transition-all active:scale-[0.97]">
                    <div className="relative aspect-square bg-muted">
                      {album.cover_art_url ? (
                        <img src={album.cover_art_url} alt={album.title} className="w-full h-full object-cover" loading="lazy" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center"><Music className="w-10 h-10 text-muted-foreground" /></div>
                      )}
                      <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center"><Play className="w-4 h-4 text-primary-foreground ml-0.5" fill="currentColor" /></div>
                      </div>
                    </div>
                    <div className="p-3">
                      <p className="text-sm font-semibold text-foreground truncate">{album.title}</p>
                      <p className="text-xs text-muted-foreground truncate">{album.artist_name}{album.release_date ? ` • ${new Date(album.release_date).getFullYear()}` : ''}</p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Featured / Discover Albums */}
          <section className="px-4 py-3">
            <h2 className="text-base font-bold text-foreground mb-3">Featured Albums</h2>
            {featuredLoading ? (
              <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {featured.map((track) => (
                  <button key={track.id} onClick={() => handlePlayYt(track)}
                    className="group text-left rounded-2xl overflow-hidden bg-card border border-border transition-all active:scale-[0.97]">
                    <div className="relative aspect-square bg-muted">
                      <img src={track.albumArt} alt={track.title} className="w-full h-full object-cover" loading="lazy" />
                      <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center"><Play className="w-4 h-4 text-primary-foreground ml-0.5" fill="currentColor" /></div>
                      </div>
                      <div className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 bg-black/60 rounded text-[10px] text-white font-medium">{track.duration}</div>
                    </div>
                    <div className="p-3">
                      <p className="text-sm font-semibold text-foreground truncate">{track.title}</p>
                      <p className="text-xs text-muted-foreground truncate">{track.artist}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {loading && albums.length === 0 && !searchQuery && (
        <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
      )}
    </div>
  );
}
