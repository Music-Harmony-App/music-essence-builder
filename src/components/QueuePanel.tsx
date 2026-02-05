import { useState, useRef, useCallback } from 'react';
import { X, GripVertical, Play, Trash2, ListMusic, Save, Loader2 } from 'lucide-react';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';
import { Button } from '@/components/ui/button';
import { usePlayer, Song } from '@/context/PlayerContext';
import { useCreatePlaylist, useAddSongToPlaylist } from '@/hooks/usePlaylists';
import { useEnsureSongExists } from '@/hooks/useEnsureSongExists';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

// Swipe gesture hook for individual queue items
function useSwipeToRemove(onRemove: () => void) {
  const [translateX, setTranslateX] = useState(0);
  const [isSwiping, setIsSwiping] = useState(false);
  const startX = useRef(0);
  const startY = useRef(0);
  const currentX = useRef(0);
  const isHorizontalSwipe = useRef<boolean | null>(null);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    startX.current = e.touches[0].clientX;
    startY.current = e.touches[0].clientY;
    currentX.current = e.touches[0].clientX;
    isHorizontalSwipe.current = null;
    setIsSwiping(true);
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!isSwiping) return;
    
    const diffX = e.touches[0].clientX - startX.current;
    const diffY = e.touches[0].clientY - startY.current;
    
    // Determine swipe direction on first significant move
    if (isHorizontalSwipe.current === null && (Math.abs(diffX) > 10 || Math.abs(diffY) > 10)) {
      isHorizontalSwipe.current = Math.abs(diffX) > Math.abs(diffY);
    }
    
    // Only handle horizontal swipes (left direction only)
    if (isHorizontalSwipe.current && diffX < 0) {
      currentX.current = e.touches[0].clientX;
      setTranslateX(Math.max(diffX, -120)); // Max swipe distance
    }
  }, [isSwiping]);

  const handleTouchEnd = useCallback(() => {
    if (!isSwiping) return;
    
    const swipeDistance = startX.current - currentX.current;
    
    // If swiped more than 80px, trigger remove
    if (swipeDistance > 80) {
      setTranslateX(-120);
      setTimeout(() => {
        onRemove();
        setTranslateX(0);
      }, 200);
    } else {
      setTranslateX(0);
    }
    
    setIsSwiping(false);
    isHorizontalSwipe.current = null;
  }, [isSwiping, onRemove]);

  return {
    translateX,
    isSwiping,
    handlers: {
      onTouchStart: handleTouchStart,
      onTouchMove: handleTouchMove,
      onTouchEnd: handleTouchEnd,
    },
  };
}

// Queue item component with swipe support
interface QueueItemProps {
  song: Song;
  index: number;
  currentIndex: number;
  draggedIndex: number | null;
  dragOverIndex: number | null;
  onDragStart: (e: React.DragEvent, index: number) => void;
  onDragOver: (e: React.DragEvent, index: number) => void;
  onDragEnd: () => void;
  onDrop: (e: React.DragEvent, index: number) => void;
  onRemove: (song: Song) => void;
  onPlay: (index: number) => void;
  formatDuration: (duration: string) => string;
}

