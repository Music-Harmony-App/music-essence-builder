-- Add youtube_id column to songs table for YouTube video references
ALTER TABLE public.songs 
ADD COLUMN IF NOT EXISTS youtube_id text;

-- Create index for faster YouTube ID lookups
CREATE INDEX IF NOT EXISTS idx_songs_youtube_id ON public.songs(youtube_id);

-- Add comment for documentation
COMMENT ON COLUMN public.songs.youtube_id IS 'YouTube video ID for playback integration';