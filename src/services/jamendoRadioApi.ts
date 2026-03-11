// Jamendo Radio API service
const SUPABASE_URL = 'https://krwlevjyvjihuhkxpigl.supabase.co';
const RADIO_PROXY_URL = `${SUPABASE_URL}/functions/v1/jamendo-radio-proxy`;

export interface JamendoRadio {
  id: string;
  name: string;
  dispname: string;
  callmeback: number;
  playinfo: {
    next: {
      playurl: string;
    };
  };
  image: string;
  stream: string;
}

export interface RadioStation {
  id: string;
  name: string;
  displayName: string;
  image: string;
  streamUrl?: string;
  genre: string;
  color: string;
}

// Curated radio stations using Jamendo tags/genres
const CURATED_STATIONS: RadioStation[] = [
  { id: 'rock', name: 'rock', displayName: 'Rock Radio', image: '', genre: 'rock', color: 'hsl(0, 70%, 50%)' },
  { id: 'pop', name: 'pop', displayName: 'Pop Hits', image: '', genre: 'pop', color: 'hsl(300, 70%, 50%)' },
  { id: 'jazz', name: 'jazz', displayName: 'Jazz Lounge', image: '', genre: 'jazz', color: 'hsl(40, 60%, 45%)' },
  { id: 'electronic', name: 'electronic', displayName: 'Electronic', image: '', genre: 'electronic', color: 'hsl(200, 80%, 50%)' },
  { id: 'hiphop', name: 'hiphop', displayName: 'Hip-Hop', image: '', genre: 'hiphop', color: 'hsl(25, 80%, 50%)' },
  { id: 'classical', name: 'classical', displayName: 'Classical', image: '', genre: 'classical', color: 'hsl(220, 40%, 45%)' },
  { id: 'ambient', name: 'ambient', displayName: 'Ambient Chill', image: '', genre: 'ambient', color: 'hsl(180, 50%, 40%)' },
  { id: 'rnb', name: 'rnb', displayName: 'R&B Vibes', image: '', genre: 'rnb', color: 'hsl(280, 60%, 50%)' },
];

export function getRadioStations(): RadioStation[] {
  return CURATED_STATIONS;
}

// Fetch radio tracks for continuous playback by genre tag
export async function getRadioTracks(genre: string, limit = 20): Promise<any[]> {
  try {
    const { getTracksByTag } = await import('./jamendoApi');
    return await getTracksByTag(genre, limit);
  } catch (err) {
    console.error('Failed to fetch radio tracks:', err);
    return [];
  }
}
