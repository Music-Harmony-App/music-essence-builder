import { useState, useEffect, useRef, useCallback } from 'react';
import { usePlayer, Song } from '@/context/PlayerContext';
import { useExploreData } from '@/hooks/useExploreData';
import { getPopularTracks as getJamendoPopular, getTracksByTag as getJamendoByTag, FormattedSong as JamendoSong } from '@/services/jamendoApi';
import { CommentsSection } from '@/components/CommentsSection';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/AuthContext';
import {
  Play, Pause, Heart, Share2, Music, Sparkles, Flame, ChevronLeft,
  Grid3X3, List, Headphones, Mic2, Drum, Piano, AudioWaveform, Layers,
  MessageCircle, UserPlus, ListPlus, X, Download, SkipForward,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useOfflineLibrary } from '@/hooks/useOfflineLibrary';

import samplesBeatpacks from '@/assets/samples-beatpacks.jpg';
import samplesVocals from '@/assets/samples-vocals.jpg';
import samplesDrums from '@/assets/samples-drums.jpg';
import samplesMelodies from '@/assets/samples-melodies.jpg';
import samplesBass from '@/assets/samples-bass.jpg';
import samplesFx from '@/assets/samples-fx.jpg';

const categories = [
  { id: 'all', label: 'All', icon: Layers },
  { id: 'beats', label: 'Beat Packs', icon: Headphones },
  { id: 'vocals', label: 'Vocals', icon: Mic2 },
  { id: 'drums', label: 'Drums', icon: Drum },
  { id: 'melodies', label: 'Melodies', icon: Piano },
  { id: 'bass', label: '808 Bass', icon: AudioWaveform },
  { id: 'fx', label: 'FX & Loops', icon: Sparkles },
];

const beatPacks = [
  { id: 'bp-1', name: 'Beat Packs', subtitle: 'Producer essentials', image: samplesBeatpacks, category: 'beats' },
  { id: 'bp-2', name: 'Vocals', subtitle: 'Chops & stems', image: samplesVocals, category: 'vocals' },
  { id: 'bp-3', name: 'Drums', subtitle: 'Kits & one-shots', image: samplesDrums, category: 'drums' },
  { id: 'bp-4', name: 'Melodies', subtitle: 'Loops & progressions', image: samplesMelodies, category: 'melodies' },
  { id: 'bp-5', name: '808 Bass', subtitle: 'Sub & distorted', image: samplesBass, category: 'bass' },
  { id: 'bp-6', name: 'FX & Loops', subtitle: 'Risers, impacts & more', image: samplesFx, category: 'fx' },
];

// Spinning vinyl component
function SpinningVinyl({ src, isPlaying }: { src: string; isPlaying: boolean }) {
  return (
    <div className={cn(
      "w-60 h-60 rounded-full overflow-hidden shadow-2xl border-4 border-white/10 relative",
      isPlaying && "animate-spin"
    )} style={{ animationDuration: '3s' }}>
      <img src={src} alt="" className="w-full h-full object-cover" />
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="w-16 h-16 rounded-full bg-black/80 border-2 border-white/20" />
        <div className="absolute w-4 h-4 rounded-full bg-white/30" />
      </div>
    </div>
  );
}

