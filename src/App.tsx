import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/context/AuthContext";
import { PlayerProvider } from "@/context/PlayerContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { BottomNav } from "@/components/BottomNav";
import { MiniPlayer } from "@/components/MiniPlayer";
import { FullPlayer } from "@/components/FullPlayer";
import { VideoPlayerModal } from "@/components/VideoPlayerModal";
import Home from "./pages/Home";
import Explore from "./pages/Explore";
import Library from "./pages/Library";
import Samples from "./pages/Samples";
import AuthPage from "./pages/AuthPage";
import SearchPage from "./pages/SearchPage";
import PlaylistDetail from "./pages/PlaylistDetail";
import Settings from "./pages/Settings";
import ArtistPage from "./pages/ArtistPage";
import LikedSongs from "./pages/LikedSongs";
import ListeningHistory from "./pages/ListeningHistory";
import AlbumPage from "./pages/AlbumPage";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <ThemeProvider>
        <AuthProvider>
          <PlayerProvider>
            <Toaster />
            <Sonner />
            <BrowserRouter>
              <div className="relative min-h-screen bg-background">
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
                  <Route path="/artist/:id" element={<ArtistPage />} />
                  <Route path="/album/:id" element={<AlbumPage />} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
                <MiniPlayer />
                <BottomNav />
                <FullPlayer />
                <VideoPlayerModal />
              </div>
            </BrowserRouter>
          </PlayerProvider>
        </AuthProvider>
      </ThemeProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
