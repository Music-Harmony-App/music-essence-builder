import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus, Music, Check, Loader2 } from 'lucide-react';
import { usePlaylists, useCreatePlaylist, useAddSongToPlaylist } from '@/hooks/usePlaylists';
import { useEnsureSongExists } from '@/hooks/useEnsureSongExists';
import { useAuth } from '@/context/AuthContext';
import { Song } from '@/types/music';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface AddToPlaylistModalProps {
  isOpen: boolean;
  onClose: () => void;
  song: Song | null;
}

export function AddToPlaylistModal({ isOpen, onClose, song }: AddToPlaylistModalProps) {
  const { user } = useAuth();
  const { data: playlists } = usePlaylists();
  const createPlaylistMutation = useCreatePlaylist();
  const addSongMutation = useAddSongToPlaylist();
  const ensureSongMutation = useEnsureSongExists();
  const [showCreateNew, setShowCreateNew] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [addedToPlaylist, setAddedToPlaylist] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);

  const handleAddToPlaylist = async (playlistId: string) => {
    if (!song) return;
    
    setIsAdding(true);
    try {
      // First ensure the song exists in the database
      const dbSongId = await ensureSongMutation.mutateAsync(song);
      
      // Then add it to the playlist
      await addSongMutation.mutateAsync({ playlistId, songId: dbSongId });
      setAddedToPlaylist(playlistId);
      setTimeout(() => {
        onClose();
        setAddedToPlaylist(null);
      }, 500);
    } catch (error) {
      console.error('Failed to add song to playlist:', error);
      toast.error('Failed to add song to playlist');
    } finally {
      setIsAdding(false);
    }
  };

  const handleCreatePlaylist = async () => {
    if (!newPlaylistName.trim()) return;
    
    await createPlaylistMutation.mutateAsync({ name: newPlaylistName.trim() });
    setNewPlaylistName('');
    setShowCreateNew(false);
  };

  if (!user) {
    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Sign in required</DialogTitle>
          </DialogHeader>
          <p className="text-muted-foreground">Please sign in to add songs to playlists.</p>
          <Button onClick={() => window.location.href = '/auth'}>Sign In</Button>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add to playlist</DialogTitle>
        </DialogHeader>

        {song && (
          <div className="flex items-center gap-3 p-3 bg-secondary/50 rounded-lg mb-4">
            <img
              src={song.albumArt}
              alt={song.title}
              className="w-12 h-12 rounded-lg object-cover"
            />
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate">{song.title}</p>
              <p className="text-sm text-muted-foreground truncate">{song.artist}</p>
            </div>
          </div>
        )}

        {showCreateNew ? (
          <div className="space-y-3">
            <Input
              placeholder="Playlist name"
              value={newPlaylistName}
              onChange={(e) => setNewPlaylistName(e.target.value)}
              autoFocus
            />
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => setShowCreateNew(false)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={handleCreatePlaylist}
                disabled={!newPlaylistName.trim() || createPlaylistMutation.isPending}
                className="flex-1"
              >
                {createPlaylistMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create'}
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto">
            <button
              onClick={() => setShowCreateNew(true)}
              className="flex items-center gap-3 w-full p-3 rounded-lg hover:bg-secondary/50 transition-colors"
            >
              <div className="w-12 h-12 rounded-lg bg-primary/20 flex items-center justify-center">
                <Plus className="w-6 h-6 text-primary" />
              </div>
              <span className="font-medium">Create new playlist</span>
            </button>

            {playlists?.map((playlist) => (
              <button
                key={playlist.id}
                onClick={() => handleAddToPlaylist(playlist.id)}
                disabled={isAdding || addSongMutation.isPending}
                className={cn(
                  "flex items-center gap-3 w-full p-3 rounded-lg hover:bg-secondary/50 transition-colors",
                  addedToPlaylist === playlist.id && "bg-primary/20"
                )}
              >
                <div className="w-12 h-12 rounded-lg bg-secondary flex items-center justify-center overflow-hidden">
                  {playlist.cover_url ? (
                    <img src={playlist.cover_url} alt={playlist.name} className="w-full h-full object-cover" />
                  ) : (
                    <Music className="w-6 h-6 text-muted-foreground" />
                  )}
                </div>
                <div className="flex-1 text-left">
                  <p className="font-medium">{playlist.name}</p>
                  <p className="text-sm text-muted-foreground">Playlist</p>
                </div>
                {addedToPlaylist === playlist.id && (
                  <Check className="w-5 h-5 text-primary" />
                )}
                {isAdding && addedToPlaylist !== playlist.id && (
                  <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                )}
              </button>
            ))}

            {(!playlists || playlists.length === 0) && (
              <p className="text-center text-muted-foreground py-4">
                No playlists yet. Create one to get started!
              </p>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
