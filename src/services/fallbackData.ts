// Fallback music data when YouTube API is unavailable
import { FormattedSong } from './youtubeApi';

const fallbackSongs: FormattedSong[] = [
  {
    id: 'yt-dQw4w9WgXcQ', title: 'Made You Look', artist: 'Meghan Trainor',
    album: 'Takin\' It Back', duration: '2:41', durationSeconds: 161,
    albumArt: 'https://i.ytimg.com/vi/gBAfejjUQoA/hqdefault.jpg',
    audioUrl: '', youtubeId: 'gBAfejjUQoA', plays: '1.2B',
  },
  {
    id: 'yt-kJQP7kiw5Fk', title: 'vampire', artist: 'Olivia Rodrigo',
    album: 'GUTS', duration: '3:39', durationSeconds: 219,
    albumArt: 'https://i.ytimg.com/vi/RlPNh_PBZb4/hqdefault.jpg',
    audioUrl: '', youtubeId: 'RlPNh_PBZb4', plays: '890M',
  },
  {
    id: 'yt-JGwWNGJdvx8', title: 'This Is Me', artist: 'The Greatest Showman Cast',
    album: 'The Greatest Showman', duration: '3:55', durationSeconds: 235,
    albumArt: 'https://i.ytimg.com/vi/CjxugyZCfuw/hqdefault.jpg',
    audioUrl: '', youtubeId: 'CjxugyZCfuw', plays: '2.1B',
  },
  {
    id: 'yt-RgKAFK5djSk', title: 'See You Again', artist: 'Wiz Khalifa ft. Charlie Puth',
    album: 'Furious 7', duration: '3:49', durationSeconds: 229,
    albumArt: 'https://i.ytimg.com/vi/RgKAFK5djSk/hqdefault.jpg',
    audioUrl: '', youtubeId: 'RgKAFK5djSk', plays: '6.2B',
  },
  {
    id: 'yt-fJ9rUzIMcZQ', title: 'Bohemian Rhapsody', artist: 'Queen',
    album: 'A Night at the Opera', duration: '5:55', durationSeconds: 355,
    albumArt: 'https://i.ytimg.com/vi/fJ9rUzIMcZQ/hqdefault.jpg',
    audioUrl: '', youtubeId: 'fJ9rUzIMcZQ', plays: '1.8B',
  },
  {
    id: 'yt-hTWKbfoikeg', title: 'Smells Like Teen Spirit', artist: 'Nirvana',
    album: 'Nevermind', duration: '5:01', durationSeconds: 301,
    albumArt: 'https://i.ytimg.com/vi/hTWKbfoikeg/hqdefault.jpg',
    audioUrl: '', youtubeId: 'hTWKbfoikeg', plays: '1.9B',
  },
  {
    id: 'yt-60ItHLz5WEA', title: 'Shape of You', artist: 'Ed Sheeran',
    album: '÷', duration: '3:53', durationSeconds: 233,
    albumArt: 'https://i.ytimg.com/vi/JGwWNGJdvx8/hqdefault.jpg',
    audioUrl: '', youtubeId: '60ItHLz5WEA', plays: '6.3B',
  },
  {
    id: 'yt-09R8_2nJtjg', title: 'Sugar', artist: 'Maroon 5',
    album: 'V', duration: '3:55', durationSeconds: 235,
    albumArt: 'https://i.ytimg.com/vi/09R8_2nJtjg/hqdefault.jpg',
    audioUrl: '', youtubeId: '09R8_2nJtjg', plays: '4.1B',
  },
  {
    id: 'yt-OPf0YbXqDm0', title: 'Uptown Funk', artist: 'Bruno Mars',
    album: 'Uptown Special', duration: '4:30', durationSeconds: 270,
    albumArt: 'https://i.ytimg.com/vi/OPf0YbXqDm0/hqdefault.jpg',
    audioUrl: '', youtubeId: 'OPf0YbXqDm0', plays: '5.1B',
  },
  {
    id: 'yt-kXYiU_JCYtU', title: 'Numb', artist: 'Linkin Park',
    album: 'Meteora', duration: '3:06', durationSeconds: 186,
    albumArt: 'https://i.ytimg.com/vi/kXYiU_JCYtU/hqdefault.jpg',
    audioUrl: '', youtubeId: 'kXYiU_JCYtU', plays: '2.0B',
  },
  {
    id: 'yt-YQHsXMglC9A', title: 'Hello', artist: 'Adele',
    album: '25', duration: '4:55', durationSeconds: 295,
    albumArt: 'https://i.ytimg.com/vi/YQHsXMglC9A/hqdefault.jpg',
    audioUrl: '', youtubeId: 'YQHsXMglC9A', plays: '3.2B',
  },
  {
    id: 'yt-SlPhMPnQ58k', title: 'Roar', artist: 'Katy Perry',
    album: 'Prism', duration: '3:43', durationSeconds: 223,
    albumArt: 'https://i.ytimg.com/vi/SlPhMPnQ58k/hqdefault.jpg',
    audioUrl: '', youtubeId: 'SlPhMPnQ58k', plays: '3.8B',
  },
  {
    id: 'yt-pRpeEdMmmQ0', title: 'Shake It Off', artist: 'Taylor Swift',
    album: '1989', duration: '3:39', durationSeconds: 219,
    albumArt: 'https://i.ytimg.com/vi/pRpeEdMmmQ0/hqdefault.jpg',
    audioUrl: '', youtubeId: 'pRpeEdMmmQ0', plays: '3.4B',
  },
  {
    id: 'yt-lp-EO5I60KA', title: 'Counting Stars', artist: 'OneRepublic',
    album: 'Native', duration: '4:17', durationSeconds: 257,
    albumArt: 'https://i.ytimg.com/vi/hT_nvWreIhg/hqdefault.jpg',
    audioUrl: '', youtubeId: 'hT_nvWreIhg', plays: '3.9B',
  },
  {
    id: 'yt-e-ORhEE9VVg', title: 'Blank Space', artist: 'Taylor Swift',
    album: '1989', duration: '3:51', durationSeconds: 231,
    albumArt: 'https://i.ytimg.com/vi/e-ORhEE9VVg/hqdefault.jpg',
    audioUrl: '', youtubeId: 'e-ORhEE9VVg', plays: '3.3B',
  },
  {
    id: 'yt-pt8VYOfr8To', title: 'Closer', artist: 'The Chainsmokers',
    album: 'Collage', duration: '4:04', durationSeconds: 244,
    albumArt: 'https://i.ytimg.com/vi/pt8VYOfr8To/hqdefault.jpg',
    audioUrl: '', youtubeId: 'pt8VYOfr8To', plays: '3.1B',
  },
  {
    id: 'yt-bo_efYhYU2A', title: 'Thunder', artist: 'Imagine Dragons',
    album: 'Evolve', duration: '3:07', durationSeconds: 187,
    albumArt: 'https://i.ytimg.com/vi/fKopy74weus/hqdefault.jpg',
    audioUrl: '', youtubeId: 'fKopy74weus', plays: '2.5B',
  },
  {
    id: 'yt-450p7goxZqg', title: 'Stay', artist: 'The Kid LAROI & Justin Bieber',
    album: 'F*CK LOVE 3', duration: '2:21', durationSeconds: 141,
    albumArt: 'https://i.ytimg.com/vi/kTJczUoc26U/hqdefault.jpg',
    audioUrl: '', youtubeId: 'kTJczUoc26U', plays: '2.8B',
  },
  {
    id: 'yt-JRfuAukYTKg', title: 'Despacito', artist: 'Luis Fonsi ft. Daddy Yankee',
    album: 'Vida', duration: '4:41', durationSeconds: 281,
    albumArt: 'https://i.ytimg.com/vi/kJQP7kiw5Fk/hqdefault.jpg',
    audioUrl: '', youtubeId: 'kJQP7kiw5Fk', plays: '8.3B',
  },
  {
    id: 'yt-lWA2pjMjpBs', title: 'Flowers', artist: 'Miley Cyrus',
    album: 'Endless Summer Vacation', duration: '3:20', durationSeconds: 200,
    albumArt: 'https://i.ytimg.com/vi/G7KNmW9a75Y/hqdefault.jpg',
    audioUrl: '', youtubeId: 'G7KNmW9a75Y', plays: '1.7B',
  },
];

export function getFallbackPopular(limit = 20): FormattedSong[] {
  return fallbackSongs.slice(0, limit);
}

export function getFallbackSearch(query: string, limit = 20): FormattedSong[] {
  const q = query.toLowerCase();
  return fallbackSongs.filter(s =>
    s.title.toLowerCase().includes(q) || s.artist.toLowerCase().includes(q)
  ).slice(0, limit);
}

export function getFallbackNewReleases(limit = 20): FormattedSong[] {
  return [...fallbackSongs].reverse().slice(0, limit);
}
