import { useState, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { FolderOpen, Music, Play, Pause, FileAudio, Upload, Trash2, ListPlus } from 'lucide-react';
import { usePlayer, Song } from '@/context/PlayerContext';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface LocalFile {
  name: string;
  url: string;
  size: number;
  file: File;
}

interface LocalAudioImportProps {
  trigger?: React.ReactNode;
  inline?: boolean;
}

export function LocalAudioImport({ trigger, inline }: LocalAudioImportProps) {
  const [open, setOpen] = useState(false);
  const [localFiles, setLocalFiles] = useState<LocalFile[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { playSong, setQueue, currentSong, isPlaying, togglePlay, addToQueue } = usePlayer();

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const audioFiles = files.filter(f => f.type.startsWith('audio/') || f.name.match(/\.(mp3|wav|ogg|flac|m4a|aac|wma)$/i));

    if (audioFiles.length === 0) {
      toast.error('No audio files found');
      return;
    }

    const newFiles: LocalFile[] = audioFiles.map(file => ({
      name: file.name.replace(/\.[^/.]+$/, ''),
      url: URL.createObjectURL(file),
      size: file.size,
      file,
    }));

    setLocalFiles(prev => [...prev, ...newFiles]);
    toast.success(`${audioFiles.length} file(s) added`);
  };

  const toSong = (file: LocalFile, idx: number): Song => ({
    id: `local-${file.name}-${idx}`,
    title: file.name,
    artist: 'Local File',
    album: 'Device Storage',
    duration: '0:00',
    albumArt: '',
    audioUrl: file.url,
  });

  const playLocalFile = (file: LocalFile, idx: number) => {
    const song = toSong(file, idx);
    playSong(song);
  };

  const playAll = () => {
    if (localFiles.length === 0) return;
    const songs = localFiles.map((f, i) => toSong(f, i));
    setQueue(songs);
    playSong(songs[0]);
    toast.success(`Playing ${songs.length} local files`);
  };

  const addAllToQueue = () => {
    localFiles.forEach((f, i) => addToQueue(toSong(f, i)));
    toast.success(`Added ${localFiles.length} files to queue`);
  };

  const removeFile = (idx: number) => {
    setLocalFiles(prev => {
      URL.revokeObjectURL(prev[idx].url);
      return prev.filter((_, i) => i !== idx);
    });
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const isLocalPlaying = (file: LocalFile) => currentSong?.title === file.name && currentSong?.artist === 'Local File';

  const content = (
    <div className="space-y-4">
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*,.mp3,.wav,.ogg,.flac,.m4a,.aac,.wma"
        multiple
        className="hidden"
        onChange={handleFileSelect}
      />

      <button
        onClick={() => fileInputRef.current?.click()}
        className="w-full border-2 border-dashed border-border rounded-xl p-6 flex flex-col items-center gap-2 hover:border-primary/50 hover:bg-muted/50 transition-all"
      >
        <Upload className="w-8 h-8 text-muted-foreground" />
        <p className="text-sm font-medium text-foreground">Choose audio files from device</p>
        <p className="text-xs text-muted-foreground">MP3, WAV, FLAC, OGG, M4A, AAC, WMA</p>
      </button>

      {localFiles.length > 0 && (
        <>
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-foreground">{localFiles.length} file(s)</p>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" className="rounded-full gap-1 h-8" onClick={addAllToQueue}>
                <ListPlus className="w-3.5 h-3.5" />
                Queue all
              </Button>
              <Button size="sm" variant="outline" className="rounded-full gap-1 h-8" onClick={playAll}>
                <Play className="w-3.5 h-3.5" fill="currentColor" />
                Play all
              </Button>
            </div>
          </div>

          <div className="space-y-1 max-h-[300px] overflow-y-auto">
            {localFiles.map((file, idx) => (
              <div
                key={idx}
                className={cn(
                  "flex items-center gap-3 p-2.5 rounded-lg transition-colors",
                  isLocalPlaying(file) ? "bg-primary/10" : "hover:bg-muted"
                )}
              >
                <button
                  onClick={() => isLocalPlaying(file) ? togglePlay() : playLocalFile(file, idx)}
                  className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0"
                >
                  {isLocalPlaying(file) && isPlaying ? (
                    <Pause className="w-4 h-4 text-primary" fill="currentColor" />
                  ) : (
                    <Play className="w-4 h-4 text-primary ml-0.5" fill="currentColor" />
                  )}
                </button>
                <div className="flex-1 min-w-0">
                  <p className={cn("text-sm font-medium truncate", isLocalPlaying(file) ? "text-primary" : "text-foreground")}>{file.name}</p>
                  <p className="text-xs text-muted-foreground">{formatSize(file.size)}</p>
                </div>
                <button onClick={() => removeFile(idx)} className="p-1.5 text-muted-foreground hover:text-destructive flex-shrink-0">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );

  if (inline) return content;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" size="sm" className="gap-2 rounded-full">
            <FolderOpen className="w-4 h-4" />
            Device Files
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <FileAudio className="w-5 h-5 text-primary" />
            </div>
            Import from Device
          </DialogTitle>
        </DialogHeader>
        {content}
      </DialogContent>
    </Dialog>
  );
}
