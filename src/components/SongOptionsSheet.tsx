import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Play,
  Heart,
  ListPlus,
  Share2,
  Radio,
  ListEnd,
  Download,
  Moon,
  Disc,
  User,
  Ban,
} from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Song } from '@/types/music';
import { usePlayer } from '@/context/PlayerContext';
import { useAuth } from '@/context/AuthContext';
import { useLikedSongs, useLikeSong, useUnlikeSong } from '@/hooks/useLikedSongs';
import { useEnsureSongExists } from '@/hooks/useEnsureSongExists';
import { AddToPlaylistModal } from '@/components/AddToPlaylistModal';
import { SleepTimerModal } from '@/components/SleepTimerModal';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { markNotInterested } from '@/hooks/useRecommendationFeedback';

const PLACEHOLDER_IMAGE = 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=300&h=300&fit=crop';

interface SongOptionsSheetProps {
  song: Song | null;
  isOpen: boolean;
  onClose: () => void;
}

interface OptionItemProps {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  destructive?: boolean;
  disabled?: boolean;
}

function OptionItem({ icon, label, onClick, destructive, disabled }: OptionItemProps) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex items-center gap-4 w-full p-3 rounded-xl transition-colors",
        "hover:bg-secondary/80 active:scale-[0.98]",
        destructive && "text-destructive hover:bg-destructive/10",
        disabled && "opacity-50 cursor-not-allowed"
      )}
    >
      <span className="w-5 h-5">{icon}</span>
      <span className="text-sm font-medium">{label}</span>
    </button>
  );
}

