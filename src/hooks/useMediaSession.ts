import { useEffect } from 'react';
import { usePlayer } from '@/context/PlayerContext';

export function useMediaSession() {
  const {
    currentSong, isPlaying, togglePlay, nextSong, prevSong, seek, currentTime, duration,
  } = usePlayer();

  useEffect(() => {
    if (!('mediaSession' in navigator) || !currentSong) return;

    navigator.mediaSession.metadata = new MediaMetadata({
      title: currentSong.title,
      artist: currentSong.artist,
      album: currentSong.album,
      artwork: currentSong.albumArt ? [
        { src: currentSong.albumArt, sizes: '96x96', type: 'image/jpeg' },
        { src: currentSong.albumArt, sizes: '128x128', type: 'image/jpeg' },
        { src: currentSong.albumArt, sizes: '192x192', type: 'image/jpeg' },
        { src: currentSong.albumArt, sizes: '256x256', type: 'image/jpeg' },
        { src: currentSong.albumArt, sizes: '384x384', type: 'image/jpeg' },
        { src: currentSong.albumArt, sizes: '512x512', type: 'image/jpeg' },
      ] : [],
    });
  }, [currentSong]);

  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
  }, [isPlaying]);

  useEffect(() => {
    if (!('mediaSession' in navigator)) return;

    const handlers: [MediaSessionAction, MediaSessionActionHandler][] = [
      ['play', () => togglePlay()],
      ['pause', () => togglePlay()],
      ['previoustrack', () => prevSong()],
      ['nexttrack', () => nextSong()],
      ['seekto', (details) => { if (details.seekTime != null) seek(details.seekTime); }],
      ['seekbackward', (details) => { seek(Math.max(0, currentTime - (details.seekOffset || 10))); }],
      ['seekforward', (details) => { seek(Math.min(duration, currentTime + (details.seekOffset || 10))); }],
    ];

    for (const [action, handler] of handlers) {
      try { navigator.mediaSession.setActionHandler(action, handler); } catch {}
    }

    return () => {
      for (const [action] of handlers) {
        try { navigator.mediaSession.setActionHandler(action, null); } catch {}
      }
    };
  }, [togglePlay, nextSong, prevSong, seek, currentTime, duration]);

  // Update position state
  useEffect(() => {
    if (!('mediaSession' in navigator) || !duration) return;
    try {
      navigator.mediaSession.setPositionState({
        duration: duration,
        playbackRate: 1,
        position: Math.min(currentTime, duration),
      });
    } catch {}
  }, [currentTime, duration]);
}
