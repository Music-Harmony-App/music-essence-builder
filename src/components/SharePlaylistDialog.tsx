import { useState } from 'react';
import { Share2, Copy, Check, Link2, Mail, MessageSquare, Globe, Lock } from 'lucide-react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useQueryClient } from '@tanstack/react-query';

interface SharePlaylistDialogProps {
  playlistId: string;
  playlistName: string;
  isPublic: boolean;
  isOwner: boolean;
}

export function SharePlaylistDialog({ playlistId, playlistName, isPublic, isOwner }: SharePlaylistDialogProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [publicState, setPublicState] = useState(isPublic);
  const qc = useQueryClient();

  const shareUrl = `${window.location.origin}/playlist/${playlistId}`;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    toast.success('Link copied!');
    setTimeout(() => setCopied(false), 2000);
  };

  const togglePublic = async () => {
    const newVal = !publicState;
    const { error } = await supabase.from('playlists').update({ is_public: newVal }).eq('id', playlistId);
    if (!error) {
      setPublicState(newVal);
      qc.invalidateQueries({ queryKey: ['playlist', playlistId] });
      toast.success(newVal ? 'Playlist is now public' : 'Playlist is now private');
    }
  };

  const shareVia = (platform: string) => {
    const text = `Check out "${playlistName}" on VibeFlow!`;
    const urls: Record<string, string> = {
      twitter: `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(shareUrl)}`,
      whatsapp: `https://wa.me/?text=${encodeURIComponent(`${text} ${shareUrl}`)}`,
      email: `mailto:?subject=${encodeURIComponent(text)}&body=${encodeURIComponent(`${text}\n\n${shareUrl}`)}`,
    };
    window.open(urls[platform], '_blank');
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon">
          <Share2 className="w-5 h-5" />
        </Button>
      </DialogTrigger>
      <DialogContent className="bg-card border-border max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Share2 className="w-5 h-5" />
            Share Playlist
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Visibility toggle */}
          {isOwner && (
            <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
              <div className="flex items-center gap-2">
                {publicState ? <Globe className="w-4 h-4 text-primary" /> : <Lock className="w-4 h-4 text-muted-foreground" />}
                <div>
                  <p className="text-sm font-medium">{publicState ? 'Public' : 'Private'}</p>
                  <p className="text-xs text-muted-foreground">
                    {publicState ? 'Anyone with the link can view' : 'Only you and collaborators'}
                  </p>
                </div>
              </div>
              <Switch checked={publicState} onCheckedChange={togglePublic} />
            </div>
          )}

          {/* Copy link */}
          <div className="flex gap-2">
            <Input value={shareUrl} readOnly className="text-xs bg-muted/30" />
            <Button size="icon" variant="secondary" onClick={handleCopy}>
              {copied ? <Check className="w-4 h-4 text-primary" /> : <Copy className="w-4 h-4" />}
            </Button>
          </div>

          {/* Social share buttons */}
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1 text-xs" onClick={() => shareVia('twitter')}>
              <MessageSquare className="w-4 h-4 mr-1" />
              Twitter
            </Button>
            <Button variant="outline" className="flex-1 text-xs" onClick={() => shareVia('whatsapp')}>
              <MessageSquare className="w-4 h-4 mr-1" />
              WhatsApp
            </Button>
            <Button variant="outline" className="flex-1 text-xs" onClick={() => shareVia('email')}>
              <Mail className="w-4 h-4 mr-1" />
              Email
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
