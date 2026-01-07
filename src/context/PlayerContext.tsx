import React, { createContext, useContext, useState, useRef, useEffect, ReactNode, useCallback } from 'react';
import { FormattedSong } from '@/services/jamendoApi';

export interface Song {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: string;
  durationSeconds?: number;
  albumArt: string;
  audioUrl?: string;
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
  queue: Song[];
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
  clearQueue: () => void;
  setQueue: (songs: Song[]) => void;
}

const PlayerContext = createContext<PlayerContextType | undefined>(undefined);

export function PlayerProvider({ children }: { children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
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
  const [queue, setQueueState] = useState<Song[]>([]);

  // Initialize audio element
  useEffect(() => {
    audioRef.current = new Audio();
    audioRef.current.volume = volume / 100;

    const audio = audioRef.current;

    const handleTimeUpdate = () => {
      if (audio.duration) {
        setCurrentTime(audio.currentTime);
        setProgressState((audio.currentTime / audio.duration) * 100);
      }
    };

    const handleLoadedMetadata = () => {
      setDuration(audio.duration);
      setIsLoading(false);
    };

    const handleEnded = () => {
      if (repeatMode === 'one') {
        audio.currentTime = 0;
        audio.play();
      } else {
        nextSongInternal();
      }
    };

    const handleError = (e: Event) => {
      console.error('Audio error:', e);
      setIsLoading(false);
      setIsPlaying(false);
    };

    const handleWaiting = () => setIsLoading(true);
    const handleCanPlay = () => setIsLoading(false);

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);
    audio.addEventListener('waiting', handleWaiting);
    audio.addEventListener('canplay', handleCanPlay);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
      audio.removeEventListener('waiting', handleWaiting);
      audio.removeEventListener('canplay', handleCanPlay);
      audio.pause();
    };
  }, []);

  // Update audio when song changes
  useEffect(() => {
    if (currentSong?.audioUrl && audioRef.current) {
      setIsLoading(true);
      audioRef.current.src = currentSong.audioUrl;
      audioRef.current.load();
      
      if (isPlaying) {
        audioRef.current.play().catch(console.error);
      }
    }
  }, [currentSong?.audioUrl]);

  // Handle play/pause state changes
  useEffect(() => {
    if (audioRef.current && currentSong?.audioUrl) {
      if (isPlaying) {
        audioRef.current.play().catch(console.error);
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying]);

  // Handle volume changes
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume / 100;
    }
  }, [volume]);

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

  const play = () => setIsPlaying(true);
  const pause = () => setIsPlaying(false);
  const togglePlay = () => setIsPlaying(prev => !prev);

  const nextSong = () => nextSongInternal();

  const prevSong = () => {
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
  };

  const setProgress = (progress: number) => {
    if (audioRef.current && duration) {
      const time = (progress / 100) * duration;
      audioRef.current.currentTime = time;
      setProgressState(progress);
      setCurrentTime(time);
    }
  };

  const seek = (time: number) => {
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      setCurrentTime(time);
      if (duration) {
        setProgressState((time / duration) * 100);
      }
    }
  };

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

  const playSong = (song: Song) => {
    setCurrentSong(song);
    setProgressState(0);
    setCurrentTime(0);
    setIsPlaying(true);
    
    // Add to queue if not already present
    if (!queue.find(s => s.id === song.id)) {
      setQueueState(prev => [...prev, song]);
    }
  };

  const playFromJamendo = (song: FormattedSong) => {
    const formattedSong: Song = {
      id: song.id,
      title: song.title,
      artist: song.artist,
      album: song.album,
      duration: song.duration,
      durationSeconds: song.durationSeconds,
      albumArt: song.albumArt,
      audioUrl: song.audioUrl,
    };
    playSong(formattedSong);
  };

  const addToQueue = (song: Song) => {
    if (!queue.find(s => s.id === song.id)) {
      setQueueState(prev => [...prev, song]);
    }
  };

  const clearQueue = () => {
    setQueueState([]);
  };

  const setQueue = (songs: Song[]) => {
    setQueueState(songs);
  };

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
        queue,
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
        clearQueue,
        setQueue,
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