// Reel Card for TikTok-style view
function ReelCard({ song, onPlay, isActive, progress }: { song: Song; onPlay: () => void; isActive: boolean; progress: number }) {
  const { currentSong, isPlaying, togglePlay } = usePlayer();
  const { user } = useAuth();
  const { downloadForOffline, isDownloaded } = useOfflineLibrary();
  const isCurrent = currentSong?.id === song.id;
  const [liked, setLiked] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  // Check follow status
  useEffect(() => {
    if (!user || !song.artist) return;
    supabase.from('artist_follows').select('id').eq('user_id', user.id).eq('artist_name', song.artist).maybeSingle()
      .then(({ data }) => setIsFollowing(!!data));
  }, [user, song.artist]);

  // Auto-play when becoming active
  useEffect(() => {
    if (isActive && !isCurrent) {
      onPlay();
    }
  }, [isActive]);

  const handleShare = async () => {
    if (navigator.share) {
      await navigator.share({ title: song.title, text: `${song.title} by ${song.artist}`, url: window.location.href });
    } else {
      await navigator.clipboard.writeText(window.location.href);
      toast.success('Link copied!');
    }
  };

  const handleFollow = async () => {
    if (!user) { toast.error('Sign in to follow artists'); return; }
    if (isFollowing) {
      await supabase.from('artist_follows').delete().eq('user_id', user.id).eq('artist_name', song.artist);
      setIsFollowing(false);
      toast.success(`Unfollowed ${song.artist}`);
    } else {
      await supabase.from('artist_follows').insert({ user_id: user.id, artist_name: song.artist });
      setIsFollowing(true);
      toast.success(`Following ${song.artist}`);
    }
  };

  const handleDownload = async () => {
    if (song.audioUrl && !isDownloaded(song.id)) {
      toast.promise(downloadForOffline({ ...song, audioUrl: song.audioUrl! }), {
        loading: 'Downloading...',
        success: 'Saved offline!',
        error: 'Download failed',
      });
    }
  };

  return (
    <div ref={cardRef} className="relative w-full h-full snap-start flex-shrink-0 flex items-center justify-center bg-black">
      {/* Background */}
      <div className="absolute inset-0">
        {song.albumArt ? (
          <>
            <img src={song.albumArt} alt="" className="w-full h-full object-cover blur-3xl scale-125 opacity-30" />
            <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/30 to-black/80" />
          </>
        ) : (
          <div className="w-full h-full bg-gradient-to-b from-black via-background to-black" />
        )}
      </div>

      {/* Center content - Spinning Vinyl */}
      <div className="relative z-10 flex flex-col items-center gap-6 px-8">
        <button
          onClick={() => isCurrent ? togglePlay() : onPlay()}
          className="relative group"
        >
          {song.albumArt ? (
            <SpinningVinyl src={song.albumArt} isPlaying={isCurrent && isPlaying} />
          ) : (
            <div className="w-60 h-60 rounded-full bg-muted flex items-center justify-center">
              <Music className="w-16 h-16 text-muted-foreground" />
            </div>
          )}
          {/* Play/Pause overlay */}
          {(!isCurrent || !isPlaying) && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/20 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
              <Play className="w-16 h-16 text-white ml-1" fill="currentColor" />
            </div>
          )}
        </button>
        <div className="text-center max-w-[280px]">
          <h3 className="text-xl font-extrabold text-white leading-tight">{song.title}</h3>
          <p className="text-sm text-white/60 mt-1.5 font-medium">{song.artist}</p>
        </div>
      </div>

      {/* Right side buttons */}
      <div className="absolute right-3 bottom-36 flex flex-col items-center gap-4 z-10">
        <button onClick={() => { setLiked(!liked); toast.success(liked ? 'Unliked' : 'Liked!'); }} className="flex flex-col items-center gap-1">
          <div className="w-11 h-11 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center">
            <Heart className={cn("w-5 h-5", liked ? "text-red-500 fill-red-500" : "text-white")} />
          </div>
          <span className="text-[10px] text-white/70 font-medium">Like</span>
        </button>

        <button onClick={() => setShowComments(true)} className="flex flex-col items-center gap-1">
          <div className="w-11 h-11 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center">
            <MessageCircle className="w-5 h-5 text-white" />
          </div>
          <span className="text-[10px] text-white/70 font-medium">Comment</span>
        </button>

        <button onClick={handleShare} className="flex flex-col items-center gap-1">
          <div className="w-11 h-11 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center">
            <Share2 className="w-5 h-5 text-white" />
          </div>
          <span className="text-[10px] text-white/70 font-medium">Share</span>
        </button>

        <button onClick={handleFollow} className="flex flex-col items-center gap-1">
          <div className={cn("w-11 h-11 rounded-full backdrop-blur-sm flex items-center justify-center", isFollowing ? "bg-primary/30" : "bg-white/10")}>
            <UserPlus className={cn("w-5 h-5", isFollowing ? "text-primary" : "text-white")} />
          </div>
          <span className="text-[10px] text-white/70 font-medium">{isFollowing ? 'Following' : 'Follow'}</span>
        </button>

        <button onClick={() => toast.info('Add to playlist coming soon!')} className="flex flex-col items-center gap-1">
          <div className="w-11 h-11 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center">
            <ListPlus className="w-5 h-5 text-white" />
          </div>
          <span className="text-[10px] text-white/70 font-medium">Save</span>
        </button>

        {song.audioUrl && (
          <button onClick={handleDownload} className="flex flex-col items-center gap-1">
            <div className={cn("w-11 h-11 rounded-full backdrop-blur-sm flex items-center justify-center", isDownloaded(song.id) ? "bg-primary/30" : "bg-white/10")}>
              <Download className={cn("w-5 h-5", isDownloaded(song.id) ? "text-primary" : "text-white")} />
            </div>
            <span className="text-[10px] text-white/70 font-medium">{isDownloaded(song.id) ? 'Saved' : 'Offline'}</span>
          </button>
        )}
      </div>

      {/* Bottom progress bar */}
      <div className="absolute bottom-0 left-0 right-0 z-10">
        <div className="h-1 bg-white/10 w-full">
          <div 
            className="h-full bg-primary transition-all duration-300 ease-linear"
            style={{ width: `${isCurrent ? progress : 0}%` }}
          />
        </div>
      </div>

      {/* Comments bottom sheet */}
      {showComments && (
        <div className="absolute inset-0 z-20 flex flex-col justify-end">
          <div className="absolute inset-0 bg-black/50" onClick={() => setShowComments(false)} />
          <div className="relative bg-background rounded-t-3xl max-h-[60vh] overflow-y-auto p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-foreground">Comments</h3>
              <button onClick={() => setShowComments(false)} className="p-1 rounded-full hover:bg-muted">
                <X className="w-4 h-4" />
              </button>
            </div>
            <CommentsSection targetId={song.id} targetType="song" />
          </div>
        </div>
      )}
    </div>
  );
}

