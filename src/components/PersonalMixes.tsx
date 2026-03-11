import { useState } from 'react';
import { Sparkles, Play, RefreshCw, Loader2, Music2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { usePlayer, Song } from '@/context/PlayerContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface Mix {
  id: string;
  name: string;
  description: string;
  songs: Song[];
}

export function PersonalMixes() {
  const { user } = useAuth();
  const { playSong, setQueue } = usePlayer();
  const [mixes, setMixes] = useState<Mix[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);

  const generateMixes = async () => {
    if (!user) { toast.error('Please log in'); return; }
    setIsGenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke('ai-music-tuner', {
        body: { userId: user.id, autoGenerate: true },
      });
      if (error) throw error;
      if (data?.mixes) {
        setMixes(data.mixes);
      }
    } catch (e) {
      console.error(e);
      toast.error('Failed to generate mixes');
    } finally {
      setIsGenerating(false);
    }
  };

  const playMix = (mix: Mix) => {
    if (mix.songs.length > 0) {
      setQueue(mix.songs);
      playSong(mix.songs[0]);
    }
  };

  if (!user) return null;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-primary" />
          <h3 className="font-semibold">Your Daily Mixes</h3>
        </div>
        <Button variant="ghost" size="sm" onClick={generateMixes} disabled={isGenerating}>
          {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
        </Button>
      </div>

      {mixes.length === 0 ? (
        <button
          onClick={generateMixes}
          disabled={isGenerating}
          className="w-full p-6 rounded-xl border-2 border-dashed border-muted-foreground/20 hover:border-primary/40 transition-colors text-center"
        >
          {isGenerating ? (
            <Loader2 className="w-8 h-8 mx-auto mb-2 animate-spin text-primary" />
          ) : (
            <Sparkles className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
          )}
          <p className="text-sm font-medium">
            {isGenerating ? 'Crafting your mixes...' : 'Generate personal mixes'}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Based on your listening history
          </p>
        </button>
      ) : (
        <div className="flex gap-3 overflow-x-auto pb-2 snap-x snap-mandatory scrollbar-hide">
          {mixes.map((mix) => (
            <div
              key={mix.id}
              className="flex-shrink-0 w-40 snap-start rounded-xl bg-gradient-to-br from-primary/20 to-accent/10 p-3 cursor-pointer hover:scale-[1.02] transition-transform"
              onClick={() => playMix(mix)}
            >
              <div className="w-full aspect-square rounded-lg bg-muted/30 flex items-center justify-center mb-2 relative overflow-hidden">
                {mix.songs[0]?.albumArt ? (
                  <img src={mix.songs[0].albumArt} className="w-full h-full object-cover" alt="" />
                ) : (
                  <Music2 className="w-8 h-8 text-muted-foreground" />
                )}
                <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                  <Play className="w-8 h-8 text-white fill-white" />
                </div>
              </div>
              <p className="text-sm font-medium truncate">{mix.name}</p>
              <p className="text-xs text-muted-foreground truncate">{mix.description}</p>
              <p className="text-xs text-muted-foreground mt-1">{mix.songs.length} tracks</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
