import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Import, Music, Loader2, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';

interface ImportMusicDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

const importSources = [
  { id: 'spotify', name: 'Spotify', icon: '🟢', description: 'Import playlists from Spotify' },
  { id: 'youtube', name: 'YouTube Music', icon: '🔴', description: 'Import from YouTube Music' },
  { id: 'apple', name: 'Apple Music', icon: '🍎', description: 'Import from Apple Music' },
  { id: 'soundcloud', name: 'SoundCloud', icon: '🟠', description: 'Import from SoundCloud' },
];

export function ImportMusicDialog({ isOpen, onClose }: ImportMusicDialogProps) {
  const [selectedSource, setSelectedSource] = useState<string | null>(null);
  const [url, setUrl] = useState('');
  const [isImporting, setIsImporting] = useState(false);

  const handleImport = async () => {
    if (!url.trim()) {
      toast.error('Please paste a playlist URL');
      return;
    }
    setIsImporting(true);
    // Simulate import - in production this would call an edge function
    setTimeout(() => {
      setIsImporting(false);
      toast.success('Import started! Songs will appear shortly.');
      setUrl('');
      setSelectedSource(null);
      onClose();
    }, 2000);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Import className="w-5 h-5 text-primary" />
            Import Music
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {!selectedSource ? (
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">Choose a source to import from</p>
              {importSources.map((source) => (
                <button
                  key={source.id}
                  onClick={() => setSelectedSource(source.id)}
                  className="w-full flex items-center gap-3 p-3 rounded-xl border border-border hover:bg-muted/50 transition-colors text-left"
                >
                  <span className="text-2xl">{source.icon}</span>
                  <div className="flex-1">
                    <p className="font-medium text-sm text-foreground">{source.name}</p>
                    <p className="text-xs text-muted-foreground">{source.description}</p>
                  </div>
                  <ExternalLink className="w-4 h-4 text-muted-foreground" />
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              <button
                onClick={() => setSelectedSource(null)}
                className="text-sm text-primary hover:underline"
              >
                ← Back to sources
              </button>
              <div className="space-y-2">
                <Label>Paste playlist URL</Label>
                <Input
                  placeholder={`https://${selectedSource}.com/playlist/...`}
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  autoFocus
                />
              </div>
              <Button onClick={handleImport} disabled={isImporting} className="w-full">
                {isImporting ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Import className="w-4 h-4 mr-2" />
                )}
                {isImporting ? 'Importing...' : 'Import Playlist'}
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
