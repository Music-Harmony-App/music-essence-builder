import { Share2, Copy, MessageCircle, Twitter, Facebook, Link2 } from 'lucide-react';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { hapticPress, hapticSuccess } from '@/utils/haptics';

interface ShareSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  artist?: string;
  url?: string;
  type: 'song' | 'playlist';
}

export function ShareSheet({ isOpen, onClose, title, artist, url, type }: ShareSheetProps) {
  const shareText = artist ? `${title} - ${artist}` : title;
  const shareUrl = url || window.location.href;

  const handleNativeShare = async () => {
    hapticPress();
    if (navigator.share) {
      try {
        await navigator.share({ title: shareText, text: `Check out "${shareText}" on VibeStream!`, url: shareUrl });
        hapticSuccess();
      } catch {}
    }
    onClose();
  };

  const handleCopyLink = () => {
    hapticPress();
    navigator.clipboard.writeText(shareUrl);
    toast.success('Link copied!');
    hapticSuccess();
    onClose();
  };

  const handleSocialShare = (platform: string) => {
    hapticPress();
    const encodedText = encodeURIComponent(`Check out "${shareText}" on VibeStream!`);
    const encodedUrl = encodeURIComponent(shareUrl);
    let socialUrl = '';

    switch (platform) {
      case 'twitter':
        socialUrl = `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`;
        break;
      case 'facebook':
        socialUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`;
        break;
      case 'whatsapp':
        socialUrl = `https://wa.me/?text=${encodedText}%20${encodedUrl}`;
        break;
    }

    if (socialUrl) window.open(socialUrl, '_blank');
    onClose();
  };

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent side="bottom" className="rounded-t-2xl">
        <SheetHeader>
          <SheetTitle className="text-left">Share {type === 'song' ? 'Song' : 'Playlist'}</SheetTitle>
        </SheetHeader>
        <div className="py-4">
          <p className="text-sm text-muted-foreground mb-4 truncate">{shareText}</p>
          <div className="grid grid-cols-4 gap-4 mb-4">
            {navigator.share && (
              <button onClick={handleNativeShare} className="flex flex-col items-center gap-2">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                  <Share2 className="w-5 h-5 text-primary" />
                </div>
                <span className="text-[10px] text-muted-foreground">Share</span>
              </button>
            )}
            <button onClick={handleCopyLink} className="flex flex-col items-center gap-2">
              <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                <Link2 className="w-5 h-5 text-foreground" />
              </div>
              <span className="text-[10px] text-muted-foreground">Copy Link</span>
            </button>
            <button onClick={() => handleSocialShare('whatsapp')} className="flex flex-col items-center gap-2">
              <div className="w-12 h-12 rounded-full bg-green-500/10 flex items-center justify-center">
                <MessageCircle className="w-5 h-5 text-green-500" />
              </div>
              <span className="text-[10px] text-muted-foreground">WhatsApp</span>
            </button>
            <button onClick={() => handleSocialShare('twitter')} className="flex flex-col items-center gap-2">
              <div className="w-12 h-12 rounded-full bg-blue-400/10 flex items-center justify-center">
                <Twitter className="w-5 h-5 text-blue-400" />
              </div>
              <span className="text-[10px] text-muted-foreground">Twitter</span>
            </button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
