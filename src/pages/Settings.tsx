import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Sun, Moon, Monitor, ChevronRight, LogOut, User, Bell, 
  Music, Info, Shield, Database, Volume2, Wifi, Eye, EyeOff,
  Trash2, Loader2, Sparkles, FileText, Clock, Palette, Globe
} from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import { useSettings, AudioQuality, DownloadQuality } from '@/context/SettingsContext';
import { cn } from '@/lib/utils';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { LANGUAGES, getLanguage, setLanguage, type SupportedLanguage } from '@/utils/i18n';

export default function Settings() {
  const navigate = useNavigate();
  const { theme, setTheme, accentColor, setAccentColor } = useTheme();
  const { user, signOut } = useAuth();
  const { settings, updateSetting, clearCache, getCacheSize, resetSettings } = useSettings();
  const [cacheSize, setCacheSize] = useState(0);
  const [isClearing, setIsClearing] = useState(false);
  const [isClearingHistory, setIsClearingHistory] = useState(false);
  const [currentLang, setCurrentLang] = useState<SupportedLanguage>(getLanguage());

  useEffect(() => {
    getCacheSize().then(setCacheSize);
  }, [getCacheSize]);

  const themeOptions = [
    { id: 'light' as const, label: 'Light', icon: Sun },
    { id: 'dark' as const, label: 'Dark', icon: Moon },
    { id: 'system' as const, label: 'System', icon: Monitor },
  ];

  const audioQualityOptions: { id: AudioQuality; label: string; description: string }[] = [
    { id: 'low', label: 'Low', description: 'Uses less data' },
    { id: 'normal', label: 'Normal', description: 'Balanced quality' },
    { id: 'high', label: 'High', description: 'Best audio quality' },
  ];

  const accentColors = [
    { id: 'red' as const, label: 'Red', color: 'hsl(354, 80%, 64%)' },
    { id: 'blue' as const, label: 'Blue', color: 'hsl(217, 91%, 60%)' },
    { id: 'purple' as const, label: 'Purple', color: 'hsl(270, 70%, 60%)' },
    { id: 'green' as const, label: 'Green', color: 'hsl(142, 71%, 45%)' },
    { id: 'orange' as const, label: 'Orange', color: 'hsl(25, 95%, 53%)' },
    { id: 'pink' as const, label: 'Pink', color: 'hsl(340, 82%, 60%)' },
  ];

  const handleClearCache = async () => {
    setIsClearing(true);
    try {
      await clearCache();
      setCacheSize(0);
      toast.success('Cache cleared successfully');
    } catch {
      toast.error('Failed to clear cache');
    } finally {
      setIsClearing(false);
    }
  };

  const handleClearHistory = async () => {
    if (!user) {
      toast.error('Please sign in first');
      return;
    }

    setIsClearingHistory(true);
    try {
      const { error } = await supabase
        .from('listening_history')
        .delete()
        .eq('user_id', user.id);

      if (error) throw error;
      toast.success('Listening history cleared');
    } catch (error) {
      console.error('Failed to clear history:', error);
      toast.error('Failed to clear listening history');
    } finally {
      setIsClearingHistory(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const handleResetSettings = () => {
    resetSettings();
    setAccentColor('red');
    toast.success('Settings reset to defaults');
  };

  return (
    <div className="min-h-screen pb-32 bg-background">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-background/95 backdrop-blur-sm border-b border-border">
        <div className="flex items-center gap-4 px-4 py-4">
          <button 
            onClick={() => navigate(-1)}
            className="icon-button"
          >
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <h1 className="text-lg font-semibold">Settings</h1>
        </div>
      </header>

      <div className="px-4 py-6 space-y-6">
        {/* Theme Section */}
        <section>
          <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wide mb-3">
            Appearance
          </h2>
          <div className="bg-secondary/50 rounded-xl border border-border overflow-hidden">
            <div className="p-4">
              <p className="text-sm font-medium mb-3">Theme</p>
              <div className="flex gap-2">
                {themeOptions.map((option) => {
                  const Icon = option.icon;
                  const isActive = theme === option.id;
                  return (
                    <button
                      key={option.id}
                      onClick={() => setTheme(option.id)}
                      className={cn(
                        "flex-1 flex flex-col items-center gap-2 py-3 px-4 rounded-xl transition-all",
                        isActive 
                          ? "bg-primary text-primary-foreground" 
                          : "bg-background border border-border hover:bg-secondary"
                      )}
                    >
                      <Icon className="w-5 h-5" />
                      <span className="text-xs font-medium">{option.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Accent Color */}
            <div className="p-4 border-t border-border">
              <div className="flex items-center gap-3 mb-3">
                <Palette className="w-5 h-5 text-primary" />
                <span className="text-sm font-medium">Accent Color</span>
              </div>
              <div className="flex gap-2 flex-wrap">
                {accentColors.map((color) => (
                  <button
                    key={color.id}
                    onClick={() => {
                      setAccentColor(color.id);
                      toast.success(`Accent color changed to ${color.label}`);
                    }}
                    className={cn(
                      "w-10 h-10 rounded-full border-2 transition-all",
                      accentColor === color.id 
                        ? "border-foreground scale-110" 
                        : "border-transparent hover:border-foreground/50"
                    )}
                    style={{ backgroundColor: color.color }}
                    title={color.label}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Language Section */}
        <section>
          <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wide mb-3">
            Language
          </h2>
          <div className="bg-secondary/50 rounded-xl border border-border overflow-hidden">
            <div className="p-4">
              <div className="flex items-center gap-3 mb-3">
                <Globe className="w-5 h-5 text-primary" />
                <span className="text-sm font-medium">App Language</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {LANGUAGES.map((lang) => (
                  <button
                    key={lang.id}
                    onClick={() => {
                      setLanguage(lang.id);
                      setCurrentLang(lang.id);
                      toast.success(`Language changed to ${lang.label}`);
                    }}
                    className={cn(
                      "py-2.5 px-3 rounded-xl text-sm font-medium transition-all text-left",
                      currentLang === lang.id
                        ? "bg-primary text-primary-foreground"
                        : "bg-background border border-border hover:bg-secondary"
                    )}
                  >
                    <span className="block">{lang.nativeLabel}</span>
                    {lang.nativeLabel !== lang.label && (
                      <span className="block text-xs opacity-70">{lang.label}</span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section>
          <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wide mb-3">
            Audio & Playback
          </h2>
          <div className="bg-secondary/50 rounded-xl border border-border overflow-hidden divide-y divide-border">
            {/* Audio Quality */}
            <div className="p-4">
              <div className="flex items-center gap-3 mb-3">
                <Volume2 className="w-5 h-5 text-primary" />
                <span className="text-sm font-medium">Audio Quality</span>
              </div>
              <div className="flex gap-2">
                {audioQualityOptions.map((option) => {
                  const isActive = settings.audioQuality === option.id;
                  return (
                    <button
                      key={option.id}
                      onClick={() => updateSetting('audioQuality', option.id)}
                      className={cn(
                        "flex-1 py-2 px-3 rounded-lg text-xs font-medium transition-all",
                        isActive 
                          ? "bg-primary text-primary-foreground" 
                          : "bg-background border border-border hover:bg-secondary"
                      )}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Crossfade */}
            <div className="p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <Music className="w-5 h-5 text-primary" />
                  <div>
                    <span className="text-sm font-medium">Crossfade</span>
                    <p className="text-xs text-muted-foreground">Blend tracks together</p>
                  </div>
                </div>
                <Switch
                  checked={settings.crossfadeEnabled}
                  onCheckedChange={(checked) => updateSetting('crossfadeEnabled', checked)}
                />
              </div>
              {settings.crossfadeEnabled && (
                <div className="mt-3">
                  <div className="flex justify-between text-xs text-muted-foreground mb-2">
                    <span>Duration</span>
                    <span>{settings.crossfadeDuration}s</span>
                  </div>
                  <Slider
                    value={[settings.crossfadeDuration]}
                    onValueChange={(v) => updateSetting('crossfadeDuration', v[0])}
                    min={1}
                    max={12}
                    step={1}
                  />
                </div>
              )}
            </div>

            {/* Gapless Playback */}
            <div className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Music className="w-5 h-5 text-primary" />
                <div>
                  <span className="text-sm font-medium">Gapless Playback</span>
                  <p className="text-xs text-muted-foreground">No silence between tracks</p>
                </div>
              </div>
              <Switch
                checked={settings.gaplessPlayback}
                onCheckedChange={(checked) => updateSetting('gaplessPlayback', checked)}
              />
            </div>

            {/* Download Quality */}
            <div className="p-4">
              <div className="flex items-center gap-3 mb-3">
                <Wifi className="w-5 h-5 text-primary" />
                <span className="text-sm font-medium">Download Quality</span>
              </div>
              <div className="flex gap-2">
                {([
                  { id: 'low' as DownloadQuality, label: 'Low', desc: 'Saves space' },
                  { id: 'normal' as DownloadQuality, label: 'Normal', desc: 'Balanced' },
                  { id: 'high' as DownloadQuality, label: 'High', desc: 'Best quality' },
                ] as const).map((option) => {
                  const isActive = settings.downloadQuality === option.id;
                  return (
                    <button
                      key={option.id}
                      onClick={() => updateSetting('downloadQuality', option.id)}
                      className={cn(
                        "flex-1 py-2 px-3 rounded-lg text-xs font-medium transition-all",
                        isActive
                          ? "bg-primary text-primary-foreground"
                          : "bg-background border border-border hover:bg-secondary"
                      )}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Data & Storage Section */}
        <section>
          <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wide mb-3">
            Data & Storage
          </h2>
          <div className="bg-secondary/50 rounded-xl border border-border overflow-hidden divide-y divide-border">
            {/* Data Saver */}
            <div className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Wifi className="w-5 h-5 text-primary" />
                <div>
                  <span className="text-sm font-medium">Data Saver</span>
                  <p className="text-xs text-muted-foreground">Reduce data usage on mobile</p>
                </div>
              </div>
              <Switch
                checked={settings.dataSaverMode}
                onCheckedChange={(checked) => updateSetting('dataSaverMode', checked)}
              />
            </div>

            {/* Cache */}
            <div className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Database className="w-5 h-5 text-primary" />
                  <div>
                    <span className="text-sm font-medium">Cache</span>
                    <p className="text-xs text-muted-foreground">{cacheSize} MB used</p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleClearCache}
                  disabled={isClearing}
                  className="rounded-full text-xs"
                >
                  {isClearing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Trash2 className="w-3 h-3 mr-1" />
                      Clear
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Privacy Section */}
        <section>
          <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wide mb-3">
            Privacy
          </h2>
          <div className="bg-secondary/50 rounded-xl border border-border overflow-hidden divide-y divide-border">
            <div className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                {settings.privateListeningMode ? (
                  <EyeOff className="w-5 h-5 text-primary" />
                ) : (
                  <Eye className="w-5 h-5 text-primary" />
                )}
                <div>
                  <span className="text-sm font-medium">Private Listening</span>
                  <p className="text-xs text-muted-foreground">Hide your activity</p>
                </div>
              </div>
              <Switch
                checked={settings.privateListeningMode}
                onCheckedChange={(checked) => updateSetting('privateListeningMode', checked)}
              />
            </div>

            {/* Clear Listening History */}
            <div className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Clock className="w-5 h-5 text-primary" />
                  <div>
                    <span className="text-sm font-medium">Listening History</span>
                    <p className="text-xs text-muted-foreground">Clear all listening history</p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleClearHistory}
                  disabled={isClearingHistory || !user}
                  className="rounded-full text-xs"
                >
                  {isClearingHistory ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Trash2 className="w-3 h-3 mr-1" />
                      Clear
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Notifications Section */}
        <section>
          <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wide mb-3">
            Notifications
          </h2>
          <div className="bg-secondary/50 rounded-xl border border-border overflow-hidden divide-y divide-border">
            <div className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Bell className="w-5 h-5 text-primary" />
                <div>
                  <span className="text-sm font-medium">New Releases</span>
                  <p className="text-xs text-muted-foreground">From followed artists</p>
                </div>
              </div>
              <Switch
                checked={settings.notifyNewReleases}
                onCheckedChange={(checked) => updateSetting('notifyNewReleases', checked)}
              />
            </div>
            <div className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Bell className="w-5 h-5 text-primary" />
                <div>
                  <span className="text-sm font-medium">Playlist Updates</span>
                  <p className="text-xs text-muted-foreground">Collaborative playlists</p>
                </div>
              </div>
              <Switch
                checked={settings.notifyPlaylistUpdates}
                onCheckedChange={(checked) => updateSetting('notifyPlaylistUpdates', checked)}
              />
            </div>
          </div>
        </section>

        {/* Account Section */}
        <section>
          <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wide mb-3">
            Account
          </h2>
          <div className="bg-secondary/50 rounded-xl border border-border overflow-hidden divide-y divide-border">
            <button
              onClick={() => navigate('/profile')}
              className="w-full flex items-center gap-4 p-4 hover:bg-secondary/80 transition-colors"
            >
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <User className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1 text-left">
                <p className="text-sm font-medium">Profile</p>
                <p className="text-xs text-muted-foreground">{user?.email || 'Not signed in'}</p>
              </div>
              <ChevronRight className="w-5 h-5 text-muted-foreground" />
            </button>
          </div>
        </section>

        {/* About Section */}
        <section>
          <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wide mb-3">
            About
          </h2>
          <div className="bg-secondary/50 rounded-xl border border-border overflow-hidden divide-y divide-border">
            <div className="flex items-center gap-4 p-4">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium">VibeStream</p>
                <p className="text-xs text-muted-foreground">Version 2.0.0</p>
              </div>
            </div>
            <button 
              onClick={() => navigate('/terms')}
              className="w-full flex items-center gap-4 p-4 hover:bg-secondary/80 transition-colors"
            >
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <FileText className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1 text-left">
                <p className="text-sm font-medium">Terms of Service</p>
              </div>
              <ChevronRight className="w-5 h-5 text-muted-foreground" />
            </button>
            <button 
              onClick={() => navigate('/privacy')}
              className="w-full flex items-center gap-4 p-4 hover:bg-secondary/80 transition-colors"
            >
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <Shield className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1 text-left">
                <p className="text-sm font-medium">Privacy Policy</p>
              </div>
              <ChevronRight className="w-5 h-5 text-muted-foreground" />
            </button>
            <button 
              onClick={handleResetSettings}
              className="w-full flex items-center gap-4 p-4 hover:bg-secondary/80 transition-colors"
            >
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <Info className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1 text-left">
                <p className="text-sm font-medium">Reset to Defaults</p>
                <p className="text-xs text-muted-foreground">Restore default settings</p>
              </div>
            </button>
          </div>
        </section>

        {/* Sign Out */}
        {user && (
          <section>
            <button
              onClick={handleSignOut}
              className="w-full flex items-center gap-4 p-4 bg-destructive/10 rounded-xl border border-destructive/20 hover:bg-destructive/20 transition-colors"
            >
              <div className="w-10 h-10 rounded-full bg-destructive/20 flex items-center justify-center">
                <LogOut className="w-5 h-5 text-destructive" />
              </div>
              <span className="text-sm font-medium text-destructive">Sign Out</span>
            </button>
          </section>
        )}
      </div>
    </div>
  );
}
