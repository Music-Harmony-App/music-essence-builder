import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from '@/components/Header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { 
  User, Music, Clock, Heart, LogOut, Loader2, Camera, 
  Edit3, Share2, Settings, ListMusic, TrendingUp, Award
} from 'lucide-react';
import { toast } from 'sonner';
import { useLikedSongs } from '@/hooks/useLikedSongs';
import { useListeningHistory } from '@/hooks/useListeningHistory';
import { usePlaylists } from '@/hooks/usePlaylists';
import { cn } from '@/lib/utils';

export default function Profile() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const { data: likedSongs } = useLikedSongs();
  const { data: history } = useListeningHistory();
  const { data: playlists } = usePlaylists();
  
  const [username, setUsername] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [bio, setBio] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    if (!user) {
      navigate('/auth');
      return;
    }
    
    fetchProfile();
  }, [user, navigate]);

  const fetchProfile = async () => {
    if (!user) return;
    
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('username, avatar_url')
        .eq('user_id', user.id)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching profile:', error);
      }
      
      if (data) {
        setUsername(data.username || '');
        setAvatarUrl(data.avatar_url || '');
      }
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!user) return;
    
    setIsSaving(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          username: username.trim() || null,
          avatar_url: avatarUrl.trim() || null,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', user.id);

      if (error) throw error;
      toast.success('Profile updated!');
      setIsEditing(false);
    } catch (error: any) {
      toast.error('Failed to update profile: ' + error.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const handleShare = async () => {
    try {
      await navigator.share({
        title: `${username || 'VibeStream User'}'s Profile`,
        text: 'Check out my music taste on VibeStream!',
        url: window.location.href,
      });
    } catch {
      toast.success('Profile link copied!');
    }
  };

  // Calculate stats
  const totalListeningMinutes = Math.round(
    (history?.reduce((acc, h) => acc + (h.play_duration_seconds || 0), 0) || 0) / 60
  );
  const totalListeningHours = Math.round(totalListeningMinutes / 60);

  // Find top artist from history
  const artistCounts: Record<string, number> = {};
  history?.forEach(h => {
    const artist = (h as any).songs?.artists?.name;
    if (artist) {
      artistCounts[artist] = (artistCounts[artist] || 0) + 1;
    }
  });
  const topArtist = Object.entries(artistCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'None yet';

  const stats = [
    { icon: Heart, label: 'Liked', value: likedSongs?.length || 0, color: 'text-red-500' },
    { icon: ListMusic, label: 'Playlists', value: playlists?.length || 0, color: 'text-primary' },
    { icon: Clock, label: 'Hours', value: totalListeningHours, color: 'text-blue-500' },
  ];

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-36 bg-background">
      {/* Hero Header */}
      <div className="relative">
        <div className="h-32 bg-gradient-to-br from-primary via-primary/80 to-primary/60" />
        
        {/* Profile Card */}
        <div className="px-4 -mt-16">
          <div className="bg-card rounded-2xl border border-border p-4 shadow-lg">
            <div className="flex items-start gap-4">
              {/* Avatar */}
              <div className="relative flex-shrink-0">
                <div className="w-20 h-20 rounded-full bg-secondary overflow-hidden border-4 border-background">
                  {avatarUrl ? (
                    <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary to-primary/70">
                      <User className="w-8 h-8 text-primary-foreground" />
                    </div>
                  )}
                </div>
                <button 
                  onClick={() => setIsEditing(true)}
                  className="absolute -bottom-1 -right-1 w-7 h-7 bg-primary rounded-full flex items-center justify-center border-2 border-background"
                >
                  <Camera className="w-3.5 h-3.5 text-primary-foreground" />
                </button>
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <h1 className="text-xl font-bold truncate">
                  {username || user?.email?.split('@')[0] || 'Music Lover'}
                </h1>
                <p className="text-sm text-muted-foreground truncate">{user?.email}</p>
                {bio && <p className="text-sm text-foreground/80 mt-1 line-clamp-2">{bio}</p>}
              </div>

              {/* Actions */}
              <div className="flex gap-1">
                <button onClick={handleShare} className="icon-button">
                  <Share2 className="w-5 h-5 text-muted-foreground" />
                </button>
                <button onClick={() => navigate('/settings')} className="icon-button">
                  <Settings className="w-5 h-5 text-muted-foreground" />
                </button>
              </div>
            </div>

            {/* Stats Row */}
            <div className="flex justify-around mt-5 pt-4 border-t border-border">
              {stats.map((stat) => {
                const Icon = stat.icon;
                return (
                  <div key={stat.label} className="text-center">
                    <div className="flex items-center justify-center gap-1 mb-1">
                      <Icon className={cn("w-4 h-4", stat.color)} />
                      <span className="text-xl font-bold">{stat.value}</span>
                    </div>
                    <span className="text-xs text-muted-foreground">{stat.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="px-4 py-6 space-y-6">
        {/* Listening Insights */}
        <section className="bg-gradient-to-br from-secondary/80 to-secondary/40 rounded-2xl p-4 border border-border">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-5 h-5 text-primary" />
            <h2 className="font-semibold">Listening Insights</h2>
          </div>
          
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-background/60 rounded-xl p-3">
              <p className="text-xs text-muted-foreground mb-1">Top Artist</p>
              <p className="font-medium truncate">{topArtist}</p>
            </div>
            <div className="bg-background/60 rounded-xl p-3">
              <p className="text-xs text-muted-foreground mb-1">Total Plays</p>
              <p className="font-medium">{history?.length || 0}</p>
            </div>
            <div className="bg-background/60 rounded-xl p-3">
              <p className="text-xs text-muted-foreground mb-1">Time Listened</p>
              <p className="font-medium">{totalListeningHours}h {totalListeningMinutes % 60}m</p>
            </div>
            <div className="bg-background/60 rounded-xl p-3">
              <p className="text-xs text-muted-foreground mb-1">Songs Liked</p>
              <p className="font-medium">{likedSongs?.length || 0}</p>
            </div>
          </div>
        </section>

        {/* Edit Profile Modal/Section */}
        {isEditing && (
          <section className="bg-secondary/30 rounded-2xl p-4 border border-border animate-fade-in">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-primary" />
                <h2 className="font-semibold">Edit Profile</h2>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setIsEditing(false)}>
                Cancel
              </Button>
            </div>
            
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="username">Username</Label>
                <Input
                  id="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter your username"
                  className="bg-background"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="avatar">Avatar URL</Label>
                <Input
                  id="avatar"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  placeholder="https://example.com/avatar.jpg"
                  className="bg-background"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="bio">Bio</Label>
                <Textarea
                  id="bio"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Tell us about your music taste..."
                  className="bg-background resize-none"
                  rows={3}
                />
              </div>

              <Button onClick={handleSaveProfile} disabled={isSaving} className="w-full rounded-xl">
                {isSaving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                Save Changes
              </Button>
            </div>
          </section>
        )}

        {/* Quick Actions */}
        <section className="space-y-3">
          <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">Quick Actions</h2>
          
          <button
            onClick={() => navigate('/library/liked')}
            className="w-full flex items-center gap-4 p-4 bg-secondary/50 rounded-xl border border-border hover:bg-secondary transition-colors"
          >
            <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center">
              <Heart className="w-5 h-5 text-red-500" />
            </div>
            <div className="flex-1 text-left">
              <p className="font-medium">Liked Songs</p>
              <p className="text-sm text-muted-foreground">{likedSongs?.length || 0} songs</p>
            </div>
          </button>

          <button
            onClick={() => navigate('/library/history')}
            className="w-full flex items-center gap-4 p-4 bg-secondary/50 rounded-xl border border-border hover:bg-secondary transition-colors"
          >
            <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center">
              <Clock className="w-5 h-5 text-blue-500" />
            </div>
            <div className="flex-1 text-left">
              <p className="font-medium">Listening History</p>
              <p className="text-sm text-muted-foreground">{history?.length || 0} plays</p>
            </div>
          </button>
        </section>

        {/* Sign Out */}
        <Button
          variant="outline"
          onClick={handleSignOut}
          className="w-full rounded-xl border-destructive/30 text-destructive hover:bg-destructive/10"
        >
          <LogOut className="w-4 h-4 mr-2" />
          Sign Out
        </Button>
      </div>
    </div>
  );
}