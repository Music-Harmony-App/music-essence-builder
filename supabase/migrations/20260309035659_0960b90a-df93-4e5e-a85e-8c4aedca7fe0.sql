-- Fix comments.target_id: change from uuid to text so song IDs like 'jamendo-123' and 'yt-abc' work
ALTER TABLE public.comments ALTER COLUMN target_id TYPE text USING target_id::text;