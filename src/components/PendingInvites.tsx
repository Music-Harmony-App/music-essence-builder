import { Check, X, Music2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { usePendingInvites, useAcceptInvite, useRemoveCollaborator } from '@/hooks/usePlaylistCollaborators';

export function PendingInvites() {
  const { data: invites = [], isLoading } = usePendingInvites();
  const acceptInvite = useAcceptInvite();
  const declineInvite = useRemoveCollaborator();

  if (isLoading || invites.length === 0) return null;

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-medium text-muted-foreground px-1">
        Pending Playlist Invites
      </h3>
      {invites.map((invite: any) => (
        <Card key={invite.id} className="p-3 bg-primary/5 border-primary/20">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
              {invite.playlist?.cover_url ? (
                <img 
                  src={invite.playlist.cover_url} 
                  alt="" 
                  className="w-full h-full rounded-lg object-cover"
                />
              ) : (
                <Music2 className="w-6 h-6 text-primary" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate">{invite.playlist?.name}</p>
              <p className="text-xs text-muted-foreground">
                Invited by {invite.inviter?.username || 'Unknown'}
              </p>
            </div>
            <div className="flex gap-1">
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                onClick={() => declineInvite.mutate({ 
                  playlistId: invite.playlist_id, 
                  odataRowId: invite.id 
                })}
              >
                <X className="w-4 h-4" />
              </Button>
              <Button
                size="icon"
                className="h-8 w-8"
                onClick={() => acceptInvite.mutate(invite.id)}
              >
                <Check className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}
