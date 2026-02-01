-- Create playlist_collaborators table for shared editing
CREATE TABLE public.playlist_collaborators (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  playlist_id UUID NOT NULL REFERENCES public.playlists(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'editor' CHECK (role IN ('editor', 'viewer')),
  invited_by UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  invited_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  accepted_at TIMESTAMP WITH TIME ZONE,
  UNIQUE (playlist_id, user_id)
);

-- Enable RLS
ALTER TABLE public.playlist_collaborators ENABLE ROW LEVEL SECURITY;

-- Policy: Playlist owners can manage collaborators
CREATE POLICY "Playlist owners can manage collaborators"
ON public.playlist_collaborators
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM playlists 
    WHERE playlists.id = playlist_collaborators.playlist_id 
    AND playlists.user_id = auth.uid()
  )
);

-- Policy: Users can view their own collaborator invites
CREATE POLICY "Users can view their collaborations"
ON public.playlist_collaborators
FOR SELECT
USING (user_id = auth.uid());

-- Policy: Users can accept/update their own invites
CREATE POLICY "Users can accept their invites"
ON public.playlist_collaborators
FOR UPDATE
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

-- Update playlist_songs RLS to allow collaborators to add/remove songs
DROP POLICY IF EXISTS "Users can add songs to their own playlists" ON public.playlist_songs;
CREATE POLICY "Users can add songs to their playlists or collaborations"
ON public.playlist_songs
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM playlists WHERE playlists.id = playlist_songs.playlist_id AND playlists.user_id = auth.uid()
  )
  OR
  EXISTS (
    SELECT 1 FROM playlist_collaborators 
    WHERE playlist_collaborators.playlist_id = playlist_songs.playlist_id 
    AND playlist_collaborators.user_id = auth.uid()
    AND playlist_collaborators.role = 'editor'
    AND playlist_collaborators.accepted_at IS NOT NULL
  )
);

DROP POLICY IF EXISTS "Users can remove songs from their own playlists" ON public.playlist_songs;
CREATE POLICY "Users can remove songs from their playlists or collaborations"
ON public.playlist_songs
FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM playlists WHERE playlists.id = playlist_songs.playlist_id AND playlists.user_id = auth.uid()
  )
  OR
  EXISTS (
    SELECT 1 FROM playlist_collaborators 
    WHERE playlist_collaborators.playlist_id = playlist_songs.playlist_id 
    AND playlist_collaborators.user_id = auth.uid()
    AND playlist_collaborators.role = 'editor'
    AND playlist_collaborators.accepted_at IS NOT NULL
  )
);

-- Enable realtime for playlist_songs table
ALTER PUBLICATION supabase_realtime ADD TABLE playlist_songs;
ALTER PUBLICATION supabase_realtime ADD TABLE playlist_collaborators;