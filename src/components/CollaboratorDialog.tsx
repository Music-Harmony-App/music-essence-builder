import { useState } from 'react';
import { Users, X, Crown, Edit3, Eye, UserPlus, Loader2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  usePlaylistCollaborators,
  useInviteCollaborator,
  useRemoveCollaborator,
  type Collaborator,
} from '@/hooks/usePlaylistCollaborators';

interface CollaboratorDialogProps {
  playlistId: string;
  playlistName: string;
  ownerId: string;
  currentUserId?: string;
}

export function CollaboratorDialog({
  playlistId,
  playlistName,
  ownerId,
  currentUserId,
}: CollaboratorDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'editor' | 'viewer'>('editor');

  const { data: collaborators = [], isLoading } = usePlaylistCollaborators(playlistId);
  const inviteCollaborator = useInviteCollaborator();
  const removeCollaborator = useRemoveCollaborator();

  const isOwner = currentUserId === ownerId;

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    await inviteCollaborator.mutateAsync({
      playlistId,
      email: email.trim(),
      role,
    });
    setEmail('');
  };

  const handleRemove = async (collaborator: Collaborator) => {
    await removeCollaborator.mutateAsync({
      playlistId,
      odataRowId: collaborator.id,
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Users className="w-5 h-5" />
          {collaborators.length > 0 && (
            <span className="absolute -top-1 -right-1 w-4 h-4 bg-primary text-primary-foreground text-xs rounded-full flex items-center justify-center">
              {collaborators.length}
            </span>
          )}
        </Button>
      </DialogTrigger>
      <DialogContent className="bg-card border-border max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="w-5 h-5" />
            Collaborators
          </DialogTitle>
          <p className="text-sm text-muted-foreground">
            Share "{playlistName}" with friends
          </p>
        </DialogHeader>

        <div className="space-y-4">
          {/* Invite Form - Only for owner */}
          {isOwner && (
            <form onSubmit={handleInvite} className="space-y-3">
              <div className="flex gap-2">
                <Input
                  placeholder="Enter email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="flex-1"
                  type="email"
                />
                <Select value={role} onValueChange={(v) => setRole(v as 'editor' | 'viewer')}>
                  <SelectTrigger className="w-28">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="editor">
                      <div className="flex items-center gap-2">
                        <Edit3 className="w-3 h-3" />
                        Editor
                      </div>
                    </SelectItem>
                    <SelectItem value="viewer">
                      <div className="flex items-center gap-2">
                        <Eye className="w-3 h-3" />
                        Viewer
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button 
                type="submit" 
                className="w-full"
                disabled={!email.trim() || inviteCollaborator.isPending}
              >
                {inviteCollaborator.isPending ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <UserPlus className="w-4 h-4 mr-2" />
                )}
                Invite Collaborator
              </Button>
            </form>
          )}

          {/* Collaborators List */}
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-muted-foreground">
              {collaborators.length === 0 ? 'No collaborators yet' : 'Current collaborators'}
            </h4>

            {isLoading ? (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {collaborators.map((collaborator) => (
                  <div
                    key={collaborator.id}
                    className="flex items-center justify-between p-2 rounded-lg bg-muted/50"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar className="w-8 h-8">
                        <AvatarImage src={collaborator.profile?.avatar_url || ''} />
                        <AvatarFallback>
                          {collaborator.profile?.username?.[0]?.toUpperCase() || 'U'}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-sm font-medium">
                          {collaborator.profile?.username || 'Unknown User'}
                        </p>
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          {collaborator.role === 'editor' ? (
                            <>
                              <Edit3 className="w-3 h-3" />
                              Can edit
                            </>
                          ) : (
                            <>
                              <Eye className="w-3 h-3" />
                              View only
                            </>
                          )}
                          {!collaborator.accepted_at && (
                            <span className="ml-2 text-amber-500">• Pending</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {isOwner && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                        onClick={() => handleRemove(collaborator)}
                        disabled={removeCollaborator.isPending}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div className="pt-2 border-t border-border">
            <p className="text-xs text-muted-foreground">
              <Crown className="w-3 h-3 inline mr-1" />
              Editors can add and remove songs. Viewers can only listen.
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