export default function Samples() {
  const { trending, newReleases } = useExploreData();
  const { playSong, setQueue, progress } = usePlayer();
  const [activeCategory, setActiveCategory] = useState('all');
  const [viewMode, setViewMode] = useState<'browse' | 'reels'>('reels');
  const [jamendoSamples, setJamendoSamples] = useState<JamendoSong[]>([]);
  const [loadingJamendo, setLoadingJamendo] = useState(false);
  const [currentReelIndex, setCurrentReelIndex] = useState(0);
  const reelsContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const tagMap: Record<string, string> = {
      all: '', beats: 'hiphop', vocals: 'vocals', drums: 'drums',
      melodies: 'piano', bass: 'bass', fx: 'electronic',
    };
    const tag = tagMap[activeCategory];
    setLoadingJamendo(true);
    const fetchSamples = tag ? getJamendoByTag(tag, 15) : getJamendoPopular(15);
    fetchSamples.then(setJamendoSamples).catch(() => setJamendoSamples([])).finally(() => setLoadingJamendo(false));
  }, [activeCategory]);

  const handlePlayJamendo = (track: JamendoSong) => {
    const song: Song = {
      id: track.id, title: track.title, artist: track.artist, album: track.album,
      duration: track.duration, albumArt: track.albumArt, audioUrl: track.audioUrl,
    };
    playSong(song);
  };

  const handlePlayVideo = (video: any) => {
    const song: Song = {
      id: `yt-${video.id}`, title: video.title, artist: video.channelTitle,
      album: 'Samples', duration: video.duration, albumArt: video.thumbnail, youtubeId: video.id,
    };
    playSong(song);
  };

  const sampleVideos = [...trending, ...newReleases].slice(0, 20);

  const reelsSongs: Song[] = [
    ...jamendoSamples.map(t => ({
      id: t.id, title: t.title, artist: t.artist, album: t.album,
      duration: t.duration, albumArt: t.albumArt, audioUrl: t.audioUrl,
    })),
    ...sampleVideos.map(v => ({
      id: `yt-${v.id}`, title: v.title, artist: v.channelTitle,
      album: 'Samples', duration: v.duration, albumArt: v.thumbnail, youtubeId: v.id,
    })),
  ];

  const playAll = () => {
    if (reelsSongs.length === 0) return;
    setQueue(reelsSongs);
    playSong(reelsSongs[0]);
    toast.success(`Playing ${reelsSongs.length} samples`);
  };

  const handleReelScroll = useCallback(() => {
    if (!reelsContainerRef.current) return;
    const container = reelsContainerRef.current;
    const index = Math.round(container.scrollTop / container.clientHeight);
    setCurrentReelIndex(index);
  }, []);

  const filteredPacks = activeCategory === 'all' ? beatPacks : beatPacks.filter(p => p.category === activeCategory);

  // REELS VIEW (DEFAULT)
  if (viewMode === 'reels') {
    return (
      <div className="fixed inset-0 z-50 bg-black">
        {/* Top bar */}
        <div className="absolute top-0 left-0 right-0 z-10 flex items-center justify-between px-4 pt-4 safe-area-top">
          <button onClick={() => setViewMode('browse')} className="p-2 rounded-full bg-black/40 backdrop-blur-sm">
            <Grid3X3 className="w-5 h-5 text-white" />
          </button>
          <div className="flex items-center gap-2">
            <Music className="w-4 h-4 text-primary" />
            <h2 className="text-white font-bold text-sm">Samples</h2>
          </div>
          <div className="w-9" />
        </div>

        {/* Reel index indicator */}
        {reelsSongs.length > 0 && (
          <div className="absolute top-14 left-0 right-0 z-10 flex justify-center">
            <span className="text-[10px] text-white/40 font-medium">{currentReelIndex + 1} / {reelsSongs.length}</span>
          </div>
        )}

        {/* Vertical scroll container */}
        <div
          ref={reelsContainerRef}
          onScroll={handleReelScroll}
          className="h-full overflow-y-auto snap-y snap-mandatory scrollbar-hide"
        >
          {reelsSongs.map((song, i) => (
            <div key={song.id} className="h-screen w-full">
              <ReelCard
                song={song}
                isActive={i === currentReelIndex}
                progress={progress}
                onPlay={() => { setQueue(reelsSongs); playSong(song); }}
              />
            </div>
          ))}
          {reelsSongs.length === 0 && (
            <div className="h-screen flex items-center justify-center">
              <div className="text-center">
                <Music className="w-12 h-12 text-white/30 mx-auto mb-3 animate-pulse" />
                <p className="text-white/40 text-sm">Loading samples...</p>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // BROWSE VIEW
  return (
    <div className="min-h-screen bg-background" style={{ paddingBottom: '200px' }}>
      <div className="flex items-center justify-between px-5 pt-5 pb-2 safe-area-top">
        <h1 className="text-2xl font-extrabold text-foreground tracking-tight">Samples</h1>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setViewMode('reels')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-primary/20 to-primary/10 border border-primary/20 transition-all active:scale-95"
          >
            <Flame className="w-3.5 h-3.5 text-primary" />
            <span className="text-[11px] font-bold text-primary">Reels</span>
          </button>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto scrollbar-hide px-5 py-3">
        {categories.map(cat => {
          const Icon = cat.icon;
          return (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={cn(
                "px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-200 flex-shrink-0 border flex items-center gap-1.5",
                activeCategory === cat.id
                  ? "bg-foreground text-background border-foreground"
                  : "bg-transparent border-border text-foreground hover:border-foreground/40"
              )}
            >
              <Icon className="w-3.5 h-3.5" />
              {cat.label}
            </button>
          );
        })}
      </div>

      <div className="px-5 mb-6">
        <h2 className="text-lg font-bold text-foreground mb-3">Beat Packs & Categories</h2>
        <div className="grid grid-cols-2 gap-3">
          {filteredPacks.map(pack => (
            <button key={pack.id} onClick={() => toast.info(`${pack.name} coming soon!`)} className="relative aspect-square rounded-2xl overflow-hidden group">
              <img src={pack.image} alt={pack.name} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
              <div className="absolute bottom-3 left-3 right-3">
                <p className="text-white text-sm font-bold">{pack.name}</p>
                <p className="text-white/70 text-xs">{pack.subtitle}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="px-5 mb-6">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-lg font-bold text-foreground">Free Samples</h2>
            <p className="text-xs text-muted-foreground">Powered by Jamendo • CC Licensed</p>
          </div>
          {jamendoSamples.length > 0 && (
            <Button size="sm" variant="outline" className="rounded-full gap-1.5 h-8" onClick={playAll}>
              <Play className="w-3.5 h-3.5" fill="currentColor" /> Play all
            </Button>
          )}
        </div>

        {loadingJamendo ? (
          <div className="text-center py-8">
            <Music className="w-10 h-10 text-muted-foreground mx-auto mb-2 animate-pulse" />
            <p className="text-sm text-muted-foreground">Loading samples...</p>
          </div>
        ) : jamendoSamples.length > 0 ? (
          <div className="space-y-1">
            {jamendoSamples.map(track => (
              <button key={track.id} onClick={() => handlePlayJamendo(track)} className="flex items-center gap-3 p-3 rounded-xl hover:bg-muted/60 transition-colors w-full text-left">
                <div className="w-12 h-12 rounded-lg overflow-hidden bg-muted flex-shrink-0 relative">
                  <img src={track.albumArt} alt={track.title} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                    <Play className="w-4 h-4 text-white ml-0.5" fill="currentColor" />
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">{track.title}</p>
                  <p className="text-xs text-muted-foreground truncate">{track.artist} • {track.duration}</p>
                </div>
                <Heart className="w-4 h-4 text-muted-foreground flex-shrink-0" />
              </button>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <Music className="w-10 h-10 text-muted-foreground mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">No samples found</p>
          </div>
        )}
      </div>

      <div className="px-5">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-lg font-bold text-foreground">Trending Videos</h2>
            <p className="text-xs text-muted-foreground">From YouTube Music</p>
          </div>
        </div>
        {sampleVideos.length === 0 ? (
          <div className="text-center py-12">
            <Music className="w-10 h-10 text-muted-foreground mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">Loading samples...</p>
          </div>
        ) : (
          <div className="space-y-1">
            {sampleVideos.map(video => (
              <button key={video.id} onClick={() => handlePlayVideo(video)} className="flex items-center gap-3 p-3 rounded-xl hover:bg-muted/60 transition-colors w-full text-left">
                <div className="w-12 h-12 rounded-lg overflow-hidden bg-muted flex-shrink-0 relative">
                  <img src={video.thumbnail} alt={video.title} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                    <Play className="w-4 h-4 text-white ml-0.5" fill="currentColor" />
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">{video.title}</p>
                  <p className="text-xs text-muted-foreground truncate">{video.channelTitle} • {video.duration}</p>
                </div>
                <Heart className="w-4 h-4 text-muted-foreground flex-shrink-0" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
