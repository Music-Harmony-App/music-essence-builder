import { useState } from 'react';
import { MessageCircle, Heart, Reply, Trash2, Send, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useComments, useAddComment, useDeleteComment, useToggleCommentLike, Comment } from '@/hooks/useComments';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';

interface CommentsSectionProps {
  targetType: 'song' | 'playlist';
  targetId: string;
  className?: string;
}

function CommentItem({ comment, targetType, targetId, depth = 0 }: {
  comment: Comment;
  targetType: 'song' | 'playlist';
  targetId: string;
  depth?: number;
}) {
  const { user } = useAuth();
  const [showReply, setShowReply] = useState(false);
  const [replyText, setReplyText] = useState('');
  const addComment = useAddComment();
  const deleteComment = useDeleteComment();
  const toggleLike = useToggleCommentLike();

  const handleReply = async () => {
    if (!replyText.trim()) return;
    await addComment.mutateAsync({
      targetType, targetId, content: replyText.trim(), parentId: comment.id,
    });
    setReplyText('');
    setShowReply(false);
  };

  return (
    <div className={cn('space-y-2', depth > 0 && 'ml-8 pl-3 border-l border-border')}>
      <div className="flex gap-3">
        <Avatar className="w-8 h-8 flex-shrink-0">
          <AvatarImage src={comment.profile?.avatar_url || ''} />
          <AvatarFallback className="text-xs bg-muted">
            {comment.profile?.username?.[0]?.toUpperCase() || 'U'}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium truncate">{comment.profile?.username || 'User'}</span>
            <span className="text-xs text-muted-foreground">
              {formatDistanceToNow(new Date(comment.created_at), { addSuffix: true })}
            </span>
          </div>
          <p className="text-sm mt-0.5 break-words">{comment.content}</p>
          <div className="flex items-center gap-3 mt-1">
            <button
              onClick={() => toggleLike.mutate({ commentId: comment.id, isLiked: !!comment.isLiked })}
              className={cn(
                'flex items-center gap-1 text-xs transition-colors',
                comment.isLiked ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Heart className={cn('w-3.5 h-3.5', comment.isLiked && 'fill-current')} />
              {comment.likes_count > 0 && comment.likes_count}
            </button>
            {depth === 0 && user && (
              <button
                onClick={() => setShowReply(!showReply)}
                className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
              >
                <Reply className="w-3.5 h-3.5" />
                Reply
              </button>
            )}
            {user?.id === comment.user_id && (
              <button
                onClick={() => deleteComment.mutate({ commentId: comment.id })}
                className="flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>
      </div>

      {showReply && (
        <div className="ml-11 flex gap-2">
          <Textarea
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder="Write a reply..."
            className="min-h-[60px] text-sm bg-muted/50"
            rows={2}
          />
          <Button size="icon" onClick={handleReply} disabled={!replyText.trim() || addComment.isPending}>
            {addComment.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </Button>
        </div>
      )}

      {comment.replies?.map((reply) => (
        <CommentItem key={reply.id} comment={reply} targetType={targetType} targetId={targetId} depth={depth + 1} />
      ))}
    </div>
  );
}

export function CommentsSection({ targetType, targetId, className }: CommentsSectionProps) {
  const { user } = useAuth();
  const { data: comments = [], isLoading } = useComments(targetType, targetId);
  const addComment = useAddComment();
  const [newComment, setNewComment] = useState('');

  const handleSubmit = async () => {
    if (!newComment.trim()) return;
    await addComment.mutateAsync({ targetType, targetId, content: newComment.trim() });
    setNewComment('');
  };

  return (
    <div className={cn('space-y-4', className)}>
      <div className="flex items-center gap-2">
        <MessageCircle className="w-5 h-5" />
        <h3 className="font-semibold">Comments</h3>
        <span className="text-sm text-muted-foreground">({comments.length})</span>
      </div>

      {user && (
        <div className="flex gap-2">
          <Textarea
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Add a comment..."
            className="min-h-[60px] text-sm bg-muted/30"
            rows={2}
          />
          <Button
            size="icon"
            onClick={handleSubmit}
            disabled={!newComment.trim() || addComment.isPending}
            className="self-end"
          >
            {addComment.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </Button>
        </div>
      )}

      {isLoading ? (
        <div className="flex justify-center py-6">
          <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
        </div>
      ) : comments.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-6">No comments yet. Be the first!</p>
      ) : (
        <div className="space-y-4">
          {comments.map((comment) => (
            <CommentItem key={comment.id} comment={comment} targetType={targetType} targetId={targetId} />
          ))}
        </div>
      )}
    </div>
  );
}
