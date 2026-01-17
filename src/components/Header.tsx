import { Link, useNavigate } from 'react-router-dom';
import { Bell, Search, User, LogIn, Settings } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

interface HeaderProps {
  showLogo?: boolean;
  showSearch?: boolean;
  showSettings?: boolean;
}

export function Header({ showLogo = true, showSearch = true, showSettings = false }: HeaderProps) {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Time-based greeting like Metrolist
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <header className="sticky top-0 z-20 bg-background/95 backdrop-blur-sm">
      <div className="flex items-center justify-between px-4 py-3">
        {showLogo ? (
          <div className="flex items-center gap-3">
            {user ? (
              <button 
                onClick={() => navigate('/profile')}
                className="w-10 h-10 rounded-full bg-primary flex items-center justify-center"
              >
                <User className="w-5 h-5 text-primary-foreground" strokeWidth={2} />
              </button>
            ) : null}
            <div>
              <p className="text-sm text-muted-foreground">{getGreeting()}</p>
              <h1 className="text-lg font-semibold text-foreground">
                {user ? user.email?.split('@')[0] : 'Metrolist'}
              </h1>
            </div>
          </div>
        ) : (
          <div className="w-10" />
        )}

        <div className="flex items-center gap-1">
          {showSettings && (
            <Link 
              to="/settings" 
              className="icon-button"
            >
              <Settings className="w-5 h-5 text-foreground" strokeWidth={2} />
            </Link>
          )}
          {showSearch && (
            <Link 
              to="/search" 
              className="icon-button"
            >
              <Search className="w-5 h-5 text-foreground" strokeWidth={2} />
            </Link>
          )}
          {!user && (
            <button 
              onClick={() => navigate('/auth')}
              className="flex items-center gap-2 ml-2 px-4 py-2 bg-primary text-primary-foreground rounded-full text-sm font-medium"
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
