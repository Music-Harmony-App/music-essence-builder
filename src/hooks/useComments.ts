import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/AuthContext';
import { toast } from 'sonner';

export interface Comment {
  id: string;
  user_id: string;
  content: string;
  target_type: 'song' | 'playlist';
  target_id: string;
  parent_id: string | null;
  likes_count: number;
  created_at: string;
  updated_at: string;
  profile?: { username: string | null; avatar_url: string | null };
  isLiked?: boolean;
  replies?: Comment[];
}

export function useComments(targetType: 'song' | 'playlist', targetId: string) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['comments', targetType, targetId],
    queryFn: async () => {
      const { data: comments, error } = await supabase
        .from('comments')
        .select('*')
        .eq('target_type', targetType)
        .eq('target_id', targetId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Fetch profiles for comment authors
      const userIds = [...new Set((comments || []).map(c => c.user_id))];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('user_id, username, avatar_url')
        .in('user_id', userIds);

      // Fetch user's likes
      let userLikes: string[] = [];
      if (user) {
        const { data: likes } = await supabase
          .from('comment_likes')
          .select('comment_id')
          .eq('user_id', user.id);
        userLikes = (likes || []).map(l => l.comment_id);
      }

      const profileMap = new Map((profiles || []).map(p => [p.user_id, p]));

      // Organize into threads
      const topLevel: Comment[] = [];
      const replyMap = new Map<string, Comment[]>();

      for (const c of comments || []) {
        const enriched: Comment = {
          ...c,
          target_type: c.target_type as 'song' | 'playlist',
          profile: profileMap.get(c.user_id) || null,
          isLiked: userLikes.includes(c.id),
          replies: [],
        };
        if (c.parent_id) {
          if (!replyMap.has(c.parent_id)) replyMap.set(c.parent_id, []);
          replyMap.get(c.parent_id)!.push(enriched);
        } else {
          topLevel.push(enriched);
        }
      }

      for (const comment of topLevel) {
        comment.replies = replyMap.get(comment.id) || [];
      }

      return topLevel;
    },
    enabled: !!targetId,
  });
}

export function useAddComment() {
  const qc = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ targetType, targetId, content, parentId }: {
      targetType: 'song' | 'playlist';
      targetId: string;
      content: string;
      parentId?: string;
    }) => {
      if (!user) throw new Error('Must be logged in');
      const { error } = await supabase.from('comments').insert({
        user_id: user.id,
        target_type: targetType,
        target_id: targetId,
        content,
        parent_id: parentId || null,
      });
      if (error) throw error;
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ['comments', vars.targetType, vars.targetId] });
    },
    onError: () => toast.error('Failed to post comment'),
  });
}

export function useDeleteComment() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ commentId }: { commentId: string }) => {
      const { error } = await supabase.from('comments').delete().eq('id', commentId);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['comments'] });
    },
    onError: () => toast.error('Failed to delete comment'),
  });
}

export function useToggleCommentLike() {
  const qc = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ commentId, isLiked }: { commentId: string; isLiked: boolean }) => {
      if (!user) throw new Error('Must be logged in');
      if (isLiked) {
        await supabase.from('comment_likes').delete().eq('comment_id', commentId).eq('user_id', user.id);
      } else {
        await supabase.from('comment_likes').insert({ comment_id: commentId, user_id: user.id });
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['comments'] });
    },
  });
}