function QueueItem({
  song,
  index,
  currentIndex,
  draggedIndex,
  dragOverIndex,
  onDragStart,
  onDragOver,
  onDragEnd,
  onDrop,
  onRemove,
  onPlay,
  formatDuration,
}: QueueItemProps) {
  const { translateX, handlers } = useSwipeToRemove(() => onRemove(song));
  
  return (
    <div className="relative overflow-hidden rounded-lg">
      {/* Delete background revealed on swipe */}
      <div 
        className="absolute inset-y-0 right-0 flex items-center justify-end bg-destructive px-4"
        style={{ width: '120px' }}
      >
        <Trash2 className="w-5 h-5 text-destructive-foreground" />
      </div>
      
      {/* Main item content */}
      <div
        draggable
        onDragStart={(e) => onDragStart(e, index)}
        onDragOver={(e) => onDragOver(e, index)}
        onDragEnd={onDragEnd}
        onDrop={(e) => onDrop(e, index)}
        {...handlers}
        style={{ 
          transform: `translateX(${translateX}px)`,
          transition: translateX === 0 ? 'transform 0.2s ease-out' : 'none',
        }}
        className={cn(
          "flex items-center gap-3 p-2 rounded-lg transition-all cursor-grab active:cursor-grabbing bg-background",
          "hover:bg-muted/50",
          draggedIndex === index && "opacity-50 scale-95",
          dragOverIndex === index && draggedIndex !== index && "border-t-2 border-primary"
        )}
      >
        {/* Drag handle */}
        <div className="flex-shrink-0 touch-none">
          <GripVertical className="w-5 h-5 text-muted-foreground" />
        </div>

        {/* Song number */}
        <span className="w-6 text-center text-sm text-muted-foreground">
          {index + 1}
        </span>

        {/* Album art */}
        <div 
          className="relative w-10 h-10 flex-shrink-0 group cursor-pointer"
          onClick={() => onPlay(index)}
        >
          <img
            src={song.albumArt || PLACEHOLDER_IMAGE}
            alt={song.title}
            className="w-full h-full rounded object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).src = PLACEHOLDER_IMAGE;
            }}
          />
          <div className="absolute inset-0 bg-black/40 rounded flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
            <Play className="w-4 h-4 text-white" fill="white" />
          </div>
        </div>

        {/* Song info */}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-foreground truncate">{song.title}</p>
          <p className="text-xs text-muted-foreground truncate">{song.artist}</p>
        </div>

        {/* Duration */}
        <span className="text-xs text-muted-foreground">{formatDuration(song.duration)}</span>

        {/* Remove button (desktop) */}
        <button
          onClick={() => onRemove(song)}
          className="flex-shrink-0 p-1.5 rounded-full hover:bg-destructive/10 transition-colors hidden sm:block"
          title="Remove from queue"
        >
          <X className="w-4 h-4 text-muted-foreground hover:text-destructive" />
        </button>
      </div>
    </div>
  );
}

 const PLACEHOLDER_IMAGE = 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=100&h=100&fit=crop';
 
 interface QueuePanelProps {
   isOpen: boolean;
   onClose: () => void;
 }
 
 export function QueuePanel({ isOpen, onClose }: QueuePanelProps) {
   const { 
     queue, 
     currentSong, 
     removeFromQueue, 
     clearQueue, 
     moveInQueue, 
     playFromQueue,
     isPlaying 
   } = usePlayer();
  const { user } = useAuth();
  const createPlaylist = useCreatePlaylist();
  const addSongToPlaylist = useAddSongToPlaylist();
  const ensureSongExists = useEnsureSongExists();
   
   const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
   const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
   const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [showSavePlaylist, setShowSavePlaylist] = useState(false);
  const [playlistName, setPlaylistName] = useState('');
  const [isSavingPlaylist, setIsSavingPlaylist] = useState(false);
   const dragNodeRef = useRef<HTMLDivElement | null>(null);
 
   const currentIndex = currentSong ? queue.findIndex(s => s.id === currentSong.id) : -1;
   const upNextQueue = currentIndex >= 0 ? queue.slice(currentIndex + 1) : queue;
 
   const handleDragStart = useCallback((e: React.DragEvent, index: number) => {
     setDraggedIndex(index);
     e.dataTransfer.effectAllowed = 'move';
     e.dataTransfer.setData('text/plain', index.toString());
     
     // Create drag image
     if (dragNodeRef.current) {
       e.dataTransfer.setDragImage(dragNodeRef.current, 20, 20);
     }
   }, []);
 
   const handleDragOver = useCallback((e: React.DragEvent, index: number) => {
     e.preventDefault();
     e.dataTransfer.dropEffect = 'move';
     setDragOverIndex(index);
   }, []);
 
   const handleDragEnd = useCallback(() => {
     setDraggedIndex(null);
     setDragOverIndex(null);
   }, []);
 
   const handleDrop = useCallback((e: React.DragEvent, dropIndex: number) => {
     e.preventDefault();
     const dragIndex = parseInt(e.dataTransfer.getData('text/plain'), 10);
     
     if (dragIndex !== dropIndex && !isNaN(dragIndex)) {
       // Convert relative index (in upNextQueue) to absolute index (in full queue)
       const absoluteDragIndex = currentIndex + 1 + dragIndex;
       const absoluteDropIndex = currentIndex + 1 + dropIndex;
       moveInQueue(absoluteDragIndex, absoluteDropIndex);
     }
     
     setDraggedIndex(null);
     setDragOverIndex(null);
   }, [currentIndex, moveInQueue]);
 
   const handleRemove = useCallback((song: Song) => {
     removeFromQueue(song.id);
     toast.success(`Removed "${song.title}" from queue`);
   }, [removeFromQueue]);
 
   const handleClearQueue = useCallback(() => {
     clearQueue();
     setShowClearConfirm(false);
     toast.success('Queue cleared');
   }, [clearQueue]);
 
   const handlePlaySong = useCallback((index: number) => {
     // Convert relative index to absolute queue index
     const absoluteIndex = currentIndex + 1 + index;
     playFromQueue(absoluteIndex);
   }, [currentIndex, playFromQueue]);
 
  const handleSaveAsPlaylist = useCallback(async () => {
    if (!user) {
      toast.error('Please sign in to save playlists');
      return;
    }
    
    if (!playlistName.trim()) {
      toast.error('Please enter a playlist name');
      return;
    }
    
    if (queue.length === 0) {
      toast.error('Queue is empty');
      return;
    }
    
    setIsSavingPlaylist(true);
    
    try {
      // Create the playlist
      const newPlaylist = await createPlaylist.mutateAsync({
        name: playlistName.trim(),
        description: `Created from queue with ${queue.length} songs`,
        isPublic: false,
      });
      
      // Add all songs to the playlist
      for (const song of queue) {
        // Ensure song exists in database (for YouTube songs)
        const dbSongId = await ensureSongExists.mutateAsync({
          id: song.id,
          title: song.title,
          artist: song.artist,
          album: song.album || '',
          albumArt: song.albumArt,
          duration: song.duration,
          audioUrl: song.audioUrl,
          youtubeId: song.id.startsWith('yt-') ? song.id.replace('yt-', '') : undefined,
        });
        
        if (dbSongId) {
          await addSongToPlaylist.mutateAsync({
            playlistId: newPlaylist.id,
            songId: dbSongId,
          });
        }
      }
      
      toast.success(`Playlist "${playlistName}" created with ${queue.length} songs`);
      setShowSavePlaylist(false);
      setPlaylistName('');
    } catch (error) {
      console.error('Failed to save playlist:', error);
      toast.error('Failed to save playlist');
    } finally {
      setIsSavingPlaylist(false);
    }
  }, [user, playlistName, queue, createPlaylist, addSongToPlaylist, ensureSongExists]);
 
   const formatDuration = (duration: string) => {
     return duration || '0:00';
   };
 
   return (
     <>
       <Drawer open={isOpen} onOpenChange={(open) => !open && onClose()}>
         <DrawerContent className="max-h-[85vh] bg-background">
           <DrawerHeader className="border-b border-border pb-4">
             <div className="flex items-center justify-between">
               <DrawerTitle className="flex items-center gap-2">
                 <ListMusic className="w-5 h-5" />
                 Queue
                 {upNextQueue.length > 0 && (
                   <span className="text-sm text-muted-foreground font-normal">
                     ({upNextQueue.length} songs)
                   </span>
                 )}
               </DrawerTitle>
               <div className="flex items-center gap-2">
                 {queue.length > 0 && (
                   <Button 
                     variant="ghost" 
                     size="sm"
                     onClick={() => setShowClearConfirm(true)}
                     className="text-destructive hover:text-destructive"
                   >
                     <Trash2 className="w-4 h-4 mr-1" />
                     Clear
                   </Button>
                 )}
               </div>
             </div>
           </DrawerHeader>
 
           <div className="overflow-y-auto flex-1 px-4 pb-4">
             {/* Now Playing */}
             {currentSong && (
               <div className="py-4">
                 <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">
                   Now Playing
                 </p>
                 <div className="flex items-center gap-3 p-3 rounded-xl bg-primary/10 border border-primary/20">
                   <div className="relative w-12 h-12 flex-shrink-0">
                     <img
                       src={currentSong.albumArt || PLACEHOLDER_IMAGE}
                       alt={currentSong.title}
                       className="w-full h-full rounded-lg object-cover"
                       onError={(e) => {
                         (e.target as HTMLImageElement).src = PLACEHOLDER_IMAGE;
                       }}
                     />
                     {isPlaying && (
                       <div className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-lg">
                         <div className="flex gap-0.5">
                           <span className="w-1 h-3 bg-primary rounded-full animate-pulse" style={{ animationDelay: '0ms' }} />
                           <span className="w-1 h-4 bg-primary rounded-full animate-pulse" style={{ animationDelay: '150ms' }} />
                           <span className="w-1 h-2 bg-primary rounded-full animate-pulse" style={{ animationDelay: '300ms' }} />
                         </div>
                       </div>
                     )}
                   </div>
                   <div className="flex-1 min-w-0">
                     <p className="font-medium text-foreground truncate">{currentSong.title}</p>
                     <p className="text-sm text-muted-foreground truncate">{currentSong.artist}</p>
                   </div>
                   <span className="text-sm text-muted-foreground">{formatDuration(currentSong.duration)}</span>
                 </div>
               </div>
             )}
 
             {/* Up Next */}
             {upNextQueue.length > 0 ? (
               <div className="py-2">
                 <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">
                   Next in Queue
                 </p>
                  <div className="space-y-2">
                   {upNextQueue.map((song, index) => (
                      <QueueItem
                       key={song.id}
                        song={song}
                        index={index}
                        currentIndex={currentIndex}
                        draggedIndex={draggedIndex}
                        dragOverIndex={dragOverIndex}
                        onDragStart={handleDragStart}
                        onDragOver={handleDragOver}
                        onDragEnd={handleDragEnd}
                        onDrop={handleDrop}
                        onRemove={handleRemove}
                        onPlay={handlePlaySong}
                        formatDuration={formatDuration}
                      />
                   ))}
                 </div>
               </div>
             ) : (
               <div className="py-12 text-center">
                 <ListMusic className="w-12 h-12 mx-auto text-muted-foreground/50 mb-3" />
                 <p className="text-muted-foreground">Your queue is empty</p>
                 <p className="text-sm text-muted-foreground/70 mt-1">
                   Add songs to see them here
                 </p>
               </div>
             )}
           </div>
 
           {/* Footer actions */}
           {queue.length > 1 && (
             <div className="border-t border-border p-4 flex gap-3">
               <Button 
                 variant="outline" 
                 className="flex-1"
                  onClick={() => setShowSavePlaylist(true)}
               >
                 <Save className="w-4 h-4 mr-2" />
                 Save as Playlist
               </Button>
             </div>
           )}
         </DrawerContent>
       </Drawer>
 
       {/* Clear confirmation dialog */}
       <AlertDialog open={showClearConfirm} onOpenChange={setShowClearConfirm}>
         <AlertDialogContent>
           <AlertDialogHeader>
             <AlertDialogTitle>Clear Queue?</AlertDialogTitle>
             <AlertDialogDescription>
               This will remove all {queue.length} songs from your queue. This action cannot be undone.
             </AlertDialogDescription>
           </AlertDialogHeader>
           <AlertDialogFooter>
             <AlertDialogCancel>Cancel</AlertDialogCancel>
             <AlertDialogAction onClick={handleClearQueue} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
               Clear Queue
             </AlertDialogAction>
           </AlertDialogFooter>
         </AlertDialogContent>
       </AlertDialog>
 
        {/* Save as Playlist dialog */}
        <AlertDialog open={showSavePlaylist} onOpenChange={setShowSavePlaylist}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Save Queue as Playlist</AlertDialogTitle>
              <AlertDialogDescription>
                Create a new playlist with all {queue.length} songs from your current queue.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="py-4">
              <input
                type="text"
                placeholder="Playlist name"
                value={playlistName}
                onChange={(e) => setPlaylistName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                autoFocus
              />
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isSavingPlaylist}>Cancel</AlertDialogCancel>
              <Button 
                onClick={handleSaveAsPlaylist} 
                disabled={isSavingPlaylist || !playlistName.trim()}
              >
                {isSavingPlaylist ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  'Save Playlist'
                )}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

       {/* Hidden drag image element */}
       <div ref={dragNodeRef} className="fixed -left-[9999px]">
         <div className="w-10 h-10 bg-primary rounded-lg" />
       </div>
     </>
   );
 }