import React, { createContext, useContext, useState, ReactNode } from 'react';
import { Song, currentSong as defaultSong, featuredSongs } from '@/data/mockData';

interface PlayerContextType {
  currentSong: Song;
  isPlaying: boolean;
  progress: number;
  volume: number;
  isShuffled: boolean;
  repeatMode: 'off' | 'all' | 'one';
  isPlayerExpanded: boolean;
  queue: Song[];
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  nextSong: () => void;
  prevSong: () => void;
  setProgress: (progress: number) => void;
  setVolume: (volume: number) => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  expandPlayer: () => void;
  minimizePlayer: () => void;
  playSong: (song: Song) => void;
}

const PlayerContext = createContext<PlayerContextType | undefined>(undefined);

export function PlayerProvider({ children }: { children: ReactNode }) {
  const [currentSong, setCurrentSong] = useState<Song>(defaultSong);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [volume, setVolume] = useState(80);
  const [isShuffled, setIsShuffled] = useState(false);
  const [repeatMode, setRepeatMode] = useState<'off' | 'all' | 'one'>('off');
  const [isPlayerExpanded, setIsPlayerExpanded] = useState(false);
  const [queue] = useState<Song[]>(featuredSongs);

  const play = () => setIsPlaying(true);
  const pause = () => setIsPlaying(false);
  const togglePlay = () => setIsPlaying(!isPlaying);

  const nextSong = () => {
    const currentIndex = queue.findIndex(s => s.id === currentSong.id);
    const nextIndex = (currentIndex + 1) % queue.length;
    setCurrentSong(queue[nextIndex]);
    setProgress(0);
  };

  const prevSong = () => {
    const currentIndex = queue.findIndex(s => s.id === currentSong.id);
    const prevIndex = currentIndex <= 0 ? queue.length - 1 : currentIndex - 1;
    setCurrentSong(queue[prevIndex]);
    setProgress(0);
  };

  const toggleShuffle = () => setIsShuffled(!isShuffled);
  
  const cycleRepeat = () => {
    const modes: ('off' | 'all' | 'one')[] = ['off', 'all', 'one'];
    const currentIndex = modes.indexOf(repeatMode);
    setRepeatMode(modes[(currentIndex + 1) % modes.length]);
  };

  const expandPlayer = () => setIsPlayerExpanded(true);
  const minimizePlayer = () => setIsPlayerExpanded(false);

  const playSong = (song: Song) => {
    setCurrentSong(song);
    setProgress(0);
    setIsPlaying(true);
  };

  return (
    <PlayerContext.Provider
      value={{
        currentSong,
        isPlaying,
        progress,
        volume,
        isShuffled,
        repeatMode,
        isPlayerExpanded,
        queue,
        play,
        pause,
        togglePlay,
        nextSong,
        prevSong,
        setProgress,
        setVolume,
        toggleShuffle,
        cycleRepeat,
        expandPlayer,
        minimizePlayer,
        playSong,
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
