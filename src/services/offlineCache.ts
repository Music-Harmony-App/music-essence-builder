import { useEffect, useState } from 'react';

const DB_NAME = 'vibestream-cache';
const DB_VERSION = 1;

interface CachedSong {
  id: string;
  title: string;
  artist: string;
  album: string;
  albumArt: string;
  duration: string;
  youtubeId?: string;
  audioUrl?: string;
  cachedAt: number;
}

interface CachedArtwork {
  url: string;
  blob: Blob;
  cachedAt: number;
}

class OfflineCacheService {
  private db: IDBDatabase | null = null;
  private isInitialized = false;

  async init(): Promise<void> {
    if (this.isInitialized) return;

    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        this.isInitialized = true;
        resolve();
      };
      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains('songs')) {
          const songsStore = db.createObjectStore('songs', { keyPath: 'id' });
          songsStore.createIndex('cachedAt', 'cachedAt');
        }
        if (!db.objectStoreNames.contains('artwork')) {
          const artworkStore = db.createObjectStore('artwork', { keyPath: 'url' });
          artworkStore.createIndex('cachedAt', 'cachedAt');
        }
        if (!db.objectStoreNames.contains('searchHistory')) {
          const searchStore = db.createObjectStore('searchHistory', { keyPath: 'query' });
          searchStore.createIndex('timestamp', 'timestamp');
        }
        if (!db.objectStoreNames.contains('recentlyPlayed')) {
          const recentStore = db.createObjectStore('recentlyPlayed', { keyPath: 'id' });
          recentStore.createIndex('playedAt', 'playedAt');
        }
      };
    });
  }

  private ensureDB(): IDBDatabase {
    if (!this.db) throw new Error('Database not initialized. Call init() first.');
    return this.db;
  }

  async cacheSong(song: Omit<CachedSong, 'cachedAt'>): Promise<void> {
    await this.init();
    const db = this.ensureDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(['songs'], 'readwrite');
      const store = transaction.objectStore('songs');
      const request = store.put({ ...song, cachedAt: Date.now() });
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async getCachedSong(id: string): Promise<CachedSong | null> {
    await this.init();
    const db = this.ensureDB();
    return new Promise((resolve, reject) => {
      const request = db.transaction(['songs'], 'readonly').objectStore('songs').get(id);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  }

  async getAllCachedSongs(): Promise<CachedSong[]> {
    await this.init();
    const db = this.ensureDB();
    return new Promise((resolve, reject) => {
      const request = db.transaction(['songs'], 'readonly').objectStore('songs').getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async cacheArtwork(url: string): Promise<string> {
    await this.init();
    try {
      const existing = await this.getCachedArtworkBlob(url);
      if (existing) return URL.createObjectURL(existing);
      const response = await fetch(url);
      const blob = await response.blob();
      const db = this.ensureDB();
      return new Promise((resolve, reject) => {
        const request = db.transaction(['artwork'], 'readwrite').objectStore('artwork').put({ url, blob, cachedAt: Date.now() });
        request.onsuccess = () => resolve(URL.createObjectURL(blob));
        request.onerror = () => reject(request.error);
      });
    } catch {
      return url;
    }
  }

  async getCachedArtworkBlob(url: string): Promise<Blob | null> {
    await this.init();
    const db = this.ensureDB();
    return new Promise((resolve, reject) => {
      const request = db.transaction(['artwork'], 'readonly').objectStore('artwork').get(url);
      request.onsuccess = () => resolve((request.result as CachedArtwork | undefined)?.blob || null);
      request.onerror = () => reject(request.error);
    });
  }

  async addSearchHistory(query: string): Promise<void> {
    await this.init();
    const db = this.ensureDB();
    return new Promise((resolve, reject) => {
      const request = db.transaction(['searchHistory'], 'readwrite').objectStore('searchHistory').put({ query: query.trim().toLowerCase(), timestamp: Date.now() });
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async getSearchHistory(limit = 10): Promise<string[]> {
    await this.init();
    const db = this.ensureDB();
    return new Promise((resolve, reject) => {
      const request = db.transaction(['searchHistory'], 'readonly').objectStore('searchHistory').index('timestamp').openCursor(null, 'prev');
      const results: string[] = [];
      request.onsuccess = () => {
        const cursor = request.result;
        if (cursor && results.length < limit) {
          results.push(cursor.value.query);
          cursor.continue();
        } else resolve(results);
      };
      request.onerror = () => reject(request.error);
    });
  }

  async clearSearchHistory(): Promise<void> {
    await this.init();
    const db = this.ensureDB();
    return new Promise((resolve, reject) => {
      const request = db.transaction(['searchHistory'], 'readwrite').objectStore('searchHistory').clear();
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async addRecentlyPlayed(song: Omit<CachedSong, 'cachedAt'>): Promise<void> {
    await this.init();
    const db = this.ensureDB();
    await this.cacheSong(song);
    return new Promise((resolve, reject) => {
      const request = db.transaction(['recentlyPlayed'], 'readwrite').objectStore('recentlyPlayed').put({ ...song, playedAt: Date.now() });
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async getRecentlyPlayed(limit = 20): Promise<CachedSong[]> {
    await this.init();
    const db = this.ensureDB();
    return new Promise((resolve, reject) => {
      const request = db.transaction(['recentlyPlayed'], 'readonly').objectStore('recentlyPlayed').index('playedAt').openCursor(null, 'prev');
      const results: CachedSong[] = [];
      request.onsuccess = () => {
        const cursor = request.result;
        if (cursor && results.length < limit) {
          results.push(cursor.value);
          cursor.continue();
        } else resolve(results);
      };
      request.onerror = () => reject(request.error);
    });
  }

  async cleanupOldEntries(maxAgeMs = 7 * 24 * 60 * 60 * 1000): Promise<void> {
    await this.init();
    const db = this.ensureDB();
    const cutoffTime = Date.now() - maxAgeMs;
    for (const storeName of ['songs', 'artwork']) {
      const store = db.transaction([storeName], 'readwrite').objectStore(storeName);
      const request = store.index('cachedAt').openCursor(IDBKeyRange.upperBound(cutoffTime));
      request.onsuccess = () => {
        const cursor = request.result;
        if (cursor) {
          cursor.delete();
          cursor.continue();
        }
      };
    }
  }

  async getCacheSize(): Promise<number> {
    if ('storage' in navigator && 'estimate' in navigator.storage) {
      const estimate = await navigator.storage.estimate();
      return estimate.usage || 0;
    }
    return 0;
  }

  async clearAll(): Promise<void> {
    await this.init();
    const db = this.ensureDB();
    for (const storeName of ['songs', 'artwork', 'searchHistory', 'recentlyPlayed']) {
      db.transaction([storeName], 'readwrite').objectStore(storeName).clear();
    }
  }
}

export const offlineCache = new OfflineCacheService();

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}