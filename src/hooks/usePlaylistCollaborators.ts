import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/AuthContext';
import { toast } from 'sonner';
import { useEffect } from 'react';

export interface Collaborator {
  id: string;
  playlist_id: string;
  user_id: string;
  role: 'editor' | 'viewer';
  invited_by: string;
  invited_at: string;
  accepted_at: string | null;
  profile?: {
    username: string | null;
    avatar_url: string | null;
  };
}

export function usePlaylistCollaborators(playlistId: string) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['playlist-collaborators', playlistId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('playlist_collaborators')
        .select(`
          *,
          profile:profiles!playlist_collaborators_user_id_fkey (
            username,
            avatar_url
          )
        `)
        .eq('playlist_id', playlistId);

      if (error) throw error;
      return (data || []) as Collaborator[];
    },
    enabled: !!playlistId,
  });

  // Real-time subscription for collaborator changes
  useEffect(() => {
    if (!playlistId) return;

    const channel = supabase
      .channel(`collaborators-${playlistId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'playlist_collaborators',
          filter: `playlist_id=eq.${playlistId}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['playlist-collaborators', playlistId] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [playlistId, queryClient]);

  return query;
}

export function useInviteCollaborator() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ 
      playlistId, 
      email, 
      role = 'editor' 
    }: { 
      playlistId: string; 
      email: string; 
      role?: 'editor' | 'viewer';
    }) => {
      if (!user) throw new Error('Must be logged in');

      // Find user by email (username in profiles is set to email)
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('user_id, username')
        .eq('username', email)
        .single();

      if (profileError || !profile) {
        throw new Error('User not found. They must have an account first.');
      }

      if (profile.user_id === user.id) {
        throw new Error('You cannot invite yourself');
      }

      // Check if already a collaborator
      const { data: existing } = await supabase
        .from('playlist_collaborators')
        .select('id')
        .eq('playlist_id', playlistId)
        .eq('user_id', profile.user_id)
        .single();

      if (existing) {
        throw new Error('User is already a collaborator');
      }

      const { error } = await supabase
        .from('playlist_collaborators')
        .insert({
          playlist_id: playlistId,
          user_id: profile.user_id,
          role,
          invited_by: user.id,
        });

      if (error) throw error;
      return profile;
    },
    onSuccess: (_, { playlistId }) => {
      queryClient.invalidateQueries({ queryKey: ['playlist-collaborators', playlistId] });
      toast.success('Invitation sent!');
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });
}

export function useRemoveCollaborator() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ playlistId, odataRowId }: { playlistId: string; odataRowId: string }) => {
      const { error } = await supabase
        .from('playlist_collaborators')
        .delete()
        .eq('id', odataRowId);

      if (error) throw error;
    },
    onSuccess: (_, { playlistId }) => {
      queryClient.invalidateQueries({ queryKey: ['playlist-collaborators', playlistId] });
      toast.success('Collaborator removed');
    },
    onError: () => {
      toast.error('Failed to remove collaborator');
    },
  });
}

export function useAcceptInvite() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (inviteId: string) => {
      const { error } = await supabase
        .from('playlist_collaborators')
        .update({ accepted_at: new Date().toISOString() })
        .eq('id', inviteId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['playlists'] });
      queryClient.invalidateQueries({ queryKey: ['pending-invites'] });
      toast.success('Invite accepted! You can now edit this playlist.');
    },
    onError: () => {
      toast.error('Failed to accept invite');
    },
  });
}

export function usePendingInvites() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['pending-invites', user?.id],
    queryFn: async () => {
      if (!user) return [];

      const { data, error } = await supabase
        .from('playlist_collaborators')
        .select(`
          *,
          playlist:playlists (
            id,
            name,
            cover_url
          ),
          inviter:profiles!playlist_collaborators_invited_by_fkey (
            username
          )
        `)
        .eq('user_id', user.id)
        .is('accepted_at', null);

      if (error) throw error;
      return data || [];
    },
    enabled: !!user,
  });
}

export function useCollaborativePlaylists() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['collaborative-playlists', user?.id],
    queryFn: async () => {
      if (!user) return [];

      const { data, error } = await supabase
        .from('playlist_collaborators')
        .select(`
          *,
          playlist:playlists (
            id,
            name,
            description,
            cover_url,
            user_id,
            owner:profiles!playlists_user_id_fkey (
              username
            )
          )
        `)
        .eq('user_id', user.id)
        .not('accepted_at', 'is', null);

      if (error) throw error;
      return data || [];
    },
    enabled: !!user,
  });
}

export function usePlaylistRealtimeSync(playlistId: string) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!playlistId) return;

    const channel = supabase
      .channel(`playlist-songs-${playlistId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'playlist_songs',
          filter: `playlist_id=eq.${playlistId}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['playlist', playlistId] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [playlistId, queryClient]);
}
