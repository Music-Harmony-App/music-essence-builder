import { useState, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/client';
import { useUpdatePlaylist } from '@/hooks/usePlaylists';
import { Sparkles, Loader2, RefreshCw, Upload, ImagePlus } from 'lucide-react';
import { toast } from 'sonner';

interface AIPlaylistCoverDialogProps {
  isOpen: boolean;
  onClose: () => void;
  playlistId: string;
  playlistName: string;
}

export function AIPlaylistCoverDialog({ isOpen, onClose, playlistId, playlistName }: AIPlaylistCoverDialogProps) {
  const [prompt, setPrompt] = useState('');
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('ai');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const updatePlaylist = useUpdatePlaylist();

  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke('generate-cover', {
        body: { prompt: prompt.trim() || undefined, playlistName },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setGeneratedImage(data.imageUrl);
      setUploadedImage(null);
    } catch (e: any) {
      toast.error(e.message || 'Failed to generate cover');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be under 5MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      setUploadedImage(ev.target?.result as string);
      setGeneratedImage(null);
    };
    reader.readAsDataURL(file);
  };

  const currentImage = generatedImage || uploadedImage;

  const handleSave = async () => {
    if (!currentImage) return;
    setIsSaving(true);
    try {
      await updatePlaylist.mutateAsync({ playlistId, coverUrl: currentImage });
      toast.success('Cover saved!');
      handleClose();
    } catch {
      toast.error('Failed to save cover');
    } finally {
      setIsSaving(false);
    }
  };

  const handleClose = () => {
    onClose();
    setGeneratedImage(null);
    setUploadedImage(null);
    setPrompt('');
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ImagePlus className="w-5 h-5 text-primary" />
            Playlist Cover
          </DialogTitle>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="w-full grid grid-cols-2">
            <TabsTrigger value="ai" className="gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              AI Generate
            </TabsTrigger>
            <TabsTrigger value="upload" className="gap-1.5">
              <Upload className="w-3.5 h-3.5" />
              Upload
            </TabsTrigger>
          </TabsList>

          <TabsContent value="ai" className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label>Describe your cover (optional)</Label>
              <Input
                placeholder="e.g. Neon city at night, lo-fi vibes..."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
              />
            </div>
            {!currentImage && (
              <Button onClick={handleGenerate} disabled={isGenerating} className="w-full">
                {isGenerating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />}
                {isGenerating ? 'Generating...' : 'Generate Cover'}
              </Button>
            )}
          </TabsContent>

          <TabsContent value="upload" className="space-y-4 mt-4">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileUpload}
            />
            {!currentImage && (
              <button
                onClick={() => fileInputRef.current?.click()}
                className="w-full border-2 border-dashed border-border rounded-xl p-8 flex flex-col items-center gap-2 hover:border-primary/50 hover:bg-muted/50 transition-all"
              >
                <Upload className="w-8 h-8 text-muted-foreground" />
                <p className="text-sm font-medium text-foreground">Choose an image</p>
                <p className="text-xs text-muted-foreground">JPG, PNG, WEBP • Max 5MB</p>
              </button>
            )}
          </TabsContent>
        </Tabs>

        {currentImage && (
          <div className="space-y-3">
            <div className="aspect-square rounded-2xl overflow-hidden border border-border">
              <img src={currentImage} alt="Cover preview" className="w-full h-full object-cover" />
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  if (activeTab === 'ai') handleGenerate();
                  else fileInputRef.current?.click();
                }}
                disabled={isGenerating}
                className="flex-1"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                {activeTab === 'ai' ? 'Regenerate' : 'Change'}
              </Button>
              <Button onClick={handleSave} disabled={isSaving} className="flex-1">
                {isSaving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                Use This Cover
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
