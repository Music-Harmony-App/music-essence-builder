import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/AuthContext';

export function useListeningHistory(limit = 50) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['listeningHistory', user?.id, limit],
    queryFn: async () => {
      if (!user) return [];

      const { data, error } = await supabase
        .from('listening_history')
        .select(`
          id,
          song_id,
          played_at,
          play_duration_seconds,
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
        .order('played_at', { ascending: false })
        .limit(limit);

      if (error) throw error;
      return data || [];
    },
    enabled: !!user,
  });
}

export function useAddToHistory() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ songId, playDuration }: { songId: string; playDuration: number }) => {
      if (!user) return;

      const { error } = await supabase
        .from('listening_history')
        .insert({
          user_id: user.id,
          song_id: songId,
          play_duration_seconds: playDuration,
        });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['listeningHistory'] });
    },
  });
}

export function useClearHistory() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      if (!user) return;

      const { error } = await supabase
        .from('listening_history')
        .delete()
        .eq('user_id', user.id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['listeningHistory'] });
    },
  });
}
