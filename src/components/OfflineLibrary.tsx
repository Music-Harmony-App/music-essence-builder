import { useOfflineLibrary } from '@/hooks/useOfflineLibrary';
import { usePlayer, Song } from '@/context/PlayerContext';
import { Download, Trash2, Music, Play, Pause, FileAudio, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useRef } from 'react';

export function OfflineLibrary() {
  const { songs, loading, removeSong, getBlobUrl, importLocalFile } = useOfflineLibrary();
  const { playSong, currentSong, isPlaying, togglePlay } = usePlayer();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handlePlay = async (song: typeof songs[0]) => {
    const blobUrl = await getBlobUrl(song.id);
    if (!blobUrl) { toast.error('Failed to load offline song'); return; }
    const playerSong: Song = {
      id: song.id,
      title: song.title,
      artist: song.artist,
      album: song.album,
      duration: song.duration,
      albumArt: song.albumArt || '',
      audioUrl: blobUrl,
    };
    playSong(playerSong);
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    for (const file of Array.from(files)) {
      if (!file.type.startsWith('audio/')) { toast.error(`${file.name} is not an audio file`); continue; }
      await importLocalFile(file);
      toast.success(`Imported ${file.name}`);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleRemove = async (id: string, title: string) => {
    await removeSong(id);
    toast.success(`Removed "${title}" from downloads`);
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Download className="w-6 h-6 text-muted-foreground animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{songs.length} songs saved offline</p>
        <Button size="sm" variant="outline" className="rounded-full gap-1.5 h-8" onClick={() => fileInputRef.current?.click()}>
          <Upload className="w-3.5 h-3.5" />
          Import
        </Button>
        <input ref={fileInputRef} type="file" accept="audio/*" multiple className="hidden" onChange={handleImport} />
      </div>

      {songs.length === 0 ? (
        <div className="text-center py-12">
          <Download className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
          <p className="text-sm font-bold text-foreground mb-1">No offline songs</p>
          <p className="text-xs text-muted-foreground">Download songs or import audio files to listen offline</p>
        </div>
      ) : (
        <div className="space-y-1">
          {songs.map(song => {
            const isCurrent = currentSong?.id === song.id;
            return (
              <div key={song.id} className="flex items-center gap-3 p-3 rounded-xl hover:bg-muted/50 transition-colors">
                <button onClick={() => isCurrent ? togglePlay() : handlePlay(song)} className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                  {song.albumArt ? (
                    <img src={song.albumArt} alt={song.title} className="w-full h-full object-cover rounded-lg" />
                  ) : (
                    <FileAudio className="w-5 h-5 text-muted-foreground" />
                  )}
                </button>
                <div className="flex-1 min-w-0">
                  <p className={cn("text-sm font-semibold truncate", isCurrent ? "text-primary" : "text-foreground")}>{song.title}</p>
                  <p className="text-xs text-muted-foreground truncate">{song.artist} • {formatSize(song.fileSize)}</p>
                </div>
                <button onClick={() => handleRemove(song.id, song.title)} className="p-2 rounded-full hover:bg-destructive/10">
                  <Trash2 className="w-4 h-4 text-muted-foreground" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
