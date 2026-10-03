import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/context/AuthContext";
import { PlayerProvider } from "@/context/PlayerContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { SettingsProvider } from "@/context/SettingsContext";
import { AIChatProvider } from "@/context/AIChatContext";
import { BottomNav } from "@/components/BottomNav";
import { DesktopSidebar } from "@/components/DesktopSidebar";
import { MiniPlayer } from "@/components/MiniPlayer";
import { FullPlayer } from "@/components/FullPlayer";
import { VideoPlayerModal } from "@/components/VideoPlayerModal";
import { AIChatFAB, AIChatModal } from "@/components/AIChatModal";
import { MediaSessionProvider } from "@/components/MediaSessionProvider";
import { OfflineIndicator } from "@/components/OfflineIndicator";
import { ScrollToTop } from "@/components/ScrollToTop";
import Home from "./pages/Home";
import Explore from "./pages/Explore";
import Library from "./pages/Library";
import Samples from "./pages/Samples";
import AuthPage from "./pages/AuthPage";
import SearchPage from "./pages/SearchPage";
import PlaylistDetail from "./pages/PlaylistDetail";
import Settings from "./pages/Settings";
import Profile from "./pages/Profile";
import ArtistPage from "./pages/ArtistPage";
import LikedSongs from "./pages/LikedSongs";
import ListeningHistory from "./pages/ListeningHistory";
import AlbumPage from "./pages/AlbumPage";
import CommunityMixes from "./pages/CommunityMixes";
import Terms from "./pages/Terms";
import Privacy from "./pages/Privacy";
import NotFound from "./pages/NotFound";
import AdminDashboard from "./pages/AdminDashboard";
import Earnings from "./pages/Earnings";
import ArtistPortal from "./pages/ArtistPortal";
import Reels from "./pages/Reels";
import Albums from "./pages/Albums";
import MuseThreadPage from "./pages/MuseThreadPage";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <BrowserRouter>
      <ThemeProvider>
        <SettingsProvider>
          <AuthProvider>
            <PlayerProvider>
              <AIChatProvider>
                <Toaster />
                <Sonner />
                  <ScrollToTop />
                  <div className="relative min-h-screen bg-background overflow-x-hidden">
                    <OfflineIndicator />
                    <DesktopSidebar />
                    <main className="md:ml-64">
                    <Routes>
                      <Route path="/" element={<Home />} />
                      <Route path="/explore" element={<Explore />} />
                      <Route path="/library" element={<Library />} />
                      <Route path="/library/liked" element={<LikedSongs />} />
                      <Route path="/library/history" element={<ListeningHistory />} />
                      <Route path="/samples" element={<Samples />} />
                      <Route path="/auth" element={<AuthPage />} />
                      <Route path="/search" element={<SearchPage />} />
                      <Route path="/playlist/:id" element={<PlaylistDetail />} />
                      <Route path="/settings" element={<Settings />} />
                      <Route path="/profile" element={<Profile />} />
                      <Route path="/artist/:id" element={<ArtistPage />} />
                      <Route path="/album/:id" element={<AlbumPage />} />
                      <Route path="/community" element={<CommunityMixes />} />
                      <Route path="/admin" element={<AdminDashboard />} />
                      <Route path="/earnings" element={<Earnings />} />
                      <Route path="/artist-portal" element={<ArtistPortal />} />
                      <Route path="/reels" element={<Reels />} />
                      <Route path="/albums" element={<Albums />} />
                      <Route path="/muse/:threadId" element={<MuseThreadPage />} />
                      <Route path="/terms" element={<Terms />} />
                      <Route path="/privacy" element={<Privacy />} />
                      <Route path="*" element={<NotFound />} />
                    </Routes>
                    </main>
                    <MediaSessionProvider>
                      <MiniPlayer />
                      <BottomNav />
                      <FullPlayer />
                      <VideoPlayerModal />
                      <AIChatFAB />
                      <AIChatModal />
                    </MediaSessionProvider>
                  </div>
              </AIChatProvider>
            </PlayerProvider>
          </AuthProvider>
        </SettingsProvider>
      </ThemeProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;