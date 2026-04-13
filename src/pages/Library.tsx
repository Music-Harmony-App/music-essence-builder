import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PlaylistCard } from '@/components/PlaylistCard';
import { SongRow } from '@/components/SongRow';
import { CreatePlaylistModal } from '@/components/CreatePlaylistModal';
import { PendingInvites } from '@/components/PendingInvites';
import { AIPlaylistCoverDialog } from '@/components/AIPlaylistCoverDialog';
import { ImportMusicDialog } from '@/components/ImportMusicDialog';
import { CollaboratorDialog } from '@/components/CollaboratorDialog';
import { BlendPlaylistDialog } from '@/components/BlendPlaylistDialog';
import { LocalAudioImport } from '@/components/LocalAudioImport';
import { usePlaylists } from '@/hooks/usePlaylists';
import { useLikedSongs } from '@/hooks/useLikedSongs';
import { useListeningHistory } from '@/hooks/useListeningHistory';
import { useCollaborativePlaylists } from '@/hooks/usePlaylistCollaborators';
import { useAuth } from '@/context/AuthContext';
import { usePlayer } from '@/context/PlayerContext';
import { SongRowSkeleton } from '@/components/SkeletonLoaders';
import {
  Heart, ListMusic, Music, Plus, LogIn, Play, MoreVertical,
  Clock, Search, ThumbsUp, Shuffle, FolderOpen, Import, Users,
  Grid3X3, List,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Song } from '@/types/music';
import { hapticPress } from '@/utils/haptics';

