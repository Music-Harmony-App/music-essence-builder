import React, { createContext, useContext, useState, useRef, useEffect, ReactNode, useCallback } from 'react';
import { FormattedSong } from '@/services/jamendoApi';
import { supabase } from '@/integrations/supabase/client';
import { offlineCache } from '@/services/offlineCache';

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
  canToggleVideo: boolean;
  playerError: string | null;
  queue: Song[];
  sleepTimerEnd: number | null;
  activeEngine: 'audio' | 'youtube' | null;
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
  exitVideoMode: () => void;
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

// Helper: ensure a song is persisted in the songs table and return its UUID
async function ensureSongInDB(song: Song): Promise<string | null> {
  try {
    const youtubeId = song.youtubeId || (song.id.startsWith('yt-') ? song.id.replace('yt-', '') : null);
    const jamendoId = song.id.startsWith('jamendo-') ? song.id.replace('jamendo-', '') : null;

    if (youtubeId) {
      const { data: existing } = await supabase.from('songs').select('id').eq('youtube_id', youtubeId).maybeSingle();
      if (existing) return existing.id;
    }

    if (jamendoId) {
      const { data: existing } = await supabase.from('songs').select('id').eq('jamendo_id', jamendoId).maybeSingle();
      if (existing) return existing.id;
    }

    let artistId: string | null = null;
    if (song.artist && song.artist !== 'Unknown Artist') {
      const { data: existingArtist } = await supabase.from('artists').select('id').ilike('name', song.artist).maybeSingle();
      if (existingArtist) artistId = existingArtist.id;
      else {
        const { data: newArtist } = await supabase.from('artists').insert({ name: song.artist }).select('id').single();
        if (newArtist) artistId = newArtist.id;
      }
    }

    let albumId: string | null = null;
    if (song.album && song.album !== 'YouTube Music' && song.album !== 'Single') {
      const query = supabase.from('albums').select('id').eq('title', song.album);
      const { data: existingAlbum } = artistId
        ? await query.eq('artist_id', artistId).maybeSingle()
        : await query.maybeSingle();

      if (existingAlbum) albumId = existingAlbum.id;
      else {
        const { data: newAlbum } = await supabase
          .from('albums')
          .insert({ title: song.album, artist_id: artistId, cover_art_url: song.albumArt || null, jamendo_id: jamendoId })
          .select('id')
          .single();
        if (newAlbum) albumId = newAlbum.id;
      }
    }

    const { data: newSong, error } = await supabase
      .from('songs')
      .insert({
        title: song.title,
        youtube_id: youtubeId,
        jamendo_id: jamendoId,
        artist_id: artistId,
        album_id: albumId,
        audio_url: song.audioUrl || (youtubeId ? `https://www.youtube.com/watch?v=${youtubeId}` : ''),
        album_art_url: song.albumArt,
        duration_seconds: song.durationSeconds || 0,
      })
      .select('id')
      .single();

    if (error) {
      if (error.code === '23505') {
        if (youtubeId) {
          const { data: retryFetch } = await supabase.from('songs').select('id').eq('youtube_id', youtubeId).single();
          return retryFetch?.id || null;
        }
        if (jamendoId) {
          const { data: retryFetch } = await supabase.from('songs').select('id').eq('jamendo_id', jamendoId).single();
          return retryFetch?.id || null;
        }
      }
      console.warn('ensureSongInDB insert error:', error.message);
      return null;
    }

    return newSong?.id || null;
  } catch (err) {
    console.warn('ensureSongInDB error:', err);
    return null;
  }
}

