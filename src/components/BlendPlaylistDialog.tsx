import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Shuffle, Plus, X, Users } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface BlendPlaylistDialogProps {
  trigger?: React.ReactNode;
}

export function BlendPlaylistDialog({ trigger }: BlendPlaylistDialogProps) {
  const [open, setOpen] = useState(false);
  const [friendEmails, setFriendEmails] = useState<string[]>(['']);
  const [blendName, setBlendName] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const addFriend = () => {
    if (friendEmails.length < 5) {
      setFriendEmails([...friendEmails, '']);
    }
  };

  const removeFriend = (index: number) => {
    setFriendEmails(friendEmails.filter((_, i) => i !== index));
  };

  const updateFriend = (index: number, value: string) => {
    const updated = [...friendEmails];
    updated[index] = value;
    setFriendEmails(updated);
  };

  const handleCreate = async () => {
    const validEmails = friendEmails.filter(e => e.includes('@'));
    if (validEmails.length === 0) {
      toast.error('Add at least one friend\'s email');
      return;
    }
    setIsCreating(true);
    // Simulate blend creation
    await new Promise(r => setTimeout(r, 1500));
    toast.success(`Blend "${blendName || 'My Blend'}" created! Invitations sent.`);
    setIsCreating(false);
    setOpen(false);
    setFriendEmails(['']);
    setBlendName('');
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" size="sm" className="gap-2 rounded-full">
            <Shuffle className="w-4 h-4" />
            Blend
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ background: 'linear-gradient(135deg, hsl(280, 70%, 60%), hsl(200, 80%, 55%))' }}>
              <Shuffle className="w-5 h-5 text-white" />
            </div>
            Create a Blend
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          <p className="text-sm text-muted-foreground">
            Combine your music taste with friends into a shared playlist that updates automatically.
          </p>

          <Input
            placeholder="Blend name (optional)"
            value={blendName}
            onChange={(e) => setBlendName(e.target.value)}
          />

          <div className="space-y-2">
            <p className="text-sm font-medium text-foreground">Invite friends</p>
            {friendEmails.map((email, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <Input
                  placeholder="friend@email.com"
                  value={email}
                  onChange={(e) => updateFriend(idx, e.target.value)}
                  className="flex-1"
                />
                {friendEmails.length > 1 && (
                  <button onClick={() => removeFriend(idx)} className="p-2 rounded-full hover:bg-muted">
                    <X className="w-4 h-4 text-muted-foreground" />
                  </button>
                )}
              </div>
            ))}
            {friendEmails.length < 5 && (
              <button onClick={addFriend} className="flex items-center gap-2 text-sm text-primary font-medium py-1">
                <Plus className="w-4 h-4" />
                Add another friend
              </button>
            )}
          </div>

          <Button onClick={handleCreate} disabled={isCreating} className="w-full rounded-full gap-2">
            {isCreating ? 'Creating...' : (
              <>
                <Users className="w-4 h-4" />
                Create Blend
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