export function SongOptionsSheet({ song, isOpen, onClose }: SongOptionsSheetProps) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToQueue, playSong, queue, setQueue, currentSong, sleepTimerEnd, setSleepTimer } = usePlayer();
  const { data: likedSongs } = useLikedSongs();
  const likeSongMutation = useLikeSong();
  const unlikeSongMutation = useUnlikeSong();
  const ensureSongMutation = useEnsureSongExists();
  
  const [showPlaylistModal, setShowPlaylistModal] = useState(false);
  const [showSleepTimer, setShowSleepTimer] = useState(false);
  const [isLiking, setIsLiking] = useState(false);

  if (!song) return null;

  // Check if liked by comparing against YouTube ID or song ID
  const songYoutubeId = song.youtubeId || (song.id.startsWith('yt-') ? song.id.replace('yt-', '') : null);
  const isLiked = likedSongs?.some(ls => {
    // First check by song_id directly
    if (ls.song_id === song.id) return true;
    // Then check if we have a YouTube ID match
    if (songYoutubeId && ls.songs) {
      return (ls.songs as any).youtube_id === songYoutubeId;
    }
    return false;
  });
  const albumArt = song.albumArt || PLACEHOLDER_IMAGE;

  const handleLike = async () => {
    if (!user) {
      toast.error('Sign in to like songs');
      return;
    }
    
    setIsLiking(true);
    try {
      // First ensure the song exists in the database
      const dbSongId = await ensureSongMutation.mutateAsync(song);
      
      if (isLiked) {
        unlikeSongMutation.mutate(dbSongId);
      } else {
        likeSongMutation.mutate(dbSongId);
      }
    } catch (error) {
      console.error('Failed to like song:', error);
      toast.error('Failed to like song');
    } finally {
      setIsLiking(false);
      onClose();
    }
  };

  const handlePlayNext = () => {
    if (!currentSong) {
      playSong(song);
    } else {
      const currentIndex = queue.findIndex(s => s.id === currentSong.id);
      const newQueue = [...queue];
      // Remove if already in queue
      const existingIndex = newQueue.findIndex(s => s.id === song.id);
      if (existingIndex !== -1) {
        newQueue.splice(existingIndex, 1);
      }
      // Insert after current song
      newQueue.splice(currentIndex + 1, 0, song);
      setQueue(newQueue);
      toast.success('Playing next');
    }
    onClose();
  };

  const handleAddToQueue = () => {
    addToQueue(song);
    toast.success('Added to queue');
    onClose();
  };

  const handleShare = async () => {
    const shareData = {
      title: song.title,
      text: `Listen to ${song.title} by ${song.artist}`,
      url: window.location.href,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(`${song.title} by ${song.artist}`);
        toast.success('Copied to clipboard');
      }
    } catch (err) {
      console.error('Share failed:', err);
    }
    onClose();
  };

  const handleStartRadio = () => {
    toast.info('Starting radio based on this song...');
    // In a real app, this would call an API to get similar songs
    playSong(song);
    onClose();
  };

  const handleGoToArtist = () => {
    // Navigate to artist search
    navigate(`/search?q=${encodeURIComponent(song.artist)}`);
    onClose();
  };

  const handleGoToAlbum = () => {
    // Navigate to album search
    navigate(`/search?q=${encodeURIComponent(song.album)}`);
    onClose();
  };

  const handleDontRecommend = () => {
    markNotInterested(song);
    toast.success("We won't recommend this song anymore");
    onClose();
  };

  return (
    <>
      <Sheet open={isOpen} onOpenChange={onClose}>
        <SheetContent side="bottom" className="bg-card border-t border-border rounded-t-3xl max-h-[85vh] overflow-y-auto">
          <SheetHeader className="pb-2">
            {/* Song info header */}
            <div className="flex items-center gap-4 p-2">
              <img
                src={albumArt}
                alt={song.title}
                className="w-16 h-16 rounded-xl object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = PLACEHOLDER_IMAGE;
                }}
              />
              <div className="flex-1 min-w-0 text-left">
                <h3 className="font-semibold text-lg truncate">{song.title}</h3>
                <p className="text-sm text-muted-foreground truncate">{song.artist}</p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleLike}
                disabled={isLiking}
                className={cn(
                  "rounded-full",
                  isLiked && "text-primary"
                )}
              >
                <Heart className={cn("w-6 h-6", isLiked && "fill-current")} />
              </Button>
            </div>
          </SheetHeader>

          {/* Quick actions row */}
          <div className="flex justify-around py-4 border-b border-border/50">
            <button
              onClick={handlePlayNext}
              className="flex flex-col items-center gap-2 p-2"
            >
              <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center">
                <Play className="w-5 h-5" />
              </div>
              <span className="text-xs">Play next</span>
            </button>
            <button
              onClick={() => {
                setShowPlaylistModal(true);
              }}
              className="flex flex-col items-center gap-2 p-2"
            >
              <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center">
                <ListPlus className="w-5 h-5" />
              </div>
              <span className="text-xs">Save to</span>
            </button>
            <button
              onClick={handleShare}
              className="flex flex-col items-center gap-2 p-2"
            >
              <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center">
                <Share2 className="w-5 h-5" />
              </div>
              <span className="text-xs">Share</span>
            </button>
          </div>

          {/* Options list */}
          <div className="py-2 space-y-1">
            <OptionItem
              icon={<Radio className="w-5 h-5" />}
              label="Start mix"
              onClick={handleStartRadio}
            />
            <OptionItem
              icon={<ListEnd className="w-5 h-5" />}
              label="Add to queue"
              onClick={handleAddToQueue}
            />
            <OptionItem
              icon={<Download className="w-5 h-5" />}
              label="Download"
              onClick={() => {
                toast.info('Downloads coming soon');
                onClose();
              }}
              disabled
            />
            <OptionItem
              icon={<Moon className="w-5 h-5" />}
              label="Sleep timer"
              onClick={() => setShowSleepTimer(true)}
            />
            <OptionItem
              icon={<Disc className="w-5 h-5" />}
              label="Go to album"
              onClick={handleGoToAlbum}
            />
            <OptionItem
              icon={<User className="w-5 h-5" />}
              label="Go to artist"
              onClick={handleGoToArtist}
            />
            <OptionItem
              icon={<Ban className="w-5 h-5" />}
              label="Not interested"
              onClick={handleDontRecommend}
              destructive
            />
          </div>
        </SheetContent>
      </Sheet>

      <AddToPlaylistModal
        isOpen={showPlaylistModal}
        onClose={() => setShowPlaylistModal(false)}
        song={song}
      />

      <SleepTimerModal
        isOpen={showSleepTimer}
        onClose={() => setShowSleepTimer(false)}
        sleepTimerEnd={sleepTimerEnd}
        onSetTimer={setSleepTimer}
      />
    </>
  );
}
