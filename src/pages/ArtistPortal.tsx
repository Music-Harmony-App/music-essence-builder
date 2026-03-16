import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { ArrowLeft, Upload, Music, BarChart3, DollarSign, Play, RefreshCw, Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

export default function ArtistPortal() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [mySongs, setMySongs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showUpload, setShowUpload] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadAlbum, setUploadAlbum] = useState('');
  const [uploadGenre, setUploadGenre] = useState('');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadArt, setUploadArt] = useState<File | null>(null);
  const [totalStreams, setTotalStreams] = useState(0);
  const [totalEarnings, setTotalEarnings] = useState(0);

  useEffect(() => {
    if (user) loadArtistData();
  }, [user]);

  const loadArtistData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const { data: uploads } = await supabase
        .from('user_uploads')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      const list = uploads || [];
      setMySongs(list);
      setTotalStreams(list.reduce((sum, song) => sum + (song.stream_count || 0), 0));
      setTotalEarnings(list.reduce((sum, song) => sum + (song.earnings_cents || 0), 0));
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  const handleUpload = async () => {
    if (!user || !uploadFile || !uploadTitle.trim()) {
      toast.error('Title and audio file are required');
      return;
    }

    setUploading(true);
    try {
      const { data: profile } = await supabase.from('profiles').select('username').eq('user_id', user.id).single();
      const artistName = profile?.username || user.email || 'Unknown Artist';

      let { data: artist } = await supabase.from('artists').select('id').eq('name', artistName).maybeSingle();
      if (!artist) {
        const { data: createdArtist } = await supabase.from('artists').insert({ name: artistName }).select('id').single();
        artist = createdArtist;
      }

      let albumId: string | null = null;
      if (uploadAlbum.trim()) {
        const { data: existingAlbum } = await supabase
          .from('albums')
          .select('id')
          .eq('title', uploadAlbum.trim())
          .eq('artist_id', artist?.id || null)
          .maybeSingle();

        if (existingAlbum) {
          albumId = existingAlbum.id;
        } else {
          const { data: createdAlbum } = await supabase
            .from('albums')
            .insert({ title: uploadAlbum.trim(), artist_id: artist?.id || null })
            .select('id')
            .single();
          albumId = createdAlbum?.id || null;
        }
      }

      const audioPath = `${user.id}/${Date.now()}-${uploadFile.name}`;
      const { error: audioErr } = await supabase.storage.from('user-uploads').upload(audioPath, uploadFile, { upsert: false });
      if (audioErr) throw audioErr;
      const { data: audioUrl } = supabase.storage.from('user-uploads').getPublicUrl(audioPath);

      let coverUrl: string | null = null;
      if (uploadArt) {
        const artPath = `${user.id}/${Date.now()}-${uploadArt.name}`;
        const { error: artErr } = await supabase.storage.from('user-uploads').upload(artPath, uploadArt, { upsert: false });
        if (!artErr) {
          const { data: artUrl } = supabase.storage.from('user-uploads').getPublicUrl(artPath);
          coverUrl = artUrl.publicUrl;
        }
      }

      const duration = await getAudioDuration(uploadFile);
      const { data: songRow, error: songErr } = await supabase.from('songs').insert({
        title: uploadTitle.trim(),
        artist_id: artist?.id || null,
        album_id: albumId,
        uploader_user_id: user.id,
        audio_url: audioUrl.publicUrl,
        album_art_url: coverUrl,
        duration_seconds: Math.round(duration),
      }).select('id').single();
      if (songErr) throw songErr;

      const { error: uploadErr } = await supabase.from('user_uploads').insert({
        user_id: user.id,
        song_id: songRow.id,
        title: uploadTitle.trim(),
        album_name: uploadAlbum.trim() || null,
        genre: uploadGenre.trim() || null,
        audio_url: audioUrl.publicUrl,
        cover_url: coverUrl,
        status: 'live',
      });
      if (uploadErr) throw uploadErr;

      toast.success('Your song is live and will earn when people stream it.');
      setShowUpload(false);
      setUploadTitle('');
      setUploadAlbum('');
      setUploadGenre('');
      setUploadFile(null);
      setUploadArt(null);
      loadArtistData();
    } catch (err: any) {
      toast.error(err.message || 'Upload failed');
    }
    setUploading(false);
  };

  if (!user) {
    return <div className="min-h-screen bg-background flex items-center justify-center p-6"><div className="text-center"><Music className="w-12 h-12 text-primary mx-auto mb-3" /><h2 className="text-lg font-bold text-foreground mb-2">Sign in to access Artist Portal</h2><Button onClick={() => navigate('/auth')} className="rounded-full">Sign In</Button></div></div>;
  }

  return (
    <div className="min-h-screen bg-background pb-32">
      <header className="sticky top-0 z-20 bg-background/95 backdrop-blur-sm border-b border-border">
        <div className="flex items-center gap-4 px-4 py-4">
          <button onClick={() => navigate(-1)} className="p-2 rounded-full hover:bg-muted"><ArrowLeft className="w-5 h-5 text-foreground" /></button>
          <h1 className="text-lg font-bold text-foreground">Artist Portal</h1>
          <button onClick={loadArtistData} className="ml-auto p-2 rounded-full hover:bg-muted"><RefreshCw className={cn('w-4 h-4 text-muted-foreground', loading && 'animate-spin')} /></button>
        </div>
      </header>

      <div className="px-5 py-6 space-y-5">
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-2xl bg-card border border-border p-4 text-center"><Music className="w-5 h-5 text-primary mx-auto mb-1" /><p className="text-xl font-extrabold text-foreground">{mySongs.length}</p><p className="text-[10px] text-muted-foreground">Uploads</p></div>
          <div className="rounded-2xl bg-card border border-border p-4 text-center"><BarChart3 className="w-5 h-5 text-primary mx-auto mb-1" /><p className="text-xl font-extrabold text-foreground">{totalStreams}</p><p className="text-[10px] text-muted-foreground">Streams</p></div>
          <div className="rounded-2xl bg-card border border-border p-4 text-center"><DollarSign className="w-5 h-5 text-primary mx-auto mb-1" /><p className="text-xl font-extrabold text-foreground">${(totalEarnings / 100).toFixed(2)}</p><p className="text-[10px] text-muted-foreground">Earned</p></div>
        </div>

        <Button onClick={() => setShowUpload(!showUpload)} className="w-full rounded-2xl gap-2 h-12" size="lg">
          {showUpload ? <X className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
          {showUpload ? 'Cancel' : 'Upload New Song'}
        </Button>

        {showUpload && (
          <div className="rounded-2xl bg-card border border-border p-5 space-y-4">
            <h3 className="text-sm font-bold text-foreground">Upload Your Music</h3>
            <Input placeholder="Song Title *" value={uploadTitle} onChange={e => setUploadTitle(e.target.value)} className="rounded-xl" />
            <Input placeholder="Album Name" value={uploadAlbum} onChange={e => setUploadAlbum(e.target.value)} className="rounded-xl" />
            <Input placeholder="Genre" value={uploadGenre} onChange={e => setUploadGenre(e.target.value)} className="rounded-xl" />
            <div><label className="text-xs font-semibold text-muted-foreground block mb-1.5">Audio File *</label><input type="file" accept="audio/*" onChange={e => setUploadFile(e.target.files?.[0] || null)} className="text-sm text-foreground" /></div>
            <div><label className="text-xs font-semibold text-muted-foreground block mb-1.5">Cover Art</label><input type="file" accept="image/*" onChange={e => setUploadArt(e.target.files?.[0] || null)} className="text-sm text-foreground" /></div>
            <Button onClick={handleUpload} disabled={uploading} className="w-full rounded-xl gap-2">{uploading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}{uploading ? 'Uploading...' : 'Upload & Go Live'}</Button>
            <p className="text-[10px] text-muted-foreground text-center">Listener rewards stay demo-mode, but artist payout tracking is now visible in your upload stats.</p>
          </div>
        )}

        <div>
          <h3 className="text-sm font-bold text-foreground mb-3">My Uploaded Songs</h3>
          {mySongs.length === 0 ? (
            <div className="text-center py-8"><Upload className="w-8 h-8 text-muted-foreground mx-auto mb-2" /><p className="text-sm text-muted-foreground">No uploads yet. Start sharing your music!</p></div>
          ) : (
            <div className="space-y-2">
              {mySongs.map(song => (
                <div key={song.id} className="flex items-center gap-3 p-3 rounded-xl bg-card border border-border">
                  <div className="w-12 h-12 rounded-lg overflow-hidden bg-muted flex-shrink-0">{song.cover_url ? <img src={song.cover_url} alt={song.title} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center"><Music className="w-5 h-5 text-muted-foreground" /></div>}</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">{song.title}</p>
                    <p className="text-[10px] text-muted-foreground">{song.stream_count || 0} streams • ${(song.earnings_cents / 100).toFixed(2)} earned</p>
                  </div>
                  <Play className="w-4 h-4 text-muted-foreground" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function getAudioDuration(file: File): Promise<number> {
  return new Promise((resolve) => {
    const audio = new Audio();
    audio.addEventListener('loadedmetadata', () => {
      resolve(audio.duration || 0);
      URL.revokeObjectURL(audio.src);
    });
    audio.addEventListener('error', () => resolve(0));
    audio.src = URL.createObjectURL(file);
  });
}