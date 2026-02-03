import { useMutation } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Song } from '@/types/music';
import { useAuth } from '@/context/AuthContext';

// This hook ensures a song exists in the database before operations like liking or adding to playlist
export function useEnsureSongExists() {
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (song: Song): Promise<string> => {
      if (!user) throw new Error('Must be logged in');

      // Check if song already exists by youtube_id
      if (song.youtubeId || song.id.startsWith('yt-')) {
        const youtubeId = song.youtubeId || song.id.replace('yt-', '');
        
        // Check if song exists
        const { data: existing, error: selectError } = await supabase
          .from('songs')
          .select('id')
          .eq('youtube_id', youtubeId)
          .maybeSingle();

        if (selectError) throw selectError;
        
        if (existing) {
          return existing.id;
        }

        // Song doesn't exist, create it
        // First, try to find or create the artist
        let artistId: string | null = null;
        if (song.artist && song.artist !== 'Unknown Artist') {
          const { data: existingArtist } = await supabase
            .from('artists')
            .select('id')
            .ilike('name', song.artist)
            .maybeSingle();

          if (existingArtist) {
            artistId = existingArtist.id;
          } else {
            const { data: newArtist, error: artistError } = await supabase
              .from('artists')
              .insert({ name: song.artist })
              .select('id')
              .single();
            
            if (!artistError && newArtist) {
              artistId = newArtist.id;
            }
          }
        }

        // Create the song
        const { data: newSong, error: insertError } = await supabase
          .from('songs')
          .insert({
            title: song.title,
            youtube_id: youtubeId,
            artist_id: artistId,
            audio_url: song.audioUrl || `https://www.youtube.com/watch?v=${youtubeId}`,
            album_art_url: song.albumArt,
            duration_seconds: song.durationSeconds || 0,
          })
          .select('id')
          .single();

        if (insertError) {
          // If insert fails due to duplicate, try to fetch again
          if (insertError.code === '23505') {
            const { data: retryFetch } = await supabase
              .from('songs')
              .select('id')
              .eq('youtube_id', youtubeId)
              .single();
            
            if (retryFetch) return retryFetch.id;
          }
          throw insertError;
        }

        return newSong.id;
      }

      // If it's not a YouTube song, check if it exists by ID
      const { data: existing } = await supabase
        .from('songs')
        .select('id')
        .eq('id', song.id)
        .maybeSingle();

      if (existing) {
        return existing.id;
      }

      // For non-YouTube songs, we can't create them
      throw new Error('Song not found in database');
    },
  });
}
