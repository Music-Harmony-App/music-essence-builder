import React, { createContext, useContext, useState, useRef, useEffect, ReactNode, useCallback } from 'react';
import { FormattedSong } from '@/services/youtubeApi';

export interface Song {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: string;
  durationSeconds?: number;
  albumArt: string;
  audioUrl?: string;
  youtubeId?: string;
  plays?: string;
}

interface PlayerContextType {
  currentSong: Song | null;
  isPlaying: boolean;
  progress: number;
  currentTime: number;
  duration: number;
  volume: number;
  isShuffled: boolean;
  repeatMode: 'off' | 'all' | 'one';
  isPlayerExpanded: boolean;
  isLoading: boolean;
  isVideoMode: boolean;
  playerError: string | null;
  queue: Song[];
  sleepTimerEnd: number | null;
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  nextSong: () => void;
  prevSong: () => void;
  setProgress: (progress: number) => void;
  seek: (time: number) => void;
  setVolume: (volume: number) => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  expandPlayer: () => void;
  minimizePlayer: () => void;
  playSong: (song: Song) => void;
  playFromJamendo: (song: FormattedSong) => void;
  addToQueue: (song: Song) => void;
  removeFromQueue: (songId: string) => void;
  clearQueue: () => void;
  setQueue: (songs: Song[]) => void;
   moveInQueue: (fromIndex: number, toIndex: number) => void;
   playFromQueue: (index: number) => void;
  toggleVideoMode: () => void;
  clearError: () => void;
  setSleepTimer: (minutes: number | null) => void;
}

const PlayerContext = createContext<PlayerContextType | undefined>(undefined);

// YouTube IFrame API loader
let ytApiLoaded = false;
let ytApiLoadPromise: Promise<void> | null = null;

function loadYouTubeAPI(): Promise<void> {
  if (ytApiLoaded) return Promise.resolve();
  if (ytApiLoadPromise) return ytApiLoadPromise;

  ytApiLoadPromise = new Promise((resolve) => {
    if (window.YT && window.YT.Player) {
      ytApiLoaded = true;
      resolve();
      return;
    }

    window.onYouTubeIframeAPIReady = () => {
      ytApiLoaded = true;
      resolve();
    };

    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    const firstScriptTag = document.getElementsByTagName('script')[0];
    firstScriptTag.parentNode?.insertBefore(tag, firstScriptTag);
  });

  return ytApiLoadPromise;
}

