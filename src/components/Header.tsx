import { Link, useNavigate } from 'react-router-dom';
import { Bell, Search, User, LogIn } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

interface HeaderProps {
  showLogo?: boolean;
  showNotification?: boolean;
}

export function Header({ showLogo = true, showNotification = true }: HeaderProps) {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Time-based greeting
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const userName = user?.email?.split('@')[0] || 'Guest';

  return (
    <header className="sticky top-0 z-20 px-4 py-4">
      <div className="flex items-center justify-between">
        {showLogo ? (
          <div className="flex flex-col">
            <span className="text-sm text-muted-foreground">{getGreeting()} 👋</span>
            <span className="text-xl font-bold text-foreground capitalize">{userName}</span>
          </div>
        ) : (
          <div className="w-8" />
        )}

        <div className="flex items-center gap-2">
          {showNotification && (
            <button className="relative p-3 rounded-full bg-secondary/50 hover:bg-secondary transition-colors">
              <Bell className="w-5 h-5 text-foreground" strokeWidth={1.5} />
              <span className="absolute top-2 right-2 w-2 h-2 bg-primary rounded-full" />
            </button>
          )}
          <Link 
            to="/search" 
            className="p-3 rounded-full bg-secondary/50 hover:bg-secondary transition-colors"
          >
            <Search className="w-5 h-5 text-foreground" strokeWidth={1.5} />
          </Link>
          {user ? (
            <button 
              onClick={() => navigate('/profile')}
              className="w-10 h-10 rounded-full bg-gradient-warm overflow-hidden hover:glow-sm transition-all flex items-center justify-center"
            >
              <User className="w-5 h-5 text-primary-foreground" strokeWidth={1.5} />
            </button>
          ) : (
            <button 
              onClick={() => navigate('/auth')}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-full text-sm font-medium hover:glow-sm transition-all"
            >
              <LogIn className="w-4 h-4" />
              Sign In
            </button>
          )}
        </div>
      </div>
    </header>
  );
}