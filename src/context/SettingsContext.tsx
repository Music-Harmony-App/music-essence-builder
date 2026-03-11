import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export type AudioQuality = 'low' | 'normal' | 'high';

export type DownloadQuality = 'low' | 'normal' | 'high';

interface Settings {
  audioQuality: AudioQuality;
  downloadQuality: DownloadQuality;
  dataSaverMode: boolean;
  autoDownloadFavorites: boolean;
  privateListeningMode: boolean;
  showExplicitContent: boolean;
  notifyNewReleases: boolean;
  notifyPlaylistUpdates: boolean;
  cacheSize: number; // in MB
  crossfadeEnabled: boolean;
  crossfadeDuration: number; // in seconds
  gaplessPlayback: boolean;
  normalizeAudio: boolean;
}

interface SettingsContextType {
  settings: Settings;
  updateSetting: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
  resetSettings: () => void;
  clearCache: () => Promise<void>;
  getCacheSize: () => Promise<number>;
}

const defaultSettings: Settings = {
  audioQuality: 'high',
  downloadQuality: 'normal',
  dataSaverMode: false,
  autoDownloadFavorites: false,
  privateListeningMode: false,
  showExplicitContent: true,
  notifyNewReleases: true,
  notifyPlaylistUpdates: true,
  cacheSize: 0,
  crossfadeEnabled: false,
  crossfadeDuration: 3,
  gaplessPlayback: true,
  normalizeAudio: false,
};

const SETTINGS_STORAGE_KEY = 'vibestream-settings';

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(() => {
    try {
      const stored = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (stored) {
        return { ...defaultSettings, ...JSON.parse(stored) };
      }
    } catch (e) {
      console.error('Failed to load settings:', e);
    }
    return defaultSettings;
  });

  // Persist settings to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch (e) {
      console.error('Failed to save settings:', e);
    }
  }, [settings]);

  const updateSetting = <K extends keyof Settings>(key: K, value: Settings[K]) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const resetSettings = () => {
    setSettings(defaultSettings);
    localStorage.removeItem(SETTINGS_STORAGE_KEY);
  };

  const clearCache = async (): Promise<void> => {
    try {
      // Clear IndexedDB caches
      const databases = await indexedDB.databases();
      for (const db of databases) {
        if (db.name?.startsWith('vibestream-')) {
          indexedDB.deleteDatabase(db.name);
        }
      }
      
      // Clear Cache API
      if ('caches' in window) {
        const cacheNames = await caches.keys();
        for (const name of cacheNames) {
          if (name.startsWith('vibestream-')) {
            await caches.delete(name);
          }
        }
      }
      
      updateSetting('cacheSize', 0);
    } catch (e) {
      console.error('Failed to clear cache:', e);
    }
  };

  const getCacheSize = async (): Promise<number> => {
    try {
      if ('storage' in navigator && 'estimate' in navigator.storage) {
        const estimate = await navigator.storage.estimate();
        const usedMB = Math.round((estimate.usage || 0) / (1024 * 1024));
        updateSetting('cacheSize', usedMB);
        return usedMB;
      }
    } catch (e) {
      console.error('Failed to get cache size:', e);
    }
    return 0;
  };

  return (
    <SettingsContext.Provider
      value={{
        settings,
        updateSetting,
        resetSettings,
        clearCache,
        getCacheSize,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
}