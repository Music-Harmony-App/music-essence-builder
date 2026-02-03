// Unified music types for the application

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
  jamendoId?: string;
  youtubeId?: string;
}

export interface Playlist {
  id: string;
  name: string;
  description?: string;
  owner: string;
  ownerId?: string;
  songCount: number;
  coverImages: string[];
  coverUrl?: string;
  isPrivate?: boolean;
  isPublic?: boolean;
  views?: string;
  lastUpdated?: string;
  createdAt?: string;
}

export interface Album {
  id: string;
  title: string;
  artist: string;
  artistId?: string;
  type: string;
  coverArt: string;
  jamendoId?: string;
  releaseDate?: string;
}

export interface Artist {
  id: string;
  name: string;
  imageUrl?: string;
  jamendoId?: string;
}

export interface MoodGenre {
  id: string;
  name: string;
  color: string;
}

export interface LikedSong {
  id: string;
  songId: string;
  userId: string;
  likedAt: string;
  song?: Song;
}

export interface ListeningHistoryEntry {
  id: string;
  songId: string;
  userId: string;
  playedAt: string;
  playDurationSeconds: number;
  song?: Song;
}
