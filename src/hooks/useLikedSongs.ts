import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/AuthContext';
import { toast } from 'sonner';

export function useLikedSongs() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['likedSongs', user?.id],
    queryFn: async () => {
      if (!user) return [];
      
      const { data, error } = await supabase
        .from('liked_songs')
        .select(`
          id,
          song_id,
          liked_at,
          songs (
            id,
            title,
            audio_url,
            album_art_url,
            duration_seconds,
            artists (name),
            albums (title)
          )
        `)
        .order('liked_at', { ascending: false });

      if (error) throw error;
      return data || [];
    },
    enabled: !!user,
  });
}

export function useLikeSong() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (songId: string) => {
      if (!user) throw new Error('Must be logged in');

      const { error } = await supabase
        .from('liked_songs')
        .insert({ user_id: user.id, song_id: songId });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['likedSongs'] });
      toast.success('Added to liked songs');
    },
    onError: (error) => {
      toast.error('Failed to like song');
      console.error(error);
    },
  });
}

export function useUnlikeSong() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (songId: string) => {
      if (!user) throw new Error('Must be logged in');

      const { error } = await supabase
        .from('liked_songs')
        .delete()
        .eq('user_id', user.id)
        .eq('song_id', songId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['likedSongs'] });
      toast.success('Removed from liked songs');
    },
    onError: (error) => {
      toast.error('Failed to unlike song');
      console.error(error);
    },
  });
}

export function useIsLiked(songId: string) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['isLiked', user?.id, songId],
    queryFn: async () => {
      if (!user) return false;

      const { data, error } = await supabase
        .from('liked_songs')
        .select('id')
        .eq('user_id', user.id)
        .eq('song_id', songId)
        .maybeSingle();

      if (error) throw error;
      return !!data;
    },
    enabled: !!user && !!songId,
  });
}