export function PlayerProvider({ children }: { children: ReactNode }) {
  const ytPlayerRef = useRef<YT.Player | null>(null);
  const playerContainerRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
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
  const [isYtReady, setIsYtReady] = useState(false);
  const [sleepTimerEnd, setSleepTimerEnd] = useState<number | null>(null);
  const [activeEngine, setActiveEngine] = useState<'audio' | 'youtube' | null>(null);
  const activeEngineRef = useRef<'audio' | 'youtube' | null>(null);
  const nextSongInternalRef = useRef<() => void>(() => {});
  const sleepTimerRef = useRef<number | null>(null);

  // Create HTML5 Audio element on mount
  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'auto';
    audio.volume = volume / 100;
    audioRef.current = audio;

    const onPlay = () => { setIsPlaying(true); setIsLoading(false); };
    const onPause = () => { setIsPlaying(false); };
    const onTimeUpdate = () => {
      const cur = audio.currentTime;
      const dur = audio.duration || 0;
      setCurrentTime(cur);
      setDuration(dur);
      if (dur > 0) setProgressState((cur / dur) * 100);
    };
    const onLoadedMetadata = () => {
      setDuration(audio.duration || 0);
      setIsLoading(false);
    };
    const onWaiting = () => setIsLoading(true);
    const onCanPlay = () => setIsLoading(false);
    const onEnded = () => {
      if (repeatModeRef.current === 'one') {
        audio.currentTime = 0;
        audio.play().catch(() => {});
      } else {
        nextSongInternalRef.current();
      }
    };
    const onError = () => {
      const song = currentSongRef.current;
      if (song?.audioUrl && audio.src !== song.audioUrl.replace(/\/mp32\/.*/, '/mp32/')) {
        const downloadUrl = `https://prod-1.storage.jamendo.com/download/track/${song.id.replace('jamendo-', '')}/mp32/`;
        console.warn('Audio error, retrying with download URL:', downloadUrl);
        audio.src = downloadUrl;
        audio.play().catch(() => {});
        return;
      }
      setIsLoading(false);
      setIsPlaying(false);
      setPlayerError('Failed to load audio. The track may be unavailable.');
    };

    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('waiting', onWaiting);
    audio.addEventListener('canplay', onCanPlay);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('error', onError);

    return () => {
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('waiting', onWaiting);
      audio.removeEventListener('canplay', onCanPlay);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('error', onError);
      audio.pause();
      audio.src = '';
    };
  }, []);

  const repeatModeRef = useRef(repeatMode);
  const currentSongRef = useRef(currentSong);
  useEffect(() => { repeatModeRef.current = repeatMode; }, [repeatMode]);
  useEffect(() => { currentSongRef.current = currentSong; }, [currentSong]);

  // Sleep timer effect
  useEffect(() => {
    if (!sleepTimerEnd) return;
    const checkTimer = () => {
      if (Date.now() >= sleepTimerEnd) {
        const fadeSteps = 10;
        let currentStep = 0;
        const originalVolume = volume;
        const fadeInterval = setInterval(() => {
          currentStep++;
          const newVol = originalVolume * (1 - currentStep / fadeSteps);
          if (activeEngine === 'audio' && audioRef.current) {
            audioRef.current.volume = Math.max(0, newVol / 100);
          } else if (activeEngine === 'youtube' && ytPlayerRef.current && isYtReady) {
            ytPlayerRef.current.setVolume(Math.max(0, newVol));
          }
          if (currentStep >= fadeSteps) {
            clearInterval(fadeInterval);
            if (activeEngine === 'audio' && audioRef.current) {
              audioRef.current.pause();
              audioRef.current.volume = originalVolume / 100;
            } else if (activeEngine === 'youtube' && ytPlayerRef.current && isYtReady) {
              ytPlayerRef.current.pauseVideo();
              ytPlayerRef.current.setVolume(originalVolume);
            }
            setSleepTimerEnd(null);
          }
        }, 200);
      }
    };
    sleepTimerRef.current = window.setInterval(checkTimer, 1000);
    return () => { if (sleepTimerRef.current) clearInterval(sleepTimerRef.current); };
  }, [sleepTimerEnd, volume, activeEngine, isYtReady]);

  const getEngineType = useCallback((song: Song | null): 'audio' | 'youtube' => {
    if (!song) return 'audio';
    if (song.audioUrl && !song.audioUrl.includes('youtube.com/watch')) return 'audio';
    if (song.youtubeId) return 'youtube';
    if (song.id.startsWith('yt-')) return 'youtube';
    return 'audio';
  }, []);

  const stopCurrentEngine = useCallback(() => {
    if (audioRef.current) audioRef.current.pause();
    if (ytPlayerRef.current && isYtReady) {
      try { ytPlayerRef.current.pauseVideo(); } catch {}
    }
    if (timeUpdateIntervalRef.current) {
      clearInterval(timeUpdateIntervalRef.current);
      timeUpdateIntervalRef.current = null;
    }
  }, [isYtReady]);

  // Initialize YouTube Player
  useEffect(() => {
    const initPlayer = async () => {
      await loadYouTubeAPI();
      if (!playerContainerRef.current) {
        const container = document.createElement('div');
        container.id = 'youtube-player-container';
        container.style.cssText = 'display:none; position:fixed; top:max(72px, env(safe-area-inset-top)); left:50%; transform:translateX(-50%); width:min(100vw, 960px); aspect-ratio:16/9; z-index:150;';
        document.body.appendChild(container);
        const playerDiv = document.createElement('div');
        playerDiv.id = 'youtube-player';
        container.appendChild(playerDiv);
        playerContainerRef.current = container;
      }

      ytPlayerRef.current = new window.YT.Player('youtube-player', {
        height: '1',
        width: '1',
        playerVars: {
          autoplay: 0, controls: 1, disablekb: 0, enablejsapi: 1,
          fs: 1, iv_load_policy: 3, playsinline: 1, rel: 0,
        },
        events: {
          onReady: () => {
            setIsYtReady(true);
            const playerFrame = ytPlayerRef.current?.getIframe();
            if (playerFrame) {
              playerFrame.style.width = '100%';
              playerFrame.style.height = '100%';
            }
            if (ytPlayerRef.current) ytPlayerRef.current.setVolume(volume);
          },
          onStateChange: handleYtStateChange,
          onError: handleYtError,
        },
      });
    };
    initPlayer();
    return () => {
      if (timeUpdateIntervalRef.current) clearInterval(timeUpdateIntervalRef.current);
      if (ytPlayerRef.current) ytPlayerRef.current.destroy();
      if (playerContainerRef.current) playerContainerRef.current.remove();
    };
  }, []);

  useEffect(() => {
    const playerFrame = playerContainerRef.current;
    if (!playerFrame) return;
    const showOfficialPlayer = isVideoMode && activeEngine === 'youtube';
    playerFrame.style.display = showOfficialPlayer ? 'block' : 'none';
  }, [isVideoMode, activeEngine, isYtReady]);

  const handleYtStateChange = useCallback((event: YT.OnStateChangeEvent) => {
    if (activeEngineRef.current !== 'youtube') return;
    switch (event.data) {
      case YT.PlayerState.PLAYING:
        setIsPlaying(true);
        setIsLoading(false);
        startYtTimeUpdates();
        break;
      case YT.PlayerState.PAUSED:
        setIsPlaying(false);
        setIsLoading(false);
        stopYtTimeUpdates();
        break;
      case YT.PlayerState.BUFFERING:
        setIsLoading(true);
        break;
      case YT.PlayerState.ENDED:
        setIsLoading(false);
        stopYtTimeUpdates();
        if (repeatModeRef.current === 'one') {
          ytPlayerRef.current?.seekTo(0, true);
          ytPlayerRef.current?.playVideo();
        } else {
          nextSongInternalRef.current();
        }
        break;
      case YT.PlayerState.CUED:
        setIsLoading(false);
        setDuration(ytPlayerRef.current?.getDuration() || 0);
        break;
    }
  }, []);

  const handleYtError = useCallback((event: YT.OnErrorEvent) => {
    if (activeEngineRef.current !== 'youtube') return;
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

  const startYtTimeUpdates = useCallback(() => {
    if (timeUpdateIntervalRef.current) clearInterval(timeUpdateIntervalRef.current);
    timeUpdateIntervalRef.current = window.setInterval(() => {
      if (ytPlayerRef.current) {
        const cur = ytPlayerRef.current.getCurrentTime() || 0;
        const dur = ytPlayerRef.current.getDuration() || 0;
        setCurrentTime(cur);
        setDuration(dur);
        if (dur > 0) setProgressState((cur / dur) * 100);
      }
    }, 250);
  }, []);

  const stopYtTimeUpdates = useCallback(() => {
    if (timeUpdateIntervalRef.current) {
      clearInterval(timeUpdateIntervalRef.current);
      timeUpdateIntervalRef.current = null;
    }
  }, []);

  // Load and play when song changes
  useEffect(() => {
    if (!currentSong) return;
    
    const engine = getEngineType(currentSong);
    stopCurrentEngine();
    setActiveEngine(engine);
    activeEngineRef.current = engine;
    // Licensed audio is always the default. YouTube-only tracks must keep the
    // official visible player open to comply with YouTube playback rules.
    setIsVideoMode(engine === 'youtube');
    setIsLoading(true);
    setPlayerError(null);

    if (engine === 'audio') {
      if (audioRef.current && currentSong.audioUrl) {
        audioRef.current.src = currentSong.audioUrl;
        audioRef.current.volume = volume / 100;
        audioRef.current.play().catch((err) => {
          console.warn('Audio autoplay blocked:', err);
          setIsLoading(false);
        });
      } else {
        setPlayerError('No audio URL available for this track');
        setIsLoading(false);
      }
    } else if (engine === 'youtube') {
      if (!isYtReady) {
        setPlayerError('YouTube player is still loading...');
        setIsLoading(false);
        return;
      }
      const youtubeId = currentSong.youtubeId || currentSong.id.replace('yt-', '');
      if (!youtubeId) {
        setPlayerError('No YouTube ID available for this track');
        setIsLoading(false);
        return;
      }
      if (ytPlayerRef.current) {
        ytPlayerRef.current.loadVideoById(youtubeId);
      }
    }

    // Cache for offline recently-played
    offlineCache.addRecentlyPlayed({
      id: currentSong.id,
      title: currentSong.title,
      artist: currentSong.artist,
      album: currentSong.album,
      albumArt: currentSong.albumArt,
      duration: currentSong.duration,
      youtubeId: currentSong.youtubeId,
    }).catch(() => {});
  }, [currentSong, isYtReady, getEngineType, stopCurrentEngine]);

  // Volume sync
  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume / 100;
    if (ytPlayerRef.current && isYtReady) ytPlayerRef.current.setVolume(volume);
  }, [volume, isYtReady]);

  const nextSongInternal = useCallback(() => {
    if (queue.length === 0) return;
    const currentIndex = queue.findIndex(s => s.id === currentSongRef.current?.id);
    let nextIndex: number;
    if (isShuffled) {
      nextIndex = Math.floor(Math.random() * queue.length);
    } else if (repeatModeRef.current === 'all' || currentIndex < queue.length - 1) {
      nextIndex = (currentIndex + 1) % queue.length;
    } else {
      setIsPlaying(false);
      return;
    }
    setCurrentSong(queue[nextIndex]);
    setProgressState(0);
    setCurrentTime(0);
  }, [queue, isShuffled]);

  useEffect(() => {
    nextSongInternalRef.current = nextSongInternal;
  }, [nextSongInternal]);

  const play = useCallback(() => {
    if (activeEngine === 'audio' && audioRef.current) {
      audioRef.current.play().catch(() => {});
    } else if (activeEngine === 'youtube' && ytPlayerRef.current && isYtReady) {
      ytPlayerRef.current.playVideo();
    }
  }, [activeEngine, isYtReady]);

  const pause = useCallback(() => {
    if (activeEngine === 'audio' && audioRef.current) {
      audioRef.current.pause();
    } else if (activeEngine === 'youtube' && ytPlayerRef.current && isYtReady) {
      ytPlayerRef.current.pauseVideo();
    }
  }, [activeEngine, isYtReady]);

  const togglePlay = useCallback(() => {
    if (isPlaying) pause(); else play();
  }, [isPlaying, play, pause]);

  const nextSong = () => nextSongInternal();

  const prevSong = useCallback(() => {
    if (queue.length === 0) return;
    if (currentTime > 3) { seek(0); return; }
    const currentIndex = queue.findIndex(s => s.id === currentSong?.id);
    const prevIndex = currentIndex <= 0 ? queue.length - 1 : currentIndex - 1;
    setCurrentSong(queue[prevIndex]);
    setProgressState(0);
    setCurrentTime(0);
  }, [queue, currentSong, currentTime]);

  const setProgress = useCallback((prog: number) => {
    if (!duration) return;
    const time = (prog / 100) * duration;
    if (activeEngine === 'audio' && audioRef.current) {
      audioRef.current.currentTime = time;
    } else if (activeEngine === 'youtube' && ytPlayerRef.current && isYtReady) {
      ytPlayerRef.current.seekTo(time, true);
    }
    setProgressState(prog);
    setCurrentTime(time);
  }, [duration, activeEngine, isYtReady]);

  const seek = useCallback((time: number) => {
    if (activeEngine === 'audio' && audioRef.current) {
      audioRef.current.currentTime = time;
    } else if (activeEngine === 'youtube' && ytPlayerRef.current && isYtReady) {
      ytPlayerRef.current.seekTo(time, true);
    }
    setCurrentTime(time);
    if (duration) setProgressState((time / duration) * 100);
  }, [duration, activeEngine, isYtReady]);

  const setVolume = (newVolume: number) => setVolumeState(Math.min(100, Math.max(0, newVolume)));
  const toggleShuffle = () => setIsShuffled(prev => !prev);
  const cycleRepeat = () => {
    const modes: ('off' | 'all' | 'one')[] = ['off', 'all', 'one'];
    const idx = modes.indexOf(repeatMode);
    setRepeatMode(modes[(idx + 1) % modes.length]);
  };

  const expandPlayer = () => setIsPlayerExpanded(true);
  const minimizePlayer = () => setIsPlayerExpanded(false);

  const playSong = useCallback((song: Song) => {
    setCurrentSong(song);
    setProgressState(0);
    setCurrentTime(0);
    setPlayerError(null);
    setQueueState(prev => prev.some(queuedSong => queuedSong.id === song.id) ? prev : [...prev, song]);
  }, []);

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
      youtubeId: (song as any).youtubeId,
    };
    playSong(formattedSong);
  }, [playSong]);

  const addToQueue = useCallback((song: Song) => {
    if (!queue.find(s => s.id === song.id)) setQueueState(prev => [...prev, song]);
  }, [queue]);

  const removeFromQueue = useCallback((songId: string) => {
    setQueueState(prev => prev.filter(s => s.id !== songId));
  }, []);

  const clearQueue = () => setQueueState([]);
  const setQueue = (songs: Song[]) => setQueueState(songs);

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

  const canToggleVideo = Boolean(
    currentSong?.youtubeId
    && currentSong.audioUrl
    && !currentSong.audioUrl.includes('youtube.com/watch')
  );

  const toggleVideoMode = useCallback(() => {
    if (!currentSong || !canToggleVideo || !isYtReady) return;

    const wasPlaying = isPlaying;
    if (activeEngineRef.current === 'audio') {
      const switchTime = audioRef.current?.currentTime || currentTime;
      audioRef.current?.pause();
      setActiveEngine('youtube');
      activeEngineRef.current = 'youtube';
      setIsVideoMode(true);
      if (wasPlaying) {
        ytPlayerRef.current?.loadVideoById({ videoId: currentSong.youtubeId as string, startSeconds: switchTime });
      } else {
        ytPlayerRef.current?.cueVideoById({ videoId: currentSong.youtubeId as string, startSeconds: switchTime });
      }
      setCurrentTime(switchTime);
      return;
    }

    const switchTime = ytPlayerRef.current?.getCurrentTime() || currentTime;
    ytPlayerRef.current?.pauseVideo();
    if (audioRef.current) {
      if (audioRef.current.src !== currentSong.audioUrl) audioRef.current.src = currentSong.audioUrl as string;
      audioRef.current.currentTime = switchTime;
      if (wasPlaying) audioRef.current.play().catch(() => setPlayerError('Audio playback could not resume'));
    }
    setActiveEngine('audio');
    activeEngineRef.current = 'audio';
    setIsVideoMode(false);
    setCurrentTime(switchTime);
  }, [canToggleVideo, currentSong, currentTime, isPlaying, isYtReady]);

  const exitVideoMode = useCallback(() => {
    if (!isVideoMode) return;
    if (canToggleVideo) {
      toggleVideoMode();
      return;
    }
    ytPlayerRef.current?.pauseVideo();
    stopYtTimeUpdates();
    setIsPlaying(false);
    setIsVideoMode(false);
    setIsPlayerExpanded(false);
    setCurrentSong(null);
    setActiveEngine(null);
    activeEngineRef.current = null;
  }, [canToggleVideo, isVideoMode, stopYtTimeUpdates, toggleVideoMode]);
  const clearError = () => setPlayerError(null);

  // ========== LISTENING HISTORY + EARNINGS TRACKING ==========
  const historyTrackedRef = useRef<string | null>(null);
  const playStartRef = useRef<number>(0);

  useEffect(() => {
    if (currentSong) {
      historyTrackedRef.current = null;
      playStartRef.current = 0;
    }
  }, [currentSong?.id]);

  useEffect(() => {
    if (!isPlaying || !currentSong) return;
    if (historyTrackedRef.current === currentSong.id) return;

    const songSnapshot = currentSong; // capture in closure

    const interval = setInterval(() => {
      playStartRef.current += 1;
      if (playStartRef.current >= 30 && historyTrackedRef.current !== songSnapshot.id) {
        historyTrackedRef.current = songSnapshot.id;
        
        // Save history AND earnings in background
        (async () => {
          try {
            const { data: userData } = await supabase.auth.getUser();
            if (!userData.user) return;
            const userId = userData.user.id;

            // Ensure song exists in DB and get its UUID
            const dbSongId = await ensureSongInDB(songSnapshot);
            if (!dbSongId) {
              console.warn('Could not persist song to DB for history tracking');
              return;
            }

            // Insert listening history
            const { error: histErr } = await supabase.from('listening_history').insert({
              user_id: userId,
              song_id: dbSongId,
              play_duration_seconds: Math.max(30, Math.round(playStartRef.current)),
            });
            if (histErr) console.warn('History tracking error:', histErr.message);
            else console.log('✅ Saved to history:', songSnapshot.title);

            // Rewards, artist payouts, wallet updates, and public activity are now handled
            // by the listening_history database trigger to keep frontend + backend in sync.
          } catch (err) {
            console.warn('History/earnings error:', err);
          }
        })();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [isPlaying, currentSong?.id]);

  const setSleepTimer = useCallback((minutes: number | null) => {
    if (minutes === null) setSleepTimerEnd(null);
    else if (minutes === -1) {
      if (duration > 0 && currentTime < duration) {
        setSleepTimerEnd(Date.now() + (duration - currentTime) * 1000);
      }
    } else {
      setSleepTimerEnd(Date.now() + minutes * 60 * 1000);
    }
  }, [duration, currentTime]);

  return (
    <PlayerContext.Provider
      value={{
        currentSong, isPlaying, progress, currentTime, duration, volume,
        isShuffled, repeatMode, isPlayerExpanded, isLoading, isVideoMode,
        canToggleVideo, playerError, queue, sleepTimerEnd, activeEngine,
        play, pause, togglePlay, nextSong, prevSong, setProgress, seek,
        setVolume, toggleShuffle, cycleRepeat, expandPlayer, minimizePlayer,
        playSong, playFromJamendo, addToQueue, removeFromQueue, clearQueue,
         setQueue, moveInQueue, playFromQueue, toggleVideoMode, exitVideoMode, clearError,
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
