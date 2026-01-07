import { Link, useNavigate } from 'react-router-dom';
import { Bell, Search, User, LogIn } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';

interface HeaderProps {
  showLogo?: boolean;
  showNotification?: boolean;
}

export function Header({ showLogo = true, showNotification = true }: HeaderProps) {
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-20 flex items-center justify-between px-4 py-3 bg-background/80 backdrop-blur-lg">
      {showLogo && (
        <Link to="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
            <svg viewBox="0 0 24 24" className="w-5 h-5 text-primary-foreground" fill="currentColor">
              <polygon points="10,8 16,12 10,16" />
            </svg>
          </div>
          <span className="text-lg font-semibold text-foreground">Music</span>
        </Link>
      )}

      <div className="flex items-center gap-2">
        {showNotification && (
          <button className="p-2 rounded-full hover:bg-secondary transition-colors">
            <Bell className="w-5 h-5 text-foreground" strokeWidth={1.5} />
          </button>
        )}
        <Link to="/search" className="p-2 rounded-full hover:bg-secondary transition-colors">
          <Search className="w-5 h-5 text-foreground" strokeWidth={1.5} />
        </Link>
        {user ? (
          <button 
            onClick={() => navigate('/profile')}
            className="w-8 h-8 rounded-full bg-secondary overflow-hidden hover:ring-2 hover:ring-primary transition-all"
          >
            <User className="w-5 h-5 mx-auto mt-1.5 text-muted-foreground" strokeWidth={1.5} />
          </button>
        ) : (
          <button 
            onClick={() => navigate('/auth')}
            className="flex items-center gap-1 px-3 py-1.5 bg-primary text-primary-foreground rounded-full text-sm font-medium hover:bg-primary/90 transition-colors"
          >
            <LogIn className="w-4 h-4" />
            Sign In
          </button>
        )}
      </div>
    </header>
  );
}
