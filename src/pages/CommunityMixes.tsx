import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Users, Music, TrendingUp, Sparkles, Clock, ChevronLeft, Play, Activity, Headphones } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

interface PublicPlaylist {
  id: string;
  name: string;
  description: string | null;
  cover_url: string | null;
  created_at: string;
  user_id: string;
  owner_username?: string;
  song_count?: number;
}

interface RecentActivity {
  username: string;
  songTitle: string;
  artistName: string;
  albumArt: string;
  playedAt: string;
}

export default function CommunityMixes() {
  const navigate = useNavigate();
  const [playlists, setPlaylists] = useState<PublicPlaylist[]>([]);
  const [loading, setLoading] = useState(true);
  const [activityFeed, setActivityFeed] = useState<RecentActivity[]>([]);
  const [loadingActivity, setLoadingActivity] = useState(true);

  useEffect(() => {
    const fetchPublic = async () => {
      setLoading(true);
      const { data } = await supabase
        .from('playlists')
        .select('*, profiles!playlists_user_id_fkey(username)')
        .eq('is_public', true)
        .order('created_at', { ascending: false })
        .limit(50);

      if (data) {
        setPlaylists(data.map((p: any) => ({
          ...p,
          owner_username: p.profiles?.username || 'Unknown',
        })));
      }
      setLoading(false);
    };

    const fetchActivity = async () => {
      setLoadingActivity(true);
      try {
        // Get recent listening history from all users (public activity)
        const { data } = await supabase
          .from('listening_history')
          .select(`
            played_at,
            songs (
              title,
              album_art_url,
              artists (name)
            ),
            profiles!listening_history_user_id_fkey (username)
          `)
          .order('played_at', { ascending: false })
          .limit(20);

        if (data) {
          setActivityFeed(data.filter((d: any) => d.songs && d.profiles).map((d: any) => ({
            username: d.profiles?.username || 'Someone',
            songTitle: d.songs?.title || 'Unknown',
            artistName: d.songs?.artists?.name || 'Unknown',
            albumArt: d.songs?.album_art_url || '',
            playedAt: d.played_at,
          })));
        }
      } catch (err) {
        console.warn('Activity feed error:', err);
      }
      setLoadingActivity(false);
    };

    fetchPublic();
    fetchActivity();
  }, []);

  const newest = playlists.slice(0, 10);
  const trending = [...playlists].sort(() => Math.random() - 0.5).slice(0, 10);

  const formatTimeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  const PlaylistCard = ({ playlist }: { playlist: PublicPlaylist }) => (
    <button
      onClick={() => navigate(`/playlist/${playlist.id}`)}
      className="min-w-[150px] max-w-[150px] flex-shrink-0 text-left group"
    >
      <div className="aspect-square rounded-2xl overflow-hidden mb-2 bg-muted relative">
        {playlist.cover_url ? (
          <img src={playlist.cover_url} alt={playlist.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/30 to-accent/30">
            <Music className="w-10 h-10 text-muted-foreground" />
          </div>
        )}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
          <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center">
            <Play className="w-4 h-4 text-primary-foreground ml-0.5" fill="currentColor" />
          </div>
        </div>
      </div>
      <p className="text-sm font-bold text-foreground truncate">{playlist.name}</p>
      <p className="text-xs text-muted-foreground truncate mt-0.5">
        By {playlist.owner_username}
      </p>
    </button>
  );

  return (
    <div className="min-h-screen bg-background" style={{ paddingBottom: '200px' }}>
      <div className="flex items-center gap-3 px-5 pt-5 pb-2 safe-area-top">
        <button onClick={() => navigate(-1)} className="p-2 rounded-full hover:bg-muted">
          <ChevronLeft className="w-5 h-5 text-foreground" />
        </button>
        <div>
          <h1 className="text-xl font-extrabold text-foreground">Community</h1>
          <p className="text-xs text-muted-foreground">Discover public playlists & see what others are listening to</p>
        </div>
      </div>

      {/* Activity Feed */}
      <section className="py-4">
        <div className="flex items-center gap-2 px-5 mb-3">
          <Activity className="w-5 h-5 text-primary" />
          <h2 className="text-base font-bold">Live Activity</h2>
        </div>
        {loadingActivity ? (
          <div className="flex items-center justify-center py-6">
            <Headphones className="w-6 h-6 text-muted-foreground animate-pulse" />
          </div>
        ) : activityFeed.length > 0 ? (
          <div className="space-y-1 px-5">
            {activityFeed.slice(0, 8).map((item, i) => (
              <div key={i} className="flex items-center gap-3 py-2.5 px-3 rounded-xl hover:bg-muted/40 transition-colors">
                <div className="w-10 h-10 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                  {item.albumArt ? (
                    <img src={item.albumArt} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Music className="w-4 h-4 text-muted-foreground" />
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-foreground truncate">
                    <span className="font-semibold">{item.username}</span>
                    <span className="text-muted-foreground"> listened to </span>
                    <span className="font-medium">{item.songTitle}</span>
                  </p>
                  <p className="text-[10px] text-muted-foreground">{item.artistName} • {formatTimeAgo(item.playedAt)}</p>
                </div>
                <Headphones className="w-4 h-4 text-muted-foreground flex-shrink-0" />
              </div>
            ))}
          </div>
        ) : (
          <p className="text-center text-sm text-muted-foreground py-4 px-5">No recent activity yet. Start listening!</p>
        )}
      </section>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Music className="w-8 h-8 text-muted-foreground animate-pulse" />
        </div>
      ) : playlists.length === 0 ? (
        <div className="text-center py-20 px-5">
          <Users className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
          <p className="text-lg font-bold text-foreground mb-1">No community playlists yet</p>
          <p className="text-sm text-muted-foreground">Be the first to share a public playlist!</p>
        </div>
      ) : (
        <>
          {/* Trending */}
          <section className="py-4">
            <div className="flex items-center gap-2 px-5 mb-3">
              <TrendingUp className="w-5 h-5 text-primary" />
              <h2 className="text-base font-bold">Trending Mixes</h2>
            </div>
            <div className="flex gap-3 overflow-x-auto scrollbar-hide px-5 pb-2">
              {trending.map(p => <PlaylistCard key={`t-${p.id}`} playlist={p} />)}
            </div>
          </section>

          {/* New */}
          <section className="py-4">
            <div className="flex items-center gap-2 px-5 mb-3">
              <Sparkles className="w-5 h-5 text-primary" />
              <h2 className="text-base font-bold">New Community Playlists</h2>
            </div>
            <div className="flex gap-3 overflow-x-auto scrollbar-hide px-5 pb-2">
              {newest.map(p => <PlaylistCard key={`n-${p.id}`} playlist={p} />)}
            </div>
          </section>

          {/* All */}
          <section className="px-5 py-4">
            <h2 className="text-base font-bold mb-3">All Public Playlists</h2>
            <div className="space-y-2">
              {playlists.map(p => (
                <button
                  key={p.id}
                  onClick={() => navigate(`/playlist/${p.id}`)}
                  className="flex items-center gap-3 w-full p-3 rounded-2xl hover:bg-muted/50 transition-colors text-left"
                >
                  <div className="w-12 h-12 rounded-xl overflow-hidden bg-muted flex-shrink-0">
                    {p.cover_url ? (
                      <img src={p.cover_url} alt={p.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/30 to-accent/30">
                        <Music className="w-5 h-5 text-muted-foreground" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-foreground truncate">{p.name}</p>
                    <p className="text-xs text-muted-foreground truncate">By {p.owner_username} • {new Date(p.created_at).toLocaleDateString()}</p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