export function PlayerProvider({ children }: { children: ReactNode }) {
  const playerRef = useRef<YT.Player | null>(null);
  const playerContainerRef = useRef<HTMLDivElement | null>(null);
  const timeUpdateIntervalRef = useRef<number | null>(null);
  
  const [currentSong, setCurrentSong] = useState<Song | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgressState] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(80);
  const [isShuffled, setIsShuffled] = useState(false);
  const [repeatMode, setRepeatMode] = useState<'off' | 'all' | 'one'>('off');
  const [isPlayerExpanded, setIsPlayerExpanded] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isVideoMode, setIsVideoMode] = useState(false);
  const [playerError, setPlayerError] = useState<string | null>(null);
  const [queue, setQueueState] = useState<Song[]>([]);
  const [isPlayerReady, setIsPlayerReady] = useState(false);
  const [sleepTimerEnd, setSleepTimerEnd] = useState<number | null>(null);
  const sleepTimerRef = useRef<number | null>(null);

  // Sleep timer effect
  useEffect(() => {
    if (!sleepTimerEnd) return;

    const checkTimer = () => {
      if (Date.now() >= sleepTimerEnd) {
        // Fade out and pause
        if (playerRef.current && isPlayerReady) {
          const fadeSteps = 10;
          let currentStep = 0;
          const originalVolume = volume;
          
          const fadeInterval = setInterval(() => {
            currentStep++;
            const newVolume = originalVolume * (1 - currentStep / fadeSteps);
            playerRef.current?.setVolume(Math.max(0, newVolume));
            
            if (currentStep >= fadeSteps) {
              clearInterval(fadeInterval);
              playerRef.current?.pauseVideo();
              playerRef.current?.setVolume(originalVolume);
              setSleepTimerEnd(null);
            }
          }, 200);
        } else {
          setSleepTimerEnd(null);
        }
      }
    };

    sleepTimerRef.current = window.setInterval(checkTimer, 1000);
    return () => {
      if (sleepTimerRef.current) {
        clearInterval(sleepTimerRef.current);
      }
    };
  }, [sleepTimerEnd, volume, isPlayerReady]);

  // Extract YouTube ID from song
  const getYouTubeId = useCallback((song: Song | null): string | null => {
    if (!song) return null;
    if (song.youtubeId) return song.youtubeId;
    if (song.id.startsWith('yt-')) return song.id.replace('yt-', '');
    return null;
  }, []);

  // Initialize YouTube Player
  useEffect(() => {
    const initPlayer = async () => {
      await loadYouTubeAPI();
      
      // Create container for YouTube player
      if (!playerContainerRef.current) {
        const container = document.createElement('div');
        container.id = 'youtube-player-container';
        container.style.cssText = 'position: fixed; bottom: -9999px; left: -9999px; width: 1px; height: 1px; overflow: hidden;';
        document.body.appendChild(container);
        
        const playerDiv = document.createElement('div');
        playerDiv.id = 'youtube-player';
        container.appendChild(playerDiv);
        playerContainerRef.current = container;
      }

      // Create player
      playerRef.current = new window.YT.Player('youtube-player', {
        height: '1',
        width: '1',
        playerVars: {
          autoplay: 0,
          controls: 0,
          disablekb: 1,
          enablejsapi: 1,
          fs: 0,
          iv_load_policy: 3,
          modestbranding: 1,
          playsinline: 1,
          rel: 0,
        },
        events: {
          onReady: () => {
            setIsPlayerReady(true);
            if (playerRef.current) {
              playerRef.current.setVolume(volume);
            }
          },
          onStateChange: handleStateChange,
          onError: handleError,
        },
      });
    };

    initPlayer();

    return () => {
      if (timeUpdateIntervalRef.current) {
        clearInterval(timeUpdateIntervalRef.current);
      }
      if (playerRef.current) {
        playerRef.current.destroy();
      }
      if (playerContainerRef.current) {
        playerContainerRef.current.remove();
      }
    };
  }, []);

  // Handle YouTube player state changes
  const handleStateChange = useCallback((event: YT.OnStateChangeEvent) => {
    const state = event.data;
    
    switch (state) {
      case YT.PlayerState.PLAYING:
        setIsPlaying(true);
        setIsLoading(false);
        startTimeUpdates();
        break;
      case YT.PlayerState.PAUSED:
        setIsPlaying(false);
        stopTimeUpdates();
        break;
      case YT.PlayerState.BUFFERING:
        setIsLoading(true);
        break;
      case YT.PlayerState.ENDED:
        stopTimeUpdates();
        if (repeatMode === 'one') {
          playerRef.current?.seekTo(0, true);
          playerRef.current?.playVideo();
        } else {
          nextSongInternal();
        }
        break;
      case YT.PlayerState.CUED:
        setIsLoading(false);
        const dur = playerRef.current?.getDuration() || 0;
        setDuration(dur);
        break;
    }
  }, [repeatMode]);

  // Handle YouTube player errors
  const handleError = useCallback((event: YT.OnErrorEvent) => {
    console.error('YouTube Player error:', event.data);
    setIsLoading(false);
    setIsPlaying(false);
    
    const errorMessages: Record<number, string> = {
      2: 'Invalid video ID',
      5: 'This content cannot be played in an embedded player',
      100: 'This video is not available',
      101: 'This video is restricted from embedded playback',
      150: 'This video is restricted from embedded playback',
    };
    
    setPlayerError(errorMessages[event.data] || 'An error occurred during playback');
  }, []);

  // Time update interval
  const startTimeUpdates = useCallback(() => {
    if (timeUpdateIntervalRef.current) {
      clearInterval(timeUpdateIntervalRef.current);
    }
    
    timeUpdateIntervalRef.current = window.setInterval(() => {
      if (playerRef.current) {
        const current = playerRef.current.getCurrentTime() || 0;
        const total = playerRef.current.getDuration() || 0;
        
        setCurrentTime(current);
        setDuration(total);
        if (total > 0) {
          setProgressState((current / total) * 100);
        }
      }
    }, 250);
  }, []);

  const stopTimeUpdates = useCallback(() => {
    if (timeUpdateIntervalRef.current) {
      clearInterval(timeUpdateIntervalRef.current);
      timeUpdateIntervalRef.current = null;
    }
  }, []);

  // Load and play video when song changes
  useEffect(() => {
    if (!isPlayerReady || !currentSong) return;
    
    const youtubeId = getYouTubeId(currentSong);
    if (!youtubeId) {
      setPlayerError('No YouTube ID available for this track');
      return;
    }
    
    setIsLoading(true);
    setPlayerError(null);
    
    if (playerRef.current) {
      playerRef.current.loadVideoById(youtubeId);
    }
  }, [currentSong, isPlayerReady, getYouTubeId]);

  // Handle volume changes
  useEffect(() => {
    if (playerRef.current && isPlayerReady) {
      playerRef.current.setVolume(volume);
    }
  }, [volume, isPlayerReady]);

  const nextSongInternal = useCallback(() => {
    if (queue.length === 0) return;
    
    const currentIndex = queue.findIndex(s => s.id === currentSong?.id);
    let nextIndex: number;
    
    if (isShuffled) {
      nextIndex = Math.floor(Math.random() * queue.length);
    } else if (repeatMode === 'all' || currentIndex < queue.length - 1) {
      nextIndex = (currentIndex + 1) % queue.length;
    } else {
      setIsPlaying(false);
      return;
    }
    
    setCurrentSong(queue[nextIndex]);
    setProgressState(0);
    setCurrentTime(0);
  }, [queue, currentSong, isShuffled, repeatMode]);

  const play = useCallback(() => {
    if (playerRef.current && isPlayerReady) {
      playerRef.current.playVideo();
    }
  }, [isPlayerReady]);

  const pause = useCallback(() => {
    if (playerRef.current && isPlayerReady) {
      playerRef.current.pauseVideo();
    }
  }, [isPlayerReady]);

  const togglePlay = useCallback(() => {
    if (isPlaying) {
      pause();
    } else {
      play();
    }
  }, [isPlaying, play, pause]);

  const nextSong = () => nextSongInternal();

  const prevSong = useCallback(() => {
    if (queue.length === 0) return;
    
    // If more than 3 seconds into song, restart it
    if (currentTime > 3) {
      seek(0);
      return;
    }
    
    const currentIndex = queue.findIndex(s => s.id === currentSong?.id);
    const prevIndex = currentIndex <= 0 ? queue.length - 1 : currentIndex - 1;
    setCurrentSong(queue[prevIndex]);
    setProgressState(0);
    setCurrentTime(0);
  }, [queue, currentSong, currentTime]);

  const setProgress = useCallback((progress: number) => {
    if (playerRef.current && duration && isPlayerReady) {
      const time = (progress / 100) * duration;
      playerRef.current.seekTo(time, true);
      setProgressState(progress);
      setCurrentTime(time);
    }
  }, [duration, isPlayerReady]);

  const seek = useCallback((time: number) => {
    if (playerRef.current && isPlayerReady) {
      playerRef.current.seekTo(time, true);
      setCurrentTime(time);
      if (duration) {
        setProgressState((time / duration) * 100);
      }
    }
  }, [duration, isPlayerReady]);

  const setVolume = (newVolume: number) => {
    setVolumeState(newVolume);
  };

  const toggleShuffle = () => setIsShuffled(prev => !prev);
  
  const cycleRepeat = () => {
    const modes: ('off' | 'all' | 'one')[] = ['off', 'all', 'one'];
    const currentIndex = modes.indexOf(repeatMode);
    setRepeatMode(modes[(currentIndex + 1) % modes.length]);
  };

  const expandPlayer = () => setIsPlayerExpanded(true);
  const minimizePlayer = () => setIsPlayerExpanded(false);

  const playSong = useCallback((song: Song) => {
    setCurrentSong(song);
    setProgressState(0);
    setCurrentTime(0);
    setPlayerError(null);
    
    // Add to queue if not already present
    if (!queue.find(s => s.id === song.id)) {
      setQueueState(prev => [...prev, song]);
    }
  }, [queue]);

  const playFromJamendo = useCallback((song: FormattedSong) => {
    const formattedSong: Song = {
      id: song.id,
      title: song.title,
      artist: song.artist,
      album: song.album,
      duration: song.duration,
      durationSeconds: song.durationSeconds,
      albumArt: song.albumArt,
      audioUrl: song.audioUrl,
      youtubeId: song.youtubeId,
    };
    playSong(formattedSong);
  }, [playSong]);

  const addToQueue = useCallback((song: Song) => {
    if (!queue.find(s => s.id === song.id)) {
      setQueueState(prev => [...prev, song]);
    }
  }, [queue]);

  const removeFromQueue = useCallback((songId: string) => {
    setQueueState(prev => prev.filter(s => s.id !== songId));
  }, []);

  const clearQueue = () => {
    setQueueState([]);
  };

  const setQueue = (songs: Song[]) => {
    setQueueState(songs);
  };
 
   const moveInQueue = useCallback((fromIndex: number, toIndex: number) => {
     setQueueState(prev => {
       const newQueue = [...prev];
       const [removed] = newQueue.splice(fromIndex, 1);
       newQueue.splice(toIndex, 0, removed);
       return newQueue;
     });
   }, []);
 
   const playFromQueue = useCallback((index: number) => {
     if (index >= 0 && index < queue.length) {
       setCurrentSong(queue[index]);
       setProgressState(0);
       setCurrentTime(0);
       setPlayerError(null);
     }
   }, [queue]);

  const toggleVideoMode = () => {
    setIsVideoMode(prev => !prev);
  };

  const clearError = () => {
    setPlayerError(null);
  };

  const setSleepTimer = useCallback((minutes: number | null) => {
    if (minutes === null) {
      setSleepTimerEnd(null);
    } else if (minutes === -1) {
      // End of current track - set timer to current track remaining time
      if (duration > 0 && currentTime < duration) {
        const remainingMs = (duration - currentTime) * 1000;
        setSleepTimerEnd(Date.now() + remainingMs);
      }
    } else {
      setSleepTimerEnd(Date.now() + minutes * 60 * 1000);
    }
  }, [duration, currentTime]);

  return (
    <PlayerContext.Provider
      value={{
        currentSong,
        isPlaying,
        progress,
        currentTime,
        duration,
        volume,
        isShuffled,
        repeatMode,
        isPlayerExpanded,
        isLoading,
        isVideoMode,
        playerError,
        queue,
        sleepTimerEnd,
        play,
        pause,
        togglePlay,
        nextSong,
        prevSong,
        setProgress,
        seek,
        setVolume,
        toggleShuffle,
        cycleRepeat,
        expandPlayer,
        minimizePlayer,
        playSong,
        playFromJamendo,
        addToQueue,
        removeFromQueue,
        clearQueue,
        setQueue,
         moveInQueue,
         playFromQueue,
        toggleVideoMode,
        clearError,
        setSleepTimer,
      }}
    >
      {children}
    </PlayerContext.Provider>
  );
}

export function usePlayer() {
  const context = useContext(PlayerContext);
  if (context === undefined) {
    throw new Error('usePlayer must be used within a PlayerProvider');
  }
  return context;
}
