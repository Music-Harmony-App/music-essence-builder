import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import {
  Shield, Users, Bell, Settings, BarChart3, Flag, Power, Trash2,
  Plus, Eye, EyeOff, AlertTriangle, CheckCircle, XCircle, RefreshCw,
  Megaphone, Ban, UserCheck, Activity, Database, ChevronRight,
  MessageSquare, CheckSquare, Square, DollarSign, ArrowDownToLine, Bug,
} from 'lucide-react';
import { cn } from '@/lib/utils';

type Tab = 'overview' | 'users' | 'announcements' | 'flags' | 'settings' | 'comments' | 'earnings' | 'bugs';

interface UserProfile {
  user_id: string;
  username: string | null;
  avatar_url: string | null;
  created_at: string;
}

interface Announcement {
  id: string;
  title: string;
  message: string;
  type: string;
  active: boolean;
  created_at: string;
  expires_at: string | null;
}

interface UserFlag {
  id: string;
  user_id: string;
  flag_type: string;
  reason: string | null;
  created_at: string;
}

interface AppSetting {
  key: string;
  value: string;
}

interface CommentItem {
  id: string;
  user_id: string;
  content: string;
  target_type: string;
  target_id: string;
  created_at: string;
  likes_count: number;
  username?: string;
}

export default function AdminDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [flags, setFlags] = useState<UserFlag[]>([]);
  const [settings, setSettings] = useState<AppSetting[]>([]);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [selectedComments, setSelectedComments] = useState<Set<string>>(new Set());
  const [withdrawalRequests, setWithdrawalRequests] = useState<any[]>([]);
  const [stats, setStats] = useState({ totalUsers: 0, totalSongs: 0, totalPlaylists: 0, totalPlays: 0 });
  const [loading, setLoading] = useState(true);

  const [newTitle, setNewTitle] = useState('');
  const [newMessage, setNewMessage] = useState('');
  const [newType, setNewType] = useState('info');

  useEffect(() => {
    if (!user) { navigate('/auth'); return; }
    const checkAdmin = async () => {
      const { data } = await supabase.rpc('has_role', { _user_id: user.id, _role: 'admin' });
      if (!data) { toast.error('Access denied. Admin role required.'); navigate('/'); return; }
      setIsAdmin(true);
      loadData();
    };
    checkAdmin();
  }, [user, navigate]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [usersRes, announcementsRes, flagsRes, settingsRes, songsCount, playlistsCount, playsCount, commentsRes, withdrawalsRes] = await Promise.all([
        supabase.from('profiles').select('*').order('created_at', { ascending: false }),
        supabase.from('announcements').select('*').order('created_at', { ascending: false }),
        supabase.from('user_flags').select('*').order('created_at', { ascending: false }),
        supabase.from('app_settings').select('*'),
        supabase.from('songs').select('id', { count: 'exact', head: true }),
        supabase.from('playlists').select('id', { count: 'exact', head: true }),
        supabase.from('listening_history').select('id', { count: 'exact', head: true }),
        supabase.from('comments').select('*, profiles!comments_user_id_fkey(username)').order('created_at', { ascending: false }).limit(100),
        supabase.from('withdrawal_requests').select('*').order('created_at', { ascending: false }),
      ]);

      setUsers((usersRes.data as UserProfile[]) || []);
      setAnnouncements((announcementsRes.data as Announcement[]) || []);
      setFlags((flagsRes.data as UserFlag[]) || []);
      setSettings((settingsRes.data as AppSetting[]) || []);
      setComments((commentsRes.data || []).map((c: any) => ({ ...c, username: c.profiles?.username || 'Unknown' })));
      setWithdrawalRequests(withdrawalsRes.data || []);
      setStats({
        totalUsers: usersRes.data?.length || 0,
        totalSongs: songsCount.count || 0,
        totalPlaylists: playlistsCount.count || 0,
        totalPlays: playsCount.count || 0,
      });
    } catch (err) {
      console.error('Admin load error:', err);
    }
    setLoading(false);
  };

  const createAnnouncement = async () => {
    if (!newTitle.trim() || !newMessage.trim()) { toast.error('Title and message required'); return; }
    const { error } = await supabase.from('announcements').insert({ title: newTitle, message: newMessage, type: newType });
    if (error) { toast.error(error.message); return; }
    toast.success('Announcement created!');
    setNewTitle(''); setNewMessage('');
    loadData();
  };

  const toggleAnnouncement = async (id: string, active: boolean) => {
    await supabase.from('announcements').update({ active: !active }).eq('id', id);
    loadData();
  };

  const deleteAnnouncement = async (id: string) => {
    await supabase.from('announcements').delete().eq('id', id);
    toast.success('Deleted');
    loadData();
  };

  const flagUser = async (userId: string, reason: string) => {
    await supabase.from('user_flags').insert({ user_id: userId, flag_type: 'blocked', reason, flagged_by: user?.id });
    toast.success('User flagged');
    loadData();
  };

  const removeFlag = async (flagId: string) => {
    await supabase.from('user_flags').delete().eq('id', flagId);
    toast.success('Flag removed');
    loadData();
  };

  const updateSetting = async (key: string, value: string) => {
    await supabase.from('app_settings').update({ value, updated_at: new Date().toISOString() }).eq('key', key);
    toast.success(`Setting "${key}" updated`);
    loadData();
  };

  const deleteComment = async (id: string) => {
    await supabase.from('comments').delete().eq('id', id);
    toast.success('Comment deleted');
    loadData();
  };

  const deleteSelectedComments = async () => {
    if (selectedComments.size === 0) return;
    for (const id of selectedComments) {
      await supabase.from('comments').delete().eq('id', id);
    }
    toast.success(`Deleted ${selectedComments.size} comments`);
    setSelectedComments(new Set());
    loadData();
  };

  const toggleCommentSelect = (id: string) => {
    setSelectedComments(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const flagCommentUser = async (userId: string) => {
    await supabase.from('user_flags').insert({ user_id: userId, flag_type: 'comment_abuse', reason: 'Flagged from comment moderation', flagged_by: user?.id });
    toast.success('User flagged for comment abuse');
  };

  const updateWithdrawalStatus = async (id: string, status: string) => {
    await supabase.from('withdrawal_requests').update({ status }).eq('id', id);
    toast.success(`Withdrawal ${status}`);
    loadData();
  };

  if (isAdmin === null) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <RefreshCw className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const tabs: { id: Tab; label: string; icon: any }[] = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'bugs', label: 'Bugs', icon: Bug },
    { id: 'comments', label: 'Comments', icon: MessageSquare },
    { id: 'earnings', label: 'Earnings', icon: DollarSign },
    { id: 'announcements', label: 'Announce', icon: Megaphone },
    { id: 'flags', label: 'Flags', icon: Flag },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const maintenanceMode = settings.find(s => s.key === 'maintenance_mode')?.value === 'true';

  return (
    <div className="min-h-screen bg-background pb-8">
      {/* Header */}
      <div className="bg-gradient-to-b from-primary/20 to-background px-4 pt-6 pb-4 safe-area-top">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
              <Shield className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-foreground">Admin Dashboard</h1>
              <p className="text-xs text-muted-foreground">Manage your app</p>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={() => navigate('/')} className="rounded-full">← App</Button>
        </div>
        <div className="flex gap-1 overflow-x-auto scrollbar-hide">
          {tabs.map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all flex-shrink-0",
                  activeTab === tab.id ? "bg-primary text-primary-foreground" : "bg-muted/60 text-muted-foreground hover:bg-muted"
                )}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="px-4 space-y-4">
        {loading && (
          <div className="flex justify-center py-8">
            <RefreshCw className="w-6 h-6 animate-spin text-primary" />
          </div>
        )}

        {!loading && activeTab === 'overview' && (
          <>
            {maintenanceMode && (
              <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-destructive" />
                <span className="text-sm font-semibold text-destructive">Maintenance mode is ON</span>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Total Users', value: stats.totalUsers, icon: Users, color: 'text-blue-500' },
                { label: 'Songs', value: stats.totalSongs, icon: Database, color: 'text-green-500' },
                { label: 'Playlists', value: stats.totalPlaylists, icon: Activity, color: 'text-purple-500' },
                { label: 'Total Plays', value: stats.totalPlays, icon: BarChart3, color: 'text-orange-500' },
              ].map(stat => {
                const Icon = stat.icon;
                return (
                  <div key={stat.label} className="glass-card p-4 rounded-2xl">
                    <Icon className={cn("w-5 h-5 mb-2", stat.color)} />
                    <p className="text-2xl font-extrabold text-foreground">{stat.value}</p>
                    <p className="text-xs text-muted-foreground">{stat.label}</p>
                  </div>
                );
              })}
            </div>
            <div className="glass-card p-4 rounded-2xl">
              <h3 className="font-bold text-sm mb-2">Quick Actions</h3>
              <div className="space-y-2">
                <Button variant="outline" size="sm" className="w-full justify-start gap-2 rounded-xl" onClick={() => setActiveTab('announcements')}>
                  <Megaphone className="w-4 h-4" /> Create Announcement
                </Button>
                <Button variant="outline" size="sm" className="w-full justify-start gap-2 rounded-xl" onClick={() => setActiveTab('comments')}>
                  <MessageSquare className="w-4 h-4" /> Moderate Comments ({comments.length})
                </Button>
                <Button
                  variant={maintenanceMode ? "destructive" : "outline"}
                  size="sm"
                  className="w-full justify-start gap-2 rounded-xl"
                  onClick={() => updateSetting('maintenance_mode', maintenanceMode ? 'false' : 'true')}
                >
                  <Power className="w-4 h-4" /> {maintenanceMode ? 'Disable Maintenance' : 'Enable Maintenance'}
                </Button>
                <Button variant="outline" size="sm" className="w-full justify-start gap-2 rounded-xl" onClick={loadData}>
                  <RefreshCw className="w-4 h-4" /> Refresh Data
                </Button>
              </div>
            </div>
          </>
        )}

        {!loading && activeTab === 'users' && (
          <div className="space-y-2">
            <h3 className="font-bold text-sm text-muted-foreground mb-2">{users.length} users</h3>
            {users.map(u => {
              const isBlocked = flags.some(f => f.user_id === u.user_id && f.flag_type === 'blocked');
              return (
                <div key={u.user_id} className="glass-card p-3 rounded-2xl flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
                    <span className="text-sm font-bold text-muted-foreground">{u.username?.charAt(0).toUpperCase() || '?'}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">{u.username || 'No username'}</p>
                    <p className="text-[10px] text-muted-foreground">Joined {new Date(u.created_at).toLocaleDateString()}</p>
                  </div>
                  {isBlocked ? (
                    <span className="px-2 py-1 rounded-full bg-destructive/10 text-destructive text-[10px] font-bold flex items-center gap-1">
                      <Ban className="w-3 h-3" /> Blocked
                    </span>
                  ) : (
                    <Button variant="ghost" size="sm" className="h-7 text-xs rounded-full" onClick={() => flagUser(u.user_id, 'Blocked by admin')}>
                      <Ban className="w-3 h-3 mr-1" /> Block
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* COMMENTS MODERATION TAB */}
        {!loading && activeTab === 'comments' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-muted-foreground">{comments.length} comments</h3>
              {selectedComments.size > 0 && (
                <Button size="sm" variant="destructive" className="rounded-full gap-1.5 h-8" onClick={deleteSelectedComments}>
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete {selectedComments.size}
                </Button>
              )}
            </div>

            {comments.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">No comments yet</p>}
            {comments.map(c => (
              <div key={c.id} className={cn("glass-card p-3 rounded-2xl", selectedComments.has(c.id) && "ring-2 ring-primary")}>
                <div className="flex items-start gap-3">
                  <button onClick={() => toggleCommentSelect(c.id)} className="mt-1 flex-shrink-0">
                    {selectedComments.has(c.id) ? (
                      <CheckSquare className="w-4 h-4 text-primary" />
                    ) : (
                      <Square className="w-4 h-4 text-muted-foreground" />
                    )}
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-bold text-foreground">{c.username}</span>
                      <span className="text-[10px] text-muted-foreground px-1.5 py-0.5 rounded bg-muted">{c.target_type}</span>
                      <span className="text-[10px] text-muted-foreground">❤️ {c.likes_count}</span>
                    </div>
                    <p className="text-sm text-foreground">{c.content}</p>
                    <p className="text-[10px] text-muted-foreground mt-1">{new Date(c.created_at).toLocaleString()}</p>
                  </div>
                  <div className="flex gap-1 flex-shrink-0">
                    <button onClick={() => flagCommentUser(c.user_id)} className="p-1.5 rounded-full hover:bg-muted" title="Flag user">
                      <Flag className="w-3.5 h-3.5 text-yellow-500" />
                    </button>
                    <button onClick={() => deleteComment(c.id)} className="p-1.5 rounded-full hover:bg-destructive/10" title="Delete comment">
                      <Trash2 className="w-3.5 h-3.5 text-destructive" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* EARNINGS TAB */}
        {!loading && activeTab === 'earnings' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="glass-card p-4 rounded-2xl">
                <DollarSign className="w-5 h-5 text-green-500 mb-2" />
                <p className="text-2xl font-extrabold text-foreground">{withdrawalRequests.length}</p>
                <p className="text-xs text-muted-foreground">Withdrawal Requests</p>
              </div>
              <div className="glass-card p-4 rounded-2xl">
                <ArrowDownToLine className="w-5 h-5 text-primary mb-2" />
                <p className="text-2xl font-extrabold text-foreground">
                  ${(withdrawalRequests.filter(w => w.status === 'pending').reduce((s: number, w: any) => s + w.amount_cents, 0) / 100).toFixed(2)}
                </p>
                <p className="text-xs text-muted-foreground">Pending Payouts</p>
              </div>
            </div>

            <h3 className="font-bold text-sm text-muted-foreground">Withdrawal Requests</h3>
            {withdrawalRequests.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">No withdrawal requests</p>}
            {withdrawalRequests.map(w => (
              <div key={w.id} className="glass-card p-3 rounded-2xl">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <p className="text-sm font-semibold text-foreground">${(w.amount_cents / 100).toFixed(2)}</p>
                    <p className="text-[10px] text-muted-foreground">{w.user_id.slice(0, 8)}... • {w.bank_name} • {w.account_number}</p>
                  </div>
                  <span className={cn(
                    "text-[10px] font-bold px-2 py-0.5 rounded-full",
                    w.status === 'completed' ? "bg-green-500/10 text-green-500" :
                    w.status === 'failed' ? "bg-destructive/10 text-destructive" :
                    w.status === 'processing' ? "bg-blue-500/10 text-blue-500" :
                    "bg-yellow-500/10 text-yellow-500"
                  )}>{w.status}</span>
                </div>
                <p className="text-[10px] text-muted-foreground mb-2">{new Date(w.created_at).toLocaleString()}</p>
                {w.status === 'pending' && (
                  <div className="flex gap-2">
                    <Button size="sm" className="h-7 text-xs rounded-full flex-1 gap-1" onClick={() => updateWithdrawalStatus(w.id, 'processing')}>
                      <CheckCircle className="w-3 h-3" /> Approve
                    </Button>
                    <Button size="sm" variant="destructive" className="h-7 text-xs rounded-full flex-1 gap-1" onClick={() => updateWithdrawalStatus(w.id, 'failed')}>
                      <XCircle className="w-3 h-3" /> Reject
                    </Button>
                  </div>
                )}
                {w.status === 'processing' && (
                  <Button size="sm" className="h-7 text-xs rounded-full w-full gap-1" onClick={() => updateWithdrawalStatus(w.id, 'completed')}>
                    <CheckCircle className="w-3 h-3" /> Mark Completed
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}

        {!loading && activeTab === 'announcements' && (
          <div className="space-y-4">
            <div className="glass-card p-4 rounded-2xl space-y-3">
              <h3 className="font-bold text-sm flex items-center gap-2"><Plus className="w-4 h-4" /> New Announcement</h3>
              <Input placeholder="Title" value={newTitle} onChange={e => setNewTitle(e.target.value)} className="rounded-xl" />
              <textarea placeholder="Message" value={newMessage} onChange={e => setNewMessage(e.target.value)} className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm min-h-[80px] resize-none" />
              <div className="flex gap-2">
                {['info', 'warning', 'success'].map(t => (
                  <button key={t} onClick={() => setNewType(t)} className={cn("px-3 py-1.5 rounded-full text-xs font-semibold capitalize", newType === t ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>{t}</button>
                ))}
              </div>
              <Button onClick={createAnnouncement} className="w-full rounded-xl gap-2">
                <Megaphone className="w-4 h-4" /> Publish
              </Button>
            </div>
            {announcements.map(a => (
              <div key={a.id} className="glass-card p-3 rounded-2xl">
                <div className="flex items-start justify-between mb-1">
                  <div className="flex items-center gap-2">
                    {a.active ? <CheckCircle className="w-4 h-4 text-green-500" /> : <XCircle className="w-4 h-4 text-muted-foreground" />}
                    <span className="text-sm font-bold">{a.title}</span>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => toggleAnnouncement(a.id, a.active)} className="p-1 rounded hover:bg-muted">
                      {a.active ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                    <button onClick={() => deleteAnnouncement(a.id)} className="p-1 rounded hover:bg-destructive/10">
                      <Trash2 className="w-3.5 h-3.5 text-destructive" />
                    </button>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">{a.message}</p>
                <p className="text-[10px] text-muted-foreground mt-1">{new Date(a.created_at).toLocaleString()}</p>
              </div>
            ))}
          </div>
        )}

        {!loading && activeTab === 'flags' && (
          <div className="space-y-2">
            <h3 className="font-bold text-sm text-muted-foreground mb-2">{flags.length} flags</h3>
            {flags.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">No flags yet</p>}
            {flags.map(f => (
              <div key={f.id} className="glass-card p-3 rounded-2xl flex items-center gap-3">
                <Flag className={cn("w-5 h-5 flex-shrink-0", f.flag_type === 'blocked' ? 'text-destructive' : 'text-yellow-500')} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold">{f.flag_type} — {f.user_id.slice(0, 8)}...</p>
                  <p className="text-xs text-muted-foreground">{f.reason || 'No reason'}</p>
                </div>
                <Button variant="ghost" size="sm" className="h-7 text-xs rounded-full" onClick={() => removeFlag(f.id)}>
                  <UserCheck className="w-3 h-3 mr-1" /> Unflag
                </Button>
              </div>
            ))}
          </div>
        )}

        {/* BUG REPORTS TAB */}
        {!loading && activeTab === 'bugs' && (
          <div className="space-y-3">
            <h3 className="font-bold text-sm text-muted-foreground">
              Bug Reports ({flags.filter(f => f.flag_type === 'bug_report').length})
            </h3>
            {flags.filter(f => f.flag_type === 'bug_report').length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-8">No bug reports yet 🎉</p>
            )}
            {flags
              .filter(f => f.flag_type === 'bug_report')
              .map(f => {
                let bugData: any = {};
                try { bugData = JSON.parse(f.reason || '{}'); } catch {}
                return (
                  <div key={f.id} className="glass-card p-4 rounded-2xl">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Bug className="w-4 h-4 text-destructive" />
                        <span className="text-sm font-bold text-foreground">{bugData.title || 'Untitled Bug'}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        {bugData.category && (
                          <span className="px-2 py-0.5 rounded-full bg-muted text-[10px] font-bold text-muted-foreground">{bugData.category}</span>
                        )}
                        <button onClick={() => removeFlag(f.id)} className="p-1.5 rounded-full hover:bg-destructive/10">
                          <Trash2 className="w-3.5 h-3.5 text-destructive" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-foreground mb-2">{bugData.description || 'No description'}</p>
                    <div className="text-[10px] text-muted-foreground space-y-0.5">
                      <p>Reported: {new Date(f.created_at).toLocaleString()}</p>
                      {bugData.url && <p>Page: {bugData.url}</p>}
                      {bugData.userAgent && <p className="truncate">Browser: {bugData.userAgent.substring(0, 80)}...</p>}
                    </div>
                  </div>
                );
              })}
          </div>
        )}

        {!loading && activeTab === 'settings' && (
          <div className="space-y-3">
            {settings.map(s => (
              <div key={s.key} className="glass-card p-4 rounded-2xl">
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">{s.key.replace(/_/g, ' ')}</label>
                {s.key === 'maintenance_mode' ? (
                  <div className="mt-2 flex items-center gap-3">
                    <Button variant={s.value === 'true' ? 'destructive' : 'outline'} size="sm" className="rounded-full gap-2" onClick={() => updateSetting(s.key, s.value === 'true' ? 'false' : 'true')}>
                      <Power className="w-4 h-4" /> {s.value === 'true' ? 'ON — Click to Disable' : 'OFF — Click to Enable'}
                    </Button>
                  </div>
                ) : (
                  <div className="mt-2 flex gap-2">
                    <Input defaultValue={s.value} id={`setting-${s.key}`} className="rounded-xl text-sm" />
                    <Button size="sm" className="rounded-xl" onClick={() => {
                      const input = document.getElementById(`setting-${s.key}`) as HTMLInputElement;
                      if (input) updateSetting(s.key, input.value);
                    }}>Save</Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
