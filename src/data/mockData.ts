export interface Song {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: string;
  albumArt: string;
  plays?: string;
}

export interface Playlist {
  id: string;
  name: string;
  owner: string;
  songCount: number;
  coverImages: string[];
  isPrivate?: boolean;
  views?: string;
  lastUpdated?: string;
}

export interface Album {
  id: string;
  title: string;
  artist: string;
  type: string;
  coverArt: string;
}

export interface MoodGenre {
  id: string;
  name: string;
  color: string;
}

// Sample album art URLs (using placeholder colors)
const albumArts = [
  "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=300&h=300&fit=crop",
  "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&h=300&fit=crop",
  "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300&h=300&fit=crop",
  "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=300&h=300&fit=crop",
  "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=300&h=300&fit=crop",
  "https://images.unsplash.com/photo-1484755560615-a4c64e778a6c?w=300&h=300&fit=crop",
  "https://images.unsplash.com/photo-1507838153414-b4b713384a76?w=300&h=300&fit=crop",
  "https://images.unsplash.com/photo-1571330735066-03aaa9429d89?w=300&h=300&fit=crop",
];

export const moods = [
  { id: "1", name: "Energize", color: "from-orange-500 to-red-500" },
  { id: "2", name: "Feel good", color: "from-yellow-400 to-orange-500" },
  { id: "3", name: "Relax", color: "from-blue-400 to-purple-500" },
  { id: "4", name: "Work out", color: "from-red-500 to-pink-500" },
  { id: "5", name: "Focus", color: "from-cyan-400 to-blue-500" },
  { id: "6", name: "Chill", color: "from-purple-400 to-pink-400" },
];

export const moodGenres: MoodGenre[] = [
  { id: "1", name: "African", color: "bg-green-500" },
  { id: "2", name: "Workout", color: "bg-orange-500" },
  { id: "3", name: "Commute", color: "bg-yellow-500" },
  { id: "4", name: "Hip-hop", color: "bg-orange-600" },
  { id: "5", name: "Pop", color: "bg-pink-500" },
  { id: "6", name: "R&B", color: "bg-purple-500" },
  { id: "7", name: "Rock", color: "bg-red-500" },
  { id: "8", name: "Jazz", color: "bg-blue-500" },
];

export const featuredSongs: Song[] = [
  {
    id: "1",
    title: "SNAP",
    artist: "Rosa Linn",
    album: "SNAP",
    duration: "3:00",
    albumArt: albumArts[0],
    plays: "2.1B",
  },
  {
    id: "2",
    title: "Eyes Closed",
    artist: "Ed Sheeran",
    album: "Eyes Closed",
    duration: "3:15",
    albumArt: albumArts[1],
    plays: "890M",
  },
  {
    id: "3",
    title: "Love Ain't It",
    artist: "Various Artists",
    album: "Disney Original Music",
    duration: "2:45",
    albumArt: albumArts[2],
    plays: "450M",
  },
  {
    id: "4",
    title: "HandClap",
    artist: "Fitz and The Tantrums",
    album: "HandClap",
    duration: "3:12",
    albumArt: albumArts[3],
    plays: "1.2B",
  },
  {
    id: "5",
    title: "Awww",
    artist: "D'iJa",
    album: "Awww",
    duration: "3:30",
    albumArt: albumArts[4],
    plays: "320M",
  },
  {
    id: "6",
    title: "Smile For Me",
    artist: "Simisola",
    album: "Simisola",
    duration: "4:05",
    albumArt: albumArts[5],
    plays: "180M",
  },
];

export const quickPicks: Song[] = [
  {
    id: "q1",
    title: "Kpop Demon Hunters 2",
    artist: "Avenlis Sound",
    album: "Gaming OST",
    duration: "4:20",
    albumArt: albumArts[6],
    plays: "660K",
  },
  {
    id: "q2",
    title: "Let it Lie",
    artist: "Various Artists",
    album: "Soundtrack",
    duration: "3:45",
    albumArt: albumArts[7],
    plays: "520K",
  },
  {
    id: "q3",
    title: "Everything's Not Awesome",
    artist: "Stephanie Beatriz, Ben Schwartz",
    album: "The LEGO Movie 2",
    duration: "3:02",
    albumArt: albumArts[0],
    plays: "18K",
  },
];

export const newAlbums: Album[] = [
  {
    id: "a1",
    title: "Gone Gone Gone",
    artist: "David Guetta & Tones",
    type: "Single",
    coverArt: albumArts[1],
  },
  {
    id: "a2",
    title: "Despite (We Rise Up)",
    artist: "Cobhams, Qing Madi",
    type: "Single",
    coverArt: albumArts[2],
  },
  {
    id: "a3",
    title: "Midnight Dreams",
    artist: "Luna Sky",
    type: "Album",
    coverArt: albumArts[3],
  },
  {
    id: "a4",
    title: "Summer Vibes",
    artist: "DJ Sunset",
    type: "EP",
    coverArt: albumArts[4],
  },
];

export const playlists: Playlist[] = [
  {
    id: "p1",
    name: "Joshua's tunes",
    owner: "AYODEJI OMONIYI",
    songCount: 24,
    coverImages: [albumArts[0], albumArts[1], albumArts[2], albumArts[3]],
    isPrivate: true,
    views: "362",
    lastUpdated: "19 hr ago",
  },
  {
    id: "p2",
    name: "Workout Mix",
    owner: "Music App",
    songCount: 50,
    coverImages: [albumArts[4], albumArts[5], albumArts[6], albumArts[7]],
  },
  {
    id: "p3",
    name: "Chill Vibes",
    owner: "Music App",
    songCount: 35,
    coverImages: [albumArts[2], albumArts[0], albumArts[5], albumArts[1]],
  },
];

export const currentSong: Song = {
  id: "current",
  title: "Everything's Not Awesome",
  artist: "Stephanie Beatriz, Ben Schwartz",
  album: "The LEGO Movie 2: The Second Part",
  duration: "3:02",
  albumArt: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&h=600&fit=crop",
};
