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
import { OfflineLibrary } from '@/components/OfflineLibrary';
import { usePlaylists } from '@/hooks/usePlaylists';
import { useLikedSongs } from '@/hooks/useLikedSongs';
import { useListeningHistory } from '@/hooks/useListeningHistory';
import { useCollaborativePlaylists } from '@/hooks/usePlaylistCollaborators';
import { useAuth } from '@/context/AuthContext';
import { usePlayer } from '@/context/PlayerContext';
import { SongRowSkeleton } from '@/components/SkeletonLoaders';
import {
  Heart, ListMusic, Music, Plus, LogIn, Play, ChevronDown, MoreVertical,
  Clock, Search, ThumbsUp, Bookmark, X, Import, Users, Sparkles, Shuffle, FolderOpen,
  Grid3X3, List, Download, Smartphone, Library as LibraryIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Song } from '@/types/music';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { hapticPress } from '@/utils/haptics';

export default function Library() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { playSong, setQueue, currentSong, isPlaying } = usePlayer();
  const [showCreatePlaylist, setShowCreatePlaylist] = useState(false);
  const [showImportMusic, setShowImportMusic] = useState(false);
  const [showAICover, setShowAICover] = useState<{ id: string; name: string } | null>(null);
  const [activeTab, setActiveTab] = useState('Playlists');
  const [showViewDropdown, setShowViewDropdown] = useState(false);
  const [viewMode, setViewMode] = useState<'Library' | 'Downloads' | 'Device files'>('Library');
  const [layoutMode, setLayoutMode] = useState<'grid' | 'list'>('grid');
  const [sortBy, setSortBy] = useState('Recent activity');
  const [showNewMenu, setShowNewMenu] = useState(false);

  const { data: playlists, isLoading: playlistsLoading } = usePlaylists();
  const { data: likedSongs, isLoading: likedLoading } = useLikedSongs();
  const { data: history, isLoading: historyLoading } = useListeningHistory();
  const { data: collaborativePlaylists = [] } = useCollaborativePlaylists();

  const isLoading = playlistsLoading || likedLoading || historyLoading;
  const tabs = ['Playlists', 'Podcasts', 'Songs', 'Albums', 'Artists'];

  const likedSongsList: Song[] = likedSongs?.map(ls => {
    const songData = (ls as any).songs;
    return {
      id: ls.song_id,
      title: songData?.title || 'Unknown',
      artist: songData?.artists?.name || 'Unknown Artist',
      album: songData?.albums?.title || 'Album',
      duration: songData?.duration_seconds
        ? `${Math.floor(songData.duration_seconds / 60)}:${(songData.duration_seconds % 60).toString().padStart(2, '0')}`
        : '0:00',
      albumArt: songData?.album_art_url || '',
      audioUrl: songData?.audio_url || '',
    };
  }).filter(s => s.title !== 'Unknown') || [];

  const recentlyPlayed: Song[] = history?.slice(0, 10).map(h => {
    const songData = (h as any).songs;
    return {
      id: h.song_id,
      title: songData?.title || 'Unknown',
      artist: songData?.artists?.name || 'Unknown Artist',
      album: songData?.albums?.title || 'Album',
      duration: songData?.duration_seconds
        ? `${Math.floor(songData.duration_seconds / 60)}:${(songData.duration_seconds % 60).toString().padStart(2, '0')}`
        : '0:00',
      albumArt: songData?.album_art_url || '',
      audioUrl: songData?.audio_url || '',
    };
  }).filter(s => s.title !== 'Unknown') || [];

  const getUserInitial = () => {
    if (!user) return 'G';
    return user.email?.charAt(0).toUpperCase() || 'U';
  };

  const viewModeIcons = {
    'Library': <ListMusic className="w-5 h-5" />,
    'Downloads': <Download className="w-5 h-5" />,
    'Device files': <Smartphone className="w-5 h-5" />,
  };

  if (!user) {
    return (
      <div className="min-h-screen" style={{ paddingBottom: '200px' }}>
        <div className="flex flex-col items-center justify-center px-5 py-20 text-center">
          <div className="w-20 h-20 rounded-2xl bg-muted flex items-center justify-center mb-5">
            <Music className="w-10 h-10 text-muted-foreground" />
          </div>
          <h2 className="text-2xl font-bold mb-2">Your Library</h2>
          <p className="text-sm text-muted-foreground mb-6 max-w-xs">Sign in to see your playlists, liked songs, and history.</p>
          <Button onClick={() => navigate('/auth')} className="gap-2 rounded-2xl px-8 h-12">
            <LogIn className="w-4 h-4" />
            Sign In
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ paddingBottom: '200px' }}>
      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-5 pb-2 safe-area-top">
        <button
          onClick={() => { hapticPress(); setShowViewDropdown(true); }}
          className="flex items-center gap-1.5"
        >
          <h1 className="text-2xl font-extrabold text-foreground tracking-tight">
            {viewMode === 'Library' ? 'Library' : viewMode}
          </h1>
          <ChevronDown className="w-5 h-5 text-muted-foreground mt-0.5" />
        </button>
        <div className="flex items-center gap-2">
          <button onClick={() => { hapticPress(); navigate('/library/history'); }} className="p-2.5 rounded-full hover:bg-muted transition-colors">
            <Clock className="w-5 h-5 text-foreground" />
          </button>
          <button onClick={() => { hapticPress(); navigate('/search'); }} className="p-2.5 rounded-full hover:bg-muted transition-colors">
            <Search className="w-5 h-5 text-foreground" />
          </button>
          <button onClick={() => { hapticPress(); navigate('/profile'); }} className="touch-manipulation">
            <Avatar className="w-8 h-8 ring-2 ring-border">
              <AvatarImage src={undefined} />
              <AvatarFallback className="bg-muted text-muted-foreground text-xs font-bold">
                {getUserInitial()}
              </AvatarFallback>
            </Avatar>
          </button>
        </div>
      </div>

      {/* Pending Invites Banner */}
      <div className="px-5">
        <PendingInvites />
      </div>

      {/* Filter Chips */}
      <div className="flex gap-2.5 overflow-x-auto scrollbar-hide px-5 py-3">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => { hapticPress(); setActiveTab(tab); }}
            className={cn(
              "px-5 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-all duration-200 flex-shrink-0 border",
              activeTab === tab
                ? "bg-foreground text-background border-foreground"
                : "bg-transparent border-border text-foreground hover:border-foreground/40"
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Sort Dropdown + View Toggle */}
      <div className="flex items-center justify-between px-5 py-2">
        <button onClick={() => hapticPress()} className="flex items-center gap-1.5 text-sm text-muted-foreground font-medium">
          {sortBy}
          <ChevronDown className="w-4 h-4" />
        </button>
        <button
          onClick={() => { hapticPress(); setLayoutMode(layoutMode === 'grid' ? 'list' : 'grid'); }}
          className="p-1.5 rounded-full hover:bg-muted transition-colors"
        >
          {layoutMode === 'grid' ? <List className="w-5 h-5 text-muted-foreground" /> : <Grid3X3 className="w-5 h-5 text-muted-foreground" />}
        </button>
      </div>

      {/* View Mode Content */}
      {viewMode === 'Downloads' && (
        <div className="px-5 py-4">
          <OfflineLibrary />
        </div>
      )}

      {viewMode === 'Device files' && (
        <div className="px-5 py-4">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
              <Smartphone className="w-6 h-6 text-primary" />
            </div>
            <div>
              <p className="text-lg font-bold text-foreground">Device Files</p>
              <p className="text-xs text-muted-foreground">Import and play audio from your device</p>
            </div>
          </div>
          <LocalAudioImport inline />
        </div>
      )}

      {viewMode === 'Library' && (
        <>
          {isLoading ? (
            <div className="px-5 space-y-2">
              {Array.from({ length: 6 }).map((_, idx) => <SongRowSkeleton key={idx} />)}
            </div>
          ) : (
            <>
              {/* Playlists Tab */}
              {activeTab === 'Playlists' && (
                <div className="px-5 space-y-6">
                  {/* Collaborative Playlists Section */}
                  {collaborativePlaylists.length > 0 && (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-primary" />
                        <h3 className="text-sm font-bold text-foreground">Shared with you</h3>
                      </div>
                      <div className={cn(layoutMode === 'grid' ? "grid grid-cols-2 gap-3" : "space-y-2")}>
                        {collaborativePlaylists.map((collab: any) => (
                          layoutMode === 'grid' ? (
                            <button
                              key={collab.id}
                              onClick={() => { hapticPress(); navigate(`/playlist/${collab.playlist?.id}`); }}
                              className="text-left"
                            >
                              <div className="aspect-square rounded-2xl overflow-hidden mb-2 bg-muted relative">
                                {collab.playlist?.cover_url ? (
                                  <img src={collab.playlist.cover_url} alt={collab.playlist?.name} className="w-full h-full object-cover" />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center" style={{ background: 'linear-gradient(135deg, hsl(200, 70%, 60%), hsl(260, 60%, 55%))' }}>
                                    <Users className="w-12 h-12 text-white/80" />
                                  </div>
                                )}
                                <div className="absolute top-2 right-2 bg-black/50 rounded-full p-1">
                                  <Users className="w-3 h-3 text-white" />
                                </div>
                              </div>
                              <p className="text-sm font-bold text-foreground truncate">{collab.playlist?.name}</p>
                              <p className="text-xs text-muted-foreground truncate mt-0.5">
                                By {collab.playlist?.owner?.username || 'Unknown'} • {collab.role}
                              </p>
                            </button>
                          ) : (
                            <button
                              key={collab.id}
                              onClick={() => { hapticPress(); navigate(`/playlist/${collab.playlist?.id}`); }}
                              className="flex items-center gap-3 w-full py-2 text-left"
                            >
                              <div className="w-12 h-12 rounded-xl overflow-hidden bg-muted flex-shrink-0">
                                {collab.playlist?.cover_url ? (
                                  <img src={collab.playlist.cover_url} alt={collab.playlist?.name} className="w-full h-full object-cover" />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center" style={{ background: 'linear-gradient(135deg, hsl(200, 70%, 60%), hsl(260, 60%, 55%))' }}>
                                    <Users className="w-5 h-5 text-white/80" />
                                  </div>
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-bold text-foreground truncate">{collab.playlist?.name}</p>
                                <p className="text-xs text-muted-foreground truncate">By {collab.playlist?.owner?.username || 'Unknown'}</p>
                              </div>
                            </button>
                          )
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Your Playlists */}
                  <div className={cn(layoutMode === 'grid' ? "grid grid-cols-2 gap-3" : "space-y-1")}>
                    {/* Liked Music Card */}
                    {layoutMode === 'grid' ? (
                      <button onClick={() => { hapticPress(); navigate('/library/liked'); }} className="text-left">
                        <div className="aspect-square rounded-2xl flex items-center justify-center mb-2 overflow-hidden" style={{ background: 'linear-gradient(135deg, hsl(280, 70%, 70%), hsl(330, 80%, 65%))' }}>
                          <ThumbsUp className="w-16 h-16 text-white/90" fill="currentColor" />
                        </div>
                        <p className="text-sm font-bold text-foreground">Liked music</p>
                        <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                          <span className="inline-block w-2 h-2">📌</span> Auto playlist
                        </p>
                      </button>
                    ) : (
                      <button onClick={() => { hapticPress(); navigate('/library/liked'); }} className="flex items-center gap-3 w-full py-2.5 text-left">
                        <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: 'linear-gradient(135deg, hsl(280, 70%, 70%), hsl(330, 80%, 65%))' }}>
                          <ThumbsUp className="w-5 h-5 text-white/90" fill="currentColor" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-foreground">Liked music</p>
                          <p className="text-xs text-muted-foreground">Auto playlist • {likedSongsList.length} songs</p>
                        </div>
                      </button>
                    )}

                    {/* User Playlists */}
                    {playlists?.map((playlist) => (
                      layoutMode === 'grid' ? (
                        <div key={playlist.id} className="relative group">
                          <button
                            onClick={() => { hapticPress(); navigate(`/playlist/${playlist.id}`); }}
                            className="text-left w-full"
                          >
                            <div className="aspect-square rounded-2xl overflow-hidden mb-2 bg-muted">
                              {playlist.cover_url ? (
                                <img src={playlist.cover_url} alt={playlist.name} className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full grid grid-cols-2 gap-0.5 p-0.5 bg-muted">
                                  {[0, 1, 2, 3].map(i => (
                                    <div key={i} className="bg-muted-foreground/10 rounded" />
                                  ))}
                                </div>
                              )}
                            </div>
                            <p className="text-sm font-bold text-foreground truncate">{playlist.name}</p>
                            <p className="text-xs text-muted-foreground truncate mt-0.5">
                              Playlist • {user?.email?.split('@')[0]}
                            </p>
                          </button>
                          <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={(e) => { e.stopPropagation(); hapticPress(); setShowAICover({ id: playlist.id, name: playlist.name }); }}
                              className="p-1.5 rounded-full bg-black/50 text-white"
                              title="Generate AI cover"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="absolute bottom-10 right-0">
                            <CollaboratorDialog
                              playlistId={playlist.id}
                              playlistName={playlist.name}
                              ownerId={playlist.user_id}
                              currentUserId={user?.id}
                            />
                          </div>
                        </div>
                      ) : (
                        <button
                          key={playlist.id}
                          onClick={() => { hapticPress(); navigate(`/playlist/${playlist.id}`); }}
                          className="flex items-center gap-3 w-full py-2.5 text-left"
                        >
                          <div className="w-12 h-12 rounded-xl overflow-hidden bg-muted flex-shrink-0">
                            {playlist.cover_url ? (
                              <img src={playlist.cover_url} alt={playlist.name} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full grid grid-cols-2 gap-0.5 p-0.5 bg-muted">
                                {[0, 1, 2, 3].map(i => (
                                  <div key={i} className="bg-muted-foreground/10 rounded" />
                                ))}
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-foreground truncate">{playlist.name}</p>
                            <p className="text-xs text-muted-foreground truncate">Playlist • {user?.email?.split('@')[0]}</p>
                          </div>
                          <MoreVertical className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                        </button>
                      )
                    ))}

                    {/* Episodes for Later */}
                    {layoutMode === 'grid' ? (
                      <button className="text-left">
                        <div className="aspect-square rounded-2xl flex items-center justify-center mb-2" style={{ background: 'linear-gradient(135deg, hsl(30, 60%, 70%), hsl(260, 40%, 65%))' }}>
                          <Bookmark className="w-16 h-16 text-white/70" />
                        </div>
                        <p className="text-sm font-bold text-foreground">Episodes for later</p>
                        <p className="text-xs text-muted-foreground mt-0.5">Episodes that you save for later</p>
                      </button>
                    ) : (
                      <button className="flex items-center gap-3 w-full py-2.5 text-left">
                        <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: 'linear-gradient(135deg, hsl(30, 60%, 70%), hsl(260, 40%, 65%))' }}>
                          <Bookmark className="w-5 h-5 text-white/70" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-foreground">Episodes for later</p>
                          <p className="text-xs text-muted-foreground">Saved episodes</p>
                        </div>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Songs Tab */}
              {activeTab === 'Songs' && likedSongsList.length > 0 && (
                <div className="px-3">
                  {likedSongsList.map((song) => (
                    <SongRow key={song.id} song={song} />
                  ))}
                </div>
              )}
              {activeTab === 'Songs' && likedSongsList.length === 0 && (
                <div className="text-center py-16 px-5">
                  <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-4">
                    <Music className="w-8 h-8 text-muted-foreground" />
                  </div>
                  <p className="text-muted-foreground text-sm">No songs yet</p>
                  <p className="text-muted-foreground text-xs mt-1">Start listening to build your collection</p>
                </div>
              )}

              {/* Artists/Albums tab */}
              {(activeTab === 'Artists' || activeTab === 'Albums') && recentlyPlayed.length > 0 && (
                <div className="px-3">
                  {recentlyPlayed.map((song, idx) => (
                    <SongRow key={`${song.id}-${idx}`} song={song} />
                  ))}
                </div>
              )}
              {(activeTab === 'Artists' || activeTab === 'Albums') && recentlyPlayed.length === 0 && (
                <div className="text-center py-16 px-5">
                  <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-4">
                    <Music className="w-8 h-8 text-muted-foreground" />
                  </div>
                  <p className="text-muted-foreground text-sm">Nothing here yet</p>
                </div>
              )}

              {/* Podcasts tab placeholder */}
              {activeTab === 'Podcasts' && (
                <div className="text-center py-16 px-5">
                  <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-4">
                    <Music className="w-8 h-8 text-muted-foreground" />
                  </div>
                  <p className="text-muted-foreground text-sm">No podcasts yet</p>
                  <p className="text-muted-foreground text-xs mt-1">Subscribe to podcasts to see them here</p>
                </div>
              )}
            </>
          )}
        </>
      )}

      {/* + New FAB with expanded menu */}
      <div className="fixed bottom-24 right-5 z-30 flex flex-col items-end gap-2">
        {showNewMenu && (
          <div className="flex flex-col gap-2 animate-in slide-in-from-bottom-2 duration-200">
            <button
              onClick={() => { hapticPress(); setShowNewMenu(false); setShowCreatePlaylist(true); }}
              className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-card border border-border text-foreground text-sm font-medium active:scale-95 transition-transform"
              style={{ boxShadow: '0 4px 16px hsla(0, 0%, 0%, 0.12)' }}
            >
              <ListMusic className="w-4 h-4" />
              New Playlist
            </button>
            <BlendPlaylistDialog
              trigger={
                <button
                  onClick={() => { hapticPress(); setShowNewMenu(false); }}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-card border border-border text-foreground text-sm font-medium active:scale-95 transition-transform"
                  style={{ boxShadow: '0 4px 16px hsla(0, 0%, 0%, 0.12)' }}
                >
                  <Shuffle className="w-4 h-4" />
                  Blend with Friends
                </button>
              }
            />
            <LocalAudioImport
              trigger={
                <button
                  onClick={() => { hapticPress(); setShowNewMenu(false); }}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-card border border-border text-foreground text-sm font-medium active:scale-95 transition-transform"
                  style={{ boxShadow: '0 4px 16px hsla(0, 0%, 0%, 0.12)' }}
                >
                  <FolderOpen className="w-4 h-4" />
                  Local Files
                </button>
              }
            />
            <button
              onClick={() => { hapticPress(); setShowNewMenu(false); setShowImportMusic(true); }}
              className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-card border border-border text-foreground text-sm font-medium active:scale-95 transition-transform"
              style={{ boxShadow: '0 4px 16px hsla(0, 0%, 0%, 0.12)' }}
            >
              <Import className="w-4 h-4" />
              Import Music
            </button>
          </div>
        )}
        <button
          onClick={() => { hapticPress(); setShowNewMenu(!showNewMenu); }}
          className={cn(
            "flex items-center gap-2 px-5 py-3 rounded-full bg-card border border-border text-foreground font-semibold text-sm active:scale-95 transition-all",
            showNewMenu && "rotate-45"
          )}
          style={{ boxShadow: '0 4px 16px hsla(0, 0%, 0%, 0.12)' }}
        >
          <Plus className={cn("w-5 h-5 transition-transform", showNewMenu && "rotate-0")} />
          {!showNewMenu && 'New'}
        </button>
      </div>

      {/* Click-away for new menu */}
      {showNewMenu && (
        <div className="fixed inset-0 z-20" onClick={() => setShowNewMenu(false)} />
      )}

      {/* View My dropdown sheet */}
      {showViewDropdown && (
        <div className="fixed inset-0 z-50" onClick={() => setShowViewDropdown(false)}>
          <div className="absolute inset-0 bg-black/40" />
          <div
            className="absolute bottom-0 left-0 right-0 bg-card rounded-t-3xl p-5 animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <p className="text-lg font-bold text-foreground">View my</p>
              <button onClick={() => setShowViewDropdown(false)} className="p-2 rounded-full hover:bg-muted">
                <X className="w-5 h-5" />
              </button>
            </div>
            {(['Library', 'Downloads', 'Device files'] as const).map((option) => (
              <button
                key={option}
                onClick={() => { setViewMode(option); setShowViewDropdown(false); hapticPress(); }}
                className="flex items-center gap-3 w-full py-4 text-left"
              >
                <div className={cn("w-8 h-8 rounded-full flex items-center justify-center", viewMode === option ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground")}>
                  {viewModeIcons[option]}
                </div>
                <span className={cn("text-base flex-1", viewMode === option ? "font-bold text-foreground" : "text-muted-foreground")}>{option}</span>
                {viewMode === option && (
                  <svg className="w-5 h-5 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12" /></svg>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      <CreatePlaylistModal isOpen={showCreatePlaylist} onClose={() => setShowCreatePlaylist(false)} />
      <ImportMusicDialog isOpen={showImportMusic} onClose={() => setShowImportMusic(false)} />
      {showAICover && (
        <AIPlaylistCoverDialog
          isOpen={true}
          onClose={() => setShowAICover(null)}
          playlistId={showAICover.id}
          playlistName={showAICover.name}
        />
      )}
    </div>
  );
}
