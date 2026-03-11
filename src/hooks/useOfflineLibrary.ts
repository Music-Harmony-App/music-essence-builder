import { useState, useEffect, useCallback } from 'react';

const DB_NAME = 'vibestream-offline';
const DB_VERSION = 1;
const STORE_NAME = 'offline_songs';

export interface OfflineSong {
  id: string;
  title: string;
  artist: string;
  album: string;
  albumArt: string;
  duration: string;
  blob: Blob;
  savedAt: number;
  source: 'download' | 'import';
  fileSize: number;
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onerror = () => reject(req.error);
    req.onsuccess = () => resolve(req.result);
    req.onupgradeneeded = (e) => {
      const db = (e.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
  });
}

export function useOfflineLibrary() {
  const [songs, setSongs] = useState<Omit<OfflineSong, 'blob'>[]>([]);
  const [loading, setLoading] = useState(true);

  const loadSongs = useCallback(async () => {
    try {
      const db = await openDB();
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const all = (req.result as OfflineSong[]).map(({ blob, ...rest }) => rest);
        setSongs(all.sort((a, b) => b.savedAt - a.savedAt));
        setLoading(false);
      };
    } catch {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadSongs(); }, [loadSongs]);

  const saveSong = useCallback(async (song: OfflineSong) => {
    const db = await openDB();
    return new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(song);
      req.onsuccess = () => { loadSongs(); resolve(); };
      req.onerror = () => reject(req.error);
    });
  }, [loadSongs]);

  const removeSong = useCallback(async (id: string) => {
    const db = await openDB();
    return new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(id);
      req.onsuccess = () => { loadSongs(); resolve(); };
      req.onerror = () => reject(req.error);
    });
  }, [loadSongs]);

  const getBlobUrl = useCallback(async (id: string): Promise<string | null> => {
    try {
      const db = await openDB();
      return new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(id);
        req.onsuccess = () => {
          const result = req.result as OfflineSong | undefined;
          resolve(result ? URL.createObjectURL(result.blob) : null);
        };
        req.onerror = () => resolve(null);
      });
    } catch { return null; }
  }, []);

  const downloadForOffline = useCallback(async (song: { id: string; title: string; artist: string; album: string; albumArt: string; duration: string; audioUrl: string }) => {
    const response = await fetch(song.audioUrl);
    const blob = await response.blob();
    await saveSong({
      id: song.id,
      title: song.title,
      artist: song.artist,
      album: song.album,
      albumArt: song.albumArt,
      duration: song.duration,
      blob,
      savedAt: Date.now(),
      source: 'download',
      fileSize: blob.size,
    });
  }, [saveSong]);

  const importLocalFile = useCallback(async (file: File) => {
    const id = `local-${Date.now()}-${file.name}`;
    await saveSong({
      id,
      title: file.name.replace(/\.[^/.]+$/, ''),
      artist: 'Local File',
      album: 'Device',
      albumArt: '',
      duration: '0:00',
      blob: file,
      savedAt: Date.now(),
      source: 'import',
      fileSize: file.size,
    });
    return id;
  }, [saveSong]);

  const isDownloaded = useCallback((id: string) => songs.some(s => s.id === id), [songs]);

  return { songs, loading, saveSong, removeSong, getBlobUrl, downloadForOffline, importLocalFile, isDownloaded, refresh: loadSongs };
}
