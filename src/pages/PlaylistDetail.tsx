import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Play, Pause, MoreVertical, Plus, Trash2, Edit2, Music2, Lock, Globe } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { usePlaylist, useUpdatePlaylist, useDeletePlaylist, useRemoveSongFromPlaylist } from '@/hooks/usePlaylists';
import { usePlayer } from '@/context/PlayerContext';
import { useAuth } from '@/context/AuthContext';
import { CollaboratorDialog } from '@/components/CollaboratorDialog';
import { SharePlaylistDialog } from '@/components/SharePlaylistDialog';
import { CommentsSection } from '@/components/CommentsSection';
import { usePlaylistCollaborators, usePlaylistRealtimeSync } from '@/hooks/usePlaylistCollaborators';

export default function PlaylistDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { playSong, isPlaying, currentSong, togglePlay, setQueue } = usePlayer();
  
  const { data: playlist, isLoading } = usePlaylist(id || '');
  const { data: collaborators = [] } = usePlaylistCollaborators(id || '');
  const updatePlaylist = useUpdatePlaylist();
  const deletePlaylist = useDeletePlaylist();
  const removeSong = useRemoveSongFromPlaylist();

  // Enable real-time sync for collaborative editing
  usePlaylistRealtimeSync(id || '');

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');

  const isOwner = user?.id === playlist?.user_id;
  const isCollaborator = collaborators.some(
    (c) => c.user_id === user?.id && c.role === 'editor' && c.accepted_at
  );
  const canEdit = isOwner || isCollaborator;

  const handleEditOpen = () => {
    setEditName(playlist?.name || '');
    setEditDescription(playlist?.description || '');
    setIsEditOpen(true);
  };

  const handleEditSave = async () => {
    if (!id) return;
    await updatePlaylist.mutateAsync({
      playlistId: id,
      name: editName,
      description: editDescription,
    });
    setIsEditOpen(false);
  };

  const handleDelete = async () => {
    if (!id) return;
    await deletePlaylist.mutateAsync(id);
    navigate('/library');
  };

  const handlePlayAll = () => {
    if (!playlist?.playlist_songs?.length) return;
    
    const songs = playlist.playlist_songs.map(ps => ({
      id: ps.songs.id,
      title: ps.songs.title,
      artist: ps.songs.artists?.name || 'Unknown',
      album: ps.songs.albums?.title || 'Unknown',
      duration: formatDuration(ps.songs.duration_seconds),
      durationSeconds: ps.songs.duration_seconds,
      albumArt: ps.songs.album_art_url || '',
      audioUrl: ps.songs.audio_url,
      youtubeId: ps.songs.youtube_id || undefined,
    }));

    setQueue(songs);
    playSong(songs[0]);
  };

  const handlePlaySong = (ps: typeof playlist.playlist_songs[0]) => {
    if (!playlist?.playlist_songs) return;
    
    const songs = playlist.playlist_songs.map(s => ({
      id: s.songs.id,
      title: s.songs.title,
      artist: s.songs.artists?.name || 'Unknown',
      album: s.songs.albums?.title || 'Unknown',
      duration: formatDuration(s.songs.duration_seconds),
      durationSeconds: s.songs.duration_seconds,
      albumArt: s.songs.album_art_url || '',
      audioUrl: s.songs.audio_url,
      youtubeId: s.songs.youtube_id || undefined,
    }));

    const song = {
      id: ps.songs.id,
      title: ps.songs.title,
      artist: ps.songs.artists?.name || 'Unknown',
      album: ps.songs.albums?.title || 'Unknown',
      duration: formatDuration(ps.songs.duration_seconds),
      durationSeconds: ps.songs.duration_seconds,
      albumArt: ps.songs.album_art_url || '',
      audioUrl: ps.songs.audio_url,
      youtubeId: ps.songs.youtube_id || undefined,
    };

    setQueue(songs);
    playSong(song);
  };

  const handleRemoveSong = async (songId: string) => {
    if (!id) return;
    await removeSong.mutateAsync({ playlistId: id, songId });
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getTotalDuration = () => {
    if (!playlist?.playlist_songs) return '0 min';
    const total = playlist.playlist_songs.reduce((acc, ps) => acc + ps.songs.duration_seconds, 0);
    const mins = Math.floor(total / 60);
    return `${mins} min`;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background pb-40 p-4">
        <Skeleton className="w-full h-64 rounded-2xl mb-4" />
        <Skeleton className="h-8 w-48 mb-2" />
        <Skeleton className="h-4 w-32 mb-6" />
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-16 w-full rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (!playlist) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Music2 className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
          <h2 className="text-xl font-semibold mb-2">Playlist not found</h2>
          <Button onClick={() => navigate('/library')}>Back to Library</Button>
        </div>
      </div>
    );
  }

  const coverImage = playlist.cover_url || 
    playlist.playlist_songs?.[0]?.songs.album_art_url ||
    'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=300&h=300&fit=crop';

  return (
    <div className="min-h-screen bg-background pb-40">
      {/* Header with gradient */}
      <div 
        className="relative h-72 bg-gradient-to-b from-primary/30 to-background"
        style={{
          backgroundImage: `linear-gradient(to bottom, rgba(0,0,0,0.3), hsl(var(--background))), url(${coverImage})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-transparent to-background" />
        
        <div className="relative z-10 p-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(-1)}
            className="bg-background/20 backdrop-blur-sm"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </div>

        <div className="absolute bottom-4 left-4 right-4 z-10">
          <h1 className="text-2xl font-bold mb-1">{playlist.name}</h1>
          {playlist.description && (
            <p className="text-sm text-muted-foreground mb-2">{playlist.description}</p>
          )}
          <div className="flex items-center gap-2">
            <p className="text-sm text-muted-foreground">
              {playlist.playlist_songs?.length || 0} songs • {getTotalDuration()}
            </p>
            {isOwner && (
              <button
                onClick={async () => {
                  await updatePlaylist.mutateAsync({
                    playlistId: id || '',
                    isPublic: !playlist.is_public,
                  });
                }}
                className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-muted/50 text-xs font-medium text-muted-foreground hover:bg-muted transition-colors"
              >
                {playlist.is_public ? <Globe className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                {playlist.is_public ? 'Public' : 'Private'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="px-4 py-4 flex items-center gap-3">
        <Button
          size="lg"
          className="rounded-full w-14 h-14 bg-primary hover:bg-primary/90 glow-coral"
          onClick={handlePlayAll}
          disabled={!playlist.playlist_songs?.length}
        >
          <Play className="w-6 h-6 fill-current" />
        </Button>

        {/* Share */}
        <SharePlaylistDialog
          playlistId={id || ''}
          playlistName={playlist.name}
          isPublic={playlist.is_public}
          isOwner={isOwner}
        />

        {/* Collaborator Dialog - Always visible for owners */}
        {isOwner && playlist && (
          <CollaboratorDialog
            playlistId={id || ''}
            playlistName={playlist.name}
            ownerId={playlist.user_id}
            currentUserId={user?.id}
          />
        )}

        {/* Show collaborative badge if user is a collaborator */}
        {isCollaborator && !isOwner && (
          <div className="flex items-center gap-1 px-2 py-1 bg-primary/10 rounded-full text-xs text-primary">
            <Edit2 className="w-3 h-3" />
            Collaborator
          </div>
        )}

        {canEdit && (
          <>
            <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
              <DialogTrigger asChild>
                <Button variant="ghost" size="icon" onClick={handleEditOpen}>
                  <Edit2 className="w-5 h-5" />
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-card border-border">
                <DialogHeader>
                  <DialogTitle>Edit Playlist</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium">Name</label>
                    <Input
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Description</label>
                    <Textarea
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      className="mt-1"
                    />
                  </div>
                  {/* Privacy Toggle */}
                  <div className="flex items-center justify-between p-3 rounded-xl bg-muted/50">
                    <div className="flex items-center gap-2">
                      {playlist.is_public ? (
                        <Globe className="w-4 h-4 text-primary" />
                      ) : (
                        <Lock className="w-4 h-4 text-muted-foreground" />
                      )}
                      <div>
                        <p className="text-sm font-medium">{playlist.is_public ? 'Public' : 'Private'}</p>
                        <p className="text-[10px] text-muted-foreground">{playlist.is_public ? 'Anyone can see' : 'Only you can see'}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await updatePlaylist.mutateAsync({
                          playlistId: id || '',
                          isPublic: !playlist.is_public,
                        });
                      }}
                      className={`relative w-11 h-6 rounded-full transition-colors ${playlist.is_public ? 'bg-primary' : 'bg-muted-foreground/30'}`}
                    >
                      <span className={`absolute top-0.5 w-5 h-5 bg-background rounded-full transition-transform shadow-sm ${playlist.is_public ? 'left-[22px]' : 'left-0.5'}`} />
                    </button>
                  </div>
                  <Button onClick={handleEditSave} className="w-full">
                    Save Changes
                  </Button>
                </div>
              </DialogContent>
            </Dialog>

          </>
        )}

        {/* Delete - Owner only */}
        {isOwner && (
          <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
            <Button variant="ghost" size="icon" onClick={() => setIsDeleteOpen(true)}>
              <Trash2 className="w-5 h-5 text-destructive" />
            </Button>
            <AlertDialogContent className="bg-card border-border">
              <AlertDialogHeader>
                <AlertDialogTitle>Delete Playlist?</AlertDialogTitle>
                <AlertDialogDescription>
                  This action cannot be undone. This will permanently delete "{playlist.name}".
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleDelete} className="bg-destructive">
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>

      {/* Songs list */}
      <div className="px-4">
        {playlist.playlist_songs && playlist.playlist_songs.length > 0 ? (
          <div className="space-y-2">
            {playlist.playlist_songs
              .sort((a, b) => a.position - b.position)
              .map((ps, index) => {
                const isCurrentSong = currentSong?.id === ps.songs.id;
                
                return (
                  <div
                    key={ps.id}
                    className={`flex items-center gap-3 p-2 rounded-lg transition-colors cursor-pointer
                      ${isCurrentSong ? 'bg-primary/10' : 'hover:bg-muted/50'}`}
                    onClick={() => handlePlaySong(ps)}
                  >
                    <span className="w-6 text-center text-sm text-muted-foreground">
                      {isCurrentSong && isPlaying ? (
                        <div className="w-4 h-4 mx-auto flex items-end gap-0.5">
                          <span className="w-1 bg-primary animate-pulse" style={{ height: '60%' }} />
                          <span className="w-1 bg-primary animate-pulse" style={{ height: '100%', animationDelay: '0.2s' }} />
                          <span className="w-1 bg-primary animate-pulse" style={{ height: '40%', animationDelay: '0.4s' }} />
                        </div>
                      ) : (
                        index + 1
                      )}
                    </span>
                    
                    <img
                      src={ps.songs.album_art_url || 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=300&h=300&fit=crop'}
                      alt={ps.songs.title}
                      className="w-12 h-12 rounded-lg object-cover"
                    />
                    
                    <div className="flex-1 min-w-0">
                      <h3 className={`font-medium truncate ${isCurrentSong ? 'text-primary' : ''}`}>
                        {ps.songs.title}
                      </h3>
                      <p className="text-sm text-muted-foreground truncate">
                        {ps.songs.artists?.name || 'Unknown Artist'}
                      </p>
                    </div>
                    
                    <span className="text-sm text-muted-foreground">
                      {formatDuration(ps.songs.duration_seconds)}
                    </span>

                    {canEdit && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="bg-card border-border">
                          <DropdownMenuItem
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemoveSong(ps.songs.id);
                            }}
                            className="text-destructive"
                          >
                            <Trash2 className="w-4 h-4 mr-2" />
                            Remove from playlist
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </div>
                );
              })}
          </div>
        ) : (
          <div className="text-center py-12">
            <Music2 className="w-12 h-12 mx-auto mb-3 text-muted-foreground" />
            <h3 className="font-medium mb-1">No songs yet</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Add songs from the search page
            </p>
            <Button onClick={() => navigate('/search')}>
              <Plus className="w-4 h-4 mr-2" />
              Find songs
            </Button>
          </div>
        )}
      </div>

      {/* Comments */}
      {playlist.is_public && id && (
        <div className="px-4 py-6 border-t border-border">
          <CommentsSection targetType="playlist" targetId={id} />
        </div>
      )}
    </div>
  );
}
