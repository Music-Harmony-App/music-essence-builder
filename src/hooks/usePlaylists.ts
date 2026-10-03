import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/AuthContext';
import { toast } from 'sonner';

export interface PlaylistSongItem {
  id: string;
  position: number;
  songs: {
    id: string;
    title: string;
    audio_url: string;
    album_art_url: string | null;
    duration_seconds: number;
    youtube_id: string | null;
    artists: { name: string } | null;
    albums: { title: string } | null;
  };
}

export interface PlaylistWithSongs {
  id: string;
  name: string;
  description: string | null;
  user_id: string;
  cover_url: string | null;
  is_public: boolean;
  created_at: string;
  updated_at: string;
  playlist_songs?: PlaylistSongItem[];
}

export function usePlaylists() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['playlists', user?.id],
    queryFn: async () => {
      if (!user) return [];

      const { data, error } = await supabase
        .from('playlists')
        .select('*')
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false });

      if (error) throw error;
      return data || [];
    },
    enabled: !!user,
  });
}

export function usePlaylist(playlistId: string) {
  return useQuery({
    queryKey: ['playlist', playlistId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('playlists')
        .select(`
          *,
          playlist_songs (
            id,
            position,
            songs (
              id,
              title,
              audio_url,
              album_art_url,
              duration_seconds,
              youtube_id,
              artists (name),
              albums (title)
            )
          )
        `)
        .eq('id', playlistId)
        .single();

      if (error) throw error;
      return data as PlaylistWithSongs;
    },
    enabled: !!playlistId,
  });
}

export function useCreatePlaylist() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ name, description, isPublic = true }: { 
      name: string; 
      description?: string;
      isPublic?: boolean;
    }) => {
      if (!user) throw new Error('Must be logged in');

      const { data, error } = await supabase
        .from('playlists')
        .insert({
          name,
          description: description || null,
          user_id: user.id,
          is_public: isPublic,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['playlists'] });
      toast.success('Playlist created');
    },
    onError: (error) => {
      toast.error('Failed to create playlist');
      console.error(error);
    },
  });
}

export function useUpdatePlaylist() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ playlistId, name, description, isPublic, coverUrl }: {
      playlistId: string;
      name?: string;
      description?: string;
      isPublic?: boolean;
      coverUrl?: string;
    }) => {
      const updates: Record<string, unknown> = {};
      if (name !== undefined) updates.name = name;
      if (description !== undefined) updates.description = description;
      if (isPublic !== undefined) updates.is_public = isPublic;
      if (coverUrl !== undefined) updates.cover_url = coverUrl;

      const { error } = await supabase
        .from('playlists')
        .update(updates)
        .eq('id', playlistId);

      if (error) throw error;
    },
    onSuccess: (_, { playlistId }) => {
      queryClient.invalidateQueries({ queryKey: ['playlists'] });
      queryClient.invalidateQueries({ queryKey: ['playlist', playlistId] });
      toast.success('Playlist updated');
    },
  });
}

export function useDeletePlaylist() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (playlistId: string) => {
      const { error } = await supabase.from('playlists').delete().eq('id', playlistId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['playlists'] });
      toast.success('Playlist deleted');
    },
  });
}

export function useAddSongToPlaylist() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ playlistId, songId }: { playlistId: string; songId: string }) => {
      const { data: existing } = await supabase
        .from('playlist_songs')
        .select('position')
        .eq('playlist_id', playlistId)
        .order('position', { ascending: false })
        .limit(1);

      const nextPosition = existing && existing.length > 0 ? existing[0].position + 1 : 0;

      const { error } = await supabase
        .from('playlist_songs')
        .insert({ playlist_id: playlistId, song_id: songId, position: nextPosition });

      if (error) throw error;
    },
    onSuccess: (_, { playlistId }) => {
      queryClient.invalidateQueries({ queryKey: ['playlist', playlistId] });
      toast.success('Song added to playlist');
    },
  });
}

export function useRemoveSongFromPlaylist() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ playlistId, songId }: { playlistId: string; songId: string }) => {
      const { error } = await supabase
        .from('playlist_songs')
        .delete()
        .eq('playlist_id', playlistId)
        .eq('song_id', songId);

      if (error) throw error;
    },
    onSuccess: (_, { playlistId }) => {
      queryClient.invalidateQueries({ queryKey: ['playlist', playlistId] });
      toast.success('Song removed from playlist');
    },
  });
}