export default function Library() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { playSong, setQueue } = usePlayer();
  const [showCreatePlaylist, setShowCreatePlaylist] = useState(false);
  const [showImportMusic, setShowImportMusic] = useState(false);
  const [showAICover, setShowAICover] = useState<{ id: string; name: string } | null>(null);
  const [activeTab, setActiveTab] = useState('Playlists');
  const [layoutMode, setLayoutMode] = useState<'grid' | 'list'>('grid');
  const [showNewMenu, setShowNewMenu] = useState(false);

  const { data: playlists, isLoading: playlistsLoading } = usePlaylists();
  const { data: likedSongs, isLoading: likedLoading } = useLikedSongs();
  const { data: history, isLoading: historyLoading } = useListeningHistory();
  const { data: collaborativePlaylists = [] } = useCollaborativePlaylists();

  const isLoading = playlistsLoading || likedLoading || historyLoading;
  const tabs = ['Playlists', 'Songs', 'Albums', 'Artists'];

  const likedSongsList: Song[] = likedSongs?.map(ls => {
    const songData = (ls as any).songs;
    return {
      id: ls.song_id, title: songData?.title || 'Unknown',
      artist: songData?.artists?.name || 'Unknown Artist',
      album: songData?.albums?.title || 'Album',
      duration: songData?.duration_seconds
        ? `${Math.floor(songData.duration_seconds / 60)}:${(songData.duration_seconds % 60).toString().padStart(2, '0')}` : '0:00',
      albumArt: songData?.album_art_url || '', audioUrl: songData?.audio_url || '',
    };
  }).filter(s => s.title !== 'Unknown') || [];

  const recentlyPlayed: Song[] = history?.slice(0, 10).map(h => {
    const songData = (h as any).songs;
    return {
      id: h.song_id, title: songData?.title || 'Unknown',
      artist: songData?.artists?.name || 'Unknown Artist',
      album: songData?.albums?.title || 'Album',
      duration: songData?.duration_seconds
        ? `${Math.floor(songData.duration_seconds / 60)}:${(songData.duration_seconds % 60).toString().padStart(2, '0')}` : '0:00',
      albumArt: songData?.album_art_url || '', audioUrl: songData?.audio_url || '',
    };
  }).filter(s => s.title !== 'Unknown') || [];

  if (!user) {
    return (
      <div className="min-h-screen pb-36">
        <div className="flex flex-col items-center justify-center px-5 py-20 text-center">
          <div className="w-20 h-20 rounded-2xl bg-muted flex items-center justify-center mb-5">
            <Music className="w-10 h-10 text-muted-foreground" />
          </div>
          <h2 className="text-2xl font-bold mb-2">Your Library</h2>
          <p className="text-sm text-muted-foreground mb-6 max-w-xs">Sign in to see your playlists, liked songs, and history.</p>
          <Button onClick={() => navigate('/auth')} className="gap-2 rounded-xl px-8 h-12">
            <LogIn className="w-4 h-4" />Sign In
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-36">
      {/* Header */}
      <div className="flex items-center justify-between px-4 pt-3 pb-1 safe-area-top">
        <h1 className="text-[22px] font-extrabold text-foreground tracking-tight">Library</h1>
        <div className="flex items-center gap-0.5">
          <button onClick={() => { hapticPress(); navigate('/library/history'); }} className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-muted">
            <Clock className="w-[22px] h-[22px] text-foreground" />
          </button>
          <button onClick={() => { hapticPress(); navigate('/search'); }} className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-muted">
            <Search className="w-[22px] h-[22px] text-foreground" />
          </button>
        </div>
      </div>

      <div className="px-4"><PendingInvites /></div>

      {/* Filter chips */}
      <div className="flex gap-2 overflow-x-auto scrollbar-hide px-4 py-2.5">
        {tabs.map((tab) => (
          <button key={tab} onClick={() => { hapticPress(); setActiveTab(tab); }}
            className={cn(
              "px-4 py-1.5 rounded-full text-[13px] font-semibold whitespace-nowrap flex-shrink-0 transition-all border",
              activeTab === tab
                ? "bg-foreground text-background border-foreground"
                : "bg-transparent border-border text-foreground"
            )}>
            {tab}
          </button>
        ))}
      </div>

      {/* Layout toggle */}
      <div className="flex items-center justify-end px-4 pb-1">
        <button onClick={() => { hapticPress(); setLayoutMode(layoutMode === 'grid' ? 'list' : 'grid'); }}
          className="p-1.5 rounded-full hover:bg-muted">
          {layoutMode === 'grid' ? <List className="w-5 h-5 text-muted-foreground" /> : <Grid3X3 className="w-5 h-5 text-muted-foreground" />}
        </button>
      </div>

      {isLoading ? (
        <div className="px-4 space-y-2">{Array.from({ length: 5 }).map((_, i) => <SongRowSkeleton key={i} />)}</div>
      ) : (
        <>
          {/* Playlists Tab */}
          {activeTab === 'Playlists' && (
            <div className="px-4 space-y-4">
              {/* Collaborative */}
              {collaborativePlaylists.length > 0 && (
                <div>
                  <div className="flex items-center gap-1.5 mb-2">
                    <Users className="w-3.5 h-3.5 text-primary" />
                    <h3 className="text-[13px] font-bold text-foreground">Shared with you</h3>
                  </div>
                  <div className={cn(layoutMode === 'grid' ? "grid grid-cols-2 gap-3" : "space-y-1")}>
                    {collaborativePlaylists.map((collab: any) =>
                      layoutMode === 'grid' ? (
                        <button key={collab.id} onClick={() => navigate(`/playlist/${collab.playlist?.id}`)} className="text-left">
                          <div className="aspect-square rounded-xl overflow-hidden mb-1.5 bg-muted">
                            {collab.playlist?.cover_url ? (
                              <img src={collab.playlist.cover_url} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-sky-400 to-indigo-500">
                                <Users className="w-10 h-10 text-white/80" />
                              </div>
                            )}
                          </div>
                          <p className="text-[13px] font-semibold text-foreground truncate">{collab.playlist?.name}</p>
                          <p className="text-[11px] text-muted-foreground truncate">{collab.role}</p>
                        </button>
                      ) : (
                        <button key={collab.id} onClick={() => navigate(`/playlist/${collab.playlist?.id}`)} className="flex items-center gap-3 w-full py-2 text-left">
                          <div className="w-11 h-11 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                            {collab.playlist?.cover_url ? (
                              <img src={collab.playlist.cover_url} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-sky-400 to-indigo-500">
                                <Users className="w-5 h-5 text-white/80" />
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-[13px] font-semibold text-foreground truncate">{collab.playlist?.name}</p>
                            <p className="text-[11px] text-muted-foreground truncate">{collab.role}</p>
                          </div>
                        </button>
                      )
                    )}
                  </div>
                </div>
              )}

              {/* User playlists */}
              <div className={cn(layoutMode === 'grid' ? "grid grid-cols-2 gap-3" : "space-y-1")}>
                {/* Liked Music */}
                {layoutMode === 'grid' ? (
                  <button onClick={() => navigate('/library/liked')} className="text-left">
                    <div className="aspect-square rounded-xl flex items-center justify-center mb-1.5 bg-gradient-to-br from-violet-400 to-pink-500">
                      <ThumbsUp className="w-14 h-14 text-white/90" fill="currentColor" />
                    </div>
                    <p className="text-[13px] font-semibold text-foreground">Liked Music</p>
                    <p className="text-[11px] text-muted-foreground">{likedSongsList.length} songs</p>
                  </button>
                ) : (
                  <button onClick={() => navigate('/library/liked')} className="flex items-center gap-3 w-full py-2 text-left">
                    <div className="w-11 h-11 rounded-lg flex items-center justify-center flex-shrink-0 bg-gradient-to-br from-violet-400 to-pink-500">
                      <ThumbsUp className="w-5 h-5 text-white/90" fill="currentColor" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-semibold text-foreground">Liked Music</p>
                      <p className="text-[11px] text-muted-foreground">{likedSongsList.length} songs</p>
                    </div>
                  </button>
                )}

                {playlists?.map((playlist) =>
                  layoutMode === 'grid' ? (
                    <div key={playlist.id} className="relative group">
                      <button onClick={() => navigate(`/playlist/${playlist.id}`)} className="text-left w-full">
                        <div className="aspect-square rounded-xl overflow-hidden mb-1.5 bg-muted">
                          {playlist.cover_url ? (
                            <img src={playlist.cover_url} alt={playlist.name} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full grid grid-cols-2 gap-0.5 p-0.5 bg-muted">
                              {[0,1,2,3].map(i => <div key={i} className="bg-muted-foreground/10 rounded" />)}
                            </div>
                          )}
                        </div>
                        <p className="text-[13px] font-semibold text-foreground truncate">{playlist.name}</p>
                        <p className="text-[11px] text-muted-foreground truncate">Playlist</p>
                      </button>
                    </div>
                  ) : (
                    <button key={playlist.id} onClick={() => navigate(`/playlist/${playlist.id}`)} className="flex items-center gap-3 w-full py-2 text-left">
                      <div className="w-11 h-11 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                        {playlist.cover_url ? (
                          <img src={playlist.cover_url} alt={playlist.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full grid grid-cols-2 gap-0.5 p-0.5 bg-muted">
                            {[0,1,2,3].map(i => <div key={i} className="bg-muted-foreground/10 rounded" />)}
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[13px] font-semibold text-foreground truncate">{playlist.name}</p>
                        <p className="text-[11px] text-muted-foreground">Playlist</p>
                      </div>
                      <MoreVertical className="w-4 h-4 text-muted-foreground/50" />
                    </button>
                  )
                )}
              </div>
            </div>
          )}

          {/* Songs Tab */}
          {activeTab === 'Songs' && (
            likedSongsList.length > 0 ? (
              <div className="px-3">{likedSongsList.map(song => <SongRow key={song.id} song={song} />)}</div>
            ) : (
              <div className="text-center py-16 px-5">
                <div className="w-14 h-14 rounded-xl bg-muted flex items-center justify-center mx-auto mb-3">
                  <Music className="w-7 h-7 text-muted-foreground" />
                </div>
                <p className="text-muted-foreground text-sm">No songs yet</p>
              </div>
            )
          )}

          {/* Artists / Albums Tab */}
          {(activeTab === 'Artists' || activeTab === 'Albums') && (
            recentlyPlayed.length > 0 ? (
              <div className="px-3">{recentlyPlayed.map((song, idx) => <SongRow key={`${song.id}-${idx}`} song={song} />)}</div>
            ) : (
              <div className="text-center py-16 px-5">
                <div className="w-14 h-14 rounded-xl bg-muted flex items-center justify-center mx-auto mb-3">
                  <Music className="w-7 h-7 text-muted-foreground" />
                </div>
                <p className="text-muted-foreground text-sm">Nothing here yet</p>
              </div>
            )
          )}
        </>
      )}

      {/* FAB */}
      <div className="fixed bottom-24 right-4 z-30 flex flex-col items-end gap-2">
        {showNewMenu && (
          <div className="flex flex-col gap-2 animate-in slide-in-from-bottom-2 duration-200">
            <button onClick={() => { hapticPress(); setShowNewMenu(false); setShowCreatePlaylist(true); }}
              className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-card border border-border text-foreground text-sm font-medium active:scale-95"
              style={{ boxShadow: 'var(--shadow-md)' }}>
              <ListMusic className="w-4 h-4" />New Playlist
            </button>
            <BlendPlaylistDialog trigger={
              <button onClick={() => { hapticPress(); setShowNewMenu(false); }}
                className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-card border border-border text-foreground text-sm font-medium active:scale-95"
                style={{ boxShadow: 'var(--shadow-md)' }}>
                <Shuffle className="w-4 h-4" />Blend
              </button>
            } />
            <LocalAudioImport trigger={
              <button onClick={() => { hapticPress(); setShowNewMenu(false); }}
                className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-card border border-border text-foreground text-sm font-medium active:scale-95"
                style={{ boxShadow: 'var(--shadow-md)' }}>
                <FolderOpen className="w-4 h-4" />Local Files
              </button>
            } />
            <button onClick={() => { hapticPress(); setShowNewMenu(false); setShowImportMusic(true); }}
              className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-card border border-border text-foreground text-sm font-medium active:scale-95"
              style={{ boxShadow: 'var(--shadow-md)' }}>
              <Import className="w-4 h-4" />Import
            </button>
          </div>
        )}
        <button onClick={() => { hapticPress(); setShowNewMenu(!showNewMenu); }}
          className="flex items-center gap-2 px-5 py-3 rounded-full bg-primary text-primary-foreground font-semibold text-sm active:scale-95"
          style={{ boxShadow: 'var(--shadow-button)' }}>
          <Plus className={cn("w-5 h-5 transition-transform", showNewMenu && "rotate-45")} />
          {!showNewMenu && 'New'}
        </button>
      </div>
      {showNewMenu && <div className="fixed inset-0 z-20" onClick={() => setShowNewMenu(false)} />}

      <CreatePlaylistModal isOpen={showCreatePlaylist} onClose={() => setShowCreatePlaylist(false)} />
      <ImportMusicDialog isOpen={showImportMusic} onClose={() => setShowImportMusic(false)} />
      {showAICover && (
        <AIPlaylistCoverDialog isOpen={true} onClose={() => setShowAICover(null)}
          playlistId={showAICover.id} playlistName={showAICover.name} />
      )}
    </div>
  );
}
