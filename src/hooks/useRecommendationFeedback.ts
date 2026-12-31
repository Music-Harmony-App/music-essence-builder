import { useSyncExternalStore } from 'react';
import type { Song } from '@/types/music';

const STORAGE_KEY = 'vibestream-recommendation-feedback';
const EVENT_NAME = 'vibestream-recommendation-feedback-change';

interface RecommendationFeedback {
  blockedSongIds: string[];
  blockedArtists: string[];
}

const EMPTY_FEEDBACK: RecommendationFeedback = { blockedSongIds: [], blockedArtists: [] };

function normalizeArtistName(value: string) {
  return value.toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/\s+/g, ' ');
}

function readFeedback(): RecommendationFeedback {
  if (typeof window === 'undefined') return EMPTY_FEEDBACK;
  try {
    const value = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '{}');
    return {
      blockedSongIds: Array.isArray(value.blockedSongIds) ? value.blockedSongIds : [],
      blockedArtists: Array.isArray(value.blockedArtists) ? value.blockedArtists : [],
    };
  } catch {
    return EMPTY_FEEDBACK;
  }
}

function subscribe(callback: () => void) {
  window.addEventListener(EVENT_NAME, callback);
  window.addEventListener('storage', callback);
  return () => {
    window.removeEventListener(EVENT_NAME, callback);
    window.removeEventListener('storage', callback);
  };
}

let cachedValue = '';
let cachedFeedback = EMPTY_FEEDBACK;
function getSnapshot() {
  const next = window.localStorage.getItem(STORAGE_KEY) || '';
  if (next !== cachedValue) {
    cachedValue = next;
    cachedFeedback = readFeedback();
  }
  return cachedFeedback;
}

export function markNotInterested(song: Song) {
  const current = readFeedback();
  const next: RecommendationFeedback = {
    blockedSongIds: Array.from(new Set([...current.blockedSongIds, song.id])),
    blockedArtists: Array.from(new Set([...current.blockedArtists, normalizeArtistName(song.artist)].filter(Boolean))),
  };
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event(EVENT_NAME));
}

export function isBlockedSong(song: Pick<Song, 'id' | 'artist'>, feedback: RecommendationFeedback) {
  const artist = normalizeArtistName(song.artist);
  return feedback.blockedSongIds.includes(song.id)
    || feedback.blockedArtists.some((blocked) => blocked.length > 0 && artist === normalizeArtistName(blocked));
}

export function useRecommendationFeedback() {
  return useSyncExternalStore(subscribe, getSnapshot, () => EMPTY_FEEDBACK);
}