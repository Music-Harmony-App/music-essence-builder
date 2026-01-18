import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Sun, Moon, Monitor, ChevronRight, LogOut, User, Bell, Music, Info, Shield } from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';

export default function Settings() {
  const navigate = useNavigate();
  const { theme, setTheme, resolvedTheme } = useTheme();
  const { user, signOut } = useAuth();

  const themeOptions = [
    { id: 'light' as const, label: 'Light', icon: Sun },
    { id: 'dark' as const, label: 'Dark', icon: Moon },
    { id: 'system' as const, label: 'System', icon: Monitor },
  ];

  const settingsSections = [
    {
      title: 'Account',
      items: [
        { icon: User, label: 'Profile', subtitle: user?.email || 'Not signed in', action: () => navigate('/profile') },
        { icon: Bell, label: 'Notifications', subtitle: 'Manage notifications', action: () => {} },
      ],
    },
    {
      title: 'Playback',
      items: [
        { icon: Music, label: 'Audio Quality', subtitle: 'High quality', action: () => {} },
      ],
    },
    {
      title: 'About',
      items: [
        { icon: Info, label: 'Version', subtitle: '1.0.0', action: () => {} },
        { icon: Shield, label: 'Privacy Policy', subtitle: '', action: () => {} },
      ],
    },
  ];

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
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
          </div>
        </section>

        {/* Other Settings */}
        {settingsSections.map((section) => (
          <section key={section.title}>
            <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wide mb-3">
              {section.title}
            </h2>
            <div className="bg-secondary/50 rounded-xl border border-border overflow-hidden divide-y divide-border">
              {section.items.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <button
                    key={idx}
                    onClick={item.action}
                    className="w-full flex items-center gap-4 p-4 hover:bg-secondary/80 transition-colors"
                  >
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <Icon className="w-5 h-5 text-primary" />
                    </div>
                    <div className="flex-1 text-left">
                      <p className="text-sm font-medium">{item.label}</p>
                      {item.subtitle && (
                        <p className="text-xs text-muted-foreground">{item.subtitle}</p>
                      )}
                    </div>
                    <ChevronRight className="w-5 h-5 text-muted-foreground" />
                  </button>
                );
              })}
            </div>
          </section>
        ))}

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
