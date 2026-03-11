import { useState } from 'react';
import { Sliders, Sparkles, Loader2, Play, Plus, Music2 } from 'lucide-react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { usePlayer, Song } from '@/context/PlayerContext';
import { useAuth } from '@/context/AuthContext';
import { toast } from 'sonner';

const GENRES = ['Pop', 'Rock', 'Hip-Hop', 'R&B', 'Jazz', 'Electronic', 'Afrobeats', 'Classical', 'Reggae', 'Country'];
const MOODS = ['Happy', 'Sad', 'Energetic', 'Chill', 'Romantic', 'Focus', 'Party', 'Workout'];

export function MusicTunerDialog() {
  const [open, setOpen] = useState(false);
  const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
  const [selectedMoods, setSelectedMoods] = useState<string[]>([]);
  const [artistVariety, setArtistVariety] = useState([50]);
  const [discovery, setDiscovery] = useState([50]);
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [results, setResults] = useState<Song[]>([]);
  const { playSong, setQueue } = usePlayer();
  const { user } = useAuth();

  const toggleItem = (arr: string[], item: string, setter: (v: string[]) => void) => {
    setter(arr.includes(item) ? arr.filter(i => i !== item) : [...arr, item]);
  };

  const handleGenerate = async () => {
    if (!user) { toast.error('Please log in first'); return; }
    setIsGenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke('ai-music-tuner', {
        body: {
          genres: selectedGenres,
          moods: selectedMoods,
          artistVariety: artistVariety[0],
          discovery: discovery[0],
          prompt,
          userId: user.id,
        },
      });
      if (error) throw error;
      if (data?.songs?.length) {
        setResults(data.songs);
        toast.success(`Generated ${data.songs.length} tracks!`);
      } else {
        toast.info('No tracks found. Try different settings.');
      }
    } catch (e) {
      console.error(e);
      toast.error('Failed to generate mix');
    } finally {
      setIsGenerating(false);
    }
  };

  const playAll = () => {
    if (results.length > 0) {
      setQueue(results);
      playSong(results[0]);
      setOpen(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <Sliders className="w-4 h-4" />
          Music Tuner
        </Button>
      </DialogTrigger>
      <DialogContent className="bg-card border-border max-w-md max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            AI Music Tuner
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-5">
          {/* Prompt */}
          <div>
            <label className="text-sm font-medium mb-1 block">Describe your vibe</label>
            <Input
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g. upbeat workout music with African drums"
              className="bg-muted/30"
            />
          </div>

          {/* Genres */}
          <div>
            <label className="text-sm font-medium mb-2 block">Genres</label>
            <div className="flex flex-wrap gap-2">
              {GENRES.map(g => (
                <button
                  key={g}
                  onClick={() => toggleItem(selectedGenres, g, setSelectedGenres)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                    selectedGenres.includes(g)
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted/50 text-muted-foreground hover:bg-muted'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          {/* Moods */}
          <div>
            <label className="text-sm font-medium mb-2 block">Moods</label>
            <div className="flex flex-wrap gap-2">
              {MOODS.map(m => (
                <button
                  key={m}
                  onClick={() => toggleItem(selectedMoods, m, setSelectedMoods)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                    selectedMoods.includes(m)
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted/50 text-muted-foreground hover:bg-muted'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {/* Sliders */}
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>Artist Variety</span>
                <span className="text-muted-foreground">{artistVariety[0]}%</span>
              </div>
              <Slider value={artistVariety} onValueChange={setArtistVariety} max={100} step={1} />
              <div className="flex justify-between text-xs text-muted-foreground mt-1">
                <span>Focused</span><span>Diverse</span>
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>Music Discovery</span>
                <span className="text-muted-foreground">{discovery[0]}%</span>
              </div>
              <Slider value={discovery} onValueChange={setDiscovery} max={100} step={1} />
              <div className="flex justify-between text-xs text-muted-foreground mt-1">
                <span>Familiar</span><span>Adventurous</span>
              </div>
            </div>
          </div>

          {/* Generate button */}
          <Button className="w-full" onClick={handleGenerate} disabled={isGenerating}>
            {isGenerating ? (
              <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Generating...</>
            ) : (
              <><Sparkles className="w-4 h-4 mr-2" />Generate Mix</>
            )}
          </Button>

          {/* Results */}
          {results.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-medium">Your Custom Mix ({results.length} tracks)</h4>
                <Button size="sm" onClick={playAll}>
                  <Play className="w-3 h-3 mr-1" /> Play All
                </Button>
              </div>
              <div className="space-y-1 max-h-48 overflow-y-auto">
                {results.map((song, i) => (
                  <div
                    key={song.id}
                    className="flex items-center gap-2 p-2 rounded-lg hover:bg-muted/50 cursor-pointer"
                    onClick={() => { setQueue(results); playSong(song); setOpen(false); }}
                  >
                    <span className="text-xs text-muted-foreground w-5">{i + 1}</span>
                    <img src={song.albumArt || ''} className="w-8 h-8 rounded object-cover" alt="" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{song.title}</p>
                      <p className="text-xs text-muted-foreground truncate">{song.artist}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
