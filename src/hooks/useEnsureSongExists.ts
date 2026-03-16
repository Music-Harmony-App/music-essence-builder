import { useMutation } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Song } from '@/types/music';
import { useAuth } from '@/context/AuthContext';

async function findOrCreateArtist(artistName: string | undefined) {
  if (!artistName || artistName === 'Unknown Artist') return null;

  const { data: existingArtist } = await supabase
    .from('artists')
    .select('id')
    .ilike('name', artistName)
    .maybeSingle();

  if (existingArtist) return existingArtist.id;

  const { data: newArtist, error } = await supabase
    .from('artists')
    .insert({ name: artistName })
    .select('id')
    .single();

  if (error) return null;
  return newArtist.id;
}

async function findOrCreateAlbum(albumTitle: string | undefined, artistId: string | null, coverArt?: string) {
  if (!albumTitle || albumTitle === 'YouTube Music' || albumTitle === 'Single') return null;

  const query = supabase.from('albums').select('id').eq('title', albumTitle);
  const { data: existing } = artistId
    ? await query.eq('artist_id', artistId).maybeSingle()
    : await query.maybeSingle();

  if (existing) return existing.id;

  const { data: created, error } = await supabase
    .from('albums')
    .insert({ title: albumTitle, artist_id: artistId, cover_art_url: coverArt || null })
    .select('id')
    .single();

  if (error) return null;
  return created.id;
}

export function useEnsureSongExists() {
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (song: Song): Promise<string> => {
      if (!user) throw new Error('Must be logged in');

      const youtubeId = song.youtubeId || (song.id.startsWith('yt-') ? song.id.replace('yt-', '') : null);
      const jamendoId = song.id.startsWith('jamendo-') ? song.id.replace('jamendo-', '') : undefined;

      if (youtubeId) {
        const { data: existing } = await supabase.from('songs').select('id').eq('youtube_id', youtubeId).maybeSingle();
        if (existing) return existing.id;
      }

      if (jamendoId) {
        const { data: existing } = await supabase.from('songs').select('id').eq('jamendo_id', jamendoId).maybeSingle();
        if (existing) return existing.id;
      }

      const artistId = await findOrCreateArtist(song.artist);
      const albumId = await findOrCreateAlbum(song.album, artistId, song.albumArt);

      const { data: created, error } = await supabase
        .from('songs')
        .insert({
          title: song.title,
          artist_id: artistId,
          album_id: albumId,
          youtube_id: youtubeId || null,
          jamendo_id: jamendoId || null,
          audio_url: song.audioUrl || (youtubeId ? `https://www.youtube.com/watch?v=${youtubeId}` : ''),
          album_art_url: song.albumArt || null,
          duration_seconds: song.durationSeconds || 0,
        })
        .select('id')
        .single();

      if (error?.code === '23505') {
        const field = youtubeId ? 'youtube_id' : 'jamendo_id';
        const value = youtubeId || jamendoId;
        const { data: retry } = await supabase.from('songs').select('id').eq(field as 'youtube_id', value as string).single();
        return retry.id;
      }

      if (error) throw error;
      return created.id;
    },
  });
}