// Offline caching service using IndexedDB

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
  cachedAt: number;
}

interface CachedArtwork {
  url: string;
  blob: Blob;
  cachedAt: number;
}

interface CachedSearchHistory {
  query: string;
  timestamp: number;
}

class OfflineCacheService {
  private db: IDBDatabase | null = null;
  private isInitialized = false;

  async init(): Promise<void> {
    if (this.isInitialized) return;

    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => {
        console.error('Failed to open IndexedDB:', request.error);
        reject(request.error);
      };

      request.onsuccess = () => {
        this.db = request.result;
        this.isInitialized = true;
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        // Songs store
        if (!db.objectStoreNames.contains('songs')) {
          const songsStore = db.createObjectStore('songs', { keyPath: 'id' });
          songsStore.createIndex('cachedAt', 'cachedAt');
        }

        // Artwork store
        if (!db.objectStoreNames.contains('artwork')) {
          const artworkStore = db.createObjectStore('artwork', { keyPath: 'url' });
          artworkStore.createIndex('cachedAt', 'cachedAt');
        }

        // Search history store
        if (!db.objectStoreNames.contains('searchHistory')) {
          const searchStore = db.createObjectStore('searchHistory', { keyPath: 'query' });
          searchStore.createIndex('timestamp', 'timestamp');
        }

        // Recently played store
        if (!db.objectStoreNames.contains('recentlyPlayed')) {
          const recentStore = db.createObjectStore('recentlyPlayed', { keyPath: 'id' });
          recentStore.createIndex('playedAt', 'playedAt');
        }
      };
    });
  }

  private ensureDB(): IDBDatabase {
    if (!this.db) {
      throw new Error('Database not initialized. Call init() first.');
    }
    return this.db;
  }

  // Songs
  async cacheSong(song: Omit<CachedSong, 'cachedAt'>): Promise<void> {
    await this.init();
    const db = this.ensureDB();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction(['songs'], 'readwrite');
      const store = transaction.objectStore('songs');
      
      const songWithTimestamp: CachedSong = {
        ...song,
        cachedAt: Date.now(),
      };

      const request = store.put(songWithTimestamp);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async getCachedSong(id: string): Promise<CachedSong | null> {
    await this.init();
    const db = this.ensureDB();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction(['songs'], 'readonly');
      const store = transaction.objectStore('songs');
      const request = store.get(id);

      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  }

  async getAllCachedSongs(): Promise<CachedSong[]> {
    await this.init();
    const db = this.ensureDB();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction(['songs'], 'readonly');
      const store = transaction.objectStore('songs');
      const request = store.getAll();

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  // Artwork
  async cacheArtwork(url: string): Promise<string> {
    await this.init();
    
    try {
      // Check if already cached
      const existing = await this.getCachedArtworkBlob(url);
      if (existing) {
        return URL.createObjectURL(existing);
      }

      // Fetch and cache
      const response = await fetch(url);
      const blob = await response.blob();
      
      const db = this.ensureDB();
      
      return new Promise((resolve, reject) => {
        const transaction = db.transaction(['artwork'], 'readwrite');
        const store = transaction.objectStore('artwork');
        
        const request = store.put({
          url,
          blob,
          cachedAt: Date.now(),
        });

        request.onsuccess = () => resolve(URL.createObjectURL(blob));
        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.error('Failed to cache artwork:', error);
      return url; // Return original URL on failure
    }
  }

  async getCachedArtworkBlob(url: string): Promise<Blob | null> {
    await this.init();
    const db = this.ensureDB();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction(['artwork'], 'readonly');
      const store = transaction.objectStore('artwork');
      const request = store.get(url);

      request.onsuccess = () => {
        const result = request.result as CachedArtwork | undefined;
        resolve(result?.blob || null);
      };
      request.onerror = () => reject(request.error);
    });
  }

  // Search History
  async addSearchHistory(query: string): Promise<void> {
    await this.init();
    const db = this.ensureDB();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction(['searchHistory'], 'readwrite');
      const store = transaction.objectStore('searchHistory');
      
      const request = store.put({
        query: query.trim().toLowerCase(),
        timestamp: Date.now(),
      });

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async getSearchHistory(limit = 10): Promise<string[]> {
    await this.init();
    const db = this.ensureDB();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction(['searchHistory'], 'readonly');
      const store = transaction.objectStore('searchHistory');
      const index = store.index('timestamp');
      
      const request = index.openCursor(null, 'prev');
      const results: string[] = [];

      request.onsuccess = () => {
        const cursor = request.result;
        if (cursor && results.length < limit) {
          results.push(cursor.value.query);
          cursor.continue();
        } else {
          resolve(results);
        }
      };
      request.onerror = () => reject(request.error);
    });
  }

  async clearSearchHistory(): Promise<void> {
    await this.init();
    const db = this.ensureDB();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction(['searchHistory'], 'readwrite');
      const store = transaction.objectStore('searchHistory');
      const request = store.clear();

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  // Recently Played
  async addRecentlyPlayed(song: Omit<CachedSong, 'cachedAt'>): Promise<void> {
    await this.init();
    const db = this.ensureDB();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction(['recentlyPlayed'], 'readwrite');
      const store = transaction.objectStore('recentlyPlayed');
      
      const request = store.put({
        ...song,
        playedAt: Date.now(),
      });

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async getRecentlyPlayed(limit = 20): Promise<CachedSong[]> {
    await this.init();
    const db = this.ensureDB();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction(['recentlyPlayed'], 'readonly');
      const store = transaction.objectStore('recentlyPlayed');
      const index = store.index('playedAt');
      
      const request = index.openCursor(null, 'prev');
      const results: CachedSong[] = [];

      request.onsuccess = () => {
        const cursor = request.result;
        if (cursor && results.length < limit) {
          results.push(cursor.value);
          cursor.continue();
        } else {
          resolve(results);
        }
      };
      request.onerror = () => reject(request.error);
    });
  }

  // Cleanup old cache entries
  async cleanupOldEntries(maxAgeMs = 7 * 24 * 60 * 60 * 1000): Promise<void> {
    await this.init();
    const db = this.ensureDB();
    const cutoffTime = Date.now() - maxAgeMs;

    const stores = ['songs', 'artwork'];
    
    for (const storeName of stores) {
      const transaction = db.transaction([storeName], 'readwrite');
      const store = transaction.objectStore(storeName);
      const index = store.index('cachedAt');
      
      const request = index.openCursor(IDBKeyRange.upperBound(cutoffTime));
      
      request.onsuccess = () => {
        const cursor = request.result;
        if (cursor) {
          cursor.delete();
          cursor.continue();
        }
      };
    }
  }

  // Get cache size estimate
  async getCacheSize(): Promise<number> {
    if ('storage' in navigator && 'estimate' in navigator.storage) {
      const estimate = await navigator.storage.estimate();
      return estimate.usage || 0;
    }
    return 0;
  }

  // Clear all caches
  async clearAll(): Promise<void> {
    await this.init();
    const db = this.ensureDB();

    const stores = ['songs', 'artwork', 'searchHistory', 'recentlyPlayed'];
    
    for (const storeName of stores) {
      const transaction = db.transaction([storeName], 'readwrite');
      const store = transaction.objectStore(storeName);
      store.clear();
    }
  }
}

export const offlineCache = new OfflineCacheService();

// Hook for checking online status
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

import { useState, useEffect } from 'react';