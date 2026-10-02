# Project architecture rules

- Keep installability manifest-only and separate from app-shell caching; no new service worker without an explicit offline-cache request.
- YouTube playback must use the visible official IFrame player; never provide hidden/background audio-only playback for YouTube tracks.
- Store Muse conversation threads and messages in user-scoped Supabase tables so history follows signed-in users across devices.